import { ALL_APTITUDE_TOPICS } from './topics-catalog'

export type AptitudePillarId = 'quant' | 'reasoning' | 'verbal'

export type QuestionType =
  | 'mcq'
  | 'numerical'
  | 'fill-blanks'
  | 'drag-drop'
  | 'match-following'
  | 'assertion-reason'
  | 'coding'
  | 'case-based'

export type PracticeMode =
  | 'topic-wise'
  | 'mixed'
  | 'timed'
  | 'adaptive'
  | 'revision'
  | 'weak-topic'

export interface TrickTopic {
  id: string
  pillar: AptitudePillarId
  title: string
  examWeight: 'High' | 'Medium'
  formula: string
  shortcutTrick: string
  exampleProblem: string
  exampleSolution: string
  commonTrap: string
}

export interface AptitudeQuestion {
  id: string
  pillar: AptitudePillarId
  topic: string
  topicId?: string
  questionType?: QuestionType
  question: string
  options: string[]
  correctIndex: number
  shortcutExplanation: string
  numericAnswer?: number
  blankAnswer?: string
  dragItems?: string[]
  dragAnswerOrder?: string[]
  matchLeft?: string[]
  matchRight?: string[]
  matchAnswerMap?: Record<string, string>
  codeSnippet?: string
  casePassage?: string
  companyTag?: string
  pyqYear?: string
}

export interface RoadmapWeek {
  week: number
  title: string
  pillarFocus: string
  topics: string[]
  dailyTarget: string
  milestone: string
}

export const APTITUDE_TOPICS: TrickTopic[] = ALL_APTITUDE_TOPICS

const _LEGACY_TOPICS: TrickTopic[] = [
  // QUANTITATIVE APTITUDE
  {
    id: 'q-pct',
    pillar: 'quant',
    title: 'Percentages & Successive Change',
    examWeight: 'High',
    formula: 'Net % Change = x + y + (xy / 100)',
    shortcutTrick: 'Memorize fraction-to-percent pairs: 1/6 = 16.67%, 1/7 = 14.28%, 1/8 = 12.5%, 1/9 = 11.11%, 1/12 = 8.33%. Convert % to fractions to avoid decimals.',
    exampleProblem: 'A price increases by 20% and then decreases by 20%. What is the net percentage change?',
    exampleSolution: 'Using x + y + xy/100: +20 - 20 + (20 × -20)/100 = -4% (4% decrease).',
    commonTrap: 'Assuming +20% followed by -20% cancels out to 0%. Always apply the successive formula.',
  },
  {
    id: 'q-tw',
    pillar: 'quant',
    title: 'Time & Work (LCM Method)',
    examWeight: 'High',
    formula: 'Total Work = LCM(days), Efficiency = Total Work / Days',
    shortcutTrick: 'Never use 1/A + 1/B fractions! Take LCM of given days as Total Work, find daily units for each worker, and divide.',
    exampleProblem: 'A completes a job in 12 days, B in 18 days. How long together?',
    exampleSolution: 'LCM(12, 18) = 36 units. A = 3 units/day, B = 2 units/day. Together = 5 units/day → 36/5 = 7.2 days.',
    commonTrap: 'Forgetting to subtract efficiency when a pipe is emptying a tank (negative work).',
  },
  {
    id: 'q-tsd',
    pillar: 'quant',
    title: 'Time, Speed & Distance (Trains & Boats)',
    examWeight: 'High',
    formula: 'km/h × (5/18) = m/s  |  Avg Speed (equal dist) = 2xy / (x + y)',
    shortcutTrick: 'Opposite directions → ADD speeds. Same direction → SUBTRACT speeds. Train crossing a pole = train length; crossing a platform = train + platform length.',
    exampleProblem: 'A 150m train runs at 54 km/h. Time to cross a 250m platform?',
    exampleSolution: 'Speed = 54 × 5/18 = 15 m/s. Total distance = 150 + 250 = 400m. Time = 400/15 = 26.67 sec.',
    commonTrap: 'Mixing km/h with meters without converting via 5/18.',
  },
  {
    id: 'q-pl',
    pillar: 'quant',
    title: 'Profit, Loss & Discount',
    examWeight: 'High',
    formula: 'CP / MP = (100 - Discount%) / (100 + Profit%)',
    shortcutTrick: 'Use the direct CP:MP ratio shortcut! If discount is 10% and profit is 20%, CP/MP = 90/120 = 3/4.',
    exampleProblem: 'After a 20% discount, a seller still makes 20% profit. If CP is 400, find Marked Price.',
    exampleSolution: 'CP/MP = (100-20)/(100+20) = 80/120 = 2/3. Since 2 parts = 400, MP (3 parts) = 600.',
    commonTrap: 'Calculating profit % on Selling Price instead of Cost Price.',
  },
  {
    id: 'q-pnc',
    pillar: 'quant',
    title: 'Permutations, Combinations & Probability',
    examWeight: 'Medium',
    formula: 'nCr = n! / (r!(n-r)!)  |  P(At least 1) = 1 - P(None)  |  Diagonals = nC2 - n',
    shortcutTrick: 'Do the Swap Test: if swapping two items changes the outcome → Permutation; if not → Combination. For "at least one", ALWAYS compute 1 - P(none).',
    exampleProblem: 'In how many ways can letters of "APPLE" be arranged?',
    exampleSolution: '5 letters with P repeated twice → 5! / 2! = 120 / 2 = 60 ways.',
    commonTrap: 'Forgetting to divide by factorials of repeated letters or using n! instead of (n-1)! for circular tables.',
  },
  {
    id: 'q-num',
    pillar: 'quant',
    title: 'Number System: Unit Digit, Remainders & Trailing Zeros',
    examWeight: 'High',
    formula: 'Trailing Zeros in n! = ⌊n/5⌋ + ⌊n/25⌋ + ⌊n/125⌋  |  Factors = (p+1)(q+1)(r+1)',
    shortcutTrick: 'For unit digit of a^n, divide n by 4 (r=0 → 4th term of cycle). For composite divisors like 72, test co-prime factors 8 & 9. Use negative remainder (98 mod 99 = -1) for huge powers.',
    exampleProblem: 'How many trailing zeros does 125! have?',
    exampleSolution: '⌊125/5⌋ + ⌊125/25⌋ + ⌊125/125⌋ = 25 + 5 + 1 = 31 zeros.',
    commonTrap: 'Treating remainder 0 in a unit-digit cycle as the 1st term instead of the 4th (last) term.',
  },
  {
    id: 'q-hcf',
    pillar: 'quant',
    title: 'HCF & LCM Keyword & Remainder Shortcuts',
    examWeight: 'High',
    formula: 'HCF × LCM = a × b (2 numbers only)  |  Same gap k → LCM - k',
    shortcutTrick: 'Keyword test: "Together again / minimum" → LCM; "Largest tile / equal pieces" → HCF. Unknown same remainder dividing a, b, c → HCF(b-a, c-b).',
    exampleProblem: 'Smallest number leaving remainders 1, 4, 7, 10 when divided by 6, 9, 12, 15?',
    exampleSolution: 'Constant gap k = 5 (6-1=5, 9-4=5...). LCM(6,9,12,15) = 180 → 180 - 5 = 175.',
    commonTrap: 'Applying HCF × LCM = product to 3 numbers (it only works for 2 numbers).',
  },
  {
    id: 'q-dishonest',
    pillar: 'quant',
    title: 'Profit & Loss Traps: Same SP, False Weight & Buy X Get Y',
    examWeight: 'High',
    formula: 'Same SP (±x%) = x²/100 % Loss  |  False Weight = Error/(True-Error)×100  |  Buy x Get y = y/(x+y)×100',
    shortcutTrick: 'Two items at same SP with +x% and -x% is ALWAYS a loss of x²/100 %. For false weights, divide error by what the seller ACTUALLY gave (e.g., 900g → 100/900 = 11.11%).',
    exampleProblem: 'A shop offers "Buy 3, Get 1 Free". What is the effective discount %?',
    exampleSolution: '1 free out of 4 total items → 1/4 × 100 = 25% discount.',
    commonTrap: 'Thinking "Buy 3, Get 1 Free" is 1/3 = 33.33% instead of dividing by total items (4).',
  },
  {
    id: 'q-mix',
    pillar: 'quant',
    title: 'Mixtures, Alligation & Repeated Replacement',
    examWeight: 'Medium',
    formula: 'Cheaper : Dearer = (D - M) : (M - C)  |  Pure Left = V × (1 - x/V)^n',
    shortcutTrick: 'Cross-subtract around the mean price M to get the exact mixing ratio in 5 seconds. For repeated milk-water replacement, apply V(1 - x/V)^n directly.',
    exampleProblem: '40 L pure milk: 4 L removed & replaced with water 3 times. Milk left?',
    exampleSolution: '40 × (1 - 4/40)³ = 40 × 0.9³ = 40 × 0.729 = 29.16 L.',
    commonTrap: 'Using the replacement formula for one-time mixing instead of repeated removal.',
  },
  {
    id: 'q-mental',
    pillar: 'quant',
    title: 'Mental Maths & Pie Chart Speed Tricks',
    examWeight: 'High',
    formula: '×5 = ÷2×10  |  ×25 = ÷4×100  |  (n5)² = n(n+1) then 25  |  Pie 1% = 3.6°',
    shortcutTrick: 'Compare fractions by cross-multiplying (7/9 vs 11/14 → 98 vs 99). For squares ending in 5 (e.g., 75²), multiply 7×8 = 56 and append 25 → 5,625.',
    exampleProblem: 'Find 64 × 25 and the central angle for 30% in a pie chart.',
    exampleSolution: '64 ÷ 4 × 100 = 1,600. Pie angle = 30 × 3.6° = 108°.',
    commonTrap: 'Doing long multiplication when options are far apart or mental shortcuts apply.',
  },

  // LOGICAL REASONING
  {
    id: 'r-syl',
    pillar: 'reasoning',
    title: 'Syllogisms (Venn + 100/50 Rule)',
    examWeight: 'High',
    formula: 'All = (100, 50) | Some = (50, 50) | No = (100, 100)',
    shortcutTrick: 'Draw the minimum-overlap Venn diagram first. A definite conclusion is true ONLY if it holds in ALL valid diagrams. "Possibility" is true if it holds in even ONE diagram.',
    exampleProblem: 'All A are B. Some B are C. Conclusion: Some A are C.',
    exampleSolution: 'False (cannot be determined) because C can overlap B completely outside A.',
    commonTrap: 'Treating "Some A are B" as meaning "Some A are NOT B" (in logic, Some allows All).',
  },
  {
    id: 'r-seat',
    pillar: 'reasoning',
    title: 'Seating Arrangements (Circular & Linear)',
    examWeight: 'High',
    formula: 'Facing Center: Left = Clockwise, Right = Anti-Clockwise',
    shortcutTrick: 'Never start with "A is adjacent to B". Always lock the most fixed clue first (e.g., "A sits 2nd to the left of B" or "A sits at an extreme end").',
    exampleProblem: '6 people face center. A is opposite D, B is immediate right of A. Who is immediate left of D?',
    exampleSolution: 'Since B is immediate right (anti-clockwise) of A, opposite to B is immediate right of D, not left. Map positions 1–6 around a circle to verify in 5 seconds.',
    commonTrap: 'Reversing left/right when people face AWAY from the center.',
  },
  {
    id: 'r-blood',
    pillar: 'reasoning',
    title: 'Blood Relations (Generation Tree)',
    examWeight: 'High',
    formula: 'Use (+) Male, (-) Female, (=) Married, (|) Parent-Child',
    shortcutTrick: 'For "Pointing to a photo..." questions, read BACKWARDS from "my" (the speaker) to build the exact relation in 10 seconds.',
    exampleProblem: 'Pointing to a man, Riya says, "He is the only son of my mother\'s father." How is the man related to Riya?',
    exampleSolution: 'Backwards: Riya\'s mother\'s father = Maternal Grandfather → his only son = Maternal Uncle.',
    commonTrap: 'Assuming gender from a person\'s name without explicit clues.',
  },
  {
    id: 'r-series',
    pillar: 'reasoning',
    title: 'Number & Letter Series',
    examWeight: 'Medium',
    formula: 'Check: Difference → Double Difference → Squares/Cubes → Alternating',
    shortcutTrick: 'If numbers jump rapidly, test ×n ± k or squares/cubes (n² ± 1, n³ ± n). If numbers rise and fall, split into two alternating series.',
    exampleProblem: 'Find next term: 2, 6, 12, 20, 30, ?',
    exampleSolution: 'Differences are +4, +6, +8, +10 → next is +12 → 42 (also n² + n for n=1..6).',
    commonTrap: 'Spending too long on single difference when it is an alternating dual series.',
  },

  // VERBAL ABILITY
  {
    id: 'v-err',
    pillar: 'verbal',
    title: 'Error Spotting & Subject-Verb Agreement',
    examWeight: 'High',
    formula: 'Each / Every / Neither / Either / One of the + Plural Noun → Singular Verb',
    shortcutTrick: 'Cross out prepositional phrases ("of the students", "along with his friends") to spot the TRUE subject and match its singular/plural verb.',
    exampleProblem: 'Spot error: "Neither the manager nor the employees was present."',
    exampleSolution: 'With "Neither...nor", the verb agrees with the NEARER subject ("employees" → plural) → use "were present".',
    commonTrap: 'Matching the verb to the noun right before it instead of the actual subject.',
  },
  {
    id: 'v-pj',
    pillar: 'verbal',
    title: 'Para Jumbles (Mandatory Pair Method)',
    examWeight: 'High',
    formula: 'Opening Sentence = Introduces Noun (No pronouns: he, it, this, however)',
    shortcutTrick: 'Don\'t read all 4 sentences from scratch! Find ONE mandatory pair (e.g., Full Name → Pronoun, or Acronym introduction → Acronym use, or Cause → "Therefore") and eliminate 3 options instantly.',
    exampleProblem: 'Which sentence opens: (A) It revolutionizes search. (B) AI is transforming tech.',
    exampleSolution: '(B) introduces "AI", and (A) refers to it via "It" → mandatory pair is B-A.',
    commonTrap: 'Picking a sentence starting with "However", "Moreover", or "Thus" as the opening sentence.',
  },
  {
    id: 'v-rc',
    pillar: 'verbal',
    title: 'Reading Comprehension (Question-First Scan)',
    examWeight: 'High',
    formula: 'Main Idea = First & Last Paragraph | Tone = Adjectives & Transition Words',
    shortcutTrick: 'Read the questions FIRST (15 sec), then skim the passage for keywords. Eliminate extreme options containing "always", "never", "only", or "completely".',
    exampleProblem: 'How to identify the author\'s tone quickly?',
    exampleSolution: 'Look for contrast words ("however", "yet", "unfortunately") — the author\'s true opinion almost always comes AFTER the contrast word.',
    commonTrap: 'Choosing an option that is factually true in real life but NOT stated in the passage.',
  },
]

export const APTITUDE_QUESTIONS: AptitudeQuestion[] = [
  {
    id: 'aq1',
    pillar: 'quant',
    topic: 'Percentages',
    question: 'A salary is first increased by 25% and then decreased by 20%. What is the net percentage change?',
    options: ['0% (No change)', '5% increase', '5% decrease', '2% decrease'],
    correctIndex: 0,
    shortcutExplanation: 'Net % = +25 - 20 + (25 × -20)/100 = 5 - 5 = 0%. Or via fractions: (5/4) × (4/5) = 1 (no change).',
  },
  {
    id: 'aq2',
    pillar: 'quant',
    topic: 'Time & Work',
    question: 'A can finish a task in 10 days and B in 15 days. If they work together, how many days will they take?',
    options: ['5 days', '6 days', '7.5 days', '8 days'],
    correctIndex: 1,
    shortcutExplanation: 'LCM(10, 15) = 30 units. A = 3 units/day, B = 2 units/day. Together = 5 units/day → 30 / 5 = 6 days.',
  },
  {
    id: 'aq3',
    pillar: 'quant',
    topic: 'Time, Speed & Distance',
    question: 'A 180m long train crosses a telegraph pole in 9 seconds. What is its speed in km/h?',
    options: ['60 km/h', '72 km/h', '80 km/h', '54 km/h'],
    correctIndex: 1,
    shortcutExplanation: 'Speed = 180 / 9 = 20 m/s. Convert to km/h: 20 × (18/5) = 72 km/h.',
  },
  {
    id: 'aq4',
    pillar: 'quant',
    topic: 'Profit & Loss',
    question: 'By selling an item for ₹720, a shopkeeper incurs a 10% loss. What should be the selling price to gain 20%?',
    options: ['₹880', '₹920', '₹960', '₹1000'],
    correctIndex: 2,
    shortcutExplanation: '90% of CP = 720 → 1% = 8. For 20% gain, SP = 120% = 120 × 8 = ₹960.',
  },
  {
    id: 'aq5',
    pillar: 'reasoning',
    topic: 'Number Series',
    question: 'Find the missing number in the series: 3, 10, 29, 66, 127, ?',
    options: ['216', '218', '220', '224'],
    correctIndex: 1,
    shortcutExplanation: 'Pattern is n³ + 2: 1³+2=3, 2³+2=10, 3³+2=29, 4³+2=66, 5³+2=127, 6³+2 = 218.',
  },
  {
    id: 'aq6',
    pillar: 'reasoning',
    topic: 'Blood Relations',
    question: 'Pointing to a woman, Aarav said, "Her mother is the only daughter of my mother." How is Aarav related to the woman?',
    options: ['Father', 'Brother', 'Maternal Uncle', 'Grandfather'],
    correctIndex: 2,
    shortcutExplanation: 'Only daughter of Aarav\'s mother = Aarav\'s sister. So the woman is Aarav\'s sister\'s daughter → Aarav is her Maternal Uncle.',
  },
  {
    id: 'aq7',
    pillar: 'reasoning',
    topic: 'Syllogisms',
    question: 'Statements: All laptops are devices. Some devices are wireless. Conclusion I: Some laptops are wireless. Conclusion II: All devices are laptops.',
    options: ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither I nor II follows'],
    correctIndex: 3,
    shortcutExplanation: 'In the minimum-overlap Venn diagram, wireless devices need not overlap laptops, and devices is larger than laptops. Neither definitely follows.',
  },
  {
    id: 'aq8',
    pillar: 'verbal',
    topic: 'Subject-Verb Agreement',
    question: 'Choose the grammatically correct sentence:',
    options: [
      'One of my friends have moved to Seattle.',
      'Each of the candidates were given a badge.',
      'Neither the lead nor the developers are available.',
      'The quality of these modules are impressive.',
    ],
    correctIndex: 2,
    shortcutExplanation: 'With "Neither...nor", the verb agrees with the nearer subject ("developers" → plural → "are"). "One of", "Each of", and "The quality" all require singular verbs.',
  },
  {
    id: 'aq9',
    pillar: 'verbal',
    topic: 'Para Jumbles',
    question: 'Arrange into a coherent paragraph: (P) This shift has reduced deployment time by 60%. (Q) Modern teams adopt CI/CD pipelines early. (R) As a result, releases happen daily instead of monthly.',
    options: ['Q - P - R', 'P - Q - R', 'R - Q - P', 'Q - R - P'],
    correctIndex: 0,
    shortcutExplanation: 'Q introduces the subject ("CI/CD pipelines"). P refers back via "This shift". R concludes with "As a result". Mandatory order: Q-P-R.',
  },
]

export const APTITUDE_ROADMAP: RoadmapWeek[] = [
  {
    week: 1,
    title: 'Arithmetic & Speed Maths Foundation',
    pillarFocus: 'Quantitative Aptitude (Part 1)',
    topics: [
      'Percentages',
      'Profit & Loss',
      'Simple Interest',
      'Compound Interest',
      'Ratio & Proportion',
      'Partnership',
      'Averages',
      'Ages',
      'Mixtures & Allegations',
      'Vedic Maths Tricks',
      'Mental Maths Tricks',
      'Approximation Techniques',
      'Shortcut Multiplication',
      'Square Tricks',
      'Cube Tricks',
      'Root Tricks',
    ],
    dailyTarget: '30 timed questions / day (45 mins)',
    milestone: 'Solve arithmetic & calculation problems in under 45 seconds using mental maths & ratio shortcuts.',
  },
  {
    week: 2,
    title: 'Rates, Numbers, Algebra, Geometry & DI',
    pillarFocus: 'Quantitative Aptitude (Part 2)',
    topics: [
      'Time & Work',
      'Pipes & Cisterns',
      'Time, Speed & Distance',
      'Boats & Streams',
      'Trains',
      'Permutations',
      'Combinations',
      'Probability',
      'Set Theory',
      'Number System',
      'Divisibility Rules',
      'HCF & LCM',
      'Simplification',
      'Surds & Indices',
      'Logarithms',
      'Progressions',
      'Coordinate Geometry',
      'Geometry',
      'Mensuration',
      'Trigonometry',
      'Statistics',
      'Data Interpretation',
      'Data Sufficiency',
      'Formula Sheets',
      'Memory Hacks',
    ],
    dailyTarget: '30 timed questions / day (50 mins)',
    milestone: 'Hit 85%+ accuracy across TCS NQT, Infosys, and Product Tech Quant sectionals.',
  },
  {
    week: 3,
    title: 'Analytical & Deductive Reasoning',
    pillarFocus: 'Logical Reasoning (Part 1)',
    topics: [
      'Number Series',
      'Alphabet Series',
      'Coding-Decoding',
      'Blood Relations',
      'Direction Sense',
      'Calendar',
      'Clock',
      'Syllogisms',
      'Statement & Conclusion',
      'Statement & Assumption',
      'Cause & Effect',
      'Analogy',
      'Classification',
      'Odd One Out',
      'Logical Deduction',
    ],
    dailyTarget: '25 reasoning questions / day (40 mins)',
    milestone: 'Zero silly errors on series, syllogisms, blood relations, and contrapositive deductions.',
  },
  {
    week: 4,
    title: 'Puzzles, Seating & Non-Verbal Mastery',
    pillarFocus: 'Logical Reasoning (Part 2)',
    topics: [
      'Seating Arrangement',
      'Puzzle Solving',
      'Cubes & Dice',
      'Mirror Images',
      'Paper Folding',
      'Figure Completion',
      'Embedded Figures',
      'Ranking',
      'Input Output',
      'Data Sufficiency',
      'Venn Diagrams',
      'Critical Reasoning',
      'Decision Making',
      'Non-Verbal Reasoning',
      'Shortcut Techniques',
    ],
    dailyTarget: '3 full puzzle sets + 15 non-verbal drills / day',
    milestone: 'Crack 5-question seating, input-output, and visual reasoning sets in under 4 minutes.',
  },
  {
    week: 5,
    title: 'Complete Verbal Ability, Grammar & RC',
    pillarFocus: 'Verbal Ability (All 27 Topics)',
    topics: [
      'Grammar Rules',
      'Parts of Speech',
      'Tenses',
      'Articles',
      'Prepositions',
      'Conjunctions',
      'Active Passive Voice',
      'Direct Indirect Speech',
      'Subject Verb Agreement',
      'Error Spotting',
      'Sentence Improvement',
      'Para Jumbles',
      'Reading Comprehension',
      'Vocabulary',
      'Synonyms',
      'Antonyms',
      'Idioms',
      'One Word Substitution',
      'Sentence Completion',
      'Cloze Test',
      'Fill in the Blanks',
      'Word Usage',
      'Analogies',
      'Spelling Correction',
      'Confusing Words',
      'Verbal Logic',
      'Shortcut Grammar Rules',
    ],
    dailyTarget: '2 RC passages + 20 grammar & vocab drills / day',
    milestone: 'Achieve 90%+ accuracy in Verbal sectionals using mandatory pairs and 4-point error scans.',
  },
  {
    week: 6,
    title: 'Company-Level & Complex Mode Simulation',
    pillarFocus: 'Full Placement Simulation',
    topics: [
      'Beginner → Company Level & PYQ Drills',
      'Topic-wise, Mixed & Timed 59s Practice',
      'Adaptive AI, Revision & Weak Topic Practice',
      'MCQ, Numerical, Fill Blanks & Drag & Drop',
      'Match Following, Assertion Reason, Coding & Case Based',
      'Complex Mode (59s Auto-Skip) Full Mock Tests',
    ],
    dailyTarget: '1 full 60-min timed mock + 30-min weak-topic review',
    milestone: 'Consistently score 85th+ percentile across Quant, Reasoning & Verbal under 59s/question pressure.',
  },
]

export interface RoadmapDay {
  day: number
  week: number
  pillarFocus: string
  topics: string[]
  task: string
}

export const APTITUDE_DAILY_ROADMAP: RoadmapDay[] = APTITUDE_ROADMAP.flatMap((weekItem) => {
  const daysPerWeek = 7
  const topics = weekItem.topics
  const perDay = Math.max(1, Math.ceil(topics.length / 6)) // Days 1-6 cover topics, Day 7 is Weekly Mock & Revision
  return Array.from({ length: daysPerWeek }, (_, i) => {
    const dayNum = (weekItem.week - 1) * 7 + (i + 1)
    if (i === 6) {
      return {
        day: dayNum,
        week: weekItem.week,
        pillarFocus: weekItem.pillarFocus,
        topics: ['Weekly Revision', 'Timed 59s Sectional Mock', 'Weak Topic Drill'],
        task: `Day ${dayNum} (Week ${weekItem.week} Review): Revise all Week ${weekItem.week} formulas, take a 20-question timed mock, and log weak topics.`,
      }
    }
    const slice = topics.slice(i * perDay, (i + 1) * perDay)
    const dayTopics = slice.length > 0 ? slice : [topics[i % topics.length]]
    return {
      day: dayNum,
      week: weekItem.week,
      pillarFocus: weekItem.pillarFocus,
      topics: dayTopics,
      task: `Learn shortcut tricks for ${dayTopics.join(', ')} → solve 25 timed questions (Beginner → Company Level).`,
    }
  })
})
