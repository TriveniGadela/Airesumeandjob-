# Rolewise --- AI-Based Resume and Job Matching System

Rolewise is an AI-powered recruitment platform that helps job seekers
discover relevant opportunities and enables recruiters to identify
suitable candidates.

It uses AI and NLP to analyze resumes and job descriptions, extract
skills and experience, explain job compatibility, identify skill gaps,
and provide practical resume improvement suggestions.

The platform includes three dedicated workspaces for **Job Seekers**,
**Recruiters**, and **Admins**, designed around 30 approved Figma
screens.

## Features

### Authentication & Access

- Secure signup, login, logout, and password reset.

- JWT-based authentication and bcrypt password hashing.

- Role-based access control (RBAC).

- Dedicated dashboards for each user role.

### Job Seeker

- Manage personal profiles, skills, experience, and job preferences.

- Upload PDF and DOCX resumes (up to 10 MB).

- Automatically extract skills, work experience, and education.

- View job compatibility scores with explanations.

- Identify missing skills and receive improvement suggestions.

- Get prioritized resume feedback.

- Search, filter, save, and apply for jobs.

- Track application status and receive notifications.

### Recruiter

- Dashboard with job openings and applicant activity.

- Manage company profiles and job postings.

- Save drafts, preview, and publish job listings.

- Review applicants with matching scores and supporting evidence.

- Compare candidates using a side-by-side comparison matrix.

- Manage hiring stages: Submitted → In Review → Shortlisted → Interview
  → Hired.

### Admin

- Monitor platform activity and analytics.

- Manage users, roles, and recruiter verification.

- Review flagged job listings and platform reports.

- Monitor applications and export reports.

## Tech Stack

**Database:** No SQL databases are used. All application data is stored
in MongoDB.

  -----------------------------------------------------------------------
  Layer                               Technologies
  ----------------------------------- -----------------------------------
  **Frontend**                        React, TypeScript, Vite, Tailwind
                                      CSS

  **Routing & Data Fetching**         React Router, TanStack Query

  **UI & Charts**                     Lucide React, Recharts

  **Backend**                         Python, FastAPI, Uvicorn, Pydantic

  **Database**                        MongoDB Atlas, Motor (PyMongo Async
                                      API)

  **Authentication**                  JWT, bcrypt, RBAC

  **Resume Parsing**                  pdfplumber, python-docx

  **AI & Matching**                   Sentence Transformers
                                      (all-MiniLM-L6-v2), NumPy
  -----------------------------------------------------------------------

## How Job Matching Works

Rolewise combines semantic similarity and skill overlap to estimate how
well a candidate matches a job.

1.  **Resume Parsing:** Extract text from uploaded PDF or DOCX files.

2.  **Skill Extraction:** Identify relevant skills, qualifications, and
    experience from resumes and job descriptions.

3.  **Text Embeddings:** Generate semantic embeddings using
    all-MiniLM-L6-v2.

4.  **Match Calculation:** Combine semantic similarity and skill
    overlap.

  -----------------------------------------------------------------------
  Matching Component                  Weight
  ----------------------------------- -----------------------------------
  Semantic Similarity                 60%

  Skill Overlap                       40%
  -----------------------------------------------------------------------

Skill overlap is calculated based on the required skills matched against
the candidate\'s extracted skills.

1.  **Skill Gap Analysis:** Highlight missing required skills and
    suggest areas for improvement.

**Note:** The matching score represents estimated compatibility and is
intended to support---not replace---recruitment decisions.

## Project Structure

rolewise/\
│\
├── backend/\
│ ├── app/\
│ │ ├── main.py\
│ │ ├── config.py\
│ │ ├── database.py\
│ │ ├── models/\
│ │ ├── schemas/\
│ │ ├── routes/\
│ │ ├── services/\
│ │ │ ├── parser.py\
│ │ │ └── matcher.py\
│ │ └── utils/\
│ ├── .env.example\
│ └── requirements.txt\
│\
├── frontend/\
│ ├── src/\
│ │ ├── components/\
│ │ ├── pages/\
│ │ │ ├── auth/\
│ │ │ ├── seeker/\
│ │ │ ├── recruiter/\
│ │ │ └── admin/\
│ │ ├── services/\
│ │ ├── hooks/\
│ │ └── types/\
│ └── package.json\
│\
├── .gitignore\
└── README.md

## Running Locally

### Prerequisites

- Python 3.10+

- Node.js and npm

- MongoDB Atlas account

### 1. Clone the Repository

git clone \<repository-url\>\
cd rolewise

### 2. Backend Setup

cd backend\
python -m venv .venv

Activate the virtual environment:

- **Windows (PowerShell/CMD):** .venv\\Scripts\\activate

- **macOS/Linux:** source .venv/bin/activate

Install dependencies:

python -m pip install -r requirements.txt

Create a .env file inside backend/ using the following configuration:

MONGODB_URI=your_mongodb_connection_string\
MONGODB_DB_NAME=rolewise\
JWT_SECRET=your_long_random_secret\
JWT_ALGORITHM=HS256

Start the FastAPI server:

uvicorn app.main:app \--reload \--port 8000

Interactive API documentation: http://127.0.0.1:8000/docs

### 3. Frontend Setup

Open a new terminal:

cd frontend\
npm install\
npm run dev

Open the application at: http://localhost:5173
# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Connecting to the backend

The frontend calls the FastAPI routes in `../backend/app/routes/`. Set the API origin in
`frontend/.env.local`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start MongoDB and configure the backend's required environment values in
`backend/.env` (see `backend/.env.example`; use your own database URI and a strong,
private JWT secret). From the repository root, start the backend and frontend in
separate terminals:

```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

```powershell
cd frontend
npm install
npm run dev
```

The backend allows the Vite origins `http://localhost:5173` and
`http://127.0.0.1:5173` by default. Its interactive API documentation is available at
`http://localhost:8000/docs`. Authenticated requests use the access token returned by
the backend's login/register routes. Password-reset email delivery, Google sign-in,
notifications, and company-profile routes are not implemented by the current backend.
