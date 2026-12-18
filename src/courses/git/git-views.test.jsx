// @vitest-environment happy-dom
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { runCommandLine } from '../../engines/git/commands'
import { GitRepository } from '../../engines/git/repository'
import { PRACTICES } from './practices.js'
import GitKrakenView from './viz/GitKrakenView.jsx'
import GitTerminal from './viz/GitTerminal.jsx'
import GitWorkspace from './viz/GitWorkspace.jsx'

afterEach(cleanup)
const files = { 'a.txt': 'one', 'b.txt': 'two' }
const type = (...commands) => {
  const input = screen.getByLabelText('Terminal command')
  for (const command of commands) {
    fireEvent.change(input, { target: { value: command } })
    fireEvent.keyDown(input, { key: 'Enter' })
  }
}

describe('the Git views', () => {
  it('terminal: shows what a command prints, and recalls earlier commands', () => {
    render(<GitTerminal params={{ initialFiles: files }} />)
    type('git add .', 'git commit -m "start"', 'git status')
    expect(screen.getByRole('log').textContent).toContain('nothing to commit, working tree clean')
    const input = screen.getByLabelText('Terminal command')
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(input.value).toBe('git commit -m "start"')
  })

  it('views with the same instanceId show the same repository, as it changes', () => {
    const params = { initialFiles: files, instanceId: 'shared-test', showBranching: true }
    render(<><GitTerminal params={params} /><GitWorkspace params={params} /><GitKrakenView params={params} /></>)
    type('git add .', 'git commit -m "Seen everywhere"', 'git branch side')
    expect(screen.getAllByText(/Seen everywhere/).length).toBeGreaterThan(2)
    expect(screen.getAllByText('side').length).toBeGreaterThan(1)
  })

  it('graph: lists the files a commit changed, by name', () => {
    render(<GitKrakenView params={{ initialFiles: files, instanceId: 'graph-test' }} />)
    const terminal = render(<GitTerminal params={{ initialFiles: files, instanceId: 'graph-test' }} />)
    const input = within(terminal.container).getByLabelText('Terminal command')
    for (const command of ['git add .', 'git commit -m "start"', 'echo three > c.txt', 'git add .', 'git commit -m "Add c"']) {
      fireEvent.change(input, { target: { value: command } })
      fireEvent.keyDown(input, { key: 'Enter' })
    }
    fireEvent.click(screen.getAllByText('Add c').find(node => !terminal.container.contains(node)))
    expect(screen.getByText('Files changed').parentElement.textContent).toBe('Files changedc.txt')
  })

  it('editor: commits every change, and keeps the files it did not touch', () => {
    render(<GitWorkspace params={{ initialFiles: files, instanceId: 'editor-test' }} />)
    render(<GitTerminal params={{ initialFiles: files, instanceId: 'editor-test' }} />)
    const commit = (text, message) => {
      if (text) fireEvent.change(document.querySelector('textarea'), { target: { value: text } })
      fireEvent.change(screen.getByPlaceholderText(/Message/), { target: { value: message } })
      fireEvent.click(screen.getByText('✓ Commit'))
    }
    commit(null, 'first')
    commit('changed', 'second')
    type('git ls-tree HEAD', 'git show HEAD:a.txt')
    expect(screen.getByRole('log').textContent).toMatch(/a\.txt[\s\S]*b\.txt[\s\S]*changed/)
  })
})

describe('practice goals', () => {
  it('ticks each goal as it is reached, in whichever view opened first, and starts again', () => {
    const { solution } = PRACTICES['undoing-changes']
    render(<><GitKrakenView params={{ practice: 'undoing-changes' }} /><GitTerminal params={{ practice: 'undoing-changes' }} /></>)
    const goals = screen.getByLabelText('Goals')
    expect(goals.textContent).toContain('Goals: 0 of 5')
    solution.forEach((commands, i) => {
      type(...commands)
      expect(goals.textContent).toContain(i === 4 ? 'All goals reached' : `Goals: ${i + 1} of 5`)
    })
    fireEvent.click(screen.getByText('Start again'))
    expect(goals.textContent).toContain('Goals: 0 of 5')
  })
})

// Every command a lesson asks for has to work in the terminal beside it.
describe('commands in the Git lessons', () => {
  const lessons = import.meta.glob('./1-git/*.js', { eager: true, import: 'default' })
  const terminalTexts = value => (Array.isArray(value) ? value.flatMap(terminalTexts)
    : value && typeof value === 'object' ? [...(value.id === 'GitTerminal' ? [value.mathBridge ?? ''] : []), ...Object.values(value).flatMap(terminalTexts)]
    : [])

  it.each(Object.entries(lessons))('%s', (_path, lesson) => {
    const commands = terminalTexts(lesson).flatMap(text => [...text.matchAll(/`(git [^`]+)`/g)].map(match => match[1]))
    for (const command of commands) {
      const git = new GitRepository()
      for (const step of ['echo hello > controls.txt', 'git add .', 'git commit -m "start"', 'git config alias.st status', 'git config alias.lg log']) runCommandLine(git, step)
      const printed = runCommandLine(git, command.replace(/<[a-z-]*hash>/g, 'HEAD')).lines.flat().map(part => part.text).join('\n')
      expect(printed, command).not.toMatch(/not a git command|command not found|usage:/)
    }
  })
})
