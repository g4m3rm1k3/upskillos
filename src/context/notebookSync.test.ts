import { describe, expect, it } from 'vitest'
import {
  fitsInDocument, MAX_NOTEBOOK_DOC_BYTES, mergeNotebookDocuments, mergeNotebooks, mergeNotebookSeries, notebookDocument,
} from './notebookSync'

describe('mergeNotebookSeries', () => {
  it('keeps the newer working copy but never loses a passed challenge or a completion', () => {
    const local = { lessons: { a: { cells: ['local'], passed: [1], completed: false, updatedAt: 20 } } }
    const remote = { lessons: { a: { cells: ['remote'], passed: [2], completed: true, updatedAt: 10 } } }
    expect(mergeNotebookSeries(local, remote)).toEqual({
      collapsed: {},
      lessons: { a: { cells: ['local'], passed: [2, 1], completed: true, updatedAt: 20 } },
    })
  })

  it('keeps lessons only one side has', () => {
    const m = mergeNotebookSeries({ lessons: { a: { updatedAt: 1 } } }, { lessons: { b: { updatedAt: 2 } } })
    expect(Object.keys(m!.lessons!).sort()).toEqual(['a', 'b'])
  })

  it('handles a missing side', () => {
    expect(mergeNotebookSeries(null, null)).toBeNull()
    expect(mergeNotebookSeries({ lessons: {} }, null)).toEqual({ lessons: {} })
  })
})

describe('mergeNotebooks', () => {
  it('keeps every notebook and the newer copy of each', () => {
    const local = { n1: { id: 'n1', name: 'mine', updatedAt: 5 }, n2: { id: 'n2', updatedAt: 1 } }
    const remote = { n1: { id: 'n1', name: 'cloud', updatedAt: 9 }, n3: { id: 'n3', updatedAt: 1 } }
    const m = mergeNotebooks(local, remote)!
    expect(Object.keys(m).sort()).toEqual(['n1', 'n2', 'n3'])
    expect(m.n1.name).toBe('cloud')
  })
})

describe('notebook document', () => {
  it('stores each key as JSON text and leaves out empty ones', () => {
    const store: Record<string, string> = { 'oc-notebook-series': '{"lessons":{}}', 'oc-notebook-lab': '{}' }
    expect(notebookDocument(k => store[k] ?? null)).toEqual({ 'oc-notebook-series': '{"lessons":{}}' })
  })

  it('knows when it is too big for one Firestore document', () => {
    expect(fitsInDocument({ k: 'x'.repeat(1000) })).toBe(true)
    expect(fitsInDocument({ k: 'x'.repeat(MAX_NOTEBOOK_DOC_BYTES + 1) })).toBe(false)
  })

  it('merges a cloud copy into this device and says whether the cloud needs the result', () => {
    const local = { 'oc-notebook-lab': JSON.stringify({ n1: { id: 'n1', updatedAt: 2 } }) }
    const remote = { 'oc-notebook-lab': JSON.stringify({ n2: { id: 'n2', updatedAt: 1 } }), _syncedAt: 5 }
    const { merged, changed } = mergeNotebookDocuments(local, remote)
    expect(Object.keys(JSON.parse(merged['oc-notebook-lab'])).sort()).toEqual(['n1', 'n2'])
    expect(changed).toBe(true)
    // Nothing new on this device: the cloud copy is already right.
    expect(mergeNotebookDocuments({}, remote).changed).toBe(false)
  })

  it('ignores a corrupt value instead of failing the sign-in', () => {
    const { merged } = mergeNotebookDocuments({ 'oc-notebook-lab': 'not json' }, { 'oc-notebook-lab': JSON.stringify({ a: { updatedAt: 1 } }) })
    expect(JSON.parse(merged['oc-notebook-lab'])).toEqual({ a: { updatedAt: 1 } })
  })
})
