// Projects: several designs kept in the browser, each with everything that belongs to it (its
// tables, sample rows, seed scripts and the Docs tab's document). One list of names and dates,
// and one stored design per project, so switching loads only the one you open.
// The store is localStorage in the app; tests pass a Map-backed stand-in.
const PREFIX = 'upskillos.schema-studio'
const INDEX = `${PREFIX}.projects`
const CURRENT = `${PREFIX}.project-current`
const LEGACY = `${PREFIX}.v1` // the single design saved before projects existed
const keyOf = id => `${PREFIX}.project.${id}`

const read = (store, key, fallback) => {
  try { return JSON.parse(store.getItem(key)) ?? fallback } catch { return fallback }
}
const newId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function listProjects(store = localStorage) {
  return read(store, INDEX, []).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
}

function writeIndex(store, list) { store.setItem(INDEX, JSON.stringify(list)) }

export function loadProject(id, store = localStorage) {
  const d = read(store, keyOf(id), null)
  return d && Array.isArray(d.tables) ? d : null
}

// Saves a project's design. Throws if the browser's storage is full.
export function saveProject(id, design, store = localStorage) {
  store.setItem(keyOf(id), JSON.stringify(design))
  const now = new Date().toISOString()
  writeIndex(store, read(store, INDEX, []).map(p => (p.id === id ? { ...p, updatedAt: now } : p)))
}

export function createProject(name, design, store = localStorage) {
  const id = newId()
  const taken = new Set(read(store, INDEX, []).map(p => p.name))
  let unique = name || 'Untitled project'
  for (let i = 2; taken.has(unique); i++) unique = `${name} (${i})`
  store.setItem(keyOf(id), JSON.stringify(design))
  writeIndex(store, [...read(store, INDEX, []), { id, name: unique, updatedAt: new Date().toISOString() }])
  return id
}

export function renameProject(id, name, store = localStorage) {
  writeIndex(store, read(store, INDEX, []).map(p => (p.id === id ? { ...p, name } : p)))
}

export function deleteProject(id, store = localStorage) {
  store.removeItem(keyOf(id))
  store.removeItem(versionsKey(id))
  writeIndex(store, read(store, INDEX, []).filter(p => p.id !== id))
}

// ── Earlier versions ────────────────────────────────────────────────────────
// A safety net: copies of each project kept in the browser. One when it is opened, then at
// most one every ten minutes while it changes, and one before anything that replaces a lot
// (running SQL). The newest 12 are kept, within about 1.5 MB, oldest dropped first.
const versionsKey = id => `${keyOf(id)}.versions`
const KEEP = 12
const GAP = 10 * 60 * 1000
const MAX_CHARS = 1_500_000

export const listVersions = (id, store = localStorage) => read(store, versionsKey(id), [])

export function keepVersion(id, design, { force = false, now = Date.now() } = {}, store = localStorage) {
  const list = listVersions(id, store)
  const last = list[0]
  if (!force && last && now - Date.parse(last.at) < GAP) return false
  if (last && JSON.stringify(last.design) === JSON.stringify(design)) return false
  let next = [{ at: new Date(now).toISOString(), design }, ...list].slice(0, KEEP)
  while (next.length > 1 && JSON.stringify(next).length > MAX_CHARS) next = next.slice(0, -1)
  while (next.length) {
    try { store.setItem(versionsKey(id), JSON.stringify(next)); return true } catch { next = next.slice(0, -1) }
  }
  return false
}

export const setCurrentProject = (id, store = localStorage) => store.setItem(CURRENT, id)

// The project to open: the last one used. The first time, the design saved before projects
// existed becomes the first project, so nothing is lost; with nothing at all, a new empty one.
export function openLastProject(emptyDesign, { nameOf = () => 'My project' } = {}, store = localStorage) {
  let list = read(store, INDEX, [])
  if (!list.length) {
    const legacy = read(store, LEGACY, null)
    const design = legacy && Array.isArray(legacy.tables) ? legacy : emptyDesign()
    createProject(nameOf(design), design, store)
    list = read(store, INDEX, [])
  }
  const want = store.getItem(CURRENT)
  const pick = list.find(p => p.id === want) || [...list].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0]
  const design = loadProject(pick.id, store) || emptyDesign()
  setCurrentProject(pick.id, store)
  return { id: pick.id, design }
}
