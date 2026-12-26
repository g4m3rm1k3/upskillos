// Copies the learner's work between this browser and their account (Firestore), and clears it on
// sign-out. The SYNC_KEYS list decides what is copied: add a key there, and how two devices' copies
// are joined to SYNC_MERGE_STRATEGIES in progressMigration.ts.

import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { mergeProgress, normalizeLessonProgress, SYNC_MERGE_STRATEGIES } from './progressMigration.ts'
import { writeLocalStorageKey } from '../hooks/useLocalStorage.js'
import { getLessonIdLookup } from '../courses/courseLoader.js'
import LESSON_ID_REPAIRS from '../data/lessonIdRepairs.json'
import { fitsInDocument, mergeNotebookDocuments, NOTEBOOK_SYNC_KEYS, notebookDocument } from './notebookSync.ts'

// ── Localhost guard ───────────────────────────────────────────────────────────
// Never write to production Firestore from a dev machine.
// Developers can comment this out intentionally if they need to test sync.
export const IS_LOCAL_ENV =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
   window.location.hostname === '127.0.0.1' ||
   window.location.hostname.endsWith('.local'))

// ── Keys that should follow the user across devices ───────────────────────────
// Keep this list small — only data that is meaningful to restore on a new device.
// Workspace files, scratch pads, and caches stay local only.
export const SYNC_KEYS = [
  'oc-progress',    // course lesson progress (checkpoints, quiz scores, reading %)
  'oc-paths',       // learning paths: the steps a learner marked as known
  'oc-calendar',    // calendar events + notification config
  'oc-health-v1',   // health tracker logs and profile
  'oc-rpg-data',    // RPG fitness progression, workout history
  'oc-pins',        // pinned lessons / tools
  'oc-theme',       // dark / light preference
  'oc-compass',     // goals, habits, notes, weekly reviews
  // Previously local-only and wiped on every sign-out with no backup ever
  // made — real user work/progress, not caches, so they belong here too.
  'open-calc-pinned-videos',  // pinned video ids
  'open-calc-video-progress', // per-video watch percent
  'open-calc-custom-videos',  // videos the learner added to a lesson
  'oc_formulas',              // saved formulas in Math OS
  'cnc_tool_libraries_v1',    // CNC mill/lathe tool definitions
  'rfl-completed-v2',         // robot-arm-lab mission completions
  'oc-backend-lab',           // Backend Lab: student's code files + saved API requests
  'oc-learning-time',         // Monty: total foreground learning time
  'oc-lesson-progress',       // Lesson Engine: completed "seriesId:level" set
  'vue-studio-v3:milestone-idx', // Vue Studio: furthest milestone reached (code files stay local-only)
  'oc-blog-read',             // Blog: slugs of posts already read
  'oc-dp-lab',                // Dynamic Programming lab: drafts, passes, quizzes, designs per lesson
  'oc-ml-foundations',        // ML Foundations lab: stages, checks, drafts and passes per lesson
  'oc-from-codes-up',         // From Codes Up lab: lessons passed (the code itself stays local)
  'oc-statistics-lab',        // Statistics Lab: challenges, hand work, quizzes, edited code per lesson
  'oc-lab-solved',            // exercise labs (useLabProgress.js): { labId: { exerciseId: solvedAt } }
]

// Timestamp we write to localStorage after every successful Firestore restore,
// so we can detect if the user has made local changes since their last sync.
const TS_KEY = '_oc_synced_ts'

// ── All app-owned keys — cleared on sign-out ──────────────────────────────────
const ALL_APP_KEYS_PREFIX = 'oc-'
const ALL_APP_KEYS_EXACT = [
  'open-calc-pinned-videos', 'open-calc-custom-videos', 'open-calc-video-progress',
  'openmat-documents', 'openmat-active-document-id',
  'oc_memory', 'oc_formulas',
  'cnc_tool_libraries_v1', 'csv4',
  'tetrisHighScore', 'ARKANOID_CUSTOM_LEVELS',
  'rfl-completed-v2', 'rfl-intro-seen',
  'universal-calc-recent-inputs',
  TS_KEY,
]

// ── Helpers ───────────────────────────────────────────────────────────────────
function safeJSON(raw) {
  if (raw == null) return null
  try { return JSON.parse(raw) } catch { return null }
}

// `keep`: keys to leave on this device, because their only copy is here (see signOut).
export function clearAllAppData(keep = []) {
  const toRemove = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith(ALL_APP_KEYS_PREFIX) && !keep.includes(key)) toRemove.push(key)
  }
  toRemove.forEach(k => localStorage.removeItem(k))
  ALL_APP_KEYS_EXACT.forEach(k => localStorage.removeItem(k))
}

function snapshotLocalStorage() {
  const data = {}
  for (const key of SYNC_KEYS) {
    const raw = localStorage.getItem(key)
    if (raw !== null) {
      data[key] = safeJSON(raw) ?? raw
    }
  }
  return data
}

// Firestore rejects `undefined` anywhere in a document. LocalStorage values
// are normally JSON-safe, but merge/migration code can produce optional
// object properties with an explicit undefined value. Strip those properties
// at the sync boundary so one malformed field cannot block every backup.
function firestoreSafe(value) {
  if (Array.isArray(value)) return value.map(item => item === undefined ? null : firestoreSafe(item))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, firestoreSafe(item)]),
    )
  }
  return value
}

function restoreToLocalStorage(data) {
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith('_')) continue // skip metadata fields like _syncedAt
    writeLocalStorageKey(key, value)
  }
}

function normalizeProgress(progress) {
  return normalizeLessonProgress(progress, getLessonIdLookup(), LESSON_ID_REPAIRS).migrated
}

// ── Firestore operations ──────────────────────────────────────────────────────
// Resolves true when this device's Notebook Lab work is in the cloud (or there is none).
export async function pushToFirestore(uid) {
  if (IS_LOCAL_ENV) return false // never write dev data to production
  const notebooks = pushNotebooks(uid).catch((e) => { console.warn('[Auth] notebook backup failed:', e); return false })
  const data = snapshotLocalStorage()
  if (data['oc-progress']) data['oc-progress'] = normalizeProgress(data['oc-progress'])
  if (Object.keys(data).length > 0) {
    const ref = doc(db, 'users', uid, 'appData', 'snapshot')
    await setDoc(ref, firestoreSafe({ ...data, _syncedAt: Date.now() }), { merge: true })
  }
  return notebooks
}

// Notebook Lab work lives in its own document (notebookSync.ts). The cloud copy is merged in before
// writing, so a second device's newer notebooks are kept rather than overwritten.
async function pushNotebooks(uid) {
  const local = notebookDocument((k) => localStorage.getItem(k))
  if (Object.keys(local).length === 0) return true
  const ref = doc(db, 'users', uid, 'appData', 'notebooks')
  const snap = await getDoc(ref)
  const { merged, changed } = mergeNotebookDocuments(local, snap.exists() ? snap.data() : null)
  if (!changed) return true
  if (!fitsInDocument(merged)) {
    console.warn('[Auth] Notebook Lab work is too large to back up; it stays on this device.')
    return false
  }
  await setDoc(ref, { ...merged, _syncedAt: Date.now() })
  return true
}

async function syncNotebooksOnSignIn(uid) {
  const ref = doc(db, 'users', uid, 'appData', 'notebooks')
  const snap = await getDoc(ref)
  const local = notebookDocument((k) => localStorage.getItem(k))
  const { merged, changed } = mergeNotebookDocuments(local, snap.exists() ? snap.data() : null)
  for (const [key, value] of Object.entries(merged)) localStorage.setItem(key, value)
  if (changed && fitsInDocument(merged)) await setDoc(ref, { ...merged, _syncedAt: Date.now() })
}

export async function syncOnSignIn(uid) {
  if (IS_LOCAL_ENV) {
    if (import.meta.env.DEV) {
      console.info('[Auth] Localhost — Firestore sync skipped to protect production data.')
    }
    return
  }

  // Independent of the main snapshot: a failure here must not stop progress from syncing.
  await syncNotebooksOnSignIn(uid).catch((e) => console.warn('[Auth] notebook sync error:', e))

  const ref = doc(db, 'users', uid, 'appData', 'snapshot')
  const snap = await getDoc(ref)
  const localTs = parseInt(localStorage.getItem(TS_KEY) ?? '0')

  if (snap.exists()) {
    const remote = snap.data()
    const remoteTs = remote._syncedAt ?? 0
    const toPushUp = {} // any key whose merge result differs from what Firestore already had

    // oc-progress — lesson-keyed union semantics (checkpoints unioned,
    // reading % takes the max, latest quiz attempt wins).
    const localProgress = safeJSON(localStorage.getItem('oc-progress'))
    const mergedProgress = normalizeProgress(mergeProgress(localProgress, remote['oc-progress'] ?? null))
    if (mergedProgress) {
      writeLocalStorageKey('oc-progress', mergedProgress)
      if (JSON.stringify(mergedProgress) !== JSON.stringify(remote['oc-progress'] ?? null)) {
        toPushUp['oc-progress'] = mergedProgress
      }
    }

    // Every other SYNC_KEY with a known merge strategy (see
    // progressMigration.js's SYNC_MERGE_STRATEGIES) — merging is always
    // safe regardless of which side is "newer," unlike an overwrite, so
    // these don't need the remoteTs/localTs comparison at all.
    for (const key of SYNC_KEYS) {
      if (key === 'oc-progress') continue
      const strategy = SYNC_MERGE_STRATEGIES[key]
      if (!strategy) continue
      const localVal = safeJSON(localStorage.getItem(key))
      const remoteVal = remote[key] ?? null
      if (localVal == null && remoteVal == null) continue
      const merged = strategy(localVal, remoteVal)
      writeLocalStorageKey(key, merged)
      if (JSON.stringify(merged) !== JSON.stringify(remoteVal)) {
        toPushUp[key] = merged
      }
    }

    // Keys with no merge strategy (just oc-theme today) — a simple
    // preference with nothing to lose either way, so the original
    // last-sync-wins behavior is fine as-is.
    const plainKeys = SYNC_KEYS.filter(k => k !== 'oc-progress' && !SYNC_MERGE_STRATEGIES[k])
    if (remoteTs >= localTs) {
      const remotePlain = {}
      for (const key of plainKeys) if (remote[key] !== undefined) remotePlain[key] = remote[key]
      restoreToLocalStorage(remotePlain)
    }

    localStorage.setItem(TS_KEY, String(remoteTs))

    if (Object.keys(toPushUp).length > 0) {
      await setDoc(ref, firestoreSafe({ ...toPushUp, _syncedAt: Date.now() }), { merge: true })
    }

  } else {
    // First sign-in for this account — upload whatever local data exists
    const local = snapshotLocalStorage()
    if (local['oc-progress']) local['oc-progress'] = normalizeProgress(local['oc-progress'])
    if (Object.keys(local).length > 0) {
      await setDoc(ref, firestoreSafe({ ...local, _syncedAt: Date.now() }))
      localStorage.setItem(TS_KEY, String(Date.now()))
    }
  }
}
