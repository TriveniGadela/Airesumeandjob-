import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { Bell, BriefcaseBusiness, CheckCircle2, Clock3, FileText, Heart, Sparkles, Upload, type LucideIcon } from 'lucide-react'
import {
  adminApi,
  applicationsApi,
  authApi,
  getApiErrorMessage,
  jobsApi,
  resumesApi,
  type Application,
  type CandidateComparison,
  type Job,
  type JobMatch,
  type User,
} from './services/api'

function Header({title,subtitle,action}:{title:string;subtitle?:string;action?:ReactNode}){
  return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-widest text-indigo-600">{subtitle||'Workspace'}</p><h1 className="mt-1 text-3xl font-black">{title}</h1></div>{action}</div>
}

function ErrorMessage({error}:{error:unknown}){
  return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{getApiErrorMessage(error)}</p>
}

function EmptyState({title,detail,icon:Icon=BriefcaseBusiness}:{title:string;detail:string;icon?:LucideIcon}){
  return <div className="card p-8 text-center"><Icon className="mx-auto text-indigo-500"/><h2 className="mt-3 font-black">{title}</h2><p className="mt-2 text-sm text-slate-500">{detail}</p></div>
}

function formatSalary(job:Job){
  if(job.salary_min==null&&job.salary_max==null)return 'Not specified'
  return `${job.salary_min??'—'} – ${job.salary_max??'—'}`
}

function JobCard({job,match,showActions=true}:{job:Job;match?:number;showActions?:boolean}){
  const queryClient=useQueryClient()
  const saveMutation=useMutation({mutationFn:()=>jobsApi.toggleSaved(job.id),onSuccess:()=>queryClient.invalidateQueries({queryKey:['saved-jobs']})})
  const applyMutation=useMutation({mutationFn:()=>applicationsApi.apply(job.id),onSuccess:()=>queryClient.invalidateQueries({queryKey:['applications','mine']})})
  return <article className="card p-5"><div className="flex items-start justify-between gap-4"><div><h2 className="font-black">{job.title}</h2><p className="mt-1 text-sm text-slate-500">{job.company} · {job.location}</p></div>{match!==undefined&&<span className="text-lg font-black text-emerald-600">{match}%</span>}</div><div className="mt-4 flex flex-wrap gap-2"><span className="badge bg-slate-100 text-slate-600">{formatSalary(job)}</span><span className="badge bg-slate-100 text-slate-600">{job.employment_type}</span><span className="badge bg-slate-100 text-slate-600">{job.work_mode}</span>{job.required_skills.map(skill=><span key={skill} className="badge bg-indigo-50 text-indigo-700">{skill}</span>)}</div>{showActions&&<><div className="mt-5 flex flex-wrap gap-2"><button onClick={()=>saveMutation.mutate()} disabled={saveMutation.isPending} className="btn btn-secondary py-2"><Heart size={15}/>{saveMutation.isPending?'Saving…':'Remove from saved jobs'}</button><button onClick={()=>applyMutation.mutate()} disabled={applyMutation.isPending} className="btn btn-primary py-2">{applyMutation.isPending?'Applying…':'Apply'}</button></div>{saveMutation.isError&&<div className="mt-3"><ErrorMessage error={saveMutation.error}/></div>}{applyMutation.isError&&<div className="mt-3"><ErrorMessage error={applyMutation.error}/></div>}{applyMutation.isSuccess&&<p role="status" className="mt-3 text-sm text-emerald-700">Application submitted. Match score: {applyMutation.data.match_score}%</p>}</>}</article>
}

function MatchingJobs(){
  const query=useQuery({queryKey:['job-matches'],queryFn:jobsApi.matches})
  if(query.isPending)return <p className="text-slate-500">Loading job matches…</p>
  if(query.isError)return <ErrorMessage error={query.error}/>
  if(!query.data.length)return <div className="space-y-5">
    <section className="card p-7">
      <span className="badge bg-emerald-50 text-emerald-700">Resume matching is ready</span>
      <h2 className="mt-4 text-2xl font-black">No open roles to recommend right now</h2>
      <p className="mt-2 max-w-2xl leading-7 text-slate-500">Your resume was accepted, but there are currently no open job listings to compare it with. Recommendations will appear here when recruiters publish roles.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <NavLink to="/jobs" className="btn btn-primary">Browse open jobs</NavLink>
        <NavLink to="/seeker/resume-analysis" className="btn btn-secondary">Review resume analysis</NavLink>
      </div>
    </section>
    <div className="grid gap-4 md:grid-cols-3">
      <article className="card p-5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><FileText size={19}/></div><h3 className="mt-4 font-black">Resume received</h3><p className="mt-2 text-sm leading-6 text-slate-500">Your resume is ready to be compared with newly opened roles.</p></article>
      <article className="card p-5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600"><Sparkles size={19}/></div><h3 className="mt-4 font-black">Skills-based matching</h3><p className="mt-2 text-sm leading-6 text-slate-500">When roles are available, the backend compares skills and resume relevance.</p></article>
      <article className="card p-5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><BriefcaseBusiness size={19}/></div><h3 className="mt-4 font-black">Check back for roles</h3><p className="mt-2 text-sm leading-6 text-slate-500">This page updates when open listings are available to match.</p></article>
    </div>
  </div>
  return <div className="grid gap-4 lg:grid-cols-2">{query.data.map((item:JobMatch)=><article key={item.id} className="card p-5"><div className="flex items-start justify-between gap-4"><div><h2 className="font-black">{item.title}</h2><p className="mt-1 text-sm text-slate-500">{item.company} · {item.location}</p></div><span className="text-lg font-black text-emerald-600">{item.match.overall_score}%</span></div><p className="mt-4 text-sm font-bold">Matched skills</p><div className="mt-2 flex flex-wrap gap-2">{item.match.matched_skills.map(skill=><span key={skill} className="badge bg-emerald-50 text-emerald-700">{skill}</span>)}</div>{item.match.missing_skills.length>0&&<><p className="mt-4 text-sm font-bold">Skills to build</p><div className="mt-2 flex flex-wrap gap-2">{item.match.missing_skills.map(skill=><span key={skill} className="badge bg-amber-50 text-amber-700">{skill}</span>)}</div></>}<p className="mt-4 text-xs text-slate-500">{item.employment_type} · {item.work_mode} · {item.location}</p></article>)}</div>
}

function JobList({mode}:{mode:'saved'|'recruiter'}){
  const query=useQuery({queryKey:[mode==='saved'?'saved-jobs':'recruiter-jobs'],queryFn:()=>mode==='saved'?jobsApi.saved():jobsApi.list({status:'all'})})
  if(query.isPending)return <p className="text-slate-500">Loading jobs…</p>
  if(query.isError)return <ErrorMessage error={query.error}/>
  if(!query.data.length)return <EmptyState title={mode==='saved'?'No saved jobs':'No jobs posted'} detail={mode==='saved'?'Save a job to find it here.':'Create a job listing to get started.'}/>
  return <div className="grid gap-4 lg:grid-cols-2">{query.data.map(job=><JobCard key={job.id} job={job} showActions={mode==='saved'}/>)}</div>
}

function ResumeWorkspace({analysis}:{analysis:boolean}){
  const inputRef=useRef<HTMLInputElement>(null)
  const queryClient=useQueryClient()
  const [validationError,setValidationError]=useState('')
  const resumeQuery=useQuery({queryKey:['resume','latest'],queryFn:resumesApi.latest,retry:false})
  const uploadMutation=useMutation({
    mutationFn:resumesApi.upload,
    onSuccess:()=>{
      queryClient.invalidateQueries({queryKey:['resume','latest']})
      queryClient.invalidateQueries({queryKey:['job-matches']})
    },
  })
  const resume=uploadMutation.data?{filename:uploadMutation.data.filename,skills:uploadMutation.data.skills,uploaded_at:uploadMutation.data.uploaded_at}:resumeQuery.data
  const matchesQuery=useQuery({
    queryKey:['job-matches'],
    queryFn:jobsApi.matches,
    enabled:analysis&&Boolean(resume),
  })
  function chooseFile(event:React.ChangeEvent<HTMLInputElement>){
    const input=event.currentTarget
    const file=input.files?.[0]
    input.value=''
    if(!file)return
    const extension=file.name.toLowerCase().split('.').pop()
    if(extension!=='pdf'&&extension!=='docx'){
      setValidationError('Choose a PDF or DOCX file.')
      return
    }
    if(file.size>10*1024*1024){
      setValidationError('The selected file is larger than 10 MB.')
      return
    }
    setValidationError('')
    uploadMutation.mutate(file)
  }
  const missingResume=resumeQuery.isError&&axios.isAxiosError(resumeQuery.error)&&resumeQuery.error.response?.status===404
  return <><Header title={analysis?'Resume analysis':'Resume center'} action={<button onClick={()=>inputRef.current?.click()} className="btn btn-primary"><Upload size={16}/> Upload resume</button>}/>
    <input ref={inputRef} type="file" accept=".pdf,.docx" className="hidden" onChange={chooseFile}/>
    <p className="mb-4 text-sm text-slate-500">PDF or DOCX, up to 10 MB. The backend extracts skills for job matching.</p>
    {validationError&&<p role="alert" className="mb-4 text-sm text-rose-700">{validationError}</p>}
    {uploadMutation.isPending&&<p role="status" className="mb-4 text-sm text-indigo-700">Uploading and analyzing resume…</p>}
    {uploadMutation.isError&&<ErrorMessage error={uploadMutation.error}/>}
    {resumeQuery.isError&&!missingResume&&<ErrorMessage error={resumeQuery.error}/>}
    {resume&&<div className="card p-6">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><FileText/></div><div><h2 className="font-black">{resume.filename}</h2><p className="text-xs text-slate-500">Uploaded {new Date(resume.uploaded_at).toLocaleString()}</p></div></div>{analysis&&<span className="badge bg-emerald-50 text-emerald-700">Analysis ready</span>}</div>
      <div className="mt-6 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600"><Sparkles size={18}/></div><div><p className="font-black">{resume.skills.length} skills extracted</p><p className="text-xs text-slate-500">Identified from the uploaded file by the backend.</p></div></div>
      {resume.skills.length?<div className="mt-4 flex flex-wrap gap-2">{resume.skills.map(skill=><span key={skill} className="badge bg-indigo-50 text-indigo-700">{skill}</span>)}</div>:<p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">No supported skills were found in this file. Try uploading a clearer or more complete resume.</p>}
    </div>}
    {analysis&&resume&&<section className="mt-6">
      <Header title="Job match analysis" subtitle="Calculated from your resume and open roles"/>
      {matchesQuery.isPending?<p className="text-slate-500">Comparing your resume with open jobs…</p>:matchesQuery.isError?<ErrorMessage error={matchesQuery.error}/>:matchesQuery.data.length===0?<EmptyState title="No open jobs to analyze yet" detail="Your extracted skills are shown above. Match scores and suggestions will appear when open jobs are available."/>:<div className="space-y-4">{matchesQuery.data.map(item=><article key={item.id} className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-black">{item.title}</h3><p className="mt-1 text-sm text-slate-500">{item.company} · {item.location}</p></div><div className="text-right"><p className="text-2xl font-black text-indigo-700">{item.match.overall_score}%</p><p className="text-xs text-slate-500">overall match</p></div></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-emerald-50 p-4"><p className="text-sm font-bold text-emerald-800">Skills matched</p><p className="mt-2 text-sm text-emerald-900">{item.match.matched_skills.length?item.match.matched_skills.join(', '):'No required skills matched yet.'}</p></div><div className="rounded-xl bg-amber-50 p-4"><p className="text-sm font-bold text-amber-800">Skills not listed</p><p className="mt-2 text-sm text-amber-900">{item.match.missing_skills.length?item.match.missing_skills.join(', '):'All listed job skills appear in your resume.'}</p></div></div>
        {item.match.improvement_suggestions.length>0&&<><h4 className="mt-5 font-bold">Suggestions from the matching engine</h4><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{item.match.improvement_suggestions.map(suggestion=><li key={suggestion}>{suggestion}</li>)}</ul></>}
      </article>)}</div>}
    </section>}
    {!resume&&resumeQuery.isPending&&<p className="text-slate-500">Loading your resume…</p>}
    {!resume&&missingResume&&<div className="space-y-5">
      <div className="card grid gap-6 p-7 md:grid-cols-[1fr_auto] md:items-center"><div><div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700"><Sparkles size={14}/> {analysis?'Personalized resume insights':'Resume workspace'}</div><h2 className="mt-4 text-2xl font-black">{analysis?'Your analysis starts with a resume':'Add your resume to get started'}</h2><p className="mt-2 max-w-2xl leading-7 text-slate-500">{analysis?'Upload a PDF or DOCX and the backend will extract supported skills, compare them against open jobs, and return match-specific suggestions.':'Keep your current resume in one place. Upload a PDF or DOCX to extract skills and make job matching available.'}</p></div><button onClick={()=>inputRef.current?.click()} className="btn btn-primary"><Upload size={16}/>{analysis?'Upload to analyze':'Choose resume'}</button></div>
      <div className="grid gap-4 md:grid-cols-3">{[
        {title:'Extract skills',detail:'The backend identifies supported skills present in your resume.',icon:FileText},
        {title:'Compare with roles',detail:'Your skills are compared with the requirements of open jobs.',icon:BriefcaseBusiness},
        {title:'Get practical suggestions',detail:'Match results include missing skills and improvement suggestions.',icon:Sparkles},
      ].map(({title,detail,icon:Icon})=><div key={title} className="card p-5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Icon size={19}/></div><h3 className="mt-4 font-black">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{detail}</p></div>)}</div>
      <p className="text-xs text-slate-400">PDF or DOCX · Maximum 10 MB</p>
    </div>}
  </>
}

function ProfileWorkspace(){
  const queryClient=useQueryClient()
  const userQuery=useQuery({queryKey:['auth','me'],queryFn:authApi.me})
  const updateMutation=useMutation({mutationFn:authApi.updateProfile,onSuccess:()=>queryClient.invalidateQueries({queryKey:['auth','me']})})
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const numeric=(key:string)=>String(form.get(key)??'').trim()===''?undefined:Number(form.get(key))
    updateMutation.mutate({
      full_name:String(form.get('full_name')??'').trim(),
      title:String(form.get('title')??'').trim(),
      location:String(form.get('location')??'').trim(),
      portfolio:String(form.get('portfolio')??'').trim(),
      target_role:String(form.get('target_role')??'').trim(),
      employment_type:String(form.get('employment_type')??'').trim(),
      work_arrangement:String(form.get('work_arrangement')??'').trim(),
      years_experience:numeric('years_experience'),
      salary_min:numeric('salary_min'),
      salary_max:numeric('salary_max'),
    })
  }
  if(userQuery.isPending)return <p className="text-slate-500">Loading profile…</p>
  if(userQuery.isError)return <ErrorMessage error={userQuery.error}/>
  const profile=userQuery.data.profile??{}
  const value=(key:string)=>String(profile[key]??'')
  return <><Header title="My profile"/><form className="card p-6" onSubmit={submit}><div className="grid gap-4 md:grid-cols-2">
    <label className="text-sm font-bold text-slate-600">Full name<input name="full_name" required minLength={2} className="field mt-2" defaultValue={userQuery.data.full_name}/></label>
    <label className="text-sm font-bold text-slate-600">Email<input className="field mt-2" value={userQuery.data.email} disabled/></label>
    <label className="text-sm font-bold text-slate-600">Professional title<input name="title" className="field mt-2" defaultValue={value('title')}/></label>
    <label className="text-sm font-bold text-slate-600">Location<input name="location" className="field mt-2" defaultValue={value('location')}/></label>
    <label className="text-sm font-bold text-slate-600">Portfolio URL<input name="portfolio" type="url" className="field mt-2" defaultValue={value('portfolio')}/></label>
    <label className="text-sm font-bold text-slate-600">Years of experience<input name="years_experience" type="number" min="0" className="field mt-2" defaultValue={value('years_experience')}/></label>
    <label className="text-sm font-bold text-slate-600">Target role<input name="target_role" className="field mt-2" defaultValue={value('target_role')}/></label>
    <label className="text-sm font-bold text-slate-600">Employment type<input name="employment_type" className="field mt-2" defaultValue={value('employment_type')}/></label>
    <label className="text-sm font-bold text-slate-600">Work arrangement<input name="work_arrangement" className="field mt-2" defaultValue={value('work_arrangement')}/></label>
    <label className="text-sm font-bold text-slate-600">Minimum salary<input name="salary_min" type="number" min="0" className="field mt-2" defaultValue={value('salary_min')}/></label>
    <label className="text-sm font-bold text-slate-600">Maximum salary<input name="salary_max" type="number" min="0" className="field mt-2" defaultValue={value('salary_max')}/></label>
  </div><button disabled={updateMutation.isPending} className="btn btn-primary mt-6">{updateMutation.isPending?'Saving…':'Save changes'}</button>{updateMutation.isError&&<div className="mt-4"><ErrorMessage error={updateMutation.error}/></div>}{updateMutation.isSuccess&&<p role="status" className="mt-4 text-sm text-emerald-700">Profile saved.</p>}</form></>
}

function NotificationsWorkspace(){
  const applicationsQuery=useQuery({queryKey:['applications','mine'],queryFn:applicationsApi.mine})
  const resumeQuery=useQuery({queryKey:['resume','latest'],queryFn:resumesApi.latest,retry:false})
  const activities=[
    ...(applicationsQuery.data??[]).map(application=>({
      id:`application-${application.id}`,
      title:application.status==='Submitted'?'Application submitted':`Application status: ${application.status}`,
      detail:`${application.job_title} at ${application.company}`,
      date:application.updated_at||application.applied_at,
      icon:application.status==='Rejected'?Clock3:CheckCircle2,
    })),
    ...(resumeQuery.data?[{
      id:`resume-${resumeQuery.data.id}`,
      title:'Resume analyzed',
      detail:`${resumeQuery.data.skills.length} skills extracted from ${resumeQuery.data.filename}.`,
      date:resumeQuery.data.uploaded_at,
      icon:Sparkles,
    }]:[]),
  ].sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime())
  const missingResume=resumeQuery.isError&&axios.isAxiosError(resumeQuery.error)&&resumeQuery.error.response?.status===404
  const hasError=applicationsQuery.isError||(resumeQuery.isError&&!missingResume)
  return <><Header title="Notifications" subtitle="Recent account activity" action={<NavLink to="/seeker/settings" className="btn btn-secondary"><Bell size={16}/> Notification preferences</NavLink>}/>
    <div className="mb-5 flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-900">
      <Bell size={18} className="mt-0.5 shrink-0 text-indigo-600"/>
      <p>The backend doesn’t expose a notification feed yet. This activity list is built from your actual resume and application records.</p>
    </div>
    {hasError&&<div className="mb-5 space-y-3">{applicationsQuery.isError&&<ErrorMessage error={applicationsQuery.error} />}{resumeQuery.isError&&!missingResume&&<ErrorMessage error={resumeQuery.error}/>}</div>}
    {(applicationsQuery.isPending||resumeQuery.isPending)&&<p className="mb-4 text-sm text-slate-500">Checking recent activity…</p>}
    {activities.length>0?<section className="card divide-y divide-slate-100">{activities.map(activity=>{
      const Icon=activity.icon
      const date=new Date(activity.date)
      return <article key={activity.id} className="flex items-start gap-4 p-5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-600"><Icon size={18}/></div>
        <div className="min-w-0 flex-1"><h2 className="font-black">{activity.title}</h2><p className="mt-1 text-sm text-slate-500">{activity.detail}</p><p className="mt-2 text-xs text-slate-400">{Number.isNaN(date.getTime())?'Date unavailable':date.toLocaleString()}</p></div>
      </article>
    })}</section>:<div className="grid gap-5 md:grid-cols-2">
      <div className="card p-6"><div className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Upload size={20}/></div><h2 className="mt-4 font-black">Get resume updates</h2><p className="mt-2 text-sm leading-6 text-slate-500">Upload your resume to see when it’s analyzed and which skills were extracted.</p><NavLink to="/seeker/resume" className="btn btn-primary mt-5">Upload resume</NavLink></div>
      <div className="card p-6"><div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><BriefcaseBusiness size={20}/></div><h2 className="mt-4 font-black">Track your applications</h2><p className="mt-2 text-sm leading-6 text-slate-500">Apply to a role to follow its current status here as the hiring team updates it.</p><NavLink to="/jobs" className="btn btn-secondary mt-5">Explore jobs</NavLink></div>
    </div>}
  </>
}

const preferenceOptions=[
  {key:'email_notifications',label:'Email notifications',description:'Allow account-related email updates.',defaultValue:true},
  {key:'application_updates',label:'Application updates',description:'Show updates when an application changes stage.',defaultValue:true},
  {key:'job_match_alerts',label:'Job match alerts',description:'Keep job match alerts enabled in your preferences.',defaultValue:true},
  {key:'product_updates',label:'Product updates',description:'Receive occasional product news and announcements.',defaultValue:false},
] as const

function SettingsWorkspace(){
  const queryClient=useQueryClient()
  const userQuery=useQuery({queryKey:['auth','me'],queryFn:authApi.me})
  const updateMutation=useMutation({
    mutationFn:authApi.updateProfile,
    onSuccess:()=>queryClient.invalidateQueries({queryKey:['auth','me']}),
  })
  const [preferences,setPreferences]=useState<Record<string,boolean>>(()=>{
    return Object.fromEntries(preferenceOptions.map(({key,defaultValue})=>{
      const saved=localStorage.getItem(`rolewise.preference.${key}`)
      return [key,saved===null?defaultValue:saved==='true']
    }))
  })
  function updatePreference(key:string,value:boolean){
    localStorage.setItem(`rolewise.preference.${key}`,String(value))
    setPreferences(current=>({...current,[key]:value}))
  }
  function saveAccount(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    updateMutation.mutate({full_name:String(form.get('full_name')??'').trim()})
  }
  if(userQuery.isPending)return <><Header title="Settings"/><p className="text-slate-500">Loading account settings…</p></>
  if(userQuery.isError)return <><Header title="Settings"/><ErrorMessage error={userQuery.error}/></>
  return <><Header title="Settings" subtitle="Account and preferences"/>
    <div className="grid gap-5 lg:grid-cols-2">
      <form className="card p-6" onSubmit={saveAccount}>
        <h2 className="text-lg font-black">Account settings</h2>
        <p className="mt-1 text-sm text-slate-500">Update the account details currently supported by the backend.</p>
        <label className="mt-5 block text-sm font-bold text-slate-600">Display name
          <input name="full_name" required minLength={2} className="field mt-2" defaultValue={userQuery.data.full_name}/>
        </label>
        <label className="mt-5 block text-sm font-bold text-slate-600">Email address
          <input type="email" className="field mt-2" value={userQuery.data.email} disabled/>
        </label>
        <p className="mt-2 text-xs text-slate-500">Email changes aren’t supported by the backend.</p>
        <p className="mt-5 text-sm text-slate-600">Account type: <span className="font-bold capitalize">{userQuery.data.role}</span></p>
        <button disabled={updateMutation.isPending} className="btn btn-primary mt-5">{updateMutation.isPending?'Saving…':'Save account'}</button>
        {updateMutation.isError&&<div className="mt-4"><ErrorMessage error={updateMutation.error}/></div>}
        {updateMutation.isSuccess&&<p role="status" className="mt-4 text-sm text-emerald-700">Account name saved.</p>}
      </form>
      <section className="card p-6">
        <h2 className="text-lg font-black">Preferences</h2>
        <p className="mt-1 text-sm text-slate-500">Saved in this browser. The backend doesn’t currently expose notification preference or delivery APIs.</p>
        <div className="mt-3 divide-y divide-slate-100">
          {preferenceOptions.map(({key,label,description})=><label key={key} className="flex items-center justify-between gap-5 py-4">
            <span><span className="block text-sm font-bold">{label}</span><span className="mt-1 block text-xs text-slate-500">{description}</span></span>
            <input type="checkbox" checked={preferences[key]??false} onChange={event=>updatePreference(key,event.target.checked)} className="h-4 w-4 shrink-0 accent-indigo-600"/>
          </label>)}
        </div>
      </section>
    </div>
  </>
}

function CreateJobWorkspace(){
  const queryClient=useQueryClient()
  const createMutation=useMutation({mutationFn:jobsApi.create,onSuccess:()=>{queryClient.invalidateQueries({queryKey:['recruiter-jobs']})}})
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const submitter=(event.nativeEvent as SubmitEvent).submitter
    const number=(key:string)=>String(form.get(key)??'').trim()===''?undefined:Number(form.get(key))
    const skills=(key:string)=>String(form.get(key)??'').split(',').map(value=>value.trim()).filter(Boolean)
    const workModeValue=String(form.get('work_mode')??'Remote')
    const workMode=(['Remote','Hybrid','Onsite'] as const).find(value=>value===workModeValue)??'Remote'
    createMutation.mutate({
      title:String(form.get('title')??'').trim(),
      company:String(form.get('company')??'').trim(),
      team:String(form.get('team')??'').trim()||'General',
      location:String(form.get('location')??'').trim(),
      work_mode:workMode,
      employment_type:String(form.get('employment_type')??'').trim(),
      salary_min:number('salary_min'),
      salary_max:number('salary_max'),
      description:String(form.get('description')??'').trim(),
      required_skills:skills('required_skills'),
      preferred_skills:skills('preferred_skills'),
      status:submitter instanceof HTMLButtonElement&&submitter.value==='draft'?'draft':'open',
    })
  }
  return <><Header title="Create a job"/><form className="card p-6" onSubmit={submit}><div className="grid gap-5 md:grid-cols-2">
    <label className="text-sm font-bold text-slate-600">Job title<input name="title" required className="field mt-2"/></label>
    <label className="text-sm font-bold text-slate-600">Company<input name="company" required className="field mt-2"/></label>
    <label className="text-sm font-bold text-slate-600">Team<input name="team" className="field mt-2"/></label>
    <label className="text-sm font-bold text-slate-600">Location<input name="location" required className="field mt-2" defaultValue="Remote"/></label>
    <label className="text-sm font-bold text-slate-600">Work mode<select name="work_mode" className="field mt-2"><option>Remote</option><option>Hybrid</option><option>Onsite</option></select></label>
    <label className="text-sm font-bold text-slate-600">Employment type<input name="employment_type" required className="field mt-2" defaultValue="Full-time"/></label>
    <label className="text-sm font-bold text-slate-600">Minimum salary<input name="salary_min" type="number" min="0" className="field mt-2"/></label>
    <label className="text-sm font-bold text-slate-600">Maximum salary<input name="salary_max" type="number" min="0" className="field mt-2"/></label>
    <label className="text-sm font-bold text-slate-600 md:col-span-2">Job description<textarea name="description" required className="field mt-2 h-32"/></label>
    <label className="text-sm font-bold text-slate-600">Required skills<input name="required_skills" className="field mt-2" placeholder="React, TypeScript"/></label>
    <label className="text-sm font-bold text-slate-600">Preferred skills<input name="preferred_skills" className="field mt-2" placeholder="GraphQL, Testing"/></label>
  </div><div className="mt-6 flex flex-wrap gap-3"><button type="submit" name="status" value="draft" disabled={createMutation.isPending} className="btn btn-secondary">Save draft</button><button type="submit" name="status" value="open" disabled={createMutation.isPending} className="btn btn-primary">{createMutation.isPending?'Saving…':'Publish job'}</button></div>{createMutation.isError&&<div className="mt-4"><ErrorMessage error={createMutation.error}/></div>}{createMutation.isSuccess&&<p role="status" className="mt-4 text-sm text-emerald-700">Job {createMutation.data.status}.</p>}</form></>
}

function ApplicationList({role}:{role:'seeker'|'recruiter'}){
  const queryClient=useQueryClient()
  const jobsQuery=useQuery({queryKey:['recruiter-jobs'],queryFn:()=>jobsApi.list({status:'all'}),enabled:role==='recruiter'})
  const [jobId,setJobId]=useState('')
  const currentJobId=jobId||jobsQuery.data?.[0]?.id||''
  const applicationsQuery=useQuery({
    queryKey:role==='seeker'?['applications','mine']:['applications','job',currentJobId],
    queryFn:()=>role==='seeker'?applicationsApi.mine():applicationsApi.forJob(currentJobId),
    enabled:role==='seeker'||Boolean(currentJobId),
  })
  const statuses=['Submitted','In review','Shortlisted','Interview','Hired','Rejected'] as const
  const updateMutation=useMutation({
    mutationFn:({id,status}:{id:string;status:Application['status']})=>applicationsApi.updateStatus(id,status),
    onSuccess:()=>queryClient.invalidateQueries({queryKey:['applications','job',currentJobId]}),
  })
  if(role==='recruiter'&&jobsQuery.isPending)return <p className="text-slate-500">Loading your jobs…</p>
  if(role==='recruiter'&&jobsQuery.isError)return <ErrorMessage error={jobsQuery.error}/>
  return <><Header title={role==='seeker'?'My applications':'Applicants'} action={role==='recruiter'&&jobsQuery.data&&jobsQuery.data.length>0?<select aria-label="Select job" className="field" value={currentJobId} onChange={event=>setJobId(event.target.value)}>{jobsQuery.data.map(job=><option key={job.id} value={job.id}>{job.title} · {job.company}</option>)}</select>:undefined}/>
    {role==='recruiter'&&jobsQuery.data?.length===0?<EmptyState title="No jobs posted" detail="Create a job listing before reviewing applicants."/>:applicationsQuery.isPending?<p className="text-slate-500">Loading applications…</p>:applicationsQuery.isError?<ErrorMessage error={applicationsQuery.error}/>:applicationsQuery.data?.length?<div className="card divide-y divide-slate-100">{applicationsQuery.data.map(application=><div key={application.id} className="flex flex-wrap items-center justify-between gap-4 p-5"><div><h2 className="font-black">{role==='seeker'?application.job_title:application.candidate_name}</h2><p className="mt-1 text-sm text-slate-500">{role==='seeker'?application.company:application.job_title+' · '+application.company}</p><p className="mt-1 text-xs text-slate-400">{application.match_score}% match · {application.resume_filename}</p></div><div className="flex items-center gap-3"><span className="badge bg-indigo-50 text-indigo-700">{application.status}</span>{role==='recruiter'&&<select aria-label={`Update status for ${application.candidate_name}`} className="field py-2" value={application.status} disabled={updateMutation.isPending} onChange={event=>{const status=statuses.find(value=>value===event.target.value);if(status)updateMutation.mutate({id:application.id,status})}}>{statuses.map(status=><option key={status}>{status}</option>)}</select>}</div></div>)}</div>:<EmptyState title="No applications yet" detail="Applications submitted through the jobs page will appear here."/>}
    {updateMutation.isError&&<div className="mt-4"><ErrorMessage error={updateMutation.error}/></div>}
  </>
}

function CompareWorkspace(){
  const jobsQuery=useQuery({queryKey:['recruiter-jobs'],queryFn:()=>jobsApi.list({status:'all'})})
  const [jobId,setJobId]=useState('')
  const currentJobId=jobId||jobsQuery.data?.[0]?.id||''
  const applicationsQuery=useQuery({queryKey:['applications','job',currentJobId],queryFn:()=>applicationsApi.forJob(currentJobId),enabled:Boolean(currentJobId)})
  const [selectedIds,setSelectedIds]=useState<string[]>([])
  const compareMutation=useMutation({mutationFn:()=>applicationsApi.compare(currentJobId,selectedIds)})
  function toggle(id:string,checked:boolean){
    setSelectedIds(current=>checked?[...current,id]:current.filter(value=>value!==id))
    compareMutation.reset()
  }
  if(jobsQuery.isPending)return <p className="text-slate-500">Loading jobs…</p>
  if(jobsQuery.isError)return <ErrorMessage error={jobsQuery.error}/>
  return <><Header title="Candidate comparison" action={jobsQuery.data.length>0?<select aria-label="Select job" className="field" value={currentJobId} onChange={event=>{setJobId(event.target.value);setSelectedIds([])}}>{jobsQuery.data.map(job=><option key={job.id} value={job.id}>{job.title}</option>)}</select>:undefined}/>
    {!currentJobId?<EmptyState title="No jobs to compare" detail="Create a job and collect applications first."/>:applicationsQuery.isPending?<p className="text-slate-500">Loading applicants…</p>:applicationsQuery.isError?<ErrorMessage error={applicationsQuery.error}/>:applicationsQuery.data?.length?<div className="card p-5"><p className="mb-4 text-sm text-slate-500">Select 2–5 applicants to compare against the job’s required skills.</p><div className="space-y-3">{applicationsQuery.data.map(application=><label key={application.id} className="flex items-center gap-3"><input type="checkbox" checked={selectedIds.includes(application.id)} onChange={event=>toggle(application.id,event.target.checked)} className="h-4 w-4 accent-indigo-600"/><span className="font-bold">{application.candidate_name}</span><span className="text-sm text-slate-500">{application.match_score}% · {application.status}</span></label>)}</div><button disabled={selectedIds.length<2||selectedIds.length>5||compareMutation.isPending} onClick={()=>compareMutation.mutate()} className="btn btn-primary mt-5">{compareMutation.isPending?'Comparing…':'Compare selected'}</button>{compareMutation.isError&&<div className="mt-4"><ErrorMessage error={compareMutation.error}/></div>}{compareMutation.data&&<ComparisonResult result={compareMutation.data}/>}</div>:<EmptyState title="No applicants for this job" detail="Applicants will appear here after applying to the selected job."/>}
  </>
}

function ComparisonResult({result}:{result:CandidateComparison}){
  return <div className="mt-7 overflow-x-auto"><h2 className="mb-3 font-black">{result.job_title} · skill evidence</h2><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b border-slate-200"><th className="p-3">Required skill</th>{result.candidates.map(candidate=><th key={candidate.id} className="p-3">{candidate.candidate_name} ({candidate.match_score}%)</th>)}</tr></thead><tbody>{result.evidence_matrix.map(row=><tr key={row.criterion} className="border-b border-slate-100"><td className="p-3 font-bold">{row.criterion}</td>{result.candidates.map(candidate=><td key={candidate.id} className="p-3">{row.candidates[candidate.id]??'Not listed'}</td>)}</tr>)}</tbody></table></div>
}

function AdminDataPage({kind}:{kind:'users'|'recruiters'|'jobs'|'applications'}){
  const query=useQuery({
    queryKey:['admin',kind],
    queryFn:async ():Promise<Array<User|Job|Application>>=>{
      if(kind==='users'||kind==='recruiters')return adminApi.users()
      if(kind==='jobs')return adminApi.jobs()
      return adminApi.applications()
    },
  })
  if(query.isPending)return <p className="text-slate-500">Loading {kind}…</p>
  if(query.isError)return <ErrorMessage error={query.error}/>
  const records=kind==='recruiters'?query.data.filter((record):record is User=>'role'in record&&record.role==='recruiter'):query.data
  if(!records.length)return <EmptyState title={`No ${kind} found`} detail="There are no records returned by the backend."/>
  return <div className="card divide-y divide-slate-100">{records.map(record=><div key={record.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-black">{'full_name'in record?record.full_name:'candidate_name'in record?record.candidate_name:record.title}</p><p className="text-sm text-slate-500">{'email'in record?record.email:'job_title'in record?record.job_title:record.company}</p></div><span className="badge bg-slate-100 text-slate-700">{'role'in record?record.role:'status'in record?record.status:''}</span></div>)}</div>
}

function UnavailableWorkspace({title}:{title:string}){
  return <><Header title={title}/><EmptyState title={`${title} is not available yet`} detail="The backend does not currently expose an API for this screen, so no demo data is shown." icon={Bell}/></>
}

export function WorkspacePage(){
  const {pathname}=useLocation()
  const segment=pathname.split('/').filter(Boolean)
  const title=segment.at(-1)?.replaceAll('-',' ').replace(/\b\w/g,char=>char.toUpperCase())||'Workspace'
  const role=segment[0]
  if(pathname.includes('/profile'))return <ProfileWorkspace/>
  if(pathname.includes('/company'))return <UnavailableWorkspace title="Company profile"/>
  if(pathname.includes('resume'))return <ResumeWorkspace analysis={pathname.includes('analysis')}/>
  if(pathname.includes('notifications'))return <NotificationsWorkspace/>
  if(pathname.includes('settings'))return <SettingsWorkspace/>
  if(pathname.includes('/compare'))return <CompareWorkspace/>
  if(pathname.includes('/create'))return <CreateJobWorkspace/>
  if(role==='seeker'&&pathname.includes('recommendations'))return <><Header title="Job recommendations"/><MatchingJobs/></>
  if(role==='seeker'&&pathname.includes('saved-jobs'))return <><Header title="Saved jobs"/><JobList mode="saved"/></>
  if(role==='recruiter'&&pathname.includes('/jobs'))return <><Header title="Manage jobs"/><JobList mode="recruiter"/></>
  if(pathname.includes('/admin/users'))return <><Header title={title}/><AdminDataPage kind="users"/></>
  if(pathname.includes('/admin/recruiters'))return <><Header title={title}/><AdminDataPage kind="recruiters"/></>
  if(pathname.includes('/admin/jobs'))return <><Header title={title}/><AdminDataPage kind="jobs"/></>
  if(pathname.includes('/admin/analytics'))return <AdminOverviewPage/>
  if(pathname.includes('/admin/applications'))return <><Header title={title}/><AdminDataPage kind="applications"/></>
  if(pathname.includes('/applications'))return <ApplicationList role={role==='recruiter'?'recruiter':'seeker'}/>
  return <UnavailableWorkspace title={title}/>
}

function AdminOverviewPage(){
  const query=useQuery({queryKey:['admin','overview'],queryFn:adminApi.overview})
  if(query.isPending)return <p className="text-slate-500">Loading platform overview…</p>
  if(query.isError)return <ErrorMessage error={query.error}/>
  const stats=[['Users',query.data.users_count],['Recruiters',query.data.recruiters_count],['Jobs',query.data.jobs_count],['Flagged jobs',query.data.flagged_jobs_count],['Applications',query.data.applications_count],['Resumes analyzed',query.data.resumes_analyzed_count]]
  return <><Header title="Platform overview" subtitle="Admin dashboard"/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{stats.map(([label,value])=><div key={label} className="card p-5"><p className="text-sm font-bold text-slate-500">{label}</p><p className="mt-3 text-3xl font-black">{value}</p></div>)}</div></>
}
