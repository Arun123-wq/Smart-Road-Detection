from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr, Field
from ..db import memory_users, users_collection, persist
from ..auth import make_token, find_user
import uuid

router = APIRouter(prefix="/api/auth", tags=["auth"])

class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)

class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=100)

@router.post("/login")
def login(data: LoginIn):
    user = find_user(data.email)
    if not user or user.get("password") != data.password:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    safe = {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}
    return {"user": safe, "token": make_token(safe)}

@router.post("/register")
def register(data: RegisterIn):
    if find_user(data.email):
        raise HTTPException(status_code=409, detail="Email already registered")
    user = {"id": str(uuid.uuid4()), "name": data.name, "email": data.email.lower(), "password": data.password, "role": "user"}
    collection = users_collection()
    if collection is not None:
        collection.insert_one({k:v for k,v in user.items() if k != "id"})
    else:
        memory_users.append(user)
        persist()
    safe = {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}
    return {"user": safe, "token": make_token(safe)}
