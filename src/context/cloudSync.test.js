import { expect, it, vi } from 'vitest'
import { SYNC_MERGE_STRATEGIES } from './progressMigration.ts'

vi.mock('../firebase', () => ({ db: {} }))
vi.mock('firebase/firestore', () => ({ doc: vi.fn(), getDoc: vi.fn(), setDoc: vi.fn() }))
const { SYNC_KEYS } = await import('./cloudSync.js')

// Without a rule for joining two devices' copies, the last one to sync would replace the other's work.
it('every synced key has a merge rule, and every rule a synced key', () => {
  const handledElsewhere = ['oc-progress', 'oc-theme'] // has its own merge; a preference with nothing to lose
  expect(SYNC_KEYS.filter(key => !handledElsewhere.includes(key)).sort()).toEqual(Object.keys(SYNC_MERGE_STRATEGIES).sort())
})
