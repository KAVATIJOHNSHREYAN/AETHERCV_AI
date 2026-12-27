import { APTITUDE_QUESTIONS, AptitudePillarId, AptitudeQuestion } from './data'

export type AptitudeDifficulty = 'easy' | 'intermediate' | 'hard' | 'complex'

export const DIFFICULTY_META: {
  id: AptitudeDifficulty
  label: string
  badge: string
  description: string
  secPerQuestion: number
}[] = [
  {
    id: 'easy',
    label: 'Easy Mode',
    badge: 'Foundation',
    description: 'Clean numbers, single-step formulas, and direct pattern recognition.',
    secPerQuestion: 60,
  },
  {
    id: 'intermediate',
    label: 'Intermediate Mode',
    badge: 'Campus OA',
    description: 'Standard TCS NQT, Infosys, Deloitte & Cognizant placement difficulty.',
    secPerQuestion: 50,
  },
  {
    id: 'hard',
    label: 'Hard Mode',
    badge: 'Product Tech',
    description: 'Multi-step ratios, tighter numbers, and tricky elimination traps.',
    secPerQuestion: 45,
  },
  {
    id: 'complex',
    label: 'Complex Mode',
    badge: 'Elite / Quant',
    description: 'High-pressure multi-variable problems calibrated for top-tier OAs.',
    secPerQuestion: 40,
  },
]

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function shuffleWithCorrect(correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors])).slice(0, 4)
  while (unique.length < 4) {
    unique.push(`${randInt(10, 99)}`)
  }
  for (let i = unique.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[unique[i], unique[j]] = [unique[j], unique[i]]
  }
  return { options: unique, correctIndex: unique.indexOf(correct) }
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function lcm(a: number, b: number): number {
  return (a * b) / gcd(a, b)
}

function genQuantQuestion(difficulty: AptitudeDifficulty): AptitudeQuestion {
  const kind = difficulty === 'easy' ? randInt(1, 3) : randInt(1, 5)
  const id = `uq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

  if (kind === 1) {
    // Successive Percentage
    const inc =
      difficulty === 'easy'
        ? pick([10, 20, 50])
        : difficulty === 'complex'
        ? pick([15, 25, 35, 45])
        : pick([10, 15, 20, 25, 30, 40])
    const dec =
      difficulty === 'easy'
        ? pick([10, 20])
        : difficulty === 'complex'
        ? pick([15, 25, 35])
        : pick([10, 20, 25, 30])
    const net = Number((inc - dec - (inc * dec) / 100).toFixed(2))
    const label = net === 0 ? '0% (No change)' : net > 0 ? `${net}% increase` : `${Math.abs(net)}% decrease`
    const { options, correctIndex } = shuffleWithCorrect(label, [
      `${Math.abs(inc - dec)}% ${inc >= dec ? 'increase' : 'decrease'}`,
      `${Math.abs(net + 4)}% decrease`,
      `${Math.abs(net + 2)}% increase`,
      '1% decrease',
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Percentages (Successive Change)',
      question: `A value is first increased by ${inc}% and then decreased by ${dec}%. What is the net percentage change?`,
      options,
      correctIndex,
      shortcutExplanation: `Use the successive percentage formula: Net % = x + y + (xy / 100). Here x = +${inc}, y = -${dec}. Net = ${inc} - ${dec} + (${inc} × -${dec})/100 = ${inc - dec} - ${(inc * dec) / 100} = ${net}% (${label}).`,
    }
  }

  if (kind === 2) {
    // Time & Work (LCM Method)
    const pairs: [number, number][] = [
      [10, 15],
      [12, 24],
      [12, 18],
      [15, 30],
      [20, 30],
      [6, 12],
      [8, 24],
      [18, 36],
    ]
    const [a, b] = pick(pairs)
    const totalWork = lcm(a, b)
    const effA = totalWork / a
    const effB = totalWork / b
    const together = Number((totalWork / (effA + effB)).toFixed(2))
    const correct = `${together} days`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${Number((together + 1.5).toFixed(1))} days`,
      `${Number((together + 2).toFixed(1))} days`,
      `${Math.max(1, Number((together - 1).toFixed(1)))} days`,
      `${Math.round((a + b) / 2)} days`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Time & Work (LCM Method)',
      question: `A can complete a project in ${a} days and B can complete the same project in ${b} days. Working together, how many days will they take?`,
      options,
      correctIndex,
      shortcutExplanation: `Take Total Work = LCM(${a}, ${b}) = ${totalWork} units. A's speed = ${totalWork}/${a} = ${effA} units/day. B's speed = ${totalWork}/${b} = ${effB} units/day. Together = ${effA + effB} units/day → ${totalWork} / ${effA + effB} = ${together} days.`,
    }
  }

  if (kind === 3) {
    // Train Speed (km/h <-> m/s)
    const speedKmh = pick([36, 54, 72, 90, 108])
    const speedMs = (speedKmh * 5) / 18
    const timeSec = randInt(8, 20)
    const trainLen = speedMs * timeSec
    const correct = `${speedKmh} km/h`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${speedKmh + 18} km/h`,
      `${Math.max(18, speedKmh - 18)} km/h`,
      `${speedKmh + 9} km/h`,
      `${speedMs} km/h`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Time, Speed & Distance',
      question: `A ${trainLen}m long train crosses a stationary pole in ${timeSec} seconds. What is the speed of the train in km/h?`,
      options,
      correctIndex,
      shortcutExplanation: `Speed in m/s = Distance / Time = ${trainLen} / ${timeSec} = ${speedMs} m/s. Convert m/s to km/h by multiplying by 18/5: ${speedMs} × (18/5) = ${speedKmh} km/h.`,
    }
  }

  if (kind === 4) {
    // Profit & Loss
    const lossPct = pick([10, 20, 25])
    const gainPct = pick([10, 20, 25, 30])
    const unit = randInt(5, 20)
    const cp = unit * 100
    const spLoss = (cp * (100 - lossPct)) / 100
    const spGain = (cp * (100 + gainPct)) / 100
    const correct = `₹${spGain}`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `₹${spGain + unit * 10}`,
      `₹${spGain - unit * 10}`,
      `₹${cp + unit * 5}`,
      `₹${spLoss + unit * 20}`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Profit & Loss',
      question: `By selling an article for ₹${spLoss}, a trader suffers a ${lossPct}% loss. At what price should they sell it to earn a ${gainPct}% profit?`,
      options,
      correctIndex,
      shortcutExplanation: `A ${lossPct}% loss means ₹${spLoss} = ${100 - lossPct}% of Cost Price → 1% = ₹${unit} (so CP = ₹${cp}). For a ${gainPct}% profit, Selling Price = ${100 + gainPct}% = ${100 + gainPct} × ${unit} = ₹${spGain}.`,
    }
  }

  // Average & Sum
  const count = randInt(4, 7)
  const avg = randInt(15, 45)
  const added = randInt(2, 6)
  const newNum = avg + added * (count + 1)
  const correct = `${newNum}`
  const { options, correctIndex } = shuffleWithCorrect(correct, [
    `${newNum + count}`,
    `${newNum - added}`,
    `${avg + added}`,
    `${newNum + 4}`,
  ])
  return {
    id,
    pillar: 'quant',
    topic: 'Averages (Deviation Shortcut)',
    question: `The average of ${count} numbers is ${avg}. When one new number is added, the average increases by ${added}. What is the new number?`,
    options,
    correctIndex,
    shortcutExplanation: `Shortcut: New Number = Old Average + (Increase × New Total Count) = ${avg} + (${added} × ${count + 1}) = ${avg} + ${added * (count + 1)} = ${newNum}.`,
  }
}

function genReasoningQuestion(): AptitudeQuestion {
  const kind = randInt(1, 3)
  const id = `ur-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

  if (kind === 1) {
    // Number Series (n^2 + k or n^3 + k)
    const offset = randInt(1, 5)
    const isCube = Math.random() > 0.5
    const seq = [1, 2, 3, 4, 5].map((n) => (isCube ? n * n * n + offset : n * n + offset))
    const nextVal = isCube ? 6 * 6 * 6 + offset : 6 * 6 + offset
    const correct = `${nextVal}`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${nextVal + 2}`,
      `${nextVal - 2}`,
      `${nextVal + 4}`,
      `${nextVal - 1}`,
    ])
    return {
      id,
      pillar: 'reasoning',
      topic: 'Number Series',
      question: `Find the next number in the series: ${seq.join(', ')}, ?`,
      options,
      correctIndex,
      shortcutExplanation: `Each term follows the pattern ${isCube ? 'n³' : 'n²'} + ${offset} for n = 1, 2, 3, 4, 5. For n = 6: ${isCube ? '6³' : '6²'} + ${offset} = ${isCube ? 216 : 36} + ${offset} = ${nextVal}.`,
    }
  }

  if (kind === 2) {
    // Direction Sense (Pythagorean Triples)
    const triples: [number, number, number][] = [
      [3, 4, 5],
      [6, 8, 10],
      [5, 12, 13],
      [8, 15, 17],
      [9, 12, 15],
    ]
    const [a, b, c] = pick(triples)
    const correct = `${c} km`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${a + b} km`,
      `${Math.abs(b - a)} km`,
      `${c + 2} km`,
      `${c - 1} km`,
    ])
    return {
      id,
      pillar: 'reasoning',
      topic: 'Direction Sense',
      question: `A person walks ${a} km North, then turns right and walks ${b} km East. What is the shortest distance from the starting point?`,
      options,
      correctIndex,
      shortcutExplanation: `North and East form a 90° right angle. By Pythagoras Theorem: Shortest Distance = √(${a}² + ${b}²) = √(${a * a} + ${b * b}) = √${c * c} = ${c} km.`,
    }
  }

  // Coding-Decoding (+shift)
  const words = ['CODE', 'DATA', 'JAVA', 'NODE', 'TECH', 'WORK', 'FAST', 'TEST']
  const word = pick(words)
  const shift = randInt(1, 3)
  const encode = (w: string) =>
    w
      .split('')
      .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift) % 26) + 65))
      .join('')
  const targetWord = pick(words.filter((w) => w !== word))
  const encodedSample = encode(word)
  const correct = encode(targetWord)
  const wrong1 = encode(targetWord).slice(0, -1) + 'Z'
  const wrong2 = targetWord
    .split('')
    .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift + 1) % 26) + 65))
    .join('')
  const wrong3 = targetWord
    .split('')
    .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift + 2) % 26) + 65))
    .join('')
  const { options, correctIndex } = shuffleWithCorrect(correct, [wrong1, wrong2, wrong3])
  return {
    id,
    pillar: 'reasoning',
    topic: 'Coding-Decoding',
    question: `In a certain code language, "${word}" is written as "${encodedSample}". How will "${targetWord}" be written in the same code?`,
    options,
    correctIndex,
    shortcutExplanation: `Every letter in "${word}" is shifted forward by +${shift} position(s) in the alphabet to get "${encodedSample}". Applying the same +${shift} shift to "${targetWord}" gives "${correct}".`,
  }
}

const VERBAL_BANK: Omit<AptitudeQuestion, 'id'>[] = [
  ...APTITUDE_QUESTIONS.filter((q) => q.pillar === 'verbal').map(({ id: _, ...rest }) => rest),
  {
    pillar: 'verbal',
    topic: 'Error Spotting',
    question: 'Choose the grammatically correct sentence:',
    options: [
      'Each of the engineers have submitted their report.',
      'Each of the engineers has submitted their report.',
      'Each of the engineer has submitted their report.',
      'Each of engineers have submitted the report.',
    ],
    correctIndex: 1,
    shortcutExplanation: '"Each of the + Plural Noun" ALWAYS takes a SINGULAR verb ("has", not "have").',
  },
  {
    pillar: 'verbal',
    topic: 'Vocabulary (Synonyms)',
    question: 'Choose the word closest in meaning to "MITIGATE":',
    options: ['Worsen', 'Alleviate', 'Ignore', 'Complicate'],
    correctIndex: 1,
    shortcutExplanation: '"Mitigate" means to make something less severe or painful. "Alleviate" is its direct synonym; "Worsen" and "Complicate" are antonyms.',
  },
  {
    pillar: 'verbal',
    topic: 'Vocabulary (Antonyms)',
    question: 'Choose the word opposite in meaning to "EPHEMERAL":',
    options: ['Temporary', 'Brief', 'Permanent', 'Fragile'],
    correctIndex: 2,
    shortcutExplanation: '"Ephemeral" means lasting for a very short time. Its direct opposite (antonym) is "Permanent".',
  },
  {
    pillar: 'verbal',
    topic: 'Sentence Correction',
    question: 'Identify the correct sentence:',
    options: [
      'Scarcely had he entered the room than the phone rang.',
      'Scarcely had he entered the room when the phone rang.',
      'Scarcely he had entered the room when the phone rang.',
      'Scarcely had he entered the room then the phone rang.',
    ],
    correctIndex: 1,
    shortcutExplanation: 'Correlative conjunction rule: "Hardly / Scarcely" is ALWAYS paired with "when" (never "than"), and uses inverted verb order ("had he").',
  },
]

function genVerbalQuestion(): AptitudeQuestion {
  const item = pick(VERBAL_BANK)
  return {
    ...item,
    id: `uv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  }
}

export function generateUnlimitedQuestion(
  pillar: 'all' | AptitudePillarId,
  difficulty: AptitudeDifficulty = 'intermediate'
): AptitudeQuestion {
  const chosen: AptitudePillarId =
    pillar === 'all' ? pick(['quant', 'reasoning', 'verbal']) : pillar

  if (chosen === 'quant') return genQuantQuestion(difficulty)
  if (chosen === 'reasoning') return genReasoningQuestion()
  return genVerbalQuestion()
}

export function generateMockTest(
  pillar: 'all' | AptitudePillarId,
  difficulty: AptitudeDifficulty,
  count: number
): AptitudeQuestion[] {
  return Array.from({ length: count }, () => generateUnlimitedQuestion(pillar, difficulty))
}
