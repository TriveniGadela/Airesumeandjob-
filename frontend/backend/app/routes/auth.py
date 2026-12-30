import os
from datetime import datetime, timezone
import firebase_admin
from firebase_admin import auth as firebase_auth, credentials
from fastapi import APIRouter, Depends, HTTPException, status
from app.database import get_db
from app.schemas.models import (
    GoogleAuthRequest,
    LoginRequest,
    PasswordResetRequest,
    ProfileUpdateRequest,
    RegisterRequest,
)
from app.utils.security import (
    create_session_token,
    get_current_user,
    hash_password,
    revoke_session,
    verify_password,
)

# Initialize Firebase Admin SDK once using backend/serviceAccountKey.json
if not firebase_admin._apps:
    key_path = os.getenv("FIREBASE_CREDENTIALS_PATH", "serviceAccountKey.json")
    if os.path.exists(key_path):
        cred = credentials.Certificate(key_path)
        firebase_admin.initialize_app(cred)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest):
    db = get_db()
    email = payload.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="An account with this email already exists")

    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "full_name": payload.full_name,
        "email": email,
        "password_hash": hash_password(payload.password),
        "auth_provider": "local",
        "role": payload.role,
        "status": "Pending" if payload.role == "recruiter" else "Active",
        "profile": {},
        "created_at": now,
    }
    res = await db.users.insert_one(user_doc)
    user_id = str(res.inserted_id)
    token = await create_session_token(user_id, payload.role)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user_id, "full_name": payload.full_name, "email": email, "role": payload.role},
    }


@router.post("/login")
async def login(payload: LoginRequest):
    db = get_db()
    user = await db.users.find_one({"email": payload.email.lower()})
    if not user or not verify_password(payload.password, user.get("password_hash")):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    user_id = str(user["_id"])
    token = await create_session_token(user_id, user["role"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "full_name": user["full_name"],
            "email": user["email"],
            "role": user["role"],
        },
    }

@router.post("/google")
async def google_login(payload: GoogleAuthRequest):
    if not firebase_admin._apps:
        raise HTTPException(status_code=500, detail="Firebase is not configured on the server")

    try:
        decoded = firebase_auth.verify_id_token(payload.credential)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired Firebase ID token")

    if not decoded.get("email_verified"):
        raise HTTPException(status_code=401, detail="Firebase email is not verified")

    email = (decoded.get("email") or "").lower()
    firebase_uid = decoded.get("uid")
    full_name = decoded.get("name") or email.split("@")[0]

    db = get_db()
    user = await db.users.find_one({"email": email})
    now = datetime.now(timezone.utc).isoformat()

    if user:
        if user.get("status") == "Suspended":
            raise HTTPException(status_code=403, detail="Account is suspended")
        await db.users.update_one(
            {"_id": user["_id"]},
            {"$set": {"auth_provider": "firebase", "firebase_uid": firebase_uid, "updated_at": now}},
        )
        user_id = str(user["_id"])
        role = user["role"]
    else:
        user_doc = {
            "full_name": full_name,
            "email": email,
            "password_hash": None,
            "auth_provider": "firebase",
            "firebase_uid": firebase_uid,
            "role": payload.role,
            "status": "Pending" if payload.role == "recruiter" else "Active",
            "profile": {},
            "created_at": now,
        }
        res = await db.users.insert_one(user_doc)
        user_id = str(res.inserted_id)
        role = payload.role

    token = await create_session_token(user_id, role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user_id, "full_name": full_name, "email": email, "role": role},
    }


@router.post("/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    await revoke_session(current_user["session_id"])
    return {"message": "Logged out successfully"}


@router.post("/forgot-password")
async def forgot_password(payload: PasswordResetRequest):
    return {"message": "If an account exists for that email, a reset link has been sent."}


@router.get("/me")
async def me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "full_name": current_user["full_name"],
        "email": current_user["email"],
        "role": current_user["role"],
        "status": current_user.get("status", "Active"),
        "profile": current_user.get("profile", {}),
    }


@router.put("/profile")
async def update_profile(payload: ProfileUpdateRequest, current_user: dict = Depends(get_current_user)):
    db = get_db()
    updates: dict = {}
    if payload.full_name is not None:
        updates["full_name"] = payload.full_name
    profile_data = {k: v for k, v in payload.model_dump(exclude={"full_name"}).items() if v is not None}
    for k, v in profile_data.items():
        updates[f"profile.{k}"] = v

    if updates:
        await db.users.update_one({"_id": current_user["_id"]}, {"$set": updates})

    updated = await db.users.find_one({"_id": current_user["_id"]})
    return {
        "id": str(updated["_id"]),
        "full_name": updated["full_name"],
        "profile": updated.get("profile", {}),
    }
