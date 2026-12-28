import { describe, expect, it } from 'vitest'
import plotModule from 'function-plot'
import { cleanExpr } from './expressions.js'
import { outside, pointsOf, readCell, readPaste, windowFor } from './table.js'

const plot = plotModule.default ?? plotModule
const at = (typed, x, type) => plot.$eval.builtIn({ fn: cleanExpr(typed, type) }, 'fn', typeof x === 'object' ? x : { x })

describe('formulas', () => {
  const sin = Math.sin(2), cos = Math.cos(2)
  it.each([
    ['x^2', 4], ['2x', 4], ['sin(x)', sin], ['sqrt(x)', Math.SQRT2], ['abs(-x)', 2], ['exp(x)', Math.exp(2)], ['log(x)', Math.LN2], ['ln(x)', Math.LN2],
    ['log10(x)', Math.log10(2)], ['log2(x)', 1], ['log10(x)^2', Math.log10(2) ** 2], ['pi', Math.PI], ['E', Math.E], ['e^x', Math.exp(2)], ['2e^x', 2 * Math.exp(2)], ['1e3x', 2000],
    ['sin^2(x)', sin ** 2], ['sin^2(x) + cos^2(x)', 1], ['cos(x)^2', cos ** 2], ['(x+1)(x-1)', 3], ['x(x+1)', 6], ['x sin(x)', 2 * sin], ['xsin(x)', 2 * sin], ['2πx', 4 * Math.PI],
    ['1/x', 0.5], ['-x^2', -4], ['2^-x', 0.25], ['x**3', 8], ['3x²', 12], ['y = x^2', 4], ['f(x) = 2x + 1', 5], ['cbrt(4x)', 2], ['atan(x)', Math.atan(2)], ['sin(cos(x))', Math.sin(cos)],
  ])('%s', (typed, value) => expect(at(typed, 2)).toBeCloseTo(value, 9))
  it('reads equations', () => {
    expect(at('x^2 + y^2 = 4', { x: 2, y: 3 }, 'implicit')).toBe(9)
    expect(at('xy = 1', { x: 2, y: 3 }, 'implicit')).toBe(5)
    expect(() => cleanExpr('x^2 + y^2 = 4')).toThrow(/implicit/)
  })
  it('says what is wrong with a formula', () => {
    expect(() => cleanExpr('sin x')).toThrow('sin(x)')
    expect(() => cleanExpr('(x + 1')).toThrow(/never closed/)
    expect(() => cleanExpr('x + 1)')).toThrow(/never opened/)
  })
})

describe('tables', () => {
  it('reads cells', () => {
    expect(['1.5', '−2', '1/4', '2e3', ' 7 ', '.5'].map(readCell)).toEqual([1.5, -2, 0.25, 2000, 7, 0.5])
    expect(['', '-', 'x', '1,5'].every(c => Number.isNaN(readCell(c)))).toBe(true)
    expect(pointsOf([['1', '2'], ['3', ''], ['', ''], ['0', '0']])).toEqual([[1, 2], [0, 0]])
  })
  it('reads what is pasted, without its headings', () => {
    const rows = [['1', '10'], ['2', '20']]
    for (const text of ['x\ty\n1\t10\n2\t20\n', '1,10\r\n2,20', 'time;speed\n1;10\n2;20', '1 10\n2  20', '1, 10, note\n2, 20, note']) expect(readPaste(text)).toEqual(rows)
    expect(readPaste('hello')).toBeNull()
    expect(readPaste('42')).toBeNull()
  })
  it('makes a window that holds every point', () => {
    for (const points of [[[0, 0], [5, 100]], [[3, 7]], [[0, 0]], [[-1e6, 0.001], [2e6, 0.002]], [[1, 4], [2, 4]]]) {
      const w = windowFor(points)
      expect(outside(points, w)).toBe(0)
      expect(w.xStep > 0 && w.yStep > 0 && w.xMax > w.xMin && w.yMax > w.yMin).toBe(true)
    }
  })
})
