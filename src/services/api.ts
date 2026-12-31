import axios from 'axios'

export type UserRole = 'seeker' | 'recruiter' | 'admin'

export interface AuthUser {
  id?: string
  email: string
  role: UserRole
  name?: string
  full_name?: string
  phone?: string
  location?: string
  education?: string
  experience?: string
  summary?: string
  skills?: string | string[]
  applications_count?: number
}

export interface ResumeRecord {
  id?: string
  filename?: string
  file_name?: string
  size?: number
  raw_text?: string
  score?: number
  overall_score?: number
  resume_score?: number
  ats_score?: number
  skills?: string[]
  extracted_skills?: string[]
  suggestions?: string[]
  improvements?: string[]
  preview_url?: string
  download_url?: string
  analysis?: {
    score?: number
    overall_score?: number
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

const TOKEN_KEY = 'rolewise_access_token'
const USER_KEY = 'rolewise_user'

export function extractScore(record: any): number {
  if (!record || typeof record !== 'object') return 0
  const raw =
    record.score ??
    record.overall_score ??
    record.resume_score ??
    record.ats_score ??
    record.analysis?.score ??
    record.analysis?.overall_score ??
    record.data?.score ??
    record.data?.overall_score ??
    0
  const num = typeof raw === 'object' ? (raw?.overall_score ?? raw?.semantic_score ?? 0) : Number(raw)
  if (!Number.isFinite(num)) return 0
  return Math.max(0, Math.min(100, Math.round(num)))
}

export function extractMatchPercent(job: any): number {
  const raw = job?.match ?? job?.match_score ?? job?.score ?? 0
  if (typeof raw === 'object' && raw !== null) {
    const val = Number(raw.overall_score ?? raw.semantic_score ?? raw.skill_score ?? 0)
    return Number.isFinite(val) ? Math.max(0, Math.min(100, Math.round(val))) : 0
  }
  const num = Number(raw)
  return Number.isFinite(num) ? Math.max(0, Math.min(100, Math.round(num))) : 0
}

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export async function loginWithEmail(email: string, password: string) {
  const { data } = await api.post('/api/auth/login', { email, password })
  if (data?.access_token && data?.user) {
    setSession(data.access_token, data.user)
  }
  return data
}

export async function registerWithEmail(
  fullName: string,
  email: string,
  password: string,
  role: 'seeker' | 'recruiter',
) {
  const { data } = await api.post('/api/auth/register', {
    full_name: fullName,
    email,
    password,
    role,
  })
  if (data?.access_token && data?.user) {
    setSession(data.access_token, data.user)
  }
  return data
}

export async function loginWithGoogleIdToken(idToken: string, role: 'seeker' | 'recruiter' = 'seeker') {
  const { data } = await api.post('/api/auth/google', { credential: idToken, role })
  if (data?.access_token && data?.user) {
    setSession(data.access_token, data.user)
  }
  return data
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const token = getAccessToken()
  if (!token) return null
  try {
    const { data } = await api.get('/api/auth/me')
    const user = (data?.user || data || null) as AuthUser | null
    if (user?.email) {
      setSession(token, user)
      return user
    }
    return getStoredUser()
  } catch (err: any) {
    const status = err?.response?.status
    if (status === 401 || status === 403) {
      clearSession()
      return null
    }
    return getStoredUser()
  }
}

export async function logoutBackendSession() {
  try {
    await api.post('/api/auth/logout')
  } finally {
    clearSession()
  }
}

export async function uploadResumeApi(file: File): Promise<ResumeRecord> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post('/api/resumes/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  const record = (data?.resume || data?.data || data) as ResumeRecord
  return {
    ...record,
    score: extractScore(record),
  }
}

export async function getLatestResumeApi(): Promise<ResumeRecord | null> {
  try {
    const { data } = await api.get('/api/resumes/latest')
    const record =
      data?.resume ||
      data?.data ||
      (Array.isArray(data?.resumes) ? data.resumes[0] : null) ||
      (Array.isArray(data) ? data[0] : data) ||
      null
    if (!record) return null
    return {
      ...record,
      score: extractScore(record),
    } as ResumeRecord
  } catch {
    return null
  }
}

export interface ProfilePayload {
  full_name?: string
  phone?: string
  location?: string
  education?: string
  experience?: string
  summary?: string
  skills?: string
}

export async function updateProfileApi(payload: ProfilePayload) {
  const { data } = await api.put('/api/auth/profile', payload)
  const token = getAccessToken()
  if (token && data) {
    setSession(token, data?.user || data)
  }
  return data
}

export async function getJobMatchesApi() {
  try {
    const { data } = await api.get('/api/jobs/matches')
    return Array.isArray(data) ? data : data?.jobs || data?.matches || []
  } catch {
    return []
  }
}

export async function getSavedJobsApi() {
  try {
    const { data } = await api.get('/api/jobs/saved/mine')
    return Array.isArray(data) ? data : data?.jobs || data?.saved_jobs || []
  } catch {
    return []
  }
}

export function computeResumeScore(record: ResumeRecord | null | undefined): {
  score: number
  isEstimated: boolean
} {
  if (!record) return { score: 0, isEstimated: false }
  const backendScore = extractScore(record)
  if (backendScore > 0) return { score: backendScore, isEstimated: false }

  const skills = record.skills || record.extracted_skills || []
  const skillCount = skills.length
  const rawText = String(record.raw_text || '').trim()
  const textLen = rawText.length
  const sizeKb = Number((record as any).file_size || record.size || 0) / 1024

  const base = textLen > 0 ? 25 : 10
  const skillPoints = Math.min(skillCount, 12) * 4.5
  const textPoints = Math.min(20, Math.floor(textLen / 250))
  const sizePoints = sizeKb > 0 ? Math.min(6, Math.round(sizeKb / 60)) : 0

  const estimatedScore = Math.max(15, Math.min(96, Math.round(base + skillPoints + textPoints + sizePoints)))
  return { score: estimatedScore, isEstimated: true }
}

export async function listJobsApi() {
  try {
    const { data } = await api.get('/api/jobs/')
    return Array.isArray(data) ? data : data?.jobs || data?.items || []
  } catch {
    return []
  }
}

export async function createJobApi(payload: Record<string, any>) {
  const { data } = await api.post('/api/jobs/', payload)
  return data
}

export async function toggleSaveJobApi(jobId: string) {
  const { data } = await api.post(`/api/jobs/${jobId}/save`)
  return data
}

export async function applyToJobApi(jobId: string) {
  const { data } = await api.post(`/api/applications/jobs/${jobId}/apply`)
  return data
}

export async function getMyApplicationsApi() {
  try {
    const { data } = await api.get('/api/applications/mine')
    return Array.isArray(data) ? data : data?.applications || data?.items || []
  } catch {
    return []
  }
}

export async function getJobApplicantsApi(jobId: string) {
  try {
    const { data } = await api.get(`/api/applications/job/${jobId}`)
    return Array.isArray(data) ? data : data?.applications || data?.applicants || []
  } catch {
    return []
  }
}

export async function updateApplicationStatusApi(applicationId: string, status: string) {
  const { data } = await api.patch(`/api/applications/${applicationId}/status`, { status })
  return data
}

export async function compareCandidatesApi(applicationIds: string[]) {
  const { data } = await api.post('/api/applications/compare', { application_ids: applicationIds })
  return data
}

export async function getAdminOverviewApi() {
  try {
    const { data } = await api.get('/api/admin/overview')
    return data
  } catch {
    return null
  }
}

export async function getAdminUsersApi() {
  try {
    const { data } = await api.get('/api/admin/users')
    return Array.isArray(data) ? data : data?.users || data?.items || []
  } catch {
    return []
  }
}

export async function updateAdminUserApi(userId: string, payload: Record<string, any>) {
  const { data } = await api.patch(`/api/admin/users/${userId}`, payload)
  return data
}

export async function verifyRecruiterApi(
  recruiterId: string,
  verificationStatus: 'Verified' | 'Pending' | 'Rejected' = 'Verified',
) {
  const { data } = await api.patch(`/api/admin/recruiters/${recruiterId}/verify`, {
    verification_status: verificationStatus,
  })
  return data
}


export async function getAdminJobsApi() {
  try {
    const { data } = await api.get('/api/admin/jobs')
    return Array.isArray(data) ? data : data?.jobs || data?.items || []
  } catch {
    return []
  }
}

export type AdminJobStatus = 'open' | 'draft' | 'closed' | 'flagged'

export async function moderateAdminJobApi(jobId: string, status: AdminJobStatus) {
  const { data } = await api.patch(`/api/admin/jobs/${jobId}/moderate`, { status })
  return data
}


export async function getAdminApplicationsApi() {
  try {
    const { data } = await api.get('/api/admin/applications')
    return Array.isArray(data) ? data : data?.applications || data?.items || []
  } catch {
    return []
  }
}

export async function getNotificationsApi() {
  try {
    const { data } = await api.get('/api/notifications/')
    return Array.isArray(data) ? data : data?.notifications || data?.items || []
  } catch {
    return []
  }
}

export async function markNotificationReadApi(notificationId: string) {
  const { data } = await api.patch(`/api/notifications/${notificationId}/read`)
  return data
}

export async function markAllNotificationsReadApi() {
  const { data } = await api.patch('/api/notifications/read-all')
  return data
}
