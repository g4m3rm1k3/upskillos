// The "Symbols & Meaning" cards of a lesson hold formulas (`\frac{dy}{dx}`, `v_0`), but also
// names and code (`Lookahead buffer`, `G61`, `legalActions()`). Typeset as math, a name loses
// its spaces and turns into a row of italic variables, so the card has to know which it is.
import { rawTex, unwrapMath } from '../math/unwrapMath.js'

/** Marks that only LaTeX uses. */
const LATEX = /[\\$^]|_\{/
/** A word of three letters or more, an abbreviation (`CI`), or a code such as `G61` or `V1`. */
const WORD_OR_CODE = /\p{L}{3,}|\b[A-Z]{2,}\b|\b[A-Z]+\d|#/u

/**
 * Is this symbol a formula to typeset ('math'), words and code to show as they are ('text'), or words
 * with $…$ math inside them, to render as Markdown like the meaning beside it ('prose')?
 * A symbol wrapped whole in $…$ is 'math'; typeset it with `unwrapMath`, since KaTeX cannot read a $.
 */
export function symbolKind(symbol) {
  const text = String(symbol ?? '')
  if (unwrapMath(text) !== null) return 'math'
  if (/\$[^$]+\$/.test(text)) return 'prose'
  return !LATEX.test(text) && WORD_OR_CODE.test(text) ? 'text' : 'math'
}

/** The LaTeX to hand KaTeX for a 'math' symbol. */
export const symbolTex = rawTex
