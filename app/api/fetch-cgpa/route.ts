import { NextRequest, NextResponse } from 'next/server'
import { fetchCgpaFromErp, ScraperSession } from '@/lib/scraper'
import { decodeSession } from '@/lib/session'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const sessionId = request.headers.get('x-session-id') || body.sessionId

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'No active KL ERP session found. Please login via ERP Login first.' },
        { status: 401 }
      )
    }

    let session: ScraperSession
    try {
      session = decodeSession(sessionId)
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired ERP session. Please login again.' },
        { status: 401 }
      )
    }

    const result = await fetchCgpaFromErp(session)
    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to fetch CGPA from KL ERP.' },
      { status: 500 }
    )
  }
}
