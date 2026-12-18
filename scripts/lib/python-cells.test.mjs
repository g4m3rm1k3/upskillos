import { describe, expect, it } from 'vitest'
import { problemWith, pythonCells } from './python-cells.mjs'

const error = (last) => `Traceback (most recent call last):\n  File "<exec>", line 1\n${last}\n`

it('finds the Python cells of a lesson, and leaves the other notebooks alone', () => {
  const lesson = {
    intuition: { visualizations: [
      { id: 'PythonNotebook', props: { initialCells: [{ code: '1' }, { code: '2', language: 'matlab' }] } },
      { id: 'OpenMatNotebook', props: { initialCells: [{ code: 'A = [1 2]' }] } },
    ] },
    python: { cells: [{ code: '3' }, { type: 'markdown', code: 'text' }] },
  }
  expect(pythonCells(lesson).map(({ code }) => code)).toEqual(['1', '3'])
})

describe('problemWith', () => {
  it('reports a finished cell that stops', () => {
    expect(problemWith({ code: '1 / 0' }, error('ZeroDivisionError: division by zero'))).toBe('ZeroDivisionError: division by zero')
    expect(problemWith({ code: '1' }, null)).toBeNull()
  })

  it('lets a cell that the learner completes stop, but not for a broken string', () => {
    const start = { code: 'def f():\n    pass\nprint(f() + 1)' }
    expect(problemWith(start, error('TypeError: unsupported operand'))).toBeNull()
    expect(problemWith(start, error('IndentationError: expected an indented block'))).toBeNull()
    expect(problemWith(start, error('SyntaxError: unterminated string literal'))).toContain('unterminated')
    expect(problemWith({ code: 'x ___ 0' }, error('SyntaxError: invalid syntax'))).toBeNull()
    expect(problemWith({ code: 'x = ', challengeType: 'write' }, error('SyntaxError: invalid syntax'))).toBeNull()
  })

  it('wants the error that expectError names, and no other', () => {
    const cell = { code: '1 / 0', expectError: 'ZeroDivisionError' }
    expect(problemWith(cell, error('ZeroDivisionError: division by zero'))).toBeNull()
    expect(problemWith(cell, error('NameError: name x is not defined'))).toContain('NameError')
    expect(problemWith(cell, null)).toContain('no error')
  })

  it('accepts a name that an unfinished cell above it defines', () => {
    const above = [{ code: 'area = ___' }]
    const missing = error("NameError: name 'area' is not defined")
    expect(problemWith({ code: 'print(area)' }, missing, above)).toBeNull()
    expect(problemWith({ code: 'print(area)' }, missing)).toContain('area')
  })
})
