// One goal in full: today, then every lesson in it, then its own steps and what happened so far.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import StepRow from '../../../paths/StepRow.jsx'
import { count, daysText, fullDay, nearDay } from '../dates'
import type { GoalView, StepFacts } from '../goalPlan'
import { goalStages } from '../goalSources'
import { formatTime } from '../montyNudge'
import type { useCompass } from '../useCompass'
import { BUTTON, CARD, HEADING } from '../ui'
import { GoalProgress, GoalToday } from './GoalCard'
import ActionRow from './ActionRow'

const CHOICES = { keep: 'kept the plan', lighter: 'made it lighter', more: 'did a bit more', pause: 'paused' }

export default function GoalPage({ goal, today, facts, compass, openStep, onDeleted }: {
  goal: GoalView
  today: string
  facts: StepFacts & { setKnown: (stepId: string, known: boolean) => void }
  compass: ReturnType<typeof useCompass>
  openStep: (planId: string, stepId: string) => void
  onDeleted: () => void
}) {
  const [deleting, setDeleting] = useState(false)
  const { plan } = goal
  const history = plan.actions.flatMap(a => a.log.filter(l => l.note || l.blocker).map(l => ({ date: l.date, text: `${a.label}: ${l.note ?? `couldn’t, ${l.blocker}`}` })))
    .concat((plan.reviews ?? []).map(r => ({ date: r.date, text: `Kept ${r.kept} of ${count(r.planned, 'planned day')} and ${CHOICES[r.choice]}.${r.note ? ` “${r.note}”` : ''}` })))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12)

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className={`${CARD} space-y-3 p-5`}>
        <div className="flex flex-wrap items-start gap-2">
          <h1 className="min-w-0 flex-1 text-2xl font-extrabold tracking-tight text-app-text">{plan.title}</h1>
          <Link to={`/compass?view=edit&id=${plan.id}`} className={BUTTON.plain}>Change</Link>
          {plan.status === 'active' && <button type="button" onClick={() => compass.setStatus(plan.id, 'paused')} className={BUTTON.plain}>Pause</button>}
          {plan.status === 'active' && !goal.finished && <button type="button" onClick={() => compass.setStatus(plan.id, 'completed')} className={BUTTON.plain}>Finished</button>}
          <button type="button" onClick={() => setDeleting(true)} className={`${BUTTON.quiet} hover:text-app-error`}>Delete</button>
        </div>
        {deleting && (
          <div role="alertdialog" aria-label="Delete this goal?" className="rounded-xl border border-app-error p-3 text-sm text-app-text">
            <p>Delete this goal and its history? Lessons you finished stay finished. This can’t be undone.</p>
            <div className="mt-2 flex gap-2">
              <button autoFocus type="button" onClick={() => setDeleting(false)} className={BUTTON.plain}>Keep it</button>
              <button type="button" onClick={() => { compass.deleteGoal(plan.id); onDeleted() }} className={`${BUTTON.plain} border-app-error text-app-error`}>Delete</button>
            </div>
          </div>
        )}
        {plan.why && <p className="text-app-muted">{plan.why}</p>}
        {plan.focus && <p className="text-sm text-app-muted">Starting with: {plan.focus}</p>}
        {plan.track && <p className="text-sm text-app-muted">{count(plan.track.perDay, 'lesson')} each time, {daysText(plan.track.days)}{plan.track.time && ` at ${formatTime(plan.track.time)}`}{plan.track.finishBy && `, to finish by ${nearDay(plan.track.finishBy, today)}`}.</p>}
        <GoalProgress goal={goal} />
      </header>

      {plan.status === 'active' ? <section aria-label="Today" className={`${CARD} p-5`}><h2 className={`${HEADING} mb-3`}>Today</h2><GoalToday {...{ goal, today, facts, compass, openStep }} /></section> : (
        <section className={`${CARD} flex flex-wrap items-center gap-3 p-5`}>
          <p className="flex-1 text-app-text">
            {plan.status === 'paused' ? 'Paused. It asks nothing of you until you start it again, and your place is kept.' : `✓ Finished${plan.completedOn ? ` on ${fullDay(plan.completedOn)}` : ''}.${plan.reward ? ` Your reward: ${plan.reward}` : ''}`}
          </p>
          <button type="button" onClick={() => compass.setStatus(plan.id, 'active')} className={plan.status === 'paused' ? BUTTON.main : BUTTON.plain}>{plan.status === 'paused' ? 'Start again today' : 'Open it again'}</button>
        </section>
      )}

      {goalStages(plan).map(stage => (
        <section key={stage.key} aria-label={stage.title} className={`${CARD} p-5`}>
          <h2 className={HEADING}>{stage.title}</h2>
          {stage.why && <p className="mt-0.5 text-sm text-app-muted">{stage.why}</p>}
          <ul className="mt-2">
            {stage.steps.map(id => <StepRow key={id} stepId={id} status={facts.statusOf(id)} isNext={id === goal.next} onOpen={() => openStep(plan.id, id)} onKnown={(known: boolean) => facts.setKnown(id, known)} />)}
          </ul>
        </section>
      ))}

      {plan.actions.length > 0 && (
        <section aria-label="Your own steps" className={`${CARD} p-5`}>
          <h2 className={`${HEADING} mb-3`}>Your own steps</h2>
          <ul className="space-y-2">
            {plan.actions.map(a => <ActionRow key={a.id} action={a} today={today} due={plan.status === 'active'} onLog={(outcome, text) => compass.logAction(plan.id, a.id, outcome, text)} />)}
          </ul>
        </section>
      )}

      {history.length > 0 && (
        <section aria-label="So far" className={`${CARD} p-5`}>
          <h2 className={`${HEADING} mb-2`}>So far</h2>
          <ul className="space-y-1.5 text-sm">{history.map((h, i) => <li key={i} className="text-app-text"><span className="text-app-muted">{fullDay(h.date)}:</span> {h.text}</li>)}</ul>
        </section>
      )}
    </div>
  )
}
