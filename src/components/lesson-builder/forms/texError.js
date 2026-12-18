import katex from 'katex'

/** What is wrong with some LaTeX, or null. */
export function texError(tex) {
  if (typeof tex !== 'string' || !tex.trim()) return null
  try {
    katex.renderToString(tex, { throwOnError: true, strict: false, trust: false })
    return null
  } catch (error) {
    return error.message.replace(/^KaTeX parse error: /, '')
  }
}
