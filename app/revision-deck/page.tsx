import RevisionDeckClient from '@/components/revision-deck/revision-deck-client'

export const metadata = {
  title: 'Smart Error Log & Flashcard Revision Deck | AETHERCV AI',
  description:
    'Automatically review every wrong and flagged question from Aptitude & Core CS as interactive spaced-repetition flashcards.',
}

export default function RevisionDeckPage() {
  return <RevisionDeckClient />
}
