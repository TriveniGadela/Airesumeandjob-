import axios from 'axios'

export type UserRole = 'seeker' | 'recruiter' | 'admin'

export interface User {
  id: string
  full_name: string
  email: string
  role: UserRole
  status?: string
  profile?: Record<string, unknown>
}

export interface AuthResponse {
  access_token: string
  token_type: 'bearer'
  user: User
}

export interface Job {
  id: string
  recruiter_id?: string
  title: string
  company: string
  team?: string
  location: string
  work_mode: 'Remote' | 'Hybrid' | 'Onsite'
  employment_type: string
  salary_min?: number | null
  salary_max?: number | null
  description?: string
  required_skills: string[]
  preferred_skills?: string[]
  status: 'open' | 'draft' | 'closed' | 'flagged'
  created_at?: string
}

export interface JobMatch extends Omit<Job, 'status' | 'required_skills'> {
  match: {
    overall_score: number
    semantic_score: number
    skill_score: number
    matched_skills: string[]
    missing_skills: string[]
    improvement_suggestions: string[]
  }
}

export interface Resume {
  id: string
  filename: string
  file_size: number
  skills: string[]
  uploaded_at: string
}

export interface Application {
  id: string
  job_id: string
  recruiter_id: string
  seeker_id: string
  candidate_name: string
  job_title: string
  company: string
  resume_filename: string
  resume_skills: string[]
  match_score: number
  matched_skills: string[]
  missing_skills: string[]
  status: 'Submitted' | 'In review' | 'Shortlisted' | 'Interview' | 'Hired' | 'Rejected'
  applied_at: string
  updated_at: string
}

export interface AdminOverview {
  users_count: number
  recruiters_count: number
  jobs_count: number
  flagged_jobs_count: number
  applications_count: number
  resumes_analyzed_count: number
}

export interface CandidateComparison {
  job_title: string
  candidates: Array<{
    id: string
    candidate_name: string
    match_score: number
    status: Application['status']
  }>
  evidence_matrix: Array<{
    criterion: string
    candidates: Record<string, 'Evidenced' | 'Not listed'>
  }>
}

const TOKEN_KEY = 'rolewise.access_token'
export const SESSION_CLEARED_EVENT = 'rolewise:session-cleared'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(undefined, (error: unknown) => {
  if (
    axios.isAxiosError(error) &&
    error.response?.status === 401 &&
    !/\/api\/auth\/(login|register)$/.test(error.config?.url ?? '')
  ) {
    clearAccessToken()
  }
  return Promise.reject(error)
})

export function saveAccessToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY)
  window.dispatchEvent(new Event(SESSION_CLEARED_EVENT))
}

export function hasAccessToken() {
  return localStorage.getItem(TOKEN_KEY) !== null
}

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ detail?: unknown }>(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail !== undefined) return JSON.stringify(detail) ?? String(detail)
    return error.message
  }
  return error instanceof Error ? error.message : 'An unexpected error occurred'
}

export const authApi = {
  login: (payload: { email: string; password: string }) =>
    api.post<AuthResponse>('/api/auth/login', payload).then(({ data }) => data),
  register: (payload: { full_name: string; email: string; password: string; role: Exclude<UserRole, 'admin'> }) =>
    api.post<AuthResponse>('/api/auth/register', payload).then(({ data }) => data),
  me: () => api.get<User>('/api/auth/me').then(({ data }) => data),
  logout: () => api.post<{ message: string }>('/api/auth/logout').then(({ data }) => data),
  forgotPassword: (email: string) =>
    api.post<{ message: string }>('/api/auth/forgot-password', { email }).then(({ data }) => data),
  updateProfile: (payload: {
    full_name?: string
    title?: string
    location?: string
    portfolio?: string
    years_experience?: number
    target_role?: string
    employment_type?: string
    work_arrangement?: string
    salary_min?: number
    salary_max?: number
  }) => api.put<{ id: string; full_name: string; profile: Record<string, unknown> }>('/api/auth/profile', payload).then(({ data }) => data),
}

export const jobsApi = {
  list: (params?: { status?: string; search?: string; work_mode?: string }) =>
    api.get<Job[]>('/api/jobs/', { params }).then(({ data }) => data),
  matches: () => api.get<JobMatch[]>('/api/jobs/matches').then(({ data }) => data),
  saved: () => api.get<Job[]>('/api/jobs/saved/mine').then(({ data }) => data),
  toggleSaved: (jobId: string) =>
    api.post<{ saved: boolean }>(`/api/jobs/${jobId}/save`).then(({ data }) => data),
  create: (payload: {
    title: string
    company: string
    team?: string
    location: string
    work_mode: Job['work_mode']
    employment_type: string
    salary_min?: number
    salary_max?: number
    description: string
    required_skills: string[]
    preferred_skills: string[]
    status: 'open' | 'draft'
  }) => api.post<{ id: string; status: string }>('/api/jobs/', payload).then(({ data }) => data),
}

export const resumesApi = {
  latest: () => api.get<Resume>('/api/resumes/latest').then(({ data }) => data),
  upload: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<{ filename: string; skills_count: number; skills: string[]; uploaded_at: string }>(
      '/api/resumes/upload',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    ).then(({ data }) => data)
  },
}

export const applicationsApi = {
  apply: (jobId: string) =>
    api.post<{ id: string; status: Application['status']; match_score: number }>(
      `/api/applications/jobs/${jobId}/apply`,
    ).then(({ data }) => data),
  mine: () => api.get<Application[]>('/api/applications/mine').then(({ data }) => data),
  forJob: (jobId: string) =>
    api.get<Application[]>(`/api/applications/job/${jobId}`).then(({ data }) => data),
  updateStatus: (applicationId: string, status: Application['status']) =>
    api.patch<{ id: string; status: Application['status'] }>(
      `/api/applications/${applicationId}/status`,
      { status },
    ).then(({ data }) => data),
  compare: (jobId: string, applicationIds: string[]) =>
    api.post<CandidateComparison>('/api/applications/compare', { job_id: jobId, application_ids: applicationIds })
      .then(({ data }) => data),
}

export const adminApi = {
  overview: () => api.get<AdminOverview>('/api/admin/overview').then(({ data }) => data),
  users: () => api.get<User[]>('/api/admin/users').then(({ data }) => data),
  jobs: () => api.get<Job[]>('/api/admin/jobs').then(({ data }) => data),
  applications: () => api.get<Application[]>('/api/admin/applications').then(({ data }) => data),
}
