// How each window was last left, so it opens that way again: { [id]: { w, h, maximized } }. Local
// storage, unlike the open-window list: a lab maximized once stays maximized on every visit.
const PREFS_KEY = 'oc-window-prefs-v1'
export function readWindowPrefs(id) {
  try { const all = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); return all && typeof all === 'object' ? all[id] ?? null : null } catch { return null }
}
export function writeWindowPrefs(id, patch) {
  try {
    const all = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}
    all[id] = { ...all[id], ...patch }
    localStorage.setItem(PREFS_KEY, JSON.stringify(all))
  } catch { /* storage blocked: windows just open at their default size */ }
}
