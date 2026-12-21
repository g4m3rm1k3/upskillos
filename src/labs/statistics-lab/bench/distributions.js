// The probability distributions of an introductory statistics course, each with the same shape:
// density (or mass), cumulative probability, quantile, mean and standard deviation, and the range
// worth drawing. The numerics are the Spreadsheet Lab's (standard, referenced algorithms); this file
// only puts them in one interface. bench.test.js checks every one against scipy.stats.
import {
  betai, chisqCdf, fCdf, gammaln, gammap, invert, lnChoose, normCdf, normInv, normPdf, tCdf, tPdf,
} from '../../spreadsheet-lab/engine/functions/distributions.js'

export { normCdf, normInv, tCdf }

const tInv = (p, df) => invert(x => tCdf(x, df), p, -1e3, 1e3)
const chisqPdf = (x, k) => (x <= 0 ? 0 : Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.LN2 - gammaln(k / 2)))
const fPdf = (x, a, b) => (x <= 0 ? 0 : Math.exp(0.5 * (a * Math.log(a * x) + b * Math.log(b) - (a + b) * Math.log(a * x + b)) - Math.log(x) - (gammaln(a / 2) + gammaln(b / 2) - gammaln((a + b) / 2))))

/** The smallest whole k with cdf(k) >= p: scipy's ppf for a discrete distribution. */
function discreteInv(cdf, p, hi) {
  for (let k = 0; k <= hi; k++) if (cdf(k) >= p - 1e-12) return k
  return hi
}

export const DISTRIBUTIONS = {
  normal: {
    label: 'Normal', params: [{ key: 'mu', label: 'mean μ', value: 0 }, { key: 'sigma', label: 'standard deviation σ', value: 1, min: 1e-9 }],
    make: ({ mu, sigma }) => ({
      pdf: x => normPdf((x - mu) / sigma) / sigma, cdf: x => normCdf((x - mu) / sigma), inv: p => mu + sigma * normInv(p),
      mean: mu, sd: sigma, lo: mu - 4 * sigma, hi: mu + 4 * sigma,
    }),
    scipy: ({ mu, sigma }) => `stats.norm(loc=${mu}, scale=${sigma})`,
  },
  t: {
    label: "Student's t", params: [{ key: 'df', label: 'degrees of freedom', value: 10, min: 1e-9 }],
    make: ({ df }) => {
      const edge = Math.min(12, Math.max(4, tInv(0.997, df)))
      return {
        pdf: x => tPdf(x, df), cdf: x => tCdf(x, df), inv: p => tInv(p, df),
        mean: df > 1 ? 0 : NaN, sd: df > 2 ? Math.sqrt(df / (df - 2)) : NaN, lo: -edge, hi: edge,
      }
    },
    scipy: ({ df }) => `stats.t(df=${df})`,
  },
  chi2: {
    label: 'Chi-square', params: [{ key: 'k', label: 'degrees of freedom', value: 4, min: 1e-9 }],
    make: ({ k }) => {
      const cdf = x => (x <= 0 ? 0 : chisqCdf(x, k))
      return { pdf: x => chisqPdf(x, k), cdf, inv: p => invert(cdf, p, 0, 1e4), mean: k, sd: Math.sqrt(2 * k), lo: 0, hi: Math.max(8, invert(cdf, 0.998, 0, 1e4)) }
    },
    scipy: ({ k }) => `stats.chi2(df=${k})`,
  },
  f: {
    label: 'F', params: [{ key: 'd1', label: 'numerator df', value: 3, min: 1e-9 }, { key: 'd2', label: 'denominator df', value: 20, min: 1e-9 }],
    make: ({ d1, d2 }) => {
      const cdf = x => fCdf(x, d1, d2)
      return {
        pdf: x => fPdf(x, d1, d2), cdf, inv: p => invert(cdf, p, 0, 1e5),
        mean: d2 > 2 ? d2 / (d2 - 2) : NaN,
        sd: d2 > 4 ? Math.sqrt((2 * d2 * d2 * (d1 + d2 - 2)) / (d1 * (d2 - 2) ** 2 * (d2 - 4))) : NaN,
        lo: 0, hi: Math.max(4, invert(cdf, 0.995, 0, 1e5)),
      }
    },
    scipy: ({ d1, d2 }) => `stats.f(dfn=${d1}, dfd=${d2})`,
  },
  binomial: {
    label: 'Binomial', discrete: true,
    params: [{ key: 'n', label: 'trials n', value: 20, min: 1, step: 1 }, { key: 'p', label: 'success chance p', value: 0.3, min: 0, max: 1 }],
    make: ({ n, p }) => {
      n = Math.round(n)
      const pmf = k => (k < 0 || k > n || k !== Math.round(k) ? 0 : p === 0 ? +(k === 0) : p === 1 ? +(k === n) : Math.exp(lnChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p)))
      const cdf = x => { const k = Math.floor(x + 1e-9); if (k < 0) return 0; if (k >= n) return 1; return 1 - betai(k + 1, n - k, p) }
      return { pdf: pmf, cdf, inv: q => discreteInv(cdf, q, n), mean: n * p, sd: Math.sqrt(n * p * (1 - p)), lo: 0, hi: n }
    },
    scipy: ({ n, p }) => `stats.binom(n=${Math.round(n)}, p=${p})`,
  },
  poisson: {
    label: 'Poisson', discrete: true, params: [{ key: 'lambda', label: 'mean rate λ', value: 4, min: 1e-9 }],
    make: ({ lambda }) => {
      const pmf = k => (k < 0 || k !== Math.round(k) ? 0 : Math.exp(k * Math.log(lambda) - lambda - gammaln(k + 1)))
      const cdf = x => { const k = Math.floor(x + 1e-9); return k < 0 ? 0 : 1 - gammap(k + 1, lambda) }
      const hi = Math.ceil(lambda + 6 * Math.sqrt(lambda) + 5)
      return { pdf: pmf, cdf, inv: q => discreteInv(cdf, q, hi * 4), mean: lambda, sd: Math.sqrt(lambda), lo: 0, hi }
    },
    scipy: ({ lambda }) => `stats.poisson(mu=${lambda})`,
  },
  uniform: {
    label: 'Uniform', params: [{ key: 'a', label: 'from a', value: 0 }, { key: 'b', label: 'to b', value: 1 }],
    make: ({ a, b }) => ({
      pdf: x => (x >= a && x <= b ? 1 / (b - a) : 0), cdf: x => Math.min(1, Math.max(0, (x - a) / (b - a))), inv: p => a + p * (b - a),
      mean: (a + b) / 2, sd: (b - a) / Math.sqrt(12), lo: a - (b - a) * 0.15, hi: b + (b - a) * 0.15,
    }),
    scipy: ({ a, b }) => `stats.uniform(loc=${a}, scale=${b - a})`,
  },
}

/** A distribution with its parameters filled in, or null when they are out of range. */
export function distribution(name, params) {
  const def = DISTRIBUTIONS[name]
  for (const p of def.params) {
    const v = params[p.key]
    if (!Number.isFinite(v) || (p.min !== undefined && v < p.min) || (p.max !== undefined && v > p.max)) return null
  }
  if (name === 'uniform' && !(params.b > params.a)) return null
  return { name, ...def, ...def.make(params) }
}

/**
 * P(region) for a distribution. For a discrete one the inequalities are as written: "below 3" is
 * P(X <= 3), "above 3" is P(X >= 3), so a student's "at least" and "at most" both mean what they say.
 */
export function probability(d, region, a, b) {
  const below = x => d.cdf(x)
  const above = x => (d.discrete ? 1 - d.cdf(x - 1) : 1 - d.cdf(x))
  const between = (x, y) => (d.discrete ? d.cdf(y) - d.cdf(x - 1) : d.cdf(y) - d.cdf(x))
  if (region === 'below') return below(a)
  if (region === 'above') return above(a)
  if (region === 'between') return between(Math.min(a, b), Math.max(a, b))
  return 1 - between(Math.min(a, b), Math.max(a, b))
}

// ── Studentized range (Tukey's HSD) ──────────────────────────────────────────────────────────
// A port of R's ptukey (Copenhaver and Holland, 1988): Gauss–Legendre quadrature of Hartley's form.
const XLEG = [0.981560634246719250690549090149, 0.904117256370474856678465866119, 0.769902674194304687036893833213, 0.587317954286617447296702418941, 0.367831498998180193752691536644, 0.125233408511468915472441369464]
const ALEG = [0.047175336386511827194615961485, 0.106939325995318430960254718194, 0.160078328543346226334652529543, 0.203167426723065921749064455810, 0.233492536538354808760849898925, 0.249147045813402785000562436043]

function wprob(w, rr, cc) {
  const nleg = 12, ihalf = 6, C1 = -30, C2 = -50, C3 = 60, bb = 8, wlar = 3
  const qsqz = w * 0.5
  if (qsqz >= bb) return 1
  let prW = 2 * normCdf(qsqz) - 1
  prW = prW >= Math.exp(C2 / cc) ? prW ** cc : 0
  const wincr = w > wlar ? 2 : 3
  let blb = qsqz
  const binc = (bb - qsqz) / wincr
  let bub = blb + binc, einsum = 0
  const cc1 = cc - 1
  for (let wi = 1; wi <= wincr; wi++) {
    let elsum = 0
    const a = 0.5 * (bub + blb), b = 0.5 * (bub - blb)
    for (let jj = 1; jj <= nleg; jj++) {
      let j, xx
      if (ihalf < jj) { j = nleg - jj + 1; xx = XLEG[j - 1] } else { j = jj; xx = -XLEG[j - 1] }
      const ac = a + b * xx, qexpo = ac * ac
      if (qexpo > C3) break
      let rinsum = normCdf(ac) - normCdf(ac - w)
      if (rinsum >= Math.exp(C1 / cc1)) elsum += ALEG[j - 1] * Math.exp(-0.5 * qexpo) * rinsum ** cc1
    }
    einsum += elsum * ((2 * b * cc) / Math.sqrt(2 * Math.PI))
    blb = bub; bub += binc
  }
  prW += einsum
  if (prW <= Math.exp(C1 / rr)) return 0
  prW = prW ** rr
  return prW >= 1 ? 1 : prW
}

const XLEGQ = [0.989400934991649932596154173450, 0.944575023073232576077988415535, 0.865631202387831743880467897712, 0.755404408355003033895101194847, 0.617876244402643748446671764049, 0.458016777657227386342419442984, 0.281603550779258913230460501460, 0.950125098376374401853193354250e-1]
const ALEGQ = [0.271524594117540948517805724560e-1, 0.622535239386478928628438369944e-1, 0.951585116824927848099251076022e-1, 0.124628971255533872052476282192, 0.149595988816576732081501730547, 0.169156519395002538189312079030, 0.182603415044923588866763667969, 0.189450610455068496285396723208]

/** P(Q <= q) for the studentized range of k means with df error degrees of freedom. */
export function ptukey(q, k, df) {
  if (q <= 0) return 0
  if (!Number.isFinite(q)) return 1
  if (df > 25000) return wprob(q, 1, k)
  const nlegq = 16, ihalfq = 8
  let f2lf = df * 0.5 * Math.log(df) - df * Math.LN2 - gammaln(df * 0.5)
  const f21 = df * 0.5 - 1, ff4 = df * 0.25
  const ulen = df <= 100 ? 1 : df <= 800 ? 0.5 : df <= 5000 ? 0.25 : 0.125
  f2lf += Math.log(ulen)
  let ans = 0
  for (let i = 1; i <= 50; i++) {
    let otsum = 0
    const twa1 = (2 * i - 1) * ulen
    for (let jj = 1; jj <= nlegq; jj++) {
      let j, t1
      if (ihalfq < jj) { j = jj - ihalfq - 1; t1 = f2lf + f21 * Math.log(twa1 + XLEGQ[j] * ulen) - (XLEGQ[j] * ulen + twa1) * ff4 }
      else { j = jj - 1; t1 = f2lf + f21 * Math.log(twa1 - XLEGQ[j] * ulen) + (XLEGQ[j] * ulen - twa1) * ff4 }
      if (t1 >= -30) {
        const qsqz = ihalfq < jj ? q * Math.sqrt((XLEGQ[j] * ulen + twa1) * 0.5) : q * Math.sqrt((-(XLEGQ[j] * ulen) + twa1) * 0.5)
        otsum += wprob(qsqz, 1, k) * ALEGQ[j] * Math.exp(t1)
      }
    }
    if (i * ulen >= 1 && otsum <= 1e-14) break
    ans += otsum
  }
  return Math.min(1, ans)
}

export const qtukey = (p, k, df) => invert(q => ptukey(q, k, df), p, 0, 200)
export { tInv }
