// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { separateBlocks } from './lineBreaks.js'
import MarkdownProse from './MarkdownProse.jsx'

afterEach(cleanup)

describe('line breaks in lesson text', () => {
  it('fences a drawing of more than one line and leaves the text round it', () => {
    expect(separateBlocks('Timing:\n\nRung: ─┐\nEN:   ─┘\n\nDone.')).toBe('Timing:\n\n```\nRung: ─┐\nEN:   ─┘\n```\n\nDone.')
  })

  it('leaves one line with a drawn character, and code that is already fenced', () => {
    for (const text of ['A ─ B', '```\n┌─┐\n└─┘\n```']) expect(separateBlocks(text)).toBe(text)
  })

  it('ends a list at the first line that is not part of it', () => {
    expect(separateBlocks('- a\n- b\nChoose one.')).toBe('- a\n- b\n\nChoose one.')
    for (const text of ['1. a\n   more of a\n2. b', '- a\n- b']) expect(separateBlocks(text)).toBe(text)
  })

  it('keeps breaks only where asked, and not inside code or a formula', () => {
    const text = 'One\n**Two**\nthree\n\n$$\na\n= b\n$$'
    const breaks = props => render(<MarkdownProse text={text} {...props} />).container.querySelectorAll('br').length
    expect(breaks({ breaks: true })).toBe(2)
    expect(breaks({})).toBe(0)
  })
})
