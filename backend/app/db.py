"""Storage layer.

Uses MongoDB when reachable. Otherwise falls back to local JSON storage
(backend/data/store.json) so reports and users survive server restarts.
"""
import json
import threading
from .config import MONGODB_URI, MONGODB_DB, DATA_DIR

client = None
db = None
mongo_available = False

try:
    from pymongo import MongoClient
    client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=1500)
    client.admin.command("ping")
    db = client[MONGODB_DB]
    mongo_available = True
    print(f"[db] Connected to MongoDB: {MONGODB_URI}")
except Exception as exc:
    client = None
    db = None
    mongo_available = False
    print(f"[db] MongoDB unavailable ({exc.__class__.__name__}); using local JSON storage in {DATA_DIR}")

STORE_FILE = DATA_DIR / "store.json"
_lock = threading.Lock()

DEFAULT_USERS = [
    {"id": "u1", "name": "Demo User", "email": "user@smartroad.ai", "password": "user123", "role": "user"},
    {"id": "a1", "name": "SmartRoad Admin", "email": "admin@smartroad.ai", "password": "admin123", "role": "admin"},
]

# These lists are mutated in place by the routes; call persist() after any change.
memory_reports = []
memory_users = [dict(u) for u in DEFAULT_USERS]


def _load():
    if mongo_available or not STORE_FILE.exists():
        return
    try:
        data = json.loads(STORE_FILE.read_text(encoding="utf-8"))
        memory_reports[:] = data.get("reports", [])
        users = data.get("users")
        if users:
            memory_users[:] = users
    except Exception as exc:
        print(f"[db] Could not read {STORE_FILE} ({exc}); starting fresh")


def persist():
    """Write the local JSON store (no-op when MongoDB is in use)."""
    if mongo_available:
        return
    try:
        with _lock:
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            tmp = STORE_FILE.with_suffix(".tmp")
            tmp.write_text(json.dumps({"reports": memory_reports, "users": memory_users}, indent=2), encoding="utf-8")
            tmp.replace(STORE_FILE)
    except Exception as exc:
        print(f"[db] Could not write {STORE_FILE}: {exc}")


_load()


def reports_collection():
    return db.reports if mongo_available else None


def users_collection():
    return db.users if mongo_available else None
