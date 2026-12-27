import { NextRequest, NextResponse } from 'next/server'
import { ExamPortalSectionId, fetchExamPortalData, ScraperSession } from '@/lib/scraper'
import { decodeSession } from '@/lib/session'

const VALID_SECTIONS: ExamPortalSectionId[] = [
  'end-exam-result',
  'exam-seating-room',
  'in-sem-answer-scripts',
  'take-an-exam',
]

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const section = body.section as ExamPortalSectionId
    const sessionId = request.headers.get('x-session-id') || body.sessionId

    if (!VALID_SECTIONS.includes(section)) {
      return NextResponse.json(
        { success: false, message: 'Invalid exam portal section.' },
        { status: 400 }
      )
    }

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'Please log in to KL ERP first to access Exam Section.' },
        { status: 401 }
      )
    }

    let session: ScraperSession
    try {
      session = decodeSession(sessionId)
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired KL ERP session. Please log in again.' },
        { status: 401 }
      )
    }

    const result = await fetchExamPortalData(session, section)
    return NextResponse.json(result, { status: result.success ? 200 : 401 })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to load Exam Portal section.' },
      { status: 500 }
    )
  }
}
