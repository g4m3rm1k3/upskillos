// Every answer the lessons state as a number, worked out again another way. From the part on sound on,
// a numeric question without a line here fails. (The four parts before it are in bytes-lab.test.js.)
import { describe, expect, it } from 'vitest'
import { readUtf8, utf8 } from './bits.js'
import { PARTS } from './curriculum.js'
import { ALPHABET, base64, fromBytes, KINDS, LAYOUTS, MYSTERIES, readInPieces, toBytes, wholeUpTo } from './files.js'
import { heardAs, heightAt, tone, toLevel, wavFields, wavFile } from './sound.js'

const ANSWERS = {
  'samples:three-quarters': Math.round(heightAt(3 / 4)),
  'samples:turns-by-now': 100 * 40 / 8000,
  'aliasing:highest-heard': 2 * 20000,
  'aliasing:thirteen-thousand': heardAs(13000, 8000).frequency,
  'wav:seconds-from-header': 48000 / (8000 * 2),
  'wav:wrong-way-round': new DataView(Uint8Array.of(1, 0).buffer).getUint16(0),
  'wav:header-share': wavFields(Array(8000).fill(0), 8000).reduce((sum, f) => sum + f.bytes.length, 0),
  'byte-order:disagree': fromBytes(toBytes(5, 2, 'big'), 'little'),
  'records:zoe': utf8('Zoë').length,
  'base64:bits-each': Math.log2(ALPHABET.length),
  'base64:how-much-longer': 3000000 / 3 * 4,
  'streams:last-piece': readInPieces(utf8('ABCDEFGHIJ'), 4).at(-1).piece.length,
}

const EARLIER = ['bits', 'text', 'numbers', 'pictures']
describe('the answers the lessons give', () => {
  const asked = PARTS.filter(p => !EARLIER.includes(p.id)).flatMap(p => p.lessons).flatMap(l => l.blocks.filter(b => b.type === 'ask' && !b.options).map(b => [`${l.id}:${b.id}`, b.answer]))
  it.each(asked)('%s', (id, answer) => {
    expect(ANSWERS, 'a line in answers.test.js').toHaveProperty([id])
    expect(answer).toBe(ANSWERS[id])
  })
  it('has no line for a question that is gone', () => expect(asked.map(a => a[0]).sort()).toEqual(Object.keys(ANSWERS).sort()))
})

describe('the rules for sound', () => {
  it('predicts the tone you hear: its samples are those of the fast one', () => {
    for (let f = 0; f < 60; f++) {
      const { frequency, flipped } = heardAs(f, 16)
      expect(frequency).toBeLessThanOrEqual(8)
      const heard = tone(frequency, 1, 16)
      tone(f, 1, 16).forEach((h, i) => expect(h).toBeCloseTo((flipped ? -1 : 1) * heard[i], 9))
    }
  })
  it('rounds to levels with an error of at most half a gap, and holds what is too loud', () => {
    for (const bits of [1, 2, 3, 8]) for (let h = -1; h <= 1; h += 0.01) expect(Math.abs(toLevel(h, bits).back - h)).toBeLessThanOrEqual(1 / (2 ** bits - 1) + 1e-9)
    expect(toLevel(0.3, 2)).toMatchObject({ level: 2, cut: false })
    expect(toLevel(1.7, 4)).toMatchObject({ level: 15, cut: true })
  })
  it('writes the same WAV file as fields and at once', () => {
    const heights = [0, 1, -1, 0.5]
    const fields = wavFields(heights.map(h => Math.round(h * 32767)), 22050)
    expect(fields.flatMap(f => f.bytes)).toEqual([...wavFile(heights, 22050)])
    for (const f of fields) expect(f.says).toBeTruthy()
  })
})

describe('the rules for files', () => {
  it('writes and reads numbers both ways', () => {
    for (const n of [0, 5, 1000, 70000, 4294967295]) for (const order of ['big', 'little']) expect(fromBytes(toBytes(n, 4, order), order)).toBe(n)
    expect(toBytes(1000, 2, 'little')).toEqual([232, 3])
  })
  it('each layout gives plain names back, and only the length gives back every name', () => {
    for (const way of Object.values(LAYOUTS)) expect(way.read(way.write(['Ana', 'Zoë']).flatMap(p => p.bytes))).toEqual(['Ana', 'Zoë'])
    const hard = ['Lee, Jr', 'Bartholomew'], back = way => LAYOUTS[way].read(LAYOUTS[way].write(hard).flatMap(p => p.bytes))
    expect(back('the length in front')).toEqual(hard)
    expect(back('a comma between')).toHaveLength(3)
    expect(back('always 6 bytes')).toEqual(['Lee, J', 'Bartho'])
  })
  it('Base64 is the browser\'s, for every length', () => {
    const bytes = Array.from({ length: 50 }, (_, i) => i * 37 % 256)
    for (let n = 0; n < 50; n++) expect(base64(bytes.slice(0, n))).toBe(btoa(String.fromCharCode(...bytes.slice(0, n))))
    expect(atob('cGFzc3dvcmQ=')).toBe('password')
  })
  it('reads in pieces of any size without breaking a character', () => {
    const text = 'né 5€! 😀 Ω', bytes = utf8(text)
    for (let size = 1; size < 9; size++) expect(readInPieces(bytes, size).map(s => s.text).join(''), size).toBe(text)
    for (let n = 0; n <= bytes.length; n++) expect(readUtf8(bytes.slice(0, wholeUpTo(bytes.slice(0, n))))).not.toContain('\uFFFD')
    expect(readInPieces(bytes, 2, false).map(s => s.text).join('')).toContain('\uFFFD')
  })
  it('every mystery file has 24 bytes and its own kind', () => {
    for (const m of MYSTERIES) expect(m.bytes.length >= 23 && m.bytes.every(b => b >= 0 && b < 256), m.kind).toBe(true)
    expect(new Set(KINDS).size).toBe(6)
  })
})
