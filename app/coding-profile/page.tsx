import type { Metadata } from 'next'
import CodingProfileClient from '@/components/coding-profile/coding-profile-client'

export const metadata: Metadata = {
  title: 'Coding Profile & DSA Optimizer | AETHERCV AI',
  description:
    'Evaluate LeetCode, Codeforces, and HackerRank readiness against FAANG, Product, and Startup tiers with topic gap heatmaps, Blind 75 / NeetCode 150 tracker, and an 8-week roadmap.',
}

export default function CodingProfilePage() {
  return <CodingProfileClient />
}
