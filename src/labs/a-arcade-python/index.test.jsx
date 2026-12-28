// @vitest-environment happy-dom
import React from 'react'
import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AArcadePython from './index.jsx'
afterEach(() => { cleanup(); localStorage.clear() })

it('in the browser, says it needs the desktop app and points to the JavaScript version', () => {
  render(<MemoryRouter><AArcadePython /></MemoryRouter>)
  expect(screen.getByText(/needs the UpSkillOS desktop app/)).toBeTruthy()
  expect(screen.getByRole('button', { name: 'A-Arcade Guided' })).toBeTruthy()
})

it('in the desktop app, keeps the files the learner changed after the lab closes', async () => {
  const loads = []
  window.openCalcDesktop = { aarcade: {
    status: async () => ({ ready: true }), onOutput: () => () => {}, setup: async () => ({ ok: true }), restart: async () => ({ ok: true }),
    send: async command => { loads.push(command); return { type: 'done' } },
  } }
  try {
    const open = async () => {
      render(<MemoryRouter><AArcadePython /></MemoryRouter>)
      fireEvent.click(await screen.findByRole('button', { name: '✎ Edit' }))
      return screen.findByRole('textbox', { name: /^Edit / })
    }
    const first = await open(), original = first.value
    fireEvent.change(first, { target: { value: `${original}\n# mine` } })
    fireEvent.click(screen.getByRole('button', { name: 'Run my version' }))
    await waitFor(() => expect(Object.values(loads.at(-1).files).some(text => text.endsWith('# mine'))).toBe(true))
    cleanup()

    expect((await open()).value).toBe(`${original}\n# mine`)
    fireEvent.click(screen.getByRole('button', { name: /^Back to the original/ }))
    await waitFor(() => expect(Object.values(loads.at(-1).files).some(text => text.includes('# mine'))).toBe(false))
    cleanup()
    expect((await open()).value).toBe(original)
  } finally { delete window.openCalcDesktop }
})
