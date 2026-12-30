from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field

class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2)
    email: EmailStr
    password: str = Field(..., min_length=8)
    role: Literal["seeker", "recruiter"] = "seeker"

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class GoogleAuthRequest(BaseModel):
    credential: str = Field(..., min_length=10)
    role: Literal["seeker", "recruiter"] = "seeker"

class PasswordResetRequest(BaseModel):
    email: EmailStr

class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    title: Optional[str] = None
    location: Optional[str] = None
    portfolio: Optional[str] = None
    years_experience: Optional[int] = None
    target_role: Optional[str] = None
    employment_type: Optional[str] = None
    work_arrangement: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None

class JobCreateRequest(BaseModel):
    title: str
    company: str
    team: str = "General"
    location: str = "Remote"
    work_mode: Literal["Remote", "Hybrid", "Onsite"] = "Remote"
    employment_type: str = "Full-time"
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    description: str
    required_skills: list[str] = []
    preferred_skills: list[str] = []
    status: Literal["open", "draft", "closed"] = "open"

class ApplicationStatusUpdate(BaseModel):
    status: Literal["Submitted", "In review", "Shortlisted", "Interview", "Hired", "Rejected"]

class CompareCandidatesRequest(BaseModel):
    job_id: str
    application_ids: list[str] = Field(..., min_length=2, max_length=5)

class UserModerationUpdate(BaseModel):
    status: Literal["Active", "Pending", "Suspended"]
    role: Optional[Literal["seeker", "recruiter", "admin"]] = None

class RecruiterVerificationUpdate(BaseModel):
    verification_status: Literal["Verified", "Pending", "Rejected"]

class JobModerationUpdate(BaseModel):
    status: Literal["open", "draft", "closed", "flagged"]
