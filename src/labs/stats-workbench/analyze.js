// The workbench's own platforms, which keep track of which table row each point came from, so a
// selection made in one view shows in all. Distribution: one column's shape. Fit Y by X: one
// response against one factor, the analysis chosen by the two columns' kinds, as JMP chooses it.
// The statistics are the Data Bench's (checked there against SciPy and statsmodels) and the
// Quality Lab's Anderson-Darling test.
import { boxStats, mean, quantile, skew, std } from '../statistics-lab/stats.js'
import { anova, chiSquareIndependence, regression, tukeyHSD, twoSampleT } from '../statistics-lab/bench/inference.js'
import { invert, tCdf } from '../spreadsheet-lab/engine/functions/distributions.js'
import { andersonDarling } from '../quality-lab/engine/spc.js'
import { isNumeric } from '../statistics-lab/bench/table.js'

const tInv = (p, df) => invert(x => tCdf(x, df), p, -1e3, 1e3)
const f = (v, d = 3) => (Number.isFinite(v) ? Number(v.toPrecision(Math.max(d, 3))).toString() : '—')
/** Values on the scale of a spread: enough decimals to tell apart values a tenth of it apart. */
const onScale = spread => v => (Number.isFinite(v) ? v.toFixed(Math.min(8, Math.max(0, 1 - Math.floor(Math.log10(spread || 1))))) : '—')
const pText = p => (p < 0.0001 ? 'below 0.0001' : `${Number(p.toFixed(4))}`)

/** A column's values with their rows: [{ row, v }], numbers only for a continuous column. */
export function valuesOf(table, rows, col, numeric = isNumeric(table, col)) {
  const c = table.columns.indexOf(col)
  return rows.map(row => ({ row, v: table.rows[row][c] })).filter(p => (numeric ? typeof p.v === 'number' : p.v !== null && p.v !== ''))
}

function niceBins(xs) {
  const lo = Math.min(...xs)
  const hi = Math.max(...xs)
  if (lo === hi) return { start: lo - 0.5, width: 1, count: 1 }
  const target = Math.min(30, Math.max(5, Math.ceil(Math.log2(xs.length) + 1)))
  const raw = (hi - lo) / target
  const p = 10 ** Math.floor(Math.log10(raw))
  const width = [1, 2, 2.5, 5, 10].map(m => m * p).find(w => w >= raw)
  const start = Math.floor(lo / width) * width
  return { start, width, count: Math.max(1, Math.ceil((hi - start) / width + 1e-9)) }
}

// ── Distribution ────────────────────────────────────────────────────────────────────────────────
export function distribution(table, rows, col, { conf = 0.95 } = {}) {
  if (!isNumeric(table, col)) {
    const pts = valuesOf(table, rows, col, false)
    const byLevel = new Map()
    for (const p of pts) { const k = String(p.v); if (!byLevel.has(k)) byLevel.set(k, []); byLevel.get(k).push(p.row) }
    const levels = [...byLevel].map(([name, rs]) => ({ name, rows: rs, count: rs.length, prop: rs.length / pts.length })).sort((a, b) => b.count - a.count)
    const top = levels[0]
    return {
      kind: 'nominal', col, n: pts.length, levels,
      explain: pts.length ? [
        `${col} is a category column: ${levels.length} level${levels.length === 1 ? '' : 's'} in ${pts.length} rows. The commonest is “${top.name}”, ${top.count} rows (${(top.prop * 100).toFixed(1)}%).`,
        'Click a bar to select its rows: every other view then shows where those rows sit. For a numeric column the Distribution shows its shape instead.',
      ] : ['No values in this column among the rows in use.'],
    }
  }
  const pts = valuesOf(table, rows, col, true)
  const xs = pts.map(p => p.v)
  if (xs.length < 2) return { kind: 'continuous', col, n: xs.length, pts, explain: ['A distribution needs at least two numbers.'] }
  const n = xs.length
  const m = mean(xs)
  const s = std(xs)
  const se = s / Math.sqrt(n)
  const tc = tInv((1 + conf) / 2, n - 1)
  const box = boxStats(xs)
  const bins = niceBins(xs)
  const counts = Array.from({ length: bins.count }, () => [])
  for (const p of pts) counts[Math.min(bins.count - 1, Math.floor((p.v - bins.start) / bins.width + 1e-9))].push(p.row)
  const ad = n >= 3 ? andersonDarling(xs) : null
  const sk = skew(xs)
  const outliers = pts.filter(p => p.v < box.q1 - 1.5 * box.iqr || p.v > box.q3 + 1.5 * box.iqr)
  const g = onScale(s)
  const explain = [
    `${n} values of ${col}. The mean is ${g(m)} and the standard deviation ${f(s)}: most values lie within one or two standard deviations of the mean. The middle half of the data runs from ${g(box.q1)} to ${g(box.q3)}, with the median at ${g(box.median)}.`,
    `${(conf * 100).toFixed(0)}% confidence interval for the mean: ${g(m - tc * se)} to ${g(m + tc * se)}. That is the range the true mean of the process or population plausibly lies in, given this sample; it narrows as n grows (it shrinks with √n).`,
    Math.abs(sk) > 1 ? `The shape is clearly skewed (skewness ${f(sk, 2)}): ${sk > 0 ? 'a long tail to the right' : 'a long tail to the left'}. Means and standard deviations still describe it, but tests that assume a normal curve need care.` : `The shape is roughly symmetric (skewness ${f(sk, 2)}).`,
  ]
  if (ad && Number.isFinite(ad.p)) explain.push(ad.p < 0.05 ? `The Anderson-Darling test says the values are unlikely to come from a normal distribution (p = ${pText(ad.p)}). With a lot of data even a small departure gives a small p; look at the histogram to see whether it matters.` : `The values are consistent with a normal distribution (Anderson-Darling p = ${pText(ad.p)}).`)
  if (outliers.length) explain.push(`${outliers.length} value${outliers.length > 1 ? 's lie' : ' lies'} beyond 1.5 IQR from the box (drawn as separate points). Click one to select its row and look at it in the table before deciding anything: an outlier is a question, not an error.`)
  return {
    kind: 'continuous', col, n, pts, mean: m, sd: s, se, ci: [m - tc * se, m + tc * se], conf,
    min: box.min, q1: box.q1, median: box.median, q3: box.q3, max: box.max, iqr: box.iqr, skew: sk,
    p10: quantile(xs, 0.1), p90: quantile(xs, 0.9), bins: { ...bins, rows: counts }, ad, outliers: outliers.map(p => p.row), explain,
  }
}

// ── Fit Y by X ──────────────────────────────────────────────────────────────────────────────────
/** The analysis two columns call for: Y continuous by X continuous → bivariate (regression);
 *  by X nominal → oneway (t test or ANOVA); Y nominal by X nominal → contingency (chi-square). */
export function fitKind(table, y, x, xAsNominal = false) {
  const yc = isNumeric(table, y)
  const xc = isNumeric(table, x) && !xAsNominal
  if (yc && xc) return 'bivariate'
  if (yc) return 'oneway'
  if (!xc) return 'contingency'
  return 'logistic'
}

export function fitYbyX(table, rows, y, x, { xAsNominal = false, conf = 0.95 } = {}) {
  const kind = fitKind(table, y, x, xAsNominal)
  const yi = table.columns.indexOf(y)
  const xi = table.columns.indexOf(x)
  if (kind === 'logistic') {
    return { kind, y, x, explain: [`${y} is a category and ${x} is a number: that calls for logistic regression, which comes in a later part of the workbench. To compare ${x} across the levels of ${y} now, swap them: put ${x} as Y and ${y} as X.`] }
  }
  if (kind === 'bivariate') {
    const pts = rows.map(row => ({ row, x: table.rows[row][xi], y: table.rows[row][yi] })).filter(p => typeof p.x === 'number' && typeof p.y === 'number')
    if (pts.length < 3) return { kind, y, x, pts, explain: ['A fitted line needs at least three rows with numbers in both columns.'] }
    const fit = regression(pts.map(p => p.y), [pts.map(p => p.x)], [x], conf)
    if (!fit) return { kind, y, x, pts, explain: [`${x} does not vary among these rows, so no line can be fitted.`] }
    const [b0, b1] = fit.coefficients
    const r = Math.sign(b1.coef) * Math.sqrt(Math.max(0, fit.r2))
    const strength = Math.abs(r) > 0.8 ? 'strong' : Math.abs(r) > 0.5 ? 'moderate' : Math.abs(r) > 0.3 ? 'weak' : 'very weak or no'
    return {
      kind, y, x, pts, fit: { intercept: b0.coef, slope: b1.coef, slopeCI: [b1.lower, b1.upper], p: b1.p, r2: fit.r2, r, s: fit.s, n: fit.n, predict: fit.predict },
      explain: [
        `${pts.length} rows. The least-squares line is ${y} = ${f(b0.coef)} ${b1.coef < 0 ? '−' : '+'} ${f(Math.abs(b1.coef))} × ${x}: each unit more of ${x} goes with ${f(Math.abs(b1.coef))} ${b1.coef < 0 ? 'less' : 'more'} ${y}, on average (${(conf * 100).toFixed(0)}% interval for the slope ${f(b1.lower)} to ${f(b1.upper)}).`,
        `r = ${f(r, 2)}, a ${strength} ${r < 0 ? 'negative' : 'positive'} straight-line relationship; R² = ${f(fit.r2, 2)}: the line accounts for ${(fit.r2 * 100).toFixed(0)}% of the variation in ${y}. The slope's p-value is ${pText(b1.p)}${b1.p < 0.05 ? ': a slope this far from zero would be unlikely if there were no relationship.' : ': the data are consistent with no relationship at all.'}`,
        'A relationship in observed data is not proof that one causes the other: something else may drive both. A designed experiment, where you set X yourself, is how cause is shown.',
      ],
    }
  }
  if (kind === 'oneway') {
    const pts = rows.map(row => ({ row, g: table.rows[row][xi], y: table.rows[row][yi] })).filter(p => typeof p.y === 'number' && p.g !== null && p.g !== '')
    const byG = new Map()
    for (const p of pts) { const k = String(p.g); if (!byG.has(k)) byG.set(k, []); byG.get(k).push(p) }
    const groups = [...byG].map(([name, ps]) => ({ name, rows: ps.map(p => p.row), values: ps.map(p => p.y) }))
      .sort((a, b) => (isNumeric(table, x) ? Number(a.name) - Number(b.name) : a.name.localeCompare(b.name)))
    const usable = groups.filter(g => g.values.length >= 2)
    const summary = groups.map(g => ({ name: g.name, n: g.values.length, mean: mean(g.values), sd: g.values.length > 1 ? std(g.values) : NaN }))
    const out = { kind, y, x, pts, groups, summary }
    const g = onScale(std(pts.map(p => p.y)))
    if (usable.length < 2) return { ...out, explain: ['Comparing groups needs at least two groups with two or more values each.'] }
    const hi = [...summary].sort((a, b) => b.mean - a.mean)[0]
    const lo = [...summary].sort((a, b) => a.mean - b.mean)[0]
    if (usable.length === 2) {
      const t = twoSampleT(usable[0].values, usable[1].values, { conf })
      return {
        ...out, test: t,
        explain: [
          `${y} by ${x}: two groups. ${usable[0].name} averages ${g(mean(usable[0].values))} and ${usable[1].name} ${g(mean(usable[1].values))}, a difference of ${g(t.estimate)} (${(conf * 100).toFixed(0)}% interval ${g(t.ci[0])} to ${g(t.ci[1])}).`,
          `Welch's t test: t = ${f(t.stat, 3)}, p = ${pText(t.p)}. ${t.p < 0.05 ? 'A difference this large would be unlikely if the two groups had the same mean: the groups differ.' : 'A difference this size could easily come from chance alone: these data do not show the groups differ (which is not proof that they are the same).'} Welch's version does not assume the two groups have the same spread.`,
          'Look at the points as well as the means: a difference driven by a few rows, or groups with very different spreads, change what the test means.',
        ],
      }
    }
    const a = anova(usable)
    const tk = tukeyHSD(usable)
    const differ = tk.pairs.filter(p => p.reject)
    return {
      ...out, anova: a, tukey: tk,
      explain: [
        `${y} by ${x}: ${usable.length} groups. The highest mean is ${hi.name} (${g(hi.mean)}), the lowest ${lo.name} (${g(lo.mean)}).`,
        `One-way ANOVA: F = ${f(a.stat, 3)}, p = ${pText(a.p)}. ${a.p < 0.05 ? 'At least one group mean differs from the others: more than chance would explain.' : 'The differences between the means are within what chance would give: these data do not show the groups differ.'} η² = ${f(a.rows.find(r => r[0].startsWith('η'))[1], 2)}: the share of the variation in ${y} that the groups account for.`,
        differ.length
          ? `Tukey's comparisons (which allow for making many comparisons at once) find ${differ.length} pair${differ.length > 1 ? 's' : ''} that differ: ${differ.map(p => `${p.group1} and ${p.group2}`).join(', ')}.`
          : 'Tukey\'s comparisons find no single pair that clearly differs.',
      ],
    }
  }
  // contingency
  const pts = rows.map(row => ({ row, x: table.rows[row][xi], y: table.rows[row][yi] })).filter(p => p.x !== null && p.x !== '' && p.y !== null && p.y !== '')
  const xs = [...new Set(pts.map(p => String(p.x)))].sort()
  const ys = [...new Set(pts.map(p => String(p.y)))].sort()
  const cells = xs.map(xv => ys.map(yv => pts.filter(p => String(p.x) === xv && String(p.y) === yv).map(p => p.row)))
  const out = { kind, y, x, pts, xLevels: xs, yLevels: ys, cells }
  if (xs.length < 2 || ys.length < 2) return { ...out, explain: ['A contingency table needs at least two levels in each column.'] }
  const chi = chiSquareIndependence(cells.map(r => r.map(c => c.length)))
  const totals = ys.map((_, j) => cells.reduce((acc, r) => acc + r[j].length, 0))
  const event = totals.indexOf(Math.min(...totals))
  const shares = xs.map((xv, i) => { const n = cells[i].reduce((acc, c) => acc + c.length, 0); return `${xv} ${n ? ((cells[i][event].length / n) * 100).toFixed(1) : '0'}%` })
  return {
    ...out, chi,
    explain: [
      `${y} by ${x}: ${pts.length} rows in a ${xs.length} × ${ys.length} table. Each bar shows how ${y} splits within one level of ${x}; if the two were unrelated, every bar would split the same way.`,
      `Chi-square test of independence: χ² = ${f(chi.stat, 3)}, p = ${pText(chi.p)}. ${chi.p < 0.05 ? `The split of ${y} differs between levels of ${x} by more than chance would explain.` : `The differences in the splits are within what chance would give.`}${chi.warnings?.length ? ` ${chi.warnings[0]}` : ''}`,
      `Share of “${ys[event]}” (the rarer outcome) in each level of ${x}: ${shares.join(', ')}.`,
    ],
  }
}
