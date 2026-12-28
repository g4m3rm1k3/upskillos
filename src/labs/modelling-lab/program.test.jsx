// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ModellingLab from './index.jsx'
import { readProgress, saveOpen, saveProgress } from './progress.js'
import { runProgram } from './python.js'

vi.mock('./python.js', () => ({ runProgram: vi.fn() }))
vi.mock('../statistics-lab/Code.jsx', () => ({ PyEditor: ({ label, code, onChange }) => <textarea aria-label={label} value={code} onChange={event => onChange(event.target.value)} /> }))

const click = (name) => fireEvent.click(screen.getByRole('button', { name }))
const open = async (at, more) => {
  saveProgress('temperature', { at, ...more }); render(<ModellingLab />)
  const editor = await screen.findByLabelText('bottle.py'), start = screen.queryByRole('button', { name: 'Now build it' })
  if (start) fireEvent.click(start)
  return editor
}
const say = (grade, more) => runProgram.mockResolvedValue({ output: '', figures: [], grade, ...more })

describe('the program on the page', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('goes on only when the task is right, and keeps the program for the next step', async () => {
    const editor = await open('graph')
    expect(editor.value).toContain('# ▼ Steps 1 and 2: write below this line')
    fireEvent.change(editor, { target: { value: '# ▼ Steps 1 and 2: write below this line\ntemperature = [10]' } })
    say({ right: false, say: 'You have 1 temperatures.' }); click('▶ Run')
    await screen.findByText('You have 1 temperatures.')
    expect(readProgress('temperature').coded).toEqual({})
    say({ right: true, say: 'Nothing appeared, and that\'s right.' }); click('▶ Run')
    await screen.findByText(/Nothing appeared/)
    expect(readProgress('temperature').coded).toEqual({ data: true })
    click('Next: Draw them')
    expect(screen.getByText('Task 2 of 5')).toBeTruthy()
    expect(editor.value).toContain('temperature = [10]\n\n# ▼ Steps 2 and 3: write below this line')
    expect(editor.value.startsWith('# ▼ Step 1: write below this line\n\n\ntemperature')).toBe(true)
    fireEvent.change(editor, { target: { value: 'temperature = [10]' } })
    click('Practice')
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
    click(/^Task 1/)
    expect(screen.getByLabelText('bottle.py').value).toBe('print(42)')
    expect(screen.getByLabelText('Printed').textContent).toBe('42')
  })

  it('shows the reading, one task or the practice, never together', async () => {
    saveProgress('temperature', { at: 'graph' }); render(<ModellingLab />)
    await screen.findByLabelText('bottle.py')
    expect(screen.getByRole('heading', { level: 1, name: 'See the measurements' })).toBeTruthy()
    expect(screen.queryByText('Your turn')).toBeNull()
    click('Now build it')
    expect(screen.queryByText('See the measurements', { selector: 'h1' })).toBeNull()
    expect(screen.getByText('Example')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Your task' }).querySelectorAll('ol > li')).toHaveLength(3)
    expect(screen.getByRole('button', { name: /^Task 3/ }).disabled).toBe(true)
    click('Practice')
    expect(screen.getByText('Your turn')).toBeTruthy()
    expect(screen.queryByText('Example')).toBeNull()
  })

  it('puts the graph or the numbers that the task is about on top', async () => {
    saveProgress('heat', { at: 'amount' }); saveOpen('heat'); render(<ModellingLab />)
    await screen.findByLabelText('water.py')
    click('Now build it')
    say({ right: true, say: 'Good.' }, { figures: ['a', 'b'], alts: ['first', 'second'], output: '4.2' }); click('▶ Run')
    await screen.findByAltText('second')
    expect([...document.querySelectorAll('.ml-out h3')].map(h => h.textContent)).toEqual(['Graph 2 of 2', 'Graph 1 of 2', 'Printed'])
  })

  it('shows an error with what it means, and gives help in steps', async () => {
    const editor = await open('graph')
    runProgram.mockResolvedValue({ output: '', figures: [], error: 'line 1\nNameError: name \'x\' is not defined', plain: 'Python doesn\'t know that name.' })
    click('▶ Run')
    await screen.findByText(/know that name/)
    click(/a hint/); click('Show me the lines'); click(/Replace my program/)
    expect(editor.value).toContain('pressure = [93.6, 98.0')
    expect(screen.getByText(/nothing to add/)).toBeTruthy()
  })

  it('counts the step as done only with both the program and the problems', async () => {
    await open('graph', { practice: { axes: true }, coded: { data: true, scatter: true, labels: true, whole: true } })
    click('✓ Practice')
    expect(screen.getByText(/Finish the program/)).toBeTruthy()
    expect(screen.getByText(/1 of 5 tasks to go/)).toBeTruthy()
    click('Go to it')
    say({ right: true, say: 'Good.' }); click('▶ Run')
    fireEvent.click(await screen.findByRole('button', { name: 'Next: Practice' }))
    expect(screen.queryByText(/Finish the program/)).toBeNull()
    expect(screen.queryByText(/tasks to go/)).toBeNull()
  })
})
