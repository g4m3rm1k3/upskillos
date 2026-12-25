// Every number the maths sections expect, computed a second way from the instruments' own arithmetic.
import { describe, it, expect } from 'vitest'
import { MATHS, mathsFor, questionsOf, mathsRight, encode, halvings, pairsOf, levelsOf, wheelAdd, checksumOf, jobTime, slopeAt } from './maths.js'
import { STEPS } from './curriculum.js'

const rows = id => mathsFor(id).table.rows.map(r => r.answer)
const asks = id => mathsFor(id).asks.map(q => q.answer)

describe('maths sections', () => {
  it('each belongs to a real lesson, once, and is complete', () => {
    const ids = new Set(STEPS.map(s => s.id))
    expect(new Set(MATHS.map(m => m.lesson)).size).toBe(MATHS.length)
    for (const m of MATHS) {
      expect(ids.has(m.lesson), m.lesson).toBe(true)
      for (const key of ['title', 'setup', 'instrument', 'explore', 'rule', 'name']) expect(m[key], `${m.lesson} ${key}`).toBeTruthy()
      for (const q of questionsOf(m)) {
        expect(q.prompt).toBeTruthy()
        expect(q.hint, `${m.lesson}: ${q.prompt}`).toBeTruthy()
        if (!q.row) expect(q.why, `${m.lesson}: ${q.prompt}`).toBeTruthy()
        if (q.kind === 'choice') expect(q.options).toContain(q.answer)
        expect(mathsRight(q, q.kind === 'number' ? String(q.answer) : q.answer)).toBe(true)
      }
    }
  })

  it('codes: counted signals and the weighted average agree', () => {
    expect(rows('fcu-0-4-shorter')).toEqual([encode('fixed').length, encode('short').length, encode('short').length / 8])
    expect(asks('fcu-0-4-shorter')[0]).toBe(0.5 * 1 + 0.25 * 2 + 0.125 * 3 + 0.125 * 3)
    expect(asks('fcu-0-4-shorter')[2]).toBe(Math.log2(16))
  })

  it('place values and address wires are powers of two', () => {
    expect(rows('fcu-1-6-binary')).toEqual([0, 1, 2, 3, 4].map(k => 2 ** k))
    expect(asks('fcu-1-6-binary').slice(1)).toEqual([2 ** 5 - 1, 2 ** 8 - 1, parseInt('10110', 2)])
    expect(rows('fcu-2-6-ram')).toEqual([1, 2, 3, 4, 5].map(n => 2 ** n))
    expect(asks('fcu-2-6-ram')).toEqual([2, 2 ** 8, Math.log2(1024), Math.ceil(Math.log2(1000)), Math.log2(256)])
  })

  it('the wheel subtracts by adding', () => {
    expect(rows('fcu-2-7-alu')).toEqual([wheelAdd(5, 15), wheelAdd(5, 14), wheelAdd(9, 13), wheelAdd(0, 16)])
    const [add3, flipped, plusOne, add3of8] = asks('fcu-2-7-alu')
    expect(wheelAdd(10, add3)).toBe(7)
    expect(parseInt(flipped.join(''), 2)).toBe(~3 & 15)
    expect(plusOne).toBe((~3 & 15) + 1)
    expect(wheelAdd(10, add3of8, 256)).toBe(7)
  })

  it('halvings, pairs and levels', () => {
    expect(rows('fcu-5-2-search')).toEqual([8, 16, 100, 1000].map(n => halvings(n).length - 1))
    expect(asks('fcu-5-2-search')[0]).toBe(halvings(2000).length - halvings(1000).length)
    expect(asks('fcu-5-2-search')[1]).toBe(halvings(1e6).length - 1)
    expect(rows('fcu-5-3-sort')).toEqual([pairsOf(4), pairsOf(8), pairsOf(16), levelsOf(8)])
    expect(asks('fcu-5-3-sort')).toEqual([15 / 2, pairsOf(1024), levelsOf(1024), levelsOf(1024) * 1024])
  })

  it('the checksum misses exactly the swaps 251 apart', () => {
    expect(rows('fcu-8-1-frames')).toEqual([checksumOf([10, 20], false), checksumOf([10, 20]), checksumOf([20, 10]), checksumOf([10, 20]) - checksumOf([20, 10])])
    expect(asks('fcu-8-1-frames').slice(1, 3)).toEqual([checksumOf([3, 254]), checksumOf([254, 3])])
    const missed = []
    for (let x = 0; x < 256; x++) for (let y = x + 1; y < 256; y++) if (checksumOf([x, y]) === checksumOf([y, x])) missed.push(y - x)
    expect(missed.length).toBe(5)
    expect(missed.every(d => d === 251)).toBe(true)
  })

  it('Amdahl and the slope', () => {
    expect(rows('fcu-11-4-speedup')).toEqual([1, 2, 10, 90].map(k => jobTime(0.1, k)).map(t => Math.round(t * 1e9) / 1e9))
    expect(Math.round(jobTime(0.1, 1e6))).toBe(10)
    expect(rows('fcu-12-2-descent')).toEqual([0, 1, 3, 5].map(m => slopeAt(m)))
    expect(asks('fcu-12-2-descent')[1]).toBe(slopeAt(10))
    expect(asks('fcu-12-2-descent')[2]).toBe(5 - 0.25 * slopeAt(5))
  })

  it('reads answers the way people type them', () => {
    const q = { kind: 'number', answer: 1.75 }
    for (const ok of ['1.75', ' 1.75 ', '7/4', '14/8']) expect(mathsRight(q, ok), ok).toBe(true)
    for (const no of ['', '1.7', 'abc', '7/']) expect(mathsRight(q, no), no).toBe(false)
    expect(mathsRight({ kind: 'number', answer: 523776 }, '523,776')).toBe(true)
    expect(mathsRight({ kind: 'number', answer: -6 }, '−6')).toBe(true)
    expect(mathsRight({ kind: 'number', answer: 100 / 19, within: 0.05 }, '5.3')).toBe(true)
  })
})
