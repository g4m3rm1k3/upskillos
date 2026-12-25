// What the lab remembers. The learner's code, place and answers stay in this browser (WORK_KEY). Which
// lessons they have passed follows their account (PROGRESS_KEY, listed in cloudSync.js's SYNC_KEYS and
// merged newest-wins), so the ✓ marks appear on every device.
import { useEffect, useState } from 'react'

export const WORK_KEY = 'from-codes-up-work-v1'
export const PROGRESS_KEY = 'oc-from-codes-up'

const read = (key, fallback) => {
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(key) || '{}') } } catch { return fallback }
}
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full or blocked: kept until the lab closes */ }
}

const EMPTY_WORK = { code: '', current: null, passed: {}, quiz: {}, open: {} }

/** { work, setWork, progress, markPassed }. `passed` keeps the code that passed each lesson. */
export function useLabStore() {
  const [work, setWork] = useState(() => read(WORK_KEY, EMPTY_WORK))
  const [progress, setProgress] = useState(() => read(PROGRESS_KEY, {}))
  useEffect(() => write(WORK_KEY, work), [work])
  useEffect(() => write(PROGRESS_KEY, progress), [progress])
  // Another device's progress arrives through cloudSync writing localStorage; pick it up when the lab regains focus.
  useEffect(() => {
    const refresh = () => setProgress(read(PROGRESS_KEY, {}))
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])
  const markPassed = (id, source) => {
    setWork(w => ({ ...w, passed: { ...w.passed, [id]: source } }))
    setProgress(p => ({ ...p, [id]: { at: Date.now() } }))
  }
  return { work, setWork, progress, markPassed }
}
