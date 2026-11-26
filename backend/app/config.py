import os
import shutil
from pathlib import Path
from dotenv import load_dotenv

# backend/ directory (parent of app/). All relative paths resolve against it,
# so the server works no matter which directory uvicorn is started from.
BASE_DIR = Path(__file__).resolve().parent.parent

# Auto-create .env from .env.example on first run.
_env = BASE_DIR / ".env"
_example = BASE_DIR / ".env.example"
if not _env.exists() and _example.exists():
    try:
        shutil.copyfile(_example, _env)
        print(f"[config] Created {_env} from .env.example")
    except OSError as exc:
        print(f"[config] Could not create .env: {exc}")

load_dotenv(_env)


def _path(value: str) -> Path:
    p = Path(value)
    return p if p.is_absolute() else BASE_DIR / p


MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017")
MONGODB_DB = os.getenv("MONGODB_DB", "smartroad_ai")
JWT_SECRET = os.getenv("JWT_SECRET", "smartroad-demo-secret")
CORS_ORIGINS = [x.strip() for x in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if x.strip()]
MODEL_PATH = _path(os.getenv("MODEL_PATH", "models/best.pt"))
UPLOAD_DIR = _path(os.getenv("UPLOAD_DIR", "uploads"))
DATA_DIR = _path(os.getenv("DATA_DIR", "data"))
