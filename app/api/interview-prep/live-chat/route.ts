import { NextRequest, NextResponse } from 'next/server'

export interface InterviewTurn {
  role: 'interviewer' | 'candidate'
  text: string
  score?: number
  feedback?: string
  strengths?: string[]
  improvements?: string[]
  timestamp?: string
}

interface LiveChatRequest {
  action: 'start' | 'reply' | 'hint' | 'finish'
  company: string
  jobRole: string
  interviewType: string
  experienceLevel: string
  history: InterviewTurn[]
  candidateAnswer?: string
  questionNumber?: number
}

const QUESTION_BANK: Record<string, string[]> = {
  technical: [
    'Walk me through a challenging technical problem you solved recently. What was the root cause, what trade-offs did you evaluate, and how did you verify the fix in production?',
    'How would you design a rate limiter for a high-traffic API serving 50,000 requests per second? Walk me through the algorithm, data structures, and distributed edge cases.',
    'Explain how indexing works in a relational database. When can adding an index actually hurt performance?',
    'Suppose a microservice suddenly experiences a 10x spike in p99 latency. Walk me through your step-by-step debugging and mitigation playbook.',
    'Compare REST, GraphQL, and gRPC. For an internal low-latency payment service, which would you pick and why?',
  ],
  behavioral: [
    'Tell me about a time you disagreed with a teammate or manager on a technical or product decision. How did you handle it and what was the outcome?',
    'Describe a project where requirements changed halfway through or a deadline was tight. How did you prioritize and deliver?',
    'Tell me about a mistake or production incident you owned. What did you learn and what systemic change did you put in place afterward?',
    'Give an example of a time you had to learn a completely unfamiliar technology quickly to unblock your team.',
    'Why are you interested in this role, and what impact do you want to make in your first 90 days?',
  ],
  dsa: [
    'Given an array of integers and a target sum, how do you find two indices that add up to the target in O(n) time? What edge cases would you test?',
    'How would you detect if a linked list has a cycle in O(1) extra space, and how do you find the exact starting node of the cycle?',
    'Design an LRU Cache with O(1) get and put operations. Which data structures do you combine and why?',
    'Given a binary tree, how would you find its Lowest Common Ancestor (LCA) of two nodes? State the time and space complexity.',
    'How do you find the k-th largest element in an unsorted stream of numbers? Compare sorting, min-heap, and Quickselect.',
  ],
  hr: [
    'Please introduce yourself — highlight your strongest projects, core technical skills, and what excites you about this role.',
    'What is your biggest professional strength, and can you back it up with a real example?',
    'Tell me about an area you are actively improving right now and how you are working on it.',
    'How do you handle constructive criticism or high-pressure deadlines?',
    'Where do you see yourself growing over the next 2 to 3 years, and what questions do you have for us?',
  ],
}

async function callGeminiIfConfigured(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  if (!apiKey) return null
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.6, maxOutputTokens: 500 },
        }),
      }
    )
    if (!res.ok) return null
    const data = await res.json()
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null
  } catch {
    return null
  }
}

function evaluateCandidateDeterministically(answer: string, jobRole: string, interviewType: string) {
  const words = answer.trim().split(/\s+/).filter(Boolean)
  const wordCount = words.length
  const lower = answer.toLowerCase()

  const hasMetrics = /\d+%|\d+x|\d+\s*(ms|sec|users|req|k|m|gb|mb|days|hours)/i.test(answer)
  const hasStructure = /(first|second|then|because|therefore|result|outcome|impact|trade-?off|complexity|o\()/i.test(lower)
  const hasTechnicalDepth = /(api|database|cache|index|scale|latency|algorithm|heap|hash|tree|queue|async|test|monitor|architecture|react|node|python|java|sql|distributed|memory)/i.test(lower)

  let score = 5
  if (wordCount >= 20) score += 1
  if (wordCount >= 45) score += 1
  if (hasStructure) score += 1
  if (hasTechnicalDepth) score += 1
  if (hasMetrics) score += 1
  if (wordCount < 10) score = Math.min(score, 4)
  score = Math.max(2, Math.min(10, score))

  const strengths: string[] = []
  const improvements: string[] = []

  if (wordCount >= 30) strengths.push('Clear, detailed explanation with solid context.')
  if (hasStructure) strengths.push('Logical flow connecting cause, decision, and outcome.')
  if (hasTechnicalDepth) strengths.push(`Good ${jobRole} domain terminology and engineering depth.`)
  if (hasMetrics) strengths.push('Included concrete numbers/metrics to quantify impact.')
  if (strengths.length === 0) strengths.push('Direct attempt at addressing the core question.')

  if (wordCount < 25) improvements.push('Elaborate more — aim for a 45–90 second structured answer (Situation → Action → Result).')
  if (!hasMetrics) improvements.push('Add measurable impact (e.g., latency reduced by 40%, O(n) complexity, or user scale).')
  if (!hasStructure) improvements.push('Signpost your answer clearly ("First..., The trade-off was..., As a result...").')
  if (interviewType !== 'hr' && !hasTechnicalDepth) improvements.push('Mention concrete tools, data structures, or edge cases to show hands-on depth.')

  const feedback =
    score >= 8
      ? 'Strong, interview-ready answer! You balanced clarity with concrete depth.'
      : score >= 6
      ? 'Good foundation. Adding specific metrics and edge-case trade-offs will push this to a Strong Hire level.'
      : 'Too brief for a live interview. Expand with a concrete example, your exact actions, and measurable results.'

  return { score, feedback, strengths, improvements }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as LiveChatRequest
    const {
      action,
      company = 'Google',
      jobRole = 'Software Engineer',
      interviewType = 'technical',
      experienceLevel = 'mid',
      history = [],
      candidateAnswer = '',
      questionNumber = 1,
    } = body

    const pool = QUESTION_BANK[interviewType] || QUESTION_BANK.technical

    // 1. START INTERVIEW
    if (action === 'start') {
      const llmPrompt = `You are a friendly, realistic Senior Hiring Manager interviewing a ${experienceLevel}-level candidate for a ${jobRole} role at ${company} (${interviewType} round). Greet them in 2 short sentences and ask Question 1. Keep it natural and concise.`
      const llmReply = await callGeminiIfConfigured(llmPrompt)
      const message =
        llmReply ||
        `Hi! Welcome to your ${company} ${jobRole} (${interviewType.toUpperCase()}) live mock interview. I'll ask you questions, evaluate each answer in real time, and give you actionable coaching.\n\nQuestion 1: ${pool[0]}`
      return NextResponse.json({ success: true, message, questionNumber: 1 })
    }

    // 2. HINT
    if (action === 'hint') {
      const lastInterviewerMsg = [...history].reverse().find((h) => h.role === 'interviewer')?.text || ''
      const llmPrompt = `You are a helpful interview coach. The interviewer asked: "${lastInterviewerMsg}". Give a concise 2-sentence hint to help a ${jobRole} candidate structure a strong answer without giving away the entire answer.`
      const llmHint = await callGeminiIfConfigured(llmPrompt)
      const hint =
        llmHint ||
        'Coaching Hint: Start with a 1-sentence direct answer, then break it into (1) core approach/architecture, (2) one key trade-off or edge case, and (3) a measurable outcome or complexity.'
      return NextResponse.json({ success: true, hint })
    }

    // 3. REPLY TO CANDIDATE ANSWER
    if (action === 'reply') {
      const evalResult = evaluateCandidateDeterministically(candidateAnswer, jobRole, interviewType)
      const nextIdx = questionNumber % pool.length
      const nextQ = pool[nextIdx]

      const llmPrompt = `You are a live Senior Interviewer for ${jobRole} at ${company} (${interviewType} round).
The candidate just answered: "${candidateAnswer}"
Give a 1-sentence natural interviewer reaction acknowledging something specific they said, then ask a sharp follow-up OR the next question (Question ${questionNumber + 1}). Keep total response under 75 words.`
      const llmNext = await callGeminiIfConfigured(llmPrompt)

      const nextMessage =
        llmNext ||
        `Thanks for sharing that! ${evalResult.score >= 7 ? 'You made some solid points there.' : 'Good start — in a real interview, try to back that up with concrete metrics and edge cases.'}\n\nQuestion ${questionNumber + 1}: ${nextQ}`

      return NextResponse.json({
        success: true,
        evaluation: evalResult,
        message: nextMessage,
        questionNumber: questionNumber + 1,
      })
    }

    // 4. FINISH & SCORECARD
    if (action === 'finish') {
      const scoredTurns = history.filter((h) => h.role === 'candidate' && typeof h.score === 'number')
      const avg =
        scoredTurns.length > 0
          ? Math.round((scoredTurns.reduce((s, t) => s + (t.score || 6), 0) / scoredTurns.length) * 10)
          : 72

      const verdict =
        avg >= 82 ? 'Strong Hire' : avg >= 68 ? 'Hire (Lean Positive)' : avg >= 52 ? 'Borderline — Needs Practice' : 'No Hire Yet — Keep Drilling'

      return NextResponse.json({
        success: true,
        scorecard: {
          overallScore: avg,
          verdict,
          questionsAnswered: scoredTurns.length,
          communication: Math.min(98, avg + 4),
          technicalDepth: Math.max(40, avg - 2),
          problemSolving: avg,
          summary: `Completed ${scoredTurns.length} live Q&A turns for ${jobRole} (${company}). Focus on leading with a 1-sentence summary, quantifying impact, and proactively mentioning edge cases.`,
        },
      })
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Live interviewer error' },
      { status: 500 }
    )
  }
}
