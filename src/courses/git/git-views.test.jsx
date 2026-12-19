// @vitest-environment happy-dom
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { runCommandLine } from '../../engines/git/commands'
import { GitRepository } from '../../engines/git/repository'
import { PRACTICES } from './practices/index.js'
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

  it('graph: its buttons push and fetch, and it draws remote branches and tags', () => {
    const params = { practice: 'remotes' }
    render(<><GitTerminal params={params} /><GitKrakenView params={params} /></>)
    fireEvent.click(screen.getByText('Push'))
    expect(screen.getByText(/new branch.*main -> main/s)).toBeTruthy()
    expect(screen.getByText('origin/main')).toBeTruthy()
    type('teammate', 'git tag v1')
    expect(screen.queryByText('Add team note 1')).toBeNull()
    fireEvent.click(screen.getByText('Fetch'))
    expect(screen.getByText('Add team note 1')).toBeTruthy()
    expect(screen.getByText('tag: v1')).toBeTruthy()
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

describe('the files of the editor', () => {
  const open = () => render(<GitWorkspace params={{ initialFiles: files }} />)
  const textarea = () => document.querySelector('textarea')
  const write = text => fireEvent.change(textarea(), { target: { value: text } })
  const choose = (file, item) => {
    fireEvent.contextMenu(screen.getAllByText(file)[0])
    fireEvent.click(screen.getByRole('menuitem', { name: new RegExp(item) }))
  }
  const rename = (from, to) => {
    choose(from, 'Rename')
    const input = screen.getByLabelText(`New name for ${from}`)
    fireEvent.change(input, { target: { value: to } })
    fireEvent.keyDown(input, { key: 'Enter' })
  }

  it('saves the file whose button was pressed, and the open file with Ctrl+S', () => {
    open()
    write('changed a')
    fireEvent.click(screen.getAllByText('b.txt')[0])
    write('changed b')
    fireEvent.click(screen.getByTitle('Save a.txt'))
    expect(screen.queryByTitle('Save a.txt')).toBeNull()
    expect(screen.getByTitle('Save b.txt')).toBeTruthy()
    fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })   // outside the editor: not its business
    expect(screen.getByTitle('Save b.txt')).toBeTruthy()
    fireEvent.keyDown(textarea(), { key: 's', ctrlKey: true })
    expect(screen.queryByTitle('Save b.txt')).toBeNull()
  })

  it('gives back a deleted file that was never committed', () => {
    open()
    write('only here')
    choose('a.txt', 'Delete')
    expect(textarea().value).toBe('two')
    fireEvent.click(screen.getByTitle('Restore file'))
    fireEvent.click(screen.getAllByText('a.txt')[0])
    expect(textarea().value).toBe('only here')
  })

  it('renames a file, but not over another one', () => {
    open()
    rename('a.txt', 'b.txt')
    expect(screen.getByRole('alert').textContent).toContain('already a file called b.txt')
    rename('a.txt', 'c.txt')
    expect(screen.queryByText('a.txt')).toBeNull()
    expect(textarea().value).toBe('one')
  })
})

describe('the editor during a conflict', () => {
  it('marks the file with !, and can finish the merge', () => {
    const params = { practice: 'conflicts', showStaging: true, showBranching: true }
    render(<><GitTerminal params={params} /><GitWorkspace params={params} /></>)
    type('git merge boss-fight')
    expect(screen.getAllByText('!').length).toBeGreaterThan(0)
    fireEvent.change(document.querySelector('textarea'), { target: { value: 'Dungeon Explorer\nWin: all keys, then the dragon.' } })
    fireEvent.click(screen.getAllByTitle(/^Save/)[0])
    fireEvent.click(screen.getByTitle('Stage this file'))
    expect(screen.queryByText('!')).toBeNull()
    fireEvent.change(screen.getByPlaceholderText(/Message/), { target: { value: 'Both' } })
    fireEvent.click(screen.getByText('✓ Commit'))
    type('git log --oneline')
    expect(screen.getByRole('log').textContent).toContain('Both')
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
