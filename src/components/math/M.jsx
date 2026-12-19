import katex from 'katex'

/**
 * A formula inside a visualization: <M t="x^2" />. With `display` it stands on its own line.
 * A formula that KaTeX can't read is shown as KaTeX's own red message.
 */
export default function M({ t, display = false }) {
  if (!t) return null
  const html = katex.renderToString(String(t), { displayMode: display, throwOnError: false, strict: false })
  return <span style={{ display: display ? 'block' : 'inline' }} dangerouslySetInnerHTML={{ __html: html }} />
}
