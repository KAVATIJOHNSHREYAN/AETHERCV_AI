import type { Metadata } from 'next'
import CgpaCalculatorClient from '@/components/cgpa-calculator/cgpa-calculator-client'

export const metadata: Metadata = {
  title: 'CGPA / SGPA & Placement Cutoff Calculator | AETHERCV AI',
  description:
    'Calculate current SGPA and cumulative CGPA, convert to percentage, and predict exact grades needed in upcoming semesters to clear 7.0, 7.5, 8.0, and 8.5 campus placement cutoffs.',
}

export default function CgpaCalculatorPage() {
  return <CgpaCalculatorClient />
}
