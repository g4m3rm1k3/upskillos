// Everything Compass saves, and the ways to change it. Every change starts from what storage holds now
// (updateLocalStorageKey), because several parts of the app hold a copy at the same time.
import { useCallback, useMemo } from 'react'
import { updateLocalStorageKey, useLocalStorage } from '../../hooks/useLocalStorage.js'
import { useAuth } from '../../context/AuthContext.jsx'
import RENAMES from '../../data/lessonIdRenames.json'
import { localDay } from '../../utils/localDate'
import { adjustTrack } from './goalPlan'
import { isDue, nextStep, stepToDueDate, type ReviewOutcome } from './spacedRepetition'
import { EMPTY_STORE, type ActionOutcome, type CompassStore, type Note, type Plan, type PlanAction, type Review } from './types'

const KEY = 'oc-compass'
const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? value : [])

/** Saved data with every list present, and lessons whose id was changed since under their new id. */
function readable(raw: Partial<CompassStore> | null | undefined): CompassStore {
  const renamed = (id: string) => (RENAMES as Record<string, string>)[id] ?? id
  return {
    plans: list<Plan>(raw?.plans).map(plan => ({
      ...plan,
      actions: list<PlanAction>(plan.actions).map(a => ({ ...a, log: list<PlanAction['log'][number]>(a.log) })),
      ...(plan.track ? { track: { ...plan.track, steps: list<string>(plan.track.steps).map(renamed) } } : {}),
    })),
    notes: list(raw?.notes),
    flashcards: list(raw?.flashcards),
    settings: { ...EMPTY_STORE.settings, ...raw?.settings },
    deleted: raw?.deleted ?? {},
  }
}

/** What the goal form hands over: a new goal, or the changed parts of one. */
export type GoalDraft = Pick<Plan, 'title' | 'why' | 'hardDay' | 'reward' | 'track' | 'actions'>
export const newAction = (): PlanAction => ({ id: uid('action'), label: '', cadence: 'once', log: [], status: 'pending' })

/** The day's entry replaced, or taken out when `entry` is null. */
function withLog(action: PlanAction, day: string, entry: PlanAction['log'][number] | null): PlanAction {
  const log = action.log.filter(l => l.date !== day)
  if (entry) log.push(entry)
  if (action.cadence !== 'once') return { ...action, log }
  return { ...action, log, status: log.some(l => l.outcome === 'done') ? 'done' : 'pending' }
}

export function useCompass() {
  const [raw] = useLocalStorage<CompassStore>(KEY, EMPTY_STORE)
  const store = useMemo(() => readable(raw), [raw])
  const { pushNow } = (useAuth() ?? {}) as { pushNow?: () => void }

  const change = useCallback((to: (now: CompassStore) => CompassStore) => {
    updateLocalStorageKey<CompassStore>(KEY, now => to(readable(now)), EMPTY_STORE)
    pushNow?.()
  }, [pushNow])

  const changePlan = useCallback((id: string, to: (plan: Plan) => Plan) => {
    change(now => ({ ...now, plans: now.plans.map(p => (p.id === id ? { ...to({ ...p, countFrom: p.countFrom ?? localDay() }), updatedAt: new Date().toISOString() } : p)) }))
  }, [change])

  const remove = useCallback((from: 'plans' | 'notes' | 'flashcards', id: string) => {
    change(now => ({ ...now, [from]: (now[from] as { id: string }[]).filter(item => item.id !== id), deleted: { ...now.deleted, [id]: new Date().toISOString() } }))
  }, [change])

  // ── Goals ──
  const addGoal = useCallback((draft: GoalDraft): string => {
    const id = uid('plan'), now = new Date()
    const plan: Plan = { ...draft, id, createdAt: now.toISOString(), updatedAt: now.toISOString(), countFrom: localDay(now), status: 'active' }
    change(store => ({ ...store, plans: [...store.plans, plan] }))
    return id
  }, [change])

  /** Saves an edited goal. A new schedule starts today: days before it no longer count as missed. */
  const editGoal = useCallback((id: string, draft: GoalDraft) => changePlan(id, plan => {
    const schedule = (p: Pick<Plan, 'track' | 'actions'>) => JSON.stringify([p.track?.days, p.track?.perDay, p.actions.map(a => [a.id, a.cadence, a.days])])
    return { ...plan, ...draft, countFrom: schedule(plan) === schedule(draft) ? plan.countFrom : localDay() }
  }), [changePlan])

  const setStatus = useCallback((id: string, status: Plan['status']) => changePlan(id, plan => ({
    ...plan, status,
    ...(status === 'active' ? { countFrom: localDay(), completedOn: undefined } : {}),
    ...(status === 'completed' ? { completedOn: localDay() } : {}),
  })), [changePlan])

  const saveReview = useCallback((id: string, review: Omit<Review, 'date'>) => changePlan(id, plan => ({
    ...plan,
    reviews: [...(plan.reviews ?? []).filter(r => r.date !== localDay()), { ...review, date: localDay() }],
    ...(review.choice === 'pause' ? { status: 'paused' as const } : {}),
    ...(plan.track && (review.choice === 'lighter' || review.choice === 'more') ? { track: adjustTrack(plan.track, review.choice), countFrom: localDay() } : {}),
  })), [changePlan])

  /** "I worked on this today", or taking it back. */
  const toggleSession = useCallback((id: string, stepId: string) => changePlan(id, plan => {
    const day = localDay(), sessions = plan.sessions ?? []
    const others = sessions.filter(s => !(s.date === day && s.stepId === stepId))
    return { ...plan, sessions: others.length < sessions.length ? others : [...sessions, { date: day, stepId }] }
  }), [changePlan])

  /** Ticks a written step off for today, says what stopped it, or (null) takes today's answer back. */
  const logAction = useCallback((id: string, actionId: string, outcome: ActionOutcome | null, text?: string) => changePlan(id, plan => {
    const target = plan.actions.find(a => a.id === actionId)
    const day = localDay()
    const entry = outcome && { date: day, outcome, ...(text ? (outcome === 'done' ? { note: text } : { blocker: text }) : {}) }
    // Older plans: the answer to "what exactly are you starting with?" replaces the broad title in the later steps.
    const focus = target?.narrows && outcome === 'done' && text ? text : null
    return {
      ...plan,
      ...(focus ? { focus } : {}),
      actions: plan.actions.map(a => {
        if (a.id === actionId) return withLog(a, day, entry)
        return focus && a.label.includes(plan.title) ? { ...a, label: a.label.split(plan.title).join(focus) } : a
      }),
    }
  }), [changePlan])

  // ── Notes and cards ──
  const addNote = useCallback((input: { content: string; category?: string }) => {
    const at = new Date().toISOString()
    change(now => ({ ...now, notes: [{ ...input, id: uid('note'), status: 'inbox', linkedNoteIds: [], createdAt: at, updatedAt: at }, ...now.notes] }))
  }, [change])

  const updateNote = useCallback((id: string, patch: Partial<Pick<Note, 'content' | 'category' | 'status'>>) => {
    change(now => ({ ...now, notes: now.notes.map(n => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)) }))
  }, [change])

  const addFlashcards = useCallback((cards: { front: string; back: string; noteId?: string }[]) => {
    const at = new Date().toISOString()
    change(now => ({ ...now, flashcards: [...now.flashcards, ...cards.map(c => ({ ...c, id: uid('card'), step: 0, dueDate: at, reviewCount: 0, createdAt: at }))] }))
  }, [change])

  const reviewFlashcard = useCallback((id: string, outcome: ReviewOutcome) => {
    change(now => ({
      ...now,
      flashcards: now.flashcards.map(c => {
        if (c.id !== id) return c
        const step = nextStep(c.step, outcome)
        return { ...c, step, dueDate: stepToDueDate(step), reviewCount: c.reviewCount + 1 }
      }),
    }))
  }, [change])

  return {
    ...store,
    noteCategories: [...new Set(store.notes.map(n => n.category).filter((c): c is string => Boolean(c)))],
    dueFlashcards: store.flashcards.filter(c => isDue(c.dueDate)),
    addGoal, editGoal, setStatus, saveReview, toggleSession, logAction,
    deleteGoal: useCallback((id: string) => remove('plans', id), [remove]),
    addNote, updateNote, deleteNote: useCallback((id: string) => remove('notes', id), [remove]),
    addFlashcards, reviewFlashcard, deleteFlashcard: useCallback((id: string) => remove('flashcards', id), [remove]),
  }
}
