// The hypothesis tests, intervals and models of an introductory statistics course. Every function
// returns plain numbers and follows scipy's and statsmodels' conventions, so what the Data Bench
// shows is what the learner's Python prints; bench.test.js checks each against them.
//
// Alternatives use scipy's names: 'two-sided', 'less' (the true value is below the claim), 'greater'.
// An interval follows the alternative, as scipy's confidence_interval() does: one-sided tests get a
// one-sided bound.
import { chisqCdf, fCdf } from '../../spreadsheet-lab/engine/functions/distributions.js'
import { normCdf, normInv, ptukey, qtukey, tCdf, tInv } from './distributions.js'
import { mean, std, sum } from '../stats.js'

export const ALTERNATIVES = ['two-sided', 'less', 'greater']

function pFrom(cdf, stat, alt) {
  const below = cdf(stat)
  if (alt === 'less') return below
  if (alt === 'greater') return 1 - below
  return Math.min(1, 2 * Math.min(below, 1 - below))
}

function interval(estimate, se, crit, alt, conf) {
  if (alt === 'less') return [-Infinity, estimate + crit(conf) * se]
  if (alt === 'greater') return [estimate - crit(conf) * se, Infinity]
  const c = crit((1 + conf) / 2)
  return [estimate - c * se, estimate + c * se]
}

const SIGN = { 'two-sided': '≠', less: '<', greater: '>' }

/** One-sample t test and t interval for a mean (scipy.stats.ttest_1samp). */
export const oneSampleT = (xs, mu0, alt, conf) => oneSampleTStats({ n: xs.length, mean: mean(xs), sd: std(xs) }, mu0, alt, conf)

/** The same test from a summary (n, x̄, s), as a textbook problem gives it. */
export function oneSampleTStats({ n, mean: xbar, sd: s }, mu0, alt = 'two-sided', conf = 0.95) {
  const se = s / Math.sqrt(n), df = n - 1
  const t = (xbar - mu0) / se
  return {
    title: 'One-sample t test', param: 'μ', h0: `μ = ${mu0}`, ha: `μ ${SIGN[alt]} ${mu0}`, alt, conf,
    statName: 't', stat: t, df, p: pFrom(x => tCdf(x, df), t, alt),
    estimate: xbar, estimateName: 'sample mean x̄', se, ci: interval(xbar, se, p => tInv(p, df), alt, conf),
    rows: [['n', n], ['sample mean x̄', xbar], ['sample sd s', s], ['standard error s/√n', se]],
  }
}

/** One-sample z test for a mean when σ is known (from a summary: x̄, σ, n). */
export function oneSampleZ(xbar, sigma, n, mu0, alt = 'two-sided', conf = 0.95) {
  const se = sigma / Math.sqrt(n), z = (xbar - mu0) / se
  return {
    title: 'One-sample z test (σ known)', param: 'μ', h0: `μ = ${mu0}`, ha: `μ ${SIGN[alt]} ${mu0}`, alt, conf,
    statName: 'z', stat: z, df: null, p: pFrom(normCdf, z, alt),
    estimate: xbar, estimateName: 'sample mean x̄', se, ci: interval(xbar, se, normInv, alt, conf),
    rows: [['n', n], ['sample mean x̄', xbar], ['known σ', sigma], ['standard error σ/√n', se]],
  }
}

/**
 * One-proportion z test. The test's standard error uses the claimed p₀ (the textbook test;
 * statsmodels' proportions_ztest needs prop_var=p0 for it); the interval uses p̂ (the Wald interval).
 */
export function oneProportion(x, n, p0, alt = 'two-sided', conf = 0.95) {
  const phat = x / n, se0 = Math.sqrt((p0 * (1 - p0)) / n), z = (phat - p0) / se0
  const se = Math.sqrt((phat * (1 - phat)) / n)
  return {
    title: 'One-proportion z test', param: 'p', h0: `p = ${p0}`, ha: `p ${SIGN[alt]} ${p0}`, alt, conf,
    statName: 'z', stat: z, df: null, p: pFrom(normCdf, z, alt),
    estimate: phat, estimateName: 'sample proportion p̂', se, ci: interval(phat, se, normInv, alt, conf),
    rows: [['successes x', x], ['n', n], ['p̂ = x/n', phat], ['standard error under H₀', se0]],
    warnings: n * p0 < 10 || n * (1 - p0) < 10 ? ['n·p₀ or n·(1 − p₀) is under 10, so the normal approximation is rough.'] : [],
  }
}

/** Two-sample t test for μ₁ − μ₂ (scipy.stats.ttest_ind). Welch's unless equalVar. */
export const twoSampleT = (xs, ys, options) => twoSampleTStats({ n: xs.length, mean: mean(xs), sd: std(xs) }, { n: ys.length, mean: mean(ys), sd: std(ys) }, options)

/** The same test from two summaries (n, x̄, s each). */
export function twoSampleTStats(g1, g2, { equalVar = false, alt = 'two-sided', conf = 0.95 } = {}) {
  const n1 = g1.n, n2 = g2.n, v1 = g1.sd ** 2, v2 = g2.sd ** 2
  const diff = g1.mean - g2.mean
  let se, df
  if (equalVar) {
    df = n1 + n2 - 2
    const sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / df
    se = Math.sqrt(sp2 * (1 / n1 + 1 / n2))
  } else {
    const a = v1 / n1, b = v2 / n2
    se = Math.sqrt(a + b)
    df = (a + b) ** 2 / (a * a / (n1 - 1) + b * b / (n2 - 1))
  }
  const t = diff / se
  return {
    title: equalVar ? 'Two-sample t test (pooled variance)' : "Two-sample t test (Welch's)", param: 'μ₁ − μ₂',
    h0: 'μ₁ = μ₂', ha: `μ₁ ${SIGN[alt]} μ₂`, alt, conf,
    statName: 't', stat: t, df, p: pFrom(x => tCdf(x, df), t, alt),
    estimate: diff, estimateName: 'x̄₁ − x̄₂', se, ci: interval(diff, se, p => tInv(p, df), alt, conf),
    rows: [['n₁', n1], ['n₂', n2], ['x̄₁', g1.mean], ['x̄₂', g2.mean], ['s₁', g1.sd], ['s₂', g2.sd], ['standard error', se], ['degrees of freedom', df]],
  }
}

/** Paired t test: a one-sample t test on the differences x − y (scipy.stats.ttest_rel). */
export function pairedT(xs, ys, alt = 'two-sided', conf = 0.95) {
  const d = xs.map((x, i) => x - ys[i])
  const r = oneSampleT(d, 0, alt, conf)
  return {
    ...r, title: 'Paired t test', param: 'μ_d', h0: 'μ_d = 0', ha: `μ_d ${SIGN[alt]} 0`, estimateName: 'mean difference d̄',
    rows: [['pairs n', d.length], ['mean difference d̄', mean(d)], ['sd of differences', std(d)], ['standard error', r.se]],
  }
}

/** Two-proportion z test: pooled p̂ in the test (statsmodels' default), unpooled in the interval. */
export function twoProportion(x1, n1, x2, n2, alt = 'two-sided', conf = 0.95) {
  const p1 = x1 / n1, p2 = x2 / n2, pool = (x1 + x2) / (n1 + n2)
  const se0 = Math.sqrt(pool * (1 - pool) * (1 / n1 + 1 / n2)), z = (p1 - p2) / se0
  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2)
  return {
    title: 'Two-proportion z test', param: 'p₁ − p₂', h0: 'p₁ = p₂', ha: `p₁ ${SIGN[alt]} p₂`, alt, conf,
    statName: 'z', stat: z, df: null, p: pFrom(normCdf, z, alt),
    estimate: p1 - p2, estimateName: 'p̂₁ − p̂₂', se, ci: interval(p1 - p2, se, normInv, alt, conf),
    rows: [['p̂₁', p1], ['p̂₂', p2], ['pooled p̂', pool], ['standard error under H₀', se0]],
  }
}

/** Pearson correlation test (scipy.stats.pearsonr), with Fisher's z interval for ρ. */
export function correlationTest(xs, ys, alt = 'two-sided', conf = 0.95) {
  const n = xs.length, mx = mean(xs), my = mean(ys)
  const sxy = sum(xs.map((x, i) => (x - mx) * (ys[i] - my)))
  const r = sxy / Math.sqrt(sum(xs.map(x => (x - mx) ** 2)) * sum(ys.map(y => (y - my) ** 2)))
  const df = n - 2, t = (r * Math.sqrt(df)) / Math.sqrt(1 - r * r)
  const z = Math.atanh(r), se = 1 / Math.sqrt(n - 3)
  const [lo, hi] = interval(z, se, normInv, alt, conf)
  return {
    title: 'Correlation test (Pearson)', param: 'ρ', h0: 'ρ = 0', ha: `ρ ${SIGN[alt]} 0`, alt, conf,
    statName: 't', stat: t, df, p: pFrom(x => tCdf(x, df), t, alt),
    estimate: r, estimateName: 'r', ci: [Math.tanh(lo), Math.tanh(hi)],
    rows: [['n', n], ['r', r], ['r²', r * r]],
  }
}

/** Chi-square goodness of fit (scipy.stats.chisquare). `expected` may be counts or proportions. */
export function chiSquareGOF(observed, expected) {
  const total = sum(observed), scale = total / sum(expected)
  const exp = expected.map(e => e * scale)
  const parts = observed.map((o, i) => (o - exp[i]) ** 2 / exp[i])
  const stat = sum(parts), df = observed.length - 1
  return {
    title: 'Chi-square goodness-of-fit test', h0: 'the counts follow the expected proportions', ha: 'they do not', alt: 'greater',
    statName: 'χ²', stat, df, p: 1 - chisqCdf(stat, df), expected: exp, contributions: parts,
    rows: [['categories', observed.length], ['total', total]],
    warnings: exp.some(e => e < 5) ? ['An expected count is under 5, so the chi-square approximation is rough.'] : [],
  }
}

/** Chi-square test of independence on a table of counts (scipy.stats.chi2_contingency, correction=False). */
export function chiSquareIndependence(table) {
  const rowSums = table.map(r => sum(r)), colSums = table[0].map((_, j) => sum(table.map(r => r[j])))
  const total = sum(rowSums)
  const expected = table.map((r, i) => r.map((_, j) => (rowSums[i] * colSums[j]) / total))
  const stat = sum(table.flatMap((r, i) => r.map((o, j) => (o - expected[i][j]) ** 2 / expected[i][j])))
  const df = (table.length - 1) * (table[0].length - 1)
  return {
    title: 'Chi-square test of independence', h0: 'the two variables are independent', ha: 'they are related', alt: 'greater',
    statName: 'χ²', stat, df, p: 1 - chisqCdf(stat, df), expected,
    rows: [['rows × columns', `${table.length} × ${table[0].length}`], ['total', total]],
    warnings: expected.flat().some(e => e < 5) ? ['An expected count is under 5, so the chi-square approximation is rough.'] : [],
  }
}

/** One-way ANOVA (scipy.stats.f_oneway), with its table. groups: [{ name, values }]. */
export function anova(groups) {
  const all = groups.flatMap(g => g.values), N = all.length, k = groups.length, grand = mean(all)
  const ssb = sum(groups.map(g => g.values.length * (mean(g.values) - grand) ** 2))
  const ssw = sum(groups.map(g => sum(g.values.map(x => (x - mean(g.values)) ** 2))))
  const dfb = k - 1, dfw = N - k, msb = ssb / dfb, msw = ssw / dfw, F = msb / msw
  return {
    title: 'One-way ANOVA', h0: 'all group means are equal', ha: 'at least one mean differs', alt: 'greater',
    statName: 'F', stat: F, df: [dfb, dfw], p: 1 - fCdf(F, dfb, dfw), msw, dfw,
    table: [
      { source: 'Between groups', ss: ssb, df: dfb, ms: msb, F, p: 1 - fCdf(F, dfb, dfw) },
      { source: 'Within groups (error)', ss: ssw, df: dfw, ms: msw },
      { source: 'Total', ss: ssb + ssw, df: N - 1 },
    ],
    groups: groups.map(g => ({ name: g.name, n: g.values.length, mean: mean(g.values), sd: std(g.values) })),
    rows: [['groups k', k], ['observations N', N], ['grand mean', grand], ['η² = SSB / SST', ssb / (ssb + ssw)]],
  }
}

/** Tukey's honestly significant difference, Tukey–Kramer for unequal sizes (statsmodels pairwise_tukeyhsd). */
export function tukeyHSD(groups, alpha = 0.05) {
  const sorted = [...groups].sort((a, b) => (String(a.name) < String(b.name) ? -1 : String(a.name) > String(b.name) ? 1 : 0))
  const { msw, dfw } = anova(sorted), k = sorted.length
  const qcrit = qtukey(1 - alpha, k, dfw)
  const pairs = []
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
    const a = sorted[i], b = sorted[j]
    const diff = mean(b.values) - mean(a.values)
    const se = Math.sqrt((msw / 2) * (1 / a.values.length + 1 / b.values.length))
    const q = Math.abs(diff) / se, p = 1 - ptukey(q, k, dfw)
    pairs.push({ group1: a.name, group2: b.name, diff, se, q, p, lower: diff - qcrit * se, upper: diff + qcrit * se, reject: p < alpha })
  }
  return { title: "Tukey's HSD", alpha, qcrit, k, df: dfw, pairs }
}

// ── Regression ───────────────────────────────────────────────────────────────────────────────

function inverse(m) {
  const n = m.length, a = m.map((r, i) => [...r, ...r.map((_, j) => +(i === j))])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    if (Math.abs(a[p][c]) < 1e-12) return null
    ;[a[c], a[p]] = [a[p], a[c]]
    const pv = a[c][c]
    for (let j = 0; j < 2 * n; j++) a[c][j] /= pv
    for (let r = 0; r < n; r++) if (r !== c) { const f = a[r][c]; if (f) for (let j = 0; j < 2 * n; j++) a[r][j] -= f * a[c][j] }
  }
  return a.map(r => r.slice(n))
}

/**
 * Ordinary least squares with an intercept (statsmodels OLS). y: numbers; xs: one array per
 * predictor; names: the predictors' names. Returns null when the predictors are collinear.
 */
export function regression(y, xs, names, conf = 0.95) {
  const n = y.length, p = xs.length, dfe = n - p - 1
  const X = y.map((_, i) => [1, ...xs.map(c => c[i])])
  const xtx = Array.from({ length: p + 1 }, (_, a) => Array.from({ length: p + 1 }, (_, b) => sum(X.map(r => r[a] * r[b]))))
  const inv = inverse(xtx)
  if (!inv || dfe < 1) return null
  const xty = Array.from({ length: p + 1 }, (_, a) => sum(X.map((r, i) => r[a] * y[i])))
  const beta = inv.map(r => sum(r.map((v, j) => v * xty[j])))
  const fitted = X.map(r => sum(r.map((v, j) => v * beta[j])))
  const residuals = y.map((v, i) => v - fitted[i])
  const ybar = mean(y), sse = sum(residuals.map(e => e * e)), sst = sum(y.map(v => (v - ybar) ** 2)), ssr = sst - sse
  const s2 = sse / dfe, tc = tInv((1 + conf) / 2, dfe)
  const coefficients = beta.map((b, j) => {
    const se = Math.sqrt(inv[j][j] * s2), t = b / se
    return { name: j === 0 ? 'Intercept' : names[j - 1], coef: b, se, t, p: pFrom(x => tCdf(x, dfe), t, 'two-sided'), lower: b - tc * se, upper: b + tc * se }
  })
  const r2 = 1 - sse / sst, F = (ssr / p) / s2
  return {
    title: p === 1 ? 'Simple linear regression' : 'Multiple linear regression', n, k: p, dfe, conf,
    coefficients, fitted, residuals, r2, adjR2: 1 - (1 - r2) * (n - 1) / dfe, s: Math.sqrt(s2),
    F, pF: 1 - fCdf(F, p, dfe), sse, ssr, sst,
    /** The mean response's interval and a new observation's prediction interval at x0 (one value per predictor). */
    predict(x0, level = conf) {
      const row = [1, ...x0], fit = sum(row.map((v, j) => v * beta[j]))
      const h = sum(row.map((a, i) => a * sum(row.map((b, j) => inv[i][j] * b))))
      const seMean = Math.sqrt(h * s2), sePred = Math.sqrt(s2 + seMean * seMean), c = tInv((1 + level) / 2, dfe)
      return { fit, seMean, sePred, mean: [fit - c * seMean, fit + c * seMean], obs: [fit - c * sePred, fit + c * sePred] }
    },
  }
}

// ── Planning ─────────────────────────────────────────────────────────────────────────────────

/** Sample size for a margin of error E on a mean, with σ known or guessed: n = (z*σ / E)², rounded up. */
export const sizeForMean = (E, sigma, conf = 0.95) => Math.ceil(((normInv((1 + conf) / 2) * sigma) / E) ** 2 - 1e-9)

/** Sample size for a margin of error E on a proportion; p = 0.5 when nothing is known gives the largest n. */
export const sizeForProportion = (E, p = 0.5, conf = 0.95) => Math.ceil((normInv((1 + conf) / 2) ** 2 * p * (1 - p)) / (E * E) - 1e-9)
