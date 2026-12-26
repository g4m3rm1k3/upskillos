// Python is the truth: every number the Data Bench shows must be what scipy and statsmodels print.
import { beforeAll, describe, expect, it } from 'vitest'
import { startPython } from '../../python-steps/exerciseRunner.js'
import { DISTRIBUTIONS, distribution, probability, ptukey, qtukey } from './distributions.js'
import {
  anova, chiSquareGOF, chiSquareIndependence, correlationTest, oneProportion, oneSampleT, oneSampleZ,
  pairedT, regression, sizeForMean, sizeForProportion, tukeyHSD, twoProportion, twoSampleT,
} from './inference.js'
import { kruskalWallis, mannWhitney, shapiroWilk, signedRank, signTest } from './ranks.js'
import { logistic, twoWayAnova } from './models.js'

let py
beforeAll(async () => {
  py = await startPython()
  await py.loadPackage(['numpy', 'pandas', 'scipy', 'statsmodels', 'patsy'])
}, 300000)

const run = async code => JSON.parse((await py.runPythonAsync(`import json, numpy as np\nfrom scipy import stats\n${code}`)).replace(/-?Infinity|\bNaN\b/g, 'null'))
const close = (a, b, digits = 7) => {
  if (b === null) return expect(Number.isFinite(a)).toBe(false) // an open end of a one-sided interval
  expect(a).toBeCloseTo(b, digits)
}
// json.dumps turns inf into Infinity, which JSON.parse refuses: pass bounds through this.
const PYFIX = `def fin(v):\n    v = float(v)\n    return None if not np.isfinite(v) else v\n`

const A = [12.1, 14.3, 9.8, 11.5, 13.2, 10.9, 15.4, 12.8, 11.1, 13.9]
const B = [10.2, 11.8, 9.1, 10.5, 12.4, 9.7, 11.9, 10.8, 13.5, 8.9, 10.1, 9.4]
const C = [14.8, 16.1, 13.2, 15.5, 17.0, 14.1, 15.9]
const ALTS = ['two-sided', 'less', 'greater']

describe('distributions match scipy.stats', () => {
  const cases = [
    ['normal', { mu: 50, sigma: 8 }, [38, 50, 61.5]],
    ['t', { df: 7 }, [-2.4, 0.3, 1.9]],
    ['t', { df: 1 }, [-3, 0.5]],
    ['chi2', { k: 5 }, [1.2, 4.4, 11.07]],
    ['f', { d1: 3, d2: 18 }, [0.5, 1.4, 3.16]],
    ['binomial', { n: 20, p: 0.3 }, [0, 4, 6, 11]],
    ['poisson', { lambda: 4.5 }, [0, 3, 7]],
    ['uniform', { a: 2, b: 10 }, [3, 7.5]],
  ]
  it.each(cases)('%s %j', async (name, params, xs) => {
    const d = distribution(name, params)
    const frozen = DISTRIBUTIONS[name].scipy(params)
    const pdf = d.discrete ? 'pmf' : 'pdf'
    const out = await run(`d = ${frozen}
json.dumps({'pdf': [float(d.${pdf}(x)) for x in ${JSON.stringify(xs)}], 'cdf': [float(d.cdf(x)) for x in ${JSON.stringify(xs)}],
  'ppf': [float(d.ppf(q)) for q in [0.025, 0.5, 0.9]], 'mean': float(d.mean()), 'sd': float(d.std())})`)
    xs.forEach((x, i) => { close(d.pdf(x), out.pdf[i], 9); close(d.cdf(x), out.cdf[i], 9) })
    ;[0.025, 0.5, 0.9].forEach((q, i) => close(d.inv(q), out.ppf[i], 6))
    if (Number.isFinite(out.mean)) close(d.mean, out.mean, 9)
    if (Number.isFinite(out.sd)) close(d.sd, out.sd, 9)
  })
  it('discrete regions mean "at most" and "at least"', async () => {
    const d = distribution('binomial', { n: 20, p: 0.3 })
    const out = await run(`d = stats.binom(20, 0.3)
json.dumps([float(d.cdf(4)), float(d.sf(3)), float(d.cdf(8) - d.cdf(2)), float(1 - (d.cdf(8) - d.cdf(2)))])`)
    close(probability(d, 'below', 4), out[0], 10)
    close(probability(d, 'above', 4), out[1], 10)
    close(probability(d, 'between', 3, 8), out[2], 10)
    close(probability(d, 'outside', 3, 8), out[3], 10)
  })
  it('refuses parameters out of range', () => {
    expect(distribution('normal', { mu: 0, sigma: -1 })).toBeNull()
    expect(distribution('binomial', { n: 10, p: 1.5 })).toBeNull()
    expect(distribution('uniform', { a: 3, b: 1 })).toBeNull()
  })
  it('studentized range matches scipy', async () => {
    const cases = [[3.5, 3, 20], [2.1, 4, 12], [4.8, 5, 40], [3.0, 2, 200]]
    const out = await run(`json.dumps([float(stats.studentized_range.cdf(q, k, df)) for q, k, df in ${JSON.stringify(cases)}] + [float(stats.studentized_range.ppf(0.95, 3, 26))])`)
    cases.forEach(([q, k, df], i) => close(ptukey(q, k, df), out[i], 6))
    close(qtukey(0.95, 3, 26), out[4], 5)
  })
})

describe('tests match scipy and statsmodels', () => {
  it.each(ALTS)('one-sample t, %s', async alt => {
    const r = oneSampleT(A, 12, alt, 0.9)
    const out = await run(`${PYFIX}r = stats.ttest_1samp(${JSON.stringify(A)}, 12, alternative='${alt}')
ci = r.confidence_interval(0.9)
json.dumps([float(r.statistic), float(r.pvalue), fin(ci.low), fin(ci.high)])`)
    close(r.stat, out[0]); close(r.p, out[1]); close(r.ci[0], out[2]); close(r.ci[1], out[3])
  })
  it.each([[false, 'two-sided'], [true, 'two-sided'], [false, 'greater'], [true, 'less']])('two-sample t, equal_var=%s, %s', async (eq, alt) => {
    const r = twoSampleT(A, B, { equalVar: eq, alt })
    const out = await run(`${PYFIX}r = stats.ttest_ind(${JSON.stringify(A)}, ${JSON.stringify(B)}, equal_var=${eq ? 'True' : 'False'}, alternative='${alt}')
ci = r.confidence_interval(0.95)
json.dumps([float(r.statistic), float(r.pvalue), float(r.df), fin(ci.low), fin(ci.high)])`)
    close(r.stat, out[0]); close(r.p, out[1]); close(r.df, out[2], 6); close(r.ci[0], out[3]); close(r.ci[1], out[4])
  })
  it.each(ALTS)('paired t, %s', async alt => {
    const before = A, after = A.map((x, i) => x - 0.4 + ((i * 7) % 5) * 0.3)
    const r = pairedT(before, after, alt)
    const out = await run(`${PYFIX}r = stats.ttest_rel(${JSON.stringify(before)}, ${JSON.stringify(after)}, alternative='${alt}')
ci = r.confidence_interval(0.95)
json.dumps([float(r.statistic), float(r.pvalue), fin(ci.low), fin(ci.high)])`)
    close(r.stat, out[0]); close(r.p, out[1]); close(r.ci[0], out[2]); close(r.ci[1], out[3])
  })
  it.each(ALTS)('one-sample z, %s', async alt => {
    const r = oneSampleZ(103.2, 15, 40, 100, alt)
    const out = await run(`from statsmodels.stats.weightstats import _zstat_generic
z, p = _zstat_generic(103.2, 100, 15 / np.sqrt(40), '${alt === 'two-sided' ? 'two-sided' : alt === 'less' ? 'smaller' : 'larger'}', 0)
json.dumps([float(z), float(p)])`)
    close(r.stat, out[0]); close(r.p, out[1])
  })
  it.each(ALTS)('one proportion, %s', async alt => {
    const r = oneProportion(58, 100, 0.5, alt)
    const out = await run(`from statsmodels.stats.proportion import proportions_ztest, proportion_confint
z, p = proportions_ztest(58, 100, 0.5, alternative='${alt === 'two-sided' ? 'two-sided' : alt === 'less' ? 'smaller' : 'larger'}', prop_var=0.5)
lo, hi = proportion_confint(58, 100, alpha=0.05, method='normal')
json.dumps([float(z), float(p), float(lo), float(hi)])`)
    close(r.stat, out[0]); close(r.p, out[1])
    if (alt === 'two-sided') { close(r.ci[0], out[2]); close(r.ci[1], out[3]) }
  })
  it.each(ALTS)('two proportions, %s', async alt => {
    const r = twoProportion(45, 120, 30, 110, alt)
    const out = await run(`from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep
z, p = proportions_ztest([45, 30], [120, 110], alternative='${alt === 'two-sided' ? 'two-sided' : alt === 'less' ? 'smaller' : 'larger'}')
lo, hi = confint_proportions_2indep(45, 120, 30, 110, method='wald')
json.dumps([float(z), float(p), float(lo), float(hi)])`)
    close(r.stat, out[0]); close(r.p, out[1])
    if (alt === 'two-sided') { close(r.ci[0], out[2]); close(r.ci[1], out[3]) }
  })
  it.each(ALTS)('correlation, %s', async alt => {
    const ys = A.map((x, i) => 2 * x + Math.sin(i * 3) * 4)
    const r = correlationTest(A, ys, alt)
    const out = await run(`${PYFIX}r = stats.pearsonr(${JSON.stringify(A)}, ${JSON.stringify(ys)}, alternative='${alt}')
ci = r.confidence_interval(0.95)
json.dumps([float(r.statistic), float(r.pvalue), fin(ci.low), fin(ci.high)])`)
    close(r.estimate, out[0]); close(r.p, out[1])
    close(r.ci[0], out[2] ?? -1); close(r.ci[1], out[3] ?? 1)
  })
  it('chi-square goodness of fit, proportions or counts', async () => {
    const obs = [48, 35, 15, 22], props = [0.4, 0.3, 0.1, 0.2]
    const r = chiSquareGOF(obs, props)
    const out = await run(`r = stats.chisquare(${JSON.stringify(obs)}, f_exp=np.array(${JSON.stringify(props)}) * ${obs.reduce((a, b) => a + b)})
json.dumps([float(r.statistic), float(r.pvalue)])`)
    close(r.stat, out[0]); close(r.p, out[1])
    close(chiSquareGOF(obs, [1, 1, 1, 1]).stat, (await run(`json.dumps(float(stats.chisquare(${JSON.stringify(obs)}).statistic))`)))
  })
  it('chi-square independence', async () => {
    const table = [[30, 20, 10], [15, 25, 30]]
    const r = chiSquareIndependence(table)
    const out = await run(`r = stats.chi2_contingency(${JSON.stringify(table)}, correction=False)
json.dumps([float(r.statistic), float(r.pvalue), int(r.dof), r.expected_freq.tolist()])`)
    close(r.stat, out[0]); close(r.p, out[1]); expect(r.df).toBe(out[2])
    r.expected.flat().forEach((e, i) => close(e, out[3].flat()[i]))
  })
  it('one-way ANOVA', async () => {
    const r = anova([{ name: 'A', values: A }, { name: 'B', values: B }, { name: 'C', values: C }])
    const out = await run(`r = stats.f_oneway(${JSON.stringify(A)}, ${JSON.stringify(B)}, ${JSON.stringify(C)})
json.dumps([float(r.statistic), float(r.pvalue)])`)
    close(r.stat, out[0]); close(r.p, out[1])
  })
  it("Tukey's HSD (unequal sizes)", async () => {
    const r = tukeyHSD([{ name: 'city', values: B }, { name: 'cargo', values: C }, { name: 'mountain', values: A }])
    const out = await run(`from statsmodels.stats.multicomp import pairwise_tukeyhsd
vals = ${JSON.stringify([...B, ...C, ...A])}
labels = ['city'] * ${B.length} + ['cargo'] * ${C.length} + ['mountain'] * ${A.length}
t = pairwise_tukeyhsd(vals, labels, alpha=0.05)
d = t.summary().data[1:]
json.dumps([[str(row[0]), str(row[1]), float(row[2]), float(row[3]), float(row[4]), float(row[5]), bool(row[6])] for row in d])`)
    expect(r.pairs.map(p => [p.group1, p.group2])).toEqual(out.map(o => [o[0], o[1]]))
    r.pairs.forEach((p, i) => {
      close(p.diff, out[i][2], 3); close(p.lower, out[i][4], 3); close(p.upper, out[i][5], 3)
      expect(Math.abs(p.p - out[i][3])).toBeLessThan(0.002)
      expect(p.reject).toBe(out[i][6])
    })
  })
  it('simple and multiple regression, with intervals', async () => {
    const x1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], x2 = [5, 3, 6, 2, 7, 4, 8, 3, 9, 5, 6, 10]
    const y = x1.map((x, i) => 3 + 1.8 * x - 0.6 * x2[i] + Math.cos(i * 2.3) * 1.5)
    for (const [xs, names] of [[[x1], ['x1']], [[x1, x2], ['x1', 'x2']]]) {
      const r = regression(y, xs, names)
      const pr = r.predict(xs.map(c => c[0] + 2.5))
      const out = await run(`import statsmodels.api as sm
X = sm.add_constant(np.column_stack(${JSON.stringify(xs)}))
m = sm.OLS(${JSON.stringify(y)}, X).fit()
x0 = np.array([[1.0] + [${xs.map(c => c[0] + 2.5).join(', ')}]])
f = m.get_prediction(x0).summary_frame(alpha=0.05).iloc[0]
ci = m.conf_int(0.05)
json.dumps({'b': m.params.tolist(), 'se': m.bse.tolist(), 'p': m.pvalues.tolist(), 'lo': ci[:, 0].tolist(), 'hi': ci[:, 1].tolist(),
  'r2': m.rsquared, 'adj': m.rsquared_adj, 'F': m.fvalue, 'pF': m.f_pvalue,
  'fit': f['mean'], 'm': [f['mean_ci_lower'], f['mean_ci_upper']], 'o': [f['obs_ci_lower'], f['obs_ci_upper']]})`)
      r.coefficients.forEach((c, j) => { close(c.coef, out.b[j]); close(c.se, out.se[j]); close(c.p, out.p[j]); close(c.lower, out.lo[j]); close(c.upper, out.hi[j]) })
      close(r.r2, out.r2); close(r.adjR2, out.adj); close(r.F, out.F, 5); close(r.pF, out.pF)
      close(pr.fit, out.fit); close(pr.mean[0], out.m[0]); close(pr.mean[1], out.m[1]); close(pr.obs[0], out.o[0]); close(pr.obs[1], out.o[1])
    }
    expect(regression([1, 2, 3, 4], [[1, 2, 3, 4], [2, 4, 6, 8]], ['a', 'b'])).toBeNull()
  })
  it('sample sizes', () => {
    expect(sizeForMean(2, 10, 0.95)).toBe(97)
    expect(sizeForProportion(0.03, 0.5, 0.95)).toBe(1068)
  })
})

describe('tests on ranks match scipy', () => {
  const TIED = [3, 5, 5, -2, 7, 0, 4, -2, 6, 8, 1, 9, -4, 2, 5, 3]
  it('Shapiro–Wilk, from 3 values up', async () => {
    const sets = [[1, 2, 4], [1, 2, 4, 9], [3, 1, 4, 1.5, 9], A, B, [...A, ...B, ...C], [...A, ...B, 60], Array.from({ length: 60 }, (_, i) => Math.exp(i / 20))]
    const out = await run(`json.dumps([[float(v) for v in stats.shapiro(x)] for x in ${JSON.stringify(sets)}])`)
    sets.forEach((x, i) => { const r = shapiroWilk(x); close(r.stat, out[i][0], 6); close(r.p, out[i][1], 5) })
  })
  it('sign test and signed ranks, with and without ties', async () => {
    const plain = [4, -1, 6, 3, 9, -2, 7, 5]
    for (const alt of ALTS) {
      const out = await run(`d = np.array(${JSON.stringify(plain)}); t = np.array(${JSON.stringify(TIED)}, dtype=float)
a = stats.wilcoxon(d, alternative='${alt}'); b = stats.wilcoxon(t[t != 0], alternative='${alt}', method='approx', correction=True)
json.dumps([float(a.statistic), float(a.pvalue), float(b.statistic), float(b.pvalue), float(stats.binomtest(6, 8, alternative='${alt}').pvalue)])`)
      const a = signedRank(plain, alt), b = signedRank(TIED, alt)
      close(a.stat, out[0]); close(a.p, out[1]); close(b.stat, out[2]); close(b.p, out[3]); close(signTest(plain, alt).p, out[4])
    }
  })
  it('Mann–Whitney: exact, tied and large', async () => {
    const long = Array.from({ length: 20 }, (_, i) => i * 1.37 + 3)
    for (const [x, y] of [[[11, 13, 14, 17], [15, 18, 20, 21, 23]], [A, C], [A, long], [[1, 2, 2, 3], [2, 3, 4, 4, 5]]]) for (const alt of ALTS) {
      const r = mannWhitney(x, y, alt)
      const out = await run(`r = stats.mannwhitneyu(${JSON.stringify(x)}, ${JSON.stringify(y)}, alternative='${alt}')\njson.dumps([float(r.statistic), float(r.pvalue)])`)
      close(r.stat, out[0]); close(r.p, out[1])
    }
  })
  it('Kruskal–Wallis, with and without ties', async () => {
    for (const g of [[A, B, C], [[1, 2, 2], [2, 3, 3, 9], [4, 4, 5]]]) {
      const r = kruskalWallis(g.map((values, i) => ({ name: String(i), values })))
      const out = await run(`r = stats.kruskal(*${JSON.stringify(g)})\njson.dumps([float(r.statistic), float(r.pvalue)])`)
      close(r.stat, out[0]); close(r.p, out[1])
    }
  })
})

describe('two-way ANOVA and logistic regression match statsmodels', () => {
  it('two-way ANOVA, balanced and not', async () => {
    const full = [['a', 'x', 14.1], ['a', 'x', 15], ['a', 'y', 18.2], ['a', 'y', 17.5], ['a', 'z', 21.9], ['a', 'z', 22.6], ['b', 'x', 17.8], ['b', 'x', 18.5], ['b', 'y', 20.2], ['b', 'y', 19.6], ['b', 'z', 16], ['b', 'z', 15.1]]
    for (const rows of [full, [...full, ['a', 'x', 13.2], ['b', 'z', 17.7], ['a', 'y', 19.9]]]) {
      const out = await run(`import pandas as pd, statsmodels.api as sm
from statsmodels.formula.api import ols
d = pd.DataFrame(${JSON.stringify(rows)}, columns=['a', 'b', 'v'])
t = sm.stats.anova_lm(ols('v ~ C(a) * C(b)', data=d).fit(), typ=2)
json.dumps([[float(v) for v in t[c]] for c in ['sum_sq', 'df', 'F', 'PR(>F)']])`)
      const r = twoWayAnova(rows)
      ;[0, 1, 2, 3].forEach(i => { close(r.table[i].ss, out[0][i], 6); expect(r.table[i].df).toBe(out[1][i]); if (i < 3) { close(r.table[i].F, out[2][i], 5); close(r.table[i].p, out[3][i]) } })
    }
    expect(twoWayAnova(full.slice(0, 10))).toBeNull()
  })
  it('logistic regression, one and two predictors, and perfect separation', async () => {
    const x = [150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 205, 210, 215, 220, 225], y = [0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1], w = x.map((_, i) => Math.sin(i * 2) * 3)
    for (const xs of [[x], [x, w]]) {
      const out = await run(`import statsmodels.api as sm
m = sm.Logit(${JSON.stringify(y)}, sm.add_constant(np.column_stack(${JSON.stringify(xs)}))).fit(disp=0)
json.dumps([m.params.tolist(), m.bse.tolist(), m.pvalues.tolist(), np.exp(m.conf_int()[:, 1]).tolist(), [m.llf, m.llr_pvalue, m.prsquared]])`)
      const r = logistic(y, xs, xs.map((_, i) => `x${i}`))
      r.coefficients.forEach((c, i) => { close(c.coef, out[0][i], 5); close(c.se, out[1][i], 5); close(c.p, out[2][i], 5); expect(c.high / out[3][i]).toBeCloseTo(1, 4) })
      close(r.ll, out[4][0], 5); close(r.pModel, out[4][1], 6); close(r.pseudoR2, out[4][2], 6)
    }
    expect(logistic([0, 0, 0, 1, 1], [[1, 2, 3, 4, 5]], ['x'])).toBeNull()
  })
})
