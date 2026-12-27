'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  COMPANY_TIERS,
  CURATED_PROBLEMS,
  CodingProfileInput,
  CompanyTierId,
  DEFAULT_CODING_INPUT,
  DSA_TOPICS,
  DsaTopicId,
} from '@/lib/coding-profile/types'
import { analyzeCodingProfile } from '@/lib/coding-profile/analyzer'
import {
  Award,
  Calendar,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  Flame,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react'

const STORAGE_KEY = 'aethercv_coding_profile_v2'

export default function CodingProfileClient() {
  const [input, setInput] = useState<CodingProfileInput>(DEFAULT_CODING_INPUT)
  const [completedProblems, setCompletedProblems] = useState<string[]>([])
  const [activeView, setActiveView] = useState<'heatmap' | 'tracker' | 'roadmap'>('heatmap')
  const [listFilter, setListFilter] = useState<'All' | 'Blind 75' | 'NeetCode 150'>('All')
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [isSyncing, setIsSyncing] = useState(false)
  const [banner, setBanner] = useState<{ type: 'success' | 'warn'; text: string } | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.input) setInput(parsed.input)
        if (Array.isArray(parsed.completedProblems)) setCompletedProblems(parsed.completedProblems)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ input, completedProblems }))
    } catch {
      // ignore quota errors
    }
  }, [input, completedProblems])

  const analysis = useMemo(() => analyzeCodingProfile(input), [input])

  const filteredProblems = useMemo(() => {
    return CURATED_PROBLEMS.filter((p) => {
      if (listFilter !== 'All' && p.list !== listFilter) return false
      if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false
      if (searchQuery.trim() && !p.title.toLowerCase().includes(searchQuery.trim().toLowerCase())) return false
      return true
    })
  }, [listFilter, difficultyFilter, searchQuery])

  const toggleProblem = (id: string) => {
    setCompletedProblems((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleSyncProfiles = async () => {
    if (!input.leetcodeHandle.trim() && !input.codeforcesHandle.trim() && !input.codechefHandle.trim()) {
      setBanner({ type: 'warn', text: 'Enter a LeetCode, Codeforces, or CodeChef username to sync live stats.' })
      return
    }
    setIsSyncing(true)
    setBanner(null)
    try {
      const res = await fetch('/api/coding-profile/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leetcodeHandle: input.leetcodeHandle,
          codeforcesHandle: input.codeforcesHandle,
          codechefHandle: input.codechefHandle,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Sync failed.')

      setInput((prev) => ({
        ...prev,
        easySolved: json.data.easySolved ?? 0,
        mediumSolved: json.data.mediumSolved ?? 0,
        hardSolved: json.data.hardSolved ?? 0,
        contestRating: json.data.contestRating ?? 0,
        topicSolved: {
          ...DEFAULT_CODING_INPUT.topicSolved,
          ...json.data.topicSolved,
        },
      }))
      setBanner({
        type: 'success',
        text: `Synced live stats from ${json.syncedSources.join(' + ')}!`,
      })
    } catch (err: any) {
      setBanner({ type: 'warn', text: err?.message || 'Could not sync profiles.' })
    } finally {
      setIsSyncing(false)
    }
  }

  const handleExportRoadmap = () => {
    const tier = COMPANY_TIERS.find((t) => t.id === input.targetTier)?.name || 'Target Tier'
    const lines = [
      `# AETHERCV AI — 8-Week DSA & Coding Roadmap (${tier})`,
      ``,
      `- **Readiness Score:** ${analysis.overallScore}/100 (${analysis.tierLabel})`,
      `- **Solved:** ${analysis.totalSolved} (Easy: ${input.easySolved}, Medium: ${input.mediumSolved}, Hard: ${input.hardSolved})`,
      `- **Contest Rating:** ${input.contestRating || 'Unrated'}`,
      ``,
      `## Weekly Plan`,
      ...analysis.roadmap.map(
        (w) =>
          `### Week ${w.week}: ${w.focusTopic}\n- **Goal:** ${w.goal}\n- **Target Volume:** ${w.problemTarget} problems\n- **Drill:** ${w.drillType}\n- **Deliverable:** ${w.deliverable}\n`
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dsa-roadmap-${input.targetTier}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const radius = 56
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (analysis.overallScore / 100) * circumference

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 pt-24 pb-16 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 sm:p-6 shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
                <Code2 className="w-3.5 h-3.5" />
                <span>DSA &amp; Competitive Programming Intelligence</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Coding Profile &amp; DSA Optimizer
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Sync real live stats from LeetCode, Codeforces &amp; CodeChef and benchmark readiness against FAANG, Product, and Startup tiers.
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportRoadmap}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_20px_rgba(77,72,230,0.35)] transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              Export 8-Week Roadmap (.md)
            </button>
          </div>

          {/* Live Sync + Target Tier Controls */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mt-5 pt-5 border-t border-blue-500/15">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">LeetCode Username</label>
              <input
                type="text"
                value={input.leetcodeHandle}
                onChange={(e) => setInput((p) => ({ ...p, leetcodeHandle: e.target.value }))}
                placeholder="e.g. neetcoder"
                className="w-full rounded-xl bg-[#111D34] border border-blue-500/25 px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-400"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Codeforces Handle</label>
              <input
                type="text"
                value={input.codeforcesHandle}
                onChange={(e) => setInput((p) => ({ ...p, codeforcesHandle: e.target.value }))}
                placeholder="e.g. tourist"
                className="w-full rounded-xl bg-[#111D34] border border-blue-500/25 px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-400"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">CodeChef Handle</label>
              <input
                type="text"
                value={input.codechefHandle || ''}
                onChange={(e) => setInput((p) => ({ ...p, codechefHandle: e.target.value }))}
                placeholder="e.g. gennady.korotkevich"
                className="w-full rounded-xl bg-[#111D34] border border-blue-500/25 px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-400"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Target Company Tier</label>
              <select
                value={input.targetTier}
                onChange={(e) => setInput((p) => ({ ...p, targetTier: e.target.value as CompanyTierId }))}
                className="w-full rounded-xl bg-[#111D34] border border-blue-500/25 px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-400"
              >
                {COMPANY_TIERS.map((tier) => (
                  <option key={tier.id} value={tier.id}>
                    {tier.name} — {tier.examples}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 flex items-end">
              <button
                type="button"
                onClick={handleSyncProfiles}
                disabled={isSyncing}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-blue-600/25 hover:bg-blue-600/40 text-sky-200 border border-blue-400/35 transition-all disabled:opacity-50"
              >
                {isSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Sync Live
              </button>
            </div>
          </div>
        </div>

        {banner && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-medium border ${
              banner.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-400/35 text-amber-200'
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* Top Analytics Row: Score Gauge + Stats Inputs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Readiness Gauge */}
          <div className="lg:col-span-5 rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 flex flex-col sm:flex-row items-center gap-5">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132">
                <circle cx="66" cy="66" r={radius} fill="none" stroke="rgba(59,130,246,0.16)" strokeWidth="10" />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke="url(#codingScoreGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
                <defs>
                  <linearGradient id="codingScoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#4D48E6" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold text-white">{analysis.overallScore}</span>
                <span className="text-[10px] uppercase tracking-wider text-sky-300 font-semibold">/ 100</span>
              </div>
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                {analysis.tierLabel}
              </span>
              <p className="text-xs text-slate-300 leading-relaxed">{analysis.verdict}</p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="px-2.5 py-1.5 rounded-lg bg-[#111D34] border border-blue-500/15">
                  <span className="text-slate-400">Volume:</span> <strong className="text-white">{analysis.volumeScore}%</strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#111D34] border border-blue-500/15">
                  <span className="text-slate-400">Depth:</span> <strong className="text-white">{analysis.difficultyScore}%</strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#111D34] border border-blue-500/15">
                  <span className="text-slate-400">Rating:</span> <strong className="text-white">{analysis.ratingScore}%</strong>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-[#111D34] border border-blue-500/15">
                  <span className="text-slate-400">Topics:</span> <strong className="text-white">{analysis.topicCoverageScore}%</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Editable Problem Counts */}
          <div className="lg:col-span-7 rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-sky-400" />
                Problem Distribution &amp; Contest Rating
              </h2>
              <span className="text-xs font-mono text-sky-300">Total Solved: {analysis.totalSolved}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Easy', key: 'easySolved', color: 'text-emerald-300' },
                { label: 'Medium', key: 'mediumSolved', color: 'text-amber-300' },
                { label: 'Hard', key: 'hardSolved', color: 'text-indigo-300' },
                { label: 'Rating', key: 'contestRating', color: 'text-sky-300' },
                { label: 'Hrs/Wk', key: 'weeklyHours', color: 'text-slate-200' },
              ].map((field) => (
                <div key={field.key} className="p-3 rounded-xl bg-[#111D34] border border-blue-500/15">
                  <label className={`block text-[11px] font-semibold mb-1 ${field.color}`}>{field.label}</label>
                  <input
                    type="number"
                    min={0}
                    value={(input as any)[field.key]}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, [field.key]: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full bg-[#0C162B] border border-blue-500/20 rounded-lg px-2 py-1.5 text-sm font-bold text-white focus:outline-none focus:border-blue-400"
                  />
                </div>
              ))}
            </div>

            {/* Priority Actions */}
            <div className="space-y-1.5 pt-1">
              {analysis.priorityActions.map((act, i) => (
                <div key={i} className="text-xs text-slate-300 flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                  <span>{act}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Navigation Tabs for Heatmap / Tracker / Roadmap */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'heatmap', label: 'Topic Gap Heatmap', icon: Flame },
            { id: 'tracker', label: `Blind 75 / NeetCode 150 (${completedProblems.length}/${CURATED_PROBLEMS.length})`, icon: CheckCircle2 },
            { id: 'roadmap', label: '8-Week Problem-Solving Roadmap', icon: Calendar },
          ].map((tab) => {
            const Icon = tab.icon
            const active = activeView === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id as any)}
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

        {/* VIEW 1: TOPIC GAP HEATMAP */}
        {activeView === 'heatmap' && (
          <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">DSA &amp; System Design Topic Gap Heatmap</h2>
                <p className="text-xs text-slate-400">
                  Adjust solved counts per topic to see live readiness against your target company tier.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1 text-emerald-300"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Strong (85%+)</span>
                <span className="inline-flex items-center gap-1 text-sky-300"><span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> On Track</span>
                <span className="inline-flex items-center gap-1 text-amber-300"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Needs Work</span>
                <span className="inline-flex items-center gap-1 text-indigo-300"><span className="w-2.5 h-2.5 rounded-full bg-indigo-400" /> Priority Gap</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {analysis.topicGaps.map((topic) => {
                const statusStyle =
                  topic.status === 'strong'
                    ? 'border-emerald-400/40 bg-emerald-500/10'
                    : topic.status === 'on-track'
                    ? 'border-sky-400/35 bg-sky-500/10'
                    : topic.status === 'needs-work'
                    ? 'border-amber-400/35 bg-amber-500/10'
                    : 'border-indigo-400/45 bg-indigo-500/15'

                const barColor =
                  topic.status === 'strong'
                    ? 'bg-emerald-400'
                    : topic.status === 'on-track'
                    ? 'bg-sky-400'
                    : topic.status === 'needs-work'
                    ? 'bg-amber-400'
                    : 'bg-indigo-400'

                return (
                  <div key={topic.id} className={`rounded-xl p-3.5 border space-y-2.5 ${statusStyle}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white leading-tight">{topic.name}</span>
                      <span className="text-xs font-mono font-bold text-white">{topic.percentage}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-900/70 overflow-hidden">
                      <div className={`h-full rounded-full ${barColor}`} style={{ width: `${topic.percentage}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>Target: {topic.target}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-400">Solved:</span>
                        <input
                          type="number"
                          min={0}
                          value={topic.solved}
                          onChange={(e) =>
                            setInput((p) => ({
                              ...p,
                              topicSolved: {
                                ...p.topicSolved,
                                [topic.id as DsaTopicId]: Math.max(0, Number(e.target.value) || 0),
                              },
                            }))
                          }
                          className="w-12 rounded bg-[#07101F]/80 border border-white/15 px-1.5 py-0.5 text-center text-xs font-bold text-white"
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* VIEW 2: BLIND 75 / NEETCODE 150 TRACKER */}
        {activeView === 'tracker' && (
          <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search problems..."
                  className="w-full rounded-xl bg-[#111D34] border border-blue-500/20 pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-blue-400"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {(['All', 'Blind 75', 'NeetCode 150'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setListFilter(l)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      listFilter === l
                        ? 'bg-blue-600/30 border-blue-400 text-white'
                        : 'bg-[#111D34] border-blue-500/15 text-slate-400'
                    }`}
                  >
                    {l}
                  </button>
                ))}
                {(['All', 'Easy', 'Medium', 'Hard'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficultyFilter(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      difficultyFilter === d
                        ? 'bg-indigo-600/30 border-indigo-400 text-white'
                        : 'bg-[#111D34] border-blue-500/15 text-slate-400'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredProblems.map((prob) => {
                const done = completedProblems.includes(prob.id)
                const topicName = DSA_TOPICS.find((t) => t.id === prob.topic)?.shortName || prob.topic
                const diffColor =
                  prob.difficulty === 'Easy'
                    ? 'text-emerald-300 bg-emerald-500/15'
                    : prob.difficulty === 'Medium'
                    ? 'text-amber-300 bg-amber-500/15'
                    : 'text-indigo-300 bg-indigo-500/20'

                return (
                  <div
                    key={prob.id}
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-all ${
                      done
                        ? 'bg-emerald-500/10 border-emerald-400/30'
                        : 'bg-[#111D34] border-blue-500/15 hover:border-blue-400/35'
                    }`}
                  >
                    <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleProblem(prob.id)}
                        className="w-4 h-4 accent-[#4D48E6] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className={`text-xs font-semibold truncate ${done ? 'line-through text-slate-400' : 'text-white'}`}>
                          {prob.title}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-mono text-slate-400">{topicName}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/15 text-sky-300">{prob.list}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${diffColor}`}>{prob.difficulty}</span>
                        </div>
                      </div>
                    </label>
                    <a
                      href={prob.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-[#0C162B] text-sky-300 hover:text-white border border-blue-500/20 shrink-0"
                      title="Solve on LeetCode"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* VIEW 3: 8-WEEK PERSONALIZED ROADMAP */}
        {activeView === 'roadmap' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {analysis.roadmap.map((item) => (
              <div
                key={item.week}
                className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                      Week {item.week}
                    </span>
                    <span className="text-[11px] font-mono text-sky-300">{item.problemTarget} probs</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{item.focusTopic}</h3>
                  <p className="text-xs text-slate-300">{item.goal}</p>
                </div>
                <div className="pt-2 border-t border-blue-500/15 space-y-1 text-[11px]">
                  <div className="text-slate-400">
                    <strong className="text-sky-300">Drill:</strong> {item.drillType}
                  </div>
                  <div className="text-slate-400">
                    <strong className="text-emerald-300">Milestone:</strong> {item.deliverable}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
