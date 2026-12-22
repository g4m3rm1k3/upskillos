// The engine against an independent calculation (reference.py: NumPy, SciPy, statsmodels) and
// the published constant tables. A failure here means a figure would differ from Minitab's.
import { describe, expect, it } from 'vitest'
import ref from './reference.json'
import { A2, A3, B3, B4, D3, D4, andersonDarling, c4, capability, chartKindFor, chartPoints, d2, limitsFrom, tests } from './spc.js'

const close = (a, b, digits = 6) => expect(a).toBeCloseTo(b, digits)

describe('control chart constants', () => {
  it('match the published tables (ASTM, Montgomery Appendix VI)', () => {
    expect(d2(2)).toBeCloseTo(1.128, 3)
    expect(d2(5)).toBeCloseTo(2.326, 3)
    expect(A2(5)).toBeCloseTo(0.577, 3)
    expect(D3(5)).toBe(0)
    expect(D4(5)).toBeCloseTo(2.114, 3)
    expect(D4(2)).toBeCloseTo(3.267, 3)
    expect(D3(7)).toBeCloseTo(0.076, 3)
    expect(c4(5)).toBeCloseTo(0.9400, 4)
    expect(A3(5)).toBeCloseTo(1.427, 3)
    expect(B3(10)).toBeCloseTo(0.284, 3)
    expect(B4(10)).toBeCloseTo(1.716, 3)
  })
  it('choose the chart by subgroup size', () => {
    expect([1, 2, 5, 9, 10].map(chartKindFor)).toEqual(['imr', 'xbarr', 'xbarr', 'xbarr', 'xbars'])
  })
})

describe('against the reference calculation', () => {
  for (const c of ref.cases) {
    describe(c.name, () => {
      it('has the same control limits', () => {
        const L = limitsFrom(c.kind, c.subgroups)
        close(L.centre, c.limits.centre, 9)
        close(L.sigma, c.limits.sigma, 9)
        if (c.kind === 'imr') close(L.spreadBar, c.limits.spreadBar, 9)
      })
      it('has the same capability', () => {
        const r = capability(c.subgroups, { lsl: c.lsl, usl: c.usl })
        const x = c.capability
        close(r.mean, x.mean, 9)
        close(r.sigmaWithin, x.sigmaWithin, 9)
        close(r.sigmaOverall, x.sigmaOverall, 9)
        const pairs = [['cp', x.within.p], ['cpu', x.within.upper], ['cpl', x.within.lower], ['cpk', x.within.k], ['pp', x.overall.p], ['ppu', x.overall.upper], ['ppl', x.overall.lower], ['ppk', x.overall.k]]
        for (const [k, v] of pairs) {
          if (v == null) expect(r[k], k).toBeNull()
          else close(r[k], v, 7)
        }
        close(r.cpkInterval[0], x.within.interval[0], 7)
        close(r.cpkInterval[1], x.within.interval[1], 7)
        close(r.ppkInterval[0], x.overall.interval[0], 7)
        expect(r.ppmWithin.total).toBeCloseTo(x.within.ppm, 3)
        expect(r.ppmOverall.total).toBeCloseTo(x.overall.ppm, 3)
      })
      it('has the same normality test', () => {
        const ad = andersonDarling(c.subgroups.flat())
        close(ad.a2, c.capability.ad2, 6)
        close(ad.p, c.capability.adp, 6)
      })
    })
  }
})

describe('the eight tests', () => {
  it('flag the same points as the reference', () => {
    const pts = ref.nelson.z.map(value => ({ value, centre: 0, sigma: 1 }))
    const got = tests(pts, [1, 2, 3, 4, 5, 6, 7, 8]).map(s => [s.at, s.rule]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const want = [...ref.nelson.flags].sort((a, b) => a[0] - b[0] || a[1] - b[1])
    expect(got).toEqual(want)
  })
  it('flag a drift on the individuals chart before any reading leaves tolerance', () => {
    const c = ref.cases[0]
    const base = c.subgroups.slice(0, 20)
    const L = limitsFrom('imr', base)
    const pts = chartPoints('imr', c.subgroups, L)
    const signals = tests(pts, [1, 2, 5, 6])
    const firstSignal = Math.min(...signals.map(s => pts[s.at].index))
    const firstOut = c.subgroups.findIndex(s => s[0] > c.usl || s[0] < c.lsl)
    expect(firstSignal).toBeLessThan(firstOut === -1 ? Infinity : firstOut)
  })
})

describe('capability rules', () => {
  const c = ref.cases[1]
  it('withholds Cp and Cpk when the chart shows signals (RULE-01)', () => {
    const r = capability(c.subgroups, { lsl: c.lsl, usl: c.usl, stable: false })
    expect(r.cp).toBeNull()
    expect(r.cpk).toBeNull()
    expect(r.ppk).toBeGreaterThan(0)
  })
  it('marks too little data preliminary (RULE-06)', () => {
    expect(capability(c.subgroups.slice(0, 12), { lsl: c.lsl, usl: c.usl }).preliminary).toBe(true)
    expect(capability(c.subgroups, { lsl: c.lsl, usl: c.usl }).preliminary).toBe(false)
    expect(capability(ref.cases[0].subgroups.slice(0, 60), { lsl: 9.99, usl: 10.01 }).preliminary).toBe(true)
  })
  it('reports one-sided capability with one index', () => {
    const r = capability(ref.cases[2].subgroups, { usl: 1.6 })
    expect(r.cp).toBeNull()
    expect(r.cpl).toBeNull()
    expect(r.cpk).toBe(r.cpu)
  })
})
