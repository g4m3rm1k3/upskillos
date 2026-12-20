import { describe, expect, it } from 'vitest'
import { createProject, deleteProject, listProjects, loadProject, openLastProject, renameProject, saveProject, setCurrentProject } from './projects.js'

const memory = () => {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}
const empty = () => ({ tables: [] })

describe('projects', () => {
  it('turns the design saved before projects existed into the first project', () => {
    const store = memory()
    const old = { tables: [{ id: 't1', name: 'pizza', columns: [], rows: [] }], docData: { header: { name: 'Assignment' } }, seeds: [{ id: 's', name: 'a.sql', sql: 'X;', on: true }] }
    store.setItem('upskillos.schema-studio.v1', JSON.stringify(old))
    const { id, design } = openLastProject(empty, { nameOf: d => d.docData.header.name }, store)
    expect(design).toEqual(old)
    expect(listProjects(store)).toEqual([expect.objectContaining({ id, name: 'Assignment' })])
  })

  it('keeps each project’s design, document and seeds apart, and reopens the last one used', () => {
    const store = memory()
    const a = openLastProject(empty, {}, store).id
    saveProject(a, { tables: [], docData: { header: { name: 'A' } } }, store)
    const b = createProject('Example', { tables: [{ id: 'x' }], seeds: [{ id: 's' }] }, store)
    setCurrentProject(b, store)
    expect(openLastProject(empty, {}, store).id).toBe(b)
    expect(loadProject(a, store).docData.header.name).toBe('A')
    expect(loadProject(b, store).seeds).toHaveLength(1)
    expect(createProject('Example', empty(), store) && listProjects(store).map(p => p.name).sort()).toEqual(['Example', 'Example (2)', 'My project'])
    renameProject(a, 'Pizza assignment', store)
    deleteProject(b, store)
    expect(loadProject(b, store)).toBeNull()
    expect(listProjects(store).map(p => p.name)).toContain('Pizza assignment')
  })
})
