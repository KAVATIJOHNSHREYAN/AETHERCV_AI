'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
  Award,
  Bot,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { InterviewTurn } from '@/app/api/interview-prep/live-chat/route'

interface Scorecard {
  overallScore: number
  verdict: string
  questionsAnswered: number
  communication: number
  technicalDepth: number
  problemSolving: number
  summary: string
}

export function LiveAIInterviewer() {
  const [company, setCompany] = useState('Google')
  const [jobRole, setJobRole] = useState('Software Engineer')
  const [interviewType, setInterviewType] = useState<'technical' | 'dsa' | 'behavioral' | 'hr'>('technical')
  const [experienceLevel, setExperienceLevel] = useState('fresher')

  const [sessionActive, setSessionActive] = useState(false)
  const [messages, setMessages] = useState<InterviewTurn[]>([])
  const [inputText, setInputText] = useState('')
  const [questionNumber, setQuestionNumber] = useState(1)
  const [isThinking, setIsThinking] = useState(false)
  const [activeHint, setActiveHint] = useState<string | null>(null)
  const [scorecard, setScorecard] = useState<Scorecard | null>(null)

  // Voice Input & Output
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef<any>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isThinking, activeHint])

  const speakText = (text: string) => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.rate = 1.02
      window.speechSynthesis.speak(utter)
    } catch {
      // ignore speech errors
    }
  }

  const toggleMic = () => {
    if (typeof window === 'undefined') return
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRec) {
      alert('Voice input requires Chrome or Edge browser.')
      return
    }
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }
    const rec = new SpeechRec()
    rec.lang = 'en-US'
    rec.continuous = true
    rec.interimResults = true
    rec.onresult = (e: any) => {
      let transcript = ''
      for (let i = 0; i < e.results.length; i++) {
        transcript += e.results[i][0].transcript
      }
      setInputText(transcript)
    }
    rec.onerror = () => setIsListening(false)
    rec.onend = () => setIsListening(false)
    recognitionRef.current = rec
    rec.start()
    setIsListening(true)
  }

  const startInterview = async () => {
    setIsThinking(true)
    setScorecard(null)
    setActiveHint(null)
    setMessages([])
    setSessionActive(true)
    try {
      const res = await fetch('/api/interview-prep/live-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          company,
          jobRole,
          interviewType,
          experienceLevel,
          history: [],
        }),
      })
      const data = await res.json()
      if (data.success && data.message) {
        const firstTurn: InterviewTurn = {
          role: 'interviewer',
          text: data.message,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages([firstTurn])
        setQuestionNumber(data.questionNumber || 1)
        speakText(data.message)
      }
    } finally {
      setIsThinking(false)
    }
  }

  const sendAnswer = async () => {
    const trimmed = inputText.trim()
    if (!trimmed || isThinking) return
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
    }
    setActiveHint(null)
    setInputText('')
    setIsThinking(true)

    const userTurn: InterviewTurn = {
      role: 'candidate',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    const updatedHistory = [...messages, userTurn]
    setMessages(updatedHistory)

    try {
      const res = await fetch('/api/interview-prep/live-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reply',
          company,
          jobRole,
          interviewType,
          experienceLevel,
          history: updatedHistory,
          candidateAnswer: trimmed,
          questionNumber,
        }),
      })
      const data = await res.json()
      if (data.success) {
        const evaluatedUserTurn: InterviewTurn = {
          ...userTurn,
          score: data.evaluation?.score,
          feedback: data.evaluation?.feedback,
          strengths: data.evaluation?.strengths,
          improvements: data.evaluation?.improvements,
        }
        const aiTurn: InterviewTurn = {
          role: 'interviewer',
          text: data.message,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages([...messages, evaluatedUserTurn, aiTurn])
        setQuestionNumber(data.questionNumber || questionNumber + 1)
        speakText(data.message)
      }
    } finally {
      setIsThinking(false)
    }
  }

  const requestHint = async () => {
    if (isThinking) return
    setIsThinking(true)
    try {
      const res = await fetch('/api/interview-prep/live-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'hint',
          company,
          jobRole,
          interviewType,
          experienceLevel,
          history: messages,
        }),
      })
      const data = await res.json()
      if (data.success && data.hint) {
        setActiveHint(data.hint)
      }
    } finally {
      setIsThinking(false)
    }
  }

  const finishInterview = async () => {
    setIsThinking(true)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    try {
      const res = await fetch('/api/interview-prep/live-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'finish',
          company,
          jobRole,
          interviewType,
          experienceLevel,
          history: messages,
        }),
      })
      const data = await res.json()
      if (data.success && data.scorecard) {
        setScorecard(data.scorecard)
      }
    } finally {
      setIsThinking(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Setup Bar */}
      <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#4D48E6] to-[#2662EB] flex items-center justify-center text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">Live AI Interviewer (Voice + Chat)</h2>
              <p className="text-xs text-slate-400">
                Real-time conversational interviewer — speaks questions, listens to your mic, scores every answer &amp; coaches you live.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#111D34] border border-blue-500/25 text-sky-300"
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {voiceEnabled ? 'AI Voice ON' : 'AI Voice OFF'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Target Company (e.g. Google)"
            className="px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white focus:outline-none focus:border-blue-400"
          />
          <input
            type="text"
            value={jobRole}
            onChange={(e) => setJobRole(e.target.value)}
            placeholder="Target Role (e.g. SDE)"
            className="px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white focus:outline-none focus:border-blue-400"
          />
          <select
            value={interviewType}
            onChange={(e) => setInterviewType(e.target.value as any)}
            className="px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white focus:outline-none focus:border-blue-400"
          >
            <option value="technical">Technical &amp; System Design</option>
            <option value="dsa">DSA &amp; Problem Solving</option>
            <option value="behavioral">Behavioral (STAR Method)</option>
            <option value="hr">HR &amp; Culture Fit</option>
          </select>
          <button
            type="button"
            onClick={startInterview}
            disabled={isThinking}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_18px_rgba(77,72,230,0.35)]"
          >
            {sessionActive ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {sessionActive ? 'Restart Live Interview' : 'Start Live AI Interview'}
          </button>
        </div>
      </div>

      {/* Live Interview Chat Room */}
      {sessionActive && (
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 overflow-hidden shadow-xl">
          {/* Chat Messages */}
          <div className="p-5 space-y-4 max-h-[460px] overflow-y-auto">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col gap-2 ${m.role === 'candidate' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    m.role === 'candidate'
                      ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white'
                      : 'bg-[#111D34] border border-blue-500/25 text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase opacity-75 mb-1">
                    {m.role === 'candidate' ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                    <span>{m.role === 'candidate' ? 'You' : `${company} AI Interviewer`}</span>
                    {m.timestamp && <span>· {m.timestamp}</span>}
                  </div>
                  {m.text}
                </div>

                {/* Instant Per-Answer Coaching Card */}
                {m.role === 'candidate' && typeof m.score === 'number' && (
                  <div className="max-w-[85%] rounded-xl bg-[#111D34]/90 border border-emerald-500/30 p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-300 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> Live Coach Feedback
                      </span>
                      <span className="font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                        Score: {m.score}/10
                      </span>
                    </div>
                    <p className="text-slate-200">{m.feedback}</p>
                    {m.improvements && m.improvements.length > 0 && (
                      <p className="text-[11px] text-sky-300">
                        <strong>Tip:</strong> {m.improvements[0]}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}

            {activeHint && (
              <div className="p-3.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-xs text-indigo-200">
                {activeHint}
              </div>
            )}

            {isThinking && (
              <div className="flex items-center gap-2 text-xs text-sky-300">
                <Loader2 className="w-4 h-4 animate-spin" /> AI Interviewer is thinking...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input & Controls */}
          <div className="p-4 border-t border-blue-500/20 bg-[#070E1C]/60 space-y-3">
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendAnswer()
                  }
                }}
                placeholder="Type your answer here or click the microphone to speak..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400 resize-none"
              />
              <button
                type="button"
                onClick={toggleMic}
                title={isListening ? 'Stop Listening' : 'Speak Answer (Voice Input)'}
                className={`p-3 rounded-xl border transition-all ${
                  isListening
                    ? 'bg-red-600 text-white border-red-400 animate-pulse'
                    : 'bg-[#111D34] text-sky-300 border-blue-500/25 hover:border-blue-400'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={sendAnswer}
                disabled={isThinking || !inputText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white disabled:opacity-40"
              >
                <Send className="w-4 h-4" /> Send
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={requestHint}
                disabled={isThinking}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#111D34] border border-blue-500/25 text-sky-300 hover:border-blue-400"
              >
                <HelpCircle className="w-3.5 h-3.5" /> Need a Hint?
              </button>
              <button
                type="button"
                onClick={finishInterview}
                disabled={isThinking}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-600/25 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-600/35"
              >
                <Award className="w-3.5 h-3.5" /> End Interview &amp; Get Scorecard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Final Hiring Committee Scorecard */}
      {scorecard && (
        <div className="rounded-2xl bg-[#0C162B]/95 border border-emerald-500/35 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono uppercase text-emerald-300">Hiring Committee Verdict</div>
              <h3 className="text-xl font-extrabold text-white mt-0.5">{scorecard.verdict}</h3>
            </div>
            <div className="text-3xl font-extrabold font-mono text-sky-300">{scorecard.overallScore}/100</div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#111D34] border border-blue-500/20">
              <div className="text-slate-400">Communication</div>
              <div className="text-base font-bold text-white mt-0.5">{scorecard.communication}%</div>
            </div>
            <div className="p-3 rounded-xl bg-[#111D34] border border-blue-500/20">
              <div className="text-slate-400">Technical Depth</div>
              <div className="text-base font-bold text-white mt-0.5">{scorecard.technicalDepth}%</div>
            </div>
            <div className="p-3 rounded-xl bg-[#111D34] border border-blue-500/20">
              <div className="text-slate-400">Problem Solving</div>
              <div className="text-base font-bold text-white mt-0.5">{scorecard.problemSolving}%</div>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{scorecard.summary}</span>
          </p>
        </div>
      )}
    </div>
  )
}
