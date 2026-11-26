from fastapi import APIRouter, Depends, UploadFile, File
import shutil, uuid
from pathlib import Path
from ..auth import get_current_user
from ..config import UPLOAD_DIR
from ..services.detector import analyze

router = APIRouter(prefix="/api/ai", tags=["ai"])
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/analyze")
def analyze_image(image: UploadFile = File(...), user=Depends(get_current_user)):
    suffix = Path(image.filename or "image.jpg").suffix.lower()
    if suffix not in {".jpg", ".jpeg", ".png", ".webp", ".bmp"}:
        suffix = ".jpg"
    path = UPLOAD_DIR / f"analysis-{uuid.uuid4().hex}{suffix}"
    with path.open("wb") as buffer:
        shutil.copyfileobj(image.file, buffer)
    try:
        return analyze(path)
    finally:
        path.unlink(missing_ok=True)  # temp file; only saved reports keep their image
