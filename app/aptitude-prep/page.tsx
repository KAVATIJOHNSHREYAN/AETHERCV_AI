import type { Metadata } from 'next'
import AptitudePrepClient from '@/components/aptitude-prep/aptitude-prep-client'

export const metadata: Metadata = {
  title: 'Aptitude, Reasoning & Verbal Prep | AETHERCV AI',
  description:
    'Prepare for campus placements and tech interviews with Quantitative Aptitude, Logical Reasoning, and Verbal Ability shortcut tricks, practice quizzes, and a 6-week roadmap.',
}

export default function AptitudePrepPage() {
  return <AptitudePrepClient />
}
