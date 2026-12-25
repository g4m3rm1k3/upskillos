// "Your turn, by hand" for module 6. Same shape as the other modules' turns: fresh friendly numbers,
// one step at a time in plain words, every step checked. The ANOVA exercise deals three groups of
// three with whole-number group and grand means; the Tukey exercise picks a group size and MSW whose
// standard error is a round number; the chi-square exercise builds a 2 × 2 table whose expected counts
// are whole numbers. Each keeps its statistic well away from the table value, so the decision is clear.
import { int, pick, show } from './handwork.js'

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n')
const sum = xs => xs.reduce((a, b) => a + b, 0)
const F_CUT = 5.143          // F(2, 6), 5%
const CHI_CUT = 3.841        // chi-square, 1 df, 5%
const Q_CUT = { 3: 5.910, 6: 4.339, 9: 3.948, 12: 3.773 }   // studentized range, k = 3, 5%
const NAMES = ['A', 'B', 'C']

function anovaParts(groups) {
  const means = groups.map(g => sum(g) / g.length)
  const grand = sum(groups.flat()) / groups.flat().length
  const ssb = sum(groups.map((g, j) => g.length * (means[j] - grand) ** 2))
  const ssw = sum(groups.map((g, j) => sum(g.map(x => (x - means[j]) ** 2))))
  const msb = ssb / 2, msw = ssw / 6
  return { means, grand, ssb, ssw, msb, msw, F: msb / msw }
}

// Three values between lo and hi with a whole-number mean, not all equal.
function three(rng, lo, hi) {
  for (;;) {
    const xs = [int(rng, lo, hi), int(rng, lo, hi), int(rng, lo, hi)]
    if (sum(xs) % 3 === 0 && new Set(xs).size > 1) return xs
  }
}

export const anovaTurns = {
  'stat-anova': {
    title: 'An ANOVA table, by hand',
    intro: 'Three machines, three parts from each. Work out the group means, the grand mean, both sums of squares, both mean squares and F, then decide at α = 0.05.',
    make(rng) {
      for (;;) {
        const base = int(rng, 8, 20)
        const groups = [0, 1, 2].map(() => { const c = base + int(rng, -4, 4); return three(rng, c - 3, c + 3) })
        const p = anovaParts(groups)
        if (Number.isInteger(p.grand) && Math.abs(p.F - F_CUT) > 0.4 && p.ssw > 0) return { groups }
      }
    },
    show: d => `${table(['machine', 'part 1', 'part 2', 'part 3'], d.groups.map((g, j) => [NAMES[j], ...g.map(String)]))}\n\nH₀: all three machine means are equal, α = 0.05. k = 3 groups, N = 9 values, so the degrees of freedom are 2 (between) and 6 (within). The F table gives **${F_CUT}** for (2, 6) at 5%.`,
    steps: d => {
      const p = anovaParts(d.groups)
      return [
        ...d.groups.map((g, j) => ({ ask: `Machine ${NAMES[j]}'s **mean**:`, answer: p.means[j], tol: 0.001, hint: `(${g.join(' + ')}) ÷ 3.` })),
        { ask: 'The **grand mean** of all nine values:', answer: p.grand, tol: 0.001, hint: `Add all nine values (${sum(d.groups.flat())}) and divide by 9. With equal group sizes it is also the mean of the three group means.` },
        { ask: '**SSB**, between machines: for each machine, 3 × (its mean − grand mean)², added up:', answer: p.ssb, tol: 0.001, hint: p.means.map(m => `3 × (${show(m - p.grand)})²`).join(' + ') + '.' },
        { ask: '**SSW**, within machines: every value\'s squared distance from its own machine\'s mean, added up:', answer: p.ssw, tol: 0.001, hint: `Machine A: ${d.groups[0].map(x => `(${show(x - p.means[0])})²`).join(' + ')}; do the same for B and C and add all three.` },
        { ask: '**MSB** = SSB ÷ (k − 1):', answer: p.msb, shown: show(p.msb, 2), tol: 0.01, hint: `${show(p.ssb)} ÷ 2.` },
        { ask: '**MSW** = SSW ÷ (N − k):', answer: p.msw, shown: show(p.msw, 2), tol: 0.01, hint: `${show(p.ssw)} ÷ 6.` },
        { ask: 'The **F statistic**, MSB ÷ MSW:', answer: p.F, shown: show(p.F, 2), tol: 0.05, hint: `${show(p.msb, 2)} ÷ ${show(p.msw, 2)}.` },
        { ask: `Decision at α = 0.05 (compare F with ${F_CUT}):`, options: ['Reject H₀: at least one machine differs', 'Fail to reject H₀'], correct: p.F > F_CUT ? 0 : 1, hint: 'Reject only if F is bigger than the table value.' },
      ]
    },
    working: d => {
      const p = anovaParts(d.groups)
      const reject = p.F > F_CUT
      return `Means: ${p.means.map((m, j) => `${NAMES[j]} = **${show(m)}**`).join(', ')}; grand mean = ${sum(d.groups.flat())} ÷ 9 = **${show(p.grand)}**.\n\nSSB = ${p.means.map(m => `3 × ${show((m - p.grand) ** 2)}`).join(' + ')} = **${show(p.ssb)}**. SSW = ${d.groups.map((g, j) => show(sum(g.map(x => (x - p.means[j]) ** 2)))).join(' + ')} = **${show(p.ssw)}**.\n\nMSB = ${show(p.ssb)} ÷ 2 = **${show(p.msb, 2)}**; MSW = ${show(p.ssw)} ÷ 6 = **${show(p.msw, 2)}**; F = **${show(p.F, 2)}**. ${reject ? `That is bigger than ${F_CUT}: **reject H₀**. The machines' means are further apart than the scatter inside each machine explains. Tukey's method says which ones.` : `That is not bigger than ${F_CUT}: **fail to reject H₀**. The gaps between the machines are no bigger than the scatter inside them could make.`}`
    },
  },

  'stat-tukey': {
    title: 'Which machines differ? Tukey by hand',
    intro: 'ANOVA on three machines has given you MSW. Work out the standard error of a mean, the honestly significant difference, and then say for each pair whether the machines differ.',
    make(rng) {
      const [n, msw] = pick(rng, [[4, 4], [4, 9], [3, 12], [5, 20], [2, 8], [3, 27]])
      const df = 3 * (n - 1), se = Math.sqrt(msw / n), hsd = Q_CUT[df] * se
      for (;;) {
        const g1 = int(rng, 1, 14) * se / 2, g2 = int(rng, 1, 14) * se / 2
        const gaps = [g1, g2, g1 + g2]
        if (gaps.every(g => Math.abs(g - hsd) > 0.3 * se)) {
          const low = int(rng, 20, 60)
          const sortedMeans = [low, low + g1, low + g1 + g2]
          // Hand the means to the machines in a random order, so A is not always the smallest.
          const order = pick(rng, [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]])
          return { n, msw, df, se, hsd, means: order.map(i => sortedMeans[i]) }
        }
      }
    },
    show: d => `${table(['machine', ...NAMES], [['mean', ...d.means.map(m => show(m))], ['parts', ...NAMES.map(() => String(d.n))]])}\n\nFrom the ANOVA table: **MSW = ${d.msw}** on **${d.df}** degrees of freedom. The studentized range table gives **q* = ${Q_CUT[d.df]}** for k = 3 groups and ${d.df} df at 5%.`,
    steps: d => {
      const pairs = [[0, 1], [0, 2], [1, 2]]
      return [
        { ask: 'The **standard error of a mean**, √(MSW ÷ n):', answer: d.se, tol: 0.001, hint: `√(${d.msw} ÷ ${d.n}) = √${show(d.msw / d.n)}.` },
        { ask: 'The **HSD** = q* × standard error:', answer: d.hsd, shown: show(d.hsd, 2), tol: 0.02, hint: `${Q_CUT[d.df]} × ${show(d.se)}.` },
        ...pairs.map(([i, j]) => {
          const gap = Math.abs(d.means[i] - d.means[j])
          return { ask: `Machines **${NAMES[i]} and ${NAMES[j]}** (means ${show(d.means[i])} and ${show(d.means[j])}):`, options: ['They differ', 'No evidence they differ'], correct: gap > d.hsd ? 0 : 1, hint: `The gap is ${show(gap)}. They differ only if it is bigger than the HSD.` }
        }),
      ]
    },
    working: d => {
      const rows = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => {
        const gap = Math.abs(d.means[i] - d.means[j])
        return `${NAMES[i]}–${NAMES[j]}: gap ${show(gap)}, ${gap > d.hsd ? '**differ**' : 'no evidence'}`
      })
      return `Standard error = √(${d.msw} ÷ ${d.n}) = **${show(d.se)}**. HSD = ${Q_CUT[d.df]} × ${show(d.se)} = **${show(d.hsd, 2)}**.\n\n${rows.join('; ')}.\n\nOne yardstick for every pair: that is what keeps the chance of any false alarm across all three comparisons at 5%.`
    },
  },

  'stat-chi-square': {
    title: 'A chi-square test, by hand',
    intro: 'A 2 × 2 table of counts. Work out the four expected counts, add up χ², give the degrees of freedom and decide at α = 0.05 whether the two variables are related.',
    make(rng) {
      for (;;) {
        const r1 = pick(rng, [20, 30, 40, 50]), c1 = pick(rng, [20, 30, 40, 50, 60, 70, 80])
        const r = [r1, 100 - r1], c = [c1, 100 - c1]
        const E = r.map(ri => c.map(cj => ri * cj / 100))
        if (E.flat().some(e => e < 5)) continue
        const d = int(rng, 1, 9) * (rng() < 0.5 ? -1 : 1)
        const O = [[E[0][0] + d, E[0][1] - d], [E[1][0] - d, E[1][1] + d]]
        if (O.flat().some(o => o < 0)) continue
        const chi2 = d * d * sum(E.flat().map(e => 1 / e))
        if (Math.abs(chi2 - CHI_CUT) > 0.3) return { O, E, chi2, rowNames: ['day', 'night'], colNames: ['passed', 'failed'] }
      }
    },
    show: d => `${table(['', ...d.colNames, 'total'], [...d.O.map((row, i) => [d.rowNames[i], ...row.map(String), String(sum(row))]), ['total', ...[0, 1].map(j => String(d.O[0][j] + d.O[1][j])), '100']])}\n\nH₀: the outcome does not depend on the shift, α = 0.05. The chi-square table gives **${CHI_CUT}** for 1 df at 5%.`,
    steps: d => {
      const rowT = d.O.map(sum), colT = [0, 1].map(j => d.O[0][j] + d.O[1][j])
      const cells = [[0, 0], [0, 1], [1, 0], [1, 1]]
      return [
        ...cells.map(([i, j]) => ({ ask: `The **expected** count for ${d.rowNames[i]}, ${d.colNames[j]}:`, answer: d.E[i][j], tol: 0.01, hint: `Row total × column total ÷ grand total = ${rowT[i]} × ${colT[j]} ÷ 100.` })),
        { ask: '**χ²**: add (O − E)² ÷ E over the four cells:', answer: d.chi2, shown: show(d.chi2, 2), tol: 0.05, hint: cells.map(([i, j]) => `(${d.O[i][j]} − ${d.E[i][j]})² ÷ ${d.E[i][j]}`).join(' + ') + '.' },
        { ask: 'The **degrees of freedom**, (rows − 1) × (columns − 1):', answer: 1, tol: 0, hint: '(2 − 1) × (2 − 1).' },
        { ask: `Decision at α = 0.05 (compare χ² with ${CHI_CUT}):`, options: ['Reject H₀: the outcome depends on the shift', 'Fail to reject H₀'], correct: d.chi2 > CHI_CUT ? 0 : 1, hint: 'Reject only if χ² is bigger than the table value.' },
      ]
    },
    working: d => {
      const cells = [[0, 0], [0, 1], [1, 0], [1, 1]]
      const gap = Math.abs(d.O[0][0] - d.E[0][0]), reject = d.chi2 > CHI_CUT
      return `Expected counts: ${cells.map(([i, j]) => `${d.rowNames[i]} ${d.colNames[j]} **${d.E[i][j]}**`).join(', ')}.\n\nIn a 2 × 2 table every cell is the same distance from its expected count, here ${gap}, so χ² = ${gap}² × (${cells.map(([i, j]) => `1/${d.E[i][j]}`).join(' + ')}) = **${show(d.chi2, 2)}**, on 1 degree of freedom.\n\n${reject ? `That is bigger than ${CHI_CUT}: **reject H₀**. The two shifts' pass rates differ.` : `That is not bigger than ${CHI_CUT}: **fail to reject H₀**. A gap this size between the shifts could be chance.`}`
    },
  },
}
