from fastapi import APIRouter, Depends, HTTPException
from app.database import get_db
from app.schemas.models import JobModerationUpdate, RecruiterVerificationUpdate, UserModerationUpdate
from app.utils.security import parse_object_id, require_role

router = APIRouter(prefix="/api/admin", tags=["Admin"], dependencies=[Depends(require_role("admin"))])

@router.get("/overview")
async def admin_overview():
    db = get_db()
    return {
        "users_count": await db.users.count_documents({}),
        "recruiters_count": await db.users.count_documents({"role": "recruiter"}),
        "jobs_count": await db.jobs.count_documents({}),
        "flagged_jobs_count": await db.jobs.count_documents({"status": "flagged"}),
        "applications_count": await db.applications.count_documents({}),
        "resumes_analyzed_count": await db.resumes.count_documents({}),
    }

@router.get("/users")
async def list_users():
    db = get_db()
    users = await db.users.find({}, {"password_hash": 0, "profile": 0}).to_list(length=200)
    for u in users:
        u["id"] = str(u.pop("_id"))
    return users

@router.patch("/users/{user_id}")
async def update_user(user_id: str, payload: UserModerationUpdate):
    db = get_db()
    updates = {"status": payload.status}
    if payload.role:
        updates["role"] = payload.role
    res = await db.users.update_one({"_id": parse_object_id(user_id, "user ID")}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": user_id, **updates}

@router.patch("/recruiters/{user_id}/verify")
async def verify_recruiter(user_id: str, payload: RecruiterVerificationUpdate):
    db = get_db()
    status_val = "Active" if payload.verification_status == "Verified" else "Pending"
    res = await db.users.update_one(
        {"_id": parse_object_id(user_id, "user ID"), "role": "recruiter"},
        {"$set": {"verification_status": payload.verification_status, "status": status_val}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Recruiter not found")
    return {"id": user_id, "verification_status": payload.verification_status}

@router.get("/jobs")
async def list_all_jobs():
    db = get_db()
    jobs = await db.jobs.find({}, {"embedding": 0}).sort("created_at", -1).to_list(length=200)
    for j in jobs:
        j["id"] = str(j.pop("_id"))
    return jobs

@router.patch("/jobs/{job_id}/moderate")
async def moderate_job(job_id: str, payload: JobModerationUpdate):
    db = get_db()
    res = await db.jobs.update_one({"_id": parse_object_id(job_id, "job ID")}, {"$set": {"status": payload.status}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    return {"id": job_id, "status": payload.status}

@router.get("/applications")
async def list_all_applications():
    db = get_db()
    apps = await db.applications.find({}).sort("applied_at", -1).to_list(length=200)
    for a in apps:
        a["id"] = str(a.pop("_id"))
    return apps
