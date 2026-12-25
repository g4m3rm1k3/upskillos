import { describe, it, expect } from 'vitest'
import { inspect } from 'node:util'
import { inspectValue } from './inspectValue.js'

class Point { constructor(x, y) { this.x = x; this.y = y } }
function greet() {}

describe('inspectValue prints like Node console.log', () => {
  const cases = {
    undefined: undefined,
    null: null,
    NaN: NaN,
    'negative zero': -0,
    bigint: 10n,
    'short array': [88, 92, 75, 95, 83],
    'nested array': [[1, 2], [3, 4]],
    'empty array': [],
    'array of strings': ['code', "it's", 'python'],
    object: { name: 'Ada', age: 36, tags: ['math', 'code'] },
    'empty object': {},
    'quoted key': { 'first name': 'Ada', ok: true },
    map: new Map([['a', 1], ['b', 2]]),
    set: new Set([1, 2, 3]),
    'empty set': new Set(),
    function: greet,
    'anonymous arrow': (() => () => {})(),
    class: Point,
    instance: new Point(1, 2),
    date: new Date(Date.UTC(2026, 0, 1)),
    regexp: /ab+c/g,
    'long object': { id: 1, title: 'A rather long title for a card', author: 'Grace Hopper', year: 1952 },
    'array of objects': [{ id: 1, done: false }, { id: 2, done: true }],
    'deep nesting': { a: { b: { c: { d: 1 } } } },
  }
  for (const [name, value] of Object.entries(cases)) {
    it(name, () => {
      expect(inspectValue(value)).toBe(inspect(value))
    })
  }

  it('prints top-level strings raw and marks circular references', () => {
    expect(inspectValue('Hello')).toBe('Hello')
    const loop = { name: 'loop' }
    loop.self = loop
    expect(inspectValue(loop)).toContain('[Circular *1]')
  })
})
