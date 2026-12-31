import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Bell, Download, Edit3, Eye, FileText, Heart, Search, Settings, Sparkles, Upload } from 'lucide-react'
import { candidates, jobs } from './mock'

import {
  applyToJobApi,
  compareCandidatesApi,
  computeResumeScore,
  createJobApi,
  extractMatchPercent,
  getStoredUser,
  setSession,
  getAccessToken,
  fetchCurrentUser,
  getAdminApplicationsApi,
  getAdminJobsApi,
  getAdminUsersApi,
  getJobApplicantsApi,
  getJobMatchesApi,
  getMyApplicationsApi,
  getSavedJobsApi,
  listJobsApi,
  moderateAdminJobApi,
  toggleSaveJobApi,
  updateApplicationStatusApi,
  updateProfileApi,
  uploadResumeApi,
  getLatestResumeApi,
  verifyRecruiterApi,
  type ResumeRecord,
  getNotificationsApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
} from './services/api'

function Header({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-indigo-600">{subtitle || 'Workspace'}</p>
        <h1 className="mt-1 text-3xl font-black">{title}</h1>
      </div>
      {action}
    </div>
  )
}

function getInitials(label: string, fallback: string) {
  const parts = label
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
  const initials = parts.map((p) => p[0]?.toUpperCase()).join('')
  return initials || fallback
}

function formatFileSize(bytes: number) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getJobId(job: any): string {
  return String(job?.id ?? job?._id ?? job?.job_id ?? '')
}

function getUserId(user: any): string {
  return String(user?.id ?? user?._id ?? user?.user_id ?? '')
}

function getAppId(app: any): string {
  return String(app?.id ?? app?._id ?? app?.application_id ?? '')
}

export function WorkspacePage() {
  const { pathname } = useLocation()
  const segment = pathname.split('/').filter(Boolean)
  const title = segment.at(-1)?.replaceAll('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Workspace'
  const role = segment[0]
  const storedUser = getStoredUser()

  const userName = storedUser?.full_name || storedUser?.name || storedUser?.email?.split('@')[0] || 'Rolewise User'
  const userEmail = storedUser?.email || ''
  const userInitials = getInitials(userName || userEmail, 'RW')

  const [seekerForm, setSeekerForm] = useState({
    fullName: userName,
    email: userEmail,
    phone: '',
    location: '',
    education: '',
    experience: '',
    summary: '',
    skills: '',
  })

  const [companyForm, setCompanyForm] = useState({
    companyName: 'Northstar Labs',
    industry: 'Technology',
    website: 'northstarlabs.com',
    location: 'Bengaluru, India',
    size: '51–200',
    founded: '2018',
    description: 'People-first SaaS company',
    email: userEmail || 'hiring@northstarlabs.com',
  })

  const [savingProfile, setSavingProfile] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')

  const [settingsForm, setSettingsForm] = useState({
    displayName: userName,
    email: userEmail,
    phone: '',
  })

  // Resume upload, backend persistence & preview state
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [resumeRecord, setResumeRecord] = useState<ResumeRecord | null>(null)
  const [uploading, setUploading] = useState(false)
  const [resumeNotice, setResumeNotice] = useState('')

  // Live jobs, saved jobs, and applications state
  const [liveJobs, setLiveJobs] = useState<any[]>([])
  const [savedJobIds, setSavedJobIds] = useState<string[]>([])
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([])
  const [myApplications, setMyApplications] = useState<any[]>([])
  const [jobSearch, setJobSearch] = useState('')
  const [busyJobId, setBusyJobId] = useState('')
  const [jobNotice, setJobNotice] = useState('')
  const [selectedJob, setSelectedJob] = useState<any | null>(null)

  // Recruiter create job & applicants state
  const [jobForm, setJobForm] = useState({
    title: '',
    company: 'Northstar Labs',
    location: '',
    employment_type: 'Full-time',
    experience: '',
    salary: '',
    vacancies: '1',
    deadline: '',
    description: '',
    skills: '',
    preferred_skills: '',
  })
  const [publishingJob, setPublishingJob] = useState(false)
  const [recruiterJobs, setRecruiterJobs] = useState<any[]>([])
  const [selectedRecruiterJobId, setSelectedRecruiterJobId] = useState('')
  const [jobApplicants, setJobApplicants] = useState<any[]>([])

  // Recruiter candidate compare state
  const [compareJobs, setCompareJobs] = useState<any[]>([])
  const [selectedCompareJobId, setSelectedCompareJobId] = useState('')
  const [compareApplicants, setCompareApplicants] = useState<any[]>([])
  const [compareResult, setCompareResult] = useState<any[] | null>(null)
  const [loadingCompare, setLoadingCompare] = useState(false)

  // Admin state
  const [adminUsers, setAdminUsers] = useState<any[]>([])
  const [adminJobs, setAdminJobs] = useState<any[]>([])
  const [adminApps, setAdminApps] = useState<any[]>([])

  // Live notifications state
  const [liveNotifications, setLiveNotifications] = useState<any[]>([])
  const [loadingNotifications, setLoadingNotifications] = useState(false)

  useEffect(() => {
    setJobNotice('')
    setSelectedJob(null)
  }, [pathname])

  useEffect(() => {
    if (!pathname.includes('notifications')) return
    let active = true
    setLoadingNotifications(true)
    getNotificationsApi()
      .then((list) => {
        if (!active) return
        setLiveNotifications(Array.isArray(list) ? list : [])
      })
      .finally(() => {
        if (active) setLoadingNotifications(false)
      })
    return () => {
      active = false
    }
  }, [pathname])

  const isResumeRoute = pathname.includes('resume')
  const isProfileRoute = pathname.includes('profile') || pathname.includes('company')
  const isSavedJobsRoute = pathname.includes('saved-jobs')
  const isRecommendationsRoute = pathname.includes('recommendations')
  const isJobsRoute = pathname.includes('jobs')
  const isSeekerApplicationsRoute = role === 'seeker' && pathname.includes('applications')
  const isRecruiterApplicationsRoute = role === 'recruiter' && pathname.includes('applications')
  const isAdminRecruitersRoute = role === 'admin' && pathname.includes('recruiters')
  const isAdminUsersRoute = role === 'admin' && pathname.includes('users')
  const isAdminJobsRoute = role === 'admin' && pathname.includes('admin/jobs')
  const isAdminAppsRoute = role === 'admin' && pathname.includes('applications')

  const profileStorageKey = `rolewise_seeker_profile_${userEmail || 'default'}`

  useEffect(() => {
    if (!isProfileRoute || role !== 'seeker') return
    let active = true
    let cached: Partial<typeof seekerForm> = {}
    try {
      cached = JSON.parse(localStorage.getItem(profileStorageKey) || '{}')
    } catch {
      cached = {}
    }

    fetchCurrentUser().then((rawUser: any) => {
      if (!active) return
      const user = rawUser?.profile || rawUser?.data || rawUser?.user || rawUser || {}
      const pick = (backendVal: any, cachedVal: any, fallback = '') => {
        if (Array.isArray(backendVal) && backendVal.length > 0) return backendVal.join(', ')
        if (typeof backendVal === 'string' && backendVal.trim().length > 0) return backendVal
        if (typeof cachedVal === 'string' && cachedVal.trim().length > 0) return cachedVal
        return fallback
      }

      setSeekerForm((prev) => ({
        fullName: pick(user.full_name ?? user.name, cached.fullName, prev.fullName),
        email: pick(user.email, cached.email, prev.email),
        phone: pick(user.phone, cached.phone),
        location: pick(user.location, cached.location),
        education: pick(user.education, cached.education),
        experience: pick(user.experience, cached.experience),
        summary: pick(user.summary, cached.summary),
        skills: pick(user.skills, cached.skills),
      }))
    })
    return () => {
      active = false
    }
  }, [isProfileRoute, role, profileStorageKey])

  useEffect(() => {
    if (!isResumeRoute) return
    let active = true
    getLatestResumeApi().then((record) => {
      if (!active || !record) return
      setResumeRecord(record)
      const name = record.filename || record.file_name
      if (name) {
        setResumeNotice(`Loaded "${name}" from your account.`)
      }
    })
    return () => {
      active = false
    }
  }, [isResumeRoute, pathname])

  useEffect(() => {
    if (role !== 'seeker' || (!isSavedJobsRoute && !isRecommendationsRoute && !isJobsRoute && !isSeekerApplicationsRoute)) {
      return
    }
    let active = true
    Promise.all([
      isSavedJobsRoute ? getSavedJobsApi() : isRecommendationsRoute ? getJobMatchesApi() : listJobsApi(),
      getSavedJobsApi(),
      getMyApplicationsApi(),
    ]).then(([primaryList, savedList, appsList]) => {
      if (!active) return
      const jobsArr = Array.isArray(primaryList) ? primaryList : []
      setLiveJobs(jobsArr)

      const savedArr = Array.isArray(savedList) ? savedList : []
      setSavedJobIds(savedArr.map((j: any) => getJobId(j?.job || j)).filter(Boolean))

      const appsArr = Array.isArray(appsList) ? appsList : []
      setMyApplications(appsArr)
      setAppliedJobIds(
        appsArr
          .map((a: any) => String(a?.job_id ?? a?.job?.id ?? a?.job?._id ?? ''))
          .filter(Boolean),
      )
    })
    return () => {
      active = false
    }
  }, [role, pathname, isSavedJobsRoute, isRecommendationsRoute, isJobsRoute, isSeekerApplicationsRoute])

  useEffect(() => {
    if (role === 'admin') {
      let active = true
      Promise.all([getAdminUsersApi(), getAdminJobsApi(), getAdminApplicationsApi()]).then(
        ([usersList, jobsList, appsList]) => {
          if (!active) return
          setAdminUsers(Array.isArray(usersList) ? usersList : [])
          setAdminJobs(Array.isArray(jobsList) ? jobsList : [])
          setAdminApps(Array.isArray(appsList) ? appsList : [])
        },
      )
      return () => {
        active = false
      }
    }

    if (role === 'recruiter' && (isRecruiterApplicationsRoute || pathname.includes('jobs'))) {
      let active = true
      listJobsApi().then((list) => {
        if (!active) return
        const arr = Array.isArray(list) ? list : []
        setRecruiterJobs(arr)
        const firstId = getJobId(arr[0])
        if (firstId) setSelectedRecruiterJobId((prev) => prev || firstId)
      })
      return () => {
        active = false
      }
    }
  }, [role, pathname, isRecruiterApplicationsRoute])

  useEffect(() => {
    if (!isRecruiterApplicationsRoute || !selectedRecruiterJobId) return
    let active = true
    getJobApplicantsApi(selectedRecruiterJobId).then((list) => {
      if (!active) return
      setJobApplicants(Array.isArray(list) ? list : [])
    })
    return () => {
      active = false
    }
  }, [isRecruiterApplicationsRoute, selectedRecruiterJobId])

  useEffect(() => {
    if (role !== 'recruiter' || !pathname.includes('compare')) return
    let active = true
    setLoadingCompare(true)
    listJobsApi()
      .then((list) => {
        if (!active) return
        const arr = Array.isArray(list) ? list : []
        setCompareJobs(arr)
        const firstId = getJobId(arr[0])
        if (firstId) {
          setSelectedCompareJobId((prev) => prev || firstId)
        } else {
          setLoadingCompare(false)
        }
      })
      .catch(() => {
        if (active) setLoadingCompare(false)
      })
    return () => {
      active = false
    }
  }, [role, pathname])

  useEffect(() => {
    if (role !== 'recruiter' || !pathname.includes('compare') || !selectedCompareJobId) return
    let active = true
    setLoadingCompare(true)
    setCompareResult(null)

    getJobApplicantsApi(selectedCompareJobId)
      .then(async (list) => {
        if (!active) return
        const apps = Array.isArray(list) ? list : []
        setCompareApplicants(apps)

        const ids = apps.map((a: any) => getAppId(a)).filter(Boolean).slice(0, 3)
        if (ids.length >= 2) {
          try {
            const res = await compareCandidatesApi(ids)
            const rows = Array.isArray(res) ? res : res?.candidates || res?.comparisons || res?.items || null
            if (active && Array.isArray(rows) && rows.length > 0) {
              setCompareResult(rows)
            }
          } catch {
            // Fall back to mapped applicant records
          }
        }
      })
      .finally(() => {
        if (active) setLoadingCompare(false)
      })

    return () => {
      active = false
    }
  }, [role, pathname, selectedCompareJobId])

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const validExt = /\.(pdf|docx)$/i.test(file.name)
    if (!validExt) {
      setResumeNotice('Please choose a PDF or DOCX file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setResumeNotice('File is larger than 10 MB. Please choose a smaller file.')
      return
    }

    if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
    const localUrl = URL.createObjectURL(file)
    setSelectedFile(file)
    setPreviewUrl(localUrl)
    setUploading(true)
    setResumeNotice(`Uploading "${file.name}"...`)

    try {
      const saved = await uploadResumeApi(file)
      setResumeRecord({
        ...saved,
        filename: saved.filename || saved.file_name || file.name,
        size: saved.size || file.size,
      })
      setResumeNotice(`Uploaded and saved "${file.name}" (${formatFileSize(file.size)}).`)
    } catch {
      setResumeNotice(`Selected "${file.name}" locally, but upload to server failed. Check /api/resumes/upload.`)
    } finally {
      setUploading(false)
    }
  }

  function handlePreviewResume() {
    const targetUrl = previewUrl || resumeRecord?.preview_url || resumeRecord?.download_url
    if (!targetUrl) {
      setResumeNotice('Upload a resume first to preview it.')
      return
    }
    window.open(targetUrl, '_blank', 'noopener,noreferrer')
  }

  function handleDownloadReport(score: number, scoreLabel: string, filename: string, skills: string[], tips: string[]) {
    const targetUrl = previewUrl || resumeRecord?.preview_url || resumeRecord?.download_url
    if (targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer')
      return
    }
    const content = [
      `Rolewise Resume Report`,
      `Candidate: ${userName}`,
      `File: ${filename}`,
      `Score: ${score}/100 (${scoreLabel})`,
      `Skills: ${skills.join(', ')}`,
      `Recommendations:`,
      ...tips.map((t) => `- ${t}`),
    ].join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${filename.replace(/\.[^.]+$/, '')}_report.txt`
    link.click()
    URL.revokeObjectURL(url)
    setResumeNotice('Downloaded resume report.')
  }

  async function handleToggleSave(job: any) {
    const id = getJobId(job?.job || job)
    if (!id) return
    setBusyJobId(id)
    try {
      await toggleSaveJobApi(id)
      const isSaved = savedJobIds.includes(id)
      setSavedJobIds((prev) => (isSaved ? prev.filter((x) => x !== id) : [...prev, id]))
      if (isSavedJobsRoute && isSaved) {
        setLiveJobs((prev) => prev.filter((item) => getJobId(item?.job || item) !== id))
      }
      setJobNotice(isSaved ? 'Removed from saved jobs.' : 'Saved to your jobs.')
    } catch {
      setJobNotice('Could not update saved job. Check /api/jobs/{job_id}/save.')
    } finally {
      setBusyJobId('')
      setTimeout(() => setJobNotice(''), 2500)
    }
  }

  async function handleApplyJob(job: any) {
    const id = getJobId(job?.job || job)
    if (!id) return
    setBusyJobId(id)
    try {
      const created = await applyToJobApi(id)
      setAppliedJobIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
      setMyApplications((prev) => [
        created || {
          id: `app-${id}`,
          job_id: id,
          title: job.title || job.role || 'Role',
          company: job.company || job.company_name || 'Company',
          status: 'Applied',
        },
        ...prev,
      ])
      setJobNotice('Application submitted.')
    } catch {
      setJobNotice('Could not submit application. Check /api/applications/jobs/{job_id}/apply.')
    } finally {
      setBusyJobId('')
      setTimeout(() => setJobNotice(''), 2500)
    }
  }

  async function handlePublishJob() {
    if (!jobForm.title.trim()) {
      setJobNotice('Enter a job title before publishing.')
      return
    }
    setPublishingJob(true)
    try {
      await createJobApi({
        title: jobForm.title.trim(),
        company: jobForm.company.trim() || companyForm.companyName,
        location: jobForm.location.trim() || 'Remote',
        employment_type: jobForm.employment_type,
        experience: jobForm.experience.trim(),
        salary: jobForm.salary.trim(),
        vacancies: Number(jobForm.vacancies) || 1,
        deadline: jobForm.deadline || undefined,
        description: jobForm.description.trim(),
        skills: jobForm.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferred_skills: jobForm.preferred_skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })
      setJobNotice(`Published "${jobForm.title.trim()}".`)
      setJobForm((prev) => ({
        ...prev,
        title: '',
        location: '',
        experience: '',
        salary: '',
        description: '',
        skills: '',
        preferred_skills: '',
      }))
    } catch {
      setJobNotice('Failed to publish job. Check POST /api/jobs/.')
    } finally {
      setPublishingJob(false)
      setTimeout(() => setJobNotice(''), 3000)
    }
  }

 async function handleVerifyRecruiter(userId: string) {
  try {
    await verifyRecruiterApi(userId, 'Verified')
    setAdminUsers((prev) =>
      prev.map((u) =>
        getUserId(u) === userId
          ? { ...u, is_verified: true, verified: true, verification_status: 'Verified' }
          : u,
      ),
    )
    setJobNotice('Recruiter verified.')
  } catch {
    setJobNotice('Could not verify recruiter.')
  }
}


 async function handleModerateJob(jobId: string, targetStatus: 'open' | 'flagged') {
  if (!jobId) return
  try {
    const res = await moderateAdminJobApi(jobId, targetStatus)
    const nextStatus =
      res?.status === 'open' || res?.status === 'flagged' || res?.status === 'closed' || res?.status === 'draft'
        ? res.status
        : targetStatus

    setAdminJobs((prev) =>
      prev.map((j) => (getJobId(j) === jobId ? { ...j, status: nextStatus } : j)),
    )
    setJobNotice(nextStatus === 'open' ? 'Job approved and opened.' : `Job marked as ${nextStatus}.`)
  } catch (err: any) {
    const detail = err?.response?.data?.detail
    const message =
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
          ? detail.map((d: any) => d?.msg).filter(Boolean).join(', ')
          : 'Could not moderate job.'
    setJobNotice(message || 'Could not moderate job.')
  }
}




  async function handleStatusChange(appId: string, status: string) {
    try {
      await updateApplicationStatusApi(appId, status)
      setJobApplicants((prev) => prev.map((a) => (getAppId(a) === appId ? { ...a, status } : a)))
      setSelectedJob((prev: any) =>
        prev && getAppId(prev) === appId ? { ...prev, status } : prev,
      )
      setJobNotice(`Applicant status updated to ${status}.`)
    } catch {
      setJobNotice('Could not update applicant status.')
    }
  }

  async function handleSaveProfile() {
    if (role === 'seeker') {
      setSavingProfile(true)
      try {
        await updateProfileApi({
          full_name: seekerForm.fullName,
          phone: seekerForm.phone,
          location: seekerForm.location,
          education: seekerForm.education,
          experience: seekerForm.experience,
          summary: seekerForm.summary,
          skills: seekerForm.skills,
        })
        const token = getAccessToken()
        const updatedUser = {
          ...(storedUser || {}),
          role: storedUser?.role || 'seeker',
          full_name: seekerForm.fullName,
          name: seekerForm.fullName,
          email: seekerForm.email || storedUser?.email || '',
          phone: seekerForm.phone,
          location: seekerForm.location,
          education: seekerForm.education,
          experience: seekerForm.experience,
          summary: seekerForm.summary,
          skills: seekerForm.skills,
        }
        if (token) {
          setSession(token, updatedUser)
        }
        try {
          localStorage.setItem(profileStorageKey, JSON.stringify(seekerForm))
        } catch {
          // ignore storage errors
        }
        setSavedNotice('Profile saved permanently.')
      } catch {
        setSavedNotice('Failed to save profile. Check PUT /api/auth/profile.')
      } finally {
        setSavingProfile(false)
      }
      setTimeout(() => setSavedNotice(''), 2500)
      return
    }

    setSavedNotice('Changes saved for this session.')
    setTimeout(() => setSavedNotice(''), 2500)
  }

  if (isProfileRoute) {
    const isSeeker = role === 'seeker'
    const activeInitials = isSeeker ? getInitials(seekerForm.fullName || userEmail, 'RW') : getInitials(companyForm.companyName, 'NL')
    const activeHeading = isSeeker ? seekerForm.fullName || 'Job Seeker' : companyForm.companyName
    const activeSub = isSeeker ? storedUser?.role || 'Job Seeker' : 'Recruitment team'

    const profileFields = isSeeker
      ? [
          seekerForm.fullName,
          seekerForm.email,
          seekerForm.phone,
          seekerForm.location,
          seekerForm.education,
          seekerForm.experience,
          seekerForm.summary,
          seekerForm.skills,
        ]
      : [companyForm.companyName, companyForm.industry, companyForm.website, companyForm.location, companyForm.email]
    const completionPct = Math.round(
      (profileFields.filter((v) => String(v || '').trim().length > 0).length / profileFields.length) * 100,
    )

    return (
      <>
        <Header
          title={isSeeker ? 'My profile' : 'Company profile'}
          action={
            <button
              type="button"
              disabled={savingProfile}
              onClick={handleSaveProfile}
              className="btn btn-primary disabled:opacity-60"
            >
              <Edit3 size={16} /> {savingProfile ? 'Saving...' : 'Save changes'}
            </button>
          }
        />
        {savedNotice && (
          <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
            {savedNotice}
          </p>
        )}
        <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
          <aside className="card h-fit p-6 text-center">
            <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-indigo-100 text-2xl font-black text-indigo-700">
              {activeInitials}
            </div>
            <h2 className="mt-4 font-black">{activeHeading}</h2>
            <p className="mt-1 text-sm text-slate-500">{activeSub}</p>
            <div className="mt-5 h-2 rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${completionPct}%` }} />
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-500">{completionPct}% complete</p>
          </aside>
          <div className="card p-6">
            {isSeeker ? (
              <div className="grid gap-4 md:grid-cols-2">
                <label className="text-sm font-bold text-slate-600">
                  Full name
                  <input className="field mt-2" value={seekerForm.fullName} onChange={(e) => setSeekerForm({ ...seekerForm, fullName: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Email
                  <input className="field mt-2" value={seekerForm.email} onChange={(e) => setSeekerForm({ ...seekerForm, email: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Phone
                  <input className="field mt-2" placeholder="+91 ..." value={seekerForm.phone} onChange={(e) => setSeekerForm({ ...seekerForm, phone: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Location
                  <input className="field mt-2" placeholder="City, Country" value={seekerForm.location} onChange={(e) => setSeekerForm({ ...seekerForm, location: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Education
                  <input className="field mt-2" placeholder="B.Tech / Degree" value={seekerForm.education} onChange={(e) => setSeekerForm({ ...seekerForm, education: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Experience
                  <input className="field mt-2" placeholder="e.g. Fresher / 1 year" value={seekerForm.experience} onChange={(e) => setSeekerForm({ ...seekerForm, experience: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Professional summary
                  <textarea className="field mt-2 h-24" placeholder="Write a short summary..." value={seekerForm.summary} onChange={(e) => setSeekerForm({ ...seekerForm, summary: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Skills
                  <textarea className="field mt-2 h-24" placeholder="React, TypeScript, Python..." value={seekerForm.skills} onChange={(e) => setSeekerForm({ ...seekerForm, skills: e.target.value })} />
                </label>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <label className="text-sm font-bold text-slate-600">
                  Company name
                  <input className="field mt-2" value={companyForm.companyName} onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Industry
                  <input className="field mt-2" value={companyForm.industry} onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Website
                  <input className="field mt-2" value={companyForm.website} onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Location
                  <input className="field mt-2" value={companyForm.location} onChange={(e) => setCompanyForm({ ...companyForm, location: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Company size
                  <input className="field mt-2" value={companyForm.size} onChange={(e) => setCompanyForm({ ...companyForm, size: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Founded
                  <input className="field mt-2" value={companyForm.founded} onChange={(e) => setCompanyForm({ ...companyForm, founded: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Description
                  <textarea className="field mt-2 h-24" value={companyForm.description} onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })} />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Company email
                  <input className="field mt-2" value={companyForm.email} onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })} />
                </label>
              </div>
            )}
          </div>
        </div>
      </>
    )
  }

  if (isResumeRoute) {
    const analysis = pathname.includes('analysis')
    const improvement = pathname.includes('improvement')
    const safeFilePrefix = userName.replace(/\s+/g, '_') || 'Resume'
    const activeFilename =
      selectedFile?.name || resumeRecord?.filename || resumeRecord?.file_name || `${safeFilePrefix}_Resume.pdf`
    const activeSize = selectedFile?.size || resumeRecord?.size || 0
    const skills =
      resumeRecord?.skills?.length || resumeRecord?.extracted_skills?.length
        ? resumeRecord.skills || resumeRecord.extracted_skills || []
        : ['React', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Git', 'REST APIs', 'SQL']
    const { score, isEstimated } = computeResumeScore(resumeRecord)
    const scoreLabel =
      score >= 80 ? (isEstimated ? 'Estimated · Strong' : 'Excellent') : score >= 50 ? (isEstimated ? 'Estimated · Good' : 'Good') : score > 0 ? 'Fair' : 'Needs upload'
    const tips =
      resumeRecord?.suggestions?.length || resumeRecord?.improvements?.length
        ? resumeRecord.suggestions || resumeRecord.improvements || []
        : ['Add measurable project outcomes', 'Include more role-specific keywords', 'Make education and certifications easier to scan']
    const canPreview = Boolean(previewUrl || resumeRecord?.preview_url || resumeRecord?.download_url)

    return (
      <>
        <input ref={fileInputRef} type="file" accept=".pdf,.docx" className="hidden" onChange={handleFileChange} />
        <Header
          title={analysis ? 'Resume analysis' : improvement ? 'Resume improvement' : 'Resume center'}
          action={
            analysis || improvement ? (
              <button type="button" onClick={() => handleDownloadReport(score, scoreLabel, activeFilename, skills, tips)} className="btn btn-secondary">
                <Download size={16} /> Download report
              </button>
            ) : (
              <button type="button" disabled={uploading} onClick={() => fileInputRef.current?.click()} className="btn btn-primary disabled:opacity-60">
                <Upload size={16} /> {uploading ? 'Uploading...' : 'Replace resume'}
              </button>
            )
          }
        />
        {resumeNotice && (
          <p role="status" className="mb-4 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800">
            {resumeNotice}
          </p>
        )}
        {analysis || improvement ? (
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="card p-6 text-center">
              <div
                className="mx-auto grid h-36 w-36 place-items-center rounded-full p-3"
                style={{ background: `conic-gradient(#6366f1 ${score * 3.6}deg, #e0e7ff 0deg)` }}
              >
                <div className="grid h-full w-full place-items-center rounded-full bg-white">
                  <div>
                    <p className="text-4xl font-black">{score}</p>
                    <p className="text-xs text-slate-500">{scoreLabel}</p>
                  </div>
                </div>
              </div>
              <h2 className="mt-5 font-black">Overall resume score</h2>
              <p className="mt-1 truncate text-xs text-slate-400">{activeFilename}</p>
            </div>
            <div className="card p-6 lg:col-span-2">
              <h2 className="font-black">Skills extracted</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span key={s} className="badge bg-indigo-50 text-indigo-700">
                    {s}
                  </span>
                ))}
              </div>
              <h2 className="mt-7 font-black">{improvement ? 'Recommended improvements' : 'Quality indicators'}</h2>
              <div className="mt-3 space-y-3">
                {tips.map((x) => (
                  <div key={x} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
                    <span>{x}</span>
                    <button
                      type="button"
                      onClick={() => setResumeNotice(`Noted tip: "${x}". Add it under My Profile → Summary/Skills.`)}
                      className="text-xs font-black text-indigo-600"
                    >
                      Apply
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="card p-8">
            <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-12 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm">
                <Upload />
              </div>
              <h2 className="mt-5 text-xl font-black">Upload your resume</h2>
              <p className="mt-2 text-sm text-slate-500">PDF or DOCX · Maximum 10 MB</p>
              <button type="button" disabled={uploading} onClick={() => fileInputRef.current?.click()} className="btn btn-primary mt-5 disabled:opacity-60">
                {uploading ? 'Uploading...' : 'Choose file'}
              </button>
            </div>
            <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-100 p-4">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-rose-50 text-rose-500">
                  <FileText size={20} />
                </div>
                <div>
                  <p className="font-bold">{activeFilename}</p>
                  <p className="text-xs text-slate-400">
                    {activeSize ? `${formatFileSize(activeSize)} · Saved to account` : resumeRecord ? 'Saved to account' : `${userInitials} · No file chosen yet`}
                  </p>
                </div>
              </div>
              <button type="button" onClick={handlePreviewResume} disabled={!canPreview} className="btn btn-secondary disabled:cursor-not-allowed disabled:opacity-50">
                Preview
              </button>
            </div>
          </div>
        )}
      </>
    )
  }

  if (pathname.includes('notifications')) {
    async function handleMarkAllRead() {
      setLiveNotifications((prev) => prev.map((i) => ({ ...i, is_read: true })))
      try {
        await markAllNotificationsReadApi()
      } catch {
        // keep UI responsive
      }
    }

    async function handleMarkOneRead(id: string) {
      setLiveNotifications((prev) => prev.map((i) => (String(i.id ?? i._id) === id ? { ...i, is_read: true } : i)))
      try {
        await markNotificationReadApi(id)
      } catch {
        // keep UI responsive
      }
    }

    return (
      <>
        <Header
          title="Notifications"
          action={
            <button type="button" className="btn btn-secondary" onClick={handleMarkAllRead}>
              Mark all as read
            </button>
          }
        />
        {loadingNotifications ? (
          <div className="card p-8 text-center text-sm text-slate-500">Loading notifications...</div>
        ) : liveNotifications.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500">No notifications yet.</div>
        ) : (
          <div className="card divide-y divide-slate-100">
            {liveNotifications.map((n: any, idx: number) => {
              const id = String(n.id ?? n._id ?? idx)
              const isUnread = !n.is_read
              return (
                <div key={id} className={`flex items-start gap-4 p-5 ${isUnread ? 'bg-indigo-50/40' : ''}`}>
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-indigo-600">
                    <Bell size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="font-black">{n.title || 'Notification'}</p>
                    <p className="mt-1 text-sm text-slate-500">{n.message || n.detail || ''}</p>
                    <p className="mt-2 text-xs text-slate-400">{n.created_at || ''}</p>
                  </div>
                  {isUnread && (
                    <button type="button" onClick={() => handleMarkOneRead(id)} className="text-xs font-black text-indigo-600">
                      Mark read
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </>
    )
  }

  if (pathname.includes('settings')) {
    return (
      <>
        <Header title="Settings" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="font-black">Account settings</h2>
            <label className="mt-5 block text-sm font-bold text-slate-600">
              Display name
              <input className="field mt-2" value={settingsForm.displayName} onChange={(e) => setSettingsForm({ ...settingsForm, displayName: e.target.value })} />
            </label>
            <label className="mt-5 block text-sm font-bold text-slate-600">
              Email address
              <input className="field mt-2" value={settingsForm.email} onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })} />
            </label>
            <label className="mt-5 block text-sm font-bold text-slate-600">
              Phone number
              <input className="field mt-2" placeholder="+91 ..." value={settingsForm.phone} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} />
            </label>
          </div>
          <div className="card p-6">
            <h2 className="font-black">Preferences</h2>
            {['Email notifications', 'Application updates', 'New matching jobs', 'Marketing updates'].map((x, i) => (
              <label key={x} className="mt-5 flex items-center justify-between text-sm font-bold">
                <span>{x}</span>
                <input type="checkbox" defaultChecked={i < 3} className="h-4 w-4 accent-indigo-600" />
              </label>
            ))}
          </div>
        </div>
      </>
    )
  }

  if (role === 'seeker' && pathname.includes('missing-skills')) {
    const resumeSkills = (
      resumeRecord?.skills?.length || resumeRecord?.extracted_skills?.length
        ? resumeRecord.skills || resumeRecord.extracted_skills || []
        : seekerForm.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    ).map((s) => String(s).trim())

    const resumeSkillsLower = new Set(resumeSkills.map((s) => s.toLowerCase()))
    const activeJob = liveJobs[0]?.job || liveJobs[0] || jobs[0]
    const requiredSkills: string[] = Array.isArray(activeJob?.skills)
      ? activeJob.skills
      : String(activeJob?.skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)

    const matched = requiredSkills.filter((s) => resumeSkillsLower.has(s.toLowerCase()))
    const missing = requiredSkills.filter((s) => !resumeSkillsLower.has(s.toLowerCase()))
    const matchPct = requiredSkills.length ? Math.round((matched.length / requiredSkills.length) * 100) : 0

    return (
      <>
        <Header title="Missing skills analysis" subtitle="AI Skill Gap" />
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="card p-6">
            <p className="text-xs font-black uppercase tracking-wider text-slate-400">Target Role</p>
            <h2 className="mt-2 text-xl font-black">{activeJob?.title || 'Software Engineer'}</h2>
            <p className="mt-1 text-sm text-slate-500">{activeJob?.company || activeJob?.company_name || 'Rolewise'}</p>
            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs font-bold">
                <span>Skill match</span>
                <span className="text-indigo-600">{matchPct}%</span>
              </div>
              <div className="h-3 rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${matchPct}%` }} />
              </div>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="font-black text-emerald-700">Matched skills ({matched.length})</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {matched.length ? (
                matched.map((s) => (
                  <span key={s} className="badge bg-emerald-50 text-emerald-700">
                    {s}
                  </span>
                ))
              ) : (
                <p className="text-sm text-slate-500">Upload a resume or add skills in My Profile.</p>
              )}
            </div>
          </div>
          <div className="card p-6">
            <h2 className="font-black text-rose-600">Missing skills ({missing.length})</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {missing.length ? (
                missing.map((s) => (
                  <span key={s} className="badge bg-rose-50 text-rose-700">
                    {s}
                  </span>
                ))
              ) : (
                <p className="text-sm text-emerald-600">Great! You match all listed skills.</p>
              )}
            </div>
          </div>
        </div>
      </>
    )
  }

  if (role === 'admin' && pathname.includes('analytics')) {
    const seekers = adminUsers.filter((u) => u.role === 'seeker').length
    const recruiters = adminUsers.filter((u) => u.role === 'recruiter').length
    const openJobs = adminJobs.filter((j) => (j.status || 'open').toLowerCase() !== 'rejected').length
    const totalApps = adminApps.length

    const stats = [
      { label: 'Job Seekers', value: seekers, color: 'bg-indigo-600', pct: adminUsers.length ? Math.round((seekers / adminUsers.length) * 100) : 0 },
      { label: 'Recruiters', value: recruiters, color: 'bg-violet-500', pct: adminUsers.length ? Math.round((recruiters / adminUsers.length) * 100) : 0 },
      { label: 'Active Jobs', value: openJobs, color: 'bg-emerald-500', pct: adminJobs.length ? Math.round((openJobs / adminJobs.length) * 100) : 0 },
      { label: 'Applications', value: totalApps, color: 'bg-amber-500', pct: totalApps ? 100 : 0 },
    ]

    return (
      <>
        <Header title="Reports & analytics" subtitle="Admin Insights" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="card p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{s.label}</p>
              <p className="mt-2 text-3xl font-black text-slate-900">{s.value}</p>
              <div className="mt-4 h-2 rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="card mt-5 p-6">
          <h2 className="font-black">Platform distribution</h2>
          <div className="mt-5 space-y-4">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="mb-1 flex justify-between text-xs font-bold text-slate-600">
                  <span>{s.label}</span>
                  <span>
                    {s.value} ({s.pct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${s.color} transition-all`} style={{ width: `${s.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </>
    )
  }

  if (pathname.includes('compare')) {
    const rawSource =
      compareResult && compareResult.length > 0 ? compareResult : compareApplicants.length > 0 ? compareApplicants : candidates

    const cols = rawSource.slice(0, 3).map((item: any, idx: number) => {
      const u = item?.user || item?.applicant || item?.candidate || {}
      const skillsVal = item?.skills ?? u?.skills ?? item?.extracted_skills ?? []
      const skillsText = Array.isArray(skillsVal) ? skillsVal.join(', ') : String(skillsVal || '—')

      return {
        id: getAppId(item) || getUserId(item) || String(idx),
        name: item?.name || item?.applicant_name || item?.candidate_name || u?.full_name || u?.name || u?.email || `Candidate ${idx + 1}`,
        score: `${extractMatchPercent(item) || extractMatchPercent(u)}%`,
        education: item?.education || u?.education || '—',
        experience: item?.experience || u?.experience || '—',
        skills: skillsText || '—',
      }
    })

    const isUsingFallback = !loadingCompare && compareApplicants.length === 0

    return (
      <>
        <Header
          title="Candidate comparison"
          action={
            compareJobs.length > 0 && (
              <select className="field" value={selectedCompareJobId} onChange={(e) => setSelectedCompareJobId(e.target.value)}>
                {compareJobs.map((j: any, i: number) => {
                  const id = getJobId(j) || String(i)
                  return (
                    <option key={id} value={id}>
                      {j.title || j.role || `Job ${i + 1}`}
                    </option>
                  )
                })}
              </select>
            )
          }
        />
        {isUsingFallback && (
          <p className="mb-4 rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800">
            No applicants found for this job yet—showing sample comparison rows.
          </p>
        )}
        <div className="card overflow-x-auto">
          {loadingCompare ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading candidates...</div>
          ) : (
            <table className="w-full min-w-[700px] text-left">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <tr>
                  <th className="p-4">Candidate</th>
                  {cols.map((c) => (
                    <th key={c.id} className="p-4">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-sm">
                {[
                  ['Matching score', ...cols.map((c) => c.score)],
                  ['Education', ...cols.map((c) => c.education)],
                  ['Experience', ...cols.map((c) => c.experience)],
                  ['Key skills', ...cols.map((c) => c.skills)],
                ].map((row) => (
                  <tr key={row[0]} className="border-b border-slate-100">
                    <td className="p-4 font-black">{row[0]}</td>
                    {row.slice(1).map((v, i) => (
                      <td key={i} className="p-4 text-slate-600">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </>
    )
  }

  if (pathname.includes('create')) {
    return (
      <>
        <Header
          title="Create a job"
          action={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setJobNotice('Draft saved locally.')}>
                Save draft
              </button>
              <button type="button" disabled={publishingJob} onClick={handlePublishJob} className="btn btn-primary disabled:opacity-60">
                {publishingJob ? 'Publishing...' : 'Publish job'}
              </button>
            </>
          }
        />
        {jobNotice && (
          <p role="status" className="mb-4 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800">
            {jobNotice}
          </p>
        )}
        <div className="card p-6">
          <div className="grid gap-5 md:grid-cols-2">
            <label className="text-sm font-bold text-slate-600">
              Job title
              <input className="field mt-2" placeholder="Job title" value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} />
            </label>
            <label className="text-sm font-bold text-slate-600">
              Company
              <input className="field mt-2" placeholder="Company" value={jobForm.company} onChange={(e) => setJobForm({ ...jobForm, company: e.target.value })} />
            </label>
            <label className="text-sm font-bold text-slate-600">
              Location
              <input className="field mt-2" placeholder="Location" value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} />
            </label>
            <label className="text-sm font-bold text-slate-600">
              Employment type
              <input className="field mt-2" placeholder="Employment type" value={jobForm.employment_type} onChange={(e) => setJobForm({ ...jobForm, employment_type: e.target.value })} />
            </label>
            <label className="text-sm font-bold text-slate-600">
              Experience
              <input className="field mt-2" placeholder="Experience" value={jobForm.experience} onChange={(e) => setJobForm({ ...jobForm, experience: e.target.value })} />
            </label>
            <label className="text-sm font-bold text-slate-600">
              Salary
              <input className="field mt-2" placeholder="Salary" value={jobForm.salary} onChange={(e) => setJobForm({ ...jobForm, salary: e.target.value })} />
            </label>
            <label className="text-sm font-bold text-slate-600">
              Vacancies
              <input className="field mt-2" placeholder="Vacancies" value={jobForm.vacancies} onChange={(e) => setJobForm({ ...jobForm, vacancies: e.target.value })} />
            </label>
            <label className="text-sm font-bold text-slate-600">
              Application deadline
              <input type="date" className="field mt-2" value={jobForm.deadline} onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })} />
            </label>
          </div>
          <label className="mt-5 block text-sm font-bold text-slate-600">
            Job description
            <textarea
              className="field mt-2 h-28"
              placeholder="Describe the role, responsibilities, and team..."
              value={jobForm.description}
              onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
            />
          </label>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <label className="text-sm font-bold text-slate-600">
              Required skills
              <input className="field mt-2" placeholder="React, TypeScript, Tailwind" value={jobForm.skills} onChange={(e) => setJobForm({ ...jobForm, skills: e.target.value })} />
            </label>
            <label className="text-sm font-bold text-slate-600">
              Preferred skills
              <input className="field mt-2" placeholder="GraphQL, Testing" value={jobForm.preferred_skills} onChange={(e) => setJobForm({ ...jobForm, preferred_skills: e.target.value })} />
            </label>
          </div>
        </div>
      </>
    )
  }

  if (
    pathname.includes('users') ||
    pathname.includes('recruiters') ||
    pathname.includes('admin/jobs') ||
    pathname.includes('applications') ||
    pathname.includes('analytics') ||
    pathname.includes('jobs') ||
    pathname.includes('recommendations') ||
    pathname.includes('saved-jobs') ||
    pathname.includes('candidates')
  ) {
    const displayJobs = role === 'seeker' && (pathname.includes('jobs') || pathname.includes('recommendations') || pathname.includes('saved-jobs'))

    const sourceJobs =
      role === 'seeker' && liveJobs.length > 0 ? liveJobs : role === 'seeker' && (isSavedJobsRoute || isRecommendationsRoute) ? [] : jobs
    const filteredJobs = sourceJobs.filter((j: any) => {
      const target = j?.job || j
      const q = jobSearch.trim().toLowerCase()
      if (!q) return true
      return `${target?.title || ''} ${target?.company || target?.company_name || ''} ${target?.location || ''}`.toLowerCase().includes(q)
    })

    const adminRows = isAdminRecruitersRoute
      ? adminUsers.filter((u) => u.role === 'recruiter')
      : isAdminUsersRoute
        ? adminUsers
        : isAdminJobsRoute
          ? adminJobs
          : isAdminAppsRoute
            ? adminApps
            : []

    return (
      <>
        <Header
          title={title}
          action={
            <div className="flex gap-2">
              {isRecruiterApplicationsRoute && recruiterJobs.length > 0 && (
                <select className="field" value={selectedRecruiterJobId} onChange={(e) => setSelectedRecruiterJobId(e.target.value)}>
                  {recruiterJobs.map((j: any, i: number) => {
                    const id = getJobId(j) || String(i)
                    return (
                      <option key={id} value={id}>
                        {j.title || j.role || `Job ${i + 1}`}
                      </option>
                    )
                  })}
                </select>
              )}
              <div className="relative">
                <Search className="absolute left-3 top-3 text-slate-400" size={16} />
                <input className="field pl-9" placeholder="Search" value={jobSearch} onChange={(e) => setJobSearch(e.target.value)} />
              </div>
              <button type="button" className="btn btn-secondary">
                <Settings size={16} />
              </button>
            </div>
          }
        />
        {jobNotice && (
          <p role="status" className="mb-4 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800">
            {jobNotice}
          </p>
        )}
        {selectedJob && role === 'recruiter' && isRecruiterApplicationsRoute ? (
          (() => {
            const candidateUser = selectedJob?.user || selectedJob?.applicant || selectedJob?.candidate || {}
            const candidateName =
              selectedJob?.name ||
              selectedJob?.applicant_name ||
              selectedJob?.candidate_name ||
              candidateUser?.full_name ||
              candidateUser?.name ||
              candidateUser?.email ||
              'Candidate'
            const candidateEmail = selectedJob?.email || candidateUser?.email || 'Not provided'
            const candidateLocation = selectedJob?.location || candidateUser?.location || 'Not specified'
            const candidateEducation = selectedJob?.education || candidateUser?.education || 'Not specified'
            const candidateExperience = selectedJob?.experience || candidateUser?.experience || 'Not specified'
            const candidateSummary = selectedJob?.summary || candidateUser?.summary || 'No summary provided on this application record.'
            const rawSkills = selectedJob?.skills ?? candidateUser?.skills ?? selectedJob?.extracted_skills ?? []
            const candidateSkills: string[] = Array.isArray(rawSkills)
              ? rawSkills.map((s) => String(s).trim()).filter(Boolean)
              : String(rawSkills || '')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
            const matchPct = extractMatchPercent(selectedJob) || extractMatchPercent(candidateUser)
            const appId = getAppId(selectedJob)

            return (
              <div className="card mb-5 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-4">
                    <div className="grid h-14 w-14 place-items-center rounded-full bg-indigo-100 text-lg font-black text-indigo-700">
                      {getInitials(candidateName, 'CA')}
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-indigo-600">Candidate Profile</p>
                      <h2 className="mt-0.5 text-2xl font-black text-slate-950">{candidateName}</h2>
                      <p className="text-sm text-slate-500">
                        {candidateEmail} · {candidateLocation}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {appId && (
                      <select
                        className="field py-1.5 text-xs"
                        value={selectedJob?.status || 'Applied'}
                        onChange={(e) => handleStatusChange(appId, e.target.value)}
                      >
                        {['Applied', 'Shortlisted', 'Interview', 'Rejected'].map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    )}
                    <button type="button" onClick={() => setSelectedJob(null)} className="btn btn-secondary py-1.5 text-xs">
                      Close
                    </button>
                  </div>
                </div>
                <div className="mt-5 grid gap-5 lg:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-400">Match Compatibility</p>
                    <p className="mt-1 text-2xl font-black text-indigo-600">{matchPct}%</p>
                    <div className="mt-2 h-2.5 rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${Math.min(100, Math.max(0, matchPct))}%` }} />
                    </div>
                    <p className="mt-4 text-xs font-bold text-slate-500">
                      Education: <span className="font-semibold text-slate-800">{candidateEducation}</span>
                    </p>
                    <p className="mt-1.5 text-xs font-bold text-slate-500">
                      Experience: <span className="font-semibold text-slate-800">{candidateExperience}</span>
                    </p>
                  </div>
                  <div className="space-y-4 lg:col-span-2">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">Summary</h3>
                      <p className="mt-1.5 text-sm leading-6 text-slate-600">{candidateSummary}</p>
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">Extracted Skills</h3>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {candidateSkills.length ? (
                          candidateSkills.map((skill) => (
                            <span key={skill} className="badge bg-indigo-50 text-indigo-700">
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">No skills attached to this application.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })()
        ) : (
          selectedJob && (
            <div className="card mb-5 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-black uppercase text-indigo-600">Details</p>
                  <h2 className="mt-1 text-xl font-black">
                    {selectedJob.title || selectedJob.full_name || selectedJob.name || selectedJob.email || 'Record'}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {selectedJob.company || selectedJob.company_name || selectedJob.email || selectedJob.location || ''}
                  </p>
                </div>
                <button type="button" onClick={() => setSelectedJob(null)} className="btn btn-secondary py-1.5 text-xs">
                  Close
                </button>
              </div>
              <p className="mt-3 text-sm text-slate-600">{selectedJob.description || `Status: ${selectedJob.status || 'Active'}`}</p>
            </div>
          )
        )}
        {displayJobs ? (
          filteredJobs.length === 0 ? (
            <div className="card p-8 text-center text-sm text-slate-500">{isSavedJobsRoute ? 'No saved jobs yet.' : 'No matching jobs found.'}</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredJobs.map((item: any, idx: number) => {
                const j = item?.job || item
                const id = getJobId(j) || String(idx)
                const jobTitle = j.title || j.role || 'Role'
                const company = j.company || j.company_name || 'Company'
                const location = j.location || 'Remote'
                const logo = j.logo || String(company).slice(0, 2).toUpperCase()
                const match = extractMatchPercent(item) || extractMatchPercent(j)
                const isSaved = savedJobIds.includes(id)
                const isApplied = appliedJobIds.includes(id)
                const isBusy = busyJobId === id

                return (
                  <div key={id} className="card p-5">
                    <div className="flex justify-between">
                      <div className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-xs font-black text-white">{logo}</div>
                      <span className="badge bg-slate-100 text-slate-600">{j.status || 'Open'}</span>
                    </div>
                    <h2 className="mt-4 font-black">{jobTitle}</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {company} · {location}
                    </p>
                    <div className="mt-4 flex items-center justify-between text-sm">
                      <span className="font-bold text-indigo-600">{match}% match</span>
                      <button type="button" onClick={() => setSelectedJob(j)} className="text-xs font-black">
                        View details
                      </button>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <button type="button" disabled={isBusy} onClick={() => handleToggleSave(j)} className="btn btn-secondary flex-1 py-2 text-xs disabled:opacity-60">
                        <Heart size={14} /> {isSaved ? 'Saved' : 'Save'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || isApplied}
                        onClick={() => handleApplyJob(j)}
                        className="btn btn-primary flex-1 py-2 text-xs disabled:opacity-60"
                      >
                        {isApplied ? 'Applied' : isBusy ? 'Applying...' : 'Apply'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <tr>
                  <th className="p-4">
                    {isSeekerApplicationsRoute ? 'Job Title' : isRecruiterApplicationsRoute ? 'Applicant' : role === 'admin' ? 'Name / Title' : 'Item'}
                  </th>
                  <th className="p-4">{isSeekerApplicationsRoute ? 'Company' : role === 'admin' ? 'Email / Details' : 'Details'}</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {(isSeekerApplicationsRoute
                  ? myApplications
                  : isRecruiterApplicationsRoute
                    ? jobApplicants
                    : role === 'admin' && adminRows.length > 0
                      ? adminRows
                      : role === 'recruiter' && pathname.includes('jobs') && recruiterJobs.length > 0
                        ? recruiterJobs
                        : candidates
                ).map((item: any, idx: number) => {
                  const id = getAppId(item) || getUserId(item) || getJobId(item) || String(idx)
                  const isVerified = Boolean(item.is_verified ?? item.verified ?? item.verification_status === 'Verified')
                  return (
                    <tr key={id} className="border-b border-slate-100">
                      <td className="p-4 font-black">
                        {item.name || item.full_name || item.candidate_name || item.title || item.job_title || item.job?.title || 'Record'}
                      </td>
                      <td className="p-4 text-sm text-slate-500">
                        {role === 'admin'
                          ? item.email || item.company || item.company_name || item.job?.company || item.role || ''
                          : item.role || item.email || item.company || item.company_name || item.job?.company || ''}
                      </td>
                      <td className="p-4">
                        {isRecruiterApplicationsRoute ? (
                          <select className="field py-1.5 text-xs" value={item.status || 'Applied'} onChange={(e) => handleStatusChange(id, e.target.value)}>
                            {['Applied', 'Shortlisted', 'Interview', 'Rejected'].map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="badge bg-emerald-50 text-emerald-700">
                            {isAdminRecruitersRoute ? (isVerified ? 'Verified' : 'Pending') : item.status || 'Active'}
                          </span>
                        )}
                      </td>
                      <td className="flex gap-2 p-4">
                        {isAdminRecruitersRoute && !isVerified && (
                          <button type="button" onClick={() => handleVerifyRecruiter(id)} className="btn btn-primary py-2 text-xs">
                            Verify
                          </button>
                        )}
                        {isAdminJobsRoute && (
  <>
    <button type="button" onClick={() => handleModerateJob(id, 'open')} className="btn btn-primary py-2 text-xs">
      Approve
    </button>
    <button type="button" onClick={() => handleModerateJob(id, 'flagged')} className="btn btn-secondary py-2 text-xs">
      Reject
    </button>
  </>
)}


                        <button type="button" onClick={() => setSelectedJob(item.job || item)} className="btn btn-secondary py-2">
                          <Eye size={15} /> View
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </>
    )
  }

  return (
    <>
      <Header title={title} />
      <div className="card p-8 text-center">
        <Sparkles className="mx-auto text-indigo-600" />
        <h2 className="mt-4 text-xl font-black">{title}</h2>
        <p className="mt-2 text-sm text-slate-500">This workspace section is ready to connect.</p>
      </div>
    </>
  )
}
