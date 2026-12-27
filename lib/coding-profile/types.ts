export type CompanyTierId = 'faang' | 'product' | 'startup' | 'service'

export type DsaTopicId =
  | 'arrays-hashing'
  | 'two-pointers'
  | 'stacks-linked-lists'
  | 'binary-search'
  | 'trees-tries'
  | 'graphs'
  | 'dynamic-programming'
  | 'greedy-intervals'
  | 'backtracking'
  | 'system-design'

export interface DsaTopicMeta {
  id: DsaTopicId
  name: string
  shortName: string
  description: string
}

export interface CompanyTierBenchmark {
  id: CompanyTierId
  name: string
  badge: string
  examples: string
  targetTotal: number
  targetMedium: number
  targetHard: number
  targetRating: number
  topicTargets: Record<DsaTopicId, number>
}

export interface CodingProfileInput {
  leetcodeHandle: string
  codeforcesHandle: string
  hackerrankHandle: string
  targetTier: CompanyTierId
  easySolved: number
  mediumSolved: number
  hardSolved: number
  contestRating: number
  weeklyHours: number
  topicSolved: Record<DsaTopicId, number>
}

export interface TopicGapResult {
  id: DsaTopicId
  name: string
  shortName: string
  solved: number
  target: number
  percentage: number
  status: 'strong' | 'on-track' | 'needs-work' | 'critical'
}

export interface WeeklyRoadmapItem {
  week: number
  focusTopic: string
  goal: string
  problemTarget: number
  drillType: string
  deliverable: string
}

export interface CodingAnalysisResult {
  overallScore: number
  tierLabel: string
  verdict: string
  totalSolved: number
  volumeScore: number
  difficultyScore: number
  ratingScore: number
  topicCoverageScore: number
  topicGaps: TopicGapResult[]
  roadmap: WeeklyRoadmapItem[]
  strengths: string[]
  priorityActions: string[]
}

export interface CuratedProblem {
  id: string
  title: string
  topic: DsaTopicId
  difficulty: 'Easy' | 'Medium' | 'Hard'
  list: 'Blind 75' | 'NeetCode 150'
  url: string
}

export const DSA_TOPICS: DsaTopicMeta[] = [
  { id: 'arrays-hashing', name: 'Arrays & Hashing', shortName: 'Arrays', description: 'Hash maps, prefix sums, frequency counting' },
  { id: 'two-pointers', name: 'Two Pointers & Sliding Window', shortName: 'Sliding Win', description: 'Subarrays, window bounds, in-place pointers' },
  { id: 'stacks-linked-lists', name: 'Stacks, Queues & Linked Lists', shortName: 'Stacks/LL', description: 'Monotonic stacks, fast/slow pointers, LRU' },
  { id: 'binary-search', name: 'Binary Search', shortName: 'Bin Search', description: 'Search on answer space, rotated arrays' },
  { id: 'trees-tries', name: 'Trees & Tries', shortName: 'Trees', description: 'DFS/BFS, BSTs, LCA, prefix trees' },
  { id: 'graphs', name: 'Graphs & Shortest Path', shortName: 'Graphs', description: 'Topological sort, Dijkstra, Union-Find, MST' },
  { id: 'dynamic-programming', name: 'Dynamic Programming', shortName: 'DP', description: '1D/2D DP, knapsack, LIS, state compression' },
  { id: 'greedy-intervals', name: 'Greedy & Intervals', shortName: 'Greedy', description: 'Interval merging, scheduling, heaps' },
  { id: 'backtracking', name: 'Backtracking & Recursion', shortName: 'Backtrack', description: 'Subsets, permutations, N-Queens, pruning' },
  { id: 'system-design', name: 'System Design & Concurrency', shortName: 'Sys Design', description: 'Rate limiters, caching, sharding, LLD' },
]

export const COMPANY_TIERS: CompanyTierBenchmark[] = [
  {
    id: 'faang',
    name: 'FAANG / Big Tech',
    badge: 'Tier 1',
    examples: 'Google, Meta, Amazon, Apple, Microsoft',
    targetTotal: 350,
    targetMedium: 200,
    targetHard: 55,
    targetRating: 1900,
    topicTargets: {
      'arrays-hashing': 40,
      'two-pointers': 30,
      'stacks-linked-lists': 30,
      'binary-search': 25,
      'trees-tries': 45,
      'graphs': 45,
      'dynamic-programming': 50,
      'greedy-intervals': 25,
      'backtracking': 25,
      'system-design': 20,
    },
  },
  {
    id: 'product',
    name: 'Top Product Tech',
    badge: 'High Bar',
    examples: 'Stripe, Uber, Atlassian, Airbnb, Razorpay',
    targetTotal: 240,
    targetMedium: 140,
    targetHard: 30,
    targetRating: 1700,
    topicTargets: {
      'arrays-hashing': 30,
      'two-pointers': 24,
      'stacks-linked-lists': 24,
      'binary-search': 20,
      'trees-tries': 30,
      'graphs': 30,
      'dynamic-programming': 30,
      'greedy-intervals': 20,
      'backtracking': 18,
      'system-design': 15,
    },
  },
  {
    id: 'startup',
    name: 'High-Growth Startups',
    badge: 'Practical',
    examples: 'YC Startups, Series A–C Engineering Teams',
    targetTotal: 150,
    targetMedium: 85,
    targetHard: 12,
    targetRating: 1500,
    topicTargets: {
      'arrays-hashing': 25,
      'two-pointers': 18,
      'stacks-linked-lists': 18,
      'binary-search': 14,
      'trees-tries': 20,
      'graphs': 16,
      'dynamic-programming': 14,
      'greedy-intervals': 14,
      'backtracking': 10,
      'system-design': 15,
    },
  },
  {
    id: 'service',
    name: 'Campus / Service & Consulting',
    badge: 'Placement',
    examples: 'TCS Digital, Infosys SP, Deloitte, Accenture',
    targetTotal: 90,
    targetMedium: 40,
    targetHard: 5,
    targetRating: 1300,
    topicTargets: {
      'arrays-hashing': 18,
      'two-pointers': 12,
      'stacks-linked-lists': 12,
      'binary-search': 10,
      'trees-tries': 12,
      'graphs': 8,
      'dynamic-programming': 8,
      'greedy-intervals': 8,
      'backtracking': 6,
      'system-design': 5,
    },
  },
]

export const DEFAULT_CODING_INPUT: CodingProfileInput = {
  leetcodeHandle: '',
  codeforcesHandle: '',
  hackerrankHandle: '',
  targetTier: 'faang',
  easySolved: 75,
  mediumSolved: 95,
  hardSolved: 18,
  contestRating: 1640,
  weeklyHours: 10,
  topicSolved: {
    'arrays-hashing': 32,
    'two-pointers': 20,
    'stacks-linked-lists': 18,
    'binary-search': 16,
    'trees-tries': 24,
    'graphs': 14,
    'dynamic-programming': 12,
    'greedy-intervals': 15,
    'backtracking': 10,
    'system-design': 6,
  },
}

export const CURATED_PROBLEMS: CuratedProblem[] = [
  { id: 'p1', title: 'Two Sum', topic: 'arrays-hashing', difficulty: 'Easy', list: 'Blind 75', url: 'https://leetcode.com/problems/two-sum/' },
  { id: 'p2', title: 'Group Anagrams', topic: 'arrays-hashing', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/group-anagrams/' },
  { id: 'p3', title: 'Top K Frequent Elements', topic: 'arrays-hashing', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/top-k-frequent-elements/' },
  { id: 'p4', title: 'Longest Consecutive Sequence', topic: 'arrays-hashing', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/longest-consecutive-sequence/' },
  { id: 'p5', title: 'Container With Most Water', topic: 'two-pointers', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/container-with-most-water/' },
  { id: 'p6', title: 'Longest Substring Without Repeating Characters', topic: 'two-pointers', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/' },
  { id: 'p7', title: 'Minimum Window Substring', topic: 'two-pointers', difficulty: 'Hard', list: 'Blind 75', url: 'https://leetcode.com/problems/minimum-window-substring/' },
  { id: 'p8', title: 'Valid Parentheses', topic: 'stacks-linked-lists', difficulty: 'Easy', list: 'Blind 75', url: 'https://leetcode.com/problems/valid-parentheses/' },
  { id: 'p9', title: 'LRU Cache', topic: 'stacks-linked-lists', difficulty: 'Medium', list: 'NeetCode 150', url: 'https://leetcode.com/problems/lru-cache/' },
  { id: 'p10', title: 'Merge K Sorted Lists', topic: 'stacks-linked-lists', difficulty: 'Hard', list: 'Blind 75', url: 'https://leetcode.com/problems/merge-k-sorted-lists/' },
  { id: 'p11', title: 'Search in Rotated Sorted Array', topic: 'binary-search', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/search-in-rotated-sorted-array/' },
  { id: 'p12', title: 'Koko Eating Bananas', topic: 'binary-search', difficulty: 'Medium', list: 'NeetCode 150', url: 'https://leetcode.com/problems/koko-eating-bananas/' },
  { id: 'p13', title: 'Median of Two Sorted Arrays', topic: 'binary-search', difficulty: 'Hard', list: 'NeetCode 150', url: 'https://leetcode.com/problems/median-of-two-sorted-arrays/' },
  { id: 'p14', title: 'Lowest Common Ancestor of a BST', topic: 'trees-tries', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/' },
  { id: 'p15', title: 'Binary Tree Maximum Path Sum', topic: 'trees-tries', difficulty: 'Hard', list: 'Blind 75', url: 'https://leetcode.com/problems/binary-tree-maximum-path-sum/' },
  { id: 'p16', title: 'Implement Trie (Prefix Tree)', topic: 'trees-tries', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/implement-trie-prefix-tree/' },
  { id: 'p17', title: 'Number of Islands', topic: 'graphs', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/number-of-islands/' },
  { id: 'p18', title: 'Course Schedule (Topological Sort)', topic: 'graphs', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/course-schedule/' },
  { id: 'p19', title: 'Network Delay Time (Dijkstra)', topic: 'graphs', difficulty: 'Medium', list: 'NeetCode 150', url: 'https://leetcode.com/problems/network-delay-time/' },
  { id: 'p20', title: 'Word Ladder', topic: 'graphs', difficulty: 'Hard', list: 'NeetCode 150', url: 'https://leetcode.com/problems/word-ladder/' },
  { id: 'p21', title: 'Coin Change', topic: 'dynamic-programming', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/coin-change/' },
  { id: 'p22', title: 'Longest Increasing Subsequence', topic: 'dynamic-programming', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/longest-increasing-subsequence/' },
  { id: 'p23', title: 'Edit Distance', topic: 'dynamic-programming', difficulty: 'Medium', list: 'NeetCode 150', url: 'https://leetcode.com/problems/edit-distance/' },
  { id: 'p24', title: 'Burst Balloons', topic: 'dynamic-programming', difficulty: 'Hard', list: 'NeetCode 150', url: 'https://leetcode.com/problems/burst-balloons/' },
  { id: 'p25', title: 'Merge Intervals', topic: 'greedy-intervals', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/merge-intervals/' },
  { id: 'p26', title: 'Jump Game II', topic: 'greedy-intervals', difficulty: 'Medium', list: 'NeetCode 150', url: 'https://leetcode.com/problems/jump-game-ii/' },
  { id: 'p27', title: 'Combination Sum', topic: 'backtracking', difficulty: 'Medium', list: 'Blind 75', url: 'https://leetcode.com/problems/combination-sum/' },
  { id: 'p28', title: 'N-Queens', topic: 'backtracking', difficulty: 'Hard', list: 'NeetCode 150', url: 'https://leetcode.com/problems/n-queens/' },
  { id: 'p29', title: 'Design Twitter (News Feed)', topic: 'system-design', difficulty: 'Medium', list: 'NeetCode 150', url: 'https://leetcode.com/problems/design-twitter/' },
  { id: 'p30', title: 'Design In-Memory Rate Limiter', topic: 'system-design', difficulty: 'Hard', list: 'NeetCode 150', url: 'https://leetcode.com/problems/logger-rate-limiter/' },
]
