// Projects kept in the browser, as Schema Studio keeps its own: a list of names and dates, and
// one stored document per project. The store is localStorage in the app; tests pass a stand-in.
// projectStore(prefix) gives the same functions for another studio (UML Studio uses it).
export function projectStore(PREFIX, idLetter = 'r') {
  const INDEX = `${PREFIX}.projects`
  const CURRENT = `${PREFIX}.project-current`
  const keyOf = id => `${PREFIX}.project.${id}`

  const read = (store, key, fallback) => {
    try { return JSON.parse(store.getItem(key)) ?? fallback } catch { return fallback }
  }
  const writeIndex = (store, list) => store.setItem(INDEX, JSON.stringify(list))
  const newId = () => `${idLetter}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

  const listProjects = (store = localStorage) => read(store, INDEX, []).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
  const loadProject = (id, store = localStorage) => read(store, keyOf(id), null)
  const setCurrentProject = (id, store = localStorage) => store.setItem(CURRENT, id)

  // Throws if the browser's storage is full.
  function saveProject(id, doc, store = localStorage) {
    store.setItem(keyOf(id), JSON.stringify(doc))
    const now = new Date().toISOString()
    writeIndex(store, read(store, INDEX, []).map(p => (p.id === id ? { ...p, updatedAt: now } : p)))
  }

  function createProject(name, doc, store = localStorage) {
    const id = newId()
    const taken = new Set(read(store, INDEX, []).map(p => p.name))
    const base = name || 'Untitled project'
    let unique = base
    for (let i = 2; taken.has(unique); i++) unique = `${base} (${i})`
    store.setItem(keyOf(id), JSON.stringify(doc))
    writeIndex(store, [...read(store, INDEX, []), { id, name: unique, updatedAt: new Date().toISOString() }])
    setCurrentProject(id, store)
    return id
  }

  const renameProject = (id, name, store = localStorage) => writeIndex(store, read(store, INDEX, []).map(p => (p.id === id ? { ...p, name } : p)))

  function deleteProject(id, store = localStorage) {
    store.removeItem(keyOf(id))
    writeIndex(store, read(store, INDEX, []).filter(p => p.id !== id))
  }

  // The project to open: the last one used, or a new empty one the first time.
  function openLastProject(emptyDoc, store = localStorage) {
    let list = read(store, INDEX, [])
    if (!list.length) {
      createProject('My project', emptyDoc(), store)
      list = read(store, INDEX, [])
    }
    const want = store.getItem(CURRENT)
    const pick = list.find(p => p.id === want) || listProjects(store)[0]
    setCurrentProject(pick.id, store)
    return { id: pick.id, doc: loadProject(pick.id, store) || emptyDoc() }
  }

  return { listProjects, loadProject, setCurrentProject, saveProject, createProject, renameProject, deleteProject, openLastProject }
}

export const { listProjects, loadProject, setCurrentProject, saveProject, createProject, renameProject, deleteProject, openLastProject } = projectStore('upskillos.requirements-studio')
