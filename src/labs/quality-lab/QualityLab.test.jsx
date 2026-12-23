// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import QualityLab from './index.jsx'
import { LESSONS } from './Learn.jsx'
import { deleteStudy, listStudies } from './store.js'

const nav = name => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }))

describe('Quality Lab', () => {
  beforeEach(async () => {
    localStorage.clear()
    for (const s of await listStudies()) await deleteStudy(s.id)
  })
  afterEach(cleanup)

  it('opens a template, shows the worst characteristic first, and reads its chart and capability', async () => {
    render(<QualityLab />)
    fireEvent.click(await screen.findByRole('button', { name: /^Batch process/ }))
    await screen.findByText('The overview: where to look first')
    const tiles = screen.getAllByRole('button', { name: /Fill weight|Viscosity|pH/ }).filter(b => b.classList.contains('ql-tile'))
    expect(tiles[0].textContent).toMatch(/pH/)
    expect(tiles[0].textContent).toMatch(/Act/)
    fireEvent.click(tiles[0])
    expect(await screen.findByRole('img', { name: 'Control chart of pH' })).toBeTruthy()
    expect(screen.getByText(/Individuals and Moving Range ·/)).toBeTruthy()
    expect(screen.getByRole('complementary', { name: 'What this says' }).textContent).toMatch(/test 2/)
    // A point: its note says what happened.
    const svg = screen.getByRole('img', { name: 'Control chart of pH' })
    const pts = svg.querySelectorAll('.is-loc .ql-pt')
    fireEvent.click(pts[24])
    expect(screen.getByText(/Sample note: First batch using emulsifier/)).toBeTruthy()
    nav('Capability')
    expect((await screen.findAllByText(/Cp and Cpk are not shown/)).length).toBeGreaterThan(0)
  })

  it('New study shows the templates, from a study screen and from the lessons', async () => {
    render(<QualityLab />)
    fireEvent.click(await screen.findByRole('button', { name: /^Batch process/ }))
    await screen.findByText('The overview: where to look first')
    for (const from of ['Overview', 'Learn']) {
      nav(from)
      fireEvent.click(screen.getByRole('button', { name: 'New study' }))
      expect(await screen.findByText('New study from a template')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Back to my study' }))
    }
  })

  it('enters a sample with the keyboard: Enter moves on, a slip asks first, out of tolerance is marked', async () => {
    render(<QualityLab />)
    fireEvent.click(await screen.findByRole('button', { name: /^Blank/ }))
    const paste = await screen.findByRole('textbox', { name: 'Balloon list' })
    fireEvent.change(paste, { target: { value: '1 Bore 12.000 ±0.010\n2 Flatness 0.05 max' } })
    fireEvent.click(screen.getByRole('button', { name: /Add 2 characteristics/ }))
    nav('Enter readings')
    const bore = await screen.findByRole('textbox', { name: 'Bore, reading' })
    const flat = screen.getByRole('textbox', { name: 'Flatness, reading' })
    fireEvent.change(bore, { target: { value: '120.03' } })
    fireEvent.keyDown(bore, { key: 'Enter' })
    expect(screen.getByText(/misplaced decimal point\? 12.003 would fit/)).toBeTruthy()
    fireEvent.change(bore, { target: { value: '12.003' } })
    fireEvent.keyDown(bore, { key: 'Enter' })
    expect(document.activeElement).toBe(flat)
    fireEvent.change(flat, { target: { value: '0.06' } })
    expect(screen.getByText(/Out of tolerance: 0.01 above/)).toBeTruthy()
    fireEvent.keyDown(flat, { key: 'Enter', ctrlKey: true })
    expect(screen.getByRole('status').textContent).toMatch(/Out of tolerance: 2/)
    expect(screen.getAllByRole('row')).toHaveLength(3 + 2) // entry grid (head + 2) + recent (head + 1)
    // A correction needs a name and a reason, and is kept beside the original.
    fireEvent.click(screen.getByRole('button', { name: 'Edit sample 1' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Flatness, reading' }), { target: { value: '0.04' } })
    fireEvent.click(screen.getByRole('button', { name: /Save corrections/ }))
    expect(screen.getByRole('status').textContent).toMatch(/who is correcting/)
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Sam' } })
    fireEvent.change(screen.getByPlaceholderText(/Misread the gauge/), { target: { value: 'Read the wrong dial' } })
    fireEvent.click(screen.getByRole('button', { name: /Save corrections/ }))
    expect(screen.getByText(/1 correction/)).toBeTruthy()
  })

  it('imports the sample CMM export into the machined part', async () => {
    render(<QualityLab />)
    fireEvent.click(await screen.findByRole('button', { name: /^Blank/ }))
    await screen.findByRole('textbox', { name: 'Balloon list' })
    nav('Import')
    fireEvent.click(await screen.findByRole('button', { name: 'Try a sample CMM export' }))
    expect(screen.getByRole('combobox', { name: 'What is Actual' }).value).toBe('value')
    fireEvent.change(screen.getByRole('spinbutton', { name: /Parts per sample/ }), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Import readings' }))
    expect(screen.getByRole('status').textContent).toMatch(/Imported 60 readings as 3 samples, and added 4 characteristics/)
  })

  it('teaches: every lesson has a body, and Try it opens the example on the right screen', async () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(10)
    for (const l of LESSONS) expect(l.body.length).toBeGreaterThan(300)
    render(<QualityLab />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start with lesson 1' }))
    const list = screen.getByRole('navigation', { name: 'Lessons' })
    fireEvent.click(within(list).getByRole('button', { name: /Capability: Cp, Cpk/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Open it' }))
    expect(await screen.findByText('Overall length', { selector: '.ql-title' })).toBeTruthy()
    expect(screen.getByText('Cpk', { selector: 'small' })).toBeTruthy()
  })
})
