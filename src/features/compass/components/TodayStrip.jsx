// Today's goals in a few lines, for the home page: the next lesson of each, one click away. Nothing
// is drawn until the learner has a goal.
import { Link } from 'react-router-dom'
import { Compass, Play } from 'lucide-react'
import { findStep } from '../../../paths/learningPaths.ts'
import { nearDay } from '../dates.ts'
import { useGoals, useOpenGoalStep } from '../useGoals.ts'
import { BUTTON, CARD } from '../ui.ts'

/** What a goal says about today, in one line. */
export function todayLine(goal, today) {
  const { plan, studyDay, didToday, nextStudyDay, dueActions } = goal
  const waiting = dueActions.filter(a => !a.log.some(l => l.date === today))
  if (goal.finished) return 'Everything in it is done.'
  if (goal.lookBack) return 'Ready for a look at how it is going.'
  if (waiting.length) return waiting[0].label
  if (didToday >= (plan.track?.perDay ?? 1)) return '✓ Done for today'
  if (studyDay) return 'Study day'
  if (dueActions.length) return '✓ Done for today'
  return nextStudyDay ? `Next study day: ${nearDay(nextStudyDay, today)}` : 'Nothing planned'
}

export default function TodayStrip({ className = '', onLeave }) {
  const { active, today } = useGoals()
  const openStep = useOpenGoalStep()
  if (!active.length) return null
  return (
    <section className={className} aria-labelledby="compass-today">
      <h2 id="compass-today" className="mb-4 flex items-center gap-2 text-xl font-extrabold tracking-tight text-app-text">
        <Compass size={18} aria-hidden className="text-app-accent" /> Your goals today
        <Link to="/compass" onClick={onLeave} className="ml-auto text-sm font-semibold text-app-accent">Open Compass</Link>
      </h2>
      <ul className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr))]">
        {active.slice(0, 6).map(goal => {
          const step = goal.next && findStep(goal.next)
          return (
            <li key={goal.plan.id} className={`${CARD} flex items-center gap-3 p-4`}>
              <div className="min-w-0 flex-1">
                <Link to={`/compass?view=goal&id=${goal.plan.id}`} onClick={onLeave} className="block truncate font-semibold text-app-text hover:text-app-accent" title={goal.plan.title}>{goal.plan.title}</Link>
                <p className="truncate text-xs text-app-muted">{todayLine(goal, today)}</p>
                {step && <p className="truncate text-sm text-app-text" title={step.title}>{step.title}</p>}
              </div>
              {step && <button type="button" onClick={() => { onLeave?.(); openStep(goal.plan.id, goal.next) }} aria-label={`Start ${step.title}`} className={goal.studyDay && goal.didToday === 0 ? BUTTON.main : BUTTON.plain}><Play size={14} aria-hidden /> Start</button>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
