'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Pin,
  Plus,
  Search,
  ShieldCheck,
  StickyNote,
  Trash2,
} from 'lucide-react'

interface StudentNote {
  id: string
  title: string
  content: string
  category: 'General' | 'Vault / Passwords' | 'Exam Notes' | 'Links & IDs'
  pinned: boolean
  isSensitive: boolean
  updatedAt: string
}

interface CalendarEvent {
  id: string
  date: string // YYYY-MM-DD
  title: string
  time: string
  type: 'Exam' | 'OA / Interview' | 'Assignment' | 'Personal'
}

const SESSION_USER_KEY = 'aethercv_notes_active_user_v1'

function hashPin(userId: string, pin: string): string {
  // Deterministic lightweight salted hash for local PIN verification
  const input = `${userId.toLowerCase()}::${pin}::aethercv_salt`
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16)
}

function toYMD(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function NotesCalendarClient() {
  // Per-User Vault Auth State (sessionStorage so closing tab auto-locks!)
  const [activeUser, setActiveUser] = useState<string | null>(null)
  const [loginId, setLoginId] = useState('')
  const [loginPin, setLoginPin] = useState('')
  const [authError, setAuthError] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<'notes' | 'calendar'>('notes')

  // Notes state
  const [notes, setNotes] = useState<StudentNote[]>([])
  const [noteSearch, setNoteSearch] = useState('')
  const [catFilter, setCatFilter] = useState<'All' | StudentNote['category']>('All')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [category, setCategory] = useState<StudentNote['category']>('General')
  const [isSensitive, setIsSensitive] = useState(false)
  const [revealedIds, setRevealedIds] = useState<string[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Calendar state
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [viewDate, setViewDate] = useState<Date>(() => new Date())
  const [selectedDate, setSelectedDate] = useState<string>(() => toYMD(new Date()))
  const [eventTitle, setEventTitle] = useState('')
  const [eventTime, setEventTime] = useState('10:00')
  const [eventType, setEventType] = useState<CalendarEvent['type']>('Exam')

  // Restore active session for current tab only
  useEffect(() => {
    try {
      const sessUser = sessionStorage.getItem(SESSION_USER_KEY)
      if (sessUser) setActiveUser(sessUser)
    } catch {
      // ignore
    }
  }, [])

  // Load ONLY the active user's isolated notes & calendar events
  useEffect(() => {
    if (!activeUser) {
      setNotes([])
      setEvents([])
      return
    }
    try {
      const savedNotes = localStorage.getItem(`aethercv_student_notes_${activeUser}`)
      setNotes(savedNotes ? JSON.parse(savedNotes) : [])
      const savedEvents = localStorage.getItem(`aethercv_student_events_${activeUser}`)
      setEvents(savedEvents ? JSON.parse(savedEvents) : [])
    } catch {
      setNotes([])
      setEvents([])
    }
  }, [activeUser])

  const handleUnlockVault = (e: React.FormEvent) => {
    e.preventDefault()
    const cleanId = loginId.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '')
    const cleanPin = loginPin.trim()
    if (!cleanId) {
      setAuthError('Please enter your Student Roll No or Username.')
      return
    }
    if (cleanPin.length < 4) {
      setAuthError('PIN must be at least 4 characters/digits.')
      return
    }
    const pinKey = `aethercv_vault_pin_${cleanId}`
    const expectedHash = hashPin(cleanId, cleanPin)
    const storedHash = localStorage.getItem(pinKey)

    if (storedHash && storedHash !== expectedHash) {
      setAuthError('Incorrect PIN for this Roll No / Username.')
      return
    }
    if (!storedHash) {
      localStorage.setItem(pinKey, expectedHash)
    }
    sessionStorage.setItem(SESSION_USER_KEY, cleanId)
    setActiveUser(cleanId)
    setLoginPin('')
    setAuthError(null)
  }

  const handleLockVault = () => {
    sessionStorage.removeItem(SESSION_USER_KEY)
    setActiveUser(null)
    setRevealedIds([])
    setLoginPin('')
  }

  const persistNotes = (next: StudentNote[]) => {
    setNotes(next)
    if (!activeUser) return
    try {
      localStorage.setItem(`aethercv_student_notes_${activeUser}`, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const persistEvents = (next: CalendarEvent[]) => {
    setEvents(next)
    if (!activeUser) return
    try {
      localStorage.setItem(`aethercv_student_events_${activeUser}`, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const addNote = () => {
    if (!title.trim() && !content.trim()) return
    const newNote: StudentNote = {
      id: `note-${Date.now()}`,
      title: title.trim() || 'Untitled Note',
      content: content.trim(),
      category,
      pinned: false,
      isSensitive: isSensitive || category === 'Vault / Passwords',
      updatedAt: new Date().toLocaleDateString(),
    }
    persistNotes([newNote, ...notes])
    setTitle('')
    setContent('')
    setIsSensitive(false)
  }

  const togglePin = (id: string) => {
    persistNotes(notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)))
  }

  const deleteNote = (id: string) => {
    persistNotes(notes.filter((n) => n.id !== id))
  }

  const copyNote = (n: StudentNote) => {
    navigator.clipboard?.writeText(n.content)
    setCopiedId(n.id)
    setTimeout(() => setCopiedId(null), 1500)
  }

  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase()
    return [...notes]
      .filter((n) => {
        const cOk = catFilter === 'All' || n.category === catFilter
        const qOk = !q || `${n.title} ${n.content} ${n.category}`.toLowerCase().includes(q)
        return cOk && qOk
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned))
  }, [notes, noteSearch, catFilter])

  // Calendar grid helpers
  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const monthLabel = viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })
  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const todayStr = toYMD(new Date())

  const addEvent = () => {
    if (!eventTitle.trim()) return
    const next: CalendarEvent = {
      id: `ev-${Date.now()}`,
      date: selectedDate,
      title: eventTitle.trim(),
      time: eventTime || '09:00',
      type: eventType,
    }
    persistEvents([...events, next])
    setEventTitle('')
  }

  const deleteEvent = (id: string) => {
    persistEvents(events.filter((e) => e.id !== id))
  }

  const selectedDayEvents = events.filter((e) => e.date === selectedDate)
  const upcomingEvents = [...events]
    .filter((e) => e.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6)

  if (!activeUser) {
    return (
      <div className="min-h-screen bg-[#07101F] text-slate-100 pt-28 pb-16 px-4 flex items-center justify-center">
        <form
          onSubmit={handleUnlockVault}
          className="w-full max-w-md rounded-3xl bg-[#0C162B]/95 border border-blue-500/25 p-7 shadow-2xl space-y-5"
        >
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#4D48E6] to-[#2662EB] flex items-center justify-center text-white mx-auto shadow-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-white">Private Student Notes &amp; Calendar</h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              Enter your Roll No / Username &amp; a 4-digit PIN. Each student gets an isolated vault — closing the tab auto-locks it on shared laptops.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200 font-semibold">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase text-sky-300">
                Student Roll No / Username
              </label>
              <input
                type="text"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="e.g. 2400033326 or shreyan"
                className="w-full px-4 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs sm:text-sm text-white focus:outline-none focus:border-blue-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase text-sky-300">
                Private Vault PIN (min 4 chars)
              </label>
              <input
                type="password"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                placeholder="Enter or create your PIN..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs sm:text-sm text-white focus:outline-none focus:border-blue-400"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] hover:opacity-95 text-white shadow-[0_0_20px_rgba(77,72,230,0.35)]"
          >
            Unlock / Create My Private Vault
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#07101F] text-slate-100 pt-24 pb-16 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
              <Lock className="w-3.5 h-3.5" />
              <span>Private Vault: @{activeUser} · Auto-Locks on Tab Close</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Student Notes &amp; Smart Calendar
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Store important notes, ERP credentials (masked), links, and track all your exams, OAs &amp; deadlines in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                activeTab === 'notes'
                  ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                  : 'bg-[#111D34] text-slate-300 border-blue-500/20'
              }`}
            >
              <StickyNote className="w-4 h-4" /> Notes ({notes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                activeTab === 'calendar'
                  ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                  : 'bg-[#111D34] text-slate-300 border-blue-500/20'
              }`}
            >
              <CalendarIcon className="w-4 h-4" /> Calendar ({events.length})
            </button>
            <button
              type="button"
              onClick={handleLockVault}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#111D34] hover:bg-[#162440] text-amber-300 border border-amber-400/35"
              title="Lock vault so another user on this laptop cannot view your notes"
            >
              <LogOut className="w-4 h-4" /> Lock &amp; Switch User
            </button>
          </div>
        </div>

        {/* TAB 1: PRIVATE NOTES */}
        {activeTab === 'notes' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Create Note Panel */}
            <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-3 h-fit">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-sky-300" /> New Local Note
              </h2>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title (e.g. ERP Login, Wi-Fi, Exam Formulas)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white focus:outline-none focus:border-blue-400"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StudentNote['category'])}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white"
              >
                <option value="General">General</option>
                <option value="Vault / Passwords">Vault / Passwords (Masked)</option>
                <option value="Exam Notes">Exam Notes</option>
                <option value="Links & IDs">Links &amp; IDs</option>
              </select>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your note, password, roll number, or important details..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white focus:outline-none focus:border-blue-400"
              />
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSensitive || category === 'Vault / Passwords'}
                  onChange={(e) => setIsSensitive(e.target.checked)}
                />
                Mask content by default (click eye icon to reveal)
              </label>
              <button
                type="button"
                onClick={addNote}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
              >
                Save Note Locally
              </button>
            </div>

            {/* Saved Notes Grid */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="Search notes..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#0C162B] border border-blue-500/25 text-xs text-white"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'General', 'Vault / Passwords', 'Exam Notes', 'Links & IDs'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCatFilter(c)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border ${
                        catFilter === c
                          ? 'bg-blue-600/35 border-blue-400 text-white'
                          : 'bg-[#111D34] border-blue-500/20 text-slate-300'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {filteredNotes.length === 0 ? (
                <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-10 text-center text-xs text-slate-400">
                  No notes yet. Create your first private local note on the left!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredNotes.map((n) => {
                    const isRevealed = !n.isSensitive || revealedIds.includes(n.id)
                    return (
                      <div
                        key={n.id}
                        className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                              {n.category}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => togglePin(n.id)}
                                className={`p-1.5 rounded-lg ${n.pinned ? 'text-sky-400' : 'text-slate-400 hover:text-white'}`}
                                title="Pin note"
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>
                              {n.isSensitive && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedIds((p) =>
                                      p.includes(n.id) ? p.filter((x) => x !== n.id) : [...p, n.id]
                                    )
                                  }
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-white"
                                  title="Reveal / Hide"
                                >
                                  {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => copyNote(n)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-300"
                                title="Copy content"
                              >
                                {copiedId === n.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteNote(n.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-400"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <h3 className="text-sm font-bold text-white">{n.title}</h3>
                          <p className="text-xs text-slate-300 whitespace-pre-wrap break-words font-mono bg-[#111D34] p-3 rounded-xl border border-blue-500/15">
                            {isRevealed ? n.content : '••••••••••••••••••••'}
                          </p>
                        </div>
                        <div className="text-[10px] text-slate-400">Saved locally · {n.updatedAt}</div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: INTERACTIVE CALENDAR & EVENTS */}
        {activeTab === 'calendar' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Monthly Calendar Grid */}
            <div className="lg:col-span-2 rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">{monthLabel}</h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewDate(new Date(year, month - 1, 1))}
                    className="p-2 rounded-xl bg-[#111D34] border border-blue-500/25 text-slate-300 hover:text-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date()
                      setViewDate(now)
                      setSelectedDate(toYMD(now))
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs font-semibold text-sky-300"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewDate(new Date(year, month + 1, 1))}
                    className="p-2 rounded-xl bg-[#111D34] border border-blue-500/25 text-slate-300 hover:text-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-mono text-slate-400">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1 font-bold">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-14 rounded-xl" />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const dayNum = i + 1
                  const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
                  const dayEvents = events.filter((e) => e.date === dateStr)
                  const isToday = dateStr === todayStr
                  const isSelected = dateStr === selectedDate

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => setSelectedDate(dateStr)}
                      className={`h-14 rounded-xl p-1.5 border flex flex-col items-center justify-between transition-all ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                          : isToday
                          ? 'bg-blue-600/25 border-blue-400 text-white'
                          : 'bg-[#111D34] border-blue-500/15 text-slate-200 hover:border-blue-400/50'
                      }`}
                    >
                      <span className="text-xs font-bold">{dayNum}</span>
                      {dayEvents.length > 0 && (
                        <span className="text-[9px] font-mono px-1.5 rounded-full bg-emerald-500/25 text-emerald-200">
                          {dayEvents.length} ev
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Selected Day Events + Add Event + Upcoming */}
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">Add Event on {selectedDate}</h3>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Event title (e.g. DBMS In-Sem, TCS OA)"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="time"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white"
                  />
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as CalendarEvent['type'])}
                    className="px-3 py-2 rounded-xl bg-[#111D34] border border-blue-500/25 text-xs text-white"
                  >
                    <option value="Exam">Exam</option>
                    <option value="OA / Interview">OA / Interview</option>
                    <option value="Assignment">Assignment</option>
                    <option value="Personal">Personal</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={addEvent}
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
                >
                  Add Event
                </button>

                {selectedDayEvents.length > 0 && (
                  <div className="pt-3 border-t border-blue-500/15 space-y-2">
                    <div className="text-[11px] font-bold text-sky-300">Events on {selectedDate}</div>
                    {selectedDayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#111D34] border border-blue-500/20 text-xs"
                      >
                        <div>
                          <div className="font-bold text-white">{ev.title}</div>
                          <div className="text-[10px] text-slate-400">
                            {ev.time} · {ev.type}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteEvent(ev.id)}
                          className="text-slate-400 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-5 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Upcoming Events
                </h3>
                {upcomingEvents.length === 0 ? (
                  <p className="text-xs text-slate-400">No upcoming events scheduled.</p>
                ) : (
                  upcomingEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#111D34] border border-blue-500/15 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">{ev.title}</div>
                        <div className="text-[10px] text-sky-300">
                          {ev.date} at {ev.time} · {ev.type}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
