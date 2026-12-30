from datetime import datetime, timezone
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from app.database import get_db
from app.services.matcher import extract_skills, get_embedding
from app.services.parser import extract_text_from_file
from app.utils.security import require_role

router = APIRouter(prefix="/api/resumes", tags=["Resumes"])
MAX_FILE_SIZE = 10 * 1024 * 1024

@router.post("/upload")
async def upload_resume(file: UploadFile = File(...), current_user: dict = Depends(require_role("seeker"))):
    if not file.filename or not file.filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds 10 MB limit")

    try:
        raw_text = extract_text_from_file(file.filename, content)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if not raw_text:
        raise HTTPException(status_code=400, detail="Could not extract text from the uploaded resume")

    skills = extract_skills(raw_text)
    embedding = get_embedding(raw_text)
    now = datetime.now(timezone.utc).isoformat()

    resume_doc = {
        "user_id": current_user["id"],
        "filename": file.filename,
        "file_size": len(content),
        "raw_text": raw_text,
        "skills": skills,
        "embedding": embedding,
        "uploaded_at": now,
    }

    db = get_db()
    await db.resumes.update_one({"user_id": current_user["id"]}, {"$set": resume_doc}, upsert=True)
    await db.notifications.insert_one({
        "user_id": current_user["id"],
        "title": "Resume analysis complete",
        "message": f"{len(skills)} skills extracted from {file.filename}.",
        "is_read": False,
        "created_at": now,
    })

    return {"filename": file.filename, "skills_count": len(skills), "skills": skills, "uploaded_at": now}

@router.get("/latest")
async def get_latest_resume(current_user: dict = Depends(require_role("seeker"))):
    db = get_db()
    resume = await db.resumes.find_one({"user_id": current_user["id"]}, {"embedding": 0})
    if not resume:
        raise HTTPException(status_code=404, detail="No resume uploaded yet")
    resume["id"] = str(resume.pop("_id"))
    return resume
