'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Cookies from 'js-cookie'
import type { ExamPortalResult, ExamPortalSectionId } from '@/lib/scraper'
import {
  Award,
  ClipboardList,
  ExternalLink,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react'

const EXAM_SECTIONS: {
  id: ExamPortalSectionId
  title: string
  subtitle: string
  icon: any
}[] = [
  {
    id: 'end-exam-result',
    title: 'End Exam Result',
    subtitle: 'Published semester grades, SGPA, and end-semester exam results directly inside AetherCV.',
    icon: Award,
  },
  {
    id: 'exam-seating-room',
    title: 'Exam Seating Room',
    subtitle: 'Live room number, block, seat allotment, and exam schedule directly inside AetherCV.',
    icon: MapPin,
  },
]

export default function ExamPortalClient() {
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as ExamPortalSectionId) || 'end-exam-result'
  const [activeSection, setActiveSection] = useState<ExamPortalSectionId>(
    EXAM_SECTIONS.some((s) => s.id === initialTab) ? initialTab : 'end-exam-result'
  )

  // Live ERP session & data state
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(false)
  const [dataBySection, setDataBySection] = useState<Partial<Record<ExamPortalSectionId, ExamPortalResult>>>({})
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // Inline KL ERP Login form state (so user never leaves AetherCV)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [captcha, setCaptcha] = useState('')
  const [captchaImage, setCaptchaImage] = useState<string | null>(null)
  const [captchaLoading, setCaptchaLoading] = useState(false)
  const [loginLoading, setLoginLoading] = useState(false)
  const [pendingSessionId, setPendingSessionId] = useState('')
  const [deviceId, setDeviceId] = useState('')

  useEffect(() => {
    const tab = searchParams.get('tab') as ExamPortalSectionId | null
    if (tab && EXAM_SECTIONS.some((s) => s.id === tab)) {
      setActiveSection(tab)
    }
  }, [searchParams])

  const fetchCaptcha = useCallback(async () => {
    setCaptchaLoading(true)
    setCaptcha('')
    try {
      const response = await fetch('/api/captcha')
      if (!response.ok) throw new Error('Failed to load captcha')
      const sid = response.headers.get('x-session-id')
      if (sid) setPendingSessionId(sid)

      const blob = await response.blob()
      setCaptchaImage(URL.createObjectURL(blob))

      // Auto-solve captcha via OCR
      const base64: string = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })

      try {
        const solveRes = await fetch('/api/solve-captcha', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64 }),
        })
        const solveJson = await solveRes.json()
        if (solveJson.success && solveJson.text) {
          setCaptcha(solveJson.text)
        }
      } catch {
        // user can type captcha manually if OCR fails
      }
    } catch {
      setErrorMsg('Failed to load KL ERP captcha. Click refresh to retry.')
    } finally {
      setCaptchaLoading(false)
    }
  }, [])

  const loadSection = useCallback(
    async (section: ExamPortalSectionId, overrideSessionId?: string) => {
      const sid =
        overrideSessionId ||
        (typeof window !== 'undefined' ? localStorage.getItem('kl_erp_session_id') : null)

      if (!sid) {
        setIsAuthenticated(false)
        return
      }

      setLoading(true)
      setErrorMsg(null)
      try {
        const res = await fetch('/api/exam-portal', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-session-id': sid,
          },
          body: JSON.stringify({ section }),
        })
        const json = await res.json()
        if (!res.ok || !json.success) {
          if (res.status === 401 || /expired|login/i.test(json.message || '')) {
            try {
              localStorage.removeItem('kl_erp_session_id')
            } catch {}
            setIsAuthenticated(false)
            setErrorMsg('Your ERP session expired. Sign in below to continue inside AetherCV.')
            fetchCaptcha()
          } else {
            setErrorMsg(json.message || 'Unable to load this Exam Section.')
          }
          return
        }

        setIsAuthenticated(true)
        setDataBySection((prev) => ({ ...prev, [section]: json }))
      } catch (err: any) {
        setErrorMsg(err?.message || 'Network error while fetching from KL ERP.')
      } finally {
        setLoading(false)
      }
    },
    [fetchCaptcha]
  )

  // Initial mount: restore saved credentials, deviceId, and check existing ERP session
  useEffect(() => {
    try {
      const savedDevice = localStorage.getItem('kl_erp_device_id')
      if (savedDevice) setDeviceId(savedDevice)
      const savedUser = Cookies.get('remember_username')
      const savedPass = Cookies.get('remember_password')
      if (savedUser) setUsername(savedUser)
      if (savedPass) setPassword(savedPass)

      const existingSession = localStorage.getItem('kl_erp_session_id')
      if (existingSession) {
        setIsAuthenticated(true)
        loadSection(activeSection, existingSession)
      } else {
        setIsAuthenticated(false)
        fetchCaptcha()
      }
    } catch {
      fetchCaptcha()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Load section data when switching tabs while authenticated
  useEffect(() => {
    if (isAuthenticated && !dataBySection[activeSection]) {
      loadSection(activeSection)
    }
  }, [activeSection, isAuthenticated, dataBySection, loadSection])

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password.trim() || !captcha.trim()) {
      setErrorMsg('Please enter your University ID, Password, and Captcha.')
      return
    }

    setLoginLoading(true)
    setErrorMsg(null)
    setStatusMsg(null)

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': pendingSessionId,
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
          captcha: captcha.trim(),
          deviceId: deviceId || localStorage.getItem('kl_erp_device_id') || '',
        }),
      })
      const data = await res.json()

      if (data.deviceId) {
        setDeviceId(data.deviceId)
        try {
          localStorage.setItem('kl_erp_device_id', data.deviceId)
        } catch {}
      }

      if (data.needsCaptchaRetry) {
        setStatusMsg('First-time device setup complete! Enter the new captcha once more to finish signing in.')
        await fetchCaptcha()
        return
      }

      if (!res.ok || !data.sessionId) {
        throw new Error(data.message || 'ERP Login failed. Check your credentials or captcha.')
      }

      try {
        localStorage.setItem('kl_erp_session_id', data.sessionId)
        Cookies.set('remember_username', username.trim(), { expires: 30 })
        Cookies.set('remember_password', password, { expires: 30 })
      } catch {}

      setIsAuthenticated(true)
      setDataBySection({})
      await loadSection(activeSection, data.sessionId)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Login failed.')
      fetchCaptcha()
    } finally {
      setLoginLoading(false)
    }
  }

  const handleLogout = () => {
    try {
      localStorage.removeItem('kl_erp_session_id')
    } catch {}
    setIsAuthenticated(false)
    setDataBySection({})
    setErrorMsg(null)
    fetchCaptcha()
  }

  const currentMeta = EXAM_SECTIONS.find((s) => s.id === activeSection) || EXAM_SECTIONS[0]
  const currentData = dataBySection[activeSection]

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 pt-24 pb-16 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 sm:p-6 shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Built-In KL ERP Exam Portal · Inside AetherCV AI</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Exam Section
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                View your End Exam Result and Exam Seating Room directly inside AetherCV AI — no need to open the ERP website.
              </p>
            </div>

            {isAuthenticated && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadSection(activeSection)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_16px_rgba(77,72,230,0.35)] disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  {loading ? 'Refreshing...' : 'Refresh Data'}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#111D34] hover:bg-[#162440] text-slate-300 border border-blue-500/25"
                >
                  <LogOut className="w-3.5 h-3.5" /> Switch Account
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 2 Separate Section Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {EXAM_SECTIONS.map((sec) => {
            const Icon = sec.icon
            const active = activeSection === sec.id
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`text-left p-4 rounded-2xl border transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent shadow-[0_0_22px_rgba(77,72,230,0.35)]'
                    : 'bg-[#0C162B]/90 border-blue-500/20 hover:border-blue-400/45 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 mb-1.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-sky-400'}`} />
                  <span className="text-sm font-bold">{sec.title}</span>
                </div>
                <p className={`text-[11px] leading-relaxed ${active ? 'text-white/90' : 'text-slate-400'}`}>
                  {sec.subtitle}
                </p>
              </button>
            )
          })}
        </div>

        {/* INLINE KL ERP LOGIN (When not signed in yet) */}
        {!isAuthenticated ? (
          <div className="max-w-lg mx-auto rounded-2xl bg-[#0C162B]/95 border border-blue-500/25 p-6 space-y-5 shadow-xl">
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 mx-auto">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-white">Sign in to KL ERP inside AetherCV</h2>
              <p className="text-xs text-slate-400">
                Sign in once to unlock both Attendance and Exam Section ({currentMeta.title}) directly here.
              </p>
            </div>

            {statusMsg && (
              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/30 text-sky-200 text-xs">
                {statusMsg}
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleInlineLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">University ID</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. 2200030001"
                    className="w-full rounded-xl bg-[#111D34] border border-blue-500/25 pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-blue-400"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">ERP Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your ERP password"
                    className="w-full rounded-xl bg-[#111D34] border border-blue-500/25 pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-blue-400"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-300">Captcha (Auto-Filled)</label>
                  <button
                    type="button"
                    onClick={fetchCaptcha}
                    disabled={captchaLoading}
                    className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
                  >
                    <RefreshCw className={`w-3 h-3 ${captchaLoading ? 'animate-spin' : ''}`} /> Reload Captcha
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-11 w-32 rounded-xl bg-white border border-blue-500/25 flex items-center justify-center overflow-hidden shrink-0">
                    {captchaLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
                    ) : captchaImage ? (
                      <img src={captchaImage} alt="KL ERP Captcha" className="h-full w-full object-contain" />
                    ) : (
                      <span className="text-[10px] text-slate-500">No Captcha</span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={captcha}
                    onChange={(e) => setCaptcha(e.target.value)}
                    placeholder="Enter captcha"
                    className="flex-1 rounded-xl bg-[#111D34] border border-blue-500/25 px-3 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-blue-400"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_20px_rgba(77,72,230,0.35)] disabled:opacity-50"
              >
                {loginLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                {loginLoading ? 'Connecting to KL ERP...' : `Sign In & Load ${currentMeta.title}`}
              </button>
            </form>
          </div>
        ) : (
          /* LIVE EXAM SECTION CONTENT PANEL (Directly inside AetherCV) */
          <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 sm:p-6 space-y-5">
            <div className="border-b border-blue-500/15 pb-4">
              <h2 className="text-lg font-bold text-white">{currentMeta.title}</h2>
              <p className="text-xs text-slate-400">{currentMeta.subtitle}</p>
            </div>

            {errorMsg && (
              <div className="rounded-xl p-4 bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs">
                {errorMsg}
              </div>
            )}

            {loading && (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
                <span>Fetching live {currentMeta.title} from KL ERP...</span>
              </div>
            )}

            {!loading && currentData && (
              <div className="space-y-5">
                {currentData.message && (
                  <div className="rounded-xl p-4 bg-[#111D34] border border-blue-500/20 text-xs text-slate-300">
                    {currentData.message}
                  </div>
                )}

                {currentData.links.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {currentData.links.map((link, idx) => (
                      <a
                        key={idx}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white hover:opacity-95"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {link.label}
                      </a>
                    ))}
                  </div>
                )}

                {currentData.tables.map((table, tIdx) => (
                  <div key={tIdx} className="overflow-x-auto rounded-xl border border-blue-500/20">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#111D34] border-b border-blue-500/20">
                          {table.headers.map((h, hIdx) => (
                            <th key={hIdx} className="px-3.5 py-2.5 font-bold text-sky-300 whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="border-b border-blue-500/10 hover:bg-[#111D34]/60">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="px-3.5 py-2.5 text-slate-200 whitespace-nowrap">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
