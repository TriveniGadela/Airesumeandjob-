import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Bell, BriefcaseBusiness, Building2, Clock3, Edit3, FileText, Heart, LayoutDashboard, LogOut, Menu, Search, Settings, Sparkles, Upload, UserRound, Users, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
  adminApi,
  applicationsApi,
  authApi,
  clearAccessToken,
  getApiErrorMessage,
  jobsApi,
  resumesApi,
  type UserRole,
} from './services/api'

type Role=UserRole

function Logo({light=false}:{light?:boolean}){return <div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white"><Sparkles size={18}/></div><span className={`text-xl font-black ${light?'text-white':'text-slate-900'}`}>Rolewise</span></div>}

const seekerLinks=[['Dashboard','/seeker/dashboard',LayoutDashboard],['My Profile','/seeker/profile',UserRound],['Resume','/seeker/resume',FileText],['Resume Analysis','/seeker/resume-analysis',Sparkles],['Job Recommendations','/seeker/recommendations',BriefcaseBusiness],['Saved Jobs','/seeker/saved-jobs',Heart],['Applications','/seeker/applications',Clock3],['Notifications','/seeker/notifications',Bell],['Settings','/seeker/settings',Settings]] as const
const recruiterLinks=[['Dashboard','/recruiter/dashboard',LayoutDashboard],['Company Profile','/recruiter/company',Building2],['Manage Jobs','/recruiter/jobs',BriefcaseBusiness],['Create Job','/recruiter/jobs/create',Edit3],['Applicants','/recruiter/applications',Users],['Candidate Compare','/recruiter/compare',UserRound],['Settings','/recruiter/settings',Settings]] as const
const adminLinks=[['Dashboard','/admin/dashboard',LayoutDashboard],['Users','/admin/users',Users],['Recruiters','/admin/recruiters',Building2],['Jobs','/admin/jobs',BriefcaseBusiness],['Applications','/admin/applications',FileText],['Analytics','/admin/analytics',Sparkles]] as const

function LogoutLink(){
 const navigate=useNavigate()
 const [error,setError]=useState('')
 const [loading,setLoading]=useState(false)
 async function logout(){
  setLoading(true)
  setError('')
  try{
   await authApi.logout()
   clearAccessToken()
   navigate('/login',{replace:true})
  }catch(requestError){
   setError(getApiErrorMessage(requestError))
  }finally{
   setLoading(false)
  }
 }
 return <><button type="button" onClick={logout} disabled={loading} className="absolute bottom-5 left-5 right-5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-50"><LogOut size={18}/>{loading?'Logging out…':'Log out'}</button>{error&&<p role="alert" className="absolute bottom-16 left-5 right-5 text-xs text-rose-700">{error}</p>}</>
}

export function DashboardLayout({role,children}:{role:Role,children:ReactNode}){
 const [open,setOpen]=useState(false)
 const links=role==='seeker'?seekerLinks:role==='recruiter'?recruiterLinks:adminLinks
 return <div className="min-h-screen bg-[#f7f8fc]"><aside className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 bg-white p-5 transition-transform lg:translate-x-0 ${open?'translate-x-0':'-translate-x-full'}`}><div className="flex items-center justify-between"><Logo/><button className="lg:hidden" onClick={()=>setOpen(false)}><X size={20}/></button></div><nav className="mt-8 space-y-1">{links.map(([label,href,Icon])=><NavLink key={href} to={href} onClick={()=>setOpen(false)} className={({isActive})=>`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold ${isActive?'bg-indigo-50 text-indigo-700':'text-slate-500 hover:bg-slate-50'}`}><Icon size={18}/>{label}</NavLink>)}</nav><LogoutLink/></aside><div className="lg:pl-64"><header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur"><button className="lg:hidden" onClick={()=>setOpen(true)}><Menu/></button><div className="hidden items-center gap-2 text-sm text-slate-500 md:flex"><Search size={16}/> Rolewise</div><div className="flex items-center gap-3"><NavLink to={`/${role}/notifications`} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-50"><Bell size={19}/></NavLink><div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-xs font-black text-indigo-700">{role==='admin'?'AD':role==='recruiter'?'RC':'ME'}</div></div></header><main className="p-5 md:p-8">{children}</main></div></div>
}

function PageHeader({title,subtitle,action}:{title:string;subtitle?:string;action?:ReactNode}){return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-widest text-indigo-600">{subtitle||'Workspace'}</p><h1 className="mt-1 text-3xl font-black text-slate-950">{title}</h1></div>{action}</div>}

function ErrorNotice({error}:{error:unknown}){return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{getApiErrorMessage(error)}</p>}

export function SeekerDashboard(){
 const userQuery=useQuery({queryKey:['auth','me'],queryFn:authApi.me})
 const resumeQuery=useQuery({queryKey:['resume','latest'],queryFn:resumesApi.latest,retry:false})
 const matchesQuery=useQuery({queryKey:['job-matches'],queryFn:jobsApi.matches,retry:false})
 const applicationsQuery=useQuery({queryKey:['applications','mine'],queryFn:applicationsApi.mine})
 const savedQuery=useQuery({queryKey:['saved-jobs'],queryFn:jobsApi.saved})
 const isMissingResume=resumeQuery.isError&&axios.isAxiosError(resumeQuery.error)&&resumeQuery.error.response?.status===404
 const matchError=matchesQuery.isError?getApiErrorMessage(matchesQuery.error):''
 const noResume=matchError.toLowerCase().includes('upload a resume')
 const matches=matchesQuery.data??[]
 const stats=[['Matching jobs',matches.length],['Applications',applicationsQuery.data?.length??0],['Saved jobs',savedQuery.data?.length??0],['Skills in resume',resumeQuery.data?.skills.length??0]]
 return <><PageHeader title={`Welcome${userQuery.data?.full_name?`, ${userQuery.data.full_name}`:''}`} subtitle="Job seeker dashboard" action={<NavLink to="/seeker/resume" className="btn btn-primary"><Upload size={16}/> Upload resume</NavLink>}/>
  {userQuery.isError&&<ErrorNotice error={userQuery.error}/>}
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([label,value])=><div key={label} className="card p-5"><p className="text-sm font-bold text-slate-500">{label}</p><p className="mt-3 text-3xl font-black">{resumeQuery.isPending&&label==='Skills in resume'||applicationsQuery.isPending&&label==='Applications'||savedQuery.isPending&&label==='Saved jobs'||matchesQuery.isPending&&label==='Matching jobs'?'…':value}</p></div>)}</div>
  {resumeQuery.isError&&!isMissingResume&&<div className="mt-5"><ErrorNotice error={resumeQuery.error}/></div>}
  {applicationsQuery.isError&&<div className="mt-5"><ErrorNotice error={applicationsQuery.error}/></div>}
  {savedQuery.isError&&<div className="mt-5"><ErrorNotice error={savedQuery.error}/></div>}
  <div className="mt-8"><PageHeader title="Recommended for you" subtitle="Based on your uploaded resume"/></div>
  {matchesQuery.isPending?<p className="text-slate-500">Loading job matches…</p>:noResume?<div className="card p-6"><p className="font-bold">Upload a resume to generate job matches.</p><NavLink to="/seeker/resume" className="btn btn-primary mt-4">Upload resume</NavLink></div>:matchesQuery.isError?<ErrorNotice error={matchesQuery.error}/>:matches.length?<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{matches.slice(0,6).map(job=><div key={job.id} className="card p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-black">{job.title}</h2><p className="mt-1 text-sm text-slate-500">{job.company} · {job.location}</p></div><span className="font-black text-emerald-600">{job.match.overall_score}%</span></div><div className="mt-4 flex flex-wrap gap-2">{job.match.matched_skills.slice(0,4).map(skill=><span key={skill} className="badge bg-indigo-50 text-indigo-700">{skill}</span>)}</div><NavLink to="/seeker/recommendations" className="mt-4 inline-block text-sm font-bold text-indigo-600">View match details</NavLink></div>)}</div>:<p className="text-slate-500">No open jobs are available to match yet.</p>}
 </>;
}

export function RecruiterDashboard(){
 const jobsQuery=useQuery({queryKey:['recruiter-jobs'],queryFn:()=>jobsApi.list({status:'all'})})
 const jobId=jobsQuery.data?.[0]?.id??''
 const applicationsQuery=useQuery({queryKey:['applications','job',jobId],queryFn:()=>applicationsApi.forJob(jobId),enabled:Boolean(jobId)})
 const applications=applicationsQuery.data??[]
 return <><PageHeader title="Recruitment overview" subtitle="Recruiter dashboard" action={<NavLink to="/recruiter/jobs/create" className="btn btn-primary">Create job</NavLink>}/>
  {jobsQuery.isError&&<ErrorNotice error={jobsQuery.error}/>}
  {jobsQuery.data&&<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Open jobs',jobsQuery.data.filter(job=>job.status==='open').length],['Total jobs',jobsQuery.data.length],['Applicants for latest job',applications.length],['Shortlisted',applications.filter(application=>application.status==='Shortlisted').length]].map(([label,value])=><div key={label} className="card p-5"><p className="text-sm font-bold text-slate-500">{label}</p><p className="mt-3 text-3xl font-black">{jobsQuery.isPending||applicationsQuery.isPending?'…':value}</p></div>)}</div>}
  {applicationsQuery.isError&&<div className="mt-5"><ErrorNotice error={applicationsQuery.error}/></div>}
  <div className="mt-7"><PageHeader title="Recent applicants" subtitle={jobsQuery.data?.[0]?.title??'Applicants by your latest job'}/></div>
  {jobsQuery.isPending?<p className="text-slate-500">Loading jobs…</p>:!jobsQuery.data?.length?<div className="card p-6"><p className="font-bold">No jobs yet. Create a listing to start receiving applications.</p></div>:applicationsQuery.isPending?<p className="text-slate-500">Loading applicants…</p>:applications.length?<div className="card divide-y divide-slate-100">{applications.slice(0,5).map(application=><div key={application.id} className="flex items-center justify-between gap-4 p-4"><div><p className="font-black">{application.candidate_name}</p><p className="text-sm text-slate-500">{application.resume_filename}</p></div><span className="font-black text-indigo-600">{application.match_score}%</span></div>)}</div>:<p className="text-slate-500">No applications received yet.</p>}
 </>;
}

export function AdminDashboard(){
 const query=useQuery({queryKey:['admin','overview'],queryFn:adminApi.overview})
 if(query.isPending)return <p className="text-slate-500">Loading platform overview…</p>
 if(query.isError)return <ErrorNotice error={query.error}/>
 const stats=[['Total users',query.data.users_count],['Recruiters',query.data.recruiters_count],['Jobs',query.data.jobs_count],['Flagged jobs',query.data.flagged_jobs_count],['Applications',query.data.applications_count],['Resumes analyzed',query.data.resumes_analyzed_count]]
 return <><PageHeader title="Platform overview" subtitle="Admin dashboard"/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{stats.map(([label,value])=><div key={label} className="card p-5"><p className="text-sm font-bold text-slate-500">{label}</p><p className="mt-3 text-3xl font-black">{value}</p></div>)}</div></>
}
