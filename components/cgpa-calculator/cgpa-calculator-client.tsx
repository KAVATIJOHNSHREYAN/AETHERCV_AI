'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  CourseItem,
  DEFAULT_COURSES,
  DEFAULT_SEMESTERS,
  GRADE_SCALE_10,
  PLACEMENT_CUTOFFS,
  SemesterItem,
} from '@/lib/cgpa-calculator/types'
import Link from 'next/link'
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Download,
  GraduationCap,
  Loader2,
  LogIn,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react'

const STORAGE_KEY = 'aethercv_cgpa_calculator_v1'

export default function CgpaCalculatorClient() {
  const [activeTab, setActiveTab] = useState<'sgpa' | 'cgpa' | 'cutoff'>('cutoff')
  const [courses, setCourses] = useState<CourseItem[]>(DEFAULT_COURSES)
  const [semesters, setSemesters] = useState<SemesterItem[]>(DEFAULT_SEMESTERS)
  const [percentFormula, setPercentFormula] = useState<'9.5' | '10-0.5'>('9.5')

  // Target Cutoff Predictor state
  const [targetCgpa, setTargetCgpa] = useState<number>(8.0)
  const [remainingSemesters, setRemainingSemesters] = useState<number>(2)
  const [avgCreditsPerSem, setAvgCreditsPerSem] = useState<number>(20)

  // KL ERP Live Sync state
  const [isSyncingErp, setIsSyncingErp] = useState(false)
  const [erpBanner, setErpBanner] = useState<{ type: 'success' | 'warn'; text: string; needsLogin?: boolean } | null>(null)

  const handleSyncFromErp = async () => {
    const sessionId = typeof window !== 'undefined' ? localStorage.getItem('kl_erp_session_id') : null
    if (!sessionId) {
      setErpBanner({
        type: 'warn',
        text: 'Please log in to KL ERP first so we can securely fetch your live CGPA & semester SGPA.',
        needsLogin: true,
      })
      return
    }

    setIsSyncingErp(true)
    setErpBanner(null)
    try {
      const res = await fetch('/api/fetch-cgpa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': sessionId,
        },
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setErpBanner({
          type: 'warn',
          text: json.message || 'Could not fetch CGPA from KL ERP.',
          needsLogin: res.status === 401 || /expired|login/i.test(json.message || ''),
        })
        return
      }

      if (Array.isArray(json.semesters) && json.semesters.length > 0) {
        setSemesters(
          json.semesters.map((s: any, idx: number) => ({
            id: `erp-s-${idx}-${Date.now()}`,
            name: s.name || `Semester ${idx + 1}`,
            credits: Number(s.credits) || 20,
            sgpa: Number(s.sgpa) || 0,
          }))
        )
        setActiveTab('cgpa')
        setErpBanner({
          type: 'success',
          text: `Synced ${json.semesters.length} semester(s) directly from KL ERP!`,
        })
      } else if (typeof json.cgpa === 'number') {
        setSemesters([
          {
            id: `erp-cgpa-${Date.now()}`,
            name: 'KL ERP Cumulative',
            credits: Number(json.totalCredits) || 80,
            sgpa: Number(json.cgpa.toFixed(2)),
          },
        ])
        setErpBanner({
          type: 'success',
          text: `Synced live CGPA (${json.cgpa.toFixed(2)}) directly from KL ERP!`,
        })
      }
    } catch (err: any) {
      setErpBanner({
        type: 'warn',
        text: err?.message || 'Error connecting to KL ERP.',
      })
    } finally {
      setIsSyncingErp(false)
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed.courses)) setCourses(parsed.courses)
        if (Array.isArray(parsed.semesters)) setSemesters(parsed.semesters)
        if (typeof parsed.targetCgpa === 'number') setTargetCgpa(parsed.targetCgpa)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ courses, semesters, targetCgpa }))
    } catch {
      // ignore quota errors
    }
  }, [courses, semesters, targetCgpa])

  // SGPA Computation
  const sgpaStats = useMemo(() => {
    const totalCredits = courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0)
    const weightedPoints = courses.reduce(
      (sum, c) => sum + (Number(c.credits) || 0) * (Number(c.gradePoints) || 0),
      0
    )
    const sgpa = totalCredits > 0 ? weightedPoints / totalCredits : 0
    return { totalCredits, weightedPoints, sgpa }
  }, [courses])

  // Cumulative CGPA Computation
  const cgpaStats = useMemo(() => {
    const totalCredits = semesters.reduce((sum, s) => sum + (Number(s.credits) || 0), 0)
    const weightedPoints = semesters.reduce(
      (sum, s) => sum + (Number(s.credits) || 0) * (Number(s.sgpa) || 0),
      0
    )
    const cgpa = totalCredits > 0 ? weightedPoints / totalCredits : 0
    const percentage =
      cgpa > 0
        ? percentFormula === '9.5'
          ? Math.min(100, cgpa * 9.5)
          : Math.min(100, Math.max(0, (cgpa - 0.5) * 10))
        : 0
    return { totalCredits, weightedPoints, cgpa, percentage }
  }, [semesters, percentFormula])

  // Required SGPA Predictor
  const predictor = useMemo(() => {
    const remCredits = Math.max(1, remainingSemesters * avgCreditsPerSem)
    const totalFinalCredits = cgpaStats.totalCredits + remCredits
    const requiredTotalPoints = targetCgpa * totalFinalCredits
    const neededPoints = requiredTotalPoints - cgpaStats.weightedPoints
    const requiredSgpa = neededPoints / remCredits
    const maxPossibleCgpa = (cgpaStats.weightedPoints + remCredits * 10) / totalFinalCredits

    let status: 'achieved' | 'achievable' | 'stretch' | 'impossible' = 'achievable'
    if (cgpaStats.cgpa >= targetCgpa) status = 'achieved'
    else if (requiredSgpa > 10) status = 'impossible'
    else if (requiredSgpa >= 9.0) status = 'stretch'

    return {
      remCredits,
      requiredSgpa,
      maxPossibleCgpa,
      status,
    }
  }, [cgpaStats, remainingSemesters, avgCreditsPerSem, targetCgpa])

  const handleAddCurrentSemToCgpa = () => {
    if (sgpaStats.totalCredits <= 0) return
    setSemesters((prev) => [
      ...prev,
      {
        id: `s-${Date.now()}`,
        name: `Semester ${prev.length + 1}`,
        credits: sgpaStats.totalCredits,
        sgpa: Number(sgpaStats.sgpa.toFixed(2)),
      },
    ])
    setActiveTab('cgpa')
  }

  const handleExportSummary = () => {
    const lines = [
      'AETHERCV AI — CGPA / SGPA & Placement Cutoff Report',
      '===================================================',
      `Current Cumulative CGPA : ${cgpaStats.cgpa.toFixed(2)} / 10.00`,
      `Equivalent Percentage   : ${cgpaStats.percentage.toFixed(2)}%`,
      `Total Credits Completed : ${cgpaStats.totalCredits}`,
      `Current Semester SGPA   : ${sgpaStats.sgpa.toFixed(2)} (${sgpaStats.totalCredits} credits)`,
      '',
      `Target Placement Cutoff : ${targetCgpa.toFixed(2)} CGPA`,
      `Remaining Semesters     : ${remainingSemesters} (${predictor.remCredits} credits)`,
      `Required Avg SGPA       : ${predictor.requiredSgpa <= 0 ? 'Already Achieved' : predictor.requiredSgpa > 10 ? `Exceeds 10.0 (Max possible: ${predictor.maxPossibleCgpa.toFixed(2)})` : predictor.requiredSgpa.toFixed(2)}`,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'aethercv-cgpa-report.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 pt-24 pb-16 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 sm:p-6 shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Academic &amp; Placement Intelligence</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                CGPA / SGPA &amp; Placement Cutoff Calculator
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Calculate semester SGPA, track cumulative CGPA, and find the exact grades needed to clear 7.0 / 7.5 / 8.0 / 8.5 company cutoffs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSyncFromErp}
                disabled={isSyncingErp}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_16px_rgba(77,72,230,0.3)] disabled:opacity-50"
              >
                {isSyncingErp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                {isSyncingErp ? 'Syncing KL ERP...' : 'Sync from KL ERP'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCourses(DEFAULT_COURSES)
                  setSemesters(DEFAULT_SEMESTERS)
                  setTargetCgpa(8.0)
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#111D34] hover:bg-[#162440] text-slate-300 border border-blue-500/20"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
              <button
                type="button"
                onClick={handleExportSummary}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_20px_rgba(77,72,230,0.35)]"
              >
                <Download className="w-3.5 h-3.5" /> Export Report
              </button>
            </div>
          </div>

          {erpBanner && (
            <div
              className={`mt-4 rounded-xl px-4 py-3 text-xs font-medium border flex flex-wrap items-center justify-between gap-2 ${
                erpBanner.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-400/35 text-amber-200'
              }`}
            >
              <span>{erpBanner.text}</span>
              {erpBanner.needsLogin && (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                >
                  <LogIn className="w-3.5 h-3.5" /> Go to ERP Login
                </Link>
              )}
            </div>
          )}

          {/* Live KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-5 border-t border-blue-500/15">
            <div className="p-3.5 rounded-xl bg-[#111D34] border border-blue-500/20">
              <div className="text-[11px] text-slate-400 font-semibold">Cumulative CGPA</div>
              <div className="text-2xl font-extrabold text-white mt-0.5">{cgpaStats.cgpa.toFixed(2)}</div>
              <div className="text-[11px] text-sky-300 font-mono mt-0.5">{cgpaStats.totalCredits} credits earned</div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#111D34] border border-blue-500/20">
              <div className="text-[11px] text-slate-400 font-semibold">Equivalent Percentage</div>
              <div className="text-2xl font-extrabold text-emerald-300 mt-0.5">{cgpaStats.percentage.toFixed(1)}%</div>
              <button
                type="button"
                onClick={() => setPercentFormula((p) => (p === '9.5' ? '10-0.5' : '9.5'))}
                className="text-[10px] text-slate-400 hover:text-sky-300 underline mt-0.5"
              >
                Formula: {percentFormula === '9.5' ? 'CGPA × 9.5' : '(CGPA - 0.5) × 10'}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#111D34] border border-blue-500/20">
              {activeTab === 'sgpa' ? (
                <>
                  <div className="text-[11px] text-slate-400 font-semibold">Current Sem SGPA (Courses)</div>
                  <div className="text-2xl font-extrabold text-sky-300 mt-0.5">{sgpaStats.sgpa.toFixed(2)}</div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">{sgpaStats.totalCredits} credits</div>
                </>
              ) : (
                <>
                  <div className="text-[11px] text-slate-400 font-semibold">
                    Latest Sem SGPA {semesters.length > 0 ? `(${semesters[semesters.length - 1].name})` : ''}
                  </div>
                  <div className="text-2xl font-extrabold text-sky-300 mt-0.5">
                    {semesters.length > 0 ? semesters[semesters.length - 1].sgpa.toFixed(2) : sgpaStats.sgpa.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {semesters.length > 0 ? `${semesters[semesters.length - 1].credits} credits` : `${sgpaStats.totalCredits} credits`}
                  </div>
                </>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#111D34] border border-indigo-400/35">
              <div className="text-[11px] text-indigo-300 font-semibold">Required SGPA for {targetCgpa.toFixed(1)}</div>
              <div className="text-2xl font-extrabold text-white mt-0.5">
                {predictor.status === 'achieved'
                  ? 'Cleared'
                  : predictor.status === 'impossible'
                  ? '> 10.0'
                  : predictor.requiredSgpa.toFixed(2)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Max possible: <span className="text-sky-300 font-mono">{predictor.maxPossibleCgpa.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'cutoff', label: 'Placement Cutoff Predictor', icon: Target },
            { id: 'sgpa', label: 'Current Semester SGPA', icon: Calculator },
            { id: 'cgpa', label: 'All Semesters CGPA Tracker', icon: TrendingUp },
          ].map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                  active
                    ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent shadow-[0_0_16px_rgba(77,72,230,0.35)]'
                    : 'bg-[#0C162B] text-slate-300 border-blue-500/20 hover:border-blue-400/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* TAB 1: PLACEMENT CUTOFF PREDICTOR */}
        {activeTab === 'cutoff' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Target Planner */}
            <div className="lg:col-span-5 rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-5">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  Target CGPA Planner
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Pick a placement cutoff to see the exact SGPA required across your remaining semesters.
                </p>
              </div>

              {/* Quick Cutoff Buttons */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">Quick Select Cutoff</label>
                <div className="grid grid-cols-5 gap-2">
                  {[7.0, 7.5, 8.0, 8.5, 9.0].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTargetCgpa(val)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        targetCgpa === val
                          ? 'bg-indigo-600/35 border-indigo-400 text-white'
                          : 'bg-[#111D34] border-blue-500/20 text-slate-300 hover:border-blue-400/40'
                      }`}
                    >
                      {val.toFixed(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#111D34] border border-blue-500/15">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Remaining Semesters</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={remainingSemesters}
                    onChange={(e) => setRemainingSemesters(Math.max(1, Math.min(8, Number(e.target.value) || 1)))}
                    className="w-full rounded-lg bg-[#0C162B] border border-blue-500/25 px-2.5 py-1.5 text-sm font-bold text-white"
                  />
                </div>
                <div className="p-3 rounded-xl bg-[#111D34] border border-blue-500/15">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Avg Credits / Sem</label>
                  <input
                    type="number"
                    min={10}
                    max={35}
                    value={avgCreditsPerSem}
                    onChange={(e) => setAvgCreditsPerSem(Math.max(10, Math.min(35, Number(e.target.value) || 20)))}
                    className="w-full rounded-lg bg-[#0C162B] border border-blue-500/25 px-2.5 py-1.5 text-sm font-bold text-white"
                  />
                </div>
              </div>

              {/* Result Box (Zero-Red Palette) */}
              <div
                className={`p-4 rounded-xl border space-y-2 ${
                  predictor.status === 'achieved'
                    ? 'bg-emerald-500/10 border-emerald-400/35'
                    : predictor.status === 'achievable'
                    ? 'bg-sky-500/10 border-sky-400/35'
                    : predictor.status === 'stretch'
                    ? 'bg-amber-500/10 border-amber-400/35'
                    : 'bg-indigo-500/15 border-indigo-400/40'
                }`}
              >
                <div className="text-xs font-bold uppercase tracking-wider text-white">
                  {predictor.status === 'achieved' && 'Cutoff Already Cleared!'}
                  {predictor.status === 'achievable' && 'Achievable Target'}
                  {predictor.status === 'stretch' && 'High-Effort Stretch Goal'}
                  {predictor.status === 'impossible' && 'Mathematically Above 10.0 Cap'}
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {predictor.status === 'achieved' ? (
                    <>
                      Your current CGPA (<strong>{cgpaStats.cgpa.toFixed(2)}</strong>) already meets or exceeds{' '}
                      <strong>{targetCgpa.toFixed(2)}</strong>. Maintain at least{' '}
                      <strong>{Math.max(0, predictor.requiredSgpa).toFixed(2)} SGPA</strong> to stay safely above it.
                    </>
                  ) : predictor.status === 'impossible' ? (
                    <>
                      Even with a perfect <strong>10.0 SGPA</strong> in all {remainingSemesters} remaining semesters, your
                      maximum possible CGPA is <strong>{predictor.maxPossibleCgpa.toFixed(2)}</strong>. Focus on
                      off-campus referrals, GitHub/Portfolio, and DSA to bypass strict GPA filters.
                    </>
                  ) : (
                    <>
                      You need an average of <strong>{predictor.requiredSgpa.toFixed(2)} SGPA</strong> across your next{' '}
                      <strong>{remainingSemesters}</strong> semester(s) ({predictor.remCredits} credits) to reach{' '}
                      <strong>{targetCgpa.toFixed(2)} CGPA</strong>.
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Company Tier Eligibility Matrix */}
            <div className="lg:col-span-7 rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-sky-400" />
                Campus Placement Eligibility Matrix
              </h2>
              <div className="space-y-2.5">
                {PLACEMENT_CUTOFFS.map((tier) => {
                  const cleared = cgpaStats.cgpa >= tier.cutoff
                  const gap = tier.cutoff - cgpaStats.cgpa
                  return (
                    <div
                      key={tier.cutoff}
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                        cleared
                          ? 'bg-emerald-500/10 border-emerald-400/30'
                          : 'bg-[#111D34] border-blue-500/20'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-sky-300 border border-blue-400/30">
                            {tier.badge}
                          </span>
                          <span className="text-sm font-bold text-white">{tier.title}</span>
                        </div>
                        <p className="text-xs text-slate-400">{tier.companies}</p>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        {cleared ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Eligible
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setTargetCgpa(tier.cutoff)}
                            className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-200 border border-amber-400/35 hover:bg-amber-500/25"
                          >
                            Need +{gap.toFixed(2)} · Plan
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CURRENT SEMESTER SGPA CALCULATOR */}
        {activeTab === 'sgpa' && (
          <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-sky-400" />
                  Semester Courses &amp; Grades
                </h2>
                <p className="text-xs text-slate-400">Add your current semester subjects to compute exact SGPA.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCourses((p) => [
                      ...p,
                      { id: `c-${Date.now()}`, name: `Course ${p.length + 1}`, credits: 3, gradePoints: 8 },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#111D34] hover:bg-[#162440] text-sky-300 border border-blue-500/25"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Course
                </button>
                <button
                  type="button"
                  onClick={handleAddCurrentSemToCgpa}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                >
                  Add to CGPA Tracker
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {courses.map((course, idx) => (
                <div
                  key={course.id}
                  className="grid grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-[#111D34] border border-blue-500/15"
                >
                  <input
                    type="text"
                    value={course.name}
                    onChange={(e) => {
                      const next = [...courses]
                      next[idx] = { ...course, name: e.target.value }
                      setCourses(next)
                    }}
                    placeholder="Course Name"
                    className="col-span-12 sm:col-span-6 rounded-lg bg-[#0C162B] border border-blue-500/20 px-3 py-2 text-xs text-white"
                  />
                  <div className="col-span-5 sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={course.credits}
                      onChange={(e) => {
                        const next = [...courses]
                        next[idx] = { ...course, credits: Math.max(1, Number(e.target.value) || 1) }
                        setCourses(next)
                      }}
                      className="w-full rounded-lg bg-[#0C162B] border border-blue-500/20 px-2.5 py-2 text-xs text-white text-center font-bold"
                      title="Credits"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <select
                      value={course.gradePoints}
                      onChange={(e) => {
                        const next = [...courses]
                        next[idx] = { ...course, gradePoints: Number(e.target.value) }
                        setCourses(next)
                      }}
                      className="w-full rounded-lg bg-[#0C162B] border border-blue-500/20 px-2.5 py-2 text-xs text-white"
                    >
                      {GRADE_SCALE_10.map((g) => (
                        <option key={g.label} value={g.points}>
                          {g.label} — {g.description}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setCourses((p) => p.filter((x) => x.id !== course.id))}
                      className="p-2 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-amber-500/10"
                      title="Remove course"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: MULTI-SEMESTER CGPA TRACKER */}
        {activeTab === 'cgpa' && (
          <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Semester-by-Semester CGPA History</h2>
                <p className="text-xs text-slate-400">Enter your completed semesters to keep your cumulative CGPA accurate.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSemesters((p) => [
                    ...p,
                    { id: `s-${Date.now()}`, name: `Semester ${p.length + 1}`, credits: 20, sgpa: 8.0 },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Add Semester
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {semesters.map((sem, idx) => (
                <div
                  key={sem.id}
                  className="p-3.5 rounded-xl bg-[#111D34] border border-blue-500/20 flex items-center justify-between gap-3"
                >
                  <input
                    type="text"
                    value={sem.name}
                    onChange={(e) => {
                      const next = [...semesters]
                      next[idx] = { ...sem, name: e.target.value }
                      setSemesters(next)
                    }}
                    className="bg-transparent text-xs font-bold text-white focus:outline-none w-28 sm:w-36"
                  />
                  <div className="flex items-center gap-2">
                    <div>
                      <span className="block text-[10px] text-slate-400">Credits</span>
                      <input
                        type="number"
                        min={1}
                        max={40}
                        value={sem.credits}
                        onChange={(e) => {
                          const next = [...semesters]
                          next[idx] = { ...sem, credits: Math.max(1, Number(e.target.value) || 1) }
                          setSemesters(next)
                        }}
                        className="w-16 rounded-lg bg-[#0C162B] border border-blue-500/20 px-2 py-1 text-xs font-bold text-white text-center"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">SGPA</span>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        max={10}
                        value={sem.sgpa}
                        onChange={(e) => {
                          const next = [...semesters]
                          next[idx] = {
                            ...sem,
                            sgpa: Math.max(0, Math.min(10, Number(e.target.value) || 0)),
                          }
                          setSemesters(next)
                        }}
                        className="w-16 rounded-lg bg-[#0C162B] border border-blue-500/20 px-2 py-1 text-xs font-bold text-sky-300 text-center"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSemesters((p) => p.filter((x) => x.id !== sem.id))}
                      className="p-2 mt-3 rounded-lg text-slate-400 hover:text-amber-300"
                      title="Remove semester"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
