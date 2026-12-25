import { describe, expect, it } from 'vitest'
import { fillBlanks } from './fillBlanks.ts'

describe('fillBlanks', () => {
  it('re-indents a Python answer to the blank line, so it runs', () => {
    const starter = 'class Node:\n    def __init__(self, value):\n        ___\n'
    const solution = '        self.value = value\n        self.next = None'
    expect(fillBlanks(starter, ['___'], [solution])).toBe(
      'class Node:\n    def __init__(self, value):\n        self.value = value\n        self.next = None\n')
  })

  it('keeps the inner indentation of a block answer', () => {
    const starter = 'def f(head):\n    ___\n    return count'
    const solution = 'cur = head\nwhile cur:\n    cur = cur.next'
    expect(fillBlanks(starter, ['___'], [solution])).toBe(
      'def f(head):\n    cur = head\n    while cur:\n        cur = cur.next\n    return count')
  })

  it('replaces a blank inside a line as it is, and fills several blanks in order', () => {
    const starter = 'if (a) {\n  ___A___\n}\nconst k = ___B___;'
    expect(fillBlanks(starter, ['___A___', '___B___'], ['swap();', '-x / y'])).toBe(
      'if (a) {\n  swap();\n}\nconst k = -x / y;')
    expect(fillBlanks('a ___ b ___', ['___', '___'], ['1', '2'])).toBe('a 1 b 2')
  })

  it('does not treat $ in an answer as a replacement pattern', () => {
    expect(fillBlanks('x = ___', ['___'], ['"$&"'])).toBe('x = "$&"')
  })
})
