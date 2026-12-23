// "Your turn, by hand" for module 5. Same shape as the other modules' turns: fresh friendly numbers,
// one step at a time in plain words, every step checked. The fitting exercise uses x = 1 to 5 (so
// x̄ = 3 and Sxx = 10) and y values with a whole-number mean; the slope test is dealt so the standard
// error is round and t lands on a friendly value; the residual exercise builds y from a line plus a
// pattern that least squares leaves untouched, so the residuals are whole numbers.
import { int, list, pick, show, wholeMean } from './handwork.js'

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n')
const T_CUT = { 3: 3.182, 8: 2.306, 10: 2.228, 13: 2.16, 18: 2.101 }
const tTable = dfs => table(['df', ...dfs.map(String)], [['t* for 95% (2.5% each side)', ...dfs.map(df => String(T_CUT[df]))]])

const X5 = [1, 2, 3, 4, 5]
// Patterns with sum 0 and no trend (orthogonal to x = 1..5), so adding one to a line leaves the
// least-squares line unchanged and the residuals are the pattern itself.
const PATTERNS = [
  { e: [1, -2, 0, 2, -1], shape: 'none' },
  { e: [-1, 2, 0, -2, 1], shape: 'none' },
  { e: [2, -1, -2, -1, 2], shape: 'U' },
  { e: [-2, 1, 2, 1, -2], shape: 'arch' },
]
const SHAPES = ['No clear pattern: a line is fine', 'A U shape: the data curve upwards', 'An arch: the data curve downwards']
const shapeIndex = { none: 0, U: 1, arch: 2 }

export const regressionTurns = {
  'stat-least-squares': {
    title: 'Fit a line by hand',
    intro: 'Five points. Work out the least-squares line ŷ = b₀ + b₁x step by step, then use it. Keep the order: means, Sxx, Sxy, slope, intercept.',
    make(rng) {
      for (;;) {
        const y = wholeMean(rng, 5, 2, 30)
        const ybar = y.reduce((a, b) => a + b, 0) / 5
        const sxy = X5.reduce((a, x, i) => a + (x - 3) * (y[i] - ybar), 0)
        if (sxy !== 0) return { y, x0: pick(rng, [6, 7, 0]) }
      }
    },
    show: d => `${table(['x', ...X5.map(String)], [['y', ...d.y.map(String)]])}\n\nx̄ = 3 and Sxx = Σ(x − x̄)² = 4 + 1 + 0 + 1 + 4 = 10 for these x values.`,
    steps: d => {
      const ybar = d.y.reduce((a, b) => a + b, 0) / 5
      const sxy = X5.reduce((a, x, i) => a + (x - 3) * (d.y[i] - ybar), 0), b1 = sxy / 10, b0 = ybar - 3 * b1
      return [
        { ask: 'The mean of y, **ȳ**:', answer: ybar, tol: 0.001, hint: `(${d.y.join(' + ')}) ÷ 5.` },
        { ask: 'The deviations y − ȳ, each times x − x̄ (that is −2, −1, 0, 1, 2), added up: **Sxy**:', answer: sxy, tol: 0.001, hint: `−2 × (${d.y[0]} − ${show(ybar)}) − 1 × (${d.y[1]} − ${show(ybar)}) + 0 + 1 × (${d.y[3]} − ${show(ybar)}) + 2 × (${d.y[4]} − ${show(ybar)}).` },
        { ask: 'The **slope** b₁ = Sxy ÷ Sxx:', answer: b1, tol: 0.001, hint: `${show(sxy)} ÷ 10.` },
        { ask: 'The **intercept** b₀ = ȳ − b₁x̄:', answer: b0, tol: 0.001, hint: `${show(ybar)} − (${show(b1)} × 3).` },
        { ask: `The line's **prediction at x = ${d.x0}**:`, answer: b0 + b1 * d.x0, tol: 0.001, hint: `${show(b0)} + ${show(b1)} × ${d.x0}.` },
        { ask: `Is predicting at x = ${d.x0} safe?`, options: ['Risky: it is outside the data (x = 1 to 5)', 'Safe: it is inside the data'], correct: 0, hint: 'The data run from x = 1 to x = 5.' },
      ]
    },
    working: d => {
      const ybar = d.y.reduce((a, b) => a + b, 0) / 5
      const sxy = X5.reduce((a, x, i) => a + (x - 3) * (d.y[i] - ybar), 0), b1 = sxy / 10, b0 = ybar - 3 * b1
      return `ȳ = ${d.y.reduce((a, b) => a + b, 0)} ÷ 5 = **${show(ybar)}**. Deviations y − ȳ: ${list(d.y.map(v => show(v - ybar)))}.\n\nSxy = ${X5.map((x, i) => `(${x - 3})(${show(d.y[i] - ybar)})`).join(' + ')} = **${show(sxy)}**. Slope b₁ = ${show(sxy)} ÷ 10 = **${show(b1)}**; intercept b₀ = ${show(ybar)} − ${show(b1)} × 3 = **${show(b0)}**.\n\nŷ = ${show(b0)} + ${show(b1)}x, so at x = ${d.x0} the line gives **${show(b0 + b1 * d.x0)}**. That is outside the data (x = 1 to 5): an extrapolation, which assumes the straight line carries on.`
    },
  },

  'stat-slope-test': {
    title: 'Test a slope from a report',
    intro: 'A report gives a fitted slope and its standard error. Test H₀: β₁ = 0 at α = 0.05 (two-sided) and give the 95% interval for the slope.',
    make(rng) {
      const n = pick(rng, [5, 10, 12, 15, 20]), se = pick(rng, [0.2, 0.4, 0.5, 1.5, 2]), t = pick(rng, [-4, -3, -2.5, -1.5, -1, 1, 1.5, 2.5, 3, 4])
      return { n, se, t, b1: Math.round(t * se * 1000) / 1000 }
    },
    show: d => `A line was fitted to **n = ${d.n}** points. The slope is **b₁ = ${show(d.b1, 3)}** with standard error **SE(b₁) = ${d.se}**.\n\nH₀: β₁ = 0, Hₐ: β₁ ≠ 0, α = 0.05.\n\n${tTable([3, 8, 10, 13, 18])}`,
    steps: d => {
      const df = d.n - 2, tc = T_CUT[df], t = d.b1 / d.se
      return [
        { ask: 'The **test statistic** t = b₁ ÷ SE(b₁):', answer: t, tol: 0.01, hint: `${show(d.b1, 3)} ÷ ${d.se}.` },
        { ask: 'The **degrees of freedom**, n − 2:', answer: df, tol: 0, hint: `Two numbers (b₀ and b₁) were estimated: ${d.n} − 2.` },
        { ask: `Decision at α = 0.05 (compare |t| with t* = ${tc}):`, options: ['Reject H₀: the slope is real', 'Fail to reject H₀: it could be 0'], correct: Math.abs(t) > tc ? 0 : 1, hint: 'Reject only if |t| is bigger than t*.' },
        { ask: 'The interval\'s **margin**, t* × SE(b₁):', answer: tc * d.se, shown: show(tc * d.se, 3), tol: 0.002, hint: `${tc} × ${d.se}.` },
        { ask: 'The **low end** of the 95% interval, b₁ − margin:', answer: d.b1 - tc * d.se, shown: show(d.b1 - tc * d.se, 3), tol: 0.002, hint: `${show(d.b1, 3)} − ${show(tc * d.se, 3)}.` },
        { ask: 'The **high end**, b₁ + margin:', answer: d.b1 + tc * d.se, shown: show(d.b1 + tc * d.se, 3), tol: 0.002, hint: `${show(d.b1, 3)} + ${show(tc * d.se, 3)}.` },
      ]
    },
    working: d => {
      const df = d.n - 2, tc = T_CUT[df], t = d.b1 / d.se, reject = Math.abs(t) > tc
      return `t = ${show(d.b1, 3)} ÷ ${d.se} = **${show(t)}**, with df = ${d.n} − 2 = **${df}**, so t* = ${tc}. |t| = ${show(Math.abs(t))} is ${reject ? 'bigger: **reject H₀**. y really does change with x.' : 'not bigger: **fail to reject H₀**. A slope this size could come from scatter alone.'}\n\nMargin = ${tc} × ${d.se} = ${show(tc * d.se, 3)}, so the interval for β₁ is **${show(d.b1 - tc * d.se, 3)} to ${show(d.b1 + tc * d.se, 3)}**. ${reject ? 'It does not contain 0' : 'It contains 0'}: the interval and the test always agree.`
    },
  },

  'stat-diagnostics': {
    title: 'Residuals and leverage, by hand',
    intro: 'Five points and their least-squares line. Work out the residuals, read their pattern, and find the leverage of the end point. Leverage is h = 1/n + (x − x̄)² ÷ Sxx; here x̄ = 3 and Sxx = 10.',
    make(rng) {
      const { e, shape } = pick(rng, PATTERNS), b0 = int(rng, 1, 9), b1 = pick(rng, [1, 2, 3, 4, -1, -2])
      return { e, shape, b0, b1, y: X5.map((x, i) => b0 + b1 * x + e[i]) }
    },
    show: d => `${table(['x', ...X5.map(String)], [['y', ...d.y.map(String)]])}\n\nThe least-squares line is **ŷ = ${d.b0} ${d.b1 < 0 ? '−' : '+'} ${Math.abs(d.b1)}x**.`,
    steps: d => {
      const fitted = X5.map(x => d.b0 + d.b1 * x), sse = d.e.reduce((a, v) => a + v * v, 0)
      return [
        { ask: 'The **residual of the first point** (x = 1), y − ŷ:', answer: d.e[0], tol: 0, hint: `ŷ at x = 1 is ${d.b0} ${d.b1 < 0 ? '−' : '+'} ${Math.abs(d.b1)} = ${fitted[0]}; the point is at ${d.y[0]}.` },
        { ask: 'The **residual of the middle point** (x = 3):', answer: d.e[2], tol: 0, hint: `ŷ at x = 3 is ${fitted[2]}; the point is at ${d.y[2]}.` },
        { ask: 'Work out all five residuals. What is **SSE**, the sum of their squares?', answer: sse, tol: 0, hint: `The residuals are ${list(d.e.map(v => show(v)))}: square each and add.` },
        { ask: 'The **residual sd** s = √(SSE ÷ (n − 2)):', answer: Math.sqrt(sse / 3), shown: show(Math.sqrt(sse / 3), 3), tol: 0.005, hint: `√(${sse} ÷ 3).` },
        { ask: 'Read the residuals in order of x. What pattern do they make?', options: SHAPES, correct: shapeIndex[d.shape], hint: `Signs in order: ${d.e.map(v => (v > 0 ? '+' : v < 0 ? '−' : '0')).join(', ')}. Both ends the same sign and the middle the other: a curve.` },
        { ask: 'The **leverage of the point at x = 5**, 1/5 + (5 − 3)² ÷ 10:', answer: 0.6, tol: 0.001, hint: '0.2 + 4 ÷ 10.' },
      ]
    },
    working: d => {
      const fitted = X5.map(x => d.b0 + d.b1 * x), sse = d.e.reduce((a, v) => a + v * v, 0)
      const verdict = { none: 'no clear pattern, so a straight line is a fair shape', U: 'a **U**: positive at both ends, negative in the middle. The data curve upwards; try adding x²', arch: 'an **arch**: negative at both ends, positive in the middle. The data curve downwards; try adding x²' }[d.shape]
      return `The line gives ${list(fitted.map(String))}, so the residuals y − ŷ are **${list(d.e.map(v => show(v)))}** (they add up to 0).\n\nSSE = ${d.e.map(v => `${show(v)}²`).join(' + ')} = **${sse}**, and s = √(${sse} ÷ 3) = **${show(Math.sqrt(sse / 3), 3)}**.\n\nIn order of x, the residuals show ${verdict}.\n\nLeverage at x = 5: 0.2 + 4 ÷ 10 = **0.6**, three times the average 2/5 = 0.4. The end points hold the line's ends.`
    },
  },

  'stat-multiple': {
    title: 'Read a model with two predictors',
    intro: 'Software fitted a model with two predictors. Use it to predict, find a residual, and judge the model with adjusted R². Adjusted R² = 1 − (1 − R²)(n − 1) ÷ (n − k − 1).',
    make(rng) {
      const b0 = int(rng, 10, 40), b1 = pick(rng, [2, 3, 0.5, 1.5]), b2 = pick(rng, [-1, -2, -0.5, 4])
      const x1 = int(rng, 2, 12), x2 = int(rng, 1, 10), miss = pick(rng, [-3, -2, 2, 3, 4])
      const [n, r2] = pick(rng, [[21, 0.8], [31, 0.7], [16, 0.9], [26, 0.6]])
      return { b0, b1, b2, x1, x2, y: b0 + b1 * x1 + b2 * x2 + miss, n, r2 }
    },
    show: d => `The fitted model is **ŷ = ${d.b0} + ${d.b1}·x₁ ${d.b2 < 0 ? '−' : '+'} ${Math.abs(d.b2)}·x₂**, from **n = ${d.n}** cases, with **R² = ${d.r2}**.\n\nA new case has **x₁ = ${d.x1}** and **x₂ = ${d.x2}**, and its measured y is **${show(d.y)}**.`,
    steps: d => {
      const fit = d.b0 + d.b1 * d.x1 + d.b2 * d.x2, adj = 1 - (1 - d.r2) * (d.n - 1) / (d.n - 3)
      return [
        { ask: 'The model\'s **prediction ŷ** for the new case:', answer: fit, tol: 0.001, hint: `${d.b0} + ${d.b1} × ${d.x1} ${d.b2 < 0 ? '−' : '+'} ${Math.abs(d.b2)} × ${d.x2}.` },
        { ask: 'Its **residual**, y − ŷ:', answer: d.y - fit, tol: 0.001, hint: `${show(d.y)} − ${show(fit)}.` },
        { ask: `What does the slope ${d.b1} on x₁ mean?`, options: [`Each extra unit of x₁ adds ${d.b1} to y, with x₂ held fixed`, `Each extra unit of x₁ adds ${d.b1} to y, whatever x₂ does`, `x₁ explains ${d.b1}% of y`], correct: 0, hint: 'In multiple regression, each slope holds the other predictors fixed.' },
        { ask: 'The residual **degrees of freedom**, n − k − 1 (k = 2):', answer: d.n - 3, tol: 0, hint: `${d.n} − 2 − 1.` },
        { ask: '**Adjusted R²**:', answer: adj, shown: show(adj, 4), tol: 0.002, hint: `1 − (1 − ${d.r2}) × ${d.n - 1} ÷ ${d.n - 3}.` },
      ]
    },
    working: d => {
      const fit = d.b0 + d.b1 * d.x1 + d.b2 * d.x2, adj = 1 - (1 - d.r2) * (d.n - 1) / (d.n - 3)
      return `ŷ = ${d.b0} + ${d.b1} × ${d.x1} ${d.b2 < 0 ? '−' : '+'} ${Math.abs(d.b2)} × ${d.x2} = **${show(fit)}**, so the residual is ${show(d.y)} − ${show(fit)} = **${show(d.y - fit)}**: the case is ${d.y > fit ? 'above' : 'below'} the model.\n\nThe slope ${d.b1} is the change in y for one more unit of x₁ **with x₂ held fixed**.\n\nWith n = ${d.n} and k = 2, df = ${d.n - 3}. Adjusted R² = 1 − ${show(1 - d.r2)} × ${d.n - 1} ÷ ${d.n - 3} = **${show(adj, 4)}**, a little below R² = ${d.r2}: the charge for using two predictors.`
    },
  },
}
