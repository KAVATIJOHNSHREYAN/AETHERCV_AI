export interface RevisionCard {
  id: string
  source: 'Aptitude' | 'CS Fundamentals' | 'Custom'
  subject: string
  topic: string
  question: string
  correctAnswer: string
  explanation: string
  reason: 'wrong' | 'flagged' | 'custom'
  mastered: boolean
  addedAt: string
}

const DECK_STORAGE_KEY = 'aethercv_error_revision_deck_v1'

export function loadRevisionDeck(): RevisionCard[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(DECK_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveRevisionDeck(cards: RevisionCard[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(cards.slice(0, 200)))
  } catch {
    // ignore quota errors
  }
}

export function logMistakeToRevisionDeck(
  card: Omit<RevisionCard, 'id' | 'mastered' | 'addedAt'>
): void {
  if (typeof window === 'undefined') return
  const existing = loadRevisionDeck()
  const dup = existing.find(
    (c) => c.question.trim().toLowerCase() === card.question.trim().toLowerCase()
  )
  if (dup) {
    // Reset to needs_review if missed again
    const updated = existing.map((c) =>
      c.id === dup.id ? { ...c, mastered: false, reason: card.reason } : c
    )
    saveRevisionDeck(updated)
    return
  }
  const next: RevisionCard = {
    ...card,
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    mastered: false,
    addedAt: new Date().toISOString(),
  }
  saveRevisionDeck([next, ...existing])
}
