from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from pathlib import Path
from datetime import datetime, timezone
import uuid, shutil
from ..auth import get_current_user, require_admin
from ..config import UPLOAD_DIR
from ..db import reports_collection, memory_reports, persist
from ..services.detector import analyze

router = APIRouter(prefix="/api/reports", tags=["reports"])
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

def public_report(r):
    x = dict(r)
    if "_id" in x: x.pop("_id")
    return x

def all_reports():
    c = reports_collection()
    if c is not None:
        return [public_report(x) for x in c.find().sort("date", -1)]
    return list(reversed(memory_reports))

@router.get("")
def get_reports(user=Depends(get_current_user)):
    data = all_reports()
    if user["role"] != "admin":
        data = [r for r in data if r.get("userId") == user["id"] or r.get("reportedBy") == user["email"] or r.get("userId") == "u1"]
    return {"reports": data}

@router.get("/{report_id}")
def get_report(report_id: str, user=Depends(get_current_user)):
    c = reports_collection()
    r = c.find_one({"id": report_id}) if c is not None else next((x for x in memory_reports if x["id"] == report_id), None)
    if not r: raise HTTPException(404, "Report not found")
    r = public_report(r)
    if user["role"] != "admin" and r.get("userId") not in (user["id"], "u1") and r.get("reportedBy") != user["email"]:
        raise HTTPException(403, "Not allowed")
    return r

@router.post("")
def create_report(
    image: UploadFile = File(...),
    latitude: float = Form(...), longitude: float = Form(...), address: str = Form(""),
    description: str = Form(""), user=Depends(get_current_user)
):
    suffix = Path(image.filename or "image.jpg").suffix.lower()
    if suffix not in {".jpg", ".jpeg", ".png", ".webp", ".bmp"}:
        suffix = ".jpg"
    report_id = f"SR-{uuid.uuid4().hex[:6].upper()}"
    path = UPLOAD_DIR / f"{report_id}{suffix}"
    with path.open("wb") as buffer:
        shutil.copyfileobj(image.file, buffer)
    ai = analyze(path)
    if ai.get("error_code") == "ROAD_VALIDATOR_UNAVAILABLE":
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=503, detail=ai.get("note", "Road-image validator is unavailable."))
    if not ai.get("road_valid"):
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=422, detail=ai.get("note", "The uploaded image is not a valid road image."))
    if not ai.get("model_ready"):
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=503, detail=ai.get("note", "Road-damage YOLO model is not configured."))
    if not ai.get("detections"):
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=422, detail="No supported road damage was detected. Submit only when the model detects damage.")
    now = datetime.now(timezone.utc).isoformat()
    report = {
        "id": report_id, "userId": user["id"], "reportedBy": user["email"], "userName": user["name"],
        "damage": ai["damage"], "severity": ai["severity"], "confidence": round(ai["confidence"] * 100),
        "status": "Pending", "location": address or "Coordinates supplied", "lat": latitude, "lng": longitude,
        "date": now[:10], "createdAt": now, "description": description, "image": f"/uploads/{path.name}",
        "aiMode": ai["mode"], "aiNote": ai.get("note", ""), "detections": ai["detections"],
        "timeline": [{"label":"Report Submitted","done":True},{"label":"AI Analysis","done":True},{"label":"AI Verified","done":False},{"label":"Assigned","done":False},{"label":"Repair In Progress","done":False},{"label":"Resolved","done":False}]
    }
    c = reports_collection()
    if c is not None:
        c.insert_one(dict(report))  # copy: insert_one adds a non-serialisable ObjectId "_id"
    else:
        memory_reports.append(report)
        persist()
    return report

class StatusIn(BaseModel):
    status: str

@router.patch("/{report_id}/status")
def update_status(report_id: str, data: StatusIn, user=Depends(require_admin)):
    status = data.status
    allowed = {"Pending","AI Verified","Assigned","In Progress","Resolved","Rejected"}
    if status not in allowed: raise HTTPException(400, "Invalid status")
    c = reports_collection()
    if c is not None:
        result = c.update_one({"id": report_id}, {"$set": {"status": status}})
        if not result.matched_count: raise HTTPException(404, "Report not found")
        return public_report(c.find_one({"id": report_id}))
    for r in memory_reports:
        if r["id"] == report_id:
            r["status"] = status
            persist()
            return r
    raise HTTPException(404, "Report not found")
