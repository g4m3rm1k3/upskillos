// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import ModellingLab from './index.jsx'
import { temperature as lesson } from './lessons/temperature.js'
import { DERIVE, sentence } from './lessons/temperatureDerive.js'
import { GLOSSARY } from './lessons/temperatureGlossary.js'
import { readProgress, saveProgress } from './progress.js'

const WORK = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b }

describe('the derivations', () => {
  it.each(Object.entries(DERIVE))('%s: one operation a line, worked out right, from numbers already met', (id, { term, intro, lines }) => {
    const at = lesson.steps.findIndex(step => step.id === id)
    const later = lesson.steps.slice(at + 1).flatMap(step => step.words)
    expect(later.filter(word => JSON.stringify(DERIVE[id]).toLowerCase().includes(word.toLowerCase()))).toEqual([])
    expect(GLOSSARY.find(entry => entry.id === term).step).toBe(id)
    let known = [intro, ...lesson.steps.slice(0, at + 1).map(step => step.read)].join(' ')
    for (const line of lines) {
      const numbers = line.parts.map(([, number]) => number)
      expect(Math.abs(numbers.reduce(WORK[line.op]) - line.result)).toBeLessThan(0.05)
      for (const number of numbers) expect([line.goal, number, known.includes(String(number)) || /how many particles/.test(JSON.stringify(line.parts))]).toEqual([line.goal, number, true])
      known += ` ${line.goal} ${line.result}`
    }
  })
})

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

  it('writes a result below zero with its sign', () => { expect(sentence(DERIVE.kelvin.lines[2])).toBe('250 − 273 = −23 °C') })
})
