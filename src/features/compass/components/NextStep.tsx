// The one lesson or lab a goal is up to, and the ways to say it was worked on or finished.
import { Check, Play } from 'lucide-react'
import { findStep } from '../../../paths/learningPaths.ts'
import { count, nearDay } from '../dates'
import { isBig, type GoalView } from '../goalPlan'
import { BUTTON } from '../ui'

export default function NextStep({ goal, today, onOpen, onWorked, onFinished }: {
  goal: GoalView
  today: string
  onOpen: () => void
  onWorked: () => void
  onFinished: () => void
}) {
  const { plan, next, studyDay, didToday, nextStudyDay } = goal
  const step = next && findStep(next)
  if (!step || !plan.track) return null
  const big = isBig(step.id)
  const worked = Boolean(plan.sessions?.some(s => s.date === today && s.stepId === step.id))
  const sittings = plan.sessions?.filter(s => s.stepId === step.id).length ?? 0
  const enough = didToday >= plan.track.perDay
  const later = nextStudyDay ? ` Next study day: ${nearDay(nextStudyDay, today)}.` : ''
  const status = enough ? `✓ Done for today.${later}`
    : studyDay ? (didToday > 0 ? `${didToday} of ${plan.track.perDay} done today.` : `Today: ${count(plan.track.perDay, 'lesson')}.`)
      : `Nothing planned today.${later}`

  return (
    <div>
      <p className={`text-sm ${enough ? 'font-semibold text-app-ok' : 'text-app-muted'}`}>{status}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-app-line bg-app-bg p-3">
        <div className="min-w-48 flex-1">
          <p className="font-semibold text-app-text">{step.title}</p>
          <p className="text-xs text-app-muted">
            {step.from}{big && ` · sitting ${Math.max(1, worked ? sittings : sittings + 1)} of about ${Math.max(plan.track.sittings?.[step.id] ?? 1, sittings)}`}
          </p>
        </div>
        <button type="button" onClick={onOpen} className={studyDay && !enough ? BUTTON.main : BUTTON.plain}>
          <Play size={14} aria-hidden /> {enough ? 'Do another' : studyDay ? (sittings ? 'Continue' : 'Start') : 'Start early'}
        </button>
        <button type="button" aria-pressed={worked} onClick={onWorked} title="Counts today as done, without finishing the lesson" className={`${BUTTON.plain} ${worked ? 'border-app-ok text-app-ok' : ''}`}>
          {worked && <Check size={14} aria-hidden />} {worked ? 'Worked on it today' : 'I worked on it'}
        </button>
        {big && <button type="button" onClick={onFinished} className={BUTTON.quiet}>I finished it</button>}
      </div>
    </div>
  )
}
