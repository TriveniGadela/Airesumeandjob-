from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from app.database import get_db
from app.routes.notifications import create_notification
from app.schemas.models import ApplicationStatusUpdate, CompareCandidatesRequest
from app.services.matcher import compute_match
from app.utils.security import parse_object_id, require_role

router = APIRouter(prefix="/api/applications", tags=["Applications"])

@router.post("/jobs/{job_id}/apply", status_code=201)
async def apply_to_job(job_id: str, current_user: dict = Depends(require_role("seeker"))):
    job_oid = parse_object_id(job_id, "job ID")
    db = get_db()
    job = await db.jobs.find_one({"_id": job_oid})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    resume = await db.resumes.find_one({"user_id": current_user["id"]})
    if not resume:
        raise HTTPException(status_code=400, detail="Upload a resume before applying")

    if await db.applications.find_one({"job_id": job_id, "seeker_id": current_user["id"]}):
        raise HTTPException(status_code=400, detail="Already applied to this job")

    match = compute_match(resume["skills"], resume["embedding"], job["required_skills"], job["embedding"])
    now = datetime.now(timezone.utc).isoformat()

    app_doc = {
        "job_id": job_id,
        "recruiter_id": job["recruiter_id"],
        "seeker_id": current_user["id"],
        "candidate_name": current_user["full_name"],
        "job_title": job["title"],
        "company": job["company"],
        "resume_filename": resume["filename"],
        "resume_skills": resume["skills"],
        "match_score": match["overall_score"],
        "matched_skills": match["matched_skills"],
        "missing_skills": match["missing_skills"],
        "status": "Submitted",
        "applied_at": now,
        "updated_at": now,
    }
    res = await db.applications.insert_one(app_doc)

    if job.get("recruiter_id"):
        await create_notification(
            user_id=job["recruiter_id"],
            title=f"New applicant: {job['title']}",
            message=f"{current_user['full_name']} applied ({match['overall_score']}% match).",
            notif_type="application_submitted",
            job_id=job_id,
        )

    return {"id": str(res.inserted_id), "status": "Submitted", "match_score": match["overall_score"]}

@router.get("/mine")
async def my_applications(current_user: dict = Depends(require_role("seeker"))):
    db = get_db()
    apps = await db.applications.find({"seeker_id": current_user["id"]}).sort("applied_at", -1).to_list(length=100)
    for a in apps:
        a["id"] = str(a.pop("_id"))
    return apps

@router.get("/job/{job_id}")
async def job_applicants(job_id: str, current_user: dict = Depends(require_role("recruiter", "admin"))):
    db = get_db()
    apps = await db.applications.find({"job_id": job_id}).sort("match_score", -1).to_list(length=200)
    for a in apps:
        a["id"] = str(a.pop("_id"))
    return apps

@router.patch("/{application_id}/status")
async def update_application_status(
    application_id: str,
    payload: ApplicationStatusUpdate,
    current_user: dict = Depends(require_role("recruiter", "admin")),
):
    app_oid = parse_object_id(application_id, "application ID")
    db = get_db()
    app_doc = await db.applications.find_one({"_id": app_oid})
    if not app_doc:
        raise HTTPException(status_code=404, detail="Application not found")

    now = datetime.now(timezone.utc).isoformat()
    await db.applications.update_one({"_id": app_oid}, {"$set": {"status": payload.status, "updated_at": now}})
    await create_notification(
        user_id=app_doc["seeker_id"],
        title=f"Application update: {app_doc['job_title']}",
        message=f"Stage updated to {payload.status} at {app_doc['company']}.",
        notif_type="application_status",
        job_id=app_doc.get("job_id"),
    )
    return {"id": application_id, "status": payload.status}

@router.post("/compare")
async def compare_candidates(
    payload: CompareCandidatesRequest,
    current_user: dict = Depends(require_role("recruiter", "admin")),
):
    db = get_db()
    job = await db.jobs.find_one({"_id": parse_object_id(payload.job_id, "job ID")})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    oids = [parse_object_id(aid, "application ID") for aid in payload.application_ids]
    apps = await db.applications.find({"_id": {"$in": oids}, "job_id": payload.job_id}).to_list(length=10)
    required = job.get("required_skills", [])

    matrix = []
    for skill in required:
        row = {"criterion": skill, "candidates": {}}
        for a in apps:
            skills = {s.lower() for s in a.get("resume_skills", [])}
            row["candidates"][str(a["_id"])] = "Evidenced" if skill.lower() in skills else "Not listed"
        matrix.append(row)

    return {
        "job_title": job["title"],
        "candidates": [
            {
                "id": str(a["_id"]),
                "candidate_name": a["candidate_name"],
                "match_score": a["match_score"],
                "status": a["status"],
            }
            for a in apps
        ],
        "evidence_matrix": matrix,
    }
