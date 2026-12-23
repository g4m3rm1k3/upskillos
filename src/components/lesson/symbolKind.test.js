import { describe, expect, it } from 'vitest'
import { symbolKind, symbolTex } from './symbolKind.js'

describe('symbolKind', () => {
  it.each(['Lookahead buffer', 'G61', 'G64 P_', 'M09', '#100 = 1.0', 'V1 = 1.0', 'CI', 'legalActions()', 'COS[ ]', '0/0 (indeterminate form)'])(
    'shows %s as it is written', (symbol) => expect(symbolKind(symbol)).toBe('text'))

  it.each(['\\frac{dy}{dx}', 'v_0', 'T(n)', 'E = E_D - A', 'x^2 + 1', '\\text{rank}(A)', 'p → q', '∃y ∀x', 'α, γ, ε', 'x_{max}'])(
    'typesets %s', (symbol) => expect(symbolKind(symbol)).toBe('math'))

  // Written the way lesson prose writes math: KaTeX gets the formula without the $ (it cannot read one).
  it.each([['$v_i$', 'v_i'], ['$\\deg(v)$', '\\deg(v)'], ['$M = (V, F)$', 'M = (V, F)'], ['$$x^2$$', 'x^2'], ['\\(a_n\\)', 'a_n'], ['$f = (i_0, \\ldots, i_{k-1})$', 'f = (i_0, \\ldots, i_{k-1})']])(
    'typesets %s as %s', (symbol, tex) => { expect(symbolKind(symbol)).toBe('math'); expect(symbolTex(symbol)).toBe(tex) })

  it('renders words with math inside as Markdown', () => expect(symbolKind('degree of $v$')).toBe('prose'))
  it('leaves an unwrapped formula alone', () => expect(symbolTex('\\frac{a}{b}')).toBe('\\frac{a}{b}'))
})
