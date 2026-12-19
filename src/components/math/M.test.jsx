// @vitest-environment happy-dom
import React from 'react'
import { afterEach, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import M from './M.jsx'

afterEach(cleanup)

it('draws a formula at once, inside the text or on its own line', () => {
  const { container, rerender } = render(<M t="\alpha + 1" />)
  expect(container.querySelector('.katex').textContent).toContain('α')
  expect(container.querySelector('.katex-display')).toBeNull()
  rerender(<M t="\alpha + 1" display />)
  expect(container.querySelector('.katex-display')).toBeTruthy()
})

it('shows nothing without a formula, and the text of one it cannot read', () => {
  const { container, rerender } = render(<M t={undefined} />)
  expect(container.innerHTML).toBe('')
  rerender(<M t="\frac{1" />)
  expect(container.textContent).toContain('\\frac{1')
})
