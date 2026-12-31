from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from app.database import get_db
from app.routes.notifications import create_notification
from app.schemas.models import JobCreateRequest
from app.services.matcher import compute_match, extract_skills, get_embedding
from app.utils.security import get_current_user, parse_object_id, require_role

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])

@router.post("/", status_code=201)
async def create_job(payload: JobCreateRequest, current_user: dict = Depends(require_role("recruiter", "admin"))):
    combined = f"{payload.title} {payload.description} {' '.join(payload.required_skills)}"
    extracted = extract_skills(combined)
    required_skills = sorted({s.lower().strip() for s in payload.required_skills} | set(extracted))
    embedding = get_embedding(combined)

    doc = {
        "recruiter_id": current_user["id"],
        "title": payload.title,
        "company": payload.company,
        "team": payload.team,
        "location": payload.location,
        "work_mode": payload.work_mode,
        "employment_type": payload.employment_type,
        "salary_min": payload.salary_min,
        "salary_max": payload.salary_max,
        "description": payload.description,
        "required_skills": required_skills,
        "preferred_skills": [s.lower().strip() for s in payload.preferred_skills],
        "embedding": embedding,
        "status": payload.status,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    db = get_db()
    res = await db.jobs.insert_one(doc)
    return {"id": str(res.inserted_id), "status": payload.status}

@router.get("/")
async def list_jobs(
    status_filter: str | None = Query(default="open", alias="status"),
    search: str | None = None,
    work_mode: str | None = None,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    query: dict = {}
    if current_user["role"] == "recruiter":
        query["recruiter_id"] = current_user["id"]
        if status_filter and status_filter != "all":
            query["status"] = status_filter
    elif status_filter and status_filter != "all":
        query["status"] = status_filter

    if work_mode:
        query["work_mode"] = work_mode
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"company": {"$regex": search, "$options": "i"}},
            {"required_skills": {"$regex": search, "$options": "i"}},
        ]

    jobs = await db.jobs.find(query, {"embedding": 0}).sort("created_at", -1).to_list(length=100)
    for j in jobs:
        j["id"] = str(j.pop("_id"))
    return jobs

@router.get("/matches")
async def get_matches(current_user: dict = Depends(require_role("seeker"))):
    db = get_db()
    resume = await db.resumes.find_one({"user_id": current_user["id"]})
    if not resume:
        raise HTTPException(status_code=400, detail="Upload a resume first to generate job matches")

    jobs = await db.jobs.find({"status": "open"}).to_list(length=100)
    matched_jobs = []
    for job in jobs:
        match = compute_match(resume["skills"], resume["embedding"], job["required_skills"], job["embedding"])
        matched_jobs.append({
            "id": str(job["_id"]),
            "title": job["title"],
            "company": job["company"],
            "location": job["location"],
            "work_mode": job["work_mode"],
            "employment_type": job["employment_type"],
            "salary_min": job.get("salary_min"),
            "salary_max": job.get("salary_max"),
            "match": match,
        })

    matched_jobs.sort(key=lambda item: item["match"]["overall_score"], reverse=True)
    return matched_jobs

@router.post("/{job_id}/save")
async def toggle_save_job(job_id: str, current_user: dict = Depends(require_role("seeker"))):
    job_oid = parse_object_id(job_id, "job ID")
    db = get_db()
    existing = await db.saved_jobs.find_one({"user_id": current_user["id"], "job_id": job_id})
    if existing:
        await db.saved_jobs.delete_one({"_id": existing["_id"]})
        return {"saved": False}
    await db.saved_jobs.insert_one({
        "user_id": current_user["id"],
        "job_id": job_id,
        "saved_at": datetime.now(timezone.utc).isoformat(),
    })

    job = await db.jobs.find_one({"_id": job_oid})
    if job and job.get("recruiter_id"):
        seeker_label = current_user.get("full_name") or current_user.get("email") or "A candidate"
        await create_notification(
            user_id=job["recruiter_id"],
            title="Job saved",
            message=f"{seeker_label} saved {job.get('title', 'your job')}.",
            notif_type="job_saved",
            job_id=job_id,
        )
    return {"saved": True}

@router.get("/saved/mine")
async def my_saved_jobs(current_user: dict = Depends(require_role("seeker"))):
    db = get_db()
    saved = await db.saved_jobs.find({"user_id": current_user["id"]}).to_list(length=100)
    job_ids = [parse_object_id(s["job_id"], "job ID") for s in saved]
    if not job_ids:
        return []
    jobs = await db.jobs.find({"_id": {"$in": job_ids}}, {"embedding": 0}).to_list(length=100)
    for j in jobs:
        j["id"] = str(j.pop("_id"))
    return jobs
