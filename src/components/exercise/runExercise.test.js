import { describe, expect, it } from 'vitest'
import { answerText, check, graded, listValues, runJs, same } from './runExercise.js'

const starter = 'function twice(n) {\n  ___\n}'
const test = fn => ({ checks: [check('twice(2) → 4', fn(2), 4), check('twice(0) → 0', fn(0), 0)] })
const run = code => runJs({ code, starter, blanks: ['___'], test })

describe('runJs', () => {
  it('passes a right answer and says what a wrong one gave', () => {
    expect(run('function twice(n) { return n * 2 }').testResult.ok).toBe(true)
    const wrong = run('function twice(n) { return n + 2 }').testResult
    expect(wrong.ok).toBe(false)
    expect(wrong.checks.map(c => [c.pass, c.got])).toEqual([[true, '4'], [false, '2']])
  })

  it('asks for an empty blank to be filled in, which is not counted as a try', () => {
    expect(run(starter)).toMatchObject({ unfinished: true, error: expect.stringContaining('still empty') })
  })

  it('stops a loop that never ends', () => {
    expect(run('function twice(n) { while (true) {} }').error).toMatch(/without ending/)
  })

  it('shows what the code printed, also when it fails', () => {
    expect(run('function twice(n) { console.log("n is", n); return n.x.y }')).toMatchObject({ output: ['n is 2'], error: expect.stringContaining('TypeError') })
  })

  it('says so when the function was renamed', () => {
    expect(run('function double(n) { return n * 2 }').error).toMatch(/twice is gone/)
  })
})

it('is solved only when every check passes', () => {
  expect(graded([{ pass: true }, { pass: false }]).ok).toBe(false)
  expect(graded([]).ok).toBe(false)
})

it('compares by value and tells null from undefined', () => {
  expect(same([0.1 + 0.2, { a: null }], [0.3, { a: null }])).toBe(true)
  expect(same(undefined, null)).toBe(false)
  expect(same([1], [1, 2])).toBe(false)
})

it('stops reading a list that was linked to itself', () => {
  const node = { value: 1 }
  node.next = node
  expect(listValues(node)).toHaveLength(30)
})

it('writes an answer with each blank named', () => {
  expect(answerText(['___'], ['    a\n      b'])).toBe('a\n  b')
  expect(answerText(['___A___', '___B___'], ['x', 'y'])).toBe('A: x\nB: y')
})
