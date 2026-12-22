import { describe, expect, it } from 'vitest'
import { guessMapping, parseBalloonLine, parseBalloonList, parseCsv, recordsFrom, toleranceText } from './engine/parse.js'
import { importRecords } from './importer.js'
import { addItem, emptyStudy, fromFile, holdLimits, samplesOf, setReading, toFile } from './model.js'
import { analyse, explainCapability, explainChart, overview } from './analysis.js'
import { TEMPLATES, fromTemplate, sampleCmmCsv } from './templates.js'

describe('balloon lists', () => {
  const one = t => { const r = parseBalloonLine(t); return [r.balloon, r.name, r.nominal, r.lsl, r.usl] }
  it('reads the ways tolerances are written on drawings', () => {
    expect(one('1  Bore diameter  12.000 ±0.010')).toEqual(['1', 'Bore diameter', 12, 11.99, 12.01])
    expect(one('2\tOverall length\t45.00\t+0.05\t-0.02')).toEqual(['2', 'Overall length', 45, 44.98, 45.05])
    expect(one('3 Length 25.4 +0.05/-0.02 mm')).toEqual(['3', 'Length', 25.4, 25.38, 25.45])
    expect(one('4 Hole Ø6.000 5.988 6.012')).toEqual(['4', 'Hole', 6, 5.988, 6.012])
    expect(one('5 Flatness 0.05 max')).toEqual(['5', 'Flatness', null, null, 0.05])
    expect(one('6 Thread depth 15.0 MIN')).toEqual(['6', 'Thread depth', null, 15, null])
    expect(one('7 Width 5.988 - 6.012')).toEqual(['7', 'Width', 6, 5.988, 6.012])
    expect(one('8 Chamfer 0.5 +/- 0.1')).toEqual(['8', 'Chamfer', 0.5, 0.4, 0.6])
    expect(one('9A Runout ≤ 0.02')).toEqual(['9A', 'Runout', null, null, 0.02])
    expect(one('10 Diameter 12,50 ±0,05')[2]).toBe(12.5)
    expect(parseBalloonLine('1 Bore 12.000 ±0.010').decimals).toBe(3)
    expect(parseBalloonLine('1 Bore 12.000 ±0.010 mm').unit).toBe('mm')
  })
  it('numbers lines without balloons, skips a header and reports what it cannot read', () => {
    const { rows, errors } = parseBalloonList('Balloon\tFeature\tTolerance\nBore 12 ±0.01\n\nLength 40\nWidth 8 ±0.02')
    expect(rows.map(r => [r.balloon, r.name])).toEqual([['1', 'Bore'], ['3', 'Width']])
    expect(errors).toHaveLength(1)
    expect(errors[0].error).toMatch(/no tolerance/i)
  })
  it('reads tolerances back as people write them', () => {
    expect(toleranceText({ nominal: 12, lsl: 11.99, usl: 12.01, decimals: 3 })).toBe('12.000 ±0.010')
    expect(toleranceText({ nominal: 45, lsl: 44.98, usl: 45.05, decimals: 2 })).toBe('45.00 +0.05 / −0.02')
    expect(toleranceText({ usl: 0.05, decimals: 3 })).toBe('≤ 0.050')
  })
})

describe('CSV import', () => {
  it('reads quotes, semicolons and tabs', () => {
    expect(parseCsv('a,b\n"x, y","say ""hi"""\n').rows).toEqual([['x, y', 'say "hi"']])
    expect(parseCsv('a;b\n1,5;2\n').rows).toEqual([['1,5', '2']])
    expect(parseCsv('a\tb\r\n1\t2').rows).toEqual([['1', '2']])
  })
  it('maps a CMM export (long) and builds samples of five', () => {
    const csv = parseCsv(sampleCmmCsv())
    const m = guessMapping(csv.headers, csv.rows)
    expect(m.layout).toBe('long')
    expect(csv.headers[m.roles.balloon]).toBe('Feature')
    expect(csv.headers[m.roles.name]).toBe('Characteristic')
    expect(csv.headers[m.roles.part]).toBe('Serial')
    expect(csv.headers[m.roles.value]).toBe('Actual')
    const { records, bad } = recordsFrom(csv, m)
    expect(bad).toEqual([])
    expect(records).toHaveLength(15)
    const { study, item } = addItem(emptyStudy(), { sampleSize: 5 })
    const out = importRecords(study, item.id, records, { sampleSize: 5 })
    expect(out.created.map(c => [c.balloon, c.name, c.lsl, c.usl])).toEqual([
      ['1', 'Bore diameter', 11.99, 12.01], ['2', 'Overall length', 44.98, 45.05], ['4', 'Slot width', 7.97, 8.03], ['7', 'Chamfer', 0.4, 0.6],
    ])
    const samples = samplesOf(out.study, item.id)
    expect(samples).toHaveLength(3)
    expect(samples[0].values[out.created[0].id]).toHaveLength(5)
    expect(samples[0].by).toBe('CMM-2')
  })
  it('maps a wide file (one row per part, a column per balloon) and matches existing characteristics', () => {
    const csv = parseCsv('Serial,Time,1 Bore,2 Length,Note\nA1,2026-11-02 08:00,12.001,45.02,ok\nA2,2026-11-02 08:05,12.003,45.03,\nA3,2026-11-02 10:00,11.999,x,')
    const m = guessMapping(csv.headers, csv.rows)
    expect(m.layout).toBe('wide')
    expect(m.measures.map(i => csv.headers[i])).toEqual(['1 Bore'])
    m.measures.push(3)
    const { records, bad } = recordsFrom(csv, m)
    expect(bad).toEqual([{ row: 4, column: '2 Length', text: 'x' }])
    expect(records[0].readings).toEqual([{ balloon: '1', name: 'Bore', value: 12.001 }, { balloon: '2', name: 'Length', value: 45.02 }])
    const s = fromTemplate('machined')
    const item = s.items[0]
    const out = importRecords(s, item.id, records, { sampleSize: 1 })
    expect(out.created).toEqual([])
    expect(out.readings).toBe(5)
  })
  it('leaves out characteristics the item does not have, and says which (FR-16)', () => {
    const csv = parseCsv('Serial,Machine,Lot,1 Bore,99 Mystery\nA1,VMC-3,L7,12.001,5\nA2,VMC-3,L7,12.002,6')
    const m = guessMapping(csv.headers, csv.rows)
    const s = fromTemplate('machined')
    const out = importRecords(s, s.items[0].id, recordsFrom(csv, m).records, { sampleSize: 2, addMissing: false })
    expect(out.unknown).toEqual(['99 Mystery'])
    expect(out.created).toEqual([])
    expect(out.readings).toBe(2)
    const last = samplesOf(out.study, s.items[0].id).at(-1)
    expect([last.machine, last.lot]).toEqual(['VMC-3', 'L7'])
  })
})

describe('studies', () => {
  it('logs a correction to a reading already entered', () => {
    const s = fromTemplate('batch')
    const sm = s.samples[0]
    const cid = Object.keys(sm.values)[0]
    const t = setReading(s, sm.id, cid, 0, 999, { by: 'Sam', why: 'Typed in the wrong row' })
    const changed = t.samples.find(x => x.id === sm.id)
    expect(changed.values[cid]).toEqual([999])
    expect(changed.changes).toEqual([expect.objectContaining({ charId: cid, from: sm.values[cid][0], to: 999, by: 'Sam', why: 'Typed in the wrong row' })])
    expect(s.samples[0].values[cid]).not.toEqual([999])
  })
  it('saves to a file and opens it again', () => {
    const s = fromTemplate('service')
    const back = fromFile(toFile(s))
    expect(back.items).toEqual(s.items)
    expect(back.samples).toEqual(s.samples)
    expect(() => fromFile('{"x":1}')).toThrow(/not a Quality Lab study/)
  })
})

describe('the templates teach what they say', () => {
  const find = (s, name) => { const item = s.items[0]; return analyse(s, item, item.characteristics.find(c => c.name === name)) }
  it('every template opens without errors and has a description', () => {
    for (const k of Object.keys(TEMPLATES)) {
      const s = fromTemplate(k)
      expect(TEMPLATES[k].blurb.length).toBeGreaterThan(20)
      for (const a of overview(s)) { explainChart(a); explainCapability(a) }
    }
  })
  it('machined part: the slot drifts and then restarts at the tool change', () => {
    const s = fromTemplate('machined')
    const slot = find(s, 'Slot width')
    expect(slot.kind).toBe('xbarr')
    expect(slot.stages).toHaveLength(2)
    expect(slot.stages[0].signals.length).toBeGreaterThan(0)
    expect(slot.stages[1].label).toBe('After tool change')
    const bore = find(s, 'Bore diameter')
    expect(bore.stages[0].points.filter(p => p.excluded)).toHaveLength(1)
    expect(bore.stable).toBe(true)
    expect(bore.capability.cpk).toBeGreaterThan(1.33)
    expect(bore.status).toBe('ok')
    const length = find(s, 'Overall length')
    expect(length.capability.cp - length.capability.cpk).toBeGreaterThan(0.2) // off centre
    expect(find(s, 'Hole position').capability.cp).toBeNull() // one-sided
  })
  it('batch process: the pH shift after the new supplier fails test 2 and needs action', () => {
    const s = fromTemplate('batch')
    const ph = find(s, 'pH')
    expect(ph.kind).toBe('imr')
    expect(ph.last.signals.some(x => x.rule === 2)).toBe(true)
    expect(ph.capability.cpk).toBeNull()
    expect(ph.status).toBe('act')
    expect(overview(s)[0].char.name).toBe('pH')
  })
  it('service times: skewed data fails the normality test', () => {
    const s = fromTemplate('service')
    const reply = find(s, 'Time to first reply')
    expect(reply.capability.normality.p).toBeLessThan(0.05)
    expect(explainCapability(reply).join(' ')).toMatch(/do not look normal/)
  })
  it('held limits judge new points by the old ones', () => {
    let s = fromTemplate('batch')
    const item = s.items[0]
    const ph = item.characteristics.find(c => c.name === 'pH')
    const a = analyse(s, item, ph)
    const held = { kind: 'imr', centre: 5.48, sigma: 0.06, spreadBar: 0.0677, count: 24 }
    s = holdLimits(s, item.id, ph.id, ph.stages[0].id, held)
    const b = analyse(s, item, s.items[0].characteristics.find(c => c.name === 'pH'))
    expect(b.last.limits).toEqual(held)
    // Judged by the old limits, the shifted batches are now far enough out to fail test 1.
    expect(a.last.signals.some(x => x.rule === 1)).toBe(false)
    expect(b.last.signals.some(x => x.rule === 1 && x.at >= 24)).toBe(true)
    expect(explainChart(b).join(' ')).toMatch(/held/)
  })
})
