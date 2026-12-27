export interface GradeOption {
  label: string
  points: number
  description: string
}

export interface CourseItem {
  id: string
  name: string
  credits: number
  gradePoints: number
}

export interface SemesterItem {
  id: string
  name: string
  credits: number
  sgpa: number
}

export interface PlacementCutoffTier {
  cutoff: number
  title: string
  badge: string
  companies: string
}

export const GRADE_SCALE_10: GradeOption[] = [
  { label: 'O (10)', points: 10, description: 'Outstanding' },
  { label: 'A+ (9)', points: 9, description: 'Excellent' },
  { label: 'A (8)', points: 8, description: 'Very Good' },
  { label: 'B+ (7)', points: 7, description: 'Good' },
  { label: 'B (6)', points: 6, description: 'Above Average' },
  { label: 'C (5)', points: 5, description: 'Average' },
  { label: 'P (4)', points: 4, description: 'Pass' },
  { label: 'F (0)', points: 0, description: 'Fail / Backlog' },
]

export const PLACEMENT_CUTOFFS: PlacementCutoffTier[] = [
  {
    cutoff: 6.5,
    title: 'Core & Mass Recruiters',
    badge: '6.5+ CGPA',
    companies: 'TCS Ninja, Infosys, Wipro, Cognizant, Capgemini',
  },
  {
    cutoff: 7.0,
    title: 'Consulting & Digital Roles',
    badge: '7.0+ CGPA',
    companies: 'Deloitte, Accenture, TCS Digital, Infosys SP, PwC',
  },
  {
    cutoff: 7.5,
    title: 'Product & FinTech',
    badge: '7.5+ CGPA',
    companies: 'JP Morgan, Cisco, Zoho, Razorpay, PayPal, Oracle',
  },
  {
    cutoff: 8.0,
    title: 'Tier-1 Product & Core',
    badge: '8.0+ CGPA',
    companies: 'Amazon, Microsoft, Adobe, Qualcomm, Salesforce',
  },
  {
    cutoff: 8.5,
    title: 'Dream / Elite & Quant',
    badge: '8.5+ CGPA',
    companies: 'Google, Atlassian, Goldman Sachs, DE Shaw, NVIDIA',
  },
]

export const DEFAULT_COURSES: CourseItem[] = [
  { id: 'c1', name: 'Data Structures & Algorithms', credits: 4, gradePoints: 9 },
  { id: 'c2', name: 'Operating Systems', credits: 4, gradePoints: 8 },
  { id: 'c3', name: 'Database Management Systems', credits: 4, gradePoints: 9 },
  { id: 'c4', name: 'Computer Networks', credits: 3, gradePoints: 8 },
  { id: 'c5', name: 'Software Engineering Lab', credits: 2, gradePoints: 10 },
  { id: 'c6', name: 'Discrete Mathematics', credits: 3, gradePoints: 8 },
]

export const DEFAULT_SEMESTERS: SemesterItem[] = [
  { id: 's1', name: 'Semester 1', credits: 20, sgpa: 7.8 },
  { id: 's2', name: 'Semester 2', credits: 21, sgpa: 8.1 },
  { id: 's3', name: 'Semester 3', credits: 22, sgpa: 7.6 },
  { id: 's4', name: 'Semester 4', credits: 21, sgpa: 8.2 },
]
