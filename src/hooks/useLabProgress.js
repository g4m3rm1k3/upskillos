// Progress for labs that teach in exercises: which exercises the learner has solved, and the code they
// were typing. Solved exercises follow the account: every lab shares the synced key SOLVED_KEY,
// { labId: { exerciseId: solvedAt } }, listed in cloudSync.js's SYNC_KEYS and merged key by key, so a
// ✓ earned on one device shows on the others. Drafts stay on this device (draftKey), and are not
// removed on sign-out, because their only copy is here.
import { useCallback } from 'react'
import { updateLocalStorageKey, useLocalStorage } from './useLocalStorage.js'
import { useAuth } from '../context/AuthContext.jsx'

export const SOLVED_KEY = 'oc-lab-solved'
export const draftKey = labId => `lab-drafts:${labId}`

/** The exercises of one lab: `isSolved(id)`, `markSolved(id)`, and `count`, how many are solved. */
export function useLabSolved(labId) {
  const [all] = useLocalStorage(SOLVED_KEY, {})
  const { pushNow } = useAuth() ?? {}
  const mine = all?.[labId] ?? {}
  const markSolved = useCallback(id => {
    updateLocalStorageKey(SOLVED_KEY, prev => (prev[labId]?.[id] ? prev : { ...prev, [labId]: { ...prev[labId], [id]: Date.now() } }))
    pushNow?.() // save to the account now, not at the next timed save
  }, [labId, pushNow])
  return { isSolved: id => Boolean(mine[id]), markSolved, count: Object.keys(mine).length }
}

/**
 * The learner's code for one exercise, kept while they switch exercises and after the lab closes.
 * Returns [code, setCode, reset]: code is the saved draft, or `starter` when there is none; reset
 * forgets the draft and goes back to the starter.
 */
export function useLabDraft(labId, exerciseId, starter) {
  const key = draftKey(labId)
  const [drafts] = useLocalStorage(key, {})
  const code = drafts?.[exerciseId] ?? starter
  const setCode = useCallback(next => {
    updateLocalStorageKey(key, prev => {
      const value = typeof next === 'function' ? next(prev[exerciseId] ?? starter) : next
      return { ...prev, [exerciseId]: value }
    })
  }, [key, exerciseId, starter])
  const reset = useCallback(() => {
    updateLocalStorageKey(key, prev => {
      if (!(exerciseId in prev)) return prev
      const { [exerciseId]: _gone, ...rest } = prev
      return rest
    })
  }, [key, exerciseId])
  return [code, setCode, reset]
}
