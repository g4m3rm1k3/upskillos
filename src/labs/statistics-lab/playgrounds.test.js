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
})
