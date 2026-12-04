// Cloud backup for Notebook Lab work: series progress and typed cells (`oc-notebook-series`) and the
// learner's own notebooks (`oc-notebook-lab`).
//
// These used to be local only, while sign-out removes every `oc-*` key (AuthContext
// clearAllAppData), so signing out deleted them for good. They are kept in their own Firestore
// document, users/<uid>/appData/notebooks, apart from the main snapshot: notebooks can be large and
// a document holds at most 1 MB. Values are stored as JSON text, which sidesteps Firestore's rules
// on nested arrays. If the backup does not fit or fails, sign-out leaves them on this device instead
// of deleting them.

export const NOTEBOOK_SYNC_KEYS = ['oc-notebook-series', 'oc-notebook-lab'] as const
export type NotebookSyncKey = typeof NOTEBOOK_SYNC_KEYS[number]

/** Firestore's limit is 1,048,576 bytes per document; leave room for field names and metadata. */
export const MAX_NOTEBOOK_DOC_BYTES = 1_000_000

interface SeriesLesson { passed?: (string | number)[]; completed?: boolean; updatedAt?: number; [k: string]: unknown }
interface SeriesState { collapsed?: Record<string, boolean>; lessons?: Record<string, SeriesLesson> }
interface Notebook { id?: string; updatedAt?: number; [k: string]: unknown }

/**
 * Series progress from two devices. Per lesson, the newer working copy wins, but passed
 * challenges are united and completion is never undone, so no progress is lost.
 */
export function mergeNotebookSeries(local: SeriesState | null, remote: SeriesState | null): SeriesState | null {
  if (!local) return remote
  if (!remote) return local
  const lessons: Record<string, SeriesLesson> = { ...(remote.lessons ?? {}) }
  for (const [id, l] of Object.entries(local.lessons ?? {})) {
    const r = lessons[id]
    if (!r) { lessons[id] = l; continue }
    const newer = (l.updatedAt ?? 0) >= (r.updatedAt ?? 0) ? l : r
    lessons[id] = {
      ...newer,
      passed: [...new Set([...(r.passed ?? []), ...(l.passed ?? [])])],
      completed: !!(r.completed || l.completed),
      updatedAt: Math.max(l.updatedAt ?? 0, r.updatedAt ?? 0),
    }
  }
  return { collapsed: { ...(remote.collapsed ?? {}), ...(local.collapsed ?? {}) }, lessons }
}

/** The learner's own notebooks from two devices: every notebook kept, the newer copy of each. */
export function mergeNotebooks(local: Record<string, Notebook> | null, remote: Record<string, Notebook> | null): Record<string, Notebook> | null {
  if (!local) return remote
  if (!remote) return local
  const out = { ...remote }
  for (const [id, nb] of Object.entries(local)) {
    if (!out[id] || (nb.updatedAt ?? 0) >= (out[id].updatedAt ?? 0)) out[id] = nb
  }
  return out
}

export const NOTEBOOK_MERGE: Record<NotebookSyncKey, (l: never, r: never) => unknown> = {
  'oc-notebook-series': mergeNotebookSeries as (l: never, r: never) => unknown,
  'oc-notebook-lab': mergeNotebooks as (l: never, r: never) => unknown,
}

/** The document to store: each key's value as JSON text. Empty keys are left out. */
export function notebookDocument(read: (key: string) => string | null): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of NOTEBOOK_SYNC_KEYS) {
    const raw = read(key)
    if (raw != null && raw !== '' && raw !== '{}') out[key] = raw
  }
  return out
}

export function fitsInDocument(docData: Record<string, string>): boolean {
  let bytes = 0
  for (const [k, v] of Object.entries(docData)) bytes += k.length + new TextEncoder().encode(v).length
  return bytes <= MAX_NOTEBOOK_DOC_BYTES
}

const parse = (s: unknown) => {
  if (typeof s !== 'string') return null
  try { return JSON.parse(s) } catch { return null }
}

/**
 * Merge what the cloud holds into this device's copy. Returns the merged JSON text per key to write
 * locally, and whether the cloud copy needs updating.
 */
export function mergeNotebookDocuments(
  local: Record<string, string>,
  remote: Record<string, unknown> | null,
): { merged: Record<string, string>; changed: boolean } {
  const merged: Record<string, string> = {}
  let changed = false
  for (const key of NOTEBOOK_SYNC_KEYS) {
    const value = NOTEBOOK_MERGE[key](parse(local[key]) as never, parse(remote?.[key]) as never)
    if (value == null) continue
    merged[key] = JSON.stringify(value)
    if (merged[key] !== remote?.[key]) changed = true
  }
  return { merged, changed }
}
