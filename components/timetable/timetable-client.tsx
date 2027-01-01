'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Calendar,
  Clock,
  LayoutGrid,
  List,
  LogIn,
  MapPin,
  Plus,
  RefreshCw,
  Users,
  X,
} from 'lucide-react'
import type { TimetableCell } from '@/app/api/timetable/route'

const KL_SLOTS = [
  { id: 'S1', time: '7:10-8:00 AM' },
  { id: 'S2', time: '8:00-8:50 AM' },
  { id: 'S3', time: '9:20-10:10 AM' },
  { id: 'S4', time: '10:10-11:00 AM' },
  { id: 'S5', time: '11:10 AM-12:00 PM' },
  { id: 'S6', time: '12:00-12:50 PM' },
  { id: 'S7', time: '1:00-1:50 PM' },
  { id: 'S8', time: '1:50-2:40 PM' },
  { id: 'S9', time: '2:50-3:40 PM' },
  { id: 'S10', time: '3:50-4:40 PM' },
  { id: 'S11', time: '4:40-5:30 PM' },
  { id: 'S12', time: '5:30-6:20 PM' },
]

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const
type DayKey = (typeof DAYS)[number]

interface SavedTimetable {
  id: string
  label: string
  matrix: Record<string, Record<string, TimetableCell | null>>
  fetchedAt: string
}

const TT_STORAGE_KEY = 'aethercv_erp_timetables_v1'

function getTodayKey(): DayKey {
  const idx = new Date().getDay() // 0=Sun, 1=Mon...6=Sat
  if (idx >= 1 && idx <= 6) return DAYS[idx - 1]
  return 'MON'
}

export default function TimetableClient({ embedded = false }: { embedded?: boolean }) {
  const [viewMode, setViewMode] = useState<'matrix' | 'day'>('matrix')
  const [selectedDay, setSelectedDay] = useState<DayKey>(() => getTodayKey())
  const [savedList, setSavedList] = useState<SavedTimetable[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const todayKey = getTodayKey()

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TT_STORAGE_KEY)
      if (raw) {
        const list: SavedTimetable[] = JSON.parse(raw)
        if (Array.isArray(list) && list.length > 0) {
          setSavedList(list)
          setActiveId(list[0].id)
          return
        }
      }
    } catch {
      // ignore
    }
    // Auto-sync if an ERP session exists
    syncFromErp()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const syncFromErp = async () => {
    setLoading(true)
    setError(null)
    try {
      const sessionId = localStorage.getItem('kl_erp_session_id') || ''
      if (!sessionId) {
        setError('Log in to KL ERP first to automatically load your live Weekly Timetable.')
        setLoading(false)
        return
      }
      const res = await fetch('/api/timetable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': sessionId,
        },
        body: JSON.stringify({ sessionId }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.message || 'Could not load timetable. Please re-login to KL ERP.')
        return
      }

      let studentLabel = 'My Timetable'
      try {
        const attRaw = localStorage.getItem('attendanceData')
        if (attRaw) {
          const att = JSON.parse(attRaw)
          if (att.username) studentLabel = att.username
        }
      } catch {
        // ignore
      }

      const entry: SavedTimetable = {
        id: studentLabel,
        label: studentLabel,
        matrix: data.matrix,
        fetchedAt: data.fetchedAt,
      }
      setSavedList((prev) => {
        const next = [entry, ...prev.filter((x) => x.id !== entry.id)].slice(0, 6)
        try {
          localStorage.setItem(TT_STORAGE_KEY, JSON.stringify(next))
        } catch {}
        return next
      })
      setActiveId(entry.id)
    } catch (e: any) {
      setError(e?.message || 'Network error while syncing timetable.')
    } finally {
      setLoading(false)
    }
  }

  const activeEntry = savedList.find((x) => x.id === activeId) || savedList[0] || null

  const dayClasses = useMemo(() => {
    if (!activeEntry) return []
    const row = activeEntry.matrix[selectedDay] || {}
    return KL_SLOTS.map((s) => row[s.id]).filter(Boolean) as TimetableCell[]
  }, [activeEntry, selectedDay])

  // Live college-hours timeline progress (7:10 AM to 6:20 PM)
  const timelinePct = useMemo(() => {
    const now = new Date()
    const mins = now.getHours() * 60 + now.getMinutes()
    const start = 7 * 60 + 10
    const end = 18 * 60 + 20
    if (mins <= start) return 0
    if (mins >= end) return 100
    return Math.round(((mins - start) / (end - start)) * 100)
  }, [])

  return (
    <div className={embedded ? 'mt-12 space-y-6' : 'min-h-screen bg-[#07101F] text-slate-100 pt-24 pb-16 px-3 sm:px-6'}>
      <div className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto space-y-6'}>
        {/* Header */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-6 space-y-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
                <Calendar className="w-3.5 h-3.5" />
                <span>Live KL ERP Schedule</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Weekly Timetable</h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Class schedules, classrooms, and timing breakdown — switch between Week Matrix and Day Schedule.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('day')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${
                  viewMode === 'day'
                    ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                    : 'bg-[#111D34] text-slate-300 border-blue-500/25'
                }`}
              >
                <List className="w-3.5 h-3.5" /> Day Schedule
              </button>
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border ${
                  viewMode === 'matrix'
                    ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                    : 'bg-[#111D34] text-slate-300 border-blue-500/25'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Week Matrix
              </button>
              <button
                type="button"
                onClick={syncFromErp}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#111D34] hover:bg-[#162440] text-sky-300 border border-blue-500/30"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Syncing...' : 'Refresh ERP'}
              </button>
            </div>
          </div>

          {/* Multi-Account / Friend Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-blue-500/15">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                <Users className="w-3.5 h-3.5" /> Timetables:
              </span>
              {savedList.map((item) => {
                const isCurr = item.id === activeEntry?.id
                return (
                  <div
                    key={item.id}
                    className={`inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-xl text-xs font-semibold border ${
                      isCurr
                        ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                        : 'bg-[#111D34] text-slate-300 border-blue-500/25'
                    }`}
                  >
                    <button type="button" onClick={() => setActiveId(item.id)}>
                      {item.label}
                    </button>
                    {savedList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = savedList.filter((x) => x.id !== item.id)
                          setSavedList(next)
                          localStorage.setItem(TT_STORAGE_KEY, JSON.stringify(next))
                        }}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#111D34] text-sky-300 border border-blue-500/30"
            >
              <Plus className="w-3.5 h-3.5" /> Add Friend / ERP Login
            </Link>
          </div>
        </div>

        {/* Error / Not Logged In Banner */}
        {error && (
          <div className="rounded-2xl bg-[#0C162B]/90 border border-amber-400/35 p-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-amber-200 font-semibold">{error}</p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white"
            >
              <LogIn className="w-3.5 h-3.5" /> Login to KL ERP
            </Link>
          </div>
        )}

        {/* VIEW 1: WEEK MATRIX */}
        {activeEntry && viewMode === 'matrix' && (
          <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-4 overflow-x-auto shadow-xl">
            <table className="w-full min-w-[980px] border-collapse text-xs">
              <thead>
                <tr>
                  <th className="p-3 text-left font-mono text-sky-300 border-b border-blue-500/20">DAY</th>
                  {KL_SLOTS.map((s) => (
                    <th key={s.id} className="p-2.5 text-center border-b border-blue-500/20">
                      <div className="font-mono font-bold text-indigo-300">{s.id}</div>
                      <div className="text-[10px] text-slate-400 font-normal whitespace-nowrap">{s.time}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day) => {
                  const isToday = day === todayKey
                  const row = activeEntry.matrix[day] || {}
                  return (
                    <tr
                      key={day}
                      className={`border-b border-blue-500/10 ${isToday ? 'bg-blue-600/10' : ''}`}
                    >
                      <td className="p-3 font-bold text-white whitespace-nowrap">
                        <div>{day}</div>
                        {isToday && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-600 text-white">
                            TODAY
                          </span>
                        )}
                      </td>
                      {KL_SLOTS.map((s) => {
                        const cell = row[s.id]
                        return (
                          <td key={s.id} className="p-1.5 align-top">
                            {cell ? (
                              <div className="p-2 rounded-xl bg-[#111D34] border border-blue-500/25 space-y-0.5 min-w-[115px]">
                                <div className="font-bold text-white text-[11px] line-clamp-2">
                                  {cell.course}
                                </div>
                                {cell.section && (
                                  <div className="text-[10px] text-slate-400">{cell.section}</div>
                                )}
                                {cell.room && (
                                  <div className="text-[10px] font-semibold text-sky-300">{cell.room}</div>
                                )}
                              </div>
                            ) : (
                              <div className="text-center text-slate-600 py-3">—</div>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 2: DAY SCHEDULE (CHRONOLOGICAL ORDER) */}
        {activeEntry && viewMode === 'day' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d) => {
                const cnt = KL_SLOTS.filter((s) => Boolean(activeEntry.matrix[d]?.[s.id])).length
                const active = selectedDay === d
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDay(d)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                      active
                        ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent'
                        : 'bg-[#0C162B] text-slate-300 border-blue-500/20'
                    }`}
                  >
                    <div>{d}</div>
                    <div className="text-[10px] opacity-80 font-normal">{cnt} classes</div>
                  </button>
                )
              })}
            </div>

            {dayClasses.length === 0 ? (
              <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-8 text-center text-xs text-slate-400">
                No classes scheduled on {selectedDay}.
              </div>
            ) : (
              <div className="space-y-3">
                {dayClasses.map((cls, idx) => (
                  <div
                    key={`${cls.slot}-${idx}`}
                    className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-4 flex flex-col sm:flex-row sm:items-center gap-4"
                  >
                    <div className="px-4 py-2.5 rounded-xl bg-[#111D34] border border-blue-500/25 text-center shrink-0 min-w-[110px]">
                      <div className="text-xs font-mono font-bold text-indigo-300">{cls.slot}</div>
                      <div className="text-[10px] text-slate-400">{cls.time}</div>
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm sm:text-base font-bold text-white">{cls.course}</h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                        {cls.section && <span>{cls.section}</span>}
                        {cls.room && (
                          <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                            <MapPin className="w-3.5 h-3.5" /> {cls.room}
                          </span>
                        )}
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                          {cls.type}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Live Class Timeline */}
        <div className="rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
              <Clock className="w-3.5 h-3.5" /> Live Class Timeline
            </span>
            <span className="text-slate-400 font-mono">
              {timelinePct === 100
                ? 'College hours completed for today'
                : timelinePct === 0
                ? 'Classes start at 7:10 AM (S1)'
                : `${timelinePct}% of college day completed`}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#111D34] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#4D48E6] to-emerald-500 rounded-full transition-all"
              style={{ width: `${timelinePct}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400">
            <span>7:10 AM (S1)</span>
            <span>10:10 AM (S4)</span>
            <span>1:00 PM (S7)</span>
            <span>3:50 PM (S10)</span>
            <span>6:20 PM (S12)</span>
          </div>
        </div>
      </div>
    </div>
  )
}
