import { describe, expect, it } from 'vitest'
import { docsAt, ownDocs, summaryOf, type ProgramDocs } from './docsModel'
import type { TraceEvent } from './types'

const docs: ProgramDocs = {
  entries: [
    { name: 'App', kind: 'class', signature: '(root)', doc: '', own: true, file: 'app.py', line: 1, endLine: 9 },
    { name: 'App.login', kind: 'method', signature: '(self, name)', doc: 'Sign in.', own: true, file: 'app.py', line: 4, endLine: 9 },
    { name: 'Connection.execute', kind: 'method', signature: null, doc: 'Executes an SQL statement.', own: false, module: 'sqlite3' },
  ],
  calls: [{ file: 'app.py', from: 6, to: 7, code: 'conn.execute', entries: [2] }, { file: 'other.py', from: 6, to: 6, code: 'App', entries: [0] }],
}
const at = (line: number, name = 'login', type = 'statement_enter') =>
  ({ type, stepId: 0, sourceLocation: { line, file: 'app.py' }, stackSnapshot: [{ name, line, locals: {} }] }) as unknown as TraceEvent

describe('docsAt', () => {
  it('finds the function around a line and what any line of its statement calls', () => {
    const here = docsAt(docs, at(7))
    expect(here.inside?.name).toBe('App.login')
    expect(here.calls.map(c => [c.code, c.entry.name])).toEqual([['conn.execute', 'Connection.execute']])
    expect(docsAt(docs, at(8)).calls).toEqual([])
  })
  it('is inside the function when it is called, not when its def line runs', () => {
    expect(docsAt(docs, at(4, 'login', 'function_call')).inside?.name).toBe('App.login')
    expect(docsAt(docs, at(4, '(global)')).inside).toBeNull()
    expect(docsAt(docs, null)).toEqual({ inside: null, calls: [] })
  })
})

it('lists own code by file, and shortens a docstring to its first paragraph', () => {
  expect(ownDocs(docs).map(([file, entries]) => [file, entries.length])).toEqual([['app.py', 2]])
  expect(summaryOf('One\nline.\n\nMore.')).toEqual({ text: 'One line.', more: true })
  expect(summaryOf('Just this.')).toEqual({ text: 'Just this.', more: false })
})
