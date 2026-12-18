// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import VizFrame from './VizFrame.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root
afterEach(() => act(() => root.unmount()))

it('keeps the viz, with what was typed in it, when it expands and closes', async () => {
  const page = document.body.appendChild(document.createElement('div'))
  root = createRoot(page)
  await act(async () => root.render(<MemoryRouter><VizFrame id="ShellTerminal" title="Terminal" /></MemoryRouter>))
  await act(() => import('../../courses/command-line-interface/viz/ShellTerminal.jsx'))
  const input = page.querySelector('input')
  expect(input).not.toBeNull()
  const button = () => [...page.querySelectorAll('button')].find(({ textContent }) => /Expand|Close/.test(textContent))
  await act(async () => button().click())
  expect(button().textContent).toContain('Close')
  expect(page.querySelector('input')).toBe(input)
  await act(async () => button().click())
  expect(button().textContent).toContain('Expand')
  expect(page.querySelector('input')).toBe(input)
})
