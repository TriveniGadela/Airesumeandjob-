import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Bell, BriefcaseBusiness, Building2, Clock3, Edit3, FileText, Heart, LayoutDashboard, LogOut, Menu, Search, Settings, Sparkles, Upload, UserRound, Users, X } from 'lucide-react'
import { candidates, jobs } from './mock'
import { getStoredUser, logoutBackendSession } from './services/api'

type Role = 'seeker' | 'recruiter' | 'admin'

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

export function DashboardLayout({ role, children }: { role: Role; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const storedUser = getStoredUser()
  const links = role === 'seeker' ? seekerLinks : role === 'recruiter' ? recruiterLinks : adminLinks

  const initials = (storedUser?.full_name || storedUser?.name || storedUser?.email || 'RW')
    .split(/[\s@]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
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
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold ${
                  isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'
                }`
              }
            >
              <Icon size={18} />
              {label}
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
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-indigo-500" />
            </NavLink>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-xs font-black text-indigo-700">
              {initials}
            </div>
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
  const storedUser = getStoredUser()
  const displayName = (storedUser?.full_name || storedUser?.name || storedUser?.email?.split('@')[0] || 'there').split(' ')[0]

  const stats = [
    ['Profile completion', '78%', '+8%'],
    ['Matching jobs', '24', '+5'],
    ['Applications', '8', '+2'],
    ['Saved jobs', '12', '+3'],
  ]
  const chart = [
    { m: 'Jan', v: 22 },
    { m: 'Feb', v: 28 },
    { m: 'Mar', v: 31 },
    { m: 'Apr', v: 38 },
    { m: 'May', v: 46 },
    { m: 'Jun', v: 52 },
  ]
  return (
    <>
      <PageHeader
        title={`Good morning, ${displayName}`}
        subtitle="Job seeker dashboard"
        action={
          <button className="btn btn-primary">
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
            <div className="grid h-36 w-36 place-items-center rounded-full border-[14px] border-indigo-500 border-r-indigo-100">
              <div className="text-center">
                <p className="text-3xl font-black">82</p>
                <p className="text-xs text-slate-400">Excellent</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <PageHeader title="Recommended for you" subtitle="Fresh matches" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {jobs.slice(0, 3).map((j) => (
          <div key={j.id} className="card p-5">
            <div className="flex justify-between">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-xs font-black text-white">{j.logo}</div>
              <span className="text-lg font-black text-emerald-600">{j.match}%</span>
            </div>
            <h3 className="mt-4 font-black">{j.title}</h3>
            <p className="mt-1 text-sm text-slate-500">
              {j.company} · {j.location}
            </p>
            <div className="mt-4 flex gap-2">
              {j.skills.slice(0, 2).map((s) => (
                <span key={s} className="badge bg-indigo-50 text-indigo-700">
                  {s}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}


export function RecruiterDashboard() {
  const chart = [
    { n: 'Mon', v: 12 },
    { n: 'Tue', v: 18 },
    { n: 'Wed', v: 15 },
    { n: 'Thu', v: 24 },
    { n: 'Fri', v: 29 },
    { n: 'Sat', v: 22 },
  ]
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
          ['Open jobs', '18'],
          ['New applicants', '126'],
          ['Under review', '48'],
          ['Shortlisted', '21'],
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
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="n" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="v" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-black">Recent applicants</h2>
          <div className="mt-4 space-y-3">
            {candidates.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-xs font-black text-indigo-700">
                    {c.initials}
                  </div>
                  <div>
                    <p className="text-sm font-black">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.role}</p>
                  </div>
                </div>
                <span className="text-sm font-black text-indigo-600">{c.match}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

export function AdminDashboard() {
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
          ['Total users', '8,420'],
          ['Job seekers', '6,280'],
          ['Recruiters', '842'],
          ['Applications', '12,604'],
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
