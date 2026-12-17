import { describe, expect, it } from 'vitest'
import {
  cellTraceback, difficultyStyle, errorLine, fixPythonBrokenStrings, isFigureOutput,
  ranWithoutError, splitTableRow, tracebackHeadline,
} from './notebookText'

const TRACEBACK = [
  'PythonError: Traceback (most recent call last):',
  '  File "/lib/python312.zip/_pyodide/_base.py", line 597, in eval_code_async',
  '    await CodeRunner(',
  '  File "<exec>", line 3, in <module>',
  '    print(1 / 0)',
  'ZeroDivisionError: division by zero',
].join('\n')

describe('isFigureOutput', () => {
  it('knows an opencalc figure with or without the space', () => {
    expect(isFigureOutput('{"type":"opencalc_figure","data":[]}')).toBe(true)
    expect(isFigureOutput('  {"type": "opencalc_figure"}\n')).toBe(true)
  })
  it('rejects other text and non-strings', () => {
    expect(isFigureOutput('{"type":"other"}')).toBe(false)
    expect(isFigureOutput(null)).toBe(false)
  })
})

describe('tracebacks', () => {
  it('the headline is the last line', () => {
    expect(tracebackHeadline(TRACEBACK)).toBe('ZeroDivisionError: division by zero')
  })
  it('keeps only the learner\'s frames', () => {
    expect(cellTraceback(TRACEBACK)).toBe([
      'Traceback (most recent call last):',
      '  File "<exec>", line 3, in <module>',
      '    print(1 / 0)',
      'ZeroDivisionError: division by zero',
    ].join('\n'))
  })
  it('finds the line in the learner\'s code', () => {
    expect(errorLine(TRACEBACK)).toBe('3')
    expect(errorLine('SyntaxError: bad')).toBeNull()
  })
})

describe('ranWithoutError', () => {
  it('is true only for an idle cell that has run', () => {
    expect(ranWithoutError({ status: 'idle', executionCount: 1 })).toBe(true)
    expect(ranWithoutError({ status: 'idle', executionCount: null })).toBe(false)
    expect(ranWithoutError({ status: 'error', executionCount: 2 })).toBe(false)
  })
})

describe('difficultyStyle', () => {
  const C = { greenBg: 'gb', greenBd: 'gd', green: 'g', redBg: 'rb', redBd: 'rd', red: 'r', amberBg: 'ab', amberBd: 'ad', amber: 'a' }
  it('maps easy, hard and anything else', () => {
    expect(difficultyStyle('easy', C).text).toBe('g')
    expect(difficultyStyle('hard', C).text).toBe('r')
    expect(difficultyStyle(undefined, C).text).toBe('a')
  })
})

describe('splitTableRow', () => {
  it('splits on pipes outside code and escapes', () => {
    expect(splitTableRow('| a | `x | y` | b \\| c |')).toEqual(['a', '`x | y`', 'b | c'])
  })
})

describe('fixPythonBrokenStrings', () => {
  it('rejoins a string broken across lines', () => {
    expect(fixPythonBrokenStrings('print("a\nb")\nx = 1')).toBe('print("a\\nb")\nx = 1')
  })
  it('leaves triple quotes, comments and escapes alone', () => {
    const src = 's = """a\nb"""\n# it\'s fine\nt = "q\\"r"'
    expect(fixPythonBrokenStrings(src)).toBe(src)
  })
})
