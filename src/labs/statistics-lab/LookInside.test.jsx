// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LookInside } from './LookInside.jsx'
import { KEY, readProgress } from './storage.js'

// What the X-ray answers for this program (pyguide.test.js runs the real one).
const CODE = "import pandas as pd\nm = df['km'].mean()"
const column = { kind: 'table', type: 'Series', size: '2 values', dtype: 'int64', cols: ['km'], index: ['0', '1'], rows: [['40'], ['60']], more: 0, wide: 0 }
const answer = {
  error: null,
  lines: [{ line: 1, endLine: 1, kind: 'Import', stores: [] }, { line: 2, endLine: 2, kind: 'Assign', stores: ['m'] }],
  steps: [
    { id: 2, line: 2, endLine: 2, col: 4, endCol: 6, op: 'name', name: 'df', times: 1, value: { kind: 'table', type: 'DataFrame', size: '2 rows × 1 columns', cols: ['km'], index: ['0', '1'], rows: [['40'], ['60']], more: 0, wide: 0 } },
    { id: 1, line: 2, endLine: 2, col: 4, endCol: 12, op: 'index', name: 'name', times: 1, value: column },
    { id: 0, line: 2, endLine: 2, col: 4, endCol: 19, op: 'method', name: 'mean', kw: [], times: 1, value: { kind: 'value', type: 'number', text: '50.0' } },
  ],
}
vi.mock('./xray.js', () => ({ xray: vi.fn(async () => answer) }))
beforeEach(() => localStorage.clear())
afterEach(cleanup)

const open = async () => { fireEvent.click(screen.getByRole('button', { name: /Look inside/ })); await screen.findByText('What comes out?') }

describe('Look inside', () => {
  it('steps through the pieces, hides each result until it is guessed, and says where it is stored', async () => {
    render(<LookInside code={CODE} notes={[{ code: "m = df['km'].mean()", meaning: 'The average distance.' }]} />)
    await open()
    expect(document.querySelector('mark').textContent).toBe("df['km']")
    expect(screen.getByText(/take out one column/)).toBeTruthy()
    expect(screen.queryByText('Comes out')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'a column of numbers' }))
    expect(screen.getByText('Comes out')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next piece →' }))
    expect(document.querySelector('mark').textContent).toBe("df['km'].mean()")
    fireEvent.click(screen.getByRole('button', { name: 'one number' }))
    expect(screen.getByText('50.0')).toBeTruthy()
    expect(screen.getByText(/2 in a row/)).toBeTruthy()
    expect(screen.getByText('The average distance.')).toBeTruthy()
  })
  it('says what a wrong guess should have been, and shows everything when guessing is off', async () => {
    render(<LookInside code={CODE} />)
    await open()
    const options = [...document.querySelectorAll('.st-xr-ask button')]
    fireEvent.click(options.find(b => b.textContent !== 'a column of numbers'))
    expect(screen.getByRole('status').textContent).toContain('It gives a column of numbers')
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Next piece →' }))
    expect(screen.getByText('50.0')).toBeTruthy()
  })
  it('explains a line with no pieces, moves with the arrow keys, and closes when the code changes', async () => {
    const { rerender } = render(<LookInside code={CODE} />)
    await open()
    fireEvent.keyDown(screen.getByRole('region', { name: 'Look inside the code' }), { key: 'ArrowLeft' })
    expect(screen.getByText(/tables of data.*called pd/)).toBeTruthy()
    rerender(<LookInside code={`${CODE}\n`} />)
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Look inside the code' })).toBeNull())
  })
})

it('moves progress saved before the account sync to the synced key, once', () => {
  localStorage.setItem('upskillos.statistics-lab.v1', JSON.stringify({ current: 'stat-center', done: { 'stat-center': { at: '1', assisted: false } } }))
  localStorage.setItem(KEY, JSON.stringify({ done: { 'stat-spread': { at: '2', assisted: false } } }))
  expect(Object.keys(readProgress().done).sort()).toEqual(['stat-center', 'stat-spread'])
  expect(localStorage.getItem('upskillos.statistics-lab.v1')).toBeNull()
  expect(Object.keys(JSON.parse(localStorage.getItem(KEY)).done)).toHaveLength(2)
})
