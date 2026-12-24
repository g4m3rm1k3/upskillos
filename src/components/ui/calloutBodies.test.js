// Every callout body in every lesson reaches the page as maths or text, never as raw LaTeX: a body
// read as a whole formula must be one KaTeX can draw.
import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { bodyKind } from './Callout.jsx'

const lessons = import.meta.glob('../../courses/*/*/[0-9]*.js', { import: 'default' })

function calloutsIn(lesson) {
  const found = [], seen = new Set()
  const visit = (v) => {
    if (!v || typeof v !== 'object' || seen.has(v)) return
    seen.add(v)
    if (typeof v.body === 'string' && typeof v.type === 'string') found.push(v)
    Object.values(v).forEach(visit)
  }
  visit(lesson)
  return found
}

describe('callout bodies', () => {
  it('reads bare maths as maths', () => {
    expect(bodyKind('Q_I: x>0, y>0 \\quad Q_{II}: x<0, y>0')).toBe('formula')
    expect(bodyKind('\\frac{a}{b}')).toBe('formula')
    expect(bodyKind('Before you differentiate \\frac{x^3-8}{x-2}, you must factor it first, always.')).toBe('prose')
    expect(bodyKind('A **bold** idea with $x^2$ in it')).toBe('markdown')
    expect(bodyKind('Plain words only, nothing to draw.')).toBe('markdown')
  })
  it('every body read as a formula is one KaTeX draws', async () => {
    const failures = []
    for (const [file, load] of Object.entries(lessons)) {
      for (const c of calloutsIn(await load())) {
        if (bodyKind(c.body) !== 'formula') continue
        try { katex.renderToString(c.body, { throwOnError: true, displayMode: true }) }
        catch (e) { failures.push(`${file.replace('../../courses/', '')}: ${e.message.slice(0, 90)}`) }
      }
    }
    expect(failures).toEqual([])
  }, 120000)
})
