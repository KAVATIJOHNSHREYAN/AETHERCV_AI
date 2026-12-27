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
  const kind = difficulty === 'easy' ? randInt(1, 5) : difficulty === 'complex' ? randInt(1, 14) : randInt(1, 12)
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

  if (kind === 6) {
    // 2-Year CI - SI Difference Shortcut: P * (R/100)^2
    const r = pick([5, 10, 15, 20])
    const base = randInt(2, 12)
    const p = base * 1000
    const diff = Number(((p * r * r) / 10000).toFixed(2))
    const correct = `₹${diff}`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `₹${diff + 10}`,
      `₹${diff * 2}`,
      `₹${Math.max(5, diff - 10)}`,
      `₹${diff + 25}`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Compound vs Simple Interest',
      question: `What is the difference between Compound Interest and Simple Interest on ₹${p} at ${r}% per annum for 2 years?`,
      options,
      correctIndex,
      shortcutExplanation: `2-Year CI - SI Shortcut = P × (R / 100)² = ${p} × (${r}/100)² = ${p} × ${(r * r) / 10000} = ₹${diff}.`,
    }
  }

  if (kind === 7) {
    // Ratio & Ages
    const mult = randInt(3, 9)
    const r1 = pick([2, 3, 4])
    const r2 = r1 + pick([1, 2])
    const years = pick([4, 5, 6, 8])
    const ageA = r1 * mult
    const ageB = r2 * mult
    const sumFuture = ageA + ageB + 2 * years
    const correct = `${ageA} years`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${ageB} years`,
      `${ageA + years} years`,
      `${ageA + 4} years`,
      `${Math.max(4, ageA - 3)} years`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Ratios & Ages',
      question: `The present ages of A and B are in the ratio ${r1}:${r2}. After ${years} years, the sum of their ages will be ${sumFuture} years. What is A's present age?`,
      options,
      correctIndex,
      shortcutExplanation: `Present sum of ages = ${sumFuture} - (2 × ${years}) = ${ageA + ageB}. Total ratio parts = ${r1} + ${r2} = ${r1 + r2}. So 1 part = ${mult}, and A's age = ${r1} × ${mult} = ${ageA} years.`,
    }
  }

  if (kind === 8) {
    // Pipes & Cisterns (Complex net fill rate)
    const fillPairs: [number, number][] = [
      [10, 15],
      [12, 20],
      [15, 30],
      [20, 30],
    ]
    const [f1, f2] = pick(fillPairs)
    const empty = f2 * 2
    const total = lcm(lcm(f1, f2), empty)
    const netRate = total / f1 + total / f2 - total / empty
    const time = Number((total / netRate).toFixed(2))
    const correct = `${time} hours`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${Number((time + 1.5).toFixed(2))} hours`,
      `${Number((time + 3).toFixed(2))} hours`,
      `${Math.max(1, Number((time - 1).toFixed(2)))} hours`,
      `${f1} hours`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Pipes & Cisterns (3-Pipe LCM)',
      question: `Pipe A fills a tank in ${f1} hrs, Pipe B fills it in ${f2} hrs, and Pipe C empties it in ${empty} hrs. If all 3 are opened together, how long to fill the tank?`,
      options,
      correctIndex,
      shortcutExplanation: `Total capacity = LCM(${f1}, ${f2}, ${empty}) = ${total} units. Net rate = +${total / f1} + ${total / f2} - ${total / empty} = ${netRate} units/hr → ${total} / ${netRate} = ${time} hours.`,
    }
  }

  if (kind === 9) {
    // Unit Digit Cyclicity (Book Day 1)
    const base = pick([2, 3, 7, 8])
    const power = randInt(23, 99)
    const cycles: Record<number, number[]> = {
      2: [2, 4, 8, 6],
      3: [3, 9, 7, 1],
      7: [7, 9, 3, 1],
      8: [8, 4, 2, 6],
    }
    const rem = power % 4
    const ans = cycles[base][rem === 0 ? 3 : rem - 1]
    const correct = `${ans}`
    const { options, correctIndex } = shuffleWithCorrect(correct, ['1', '3', '7', '9', '2', '4', '6', '8'].filter((x) => x !== correct))
    return {
      id,
      pillar: 'quant',
      topic: 'Number System (Unit Digit Cyclicity)',
      question: `What is the unit digit of ${base}^${power}?`,
      options,
      correctIndex,
      shortcutExplanation: `Cycle of ${base} is [${cycles[base].join(', ')}] (length 4). Divide power ${power} by 4 → remainder ${rem} (${rem === 0 ? 'use 4th term' : `use term #${rem}`}) → unit digit is ${ans}.`,
    }
  }

  if (kind === 10) {
    // Trailing Zeros in n! (Book Day 1)
    const n = pick([50, 75, 100, 125, 150, 200, 250])
    const zeros = Math.floor(n / 5) + Math.floor(n / 25) + Math.floor(n / 125)
    const correct = `${zeros}`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${zeros - 2}`,
      `${zeros + 2}`,
      `${Math.floor(n / 5)}`,
      `${zeros + 5}`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Number System (Trailing Zeros)',
      question: `How many trailing zeros are at the end of ${n}!?`,
      options,
      correctIndex,
      shortcutExplanation: `Formula: ⌊n/5⌋ + ⌊n/25⌋ + ⌊n/125⌋ = ${Math.floor(n / 5)} + ${Math.floor(n / 25)} + ${Math.floor(n / 125)} = ${zeros} trailing zeros.`,
    }
  }

  if (kind === 11) {
    // Same Selling Price Trap (Book Day 4)
    const pct = pick([10, 20, 25, 30])
    const loss = Number(((pct * pct) / 100).toFixed(2))
    const correct = `${loss}% loss`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      'No profit, no loss',
      `${loss}% profit`,
      `${loss * 2}% loss`,
      `${pct / 2}% loss`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Profit & Loss (Same SP Trap)',
      question: `Two items are sold at the same selling price of ₹12,000 each — one at ${pct}% profit and the other at ${pct}% loss. What is the overall result?`,
      options,
      correctIndex,
      shortcutExplanation: `Same SP with equal x% profit and x% loss is ALWAYS an overall loss of x²/100 % = ${pct}²/100 = ${loss}% loss.`,
    }
  }

  if (kind === 12) {
    // Dishonest Dealer False Weight (Book Day 4)
    const given = pick([800, 900, 750])
    const error = 1000 - given
    const gain = Number(((error / given) * 100).toFixed(2))
    const correct = `${gain}%`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${error / 10}%`,
      `${Number((gain + 5).toFixed(2))}%`,
      `${Number((gain - 2.5).toFixed(2))}%`,
      '15%',
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Profit & Loss (Dishonest Dealer)',
      question: `A shopkeeper claims to sell at cost price but uses a false weight of ${given} g instead of 1 kg. What is his real gain %?`,
      options,
      correctIndex,
      shortcutExplanation: `False Weight Gain % = Error / (True - Error) × 100 = ${error} / ${given} × 100 = ${gain}%. Always divide by what was actually given.`,
    }
  }

  if (kind === 13) {
    // CI Growth to Multiple (Book Day 5)
    const k = pick([2, 3])
    const years = pick([4, 5, 6])
    const power = pick([2, 3])
    const targetMult = Math.pow(k, power)
    const ans = years * power
    const correct = `${ans} years`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${years * targetMult} years`,
      `${ans + years} years`,
      `${ans - 2} years`,
      `${years + targetMult} years`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Compound Interest (Multiple Growth)',
      question: `A sum becomes ${k} times itself in ${years} years at compound interest. In how many years will it become ${targetMult} times?`,
      options,
      correctIndex,
      shortcutExplanation: `Under CI, if a sum becomes k times in n years, it becomes k^m times in m × n years. Since ${targetMult} = ${k}^${power}, time = ${power} × ${years} = ${ans} years.`,
    }
  }

  if (kind === 14) {
    // Boats & Streams (Book Day 9)
    const boat = pick([10, 12, 15, 18])
    const stream = pick([2, 3, 4])
    const down = boat + stream
    const up = boat - stream
    const correct = `${stream} km/h`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${boat} km/h`,
      `${stream + 1} km/h`,
      `${stream + 2} km/h`,
      `${Math.max(1, stream - 1)} km/h`,
    ])
    return {
      id,
      pillar: 'quant',
      topic: 'Boats & Streams',
      question: `A boat travels downstream at ${down} km/h and upstream at ${up} km/h. What is the speed of the stream?`,
      options,
      correctIndex,
      shortcutExplanation: `Stream speed S = (Downstream - Upstream) / 2 = (${down} - ${up}) / 2 = ${stream} km/h. (Boat speed B = (D + U) / 2 = ${boat} km/h).`,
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
  const kind = randInt(1, 5)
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

  if (kind === 4) {
    // Clock Angle Formula: |30H - 5.5M|
    const hour = randInt(1, 11)
    const minute = pick([10, 15, 20, 25, 30, 35, 40, 45, 50])
    const raw = Math.abs(30 * hour - 5.5 * minute)
    const angle = Math.min(raw, 360 - raw)
    const correct = `${angle}°`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${angle + 15}°`,
      `${Math.abs(angle - 12.5)}°`,
      `${angle + 7.5}°`,
      `${Math.min(180, angle + 22.5)}°`,
    ])
    return {
      id,
      pillar: 'reasoning',
      topic: 'Clocks & Angles',
      question: `What is the smaller angle between the hour hand and minute hand of a clock at ${hour}:${minute}?`,
      options,
      correctIndex,
      shortcutExplanation: `Clock Angle Formula = |30H - 5.5M| = |30(${hour}) - 5.5(${minute})| = |${30 * hour} - ${5.5 * minute}| = ${raw}°. Smaller angle = min(${raw}°, ${360 - raw}°) = ${angle}°.`,
    }
  }

  if (kind === 5) {
    // Alternating Dual Series
    const a0 = randInt(4, 15)
    const d1 = randInt(3, 7)
    const b0 = randInt(20, 40)
    const d2 = randInt(2, 5)
    const seq = [a0, b0, a0 + d1, b0 - d2, a0 + 2 * d1, b0 - 2 * d2]
    const nextVal = a0 + 3 * d1
    const correct = `${nextVal}`
    const { options, correctIndex } = shuffleWithCorrect(correct, [
      `${b0 - 3 * d2}`,
      `${nextVal + d1}`,
      `${nextVal - 2}`,
      `${nextVal + 3}`,
    ])
    return {
      id,
      pillar: 'reasoning',
      topic: 'Alternating Dual Series',
      question: `Find the next term in the alternating series: ${seq.join(', ')}, ?`,
      options,
      correctIndex,
      shortcutExplanation: `Split into two alternating series: Odd positions (${a0}, ${a0 + d1}, ${a0 + 2 * d1} → +${d1} each) and Even positions (${b0}, ${b0 - d2}, ${b0 - 2 * d2} → -${d2} each). The 7th term is an odd position: ${a0 + 2 * d1} + ${d1} = ${nextVal}.`,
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
  {
    pillar: 'verbal',
    topic: 'Vocabulary (Synonyms)',
    question: 'Choose the word closest in meaning to "UBIQUITOUS":',
    options: ['Rare', 'Omnipresent', 'Hidden', 'Outdated'],
    correctIndex: 1,
    shortcutExplanation: '"Ubiquitous" means present, appearing, or found everywhere — directly synonymous with "Omnipresent".',
  },
  {
    pillar: 'verbal',
    topic: 'Vocabulary (Antonyms)',
    question: 'Choose the word opposite in meaning to "PRAGMATIC":',
    options: ['Practical', 'Realistic', 'Idealistic', 'Sensible'],
    correctIndex: 2,
    shortcutExplanation: '"Pragmatic" means dealing with things sensibly and realistically. Its antonym is "Idealistic".',
  },
  {
    pillar: 'verbal',
    topic: 'Idioms & Phrases',
    question: 'What does the idiom "to cut corners" mean in a professional context?',
    options: [
      'To optimize performance cleanly',
      'To do something in the easiest or cheapest way, sacrificing quality',
      'To finish a project ahead of schedule with extra testing',
      'To delegate tasks to another team',
    ],
    correctIndex: 1,
    shortcutExplanation: '"Cut corners" means skipping important steps to save time or money, usually reducing quality.',
  },
  {
    pillar: 'verbal',
    topic: 'Prepositions & Usage',
    question: 'Choose the grammatically correct sentence:',
    options: [
      'She is senior than me by two years.',
      'She is senior to me by two years.',
      'She is more senior than me by two years.',
      'She is senior from me by two years.',
    ],
    correctIndex: 1,
    shortcutExplanation: 'Latin comparatives (senior, junior, superior, inferior, prior) ALWAYS take "to" — never "than" or "more".',
  },
  {
    pillar: 'verbal',
    topic: 'Commonly Confused Words (Day 20)',
    question: 'Choose the correct word: "The new policy will ___ every employee."',
    options: ['effect', 'affect', 'affection', 'effective'],
    correctIndex: 1,
    shortcutExplanation: 'Affect = verb (to influence); Effect = noun (the result). After "will", we need a verb → "affect".',
  },
  {
    pillar: 'verbal',
    topic: 'Subject-Verb Agreement (Day 20)',
    question: 'Fill in the blank: "The number of applicants who passed ___ increased this year."',
    options: ['have', 'has', 'were', 'are'],
    correctIndex: 1,
    shortcutExplanation: '"The number of + plural noun" takes a SINGULAR verb ("has"). ("A number of" takes a plural verb.)',
  },
  {
    pillar: 'verbal',
    topic: 'Idioms & Phrases (Day 20)',
    question: 'What does the idiom "to burn the midnight oil" mean?',
    options: [
      'To waste resources',
      'To work or study late into the night',
      'To start an argument',
      'To give up early',
    ],
    correctIndex: 1,
    shortcutExplanation: '"Burn the midnight oil" is a classic placement idiom meaning to work or study late into the night.',
  },
  {
    pillar: 'verbal',
    topic: 'One-Word Substitution (Day 20)',
    question: 'One word for "agreed by everyone":',
    options: ['Ambiguous', 'Unanimous', 'Inevitable', 'Bilingual'],
    correctIndex: 1,
    shortcutExplanation: '"Unanimous" means fully in agreement (agreed by everyone). "Ambiguous" = unclear; "Inevitable" = unavoidable.',
  },
]

const recentQuestionTexts: string[] = []

function genVerbalQuestion(): AptitudeQuestion {
  const unseen = VERBAL_BANK.filter((item) => !recentQuestionTexts.includes(item.question))
  const item = pick(unseen.length > 0 ? unseen : VERBAL_BANK)
  return {
    ...item,
    id: `uv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  }
}

export function generateUnlimitedQuestion(
  pillar: 'all' | AptitudePillarId,
  difficulty: AptitudeDifficulty = 'intermediate'
): AptitudeQuestion {
  for (let attempt = 0; attempt < 8; attempt++) {
    const chosen: AptitudePillarId =
      pillar === 'all' ? pick(['quant', 'reasoning', 'verbal']) : pillar

    const q =
      chosen === 'quant'
        ? genQuantQuestion(difficulty)
        : chosen === 'reasoning'
        ? genReasoningQuestion()
        : genVerbalQuestion()

    if (!recentQuestionTexts.includes(q.question) || attempt === 7) {
      recentQuestionTexts.push(q.question)
      if (recentQuestionTexts.length > 40) recentQuestionTexts.shift()
      return q
    }
  }
  return genQuantQuestion(difficulty)
}

export function generateMockTest(
  pillar: 'all' | AptitudePillarId,
  difficulty: AptitudeDifficulty,
  count: number
): AptitudeQuestion[] {
  const seenInTest = new Set<string>()
  const result: AptitudeQuestion[] = []
  let guard = 0
  while (result.length < count && guard < count * 6) {
    guard++
    const q = generateUnlimitedQuestion(pillar, difficulty)
    if (!seenInTest.has(q.question)) {
      seenInTest.add(q.question)
      result.push(q)
    }
  }
  return result
}
