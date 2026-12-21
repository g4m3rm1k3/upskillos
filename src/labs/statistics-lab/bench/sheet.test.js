// The spreadsheet formulas the bench shows, calculated by the Spreadsheet Lab's own engine on the same
// table pasted at A1: every live formula calculates without an error, and the main ones give the
// bench's numbers.
import { describe, expect, it } from 'vitest'
import { Workbook } from '../../spreadsheet-lab/engine/workbook.js'
import { isError } from '../../spreadsheet-lab/engine/values.js'
import { DATASETS, dataset } from './datasets.js'
import { isLiveFormula, sheetRows } from './handoff.js'
import { TOOLS, runTool, tool } from './tools.js'

/** The table at A1 of a workbook; then `calc(formula)` puts it in a free cell and returns its value. */
function sheetOf(table) {
  const wb = new Workbook(), id = wb.sheets[0].id
  wb.setCells(sheetRows(table).flatMap((r, i) => r.map((v, c) => ({ sheetId: id, row: i, col: c, input: v }))))
  let row = 0
  const free = table.columns.length + 2
  return f => { wb.setCells([{ sheetId: id, row, col: free, input: f }]); return wb.getValue(id, row++, free) }
}

describe('isLiveFormula', () => {
  it('tells formulas that calculate from ones with names to fill in', () => {
    expect(isLiveFormula('=AVERAGE(B2:B33)')).toBe(true)
    expect(isLiveFormula('=T.TEST(FILTER(C2:C33, B2:B33="city"), FILTER(C2:C33, B2:B33="cargo"), 2, 3)')).toBe(true)
    expect(isLiveFormula('=T.DIST.2T(ABS(t), 31)')).toBe(false)
    expect(isLiveFormula('=(p̂ - 0.5)/SQRT(0.5*(1 - 0.5)/n)')).toBe(false)
    expect(isLiveFormula('=MIN(B2:B9)  =MAX(B2:B9)')).toBe(false)
  })
})

describe.each(DATASETS.filter(d => d.id !== 'empty').map(d => [d.id, d]))('%s: every live formula calculates', (_, d) => {
  it('with no error values', () => {
    const table = d.make(), calc = sheetOf(table)
    for (const t of TOOLS.filter(x => x.excel)) {
      for (const source of t.sources ?? ['data']) {
        const o = { ...t.defaults(table), source }
        if (runTool(t, table, o).error) continue
        for (const [label, f] of t.excel(table, o).filter(([, f]) => isLiveFormula(f))) {
          const v = calc(f)
          expect(isError(v), `${t.id} · ${label}: ${f} gave ${v?.code ?? v}`).toBe(false)
        }
      }
    }
  })
})

describe('the formulas give the bench\'s numbers', () => {
  const live = (t, table, o) => Object.fromEntries(t.excel(table, o).filter(([, f]) => isLiveFormula(f)))
  it('summary statistics', () => {
    const table = dataset('ebikes').make(), calc = sheetOf(table), t = tool('summary'), o = { cols: ['range_km'], by: '' }
    const s = runTool(t, table, o).rows[0].stats, f = live(t, table, o)
    expect(calc(f.mean)).toBeCloseTo(s.mean, 10)
    expect(calc(f['sample standard deviation'])).toBeCloseTo(s.std, 10)
    expect(calc(f['sample variance'])).toBeCloseTo(s.var, 10)
    expect(calc(f['first quartile'])).toBeCloseTo(s.q1, 10)
    expect(calc(f['third quartile'])).toBeCloseTo(s.q3, 10)
    expect(calc(f.skew)).toBeCloseTo(s.skew, 10)
    expect(calc(f['standard error'])).toBeCloseTo(s.se, 10)
  })
  it('z-score and percentile', () => {
    const table = dataset('ebikes').make(), calc = sheetOf(table), t = tool('position'), o = { col: 'price_usd', x: 2500, p: 90 }
    const r = runTool(t, table, o), f = live(t, table, o)
    expect(calc(f['z-score'])).toBeCloseTo(r.z, 10)
    expect(calc(f['percentile rank'])).toBeCloseTo(r.rank, 10)
    expect(calc(f['90th percentile'])).toBeCloseTo(r.atP, 10)
  })
  it('one mean: the t interval\'s margin', () => {
    const table = dataset('ebikes').make(), calc = sheetOf(table), t = tool('one-mean'), o = { ...t.defaults(table), col: 'range_km', mu0: 45 }
    const r = runTool(t, table, o)
    expect(calc(live(t, table, o)['margin of error'])).toBeCloseTo(r.ci[1] - r.estimate, 8)
  })
  it("two means (Welch and pooled) and paired: T.TEST's p", () => {
    const bikes = dataset('ebikes').make(), calc = sheetOf(bikes), t = tool('two-means')
    for (const pooled of [false, true]) {
      const o = { ...t.defaults(bikes), col: 'range_km', by: 'type', g1: 'city', g2: 'mountain', pooled }
      expect(calc(live(t, bikes, o)['two-sided p'])).toBeCloseTo(runTool(t, bikes, o).p, 8)
    }
    const sleep = dataset('sleep').make(), calc2 = sheetOf(sleep), tp = tool('paired'), op = tp.defaults(sleep)
    expect(calc2(live(tp, sleep, op)['two-sided p'])).toBeCloseTo(runTool(tp, sleep, op).p, 8)
  })
  it('correlation, regression and a distribution', () => {
    const coffee = dataset('coffee').make(), calc = sheetOf(coffee)
    const tc = tool('correlation'), oc = { ...tc.defaults(coffee), x: 'temp_c', y: 'cups_sold' }
    expect(calc(live(tc, coffee, oc).r)).toBeCloseTo(runTool(tc, coffee, oc).estimate, 10)
    const tr = tool('regression'), or = { ...tr.defaults(coffee), y: 'cups_sold', xs: ['temp_c'] }
    expect(calc(live(tr, coffee, or)['R²'])).toBeCloseTo(runTool(tr, coffee, or).r2, 10)
    const td = tool('distribution'), od = { ...td.defaults(), params: { mu: 100, sigma: 15 }, a: 120 }
    expect(calc(live(td, coffee, od)['P(X ≤ 120)'])).toBeCloseTo(runTool(td, coffee, od).p, 10)
  })
  it('sample size', () => {
    const t = tool('size'), calc = sheetOf(dataset('empty').make())
    for (const o of [{ ...t.defaults(), target: 'proportion' }, { ...t.defaults(), target: 'mean', E: 2, sigma: 10 }]) {
      expect(calc(live(t, dataset('empty').make(), o).n)).toBe(runTool(t, null, o).n)
    }
  })
})
