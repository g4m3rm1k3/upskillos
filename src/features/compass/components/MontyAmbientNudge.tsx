// Always open, so it can remind, count learning time and end the focus timer on any page. It only
// speaks when there is something real to say (montyNudge.ts).
import { useLocation, useNavigate } from 'react-router-dom'
import { useIsMobile } from '../../../hooks/useIsMobile.js'
import { useFocusTimer } from '../useFocusTimer'
import { useGoals, useOpenGoalStep } from '../useGoals'
import { useLearningTime } from '../useLearningTime'
import { useMontyContext } from '../MontyContext'
import { useMontyNudge } from '../useMontyNudge'
import { goalLink } from './GoalCard'
import MontyNudgeToast from './MontyNudgeToast'

export default function MontyAmbientNudge() {
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { montyOpen } = useMontyContext()
  const { goals, compass } = useGoals()
  const openStep = useOpenGoalStep()
  const { nudge, dismiss, snooze } = useMontyNudge(goals)
  // The one place that counts learning time and ends the timer; everywhere else only reads them.
  useLearningTime(true)
  useFocusTimer(compass.settings, true)

  if (isMobile || !nudge) return null
  // Compass and Monty's panel already show what a reminder would say.
  if (nudge.kind !== 'celebration' && (montyOpen || pathname === '/compass')) return null
  const act = nudge.kind === 'celebration' ? undefined : () => {
    dismiss()
    if (nudge.stepId) openStep(nudge.planId, nudge.stepId)
    else navigate(nudge.kind === 'blocked-streak' ? `/compass?view=edit&id=${nudge.planId}` : goalLink(nudge.planId))
  }
  return (
    <div className="fixed right-4 top-[64px] z-[140]">
      <MontyNudgeToast nudge={nudge} onDismiss={dismiss} onSnooze={snooze} onAct={act} />
    </div>
  )
}
