import numpy as np
from sentence_transformers import SentenceTransformer

_model: SentenceTransformer | None = None

SKILL_BANK = [
    "python", "java", "javascript", "typescript", "react", "next.js", "tailwind",
    "fastapi", "flask", "django", "node.js", "mongodb", "html", "css", "git",
    "figma", "design systems", "prototyping", "usability testing", "wireframing",
    "product analytics", "experiment design", "accessibility audits", "user research",
    "journey mapping", "machine learning", "nlp", "data analysis", "sql", "excel",
]

def get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
    return _model

def extract_skills(text: str) -> list[str]:
    lower = text.lower()
    return sorted({skill for skill in SKILL_BANK if skill in lower})

def get_embedding(text: str) -> list[float]:
    vec = get_model().encode(text[:4000], normalize_embeddings=True)
    return vec.tolist()

def cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    a, b = np.array(vec_a, dtype=np.float32), np.array(vec_b, dtype=np.float32)
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)

def compute_match(
    resume_skills: list[str],
    resume_vec: list[float],
    job_skills: list[str],
    job_vec: list[float],
) -> dict:
    semantic_score = max(0.0, cosine_similarity(resume_vec, job_vec)) * 100.0

    res_set = {s.lower().strip() for s in resume_skills}
    job_set = {s.lower().strip() for s in job_skills}
    matched = sorted(res_set & job_set)
    missing = sorted(job_set - res_set)

    skill_score = (len(matched) / len(job_set) * 100.0) if job_set else semantic_score
    overall_score = round(min(100.0, (0.6 * semantic_score) + (0.4 * skill_score)), 1)

    suggestions = []
    if missing:
        suggestions.append(f"Add verifiable project or work evidence for: {', '.join(missing[:3])}.")
    if len(res_set) < 6:
        suggestions.append("Expand technical skills and tooling sections with concrete deliverables.")
    suggestions.append("Quantify outcomes (latency, conversion, adoption, or time saved) where possible.")

    return {
        "overall_score": overall_score,
        "semantic_score": round(semantic_score, 1),
        "skill_score": round(skill_score, 1),
        "matched_skills": matched,
        "missing_skills": missing,
        "improvement_suggestions": suggestions,
    }
