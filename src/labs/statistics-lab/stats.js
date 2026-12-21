// The statistics the playgrounds compute live, with pandas' and NumPy's conventions, so a number on a
// picture is the number the learner's Python prints. stats.test.js checks each against pandas.
//   variance / std: ddof = 1 (sample) by default, like pandas; ddof = 0 is NumPy's default.
//   quantile:       linear interpolation at position (n - 1) * p, NumPy's and pandas' default.
//   histogram:      `bins` equal-width bins from min to max; the last bin includes its right edge.

export const sum = xs => xs.reduce((a, b) => a + b, 0)
export const mean = xs => (xs.length ? sum(xs) / xs.length : NaN)

export function median(xs) { return quantile(xs, 0.5) }

export function quantile(xs, p) {
  if (!xs.length) return NaN
  const s = [...xs].sort((a, b) => a - b)
  const h = (s.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h)
  return s[lo] + (h - lo) * (s[hi] - s[lo])
}

/** The values that occur most often, smallest first, as pandas' Series.mode(). */
export function modes(xs) {
  const counts = new Map()
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1)
  const top = Math.max(...counts.values())
  return [...counts].filter(([, c]) => c === top).map(([x]) => x).sort((a, b) => a - b)
}

export function variance(xs, ddof = 1) {
  if (xs.length - ddof <= 0) return NaN
  const m = mean(xs)
  return sum(xs.map(x => (x - m) ** 2)) / (xs.length - ddof)
}
export const std = (xs, ddof = 1) => Math.sqrt(variance(xs, ddof))
export const range = xs => Math.max(...xs) - Math.min(...xs)

/** Five-number summary and Tukey's fences: what a box plot draws. Outliers lie beyond 1.5 IQR from the box. */
export function boxStats(xs) {
  const q1 = quantile(xs, 0.25), q2 = quantile(xs, 0.5), q3 = quantile(xs, 0.75), iqr = q3 - q1
  const lowFence = q1 - 1.5 * iqr, highFence = q3 + 1.5 * iqr
  const inside = xs.filter(x => x >= lowFence && x <= highFence)
  return {
    min: Math.min(...xs), q1, median: q2, q3, max: Math.max(...xs), iqr, lowFence, highFence,
    whiskerLow: Math.min(...inside), whiskerHigh: Math.max(...inside),
    outliers: xs.filter(x => x < lowFence || x > highFence).sort((a, b) => a - b),
  }
}

/** numpy.histogram(xs, bins): the edges and the count in each bin. `start` (optional) moves the first edge left. */
export function histogram(xs, bins, start) {
  const lo = start ?? Math.min(...xs), hi = Math.max(...xs)
  const width = (hi - lo) / bins || 1
  const edges = Array.from({ length: bins + 1 }, (_, i) => lo + i * width)
  const counts = Array(bins).fill(0)
  for (const x of xs) {
    if (x < lo || x > hi) continue
    counts[Math.min(bins - 1, Math.floor((x - lo) / width))]++
  }
  return { edges, counts, width }
}

/** Pearson's correlation r: the average product of z-scores (with n - 1, as pandas' corr). */
export function correlation(xs, ys) {
  const mx = mean(xs), my = mean(ys)
  const sxy = sum(xs.map((x, i) => (x - mx) * (ys[i] - my)))
  const sxx = sum(xs.map(x => (x - mx) ** 2)), syy = sum(ys.map(y => (y - my) ** 2))
  return sxy / Math.sqrt(sxx * syy)
}

/** Least-squares line y = intercept + slope * x. */
export function fitLine(xs, ys) {
  const mx = mean(xs), my = mean(ys)
  const slope = sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / sum(xs.map(x => (x - mx) ** 2))
  return { slope, intercept: my - slope * mx }
}

/** Skewness as pandas' Series.skew() (adjusted Fisher–Pearson, needs n >= 3). */
export function skew(xs) {
  const n = xs.length
  if (n < 3) return NaN
  const m = mean(xs), s = std(xs, 0)
  if (!s) return 0
  const g1 = sum(xs.map(x => ((x - m) / s) ** 3)) / n
  return g1 * Math.sqrt(n * (n - 1)) / (n - 2)
}

/** A seeded random number generator (mulberry32), so a "random" sample is the same on every visit. */
export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A normal draw from a uniform generator (Box–Muller). */
export function normal(rand, mu = 0, sigma = 1) {
  const u = 1 - rand(), v = rand()
  return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/** Round for display: up to `digits` decimals, no trailing zeros. */
export const fmt = (x, digits = 2) => (Number.isFinite(x) ? String(Number(x.toFixed(digits))) : '—')
