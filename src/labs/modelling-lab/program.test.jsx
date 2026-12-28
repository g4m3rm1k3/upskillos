// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ModellingLab from './index.jsx'
import { readProgress, saveOpen, saveProgress } from './progress.js'
import { runProgram } from './python.js'

vi.mock('./python.js', () => ({ runProgram: vi.fn() }))
vi.mock('../statistics-lab/Code.jsx', () => ({ PyEditor: ({ label, code, onChange }) => <textarea aria-label={label} value={code} onChange={event => onChange(event.target.value)} /> }))

const open = (at, more) => { saveProgress('temperature', { at, ...more }); render(<ModellingLab />); return screen.findByLabelText('bottle.py') }
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))
const say = (grade, more) => runProgram.mockResolvedValue({ output: '', figures: [], grade, ...more })

describe('the program on the page', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('goes on only when the task is right, and keeps the program for the next step', async () => {
    const editor = await open('graph')
    fireEvent.change(editor, { target: { value: 'temperature = [10]' } })
    say({ right: false, say: 'You have 1 temperatures.' }); click('▶ Run')
    await screen.findByText('You have 1 temperatures.')
    expect(readProgress('temperature').coded).toEqual({})
    say({ right: true, say: 'Nothing appeared, and that\'s right.' }); click('▶ Run')
    await screen.findByText(/Nothing appeared/)
    expect(readProgress('temperature').coded).toEqual({ data: true })
    click('Next: Draw them')
    expect(screen.getByText('Your program · 2 of 5')).toBeTruthy()
    click(/^Next: Find the rule/)
    expect((await screen.findByLabelText('bottle.py')).value).toBe('temperature = [10]')
  })

  it('preserves code and output while switching workspace views', async () => {
    const editor = await open('graph')
    fireEvent.change(editor, { target: { value: 'print(42)' } })
    say(null, { output: '42' })
    click('▶ Run')
    await screen.findByText('42')
    click('Hide guide')
    click('Expand')
    expect(screen.queryByRole('textbox', { name: 'bottle.py' })).toBeNull()
    fireEvent.keyDown(screen.getByRole('button', { name: 'Restore' }), { key: 'Escape' })
    click('Show guide')
    click('Practice')
    expect(screen.getByLabelText('bottle.py').value).toBe('print(42)')
    expect(screen.getByLabelText('Printed').textContent).toBe('42')
  })

  it('shows the graph or the numbers that the task is about', async () => {
    saveProgress('heat', { at: 'amount' }); saveOpen('heat'); render(<ModellingLab />)
    await screen.findByLabelText('water.py')
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () { return { top: this.alt === 'second' ? 500 : 0 } })
    say({ right: true, say: 'Good.' }, { figures: ['a', 'b'], alts: ['first', 'second'], output: '4.2' }); click('▶ Run')
    await screen.findByAltText('second')
    expect(screen.getByRole('region', { name: 'Python output' }).scrollTop).toBe(492)
    vi.restoreAllMocks()
  })

  it('shows an error with what it means, and gives help in steps', async () => {
    const editor = await open('graph')
    runProgram.mockResolvedValue({ output: '', figures: [], error: 'line 1\nNameError: name \'x\' is not defined', plain: 'Python doesn\'t know that name.' })
    click('▶ Run')
    await screen.findByText(/know that name/)
    click(/a hint/); click('Show me the lines'); click(/Replace my program/)
    expect(editor.value).toContain('pressure = [93.6, 98.0')
  })

  it('counts the step as done only with both the program and the problems', async () => {
    await open('graph', { practice: { axes: true }, coded: { data: true, scatter: true, labels: true, whole: true } })
    expect(screen.getByText(/Finish the program/)).toBeTruthy()
    say({ right: true, say: 'Good.' }); click('▶ Run')
    fireEvent.click(await screen.findByRole('button', { name: 'Done with this part' }))
    expect(screen.queryByText(/Finish the program/)).toBeNull()
    expect(screen.getByText('This part of your program works')).toBeTruthy()
  })
})
