// @vitest-environment happy-dom
// Pins what the current OpenMAT studio does before it is replaced
// (docs/status/openmat-findings.md, "Next: the studio rebuild", step 1).
// The default script solves A\b, so the console, workspace and figure all
// have a known answer to check.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OpenMatStudio from './OpenMatStudio.jsx'

vi.mock('@monaco-editor/react', () => ({
  default: ({ value, onChange }) => <textarea aria-label="OpenMAT editor" value={value} onChange={e => onChange?.(e.target.value)} />,
}))
vi.mock('../../components/notebooks/FigureRenderer.jsx', () => ({
  default: ({ figureJson }) => <canvas aria-label="Rendered OpenMAT figure" data-figure={figureJson} />,
}))
vi.mock('../../components/tutor/TutorPanel.jsx', () => ({ default: () => null }))
vi.mock('../../context/GrapherContext.jsx', () => ({ useGrapher: () => ({ openGrapher: () => {} }) }))

afterEach(() => { cleanup(); localStorage.clear() })

const renderStudio = () => render(<MemoryRouter><OpenMatStudio /></MemoryRouter>)
const tab = name => screen.getAllByRole('button', { name: new RegExp(`^${name}$`) })[0]

describe('OpenMAT studio (current version)', () => {
  it('opens on the default script and runs it into console, workspace and figure', async () => {
    renderStudio()
    const editor = screen.getAllByLabelText('OpenMAT editor')[0]
    expect(editor.value).toContain('x = A \\ b')

    fireEvent.click(screen.getByRole('button', { name: /^Run$/ }))

    fireEvent.click(tab('Console'))
    // A = [1 2 3; 4 5 6; 7 8 10], b = [3; 3; 4]  =>  x = [-2; 1; 1]
    const consoleText = document.body.textContent
    expect(consoleText).toMatch(/x =\s+-2(\.0+)?\s+1(\.0+)?\s+1(\.0+)?/)

    fireEvent.click(tab('Workspace'))
    for (const name of ['A', 'b', 'x', 't', 'y', 'V', 'D', 'Q', 'R']) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0)
    }

    fireEvent.click(tab('Figure'))
    const figure = screen.getAllByLabelText('Rendered OpenMAT figure')[0]
    expect(figure.getAttribute('data-figure')).toContain('Damped Signal')
  })
})
