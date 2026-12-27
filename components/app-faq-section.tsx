'use client'

import React, { useMemo, useState } from 'react'
import { ChevronDown, HelpCircle, Search } from 'lucide-react'

interface FaqItem {
  id: string
  category:
    | 'Attendance & ERP'
    | 'Interview & Aptitude'
    | 'Coding & DSA'
    | 'Resume & Career'
    | 'Portfolio & Profiles'
    | 'General & Privacy'
  question: string
  answer: string
}

const APP_FAQS: FaqItem[] = [
  // Attendance & ERP
  {
    id: 'faq-1',
    category: 'Attendance & ERP',
    question: 'How does the KL University LTPS Attendance Calculator work?',
    answer:
      'It computes your weighted attendance percentage using KL University’s official LTPS weightages (Lecture, Tutorial, Practical, Skill) and tells you exactly how many classes you can safely skip or must attend to stay above 85% (or 75% condonation threshold).',
  },
  {
    id: 'faq-2',
    category: 'Attendance & ERP',
    question: 'Can I check my KL ERP Attendance and Exam Seating Room directly inside AETHERCV AI?',
    answer:
      'Yes! Under the LTPS Calculator menu, open ERP Login to sync live attendance or open Exam Seating Room to log in directly inside AETHERCV AI and view your room number, block, seat allotment, and exam schedule without leaving the portal.',
  },
  {
    id: 'faq-3',
    category: 'Attendance & ERP',
    question: 'What is the Screenshot Calculator (OCR)?',
    answer:
      'Upload a screenshot of your ERP attendance table and the built-in OCR engine automatically extracts your attended/conducted hours and calculates your exact attendance percentage.',
  },
  {
    id: 'faq-4',
    category: 'Attendance & ERP',
    question: 'What is the minimum attendance and condonation rule at KL University?',
    answer:
      'Standard programs require 85% attendance (75–85% requires condonation with medical/valid proof; below 75% leads to detention). Law programs (BBA-LLB, LLB, LLM) require 70% (65–70% condonation).',
  },

  // Interview & Aptitude
  {
    id: 'faq-5',
    category: 'Interview & Aptitude',
    question: 'How does the Live AI Interviewer work?',
    answer:
      'Open Interview Preparation → AI Interview Prep, choose your target company, role, and round (Technical, DSA, Behavioral STAR, or HR), and click Start Live AI Interview. The AI speaks questions out loud, listens to your microphone or text answers, scores every response out of 10 with instant coaching tips, offers hints, and generates a final Hiring Committee Scorecard.',
  },
  {
    id: 'faq-6',
    category: 'Interview & Aptitude',
    question: 'What is included in Aptitude, Reasoning & Verbal Prep?',
    answer:
      'It covers all 98 placement topics (41 Quantitative Aptitude, 30 Logical Reasoning, 27 Verbal Ability) with 10-second shortcut tricks, unlimited practice across 7 difficulty levels (Beginner to Company Level, PYQ & Complex Mode), 6 practice modes (Topic-wise, Mixed, Timed 59s, Adaptive AI, Revision, Weak Topic), and 8 interactive question types (MCQ, Numerical, Fill Blanks, Drag & Drop, Match Following, Assertion Reason, Coding, Case Based).',
  },
  {
    id: 'faq-7',
    category: 'Interview & Aptitude',
    question: 'What happens when the 59-second timer expires in Complex Mode?',
    answer:
      'Every question has a 59-second timer. In Complex Mode (both Unlimited Practice and Unlimited Mock Tests), if you do not answer before 59 seconds run out, the system automatically skips the question and moves to a brand-new question to simulate real high-pressure OA conditions.',
  },
  {
    id: 'faq-8',
    category: 'Interview & Aptitude',
    question: 'Can I download the 42-Day Per-Day Aptitude Roadmap as a PDF?',
    answer:
      'Yes! Click the "42-Day Roadmap PDF" button on the Aptitude Prep page (or inside the Roadmap tab) to download a spacious, multi-page PDF covering Day 1 to Day 42 with daily topics, practice tasks, shortcut formulas, printable checkboxes, and page numbers.',
  },

  // Coding & DSA
  {
    id: 'faq-9',
    category: 'Coding & DSA',
    question: 'Which coding platforms does the Coding & DSA Optimizer sync with?',
    answer:
      'It syncs real live stats from LeetCode, Codeforces, and CodeChef simultaneously. If you use the same username across platforms, enter it once and click Sync Live—the app automatically fetches your solved counts, ratings, topic gap heatmap, Blind 75 / NeetCode 150 progress, and an 8-week roadmap.',
  },

  // Resume & Career
  {
    id: 'faq-10',
    category: 'Resume & Career',
    question: 'What tools are inside the AI Resume Suite?',
    answer:
      'The AI Resume Suite includes the AI Resume Builder (15 ATS-friendly templates), AI Resume Analyzer (100-point ATS audit), AI Cover Letter Generator, AI Skill Gap Analyzer, and AI Global Salary Predictor with live market benchmarks.',
  },

  // Portfolio & Profiles
  {
    id: 'faq-11',
    category: 'Portfolio & Profiles',
    question: 'Does the AI Portfolio Builder actually deploy my website live?',
    answer:
      'Yes! Under Profile Optimizers → AI Portfolio Builder, you can choose from 8 customizable templates, preview your site live, export clean HTML/CSS/JS, push directly to a GitHub repository, and deploy live to Vercel.',
  },
  {
    id: 'faq-12',
    category: 'Portfolio & Profiles',
    question: 'How do the LinkedIn and GitHub Optimizers help with placements?',
    answer:
      'The LinkedIn Optimizer audits your headline, about section, and recruiter SEO keywords with live previews. The GitHub Optimizer evaluates your repositories, README quality, and engineering impact to make your profile recruiter-ready.',
  },

  // General & Privacy
  {
    id: 'faq-13',
    category: 'General & Privacy',
    question: 'Are my KL ERP credentials or personal data stored on any server?',
    answer:
      'No. ERP login requests are proxied securely in real time only to fetch your live session data and are never stored in any database. Your practice progress, roadmap checkmarks, and preferences are saved locally in your browser.',
  },
  {
    id: 'faq-14',
    category: 'General & Privacy',
    question: 'Can I switch between Dark Mode and Light Mode?',
    answer:
      'Yes! Use the theme toggle icon in the top-right navigation bar to switch seamlessly between the Midnight Blue Dark Theme and the Crimson-Peach Light Theme.',
  },
]

const CATEGORIES = [
  'All',
  'Attendance & ERP',
  'Interview & Aptitude',
  'Coding & DSA',
  'Resume & Career',
  'Portfolio & Profiles',
  'General & Privacy',
] as const

export function AppFaqSection() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All')
  const [openId, setOpenId] = useState<string | null>(APP_FAQS[0].id)

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return APP_FAQS.filter((item) => {
      const catMatch = category === 'All' || item.category === category
      const textMatch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      return catMatch && textMatch
    })
  }, [search, category])

  return (
    <section id="faqs" className="w-full max-w-6xl mx-auto mt-16 mb-8 px-2 sm:px-0">
      <div className="rounded-3xl bg-[#0C162B]/90 border border-blue-500/20 p-6 sm:p-8 shadow-xl space-y-6">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Help Center &amp; App Guide</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-poppins text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Everything you need to know about LTPS Attendance, KL ERP Sync, AI Interviewer, 98-Topic Aptitude Prep, Coding Optimizer, Resume Suite, and Portfolio Deployment.
          </p>
        </div>

        {/* Search & Category Filter */}
        <div className="space-y-3">
          <div className="relative max-w-lg mx-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any question (e.g. ERP, 59s timer, PDF, Vercel, LeetCode)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  category === cat
                    ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                    : 'bg-[#111D34] text-slate-300 border-blue-500/20 hover:border-blue-400/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Accordion List */}
        <div className="space-y-2.5">
          {filteredFaqs.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              No matching FAQs found. Try searching another keyword.
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openId === faq.id
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl bg-[#111D34]/90 border border-blue-500/20 overflow-hidden transition-all"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-blue-600/10 transition-colors"
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono uppercase font-bold text-sky-300">
                        {faq.category}
                      </span>
                      <div className="text-xs sm:text-sm font-bold text-white">
                        {faq.question}
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-sky-300 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-blue-500/15">
                      {faq.answer}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </section>
  )
}
