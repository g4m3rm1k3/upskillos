import type { Plan, PlanAction } from './types'
import { daysBetween, localDay } from '../../utils/localDate'

type LessonProgress = { quiz?: { correct: number }; completedCheckpoints?: string[] }

// XP: 5 for each correct quiz answer, 2 for each checkpoint earned. Reading checkpoints (read-*,
// recorded when a learner scrolls past 60% of a tab) earn nothing: XP measures answers and
// finished work, and scrolling is neither.
export function computeXp(progress: Record<string, LessonProgress>): number {
  return Object.values(progress).reduce(
    (sum, p) => sum + (p.quiz?.correct ?? 0) * 5 + (p.completedCheckpoints?.filter(c => !c.startsWith('read-')).length ?? 0) * 2,
    0
  )
}

export function xpToLevel(xp: number): { level: number; xpInLevel: number } {
  return { level: Math.floor(xp / 100) + 1, xpInLevel: xp % 100 }
}

// A weekly step is due until it is done, then not again for seven days (it still counts on the day it
// was done). Shared by computeDailyWin, montyNudge.ts and PlanCard, so all agree on "due today".
function isWeeklyDue(action: PlanAction, now: Date): boolean {
  const lastDone = action.log.filter(l => l.outcome === 'done').map(l => l.date).sort().at(-1)
  if (!lastDone) return true
  const days = daysBetween(lastDone, localDay(now))
  return days === 0 || days >= 7
}

export function isActionDueToday(action: PlanAction, now: Date = new Date()): boolean {
  const day = now.getDay()
  return (
    action.cadence === 'daily' ||
    (action.cadence === 'weekdays' && day !== 0 && day !== 6) ||
    (action.cadence === 'once' && action.status !== 'done') ||
    (action.cadence === 'weekly' && isWeeklyDue(action, now))
  )
}

export function computeDailyWin(plans: Plan[]) {
  const today = localDay()

  let dueToday = 0
  let doneToday = 0

  plans.forEach(plan => {
    if (plan.status !== 'active') return

    plan.actions.forEach(action => {
      if (isActionDueToday(action)) {
        dueToday++
        const loggedToday = action.log.find(l => l.date === today)
        if (loggedToday && loggedToday.outcome === 'done') {
          doneToday++
        }
      }
    })
  })

  return {
    dueToday,
    doneToday,
    won: dueToday > 0 && doneToday === dueToday
  }
}
