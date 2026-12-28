// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import ModellingLab from './index.jsx'
import { DERIVE } from './lessons/temperatureDerive.js'
import { readProgress, saveProgress } from './progress.js'

describe('on the page', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)
  const part = () => document.querySelector('.ml-derive')
  const type = (value) => { const box = part().querySelector('input'); fireEvent.change(box, { target: { value: String(value) } }); fireEvent.submit(box.closest('form')) }
  const open = () => { saveProgress('temperature', { at: 'zero' }); render(<ModellingLab />) }

  it('asks for one value, explains it, and only then asks for the next', () => {
    open()
    expect(part().textContent).toContain('Type the pressure at 100 °C, in kPa: 136.6')
    expect(part().textContent).not.toContain('Type the pressure at 0 °C')
    type(100)
    expect(part().textContent).toContain('Not quite. Type 136.6.')
    type(136.6)
    expect(part().textContent).toContain('✓ 136.6 This is before cooling.')
    expect(part().textContent).toContain('Type the pressure at 0 °C, in kPa: 100')
    type(100)
    expect(part().textContent).toContain('Now work it out: 136.6 − 100')
    expect(part().textContent).not.toContain('36.6 kPa.')
    type(36.6)
    expect(part().textContent).toContain('How much is lost for each degree?')
  })

  it('ends in the glossary, and can be done again without the numbers', () => {
    open()
    for (const line of DERIVE.zero.lines) { for (const [, number] of line.parts) type(number); type(line.result) }
    expect(part().querySelector('input')).toBeNull()
    expect(readProgress('temperature').typed.zero).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Glossary/ }))
    expect(document.querySelector('[data-term="absolutezero"]').textContent).toContain('100 ÷ 0.366 = 273.2 degrees')
    fireEvent.click(screen.getByRole('button', { name: 'Once more, from memory' }))
    expect(part().textContent).toContain('Type the pressure at 100 °C, in kPa')
    expect(part().textContent).not.toContain('136.6')
  })
})
