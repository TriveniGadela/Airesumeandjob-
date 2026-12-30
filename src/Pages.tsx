import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Bell, Download, Edit3, Eye, FileText, Search, Settings, Sparkles, Upload } from 'lucide-react'
import { candidates, jobs, notifications } from './mock'
import {
  getStoredUser,
  setSession,
  getAccessToken,
  uploadResumeApi,
  getLatestResumeApi,
  type ResumeRecord,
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

  const isResumeRoute = pathname.includes('resume')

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

  function handleSaveProfile() {
    const token = getAccessToken()
    if (role === 'seeker' && storedUser && token) {
      setSession(token, {
        ...storedUser,
        full_name: seekerForm.fullName,
        name: seekerForm.fullName,
        email: seekerForm.email || storedUser.email,
      })
    }
    setSavedNotice('Changes saved for this session.')
    setTimeout(() => setSavedNotice(''), 2500)
  }

  if (pathname.includes('profile') || pathname.includes('company')) {
    const isSeeker = role === 'seeker'
    const activeInitials = isSeeker ? getInitials(seekerForm.fullName || userEmail, 'RW') : getInitials(companyForm.companyName, 'NL')
    const activeHeading = isSeeker ? seekerForm.fullName || 'Job Seeker' : companyForm.companyName
    const activeSub = isSeeker ? storedUser?.role || 'Job Seeker' : 'Recruitment team'

    return (
      <>
        <Header
          title={isSeeker ? 'My profile' : 'Company profile'}
          action={
            <button type="button" onClick={handleSaveProfile} className="btn btn-primary">
              <Edit3 size={16} /> Save changes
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
              <div className="h-full w-[78%] rounded-full bg-indigo-500" />
            </div>
          </aside>
          <div className="card p-6">
            {isSeeker ? (
              <div className="grid gap-4 md:grid-cols-2">
                <label className="text-sm font-bold text-slate-600">
                  Full name
                  <input
                    className="field mt-2"
                    value={seekerForm.fullName}
                    onChange={(e) => setSeekerForm({ ...seekerForm, fullName: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Email
                  <input
                    className="field mt-2"
                    value={seekerForm.email}
                    onChange={(e) => setSeekerForm({ ...seekerForm, email: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Phone
                  <input
                    className="field mt-2"
                    placeholder="+91 ..."
                    value={seekerForm.phone}
                    onChange={(e) => setSeekerForm({ ...seekerForm, phone: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Location
                  <input
                    className="field mt-2"
                    placeholder="City, Country"
                    value={seekerForm.location}
                    onChange={(e) => setSeekerForm({ ...seekerForm, location: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Education
                  <input
                    className="field mt-2"
                    placeholder="B.Tech / Degree"
                    value={seekerForm.education}
                    onChange={(e) => setSeekerForm({ ...seekerForm, education: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Experience
                  <input
                    className="field mt-2"
                    placeholder="e.g. Fresher / 1 year"
                    value={seekerForm.experience}
                    onChange={(e) => setSeekerForm({ ...seekerForm, experience: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Professional summary
                  <textarea
                    className="field mt-2 h-24"
                    placeholder="Write a short summary..."
                    value={seekerForm.summary}
                    onChange={(e) => setSeekerForm({ ...seekerForm, summary: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Skills
                  <textarea
                    className="field mt-2 h-24"
                    placeholder="React, TypeScript, Python..."
                    value={seekerForm.skills}
                    onChange={(e) => setSeekerForm({ ...seekerForm, skills: e.target.value })}
                  />
                </label>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <label className="text-sm font-bold text-slate-600">
                  Company name
                  <input
                    className="field mt-2"
                    value={companyForm.companyName}
                    onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Industry
                  <input
                    className="field mt-2"
                    value={companyForm.industry}
                    onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Website
                  <input
                    className="field mt-2"
                    value={companyForm.website}
                    onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Location
                  <input
                    className="field mt-2"
                    value={companyForm.location}
                    onChange={(e) => setCompanyForm({ ...companyForm, location: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Company size
                  <input
                    className="field mt-2"
                    value={companyForm.size}
                    onChange={(e) => setCompanyForm({ ...companyForm, size: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Founded
                  <input
                    className="field mt-2"
                    value={companyForm.founded}
                    onChange={(e) => setCompanyForm({ ...companyForm, founded: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Description
                  <textarea
                    className="field mt-2 h-24"
                    value={companyForm.description}
                    onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })}
                  />
                </label>
                <label className="text-sm font-bold text-slate-600">
                  Company email
                  <input
                    className="field mt-2"
                    value={companyForm.email}
                    onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                  />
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
    const score = resumeRecord?.score ?? resumeRecord?.overall_score ?? 82
    const skills =
      resumeRecord?.skills?.length || resumeRecord?.extracted_skills?.length
        ? resumeRecord.skills || resumeRecord.extracted_skills || []
        : ['React', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Git', 'REST APIs', 'SQL']
    const tips =
      resumeRecord?.suggestions?.length || resumeRecord?.improvements?.length
        ? resumeRecord.suggestions || resumeRecord.improvements || []
        : [
            'Add measurable project outcomes',
            'Include more role-specific keywords',
            'Make education and certifications easier to scan',
          ]
    const canPreview = Boolean(previewUrl || resumeRecord?.preview_url || resumeRecord?.download_url)

    return (
      <>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={handleFileChange}
        />
        <Header
          title={analysis ? 'Resume analysis' : improvement ? 'Resume improvement' : 'Resume center'}
          action={
            analysis || improvement ? (
              <button type="button" onClick={handlePreviewResume} className="btn btn-secondary">
                <Download size={16} /> Download report
              </button>
            ) : (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="btn btn-primary disabled:opacity-60"
              >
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
              <div className="mx-auto grid h-36 w-36 place-items-center rounded-full border-[12px] border-indigo-500 border-r-indigo-100">
                <div>
                  <p className="text-4xl font-black">{score}</p>
                  <p className="text-xs text-slate-500">{score >= 80 ? 'Excellent' : 'Good'}</p>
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
                    <button type="button" className="text-xs font-black text-indigo-600">Apply</button>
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
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="btn btn-primary mt-5 disabled:opacity-60"
              >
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
                    {activeSize
                      ? `${formatFileSize(activeSize)} · Saved to account`
                      : resumeRecord
                        ? 'Saved to account'
                        : `${userInitials} · No file chosen yet`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handlePreviewResume}
                disabled={!canPreview}
                className="btn btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
              >
                Preview
              </button>
            </div>
          </div>
        )}
      </>
    )
  }

  if (pathname.includes('notifications')) {
    const [items, setItems] = useState(notifications)
    return (
      <>
        <Header
          title="Notifications"
          action={
            <button type="button" className="btn btn-secondary" onClick={() => setItems(items.map((i) => ({ ...i, unread: false })))}>
              Mark all as read
            </button>
          }
        />
        <div className="card divide-y divide-slate-100">
          {items.map((n) => (
            <div key={n.id} className={`flex items-start gap-4 p-5 ${n.unread ? 'bg-indigo-50/40' : ''}`}>
              <div className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-indigo-600">
                <Bell size={18} />
              </div>
              <div className="flex-1">
                <p className="font-black">{n.title}</p>
                <p className="mt-1 text-sm text-slate-500">{n.detail}</p>
                <p className="mt-2 text-xs text-slate-400">{n.time}</p>
              </div>
              {n.unread && (
                <button
                  type="button"
                  onClick={() => setItems(items.map((i) => (i.id === n.id ? { ...i, unread: false } : i)))}
                  className="text-xs font-black text-indigo-600"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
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
              <input
                className="field mt-2"
                value={settingsForm.displayName}
                onChange={(e) => setSettingsForm({ ...settingsForm, displayName: e.target.value })}
              />
            </label>
            <label className="mt-5 block text-sm font-bold text-slate-600">
              Email address
              <input
                className="field mt-2"
                value={settingsForm.email}
                onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
              />
            </label>
            <label className="mt-5 block text-sm font-bold text-slate-600">
              Phone number
              <input
                className="field mt-2"
                placeholder="+91 ..."
                value={settingsForm.phone}
                onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
              />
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

  if (pathname.includes('compare')) {
    return (
      <>
        <Header title="Candidate comparison" />
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
              <tr>
                <th className="p-4">Candidate</th>
                {candidates.slice(0, 3).map((c) => (
                  <th key={c.id} className="p-4">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-sm">
              {[
                ['Matching score', ...candidates.slice(0, 3).map((c) => `${c.match}%`)],
                ['Education', ...candidates.slice(0, 3).map((c) => c.education)],
                ['Experience', ...candidates.slice(0, 3).map((c) => c.experience)],
                ['Key skills', ...candidates.slice(0, 3).map((c) => c.skills.join(', '))],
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
              <button type="button" className="btn btn-secondary">Save draft</button>
              <button type="button" className="btn btn-primary">Publish job</button>
            </>
          }
        />
        <div className="card p-6">
          <div className="grid gap-5 md:grid-cols-2">
            {['Job title', 'Company', 'Location', 'Employment type', 'Experience', 'Salary', 'Vacancies', 'Application deadline'].map((x, i) => (
              <label key={x} className="text-sm font-bold text-slate-600">
                {x}
                <input type={i === 7 ? 'date' : 'text'} className="field mt-2" placeholder={x} />
              </label>
            ))}
          </div>
          <label className="mt-5 block text-sm font-bold text-slate-600">
            Job description
            <textarea className="field mt-2 h-28" placeholder="Describe the role, responsibilities, and team..." />
          </label>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <label className="text-sm font-bold text-slate-600">
              Required skills
              <input className="field mt-2" placeholder="React, TypeScript, Tailwind" />
            </label>
            <label className="text-sm font-bold text-slate-600">
              Preferred skills
              <input className="field mt-2" placeholder="GraphQL, Testing" />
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
    const isSeekerApplications = role === 'seeker' && pathname.includes('applications')
    const displayJobs = pathname.includes('jobs') || pathname.includes('recommendations') || pathname.includes('saved-jobs')
    const displayCandidates = !displayJobs && !isSeekerApplications
    return (
      <>
        <Header
          title={title}
          action={
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-3 text-slate-400" size={16} />
                <input className="field pl-9" placeholder="Search" />
              </div>
              <button type="button" className="btn btn-secondary">
                <Settings size={16} />
              </button>
            </div>
          }
        />
        {displayJobs ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {jobs.map((j) => (
              <div key={j.id} className="card p-5">
                <div className="flex justify-between">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-xs font-black text-white">{j.logo}</div>
                  <span className="badge bg-slate-100 text-slate-600">{j.status}</span>
                </div>
                <h2 className="mt-4 font-black">{j.title}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {j.company} · {j.location}
                </p>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="font-bold text-indigo-600">{j.match}% match</span>
                  <button type="button" className="text-xs font-black">View details</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <tr>
                  <th className="p-4">{isSeekerApplications ? 'Job Title' : displayCandidates ? 'Candidate' : 'Item'}</th>
                  <th className="p-4">{isSeekerApplications ? 'Company' : 'Details'}</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {(displayCandidates ? candidates : jobs).map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="p-4 font-black">{'name' in item ? item.name : item.title}</td>
                    <td className="p-4 text-sm text-slate-500">{'role' in item ? item.role : item.company}</td>
                    <td className="p-4">
                      <span className="badge bg-emerald-50 text-emerald-700">{item.status}</span>
                    </td>
                    <td className="p-4">
                      <button type="button" className="btn btn-secondary py-2">
                        <Eye size={15} /> View
                      </button>
                    </td>
                  </tr>
                ))}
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
        <p className="mt-2 text-slate-500">Your role-specific workspace content is ready for mock interaction.</p>
      </div>
    </>
  )
}
