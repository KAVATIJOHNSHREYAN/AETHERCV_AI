import {
  COMPANY_TIERS,
  CodingAnalysisResult,
  CodingProfileInput,
  DSA_TOPICS,
  TopicGapResult,
  WeeklyRoadmapItem,
} from './types'

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)))
}

export function analyzeCodingProfile(input: CodingProfileInput): CodingAnalysisResult {
  const benchmark = COMPANY_TIERS.find((t) => t.id === input.targetTier) || COMPANY_TIERS[0]
  const totalSolved = Math.max(0, input.easySolved + input.mediumSolved + input.hardSolved)

  // 1. Volume Score (25%)
  const volumeScore = clamp((totalSolved / benchmark.targetTotal) * 100)

  // 2. Difficulty Depth Score (30%) — Medium + Hard weighted
  const medRatio = Math.min(1, input.mediumSolved / Math.max(1, benchmark.targetMedium))
  const hardRatio = Math.min(1, input.hardSolved / Math.max(1, benchmark.targetHard))
  const difficultyScore = clamp((medRatio * 0.6 + hardRatio * 0.4) * 100)

  // 3. Contest Rating Score (15%)
  const ratingScore =
    input.contestRating > 0
      ? clamp(((input.contestRating - 1000) / Math.max(1, benchmark.targetRating - 1000)) * 100)
      : 35

  // 4. Topic Coverage & Heatmap (30%)
  const topicGaps: TopicGapResult[] = DSA_TOPICS.map((topic) => {
    const solved = Math.max(0, input.topicSolved[topic.id] || 0)
    const target = benchmark.topicTargets[topic.id]
    const percentage = clamp((solved / Math.max(1, target)) * 100)

    let status: TopicGapResult['status'] = 'critical'
    if (percentage >= 85) status = 'strong'
    else if (percentage >= 60) status = 'on-track'
    else if (percentage >= 35) status = 'needs-work'

    return {
      id: topic.id,
      name: topic.name,
      shortName: topic.shortName,
      solved,
      target,
      percentage,
      status,
    }
  })

  const topicCoverageScore = clamp(
    topicGaps.reduce((acc, t) => acc + t.percentage, 0) / Math.max(1, topicGaps.length)
  )

  const overallScore = clamp(
    volumeScore * 0.25 + difficultyScore * 0.3 + ratingScore * 0.15 + topicCoverageScore * 0.3
  )

  let tierLabel = 'Early Foundation'
  let verdict = `Build core pattern fluency before targeting ${benchmark.name} technical loops.`
  if (overallScore >= 85) {
    tierLabel = 'Interview Ready'
    verdict = `Strong signal for ${benchmark.name}. Focus on timed mocks and edge-case speed.`
  } else if (overallScore >= 68) {
    tierLabel = 'Competitive Candidate'
    verdict = `Close to ${benchmark.name} bar. Closing your top 3 topic gaps will unlock consistent offers.`
  } else if (overallScore >= 48) {
    tierLabel = 'Developing Signal'
    verdict = `Solid base, but ${benchmark.name} interviews require deeper Medium/Hard mastery in core topics.`
  }

  // Sort weakest topics first for roadmap
  const sortedByGap = [...topicGaps].sort((a, b) => a.percentage - b.percentage)
  const weeklyPace = Math.max(5, Math.min(25, Math.round((input.weeklyHours || 10) * 1.4)))

  const roadmap: WeeklyRoadmapItem[] = sortedByGap.slice(0, 6).map((gap, index) => ({
    week: index + 1,
    focusTopic: gap.name,
    goal: `Raise ${gap.shortName} from ${gap.solved} to ${Math.min(gap.target, gap.solved + Math.max(6, Math.ceil((gap.target - gap.solved) * 0.6)))} solved`,
    problemTarget: weeklyPace,
    drillType:
      gap.id === 'system-design'
        ? '2 LLD / HLD case studies + concurrency drills'
        : index < 2
        ? 'Pattern recognition + 70% Medium / 30% Hard'
        : 'Timed 35-min problem sets + complexity review',
    deliverable: `Master top 3 templates in ${gap.shortName} and write clean notes`,
  }))

  // Add Weeks 7-8 mock & contest consolidation
  roadmap.push(
    {
      week: 7,
      focusTopic: 'Mixed Timed Virtual Contests',
      goal: `Simulate ${benchmark.name} 45-min coding rounds under pressure`,
      problemTarget: weeklyPace,
      drillType: '2 LeetCode/Codeforces virtual contests + upsolving',
      deliverable: 'Solve 3/4 contest problems within 75 minutes',
    },
    {
      week: 8,
      focusTopic: 'Company-Tagged Revision & Mock Loops',
      goal: 'Re-solve missed Hard/Medium problems without hints',
      problemTarget: Math.max(8, Math.round(weeklyPace * 0.8)),
      drillType: 'Spaced repetition on Blind 75 / NeetCode 150 + mock interviews',
      deliverable: `Ready for ${benchmark.name} onsite & OA loops`,
    }
  )

  const strengths = topicGaps
    .filter((t) => t.status === 'strong' || t.status === 'on-track')
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 3)
    .map((t) => `${t.name} (${t.percentage}% of ${benchmark.name} benchmark)`)

  const priorityActions: string[] = []
  if (input.hardSolved < benchmark.targetHard) {
    priorityActions.push(
      `Solve ${benchmark.targetHard - input.hardSolved} more Hard problems to match ${benchmark.name} bar (${benchmark.targetHard} target).`
    )
  }
  if (sortedByGap[0]) {
    priorityActions.push(
      `Prioritize ${sortedByGap[0].name} first — currently your largest gap at ${sortedByGap[0].percentage}%.`
    )
  }
  if (input.contestRating < benchmark.targetRating) {
    priorityActions.push(
      `Join weekly LeetCode/Codeforces contests to push rating from ${input.contestRating || 'Unrated'} toward ${benchmark.targetRating}+.`
    )
  }

  return {
    overallScore,
    tierLabel,
    verdict,
    totalSolved,
    volumeScore,
    difficultyScore,
    ratingScore,
    topicCoverageScore,
    topicGaps,
    roadmap,
    strengths: strengths.length ? strengths : ['Consistent foundation — ready to scale topic depth.'],
    priorityActions,
  }
}
