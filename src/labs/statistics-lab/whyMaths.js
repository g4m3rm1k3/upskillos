// The arithmetic behind "Why it works" (lessons/*Whys.js and playgrounds/why.jsx). Plain functions, so
// whys.test.js can check every number a step asks for.
export const total = v => v.reduce((a, b) => a + b, 0)
export const avg = v => total(v) / v.length
/** The sum of squared distances from m (from the mean, unless told otherwise). */
export const squares = (v, m = avg(v)) => total(v.map(x => (x - m) ** 2))
export const distances = (v, m) => total(v.map(x => Math.abs(x - m)))
export const powerSum = (v, p) => total(v.map(x => (x - avg(v)) ** p))

/** Every sample of `size` that can be drawn when each value goes back before the next draw. */
export function everySample(population, size = 2) {
  let samples = [[]]
  for (let i = 0; i < size; i++) samples = samples.flatMap(s => population.map(x => [...s, x]))
  return samples.map(s => ({ values: s, mean: avg(s), ss: squares(s), overN: squares(s) / size, overN1: squares(s) / (size - 1) }))
}

/** Area under the bell curve to the left of z (Abramowitz and Stegun 7.1.26: right to 7 places). */
export function normalBelow(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2)
  const tail = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-z * z / 2) / 2
  return z > 0 ? 1 - tail : tail
}
const Q3 = 0.6744898
/** The share of bell-shaped data beyond fences k box-widths from the box. */
export const flagged = k => 2 * (1 - normalBelow(Q3 + k * 2 * Q3))
export const correlation = pts => {
  const x = pts.map(p => p[0]), y = pts.map(p => p[1])
  return total(pts.map(([a, b]) => (a - avg(x)) * (b - avg(y)))) / Math.sqrt(squares(x) * squares(y))
}

/** How many of the 36 throws of two dice fit. */
export const dice = fits => total(Array.from({ length: 36 }, (_, i) => Number(fits(Math.floor(i / 6) + 1, i % 6 + 1))))
/** The chance that a flagged part is bad: how common bad parts are, how many are caught, how many good ones are flagged. */
export const afterFlag = (bad, caught, falseAlarm) => bad * caught / (bad * caught + (1 - bad) * falseAlarm)
/** Every way to put k of the items in order. */
export const arrangements = (items, k) => (k === 0 ? [[]] : items.flatMap(x => arrangements(items.filter(y => y !== x), k - 1).map(rest => [x, ...rest])))
export const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return Math.round(c) }
/** The expected value of [value, chance] pairs. */
export const expected = pairs => total(pairs.map(([x, p]) => x * p))
/** The chance of k or more successes in n tries. */
export const atLeast = (k, n, p) => total(Array.from({ length: n - k + 1 }, (_, i) => choose(n, k + i) * p ** (k + i) * (1 - p) ** (n - k - i)))
/** The least-squares line through [x, y] points, with its sums of squares. */
export function line(pts) {
  const x = pts.map(p => p[0]), y = pts.map(p => p[1]), mx = avg(x), my = avg(y), sxx = squares(x)
  const slope = total(pts.map(([a, b]) => (a - mx) * (b - my))) / sxx, at = v => my + slope * (v - mx)
  return { slope, start: at(0), at, sxx, sse: total(pts.map(([a, b]) => (b - at(a)) ** 2)), sst: squares(y) }
}
export const spread = v => Math.sqrt(squares(v) / (v.length - 1))
/** One-way ANOVA's sums of squares and F. */
export function anova(groups) {
  const all = groups.flat(), between = total(groups.map(g => g.length * (avg(g) - avg(all)) ** 2)), within = total(groups.map(g => squares(g)))
  return { between, within, total: squares(all), F: between / (groups.length - 1) / (within / (all.length - groups.length)) }
}
/** The chance of each total of n dice, starting from a total of n. */
export function diceTotals(n) {
  let chances = [1]
  for (let i = 0; i < n; i++) chances = Array.from({ length: chances.length + 5 }, (_, s) => total(chances.slice(Math.max(0, s - 5), s + 1)) / 6)
  return chances
}
/** Every way to draw k times from the values, putting each one back: k = 3 from 3 values gives 27. */
export const everyDraw = (values, k) => (k === 0 ? [[]] : everyDraw(values, k - 1).flatMap(d => values.map(v => [...d, v])))
