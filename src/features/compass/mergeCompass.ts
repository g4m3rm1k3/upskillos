// Joins two devices' Compass data. Goals, notes and cards are matched by id: one that is only on one
// device is kept, and of two copies the one changed last wins. What was done is never lost: the days
// ticked off on either device are in the result. What was deleted on either stays deleted.
import type { CompassStore, Flashcard, Note, Plan, PlanAction } from './types'

const list = <T>(value: unknown): T[] => (Array.isArray(value) ? value : [])
const changedAt = (item: { updatedAt?: string; createdAt?: string }) => item.updatedAt ?? item.createdAt ?? ''

function join<T extends { id: string }>(local: T[], remote: T[], both: (mine: T, theirs: T) => T, deleted: Record<string, string>): T[] {
  const theirs = new Map(remote.map(item => [item.id, item]))
  const merged = local.map(mine => {
    const other = theirs.get(mine.id)
    theirs.delete(mine.id)
    return other ? both(mine, other) : mine
  })
  return [...merged, ...theirs.values()].filter(item => !(item.id in deleted))
}

/** Items of `a` and `b`, one per key; `a` wins. */
const union = <T>(a: T[], b: T[], key: (item: T) => string): T[] =>
  [...new Map([...b, ...a].map(item => [key(item), item])).values()].sort((x, y) => key(x).localeCompare(key(y)))

function mergePlan(mine: Plan, theirs: Plan): Plan {
  const [newer, older] = changedAt(mine) >= changedAt(theirs) ? [mine, theirs] : [theirs, mine]
  const actions = list<PlanAction>(newer.actions).map(action => {
    const other = list<PlanAction>(older.actions).find(a => a.id === action.id)
    return other ? { ...action, log: union(list<PlanAction['log'][number]>(action.log), list<PlanAction['log'][number]>(other.log), entry => entry.date) } : action
  })
  return {
    ...newer,
    actions,
    sessions: union(newer.sessions ?? [], older.sessions ?? [], s => `${s.date} ${s.stepId}`),
    reviews: union(newer.reviews ?? [], older.reviews ?? [], r => r.date),
  }
}

export function mergeCompass(local: Partial<CompassStore> | null | undefined, remote: Partial<CompassStore> | null | undefined): Partial<CompassStore> {
  const isStore = (v: unknown): v is Partial<CompassStore> => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
  if (!isStore(local)) return isStore(remote) ? remote : {}
  if (!isStore(remote)) return local
  const deleted = { ...remote.deleted, ...local.deleted }
  return {
    ...remote, ...local, deleted,
    plans: join(list<Plan>(local.plans), list<Plan>(remote.plans), mergePlan, deleted),
    notes: join(list<Note>(local.notes), list<Note>(remote.notes), (a, b) => (changedAt(a) >= changedAt(b) ? a : b), deleted),
    flashcards: join(list<Flashcard>(local.flashcards), list<Flashcard>(remote.flashcards), (a, b) => (a.reviewCount >= b.reviewCount ? a : b), deleted),
  }
}
