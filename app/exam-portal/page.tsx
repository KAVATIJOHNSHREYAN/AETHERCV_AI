import type { Metadata } from 'next'
import { Suspense } from 'react'
import ExamPortalClient from '@/components/exam-portal/exam-portal-client'

export const metadata: Metadata = {
  title: 'KL ERP Exam Portal | AETHERCV AI',
  description:
    'Access End Exam Result, Exam Seating Room, In Sem Answer Scripts, and Take an Exam directly from your KL University ERP session.',
}

export default function ExamPortalPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07101F] pt-24 text-center text-slate-400">Loading Exam Portal...</div>}>
      <ExamPortalClient />
    </Suspense>
  )
}
