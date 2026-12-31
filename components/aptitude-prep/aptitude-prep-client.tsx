'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  APTITUDE_DAILY_ROADMAP,
  APTITUDE_ROADMAP,
  APTITUDE_TOPICS,
  AptitudePillarId,
  AptitudeQuestion,
  PracticeMode,
  QuestionType,
} from '@/lib/aptitude-prep/data'
import {
  AptitudeDifficulty,
  DIFFICULTY_META,
  generateMockTest,
} from '@/lib/aptitude-prep/generator'
import {
  PRACTICE_DIFFICULTY_META,
  PRACTICE_MODE_META,
  PracticeDifficulty,
  QUESTION_TYPE_META,
  generatePracticeQuestion,
} from '@/lib/aptitude-prep/advanced-generator'
import { logMistakeToRevisionDeck } from '@/lib/revision-deck/store'
import {
  ArrowRight,
  Award,
  Bookmark,
  Brain,
  Calendar,
  CheckCircle2,
  Clock,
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

const STORAGE_KEY = 'aethercv_aptitude_prep_v1'

export default function AptitudePrepClient() {
  const [activeTab, setActiveTab] = useState<'tricks' | 'quiz' | 'mock' | 'roadmap'>('tricks')
  const [pillarFilter, setPillarFilter] = useState<'all' | AptitudePillarId>('all')
  const [difficulty, setDifficulty] = useState<AptitudeDifficulty>('intermediate')
  const [completedWeeks, setCompletedWeeks] = useState<number[]>([])
  const [completedDays, setCompletedDays] = useState<number[]>([])
  const [roadmapView, setRoadmapView] = useState<'weekly' | 'daily'>('daily')
  const [roadmapWeekFilter, setRoadmapWeekFilter] = useState<number | 'all'>('all')
  const [topicSearch, setTopicSearch] = useState<string>('')

  // Unlimited Practice Configuration (98 Topics × 7 Difficulties × 6 Modes × 8 Question Types)
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all')
  const [practiceDifficulty, setPracticeDifficulty] = useState<PracticeDifficulty>('medium')
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('topic-wise')
  const [questionType, setQuestionType] = useState<'all' | QuestionType>('all')
  const [weakTopicIds, setWeakTopicIds] = useState<string[]>([])
  const [revisionTopicIds, setRevisionTopicIds] = useState<string[]>([])

  // Interactive inputs for non-MCQ question types
  const [numericInput, setNumericInput] = useState<string>('')
  const [blankInput, setBlankInput] = useState<string>('')
  const [dragSelected, setDragSelected] = useState<string[]>([])
  const [matchSelections, setMatchSelections] = useState<Record<string, string>>({})

  // Unlimited Practice Quiz State
  const [currentQuestion, setCurrentQuestion] = useState<AptitudeQuestion>(() =>
    generatePracticeQuestion({
      pillar: 'all',
      topicId: 'all',
      difficulty: 'medium',
      practiceMode: 'topic-wise',
      questionType: 'all',
    })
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
  const [mockFlaggedIds, setMockFlaggedIds] = useState<string[]>([])
  const [mockIndex, setMockIndex] = useState<number>(0)
  const [secondsLeft, setSecondsLeft] = useState<number>(0)
  const [mockQuestionTimer, setMockQuestionTimer] = useState<number>(59)

  const loadNextQuestion = (
    nextPillar: 'all' | AptitudePillarId = pillarFilter,
    _legacyDiff?: AptitudeDifficulty,
    overrides?: {
      topicId?: string
      difficulty?: PracticeDifficulty
      practiceMode?: PracticeMode
      questionType?: 'all' | QuestionType
    }
  ) => {
    const resolvedTopic = overrides?.topicId ?? selectedTopicId
    const resolvedDiff = overrides?.difficulty ?? practiceDifficulty
    const resolvedMode = overrides?.practiceMode ?? practiceMode
    const resolvedType = overrides?.questionType ?? questionType

    setCurrentQuestion(
      generatePracticeQuestion({
        pillar: nextPillar,
        topicId: resolvedMode === 'mixed' ? 'all' : resolvedTopic,
        difficulty: resolvedDiff,
        practiceMode: resolvedMode,
        questionType: resolvedType,
        weakTopicIds,
        revisionTopicIds,
      })
    )
    setSelectedOption(null)
    setNumericInput('')
    setBlankInput('')
    setDragSelected([])
    setMatchSelections({})
    setFeedbackState('idle')
    setPracticeTimer(59)
  }

  const recordOutcome = (isCorrect: boolean) => {
    const tId = currentQuestion.topicId
    if (isCorrect) {
      setFeedbackState('correct')
      if (tId) {
        setRevisionTopicIds((prev) => (prev.includes(tId) ? prev : [...prev, tId]))
        setWeakTopicIds((prev) => prev.filter((id) => id !== tId))
      }
      setPracticeStats((p) => {
        const nextStreak = p.streak + 1
        // Adaptive AI Practice: auto-level up on 3-streak
        if (practiceMode === 'adaptive' && nextStreak > 0 && nextStreak % 3 === 0) {
          const order: PracticeDifficulty[] = ['beginner', 'easy', 'medium', 'hard', 'company', 'complex']
          const idx = order.indexOf(practiceDifficulty)
          if (idx >= 0 && idx < order.length - 1) {
            setPracticeDifficulty(order[idx + 1])
          }
        }
        return { solved: p.solved + 1, correct: p.correct + 1, streak: nextStreak }
      })
      setTimeout(() => {
        loadNextQuestion(pillarFilter)
      }, 650)
    } else {
      setFeedbackState('incorrect')
      logMistakeToRevisionDeck({
        source: 'Aptitude',
        subject: currentQuestion.pillar.toUpperCase(),
        topic: currentQuestion.topic,
        question: currentQuestion.question,
        correctAnswer:
          currentQuestion.questionType === 'numerical'
            ? String(currentQuestion.numericAnswer)
            : currentQuestion.questionType === 'fill-blanks'
            ? String(currentQuestion.blankAnswer)
            : `${String.fromCharCode(65 + currentQuestion.correctIndex)}. ${currentQuestion.options[currentQuestion.correctIndex] || ''}`,
        explanation: currentQuestion.shortcutExplanation,
        reason: 'wrong',
      })
      if (tId) {
        setWeakTopicIds((prev) => (prev.includes(tId) ? prev : [...prev, tId]))
        setRevisionTopicIds((prev) => (prev.includes(tId) ? prev : [...prev, tId]))
      }
      if (practiceMode === 'adaptive') {
        const order: PracticeDifficulty[] = ['beginner', 'easy', 'medium', 'hard', 'company', 'complex']
        const idx = order.indexOf(practiceDifficulty)
        if (idx > 0) setPracticeDifficulty(order[idx - 1])
      }
      setPracticeStats((p) => ({ solved: p.solved + 1, correct: p.correct, streak: 0 }))
    }
  }

  const handleSubmitNonMcq = () => {
    if (feedbackState !== 'idle') return
    const qType = currentQuestion.questionType
    if (qType === 'numerical') {
      const parsed = Number(numericInput.trim())
      const expected = currentQuestion.numericAnswer ?? 0
      const isCorrect = !Number.isNaN(parsed) && Math.abs(parsed - expected) < 0.05
      recordOutcome(isCorrect)
    } else if (qType === 'fill-blanks') {
      const expected = (currentQuestion.blankAnswer || '').trim().toLowerCase()
      const isCorrect = blankInput.trim().toLowerCase() === expected
      recordOutcome(isCorrect)
    } else if (qType === 'drag-drop') {
      const expected = currentQuestion.dragAnswerOrder || []
      const isCorrect =
        dragSelected.length === expected.length &&
        dragSelected.every((item, idx) => item === expected[idx])
      recordOutcome(isCorrect)
    } else if (qType === 'match-following') {
      const expectedMap = currentQuestion.matchAnswerMap || {}
      const keys = Object.keys(expectedMap)
      const isCorrect =
        keys.length > 0 && keys.every((k) => matchSelections[k] === expectedMap[k])
      recordOutcome(isCorrect)
    }
  }

  // 59s per-question timer ONLY for Complex Mode in Unlimited Practice
  useEffect(() => {
    if (activeTab !== 'quiz' || feedbackState !== 'idle' || practiceDifficulty !== 'complex') return
    if (practiceTimer <= 0) {
      setAutoSkipNotice('Time limit (59s) exceeded — auto-skipped to a new question in Complex Mode!')
      setPracticeStats((p) => ({ ...p, solved: p.solved + 1, streak: 0 }))
      loadNextQuestion(pillarFilter)
      setTimeout(() => setAutoSkipNotice(null), 3500)
      return
    }
    const t = setInterval(() => setPracticeTimer((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, feedbackState, practiceTimer, practiceDifficulty, pillarFilter])

  // Countdown timer ONLY for Complex Mode in Mock Test (overall + 59s per question)
  useEffect(() => {
    if (mockPhase !== 'running' || difficulty !== 'complex') return
    if (secondsLeft <= 0) {
      setMockPhase('result')
      return
    }
    const t = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1))
      setMockQuestionTimer((q) => Math.max(0, q - 1))
    }, 1000)
    return () => clearInterval(t)
  }, [mockPhase, difficulty, secondsLeft])

  // Auto-advance in Complex Mode when 59s per-question timer hits 0 (strictly one-way, no going back)
  useEffect(() => {
    if (mockPhase !== 'running' || difficulty !== 'complex') return
    if (mockQuestionTimer > 0) return
    if (mockIndex < mockQuestions.length - 1) {
      setMockIndex((i) => i + 1)
      setMockQuestionTimer(59)
    } else {
      setMockPhase('result')
    }
  }, [mockPhase, difficulty, mockQuestionTimer, mockIndex, mockQuestions.length])

  const toggleFlagMockQuestion = (qId: string) => {
    setMockFlaggedIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    )
  }

  const startUnlimitedMockTest = () => {
    const qs = generateMockTest(pillarFilter, difficulty, mockCount)
    setMockQuestions(qs)
    setMockAnswers({})
    setMockFlaggedIds([])
    setMockIndex(0)
    setSecondsLeft(mockCount * 59)
    setMockQuestionTimer(59)
    setMockPhase('running')
  }

  const formatExplanationSteps = (text: string): string[] => {
    const rawParts = text
      .split(/(?:\.\s+|\;\s+|\s+→\s+|\s+->\s+|\n+)/)
      .map((s) => s.trim().replace(/\.$/, ''))
      .filter((s) => s.length > 2)
    return rawParts.length > 0 ? rawParts : [text]
  }

  const handleExportMockReportPdf = async (openInTab: boolean) => {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

    // Strict ASCII sanitizer so jsPDF Helvetica NEVER switches to wide UTF-16 spacing
    const sanitize = (str: string) =>
      str
        .replace(/₹/g, 'Rs. ')
        .replace(/→/g, '->')
        .replace(/←/g, '<-')
        .replace(/•/g, '|')
        .replace(/—|–/g, '-')
        .replace(/·/g, '|')
        .replace(/×/g, 'x')
        .replace(/÷/g, '/')
        .replace(/±/g, '+/-')
        .replace(/≤/g, '<=')
        .replace(/≥/g, '>=')
        .replace(/≠/g, '!=')
        .replace(/√/g, 'sqrt')
        .replace(/π/g, 'pi')
        .replace(/°/g, ' deg')
        .replace(/²/g, '^2')
        .replace(/³/g, '^3')
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/[^\x20-\x7E\n]/g, '')

    // Wrap text cleanly: max ~10 words per line AND constrained to maxWidth mm
    const wrapFacultyText = (raw: string, maxWidthMm: number, maxWordsPerLine = 10): string[] => {
      const clean = sanitize(raw)
      const paragraphs = clean.split('\n')
      const out: string[] = []
      paragraphs.forEach((para) => {
        const words = para.trim().split(/\s+/).filter(Boolean)
        if (words.length === 0) return
        for (let i = 0; i < words.length; i += maxWordsPerLine) {
          const chunk = words.slice(i, i + maxWordsPerLine).join(' ')
          const fitted: string[] = doc.splitTextToSize(chunk, maxWidthMm)
          out.push(...fitted)
        }
      })
      return out
    }

    const correctCount = mockQuestions.filter((q) => mockAnswers[q.id] === q.correctIndex).length
    const unansweredCount = mockQuestions.filter((q) => mockAnswers[q.id] === undefined).length
    const wrongCount = mockQuestions.length - correctCount - unansweredCount
    const pct = Math.round((correctCount / Math.max(1, mockQuestions.length)) * 100)
    const grade = pct >= 90 ? 'A+' : pct >= 75 ? 'A' : pct >= 60 ? 'B' : pct >= 45 ? 'C' : 'Needs Focus'
    const focusTopics = Array.from(
      new Set(
        mockQuestions
          .filter((q) => mockAnswers[q.id] !== q.correctIndex || mockFlaggedIds.includes(q.id))
          .map((q) => q.topic)
      )
    )

    // =========================================================
    // PAGE 1: OFFICIAL REPORT CARD COVER & PERFORMANCE SUMMARY
    // =========================================================
    doc.setFillColor(10, 15, 34)
    doc.rect(0, 0, 210, 56, 'F')
    doc.setFillColor(77, 72, 230)
    doc.rect(0, 56, 210, 2.5, 'F')

    doc.setTextColor(199, 210, 254)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.text('AETHERCV AI  |  PLACEMENT & APTITUDE ASSESSMENT', 105, 16, { align: 'center' })

    doc.setTextColor(255, 255, 255)
    doc.setFontSize(20)
    doc.text('OFFICIAL MOCK TEST REPORT CARD', 105, 30, { align: 'center' })

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(148, 163, 184)
    doc.text(
      `Difficulty Mode: ${difficulty.toUpperCase()}  |  Total Questions: ${mockQuestions.length}  |  Date: ${new Date().toLocaleDateString()}`,
      105,
      43,
      { align: 'center' }
    )

    // Score & Grade Hero Card
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(77, 72, 230)
    doc.setLineWidth(0.7)
    doc.roundedRect(16, 70, 178, 42, 5, 5, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(100, 116, 139)
    doc.text('OVERALL ACCURACY', 46, 84, { align: 'center' })
    doc.setFontSize(26)
    doc.setTextColor(15, 23, 42)
    doc.text(`${pct}%`, 46, 100, { align: 'center' })

    doc.setFontSize(9.5)
    doc.setTextColor(100, 116, 139)
    doc.text('SCORE', 105, 84, { align: 'center' })
    doc.setFontSize(24)
    doc.setTextColor(37, 99, 235)
    doc.text(`${correctCount} / ${mockQuestions.length}`, 105, 100, { align: 'center' })

    doc.setFontSize(9.5)
    doc.setTextColor(100, 116, 139)
    doc.text('GRADE', 164, 84, { align: 'center' })
    doc.setFontSize(grade.length > 3 ? 14.5 : 24)
    doc.setTextColor(pct >= 60 ? 5 : 153, pct >= 60 ? 150 : 27, pct >= 60 ? 105 : 27)
    doc.text(grade, 164, 100, { align: 'center' })

    // 4-Stat Breakdown Row
    const stats = [
      { label: 'CORRECT', val: `${correctCount}`, rgb: [5, 150, 105] as [number, number, number] },
      { label: 'INCORRECT', val: `${wrongCount}`, rgb: [153, 27, 27] as [number, number, number] },
      { label: 'UNANSWERED', val: `${unansweredCount}`, rgb: [180, 83, 9] as [number, number, number] },
      { label: 'FLAGGED DOUBTS', val: `${mockFlaggedIds.length}`, rgb: [77, 72, 230] as [number, number, number] },
    ]
    stats.forEach((st, i) => {
      const sx = 16 + i * 46
      doc.setFillColor(255, 255, 255)
      doc.setDrawColor(203, 213, 225)
      doc.setLineWidth(0.4)
      doc.roundedRect(sx, 122, 41, 26, 3, 3, 'FD')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text(st.label, sx + 20.5, 131, { align: 'center' })
      doc.setFontSize(15)
      doc.setTextColor(st.rgb[0], st.rgb[1], st.rgb[2])
      doc.text(st.val, sx + 20.5, 142, { align: 'center' })
    })

    // Focus Topics Box on Page 1
    doc.setFillColor(254, 242, 242)
    doc.setDrawColor(153, 27, 27)
    doc.setLineWidth(0.5)
    const focusText =
      focusTopics.length > 0
        ? focusTopics.join('  |  ')
        : 'Excellent! No weak topics detected in this mock test.'
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    const focusLines = wrapFacultyText(focusText, 162, 10)
    const focusH = Math.max(30, 18 + focusLines.length * 5.2)
    doc.roundedRect(16, 160, 178, focusH, 4, 4, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(127, 29, 29)
    doc.text('PRIORITY TOPICS TO REVISE (WRONG / UNANSWERED / FLAGGED)', 24, 170)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.2)
    doc.setTextColor(30, 41, 59)
    doc.text(focusLines, 24, 179)

    // Report Guide Note
    doc.setFillColor(238, 242, 255)
    doc.setDrawColor(165, 180, 252)
    doc.roundedRect(16, 160 + focusH + 10, 178, 28, 4, 4, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(49, 46, 129)
    doc.text('HOW TO USE THIS REPORT CARD', 24, 160 + focusH + 20)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.8)
    doc.setTextColor(51, 65, 85)
    doc.text(
      'Each question gets its own dedicated page with mistake diagnosis, line-by-line steps & exam shortcut.',
      24,
      160 + focusH + 29
    )

    // =========================================================
    // PAGES 2 .. N+1: ONE DEDICATED SPACIOUS PAGE PER QUESTION
    // =========================================================
    mockQuestions.forEach((q, idx) => {
      doc.addPage()

      const userAns = mockAnswers[q.id]
      const isRight = userAns === q.correctIndex
      const isFlagged = mockFlaggedIds.includes(q.id)
      const statusLabel = isRight ? 'CORRECT' : userAns === undefined ? 'UNANSWERED / TIMED OUT' : 'INCORRECT'

      const matchedTopic = APTITUDE_TOPICS.find(
        (t) =>
          q.topic.toLowerCase().includes(t.title.toLowerCase()) ||
          t.title.toLowerCase().includes(q.topic.toLowerCase().split('(')[0].trim())
      )

      // Top Question Banner
      doc.setFillColor(15, 23, 42)
      doc.rect(0, 0, 210, 24, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(255, 255, 255)
      doc.text(
        sanitize(`QUESTION ${idx + 1} OF ${mockQuestions.length}  |  ${q.topic}`),
        14,
        14.5
      )
      doc.setFontSize(9.5)
      doc.setTextColor(isRight ? 52 : 252, isRight ? 211 : 165, isRight ? 153 : 165)
      doc.text(`${statusLabel}${isFlagged ? '  [FLAGGED]' : ''}`, 196, 14.5, { align: 'right' })

      let cy = 34
      const x = 14
      const boxW = 182
      const textMaxW = boxW - 14

      // 1. Question Box
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.5)
      const qLines = wrapFacultyText(`Q${idx + 1}. ${q.question}`, textMaxW, 10)
      const qBoxH = 12 + qLines.length * 5.6
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(77, 72, 230)
      doc.setLineWidth(0.5)
      doc.roundedRect(x, cy, boxW, qBoxH, 3, 3, 'FD')
      doc.setTextColor(15, 23, 42)
      doc.text(qLines, x + 7, cy + 8.5)
      cy += qBoxH + 7

      // 2. All 4 Options with Highlighted Correct & Student Choice
      q.options.forEach((opt, oIdx) => {
        const isCorrectOpt = oIdx === q.correctIndex
        const isUserOpt = oIdx === userAns
        const label = `${String.fromCharCode(65 + oIdx)}. ${opt}${
          isCorrectOpt ? '   [CORRECT ANSWER]' : isUserOpt ? '   [YOUR CHOICE]' : ''
        }`
        doc.setFont('helvetica', isCorrectOpt || isUserOpt ? 'bold' : 'normal')
        doc.setFontSize(9.2)
        const optLines = wrapFacultyText(label, textMaxW, 10)
        const optH = 7 + optLines.length * 4.8

        if (isCorrectOpt) {
          doc.setFillColor(236, 253, 245)
          doc.setDrawColor(16, 185, 129)
          doc.setTextColor(4, 120, 87)
        } else if (isUserOpt && !isCorrectOpt) {
          doc.setFillColor(254, 242, 242)
          doc.setDrawColor(185, 28, 28)
          doc.setTextColor(153, 27, 27)
        } else {
          doc.setFillColor(255, 255, 255)
          doc.setDrawColor(226, 232, 240)
          doc.setTextColor(71, 85, 105)
        }
        doc.setLineWidth(0.4)
        doc.roundedRect(x, cy, boxW, optH, 2.5, 2.5, 'FD')
        doc.text(optLines, x + 7, cy + 6)
        cy += optH + 3.5
      })

      cy += 4

      // 3. Mistake Diagnosis Card (when wrong, unanswered, or flagged)
      if (!isRight || isFlagged) {
        const mistakeMsg =
          userAns === undefined
            ? 'You ran out of time or skipped this question. Practicing the 10-second shortcut below will save 30+ seconds here.'
            : !isRight
            ? `You selected Option ${String.fromCharCode(65 + userAns)}, whereas the correct answer is Option ${String.fromCharCode(65 + q.correctIndex)}. ${
                matchedTopic
                  ? `Common Mistake / Trap: ${matchedTopic.commonTrap}`
                  : 'Re-check the formula setup and unit/sign conversions carefully.'
              }`
            : `You got this right, but flagged it as a doubt! Review the step-by-step faculty breakdown below to lock in 100% confidence.`

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9)
        const mLines = wrapFacultyText(mistakeMsg, textMaxW, 10)
        const mBoxH = 14 + mLines.length * 5
        doc.setFillColor(254, 242, 242)
        doc.setDrawColor(153, 27, 27)
        doc.setLineWidth(0.5)
        doc.roundedRect(x, cy, boxW, mBoxH, 3, 3, 'FD')
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(9)
        doc.setTextColor(127, 29, 29)
        doc.text(
          isFlagged && isRight ? 'FLAGGED DOUBT CHECK' : 'WHERE THE MISTAKE HAPPENED',
          x + 7,
          cy + 7.5
        )
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(30, 41, 59)
        doc.text(mLines, x + 7, cy + 13.5)
        cy += mBoxH + 7
      }

      // 4. Step-by-Step Faculty Solution (Each Step on Its Own Line with Clear Gaps!)
      const steps = formatExplanationSteps(q.shortcutExplanation)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.2)
      const wrappedSteps = steps.map((st, sIdx) =>
        wrapFacultyText(`Step ${sIdx + 1}: ${st}`, textMaxW - 2, 10)
      )
      const totalStepLines = wrappedSteps.reduce((acc, arr) => acc + arr.length, 0)
      const stepsBoxH = 15 + totalStepLines * 5.2 + wrappedSteps.length * 3.5

      doc.setFillColor(238, 242, 255)
      doc.setDrawColor(99, 102, 241)
      doc.setLineWidth(0.5)
      doc.roundedRect(x, cy, boxW, stepsBoxH, 3, 3, 'FD')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.setTextColor(49, 46, 129)
      doc.text('FACULTY STEP-BY-STEP SOLUTION', x + 7, cy + 8)

      let stepY = cy + 15
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.2)
      doc.setTextColor(15, 23, 42)
      wrappedSteps.forEach((lines) => {
        doc.text(lines, x + 8, stepY)
        stepY += lines.length * 5.2 + 3.5 // generous gap between steps!
      })
      cy += stepsBoxH + 7

      // 5. 10-Second Exam Shortcut & Formula Box
      const shortcutText = matchedTopic
        ? `Formula: ${matchedTopic.formula}\nShortcut Trick: ${matchedTopic.shortcutTrick}`
        : `Shortcut Answer: Option ${String.fromCharCode(65 + q.correctIndex)} (${q.options[q.correctIndex]})`
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.8)
      const scLines = wrapFacultyText(shortcutText, textMaxW, 10)
      const scBoxH = 14 + scLines.length * 4.8
      if (cy + scBoxH < 282) {
        doc.setFillColor(236, 253, 245)
        doc.setDrawColor(16, 185, 129)
        doc.setLineWidth(0.5)
        doc.roundedRect(x, cy, boxW, scBoxH, 3, 3, 'FD')
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(9)
        doc.setTextColor(4, 120, 87)
        doc.text('10-SECOND EXAM SHORTCUT & FORMULA', x + 7, cy + 7.5)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(15, 23, 42)
        doc.text(scLines, x + 7, cy + 13.5)
      }
    })

    appendCreatorBackPage(doc)

    const totalPages = doc.getNumberOfPages()
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(148, 163, 184)
      doc.text(`AETHERCV AI - Official Mock Test Report Card  |  Page ${p} of ${totalPages}`, 14, 290)
    }

    if (openInTab) {
      const blobUrl = URL.createObjectURL(doc.output('blob'))
      window.open(blobUrl, '_blank', 'noopener,noreferrer')
    } else {
      doc.save('aethercv-mock-test-report-card.pdf')
    }
  }

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const handleAnswerClick = (optionIdx: number) => {
    if (feedbackState !== 'idle') return
    setSelectedOption(optionIdx)
    recordOutcome(optionIdx === currentQuestion.correctIndex)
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

  const appendCreatorBackPage = (doc: any) => {
    doc.addPage()

    // Soft pearl-slate editorial canvas
    doc.setFillColor(246, 248, 252)
    doc.rect(0, 0, 210, 297, 'F')

    // Subtle decorative corner ribbons (top-right & bottom-left)
    doc.setFillColor(226, 232, 240)
    doc.triangle(0, 297, 55, 297, 0, 245, 'F')
    doc.setFillColor(238, 242, 255)
    doc.triangle(210, 297, 150, 297, 210, 240, 'F')

    // Full-bleed Obsidian-Navy Designer Hero
    doc.setFillColor(10, 15, 34)
    doc.rect(0, 0, 210, 92, 'F')

    // Layered geometric designer accents inside hero
    doc.setFillColor(30, 27, 75)
    doc.triangle(0, 0, 78, 0, 0, 92, 'F')
    doc.setFillColor(127, 29, 29)
    doc.triangle(210, 0, 148, 0, 210, 92, 'F')
    doc.setFillColor(15, 23, 42)
    doc.circle(182, 22, 26, 'F')

    // Dual luxury accent divider (Crimson-Indigo + Gold hairline)
    doc.setFillColor(79, 70, 229)
    doc.rect(0, 92, 140, 2.8, 'F')
    doc.setFillColor(153, 27, 27)
    doc.rect(140, 92, 70, 2.8, 'F')
    doc.setFillColor(212, 175, 55)
    doc.rect(0, 94.8, 210, 0.7, 'F')

    // Concentric Monogram Emblem (KJS)
    doc.setDrawColor(212, 175, 55)
    doc.setLineWidth(0.5)
    doc.circle(105, 31, 17.5, 'S')
    doc.setDrawColor(129, 140, 248)
    doc.setLineWidth(0.9)
    doc.circle(105, 31, 15, 'S')
    doc.setFillColor(37, 99, 235)
    doc.circle(105, 31, 13, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13.5)
    doc.text('KJS', 105, 33, { align: 'center' })

    // Creator Name & Role
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(21)
    doc.setTextColor(255, 255, 255)
    doc.text('KAVATI JOHN SHREYAN', 105, 61, { align: 'center' })

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(203, 213, 225)
    doc.text('Creator & Developer  |  AETHERCV AI Placement & Career Suite', 105, 70, { align: 'center' })

    // Pill tag inside hero
    doc.setFillColor(30, 41, 59)
    doc.setDrawColor(99, 102, 241)
    doc.setLineWidth(0.4)
    doc.roundedRect(68, 76, 74, 8, 4, 4, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(199, 210, 254)
    doc.text('OFFICIAL PORTFOLIO & LINKS', 105, 81.3, { align: 'center' })

    // Section Title
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(15, 23, 42)
    doc.text('CONNECT & EXPLORE', 105, 112, { align: 'center' })
    doc.setDrawColor(212, 175, 55)
    doc.setLineWidth(0.8)
    doc.line(86, 115.5, 124, 115.5)

    // 2x2 Designer Bento Grid Cards
    const cards = [
      {
        badge: 'WEB',
        accent: [67, 56, 202] as [number, number, number],
        tint: [238, 242, 255] as [number, number, number],
        label: 'PORTFOLIO (LAPTOP FORMAT)',
        value: 'kavatijohnshreyan-github-io.vercel.app',
        url: 'https://kavatijohnshreyan-github-io.vercel.app/',
      },
      {
        badge: 'GH',
        accent: [15, 23, 42] as [number, number, number],
        tint: [241, 245, 249] as [number, number, number],
        label: 'GITHUB PROFILE',
        value: 'github.com/KAVATIJOHNSHREYAN',
        url: 'https://github.com/KAVATIJOHNSHREYAN',
      },
      {
        badge: 'in',
        accent: [3, 105, 161] as [number, number, number],
        tint: [224, 242, 254] as [number, number, number],
        label: 'LINKEDIN PROFILE',
        value: 'linkedin.com/in/kavati-john-shreyan-956a35366',
        url: 'https://www.linkedin.com/in/kavati-john-shreyan-956a35366/',
      },
      {
        badge: '@',
        accent: [136, 19, 55] as [number, number, number],
        tint: [255, 241, 242] as [number, number, number],
        label: 'GMAIL CONTACT',
        value: 'johnshreyan83@gmail.com',
        url: 'mailto:johnshreyan83@gmail.com',
      },
    ]

    const gridStartX = 16
    const gridStartY = 126
    const colGap = 8
    const rowGap = 9
    const cardW = 85
    const cardH = 44

    cards.forEach((c, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const cx = gridStartX + col * (cardW + colGap)
      const cy = gridStartY + row * (cardH + rowGap)

      // Subtle soft shadow
      doc.setFillColor(226, 232, 240)
      doc.roundedRect(cx + 1.2, cy + 1.4, cardW, cardH, 4, 4, 'F')

      // White card surface
      doc.setFillColor(255, 255, 255)
      doc.setDrawColor(203, 213, 225)
      doc.setLineWidth(0.4)
      doc.roundedRect(cx, cy, cardW, cardH, 4, 4, 'FD')

      // Top colored accent bar
      doc.setFillColor(c.accent[0], c.accent[1], c.accent[2])
      doc.roundedRect(cx, cy, cardW, 3.2, 2, 2, 'F')

      // Tinted badge pill
      doc.setFillColor(c.tint[0], c.tint[1], c.tint[2])
      doc.circle(cx + 13, cy + 16, 6.8, 'F')
      doc.setFillColor(c.accent[0], c.accent[1], c.accent[2])
      doc.circle(cx + 13, cy + 16, 5.4, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(c.badge.length > 2 ? 6.8 : 9)
      doc.text(c.badge, cx + 13, cy + 17.3, { align: 'center' })

      // Micro label
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.4)
      doc.setTextColor(100, 116, 139)
      doc.text(c.label, cx + 23, cy + 17)

      // Clickable URL (wrapped cleanly if long)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.2)
      doc.setTextColor(c.accent[0], c.accent[1], c.accent[2])
      const linkLines: string[] = doc.splitTextToSize(c.value, cardW - 12)
      doc.textWithLink(linkLines[0], cx + 6, cy + 31.5, { url: c.url })
      if (linkLines[1]) {
        doc.textWithLink(linkLines[1], cx + 6, cy + 36.5, { url: c.url })
      }
    })

    // Luxury Dark Editorial Footer Banner
    doc.setFillColor(15, 23, 42)
    doc.roundedRect(16, 236, 178, 34, 5, 5, 'F')
    doc.setFillColor(212, 175, 55)
    doc.roundedRect(16, 236, 178, 1.5, 1, 1, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(255, 255, 255)
    doc.text('AETHERCV AI  -  Built for Campus & Tech Placements', 105, 249, { align: 'center' })
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(148, 163, 184)
    doc.text('Explore my portfolio, follow on GitHub, and connect on LinkedIn for updates.', 105, 258, { align: 'center' })
  }

  const handleExportFlowchartPdf = async () => {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const sanitize = (str: string) =>
      str
        .replace(/→/g, '->')
        .replace(/•/g, '|')
        .replace(/—/g, '-')
        .replace(/·/g, '|')

    // Header Banner
    doc.setFillColor(15, 23, 42)
    doc.rect(0, 0, 210, 26, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.text('AETHERCV AI - 6-Week Aptitude, Reasoning & Verbal Flowchart', 14, 12)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(148, 163, 184)
    doc.text('All 98 Topics | Quantitative Aptitude | Logical Reasoning | Verbal Ability', 14, 19)

    let y = 33
    const boxW = 182
    const textMaxW = boxW - 14
    const x = 14
    const pageBottom = 282

    APTITUDE_ROADMAP.forEach((w, idx) => {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.2)
      const topicLines: string[] = doc.splitTextToSize(
        sanitize(`Topics: ${w.topics.join(' | ')}`),
        textMaxW
      )
      const targetLines: string[] = doc.splitTextToSize(
        sanitize(`Daily Target: ${w.dailyTarget}`),
        textMaxW
      )
      const milestoneLines: string[] = doc.splitTextToSize(
        sanitize(`Milestone: ${w.milestone}`),
        textMaxW
      )

      const lineH = 4.2
      const boxH =
        11 + // title row
        topicLines.length * lineH +
        3 +
        targetLines.length * lineH +
        2 +
        milestoneLines.length * lineH +
        5

      // Auto page break if box won't fit on current page
      if (y + boxH > pageBottom) {
        doc.addPage()
        y = 16
      }

      // Flowchart Node Box
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(77, 72, 230)
      doc.setLineWidth(0.6)
      doc.roundedRect(x, y, boxW, boxH, 3, 3, 'FD')

      // Left Accent Strip
      doc.setFillColor(77, 72, 230)
      doc.roundedRect(x, y, 4, boxH, 1.5, 1.5, 'F')

      // Week Header
      let cursorY = y + 7.5
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.setTextColor(30, 41, 59)
      doc.text(sanitize(`WEEK ${w.week}: ${w.title} (${w.pillarFocus})`), x + 8, cursorY)

      // Topics (dynamically spaced)
      cursorY += 5.5
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.2)
      doc.setTextColor(51, 65, 85)
      doc.text(topicLines, x + 8, cursorY)
      cursorY += topicLines.length * lineH + 2.5

      // Daily Target
      doc.setTextColor(37, 99, 235)
      doc.text(targetLines, x + 8, cursorY)
      cursorY += targetLines.length * lineH + 1.8

      // Milestone
      doc.setTextColor(5, 150, 105)
      doc.text(milestoneLines, x + 8, cursorY)

      // Downward Connector Arrow to next week (only if space remains on page)
      if (idx < APTITUDE_ROADMAP.length - 1 && y + boxH + 10 < pageBottom) {
        const arrowX = x + boxW / 2
        doc.setDrawColor(77, 72, 230)
        doc.setLineWidth(0.7)
        doc.line(arrowX, y + boxH, arrowX, y + boxH + 5.5)
        doc.setFillColor(77, 72, 230)
        doc.triangle(arrowX - 2, y + boxH + 4, arrowX + 2, y + boxH + 4, arrowX, y + boxH + 7, 'F')
      }

      y += boxH + 8
    })

    appendCreatorBackPage(doc)
    doc.save('aethercv-aptitude-flowchart.pdf')
  }

  const handleExportFlowchartWord = () => {
    const nodesHtml = APTITUDE_ROADMAP.map(
      (w, idx) => `
      <div style="border:2px solid #4D48E6; border-left:8px solid #4D48E6; border-radius:10px; padding:14px 18px; background:#F8FAFC; margin:0 auto; max-width:680px;">
        <div style="font-size:12px; font-weight:bold; color:#4D48E6; text-transform:uppercase; margin-bottom:4px;">
          Week ${w.week} · ${w.pillarFocus}
        </div>
        <div style="font-size:16px; font-weight:bold; color:#0F172A; margin-bottom:6px;">
          ${w.title}
        </div>
        <div style="font-size:12px; color:#334155; margin-bottom:6px;">
          <strong>Topics:</strong> ${w.topics.join(' → ')}
        </div>
        <div style="font-size:12px; color:#1D4ED8; margin-bottom:3px;">
          <strong>Daily Target:</strong> ${w.dailyTarget}
        </div>
        <div style="font-size:12px; color:#047857;">
          <strong>Milestone:</strong> ${w.milestone}
        </div>
      </div>
      ${
        idx < APTITUDE_ROADMAP.length - 1
          ? `<div style="text-align:center; font-size:20px; font-weight:bold; color:#4D48E6; line-height:1.4; margin:4px 0;">⬇</div>`
          : ''
      }
    `
    ).join('')

    const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>AETHERCV AI Aptitude Flowchart</title></head>
<body style="font-family:Calibri,Arial,sans-serif; padding:24px; color:#0F172A;">
  <h1 style="text-align:center; color:#1E293B; margin-bottom:4px;">AETHERCV AI — 6-Week Aptitude, Reasoning &amp; Verbal Flowchart</h1>
  <p style="text-align:center; color:#64748B; font-size:13px; margin-bottom:24px;">Step-by-step placement preparation flowchart</p>
  ${nodesHtml}
</body>
</html>`

    const blob = new Blob([wordHtml], { type: 'application/msword;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'aethercv-aptitude-flowchart.doc'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportDailyRoadmapPdf = async () => {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const sanitize = (str: string) =>
      str
        .replace(/→/g, '->')
        .replace(/•/g, '|')
        .replace(/—/g, '-')
        .replace(/·/g, '|')
        .replace(/⌊/g, 'floor(')
        .replace(/⌋/g, ')')
        .replace(/×/g, 'x')
        .replace(/÷/g, '/')
        .replace(/±/g, '+/-')
        .replace(/≤/g, '<=')
        .replace(/≥/g, '>=')
        .replace(/≠/g, '!=')
        .replace(/√/g, 'sqrt')
        .replace(/π/g, 'pi')
        .replace(/°/g, ' deg')

    const drawCoverBanner = () => {
      doc.setFillColor(15, 23, 42)
      doc.rect(0, 0, 210, 30, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(15)
      doc.text('AETHERCV AI - 42-Day Per-Day Aptitude Roadmap', 14, 13)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9.5)
      doc.setTextColor(148, 163, 184)
      doc.text('Complete 98-Topic Daily Study Plan | Quant | Logical Reasoning | Verbal Ability', 14, 21)
    }

    drawCoverBanner()

    let y = 38
    let currentWeek = 0
    const x = 14
    const boxW = 182
    const textMaxW = boxW - 14
    const pageBottom = 278

    APTITUDE_DAILY_ROADMAP.forEach((dayItem, idx) => {
      // Week Banner whenever week changes
      if (dayItem.week !== currentWeek) {
        currentWeek = dayItem.week
        if (y + 22 > pageBottom) {
          doc.addPage()
          y = 18
        }
        doc.setFillColor(77, 72, 230)
        doc.roundedRect(x, y, boxW, 10, 2, 2, 'F')
        doc.setTextColor(255, 255, 255)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10)
        doc.text(
          sanitize(`WEEK ${dayItem.week} - ${dayItem.pillarFocus}`),
          x + 5,
          y + 6.6
        )
        y += 14
      }

      // Find matching shortcut tip for the first topic of the day (if available)
      const matchedTopic = APTITUDE_TOPICS.find((t) =>
        dayItem.topics.some((dt) => dt.toLowerCase() === t.title.toLowerCase())
      )

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.8)
      const topicsText = sanitize(`Topics: ${dayItem.topics.join(' | ')}`)
      const taskText = sanitize(`Daily Task: ${dayItem.task}`)
      const tipText = matchedTopic
        ? sanitize(`Key Formula / Trick: ${matchedTopic.formula}  --  ${matchedTopic.shortcutTrick}`)
        : ''

      const topicLines: string[] = doc.splitTextToSize(topicsText, textMaxW)
      const taskLines: string[] = doc.splitTextToSize(taskText, textMaxW)
      const tipLines: string[] = tipText ? doc.splitTextToSize(tipText, textMaxW) : []

      const lineH = 4.5
      const boxH =
        11 +
        topicLines.length * lineH +
        3 +
        taskLines.length * lineH +
        (tipLines.length > 0 ? 3 + tipLines.length * lineH : 0) +
        6

      if (y + boxH > pageBottom) {
        doc.addPage()
        y = 18
      }

      // Spacious Day Card
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(77, 72, 230)
      doc.setLineWidth(0.5)
      doc.roundedRect(x, y, boxW, boxH, 3, 3, 'FD')

      // Left Accent Bar
      doc.setFillColor(37, 99, 235)
      doc.roundedRect(x, y, 3.5, boxH, 1.5, 1.5, 'F')

      // Day Header + Printable Checkbox
      let cursorY = y + 7.5
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(15, 23, 42)
      doc.text(`DAY ${dayItem.day} (Week ${dayItem.week})`, x + 8, cursorY)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(100, 116, 139)
      doc.text('[  ] Completed', x + boxW - 28, cursorY)

      // Topics
      cursorY += 5.5
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.8)
      doc.setTextColor(37, 99, 235)
      doc.text(topicLines, x + 8, cursorY)
      cursorY += topicLines.length * lineH + 2.5

      // Task
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.8)
      doc.setTextColor(51, 65, 85)
      doc.text(taskLines, x + 8, cursorY)
      cursorY += taskLines.length * lineH + 2.5

      // Optional Formula / Trick highlight
      if (tipLines.length > 0) {
        doc.setFont('helvetica', 'italic')
        doc.setFontSize(8.2)
        doc.setTextColor(5, 150, 105)
        doc.text(tipLines, x + 8, cursorY)
      }

      // Connector arrow to next day if still on same page
      if (idx < APTITUDE_DAILY_ROADMAP.length - 1 && y + boxH + 10 < pageBottom) {
        const arrowX = x + boxW / 2
        doc.setDrawColor(148, 163, 184)
        doc.setLineWidth(0.5)
        doc.line(arrowX, y + boxH, arrowX, y + boxH + 5)
        doc.setFillColor(148, 163, 184)
        doc.triangle(arrowX - 1.6, y + boxH + 3.8, arrowX + 1.6, y + boxH + 3.8, arrowX, y + boxH + 6.2, 'F')
      }

      y += boxH + 8
    })

    appendCreatorBackPage(doc)

    // Add page numbers on all pages
    const totalPages = doc.getNumberOfPages()
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(148, 163, 184)
      doc.text(`AETHERCV AI - 42-Day Aptitude Roadmap  |  Page ${p} of ${totalPages}`, 14, 290)
    }

    doc.save('aethercv-42-day-aptitude-roadmap.pdf')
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

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportDailyRoadmapPdf}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_20px_rgba(77,72,230,0.35)]"
              >
                <Download className="w-3.5 h-3.5" /> 42-Day Roadmap PDF
              </button>
            </div>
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

        {/* TAB 1: SHORTCUT TRICKS & FORMULAS (All 98 Topics) */}
        {activeTab === 'tricks' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={topicSearch}
                  onChange={(e) => setTopicSearch(e.target.value)}
                  placeholder="Search all 98 topics (e.g. Boats, Syllogisms, Tenses, Vedic)..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-300">
                <span className="px-2.5 py-1 rounded-lg bg-[#111D34] border border-blue-500/20">
                  Quant: {APTITUDE_TOPICS.filter((t) => t.pillar === 'quant').length}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#111D34] border border-blue-500/20">
                  Reasoning: {APTITUDE_TOPICS.filter((t) => t.pillar === 'reasoning').length}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#111D34] border border-blue-500/20">
                  Verbal: {APTITUDE_TOPICS.filter((t) => t.pillar === 'verbal').length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTopics
                .filter((t) =>
                  !topicSearch.trim()
                    ? true
                    : `${t.title} ${t.formula} ${t.shortcutTrick}`
                        .toLowerCase()
                        .includes(topicSearch.trim().toLowerCase())
                )
                .map((topic) => (
                  <div
                    key={topic.id}
                    className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono uppercase font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                          {topic.pillar === 'quant' ? 'Quant' : topic.pillar === 'reasoning' ? 'Reasoning' : 'Verbal'} · {topic.examWeight} Weight
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTopicId(topic.id)
                            setPracticeMode('topic-wise')
                            setActiveTab('quiz')
                            loadNextQuestion(topic.pillar, undefined, {
                              topicId: topic.id,
                              practiceMode: 'topic-wise',
                            })
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white hover:opacity-95"
                        >
                          Practice <ArrowRight className="w-3 h-3" />
                        </button>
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
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* TAB 2: UNLIMITED INTERACTIVE PRACTICE & TEST */}
        {activeTab === 'quiz' && (
          <div className="space-y-4">
            {/* Full Practice Configurator: Difficulty, Mode, Topic & Question Type */}
            <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-4">
              {/* Row 1: Practice Mode Pills */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Practice Mode
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRACTICE_MODE_META.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setPracticeMode(m.id)
                        loadNextQuestion(pillarFilter, undefined, { practiceMode: m.id })
                      }}
                      title={m.description}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        practiceMode === m.id
                          ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                          : 'bg-[#111D34] text-slate-300 border-blue-500/20 hover:border-blue-400/40'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 2: Difficulty Level Pills */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Difficulty / Exam Level
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRACTICE_DIFFICULTY_META.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setPracticeDifficulty(d.id)
                        loadNextQuestion(pillarFilter, undefined, { difficulty: d.id })
                      }}
                      title={d.description}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        practiceDifficulty === d.id
                          ? 'bg-blue-600/35 border-blue-400 text-white'
                          : 'bg-[#111D34] text-slate-300 border-blue-500/20 hover:border-blue-400/40'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 3: Topic Dropdown (98 Topics) + Question Type Selector */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                    Select Topic ({filteredTopics.length} Topics)
                  </label>
                  <select
                    value={selectedTopicId}
                    onChange={(e) => {
                      const nextId = e.target.value
                      setSelectedTopicId(nextId)
                      loadNextQuestion(pillarFilter, undefined, { topicId: nextId })
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white focus:outline-none focus:border-blue-400"
                  >
                    <option value="all">All Topics ({filteredTopics.length} in current pillar)</option>
                    {filteredTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        [{t.pillar.toUpperCase()}] {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                    Question Type (8 Interactive Formats)
                  </label>
                  <select
                    value={questionType}
                    onChange={(e) => {
                      const nextType = e.target.value as 'all' | QuestionType
                      setQuestionType(nextType)
                      loadNextQuestion(pillarFilter, undefined, { questionType: nextType })
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white focus:outline-none focus:border-blue-400"
                  >
                    {QUESTION_TYPE_META.map((qt) => (
                      <option key={qt.id} value={qt.id}>
                        {qt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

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
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                    {currentQuestion.topic}
                  </span>
                  <span className="font-mono uppercase text-[10px] font-bold px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30">
                    {currentQuestion.questionType || 'mcq'}
                  </span>
                  {currentQuestion.companyTag && (
                    <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      {currentQuestion.companyTag}
                    </span>
                  )}
                  {currentQuestion.pyqYear && (
                    <span className="font-mono text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
                      {currentQuestion.pyqYear}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {practiceDifficulty === 'complex' && (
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
                  )}
                  <span className="uppercase font-mono text-slate-400">
                    {practiceDifficulty}
                  </span>
                </div>
              </div>

              {currentQuestion.casePassage && (
                <div className="p-4 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {currentQuestion.casePassage}
                </div>
              )}

              {currentQuestion.codeSnippet && (
                <pre className="p-4 rounded-xl bg-[#070E1C] border border-blue-500/30 text-xs font-mono text-sky-300 overflow-x-auto">
                  <code>{currentQuestion.codeSnippet}</code>
                </pre>
              )}

              <p className="text-base sm:text-lg font-bold text-white leading-relaxed whitespace-pre-line">
                {currentQuestion.question}
              </p>

              {/* INTERACTIVE RENDERER BY QUESTION TYPE */}
              {currentQuestion.questionType === 'numerical' ? (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="number"
                    step="any"
                    disabled={feedbackState !== 'idle'}
                    value={numericInput}
                    onChange={(e) => setNumericInput(e.target.value)}
                    placeholder="Enter numeric answer..."
                    className="px-4 py-3 rounded-xl bg-[#111D34] border border-blue-500/30 text-sm text-white font-mono w-64 focus:outline-none focus:border-blue-400"
                  />
                  <button
                    type="button"
                    disabled={feedbackState !== 'idle' || !numericInput.trim()}
                    onClick={handleSubmitNonMcq}
                    className="px-5 py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white disabled:opacity-40"
                  >
                    Check Answer
                  </button>
                </div>
              ) : currentQuestion.questionType === 'fill-blanks' ? (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    disabled={feedbackState !== 'idle'}
                    value={blankInput}
                    onChange={(e) => setBlankInput(e.target.value)}
                    placeholder="Type exact missing word/value..."
                    className="px-4 py-3 rounded-xl bg-[#111D34] border border-blue-500/30 text-sm text-white w-72 focus:outline-none focus:border-blue-400"
                  />
                  <button
                    type="button"
                    disabled={feedbackState !== 'idle' || !blankInput.trim()}
                    onClick={handleSubmitNonMcq}
                    className="px-5 py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white disabled:opacity-40"
                  >
                    Check Answer
                  </button>
                </div>
              ) : currentQuestion.questionType === 'drag-drop' ? (
                <div className="space-y-3">
                  <div className="text-xs text-slate-400">
                    Click items below in the exact correct order (click again to remove):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(currentQuestion.dragItems || []).map((item) => {
                      const orderIdx = dragSelected.indexOf(item)
                      const picked = orderIdx !== -1
                      return (
                        <button
                          key={item}
                          type="button"
                          disabled={feedbackState !== 'idle'}
                          onClick={() =>
                            setDragSelected((prev) =>
                              picked ? prev.filter((x) => x !== item) : [...prev, item]
                            )
                          }
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                            picked
                              ? 'bg-blue-600/30 border-blue-400 text-white'
                              : 'bg-[#111D34] border-blue-500/20 text-slate-200 hover:border-blue-400/50'
                          }`}
                        >
                          {picked && <span className="font-mono mr-1.5 text-sky-300">#{orderIdx + 1}</span>}
                          {item}
                        </button>
                      )
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={
                      feedbackState !== 'idle' ||
                      dragSelected.length !== (currentQuestion.dragItems?.length || 0)
                    }
                    onClick={handleSubmitNonMcq}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white disabled:opacity-40"
                  >
                    Submit Order
                  </button>
                </div>
              ) : currentQuestion.questionType === 'match-following' ? (
                <div className="space-y-3">
                  {(currentQuestion.matchLeft || []).map((leftItem) => (
                    <div
                      key={leftItem}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-[#111D34] border border-blue-500/20"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-white">{leftItem}</span>
                      <select
                        disabled={feedbackState !== 'idle'}
                        value={matchSelections[leftItem] || ''}
                        onChange={(e) =>
                          setMatchSelections((prev) => ({ ...prev, [leftItem]: e.target.value }))
                        }
                        className="px-3 py-2 rounded-lg bg-[#0C162B] border border-blue-500/30 text-xs text-sky-300"
                      >
                        <option value="">Select matching pair...</option>
                        {(currentQuestion.matchRight || []).map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                  <button
                    type="button"
                    disabled={
                      feedbackState !== 'idle' ||
                      Object.keys(matchSelections).length < (currentQuestion.matchLeft?.length || 0)
                    }
                    onClick={handleSubmitNonMcq}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white disabled:opacity-40"
                  >
                    Submit Matches
                  </button>
                </div>
              ) : (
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
              )}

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
                      Correct Answer:{' '}
                      {currentQuestion.questionType === 'numerical'
                        ? currentQuestion.numericAnswer
                        : currentQuestion.questionType === 'fill-blanks'
                        ? currentQuestion.blankAnswer
                        : currentQuestion.questionType === 'drag-drop'
                        ? (currentQuestion.dragAnswerOrder || []).join(' → ')
                        : currentQuestion.questionType === 'match-following'
                        ? Object.entries(currentQuestion.matchAnswerMap || {})
                            .map(([k, v]) => `${k} = ${v}`)
                            .join(' | ')
                        : `${String.fromCharCode(65 + currentQuestion.correctIndex)}. ${currentQuestion.options[currentQuestion.correctIndex]}`}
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
                    {difficulty === 'complex' && (
                      <>
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-1 rounded-xl border ${
                            mockQuestionTimer <= 10
                              ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                              : 'bg-[#111D34] border-blue-500/25 text-sky-300'
                          }`}
                          title="59s per-question limit (Complex Mode)"
                        >
                          <Timer className="w-3.5 h-3.5" /> Q: {mockQuestionTimer}s
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-1 rounded-xl bg-[#111D34] border border-blue-500/25 text-amber-300">
                          <Clock className="w-3.5 h-3.5" /> Total: {formatClock(secondsLeft)}
                        </span>
                      </>
                    )}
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

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => toggleFlagMockQuestion(mockQuestions[mockIndex].id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      mockFlaggedIds.includes(mockQuestions[mockIndex].id)
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-[#111D34] text-slate-300 border-blue-500/25 hover:border-blue-400'
                    }`}
                    title="Flag this question if you have a doubt — detailed explanation will be highlighted in your final report"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {mockFlaggedIds.includes(mockQuestions[mockIndex].id)
                      ? 'Flagged for Doubt'
                      : 'Flag / Bookmark Question'}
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
                      Next Question <ArrowRight className="w-3.5 h-3.5" />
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
                  const focusTopics = Array.from(
                    new Set(
                      mockQuestions
                        .filter((q) => mockAnswers[q.id] !== q.correctIndex || mockFlaggedIds.includes(q.id))
                        .map((q) => q.topic)
                    )
                  )
                  return (
                    <div className="space-y-3">
                      <div className="rounded-2xl bg-[#0C162B]/90 border border-emerald-400/35 p-6 flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 uppercase">
                            <Award className="w-4 h-4" /> {difficulty} Mode Mock Test Completed
                          </div>
                          <div className="text-2xl sm:text-3xl font-extrabold text-white">
                            {correctCount} / {mockQuestions.length} Correct ({pct}%)
                          </div>
                          <div className="text-xs text-slate-400">
                            Flagged for Doubt: <strong className="text-sky-300">{mockFlaggedIds.length}</strong>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleExportMockReportPdf(false)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                          >
                            <Download className="w-3.5 h-3.5" /> Download Report PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportMockReportPdf(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#111D34] text-sky-300 border border-blue-500/30 hover:border-blue-400"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> Open Report Directly
                          </button>
                          <button
                            type="button"
                            onClick={startUnlimitedMockTest}
                            className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#111D34] text-slate-200 border border-blue-500/25"
                          >
                            New Mock Test
                          </button>
                          <button
                            type="button"
                            onClick={() => setMockPhase('setup')}
                            className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#111D34] text-slate-200 border border-blue-500/25"
                          >
                            Change Mode
                          </button>
                        </div>
                      </div>

                      {focusTopics.length > 0 && (
                        <div className="rounded-2xl bg-[#0C162B]/90 border border-amber-400/35 p-4 space-y-2">
                          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                            Topics to Focus On (Wrong / Unanswered / Flagged)
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {focusTopics.map((t) => (
                              <span
                                key={t}
                                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#111D34] text-sky-300 border border-blue-500/25"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}

                {/* Detailed Review with Highlighted Correct Answers & Deep Explanations for Wrong + Flagged */}
                <div className="space-y-3">
                  {mockQuestions.map((q, idx) => {
                    const userAns = mockAnswers[q.id]
                    const isRight = userAns === q.correctIndex
                    const isFlagged = mockFlaggedIds.includes(q.id)
                    return (
                      <div
                        key={q.id}
                        className={`rounded-2xl p-5 border space-y-2.5 ${
                          isRight
                            ? 'bg-emerald-500/10 border-emerald-400/30'
                            : 'bg-[#0C162B]/90 border-amber-400/35'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-sky-300">Q{idx + 1} · {q.topic}</span>
                            {isFlagged && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40">
                                <Flag className="w-3 h-3" /> Flagged for Doubt
                              </span>
                            )}
                          </div>
                          <span className={`font-bold ${isRight ? 'text-emerald-300' : 'text-amber-300'}`}>
                            {isRight ? 'Correct' : userAns === undefined ? 'Unanswered / Timed Out' : 'Incorrect'}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-white">{q.question}</p>
                        <div className="text-xs text-slate-300">
                          <strong>Your Answer:</strong>{' '}
                          {userAns === undefined
                            ? 'Not Attempted'
                            : `${String.fromCharCode(65 + userAns)}. ${q.options[userAns]}`}
                        </div>
                        <div className="inline-block px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-200 font-bold">
                          Highlighted Correct Answer: {String.fromCharCode(65 + q.correctIndex)}. {q.options[q.correctIndex]}
                        </div>
                        {(!isRight || isFlagged) && (
                          <div className="p-4 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-slate-200 leading-relaxed space-y-2.5">
                            <div className="font-bold text-sky-300">
                              {isFlagged
                                ? 'Flagged Question — Faculty Step-by-Step Explanation:'
                                : 'Faculty Step-by-Step Explanation:'}
                            </div>
                            <ol className="space-y-2">
                              {formatExplanationSteps(q.shortcutExplanation).map((step, sIdx) => (
                                <li key={sIdx} className="flex items-start gap-2">
                                  <span className="font-mono font-bold text-sky-300 shrink-0">
                                    Step {sIdx + 1}:
                                  </span>
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: 6-WEEK & 42-DAY PER-DAY ROADMAP */}
        {activeTab === 'roadmap' && (
          <div className="space-y-4">
            {/* View Switcher: 42-Day Per-Day Plan vs 6-Week Overview */}
            <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRoadmapView('daily')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                    roadmapView === 'daily'
                      ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                      : 'bg-[#111D34] text-slate-300 border-blue-500/20 hover:border-blue-400/40'
                  }`}
                >
                  Per-Day Roadmap (42 Days · {completedDays.length}/42)
                </button>
                <button
                  type="button"
                  onClick={() => setRoadmapView('weekly')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                    roadmapView === 'weekly'
                      ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                      : 'bg-[#111D34] text-slate-300 border-blue-500/20 hover:border-blue-400/40'
                  }`}
                >
                  6-Week Overview ({completedWeeks.length}/{APTITUDE_ROADMAP.length})
                </button>
                <button
                  type="button"
                  onClick={handleExportDailyRoadmapPdf}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_16px_rgba(77,72,230,0.35)]"
                >
                  <Download className="w-3.5 h-3.5" /> Download 42-Day PDF
                </button>
              </div>

              {roadmapView === 'daily' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 1, 2, 3, 4, 5, 6] as const).map((wk) => (
                    <button
                      key={String(wk)}
                      type="button"
                      onClick={() => setRoadmapWeekFilter(wk)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                        roadmapWeekFilter === wk
                          ? 'bg-blue-600/35 border-blue-400 text-white'
                          : 'bg-[#111D34] text-slate-300 border-blue-500/20'
                      }`}
                    >
                      {wk === 'all' ? 'All 42 Days' : `Week ${wk}`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {roadmapView === 'daily' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {APTITUDE_DAILY_ROADMAP.filter((d) =>
                  roadmapWeekFilter === 'all' ? true : d.week === roadmapWeekFilter
                ).map((item) => {
                  const done = completedDays.includes(item.day)
                  return (
                    <div
                      key={item.day}
                      className={`rounded-2xl p-4 border flex flex-col justify-between space-y-3 transition-all ${
                        done
                          ? 'bg-emerald-500/10 border-emerald-400/35'
                          : 'bg-[#0C162B]/90 border-blue-500/20'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                            Day {item.day} · Week {item.week}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCompletedDays((prev) =>
                                prev.includes(item.day)
                                  ? prev.filter((d) => d !== item.day)
                                  : [...prev, item.day]
                              )
                            }
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              done ? 'text-emerald-300' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" /> {done ? 'Done' : 'Mark Done'}
                          </button>
                        </div>
                        <div className="text-[11px] font-semibold text-sky-300">{item.pillarFocus}</div>
                        <div className="flex flex-wrap gap-1.5">
                          {item.topics.map((t) => (
                            <span
                              key={t}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-[#111D34] text-white border border-blue-500/20"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-300 pt-2 border-t border-blue-500/15 leading-relaxed">
                        {item.task}
                      </p>
                    </div>
                  )
                })}
              </div>
            ) : (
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
        )}
      </div>
    </div>
  )
}
