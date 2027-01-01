import { NextRequest, NextResponse } from 'next/server'
import * as cheerio from 'cheerio'
import { decodeSession } from '@/lib/session'

export interface TimetableCell {
  slot: string
  time: string
  course: string
  section: string
  room: string
  type: string
  raw: string
}

export const KL_SLOTS: { id: string; time: string }[] = [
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

function parseCellText(raw: string, slotId: string, time: string): TimetableCell | null {
  const cleaned = raw.replace(/\s+/g, ' ').trim()
  if (!cleaned || cleaned === '-' || cleaned === '--' || /^free$/i.test(cleaned)) return null

  const roomMatch = cleaned.match(/(?:Room\s*[:#-]?\s*)?([A-Z]\d{3}[A-Z0-9]*)/i)
  const secMatch = cleaned.match(/\b(S-\d+|Sec\s*\d+)\b/i)
  const typeMatch = cleaned.match(/\b(Lecture|Tutorial|Practical|Skill|Skilling|L|T|P|S)\b/i)

  const course = cleaned
    .replace(/(?:Room\s*[:#-]?\s*)?[A-Z]\d{3}[A-Z0-9]*/gi, '')
    .replace(/\b(S-\d+|Sec\s*\d+)\b/gi, '')
    .replace(/[-|()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return {
    slot: slotId,
    time,
    course: course || cleaned,
    section: secMatch ? secMatch[1].toUpperCase() : '',
    room: roomMatch ? `Room ${roomMatch[1].toUpperCase()}` : '',
    type: typeMatch ? typeMatch[1] : 'Class',
    raw: cleaned,
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const sessionId = request.headers.get('x-session-id') || body.sessionId

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'Please log in to KL ERP first to sync your Weekly Timetable.' },
        { status: 401 }
      )
    }

    let session: any
    try {
      session = decodeSession(sessionId)
    } catch {
      return NextResponse.json(
        { success: false, message: 'KL ERP session expired. Please log in again.' },
        { status: 401 }
      )
    }

    const academicYear = String(body.academicYear || '29')
    const semesterId = String(body.semesterId || '2')

    const cookieHeader = Array.isArray(session.cookies)
      ? session.cookies
          .map((c: any) => (typeof c === 'string' ? c.split(';')[0] : `${c.name}=${c.value}`))
          .join('; ')
      : typeof session.cookies === 'string'
      ? session.cookies
      : ''

    const ua =
      session.userAgent ||
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

    const exactUrl = `https://newerp.kluniversity.in/index.php?r=timetables%2Funiversitymasteracademictimetableview%2Findividualstudenttimetableget&UniversityMasterAcademicTimetableView%5Bacademicyear%5D=${encodeURIComponent(academicYear)}&UniversityMasterAcademicTimetableView%5Bsemesterid%5D=${encodeURIComponent(semesterId)}`

    const res = await fetch(exactUrl, {
      headers: {
        Cookie: cookieHeader,
        'User-Agent': ua,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    })

    const html = res.ok ? await res.text() : ''
    if (!html || /LoginForm\[username\]/i.test(html) || !/<table/i.test(html)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Could not read timetable table from KL ERP (session may have expired). Please re-login to ERP.',
        },
        { status: 401 }
      )
    }

    const $ = cheerio.load(html)
    const matrix: Record<string, Record<string, TimetableCell | null>> = {}
    DAYS.forEach((d) => {
      matrix[d] = {}
    })

    let parsedCount = 0
    $('table tr').each((_, tr) => {
      const cells = $(tr)
        .find('th, td')
        .map((__, td) => $(td).text().replace(/\s+/g, ' ').trim())
        .get()
      if (cells.length < 2) return

      const dayCandidate = cells[0].toUpperCase().slice(0, 3)
      const matchedDay = DAYS.find((d) => dayCandidate === d)
      if (!matchedDay) return

      for (let i = 1; i < cells.length && i <= KL_SLOTS.length; i++) {
        const slotMeta = KL_SLOTS[i - 1]
        const parsed = parseCellText(cells[i], slotMeta.id, slotMeta.time)
        if (parsed) {
          matrix[matchedDay][slotMeta.id] = parsed
          parsedCount++
        }
      }
    })

    return NextResponse.json({
      success: true,
      parsedCount,
      slots: KL_SLOTS,
      days: DAYS,
      matrix,
      fetchedAt: new Date().toISOString(),
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to fetch KL ERP timetable.' },
      { status: 500 }
    )
  }
}
