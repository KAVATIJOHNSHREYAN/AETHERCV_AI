'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  APTITUDE_ROADMAP,
  APTITUDE_TOPICS,
  AptitudePillarId,
  AptitudeQuestion,
} from '@/lib/aptitude-prep/data'
import {
  AptitudeDifficulty,
  DIFFICULTY_META,
  generateMockTest,
  generateUnlimitedQuestion,
} from '@/lib/aptitude-prep/generator'
import {
  ArrowRight,
  Award,
  Brain,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  Lightbulb,
  Play,
  RotateCcw,
  Timer,
  Zap,
} from 'lucide-react'

const STORAGE_KEY = 'aethercv_aptitude_prep_v1'

export default function AptitudePrepClient() {
  const [activeTab, setActiveTab] = useState<'tricks' | 'quiz' | 'mock' | 'roadmap'>('tricks')
  const [pillarFilter, setPillarFilter] = useState<'all' | AptitudePillarId>('all')
  const [difficulty, setDifficulty] = useState<AptitudeDifficulty>('intermediate')
  const [completedWeeks, setCompletedWeeks] = useState<number[]>([])

  // Unlimited Practice Quiz State
  const [currentQuestion, setCurrentQuestion] = useState<AptitudeQuestion>(() =>
    generateUnlimitedQuestion('all', 'intermediate')
  )
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [feedbackState, setFeedbackState] = useState<'idle' | 'correct' | 'incorrect'>('idle')
  const [practiceStats, setPracticeStats] = useState({ solved: 0, correct: 0, streak: 0 })
  const [practiceTimer, setPracticeTimer] = useState<number>(59)
  const [autoSkipNotice, setAutoSkipNotice] = useState<string | null>(null)

  // Unlimited Timed Mock Test State
  const [mockPhase, setMockPhase] = useState<'setup' | 'running' | 'result'>('setup')
  const [mockCount, setMockCount] = useState<number>(10)
  const [mockQuestions, setMockQuestions] = useState<AptitudeQuestion[]>([])
  const [mockAnswers, setMockAnswers] = useState<Record<string, number>>({})
  const [mockIndex, setMockIndex] = useState<number>(0)
  const [secondsLeft, setSecondsLeft] = useState<number>(0)
  const [mockQuestionTimer, setMockQuestionTimer] = useState<number>(59)

  const loadNextQuestion = (
    nextPillar: 'all' | AptitudePillarId = pillarFilter,
    nextDiff: AptitudeDifficulty = difficulty
  ) => {
    setCurrentQuestion(generateUnlimitedQuestion(nextPillar, nextDiff))
    setSelectedOption(null)
    setFeedbackState('idle')
    setPracticeTimer(59)
  }

  // 59s per-question timer for Unlimited Practice
  useEffect(() => {
    if (activeTab !== 'quiz' || feedbackState !== 'idle') return
    if (practiceTimer <= 0) {
      if (difficulty === 'complex') {
        setAutoSkipNotice('Time limit (59s) exceeded — auto-skipped to a new question in Complex Mode!')
        setPracticeStats((p) => ({ ...p, solved: p.solved + 1, streak: 0 }))
        loadNextQuestion(pillarFilter, difficulty)
        setTimeout(() => setAutoSkipNotice(null), 3500)
      }
      return
    }
    const t = setInterval(() => setPracticeTimer((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, feedbackState, practiceTimer, difficulty, pillarFilter])

  // Countdown timer for Mock Test (overall + 59s per question)
  useEffect(() => {
    if (mockPhase !== 'running') return
    if (secondsLeft <= 0) {
      setMockPhase('result')
      return
    }
    const t = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1))
      setMockQuestionTimer((q) => Math.max(0, q - 1))
    }, 1000)
    return () => clearInterval(t)
  }, [mockPhase, secondsLeft])

  // Auto-skip unanswered question in Complex Mode when 59s per-question timer hits 0
  useEffect(() => {
    if (mockPhase !== 'running' || difficulty !== 'complex') return
    if (mockQuestionTimer > 0) return
    const currentQ = mockQuestions[mockIndex]
    const alreadyAnswered = currentQ && mockAnswers[currentQ.id] !== undefined
    if (!alreadyAnswered) {
      if (mockIndex < mockQuestions.length - 1) {
        setMockIndex((i) => i + 1)
        setMockQuestionTimer(59)
      } else {
        setMockPhase('result')
      }
    }
  }, [mockPhase, difficulty, mockQuestionTimer, mockIndex, mockQuestions, mockAnswers])

  const startUnlimitedMockTest = () => {
    const qs = generateMockTest(pillarFilter, difficulty, mockCount)
    setMockQuestions(qs)
    setMockAnswers({})
    setMockIndex(0)
    setSecondsLeft(mockCount * 59)
    setMockQuestionTimer(59)
    setMockPhase('running')
  }

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const handleAnswerClick = (optionIdx: number) => {
    if (feedbackState !== 'idle') return
    setSelectedOption(optionIdx)

    if (optionIdx === currentQuestion.correctIndex) {
      setFeedbackState('correct')
      setPracticeStats((p) => ({
        solved: p.solved + 1,
        correct: p.correct + 1,
        streak: p.streak + 1,
      }))
      // Auto-advance to next question when correct!
      setTimeout(() => {
        loadNextQuestion(pillarFilter)
      }, 650)
    } else {
      setFeedbackState('incorrect')
      setPracticeStats((p) => ({
        solved: p.solved + 1,
        correct: p.correct,
        streak: 0,
      }))
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed.completedWeeks)) setCompletedWeeks(parsed.completedWeeks)
      }
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ completedWeeks }))
    } catch {
      // ignore
    }
  }, [completedWeeks])

  const filteredTopics = useMemo(
    () => (pillarFilter === 'all' ? APTITUDE_TOPICS : APTITUDE_TOPICS.filter((t) => t.pillar === pillarFilter)),
    [pillarFilter]
  )

  const toggleWeek = (week: number) => {
    setCompletedWeeks((prev) => (prev.includes(week) ? prev.filter((w) => w !== week) : [...prev, week]))
  }

  const handleExportRoadmap = () => {
    const lines = [
      '# AETHERCV AI — 6-Week Aptitude, Reasoning & Verbal Roadmap',
      '',
      ...APTITUDE_ROADMAP.map(
        (w) =>
          `## Week ${w.week}: ${w.title} (${w.pillarFocus})\n- **Topics:** ${w.topics.join(', ')}\n- **Daily Target:** ${w.dailyTarget}\n- **Milestone:** ${w.milestone}\n`
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'aethercv-aptitude-roadmap.md'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 pt-24 pb-16 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 sm:p-6 shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
                <Brain className="w-3.5 h-3.5" />
                <span>Placement &amp; Interview Preparation Suite</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Aptitude, Reasoning &amp; Verbal Prep
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Master Quantitative Aptitude, Logical Reasoning, and Verbal Ability with 10-second shortcut tricks, interactive practice drills, and a 6-week roadmap.
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportRoadmap}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_20px_rgba(77,72,230,0.35)]"
            >
              <Download className="w-3.5 h-3.5" /> Export 6-Week Roadmap (.md)
            </button>
          </div>

          {/* Pillar Filter Strip */}
          <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-blue-500/15">
            {[
              { id: 'all', label: 'All Pillars' },
              { id: 'quant', label: 'Quantitative Aptitude' },
              { id: 'reasoning', label: 'Logical Reasoning' },
              { id: 'verbal', label: 'Verbal Ability' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  const next = p.id as 'all' | AptitudePillarId
                  setPillarFilter(next)
                  loadNextQuestion(next)
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  pillarFilter === p.id
                    ? 'bg-blue-600/30 border-blue-400 text-white'
                    : 'bg-[#111D34] border-blue-500/20 text-slate-300 hover:border-blue-400/40'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'tricks', label: `Shortcut Tricks & Formulas (${filteredTopics.length})`, icon: Zap },
            { id: 'quiz', label: 'Unlimited Practice', icon: Play },
            { id: 'mock', label: 'Unlimited Mock Tests', icon: Timer },
            { id: 'roadmap', label: `6-Week Complete Roadmap (${completedWeeks.length}/${APTITUDE_ROADMAP.length})`, icon: Calendar },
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

        {/* TAB 1: SHORTCUT TRICKS & FORMULAS */}
        {activeTab === 'tricks' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTopics.map((topic) => (
              <div
                key={topic.id}
                className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                    {topic.pillar === 'quant' ? 'Quant' : topic.pillar === 'reasoning' ? 'Reasoning' : 'Verbal'} · {topic.examWeight} Weight
                  </span>
                </div>
                <h2 className="text-base font-bold text-white">{topic.title}</h2>
                <div className="p-2.5 rounded-xl bg-[#111D34] border border-blue-500/20 font-mono text-xs text-sky-300">
                  {topic.formula}
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5" /> Shortcut Trick
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{topic.shortcutTrick}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#111D34]/80 border border-blue-500/15 space-y-1 text-xs">
                  <div className="font-semibold text-white">Example: {topic.exampleProblem}</div>
                  <div className="text-sky-300">→ {topic.exampleSolution}</div>
                </div>
                <div className="text-[11px] text-amber-200/90">
                  <strong>Watch out:</strong> {topic.commonTrap}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: UNLIMITED INTERACTIVE PRACTICE & TEST */}
        {activeTab === 'quiz' && (
          <div className="space-y-4">
            {/* Live Session Stats Bar */}
            <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="px-3 py-1.5 rounded-xl bg-[#111D34] border border-blue-500/20 font-semibold text-white">
                  Attempted: <strong className="text-sky-300 font-mono">{practiceStats.solved}</strong>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-[#111D34] border border-blue-500/20 font-semibold text-white">
                  Accuracy:{' '}
                  <strong className="text-emerald-300 font-mono">
                    {practiceStats.solved > 0 ? Math.round((practiceStats.correct / practiceStats.solved) * 100) : 0}%
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-400/30 font-semibold text-indigo-300">
                  <Flame className="w-3.5 h-3.5" /> Streak: {practiceStats.streak}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPracticeStats({ solved: 0, correct: 0, streak: 0 })
                  loadNextQuestion(pillarFilter)
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#111D34] hover:bg-[#162440] text-slate-300 border border-blue-500/25"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Session
              </button>
            </div>

            {/* Active Question Card */}
            {autoSkipNotice && (
              <div className="rounded-xl px-4 py-2.5 bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-semibold">
                {autoSkipNotice}
              </div>
            )}
            <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 space-y-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  {currentQuestion.topic}
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-bold px-2.5 py-1 rounded-full border ${
                      practiceTimer <= 10
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                        : 'bg-[#111D34] text-sky-300 border-blue-500/25'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {practiceTimer > 0 ? `${practiceTimer}s` : 'Time Up (59s)'}
                  </span>
                  <span className="uppercase font-mono text-slate-400">
                    {difficulty} Mode
                  </span>
                </div>
              </div>

              <p className="text-base sm:text-lg font-bold text-white leading-relaxed">
                {currentQuestion.question}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, oIdx) => {
                  const isSelected = selectedOption === oIdx
                  const isCorrect = currentQuestion.correctIndex === oIdx

                  let cls = 'bg-[#111D34] border-blue-500/20 text-slate-200 hover:border-blue-400/50 hover:bg-[#162440]'
                  if (feedbackState !== 'idle') {
                    if (isCorrect) {
                      cls = 'bg-emerald-500/15 border-emerald-400 text-emerald-200 ring-1 ring-emerald-400/40'
                    } else if (isSelected && !isCorrect) {
                      cls = 'bg-amber-500/15 border-amber-400 text-amber-200'
                    } else {
                      cls = 'bg-[#111D34]/50 border-blue-500/10 text-slate-500'
                    }
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={feedbackState !== 'idle'}
                      onClick={() => handleAnswerClick(oIdx)}
                      className={`text-left px-4 py-3.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${cls}`}
                    >
                      <span className="font-mono mr-2 opacity-75">{String.fromCharCode(65 + oIdx)}.</span>
                      {opt}
                    </button>
                  )
                })}
              </div>

              {/* Correct Feedback (Auto-Advances) */}
              {feedbackState === 'correct' && (
                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs sm:text-sm font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Correct! Loading next question...</span>
                </div>
              )}

              {/* Incorrect Feedback: Show Correct Answer + Full Step-by-Step Explanation */}
              {feedbackState === 'incorrect' && (
                <div className="p-5 rounded-xl bg-[#111D34] border border-amber-400/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Incorrect — Here&apos;s the Correct Answer &amp; Explanation
                    </span>
                    <span className="text-xs font-bold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-400/30">
                      Correct Answer: {String.fromCharCode(65 + currentQuestion.correctIndex)}.{' '}
                      {currentQuestion.options[currentQuestion.correctIndex]}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    <strong className="text-sky-300">Why &amp; How:</strong> {currentQuestion.shortcutExplanation}
                  </p>
                  <button
                    type="button"
                    onClick={() => loadNextQuestion(pillarFilter)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_16px_rgba(77,72,230,0.35)]"
                  >
                    Next Question <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: UNLIMITED TIMED MOCK TESTS (Choose Mode First) */}
        {activeTab === 'mock' && (
          <div className="space-y-4">
            {mockPhase === 'setup' && (
              <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-white">Configure Your Unlimited Mock Test</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Choose your difficulty mode and test length first. Every mock test is freshly generated with unique questions.
                  </p>
                </div>

                {/* Step 1: Choose Difficulty Mode */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-sky-300">
                    1. Select Difficulty Mode
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {DIFFICULTY_META.map((d) => {
                      const active = difficulty === d.id
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setDifficulty(d.id)
                            loadNextQuestion(pillarFilter, d.id)
                          }}
                          className={`text-left p-4 rounded-xl border transition-all ${
                            active
                              ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent shadow-[0_0_18px_rgba(77,72,230,0.35)]'
                              : 'bg-[#111D34] border-blue-500/20 hover:border-blue-400/45 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-sm font-bold">{d.label}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/25">
                              {d.badge}
                            </span>
                          </div>
                          <p className={`text-[11px] leading-relaxed ${active ? 'text-white/90' : 'text-slate-400'}`}>
                            {d.description}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Step 2: Choose Question Count */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-sky-300">
                    2. Select Test Length
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    {[10, 20, 30].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setMockCount(cnt)}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                          mockCount === cnt
                            ? 'bg-blue-600/30 border-blue-400 text-white'
                            : 'bg-[#111D34] border-blue-500/20 text-slate-300 hover:border-blue-400/40'
                        }`}
                      >
                        {cnt} Questions
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startUnlimitedMockTest}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_22px_rgba(77,72,230,0.4)]"
                >
                  <Play className="w-4 h-4" /> Start {DIFFICULTY_META.find((d) => d.id === difficulty)?.label} Mock Test ({mockCount} Qs)
                </button>
              </div>
            )}

            {mockPhase === 'running' && mockQuestions[mockIndex] && (
              <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-500/15 pb-4">
                  <div className="flex items-center gap-2.5 text-xs">
                    <span className="font-mono font-bold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                      Question {mockIndex + 1} / {mockQuestions.length}
                    </span>
                    <span className="uppercase font-mono text-sky-300">{difficulty} Mode</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-1 rounded-xl border ${
                        mockQuestionTimer <= 10
                          ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                          : 'bg-[#111D34] border-blue-500/25 text-sky-300'
                      }`}
                      title="59s per-question limit"
                    >
                      <Timer className="w-3.5 h-3.5" /> Q: {mockQuestionTimer}s
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-1 rounded-xl bg-[#111D34] border border-blue-500/25 text-amber-300">
                      <Clock className="w-3.5 h-3.5" /> Total: {formatClock(secondsLeft)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMockPhase('result')}
                      className="px-4 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                    >
                      Submit Test
                    </button>
                  </div>
                </div>

                <p className="text-base sm:text-lg font-bold text-white">
                  {mockQuestions[mockIndex].question}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mockQuestions[mockIndex].options.map((opt, oIdx) => {
                    const chosen = mockAnswers[mockQuestions[mockIndex].id] === oIdx
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setMockAnswers((p) => ({ ...p, [mockQuestions[mockIndex].id]: oIdx }))
                        }
                        className={`text-left px-4 py-3.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                          chosen
                            ? 'bg-blue-600/30 border-blue-400 text-white'
                            : 'bg-[#111D34] border-blue-500/20 text-slate-200 hover:border-blue-400/45'
                        }`}
                      >
                        <span className="font-mono mr-2 opacity-75">{String.fromCharCode(65 + oIdx)}.</span>
                        {opt}
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={mockIndex === 0}
                    onClick={() => {
                      setMockIndex((i) => Math.max(0, i - 1))
                      setMockQuestionTimer(59)
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#111D34] text-slate-300 border border-blue-500/20 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  {mockIndex < mockQuestions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMockIndex((i) => i + 1)
                        setMockQuestionTimer(59)
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                    >
                      Next <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setMockPhase('result')}
                      className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
                    >
                      Finish &amp; View Results
                    </button>
                  )}
                </div>
              </div>
            )}

            {mockPhase === 'result' && (
              <div className="space-y-4">
                {(() => {
                  const correctCount = mockQuestions.filter(
                    (q) => mockAnswers[q.id] === q.correctIndex
                  ).length
                  const pct = Math.round((correctCount / Math.max(1, mockQuestions.length)) * 100)
                  return (
                    <div className="rounded-2xl bg-[#0C162B]/90 border border-emerald-400/35 p-6 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 uppercase">
                          <Award className="w-4 h-4" /> {difficulty} Mode Mock Test Completed
                        </div>
                        <div className="text-2xl sm:text-3xl font-extrabold text-white">
                          {correctCount} / {mockQuestions.length} Correct ({pct}%)
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={startUnlimitedMockTest}
                          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                        >
                          Generate New Mock Test
                        </button>
                        <button
                          type="button"
                          onClick={() => setMockPhase('setup')}
                          className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#111D34] text-slate-200 border border-blue-500/25"
                        >
                          Change Difficulty
                        </button>
                      </div>
                    </div>
                  )
                })()}

                {/* Detailed Review with Explanations */}
                <div className="space-y-3">
                  {mockQuestions.map((q, idx) => {
                    const userAns = mockAnswers[q.id]
                    const isRight = userAns === q.correctIndex
                    return (
                      <div
                        key={q.id}
                        className={`rounded-2xl p-5 border space-y-2 ${
                          isRight
                            ? 'bg-emerald-500/10 border-emerald-400/30'
                            : 'bg-[#0C162B]/90 border-amber-400/35'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-sky-300">Q{idx + 1} · {q.topic}</span>
                          <span className={`font-bold ${isRight ? 'text-emerald-300' : 'text-amber-300'}`}>
                            {isRight ? 'Correct' : userAns === undefined ? 'Unanswered' : 'Incorrect'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-white">{q.question}</p>
                        <div className="text-xs text-emerald-300 font-semibold">
                          Correct Answer: {String.fromCharCode(65 + q.correctIndex)}. {q.options[q.correctIndex]}
                        </div>
                        {!isRight && (
                          <p className="text-xs text-slate-200 pt-1">
                            <strong className="text-sky-300">Why &amp; How:</strong> {q.shortcutExplanation}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: 6-WEEK ROADMAP */}
        {activeTab === 'roadmap' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {APTITUDE_ROADMAP.map((item) => {
              const done = completedWeeks.includes(item.week)
              return (
                <div
                  key={item.week}
                  className={`rounded-2xl p-5 border flex flex-col justify-between space-y-3 transition-all ${
                    done
                      ? 'bg-emerald-500/10 border-emerald-400/35'
                      : 'bg-[#0C162B]/90 border-blue-500/20'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                        Week {item.week} · {item.pillarFocus}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleWeek(item.week)}
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          done ? 'text-emerald-300' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" /> {done ? 'Done' : 'Mark Done'}
                      </button>
                    </div>
                    <h3 className="text-sm font-bold text-white">{item.title}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {item.topics.map((t) => (
                        <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-[#111D34] text-sky-300 border border-blue-500/20">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-blue-500/15 space-y-1 text-[11px]">
                    <div className="text-slate-300">
                      <strong className="text-sky-300">Daily Target:</strong> {item.dailyTarget}
                    </div>
                    <div className="text-slate-300">
                      <strong className="text-emerald-300">Milestone:</strong> {item.milestone}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
