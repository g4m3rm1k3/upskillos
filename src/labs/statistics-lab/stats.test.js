// Python is the truth: every statistic a playground shows must be what pandas and NumPy print.
import { beforeAll, describe, expect, it } from 'vitest'
import { startPython } from '../python-steps/exerciseRunner.js'
import { EBIKES, EBIKES_CSV, SETUP, column } from './data.js'
import { boxStats, correlation, fitLine, histogram, mean, median, modes, quantile, skew, std, variance } from './stats.js'

let py
const SAMPLES = { range: column('range_km'), motor: column('motor_w'), odd: [3, 1, 4, 1, 5, 9, 2, 6, 5], skewed: [1, 1, 2, 2, 3, 3, 4, 40] }

beforeAll(async () => {
  py = await startPython()
  await py.loadPackage(['numpy', 'pandas'])
}, 240000)

// What Python computes for a list, as a JavaScript value.
async function pyValue(expr, xs, ys = []) {
  return JSON.parse(await py.runPythonAsync(`import json, numpy as np, pandas as pd
s = pd.Series(${JSON.stringify(xs)}, dtype=float); t = pd.Series(${JSON.stringify(ys)}, dtype=float)
json.dumps(${expr})`))
}

describe('the data set', () => {
  it('has 32 bikes and the columns the lessons use', () => {
    expect(EBIKES).toHaveLength(32)
    expect(Object.keys(EBIKES[0])).toEqual(['model', 'type', 'motor_w', 'battery_wh', 'range_km', 'weight_kg', 'gears', 'price_usd'])
  })
  it('reads in pandas the same, from the file the setup writes', async () => {
    const out = JSON.parse(await py.runPythonAsync(`${SETUP}
import json, pandas as pd
df = pd.read_csv('ebikes.csv')
json.dumps([list(df.shape), list(df.columns), float(df['range_km'].sum())])`))
    expect(out[0]).toEqual([32, 8])
    expect(out[1]).toEqual(Object.keys(EBIKES[0]))
    expect(out[2]).toBeCloseTo(column('range_km').reduce((a, b) => a + b), 9)
    expect(EBIKES_CSV.split('\n')).toHaveLength(33)
  })
})

describe.each(Object.entries(SAMPLES))('%s matches pandas', (name, xs) => {
  it('mean, median, quartiles, mode', async () => {
    const [m, md, q1, q3, q10, mo] = await pyValue('[s.mean(), s.median(), s.quantile(.25), s.quantile(.75), s.quantile(.1), list(s.mode())]', xs)
    expect(mean(xs)).toBeCloseTo(m, 10)
    expect(median(xs)).toBeCloseTo(md, 10)
    expect(quantile(xs, 0.25)).toBeCloseTo(q1, 10)
    expect(quantile(xs, 0.75)).toBeCloseTo(q3, 10)
    expect(quantile(xs, 0.1)).toBeCloseTo(q10, 10)
    expect(modes(xs)).toEqual(mo)
  })
  it('variance and standard deviation, sample (pandas) and population (NumPy)', async () => {
    const [v1, s1, v0, s0] = await pyValue('[s.var(), s.std(), float(np.var(s.values)), float(np.std(s.values))]', xs)
    expect(variance(xs)).toBeCloseTo(v1, 9)
    expect(std(xs)).toBeCloseTo(s1, 9)
    expect(variance(xs, 0)).toBeCloseTo(v0, 9)
    expect(std(xs, 0)).toBeCloseTo(s0, 9)
  })
  it('histogram counts and edges, as numpy.histogram', async () => {
    for (const bins of [4, 10]) {
      const [counts, edges] = await pyValue(`[c.tolist() for c in np.histogram(s.values, bins=${bins})]`, xs)
      const h = histogram(xs, bins)
      expect(h.counts).toEqual(counts)
      h.edges.forEach((e, i) => expect(e).toBeCloseTo(edges[i], 9))
    }
  })
  it('skew, as pandas', async () => {
    expect(skew(xs)).toBeCloseTo(await pyValue('s.skew()', xs), 9)
  })
})

describe('two columns', () => {
  it('correlation and the least-squares line match pandas and NumPy', async () => {
    const xs = column('battery_wh'), ys = column('range_km')
    const [r, slope, intercept] = await pyValue('[s.corr(t), *np.polyfit(s.values, t.values, 1).tolist()]', xs, ys)
    expect(correlation(xs, ys)).toBeCloseTo(r, 10)
    const line = fitLine(xs, ys)
    expect(line.slope).toBeCloseTo(slope, 9)
    expect(line.intercept).toBeCloseTo(intercept, 9)
  })
  it('box plot outliers are the points beyond 1.5 IQR', () => {
    const b = boxStats([1, 2, 3, 4, 5, 6, 7, 8, 30])
    expect([b.q1, b.median, b.q3]).toEqual([3, 5, 7])
    expect(b.outliers).toEqual([30])
    expect(b.whiskerHigh).toBe(8)
  })
})
