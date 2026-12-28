// The rules behind a goal: what is next, what today asks for, when it will be finished, and how the
// past days went. No React and no saved data in here: everything comes in as arguments.
//
// Two decisions shape it:
//   - Missed days never pile up. The finish date is worked out from what is left and the days still
//     to come, so missing one moves the date and nothing else.
//   - A lesson counts when its quiz is passed, which the app sees by itself. A learner who worked but
//     didn't finish says so ("I worked on it"), and that day counts as kept.

import type { StepStatus } from '../../paths/pathProgress.ts'
import { daysBetween, localDay } from '../../utils/localDate'
import type { Plan, PlanAction, ReviewChoice, Track } from './types'

/** What the app knows about a step: how far it is, and the day it was finished, if known. */
export interface StepFacts {
  statusOf: (stepId: string) => StepStatus
  /** Undefined when it isn't finished, wasn't studied (marked "I know this"), or has no saved date. */
  doneDay: (stepId: string) => string | undefined
}

const toDate = (day: string) => new Date(`${day}T12:00:00`)
export const addDays = (day: string, n: number) => {
  const date = toDate(day)
  date.setDate(date.getDate() + n)
  return localDay(date)
}
export const weekday = (day: string) => toDate(day).getDay()
/** Monday of the week `day` is in. */
export const weekStart = (day: string) => addDays(day, -((weekday(day) + 6) % 7))

/** A lab, series or project: too big for one sitting, so it is counted in sittings. */
export const isBig = (stepId: string) => /^(lab|series|project):/.test(stepId)
const isDone = (status: StepStatus) => status === 'complete' || status === 'known'

/** Steps still to do, as lessons and sittings: what the schedule has to fit in. */
export function unitsLeft(plan: Plan, facts: StepFacts): number {
  return (plan.track?.steps ?? []).filter(id => !isDone(facts.statusOf(id))).reduce((sum, id) => {
    if (!isBig(id)) return sum + 1
    const spent = (plan.sessions ?? []).filter(s => s.stepId === id).length
    return sum + Math.max(1, (plan.track!.sittings?.[id] ?? 1) - spent)
  }, 0)
}

/** Lessons finished and sittings logged on `day`. A step finished on a day it was also logged counts once. */
export function unitsOn(plan: Plan, facts: StepFacts, day: string): number {
  const steps = new Set((plan.track?.steps ?? []).filter(id => facts.doneDay(id) === day))
  for (const s of plan.sessions ?? []) if (s.date === day) steps.add(s.stepId)
  return steps.size
}

type Schedule = Pick<Track, 'days' | 'perDay'>

/** The day the last step gets done if every planned day is kept from `today` on; null with no days. */
export function finishDay(left: number, schedule: Schedule, today: string, doneToday = 0): string | null {
  if (left <= 0) return today
  if (!schedule.days.length || schedule.perDay < 1) return null
  const todayLeft = schedule.days.includes(weekday(today)) ? Math.max(0, schedule.perDay - doneToday) : 0
  let remaining = left - todayLeft
  if (remaining <= 0) return today
  // Whole weeks first, so a goal of a thousand lessons is as quick to work out as one of ten.
  const perWeek = schedule.days.length * schedule.perDay
  const weeks = Math.max(0, Math.ceil(remaining / perWeek) - 1)
  remaining -= weeks * perWeek
  let day = addDays(today, weeks * 7)
  while (remaining > 0) {
    day = addDays(day, 1)
    if (schedule.days.includes(weekday(day))) remaining -= schedule.perDay
  }
  return day
}

/** The fewest a study day needs so everything is done by `finishBy`; null when no study day is left before it. */
export function perDayNeeded(left: number, days: number[], today: string, finishBy: string): number | null {
  const span = daysBetween(today, finishBy)
  if (span < 0) return null
  let studyDays = Math.floor((span + 1) / 7) * days.length
  for (let i = Math.floor((span + 1) / 7) * 7; i <= span; i++) if (days.includes(weekday(addDays(today, i)))) studyDays++
  return studyDays ? Math.ceil(left / studyDays) : null
}

/** Whether a step the learner wrote is asked for on `day`. `plan` decides which one-off step is up. */
export function isActionDue(action: PlanAction, day: string, plan?: Pick<Plan, 'actions'>): boolean {
  const wd = weekday(day)
  if (action.cadence === 'daily') return true
  if (action.cadence === 'weekdays') return wd !== 0 && wd !== 6
  if (action.cadence === 'days') return Boolean(action.days?.includes(wd))
  const doneDays = action.log.filter(l => l.outcome === 'done').map(l => l.date).sort()
  if (action.cadence === 'weekly') {
    // Due until it is done, then not again for seven days. It still counts on the day it was done.
    const last = doneDays.at(-1)
    return !last || last === day || daysBetween(last, day) >= 7
  }
  if (doneDays.includes(day)) return true
  if (action.status === 'done') return false
  // One-off steps come one at a time: the first that isn't done, and only one a day.
  const once = plan?.actions.filter(a => a.cadence === 'once') ?? [action]
  if (once.some(a => a.log.some(l => l.date === day && l.outcome === 'done'))) return false
  return once.find(a => a.status !== 'done')?.id === action.id
}

export type DayMark = 'kept' | 'missed' | 'today' | 'planned' | 'extra' | 'rest'

/** One day of a goal: whether something was planned, and whether anything was done. */
export function dayMark(plan: Plan, facts: StepFacts, day: string, today: string): DayMark {
  const from = plan.countFrom ?? today
  const recurring = plan.actions.filter(a => a.cadence !== 'once' && a.cadence !== 'weekly')
  const planned = Boolean(plan.track?.days.includes(weekday(day)) && plan.track.steps.length) || recurring.some(a => isActionDue(a, day))
  const did = unitsOn(plan, facts, day) > 0 || plan.actions.some(a => a.log.some(l => l.date === day && l.outcome === 'done'))
  if (did) return planned && day >= from ? 'kept' : 'extra'
  if (!planned || day < from) return 'rest'
  return day === today ? 'today' : day > today ? 'planned' : 'missed'
}

export const weekMarks = (plan: Plan, facts: StepFacts, today: string) =>
  Array.from({ length: 7 }, (_, i) => addDays(weekStart(today), i)).map(day => ({ day, mark: dayMark(plan, facts, day, today) }))

export interface LookBack { reason: 'week' | 'missed'; from: string; planned: number; kept: number; finished: number }

/**
 * When a goal deserves a look: a week after it began or was last looked at, or sooner when three planned
 * days in a row went by with nothing done. Null otherwise.
 */
export function lookBack(plan: Plan, facts: StepFacts, today: string): LookBack | null {
  if (plan.status !== 'active') return null
  const began = plan.countFrom ?? today
  const last = plan.reviews?.at(-1)?.date ?? ''
  const from = last > began ? last : began
  const past = Math.min(daysBetween(from, today), 60)
  if (past < 1) return null
  const marks = Array.from({ length: past }, (_, i) => dayMark(plan, facts, addDays(today, i - past), today))
  const kept = marks.filter(m => m === 'kept').length
  const missed = marks.filter(m => m === 'missed').length
  const planned = marks.filter(m => m === 'kept' || m === 'missed')
  if (!planned.length) return null
  const dropped = planned.length >= 3 && planned.slice(-3).every(m => m === 'missed')
  if (past < 7 && !dropped) return null
  const start = addDays(today, -past)
  const finished = (plan.track?.steps ?? []).filter(id => { const d = facts.doneDay(id); return d !== undefined && d >= start && d < today }).length
  return { reason: dropped ? 'missed' : 'week', from: start, planned: kept + missed, kept, finished }
}

/** The schedule with one step less or more: a day first, and lessons per day once there is one day (or all seven). */
export function adjustTrack(track: Track, choice: ReviewChoice): Track {
  if (choice === 'lighter') {
    if (track.perDay > 1) return { ...track, perDay: track.perDay - 1 }
    return track.days.length > 1 ? { ...track, days: dropDay(track.days) } : track
  }
  if (choice === 'more') return track.days.length < 7 ? { ...track, days: addDay(track.days) } : { ...track, perDay: track.perDay + 1 }
  return track
}

const sortDays = (days: number[]) => [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
/** How far a day is from its nearest neighbour in `days`, going round the week. */
const gap = (day: number, days: number[]) => Math.min(7, ...days.filter(d => d !== day).map(d => Math.min((d - day + 7) % 7, (day - d + 7) % 7)))
/** Removes the most crowded day, so what is left stays spread out. */
const dropDay = (days: number[]) => {
  const out = sortDays(days).reduce((worst, d) => (gap(d, days) <= gap(worst, days) ? d : worst))
  return days.filter(d => d !== out)
}
/** Adds the free day furthest from the others. */
const addDay = (days: number[]) => {
  const free = [1, 2, 3, 4, 5, 6, 0].filter(d => !days.includes(d))
  return sortDays([...days, free.reduce((best, d) => (gap(d, days) > gap(best, days) ? d : best))])
}

export interface GoalView {
  plan: Plan
  total: number
  done: number
  left: number
  /** The first step not done yet. */
  next: string | null
  studyDay: boolean
  /** Lessons and sittings done today. */
  didToday: number
  finish: string | null
  /** With a deadline: how many a day it takes, when the schedule falls short of it. */
  shortBy: number | null
  nextStudyDay: string | null
  dueActions: PlanAction[]
  lookBack: LookBack | null
  /** Every lesson and one-off step is done, and nothing repeats. */
  finished: boolean
}

export function viewGoal(plan: Plan, facts: StepFacts, today: string): GoalView {
  const { track } = plan
  const steps = track?.steps ?? []
  const open = steps.filter(id => !isDone(facts.statusOf(id)))
  const left = unitsLeft(plan, facts)
  const didToday = unitsOn(plan, facts, today)
  const finish = track && steps.length ? finishDay(left, track, today, didToday) : null
  const late = Boolean(track?.finishBy && left > 0 && (!finish || finish > track.finishBy))
  let nextStudyDay: string | null = null
  if (track && open.length) for (let i = 1; i <= 7 && !nextStudyDay; i++) if (track.days.includes(weekday(addDays(today, i)))) nextStudyDay = addDays(today, i)
  const repeats = plan.actions.some(a => a.cadence !== 'once')
  return {
    plan, total: steps.length, done: steps.length - open.length, left, next: open[0] ?? null,
    studyDay: Boolean(open.length && track?.days.includes(weekday(today))),
    didToday, finish,
    shortBy: late ? perDayNeeded(left, track!.days, today, track!.finishBy!) : null,
    nextStudyDay,
    dueActions: plan.actions.filter(a => isActionDue(a, today, plan)),
    lookBack: lookBack(plan, facts, today),
    finished: plan.status === 'active' && !repeats && !open.length && plan.actions.every(a => a.status === 'done') && steps.length + plan.actions.length > 0,
  }
}

/** How today stands over every active goal. A study day is one item; so is each step that is due. */
export function dayTotals(goals: GoalView[], today: string) {
  let due = 0, done = 0
  for (const goal of goals) {
    if (goal.plan.status !== 'active') continue
    const quota = goal.plan.track?.perDay ?? 1
    if (goal.studyDay || (goal.didToday > 0 && goal.plan.track?.days.includes(weekday(today)))) {
      due++
      if (goal.didToday >= quota || goal.left === 0) done++
    }
    due += goal.dueActions.length
    done += goal.dueActions.filter(a => a.log.some(l => l.date === today && l.outcome === 'done')).length
  }
  return { due, done, won: due > 0 && done === due }
}

/** Something a goal has planned at a time, for the calendar. */
export interface PlannedEvent { id: string; planId: string; title: string; day: string; time: string }

/** The timed study days and steps from `today` on, for the calendar and its reminders. */
export function plannedEvents(plans: Plan[], today: string, days = 28): PlannedEvent[] {
  const events: PlannedEvent[] = []
  for (const plan of plans) {
    if (plan.status !== 'active') continue
    for (let i = 0; i < days; i++) {
      const day = addDays(today, i)
      if (plan.track?.time && plan.track.steps.length && plan.track.days.includes(weekday(day)))
        events.push({ id: `compass-${plan.id}-${day}`, planId: plan.id, title: plan.title, day, time: plan.track.time })
      for (const a of plan.actions) {
        // Older plans wrote their events into the calendar themselves; showing them again would double them.
        if (!a.time || a.calendarEventIds?.length || a.cadence === 'once' || !isActionDue(a, day)) continue
        if (a.cadence === 'weekly' && i % 7) continue
        events.push({ id: `compass-${a.id}-${day}`, planId: plan.id, title: a.label, day, time: a.time })
      }
    }
  }
  return events
}
