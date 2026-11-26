from fastapi import APIRouter, Depends
from ..auth import get_current_user
from ..db import reports_collection, memory_reports
from collections import Counter

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

def data():
    c=reports_collection()
    return list(c.find()) if c is not None else memory_reports

@router.get("/stats")
def stats(user=Depends(get_current_user)):
    rows=data()
    return {"total":len(rows),"pending":sum(r.get("status")=="Pending" for r in rows),"inProgress":sum(r.get("status")=="In Progress" for r in rows),"resolved":sum(r.get("status")=="Resolved" for r in rows),"highPriority":sum(r.get("severity") in ("High","Critical") for r in rows),"byStatus":dict(Counter(r.get("status","Unknown") for r in rows)),"byDamage":dict(Counter(r.get("damage","Unknown") for r in rows)),"bySeverity":dict(Counter(r.get("severity","Unknown") for r in rows))}
