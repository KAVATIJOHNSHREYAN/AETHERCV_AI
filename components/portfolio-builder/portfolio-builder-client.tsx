'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  ACCENT_PRESETS,
  DEFAULT_PORTFOLIO_CONFIG,
  DEFAULT_PORTFOLIO_DATA,
  FONT_PAIRS,
  PORTFOLIO_TEMPLATES,
  PortfolioConfig,
  PortfolioData,
  PortfolioSectionKey,
  PortfolioTemplateId,
} from '@/lib/portfolio-builder/types'
import {
  generatePortfolioHtml,
  generatePortfolioReadme,
  generateVercelJson,
} from '@/lib/portfolio-builder/generator'
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Github,
  Globe,
  Laptop,
  Layout,
  Loader2,
  Moon,
  Palette,
  Plus,
  Rocket,
  RotateCcw,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
  Trash2,
  User,
} from 'lucide-react'

type EditorTab = 'templates' | 'customize' | 'content' | 'deploy'
type ViewportMode = 'desktop' | 'tablet' | 'mobile'

const STORAGE_KEY = 'aethercv_portfolio_builder_v1'

export default function PortfolioBuilderClient() {
  const [data, setData] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA)
  const [config, setConfig] = useState<PortfolioConfig>(DEFAULT_PORTFOLIO_CONFIG)
  const [activeTab, setActiveTab] = useState<EditorTab>('templates')
  const [viewport, setViewport] = useState<ViewportMode>('desktop')
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'info' | 'warn'; text: string } | null>(null)
  const [copiedHtml, setCopiedHtml] = useState(false)

  // GitHub import state
  const [ghUsername, setGhUsername] = useState('')
  const [isImportingGh, setIsImportingGh] = useState(false)

  // GitHub deploy state
  const [ghToken, setGhToken] = useState('')
  const [ghRepoName, setGhRepoName] = useState('my-aethercv-portfolio')
  const [ghPrivate, setGhPrivate] = useState(false)
  const [ghEnablePages, setGhEnablePages] = useState(true)
  const [isPushingGh, setIsPushingGh] = useState(false)
  const [ghDeployResult, setGhDeployResult] = useState<{
    repoUrl: string
    pagesUrl: string | null
    vercelCloneUrl: string
  } | null>(null)

  // Vercel direct deploy state
  const [vercelToken, setVercelToken] = useState('')
  const [vercelProjectName, setVercelProjectName] = useState('my-aethercv-portfolio')
  const [isDeployingVercel, setIsDeployingVercel] = useState(false)
  const [vercelDeployResult, setVercelDeployResult] = useState<{
    deploymentUrl: string | null
    inspectorUrl: string | null
    readyState: string
  } | null>(null)

  // Load saved draft on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.data) setData(parsed.data)
        if (parsed.config) setConfig(parsed.config)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  // Auto-save draft
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, config }))
    } catch {
      // ignore quota errors
    }
  }, [data, config])

  const generatedHtml = useMemo(() => generatePortfolioHtml(data, config), [data, config])

  const showStatus = (type: 'success' | 'info' | 'warn', text: string) => {
    setStatusBanner({ type, text })
    setTimeout(() => setStatusBanner(null), 5000)
  }

  // 1-Click Import from AETHERCV Resume Builder
  const handleImportFromResumeBuilder = () => {
    try {
      const raw =
        localStorage.getItem('aethercv_ats_active_resume_v2') ||
        localStorage.getItem('aethercv_active_resume') ||
        localStorage.getItem('aethercv_parsed_resume_v1')

      if (!raw) {
        showStatus('warn', 'No saved Resume Builder data found in this browser yet. Build a resume first or import from GitHub.')
        return
      }

      const parsed = JSON.parse(raw)
      const p = parsed.personalInfo || parsed.personal || parsed
      const fullName = p.fullName || p.name || data.personal.fullName
      const headline = p.jobTitle || p.title || p.headline || data.personal.headline
      const email = p.email || data.personal.email
      const phone = p.phone || data.personal.phone
      const location = p.location || p.address || data.personal.location
      const bio = parsed.summary || p.summary || data.personal.bio

      const importedSkills = Array.isArray(parsed.skills)
        ? parsed.skills.map((s: any, idx: number) => ({
            id: `imp-sk-${idx}`,
            category: typeof s === 'string' ? 'Core Skills' : s.category || s.name || `Group ${idx + 1}`,
            items:
              typeof s === 'string'
                ? [s]
                : Array.isArray(s.items)
                ? s.items
                : typeof s.skills === 'string'
                ? s.skills.split(',').map((x: string) => x.trim()).filter(Boolean)
                : [],
          }))
        : data.skills

      const importedExp = Array.isArray(parsed.experience) && parsed.experience.length > 0
        ? parsed.experience.map((e: any, idx: number) => ({
            id: `imp-exp-${idx}`,
            role: e.role || e.position || e.title || 'Software Engineer',
            company: e.company || e.organization || '',
            location: e.location || '',
            startDate: e.startDate || e.from || '',
            endDate: e.endDate || e.to || 'Present',
            description: e.description || '',
            highlights: Array.isArray(e.bullets)
              ? e.bullets
              : Array.isArray(e.highlights)
              ? e.highlights
              : typeof e.description === 'string'
              ? e.description.split('\n').filter(Boolean)
              : [],
          }))
        : data.experience

      const importedProjects = Array.isArray(parsed.projects) && parsed.projects.length > 0
        ? parsed.projects.map((pr: any, idx: number) => ({
            id: `imp-pr-${idx}`,
            name: pr.name || pr.title || 'Project',
            description: pr.description || '',
            techStack: Array.isArray(pr.technologies)
              ? pr.technologies
              : typeof pr.technologies === 'string'
              ? pr.technologies.split(',').map((t: string) => t.trim()).filter(Boolean)
              : [],
            liveUrl: pr.liveUrl || pr.link || '',
            repoUrl: pr.githubUrl || pr.repoUrl || '',
            featured: idx < 2,
          }))
        : data.projects

      const importedEdu = Array.isArray(parsed.education) && parsed.education.length > 0
        ? parsed.education.map((ed: any, idx: number) => ({
            id: `imp-edu-${idx}`,
            degree: ed.degree || ed.program || '',
            institution: ed.institution || ed.school || '',
            period: ed.period || `${ed.startDate || ''} – ${ed.endDate || ''}`.trim(),
            gpa: ed.gpa || ed.score || '',
            details: ed.details || '',
          }))
        : data.education

      setData((prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          fullName,
          headline,
          email,
          phone,
          location,
          bio,
        },
        socials: {
          ...prev.socials,
          github: p.github || prev.socials.github,
          linkedin: p.linkedin || prev.socials.linkedin,
          website: p.website || p.portfolio || prev.socials.website,
        },
        skills: importedSkills.filter((s: any) => s.items.length > 0).length > 0 ? importedSkills : prev.skills,
        experience: importedExp,
        projects: importedProjects,
        education: importedEdu,
      }))

      const slug = fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      if (slug) {
        setGhRepoName(`${slug}-portfolio`)
        setVercelProjectName(`${slug}-portfolio`)
      }

      showStatus('success', 'Imported your profile, skills, experience, and projects from Resume Builder!')
    } catch {
      showStatus('warn', 'Could not parse saved Resume Builder data.')
    }
  }

  // 1-Click Live Import from GitHub Public API
  const handleImportFromGitHub = async () => {
    const username = ghUsername.trim().replace(/^@/, '')
    if (!username) {
      showStatus('warn', 'Enter a GitHub username first.')
      return
    }
    setIsImportingGh(true)
    try {
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}`),
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=12`),
      ])

      if (!userRes.ok) {
        throw new Error('GitHub user not found or API rate limit reached.')
      }

      const user = await userRes.json()
      const repos = reposRes.ok ? await reposRes.json() : []

      const topRepos = (Array.isArray(repos) ? repos : [])
        .filter((r: any) => !r.fork)
        .sort((a: any, b: any) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
        .slice(0, 6)
        .map((r: any, idx: number) => ({
          id: `gh-${r.id}`,
          name: r.name,
          description: r.description || 'Open-source engineering project hosted on GitHub.',
          techStack: [r.language, ...(Array.isArray(r.topics) ? r.topics.slice(0, 3) : [])].filter(Boolean),
          liveUrl: r.homepage || '',
          repoUrl: r.html_url,
          stars: r.stargazers_count || 0,
          language: r.language || '',
          featured: idx < 2,
        }))

      const languages = Array.from(
        new Set(topRepos.map((r) => r.language).filter(Boolean))
      ) as string[]

      setData((prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          fullName: user.name || user.login || prev.personal.fullName,
          bio: user.bio || prev.personal.bio,
          tagline: user.bio || prev.personal.tagline,
          location: user.location || prev.personal.location,
          avatarUrl: user.avatar_url || prev.personal.avatarUrl,
          email: user.email || prev.personal.email,
        },
        socials: {
          ...prev.socials,
          github: user.html_url || `https://github.com/${username}`,
          twitter: user.twitter_username ? `https://x.com/${user.twitter_username}` : prev.socials.twitter,
          website: user.blog || prev.socials.website,
        },
        projects: topRepos.length > 0 ? topRepos : prev.projects,
        skills:
          languages.length > 0
            ? [
                { id: 'gh-langs', category: 'GitHub Languages', items: languages },
                ...prev.skills.filter((s) => s.id !== 'gh-langs'),
              ]
            : prev.skills,
      }))

      setGhRepoName(`${username.toLowerCase()}-portfolio`)
      setVercelProjectName(`${username.toLowerCase()}-portfolio`)
      showStatus('success', `Imported GitHub profile & ${topRepos.length} repositories for @${username}!`)
    } catch (err: any) {
      showStatus('warn', err?.message || 'Failed to import from GitHub.')
    } finally {
      setIsImportingGh(false)
    }
  }

  // Export standalone HTML file
  const handleDownloadHtml = () => {
    const blob = new Blob([generatedHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'index.html'
    a.click()
    URL.revokeObjectURL(url)
    showStatus('success', 'Downloaded production-ready index.html!')
  }

  const handleCopyHtml = async () => {
    await navigator.clipboard.writeText(generatedHtml)
    setCopiedHtml(true)
    setTimeout(() => setCopiedHtml(false), 2000)
  }

  const handleOpenPreviewTab = () => {
    const blob = new Blob([generatedHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  // Real GitHub Push
  const handlePushToGitHub = async () => {
    if (!ghToken.trim()) {
      showStatus('warn', 'Paste your GitHub Personal Access Token (with "repo" scope) to push.')
      return
    }
    setIsPushingGh(true)
    setGhDeployResult(null)
    try {
      const res = await fetch('/api/portfolio-builder/github-deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: ghToken,
          repoName: ghRepoName,
          description: `${data.personal.fullName} — Personal Portfolio Website`,
          isPrivate: ghPrivate,
          enablePages: ghEnablePages,
          html: generatedHtml,
          readme: generatePortfolioReadme(data),
          vercelJson: generateVercelJson(),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'GitHub push failed.')
      setGhDeployResult({
        repoUrl: json.repoUrl,
        pagesUrl: json.pagesUrl,
        vercelCloneUrl: json.vercelCloneUrl,
      })
      showStatus('success', `Successfully pushed portfolio to GitHub (${json.owner}/${json.repoName})!`)
    } catch (err: any) {
      showStatus('warn', err?.message || 'GitHub push failed.')
    } finally {
      setIsPushingGh(false)
    }
  }

  // Real Vercel Direct Deploy
  const handleDeployToVercel = async () => {
    if (!vercelToken.trim()) {
      showStatus('warn', 'Paste your Vercel Access Token to deploy directly.')
      return
    }
    setIsDeployingVercel(true)
    setVercelDeployResult(null)
    try {
      const res = await fetch('/api/portfolio-builder/vercel-deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vercelToken,
          projectName: vercelProjectName,
          html: generatedHtml,
          vercelJson: generateVercelJson(),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Vercel deployment failed.')
      setVercelDeployResult({
        deploymentUrl: json.deploymentUrl,
        inspectorUrl: json.inspectorUrl,
        readyState: json.readyState,
      })
      showStatus('success', 'Portfolio deployed live to Vercel!')
    } catch (err: any) {
      showStatus('warn', err?.message || 'Vercel deployment failed.')
    } finally {
      setIsDeployingVercel(false)
    }
  }

  const selectTemplate = (tplId: PortfolioTemplateId) => {
    const meta = PORTFOLIO_TEMPLATES.find((t) => t.id === tplId)
    setConfig((prev) => ({
      ...prev,
      templateId: tplId,
      colorMode: meta ? meta.defaultMode : prev.colorMode,
      accentColor: meta ? meta.defaultAccent : prev.accentColor,
    }))
  }

  const toggleSection = (key: PortfolioSectionKey) => {
    setConfig((prev) => ({
      ...prev,
      sections: { ...prev.sections, [key]: !prev.sections[key] },
    }))
  }

  const previewWidthClass =
    viewport === 'mobile' ? 'max-w-[390px]' : viewport === 'tablet' ? 'max-w-[768px]' : 'max-w-full'

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 pt-24 pb-16 px-3 sm:px-6">
      <div className="max-w-[1600px] mx-auto space-y-5">
        {/* Top Header & Quick Import Bar */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Real Portfolio Builder &amp; Live Deployer</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              AI Portfolio Website Generator
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Build from Resume Builder + GitHub, customize 8 live templates, push directly to GitHub, and deploy live to Vercel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleImportFromResumeBuilder}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#111D34] hover:bg-[#162440] text-sky-300 border border-blue-500/30 transition-all"
            >
              <FileText className="w-3.5 h-3.5" />
              Import Resume Builder
            </button>

            <div className="flex items-center rounded-xl bg-[#111D34] border border-blue-500/30 overflow-hidden">
              <input
                type="text"
                value={ghUsername}
                onChange={(e) => setGhUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleImportFromGitHub()}
                placeholder="GitHub username..."
                className="bg-transparent px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none w-36 sm:w-44"
              />
              <button
                type="button"
                onClick={handleImportFromGitHub}
                disabled={isImportingGh}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-blue-600/25 hover:bg-blue-600/40 text-white border-l border-blue-500/30 transition-all disabled:opacity-50"
              >
                {isImportingGh ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Github className="w-3.5 h-3.5" />}
                Sync
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#111D34] hover:bg-[#162440] text-slate-200 border border-blue-500/25 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              Export HTML
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('deploy')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_20px_rgba(77,72,230,0.4)] transition-all"
            >
              <Rocket className="w-3.5 h-3.5" />
              Deploy to GitHub / Vercel
            </button>
          </div>
        </div>

        {/* Status Banner (Zero-Red Palette) */}
        {statusBanner && (
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium border flex items-center justify-between ${
              statusBanner.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                : statusBanner.type === 'warn'
                ? 'bg-amber-500/10 border-amber-400/35 text-amber-200'
                : 'bg-indigo-500/15 border-indigo-400/35 text-indigo-200'
            }`}
          >
            <span>{statusBanner.text}</span>
            <button type="button" onClick={() => setStatusBanner(null)} className="text-xs opacity-70 hover:opacity-100">
              Dismiss
            </button>
          </div>
        )}

        {/* Main Split Studio Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT PANEL: Editor & Deploy Controls */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-[#0C162B]/95 border border-blue-500/20 overflow-hidden shadow-xl">
            {/* Tab Navigation */}
            <div className="grid grid-cols-4 border-b border-blue-500/20 bg-[#0A1326]">
              {[
                { id: 'templates', label: 'Templates', icon: Layout },
                { id: 'customize', label: 'Style', icon: Palette },
                { id: 'content', label: 'Content', icon: User },
                { id: 'deploy', label: 'Deploy', icon: Rocket },
              ].map((t) => {
                const Icon = t.icon
                const active = activeTab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as EditorTab)}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3 text-xs font-semibold transition-all border-b-2 ${
                      active
                        ? 'border-[#4D48E6] text-white bg-blue-600/15'
                        : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-blue-600/5'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Tab Panels */}
            <div className="p-4 max-h-[76vh] overflow-y-auto space-y-5">
              {/* TAB 1: TEMPLATES */}
              {activeTab === 'templates' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">Choose a Template ({PORTFOLIO_TEMPLATES.length})</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setData(DEFAULT_PORTFOLIO_DATA)
                        setConfig(DEFAULT_PORTFOLIO_CONFIG)
                        showStatus('info', 'Reset to default demo portfolio.')
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Demo
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
                    {PORTFOLIO_TEMPLATES.map((tpl) => {
                      const selected = config.templateId === tpl.id
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => selectTemplate(tpl.id)}
                          className={`text-left rounded-xl p-3 border transition-all ${
                            selected
                              ? 'bg-[#162440] border-[#4D48E6] ring-1 ring-[#4D48E6] shadow-[0_0_18px_rgba(77,72,230,0.3)]'
                              : 'bg-[#111D34] border-blue-500/15 hover:border-blue-400/40'
                          }`}
                        >
                          <div
                            className="h-14 rounded-lg mb-2.5 border border-white/10 flex items-end justify-between p-2"
                            style={{ background: tpl.previewGradient }}
                          >
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/50 text-white backdrop-blur-sm">
                              {tpl.badge}
                            </span>
                            {selected && (
                              <span className="w-5 h-5 rounded-full bg-white text-[#4D48E6] flex items-center justify-center">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <div className="font-semibold text-xs text-white">{tpl.name}</div>
                          <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{tpl.description}</p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: CUSTOMIZE */}
              {activeTab === 'customize' && (
                <div className="space-y-5">
                  {/* Color Mode */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2">Theme Mode</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['dark', 'light'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, colorMode: mode }))}
                          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                            config.colorMode === mode
                              ? 'bg-blue-600/25 border-blue-400 text-white'
                              : 'bg-[#111D34] border-blue-500/15 text-slate-400 hover:text-white'
                          }`}
                        >
                          {mode === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                          {mode === 'dark' ? 'Dark Mode' : 'Light Mode'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Accent Color */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold text-slate-300">Accent Color</label>
                      <input
                        type="color"
                        value={config.accentColor}
                        onChange={(e) => setConfig((p) => ({ ...p, accentColor: e.target.value }))}
                        className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                        title="Custom Accent Color"
                      />
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {ACCENT_PRESETS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, accentColor: c.value }))}
                          title={c.name}
                          className={`h-8 rounded-lg border-2 transition-transform ${
                            config.accentColor.toLowerCase() === c.value.toLowerCase()
                              ? 'border-white scale-105'
                              : 'border-transparent hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.value }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Typography */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2">Typography Pairing</label>
                    <select
                      value={config.fontPair}
                      onChange={(e) => setConfig((p) => ({ ...p, fontPair: e.target.value }))}
                      className="w-full rounded-xl bg-[#111D34] border border-blue-500/25 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-blue-400"
                    >
                      {FONT_PAIRS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Border Radius */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2">Corner Style</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['sharp', 'rounded', 'pill'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, borderRadius: r }))}
                          className={`py-2 rounded-xl text-xs font-semibold capitalize border transition-all ${
                            config.borderRadius === r
                              ? 'bg-blue-600/25 border-blue-400 text-white'
                              : 'bg-[#111D34] border-blue-500/15 text-slate-400'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Animations */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#111D34] border border-blue-500/15">
                    <div>
                      <div className="text-xs font-semibold text-white">Smooth Animations</div>
                      <div className="text-[11px] text-slate-400">Hover lift &amp; section reveal transitions</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.animations}
                      onChange={(e) => setConfig((p) => ({ ...p, animations: e.target.checked }))}
                      className="w-4 h-4 accent-[#4D48E6]"
                    />
                  </div>

                  {/* Section Toggles */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2">Visible Sections</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.keys(config.sections) as PortfolioSectionKey[]).map((key) => (
                        <label
                          key={key}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#111D34] border border-blue-500/15 text-xs capitalize cursor-pointer"
                        >
                          <span className="text-slate-200">{key}</span>
                          <input
                            type="checkbox"
                            checked={config.sections[key]}
                            onChange={() => toggleSection(key)}
                            className="accent-[#4D48E6]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CONTENT */}
              {activeTab === 'content' && (
                <div className="space-y-5">
                  {/* Personal Details */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">Personal Info</h3>
                    <input
                      type="text"
                      value={data.personal.fullName}
                      onChange={(e) => setData((p) => ({ ...p, personal: { ...p.personal, fullName: e.target.value } }))}
                      placeholder="Full Name"
                      className="w-full rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={data.personal.headline}
                      onChange={(e) => setData((p) => ({ ...p, personal: { ...p.personal, headline: e.target.value } }))}
                      placeholder="Headline (e.g. Full-Stack AI Engineer)"
                      className="w-full rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={data.personal.tagline}
                      onChange={(e) => setData((p) => ({ ...p, personal: { ...p.personal, tagline: e.target.value } }))}
                      placeholder="Short Tagline"
                      className="w-full rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                    />
                    <textarea
                      rows={3}
                      value={data.personal.bio}
                      onChange={(e) => setData((p) => ({ ...p, personal: { ...p.personal, bio: e.target.value } }))}
                      placeholder="About / Bio"
                      className="w-full rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="email"
                        value={data.personal.email}
                        onChange={(e) => setData((p) => ({ ...p, personal: { ...p.personal, email: e.target.value } }))}
                        placeholder="Email"
                        className="rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={data.personal.location}
                        onChange={(e) => setData((p) => ({ ...p, personal: { ...p.personal, location: e.target.value } }))}
                        placeholder="Location"
                        className="rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={data.personal.availabilityBadge}
                      onChange={(e) =>
                        setData((p) => ({ ...p, personal: { ...p.personal, availabilityBadge: e.target.value } }))
                      }
                      placeholder="Status Badge (e.g. Open to Work)"
                      className="w-full rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                    />
                  </div>

                  {/* Social Links */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">Social Links</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={data.socials.github}
                        onChange={(e) => setData((p) => ({ ...p, socials: { ...p.socials, github: e.target.value } }))}
                        placeholder="GitHub URL"
                        className="rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={data.socials.linkedin}
                        onChange={(e) => setData((p) => ({ ...p, socials: { ...p.socials, linkedin: e.target.value } }))}
                        placeholder="LinkedIn URL"
                        className="rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={data.socials.twitter}
                        onChange={(e) => setData((p) => ({ ...p, socials: { ...p.socials, twitter: e.target.value } }))}
                        placeholder="X / Twitter URL"
                        className="rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={data.socials.website}
                        onChange={(e) => setData((p) => ({ ...p, socials: { ...p.socials, website: e.target.value } }))}
                        placeholder="Website URL"
                        className="rounded-xl bg-[#111D34] border border-blue-500/20 px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Projects */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                        Projects ({data.projects.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          setData((p) => ({
                            ...p,
                            projects: [
                              {
                                id: `proj-${Date.now()}`,
                                name: 'New Project',
                                description: 'Describe what you built and its impact.',
                                techStack: ['Next.js', 'TypeScript'],
                                liveUrl: '',
                                repoUrl: '',
                                featured: false,
                              },
                              ...p.projects,
                            ],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-white"
                      >
                        <Plus className="w-3 h-3" /> Add Project
                      </button>
                    </div>
                    {data.projects.map((proj, idx) => (
                      <div key={proj.id} className="p-3 rounded-xl bg-[#111D34] border border-blue-500/15 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={proj.name}
                            onChange={(e) => {
                              const next = [...data.projects]
                              next[idx] = { ...proj, name: e.target.value }
                              setData((p) => ({ ...p, projects: next }))
                            }}
                            className="bg-transparent font-semibold text-xs text-white focus:outline-none flex-1"
                            placeholder="Project Name"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setData((p) => ({ ...p, projects: p.projects.filter((x) => x.id !== proj.id) }))
                            }
                            className="text-slate-400 hover:text-amber-300"
                            title="Remove project"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={proj.description}
                          onChange={(e) => {
                            const next = [...data.projects]
                            next[idx] = { ...proj, description: e.target.value }
                            setData((p) => ({ ...p, projects: next }))
                          }}
                          className="w-full rounded-lg bg-[#0C162B] border border-blue-500/15 px-2.5 py-1.5 text-[11px] text-slate-200"
                          placeholder="Project description"
                        />
                        <input
                          type="text"
                          value={proj.techStack.join(', ')}
                          onChange={(e) => {
                            const next = [...data.projects]
                            next[idx] = {
                              ...proj,
                              techStack: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                            }
                            setData((p) => ({ ...p, projects: next }))
                          }}
                          className="w-full rounded-lg bg-[#0C162B] border border-blue-500/15 px-2.5 py-1.5 text-[11px] text-slate-200"
                          placeholder="Tech stack (comma separated)"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={proj.liveUrl}
                            onChange={(e) => {
                              const next = [...data.projects]
                              next[idx] = { ...proj, liveUrl: e.target.value }
                              setData((p) => ({ ...p, projects: next }))
                            }}
                            className="rounded-lg bg-[#0C162B] border border-blue-500/15 px-2.5 py-1.5 text-[11px] text-slate-200"
                            placeholder="Live URL"
                          />
                          <input
                            type="text"
                            value={proj.repoUrl}
                            onChange={(e) => {
                              const next = [...data.projects]
                              next[idx] = { ...proj, repoUrl: e.target.value }
                              setData((p) => ({ ...p, projects: next }))
                            }}
                            className="rounded-lg bg-[#0C162B] border border-blue-500/15 px-2.5 py-1.5 text-[11px] text-slate-200"
                            placeholder="GitHub Repo URL"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Experience */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                        Experience ({data.experience.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          setData((p) => ({
                            ...p,
                            experience: [
                              {
                                id: `exp-${Date.now()}`,
                                role: 'Software Engineer',
                                company: 'Company Name',
                                location: 'Remote',
                                startDate: '2024',
                                endDate: 'Present',
                                description: 'Key impact and architecture ownership.',
                                highlights: [],
                              },
                              ...p.experience,
                            ],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-white"
                      >
                        <Plus className="w-3 h-3" /> Add Role
                      </button>
                    </div>
                    {data.experience.map((exp, idx) => (
                      <div key={exp.id} className="p-3 rounded-xl bg-[#111D34] border border-blue-500/15 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={exp.role}
                            onChange={(e) => {
                              const next = [...data.experience]
                              next[idx] = { ...exp, role: e.target.value }
                              setData((p) => ({ ...p, experience: next }))
                            }}
                            className="bg-transparent font-semibold text-xs text-white focus:outline-none flex-1"
                            placeholder="Role Title"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setData((p) => ({ ...p, experience: p.experience.filter((x) => x.id !== exp.id) }))
                            }
                            className="text-slate-400 hover:text-amber-300"
                            title="Remove experience"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={exp.company}
                            onChange={(e) => {
                              const next = [...data.experience]
                              next[idx] = { ...exp, company: e.target.value }
                              setData((p) => ({ ...p, experience: next }))
                            }}
                            className="rounded-lg bg-[#0C162B] border border-blue-500/15 px-2.5 py-1.5 text-[11px] text-slate-200"
                            placeholder="Company"
                          />
                          <input
                            type="text"
                            value={`${exp.startDate}${exp.endDate ? ` - ${exp.endDate}` : ''}`}
                            onChange={(e) => {
                              const [start, end] = e.target.value.split('-').map((s) => s.trim())
                              const next = [...data.experience]
                              next[idx] = { ...exp, startDate: start || '', endDate: end || '' }
                              setData((p) => ({ ...p, experience: next }))
                            }}
                            className="rounded-lg bg-[#0C162B] border border-blue-500/15 px-2.5 py-1.5 text-[11px] text-slate-200"
                            placeholder="2023 - Present"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={exp.description}
                          onChange={(e) => {
                            const next = [...data.experience]
                            next[idx] = { ...exp, description: e.target.value }
                            setData((p) => ({ ...p, experience: next }))
                          }}
                          className="w-full rounded-lg bg-[#0C162B] border border-blue-500/15 px-2.5 py-1.5 text-[11px] text-slate-200"
                          placeholder="Summary of impact"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Skills */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                        Skill Groups ({data.skills.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          setData((p) => ({
                            ...p,
                            skills: [
                              ...p.skills,
                              { id: `sk-${Date.now()}`, category: 'New Category', items: ['Skill 1', 'Skill 2'] },
                            ],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-white"
                      >
                        <Plus className="w-3 h-3" /> Add Group
                      </button>
                    </div>
                    {data.skills.map((group, idx) => (
                      <div key={group.id} className="p-3 rounded-xl bg-[#111D34] border border-blue-500/15 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={group.category}
                            onChange={(e) => {
                              const next = [...data.skills]
                              next[idx] = { ...group, category: e.target.value }
                              setData((p) => ({ ...p, skills: next }))
                            }}
                            className="bg-transparent font-semibold text-xs text-white focus:outline-none flex-1"
                            placeholder="Category"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setData((p) => ({ ...p, skills: p.skills.filter((x) => x.id !== group.id) }))
                            }
                            className="text-slate-400 hover:text-amber-300"
                            title="Remove skill group"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={group.items.join(', ')}
                          onChange={(e) => {
                            const next = [...data.skills]
                            next[idx] = {
                              ...group,
                              items: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                            }
                            setData((p) => ({ ...p, skills: next }))
                          }}
                          className="w-full rounded-lg bg-[#0C162B] border border-blue-500/15 px-2.5 py-1.5 text-[11px] text-slate-200"
                          placeholder="Comma-separated skills"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: REAL GITHUB & VERCEL DEPLOY */}
              {activeTab === 'deploy' && (
                <div className="space-y-5">
                  {/* Step 1: Push to GitHub */}
                  <div className="p-4 rounded-xl bg-[#111D34] border border-blue-500/25 space-y-3">
                    <div className="flex items-center gap-2">
                      <Github className="w-4 h-4 text-sky-400" />
                      <h3 className="text-sm font-bold text-white">1. Push Directly to GitHub</h3>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Creates (or updates) a real GitHub repository with <code className="text-sky-300">index.html</code>,{' '}
                      <code className="text-sky-300">vercel.json</code>, and <code className="text-sky-300">README.md</code>.
                    </p>

                    <div className="space-y-2">
                      <input
                        type="text"
                        value={ghRepoName}
                        onChange={(e) => setGhRepoName(e.target.value)}
                        placeholder="Repository name (e.g. my-portfolio)"
                        className="w-full rounded-xl bg-[#0C162B] border border-blue-500/25 px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="password"
                        value={ghToken}
                        onChange={(e) => setGhToken(e.target.value)}
                        placeholder="GitHub Personal Access Token (ghp_...)"
                        className="w-full rounded-xl bg-[#0C162B] border border-blue-500/25 px-3 py-2 text-xs text-white"
                      />
                      <div className="flex items-center justify-between text-[11px] text-slate-300 pt-1">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ghPrivate}
                            onChange={(e) => setGhPrivate(e.target.checked)}
                            className="accent-[#4D48E6]"
                          />
                          Private Repo
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ghEnablePages}
                            disabled={ghPrivate}
                            onChange={(e) => setGhEnablePages(e.target.checked)}
                            className="accent-[#4D48E6]"
                          />
                          Enable GitHub Pages
                        </label>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handlePushToGitHub}
                      disabled={isPushingGh}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white transition-all disabled:opacity-50"
                    >
                      {isPushingGh ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Github className="w-3.5 h-3.5" />}
                      {isPushingGh ? 'Pushing to GitHub...' : 'Create Repo & Push Portfolio'}
                    </button>

                    {ghDeployResult && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 space-y-2 text-xs">
                        <div className="font-semibold text-emerald-300">Pushed to GitHub!</div>
                        <div className="flex flex-col gap-1.5">
                          <a
                            href={ghDeployResult.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sky-300 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" /> Open GitHub Repository
                          </a>
                          {ghDeployResult.pagesUrl && (
                            <a
                              href={ghDeployResult.pagesUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-emerald-300 hover:underline"
                            >
                              <Globe className="w-3 h-3" /> GitHub Pages Live URL
                            </a>
                          )}
                          <a
                            href={ghDeployResult.vercelCloneUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-white text-slate-950 font-bold hover:bg-slate-200 transition-colors"
                          >
                            <Rocket className="w-3.5 h-3.5" /> 1-Click Deploy Repo on Vercel ↗
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Step 2: Instant Direct Deploy to Vercel API */}
                  <div className="p-4 rounded-xl bg-[#111D34] border border-blue-500/25 space-y-3">
                    <div className="flex items-center gap-2">
                      <Rocket className="w-4 h-4 text-indigo-400" />
                      <h3 className="text-sm font-bold text-white">2. Instant Direct Deploy to Vercel</h3>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Deploy directly to production on Vercel without even needing GitHub, using a Vercel Access Token.
                    </p>

                    <div className="space-y-2">
                      <input
                        type="text"
                        value={vercelProjectName}
                        onChange={(e) => setVercelProjectName(e.target.value)}
                        placeholder="Vercel project name (e.g. alex-portfolio)"
                        className="w-full rounded-xl bg-[#0C162B] border border-blue-500/25 px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="password"
                        value={vercelToken}
                        onChange={(e) => setVercelToken(e.target.value)}
                        placeholder="Vercel Access Token"
                        className="w-full rounded-xl bg-[#0C162B] border border-blue-500/25 px-3 py-2 text-xs text-white"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleDeployToVercel}
                      disabled={isDeployingVercel}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-200 text-slate-950 transition-all disabled:opacity-50"
                    >
                      {isDeployingVercel ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
                      {isDeployingVercel ? 'Deploying to Vercel...' : 'Deploy Live to Vercel Now'}
                    </button>

                    {vercelDeployResult && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 space-y-1.5 text-xs">
                        <div className="font-semibold text-emerald-300">
                          Deployed to Vercel ({vercelDeployResult.readyState})!
                        </div>
                        {vercelDeployResult.deploymentUrl && (
                          <a
                            href={vercelDeployResult.deploymentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sky-300 hover:underline break-all"
                          >
                            <Globe className="w-3.5 h-3.5 shrink-0" /> {vercelDeployResult.deploymentUrl}
                          </a>
                        )}
                        {vercelDeployResult.inspectorUrl && (
                          <a
                            href={vercelDeployResult.inspectorUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-[11px] text-slate-300 hover:underline"
                          >
                            View Vercel Build Inspector ↗
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: Live Interactive Preview */}
          <div className="lg:col-span-7 xl:col-span-8 rounded-2xl bg-[#0C162B]/95 border border-blue-500/20 overflow-hidden shadow-xl flex flex-col">
            {/* Preview Toolbar */}
            <div className="px-4 py-3 border-b border-blue-500/20 bg-[#0A1326] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-300">Live Preview</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-blue-500/15 text-sky-300 border border-blue-500/25">
                  {PORTFOLIO_TEMPLATES.find((t) => t.id === config.templateId)?.name}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="flex items-center rounded-lg bg-[#111D34] p-0.5 border border-blue-500/20">
                  {[
                    { id: 'desktop', icon: Laptop, label: 'Desktop' },
                    { id: 'tablet', icon: Tablet, label: 'Tablet' },
                    { id: 'mobile', icon: Smartphone, label: 'Mobile' },
                  ].map((v) => {
                    const Icon = v.icon
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setViewport(v.id as ViewportMode)}
                        title={v.label}
                        className={`p-1.5 rounded-md transition-all ${
                          viewport === v.id ? 'bg-blue-600/35 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleCopyHtml}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#111D34] hover:bg-[#162440] text-slate-300 border border-blue-500/20"
                >
                  {copiedHtml ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedHtml ? 'Copied' : 'Copy HTML'}
                </button>

                <button
                  type="button"
                  onClick={handleOpenPreviewTab}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#111D34] hover:bg-[#162440] text-sky-300 border border-blue-500/20"
                >
                  <ExternalLink className="w-3 h-3" /> Full Tab
                </button>
              </div>
            </div>

            {/* Sandboxed Live Iframe */}
            <div className="flex-1 bg-[#050A14] p-3 sm:p-4 flex justify-center min-h-[72vh]">
              <iframe
                title="Live Portfolio Preview"
                srcDoc={generatedHtml}
                sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
                className={`w-full ${previewWidthClass} h-[72vh] rounded-xl border border-blue-500/25 bg-white transition-all duration-300 shadow-2xl`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
