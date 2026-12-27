export type PortfolioTemplateId =
  | 'obsidian-cyber'
  | 'minimal-editorial'
  | 'bento-grid'
  | 'terminal-dev'
  | 'gradient-aurora'
  | 'executive-split'
  | 'brutalist-bold'
  | 'academic-research'

export type PortfolioSectionKey =
  | 'hero'
  | 'about'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'education'
  | 'certifications'
  | 'contact'

export interface PortfolioExperience {
  id: string
  role: string
  company: string
  location: string
  startDate: string
  endDate: string
  description: string
  highlights: string[]
}

export interface PortfolioProject {
  id: string
  name: string
  description: string
  techStack: string[]
  liveUrl: string
  repoUrl: string
  stars?: number
  language?: string
  featured: boolean
}

export interface PortfolioEducation {
  id: string
  degree: string
  institution: string
  period: string
  gpa?: string
  details?: string
}

export interface PortfolioCertification {
  id: string
  name: string
  issuer: string
  year: string
  url?: string
}

export interface PortfolioSkillGroup {
  id: string
  category: string
  items: string[]
}

export interface PortfolioData {
  personal: {
    fullName: string
    headline: string
    tagline: string
    bio: string
    email: string
    phone: string
    location: string
    avatarUrl: string
    availabilityBadge: string
    resumeUrl: string
  }
  socials: {
    github: string
    linkedin: string
    twitter: string
    website: string
  }
  skills: PortfolioSkillGroup[]
  experience: PortfolioExperience[]
  projects: PortfolioProject[]
  education: PortfolioEducation[]
  certifications: PortfolioCertification[]
}

export interface PortfolioConfig {
  templateId: PortfolioTemplateId
  accentColor: string
  colorMode: 'dark' | 'light'
  fontPair: string
  borderRadius: 'sharp' | 'rounded' | 'pill'
  animations: boolean
  sections: Record<PortfolioSectionKey, boolean>
}

export interface TemplateMeta {
  id: PortfolioTemplateId
  name: string
  badge: string
  description: string
  defaultMode: 'dark' | 'light'
  defaultAccent: string
  previewGradient: string
}

export const PORTFOLIO_TEMPLATES: TemplateMeta[] = [
  {
    id: 'obsidian-cyber',
    name: 'Obsidian Cyber',
    badge: 'Flagship',
    description: 'Deep obsidian canvas with neon glassmorphism, ambient glow, and floating navbar.',
    defaultMode: 'dark',
    defaultAccent: '#4D48E6',
    previewGradient: 'linear-gradient(135deg, #07101F 0%, #1E3A8A 55%, #4D48E6 100%)',
  },
  {
    id: 'bento-grid',
    name: 'Bento Grid Pro',
    badge: 'Popular',
    description: 'Apple & Linear-inspired modular bento cards with crisp borders and hover lift.',
    defaultMode: 'dark',
    defaultAccent: '#2662EB',
    previewGradient: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #2662EB 100%)',
  },
  {
    id: 'minimal-editorial',
    name: 'Minimal Editorial',
    badge: 'Clean',
    description: 'High-contrast magazine typography with generous whitespace and sharp grids.',
    defaultMode: 'light',
    defaultAccent: '#111827',
    previewGradient: 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 60%, #94A3B8 100%)',
  },
  {
    id: 'terminal-dev',
    name: 'Terminal Hacker',
    badge: 'Dev Favorite',
    description: 'Monospace IDE aesthetic with command-line prompt hero and syntax highlights.',
    defaultMode: 'dark',
    defaultAccent: '#10B981',
    previewGradient: 'linear-gradient(135deg, #050B0A 0%, #064E3B 60%, #10B981 100%)',
  },
  {
    id: 'gradient-aurora',
    name: 'Aurora Glass',
    badge: 'Creative',
    description: 'Vibrant multi-stop aurora mesh backdrop with frosted glassmorphic sections.',
    defaultMode: 'dark',
    defaultAccent: '#8B5CF6',
    previewGradient: 'linear-gradient(135deg, #1E1B4B 0%, #4C1D95 50%, #06B6D4 100%)',
  },
  {
    id: 'executive-split',
    name: 'Executive Split',
    badge: 'Senior',
    description: 'Sticky left profile sidebar paired with a scrollable right-hand showcase.',
    defaultMode: 'dark',
    defaultAccent: '#3B82F6',
    previewGradient: 'linear-gradient(135deg, #0B1120 0%, #1D4ED8 100%)',
  },
  {
    id: 'brutalist-bold',
    name: 'Neo-Brutalist',
    badge: 'Bold',
    description: 'Thick borders, offset hard shadows, and unapologetically bold geometric cards.',
    defaultMode: 'light',
    defaultAccent: '#F59E0B',
    previewGradient: 'linear-gradient(135deg, #FEF3C7 0%, #F59E0B 60%, #111827 100%)',
  },
  {
    id: 'academic-research',
    name: 'Academic & AI',
    badge: 'Research',
    description: 'Structured scholarly layout tailored for AI/ML researchers, students, and fellows.',
    defaultMode: 'light',
    defaultAccent: '#2563EB',
    previewGradient: 'linear-gradient(135deg, #EFF6FF 0%, #BFDBFE 55%, #2563EB 100%)',
  },
]

export const ACCENT_PRESETS = [
  { name: 'Crimson Red', value: '#DC2626' },
  { name: 'Aether Indigo', value: '#4D48E6' },
  { name: 'Electric Blue', value: '#2662EB' },
  { name: 'Cyan Pulse', value: '#06B6D4' },
  { name: 'Emerald Code', value: '#10B981' },
  { name: 'Violet Glow', value: '#8B5CF6' },
  { name: 'Amber Gold', value: '#F59E0B' },
  { name: 'Rose Accent', value: '#EC4899' },
  { name: 'Sky Azure', value: '#38BDF8' },
  { name: 'Obsidian Ink', value: '#111827' },
]

export const FONT_PAIRS = [
  {
    id: 'inter-mono',
    label: 'Inter + JetBrains Mono',
    heading: "'Inter', sans-serif",
    body: "'Inter', sans-serif",
    mono: "'JetBrains Mono', monospace",
    googleUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap',
  },
  {
    id: 'space-inter',
    label: 'Space Grotesk + Inter',
    heading: "'Space Grotesk', sans-serif",
    body: "'Inter', sans-serif",
    mono: "'JetBrains Mono', monospace",
    googleUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;600;700&display=swap',
  },
  {
    id: 'jakarta-fira',
    label: 'Plus Jakarta Sans + Fira Code',
    heading: "'Plus Jakarta Sans', sans-serif",
    body: "'Plus Jakarta Sans', sans-serif",
    mono: "'Fira Code', monospace",
    googleUrl: 'https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap',
  },
  {
    id: 'outfit-dm',
    label: 'Outfit + DM Sans',
    heading: "'Outfit', sans-serif",
    body: "'DM Sans', sans-serif",
    mono: "'JetBrains Mono', monospace",
    googleUrl: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=JetBrains+Mono:wght@400;600&family=Outfit:wght@500;600;700;800&display=swap',
  },
  {
    id: 'playfair-inter',
    label: 'Playfair Display + Inter',
    heading: "'Playfair Display', serif",
    body: "'Inter', sans-serif",
    mono: "'JetBrains Mono', monospace",
    googleUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Playfair+Display:wght@600;700;800&display=swap',
  },
  {
    id: 'jetbrains-all',
    label: 'JetBrains Mono (Full Dev)',
    heading: "'JetBrains Mono', monospace",
    body: "'JetBrains Mono', monospace",
    mono: "'JetBrains Mono', monospace",
    googleUrl: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap',
  },
]

export const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
  personal: {
    fullName: 'Alex Rivera',
    headline: 'Full-Stack AI Engineer & Systems Architect',
    tagline: 'Building resilient cloud-native platforms, LLM workflows, and high-craft developer tools.',
    bio: 'Software engineer passionate about turning complex distributed systems and AI research into fast, intuitive products. Experienced in TypeScript, Next.js, Python, and scalable cloud infrastructure.',
    email: 'alex.rivera@example.com',
    phone: '+1 (555) 234-5678',
    location: 'San Francisco, CA (Remote Friendly)',
    avatarUrl: '',
    availabilityBadge: 'Open to Full-Time & Consulting',
    resumeUrl: '',
  },
  socials: {
    github: 'https://github.com/alexrivera',
    linkedin: 'https://linkedin.com/in/alexrivera',
    twitter: 'https://x.com/alexrivera',
    website: 'https://alexrivera.dev',
  },
  skills: [
    {
      id: 'sk-1',
      category: 'Languages',
      items: ['TypeScript', 'Python', 'Go', 'SQL', 'Rust'],
    },
    {
      id: 'sk-2',
      category: 'Frontend & UI',
      items: ['Next.js 15', 'React', 'Tailwind CSS', 'Framer Motion', 'GraphQL'],
    },
    {
      id: 'sk-3',
      category: 'Backend & AI',
      items: ['Node.js', 'FastAPI', 'PostgreSQL', 'Redis', 'LangChain', 'OpenAI / Gemini APIs'],
    },
    {
      id: 'sk-4',
      category: 'Cloud & DevOps',
      items: ['AWS', 'Docker', 'Kubernetes', 'Vercel', 'GitHub Actions'],
    },
  ],
  experience: [
    {
      id: 'exp-1',
      role: 'Senior Software Engineer',
      company: 'NovaScale AI',
      location: 'San Francisco, CA',
      startDate: 'Jan 2024',
      endDate: 'Present',
      description: 'Leading core inference platform and developer experience for enterprise AI workflows.',
      highlights: [
        'Architected a multi-tenant streaming API handling 12M+ monthly requests with 99.98% uptime.',
        'Reduced p95 latency by 42% using edge caching and adaptive request batching.',
        'Mentored 4 engineers and established automated CI/CD preview environments.',
      ],
    },
    {
      id: 'exp-2',
      role: 'Full-Stack Engineer',
      company: 'CloudPulse Systems',
      location: 'Remote',
      startDate: 'Jun 2022',
      endDate: 'Dec 2023',
      description: 'Built real-time observability dashboards and billing pipelines.',
      highlights: [
        'Shipped a Next.js + WebSockets telemetry UI adopted by 1,800+ engineering teams.',
        'Cut cloud compute costs by 28% by migrating batch jobs to serverless workers.',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'AetherFlow Studio',
      description: 'Visual node-based LLM workflow orchestrator with real-time token streaming, prompt versioning, and one-click edge deployment.',
      techStack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
      liveUrl: 'https://aetherflow.demo.dev',
      repoUrl: 'https://github.com/alexrivera/aetherflow',
      stars: 428,
      language: 'TypeScript',
      featured: true,
    },
    {
      id: 'proj-2',
      name: 'PulseDB Edge',
      description: 'Lightweight distributed key-value cache with automatic geo-replication and sub-5ms read latency.',
      techStack: ['Go', 'gRPC', 'Redis Protocol', 'Docker'],
      liveUrl: 'https://pulsedb.demo.dev',
      repoUrl: 'https://github.com/alexrivera/pulsedb',
      stars: 215,
      language: 'Go',
      featured: true,
    },
    {
      id: 'proj-3',
      name: 'DevLens CLI',
      description: 'AI-powered code review and architecture analyzer that runs directly in GitHub Actions.',
      techStack: ['Python', 'FastAPI', 'GitHub API', 'Docker'],
      liveUrl: '',
      repoUrl: 'https://github.com/alexrivera/devlens-cli',
      stars: 164,
      language: 'Python',
      featured: false,
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'National Institute of Technology',
      period: '2018 – 2022',
      gpa: '9.1 / 10.0',
      details: 'Focus on Distributed Systems, Machine Learning, and Compiler Design.',
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'AWS Certified Solutions Architect – Associate',
      issuer: 'Amazon Web Services',
      year: '2024',
      url: '',
    },
    {
      id: 'cert-2',
      name: 'Google Cloud Professional Machine Learning Engineer',
      issuer: 'Google Cloud',
      year: '2023',
      url: '',
    },
  ],
}

export const DEFAULT_PORTFOLIO_CONFIG: PortfolioConfig = {
  templateId: 'obsidian-cyber',
  accentColor: '#4D48E6',
  colorMode: 'dark',
  fontPair: 'space-inter',
  borderRadius: 'rounded',
  animations: true,
  sections: {
    hero: true,
    about: true,
    skills: true,
    experience: true,
    projects: true,
    education: true,
    certifications: true,
    contact: true,
  },
}
