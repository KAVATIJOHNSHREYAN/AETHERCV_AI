import type { Metadata } from 'next'
import PortfolioBuilderClient from '@/components/portfolio-builder/portfolio-builder-client'

export const metadata: Metadata = {
  title: 'AI Portfolio Website Generator & Deployer | AETHERCV AI',
  description:
    'Turn your Resume Builder and GitHub data into a customizable personal portfolio website with 8 templates, direct GitHub push, and live Vercel deployment.',
}

export default function PortfolioBuilderPage() {
  return <PortfolioBuilderClient />
}
