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
