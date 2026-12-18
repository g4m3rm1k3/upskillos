const STORAGE_KEY = 'upskillos.database-lab.v1'

export const SKILLS = [
  { id: 'requirements', label: 'Requirements', short: 'Req' },
  { id: 'keys', label: 'PK & FK Keys', short: 'Keys' },
  { id: '1nf', label: '1NF & M:N', short: '1NF' },
  { id: '3nf', label: '2NF & 3NF', short: '3NF' },
  { id: 'joins', label: 'SQL Joins & Reports', short: 'Joins' },
  { id: 'integrity', label: 'Constraints & ACID', short: 'ACID' },
  { id: 'security', label: 'SQLi & RBAC', short: 'Sec' },
]

export function defaultState() {
  return {
    currentSprintId: 'sprint-1',
    // Per-sprint progress: { [sprintId]: { completed, rescued, askedIds, sqlDraft, checksPassed, defenseAnswered } }
    sprints: {},
    // Per-skill mastery: 'untested' | 'debt' | 'proven'
    mastery: Object.fromEntries(SKILLS.map((s) => [s.id, 'untested'])),
    // Custom ERD card positions: { [sprintId]: { [tableName]: { x, y } } }
    erdPositions: {},
    // Mistake log: [{ sprintId, skill, message, at }]
    mistakes: [],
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
