// The learner's goals joined with their real progress: what each one asks for today and when it will
// be finished. Loads the whole list of lessons and labs, so only lazily loaded parts of the app use it.
import { useCallback } from 'react'
import { useProgress } from '../../hooks/useProgress.js'
import { useOpenStep } from '../../paths/useOpenStep.js'
import { usePathProgress } from '../../paths/usePathProgress.js'
import { localDay } from '../../utils/localDate'
import { findStep } from '../../paths/learningPaths.ts'
import { dayTotals, isBig, viewGoal, type StepFacts } from './goalPlan'
import { useMontyContext } from './MontyContext'
import type { Plan } from './types'

type Progress = Record<string, { completedAt?: number; quiz?: { attemptedAt?: number } } | undefined>

/** The facts goalPlan.ts asks for. A lesson marked "I know this" is done, but no day is credited for it. */
export function useStepFacts(): StepFacts & { setKnown: (stepId: string, known: boolean) => void } {
  const { progress } = useProgress() as unknown as { progress: Progress }
  const { statusOf, setKnown, marks } = usePathProgress() as unknown as {
    statusOf: StepFacts['statusOf']; setKnown: (id: string, known: boolean) => void; marks: Record<string, { known: boolean; at: number }>
  }
  return {
    statusOf, setKnown,
    doneDay: stepId => {
      const status = statusOf(stepId)
      const at = status === 'complete' ? progress[stepId]?.completedAt ?? progress[stepId]?.quiz?.attemptedAt
        : status === 'known' && isBig(stepId) ? marks[stepId]?.at : undefined
      return at ? localDay(new Date(at)) : undefined
    },
  }
}

export function useGoals() {
  const { compass } = useMontyContext()
  const facts = useStepFacts()
  const today = localDay()
  // A lesson removed from the app can't be opened or finished, so it isn't counted.
  const known = (plan: Plan): Plan => (plan.track ? { ...plan, track: { ...plan.track, steps: plan.track.steps.filter(id => findStep(id)) } } : plan)
  const goals = compass.plans.map(plan => viewGoal(known(plan), facts, today))
  const active = goals.filter(g => g.plan.status === 'active')
  return { compass, facts, today, goals, active, totals: dayTotals(active, today) }
}

/** Opens a goal's step; a lesson then shows where it is in the goal (GoalBar). */
export function useOpenGoalStep() {
  const openStep = useOpenStep(null, 'goal') as (stepId: string, id?: string) => void
  return useCallback((planId: string, stepId: string) => openStep(stepId, planId), [openStep])
}
