import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Bell, BriefcaseBusiness, Building2, Clock3, Edit3, FileText, Heart, LayoutDashboard, LogOut, Menu, Search, Settings, Sparkles, Upload, UserRound, Users, X } from 'lucide-react'
import { jobs } from './mock'
import {
  computeResumeScore,
  extractMatchPercent,
  fetchCurrentUser,
  getAdminOverviewApi,
  getJobApplicantsApi,
  getJobMatchesApi,
  getLatestResumeApi,
  getMyApplicationsApi,
  getNotificationsApi,
  getSavedJobsApi,
  getStoredUser,
  listJobsApi,
  logoutBackendSession,
} from './services/api'

type Role = 'seeker' | 'recruiter' | 'admin'

export function formatApiError(err: any, fallback = 'Request failed'): string {
  const detail = err?.response?.data?.detail ?? err?.detail
  if (Array.isArray(detail)) {
    return detail
      .map((item: any) =>
        typeof item === 'string'
          ? item
          : item?.msg
            ? `${Array.isArray(item.loc) ? `${item.loc.slice(-1)[0]}: ` : ''}${item.msg}`
            : JSON.stringify(item),
      )
      .join(' • ')
  }
  if (detail && typeof detail === 'object') {
    return detail.msg || detail.message || JSON.stringify(detail)
  }
  if (typeof detail === 'string' && detail.trim()) return detail
  if (typeof err?.message === 'string' && err.message.trim()) return err.message
  return fallback
}

function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white">
        <Sparkles size={18} />
      </div>
      <span className={`text-xl font-black ${light ? 'text-white' : 'text-slate-900'}`}>Rolewise</span>
    </div>
  )
}

const seekerLinks = [
  ['Dashboard', '/seeker/dashboard', LayoutDashboard],
  ['My Profile', '/seeker/profile', UserRound],
  ['Resume', '/seeker/resume', FileText],
  ['Resume Analysis', '/seeker/resume-analysis', Sparkles],
  ['Missing Skills', '/seeker/missing-skills', Sparkles],
  ['Job Recommendations', '/seeker/recommendations', BriefcaseBusiness],
  ['Saved Jobs', '/seeker/saved-jobs', Heart],
  ['Applications', '/seeker/applications', Clock3],
  ['Notifications', '/seeker/notifications', Bell],
  ['Settings', '/seeker/settings', Settings],
] as const

const recruiterLinks = [
  ['Dashboard', '/recruiter/dashboard', LayoutDashboard],
  ['Company Profile', '/recruiter/company', Building2],
  ['Manage Jobs', '/recruiter/jobs', BriefcaseBusiness],
  ['Create Job', '/recruiter/jobs/create', Edit3],
  ['Applicants', '/recruiter/applications', Users],
  ['Candidate Compare', '/recruiter/compare', UserRound],
  ['Notifications', '/recruiter/notifications', Bell],
  ['Settings', '/recruiter/settings', Settings],
] as const

const adminLinks = [
  ['Dashboard', '/admin/dashboard', LayoutDashboard],
  ['Users', '/admin/users', Users],
  ['Recruiters', '/admin/recruiters', Building2],
  ['Jobs', '/admin/jobs', BriefcaseBusiness],
  ['Applications', '/admin/applications', FileText],
  ['Analytics', '/admin/analytics', Sparkles],
] as const

function extractArray(payload: any): any[] {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.items)) return payload.items
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.results)) return payload.results
  if (Array.isArray(payload?.jobs)) return payload.jobs
  if (Array.isArray(payload?.applications)) return payload.applications
  return []
}

async function fetchRecruiterJobsSafe(userId?: string): Promise<any[]> {
  const list = extractArray(await listJobsApi())
  if (!userId || list.length === 0) return list

  const matchesOwner = (j: any) => {
    const ownerId =
      j?.recruiter_id ??
      j?.owner_id ??
      j?.created_by ??
      j?.created_by_id ??
      j?.posted_by ??
      j?.user_id ??
      j?.recruiter?.id ??
      j?.owner?.id
    if (!ownerId) return null
    return String(ownerId) === String(userId)
  }

  const flags = list.map(matchesOwner)
  if (flags.some((f) => f !== null)) {
    const owned = list.filter((_, idx) => flags[idx] === true)
    return owned.length > 0 ? owned : list
  }
  return list
}

async function fetchRecruiterApplicationsSafe(ownedJobs: any[]): Promise<any[]> {
  const jobIds = ownedJobs.map((j: any) => String(j?.id ?? j?._id ?? '')).filter(Boolean)
  if (jobIds.length === 0) return []

  const results = await Promise.all(
    jobIds.map(async (jid) => {
      const apps = extractArray(await getJobApplicantsApi(jid))
      return apps.map((a: any) => ({
        ...a,
        job_id: a?.job_id ?? a?.jobId ?? jid,
      }))
    }),
  )
  return results.flat()
}

export function DashboardLayout({ role, children }: { role: Role; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const storedUser = getStoredUser()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    let active = true
    getNotificationsApi()
      .then((list) => {
        if (!active) return
        const items = extractArray(list)
        setUnreadCount(items.filter((n: any) => !n?.is_read && !n?.read).length)
      })
      .catch(() => {
        if (active) setUnreadCount(0)
      })
    return () => {
      active = false
    }
  }, [])

  const links = role === 'seeker' ? seekerLinks : role === 'recruiter' ? recruiterLinks : adminLinks

  const initials = (storedUser?.full_name || storedUser?.name || storedUser?.email || 'RW')
    .split(/[\s@]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase())
    .join('')

  async function handleLogout() {
    await logoutBackendSession()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 bg-white p-5 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between">
          <Logo />
          <button className="lg:hidden" onClick={() => setOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <nav className="mt-8 space-y-1">
          {links.map(([label, href, Icon]) => (
            <NavLink
              key={href}
              to={href}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-bold ${
                  isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon size={18} />
                {label}
              </span>
              {label === 'Notifications' && unreadCount > 0 && (
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[11px] font-black text-white">{unreadCount}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={handleLogout}
          className="absolute bottom-5 left-5 right-5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-50"
        >
          <LogOut size={18} />
          Log out
        </button>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur">
          <button className="lg:hidden" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <div className="hidden items-center gap-2 text-sm text-slate-500 md:flex">
            <Search size={16} /> Search Rolewise
          </div>
          <div className="flex items-center gap-3">
            <NavLink to={`/${role}/notifications`} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-50">
              <Bell size={19} />
              {unreadCount > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-indigo-500" />}
            </NavLink>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-xs font-black text-indigo-700">{initials}</div>
          </div>
        </header>
        <main className="p-5 md:p-8">{children}</main>
      </div>
    </div>
  )
}

function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-indigo-600">{subtitle || 'Workspace'}</p>
        <h1 className="mt-1 text-3xl font-black text-slate-950">{title}</h1>
      </div>
      {action}
    </div>
  )
}

export function SeekerDashboard() {
  const navigate = useNavigate()
  const storedUser = getStoredUser()
  const displayName = (storedUser?.full_name || storedUser?.name || storedUser?.email?.split('@')[0] || 'there').split(' ')[0]

  const [profileCompletion, setProfileCompletion] = useState(0)
  const [matchingJobs, setMatchingJobs] = useState<any[]>([])
  const [savedJobsCount, setSavedJobsCount] = useState(0)
  const [applicationsCount, setApplicationsCount] = useState(0)
  const [resumeScore, setResumeScore] = useState(0)
  const [isScoreEstimated, setIsScoreEstimated] = useState(false)

  useEffect(() => {
    let active = true

    const userEmail = storedUser?.email || ''
    const profileStorageKey = `rolewise_seeker_profile_${userEmail || 'default'}`
    let cached: Record<string, any> = {}
    try {
      cached = JSON.parse(localStorage.getItem(profileStorageKey) || '{}')
    } catch {
      cached = {}
    }

    fetchCurrentUser().then((rawUser: any) => {
      if (!active) return
      const u = rawUser?.profile || rawUser?.data || rawUser?.user || rawUser || {}
      const pick = (backendVal: any, cachedVal: any, fallback: any = '') => {
        if (Array.isArray(backendVal) && backendVal.length > 0) return backendVal
        if (typeof backendVal === 'string' && backendVal.trim().length > 0) return backendVal
        if (Array.isArray(cachedVal) && cachedVal.length > 0) return cachedVal
        if (typeof cachedVal === 'string' && cachedVal.trim().length > 0) return cachedVal
        return fallback
      }

      const fields = [
        pick(u.full_name ?? u.name, cached.fullName, storedUser?.full_name || storedUser?.name),
        pick(u.email, cached.email, storedUser?.email),
        pick(u.phone, cached.phone, storedUser?.phone),
        pick(u.location, cached.location, storedUser?.location),
        pick(u.education, cached.education, storedUser?.education),
        pick(u.experience, cached.experience, storedUser?.experience),
        pick(u.summary, cached.summary, storedUser?.summary),
        pick(u.skills, cached.skills, storedUser?.skills),
      ]
      const filled = fields.filter((v) => (Array.isArray(v) ? v.length > 0 : String(v || '').trim().length > 0)).length
      setProfileCompletion(Math.round((filled / fields.length) * 100))
      if (typeof u.applications_count === 'number') {
        setApplicationsCount(u.applications_count)
      }
    })

    getLatestResumeApi().then((r) => {
      if (!active || !r) return
      const result = computeResumeScore(r)
      setResumeScore(result.score)
      setIsScoreEstimated(result.isEstimated)
    })

    getJobMatchesApi().then((list) => {
      if (!active) return
      setMatchingJobs(Array.isArray(list) ? list : [])
    })

    getSavedJobsApi().then((list) => {
      if (!active) return
      setSavedJobsCount(Array.isArray(list) ? list.length : 0)
    })

    getMyApplicationsApi().then((list) => {
      if (!active) return
      setApplicationsCount(Array.isArray(list) ? list.length : 0)
    })

    return () => {
      active = false
    }
  }, [])

  const stats = [
    ['Profile completion', `${profileCompletion}%`, profileCompletion >= 75 ? 'Ready' : 'Update'],
    ['Matching jobs', String(matchingJobs.length), 'Live'],
    ['Applications', String(applicationsCount), 'Live'],
    ['Saved jobs', String(savedJobsCount), 'Live'],
  ]

  const chart = [
    { m: 'Jan', v: 22 },
    { m: 'Feb', v: 28 },
    { m: 'Mar', v: 31 },
    { m: 'Apr', v: 38 },
    { m: 'May', v: 46 },
    { m: 'Jun', v: Math.max(52, matchingJobs.length) },
  ]

  const recommended = matchingJobs.length > 0 ? matchingJobs.slice(0, 3) : jobs.slice(0, 3)
  const scoreLabel =
    resumeScore >= 80 ? (isScoreEstimated ? 'Estimated · Strong' : 'Excellent') : resumeScore >= 50 ? (isScoreEstimated ? 'Estimated · Good' : 'Good') : resumeScore > 0 ? 'Fair' : 'Needs upload'

  return (
    <>
      <PageHeader
        title={`Good morning, ${displayName}`}
        subtitle="Job seeker dashboard"
        action={
          <button type="button" onClick={() => navigate('/seeker/resume')} className="btn btn-primary">
            <Upload size={16} /> Upload resume
          </button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, val, delta]) => (
          <div key={label} className="card p-5">
            <p className="text-sm font-bold text-slate-500">{label}</p>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-3xl font-black">{val}</p>
              <span className="badge bg-emerald-50 text-emerald-700">{delta}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="card p-5">
          <h2 className="font-black">Matching activity</h2>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart}>
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="m" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="v" stroke="#6366f1" strokeWidth={3} fill="url(#grad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-black">Resume strength</h2>
          <div className="mt-5 grid place-items-center">
            <div className="grid h-36 w-36 place-items-center rounded-full p-3" style={{ background: `conic-gradient(#6366f1 ${resumeScore * 3.6}deg, #e0e7ff 0deg)` }}>
              <div className="grid h-full w-full place-items-center rounded-full bg-white text-center">
                <div>
                  <p className="text-3xl font-black">{resumeScore}</p>
                  <p className="text-xs text-slate-400">{scoreLabel}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <PageHeader title="Recommended for you" subtitle="Fresh matches" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {recommended.map((j: any, idx: number) => {
          const title = j.title || j.role || 'Role'
          const company = j.company || j.company_name || 'Company'
          const location = j.location || 'Remote'
          const match = extractMatchPercent(j)
          const logo = j.logo || String(company).slice(0, 2).toUpperCase()
          const skills: string[] = Array.isArray(j.skills) ? j.skills : []
          return (
            <div key={j.id || j._id || idx} className="card p-5">
              <div className="flex justify-between">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-xs font-black text-white">{logo}</div>
                <span className="text-lg font-black text-emerald-600">{match}%</span>
              </div>
              <h3 className="mt-4 font-black">{title}</h3>
              <p className="mt-1 text-sm text-slate-500">
                {company} · {location}
              </p>
              <div className="mt-4 flex gap-2">
                {skills.slice(0, 2).map((s) => (
                  <span key={s} className="badge bg-indigo-50 text-indigo-700">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

export function RecruiterDashboard() {
  const storedUser = getStoredUser()
  const rawStored = storedUser as Record<string, any> | null
  const userId = rawStored?.id || rawStored?._id || rawStored?.user_id

  const [loading, setLoading] = useState(true)
  const [recruiterJobs, setRecruiterJobs] = useState<any[]>([])
  const [applications, setApplications] = useState<any[]>([])

  useEffect(() => {
    let active = true
    setLoading(true)

    ;(async () => {
      try {
        const current = (await fetchCurrentUser().catch(() => storedUser)) as Record<string, any> | null
        const resolvedId = current?.id || current?._id || current?.user_id || userId

        const ownedJobs = await fetchRecruiterJobsSafe(resolvedId)
        if (!active) return
        setRecruiterJobs(ownedJobs)

        const apps = await fetchRecruiterApplicationsSafe(ownedJobs)
        if (!active) return
        setApplications(apps)
      } finally {
        if (active) setLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [userId])

  const openJobsCount = recruiterJobs.filter((j: any) => {
    const status = String(j?.status || 'open').toLowerCase()
    return status !== 'closed' && status !== 'archived' && status !== 'draft'
  }).length

  const newApplicantsCount =
    applications.filter((a: any) => {
      const status = String(a?.status || 'applied').toLowerCase()
      return status === 'applied' || status === 'new' || status === 'submitted'
    }).length || applications.length

  const underReviewCount = applications.filter((a: any) => {
    const status = String(a?.status || '').toLowerCase()
    return status === 'reviewing' || status === 'under_review' || status === 'in_review'
  }).length

  const shortlistedCount = applications.filter((a: any) => {
    const status = String(a?.status || '').toLowerCase()
    return status === 'shortlisted' || status === 'interview' || status === 'accepted'
  }).length

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const activityByDay = new Map<string, number>(dayNames.map((d) => [d, 0]))
  for (const app of applications) {
    const rawDate = app?.created_at || app?.applied_at || app?.updated_at
    const dt = rawDate ? new Date(rawDate) : null
    if (dt && !Number.isNaN(dt.getTime())) {
      const idx = dt.getDay() - 1
      if (idx >= 0 && idx < 6) {
        const key = dayNames[idx]
        activityByDay.set(key, (activityByDay.get(key) || 0) + 1)
      }
    }
  }
  const chart = dayNames.map((n) => ({ n, v: activityByDay.get(n) || 0 }))

  const recentApplicants = [...applications]
    .sort((a: any, b: any) => {
      const ta = new Date(a?.created_at || a?.applied_at || 0).getTime()
      const tb = new Date(b?.created_at || b?.applied_at || 0).getTime()
      return tb - ta
    })
    .slice(0, 5)

  const jobTitleMap = new Map<string, string>(recruiterJobs.map((j: any) => [String(j?.id ?? j?._id ?? ''), j?.title || j?.role || 'Role']))

  return (
    <>
      <PageHeader
        title="Recruitment overview"
        subtitle="Recruiter dashboard"
        action={
          <NavLink to="/recruiter/jobs/create" className="btn btn-primary">
            Create job
          </NavLink>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Open jobs', loading ? '…' : String(openJobsCount)],
          ['New applicants', loading ? '…' : String(newApplicantsCount)],
          ['Under review', loading ? '…' : String(underReviewCount)],
          ['Shortlisted', loading ? '…' : String(shortlistedCount)],
        ].map(([l, v]) => (
          <div key={l} className="card p-5">
            <p className="text-sm font-bold text-slate-500">{l}</p>
            <p className="mt-3 text-3xl font-black">{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-black">Hiring activity</h2>
          <div className="mt-5 h-72">
            {loading ? (
              <div className="grid h-full place-items-center text-sm text-slate-400">Loading activity…</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="n" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="v" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-black">Recent applicants</h2>
          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="py-8 text-center text-sm text-slate-400">Loading applicants…</p>
            ) : recentApplicants.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
                <p className="text-sm font-bold text-slate-700">No applicants yet</p>
                <p className="mt-1 text-xs text-slate-500">Publish a job and have a job seeker apply to see real candidates here.</p>
              </div>
            ) : (
              recentApplicants.map((app: any, idx: number) => {
                const name = app?.applicant_name || app?.candidate_name || app?.user?.full_name || app?.user?.email || 'Applicant'
                const jid = String(app?.job_id ?? app?.jobId ?? '')
                const roleTitle = app?.job_title || jobTitleMap.get(jid) || 'Role'
                const match = extractMatchPercent(app)
                const initials =
                  String(name)
                    .split(/[\s@]/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p: string) => p[0]?.toUpperCase())
                    .join('') || 'AP'
                return (
                  <div key={app?.id || app?._id || idx} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-xs font-black text-indigo-700">{initials}</div>
                      <div>
                        <p className="text-sm font-black">{name}</p>
                        <p className="text-xs text-slate-500">{roleTitle}</p>
                      </div>
                    </div>
                    <span className="text-sm font-black text-indigo-600">{match}%</span>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export function AdminDashboard() {
  const [overview, setOverview] = useState<Record<string, any> | null>(null)

  useEffect(() => {
    let active = true
    getAdminOverviewApi().then((data) => {
      if (!active || !data) return
      setOverview(data?.overview || data?.data || data)
    })
    return () => {
      active = false
    }
  }, [])

  const totalUsers = overview?.total_users ?? overview?.users_count ?? 0
  const recruiters = overview?.recruiters ?? overview?.recruiters_count ?? 0
  const seekers =
    overview?.job_seekers ??
    overview?.seekers ??
    overview?.seekers_count ??
    Math.max(0, Number(totalUsers) - Number(recruiters))
  const applications = overview?.total_applications ?? overview?.applications_count ?? 0

  const chart = [
    { n: 'Jan', u: 620, j: 180 },
    { n: 'Feb', u: 740, j: 210 },
    { n: 'Mar', u: 880, j: 260 },
    { n: 'Apr', u: 1020, j: 300 },
    { n: 'May', u: 1180, j: 345 },
    { n: 'Jun', u: 1320, j: 390 },
  ]
  return (
    <>
      <PageHeader title="Platform overview" subtitle="Admin dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Total users', String(totalUsers)],
          ['Job seekers', String(seekers)],
          ['Recruiters', String(recruiters)],
          ['Applications', String(applications)],
        ].map(([l, v]) => (
          <div key={l} className="card p-5">
            <p className="text-sm font-bold text-slate-500">{l}</p>
            <p className="mt-3 text-3xl font-black">{v}</p>
          </div>
        ))}
      </div>
      <div className="card mt-5 p-5">
        <h2 className="font-black">Platform growth</h2>
        <div className="mt-5 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="n" />
              <YAxis />
              <Tooltip />
              <Area type="monotone" dataKey="u" stroke="#6366f1" fill="#eef2ff" strokeWidth={3} />
              <Area type="monotone" dataKey="j" stroke="#10b981" fill="#ecfdf5" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  )
}
