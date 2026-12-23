import { describe, expect, it } from 'vitest'
import { distribution, fitKind, fitYbyX } from './analyze.js'
import { dataset } from './datasets.js'
import * as W from './model.js'
import { tool } from '../statistics-lab/bench/tools.js'

const caps = () => W.workspace(dataset('caps').make(), 'caps')

describe('row states', () => {
  it('selects, toggles, matches, excludes and includes', () => {
    let ws = caps()
    ws = W.select(ws, [3, 1])
    expect(ws.selected).toEqual([1, 3])
    ws = W.select(ws, [3, 5], 'toggle')
    expect(ws.selected).toEqual([1, 5])
    ws = W.selectMatching(ws, 'machine', 0)
    expect(ws.selected).toHaveLength(48)
    ws = W.excludeSelected(ws)
    expect(W.liveRows(ws)).toHaveLength(96)
    expect(W.liveTable(ws).rows.every(r => r[1] !== 'M1')).toBe(true)
    expect(W.invertSelection(ws).selected).toHaveLength(96)
    expect(W.includeAll(ws).excluded).toEqual([])
  })
  it('keeps row states when a cell changes, and clears them for a new table', () => {
    let ws = W.excludeSelected(W.select(caps(), [0]))
    ws = W.setCell(ws, 0, 'weight_g', 9)
    expect(ws.excluded).toEqual([0])
    expect(W.replaceTable(ws, dataset('coffee').make()).excluded).toEqual([])
  })
})

describe('Distribution', () => {
  it('describes a continuous column and keeps every row in a bin', () => {
    const ws = caps()
    const d = distribution(ws.table, W.liveRows(ws), 'weight_g')
    expect(d.kind).toBe('continuous')
    expect(d.n).toBe(144)
    expect(d.bins.rows.flat().sort((a, b) => a - b)).toEqual(W.liveRows(ws))
    expect(d.ci[0]).toBeLessThan(d.mean)
    expect(d.explain.join(' ')).toMatch(/confidence interval for the mean/)
  })
  it('counts the levels of a category column with their rows', () => {
    const ws = caps()
    const d = distribution(ws.table, W.liveRows(ws), 'machine')
    expect(d.kind).toBe('nominal')
    expect(d.levels.map(l => l.count)).toEqual([48, 48, 48])
    expect(d.levels.flatMap(l => l.rows)).toHaveLength(144)
  })
  it('leaves excluded rows out', () => {
    let ws = W.excludeSelected(W.selectMatching(caps(), 'machine', 0))
    expect(distribution(ws.table, W.liveRows(ws), 'weight_g').n).toBe(96)
  })
})

describe('Fit Y by X', () => {
  const ws = caps()
  const rows = W.liveRows(ws)
  it('chooses the analysis from the two columns, as JMP does', () => {
    expect(fitKind(ws.table, 'weight_g', 'melt_temp_c')).toBe('bivariate')
    expect(fitKind(ws.table, 'weight_g', 'machine')).toBe('oneway')
    expect(fitKind(ws.table, 'weight_g', 'cavity', true)).toBe('oneway')
    expect(fitKind(ws.table, 'defect', 'shift')).toBe('contingency')
    expect(fitKind(ws.table, 'defect', 'melt_temp_c')).toBe('logistic')
  })
  it('finds what the caps data set was built to show', () => {
    const byTemp = fitYbyX(ws.table, rows, 'weight_g', 'melt_temp_c')
    expect(byTemp.fit.slope).toBeGreaterThan(0.005)
    expect(byTemp.fit.p).toBeLessThan(0.05)
    const byMachine = fitYbyX(ws.table, rows, 'weight_g', 'machine')
    expect(byMachine.anova.p).toBeLessThan(0.001)
    expect(byMachine.tukey.pairs.filter(p => p.reject).map(p => `${p.group1}-${p.group2}`).sort()).toEqual(['M1-M3', 'M2-M3'])
    const byShift = fitYbyX(ws.table, rows, 'weight_g', 'shift')
    expect(byShift.test.title).toMatch(/Welch/)
    const defects = fitYbyX(ws.table, rows, 'defect', 'shift')
    expect(defects.cells.flat().flat()).toHaveLength(144)
    expect(defects.chi.p).toBeLessThan(0.05)
  })
  it('agrees with the Data Bench numbers it is built on', () => {
    // Bivariate slope against the closed form b = Sxy / Sxx.
    const b = fitYbyX(ws.table, rows, 'weight_g', 'melt_temp_c')
    const xs = b.pts.map(p => p.x), ys = b.pts.map(p => p.y)
    const mx = xs.reduce((a, v) => a + v) / xs.length, my = ys.reduce((a, v) => a + v) / ys.length
    const sxy = xs.reduce((a, v, i) => a + (v - mx) * (ys[i] - my), 0), sxx = xs.reduce((a, v) => a + (v - mx) ** 2, 0)
    expect(b.fit.slope).toBeCloseTo(sxy / sxx, 10)
  })
})

describe('first choices', () => {
  it('picks measured columns, not ids or codes', () => {
    const caps = dataset('caps').make()
    expect(W.defaultsFor(caps, 'distribution').col).toBe('melt_temp_c')
    expect(W.toolStart(caps, tool('anova')).col).toBe('melt_temp_c')
    expect(W.toolStart(caps, tool('summary')).cols).toEqual(['melt_temp_c', 'hold_pressure_bar', 'weight_g'])
  })
})
