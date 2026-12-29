// The arithmetic behind the machine-learning module's playgrounds: least squares for any columns, and
// honest splits. Plain functions; playgrounds.test.js compares them with scikit-learn's numbers.
import { mean, normal, seeded } from './stats.js'

/** Least squares by orthogonal columns (stable where the normal equations are not). Gives the coefficients. */
export function leastSquares(columns, y) {
  const Q = [], R = columns.map(() => columns.map(() => 0))
  columns.forEach((column, j) => {
    let v = [...column]
    for (let pass = 0; pass < 2; pass++) Q.forEach((q, i) => { const r = v.reduce((s, x, k) => s + x * q[k], 0); R[i][j] += r; v = v.map((x, k) => x - r * q[k]) })
    const size = Math.sqrt(v.reduce((s, x) => s + x * x, 0))
    R[j][j] = size; Q.push(v.map(x => (size > 1e-10 ? x / size : 0)))
  })
  const b = columns.map(() => 0)
  for (let j = columns.length - 1; j >= 0; j--) b[j] = R[j][j] > 1e-10 ? (Q[j].reduce((s, q, k) => s + q * y[k], 0) - b.reduce((s, c, i) => (i > j ? s + R[j][i] * c : s), 0)) / R[j][j] : 0
  return b
}
/** A polynomial through [x, y] pairs, as a function. x is squeezed to −1…1 first, for the high powers' sake. */
export function polynomial(xs, ys, degree, [lo, hi] = [Math.min(...xs), Math.max(...xs)]) {
  const u = x => (2 * x - lo - hi) / (hi - lo), powers = Array.from({ length: degree + 1 }, (_, p) => p)
  const b = leastSquares(powers.map(p => xs.map(x => u(x) ** p)), ys)
  return x => b.reduce((s, c, p) => s + c * u(x) ** p, 0)
}
export const rmse = (actual, predicted) => Math.sqrt(mean(actual.map((y, i) => (y - predicted[i]) ** 2)))

/** 0 … n − 1 in a shuffled order that a seed fixes. */
export function shuffled(n, seed) {
  const rand = seeded(seed), order = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  return order
}

/** Tool wear (µm) after so many hours: quick at first, then steady, then faster and faster. */
export const WEAR = (() => {
  const rand = seeded(11)
  return Array.from({ length: 24 }, (_, i) => { const x = Math.round((0.4 + i * 0.49) * 10) / 10; return { x, y: Math.round((18 + 9 * x - 1.55 * x * x + 0.1 * x ** 3 + normal(rand, 0, 2.6)) * 10) / 10 } })
})()
export const DEGREES = [1, 2, 3, 4, 5, 6, 7, 8, 9]
/** Fit on some rows, judge on the others. */
export function judge(data, trainRows, testRows, degree) {
  const f = polynomial(trainRows.map(i => data[i].x), trainRows.map(i => data[i].y), degree, [0, 12])
  const miss = rows => rmse(rows.map(i => data[i].y), rows.map(i => f(data[i].x)))
  return { f, train: miss(trainRows), test: miss(testRows) }
}

// ── Folds, and a leak ───────────────────────────────────────────────────────
/** k piles of rows, as even as they can be. Each pile is the test set once. */
export const foldsOf = (n, k, seed) => { const order = shuffled(n, seed), piles = Array.from({ length: k }, () => []); order.forEach((row, i) => piles[i % k].push(row)); return piles.map(p => p.sort((a, b) => a - b)) }
const others = (n, pile) => Array.from({ length: n }, (_, i) => i).filter(i => !pile.includes(i))
export const foldMisses = (data, folds, degree) => folds.map(pile => judge(data, others(data.length, pile), pile, degree).test)
/** 40 parts with up to 500 "sensors", and a y that has nothing to do with any of them. */
export const NOISE = (() => { const rand = seeded(5), column = () => Array.from({ length: 40 }, () => normal(rand)); return { y: column(), sensors: Array.from({ length: 500 }, column) } })()
function correlationOn(a, b, rows) {
  const x = rows.map(i => a[i]), y = rows.map(i => b[i]), mx = mean(x), my = mean(y)
  const products = (u, mu, v, mv) => u.reduce((t, w, i) => t + (w - mu) * (v[i] - mv), 0)
  return products(x, mx, y, my) / Math.sqrt(products(x, mx, x, mx) * products(y, my, y, my))
}
/** Cross-validated R² of a regression on the 5 sensors that look best. `leak`: chosen on all rows, before the split. */
export function noiseScore({ count, leak }) {
  const { y, sensors } = NOISE, n = y.length, pool = sensors.slice(0, count), all = Array.from({ length: n }, (_, i) => i)
  const choose = rows => pool.map((s, j) => [Math.abs(correlationOn(s, y, rows)), j]).sort((a, b) => b[0] - a[0]).slice(0, 5).map(q => q[1])
  const early = choose(all)
  let missed = 0, spread = 0
  for (const test of foldsOf(n, 5, 1)) {
    const train = others(n, test), picked = leak ? early : choose(train), row = i => [1, ...picked.map(j => pool[j][i])]
    const b = leastSquares([1, ...picked].map((_, c) => train.map(i => row(i)[c])), train.map(i => y[i])), m = mean(train.map(i => y[i]))
    for (const i of test) { missed += (y[i] - row(i).reduce((t, v, c) => t + v * b[c], 0)) ** 2; spread += (y[i] - m) ** 2 }
  }
  return 1 - missed / spread
}

// ── Judging yes/no ──────────────────────────────────────────────────────────
/** 60 parts: the chance of being bad that a model gave, and what the part turned out to be. */
export const PARTS = (() => {
  const rand = seeded(8), one = bad => { const z = normal(rand, bad ? 0.3 : -2.2, 1.15); return { p: Math.round(100 / (1 + Math.exp(-z))) / 100, bad } }
  return [...Array.from({ length: 12 }, () => one(1)), ...Array.from({ length: 48 }, () => one(0))]
})()
export function counts(parts, cutoff) {
  const c = { hit: 0, missed: 0, alarm: 0, fine: 0 }
  for (const { p, bad } of parts) c[bad ? (p >= cutoff ? 'hit' : 'missed') : (p >= cutoff ? 'alarm' : 'fine')]++
  return { ...c, recall: c.hit / (c.hit + c.missed), precision: c.hit + c.alarm ? c.hit / (c.hit + c.alarm) : NaN, falseRate: c.alarm / (c.alarm + c.fine), accuracy: (c.hit + c.fine) / parts.length }
}
/** The share of (bad, good) pairs in which the bad one got the higher chance. A tie counts half. */
export function auc(parts) {
  const bad = parts.filter(x => x.bad), good = parts.filter(x => !x.bad)
  return bad.reduce((s, b) => s + good.reduce((t, g) => t + (b.p > g.p ? 1 : b.p === g.p ? 0.5 : 0), 0), 0) / bad.length / good.length
}

// ── Trees ───────────────────────────────────────────────────────────────────
const spreadOf = v => { const m = mean(v); return v.reduce((s, x) => s + (x - m) ** 2, 0) }
/** Every place to cut between two x values, with the squares left inside the two groups. */
export function cuts(points) {
  const s = [...points].sort((a, b) => a.x - b.x)
  return s.slice(1).flatMap((p, i) => (p.x === s[i].x ? [] : [{ at: (p.x + s[i].x) / 2, within: spreadOf(s.slice(0, i + 1).map(q => q.y)) + spreadOf(s.slice(i + 1).map(q => q.y)) }]))
}
/** A regression tree on one x: a function. */
export function tree(points, depth) {
  const m = mean(points.map(p => p.y)), options = depth > 0 && points.length > 1 ? cuts(points) : []
  if (!options.length) return () => m
  const best = options.reduce((a, b) => (b.within < a.within - 1e-9 ? b : a)), left = tree(points.filter(p => p.x < best.at), depth - 1), right = tree(points.filter(p => p.x >= best.at), depth - 1)
  return x => (x < best.at ? left(x) : right(x))
}
/** Many trees, each grown on its own resample with replacement. */
export function forest(points, depth, count, seed = 3) {
  const rand = seeded(seed)
  return Array.from({ length: count }, () => tree(points.map(() => points[Math.floor(rand() * points.length)]), depth))
}
/** Hardness after hardening at a temperature: too cold and too hot are both soft. Odd rows are "new". */
export const FURNACE = (() => { const rand = seeded(21); return Array.from({ length: 80 }, (_, i) => { const x = Math.round(800 + i * 2.53); return { x, y: Math.round((42 + 14 * Math.exp(-(((x - 890) / 42) ** 2)) + normal(rand, 0, 1.8)) * 10) / 10 } }) })()
export const FURNACE_OLD = FURNACE.filter((_, i) => i % 2 === 0), FURNACE_NEW = FURNACE.filter((_, i) => i % 2)

// ── Clusters ────────────────────────────────────────────────────────────────
/** 53 pumps, each with its vibration and its temperature above the room's, both already as z-scores. */
export const PUMPS = (() => {
  const rand = seeded(4), around = (x, y, n) => Array.from({ length: n }, () => ({ x: Math.round((x + normal(rand, 0, 0.3)) * 100) / 100, y: Math.round((y + normal(rand, 0, 0.3)) * 100) / 100 }))
  return [...around(-0.9, -0.7, 25), ...around(1.1, -0.4, 16), ...around(0.1, 1.5, 12)]
})()
const away = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
export const nearest = (p, centres) => centres.reduce((best, c, i) => (away(p, c) < away(p, centres[best]) ? i : best), 0)
export const startCentres = (points, k, seed) => shuffled(points.length, seed).slice(0, k).map(i => ({ x: points[i].x, y: points[i].y }))
export const groupsOf = (points, centres) => points.map(p => nearest(p, centres))
export const moveCentres = (points, centres, group) => centres.map((c, i) => { const mine = points.filter((_, j) => group[j] === i); return mine.length ? { x: mean(mine.map(p => p.x)), y: mean(mine.map(p => p.y)) } : c })
export const withinSquares = (points, centres, group) => points.reduce((s, p, i) => s + away(p, centres[group[i]]), 0)
/** Assign and move until nothing changes. */
export function settle(points, centres) {
  for (let i = 0; i < 100; i++) { const next = moveCentres(points, centres, groupsOf(points, centres)); if (next.every((c, j) => away(c, centres[j]) < 1e-12)) break; centres = next }
  return { centres, within: withinSquares(points, centres, groupsOf(points, centres)) }
}
/** The best of many starts, as scikit-learn's n_init does. */
export const bestWithin = (points, k) => Math.min(...Array.from({ length: 40 }, (_, s) => settle(points, startCentres(points, k, s + 1)).within))
