import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { ArrowRight, BriefcaseBusiness, Building2, CircleCheck, Heart, Search, Sparkles, Upload, UserRound } from 'lucide-react'
import { jobs as featuredJobs } from './mock'
import {
  applicationsApi,
  authApi,
  clearAccessToken,
  getApiErrorMessage,
  hasAccessToken,
  jobsApi,
  saveAccessToken,
  SESSION_CLEARED_EVENT,
  type Job,
  type User,
  type UserRole,
} from './services/api'
import { AdminDashboard, DashboardLayout, RecruiterDashboard, SeekerDashboard } from './Workspace'
import { WorkspacePage } from './Pages'

const queryClient = new QueryClient()
type Role = UserRole

interface AuthContextValue {
  user: User | null
  loading: boolean
  error: string | null
  authenticate: (token: string, user: User) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}

function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(hasAccessToken)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const clearSession = () => {
      setUser(null)
      setError(null)
      setLoading(false)
      queryClient.clear()
    }
    window.addEventListener(SESSION_CLEARED_EVENT, clearSession)
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, clearSession)
  }, [queryClient])

  useEffect(() => {
    if (!hasAccessToken()) return
    let active = true
    authApi.me().then((currentUser) => {
      if (active) setUser(currentUser)
    }).catch((requestError: unknown) => {
      if (!active) return
      if (axios.isAxiosError(requestError) && requestError.response?.status === 401) {
        clearAccessToken()
      } else {
        setError(getApiErrorMessage(requestError))
      }
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  function authenticate(token: string, authenticatedUser: User) {
    queryClient.clear()
    saveAccessToken(token)
    setUser(authenticatedUser)
    setError(null)
  }

  return <AuthContext.Provider value={{ user, loading, error, authenticate }}>{children}</AuthContext.Provider>
}

function RequireAuth({ children, role }: { children: ReactNode; role?: Role }) {
  const { user, loading, error } = useAuth()
  const location = useLocation()
  if (loading) return <p className="p-8 text-center text-slate-500">Checking your session…</p>
  if (error) return <div className="p-8 text-center"><p role="alert" className="text-rose-700">Could not verify your session: {error}</p><button onClick={clearAccessToken} className="btn btn-secondary mt-4">Sign out locally</button></div>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (role && user.role !== role) return <Navigate to={`/${user.role}/dashboard`} replace />
  return children
}

function Logo({ light = false }: { light?: boolean }) {
  return <div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm"><Sparkles size={18}/></div><span className={`text-xl font-black tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>Rolewise</span></div>
}

function PublicNav() {
  return <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur"><div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5"><Logo/><nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex"><NavLink to="/">Home</NavLink><NavLink to="/about">About</NavLink><NavLink to="/jobs">Find Jobs</NavLink></nav><div className="flex gap-2"><NavLink to="/login" className="btn btn-secondary hidden sm:inline-flex">Log in</NavLink><NavLink to="/signup" className="btn btn-primary">Get started</NavLink></div></div></header>
}

function PublicLayout({ children }: { children: ReactNode }) {
  return <><PublicNav/><main>{children}</main><footer className="border-t border-slate-100 bg-white"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 py-10 md:flex-row"><Logo/><p className="text-sm text-slate-500">© 2026 Rolewise. Find your role. Match your potential.</p></div></footer></>
}

function Landing() {
  return <PublicLayout><section className="overflow-hidden bg-[#f8f9ff]"><div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:grid-cols-2 md:py-24">
    <div><div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-sm"><Sparkles size={14}/> AI-powered career matching</div><h1 className="text-5xl font-black leading-[1.05] tracking-tight text-slate-950 md:text-6xl">Find the Right Job with <span className="text-indigo-600">AI-Powered</span> Resume Matching</h1><p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">Turn your skills and experience into the opportunities you deserve. Rolewise understands what recruiters want and connects you with your best-fit roles.</p><div className="mt-8 flex flex-wrap gap-3"><NavLink to="/signup" className="btn btn-primary px-5 py-3">Upload resume <Upload size={17}/></NavLink><NavLink to="/jobs" className="btn btn-secondary px-5 py-3">Explore jobs <ArrowRight size={17}/></NavLink></div></div>
    <div className="relative"><div className="absolute -inset-8 rounded-full bg-indigo-100/60 blur-3xl"/><div className="card relative mx-auto max-w-lg p-5 md:p-7"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-slate-400">Resume match</p><p className="mt-1 font-bold">Personalized to your experience</p></div><span className="badge bg-indigo-50 text-indigo-700">AI-powered</span></div><div className="mt-6 grid grid-cols-[110px_1fr] gap-5"><div className="grid h-28 place-items-center rounded-2xl bg-indigo-50"><Sparkles className="text-indigo-600" size={36}/></div><div className="space-y-3"><p className="font-black">Understand your fit</p><p className="text-sm leading-6 text-slate-500">Compare your resume with each role using skills and semantic relevance.</p></div></div><div className="mt-6 border-t border-slate-100 pt-5"><p className="mb-3 text-sm font-bold">Example roles</p>{featuredJobs.slice(0,3).map(j=><div key={j.id} className="mb-2 flex items-center justify-between rounded-xl bg-slate-50 p-3"><div><p className="text-sm font-bold">{j.title}</p><p className="text-xs text-slate-500">{j.company}</p></div><span className="text-xs text-slate-400">Explore jobs</span></div>)}</div></div></div>
  </div></section>
  <section className="mx-auto max-w-7xl px-5 py-20"><div className="text-center"><p className="text-xs font-black uppercase tracking-[.2em] text-indigo-600">How it works</p><h2 className="mt-3 text-3xl font-black md:text-4xl">A smarter path to your next role</h2></div><div className="mt-12 grid gap-5 md:grid-cols-3">{[{n:'1',t:'Upload your resume',d:'Add your latest resume and let our matching engine understand your strengths.',i:Upload},{n:'2',t:'Discover best matches',d:'Get personalized roles ranked by skills, experience, and career preferences.',i:Sparkles},{n:'3',t:'Apply with confidence',d:'Track applications and improve your profile with actionable recommendations.',i:BriefcaseBusiness}].map(x=><div key={x.n} className="card p-7"><div className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><x.i size={22}/></div><p className="mt-6 text-xs font-black text-indigo-600">STEP {x.n}</p><h3 className="mt-2 text-xl font-black">{x.t}</h3><p className="mt-3 leading-7 text-slate-500">{x.d}</p></div>)}</div></section>
  <section className="bg-slate-950 text-white"><div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-2"><div><p className="text-sm font-bold text-indigo-300">Built for every ambition</p><h2 className="mt-3 text-3xl font-black">Job seekers and recruiters, in perfect sync.</h2></div><div className="grid gap-4 sm:grid-cols-2">{['Skills-first job discovery','Personalized recommendations','Hiring pipeline management','Fast candidate shortlisting'].map(x=><div key={x} className="flex items-center gap-3 rounded-xl border border-white/10 p-4 text-sm font-bold"><CircleCheck className="text-indigo-400" size={18}/>{x}</div>)}</div></div></section>
  </PublicLayout>
}

function About() {
  return <PublicLayout><section className="mx-auto max-w-5xl px-5 py-20"><p className="text-sm font-black uppercase tracking-widest text-indigo-600">About Rolewise</p><h1 className="mt-4 max-w-3xl text-5xl font-black leading-tight">Recruitment that understands human potential.</h1><p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">Rolewise combines structured recruitment data and a skills-first matching approach to help job seekers find relevant opportunities and help employers discover qualified talent efficiently.</p><div className="mt-12 grid gap-5 md:grid-cols-2"><div className="card p-7"><UserRound className="text-indigo-600"/><h2 className="mt-4 text-xl font-black">For job seekers</h2><p className="mt-3 leading-7 text-slate-500">Analyze your resume, discover strong matches, and track every application from one clear workspace.</p></div><div className="card p-7"><Building2 className="text-indigo-600"/><h2 className="mt-4 text-xl font-black">For recruiters</h2><p className="mt-3 leading-7 text-slate-500">Publish jobs, review ranked candidates, compare profiles, and move hires through a visual pipeline.</p></div></div></section></PublicLayout>
}

function PublicJobs() {
  const [query,setQuery]=useState('')
  const [workMode,setWorkMode]=useState('')
  const jobsQuery=useQuery({
    queryKey:['jobs','open',query,workMode],
    queryFn:()=>jobsApi.list({search:query||undefined,work_mode:workMode||undefined}),
  })
  const savedQuery=useQuery({queryKey:['saved-jobs'],queryFn:jobsApi.saved})
  const savedIds=new Set(savedQuery.data?.map(job=>job.id) ?? [])
  return <PublicLayout><section className="mx-auto max-w-7xl px-5 py-10">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-sm font-bold text-indigo-600">Explore opportunities</p><h1 className="mt-2 text-4xl font-black">Find your next role</h1></div><span className="text-sm text-slate-500">{jobsQuery.data?.length ?? 0} open positions</span></div>
    <div className="mt-8 grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside className="card h-fit p-5"><h3 className="font-black">Filters</h3><label htmlFor="work-mode" className="mt-5 block text-xs font-bold text-slate-500">Work mode</label><select id="work-mode" className="field mt-2 text-sm" value={workMode} onChange={event=>setWorkMode(event.target.value)}><option value="">Any work mode</option><option>Remote</option><option>Hybrid</option><option>Onsite</option></select><button className="mt-5 text-sm font-bold text-indigo-600" onClick={()=>{setWorkMode('');setQuery('')}}>Clear filters</button></aside>
      <div><div className="relative"><Search className="absolute left-4 top-3.5 text-slate-400" size={18}/><input className="field pl-11" placeholder="Search title, company, or skill" value={query} onChange={event=>setQuery(event.target.value)}/></div>
        {jobsQuery.isPending?<p className="py-8 text-center text-slate-500">Loading jobs…</p>:jobsQuery.isError?<p role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{getApiErrorMessage(jobsQuery.error)}</p>:savedQuery.isError?<p role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{getApiErrorMessage(savedQuery.error)}</p>:<div className="mt-5 space-y-4">{jobsQuery.data?.length?jobsQuery.data.map(job=><JobCard key={job.id} job={job} saved={savedIds.has(job.id)}/>):<div className="card p-8 text-center"><h2 className="font-black">No jobs found</h2><p className="mt-2 text-sm text-slate-500">Try changing your search or work mode.</p></div>}</div>}
      </div>
    </div>
  </section></PublicLayout>
}

function JobCard({job,saved}:{job:Job;saved:boolean}) {
  const queryClient=useQueryClient()
  const saveMutation=useMutation({mutationFn:()=>jobsApi.toggleSaved(job.id),onSuccess:()=>queryClient.invalidateQueries({queryKey:['saved-jobs']})})
  const salary=job.salary_min!=null||job.salary_max!=null?`${job.salary_min??'—'} – ${job.salary_max??'—'}`:'Not specified'
  return <article className="card p-5 transition hover:-translate-y-0.5 hover:shadow-lg"><div className="flex gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-900 text-sm font-black text-white">{job.company.slice(0,2).toUpperCase()}</div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-3"><div><NavLink to={`/jobs/${job.id}`} className="text-lg font-black hover:text-indigo-600">{job.title}</NavLink><p className="mt-1 text-sm font-semibold text-slate-500">{job.company} · {job.location}</p></div><button onClick={()=>saveMutation.mutate()} disabled={saveMutation.isPending} aria-label={saved?'Unsave job':'Save job'} className={`rounded-lg border p-2 ${saved?'border-rose-200 bg-rose-50 text-rose-500':'border-slate-200 text-slate-400'}`}><Heart size={18} fill={saved?'currentColor':'none'}/></button></div><div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-slate-500"><span className="badge bg-slate-100">{salary}</span><span className="badge bg-slate-100">{job.employment_type}</span><span className="badge bg-slate-100">{job.work_mode}</span></div><div className="mt-4 flex items-center justify-between"><div className="flex flex-wrap gap-1.5">{job.required_skills.map(skill=><span key={skill} className="badge bg-indigo-50 text-indigo-700">{skill}</span>)}</div></div>{saveMutation.isError&&<p role="alert" className="mt-2 text-sm text-rose-700">{getApiErrorMessage(saveMutation.error)}</p>}</div></div></article>
}

function JobDetails(){
 const {id}=useParams()
 const queryClient=useQueryClient()
 const [message,setMessage]=useState('')
 const jobsQuery=useQuery({queryKey:['jobs','open'],queryFn:()=>jobsApi.list({status:'open'})})
 const applyMutation=useMutation({mutationFn:()=>applicationsApi.apply(id??''),onSuccess:(result)=>{setMessage(`Application submitted. Match score: ${result.match_score}%`);queryClient.invalidateQueries({queryKey:['applications','mine']})}})
 const job=jobsQuery.data?.find(item=>item.id===id)
 if(jobsQuery.isPending)return <p className="p-8 text-center text-slate-500">Loading job…</p>
 if(jobsQuery.isError)return <p role="alert" className="p-8 text-center text-rose-700">{getApiErrorMessage(jobsQuery.error)}</p>
 if(!job)return <PublicLayout><section className="mx-auto max-w-6xl px-5 py-10"><p role="alert" className="card p-8 text-center">This job is no longer available.</p></section></PublicLayout>
 const salary=job.salary_min!=null||job.salary_max!=null?`${job.salary_min??'—'} – ${job.salary_max??'—'}`:'Not specified'
 return <PublicLayout><section className="mx-auto max-w-6xl px-5 py-10"><NavLink to="/jobs" className="text-sm font-bold text-slate-500">← All jobs</NavLink><div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]"><div className="card p-7"><div className="flex items-start gap-4"><div className="grid h-14 w-14 place-items-center rounded-xl bg-slate-900 font-black text-white">{job.company.slice(0,2).toUpperCase()}</div><div><h1 className="text-3xl font-black">{job.title}</h1><p className="mt-2 text-slate-500">{job.company} · {job.location}</p></div></div><hr className="my-7 border-slate-100"/><h2 className="text-xl font-black">About the role</h2><p className="mt-3 whitespace-pre-wrap leading-7 text-slate-600">{job.description}</p><h2 className="mt-7 text-xl font-black">Required skills</h2><div className="mt-3 flex flex-wrap gap-2">{job.required_skills.map(skill=><span key={skill} className="badge bg-indigo-50 text-indigo-700">{skill}</span>)}</div>{job.preferred_skills&&job.preferred_skills.length>0&&<><h2 className="mt-7 text-xl font-black">Preferred skills</h2><div className="mt-3 flex flex-wrap gap-2">{job.preferred_skills.map(skill=><span key={skill} className="badge bg-slate-100 text-slate-700">{skill}</span>)}</div></>}</div><aside className="card h-fit p-6"><p className="text-xs font-black uppercase text-slate-400">Role overview</p>{[['Salary',salary],['Employment',job.employment_type],['Work mode',job.work_mode],['Location',job.location]].map(([label,value])=><div key={label} className="mt-5 border-b border-slate-100 pb-3"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 font-bold">{value}</p></div>)}<button onClick={()=>applyMutation.mutate()} disabled={applyMutation.isPending} className="btn btn-primary mt-6 w-full">{applyMutation.isPending?'Applying…':'Apply now'}</button>{message&&<p role="status" className="mt-3 text-sm text-emerald-700">{message}</p>}{applyMutation.isError&&<p role="alert" className="mt-3 text-sm text-rose-700">{getApiErrorMessage(applyMutation.error)}</p>}</aside></div></section></PublicLayout>
}

function AuthPage({mode}:{mode:'login'|'signup'|'forgot'}) {
 const navigate=useNavigate()
 const location=useLocation()
 const {authenticate,user}=useAuth()
 const [role,setRole]=useState<Exclude<Role,'admin'>>('seeker')
 const [message,setMessage]=useState('')
 const [error,setError]=useState('')
 const [submitting,setSubmitting]=useState(false)
 const isSignup=mode==='signup'
 const title=mode==='login'?'Welcome back':isSignup?'Create your account':'Reset your password'
 const submitLabel=mode==='login'?'Sign in':isSignup?'Create account':'Send reset link'
 const redirectState=location.state as {from?:{pathname?:string}}|null

 async function handleSubmit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault()
  setError('')
  setMessage('')
  const form=new FormData(event.currentTarget)
  const email=String(form.get('email')??'').trim()
  setSubmitting(true)
  try {
   if(mode==='forgot') {
    await authApi.forgotPassword(email)
    setMessage('The request reached the backend. Password-reset emails and the reset-password endpoint are not implemented yet.')
    return
   }
   const password=String(form.get('password')??'')
   if(isSignup) {
    if(password!==String(form.get('confirmPassword')??'')) {
     setError('Passwords do not match.')
     return
    }
    const response=await authApi.register({
     full_name:String(form.get('fullName')??'').trim(),
     email,
     password,
     role,
    })
    authenticate(response.access_token,response.user)
    navigate(redirectState?.from?.pathname??`/${response.user.role}/dashboard`,{replace:true})
    return
   }
   const response=await authApi.login({email,password})
   authenticate(response.access_token,response.user)
   navigate(redirectState?.from?.pathname??`/${response.user.role}/dashboard`,{replace:true})
  } catch(requestError) {
   setError(getApiErrorMessage(requestError))
  } finally {
   setSubmitting(false)
  }
 }

 if(user) return <Navigate to={`/${user.role}/dashboard`} replace/>
 return <div className="grid min-h-screen bg-[#f7f8fc] lg:grid-cols-[1fr_520px]">
  <div className="hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
   <Logo light/>
   <div className="max-w-xl"><Sparkles className="text-indigo-400"/><h1 className="mt-5 text-5xl font-black leading-tight">Your career deserves a better match.</h1><p className="mt-5 text-lg leading-8 text-slate-300">Join professionals discovering roles built around their potential.</p></div>
   <p className="text-sm text-slate-500">Rolewise career workspace</p>
  </div>
  <main className="flex items-center justify-center px-5 py-12">
   <div className="w-full max-w-md">
    <NavLink to="/"><Logo/></NavLink>
    <div className="card mt-10 p-7">
     <h1 className="text-3xl font-black">{title}</h1>
     <p className="mt-2 text-sm text-slate-500">{mode==='login'?'Sign in to continue to Rolewise':isSignup?'Create an account to get started':'Enter your email address and we will check your reset request.'}</p>
     {isSignup&&<div className="mt-6 grid grid-cols-2 gap-3">
      <button type="button" onClick={()=>setRole('seeker')} className={`rounded-xl border p-4 text-left ${role==='seeker'?'border-indigo-500 bg-indigo-50':'border-slate-200'}`}><UserRound size={20} className="text-indigo-600"/><p className="mt-2 font-black">Job seeker</p></button>
      <button type="button" onClick={()=>setRole('recruiter')} className={`rounded-xl border p-4 text-left ${role==='recruiter'?'border-indigo-500 bg-indigo-50':'border-slate-200'}`}><Building2 size={20} className="text-indigo-600"/><p className="mt-2 font-black">Recruiter</p></button>
     </div>}
     {(mode==='login'||isSignup)&&<p className="mt-5 text-center text-xs text-slate-500">Email and password sign-in is connected. Google sign-in is not configured.</p>}
     <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
      {isSignup&&<div><label htmlFor="full-name" className="text-sm font-bold">Full name</label><input id="full-name" name="fullName" required minLength={2} className="field mt-2" autoComplete="name"/></div>}
      <div><label htmlFor="email" className="text-sm font-bold">Email address</label><input id="email" name="email" type="email" required className="field mt-2" placeholder="you@example.com" autoComplete="email"/></div>
      {mode!=='forgot'&&<div><div className="flex items-center justify-between"><label htmlFor="password" className="text-sm font-bold">Password</label>{mode==='login'&&<NavLink to="/forgot-password" className="text-xs font-bold text-indigo-600 hover:text-indigo-800">Forgot password?</NavLink>}</div><input id="password" name="password" type="password" required minLength={isSignup?8:1} className="field mt-2" autoComplete={isSignup?'new-password':'current-password'}/></div>}
      {isSignup&&<div><label htmlFor="confirm-password" className="text-sm font-bold">Confirm password</label><input id="confirm-password" name="confirmPassword" type="password" required minLength={8} className="field mt-2" autoComplete="new-password"/></div>}
      <button disabled={submitting} className="btn btn-primary w-full">{submitting?'Please wait…':submitLabel}</button>
     </form>
     {error&&<p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
     {message&&<p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
     <div className="mt-5 text-center text-sm text-slate-500">{mode==='login'||mode==='forgot'?<>New to Rolewise? <NavLink to="/signup" className="font-bold text-indigo-600">Create account</NavLink></>:<>Already have an account? <NavLink to="/login" className="font-bold text-indigo-600">Sign in</NavLink></>}</div>
    </div>
   </div>
  </main>
 </div>
}

function SeekerLayout(){return <DashboardLayout role="seeker"><SeekerRoutes/></DashboardLayout>}
function RecruiterLayout(){return <DashboardLayout role="recruiter"><RecruiterRoutes/></DashboardLayout>}
function AdminLayout(){return <DashboardLayout role="admin"><AdminRoutes/></DashboardLayout>}

function SeekerRoutes(){const {pathname}=useLocation(); if(pathname.endsWith('/dashboard')) return <SeekerDashboard/>; return <WorkspacePage/>}
function RecruiterRoutes(){const {pathname}=useLocation(); if(pathname.endsWith('/dashboard')) return <RecruiterDashboard/>; return <WorkspacePage/>}
function AdminRoutes(){const {pathname}=useLocation(); if(pathname.endsWith('/dashboard')) return <AdminDashboard/>; return <WorkspacePage/>}

function AppRoutes(){
 return <Routes>
  <Route path="/" element={<Landing/>}/>
  <Route path="/about" element={<About/>}/>
  <Route path="/jobs" element={<RequireAuth role="seeker"><PublicJobs/></RequireAuth>}/>
  <Route path="/jobs/:id" element={<RequireAuth role="seeker"><JobDetails/></RequireAuth>}/>
  <Route path="/login" element={<AuthPage mode="login"/>}/>
  <Route path="/signup" element={<AuthPage mode="signup"/>}/>
  <Route path="/forgot-password" element={<AuthPage mode="forgot"/>}/>
  <Route path="/seeker/*" element={<RequireAuth role="seeker"><SeekerLayout/></RequireAuth>}/>
  <Route path="/recruiter/*" element={<RequireAuth role="recruiter"><RecruiterLayout/></RequireAuth>}/>
  <Route path="/admin/*" element={<RequireAuth role="admin"><AdminLayout/></RequireAuth>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes>
}

export default function App(){
 return <QueryClientProvider client={queryClient}><BrowserRouter><AuthProvider><AppRoutes/></AuthProvider></BrowserRouter></QueryClientProvider>
}
