// Statistical process control: control-chart limits, the eight Nelson tests, capability and the
// Anderson-Darling normality test. Methods follow Minitab's defaults so results can be checked
// against it; spc.test.js checks every figure against an independent SciPy/statsmodels run
// (reference.json, written by scripts in the test's comments).
//
// A subgroup is an array of readings (a single reading is a subgroup of one).
import { gammaln, normCdf, normInv } from '../../spreadsheet-lab/engine/functions/distributions.js'

// d2(n), d3(n): mean and standard deviation of the range of n standard normal readings,
// computed by numerical integration (SciPy) for n = 2..25.
const D2D3 = {
  2: [1.1283791671, 0.852502], 3: [1.6925687506, 0.888368], 4: [2.0587507460, 0.879808],
  5: [2.3259289473, 0.864082], 6: [2.5344127212, 0.848040], 7: [2.7043567512, 0.833205],
  8: [2.8472006121, 0.819831], 9: [2.9700263244, 0.807834], 10: [3.0775054617, 0.797051],
  11: [3.1728727038, 0.787315], 12: [3.2584552797, 0.778478], 13: [3.3359803541, 0.770416],
  14: [3.4067631082, 0.763023], 15: [3.4718268899, 0.756211], 16: [3.5319827861, 0.749908],
  17: [3.5878839618, 0.744052], 18: [3.6400637579, 0.738591], 19: [3.6889630232, 0.733481],
  20: [3.7349501196, 0.728686], 21: [3.7783358298, 0.724173], 22: [3.8193846434, 0.719915],
  23: [3.8583234233, 0.715887], 24: [3.8953481485, 0.712068], 25: [3.9306292195, 0.708441],
}
export const MAX_SUBGROUP = 25
const clampN = n => Math.max(2, Math.min(MAX_SUBGROUP, n))
export const d2 = n => D2D3[clampN(n)][0]
export const d3 = n => D2D3[clampN(n)][1]
/** c4(n): makes the sample standard deviation an unbiased estimate of σ. */
export const c4 = n => (n < 2 ? 1 : Math.sqrt(2 / (n - 1)) * Math.exp(gammaln(n / 2) - gammaln((n - 1) / 2)))
export const A2 = n => 3 / (d2(n) * Math.sqrt(n))
export const D3 = n => Math.max(0, 1 - (3 * d3(n)) / d2(n))
export const D4 = n => 1 + (3 * d3(n)) / d2(n)
export const A3 = n => 3 / (c4(n) * Math.sqrt(n))
export const B3 = n => Math.max(0, 1 - (3 * Math.sqrt(1 - c4(n) ** 2)) / c4(n))
export const B4 = n => 1 + (3 * Math.sqrt(1 - c4(n) ** 2)) / c4(n)

const sum = xs => xs.reduce((a, b) => a + b, 0)
const mean = xs => sum(xs) / xs.length
export function sd(xs) {
  if (xs.length < 2) return NaN
  const m = mean(xs)
  return Math.sqrt(sum(xs.map(x => (x - m) ** 2)) / (xs.length - 1))
}

// ── Which chart ─────────────────────────────────────────────────────────────
/** Single readings → I-MR; subgroups of 2 to 9 → X-bar and R; 10 or more → X-bar and S. */
export const chartKindFor = n => (n <= 1 ? 'imr' : n <= 9 ? 'xbarr' : 'xbars')
export const CHART_NAMES = { imr: 'Individuals and Moving Range', xbarr: 'X-bar and R', xbars: 'X-bar and S' }

// ── Limits ──────────────────────────────────────────────────────────────────
// The limits of a stage come from its baseline subgroups. They hold the centre and the within-
// subgroup σ; each point's own limits follow from its subgroup size (pointLimits).
export function limitsFrom(kind, subgroups) {
  const sgs = subgroups.filter(s => s.length > 0)
  if (kind === 'imr') {
    const xs = sgs.map(s => s[0])
    if (xs.length < 2) return null
    const mrs = xs.slice(1).map((x, i) => Math.abs(x - xs[i]))
    const mrBar = mean(mrs)
    const centre = mean(xs)
    return { kind, centre, sigma: mrBar / d2(2), spreadBar: mrBar, count: xs.length }
  }
  const usable = sgs.filter(s => s.length >= 2)
  if (!usable.length) return null
  const all = usable.flat()
  const centre = mean(all)
  const sigma = kind === 'xbars'
    ? mean(usable.map(s => sd(s) / c4(s.length)))
    : mean(usable.map(s => (Math.max(...s) - Math.min(...s)) / d2(s.length)))
  return { kind, centre, sigma, count: usable.length }
}

/** The limits a subgroup of size n is judged against: the mean chart's and the spread chart's. */
export function pointLimits(L, n) {
  if (L.kind === 'imr') {
    const s = L.sigma
    return { centre: L.centre, lower: L.centre - 3 * s, upper: L.centre + 3 * s, sigma: s, spread: { centre: L.spreadBar, lower: 0, upper: D4(2) * L.spreadBar } }
  }
  const s = L.sigma / Math.sqrt(n)
  const spread = L.kind === 'xbars'
    ? { centre: c4(n) * L.sigma, lower: B3(n) * c4(n) * L.sigma, upper: B4(n) * c4(n) * L.sigma }
    : { centre: d2(n) * L.sigma, lower: D3(n) * d2(n) * L.sigma, upper: D4(n) * d2(n) * L.sigma }
  return { centre: L.centre, lower: L.centre - 3 * s, upper: L.centre + 3 * s, sigma: s, spread }
}

/** The points of both charts: each subgroup's mean (or reading) and its range, SD or moving range. */
export function chartPoints(kind, subgroups, L) {
  const pts = []
  let prev = null
  for (const [i, s] of subgroups.entries()) {
    if (!s.length) continue
    const n = s.length
    const lim = pointLimits(L, n)
    const value = kind === 'imr' ? s[0] : mean(s)
    const spreadValue = kind === 'imr' ? (prev == null ? null : Math.abs(s[0] - prev)) : kind === 'xbars' ? sd(s) : Math.max(...s) - Math.min(...s)
    prev = kind === 'imr' ? s[0] : prev
    pts.push({ index: i, n, value, spreadValue, ...lim })
  }
  return pts
}

// ── The eight tests (Nelson's rules, numbered as Minitab numbers them) ────────
export const RULES = {
  1: { short: '1 point beyond 3σ', text: 'One point more than 3 standard deviations from the centre line' },
  2: { short: '9 points on one side', text: 'Nine points in a row on the same side of the centre line' },
  3: { short: '6 points trending', text: 'Six points in a row, all increasing or all decreasing' },
  4: { short: '14 points alternating', text: 'Fourteen points in a row, alternating up and down' },
  5: { short: '2 of 3 beyond 2σ', text: 'Two out of three points more than 2 standard deviations from the centre line, on the same side' },
  6: { short: '4 of 5 beyond 1σ', text: 'Four out of five points more than 1 standard deviation from the centre line, on the same side' },
  7: { short: '15 points within 1σ', text: 'Fifteen points in a row within 1 standard deviation of the centre line, either side' },
  8: { short: '8 points beyond 1σ', text: 'Eight points in a row more than 1 standard deviation from the centre line, either side' },
}
export const DEFAULT_RULES = [1, 2]

// Each point carries { value, centre, sigma }. A signal is flagged on the point that completes
// the pattern. Returns [{ at, rule }] with at = position in `points`.
export function tests(points, rules = DEFAULT_RULES) {
  const on = new Set(rules)
  const out = []
  const z = points.map(p => (p.value - p.centre) / p.sigma)
  const side = v => (v > 0 ? 1 : v < 0 ? -1 : 0)
  const window = (i, k) => (i + 1 >= k ? z.slice(i + 1 - k, i + 1) : null)
  for (let i = 0; i < z.length; i++) {
    const hit = r => out.push({ at: i, rule: r })
    if (on.has(1) && Math.abs(z[i]) > 3) hit(1)
    let w
    if (on.has(2) && (w = window(i, 9)) && Math.abs(sum(w.map(side))) === 9) hit(2)
    if (on.has(3) && (w = window(i, 6))) {
      const d = w.slice(1).map((v, j) => side(v - w[j]))
      if (d.every(x => x === 1) || d.every(x => x === -1)) hit(3)
    }
    if (on.has(4) && (w = window(i, 14))) {
      const d = w.slice(1).map((v, j) => side(v - w[j]))
      if (d.every((x, j) => x !== 0 && (j === 0 || x === -d[j - 1]))) hit(4)
    }
    for (const [rule, k, of, lim] of [[5, 2, 3, 2], [6, 4, 5, 1]]) {
      if (!on.has(rule) || !(w = window(i, of))) continue
      // The completing point must itself be beyond the line, on the side that is counted.
      const s = side(z[i])
      if (Math.abs(z[i]) > lim && w.filter(v => side(v) === s && Math.abs(v) > lim).length >= k) hit(rule)
    }
    if (on.has(7) && (w = window(i, 15)) && w.every(v => Math.abs(v) < 1)) hit(7)
    if (on.has(8) && (w = window(i, 8)) && w.every(v => Math.abs(v) > 1)) hit(8)
  }
  return out
}

/** The spread chart is judged by test 1 only, as Minitab does by default. */
export function spreadTests(points) {
  return points.flatMap((p, at) => (p.spreadValue != null && (p.spreadValue > p.spread.upper || p.spreadValue < p.spread.lower) ? [{ at, rule: 1 }] : []))
}

// ── Normality ───────────────────────────────────────────────────────────────
/** Anderson-Darling test for a normal distribution with estimated mean and σ (as Minitab and
 *  statsmodels' normal_ad). Returns the statistic A², and the p-value from the adjusted A². */
export function andersonDarling(values) {
  const xs = [...values].sort((a, b) => a - b)
  const n = xs.length
  if (n < 3) return { a2: NaN, p: NaN, n }
  const m = mean(xs), s = sd(xs)
  if (!(s > 0)) return { a2: NaN, p: NaN, n }
  const F = xs.map(x => Math.min(1 - 1e-16, Math.max(1e-16, normCdf((x - m) / s))))
  let acc = 0
  for (let i = 0; i < n; i++) acc += (2 * i + 1) * (Math.log(F[i]) + Math.log(1 - F[n - 1 - i]))
  const a2 = -n - acc / n
  const a = a2 * (1 + 0.75 / n + 2.25 / (n * n))
  const p = a >= 0.6 ? Math.exp(1.2937 - 5.709 * a + 0.0186 * a * a)
    : a >= 0.34 ? Math.exp(0.9177 - 4.279 * a - 1.38 * a * a)
      : a >= 0.2 ? 1 - Math.exp(-8.318 + 42.796 * a - 59.938 * a * a)
        : 1 - Math.exp(-13.436 + 101.14 * a - 223.73 * a * a)
  return { a2, p: Math.min(1, Math.max(0, p)), n }
}

// ── Capability ──────────────────────────────────────────────────────────────
/** σ within subgroups, as Minitab's capability analysis estimates it by default: the average
 *  moving range for single readings; the pooled standard deviation, unbiased, for subgroups. */
export function sigmaWithin(subgroups) {
  const sgs = subgroups.filter(s => s.length)
  if (sgs.every(s => s.length === 1)) {
    const xs = sgs.map(s => s[0])
    if (xs.length < 2) return { sigma: NaN, df: 0, method: 'Average moving range' }
    const mrBar = mean(xs.slice(1).map((x, i) => Math.abs(x - xs[i])))
    return { sigma: mrBar / d2(2), df: xs.length - 1, method: 'Average moving range' }
  }
  const usable = sgs.filter(s => s.length >= 2)
  const df = sum(usable.map(s => s.length - 1))
  if (!df) return { sigma: NaN, df: 0, method: 'Pooled standard deviation' }
  const sp = Math.sqrt(sum(usable.map(s => (s.length - 1) * sd(s) ** 2)) / df)
  return { sigma: sp / c4(df + 1), df, method: 'Pooled standard deviation' }
}

const tailPpm = (mu, sigma, lsl, usl) => {
  const below = lsl == null ? 0 : normCdf((lsl - mu) / sigma)
  const above = usl == null ? 0 : 1 - normCdf((usl - mu) / sigma)
  return { below: below * 1e6, above: above * 1e6, total: (below + above) * 1e6 }
}
// Bissell's approximate confidence interval for Cpk (and Ppk), as Minitab gives it.
const cpkInterval = (cpk, n, df, conf) => {
  const z = normInv(1 - (1 - conf) / 2)
  const h = z * Math.sqrt(1 / (9 * n) + (cpk * cpk) / (2 * df))
  return [cpk - h, cpk + h]
}

/**
 * Capability of readings against specification limits (either may be null).
 * stable: whether the control chart shows no signals; when false, Cp and Cpk are withheld
 * (the process is not predictable, so within-subgroup capability does not describe it).
 */
export function capability(subgroups, { lsl = null, usl = null, stable = true, conf = 0.95, minSubgroups = 25, minReadings = 100 } = {}) {
  const sgs = subgroups.filter(s => s.length)
  const all = sgs.flat()
  const n = all.length
  if (n < 2 || (lsl == null && usl == null)) return null
  const mu = mean(all)
  const s = sd(all)
  const overall = s / c4(n)
  const within = sigmaWithin(sgs)
  const single = sgs.every(g => g.length === 1)
  const idx = (sig, df) => {
    if (!(sig > 0)) return null
    const upper = usl == null ? null : (usl - mu) / (3 * sig)
    const lower = lsl == null ? null : (mu - lsl) / (3 * sig)
    const two = lsl != null && usl != null
    const k = Math.min(...[upper, lower].filter(v => v != null))
    return { p: two ? (usl - lsl) / (6 * sig) : null, upper, lower, k, interval: cpkInterval(k, n, df, conf), ppm: tailPpm(mu, sig, lsl, usl) }
  }
  const w = idx(within.sigma, within.df)
  const o = idx(overall, n - 1)
  const out = all.filter(x => (lsl != null && x < lsl) || (usl != null && x > usl)).length
  return {
    n, subgroups: sgs.length, mean: mu, sd: s, lsl, usl,
    sigmaWithin: within.sigma, withinMethod: within.method, sigmaOverall: overall,
    cp: stable && w ? w.p : null, cpu: stable && w ? w.upper : null, cpl: stable && w ? w.lower : null, cpk: stable && w ? w.k : null,
    cpkInterval: stable && w ? w.interval : null, ppmWithin: stable && w ? w.ppm : null,
    pp: o?.p ?? null, ppu: o?.upper ?? null, ppl: o?.lower ?? null, ppk: o?.k ?? null, ppkInterval: o?.interval ?? null, ppmOverall: o?.ppm ?? null,
    ppmObserved: (out / n) * 1e6, outOfSpec: out,
    stable, preliminary: single ? n < minReadings : sgs.length < minSubgroups,
    normality: andersonDarling(all),
    target: lsl != null && usl != null ? (lsl + usl) / 2 : null,
  }
}
