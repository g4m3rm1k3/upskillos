// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import StatsWorkbench, { LESSONS } from './index.jsx'
import { DATASETS } from './datasets.js'

const show = () => render(<MemoryRouter><StatsWorkbench /></MemoryRouter>)
const selected = () => screen.getByText(/\d+ selected$/, { selector: '.wb-selcount' }).textContent

describe('Statistics Workbench', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('starts on the caps with a distribution and a comparison open', () => {
    show()
    expect(screen.getByRole('grid', { name: /Data table: 144 rows/ })).toBeTruthy()
    expect(screen.getByRole('article', { name: 'Distribution of weight_g' })).toBeTruthy()
    expect(screen.getByRole('article', { name: 'weight_g by machine' })).toBeTruthy()
  })

  it('links selection: a bar in one window selects rows that every view shows, and Exclude recalculates', () => {
    show()
    const win = screen.getByRole('article', { name: 'Distribution of weight_g' })
    fireEvent.change(within(win).getByLabelText('Column'), { target: { value: 'machine' } })
    const m3 = [...screen.getByRole('article', { name: 'Distribution of machine' }).querySelectorAll('g.wb-bar')].find(g => g.querySelector('title').textContent.startsWith('M3:'))
    fireEvent.click(m3)
    expect(selected()).toBe('48 selected')
    // The table marks those rows; the comparison window draws them as selected points.
    expect(document.querySelectorAll('.wb-table tr.is-sel').length).toBeGreaterThan(0)
    const fit = screen.getByRole('article', { name: 'weight_g by machine' })
    expect(fit.querySelectorAll('.wb-pt.is-sel').length).toBe(48)
    // Exclude them: the comparison now has two machines and runs a t test.
    fireEvent.click(screen.getByRole('button', { name: /^Exclude/ }))
    expect(screen.getByRole('button', { name: 'Include all (48)' })).toBeTruthy()
    expect(within(fit).getByText(/Two-sample t test/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(within(fit).getByText(/Tukey: pair/)).toBeTruthy()
  })

  it('reads weight by machine as the lessons say, and Explain adds the reading', () => {
    show()
    const fit = screen.getByRole('article', { name: 'weight_g by machine' })
    fireEvent.change(within(fit).getByLabelText('Y, response'), { target: { value: 'weight_g' } })
    const w = screen.getByRole('article', { name: 'weight_g by machine' })
    expect(within(w).getByRole('complementary', { name: 'What this says' }).textContent).toMatch(/M3 \(4\.321\)/)
    fireEvent.click(screen.getByRole('button', { name: /Explain/ }))
    expect(within(w).queryByRole('complementary', { name: 'What this says' })).toBeNull()
  })

  it('switches the analysis by column kind: X as categories turns a regression into a comparison', () => {
    show()
    const fit = screen.getByRole('article', { name: 'weight_g by machine' })
    fireEvent.change(within(fit).getByLabelText('X, factor'), { target: { value: 'cavity' } })
    const w = screen.getByRole('article', { name: 'weight_g by cavity' })
    expect(within(w).getByText('Bivariate: regression')).toBeTruthy()
    fireEvent.click(within(w).getByLabelText('Treat X as categories'))
    expect(within(w).getByText('Oneway: compare groups')).toBeTruthy()
    fireEvent.change(within(w).getByLabelText('Y, response'), { target: { value: 'defect' } })
    fireEvent.change(within(w).getByLabelText('X, factor'), { target: { value: 'shift' } })
    expect(within(screen.getByRole('article', { name: 'defect by shift' })).getByText('Contingency: chi-square')).toBeTruthy()
  })

  it('opens a Data Bench tool on the same table, and closes windows', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: /^Describe/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Summary statistics' }))
    const tool = screen.getByRole('article', { name: 'Summary statistics' })
    expect(within(tool).getByText(/The same in Python/)).toBeTruthy()
    for (const b of screen.getAllByRole('button', { name: /^Close / })) fireEvent.click(b)
    expect(screen.getByText('No analyses open.')).toBeTruthy()
  })

  it('pastes a table from a spreadsheet', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: /^Paste/ }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Table to paste' }), { target: { value: 'group\tscore\na\t1\na\t2\nb\t5\nb\t7' } })
    fireEvent.click(screen.getByRole('button', { name: 'Use this table' }))
    expect(screen.getByRole('grid', { name: /Data table: 4 rows/ })).toBeTruthy()
    expect(screen.getByRole('article', { name: 'score by group' })).toBeTruthy()
  })

  it('has lessons whose Try it buttons open what they describe', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: /^Lessons/ }))
    expect(screen.getByRole('heading', { name: LESSONS[0].title })).toBeTruthy()
    for (const l of LESSONS) {
      const t = l.tryIt
      expect(t, l.title).toBeTruthy()
      expect(DATASETS.some(d => d.id === t.data), l.title).toBe(true)
    }
    const i = LESSONS.findIndex(l => l.tryIt.open === 'fit' && l.tryIt.y === 'weight_g' && l.tryIt.x === 'hold_pressure_bar')
    fireEvent.click(screen.getByRole('button', { name: new RegExp(LESSONS[i].title.slice(0, 20)) }))
    fireEvent.click(screen.getByRole('button', { name: /Open it/ }))
    const w = screen.getByRole('article', { name: 'weight_g by hold_pressure_bar' })
    expect(within(w).getByRole('complementary', { name: 'What this says' }).textContent).toMatch(/0\.0206/)
  })
})
