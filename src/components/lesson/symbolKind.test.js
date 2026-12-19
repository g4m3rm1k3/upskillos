import { describe, expect, it } from 'vitest'
import { symbolKind } from './symbolKind.js'

describe('symbolKind', () => {
  it.each(['Lookahead buffer', 'G61', 'G64 P_', 'M09', '#100 = 1.0', 'V1 = 1.0', 'CI', 'legalActions()', 'COS[ ]', '0/0 (indeterminate form)'])(
    'shows %s as it is written', (symbol) => expect(symbolKind(symbol)).toBe('text'))

  it.each(['\\frac{dy}{dx}', 'v_0', 'T(n)', 'E = E_D - A', 'x^2 + 1', '\\text{rank}(A)', 'p → q', '∃y ∀x', 'α, γ, ε', 'x_{max}'])(
    'typesets %s', (symbol) => expect(symbolKind(symbol)).toBe('math'))
})
