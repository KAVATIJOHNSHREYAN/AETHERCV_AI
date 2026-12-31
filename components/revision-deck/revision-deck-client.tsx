'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  RevisionCard,
  loadRevisionDeck,
  saveRevisionDeck,
} from '@/lib/revision-deck/store'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Flag,
  Layers,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react'

export default function RevisionDeckClient() {
  const [cards, setCards] = useState<RevisionCard[]>([])
  const [sourceFilter, setSourceFilter] = useState<'All' | 'Aptitude' | 'CS Fundamentals' | 'Custom'>('All')
  const [statusFilter, setStatusFilter] = useState<'review' | 'all' | 'mastered'>('review')
  const [cardIdx, setCardIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)

  // Quick Custom Flashcard Form
  const [showAdd, setShowAdd] = useState(false)
  const [newTopic, setNewTopic] = useState('')
  const [newQuestion, setNewQuestion] = useState('')
  const [newAnswer, setNewAnswer] = useState('')
  const [newExplanation, setNewExplanation] = useState('')

  useEffect(() => {
    setCards(loadRevisionDeck())
  }, [])

  const filtered = useMemo(() => {
    return cards.filter((c) => {
      const sOk = sourceFilter === 'All' || c.source === sourceFilter
      const stOk =
        statusFilter === 'all'
          ? true
          : statusFilter === 'mastered'
          ? c.mastered
          : !c.mastered
      return sOk && stOk
    })
  }, [cards, sourceFilter, statusFilter])

  const activeCard = filtered[cardIdx] || filtered[0]

  const updateCards = (next: RevisionCard[]) => {
    setCards(next)
    saveRevisionDeck(next)
  }

  const markMastered = (id: string, mastered: boolean) => {
    const next = cards.map((c) => (c.id === id ? { ...c, mastered } : c))
    updateCards(next)
    setFlipped(false)
    setCardIdx((i) => Math.max(0, Math.min(i, filtered.length - 2)))
  }

  const deleteCard = (id: string) => {
    updateCards(cards.filter((c) => c.id !== id))
    setFlipped(false)
    setCardIdx(0)
  }

  const addCustomCard = () => {
    if (!newQuestion.trim() || !newAnswer.trim()) return
    const item: RevisionCard = {
      id: `custom-${Date.now()}`,
      source: 'Custom',
      subject: 'Custom Note',
      topic: newTopic.trim() || 'Personal Revision',
      question: newQuestion.trim(),
      correctAnswer: newAnswer.trim(),
      explanation: newExplanation.trim() || newAnswer.trim(),
      reason: 'custom',
      mastered: false,
      addedAt: new Date().toISOString(),
    }
    updateCards([item, ...cards])
    setNewTopic('')
    setNewQuestion('')
    setNewAnswer('')
    setNewExplanation('')
    setShowAdd(false)
  }

  const exportDeckPdf = async () => {
    if (filtered.length === 0) return
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const sanitize = (s: string) => s.replace(/₹/g, 'Rs. ').replace(/→/g, '->').replace(/[^\x20-\x7E\n]/g, '')

    doc.setFillColor(15, 23, 42)
    doc.rect(0, 0, 210, 28, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.text('AETHERCV AI - Smart Error Log & Revision Flashcards', 14, 14)
    doc.setFontSize(9)
    doc.setTextColor(148, 163, 184)
    doc.text(`Total Cards: ${filtered.length}  |  Generated: ${new Date().toLocaleDateString()}`, 14, 21)

    let y = 36
    filtered.forEach((c, idx) => {
      const qLines: string[] = doc.splitTextToSize(sanitize(`Q${idx + 1} [${c.topic}]: ${c.question}`), 170)
      const aLines: string[] = doc.splitTextToSize(sanitize(`Answer: ${c.correctAnswer}`), 170)
      const eLines: string[] = doc.splitTextToSize(sanitize(`Explanation: ${c.explanation}`), 170)
      const h = 12 + (qLines.length + aLines.length + eLines.length) * 4.8
      if (y + h > 280) {
        doc.addPage()
        y = 18
      }
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(77, 72, 230)
      doc.roundedRect(14, y, 182, h, 3, 3, 'FD')
      let cy = y + 7
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.setTextColor(15, 23, 42)
      doc.text(qLines, 20, cy)
      cy += qLines.length * 4.8 + 2
      doc.setTextColor(4, 120, 87)
      doc.text(aLines, 20, cy)
      cy += aLines.length * 4.8 + 2
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(51, 65, 85)
      doc.text(eLines, 20, cy)
      y += h + 6
    })

    doc.save('aethercv-smart-revision-deck.pdf')
  }

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 pt-24 pb-16 px-3 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
              <Layers className="w-3.5 h-3.5" />
              <span>Spaced-Repetition Error Log</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Smart Error Log &amp; Flashcard Revision Deck
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Every wrong or flagged question from Aptitude &amp; Core CS automatically appears here as a flip flashcard.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#111D34] border border-blue-500/30 text-sky-300"
            >
              <Plus className="w-3.5 h-3.5" /> Add Custom Card
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={exportDeckPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" /> Export Deck PDF
            </button>
          </div>
        </div>

        {/* Custom Flashcard Form */}
        {showAdd && (
          <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/25 p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">Add Custom Revision Flashcard</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="Topic (e.g. Deadlock, Boats & Streams)"
                className="px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white"
              />
              <input
                type="text"
                value={newAnswer}
                onChange={(e) => setNewAnswer(e.target.value)}
                placeholder="Correct Answer / Formula"
                className="px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white"
              />
            </div>
            <input
              type="text"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="Question or Concept Prompt"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white"
            />
            <textarea
              rows={2}
              value={newExplanation}
              onChange={(e) => setNewExplanation(e.target.value)}
              placeholder="Short step-by-step explanation..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white"
            />
            <button
              type="button"
              onClick={addCustomCard}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
            >
              Save Flashcard
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Aptitude', 'CS Fundamentals', 'Custom'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSourceFilter(s)
                  setCardIdx(0)
                  setFlipped(false)
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  sourceFilter === s
                    ? 'bg-blue-600/35 border-blue-400 text-white'
                    : 'bg-[#111D34] border-blue-500/20 text-slate-300'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'review', label: `Needs Review (${cards.filter((c) => !c.mastered).length})` },
              { id: 'mastered', label: `Mastered (${cards.filter((c) => c.mastered).length})` },
              { id: 'all', label: `All (${cards.length})` },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setStatusFilter(st.id as any)
                  setCardIdx(0)
                  setFlipped(false)
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  statusFilter === st.id
                    ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                    : 'bg-[#111D34] border-blue-500/20 text-slate-300'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Flashcard Stage */}
        {!activeCard ? (
          <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-10 text-center space-y-4">
            <p className="text-sm font-semibold text-white">
              Your revision deck is empty for this filter!
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Practice in Aptitude Prep or Core CS Fundamentals — any wrong or flagged question will automatically appear here for fast flashcard revision.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/aptitude-prep"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
              >
                Practice Aptitude
              </Link>
              <Link
                href="/cs-fundamentals"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#111D34] border border-blue-500/30 text-sky-300"
              >
                Practice Core CS
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              onClick={() => setFlipped((f) => !f)}
              className="cursor-pointer rounded-3xl bg-[#0C162B]/95 border border-blue-500/30 p-7 sm:p-10 min-h-[260px] flex flex-col justify-between shadow-2xl transition-all hover:border-blue-400/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                    {activeCard.source} · {activeCard.topic}
                  </span>
                  {activeCard.reason === 'flagged' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-200">
                      <Flag className="w-3 h-3" /> Flagged Doubt
                    </span>
                  )}
                </div>
                <span className="font-mono text-slate-400">
                  Card {Math.min(cardIdx + 1, filtered.length)} / {filtered.length}
                </span>
              </div>

              {!flipped ? (
                <div className="py-6 space-y-3">
                  <div className="text-[11px] font-mono uppercase text-sky-300">QUESTION (CLICK CARD TO FLIP)</div>
                  <p className="text-lg sm:text-xl font-bold text-white leading-relaxed">
                    {activeCard.question}
                  </p>
                </div>
              ) : (
                <div className="py-6 space-y-4">
                  <div className="text-[11px] font-mono uppercase text-emerald-300">ANSWER &amp; EXPLANATION</div>
                  <div className="inline-block px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-sm font-bold text-emerald-200">
                    {activeCard.correctAnswer}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {activeCard.explanation}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-blue-500/15">
                <span className="inline-flex items-center gap-1.5 text-sky-300 font-semibold">
                  <RotateCw className="w-3.5 h-3.5" /> Click anywhere on card to flip
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteCard(activeCard.id)
                  }}
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={cardIdx === 0}
                  onClick={() => {
                    setCardIdx((i) => Math.max(0, i - 1))
                    setFlipped(false)
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold bg-[#111D34] border border-blue-500/20 text-slate-300 disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={cardIdx >= filtered.length - 1}
                  onClick={() => {
                    setCardIdx((i) => Math.min(filtered.length - 1, i + 1))
                    setFlipped(false)
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold bg-[#111D34] border border-blue-500/20 text-slate-300 disabled:opacity-40"
                >
                  Next <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => markMastered(activeCard.id, !activeCard.mastered)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                <CheckCircle2 className="w-4 h-4" />
                {activeCard.mastered ? 'Move Back to Review' : 'Got It — Mark Mastered'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
