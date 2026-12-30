import axios from 'axios'

export type UserRole = 'seeker' | 'recruiter' | 'admin'

export interface AuthUser {
  id?: string
  email: string
  role: UserRole
  name?: string
  full_name?: string
}

export interface ResumeRecord {
  id?: string
  filename?: string
  file_name?: string
  size?: number
  score?: number
  overall_score?: number
  skills?: string[]
  extracted_skills?: string[]
  suggestions?: string[]
  improvements?: string[]
  preview_url?: string
  download_url?: string
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

const TOKEN_KEY = 'rolewise_access_token'
const USER_KEY = 'rolewise_user'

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
    const user = (data ?? null) as AuthUser | null
    if (user?.email) {
      setSession(token, user)
      return user
    }
    return getStoredUser()
  } catch {
    clearSession()
    return null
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
  return (data?.resume || data?.data || data) as ResumeRecord
}

export async function getLatestResumeApi(): Promise<ResumeRecord | null> {
  try {
    const { data } = await api.get('/api/resumes/latest')
    return (data?.resume || data?.data || data || null) as ResumeRecord | null
  } catch {
    return null
  }
}
