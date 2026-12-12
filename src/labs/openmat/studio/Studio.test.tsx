// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import Studio from './Studio'

// Monaco does not run in a test DOM: a textarea stands in, and Ctrl+Enter on it runs the section at line 1.
vi.mock('@monaco-editor/react', () => ({
  default: ({ value, onChange, options, onMount }: any) => {
    const keys: Record<string, () => void> = {}
    onMount?.({ addCommand: (k: number, f: () => void) => { keys[k] = f }, getPosition: () => ({ lineNumber: 1 }), getValue: () => value, getModel: () => null }, {
      KeyCode: { F5: 1, Enter: 2 }, KeyMod: { CtrlCmd: 4 }, editor: { setModelMarkers() {} }, MarkerSeverity: { Error: 8 },
    })
    return <textarea aria-label={options.ariaLabel} value={value} onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === 'F5') keys[1]?.(); if (e.key === 'Enter' && e.ctrlKey) keys[6]?.() }} />
  },
}))
vi.mock('../../../components/notebooks/FigureRenderer.jsx', () => ({
  default: ({ figureJson }: any) => <canvas aria-label="Rendered figure" data-figure={figureJson} />,
}))

vi.mock('../OpenMatGrapher3D.jsx', () => ({
  default: ({ launchConfig }: any) => <div aria-label="3-D viewer" data-config={JSON.stringify(launchConfig)} />,
}))

afterEach(() => { cleanup(); localStorage.clear() })

const log = () => screen.getByRole('log', { name: 'Command window output' })
const editor = () => screen.getByLabelText(/^Editor: /) as HTMLTextAreaElement
const workspaceNames = () => within(screen.getByRole('table', { name: 'Workspace' })).getAllByRole('row').slice(1).map(r => r.firstElementChild!.textContent)

describe('new OpenMAT studio', () => {
  it('runs the default script: console, workspace table and figure', () => {
    render(<Studio />)
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(log().textContent).toMatch(/x =\s+-2(\.0+)?\s+1(\.0+)?\s+1(\.0+)?/)
    expect(workspaceNames()).toEqual(expect.arrayContaining(['A', 'b', 'x', 't', 'y']))
    expect(screen.getByLabelText('Rendered figure').getAttribute('data-figure')).toContain('Damped Signal')
  })

  it('keeps the workspace for commands typed after a run', () => {
    render(<Studio />)
    fireEvent.keyDown(editor(), { key: 'F5' })
    const cmd = screen.getByLabelText('Command')
    fireEvent.change(cmd, { target: { value: 'r = A * x' } })
    fireEvent.keyDown(cmd, { key: 'Enter' })
    // A*x gives back b = [3; 3; 4]
    expect(log().textContent).toMatch(/>> r = A \* x\s*r =\s+3(\.0+)?\s+3(\.0+)?\s+4/)
    expect(workspaceNames()).toContain('r')
  })

  it('shows an error with what printed before it, and a link to the line', () => {
    render(<Studio />)
    fireEvent.change(editor(), { target: { value: "disp('first')\nq = nothing_here * 2;" } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(log().textContent).toContain('first')
    expect(log().textContent).toMatch(/nothing_here/)
    expect(screen.getByRole('button', { name: 'Go to line 2 of main.m' })).toBeTruthy()
  })

  it('runs a project with a function file, and lists files the script wrote', () => {
    render(<Studio />)
    fireEvent.click(screen.getByRole('button', { name: 'New script' }))
    fireEvent.change(editor(), { target: { value: 'function y = twice(x)\n  y = 2 * x;\nend' } })
    // the new file is untitled1.m; main.m calls it under that name
    fireEvent.click(screen.getByRole('button', { name: 'main.m' }))
    fireEvent.change(editor(), { target: { value: "v = untitled1(21)\nwritematrix([1 2; 3 4], 'out.csv');" } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(log().textContent).toMatch(/v =\s+42/)
    expect(within(screen.getByRole('list', { name: 'Files the script wrote' })).getByText(/out\.csv/)).toBeTruthy()
  })

  it('opens an example as its own main file and keeps the learner\'s script', () => {
    render(<Studio />)
    fireEvent.change(editor(), { target: { value: 'mine = 1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Examples ▾' }))
    fireEvent.change(screen.getByLabelText('Search examples'), { target: { value: 'matrix quick' } })
    fireEvent.click(within(screen.getByRole('list', { name: 'Examples' })).getByRole('button', { name: /Matrix Quick Start/ }))
    const files = within(screen.getByRole('list', { name: 'Project files' }))
    expect(files.getByRole('button', { name: 'matlab_matrix_quickstart.m' })).toBeTruthy()
    expect(files.getByRole('button', { name: 'main.m' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(log().textContent).toContain('run matlab_matrix_quickstart.m')
    // A = [4 -1 0; -1 4 -1; 0 -1 3], b = [15; 10; 10] solves to x = [5; 5; 5]
    expect(log().textContent).toMatch(/x =\s+5(\.0+)?\s+5(\.0+)?\s+5/)
  })

  it('shows a slider the script declared, and moving it reruns the script quietly', () => {
    render(<Studio />)
    fireEvent.change(editor(), { target: { value: "amp = slider('amp', 0, 5, 1, 2);\ny = amp * 10" } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(log().textContent).toMatch(/y =\s+20/)
    const slider = screen.getByLabelText('amp') as HTMLInputElement
    expect(slider.value).toBe('2')
    fireEvent.change(slider, { target: { value: '4' } })
    const yRow = within(screen.getByRole('table', { name: 'Workspace' })).getAllByRole('row').find(r => r.firstElementChild!.textContent === 'y')!
    expect(yRow.textContent).toContain('40')
    // the rerun does not add a second "run" line or its output to the console
    expect(log().textContent!.match(/run main\.m/g)).toHaveLength(1)
    expect(log().textContent).not.toMatch(/y =\s+40/)
  })

  it('draws surf in the 3-D viewer', async () => {
    render(<Studio />)
    fireEvent.change(editor(), { target: { value: '[X, Y] = meshgrid(-1:0.5:1);\nsurf(X, Y, X.^2 + Y.^2)' } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect((await screen.findByLabelText('3-D viewer')).getAttribute('data-config')).toBeTruthy()
  })

  it('runs only the %% section at the cursor with Ctrl+Enter', () => {
    render(<Studio />)
    fireEvent.change(editor(), { target: { value: "a = 5\n%% second\nb = 6" } })
    fireEvent.keyDown(editor(), { key: 'Enter', ctrlKey: true })
    expect(log().textContent).toMatch(/a =\s+5/)
    expect(log().textContent).not.toMatch(/b =/)
  })
})
