// v2: the guided sprints (curriculum/guided/). Progress saved by the old four-step flow (v1) is
// not carried over: its sprints, steps and answers no longer exist.
const STORAGE_KEY = 'upskillos.database-lab.v2'

export const SKILLS = [
  { id: 'requirements', label: 'Requirements', short: 'Req' },
  { id: 'keys', label: 'Primary keys & constraints', short: 'Keys' },
  { id: 'relationships', label: 'Relationships & foreign keys', short: 'Rel' },
  { id: 'normalization', label: 'Normalisation (1NF–3NF)', short: 'NF' },
  { id: 'sql', label: 'Writing SQL', short: 'SQL' },
  { id: 'queries', label: 'Joins & reports', short: 'Joins' },
  { id: 'integrity', label: 'CHECK & transactions', short: 'ACID' },
  { id: 'security', label: 'Injection & permissions', short: 'Sec' },
  { id: 'stakeholders', label: 'Stakeholders & goals', short: 'Who' },
  { id: 'processes', label: 'Processes & the CRUD map', short: 'CRUD' },
  { id: 'rules', label: 'Business rules', short: 'Rules' },
  { id: 'document', label: 'Design document & traceability', short: 'Doc' },
]

export function defaultState() {
  return {
    currentSprintId: 'sprint-1',
    // Per-sprint progress: { [sprintId]: { completed, rescued, guided: GuidedSprint's saved state } }
    sprints: {},
    // Per-skill mastery: 'untested' | 'debt' | 'proven'
    mastery: Object.fromEntries(SKILLS.map((s) => [s.id, 'untested'])),
  }
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    return {
      ...defaultState(),
      ...parsed,
      mastery: { ...defaultState().mastery, ...(parsed.mastery || {}) },
    }
  } catch {
    return defaultState()
  }
}

export function saveProgress(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function clearProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
  return defaultState()
}
