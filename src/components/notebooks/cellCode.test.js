// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { inspect, judgeChallenge, makeLoopGuard, prepareCellCode, runPageChecks, solutionOf } from './cellCode.js'

const run = (code, limitMs = 20) => {
  const printed = []
  const write = { log: (text) => printed.push(text), error: (text) => printed.push(text) }
  new Function('console', '__loopGuard', prepareCellCode(code))(write, makeLoopGuard(limitMs))
  return printed
}

describe('prepareCellCode', () => {
  it('runs every kind of loop as written, with or without braces', () => {
    expect(run(`
      let n = 0
      for (let i = 0; i < 3; i++) n++
      for (const x of [1, 2]) for (const key in { a: 1 }) { n++ }
      while (n < 9) n++
      do n++; while (n < 12)
      console.log(n)`)).toEqual([12])
  })

  it('stops a loop that never ends', () => {
    expect(() => run('let left = 0\nwhile (left < 5) {\n  // TODO\n}')).toThrow(/without ending/)
  })

  it('keeps the line numbers', () => {
    const code = 'for (const x of [1])\n  console.log(x)\nconsole.log(2)'
    expect(prepareCellCode(code).split('\n')).toHaveLength(3)
  })

  it('says where code fails to parse', () => {
    expect(run("const a = 1\nconst b = 'two")).toEqual(['Syntax error on line 2: Unterminated string constant'])
  })
})

describe('inspect', () => {
  it.each([
    ['text', 'text'],
    [[1, 'a', null], "[ 1, 'a', null ]"],
    [{ name: 'Ada', tags: [] }, "{ name: 'Ada', tags: [] }"],
    [undefined, 'undefined'],
    [new Map([['a', 1]]), "Map(1) { 'a' => 1 }"],
    [new Set([1]), 'Set(1) { 1 }'],
    [new TypeError('no'), 'TypeError: no'],
    [new (class Dog { legs = 4 })(), 'Dog { legs: 4 }'],
    [Math.max, '[Function: max]'],
  ])('shows %j', (value, text) => expect(inspect(value)).toBe(text))

  it('survives a value that contains itself', () => {
    const loop = {}
    loop.self = loop
    expect(inspect(loop)).toBe('{ self: [Circular] }')
  })

  it('puts a long value on several lines', () => {
    expect(inspect({ a: 'x'.repeat(50), b: 'y'.repeat(50) })).toBe(`{\n  a: '${'x'.repeat(50)}',\n  b: '${'y'.repeat(50)}'\n}`)
  })
})

describe('judgeChallenge', () => {
  const logs = [{ level: 'log', msg: 'total: 370' }]

  it('gives the check the printed lines as text', () => {
    expect(judgeChallenge({ check: (js, printed) => printed[0] === 'total: 370' }, '', logs)).toEqual({ pass: true, message: null })
  })

  it('passes on why an answer is wrong', () => {
    expect(judgeChallenge({ check: () => ({ pass: false, message: 'Use reduce.' }) }, '', logs)).toEqual({ pass: false, message: 'Use reduce.' })
  })

  it('counts a check that throws as not solved', () => {
    expect(judgeChallenge({ check: () => { throw new Error('x') } }, '', logs).pass).toBe(false)
  })
})

describe('solutionOf', () => {
  it('gives only the parts that the solution replaces', () => {
    expect(solutionOf({ html: '<p>', solutionCss: 'p { top: 0 }' })).toEqual({ css: 'p { top: 0 }' })
    expect(solutionOf({ startCode: 'x' })).toEqual({})
  })
})

describe('runPageChecks', () => {
  it('reads the page, and counts a missing element as not done', () => {
    document.body.innerHTML = '<p class="note" style="color: rgb(1, 2, 3)">Hi</p>'
    expect(runPageChecks([
      ({ style }) => style('.note').color === 'rgb(1, 2, 3)',
      ({ $ }) => $('.note').textContent === 'Bye',
      ({ box }) => box('.gone').width === 0,
    ])).toEqual([true, false, false])
  })
})
