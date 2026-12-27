import {
  APTITUDE_TOPICS,
  AptitudePillarId,
  AptitudeQuestion,
  PracticeMode,
  QuestionType,
  TrickTopic,
} from './data'
import { AptitudeDifficulty, generateUnlimitedQuestion } from './generator'

export type PracticeDifficulty =
  | 'beginner'
  | 'easy'
  | 'medium'
  | 'hard'
  | 'company'
  | 'pyq'
  | 'complex'

export const PRACTICE_DIFFICULTY_META: {
  id: PracticeDifficulty
  label: string
  badge: string
  description: string
}[] = [
  { id: 'beginner', label: 'Beginner', badge: 'Basics', description: 'Core definitions, direct formulas & single-step drills.' },
  { id: 'easy', label: 'Easy', badge: 'Warmup', description: 'Clean numbers and straightforward pattern recognition.' },
  { id: 'medium', label: 'Medium', badge: 'Standard OA', description: 'Campus placement level (TCS NQT, Infosys, Cognizant).' },
  { id: 'hard', label: 'Hard', badge: 'Product Tech', description: 'Multi-step ratios, traps, and tighter constraints.' },
  { id: 'company', label: 'Company Level', badge: 'FAANG / Top', description: 'Calibrated to Amazon, Microsoft, Deloitte & Goldman OAs.' },
  { id: 'pyq', label: 'Previous Year Questions', badge: 'PYQ Archive', description: 'High-frequency patterns from recent 2022–2025 placement drives.' },
  { id: 'complex', label: 'Complex Mode', badge: '59s Auto-Skip', description: 'High-pressure mode: auto-skips if unanswered in 59s.' },
]

export const PRACTICE_MODE_META: {
  id: PracticeMode
  label: string
  description: string
}[] = [
  { id: 'topic-wise', label: 'Topic-wise Practice', description: 'Drill a single selected topic from the 98-topic syllabus.' },
  { id: 'mixed', label: 'Mixed Practice', description: 'Randomly rotates across Quant, Reasoning, and Verbal topics.' },
  { id: 'timed', label: 'Timed Practice', description: 'Strict 59-second countdown per question to build exam speed.' },
  { id: 'adaptive', label: 'Adaptive AI Practice', description: 'Auto-adjusts difficulty up on streaks and down on mistakes.' },
  { id: 'revision', label: 'Revision Practice', description: 'Reinforces formulas, traps, and previously solved concepts.' },
  { id: 'weak-topic', label: 'Weak Topic Practice', description: 'Targets topics where your accuracy is lowest.' },
]

export const QUESTION_TYPE_META: {
  id: 'all' | QuestionType
  label: string
}[] = [
  { id: 'all', label: 'All Types (Mixed)' },
  { id: 'mcq', label: 'MCQ' },
  { id: 'numerical', label: 'Numerical' },
  { id: 'fill-blanks', label: 'Fill Blanks' },
  { id: 'drag-drop', label: 'Drag & Drop' },
  { id: 'match-following', label: 'Match Following' },
  { id: 'assertion-reason', label: 'Assertion Reason' },
  { id: 'coding', label: 'Coding Questions' },
  { id: 'case-based', label: 'Case Based' },
]

const COMPANIES = ['TCS NQT', 'Amazon OA', 'Infosys SP', 'Deloitte', 'Microsoft OA', 'Goldman Sachs', 'Cognizant GenC', 'Accenture']
const PYQ_YEARS = ['TCS NQT 2024', 'Infosys 2024', 'Amazon OA 2023', 'CAT / Placement 2023', 'Deloitte 2024', 'Wipro NLTH 2023', 'Gate / OA 2025']

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function mapToBaseDifficulty(d: PracticeDifficulty): AptitudeDifficulty {
  if (d === 'beginner' || d === 'easy') return 'easy'
  if (d === 'medium') return 'intermediate'
  if (d === 'hard' || d === 'company' || d === 'pyq') return 'hard'
  return 'complex'
}

function generateNumericalQuestion(topic: TrickTopic, difficulty: PracticeDifficulty): AptitudeQuestion {
  const id = `num-${topic.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
  const scale = difficulty === 'beginner' || difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3

  if (topic.pillar === 'quant') {
    const variant = randInt(1, 5)
    if (variant === 1) {
      const a = randInt(2, 6 * scale) * 5
      const b = randInt(2, 5 * scale) * 5
      const ans = Number((a + b + (a * b) / 100).toFixed(2))
      return {
        id,
        pillar: 'quant',
        topic: topic.title,
        topicId: topic.id,
        questionType: 'numerical',
        question: `[${topic.title}] A value increases by ${a}% and then by ${b}%. Enter the exact net percentage increase (number only):`,
        options: [],
        correctIndex: 0,
        numericAnswer: ans,
        shortcutExplanation: `Using successive formula: ${a} + ${b} + (${a}×${b})/100 = ${ans}%.`,
      }
    }
    if (variant === 2) {
      const n = pick([25, 50, 75, 100, 125, 150, 200])
      let zeros = 0
      for (let d = 5; d <= n; d *= 5) zeros += Math.floor(n / d)
      return {
        id,
        pillar: 'quant',
        topic: topic.title,
        topicId: topic.id,
        questionType: 'numerical',
        question: `[${topic.title}] How many trailing zeros are at the end of ${n}!? Enter an integer:`,
        options: [],
        correctIndex: 0,
        numericAnswer: zeros,
        shortcutExplanation: `Count factors of 5: ⌊${n}/5⌋ + ⌊${n}/25⌋ + ⌊${n}/125⌋ = ${zeros}.`,
      }
    }
    if (variant === 3) {
      const p = randInt(2, 9) * 1000
      const r = pick([5, 10, 20])
      const diff = (p * r * r) / 10000
      return {
        id,
        pillar: 'quant',
        topic: topic.title,
        topicId: topic.id,
        questionType: 'numerical',
        question: `[${topic.title}] Find the difference between CI and SI on ₹${p} for 2 years at ${r}% p.a. (enter number):`,
        options: [],
        correctIndex: 0,
        numericAnswer: diff,
        shortcutExplanation: `2-year CI - SI = P × (R/100)² = ${p} × (${r}/100)² = ${diff}.`,
      }
    }
    if (variant === 4) {
      const down = randInt(12, 24)
      const up = randInt(4, down - 4)
      const boat = (down + up) / 2
      return {
        id,
        pillar: 'quant',
        topic: topic.title,
        topicId: topic.id,
        questionType: 'numerical',
        question: `[${topic.title}] A boat goes ${down} km/h downstream and ${up} km/h upstream. Enter boat speed in still water (km/h):`,
        options: [],
        correctIndex: 0,
        numericAnswer: boat,
        shortcutExplanation: `Boat speed = (D + U) / 2 = (${down} + ${up}) / 2 = ${boat} km/h.`,
      }
    }
    const base = pick([25, 35, 45, 55, 65, 75, 85, 95])
    return {
      id,
      pillar: 'quant',
      topic: topic.title,
      topicId: topic.id,
      questionType: 'numerical',
      question: `[${topic.title}] Using the mental maths shortcut, compute ${base}² (enter exact integer):`,
      options: [],
      correctIndex: 0,
      numericAnswer: base * base,
      shortcutExplanation: `For numbers ending in 5: (${Math.floor(base / 10)} × ${Math.floor(base / 10) + 1}) followed by 25 = ${base * base}.`,
    }
  }

  // Reasoning / Verbal numerical
  const left = randInt(6, 25)
  const right = randInt(6, 25)
  const total = left + right - 1
  return {
    id,
    pillar: topic.pillar,
    topic: topic.title,
    topicId: topic.id,
    questionType: 'numerical',
    question: `[${topic.title}] In a row, Arjun is ${left}th from the left and ${right}th from the right. Enter the total number of people in the row:`,
    options: [],
    correctIndex: 0,
    numericAnswer: total,
    shortcutExplanation: `Total = Left + Right - 1 = ${left} + ${right} - 1 = ${total}.`,
  }
}

function generateFillBlanksQuestion(topic: TrickTopic): AptitudeQuestion {
  const id = `fib-${topic.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
  const bank: { q: string; ans: string; exp: string; pillar: AptitudePillarId }[] = [
    { q: 'The new automation policy had a positive ___ on team productivity. (affect / effect)', ans: 'effect', exp: '"Effect" is a noun meaning result; "affect" is a verb.', pillar: 'verbal' },
    { q: 'Each of the shortlisted candidates ___ invited to the final round. (is / are)', ans: 'is', exp: '"Each" is always singular and takes a singular verb ("is").', pillar: 'verbal' },
    { q: 'She prefers Data Structures ___ pure memorization. (to / than)', ans: 'to', exp: 'The verb "prefer" always takes the preposition "to", never "than".', pillar: 'verbal' },
    { q: 'No sooner had the server restarted ___ the traffic spiked. (than / when)', ans: 'than', exp: 'Correlative pair: "No sooner" is always paired with "than".', pillar: 'verbal' },
    { q: 'He is ___ honest engineer with 5 years of experience. (a / an)', ans: 'an', exp: '"Honest" starts with a silent "h" (vowel sound), so it takes "an".', pillar: 'verbal' },
    { q: 'If two items are sold at the same SP with +x% profit and -x% loss, there is always a ___ of x²/100 %. (profit / loss)', ans: 'loss', exp: 'Same SP with equal gain% and loss% ALWAYS results in a net loss of x²/100 %.', pillar: 'quant' },
    { q: 'For a regular polygon with n sides, the sum of all exterior angles is always ___ degrees.', ans: '360', exp: 'The sum of exterior angles of ANY convex polygon is always 360°.', pillar: 'quant' },
    { q: 'In a standard die, the sum of numbers on any two opposite faces is ___.', ans: '7', exp: 'Standard dice pairs: 1↔6, 2↔5, 3↔4 (each sums to 7).', pillar: 'reasoning' },
    { q: 'If P → Q is true, its logically equivalent contrapositive is NOT Q → ___. (type: NOT P)', ans: 'NOT P', exp: 'Contrapositive (¬Q → ¬P) is always logically equivalent to P → Q.', pillar: 'reasoning' },
  ]
  const matching = bank.filter((b) => b.pillar === topic.pillar)
  const chosen = pick(matching.length ? matching : bank)
  return {
    id,
    pillar: topic.pillar,
    topic: topic.title,
    topicId: topic.id,
    questionType: 'fill-blanks',
    question: `[${topic.title}] Fill in the blank: ${chosen.q}`,
    options: [],
    correctIndex: 0,
    blankAnswer: chosen.ans,
    shortcutExplanation: chosen.exp,
  }
}

function generateDragDropQuestion(topic: TrickTopic): AptitudeQuestion {
  const id = `dd-${topic.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
  const sets: { prompt: string; order: string[]; exp: string; pillar: AptitudePillarId }[] = [
    {
      prompt: 'Arrange the VBODMAS simplification steps in the exact order of execution:',
      order: ['Brackets ( )', 'Of (×)', 'Division (÷)', 'Addition / Subtraction'],
      exp: 'VBODMAS executes Vinculum → Brackets → Of → Division → Multiplication → Addition → Subtraction.',
      pillar: 'quant',
    },
    {
      prompt: 'Arrange these fractions in ASCENDING order (smallest to largest):',
      order: ['1/8 (12.5%)', '1/6 (16.67%)', '1/4 (25%)', '1/3 (33.33%)'],
      exp: 'For unit fractions (1/n), a larger denominator means a smaller value: 1/8 < 1/6 < 1/4 < 1/3.',
      pillar: 'quant',
    },
    {
      prompt: 'Arrange the Data Sufficiency evaluation workflow in the correct order:',
      order: ['Check Statement I alone', 'Check Statement II alone', 'Combine I + II if needed', 'Mark final sufficiency'],
      exp: 'Always test I alone and II alone independently before combining them.',
      pillar: 'reasoning',
    },
    {
      prompt: 'Arrange the Para Jumble sentences in logical order (Opener → Conclusion):',
      order: [
        'Solar power costs have fallen by 80% over the last decade.',
        'This dramatic drop has made clean energy competitive with coal.',
        'However, grid storage remains a key engineering bottleneck.',
        'Therefore, battery R&D is now the top priority for utilities.',
      ],
      exp: 'Independent opener → "This dramatic drop" pronoun link → "However" contrast → "Therefore" conclusion.',
      pillar: 'verbal',
    },
  ]
  const matching = sets.filter((s) => s.pillar === topic.pillar)
  const chosen = pick(matching.length ? matching : sets)
  return {
    id,
    pillar: topic.pillar,
    topic: topic.title,
    topicId: topic.id,
    questionType: 'drag-drop',
    question: `[${topic.title}] ${chosen.prompt}`,
    options: [],
    correctIndex: 0,
    dragItems: shuffle(chosen.order),
    dragAnswerOrder: chosen.order,
    shortcutExplanation: chosen.exp,
  }
}

function generateMatchFollowingQuestion(topic: TrickTopic): AptitudeQuestion {
  const id = `mf-${topic.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
  const sets: { left: string[]; right: string[]; map: Record<string, string>; exp: string; pillar: AptitudePillarId }[] = [
    {
      left: ['1/8 as %', '1/6 as %', '3.6° in Pie Chart', 'Same SP (±10%)'],
      right: ['12.5%', '16.67%', '1%', '1% Loss'],
      map: { '1/8 as %': '12.5%', '1/6 as %': '16.67%', '3.6° in Pie Chart': '1%', 'Same SP (±10%)': '1% Loss' },
      exp: '1/8 = 12.5%, 1/6 = 16.67%, 360°/100 = 3.6° per 1%, and 10²/100 = 1% loss.',
      pillar: 'quant',
    },
    {
      left: ['EJOTY: O', 'Standard Dice Opposite of 2', 'Clock Angle Formula', 'Ranking Total'],
      right: ['15', '5', '|30H - 5.5M|', 'L + R - 1'],
      map: { 'EJOTY: O': '15', 'Standard Dice Opposite of 2': '5', 'Clock Angle Formula': '|30H - 5.5M|', 'Ranking Total': 'L + R - 1' },
      exp: 'O is the 15th letter; 2+5=7; Clock angle = |30H - 5.5M|; Total = L + R - 1.',
      pillar: 'reasoning',
    },
    {
      left: ['Affect', 'Effect', 'Ephemeral', 'Unanimous'],
      right: ['Verb (to influence)', 'Noun (result)', 'Short-lived', 'Agreed by all'],
      map: { Affect: 'Verb (to influence)', Effect: 'Noun (result)', Ephemeral: 'Short-lived', Unanimous: 'Agreed by all' },
      exp: 'Affect = Action (verb), Effect = End result (noun), Ephemeral = temporary, Unanimous = one mind.',
      pillar: 'verbal',
    },
  ]
  const matching = sets.filter((s) => s.pillar === topic.pillar)
  const chosen = pick(matching.length ? matching : sets)
  return {
    id,
    pillar: topic.pillar,
    topic: topic.title,
    topicId: topic.id,
    questionType: 'match-following',
    question: `[${topic.title}] Match each item on the left with its correct pair on the right:`,
    options: [],
    correctIndex: 0,
    matchLeft: chosen.left,
    matchRight: shuffle(chosen.right),
    matchAnswerMap: chosen.map,
    shortcutExplanation: chosen.exp,
  }
}

function generateAssertionReasonQuestion(topic: TrickTopic): AptitudeQuestion {
  const id = `ar-${topic.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
  const opts = [
    'Both A and R are true, and R is the correct explanation of A',
    'Both A and R are true, but R is NOT the correct explanation of A',
    'A is true, but R is false',
    'A is false, but R is true',
  ]
  const items = [
    {
      pillar: 'quant' as AptitudePillarId,
      q: 'Assertion (A): Increasing a number by 20% and then decreasing it by 20% results in a 4% net decrease.\nReason (R): The 20% decrease is applied on the larger increased base (120%), not the original 100%.',
      correctIndex: 0,
      exp: 'Both A and R are true, and R directly explains why +20% then -20% yields -4% (20% of 120 is 24, so 120 - 24 = 96).',
    },
    {
      pillar: 'reasoning' as AptitudePillarId,
      q: 'Assertion (A): The year 1900 was NOT a leap year.\nReason (R): Century years must be divisible by 400 to be leap years.',
      correctIndex: 0,
      exp: '1900 is divisible by 100 but NOT by 400, so it had 28 days in February.',
    },
    {
      pillar: 'verbal' as AptitudePillarId,
      q: 'Assertion (A): "The number of applicants is rising" is grammatically correct.\nReason (R): "The number of" always takes a plural verb.',
      correctIndex: 2,
      exp: 'A is true, but R is false: "The number of" takes a SINGULAR verb ("is"), whereas "A number of" takes a plural verb.',
    },
  ]
  const matching = items.filter((i) => i.pillar === topic.pillar)
  const chosen = pick(matching.length ? matching : items)
  return {
    id,
    pillar: topic.pillar,
    topic: topic.title,
    topicId: topic.id,
    questionType: 'assertion-reason',
    question: `[${topic.title}] ${chosen.q}`,
    options: opts,
    correctIndex: chosen.correctIndex,
    shortcutExplanation: chosen.exp,
  }
}

function generateCodingQuestion(topic: TrickTopic): AptitudeQuestion {
  const id = `code-${topic.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
  const n = pick([10, 15, 20, 25])
  const sum = (n * (n + 1)) / 2
  const variants = [
    {
      code: `int sum = 0;\nfor (int i = 1; i <= ${n}; i++) {\n  sum += i;\n}\nprint(sum);`,
      q: `[${topic.title} — Coding Logic] What is the exact output of the snippet above?`,
      correct: `${sum}`,
      distractors: [`${sum - n}`, `${sum + n}`, `${n * n}`],
      exp: `The loop computes the AP sum of first ${n} natural numbers: n(n+1)/2 = ${n}×${n + 1}/2 = ${sum}.`,
    },
    {
      code: `function trailingZeros(n) {\n  let c = 0;\n  for (let i = 5; i <= n; i *= 5) c += Math.floor(n / i);\n  return c;\n}\nconsole.log(trailingZeros(100));`,
      q: `[${topic.title} — Coding Logic] What does trailingZeros(100) return?`,
      correct: '24',
      distractors: ['20', '25', '21'],
      exp: '⌊100/5⌋ + ⌊100/25⌋ = 20 + 4 = 24 trailing zeros in 100!.',
    },
    {
      code: `def gcd(a, b):\n  while b:\n    a, b = b, a % b\n  return a\nprint(gcd(48, 18))`,
      q: `[${topic.title} — Coding Logic] What does gcd(48, 18) output?`,
      correct: '6',
      distractors: ['12', '3', '9'],
      exp: 'Euclidean algorithm: gcd(48, 18) → gcd(18, 12) → gcd(12, 6) → gcd(6, 0) = 6.',
    },
  ]
  const v = pick(variants)
  const opts = shuffle([v.correct, ...v.distractors])
  return {
    id,
    pillar: topic.pillar,
    topic: topic.title,
    topicId: topic.id,
    questionType: 'coding',
    codeSnippet: v.code,
    question: v.q,
    options: opts,
    correctIndex: opts.indexOf(v.correct),
    shortcutExplanation: v.exp,
  }
}

function generateCaseBasedQuestion(topic: TrickTopic): AptitudeQuestion {
  const id = `case-${topic.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
  const q1 = randInt(40, 80) * 10
  const q2 = Math.round(q1 * 1.25)
  const cases = [
    {
      pillar: 'quant' as AptitudePillarId,
      passage: `Case Study (SaaS Revenue DI): A startup recorded ₹${q1}k MRR in Q1 and ₹${q2}k MRR in Q2. Marketing spend was 20% of Q1 revenue.`,
      q: `[${topic.title} — Case Based] What was the percentage growth in MRR from Q1 to Q2?`,
      correct: '25%',
      distractors: ['20%', '30%', '15%'],
      exp: `Growth % = (Q2 - Q1) / Q1 × 100 = (${q2} - ${q1}) / ${q1} × 100 = 25%.`,
    },
    {
      pillar: 'reasoning' as AptitudePillarId,
      passage: 'Case Study (Hiring Committee): Candidates need ≥ 70% in Coding AND ≥ 65% in Aptitude. Exception: Candidates with 60–69% in Coding but 2+ internships are referred to the Hiring Manager.',
      q: `[${topic.title} — Case Based] Priya scored 64% in Coding, 78% in Aptitude, and has 3 internships. What is the decision?`,
      correct: 'Refer to Hiring Manager',
      distractors: ['Direct Select', 'Reject immediately', 'Data Inadequate'],
      exp: 'Priya clears Aptitude (78% ≥ 65%) and meets the Coding exception (64% in 60–69% with 3 ≥ 2 internships) → Refer to Hiring Manager.',
    },
    {
      pillar: 'verbal' as AptitudePillarId,
      passage: 'Case Passage: "While remote work initially boosted individual focus, longitudinal studies across 120 tech firms revealed a 18% drop in cross-team mentorship. Leaders are now adopting structured hybrid weeks rather than full-remote mandates."',
      q: `[${topic.title} — Case Based] Which inference is best supported by the passage?`,
      correct: 'Companies are balancing focus with mentorship via hybrid models',
      distractors: [
        'Remote work permanently ruined software productivity',
        'All 120 tech firms have banned remote work completely',
        'Mentorship is irrelevant in modern engineering teams',
      ],
      exp: 'Eliminate extreme options ("permanently ruined", "banned completely", "irrelevant"). Hybrid adoption directly balances focus and mentorship.',
    },
  ]
  const matching = cases.filter((c) => c.pillar === topic.pillar)
  const chosen = pick(matching.length ? matching : cases)
  const opts = shuffle([chosen.correct, ...chosen.distractors])
  return {
    id,
    pillar: topic.pillar,
    topic: topic.title,
    topicId: topic.id,
    questionType: 'case-based',
    casePassage: chosen.passage,
    question: chosen.q,
    options: opts,
    correctIndex: opts.indexOf(chosen.correct),
    shortcutExplanation: chosen.exp,
  }
}

export interface PracticeGeneratorConfig {
  pillar: 'all' | AptitudePillarId
  topicId?: string | 'all'
  difficulty: PracticeDifficulty
  practiceMode: PracticeMode
  questionType: 'all' | QuestionType
  weakTopicIds?: string[]
  revisionTopicIds?: string[]
}

export function generatePracticeQuestion(config: PracticeGeneratorConfig): AptitudeQuestion {
  const { pillar, topicId, difficulty, practiceMode, questionType, weakTopicIds = [], revisionTopicIds = [] } = config

  // Pick target topic
  let pool = pillar === 'all' ? APTITUDE_TOPICS : APTITUDE_TOPICS.filter((t) => t.pillar === pillar)
  if (practiceMode === 'weak-topic' && weakTopicIds.length > 0) {
    const weakPool = pool.filter((t) => weakTopicIds.includes(t.id))
    if (weakPool.length > 0) pool = weakPool
  } else if (practiceMode === 'revision' && revisionTopicIds.length > 0) {
    const revPool = pool.filter((t) => revisionTopicIds.includes(t.id))
    if (revPool.length > 0) pool = revPool
  }

  const selectedTopic: TrickTopic =
    topicId && topicId !== 'all'
      ? APTITUDE_TOPICS.find((t) => t.id === topicId) || pick(pool)
      : pick(pool)

  // Pick question type
  const resolvedType: QuestionType =
    questionType === 'all'
      ? pick<QuestionType>(['mcq', 'mcq', 'mcq', 'numerical', 'fill-blanks', 'drag-drop', 'match-following', 'assertion-reason', 'coding', 'case-based'])
      : questionType

  let q: AptitudeQuestion
  if (resolvedType === 'numerical') {
    q = generateNumericalQuestion(selectedTopic, difficulty)
  } else if (resolvedType === 'fill-blanks') {
    q = generateFillBlanksQuestion(selectedTopic)
  } else if (resolvedType === 'drag-drop') {
    q = generateDragDropQuestion(selectedTopic)
  } else if (resolvedType === 'match-following') {
    q = generateMatchFollowingQuestion(selectedTopic)
  } else if (resolvedType === 'assertion-reason') {
    q = generateAssertionReasonQuestion(selectedTopic)
  } else if (resolvedType === 'coding') {
    q = generateCodingQuestion(selectedTopic)
  } else if (resolvedType === 'case-based') {
    q = generateCaseBasedQuestion(selectedTopic)
  } else {
    // Rich MCQ using existing procedural generator + topic alignment
    const baseDiff = mapToBaseDifficulty(difficulty)
    q = generateUnlimitedQuestion(selectedTopic.pillar, baseDiff)
    q = {
      ...q,
      topic: topicId && topicId !== 'all' ? `${selectedTopic.title} — ${q.topic}` : q.topic,
      topicId: selectedTopic.id,
      questionType: 'mcq',
    }
  }

  // Attach Company / PYQ metadata badges when relevant
  if (difficulty === 'company') {
    q.companyTag = pick(COMPANIES)
  } else if (difficulty === 'pyq') {
    q.pyqYear = pick(PYQ_YEARS)
  }

  return q
}
