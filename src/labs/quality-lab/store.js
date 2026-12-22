// Studies live in IndexedDB (a study with thousands of readings is too big for localStorage);
// where IndexedDB is missing (tests, some private windows) they live in memory for the session.
import { openDB } from 'idb'

const LAST = 'upskillos.quality-lab.last'
const memory = new Map()
let dbp = null
const hasIdb = () => typeof indexedDB !== 'undefined' && indexedDB !== null
const db = () => (dbp ??= openDB('upskillos-quality-lab', 1, { upgrade(d) { d.createObjectStore('studies', { keyPath: 'id' }) } }))

async function all() {
  if (!hasIdb()) return [...memory.values()]
  try { return await (await db()).getAll('studies') } catch { return [...memory.values()] }
}
export async function listStudies() {
  return (await all()).map(s => ({ id: s.id, name: s.name, template: s.template, updated: s.updated })).sort((a, b) => b.updated - a.updated)
}
export async function loadStudy(id) {
  if (!hasIdb()) return memory.get(id) ?? null
  try { return (await (await db()).get('studies', id)) ?? null } catch { return memory.get(id) ?? null }
}
export async function saveStudy(study) {
  memory.set(study.id, study)
  if (hasIdb()) { try { await (await db()).put('studies', study) } catch { /* memory keeps it for this session */ } }
  try { localStorage.setItem(LAST, study.id) } catch { /* private mode */ }
}
export async function deleteStudy(id) {
  memory.delete(id)
  if (hasIdb()) { try { await (await db()).delete('studies', id) } catch { /* nothing to delete */ } }
}
export const lastStudyId = () => { try { return localStorage.getItem(LAST) } catch { return null } }

// Column matchings are remembered across studies, keyed by the file's header row.
const MAPS = 'upskillos.quality-lab.column-maps'
export function rememberedMapping(signature) {
  try { return JSON.parse(localStorage.getItem(MAPS) || '{}')[signature] ?? null } catch { return null }
}
export function rememberMapping(signature, mapping) {
  try {
    const all = JSON.parse(localStorage.getItem(MAPS) || '{}')
    all[signature] = mapping
    localStorage.setItem(MAPS, JSON.stringify(all))
  } catch { /* not remembered */ }
}
