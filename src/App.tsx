import { Component, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ArrowRight, BriefcaseBusiness, Building2, CircleCheck, Heart, Search, Sparkles, Upload, UserRound } from 'lucide-react'
import { jobs } from './mock'
import { AdminDashboard, DashboardLayout, formatApiError, RecruiterDashboard, SeekerDashboard } from './Workspace'
import { WorkspacePage } from './Pages'
import { getGoogleIdToken } from './lib/firebase'
import {
  clearSession,
  fetchCurrentUser,
  getAccessToken,
  getStoredUser,
  loginWithEmail,
  loginWithGoogleIdToken,
  registerWithEmail,
  type AuthUser,
  type UserRole,
} from './services/api'

const queryClient = new QueryClient()
type Role = 'seeker' | 'recruiter' | 'admin'

function roleHomePath(role?: UserRole | null): string {
  if (role === 'admin') return '/admin/dashboard'
  if (role === 'recruiter') return '/recruiter/dashboard'
  return '/seeker/dashboard'
}

function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm">
        <Sparkles size={18} />
      </div>
      <span className={`text-xl font-black tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>Rolewise</span>
    </div>
  )
}

function PublicNav() {
  const user = getStoredUser()
  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/jobs">Find Jobs</NavLink>
        </nav>
        <div className="flex gap-2">
          {user ? (
            <NavLink to={roleHomePath(user.role)} className="btn btn-primary">
              Go to dashboard
            </NavLink>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-secondary hidden sm:inline-flex">
                Log in
              </NavLink>
              <NavLink to="/signup" className="btn btn-primary">
                Get started
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PublicNav />
      <main>{children}</main>
      <footer className="border-t border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 py-10 md:flex-row">
          <Logo />
          <p className="text-sm text-slate-500">© 2026 Rolewise. Find your role. Match your potential.</p>
        </div>
      </footer>
    </>
  )
}

function Landing() {
  return (
    <PublicLayout>
      <section className="overflow-hidden bg-[#f8f9ff]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-sm">
              <Sparkles size={14} /> AI-powered career matching
            </div>
            <h1 className="text-5xl font-black leading-[1.05] tracking-tight text-slate-950 md:text-6xl">
              Find the Right Job with <span className="text-indigo-600">AI-Powered</span> Resume Matching
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Turn your skills and experience into the opportunities you deserve. Rolewise understands what recruiters want and connects you with your best-fit roles.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <NavLink to="/signup" className="btn btn-primary px-5 py-3">
                Upload resume <Upload size={17} />
              </NavLink>
              <NavLink to="/jobs" className="btn btn-secondary px-5 py-3">
                Explore jobs <ArrowRight size={17} />
              </NavLink>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-8 rounded-full bg-indigo-100/60 blur-3xl" />
            <div className="card relative mx-auto max-w-lg p-5 md:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Resume match</p>
                  <p className="mt-1 font-bold">Aisha_Sharma.pdf</p>
                </div>
                <span className="badge bg-emerald-50 text-emerald-700">Analyzed</span>
              </div>
              <div className="mt-6 grid grid-cols-[110px_1fr] gap-5">
                <div className="grid h-28 place-items-center rounded-2xl bg-indigo-50">
                  <div className="grid h-20 w-20 place-items-center rounded-full border-[8px] border-indigo-500 text-xl font-black text-slate-900">
                    92
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-bold">
                      <span>Skills match</span>
                      <span>94%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className="h-full w-[94%] rounded-full bg-indigo-500" />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-bold">
                      <span>Experience</span>
                      <span>88%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className="h-full w-[88%] rounded-full bg-violet-500" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="mb-3 text-sm font-bold">Top matched roles</p>
                {jobs.slice(0, 3).map((j) => (
                  <div key={j.id} className="mb-2 flex items-center justify-between rounded-xl bg-slate-50 p-3">
                    <div>
                      <p className="text-sm font-bold">{j.title}</p>
                      <p className="text-xs text-slate-500">{j.company}</p>
                    </div>
                    <span className="text-sm font-black text-indigo-600">{j.match}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-[.2em] text-indigo-600">How it works</p>
          <h2 className="mt-3 text-3xl font-black md:text-4xl">A smarter path to your next role</h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            { n: '1', t: 'Upload your resume', d: 'Add your latest resume and let our matching engine understand your strengths.', i: Upload },
            { n: '2', t: 'Discover best matches', d: 'Get personalized roles ranked by skills, experience, and career preferences.', i: Sparkles },
            { n: '3', t: 'Apply with confidence', d: 'Track applications and improve your profile with actionable recommendations.', i: BriefcaseBusiness },
          ].map((x) => (
            <div key={x.n} className="card p-7">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <x.i size={22} />
              </div>
              <p className="mt-6 text-xs font-black text-indigo-600">STEP {x.n}</p>
              <h3 className="mt-2 text-xl font-black">{x.t}</h3>
              <p className="mt-3 leading-7 text-slate-500">{x.d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-2">
          <div>
            <p className="text-sm font-bold text-indigo-300">Built for every ambition</p>
            <h2 className="mt-3 text-3xl font-black">Job seekers and recruiters, in perfect sync.</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {['Skills-first job discovery', 'Personalized recommendations', 'Hiring pipeline management', 'Fast candidate shortlisting'].map((x) => (
              <div key={x} className="flex items-center gap-3 rounded-xl border border-white/10 p-4 text-sm font-bold">
                <CircleCheck className="text-indigo-400" size={18} />
                {x}
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

function About() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-5 py-20">
        <p className="text-sm font-black uppercase tracking-widest text-indigo-600">About Rolewise</p>
        <h1 className="mt-4 max-w-3xl text-5xl font-black leading-tight">Recruitment that understands human potential.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
          Rolewise combines structured recruitment data and a skills-first matching approach to help job seekers find relevant opportunities and help employers discover qualified talent efficiently.
        </p>
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <div className="card p-7">
            <UserRound className="text-indigo-600" />
            <h2 className="mt-4 text-xl font-black">For job seekers</h2>
            <p className="mt-3 leading-7 text-slate-500">Analyze your resume, discover strong matches, and track every application from one clear workspace.</p>
          </div>
          <div className="card p-7">
            <Building2 className="text-indigo-600" />
            <h2 className="mt-4 text-xl font-black">For recruiters</h2>
            <p className="mt-3 leading-7 text-slate-500">Publish jobs, review ranked candidates, compare profiles, and move hires through a visual pipeline.</p>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

function PublicJobs() {
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [experience, setExperience] = useState('')
  const [employmentType, setEmploymentType] = useState('')
  const [salaryRange, setSalaryRange] = useState('')
  const filtered = jobs.filter((j) => {
    const matchesQuery = `${j.title} ${j.company} ${j.skills.join(' ')}`.toLowerCase().includes(query.toLowerCase())
    const matchesLocation = !location || j.location.toLowerCase().includes(location.toLowerCase())
    const matchesExperience = !experience || j.experience === experience
    const matchesType = !employmentType || j.type === employmentType
    const [salaryMin, salaryMax] = j.salary.match(/\d+/g)?.map(Number) ?? []
    const salaryParts = salaryRange ? salaryRange.split('-').map(Number) : []
    const filterMin = salaryParts[0] ?? 0
    const filterMax = salaryParts[1]
    const matchesSalary =
      !salaryRange || (salaryMax >= filterMin && (filterMax === undefined || !Number.isFinite(filterMax) || salaryMin <= filterMax))
    return matchesQuery && matchesLocation && matchesExperience && matchesType && matchesSalary
  })
  const filterOptions = [
    { label: 'Location', value: location, set: setLocation, placeholder: 'Any location', options: [['Bengaluru', 'Bengaluru'], ['Hyderabad', 'Hyderabad'], ['Mumbai', 'Mumbai'], ['Pune', 'Pune'], ['Remote', 'Remote']] },
    { label: 'Experience', value: experience, set: setExperience, placeholder: 'Any experience', options: [['0–2 years', '0–2 years'], ['1–3 years', '1–3 years'], ['2–4 years', '2–4 years']] },
    { label: 'Employment type', value: employmentType, set: setEmploymentType, placeholder: 'Any employment type', options: [['Full-time', 'Full-time'], ['Part-time', 'Part-time'], ['Contract', 'Contract'], ['Internship', 'Internship']] },
    { label: 'Salary range', value: salaryRange, set: setSalaryRange, placeholder: 'Any salary range', options: [['₹5–10 LPA', '5-10'], ['₹10–15 LPA', '10-15'], ['₹15–20 LPA', '15-20'], ['₹20+ LPA', '20-']] },
  ] as const
  return (
    <PublicLayout>
      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-sm font-bold text-indigo-600">Explore opportunities</p>
            <h1 className="mt-2 text-4xl font-black">Find your next role</h1>
          </div>
          <span className="text-sm text-slate-500">{filtered.length} open positions</span>
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-[240px_1fr]">
          <aside className="card h-fit p-5">
            <h3 className="font-black">Filters</h3>
            {filterOptions.map((filter) => (
              <div key={filter.label} className="mt-5">
                <label htmlFor={`filter-${filter.label}`} className="text-xs font-bold text-slate-500">
                  {filter.label}
                </label>
                <select id={`filter-${filter.label}`} className="field mt-2 text-sm" value={filter.value} onChange={(event) => filter.set(event.target.value)}>
                  <option value="">{filter.placeholder}</option>
                  {filter.options.map(([label, value]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <button
              className="mt-5 text-sm font-bold text-indigo-600"
              onClick={() => {
                setLocation('')
                setExperience('')
                setEmploymentType('')
                setSalaryRange('')
                setQuery('')
              }}
            >
              Clear filters
            </button>
          </aside>
          <div>
            <div className="relative">
              <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
              <input className="field pl-11" placeholder="Search title, company, or skill" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="mt-5 space-y-4">
              {filtered.length ? (
                filtered.map((j) => <JobCard key={j.id} job={j} />)
              ) : (
                <div className="card p-8 text-center">
                  <h2 className="font-black">No jobs match these filters</h2>
                  <p className="mt-2 text-sm text-slate-500">Try changing your search or clearing the filters.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

function JobCard({ job }: { job: (typeof jobs)[number] }) {
  const [saved, setSaved] = useState(false)
  return (
    <article className="card p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex gap-4">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-900 text-sm font-black text-white">{job.logo}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <NavLink to={`/jobs/${job.id}`} className="text-lg font-black hover:text-indigo-600">
                {job.title}
              </NavLink>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                {job.company} · {job.location}
              </p>
            </div>
            <button
              onClick={() => setSaved(!saved)}
              aria-label="Save job"
              className={`rounded-lg border p-2 ${saved ? 'border-rose-200 bg-rose-50 text-rose-500' : 'border-slate-200 text-slate-400'}`}
            >
              <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-slate-500">
            <span className="badge bg-slate-100">{job.salary}</span>
            <span className="badge bg-slate-100">{job.experience}</span>
            <span className="badge bg-slate-100">{job.mode}</span>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex gap-1.5">
              {job.skills.map((s) => (
                <span key={s} className="badge bg-indigo-50 text-indigo-700">
                  {s}
                </span>
              ))}
            </div>
            <span className="text-sm font-black text-emerald-600">{job.match}% match</span>
          </div>
        </div>
      </div>
    </article>
  )
}

function JobDetails() {
  const { id } = useParams()
  const job = jobs.find((j) => j.id === Number(id)) || jobs[0]
  return (
    <PublicLayout>
      <section className="mx-auto max-w-6xl px-5 py-10">
        <NavLink to="/jobs" className="text-sm font-bold text-slate-500">
          ← All jobs
        </NavLink>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="card p-7">
            <div className="flex items-start gap-4">
              <div className="grid h-14 w-14 place-items-center rounded-xl bg-slate-900 font-black text-white">{job.logo}</div>
              <div>
                <h1 className="text-3xl font-black">{job.title}</h1>
                <p className="mt-2 text-slate-500">
                  {job.company} · {job.location}
                </p>
              </div>
            </div>
            <hr className="my-7 border-slate-100" />
            <h2 className="text-xl font-black">About the role</h2>
            <p className="mt-3 leading-7 text-slate-600">
              Join a collaborative product team building fast, accessible experiences used by thousands of customers. You will own features from concept through production and work closely with design, engineering, and product stakeholders.
            </p>
            <h2 className="mt-7 text-xl font-black">Required skills</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {job.skills.map((s) => (
                <span key={s} className="badge bg-indigo-50 text-indigo-700">
                  {s}
                </span>
              ))}
            </div>
            <h2 className="mt-7 text-xl font-black">Responsibilities</h2>
            <ul className="mt-3 space-y-2 text-slate-600">
              {['Build polished, scalable product features', 'Collaborate on architecture and code reviews', 'Improve quality, performance, and accessibility'].map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </div>
          <aside className="card h-fit p-6">
            <p className="text-xs font-black uppercase text-slate-400">Role overview</p>
            {[
              ['Salary', job.salary],
              ['Experience', job.experience],
              ['Employment', job.type],
              ['Work mode', job.mode],
            ].map((x) => (
              <div key={x[0]} className="mt-5 border-b border-slate-100 pb-3">
                <p className="text-xs text-slate-400">{x[0]}</p>
                <p className="mt-1 font-bold">{x[1]}</p>
              </div>
            ))}
            <NavLink to="/login" className="btn btn-primary mt-6 w-full">
              Apply now
            </NavLink>
            <button className="btn btn-secondary mt-2 w-full">
              <Heart size={16} /> Save job
            </button>
          </aside>
        </div>
      </section>
    </PublicLayout>
  )
}

function AuthPage({ mode }: { mode: 'login' | 'signup' | 'forgot' | 'reset' }) {
  const navigate = useNavigate()
  const [role, setRole] = useState<'seeker' | 'recruiter'>('seeker')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isSignup = mode === 'signup'
  const title = mode === 'login' ? 'Welcome back' : isSignup ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Set a new password'
  const submitLabel = mode === 'login' ? 'Sign in' : isSignup ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Update password'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (isSignup && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        const res = await loginWithEmail(email, password)
        navigate(roleHomePath(res?.user?.role), { replace: true })
        return
      }
      if (isSignup) {
        const derivedName = fullName.trim() || email.split('@')[0]
        const res = await registerWithEmail(derivedName, email, password, role)
        navigate(roleHomePath(res?.user?.role), { replace: true })
        return
      }
      if (mode === 'forgot') {
        setMessage('If an account exists for that email, a password reset link is on its way.')
        return
      }
      setMessage('Your password has been updated. You can now sign in.')
    } catch (err: unknown) {
      setError(formatApiError(err, 'Authentication failed. Check if the backend is running.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleGoogleAuth() {
    setError('')
    setMessage('')
    setSubmitting(true)
    try {
      const idToken = await getGoogleIdToken()
      const res = await loginWithGoogleIdToken(idToken, role)
      navigate(roleHomePath(res?.user?.role), { replace: true })
    } catch (err: unknown) {
      setError(formatApiError(err, 'Google sign-in failed.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-[#f7f8fc] lg:grid-cols-[1fr_520px]">
      <div className="hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <Logo light />
        <div className="max-w-xl">
          <Sparkles className="text-indigo-400" />
          <h1 className="mt-5 text-5xl font-black leading-tight">Your career deserves a better match.</h1>
          <p className="mt-5 text-lg leading-8 text-slate-300">Join thousands of professionals discovering roles built around their potential.</p>
        </div>
        <p className="text-sm text-slate-500">Trusted by modern hiring teams</p>
      </div>
      <main className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <NavLink to="/">
            <Logo />
          </NavLink>
          <div className="card mt-10 p-7">
            <h1 className="text-3xl font-black">{title}</h1>
            <p className="mt-2 text-sm text-slate-500">
              {mode === 'login' ? 'Sign in to continue to Rolewise' : isSignup ? 'Choose how you want to use Rolewise' : 'Enter your account details below'}
            </p>
            {isSignup && (
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('seeker')}
                  className={`rounded-xl border p-4 text-left ${role === 'seeker' ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200'}`}
                >
                  <UserRound size={20} className="text-indigo-600" />
                  <p className="mt-2 font-black">Job seeker</p>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('recruiter')}
                  className={`rounded-xl border p-4 text-left ${role === 'recruiter' ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200'}`}
                >
                  <Building2 size={20} className="text-indigo-600" />
                  <p className="mt-2 font-black">Recruiter</p>
                </button>
              </div>
            )}
            {(mode === 'login' || isSignup) && (
              <div className="mt-6">
                <button type="button" disabled={submitting} onClick={handleGoogleAuth} className="btn btn-secondary w-full">
                  <span className="text-base font-black text-[#4285F4]">G</span>
                  Continue with Google
                </button>
                <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                  <span className="h-px flex-1 bg-slate-200" />
                  <span>or continue with email</span>
                  <span className="h-px flex-1 bg-slate-200" />
                </div>
              </div>
            )}
            <form className="space-y-4" onSubmit={handleSubmit}>
              {isSignup && (
                <div>
                  <label className="text-sm font-bold">Full name</label>
                  <input type="text" required className="field mt-2" placeholder="Your full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
              )}
              {mode !== 'reset' && (
                <div>
                  <label className="text-sm font-bold">Email address</label>
                  <input type="email" required className="field mt-2" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              )}
              {(mode === 'login' || isSignup || mode === 'reset') && (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-bold">Password</label>
                    {mode === 'login' && (
                      <NavLink to="/forgot-password" className="text-xs font-bold text-indigo-600 hover:text-indigo-800">
                        Forgot password?
                      </NavLink>
                    )}
                  </div>
                  <input type="password" required minLength={6} className="field mt-2" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
              )}
              {isSignup && (
                <div>
                  <label className="text-sm font-bold">Confirm password</label>
                  <input type="password" required minLength={6} className="field mt-2" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                </div>
              )}
              <button disabled={submitting} className="btn btn-primary w-full">
                {submitting ? 'Please wait...' : submitLabel}
              </button>
            </form>
            {error && (
              <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            {message && (
              <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                {message}
              </p>
            )}
            <div className="mt-5 text-center text-sm text-slate-500">
              {mode === 'login' || mode === 'forgot' || mode === 'reset' ? (
                <>
                  New to Rolewise?{' '}
                  <NavLink to="/signup" className="font-bold text-indigo-600">
                    Create account
                  </NavLink>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <NavLink to="/login" className="font-bold text-indigo-600">
                    Sign in
                  </NavLink>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function ProtectedRoleLayout({ requiredRole, children }: { requiredRole: Role; children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'allowed' | 'unauthorized'>(() =>
    getAccessToken() ? 'loading' : 'unauthorized',
  )
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())

  useEffect(() => {
    let active = true
    async function verify() {
      const token = getAccessToken()
      if (!token) {
        clearSession()
        if (active) setStatus('unauthorized')
        return
      }
      const current = await fetchCurrentUser()
      if (!active) return
      if (!current) {
        setStatus('unauthorized')
        return
      }
      setUser(current)
      setStatus('allowed')
    }
    verify()
    return () => {
      active = false
    }
  }, [requiredRole])

  if (status === 'loading') {
    return <div className="grid min-h-screen place-items-center text-sm font-bold text-slate-500">Verifying session...</div>
  }
  if (status === 'unauthorized' || !user) {
    return <Navigate to="/login" replace />
  }
  if (user.role !== requiredRole) {
    return <Navigate to={roleHomePath(user.role)} replace />
  }
  return <DashboardLayout role={requiredRole}>{children}</DashboardLayout>
}

function SeekerLayout() {
  return (
    <ProtectedRoleLayout requiredRole="seeker">
      <SeekerRoutes />
    </ProtectedRoleLayout>
  )
}

function RecruiterLayout() {
  return (
    <ProtectedRoleLayout requiredRole="recruiter">
      <RecruiterRoutes />
    </ProtectedRoleLayout>
  )
}

function AdminLayout() {
  return (
    <ProtectedRoleLayout requiredRole="admin">
      <AdminRoutes />
    </ProtectedRoleLayout>
  )
}

function SeekerRoutes() {
  const { pathname } = useLocation()
  if (pathname.endsWith('/dashboard')) return <SeekerDashboard />
  return <WorkspacePage />
}
function RecruiterRoutes() {
  const { pathname } = useLocation()
  if (pathname.endsWith('/dashboard')) return <RecruiterDashboard />
  return <WorkspacePage />
}
function AdminRoutes() {
  const { pathname } = useLocation()
  if (pathname.endsWith('/dashboard')) return <AdminDashboard />
  return <WorkspacePage />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/about" element={<About />} />
      <Route path="/jobs" element={<PublicJobs />} />
      <Route path="/jobs/:id" element={<JobDetails />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
      <Route path="/reset-password" element={<AuthPage mode="reset" />} />
      <Route path="/seeker/*" element={<SeekerLayout />} />
      <Route path="/recruiter/*" element={<RecruiterLayout />} />
      <Route path="/admin/*" element={<AdminLayout />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-8 font-mono text-sm text-rose-700">
          <h2 className="font-bold">Render error</h2>
          <pre className="mt-2 whitespace-pre-wrap">{this.state.error.message}</pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded bg-indigo-600 px-4 py-2 text-white"
          >
            Reload
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ErrorBoundary>
    </QueryClientProvider>
  )
}
