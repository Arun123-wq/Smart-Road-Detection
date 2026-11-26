from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .config import CORS_ORIGINS, UPLOAD_DIR
from .routes import auth, reports, analysis, dashboard
from . import db

app = FastAPI(title="SmartRoad AI API", version="1.0.0", description="Python FastAPI road-damage detection API")
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS or ["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
app.include_router(auth.router)
app.include_router(reports.router)
app.include_router(analysis.router)
app.include_router(dashboard.router)


# Serve the prebuilt React app (frontend/dist) from this same server, if present.
DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"


@app.get("/api")
def api_root():
    return {"name": "SmartRoad AI API", "status": "running"}


@app.get("/api/health")
def health():
    from .services import detector
    return {
        "status": "ok",
        "storage": "mongodb" if db.mongo_available else "local-json",
        "model_ready": detector.get_model() is not None,
    }


if DIST.exists():
    app.mount("/assets", StaticFiles(directory=str(DIST / "assets")), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        if full_path.startswith(("api/", "uploads/")):
            raise HTTPException(status_code=404)
        f = (DIST / full_path).resolve()
        if full_path and f.is_file() and DIST.resolve() in f.parents:
            return FileResponse(f)
        return FileResponse(DIST / "index.html")
else:
    @app.get("/", include_in_schema=False)
    def root():
        return {"name": "SmartRoad AI API", "status": "running", "note": "frontend/dist not found; run the frontend dev server"}
