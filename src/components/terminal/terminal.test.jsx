// @vitest-environment happy-dom
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ShellTerminal from '../../courses/command-line-interface/viz/ShellTerminal.jsx'
import { PRACTICES } from '../../courses/command-line-interface/practices.js'

afterEach(cleanup)
const input = () => screen.getByLabelText('Terminal command')
const shown = () => screen.getByRole('log').textContent
const press = (key, options) => fireEvent.keyDown(input(), { key, ...options })
const write = (text) => fireEvent.change(input(), { target: { value: text } })
const type = (...lines) => { for (const line of lines) { write(line); press('Enter') } }

describe('the terminal window', () => {
  it('shows the output and the new prompt, and brings back earlier lines', () => {
    render(<ShellTerminal params={{ initialFiles: { 'src/app.js': 'let a = 1' } }} />)
    type('cd src', 'ls')
    expect(shown()).toContain('app.js')
    expect(shown()).toContain('user@upskill:~/src$')
    press('ArrowUp')
    press('ArrowUp')
    expect(input().value).toBe('cd src')
    press('ArrowDown')
    press('ArrowDown')
    expect(input().value).toBe('')
  })

  it('completes with Tab, and lets Tab move on when nothing is typed', () => {
    render(<ShellTerminal params={{ initialFiles: { 'notes.txt': 'milk', 'numbers.txt': '1' } }} />)
    write('cat not')
    press('Tab')
    expect(input().value).toBe('cat notes.txt ')
    write('cat n')
    press('Tab')
    expect(shown()).toContain('notes.txt  numbers.txt')
    write('')
    expect(press('Tab')).toBe(true)   // not prevented: the browser moves the focus
  })

  it('clears with clear and Ctrl+L, and drops a line with Ctrl+C', () => {
    render(<ShellTerminal />)
    type('echo one')
    press('l', { ctrlKey: true })
    expect(shown()).not.toContain('one')
    type('echo two', 'clear')
    expect(shown()).not.toContain('two')
    write('rm -r')
    press('c', { ctrlKey: true })
    expect(shown()).toContain('rm -r^C')
    expect(input().value).toBe('')
  })
})

describe('practice goals', () => {
  it('ticks them in order, shows a hint on request, and starts again with the files back', () => {
    const { goals, solution } = PRACTICES.deleting
    render(<ShellTerminal params={{ practice: 'deleting' }} />)
    const list = screen.getByLabelText('Goals')
    fireEvent.click(screen.getByText('Hint'))
    expect(list.textContent).toContain(goals[0].hint)
    solution.forEach((lines, i) => {
      type(...lines)
      expect(list.textContent).toContain(i === goals.length - 1 ? 'All goals reached' : `Goals: ${i + 1} of ${goals.length}`)
    })
    fireEvent.click(screen.getByText('Start again'))
    expect(list.textContent).toContain(`Goals: 0 of ${goals.length}`)
    type('ls')
    expect(shown()).toContain('temp.txt')
  })
})
