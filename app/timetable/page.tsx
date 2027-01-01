import TimetableClient from '@/components/timetable/timetable-client'

export const metadata = {
  title: 'Weekly Timetable (Week Matrix & Day Schedule) | AETHERCV AI',
  description:
    'Live KL ERP Weekly Timetable with Week Matrix, chronological Day Schedule, room numbers, and multi-account friend switching.',
}

export default function TimetablePage() {
  return <TimetableClient />
}
