'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { ExamPortalResult, ExamPortalSectionId } from '@/lib/scraper'
import {
  Award,
  ClipboardList,
  ExternalLink,
  FileCheck2,
  Loader2,
  LogIn,
  MapPin,
  PenTool,
  RefreshCw,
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
    subtitle: 'Published semester grades, SGPA, and end-semester exam results from KL ERP.',
    icon: Award,
  },
  {
    id: 'exam-seating-room',
    title: 'Exam Seating Room',
    subtitle: 'Live room number, block, seat allotment, and exam schedule.',
    icon: MapPin,
  },
  {
    id: 'in-sem-answer-scripts',
    title: 'In Sem Answer Scripts',
    subtitle: 'View and download evaluated in-semester answer script copies.',
    icon: FileCheck2,
  },
  {
    id: 'take-an-exam',
    title: 'Take an Exam',
    subtitle: 'Access scheduled online assessments and live ERP exam links.',
    icon: PenTool,
  },
]

export default function ExamPortalClient() {
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as ExamPortalSectionId) || 'end-exam-result'
  const [activeSection, setActiveSection] = useState<ExamPortalSectionId>(
    EXAM_SECTIONS.some((s) => s.id === initialTab) ? initialTab : 'end-exam-result'
  )

  const [loading, setLoading] = useState(false)
  const [dataBySection, setDataBySection] = useState<Partial<Record<ExamPortalSectionId, ExamPortalResult>>>({})
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [needsLogin, setNeedsLogin] = useState(false)

  useEffect(() => {
    const tab = searchParams.get('tab') as ExamPortalSectionId | null
    if (tab && EXAM_SECTIONS.some((s) => s.id === tab)) {
      setActiveSection(tab)
    }
  }, [searchParams])

  const loadSection = useCallback(async (section: ExamPortalSectionId) => {
    const sessionId = typeof window !== 'undefined' ? localStorage.getItem('kl_erp_session_id') : null
    if (!sessionId) {
      setNeedsLogin(true)
      setErrorMsg('Please log in to KL ERP first to load live Exam Section records.')
      return
    }

    setLoading(true)
    setErrorMsg(null)
    setNeedsLogin(false)

    try {
      const res = await fetch('/api/exam-portal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': sessionId,
        },
        body: JSON.stringify({ section }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        setErrorMsg(json.message || 'Unable to load this Exam Section from KL ERP.')
        if (res.status === 401 || /expired|login/i.test(json.message || '')) {
          setNeedsLogin(true)
        }
        return
      }

      setDataBySection((prev) => ({ ...prev, [section]: json }))
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error while connecting to KL ERP.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!dataBySection[activeSection]) {
      loadSection(activeSection)
    }
  }, [activeSection, dataBySection, loadSection])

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
                <span>KL University ERP · Live Exam Section</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Exam Portal
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Access End Exam Result, Exam Seating Room, In Sem Answer Scripts, and Take an Exam directly from your KL ERP session.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => loadSection(activeSection)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_16px_rgba(77,72,230,0.35)] disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                {loading ? 'Loading ERP...' : 'Refresh Section'}
              </button>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#111D34] hover:bg-[#162440] text-sky-300 border border-blue-500/25"
              >
                <LogIn className="w-3.5 h-3.5" /> ERP Login
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Separate Section Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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

        {/* Active Section Live Content Panel */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-500/15 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white">{currentMeta.title}</h2>
              <p className="text-xs text-slate-400">{currentMeta.subtitle}</p>
            </div>
            {currentData?.erpUrl && (
              <a
                href={currentData.erpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#111D34] hover:bg-[#162440] text-sky-300 border border-blue-500/25"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open in KL ERP
              </a>
            )}
          </div>

          {errorMsg && (
            <div className="rounded-xl p-4 bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-3">
              <span>{errorMsg}</span>
              {needsLogin && (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                >
                  <LogIn className="w-3.5 h-3.5" /> Login to KL ERP
                </Link>
              )}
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

              {/* Action / Download Links */}
              {currentData.links.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                    Direct Portal Links &amp; Downloads
                  </h3>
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
                </div>
              )}

              {/* Parsed Live Tables */}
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
      </div>
    </div>
  )
}
