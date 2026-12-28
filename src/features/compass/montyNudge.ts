// What, if anything, Monty should say right now. Every message comes from the learner's own goals.
import type { GoalView } from './goalPlan'
import { dayTotals } from './goalPlan'
import type { PlanAction } from './types'
import { localDay } from '../../utils/localDate'

export type NudgeKind = 'blocked-streak' | 'overdue' | 'daily-summary' | 'celebration'

export interface Nudge {
  kind: NudgeKind
  planId: string
  actionId?: string
  /** The lesson or lab to start, when that is what the message is about. */
  stepId?: string
  message: string
}

// Fired the moment a lesson checkpoint or quiz is passed (see markCheckpoint in ProgressContext.jsx).
export const CELEBRATE_EVENT = 'oc-monty-celebrate'

export function celebrate(message: string) {
  window.dispatchEvent(new CustomEvent(CELEBRATE_EVENT, { detail: { message } }))
}

const blockedTwice = (action: PlanAction) => {
  const last = [...action.log].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2)
  return last.length === 2 && last.every(l => l.outcome === 'blocked')
}

function minutesPast(time: string, now: Date): number {
  const [h, m] = time.split(':').map(Number)
  return Number.isNaN(h) || Number.isNaN(m) ? -1 : now.getHours() * 60 + now.getMinutes() - h * 60 - m
}

export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  if (Number.isNaN(h)) return time
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

export function computeNudge(goals: GoalView[], stepTitle: (stepId: string) => string, now: Date = new Date()): Nudge | null {
  const today = localDay(now)
  const active = goals.filter(g => g.plan.status === 'active')

  for (const { plan } of active) {
    const stuck = plan.actions.find(a => a.status !== 'done' && blockedTwice(a))
    if (stuck) return { kind: 'blocked-streak', planId: plan.id, actionId: stuck.id, message: `“${stuck.label}” was blocked the last two times. Want to make it smaller, or change the day?` }
  }

  for (const goal of active) {
    const { plan } = goal
    if (goal.studyDay && plan.track?.time && goal.next && goal.didToday === 0 && minutesPast(plan.track.time, now) > 0)
      return { kind: 'overdue', planId: plan.id, stepId: goal.next, message: `You planned to study at ${formatTime(plan.track.time)}. Next up: ${stepTitle(goal.next)}.` }
    const late = goal.dueActions.find(a => a.time && !a.log.some(l => l.date === today) && minutesPast(a.time, now) > 0)
    if (late) return { kind: 'overdue', planId: plan.id, actionId: late.id, message: `“${late.label}” was planned for ${formatTime(late.time!)}. Did you get to it?` }
  }

  if (now.getHours() >= 18) {
    const { due, done } = dayTotals(active, today)
    const open = active.find(g => (g.studyDay && g.didToday === 0) || g.dueActions.some(a => !a.log.some(l => l.date === today)))
    if (due > done && open) return { kind: 'daily-summary', planId: open.plan.id, stepId: open.studyDay && open.didToday === 0 ? open.next ?? undefined : undefined, message: `${done} of ${due} done today. There is still time for one.` }
  }
  return null
}
