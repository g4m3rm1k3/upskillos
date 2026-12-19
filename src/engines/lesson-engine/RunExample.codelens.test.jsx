// @vitest-environment happy-dom
// C++ examples can't use the inline debugger (Python and JavaScript only); on the desktop app
// they offer "Trace in CodeLens" instead, which hands the code being shown to CodeLens.
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

vi.mock('@monaco-editor/react', () => ({
  default: ({ value, onChange }) => <textarea aria-label="editor" value={value} onChange={event => onChange(event.target.value)} />,
}))
vi.mock('../../context/ThemeContext.jsx', () => ({ useGlobalTheme: () => ({ themeStyles: {} }) }))

const { default: RunExample } = await import('./RunExample.tsx')

const ui = { bg0: '', bg1: '', bg2: '', border: '', txt1: '', txt2: '', hoverBg: '', hoverTx: '', btnBorder: '', primary: '' }
const cpp = { lang: 'cpp', code: 'int main() { int x = 1; return x; }' }
const py = { lang: 'python', code: 'x = 1' }
const show = (snippet, onOpenInCodeLens) =>
  render(<RunExample snippet={snippet} executor={vi.fn()} ui={ui} onOpenInCodeLens={onOpenInCodeLens} />)

afterEach(cleanup)

describe('Trace in CodeLens', () => {
  it('hands the C++ example, as edited, to CodeLens', () => {
    const open = vi.fn()
    show(cpp, open)
    fireEvent.change(screen.getByLabelText('editor'), { target: { value: 'int main() { return 2; }' } })
    fireEvent.click(screen.getByRole('button', { name: /Trace in CodeLens/ }))
    expect(open).toHaveBeenCalledWith('int main() { return 2; }', 'cpp')
  })

  it('replaces the Debug switch, which only works for Python and JavaScript', () => {
    show(cpp, vi.fn())
    expect(screen.queryByText('Debug')).toBeNull()
  })

  it('is not offered outside the desktop app', () => {
    show(cpp, undefined)
    expect(screen.queryByRole('button', { name: /Trace in CodeLens/ })).toBeNull()
  })

  it('leaves Python with its own inline debugger', () => {
    show(py, vi.fn())
    expect(screen.queryByRole('button', { name: /Trace in CodeLens/ })).toBeNull()
    expect(screen.getByText('Debug')).toBeTruthy()
  })
})
