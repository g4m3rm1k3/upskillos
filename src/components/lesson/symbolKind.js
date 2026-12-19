// The "Symbols & Meaning" cards of a lesson hold formulas (`\frac{dy}{dx}`, `v_0`), but also
// names and code (`Lookahead buffer`, `G61`, `legalActions()`). Typeset as math, a name loses
// its spaces and turns into a row of italic variables, so the card has to know which it is.

/** Marks that only LaTeX uses. */
const LATEX = /[\\$^]|_\{/
/** A word of three letters or more, an abbreviation (`CI`), or a code such as `G61` or `V1`. */
const WORD_OR_CODE = /\p{L}{3,}|\b[A-Z]{2,}\b|\b[A-Z]+\d|#/u

/** Is this symbol a formula to typeset, or words and code to show as they are? */
export function symbolKind(symbol) {
  const text = String(symbol ?? '')
  return !LATEX.test(text) && WORD_OR_CODE.test(text) ? 'text' : 'math'
}
