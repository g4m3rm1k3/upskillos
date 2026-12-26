// @vitest-environment happy-dom
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import InAppLinks from '../routing/InAppLinks.jsx'
import { ThemeProvider } from '../../context/ThemeContext.jsx'
import LookUp from './LookUp.jsx'
import { lookUpTarget, openLookUp } from './lookUp.js'

const Where = () => <p data-testid="where">{useLocation().pathname}</p>
const app = () => render(
  <ThemeProvider><MemoryRouter initialEntries={['/chapter/x']}>
    <InAppLinks /><LookUp />
    <Routes><Route path="*" element={<Where />} /></Routes>
    <a href="#/look-up/bytes?at=utf-8">UTF-8</a>
  </MemoryRouter></ThemeProvider>,
)
beforeEach(() => { Element.prototype.scrollIntoView ??= () => {} })
afterEach(cleanup)

describe('look up', () => {
  it('reads a look-up link, and nothing else', () => {
    expect(lookUpTarget('#/look-up/bytes?at=utf-8')).toEqual({ key: 'bytes', at: 'utf-8' })
    expect(lookUpTarget('#/look-up/calculator')).toEqual({ key: 'calculator', at: null })
    expect(lookUpTarget('#/reference')).toBeNull()
  })
  it('opens a reference page over the lesson without leaving it, and Escape closes it', async () => {
    app()
    fireEvent.click(screen.getByText('UTF-8'))
    const dialog = await screen.findByRole('dialog', { name: 'Bytes and Text' })
    await waitFor(() => expect(dialog.textContent).toContain('Unicode gives every character a number'), { timeout: 15000 })
    expect(screen.getByTestId('where').textContent).toBe('/chapter/x')
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  }, 20000)
  it('lists the library, and an unknown page falls back to the list', async () => {
    app()
    act(() => openLookUp('no-such-page'))
    const dialog = await screen.findByRole('dialog', { name: 'Reference library' })
    expect(dialog.textContent).toContain('Bytes and Text')
    expect(dialog.textContent).toContain('Greek Letters in Maths')
  })
})
