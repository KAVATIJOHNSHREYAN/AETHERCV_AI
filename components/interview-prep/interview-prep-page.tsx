'use client'

import React, { useState, useEffect } from 'react'
import {
  InterviewInput,
  InterviewQuestion,
  OverallInterviewResult
} from '@/types/interview-prep'
import {
  generateMockInterviewQuestions,
  compileOverallInterviewResult
} from '@/lib/interview-prep/interview-engine'
import { saveInterviewSession } from '@/lib/interview-prep/storage'
import { LiveTrendsBanner } from './live-trends-banner'
import { InterviewSetupForm } from './interview-setup-form'
import { MockInterviewRoom } from './mock-interview-room'
import { InterviewEvaluationView } from './interview-evaluation-view'
import { InterviewExportModal } from './interview-export-modal'
import { InterviewHistoryModal } from './interview-history-modal'
import { LiveAIInterviewer } from './live-ai-interviewer'
import {
  Sparkles,
  Bot,
  History,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  Award,
  BookOpen,
  Globe,
  ExternalLink,
  RefreshCw
} from 'lucide-react'
import type { ExternalStudyResource } from '@/app/api/interview-prep/web-resources/route'

const DEFAULT_INPUT: InterviewInput = {
  inputSource: 'manual',
  resumeText: '',
  resumeFileName: '',
  jobDescription: '',
  company: 'Google',
  jobRole: 'Software Engineer',
  country: 'United States',
  experienceLevel: 'senior',
  difficulty: 'company_level',
  interviewType: 'complete',
  customFocusAreas: ['Distributed Systems', 'Low Latency APIs', 'System Design']
}

export function InterviewPrepPage() {
  const [mode, setMode] = useState<'setup' | 'interview' | 'evaluation'>('setup')
  const [input, setInput] = useState<InterviewInput>(DEFAULT_INPUT)
  const [questions, setQuestions] = useState<InterviewQuestion[]>([])
  const [result, setResult] = useState<OverallInterviewResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Modals & Live External Resources
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [webResources, setWebResources] = useState<ExternalStudyResource[]>([])
  const [isLoadingWeb, setIsLoadingWeb] = useState(false)

  const fetchExternalResources = async (targetInput: InterviewInput) => {
    setIsLoadingWeb(true)
    try {
      const res = await fetch('/api/interview-prep/web-resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobRole: targetInput.jobRole,
          company: targetInput.company,
          customFocusAreas: targetInput.customFocusAreas
        })
      })
      if (res.ok) {
        const json = await res.json()
        if (Array.isArray(json.resources)) {
          setWebResources(json.resources)
        }
        return Array.isArray(json.liveWebQuestions) ? (json.liveWebQuestions as string[]) : []
      }
    } catch {
      // graceful fallback
    } finally {
      setIsLoadingWeb(false)
    }
    return [] as string[]
  }

  // Start interview flow (real API + live external web questions)
  const handleStartInterview = async () => {
    setIsLoading(true)
    try {
      const [apiRes, liveWebQs] = await Promise.all([
        fetch('/api/interview-prep', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'generate-questions', input })
        }).then(r => r.json()).catch(() => null),
        fetchExternalResources(input)
      ])

      const baseQuestions: InterviewQuestion[] =
        apiRes?.success && Array.isArray(apiRes.questions) && apiRes.questions.length > 0
          ? apiRes.questions
          : generateMockInterviewQuestions(input)

      // Inject up to 2 real live-fetched external technical questions
      const injectedWebQuestions: InterviewQuestion[] = liveWebQs.slice(0, 2).map((qText, i) => ({
        id: `live-web-${Date.now()}-${i}`,
        questionIndex: baseQuestions.length + i + 1,
        roundType: 'technical',
        category: 'technical',
        questionText: qText,
        interviewerPersona: 'Principal Engineer (Live Web Benchmark)',
        interviewerTitle: `${input.company || 'Industry'} Technical Bar Raiser`,
        recruiterIntent: 'Verify real-world debugging depth, architectural trade-offs, and production readiness from live engineering Q&A.',
        suggestedKeyPoints: [
          'Identify the exact root cause and edge cases',
          'Compare at least two production-grade approaches with time/space or latency trade-offs',
          'Explain how you would test, monitor, and roll out the fix safely'
        ],
        followUps: [
          'How does this solution behave under 10x traffic or concurrent writes?',
          'What metrics or alerts would you add to catch regressions early?'
        ],
        difficulty: input.difficulty === 'easy' ? 'medium' : 'hard'
      }))

      setQuestions([...baseQuestions, ...injectedWebQuestions])
      setMode('interview')
    } catch (err) {
      console.error('Failed to generate interview:', err)
      const fallback = generateMockInterviewQuestions(input)
      setQuestions(fallback)
      setMode('interview')
    } finally {
      setIsLoading(false)
    }
  }

  // Complete interview flow
  const handleCompleteInterview = (
    updatedQuestions: InterviewQuestion[],
    durationMinutes: number
  ) => {
    const finalResult = compileOverallInterviewResult(input, updatedQuestions, durationMinutes)
    setResult(finalResult)
    saveInterviewSession(finalResult)
    setMode('evaluation')
  }

  // Sample Profile Loader
  const handleLoadSample = () => {
    setInput({
      inputSource: 'manual',
      resumeText: `CANDIDATE: Alex Rivera
TITLE: Senior Staff Backend Engineer
SUMMARY: 7+ years architecting high-throughput distributed microservices in Go, Python, and TypeScript. Specializing in low-latency event processing, Redis caching, and Kafka pipelines.
SKILLS: Go, Python, TypeScript, PostgreSQL, Redis, Kafka, Kubernetes, AWS, System Design, GraphQL, Microservices
EXPERIENCE:
- Senior Engineer at TechCorp: Scaled event bus to 350k events/sec with sub-10ms p99 latency using Kafka and Redis.
- Backend Lead at CloudScale: Led database migration from MySQL to PostgreSQL with zero downtime across 4 million active users.
PROJECTS:
- Distributed Rate Limiter: Built sliding window counter in Go handling 500k RPS with multi-region Redis cluster.
- AI Embeddings Search Service: Designed sub-30ms vector search retrieval engine using pgvector and FastAPI.`,
      resumeFileName: 'Sample_Senior_Engineer_Resume.pdf',
      jobDescription: `Looking for a Senior Software Engineer to design, build, and maintain mission-critical distributed systems. Must have deep experience in concurrency, database internals, and high-availability architecture.`,
      company: 'Google',
      jobRole: 'Senior Software Engineer',
      country: 'United States',
      experienceLevel: 'senior',
      difficulty: 'company_level',
      interviewType: 'complete',
      customFocusAreas: ['Concurrency', 'Distributed Caching', 'System Design']
    })
  }

  // Reset Form
  const handleReset = () => {
    setInput(DEFAULT_INPUT)
    setQuestions([])
    setResult(null)
    setMode('setup')
  }

  // Retake Session
  const handleRetake = () => {
    if (questions.length > 0) {
      const resetQs = questions.map(q => ({
        ...q,
        userAnswer: undefined,
        evaluation: undefined,
        followUpAnswer: undefined,
        isFollowUpActive: false,
        activeFollowUpQuestion: undefined
      }))
      setQuestions(resetQs)
      setMode('interview')
    } else {
      handleStartInterview()
    }
  }

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 py-24 px-4 sm:px-6 lg:px-8 selection:bg-blue-500 selection:text-white">
      {/* Background radial gradients */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 right-10 w-[500px] h-[400px] bg-cyan-600/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto space-y-8">
        {/* Hero Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-400 text-xs font-semibold shadow-inner">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Interview Preparation Suite • Live Recruiter Simulation</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Master Every Interview With{' '}
            <span className="bg-gradient-to-r from-blue-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">
              AI Recruiter Intelligence
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-xs sm:text-sm text-slate-400 leading-relaxed">
            Generate deeply personalized mock interviews calibrated to your real resume, target company,
            and current candidate-reported hiring rounds. Practice with speech voice mode, live follow-ups,
            and receive recruiter scoring.
          </p>

          {/* Quick Stats Bar */}
          <div className="flex items-center justify-center gap-3 sm:gap-6 pt-2 text-[11px] sm:text-xs text-slate-400 flex-wrap">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
              <span>200+ Global Companies</span>
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Voice Speech-to-Text Mode</span>
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Live Probing Follow-Ups</span>
            </span>
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-semibold underline ml-1"
            >
              <History className="w-3.5 h-3.5" />
              <span>View Past Sessions</span>
            </button>
          </div>
        </div>

        {/* Live Conversational AI Interviewer (Voice + Chat + Instant Coaching) */}
        {mode === 'setup' && <LiveAIInterviewer />}

        {/* Live Trends Banner (Always visible in Setup mode) */}
        {mode === 'setup' && (
          <LiveTrendsBanner
            onSelectTopic={topic => {
              setInput(prev => ({
                ...prev,
                customFocusAreas: Array.from(new Set([...prev.customFocusAreas, topic])).slice(0, 5)
              }))
            }}
          />
        )}

        {/* Dynamic Mode Controller */}
        {mode === 'setup' && (
          <InterviewSetupForm
            input={input}
            onChange={setInput}
            onStartInterview={handleStartInterview}
            isLoading={isLoading}
            onLoadSample={handleLoadSample}
            onReset={handleReset}
          />
        )}

        {mode === 'interview' && (
          <MockInterviewRoom
            input={input}
            questions={questions}
            onCompleteInterview={handleCompleteInterview}
            onExit={() => setMode('setup')}
          />
        )}

        {mode === 'evaluation' && result && (
          <InterviewEvaluationView
            result={result}
            onRetake={handleRetake}
            onNewInterview={handleReset}
            onOpenExportModal={() => setIsExportOpen(true)}
          />
        )}

        {/* Live External Web Study Materials & Real Question Banks */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-300 uppercase tracking-wider">
                <Globe className="w-3.5 h-3.5" />
                <span>Live External Sources · StackOverflow, GitHub, Dev.to &amp; HackerNews</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Real-World Interview Questions &amp; Study Materials for {input.jobRole}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => fetchExternalResources(input)}
              disabled={isLoadingWeb}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600/25 hover:bg-blue-600/40 text-sky-200 border border-blue-400/35 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingWeb ? 'animate-spin' : ''}`} />
              {isLoadingWeb ? 'Fetching Live Web...' : 'Fetch Live Web Materials'}
            </button>
          </div>

          {webResources.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {webResources.map(res => (
                <a
                  key={res.id}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-xl bg-[#111D34] hover:bg-[#162440] border border-blue-500/20 hover:border-blue-400/45 transition-all flex flex-col justify-between gap-2 group"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                        {res.source}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{res.metric}</span>
                    </div>
                    <h3 className="text-xs font-bold text-white group-hover:text-sky-300 line-clamp-2">
                      {res.title}
                    </h3>
                    <p className="text-[11px] text-slate-400 line-clamp-2">{res.summary}</p>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex flex-wrap gap-1">
                      {res.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-sky-300">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-300 shrink-0" />
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Click <strong>Fetch Live Web Materials</strong> (or start an interview) to pull live high-voted StackOverflow technical questions, starred GitHub interview banks, Dev.to guides, and HackerNews company discussions for <strong>{input.company} — {input.jobRole}</strong>.
            </p>
          )}
        </div>
      </div>

      {/* Export Modal */}
      <InterviewExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        result={result}
      />

      {/* History Modal */}
      <InterviewHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelectSession={savedResult => {
          setResult(savedResult)
          setInput(savedResult.input)
          setQuestions(savedResult.questions)
          setMode('evaluation')
        }}
      />
    </div>
  )
}
