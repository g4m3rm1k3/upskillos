import { describe, expect, it } from 'vitest'
import { readableFormula } from './readableFormula.js'

describe('readableFormula', () => {
  it.each([
    ['2*x + 1', '2x + 1'],
    ['2*x+1', '2x + 1'],
    ['x*x', 'x²'],
    ['x*x*x', 'x³'],
    ['(x*x - 1)/(x - 1)', '(x² − 1)/(x − 1)'],
    ['Math.sqrt(x+1)', '√(x + 1)'],
    ['Math.sin(1/x)', 'sin(1/x)'],
    ['(x < 2 ? 2*x + 1 : x*x - 1)', '2x + 1 if x < 2, otherwise x² − 1'],
  ])('%s reads as %s', (js, formula) => expect(readableFormula(js)).toBe(formula))
})
