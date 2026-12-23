// Lesson prose writes math between delimiters ($…$), and authors write formula fields the same way out
// of habit. A field that goes straight to KaTeX must lose those delimiters first: KaTeX cannot read a
// $ in math mode, and KatexBlock then showed the raw source as code (the symbol cards of
// modelling-geometry did). KatexBlock and checkLessonLatex both use this, so the check sees what the
// page shows.

/** One formula wrapped whole in $…$, $$…$$, \(…\) or \[…\]. */
const WRAPPED = /^\s*(?:\$\$([^$]+)\$\$|\$([^$]+)\$|\\\(([\s\S]+)\\\)|\\\[([\s\S]+)\\\])\s*$/

/** The formula inside the delimiters, or null if the text isn't one wrapped formula. */
export function unwrapMath(text) {
  const m = WRAPPED.exec(String(text ?? ''))
  return m ? (m[1] ?? m[2] ?? m[3] ?? m[4]).trim() : null
}

/** The LaTeX to hand KaTeX: the unwrapped formula, or the text as it is. */
export const rawTex = text => unwrapMath(text) ?? String(text ?? '')
