// "Your turn, by hand" for module 2. Same shape as describeTurns.js: fresh friendly numbers, one step
// at a time in plain words, every step checked. Where a table would be needed on paper (z, t), the
// exercise prints the few rows it needs, so nothing outside the page is required.
import { normCdf } from '../bench/distributions.js'
import { int, pick, round, show } from './handwork.js'

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n')
const PAIRS = Array.from({ length: 36 }, (_, i) => [1 + Math.floor(i / 6), 1 + (i % 6)])
const DICE = [
  ['the total is 7', (a, b) => a + b === 7],
  ['a double', (a, b) => a === b],
  ['at least one six', (a, b) => a === 6 || b === 6],
  ['the first die is even', a => a % 2 === 0],
  ['the second die shows 1 or 2', (a, b) => b <= 2],
  ['the total is 10 or more', (a, b) => a + b >= 10],
  ['the total is 4 or less', (a, b) => a + b <= 4],
  ['the first die is a six', a => a === 6],
]
const fact = k => (k <= 1 ? 1 : k * fact(k - 1))
const comb = (n, k) => fact(n) / (fact(k) * fact(n - k))

export const probabilityTurns = {
  'stat-prob-rules': {
    title: 'Count it out on two dice',
    intro: 'Two dice can land 36 ways. Sketch the 6 × 6 grid (first die down, second across) and mark the squares in each event, or picture the playground\'s grid.',
    make(rng) {
      const i = int(rng, 0, DICE.length - 1)
      let j = int(rng, 0, DICE.length - 2); if (j >= i) j++
      return { i, j }
    },
    show: d => `**Event A:** ${DICE[d.i][0]}.  **Event B:** ${DICE[d.j][0]}.`,
    steps: d => {
      const A = PAIRS.filter(([x, y]) => DICE[d.i][1](x, y)).length, B = PAIRS.filter(([x, y]) => DICE[d.j][1](x, y)).length
      const both = PAIRS.filter(([x, y]) => DICE[d.i][1](x, y) && DICE[d.j][1](x, y)).length
      const independent = Math.abs(both / 36 - (A / 36) * (B / 36)) < 1e-12
      return [
        { ask: 'How many of the 36 outcomes are in **A**?', answer: A, tol: 0, hint: 'Go row by row through the grid and count the squares where A happens.' },
        { ask: 'What is **P(A)** as a decimal?', answer: A / 36, shown: show(A / 36, 4), tol: 0.005, hint: `Your count ÷ 36.` },
        { ask: 'What is **P(not A)**?', answer: 1 - A / 36, shown: show(1 - A / 36, 4), tol: 0.005, hint: '1 minus P(A): every outcome is either in A or not.' },
        { ask: 'How many outcomes are in **both A and B**?', answer: both, tol: 0, hint: 'Count the squares where both happen at once. It can be 0.' },
        { ask: 'Use the addition rule: **P(A or B)** = P(A) + P(B) − P(A and B). As a decimal?', answer: (A + B - both) / 36, shown: show((A + B - both) / 36, 4), tol: 0.005, hint: `B has ${B} outcomes. (${A} + ${B} − your "both" count) ÷ 36.` },
        { ask: 'Are A and B **independent** (is P(A and B) equal to P(A) × P(B))?', options: ['Yes', 'No'], correct: independent ? 0 : 1, hint: `Compare ${both}/36 with (${A}/36) × (${B}/36).` },
      ]
    },
    working: d => {
      const A = PAIRS.filter(([x, y]) => DICE[d.i][1](x, y)), B = PAIRS.filter(([x, y]) => DICE[d.j][1](x, y))
      const both = A.filter(([x, y]) => DICE[d.j][1](x, y))
      const list = xs => xs.map(([x, y]) => `(${x},${y})`).join(' ') || 'none'
      return `**A** (${A.length}): ${list(A)}\n\n**B** (${B.length}): ${list(B)}\n\n**Both** (${both.length}): ${list(both)}\n\nP(A) = ${A.length}/36 ≈ ${show(A.length / 36, 4)}; P(not A) = ${36 - A.length}/36; P(A or B) = (${A.length} + ${B.length} − ${both.length}) / 36 = ${A.length + B.length - both.length}/36 ≈ ${show((A.length + B.length - both.length) / 36, 4)}.\n\nP(A) × P(B) = ${show(A.length * B.length / 1296, 4)} and P(A and B) = ${show(both.length / 36, 4)}: ${Math.abs(both.length / 36 - A.length * B.length / 1296) < 1e-12 ? 'equal, so **independent**' : 'different, so **not independent**'}.`
    },
  },

  'stat-conditional': {
    title: 'Read a two-way table',
    intro: 'Parts counted by shift and result. "Given" means: look only at that row or column, and divide by its total.',
    make(rng) {
      const day = int(rng, 8, 20) * 10, night = int(rng, 5, 15) * 10
      return { day, night, dDay: int(rng, 2, Math.round(day * 0.08)), dNight: int(rng, 3, Math.round(night * 0.2)) }
    },
    show: d => table(['', 'defective', 'good', 'total'], [['day', d.dDay, d.day - d.dDay, d.day], ['night', d.dNight, d.night - d.dNight, d.night], ['**total**', d.dDay + d.dNight, d.day + d.night - d.dDay - d.dNight, d.day + d.night]]),
    steps: d => {
      const D = d.dDay + d.dNight, N = d.day + d.night
      return [
        { ask: 'What percent of **all** parts are defective?', answer: round(D / N * 100), unit: '%', tol: 0.1, hint: `All defective parts (${D}) ÷ all parts (${N}) × 100.` },
        { ask: 'What is **P(defective | night)**, as a percent?', answer: round(d.dNight / d.night * 100), unit: '%', tol: 0.1, hint: 'Look only at the night row: its defective count ÷ the night total.' },
        { ask: 'What is **P(defective | day)**, as a percent?', answer: round(d.dDay / d.day * 100), unit: '%', tol: 0.1, hint: 'Look only at the day row.' },
        { ask: 'What is **P(night | defective)**, as a percent? (Which share of the defective parts came from nights?)', answer: round(d.dNight / D * 100), unit: '%', tol: 0.1, hint: `Look only at the defective column: night's defective count ÷ all ${D} defective parts.` },
        { ask: 'Is a night part more likely to be defective than a day part?', options: ['Yes', 'No'], correct: d.dNight / d.night > d.dDay / d.day ? 0 : 1, hint: 'Compare your two "given" answers, not the counts: the shifts made different numbers of parts.' },
      ]
    },
    working: d => {
      const D = d.dDay + d.dNight, N = d.day + d.night
      return `P(defective) = ${D} ÷ ${N} = **${show(D / N * 100)}%**.\n\nP(defective | night) = ${d.dNight} ÷ ${d.night} = **${show(d.dNight / d.night * 100)}%**; P(defective | day) = ${d.dDay} ÷ ${d.day} = **${show(d.dDay / d.day * 100)}%**.\n\nP(night | defective) = ${d.dNight} ÷ ${D} = **${show(d.dNight / D * 100)}%**. Notice how different it is from P(defective | night): the order of "given" matters.`
    },
  },

  'stat-counting': {
    title: 'Orders and choices',
    intro: 'A number of machines, and some to pick for a job. First count with order mattering, then without.',
    make: rng => { const n = int(rng, 5, 9); return { n, k: int(rng, 2, Math.min(4, n - 2)) } },
    show: d => `**${d.n}** machines; pick **${d.k}** of them.`,
    steps: d => {
      const P = fact(d.n) / fact(d.n - d.k)
      return [
        { ask: `How many ways to pick ${d.k} **in order** (a first, a second${d.k > 2 ? ', …' : ''})?`, answer: P, tol: 0, hint: `Multiply ${d.k} numbers counting down from ${d.n}: ${Array.from({ length: d.k }, (_, i) => d.n - i).join(' × ')}.` },
        { ask: `How many ways can ${d.k} chosen machines be **put in order** among themselves (${d.k}!)?`, answer: fact(d.k), tol: 0, hint: `${Array.from({ length: d.k }, (_, i) => d.k - i).join(' × ')}.` },
        { ask: `How many ways to **choose** ${d.k} when order doesn't matter?`, answer: comb(d.n, d.k), tol: 0, hint: 'Divide the number of orders by the number of ways to order each group.' },
        { ask: `Machine A is one of the ${d.n}. If ${d.k} are chosen at random, what is the chance A is among them? (As a decimal.)`, answer: d.k / d.n, shown: show(d.k / d.n, 4), tol: 0.005, hint: `Choices that include A: A plus ${d.k - 1} of the other ${d.n - 1}. Divide by all choices. (It simplifies to ${d.k} ÷ ${d.n}.)` },
      ]
    },
    working: d => {
      const P = fact(d.n) / fact(d.n - d.k)
      return `Orders: ${Array.from({ length: d.k }, (_, i) => d.n - i).join(' × ')} = **${P}**. Each group of ${d.k} can be ordered ${d.k}! = **${fact(d.k)}** ways, so choices: ${P} ÷ ${fact(d.k)} = **${comb(d.n, d.k)}**.\n\nChoices containing A: choose the other ${d.k - 1} from ${d.n - 1}: ${comb(d.n - 1, d.k - 1)}. Chance: ${comb(d.n - 1, d.k - 1)} ÷ ${comb(d.n, d.k)} = **${show(d.k / d.n, 4)}**, which is just ${d.k} ÷ ${d.n}.`
    },
  },

  'stat-random-vars': {
    title: 'A small binomial, by hand',
    intro: 'Each part is defective with the same chance p, independently. X is the number of defective parts in a small sample. Build its table.',
    make: rng => ({ n: pick(rng, [2, 3]), p: pick(rng, [0.1, 0.2, 0.3, 0.4]) }),
    show: d => `Sample of **n = ${d.n}** parts; each is defective with chance **p = ${d.p}**, so good with chance **${show(1 - d.p)}**.`,
    steps: d => {
      const q = 1 - d.p, P = k => comb(d.n, k) * d.p ** k * q ** (d.n - k)
      return [
        { ask: '**P(X = 0)**: every part good.', answer: P(0), shown: show(P(0), 4), tol: 0.001, hint: `Multiply the chance of "good" by itself ${d.n} times: ${show(q)}${d.n === 2 ? '²' : '³'}.` },
        { ask: `**P(X = ${d.n})**: every part defective.`, answer: P(d.n), shown: show(P(d.n), 4), tol: 0.001, hint: `${d.p} multiplied by itself ${d.n} times.` },
        { ask: '**P(X = 1)**: exactly one defective part.', answer: P(1), shown: show(P(1), 4), tol: 0.001, hint: `There are ${d.n} places the bad part could be. Each way has chance ${d.p} × ${show(q)}${d.n === 3 ? ' × ' + show(q) : ''}. Multiply by ${d.n}.` },
        ...(d.n === 3 ? [{ ask: '**P(X = 2)**: exactly two defective parts.', answer: P(2), shown: show(P(2), 4), tol: 0.001, hint: `Use what is left over: all four probabilities must add up to 1.` }] : []),
        { ask: 'The **expected number** of defective parts, E(X):', answer: d.n * d.p, shown: show(d.n * d.p), tol: 0.001, hint: 'Each value times its probability, added up. Check: it equals n × p.' },
      ]
    },
    working: d => {
      const q = 1 - d.p, rows = Array.from({ length: d.n + 1 }, (_, k) => [k, comb(d.n, k), show(comb(d.n, k) * d.p ** k * q ** (d.n - k), 4), show(k * comb(d.n, k) * d.p ** k * q ** (d.n - k), 4)])
      return `${table(['x', 'ways', 'P(X = x)', 'x × P'], [...rows, ['**total**', '', '**1**', `**${show(d.n * d.p, 4)}**`]])}\n\n"Ways" is how many orders of good and bad give x defective parts: $\\binom{${d.n}}{x}$. E(X) = ${d.n} × ${d.p} = **${show(d.n * d.p)}**.`
    },
  },

  'stat-normal': {
    title: 'z-scores with a z-table',
    intro: 'Measurements follow a normal curve. Turn a value into a z-score, then read areas from the small z-table below. For a negative z, use the curve\'s symmetry: the area left of −z equals the area right of z.',
    make: rng => ({ mu: int(rng, 10, 20) * 5, sigma: pick(rng, [2, 4, 5, 8, 10]), z: pick(rng, [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5]) }),
    show: d => `Mean **μ = ${d.mu}**, standard deviation **σ = ${d.sigma}**. The value is **x = ${d.mu + d.z * d.sigma}**.\n\n${table(['z', '0.5', '1.0', '1.5', '2.0', '2.5'], [['area left of z', ...[0.5, 1, 1.5, 2, 2.5].map(z => normCdf(z).toFixed(4))]])}`,
    steps: d => {
      const left = normCdf(d.z)
      return [
        { ask: 'What is the **z-score** of x? (x − mean) ÷ standard deviation.', answer: d.z, tol: 0.01, hint: `(${d.mu + d.z * d.sigma} − ${d.mu}) ÷ ${d.sigma}. It is negative if x is below the mean.` },
        { ask: 'What share of values lies **below** x? (As a decimal.)', answer: left, shown: left.toFixed(4), tol: 0.002, hint: d.z > 0 ? 'Read the table at your z.' : `For a negative z: the area left of ${d.z} equals 1 minus the table's value at ${-d.z}.` },
        { ask: 'What share lies **above** x?', answer: 1 - left, shown: (1 - left).toFixed(4), tol: 0.002, hint: '1 minus the share below.' },
        { ask: `What share lies **within ${Math.abs(d.z)} standard deviation${Math.abs(d.z) === 1 ? '' : 's'}** of the mean, on either side?`, answer: 2 * normCdf(Math.abs(d.z)) - 1, shown: (2 * normCdf(Math.abs(d.z)) - 1).toFixed(4), tol: 0.003, hint: 'Take one tail off each side: 1 − 2 × (the area beyond your z on one side).' },
      ]
    },
    working: d => {
      const x = d.mu + d.z * d.sigma, left = normCdf(d.z), a = Math.abs(d.z)
      return `z = (${x} − ${d.mu}) ÷ ${d.sigma} = **${d.z}**.\n\nBelow x: ${d.z > 0 ? `the table at ${d.z}: **${left.toFixed(4)}**` : `1 − (table at ${a}) = 1 − ${normCdf(a).toFixed(4)} = **${left.toFixed(4)}**`}. Above x: 1 − ${left.toFixed(4)} = **${(1 - left).toFixed(4)}**.\n\nWithin ${a} sd: each tail beyond ±${a} is ${(1 - normCdf(a)).toFixed(4)}, so 1 − 2 × ${(1 - normCdf(a)).toFixed(4)} = **${(2 * normCdf(a) - 1).toFixed(4)}**.`
    },
  },

  'stat-t-chi-f': {
    title: 'Build a t statistic',
    intro: 'A sample of cycle times is checked against the planned 60 seconds. Work out how many standard errors the sample mean is from the plan, then compare with the t cutoff.',
    make: rng => {
      const n = pick(rng, [4, 9, 16, 25]), s = pick(rng, [1, 2, 3, 4])
      const se = s / Math.sqrt(n)
      return { n, s, mean: round(60 + pick(rng, [-1, 1]) * se * pick(rng, [0.5, 1, 1.5, 2.5, 3, 4]), 3) }
    },
    show: d => `**n = ${d.n}** cycles, sample mean **x̄ = ${d.mean} s**, sample standard deviation **s = ${d.s} s**. Planned: **60 s**.\n\n${table(['df', '3', '8', '15', '24'], [['t cutoff, 2.5% in each tail', '3.182', '2.306', '2.131', '2.064']])}`,
    steps: d => {
      const se = d.s / Math.sqrt(d.n), t = (d.mean - 60) / se, cut = { 3: 3.182, 8: 2.306, 15: 2.131, 24: 2.064 }[d.n - 1]
      return [
        { ask: 'What is **√n**?', answer: Math.sqrt(d.n), tol: 0, hint: `The number that, times itself, gives ${d.n}.` },
        { ask: 'The **standard error**, s ÷ √n:', answer: se, shown: show(se, 4), tol: 0.005, hint: `${d.s} ÷ ${Math.sqrt(d.n)}.` },
        { ask: 'The **t statistic**, (x̄ − 60) ÷ standard error:', answer: t, shown: show(t), tol: 0.02, hint: 'Subtract the plan from the sample mean, then divide by the standard error. It is negative if the sample was faster.' },
        { ask: 'The **degrees of freedom**, n − 1:', answer: d.n - 1, tol: 0, hint: 'One less than the sample size.' },
        { ask: `Is t further from 0 than the cutoff for that df (${cut})?`, options: ['Yes: a real difference is likely', 'No: this could easily be chance'], correct: Math.abs(t) > cut ? 0 : 1, hint: 'Ignore the sign of t: compare its size with the cutoff.' },
      ]
    },
    working: d => {
      const se = d.s / Math.sqrt(d.n), t = (d.mean - 60) / se, cut = { 3: 3.182, 8: 2.306, 15: 2.131, 24: 2.064 }[d.n - 1]
      return `√${d.n} = ${Math.sqrt(d.n)}. Standard error = ${d.s} ÷ ${Math.sqrt(d.n)} = **${show(se, 4)}** s.\n\nt = (${d.mean} − 60) ÷ ${show(se, 4)} = **${show(t)}**, with df = **${d.n - 1}**.\n\n|t| = ${show(Math.abs(t))} is ${Math.abs(t) > cut ? `beyond the cutoff ${cut}: a difference this big would rarely come from chance alone` : `inside the cutoff ${cut}: chance could easily explain it`}.`
    },
  },
}
