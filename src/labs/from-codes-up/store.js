// What the lab remembers. The learner's files, place, answers and last few checkpoints stay in this
// browser (WORK_KEY). Which
// lessons they have passed follows their account (PROGRESS_KEY, listed in cloudSync.js's SYNC_KEYS and
// merged newest-wins), so the ✓ marks appear on every device.
import { useEffect, useState } from 'react'
import { fingerprint, splitCode } from './project.js'

export const WORK_KEY = 'from-codes-up-work-v1'
export const PROGRESS_KEY = 'oc-from-codes-up'

const read = (key, fallback) => {
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(key) || '{}') } } catch { return fallback }
}
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full or blocked: kept until the lab closes */ }
}

const EMPTY_WORK = { files: {}, current: null, passed: {}, quiz: {}, open: {}, checkpoints: [] }
const KEEP_CHECKPOINTS = 5

/**
 * Older saves kept one codes.js and a full copy of the code that passed each lesson (6 million characters
 * by the end of the course: more than a browser keeps for a whole site). Split the file into the stage
 * files and keep only a fingerprint of each passed copy.
 */
export function upgradeWork(work) {
  const out = { ...EMPTY_WORK, ...work }
  if (typeof work.code === 'string') {
    if (!Object.keys(out.files).length && work.code.trim()) out.files = splitCode(work.code)
    delete out.code
  }
  out.passed = Object.fromEntries(Object.entries(out.passed).map(([id, v]) => [id, typeof v === 'string' && v.length > 40 ? fingerprint(v) : v]))
  return out
}

/** { work, setWork, progress, markPassed, markDone }. `passed` keeps a fingerprint of the code that passed each lesson. */
export function useLabStore() {
  const [work, setWork] = useState(() => upgradeWork(read(WORK_KEY, EMPTY_WORK)))
  const [progress, setProgress] = useState(() => read(PROGRESS_KEY, {}))
  useEffect(() => write(WORK_KEY, work), [work])
  useEffect(() => write(PROGRESS_KEY, progress), [progress])
  // Another device's progress arrives through cloudSync writing localStorage; pick it up when the lab regains focus.
  useEffect(() => {
    const refresh = () => setProgress(read(PROGRESS_KEY, {}))
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])
  const markPassed = (id, source, label) => {
    setWork(w => ({ ...w, passed: { ...w.passed, [id]: fingerprint(source) },
      checkpoints: [{ id, label, at: Date.now(), files: w.files }, ...w.checkpoints.filter(c => c.id !== id)].slice(0, KEEP_CHECKPOINTS) }))
    setProgress(p => ({ ...p, [id]: { at: Date.now() } }))
  }
  // Machine challenges and other solved things beyond lessons: synced the same way, keyed like 'computer:mul'.
  const markDone = (id, detail = {}) => setProgress(p => ({ ...p, [id]: { ...detail, at: Date.now() } }))
  return { work, setWork, progress, markPassed, markDone }
}
