// Every "predict, then break it" task can be solved with the playground's own controls and data.
// Each test builds the state the playground would report after the moves a learner can make, and runs
// the task's goal on it.
import { describe, expect, it } from 'vitest'
import { LESSONS } from './curriculum.js'
import { column } from './data.js'
import { boxStats, correlation, histogram, mean, median, quantile, seeded, skew, std, variance } from './stats.js'
import { CITY_RANGES } from './playgrounds/describe.jsx'
import { draw, peaks } from './playgrounds/shape.jsx'
import { POP_MEAN, SALES, TYPE_COUNTS, sampleOnce } from './playgrounds/relate.jsx'
import { padded } from './chart.jsx'
import { coverage, fillerTest, oneTest, power, sampling } from './playgrounds/inference.jsx'
import { E, normalScores, pairedData, pairedVsIndependent, twoMeans, twoProps } from './playgrounds/twogroups.jsx'
import { BEST_ADJ, FIT_Y, bandData, bands, fitByEye, multiModel, residualModel } from './playgrounds/regression.jsx'
import { CHI_START, anovaModel, chiModel, familyRisk, tukeyModel } from './playgrounds/anova.jsx'
import { REPAIRS, SAVED, START_A, START_B, bootInterval, drawFrom, qqModel, rankModel, sampleOf, signedModel } from './playgrounds/assumptions.jsx'
import { holdoutModel } from './playgrounds/learning.jsx'
import { crossModel, verdictModel } from './playgrounds/judging.jsx'
import { clusterModel, forestModel } from './playgrounds/groups.jsx'
import { PUMPS, settle, startCentres } from './learnMaths.js'
import { CHIPPED, logisticModel, twoWayModel } from './playgrounds/models.jsx'

const goal = (lessonId, taskId) => LESSONS.find(l => l.id === lessonId).tasks.find(t => t.id === taskId).goal
const spreadState = values => ({ values, n: values.length, range: Math.max(...values) - Math.min(...values), iqr: quantile(values, 0.75) - quantile(values, 0.25), var0: variance(values, 0), var1: variance(values, 1) })

describe('break-it tasks are solvable', () => {
  it('center: one dot dragged right, and bikes added near 0', () => {
    const moved = CITY_RANGES.map((v, i) => (i === 9 ? 150 : v))
    expect(goal('stat-center', 'center-pull')({ mean: mean(moved), median: median(moved) }), JSON.stringify([CITY_RANGES, mean(moved), median(moved)])).toBe(true)
    const added = [...CITY_RANGES, 0, 0, 0, 0, 0]   // five broken bikes: the median is robust
    expect(goal('stat-center', 'center-zeros')({ n: added.length, median: median(added) }), JSON.stringify([added.length, median(added)])).toBe(true)
  })
  it('spread: stretch the range, two values, no spread', () => {
    expect(goal('stat-spread', 'spread-robust')(spreadState([40, 44, 47, 50, 90]))).toBe(true)
    expect(goal('stat-spread', 'spread-ddof')(spreadState([40, 44]))).toBe(true)
    expect(goal('stat-spread', 'spread-zero')(spreadState([47, 47, 47]))).toBe(true)
  })
  it('box: an outlier and a lopsided box', () => {
    const start = column('range_km').slice(0, 16)
    expect(boxStats(start).outliers).toEqual([])
    expect(goal('stat-boxplot', 'box-outlier')(boxStats(start.map((v, i) => (i === 0 ? 120 : v))))).toBe(true)
    expect(goal('stat-boxplot', 'box-skew')(boxStats([40, 40.5, 41, 41, 41.5, 42, 42, 42.5, 43, 60, 70, 80, 90, 100, 110, 120]))).toBe(true)
  })
  it('histogram: three humps at some bin count, and a shift that changes them', () => {
    const r = column('range_km')
    const bins = Array.from({ length: 30 }, (_, i) => i + 1)
    expect(bins.some(b => goal('stat-histograms', 'hist-humps')({ column: 'range_km', peaks: peaks(histogram(r, b).counts) }))).toBe(true)
    const lo = Math.min(...r), hi = Math.max(...r)
    const changes = bins.some(b => Array.from({ length: 19 }, (_, i) => (i + 1) * 0.05).some(shift => {
      const start = lo - shift * (hi - lo) / b
      return goal('stat-histograms', 'hist-edge')({ shift, peaks: peaks(histogram(r, b, start).counts), peaksUnshifted: peaks(histogram(r, b).counts) })
    }))
    expect(changes).toBe(true)
  })
  it('shape: the tail slider reaches both goals', () => {
    const right = draw('one hump', 1), left = draw('one hump', -1)
    expect(goal('stat-shape', 'shape-right')({ kind: 'one hump', mean: mean(right), median: median(right) })).toBe(true)
    expect(goal('stat-shape', 'shape-left')({ skew: skew(left) })).toBe(true)
    expect(Math.abs(skew(draw('one hump', 0)))).toBeLessThan(0.5)
  })
  it('scatter: battery explains range, and one point inside the plot can break r', () => {
    const xs = column('battery_wh'), ys = column('range_km')
    expect(goal('stat-scatter', 'scatter-strong')({ x: 'battery_wh', y: 'range_km', r: correlation(xs, ys) })).toBe(true)
    const [, xHi] = padded(xs, 0.35), [yLo] = padded(ys, 0.35)
    const best = Math.min(...xs.map((_, i) => correlation(xs.map((v, j) => (j === i ? xHi : v)), ys.map((v, j) => (j === i ? yLo : v)))))
    expect(goal('stat-scatter', 'scatter-one')({ x: 'battery_wh', y: 'range_km', moved: 1, r: best })).toBe(true)
  })
  it('charts: the axis can start high enough', () => {
    const floor = Math.min(...TYPE_COUNTS) - 1
    expect(goal('stat-charts', 'charts-truncate')({ kind: 'bar', apparent: (TYPE_COUNTS[1] - floor) / (TYPE_COUNTS[0] - floor) })).toBe(true)
    expect(Math.min(...SALES) - 1).toBeGreaterThanOrEqual(60)
  })
  it('sampling: the online poll is biased at n = 300; random sampling is not', () => {
    const rand = seeded(1)
    const online = Array.from({ length: 20 }, () => mean(sampleOnce('online', 300, rand)))
    expect(goal('stat-sampling', 'sampling-bias')({ method: 'online', n: 300, draws: 20, bias: Math.abs(mean(online) - POP_MEAN) })).toBe(true)
    const random = Array.from({ length: 20 }, () => mean(sampleOnce('random', 300, rand)))
    expect(Math.abs(mean(random) - POP_MEAN)).toBeLessThan(3)
    expect(std(Array.from({ length: 20 }, () => mean(sampleOnce('random', 10, rand))))).toBeGreaterThan(2 * std(random))
  })

  it('sampling distribution: n = 1 copies the population, n = 16 quarters σ, medians spread more', () => {
    expect(goal('stat-sampling-dist', 'clt-skewed-one')({ from: 'skewed', stat: 'mean', n: 1 })).toBe(true)
    const r = sampling({ from: 'skewed', stat: 'mean', n: 30, seed: 1 })
    expect(goal('stat-sampling-dist', 'clt-skewed-bell')({ from: 'skewed', stat: 'mean', n: 30 })).toBe(true)
    expect(Math.abs(r.se - r.theorySe) / r.theorySe).toBeLessThan(0.1)
    expect(goal('stat-sampling-dist', 'clt-quarter')({ n: 16 })).toBe(true)
    const med = sampling({ from: 'normal', stat: 'median', n: 30, seed: 1 })
    expect(goal('stat-sampling-dist', 'clt-median')({ from: 'normal', stat: 'median', n: 30 })).toBe(true)
    expect(med.se).toBeGreaterThan(1.1 * med.theorySe)
  })
  it('coverage: a seed with more than 5 misses, 99%, and a narrow enough width within the slider', () => {
    const seeds = Array.from({ length: 40 }, (_, i) => i + 3)
    expect(seeds.some(seed => { const r = coverage({ n: 15, conf: 0.95, seed }); return goal('stat-confidence', 'ci-count')({ conf: 0.95, hits: r.hits }) })).toBe(true)
    expect(goal('stat-confidence', 'ci-99')({ conf: 0.99 })).toBe(true)
    expect(goal('stat-confidence', 'ci-narrow')({ conf: 0.95, width: coverage({ n: 200, conf: 0.95, seed: 3 }).width })).toBe(true)
  })
  it('p-values: the lesson numbers, the edge of rejection and a big enough n', () => {
    expect(fillerTest(498.2, 16, 'less', 0.05).p).toBeCloseTo(0.0359, 4)
    const two = fillerTest(498.2, 16, 'two-sided', 0.05)
    expect(two.p).toBeCloseTo(0.0719, 4)
    expect(goal('stat-hypothesis', 'p-two-sided')({ xbar: 498.2, n: 16, alt: 'two-sided' })).toBe(true)
    const xs = Array.from({ length: 121 }, (_, i) => +(494 + i * 0.1).toFixed(1))   // the slider's values
    expect(xs.some(xbar => goal('stat-hypothesis', 'p-edge')({ alt: 'two-sided', n: 16, alpha: 0.05, p: fillerTest(xbar, 16, 'two-sided', 0.05).p }))).toBe(true)
    const n = Array.from({ length: 200 }, (_, i) => i + 1).find(k => fillerTest(499, k, 'two-sided', 0.05).reject)
    expect(n).toBe(62)
    expect(goal('stat-hypothesis', 'p-big-n')({ xbar: 499, alt: 'two-sided', alpha: 0.05, reject: true })).toBe(true)
  })
  it('power: 80% at n = 99, α trades against β, and power = α when nothing is wrong', () => {
    const n = Array.from({ length: 200 }, (_, i) => i + 1).find(k => power({ n: k, mu1: 499, alpha: 0.05 }).power >= 0.8)
    expect(n).toBe(99)
    expect(goal('stat-errors', 'power-80')({ mu1: 499, alpha: 0.05, power: power({ n, mu1: 499, alpha: 0.05 }).power })).toBe(true)
    expect(power({ n: 16, mu1: 498, alpha: 0.05 }).beta).toBeCloseTo(0.361, 3)
    expect(power({ n: 16, mu1: 498, alpha: 0.01 }).beta).toBeCloseTo(0.628, 3)
    expect(goal('stat-errors', 'power-alpha')({ n: 16, mu1: 498, alpha: 0.01 })).toBe(true)
    expect(power({ n: 16, mu1: 500, alpha: 0.05 }).power).toBeCloseTo(0.05, 12)
    expect(power({ n: 16, mu1: 497, alpha: 0.05 }).beta).toBeCloseTo(0.0877, 4)
  })
  it('one-sample tests: the lesson numbers, test and interval agree, and the small-sample warning', () => {
    const base = { kind: 'mean', n: 9, xbar: 62, s: 2.739, mu0: 60, conf: 0.95 }
    const greater = oneTest({ ...base, alt: 'greater' })
    expect(greater.p).toBeCloseTo(0.0299, 3)
    expect(goal('stat-one-sample', 'one-greater')({ ...base, alt: 'greater' })).toBe(true)
    const two = oneTest({ ...base, alt: 'two-sided' })
    expect(two.p).toBeCloseTo(0.0598, 3)
    expect(two.ci[0] < 60 && 60 < two.ci[1]).toBe(true)
    const moved = oneTest({ ...base, xbar: 63, alt: 'two-sided' })
    expect(goal('stat-one-sample', 'one-ci-agree')({ alt: 'two-sided', conf: 0.95, p: moved.p, ci: moved.ci, target: 60 })).toBe(true)
    const small = oneTest({ kind: 'proportion', x: 1, n: 100, p0: 0.02, alt: 'greater', conf: 0.95 })
    expect(goal('stat-one-sample', 'one-small')({ kind: 'proportion', warnings: small.warnings.length })).toBe(true)
    expect(oneTest({ kind: 'proportion', x: 236, n: 250, p0: 0.9, alt: 'greater', conf: 0.95 }).p).toBeCloseTo(0.0102, 4)
  })

  it('two means: n = 32 each, s = 2 at n = 10, and pooled rejecting where Welch\'s does not', () => {
    const at = o => twoMeans({ diff: 2, s1: 4, s2: 4, n1: 10, n2: 10, equalVar: false, ...o })
    const n = Array.from({ length: 59 }, (_, i) => i + 2).find(k => at({ n1: k, n2: k }).r.p < 0.05)
    expect(n).toBe(32)
    expect(goal('stat-two-means', 'two-n')({ diff: 2, s1: 4, s2: 4, reject: true })).toBe(true)
    expect(at({ s1: 2, s2: 2 }).r.p).toBeCloseTo(0.0382, 4)
    expect(goal('stat-two-means', 'two-spread')({ n1: 10, n2: 10, diff: 2, reject: at({ s1: 2, s2: 2 }).r.p < 0.05 })).toBe(true)
    const sup = twoMeans({ diff: 8, s1: 5, n1: 20, s2: 12, n2: 6, equalVar: true })
    expect(sup.pooled.p).toBeCloseTo(0.0227, 4)
    expect(sup.welch.p).toBeCloseTo(0.1666, 4)
    expect(goal('stat-two-means', 'two-welch')({ pPooled: sup.pooled.p, pWelch: sup.welch.p })).toBe(true)
  })
  it('two means: the dots have exactly the slider\'s mean and sd', () => {
    for (const n of [2, 5, 10, 60]) {
      const z = normalScores(n)
      expect(mean(z)).toBeCloseTo(0, 12)
      expect(std(z)).toBeCloseTo(1, 12)
    }
    expect(mean(E)).toBe(0)
    expect(std(E)).toBeCloseTo(1, 12)
  })
  it('paired: the wrong test loses the effect, identical parts make them agree, noise 2.5 hides it', () => {
    const v = pairedVsIndependent({ effect: 2, spread: 15, noise: 2 })
    expect(v.paired.p).toBeCloseTo(0.0255, 4)
    expect(v.independent.p).toBeGreaterThan(0.7)
    expect(goal('stat-paired', 'paired-ind')({ analysis: 'independent', pPaired: v.paired.p, pInd: v.independent.p })).toBe(true)
    const same = pairedVsIndependent({ effect: 2, spread: 0, noise: 2 })
    expect(same.independent.p).toBeCloseTo(same.paired.p, 12)
    expect(goal('stat-paired', 'paired-alike')({ spread: 0 })).toBe(true)
    const noisy = pairedVsIndependent({ effect: 2, spread: 15, noise: 2.5 })
    expect(noisy.paired.p).toBeCloseTo(0.0581, 4)
    expect(goal('stat-paired', 'paired-noise')({ analysis: 'paired', effect: 2, pPaired: noisy.paired.p })).toBe(true)
    // The data stay on the picture's axes at every slider extreme.
    for (const o of [{ effect: 5, spread: 30, noise: 6 }, { effect: 0, spread: 30, noise: 6 }]) {
      const { before, after } = pairedData(o)
      expect(Math.min(...before, ...after)).toBeGreaterThanOrEqual(40)
      expect(Math.max(...before, ...after)).toBeLessThanOrEqual(160)
      after.forEach((a, i) => expect(a - before[i]).toBeGreaterThanOrEqual(-10))
    }
  })
  it('two proportions: 400 per line rejects, one-sided halves p, and small counts warn', () => {
    const rates = n => twoProps({ x1: 0.06 * n, n1: n, x2: 0.03 * n, n2: n, alt: 'two-sided' })
    expect(rates(300).p).toBeCloseTo(0.0763, 4)
    const n = [100, 200, 300, 400, 500].find(k => rates(k).p < 0.05)
    expect(n).toBe(400)
    expect(goal('stat-two-props', 'props-more')({ x1: 24, n1: 400, x2: 12, n2: 400, alt: 'two-sided', reject: true })).toBe(true)
    expect(twoProps({ x1: 18, n1: 300, x2: 9, n2: 300, alt: 'greater' }).p).toBeCloseTo(0.0382, 4)
    expect(goal('stat-two-props', 'props-side')({ x1: 18, n1: 300, x2: 9, n2: 300, alt: 'greater' })).toBe(true)
    expect(rates(300).warnings).toEqual([])
    const small = twoProps({ x1: 2, n1: 40, x2: 1, n2: 40, alt: 'two-sided' })
    expect(goal('stat-two-props', 'props-small')({ warnings: small.warnings.length })).toBe(true)
  })

  it('fitting by eye: the start is poor, ±5% is reachable, the flat line at ȳ costs SST, one point ruins R²', () => {
    const start = fitByEye({ ya: 48, yb: 28 })
    expect(goal('stat-least-squares', 'ls-close')({ ratio: start.ratio })).toBe(false)
    const b = start.best.coefficients.map(c => c.coef), snap = v => Math.round(v * 2) / 2
    const near = fitByEye({ ya: snap(b[0] + b[1] * 150), yb: snap(b[0] + b[1] * 240) })
    expect(goal('stat-least-squares', 'ls-close')({ ratio: near.ratio })).toBe(true)
    const flat = fitByEye({ ya: 33, yb: 33 })
    expect(flat.flatAtMean).toBe(true)
    expect(flat.sseMine).toBeCloseTo(303, 9)
    expect(flat.best.r2).toBeCloseTo(0.967, 3)
    expect(goal('stat-least-squares', 'ls-mean')({ flatAtMean: flat.flatAtMean })).toBe(true)
    const ruined = fitByEye({ ya: 33, yb: 33, ys: FIT_Y.map((y, i) => (i === 9 ? 56 : y)) })
    expect(goal('stat-least-squares', 'ls-outlier')({ moved: 1, r2: ruined.best.r2 })).toBe(true)
  })
  it('bands: the fitted slope and s are exactly the sliders\' values; noise 2.5 hides the slope; n = 24 makes the ratio 5', () => {
    for (const o of [{ n: 4, slope: 0, noise: 0.5 }, { n: 10, slope: 0.5, noise: 2.5 }, { n: 60, slope: 2, noise: 6 }]) {
      const r = bands({ ...o, x0: 5 }).r
      expect(r.coefficients[1].coef).toBeCloseTo(o.slope, 9)
      expect(r.s).toBeCloseTo(o.noise, 9)
      expect(bandData(o).xs.at(-1)).toBeCloseTo(10, 12)
    }
    expect(bands({ n: 10, slope: 0.5, noise: 2, x0: 5 }).p).toBeLessThan(0.05)
    const hidden = bands({ n: 10, slope: 0.5, noise: 2.5, x0: 5 })
    expect(hidden.p).toBeCloseTo(0.078, 3)
    expect(goal('stat-slope-test', 'band-hide')({ slope: 0.5, n: 10, p: hidden.p })).toBe(true)
    const at = n => bands({ n, slope: 0.5, noise: 1.5, x0: 5 })
    expect(goal('stat-slope-test', 'band-ratio')({ x0: 5, piW: at(23).piW, ciW: at(23).ciW })).toBe(false)
    expect(goal('stat-slope-test', 'band-ratio')({ x0: 5, piW: at(24).piW, ciW: at(24).ciW })).toBe(true)
    expect(goal('stat-slope-test', 'band-out')({ x0: 12 })).toBe(true)
    expect(bands({ n: 10, slope: 0.5, noise: 1.5, x0: 12 }).outside).toBe(true)
  })
  it('residuals: the curve has R² 0.94 and a U, x² fixes it, the far point can turn the slope negative', () => {
    const curve = residualModel({ shape: 'curve', quad: false })
    expect(curve.fit.r2).toBeCloseTo(0.944, 3)
    const e = curve.residuals
    expect(e[0] > 0 && e.at(-1) > 0 && e[5] < 0 && e[6] < 0).toBe(true)
    expect(goal('stat-diagnostics', 'res-curve')({ shape: 'curve', quad: false })).toBe(true)
    expect(residualModel({ shape: 'curve', quad: true }).fit.r2).toBeGreaterThan(0.99)
    expect(goal('stat-diagnostics', 'res-quad')({ shape: 'curve', quad: true })).toBe(true)
    const lev = residualModel({ shape: 'leverage', quad: false })
    expect(lev.slope).toBeGreaterThan(0.9)
    expect(lev.lev.reduce((a, b) => a + b, 0)).toBeCloseTo(2, 12)
    const flipped = residualModel({ shape: 'leverage', quad: false, far: 0 })
    expect(goal('stat-diagnostics', 'res-lever')({ shape: 'leverage', slope: flipped.slope })).toBe(true)
  })
  it('multiple regression: the three tasks\' models, and the best adjusted R²', () => {
    const two = multiModel(['battery_wh', 'motor_w'])
    expect(two.key).toBe('motor_w+battery_wh')
    expect(two.r.r2).toBeCloseTo(0.8873, 4)
    expect(goal('stat-multiple', 'multi-two')({ key: two.key })).toBe(true)
    const all = multiModel(['price_usd', 'weight_kg', 'battery_wh', 'motor_w']), three = multiModel(['motor_w', 'battery_wh', 'weight_kg'])
    expect(all.r.r2).toBeGreaterThan(three.r.r2)
    expect(all.r.adjR2).toBeLessThan(three.r.adjR2)
    expect(three.r.adjR2).toBeCloseTo(BEST_ADJ, 12)
    expect(goal('stat-multiple', 'multi-adj')({ key: all.key })).toBe(true)
    const pb = multiModel(['price_usd', 'battery_wh'])
    expect(multiModel(['price_usd']).coef.price_usd).toBeGreaterThan(0)
    expect(goal('stat-multiple', 'multi-sign')({ key: pb.key, coef: pb.coef })).toBe(true)
  })

  it('ANOVA: equal means give F = 0, 14 parts carry gaps of 1 and 2, and C alone at 3 rejects', () => {
    const at = o => anovaModel({ gapB: 1, gapC: 2, sd: 2, n: 6, ...o }).a
    expect(at({}).stat).toBeCloseTo(1.5, 1)
    expect(at({}).p).toBeGreaterThan(0.05)
    const same = at({ gapB: 0, gapC: 0 })
    expect(goal('stat-anova', 'anova-equal')({ F: same.stat })).toBe(true)
    expect(at({ n: 13 }).p).toBeGreaterThan(0.05)
    const fourteen = at({ n: 14 })
    expect(fourteen.stat).toBeCloseTo(3.5, 1)
    expect(goal('stat-anova', 'anova-n')({ gapB: 1, gapC: 2, sd: 2, reject: fourteen.p < 0.05 })).toBe(true)
    expect(at({ gapB: 0, gapC: 2.5 }).p).toBeGreaterThan(0.05)
    const three = at({ gapB: 0, gapC: 3 })
    expect(three.stat).toBeCloseTo(4.5, 1)
    expect(three.p).toBeCloseTo(0.029, 2)
    expect(goal('stat-anova', 'anova-one')({ gapB: 0, n: 6, sd: 2, reject: three.p < 0.05 })).toBe(true)
  })
  it('Tukey: five groups make a 40% false-alarm risk, one pair alone, and all six pairs', () => {
    expect(familyRisk(5)).toBeCloseTo(0.401, 3)
    expect(familyRisk(4)).toBeLessThan(0.4)
    expect(familyRisk(6)).toBeGreaterThan(0.5)
    expect(familyRisk(7)).toBeCloseTo(0.659, 3)
    expect(goal('stat-tukey', 'tukey-family')({ family: familyRisk(5) })).toBe(true)
    const one = tukeyModel({ gaps: [1, 2, 3], sd: 2, n: 10 })
    expect(goal('stat-tukey', 'tukey-one')({ anovaReject: one.a.p < 0.05, differ: one.differ })).toBe(true)
    const all = tukeyModel({ gaps: [3, 6, 9], sd: 1, n: 6 })
    expect(goal('stat-tukey', 'tukey-all')({ differ: all.differ })).toBe(true)
  })
  it('chi-square: the start rejects, proportional rows give 0, night can be brought in line, and small counts warn', () => {
    const start = chiModel(CHI_START)
    expect(start.stat).toBeCloseTo(8, 9)
    expect(start.p < 0.05 && start.warnings.length === 0).toBe(true)
    const same = chiModel([[88, 9, 3], [88, 9, 3]])
    expect(goal('stat-chi-square', 'chi-zero')({ chi2: same.stat })).toBe(true)
    const night = [[88, 9, 3], [80, 15, 5]], fixed = chiModel(night)
    expect(goal('stat-chi-square', 'chi-night')({ table: night, reject: fixed.p < 0.05 })).toBe(true)
    const small = chiModel([[8, 1, 1], [7, 2, 1]])
    expect(goal('stat-chi-square', 'chi-small')({ warnings: small.warnings.length })).toBe(true)
    expect(chiModel([[0, 0, 0], [1, 2, 3]])).toBeNull()
  })
  it('Q–Q: 8 values hide strong skew, 200 show a gentle one, and logs straighten it', () => {
    const at = o => { const c = { skew: 0.8, n: 30, out: 0, log: false, ...o }; return { ...c, p: qqModel(c).r.p } }
    expect(at({}).p).toBeLessThan(0.05)
    expect(at({ n: 8 }).p).toBeCloseTo(0.17, 1)
    expect(goal('stat-normality', 'normality-small')(at({ n: 8 }))).toBe(true)
    expect(at({ skew: 0.3, n: 20 }).p).toBeCloseTo(0.73, 1)
    expect(at({ skew: 0.3, n: 200 }).p).toBeLessThan(0.0001)
    expect(goal('stat-normality', 'normality-large')(at({ skew: 0.3, n: 200 }))).toBe(true)
    expect(goal('stat-normality', 'normality-log')(at({ skew: 1, log: true }))).toBe(true)
    expect(goal('stat-normality', 'normality-log')(at({ skew: 1 }))).toBe(false)
  })
  it('signed ranks: an outlier stops only the t test, five pairs never reject, and the sums can balance', () => {
    const start = signedModel(SAVED), far = signedModel(SAVED.map(v => (v === 8 ? 40 : v)))
    expect(start.pT < 0.05 && start.pW < 0.05).toBe(true)
    expect(goal('stat-signed-rank', 'signed-outlier')(start)).toBe(false)
    expect(goal('stat-signed-rank', 'signed-outlier')(far)).toBe(true)
    expect(far.minus).toBe(start.minus)
    expect(goal('stat-signed-rank', 'signed-few')(signedModel([1, 2, 3, 4, 5, 6]))).toBe(false)
    expect(goal('stat-signed-rank', 'signed-few')(signedModel([10, 20, 30, 40, 50]))).toBe(true)
    expect(goal('stat-signed-rank', 'signed-balance')(signedModel([3, 5, -8, 2, 6, -1, 4, -7]))).toBe(true)
  })
  it('rank tests: a horror story stops only the t test, a clean sweep, and a good mixture', () => {
    const start = rankModel(START_A, START_B), far = rankModel(START_A, [29, 33, 35, 38, 100])
    expect(start.U).toBe(1)
    expect(goal('stat-rank-tests', 'ranks-tail')(start)).toBe(false)
    expect(goal('stat-rank-tests', 'ranks-tail')(far)).toBe(true)
    expect(far.U).toBe(1)
    expect(goal('stat-rank-tests', 'ranks-separate')(rankModel(START_A, [31, 33, 35, 38, 41]))).toBe(true)
    expect(goal('stat-rank-tests', 'ranks-mix')(rankModel([30, 31, 34, 37, 40], [29, 33, 35, 38, 41]))).toBe(true)
  })
  it('bootstrap: the median is less than half as wide as the mean, and four times the data halves the width', () => {
    const width = (f, copies) => { const rand = seeded(7), data = sampleOf(copies), b = Array.from({ length: 4000 }, () => f(drawFrom(data, rand).map(i => data[i]))), [lo, hi] = bootInterval(b); return hi - lo }
    const wide = width(mean, 1)
    expect(width(median, 1)).toBeLessThan(wide / 2)
    expect(width(mean, 4) / wide).toBeGreaterThan(0.42)
    expect(width(mean, 4) / wide).toBeLessThan(0.58)
    expect(sampleOf(4)).toHaveLength(4 * REPAIRS.length)
    expect(goal('stat-bootstrap', 'bootstrap-n')({ copies: 4, stat: 'mean', count: 1000 })).toBe(true)
  })
  it('two-way ANOVA: parallel lines, a hidden X, and noise that buries it', () => {
    const at = o => twoWayModel({ glue: 1, heat: 1, twist: 1, sd: 2, n: 4, ...o }).state, g = id => goal('stat-two-way', id)
    expect([g('twoway-parallel'), g('twoway-hidden'), g('twoway-noise')].map(f => f(at({})))).toEqual([false, false, false])
    expect(g('twoway-parallel')(at({ glue: 4, heat: 3, twist: 0 }))).toBe(true)
    expect(g('twoway-hidden')(at({ glue: 0, heat: 0, twist: 3 }))).toBe(true)
    expect(at({ twist: 2 }).pAB).toBeLessThan(0.05)
    expect(g('twoway-noise')(at({ twist: 2, sd: 4 }))).toBe(true)
  })
  it('logistic regression: the line leaves 0 to 1, a low cutoff misses nothing, and perfect separation has no fit', () => {
    const at = o => logisticModel({ y: CHIPPED, cutoff: 0.5, ask: 7, showLine: false, ...o }).state, g = id => goal('stat-logistic', id)
    expect([g('logistic-line'), g('logistic-cutoff'), g('logistic-perfect')].map(f => f(at({})))).toEqual([false, false, false])
    expect(g('logistic-line')(at({ showLine: true, ask: 15 }))).toBe(true)
    expect(at({}).missed).toBeGreaterThan(0)
    expect(g('logistic-cutoff')(at({ cutoff: 0.1 }))).toBe(true)
    const split = at({ y: CHIPPED.map((_, i) => +(i >= 5)) })
    expect(split.fits).toBe(false)
    expect(g('logistic-perfect')(split)).toBe(true)
    expect(at({ y: CHIPPED.map(() => 0) }).perfect).toBe(false)
  })
  // Each goal is false when the page opens, and true after moves that the controls allow.
  it('old and new rows: too much bend, the best power, and another deal', () => {
    const at = o => holdoutModel({ degree: 2, split: 2, keep: 16, ...o }).state, g = id => goal('stat-holdout', id)
    expect(['holdout-overfit', 'holdout-sweet', 'holdout-luck'].map(id => g(id)(at({})))).toEqual([false, false, false])
    expect(g('holdout-overfit')(at({ degree: 9 }))).toBe(true)
    expect(g('holdout-sweet')(at({ degree: 3 }))).toBe(true)
    expect([3, 4, 5, 6].some(split => g('holdout-luck')(at({ split })))).toBe(true)
  })
  it('cross-validation: the best power, one at a time, and a leak that makes noise look good', () => {
    const at = o => crossModel({ k: 4, degree: 1, deal: 1, sensors: 5, leak: false, ...o }).state, g = id => goal('stat-crossval', id)
    expect(['crossval-choose', 'crossval-loo', 'crossval-leak'].map(id => g(id)(at({})))).toEqual([false, false, false])
    expect(Array.from({ length: 20 }, (_, i) => at({ deal: i + 1 }).best).filter(b => b === 3)).toHaveLength(19)
    expect(g('crossval-choose')(at({ degree: 3, deal: 3 }))).toBe(true)
    expect(g('crossval-loo')(at({ k: 24 }))).toBe(true)
    expect(g('crossval-leak')(at({ sensors: 500, leak: true }))).toBe(true)
    expect(at({ sensors: 500 }).noise).toBeLessThan(0)
  })
  it('yes or no: right and useless, all caught, and the cheapest cutoff', () => {
    const at = o => verdictModel({ cutoff: 0.5, missCost: 2, checkCost: 1, ...o }).state, g = id => goal('stat-verdict', id)
    expect(['verdict-lazy', 'verdict-all', 'verdict-cost'].map(id => g(id)(at({})))).toEqual([false, false, false])
    expect(at({ cutoff: 1 })).toMatchObject({ hit: 0, accuracy: 0.8 })
    expect(g('verdict-lazy')(at({ cutoff: 1 }))).toBe(true)
    expect(g('verdict-all')(at({ cutoff: 0.2 }))).toBe(true)
    const cheap = Array.from({ length: 21 }, (_, i) => i / 20).filter(cutoff => g('verdict-cost')(at({ cutoff, missCost: 20 })))
    expect(cheap.length).toBeGreaterThan(0)
    expect(Math.max(...cheap)).toBeLessThan(0.5)
  })
  it('trees: the best cut, one tree that knows it all, and a forest that does better on new parts', () => {
    const at = o => forestModel({ mode: 'cut', cut: 850, depth: 2, count: 1, ...o }).state, g = id => goal('stat-forest', id)
    expect(['forest-cut', 'forest-deep', 'forest-average'].map(id => g(id)(at({})))).toEqual([false, false, false])
    expect(Array.from({ length: 191 }, (_, i) => 805 + i).some(cut => g('forest-cut')(at({ cut })))).toBe(true)
    const deep = at({ mode: 'tree', depth: 10 }), many = at({ mode: 'forest', depth: 8, count: 30 })
    expect(g('forest-deep')(deep) && g('forest-average')(many)).toBe(true)
    expect(many.test).toBeLessThan(deep.test)
  })
  it('clusters: the elbow, a bad start, and more groups than there are', () => {
    const at = (k, seed) => clusterModel(settle(PUMPS, startCentres(PUMPS, k, seed))).state, g = id => goal('stat-clusters', id), first = clusterModel({ centres: startCentres(PUMPS, 2, 1) }).state
    expect(['clusters-elbow', 'clusters-stuck', 'clusters-many'].map(id => g(id)(first))).toEqual([false, false, false])
    expect(g('clusters-elbow')(at(3, 1))).toBe(true)
    expect([1, 2, 3, 4, 5, 6].some(seed => g('clusters-stuck')(at(3, seed)))).toBe(true)
    expect([1, 2, 3].some(seed => g('clusters-many')(at(8, seed)))).toBe(true)
  })
})
