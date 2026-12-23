// "Your turn, by hand" for module 3. Same shape as the other modules' turns: fresh friendly numbers,
// one step at a time in plain words, every step checked. The numbers are dealt so the standard error is
// a whole number (or a simple half) and every z lands on a row of the small table the exercise prints.
import { normCdf } from '../bench/distributions.js'
import { int, pick, round, show } from './handwork.js'

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n')
const Z_ROWS = [0.5, 1, 1.5, 2, 2.5]
const zTable = () => table(['z', ...Z_ROWS.map(String)], [['area left of z', ...Z_ROWS.map(z => normCdf(z).toFixed(4))]])
const SYMMETRY = 'For a negative z, use the curve\'s symmetry: the area left of −z is 1 minus the area left of z.'
// σ and n whose standard error σ/√n is a whole number.
const NICE = [[4, 4], [4, 16], [6, 9], [6, 36], [8, 16], [8, 64], [10, 25], [10, 100], [12, 9], [12, 16], [12, 36], [9, 9], [10, 4], [15, 9], [20, 16]]
const Z_PICKS = [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5]
const T_CUT = { 3: 3.182, 8: 2.306, 15: 2.131, 24: 2.064 }
const Z_05 = 1.645
const leftArea = z => normCdf(z)
const tableHint = z => (z > 0 ? `Read the table at z = ${z}.` : `${SYMMETRY} Here: 1 − (table at ${-z}).`)
const pValue = (z, alt) => (alt === 'less' ? normCdf(z) : alt === 'greater' ? 1 - normCdf(z) : 2 * (1 - normCdf(Math.abs(z))))
const ALT_WORDS = { less: 'μ < claim (one-sided, left tail)', greater: 'μ > claim (one-sided, right tail)', 'two-sided': 'μ ≠ claim (two-sided, both tails)' }

export const inferenceTurns = {
  'stat-sampling-dist': {
    title: 'How much does an average wobble?',
    intro: 'Single parts vary with standard deviation σ. You average n of them. Work out how much that average varies, then how unusual one particular average is. The small z-table below is all you need.',
    make(rng) {
      const [sigma, n] = pick(rng, NICE)
      return { sigma, n, mu: int(rng, 10, 40) * 5, z: pick(rng, Z_PICKS) }
    },
    show: d => { const se = d.sigma / Math.sqrt(d.n); return `Parts: mean **μ = ${d.mu}**, standard deviation **σ = ${d.sigma}**. You average **n = ${d.n}** parts, and the average comes out at **x̄ = ${d.mu + d.z * se}**.\n\n${zTable()}` },
    steps: d => {
      const se = d.sigma / Math.sqrt(d.n)
      return [
        { ask: 'What is **√n**?', answer: Math.sqrt(d.n), tol: 0, hint: `The number that, times itself, gives ${d.n}.` },
        { ask: 'The **standard error** of the average, σ ÷ √n:', answer: se, tol: 0.001, hint: `${d.sigma} ÷ ${Math.sqrt(d.n)}.` },
        { ask: 'How many standard errors is x̄ from μ? (its **z**)', answer: d.z, tol: 0.01, hint: `(x̄ − μ) ÷ standard error = (${d.mu + d.z * se} − ${d.mu}) ÷ ${se}. Negative if x̄ is below μ.` },
        { ask: 'What is the chance an average of n parts comes out **at or below** this x̄? (As a decimal.)', answer: leftArea(d.z), shown: leftArea(d.z).toFixed(4), tol: 0.002, hint: tableHint(d.z) },
        { ask: `If you averaged **${4 * d.n}** parts instead (four times as many), what would the standard error be?`, answer: se / 2, tol: 0.001, hint: `σ ÷ √${4 * d.n} = ${d.sigma} ÷ ${2 * Math.sqrt(d.n)}. Four times the sample halves the wobble.` },
      ]
    },
    working: d => {
      const se = d.sigma / Math.sqrt(d.n), x = d.mu + d.z * se
      return `√${d.n} = ${Math.sqrt(d.n)}, so the standard error is ${d.sigma} ÷ ${Math.sqrt(d.n)} = **${se}**.\n\nz = (${x} − ${d.mu}) ÷ ${se} = **${show(d.z)}**. Area at or below: ${d.z > 0 ? `the table at ${d.z}` : `1 − (table at ${-d.z}) = 1 − ${normCdf(-d.z).toFixed(4)}`} = **${leftArea(d.z).toFixed(4)}**.\n\nWith ${4 * d.n} parts: ${d.sigma} ÷ ${2 * Math.sqrt(d.n)} = **${show(se / 2, 3)}**, half as much.`
    },
  },

  'stat-confidence': {
    title: 'Build a 95% interval for a mean',
    intro: 'A sample of parts gives a mean and a standard deviation. Build the 95% t interval, step by step, using the small t-table below. Then check a target value against it.',
    make(rng) {
      const n = pick(rng, [4, 9, 16, 25]), se = pick(rng, [0.5, 1, 2])
      return { n, se, s: se * Math.sqrt(n), mean: int(rng, 40, 90), off: pick(rng, [-3, -2.5, -1.5, -1, 1, 1.5, 2.5, 3]) }
    },
    show: d => `**n = ${d.n}** parts: sample mean **x̄ = ${d.mean}**, sample standard deviation **s = ${d.s}**. The drawing says the mean should be **${d.mean + d.off * d.se}**.\n\n${table(['df', '3', '8', '15', '24'], [['t* for 95% (2.5% each side)', '3.182', '2.306', '2.131', '2.064']])}`,
    steps: d => {
      const t = T_CUT[d.n - 1], m = t * d.se, target = d.mean + d.off * d.se
      return [
        { ask: 'The **standard error**, s ÷ √n:', answer: d.se, tol: 0.001, hint: `${d.s} ÷ √${d.n} = ${d.s} ÷ ${Math.sqrt(d.n)}.` },
        { ask: 'The **degrees of freedom**, n − 1:', answer: d.n - 1, tol: 0, hint: 'One less than the sample size.' },
        { ask: 'The **t value** for 95%, from the table:', answer: t, tol: 0.0005, hint: 'Find your df in the table\'s top row.' },
        { ask: 'The **margin of error**, t value × standard error:', answer: m, shown: show(m, 3), tol: 0.005, hint: `${t} × ${d.se}.` },
        { ask: 'The **lower end** of the interval, x̄ − margin:', answer: d.mean - m, shown: show(d.mean - m, 3), tol: 0.005, hint: `${d.mean} − your margin.` },
        { ask: 'The **upper end**, x̄ + margin:', answer: d.mean + m, shown: show(d.mean + m, 3), tol: 0.005, hint: `${d.mean} + your margin.` },
        { ask: `Is the drawing's value, **${target}**, inside the interval?`, options: ['Yes: it is a plausible mean', 'No: the data say the mean is off'], correct: Math.abs(d.off * d.se) <= m ? 0 : 1, hint: 'Is it between your lower and upper ends?' },
      ]
    },
    working: d => {
      const t = T_CUT[d.n - 1], m = t * d.se, target = d.mean + d.off * d.se, inside = Math.abs(d.off * d.se) <= m
      return `Standard error = ${d.s} ÷ ${Math.sqrt(d.n)} = **${d.se}**. df = ${d.n - 1}, so t* = **${t}**.\n\nMargin = ${t} × ${d.se} = **${show(m, 3)}**. Interval: ${d.mean} ± ${show(m, 3)} = **${show(d.mean - m, 3)} to ${show(d.mean + m, 3)}**.\n\n${target} is ${inside ? '**inside** it: a mean of ' + target + ' fits these data.' : '**outside** it: the data say the mean is not ' + target + '. (A two-sided test at 5% would reject it too.)'}`
    },
  },

  'stat-hypothesis': {
    title: 'Run a z test by hand',
    intro: 'A machine should average the claimed value, with σ known from long experience. A sample comes in. Work out the test statistic, the p-value from the small z-table, and the decision at α = 0.05.',
    make(rng) {
      const [sigma, n] = pick(rng, NICE)
      return { sigma, n, mu0: int(rng, 10, 100) * 5, z: pick(rng, Z_PICKS), alt: pick(rng, ['less', 'greater', 'two-sided']) }
    },
    show: d => { const se = d.sigma / Math.sqrt(d.n); return `Claim **H₀: μ = ${d.mu0}**, σ = **${d.sigma}**. Alternative: **Hₐ: ${ALT_WORDS[d.alt].replace('claim', String(d.mu0))}**. A sample of **n = ${d.n}** averages **x̄ = ${d.mu0 + d.z * se}**. Use **α = 0.05**.\n\n${zTable()}` },
    steps: d => {
      const se = d.sigma / Math.sqrt(d.n), p = pValue(d.z, d.alt)
      const tailHint = d.alt === 'less' ? `The left tail: the area left of z. ${d.z < 0 ? SYMMETRY : 'Read the table.'}`
        : d.alt === 'greater' ? `The right tail: 1 − (area left of z). ${d.z < 0 ? SYMMETRY : ''}`
          : `Both tails: 2 × (the area beyond |z| = ${Math.abs(d.z)}) = 2 × (1 − table at ${Math.abs(d.z)}).`
      return [
        { ask: 'The **standard error**, σ ÷ √n:', answer: se, tol: 0.001, hint: `${d.sigma} ÷ ${Math.sqrt(d.n)}.` },
        { ask: 'The **test statistic** z = (x̄ − μ₀) ÷ standard error:', answer: d.z, tol: 0.01, hint: `(${d.mu0 + d.z * se} − ${d.mu0}) ÷ ${se}.` },
        { ask: 'The **p-value**:', answer: p, shown: p.toFixed(4), tol: 0.002, hint: tailHint },
        { ask: 'Decision at α = 0.05:', options: ['Reject H₀', 'Fail to reject H₀'], correct: p < 0.05 ? 0 : 1, hint: 'Reject only if the p-value is below 0.05.' },
      ]
    },
    working: d => {
      const se = d.sigma / Math.sqrt(d.n), p = pValue(d.z, d.alt), x = d.mu0 + d.z * se
      const how = d.alt === 'less' ? `the area left of ${show(d.z)}` : d.alt === 'greater' ? `the area right of ${show(d.z)} = 1 − ${normCdf(d.z).toFixed(4)}` : `2 × (1 − ${normCdf(Math.abs(d.z)).toFixed(4)})`
      return `Standard error = ${d.sigma} ÷ ${Math.sqrt(d.n)} = **${se}**. z = (${x} − ${d.mu0}) ÷ ${se} = **${show(d.z)}**.\n\np-value = ${how} = **${p.toFixed(4)}**. ${p < 0.05 ? `Below 0.05: **reject H₀**. A sample this far out would be rare if μ were ${d.mu0}.` : `Not below 0.05: **fail to reject H₀**. A sample like this is quite possible if μ is ${d.mu0}; that is not proof it is.`}`
    },
  },

  'stat-errors': {
    title: 'Power of a one-sided test',
    intro: 'The test rejects H₀ when the sample mean falls below a cutoff. Find the cutoff, then the chance the test catches a machine that really is running low. For α = 0.05 one-sided, z = −1.645.',
    make(rng) {
      const [sigma, n] = pick(rng, NICE)
      return { sigma, n, mu0: int(rng, 10, 100) * 5, d: pick(rng, [-1, -0.5, 0.5, 1, 1.5, 2]) }
    },
    show: d => {
      const se = d.sigma / Math.sqrt(d.n), cut = d.mu0 - Z_05 * se
      return `**H₀: μ = ${d.mu0}**, **Hₐ: μ < ${d.mu0}**, σ = **${d.sigma}**, n = **${d.n}**, α = **0.05**. Suppose the true mean is **${round(cut - d.d * se, 3)}**.\n\n${zTable()}`
    },
    steps: d => {
      const se = d.sigma / Math.sqrt(d.n), cut = d.mu0 - Z_05 * se, mu1 = round(cut - d.d * se, 3), pw = normCdf(d.d)
      return [
        { ask: 'The **standard error**, σ ÷ √n:', answer: se, tol: 0.001, hint: `${d.sigma} ÷ ${Math.sqrt(d.n)}.` },
        { ask: 'The **cutoff**: reject when x̄ is below μ₀ − 1.645 × standard error. What is it?', answer: cut, shown: show(cut, 3), tol: 0.005, hint: `${d.mu0} − 1.645 × ${se}.` },
        { ask: 'Under the **true** mean, how many standard errors is the cutoff from it? (cutoff − true mean) ÷ standard error:', answer: d.d, tol: 0.01, hint: `(${show(cut, 3)} − ${mu1}) ÷ ${se}. Negative if the cutoff is below the true mean.` },
        { ask: 'The **power**: the chance x̄ lands below the cutoff when the truth is this mean. (The area left of your last answer.)', answer: pw, shown: pw.toFixed(4), tol: 0.002, hint: tableHint(d.d) },
        { ask: '**β**, the chance the test misses this problem:', answer: 1 - pw, shown: (1 - pw).toFixed(4), tol: 0.002, hint: '1 − power.' },
      ]
    },
    working: d => {
      const se = d.sigma / Math.sqrt(d.n), cut = d.mu0 - Z_05 * se, mu1 = round(cut - d.d * se, 3), pw = normCdf(d.d)
      return `Standard error = ${d.sigma} ÷ ${Math.sqrt(d.n)} = **${se}**. Cutoff = ${d.mu0} − 1.645 × ${se} = **${show(cut, 3)}**.\n\nUnder the true mean ${mu1}: (${show(cut, 3)} − ${mu1}) ÷ ${se} = **${show(d.d)}**. Power = area left of ${show(d.d)} = **${pw.toFixed(4)}**; β = **${(1 - pw).toFixed(4)}**.\n\n${pw >= 0.8 ? 'A good test for this problem: it catches it most of the time.' : 'The test misses this problem often. More parts per sample would raise the power.'}`
    },
  },

  'stat-one-sample': {
    title: 'Test a proportion',
    intro: 'A process is claimed to run at a proportion p₀ (a defect rate or a yield). A sample comes in. Test the claim at α = 0.05 with the small z-table below. Remember: the standard error uses the claimed p₀.',
    make(rng) {
      const [n, p0, nse] = pick(rng, [[100, 0.2, 4], [400, 0.2, 8], [400, 0.1, 6], [225, 0.2, 6], [400, 0.5, 10], [1600, 0.1, 12]])
      const z = pick(rng, Z_PICKS)
      return { n, p0, x: n * p0 + z * nse, z, alt: pick(rng, ['less', 'greater', 'two-sided']) }
    },
    show: d => `Claim **H₀: p = ${d.p0}**. Alternative: **Hₐ: p ${d.alt === 'less' ? '<' : d.alt === 'greater' ? '>' : '≠'} ${d.p0}**. In a sample of **n = ${d.n}**, **x = ${round(d.x, 0)}** have the trait. Use **α = 0.05**.\n\n${zTable()}`,
    steps: d => {
      const ph = d.x / d.n, se = Math.sqrt(d.p0 * (1 - d.p0) / d.n), p = pValue(d.z, d.alt)
      return [
        { ask: 'The sample proportion **p̂ = x ÷ n** (as a decimal):', answer: ph, shown: show(ph, 4), tol: 0.0005, hint: `${round(d.x, 0)} ÷ ${d.n}.` },
        { ask: 'The **standard error** under H₀, √(p₀(1 − p₀) ÷ n):', answer: se, shown: show(se, 4), tol: 0.0005, hint: `√(${d.p0} × ${show(1 - d.p0)} ÷ ${d.n}) = √${show(d.p0 * (1 - d.p0), 4)} ÷ √${d.n}.` },
        { ask: 'The **test statistic** z = (p̂ − p₀) ÷ standard error:', answer: d.z, tol: 0.02, hint: `(${show(ph, 4)} − ${d.p0}) ÷ ${show(se, 4)}.` },
        { ask: 'The **p-value**:', answer: p, shown: p.toFixed(4), tol: 0.002, hint: d.alt === 'two-sided' ? `Both tails: 2 × (1 − table at ${Math.abs(d.z)}).` : d.alt === 'less' ? `The area left of z. ${d.z < 0 ? SYMMETRY : ''}` : `The area right of z: 1 − (area left of z). ${d.z < 0 ? SYMMETRY : ''}` },
        { ask: 'Decision at α = 0.05:', options: ['Reject H₀', 'Fail to reject H₀'], correct: p < 0.05 ? 0 : 1, hint: 'Reject only if the p-value is below 0.05.' },
      ]
    },
    working: d => {
      const ph = d.x / d.n, se = Math.sqrt(d.p0 * (1 - d.p0) / d.n), p = pValue(d.z, d.alt)
      return `p̂ = ${round(d.x, 0)} ÷ ${d.n} = **${show(ph, 4)}**. Standard error = √(${d.p0} × ${show(1 - d.p0)} ÷ ${d.n}) = **${show(se, 4)}**.\n\nz = (${show(ph, 4)} − ${d.p0}) ÷ ${show(se, 4)} = **${show(d.z)}**; p-value = **${p.toFixed(4)}**. ${p < 0.05 ? '**Reject H₀**: the sample is out of line with the claim.' : '**Fail to reject H₀**: the sample is consistent with the claim.'}\n\nConditions: n·p₀ = ${show(d.n * d.p0)} and n·(1 − p₀) = ${show(d.n * (1 - d.p0))}, both at least 10, so the normal curve is fair.`
    },
  },
}
