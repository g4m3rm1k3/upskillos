// One goal as it stands today: what to do now, this week, and when it will be finished.
import { Link } from 'react-router-dom'
import { leftText, nearDay } from '../dates'
import { weekMarks, type GoalView, type StepFacts } from '../goalPlan'
import type { useCompass } from '../useCompass'
import { BUTTON, CARD } from '../ui'
import ActionRow from './ActionRow'
import LookBackCard from './LookBackCard'
import NextStep from './NextStep'
import WeekDots from './WeekDots'

export const goalLink = (id: string) => `/compass?view=goal&id=${id}`

/** "12 lessons left. Finish 14 March 2027 if you keep every planned day." */
export function FinishLine({ goal, today }: { goal: GoalView; today: string }) {
  const { left, finish, shortBy, plan } = goal
  if (!left) return null
  return (
    <p className="text-sm text-app-muted">
      {leftText(left, plan.track?.steps ?? [])} left.
      {finish && <> At this pace you finish <strong className="text-app-text">{nearDay(finish, today)}</strong>.</>}
      {shortBy && plan.track?.finishBy && <span className="text-app-warn"> That is after your date, {nearDay(plan.track.finishBy, today)}. Making it takes {shortBy} each study day.</span>}
      {!shortBy && plan.track?.finishBy && finish && finish > plan.track.finishBy && <span className="text-app-warn"> Your date, {nearDay(plan.track.finishBy, today)}, can’t be met with these days.</span>}
    </p>
  )
}

export function GoalProgress({ goal }: { goal: GoalView }) {
  if (!goal.total) return null
  return (
    <div className="flex items-center gap-3">
      <div role="progressbar" aria-label={`${goal.plan.title}: lessons done`} aria-valuemin={0} aria-valuemax={goal.total} aria-valuenow={goal.done} className="h-2 flex-1 overflow-hidden rounded-full border border-app-line bg-app-sunk">
        <div className="h-full rounded-full bg-app-accent" style={{ width: `${(goal.done / goal.total) * 100}%` }} />
      </div>
      <span className="text-xs tabular-nums text-app-muted">{goal.done} of {goal.total}</span>
    </div>
  )
}

/** The part of a goal that is about today. Also used on the goal's own page. */
export function GoalToday({ goal, today, facts, compass, openStep }: {
  goal: GoalView
  today: string
  facts: StepFacts & { setKnown: (stepId: string, known: boolean) => void }
  compass: ReturnType<typeof useCompass>
  openStep: (planId: string, stepId: string) => void
}) {
  const { plan, next } = goal
  return (
    <div className="space-y-4">
      {goal.lookBack && <LookBackCard goal={goal} today={today} onSave={review => compass.saveReview(plan.id, review)} />}
      {goal.finished ? (
        <div className="rounded-xl border border-app-ok bg-app-bg p-4">
          <p className="font-bold text-app-ok">✓ You did everything in this goal.</p>
          {plan.reward && <p className="mt-1 text-sm text-app-text">Your reward: {plan.reward}</p>}
          <button type="button" onClick={() => compass.setStatus(plan.id, 'completed')} className={`${BUTTON.main} mt-3`}>Mark the goal finished</button>
        </div>
      ) : next && (
        <NextStep goal={goal} today={today} onOpen={() => openStep(plan.id, next)} onWorked={() => compass.toggleSession(plan.id, next)} onFinished={() => facts.setKnown(next, true)} />
      )}
      {goal.dueActions.length > 0 && (
        <ul aria-label="Your own steps for today" className="space-y-2">
          {goal.dueActions.map(action => <ActionRow key={action.id} action={action} today={today} due onLog={(outcome, text) => compass.logAction(plan.id, action.id, outcome, text)} />)}
        </ul>
      )}
      {!goal.total && !goal.finished && (
        <p className="text-sm text-app-muted">
          No lessons in this goal yet. <Link to={`/compass?view=edit&id=${plan.id}`} className="font-semibold text-app-accent underline underline-offset-2">Choose lessons for it</Link> and Compass will bring up the next one each study day.
        </p>
      )}
      {plan.hardDay && !goal.finished && goal.didToday === 0 && <p className="text-sm text-app-muted"><strong className="text-app-text">On a hard day:</strong> {plan.hardDay}</p>}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-app-line pt-3">
        <WeekDots week={weekMarks(plan, facts, today)} />
        <div className="min-w-52 flex-1"><FinishLine goal={goal} today={today} /></div>
      </div>
    </div>
  )
}

export default function GoalCard(props: Parameters<typeof GoalToday>[0]) {
  const { goal } = props
  return (
    <article aria-label={goal.plan.title} className={`${CARD} space-y-4 p-5`}>
      <header className="space-y-2">
        <h2 className="text-xl font-extrabold tracking-tight text-app-text">
          <Link to={goalLink(goal.plan.id)} className="hover:text-app-accent">{goal.plan.title}</Link>
        </h2>
        {goal.plan.why && <p className="text-sm text-app-muted">{goal.plan.why}</p>}
        <GoalProgress goal={goal} />
      </header>
      <GoalToday {...props} />
    </article>
  )
}
