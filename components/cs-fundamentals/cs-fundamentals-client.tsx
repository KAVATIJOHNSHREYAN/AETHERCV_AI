'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  CS_CHEAT_SHEETS,
  CS_SUBJECT_META,
  CsQuestion,
  CsSubjectId,
  generateCsMockTest,
  pickRandomCsQuestion,
} from '@/lib/cs-fundamentals/data'
import { logMistakeToRevisionDeck } from '@/lib/revision-deck/store'
import {
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  ExternalLink,
  Flag,
  Flame,
  Lightbulb,
  Play,
  RotateCcw,
  Search,
  Timer,
  Zap,
} from 'lucide-react'

type CsDiff = 'easy' | 'intermediate' | 'hard' | 'complex'

const formatSteps = (text: string): string[] => {
  const parts = text
    .split(/(?:\.\s+|\;\s+|\s+→\s+|\s+->\s+|\n+)/)
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter((s) => s.length > 2)
  return parts.length > 0 ? parts : [text]
}

export default function CsFundamentalsClient() {
  const [activeTab, setActiveTab] = useState<'sheets' | 'practice' | 'mock'>('sheets')
  const [subjectFilter, setSubjectFilter] = useState<'all' | CsSubjectId>('all')
  const [difficulty, setDifficulty] = useState<CsDiff>('intermediate')
  const [search, setSearch] = useState('')

  // Practice State
  const [currentQ, setCurrentQ] = useState<CsQuestion>(() =>
    pickRandomCsQuestion('all', 'intermediate')
  )
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'incorrect'>('idle')
  const [stats, setStats] = useState({ solved: 0, correct: 0, streak: 0 })
  const [practiceTimer, setPracticeTimer] = useState(59)

  // Mock Test State
  const [mockPhase, setMockPhase] = useState<'setup' | 'running' | 'result'>('setup')
  const [mockCount, setMockCount] = useState(10)
  const [mockQs, setMockQs] = useState<CsQuestion[]>([])
  const [mockAnswers, setMockAnswers] = useState<Record<string, number>>({})
  const [mockFlagged, setMockFlagged] = useState<string[]>([])
  const [mockIdx, setMockIdx] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [qTimer, setQTimer] = useState(59)

  const filteredSheets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return CS_CHEAT_SHEETS.filter((s) => {
      const subOk = subjectFilter === 'all' || s.subject === subjectFilter
      const qOk =
        !q || `${s.title} ${s.keyRule} ${s.shortcutTrick}`.toLowerCase().includes(q)
      return subOk && qOk
    })
  }, [subjectFilter, search])

  const loadNextPractice = (sub = subjectFilter, diff = difficulty) => {
    setCurrentQ((prev) => pickRandomCsQuestion(sub, diff, prev.id))
    setSelectedOpt(null)
    setFeedback('idle')
    setPracticeTimer(59)
  }

  // Complex-mode-only 59s timer for Practice
  useEffect(() => {
    if (activeTab !== 'practice' || feedback !== 'idle' || difficulty !== 'complex') return
    if (practiceTimer <= 0) {
      logMistakeToRevisionDeck({
        source: 'CS Fundamentals',
        subject: currentQ.subject.toUpperCase(),
        topic: currentQ.topic,
        question: currentQ.question,
        correctAnswer: `${String.fromCharCode(65 + currentQ.correctIndex)}. ${currentQ.options[currentQ.correctIndex]}`,
        explanation: currentQ.explanation,
        reason: 'wrong',
      })
      setStats((p) => ({ ...p, solved: p.solved + 1, streak: 0 }))
      loadNextPractice()
      return
    }
    const t = setInterval(() => setPracticeTimer((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, feedback, difficulty, practiceTimer])

  // Complex-mode-only 59s timer for Mock Test
  useEffect(() => {
    if (mockPhase !== 'running' || difficulty !== 'complex') return
    if (secondsLeft <= 0) {
      setMockPhase('result')
      return
    }
    const t = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1))
      setQTimer((q) => Math.max(0, q - 1))
    }, 1000)
    return () => clearInterval(t)
  }, [mockPhase, difficulty, secondsLeft])

  // Complex-mode auto-advance (strictly one-way)
  useEffect(() => {
    if (mockPhase !== 'running' || difficulty !== 'complex') return
    if (qTimer > 0) return
    if (mockIdx < mockQs.length - 1) {
      setMockIdx((i) => i + 1)
      setQTimer(59)
    } else {
      setMockPhase('result')
    }
  }, [mockPhase, difficulty, qTimer, mockIdx, mockQs.length])

  const handlePracticeAnswer = (oIdx: number) => {
    if (feedback !== 'idle') return
    setSelectedOpt(oIdx)
    if (oIdx === currentQ.correctIndex) {
      setFeedback('correct')
      setStats((p) => ({ solved: p.solved + 1, correct: p.correct + 1, streak: p.streak + 1 }))
      setTimeout(() => loadNextPractice(), 650)
    } else {
      setFeedback('incorrect')
      setStats((p) => ({ solved: p.solved + 1, correct: p.correct, streak: 0 }))
      logMistakeToRevisionDeck({
        source: 'CS Fundamentals',
        subject: currentQ.subject.toUpperCase(),
        topic: currentQ.topic,
        question: currentQ.question,
        correctAnswer: `${String.fromCharCode(65 + currentQ.correctIndex)}. ${currentQ.options[currentQ.correctIndex]}`,
        explanation: currentQ.explanation,
        reason: 'wrong',
      })
    }
  }

  const startMock = () => {
    const qs = generateCsMockTest(subjectFilter, difficulty, mockCount)
    setMockQs(qs)
    setMockAnswers({})
    setMockFlagged([])
    setMockIdx(0)
    setSecondsLeft(mockCount * 59)
    setQTimer(59)
    setMockPhase('running')
  }

  const finishMock = () => {
    // Auto-log all wrong, unanswered, or flagged questions to Smart Error Log!
    mockQs.forEach((q) => {
      const userAns = mockAnswers[q.id]
      const isRight = userAns === q.correctIndex
      const isFlagged = mockFlagged.includes(q.id)
      if (!isRight || isFlagged) {
        logMistakeToRevisionDeck({
          source: 'CS Fundamentals',
          subject: q.subject.toUpperCase(),
          topic: q.topic,
          question: q.question,
          correctAnswer: `${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`,
          explanation: q.explanation,
          reason: isFlagged ? 'flagged' : 'wrong',
        })
      }
    })
    setMockPhase('result')
  }

  const exportCsReportPdf = async (openInTab: boolean) => {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const sanitize = (str: string) =>
      str
        .replace(/₹/g, 'Rs. ')
        .replace(/→/g, '->')
        .replace(/•|·/g, '|')
        .replace(/—|–/g, '-')
        .replace(/×/g, 'x')
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/[^\x20-\x7E\n]/g, '')

    const wrap = (raw: string, maxW: number, maxWords = 10): string[] => {
      const words = sanitize(raw).trim().split(/\s+/).filter(Boolean)
      const out: string[] = []
      for (let i = 0; i < words.length; i += maxWords) {
        const chunk = words.slice(i, i + maxWords).join(' ')
        out.push(...doc.splitTextToSize(chunk, maxW))
      }
      return out
    }

    const correctCount = mockQs.filter((q) => mockAnswers[q.id] === q.correctIndex).length
    const pct = Math.round((correctCount / Math.max(1, mockQs.length)) * 100)
    const grade = pct >= 90 ? 'A+' : pct >= 75 ? 'A' : pct >= 60 ? 'B' : pct >= 45 ? 'C' : 'Needs Focus'

    // Page 1: Report Card Cover
    doc.setFillColor(10, 15, 34)
    doc.rect(0, 0, 210, 52, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.text('AETHERCV AI - CORE CS REPORT CARD', 105, 26, { align: 'center' })
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(148, 163, 184)
    doc.text(
      `OS | DBMS | CN | OOPs | SQL  |  Mode: ${difficulty.toUpperCase()}  |  Score: ${correctCount}/${mockQs.length} (${pct}%)  |  Grade: ${grade}`,
      105,
      39,
      { align: 'center' }
    )

    // 1 Question per Page
    mockQs.forEach((q, idx) => {
      doc.addPage()
      const userAns = mockAnswers[q.id]
      const isRight = userAns === q.correctIndex
      const isFlagged = mockFlagged.includes(q.id)

      doc.setFillColor(15, 23, 42)
      doc.rect(0, 0, 210, 24, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.text(sanitize(`Q${idx + 1} OF ${mockQs.length}  |  ${q.subject.toUpperCase()} - ${q.topic}`), 14, 14.5)
      doc.setTextColor(isRight ? 52 : 252, isRight ? 211 : 165, isRight ? 153 : 165)
      doc.text(
        `${isRight ? 'CORRECT' : userAns === undefined ? 'UNANSWERED' : 'INCORRECT'}${isFlagged ? ' [FLAGGED]' : ''}`,
        196,
        14.5,
        { align: 'right' }
      )

      let cy = 34
      const qLines = wrap(`Q${idx + 1}. ${q.question}`, 168, 10)
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(77, 72, 230)
      doc.roundedRect(14, cy, 182, 12 + qLines.length * 5.5, 3, 3, 'FD')
      doc.setTextColor(15, 23, 42)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.2)
      doc.text(qLines, 21, cy + 8.5)
      cy += 18 + qLines.length * 5.5

      q.options.forEach((opt, oIdx) => {
        const isC = oIdx === q.correctIndex
        const isU = oIdx === userAns
        const oLines = wrap(
          `${String.fromCharCode(65 + oIdx)}. ${opt}${isC ? ' [CORRECT]' : isU ? ' [YOUR CHOICE]' : ''}`,
          168,
          10
        )
        const oh = 7 + oLines.length * 4.8
        doc.setFillColor(isC ? 236 : isU ? 254 : 255, isC ? 253 : isU ? 242 : 255, isC ? 245 : isU ? 242 : 255)
        doc.setDrawColor(isC ? 16 : isU ? 185 : 226, isC ? 185 : isU ? 28 : 232, isC ? 129 : isU ? 28 : 240)
        doc.roundedRect(14, cy, 182, oh, 2.5, 2.5, 'FD')
        doc.setTextColor(isC ? 4 : isU ? 153 : 71, isC ? 120 : isU ? 27 : 85, isC ? 87 : isU ? 27 : 105)
        doc.setFont('helvetica', isC || isU ? 'bold' : 'normal')
        doc.setFontSize(9.2)
        doc.text(oLines, 21, cy + 6)
        cy += oh + 3.5
      })

      cy += 5
      const steps = formatSteps(q.explanation)
      const wrappedSteps = steps.map((st, sIdx) => wrap(`Step ${sIdx + 1}: ${st}`, 166, 10))
      const totalLines = wrappedSteps.reduce((a, b) => a + b.length, 0)
      const sh = 15 + totalLines * 5.2 + wrappedSteps.length * 3.5
      doc.setFillColor(238, 242, 255)
      doc.setDrawColor(99, 102, 241)
      doc.roundedRect(14, cy, 182, sh, 3, 3, 'FD')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.setTextColor(49, 46, 129)
      doc.text('FACULTY STEP-BY-STEP EXPLANATION', 21, cy + 8)
      let sy = cy + 15
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.2)
      doc.setTextColor(15, 23, 42)
      wrappedSteps.forEach((lines) => {
        doc.text(lines, 22, sy)
        sy += lines.length * 5.2 + 3.5
      })
    })

    const totalPages = doc.getNumberOfPages()
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p)
      doc.setFontSize(8)
      doc.setTextColor(148, 163, 184)
      doc.text(`AETHERCV AI - Core CS Report Card  |  Page ${p} of ${totalPages}`, 14, 290)
    }

    if (openInTab) {
      window.open(URL.createObjectURL(doc.output('blob')), '_blank', 'noopener,noreferrer')
    } else {
      doc.save('aethercv-cs-fundamentals-report.pdf')
    }
  }

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 pt-24 pb-16 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
                <Cpu className="w-3.5 h-3.5" />
                <span>Technical Interview Core Subjects</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Core CS Fundamentals Prep
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Master OS, DBMS, Computer Networks, OOPs, and SQL with 10-second revision cheat sheets, unlimited practice, and Report Card mock tests.
              </p>
            </div>
          </div>

          {/* Subject Filter */}
          <div className="flex flex-wrap gap-2 pt-3 border-t border-blue-500/15">
            {CS_SUBJECT_META.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSubjectFilter(s.id)
                  loadNextPractice(s.id, difficulty)
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  subjectFilter === s.id
                    ? 'bg-blue-600/30 border-blue-400 text-white'
                    : 'bg-[#111D34] border-blue-500/20 text-slate-300 hover:border-blue-400/40'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'sheets', label: `10-Second Cheat Sheets (${filteredSheets.length})`, icon: Zap },
            { id: 'practice', label: 'Unlimited Practice', icon: Play },
            { id: 'mock', label: 'Unlimited Mock Tests', icon: Timer },
          ].map((t) => {
            const Icon = t.icon
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as any)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                    : 'bg-[#0C162B] text-slate-300 border-blue-500/20 hover:border-blue-400/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            )
          })}
        </div>

        {/* TAB 1: 10-SECOND CHEAT SHEETS */}
        {activeTab === 'sheets' && (
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search OS, DBMS, CN, OOPs, SQL cheat sheets..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0C162B] border border-blue-500/25 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSheets.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                      {item.subject.toUpperCase()} · {item.examWeight} Weight
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-white">{item.title}</h2>
                  <div className="p-2.5 rounded-xl bg-[#111D34] border border-blue-500/20 font-mono text-xs text-sky-300">
                    {item.keyRule}
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5" /> 10-Second Revision Trick
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">{item.shortcutTrick}</p>
                  </div>
                  <div className="text-[11px] text-amber-200/90">
                    <strong>Interview Trap:</strong> {item.commonTrap}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: UNLIMITED PRACTICE */}
        {activeTab === 'practice' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {(['easy', 'intermediate', 'hard', 'complex'] as CsDiff[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDifficulty(d)
                      loadNextPractice(subjectFilter, d)
                    }}
                    className={`px-3 py-1.5 rounded-xl font-semibold capitalize border ${
                      difficulty === d
                        ? 'bg-blue-600/35 border-blue-400 text-white'
                        : 'bg-[#111D34] border-blue-500/20 text-slate-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="px-3 py-1.5 rounded-xl bg-[#111D34] border border-blue-500/20 text-white">
                  Solved: <strong className="text-sky-300 font-mono">{stats.solved}</strong>
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 font-semibold">
                  <Flame className="w-3.5 h-3.5" /> {stats.streak}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStats({ solved: 0, correct: 0, streak: 0 })
                    loadNextPractice()
                  }}
                  className="p-2 rounded-xl bg-[#111D34] border border-blue-500/25 text-slate-300"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 space-y-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  {currentQ.subject.toUpperCase()} · {currentQ.topic}
                </span>
                {difficulty === 'complex' && (
                  <span className="inline-flex items-center gap-1 font-mono font-bold px-2.5 py-1 rounded-full bg-[#111D34] text-sky-300 border border-blue-500/25">
                    <Clock className="w-3.5 h-3.5" /> {practiceTimer}s
                  </span>
                )}
              </div>

              <p className="text-base sm:text-lg font-bold text-white">{currentQ.question}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQ.options.map((opt, oIdx) => {
                  const isSel = selectedOpt === oIdx
                  const isC = currentQ.correctIndex === oIdx
                  let cls = 'bg-[#111D34] border-blue-500/20 text-slate-200 hover:border-blue-400/50'
                  if (feedback !== 'idle') {
                    if (isC) cls = 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                    else if (isSel) cls = 'bg-amber-500/15 border-amber-400 text-amber-200'
                  }
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={feedback !== 'idle'}
                      onClick={() => handlePracticeAnswer(oIdx)}
                      className={`text-left px-4 py-3.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${cls}`}
                    >
                      <span className="font-mono mr-2 opacity-75">{String.fromCharCode(65 + oIdx)}.</span>
                      {opt}
                    </button>
                  )
                })}
              </div>

              {feedback === 'correct' && (
                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> Correct! Loading next question...
                </div>
              )}

              {feedback === 'incorrect' && (
                <div className="p-5 rounded-xl bg-[#111D34] border border-amber-400/40 space-y-3">
                  <div className="text-xs font-bold text-emerald-300">
                    Correct Answer: {String.fromCharCode(65 + currentQ.correctIndex)}. {currentQ.options[currentQ.correctIndex]}
                  </div>
                  <ol className="space-y-1.5 text-xs text-slate-200">
                    {formatSteps(currentQ.explanation).map((st, idx) => (
                      <li key={idx}>
                        <strong className="text-sky-300">Step {idx + 1}:</strong> {st}
                      </li>
                    ))}
                  </ol>
                  <div className="text-[11px] text-indigo-300">
                    Auto-saved to your Smart Error Log &amp; Flashcard Revision Deck!
                  </div>
                  <button
                    type="button"
                    onClick={() => loadNextPractice()}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                  >
                    Next Question <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: UNLIMITED MOCK TESTS (One-Way + Flag + Report Card PDF) */}
        {activeTab === 'mock' && (
          <div className="space-y-4">
            {mockPhase === 'setup' && (
              <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 space-y-5">
                <h2 className="text-lg font-bold text-white">Configure Core CS Mock Test</h2>
                <div className="flex flex-wrap gap-2">
                  {(['easy', 'intermediate', 'hard', 'complex'] as CsDiff[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold capitalize border ${
                        difficulty === d
                          ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                          : 'bg-[#111D34] text-slate-300 border-blue-500/20'
                      }`}
                    >
                      {d} Mode {d === 'complex' ? '(59s Timer)' : ''}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {[5, 10, 15].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setMockCount(cnt)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border ${
                        mockCount === cnt
                          ? 'bg-blue-600/30 border-blue-400 text-white'
                          : 'bg-[#111D34] text-slate-300 border-blue-500/20'
                      }`}
                    >
                      {cnt} Questions
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={startMock}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                >
                  <Play className="w-4 h-4" /> Start CS Mock Test ({mockCount} Qs)
                </button>
              </div>
            )}

            {mockPhase === 'running' && mockQs[mockIdx] && (
              <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-500/15 pb-3 text-xs">
                  <span className="font-mono font-bold text-indigo-300">
                    Question {mockIdx + 1} / {mockQs.length} · {mockQs[mockIdx].subject.toUpperCase()}
                  </span>
                  <div className="flex items-center gap-2">
                    {difficulty === 'complex' && (
                      <span className="inline-flex items-center gap-1 font-mono font-bold px-2.5 py-1 rounded-xl bg-[#111D34] text-sky-300 border border-blue-500/25">
                        <Timer className="w-3.5 h-3.5" /> {qTimer}s
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={finishMock}
                      className="px-4 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                    >
                      Submit Test
                    </button>
                  </div>
                </div>

                <p className="text-base sm:text-lg font-bold text-white">{mockQs[mockIdx].question}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mockQs[mockIdx].options.map((opt, oIdx) => {
                    const chosen = mockAnswers[mockQs[mockIdx].id] === oIdx
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setMockAnswers((p) => ({ ...p, [mockQs[mockIdx].id]: oIdx }))
                        }
                        className={`text-left px-4 py-3.5 rounded-xl text-xs sm:text-sm font-semibold border ${
                          chosen
                            ? 'bg-blue-600/30 border-blue-400 text-white'
                            : 'bg-[#111D34] border-blue-500/20 text-slate-200'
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
                    onClick={() =>
                      setMockFlagged((p) =>
                        p.includes(mockQs[mockIdx].id)
                          ? p.filter((x) => x !== mockQs[mockIdx].id)
                          : [...p, mockQs[mockIdx].id]
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border ${
                      mockFlagged.includes(mockQs[mockIdx].id)
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-[#111D34] border-blue-500/25 text-slate-300'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {mockFlagged.includes(mockQs[mockIdx].id) ? 'Flagged' : 'Flag Question'}
                  </button>
                  {mockIdx < mockQs.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMockIdx((i) => i + 1)
                        setQTimer(59)
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                    >
                      Next Question <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={finishMock}
                      className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white"
                    >
                      Finish &amp; View Report
                    </button>
                  )}
                </div>
              </div>
            )}

            {mockPhase === 'result' && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#0C162B]/90 border border-emerald-400/35 p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-emerald-300 uppercase flex items-center gap-1.5">
                      <Award className="w-4 h-4" /> Core CS Mock Test Completed
                    </div>
                    <div className="text-2xl font-extrabold text-white mt-1">
                      {mockQs.filter((q) => mockAnswers[q.id] === q.correctIndex).length} / {mockQs.length} Correct
                    </div>
                    <div className="text-xs text-indigo-300 mt-1">
                      Wrong &amp; flagged questions have been added to your Smart Error Log &amp; Flashcard Deck!
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => exportCsReportPdf(false)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Report PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportCsReportPdf(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#111D34] text-sky-300 border border-blue-500/30"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Open Report Directly
                    </button>
                    <button
                      type="button"
                      onClick={() => setMockPhase('setup')}
                      className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#111D34] text-slate-200 border border-blue-500/25"
                    >
                      New Test
                    </button>
                  </div>
                </div>

                {mockQs.map((q, idx) => {
                  const userAns = mockAnswers[q.id]
                  const isRight = userAns === q.correctIndex
                  const isFlagged = mockFlagged.includes(q.id)
                  return (
                    <div key={q.id} className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-sky-300">
                          Q{idx + 1} · {q.subject.toUpperCase()} ({q.topic})
                        </span>
                        <div className="flex items-center gap-2">
                          {isFlagged && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-200">
                              <Flag className="w-3 h-3" /> Flagged
                            </span>
                          )}
                          <span className={`font-bold ${isRight ? 'text-emerald-300' : 'text-amber-300'}`}>
                            {isRight ? 'Correct' : userAns === undefined ? 'Unanswered' : 'Incorrect'}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm font-semibold text-white">{q.question}</p>
                      <div className="inline-block px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-200 font-bold">
                        Correct Answer: {String.fromCharCode(65 + q.correctIndex)}. {q.options[q.correctIndex]}
                      </div>
                      {(!isRight || isFlagged) && (
                        <ol className="p-3.5 rounded-xl bg-[#111D34] border border-blue-500/20 space-y-1.5 text-xs text-slate-200">
                          {formatSteps(q.explanation).map((st, sIdx) => (
                            <li key={sIdx}>
                              <strong className="text-sky-300">Step {sIdx + 1}:</strong> {st}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
