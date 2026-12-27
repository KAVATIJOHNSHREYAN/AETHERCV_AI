import { AppFaqSection } from '@/components/app-faq-section'

export const metadata = {
  title: 'FAQs & Help Center | AETHERCV AI',
  description:
    'Frequently Asked Questions covering KL University LTPS Attendance, ERP Sync, AI Interviewer, 98-Topic Aptitude Prep, Coding Optimizer, Resume Suite, and Portfolio Deployment.',
}

export default function FaqsPage() {
  return (
    <div className="min-h-screen pt-20 pb-12 px-4">
      <AppFaqSection />
    </div>
  )
}
