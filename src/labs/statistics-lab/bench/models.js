// Two models built on top of regression: two-way ANOVA (statsmodels anova_lm with typ=2) and logistic
// regression (statsmodels Logit). bench.test.js checks both against statsmodels.
import { chisqCdf, fCdf } from '../../spreadsheet-lab/engine/functions/distributions.js'
import { mean, std, sum } from '../stats.js'
import { normCdf, normInv } from './distributions.js'

/** Solves a small square system; null when it has no single answer. `also` gives the inverse too. */
function invert(m) {
  const n = m.length, a = m.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => +(i === j))])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    if (Math.abs(a[p][c]) < 1e-10) return null
    ;[a[c], a[p]] = [a[p], a[c]]
    a[c] = a[c].map(v => v / a[c][c])
    for (let r = 0; r < n; r++) if (r !== c && a[r][c]) { const f = a[r][c]; a[r] = a[r].map((v, j) => v - f * a[c][j]) }
  }
  return a.map(r => r.slice(n))
}
const cross = (X, w) => X[0].map((_, a) => X[0].map((_, b) => sum(X.map((r, i) => w[i] * r[a] * r[b]))))
const times = (m, v) => m.map(r => sum(r.map((x, j) => x * v[j])))

/** The squared error left by a least-squares fit of y on the columns of X. */
function leftOver(X, y) {
  const inv = invert(cross(X, y.map(() => 1)))
  const beta = times(inv, X[0].map((_, j) => sum(X.map((r, i) => r[j] * y[i]))))
  return sum(X.map((r, i) => (y[i] - sum(r.map((v, j) => v * beta[j]))) ** 2))
}

/** Two-way ANOVA with interaction. rows: [level of A, level of B, value]. Null when a cell is empty or there is nothing left to estimate the noise. */
export function twoWayAnova(rows, names = ['A', 'B']) {
  const as = [...new Set(rows.map(r => r[0]))], bs = [...new Set(rows.map(r => r[1]))], y = rows.map(r => r[2]), N = y.length
  const cells = as.map(a => bs.map(b => rows.filter(r => r[0] === a && r[1] === b).map(r => r[2])))
  const dfe = N - as.length * bs.length
  if (as.length < 2 || bs.length < 2 || dfe < 1 || cells.flat().some(c => !c.length)) return null
  const dummy = (levels, i) => r => levels.slice(1).map(l => +(r[i] === l)), dA = dummy(as, 0), dB = dummy(bs, 1)
  const both = leftOver(rows.map(r => [1, ...dA(r), ...dB(r)]), y), onlyA = leftOver(rows.map(r => [1, ...dA(r)]), y), onlyB = leftOver(rows.map(r => [1, ...dB(r)]), y)
  const sse = sum(cells.flat().map(c => sum(c.map(v => (v - mean(c)) ** 2)))), mse = sse / dfe
  const line = (source, ss, df) => { const v = Math.max(0, ss), F = v / df / mse; return { source, ss: v, df, ms: v / df, F, p: mse > 0 ? 1 - fCdf(F, df, dfe) : NaN } }
  return {
    title: 'Two-way ANOVA', as, bs, cells, means: cells.map(r => r.map(mean)), mse, dfe,
    table: [
      line(names[0], onlyB - both, as.length - 1), line(names[1], onlyA - both, bs.length - 1),
      line(`${names[0]} × ${names[1]} (interaction)`, both - sse, (as.length - 1) * (bs.length - 1)),
      { source: 'Within cells (error)', ss: sse, df: dfe, ms: mse }, { source: 'Total', ss: std(y, 0) ** 2 * N, df: N - 1 },
    ],
  }
}

export const chanceAt = z => 1 / (1 + Math.exp(-z))
/** Logistic regression of 0/1 outcomes y on predictors xs (one array each). Null when the fit runs off to infinity. */
export function logistic(y, xs, names, conf = 0.95) {
  // Fitted on standardised predictors, so large units cannot upset the arithmetic, then turned back.
  const mid = xs.map(mean), sd = xs.map(x => std(x)), n = y.length
  if (sd.some(s => !(s > 0)) || new Set(y).size < 2) return null
  const X = y.map((_, i) => [1, ...xs.map((x, j) => (x[i] - mid[j]) / sd[j])])
  let b = X[0].map(() => 0), inv = null, moved = Infinity
  for (let step = 0; step < 40 && moved > 1e-10; step++) {
    const p = X.map(r => chanceAt(sum(r.map((v, j) => v * b[j]))))
    inv = invert(cross(X, p.map(v => v * (1 - v))))
    if (!inv) return null
    const push = times(inv, b.map((_, j) => sum(X.map((r, i) => r[j] * (y[i] - p[i])))))
    b = b.map((v, j) => v + push[j]); moved = Math.max(...push.map(Math.abs))
    if (b.some(v => !Number.isFinite(v) || Math.abs(v) > 60)) return null
  }
  if (moved > 1e-6) return null
  // back to the original units: b = T · (standardised b), and the covariance follows.
  const T = b.map((_, i) => b.map((_, j) => (i === 0 ? (j === 0 ? 1 : -mid[j - 1] / sd[j - 1]) : i === j ? 1 / sd[j - 1] : 0)))
  const beta = times(T, b), z = normInv((1 + conf) / 2)
  const fitted = X.map(r => chanceAt(sum(r.map((v, j) => v * b[j])))), share = mean(y)
  const ll = sum(y.map((v, i) => Math.log(v ? fitted[i] : 1 - fitted[i]))), llNull = n * (share * Math.log(share) + (1 - share) * Math.log(1 - share))
  return {
    title: 'Logistic regression', n, conf, fitted, ll, llNull, lr: 2 * (ll - llNull), pModel: 1 - chisqCdf(2 * (ll - llNull), xs.length), pseudoR2: 1 - ll / llNull,
    coefficients: beta.map((c, i) => {
      const se = Math.sqrt(sum(T[i].map((v, j) => v * sum(T[i].map((w, k) => w * inv[j][k])))))
      return { name: i ? names[i - 1] : 'Intercept', coef: c, se, z: c / se, p: 2 * (1 - normCdf(Math.abs(c / se))), odds: Math.exp(c), low: Math.exp(c - z * se), high: Math.exp(c + z * se) }
    }),
  }
}
