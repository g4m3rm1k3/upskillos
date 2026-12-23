// "Your turn, by hand" for module 4. Same shape as the other modules' turns: fresh friendly numbers,
// one step at a time in plain words, every step checked. The two-means exercise is dealt so each
// s²/n is a whole number and the standard error is too; the two-proportions exercise so the pooled
// standard error is a round number and z lands on a row of the small z-table.
import { normCdf } from '../bench/distributions.js'
import { int, list, pick, round, show, wholeMean } from './handwork.js'

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n')
const Z_ROWS = [0.5, 1, 1.5, 2, 2.5]
const zTable = () => table(['z', ...Z_ROWS.map(String)], [['area left of z', ...Z_ROWS.map(z => normCdf(z).toFixed(4))]])
const twoSided = z => 2 * (1 - normCdf(Math.abs(z)))
const T_CUT = { 3: 3.182, 4: 2.776, 5: 2.571, 7: 2.365, 8: 2.306 }
const tTable = dfs => table(['df', ...dfs.map(String)], [['t* for 95% (2.5% each side)', ...dfs.map(df => String(T_CUT[df]))]])
const DECIDE = ['Reject H₀: the means differ', 'Fail to reject H₀']

// [s₁, n₁, s₂, n₂]: each s²/n is a whole number and their sum is a perfect square.
const TWO_MEANS = [[3, 9, 6, 12], [6, 9, 10, 20], [12, 16, 12, 9], [4, 8, 6, 18], [10, 20, 4, 4]]
// [n per line, pooled rate, pooled standard error]: the standard error comes out round.
const TWO_PROPS = [[200, 0.1, 0.03], [200, 0.2, 0.04], [200, 0.5, 0.05], [800, 0.2, 0.02], [450, 0.1, 0.02]]

export const twoGroupsTurns = {
  'stat-two-means': {
    title: 'Compare two lines\' means',
    intro: 'Two independent samples, given as summaries. Work out the standard error of the gap, the t statistic, and the decision at α = 0.05 (two-sided). By hand, use the cautious degrees of freedom: the smaller n, minus 1.',
    make(rng) {
      const [s1, n1, s2, n2] = pick(rng, TWO_MEANS)
      const se = Math.sqrt(s1 ** 2 / n1 + s2 ** 2 / n2), t = pick(rng, [-3, -2.5, -1.5, -1, 1, 1.5, 2.5, 3])
      const m2 = int(rng, 20, 80)
      return { s1, n1, s2, n2, se, t, m1: m2 + t * se, m2 }
    },
    show: d => `**Line 1:** n₁ = **${d.n1}**, mean x̄₁ = **${d.m1}**, sd s₁ = **${d.s1}**.\n**Line 2:** n₂ = **${d.n2}**, mean x̄₂ = **${d.m2}**, sd s₂ = **${d.s2}**.\n\nH₀: μ₁ = μ₂, Hₐ: μ₁ ≠ μ₂, α = 0.05.\n\n${tTable([3, 7, 8])}`,
    steps: d => {
      const df = Math.min(d.n1, d.n2) - 1, a = d.s1 ** 2 / d.n1, b = d.s2 ** 2 / d.n2
      return [
        { ask: 'The **gap** between the sample means, x̄₁ − x̄₂:', answer: d.m1 - d.m2, tol: 0.001, hint: `${d.m1} − ${d.m2}. Negative if Line 1 is lower.` },
        { ask: 'Line 1\'s part of the wobble, **s₁² ÷ n₁**:', answer: a, tol: 0.001, hint: `${d.s1}² = ${d.s1 ** 2}, divided by ${d.n1}.` },
        { ask: 'Line 2\'s part, **s₂² ÷ n₂**:', answer: b, tol: 0.001, hint: `${d.s2}² = ${d.s2 ** 2}, divided by ${d.n2}.` },
        { ask: 'The **standard error** of the gap, √(s₁²/n₁ + s₂²/n₂):', answer: d.se, tol: 0.001, hint: `Add your last two answers (${a} + ${b}), then take the square root.` },
        { ask: 'The **test statistic** t = gap ÷ standard error:', answer: d.t, tol: 0.01, hint: `${show(d.m1 - d.m2)} ÷ ${d.se}.` },
        { ask: 'The cautious **degrees of freedom**, the smaller n minus 1:', answer: df, tol: 0, hint: `The smaller of ${d.n1} and ${d.n2}, minus 1.` },
        { ask: `Decision at α = 0.05 (compare |t| with t* for df ${df} in the table):`, options: DECIDE, correct: Math.abs(d.t) > T_CUT[df] ? 0 : 1, hint: 'Reject only if |t| is bigger than t*.' },
      ]
    },
    working: d => {
      const df = Math.min(d.n1, d.n2) - 1, a = d.s1 ** 2 / d.n1, b = d.s2 ** 2 / d.n2, reject = Math.abs(d.t) > T_CUT[df]
      return `Gap = ${d.m1} − ${d.m2} = **${show(d.m1 - d.m2)}**. s₁²/n₁ = ${d.s1 ** 2} ÷ ${d.n1} = **${a}**; s₂²/n₂ = ${d.s2 ** 2} ÷ ${d.n2} = **${b}**.\n\nStandard error = √(${a} + ${b}) = √${a + b} = **${d.se}**. t = ${show(d.m1 - d.m2)} ÷ ${d.se} = **${show(d.t)}**.\n\ndf = ${Math.min(d.n1, d.n2)} − 1 = ${df}, so t* = ${T_CUT[df]}. |t| = ${Math.abs(d.t)} is ${reject ? `bigger: **reject H₀**. The gap is too big for the scatter inside the lines to explain.` : `not bigger: **fail to reject H₀**. A gap like this could come from scatter alone.`} (Software would use Welch's df, a little larger than ${df}.)`
    },
  },

  'stat-paired': {
    title: 'A paired test, by hand',
    intro: 'Each part is measured before and after. Subtract within each part (after − before), then run a one-sample t test on those differences, at α = 0.05, two-sided.',
    make(rng) {
      const n = pick(rng, [5, 6])
      const d = wholeMean(rng, n, -2, 6)
      const before = Array.from({ length: n }, () => int(rng, 40, 80))
      return { n, before, after: before.map((b, i) => b + d[i]), d }
    },
    show: d => `${table(['part', ...d.before.map((_, i) => String(i + 1))], [['before', ...d.before.map(String)], ['after', ...d.after.map(String)]])}\n\nH₀: μ_d = 0, Hₐ: μ_d ≠ 0, α = 0.05.\n\n${tTable([4, 5])}`,
    steps: d => {
      const dbar = d.d.reduce((a, b) => a + b, 0) / d.n, ss = d.d.reduce((a, v) => a + (v - dbar) ** 2, 0)
      const sd = Math.sqrt(ss / (d.n - 1)), se = sd / Math.sqrt(d.n), t = dbar / se
      return [
        { ask: 'Work out each difference after − before. What is their **mean, d̄**?', answer: dbar, tol: 0.001, hint: `The differences are ${list(d.d.map(v => show(v)))}. Add them and divide by ${d.n}.` },
        { ask: 'The **sum of squared deviations** of the differences from d̄:', answer: ss, tol: 0, hint: `For each difference, (d − ${show(dbar)})², then add them up.` },
        { ask: 'The **sd of the differences**, s_d = √(sum of squares ÷ (n − 1)):', answer: sd, shown: show(sd, 3), tol: 0.005, hint: `√(${ss} ÷ ${d.n - 1}).` },
        { ask: 'The **standard error**, s_d ÷ √n:', answer: se, shown: show(se, 3), tol: 0.005, hint: `${show(sd, 3)} ÷ √${d.n} = ${show(sd, 3)} ÷ ${show(Math.sqrt(d.n), 3)}.` },
        { ask: 'The **test statistic** t = d̄ ÷ standard error:', answer: t, shown: show(t, 2), tol: 0.05, hint: `${show(dbar)} ÷ ${show(se, 3)}.` },
        { ask: `Decision at α = 0.05 (df = ${d.n - 1}, t* = ${T_CUT[d.n - 1]}):`, options: ['Reject H₀: the treatment changed the parts', 'Fail to reject H₀'], correct: Math.abs(t) > T_CUT[d.n - 1] ? 0 : 1, hint: 'Reject only if |t| is bigger than t*.' },
      ]
    },
    working: d => {
      const dbar = d.d.reduce((a, b) => a + b, 0) / d.n, ss = d.d.reduce((a, v) => a + (v - dbar) ** 2, 0)
      const sd = Math.sqrt(ss / (d.n - 1)), se = sd / Math.sqrt(d.n), t = dbar / se, reject = Math.abs(t) > T_CUT[d.n - 1]
      return `Differences: ${list(d.d.map(v => show(v)))}. d̄ = ${show(d.d.reduce((a, b) => a + b, 0))} ÷ ${d.n} = **${show(dbar)}**.\n\nSquared deviations add up to **${ss}**, so s_d = √(${ss} ÷ ${d.n - 1}) = **${show(sd, 3)}** and the standard error is ${show(sd, 3)} ÷ √${d.n} = **${show(se, 3)}**.\n\nt = ${show(dbar)} ÷ ${show(se, 3)} = **${show(t, 2)}**, against t* = ${T_CUT[d.n - 1]} (df ${d.n - 1}): ${reject ? '**reject H₀**. The parts changed.' : '**fail to reject H₀**. The changes are too small or too mixed to be sure.'} Notice that the before values themselves never entered the sum: only the differences did.`
    },
  },

  'stat-two-props': {
    title: 'Compare two defect rates',
    intro: 'Two lines, the same number of parts inspected on each. Test whether their defect rates differ, at α = 0.05, two-sided. The test\'s standard error uses the pooled rate.',
    make(rng) {
      for (;;) {
        const [n, pool, se] = pick(rng, TWO_PROPS), z = pick(rng, [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5])
        const half = round(z * se * n / 2, 6)
        if (Number.isInteger(half)) return { n, pool, se, z, x1: n * pool + half, x2: n * pool - half }
      }
    },
    show: d => `**Line A:** ${d.x1} defective out of **${d.n}**. **Line B:** ${d.x2} defective out of **${d.n}**.\n\nH₀: p_A = p_B, Hₐ: p_A ≠ p_B, α = 0.05.\n\n${zTable()}`,
    steps: d => {
      const p = twoSided(d.z)
      return [
        { ask: 'Line A\'s rate, **p̂_A = x ÷ n** (a decimal):', answer: d.x1 / d.n, shown: show(d.x1 / d.n, 4), tol: 0.0005, hint: `${d.x1} ÷ ${d.n}.` },
        { ask: 'Line B\'s rate, **p̂_B**:', answer: d.x2 / d.n, shown: show(d.x2 / d.n, 4), tol: 0.0005, hint: `${d.x2} ÷ ${d.n}.` },
        { ask: 'The **pooled rate** p̂ = all defects ÷ all parts:', answer: d.pool, tol: 0.0005, hint: `(${d.x1} + ${d.x2}) ÷ (${d.n} + ${d.n}).` },
        { ask: 'The **standard error** √(p̂(1 − p̂)(1/n + 1/n)):', answer: d.se, tol: 0.0005, hint: `√(${d.pool} × ${show(1 - d.pool)} × 2/${d.n}) = √${show(d.pool * (1 - d.pool) * 2 / d.n, 6)}.` },
        { ask: 'The **test statistic** z = (p̂_A − p̂_B) ÷ standard error:', answer: d.z, tol: 0.02, hint: `(${show(d.x1 / d.n, 4)} − ${show(d.x2 / d.n, 4)}) ÷ ${d.se}.` },
        { ask: 'The two-sided **p-value**:', answer: p, shown: p.toFixed(4), tol: 0.002, hint: `2 × (the area beyond |z| = ${Math.abs(d.z)}) = 2 × (1 − table at ${Math.abs(d.z)}).` },
        { ask: 'Decision at α = 0.05:', options: ['Reject H₀: the rates differ', 'Fail to reject H₀'], correct: p < 0.05 ? 0 : 1, hint: 'Reject only if the p-value is below 0.05.' },
      ]
    },
    working: d => {
      const p = twoSided(d.z)
      return `p̂_A = ${d.x1} ÷ ${d.n} = **${show(d.x1 / d.n, 4)}**, p̂_B = ${d.x2} ÷ ${d.n} = **${show(d.x2 / d.n, 4)}**. Pooled: ${d.x1 + d.x2} ÷ ${2 * d.n} = **${d.pool}**.\n\nStandard error = √(${d.pool} × ${show(1 - d.pool)} × 2/${d.n}) = **${d.se}**. z = ${show((d.x1 - d.x2) / d.n, 4)} ÷ ${d.se} = **${show(d.z)}**.\n\np-value = 2 × (1 − ${normCdf(Math.abs(d.z)).toFixed(4)}) = **${p.toFixed(4)}**: ${p < 0.05 ? '**reject H₀**. The lines\' rates differ.' : '**fail to reject H₀**. A gap this size could be chance.'}\n\nConditions: ${d.n} × ${d.pool} = ${show(d.n * d.pool)} defects expected per line, at least 10, so the normal curve is fair.`
    },
  },
}
