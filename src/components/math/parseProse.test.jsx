// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { parseProse } from './parseProse.jsx'

afterEach(cleanup)

const show = text => render(<p>{parseProse(text)}</p>).container

describe('links in notebook prose', () => {
  it('turns a Markdown link to an in-app route into an anchor the router can follow', () => {
    const p = show('See [the dot product](#/notebook-lab?lesson=math-the-dot-product) first.')
    const a = p.querySelector('a')
    expect(a.getAttribute('href')).toBe('#/notebook-lab?lesson=math-the-dot-product')
    expect(a.textContent).toBe('the dot product')
    expect(a.hasAttribute('target')).toBe(false)
    expect(p.textContent).toBe('See the dot product first.')
  })

  it('opens an outside page in a new tab', () => {
    const a = show('[Pyodide](https://pyodide.org)').querySelector('a')
    expect(a.getAttribute('target')).toBe('_blank')
    expect(a.getAttribute('rel')).toContain('noopener')
  })

  it('leaves intervals, lists and non-links in square brackets as text', () => {
    for (const text of ['clamp into [−1, 1] first', 'the list [1, 2](3) stays', '[a](javascript:alert(1))', 'an unclosed [ bracket']) {
      const p = show(text)
      expect(p.querySelector('a')).toBe(null)
      expect(p.textContent).toBe(text)
    }
  })

  it('still renders bold and maths inside a link label', () => {
    const a = show('[**bold** link](#/x)').querySelector('a')
    expect(a.querySelector('strong').textContent).toBe('bold')
  })
})
