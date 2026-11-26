from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from .config import JWT_SECRET
from .db import memory_users, users_collection

ALGORITHM = "HS256"
security = HTTPBearer(auto_error=False)

def make_token(user):
    payload = {"sub": user["id"], "email": user["email"], "role": user["role"], "exp": datetime.now(timezone.utc) + timedelta(hours=12)}
    return jwt.encode(payload, JWT_SECRET, algorithm=ALGORITHM)

def find_user(email):
    collection = users_collection()
    if collection is not None:
        user = collection.find_one({"email": email.lower()})
        if user:
            user["id"] = str(user.pop("_id"))
            return user
    return next((u for u in memory_users if u["email"].lower() == email.lower()), None)

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[ALGORITHM])
        user = find_user(payload.get("email", ""))
        if not user:
            raise ValueError()
        return {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}
    except (JWTError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

def require_admin(user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user
