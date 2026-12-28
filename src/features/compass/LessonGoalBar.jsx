// Keeps a learner on their goal while they are in one of its lessons: where they are, and what is next.
// The goal is in the lesson's address (?goal=<id>), as a learning path is in PathBar.
import { Link, useSearchParams } from 'react-router-dom'
import { findStep } from '../../paths/learningPaths.ts'
import { useGoals, useOpenGoalStep } from './useGoals.ts'
import { BUTTON } from './ui.ts'

export default function LessonGoalBar({ stepId }) {
  const [search] = useSearchParams()
  return search.get('goal') ? <Bar goalId={search.get('goal')} stepId={stepId} /> : null
}

function Bar({ goalId, stepId }) {
  const { goals, facts, today, compass } = useGoals()
  const openStep = useOpenGoalStep()
  const goal = goals.find(g => g.plan.id === goalId)
  const place = goal?.plan.track?.steps.indexOf(stepId) ?? -1
  if (place < 0) return null
  const status = facts.statusOf(stepId)
  const done = status === 'complete' || status === 'known'
  const worked = goal.plan.sessions?.some(s => s.date === today && s.stepId === stepId)
  const following = goal.next && goal.next !== stepId && findStep(goal.next)
  return (
    <aside aria-label="Your goal" className="my-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-app-line bg-app-panel px-4 py-3 text-sm max-sm:mx-3">
      <span className="text-app-muted">
        <Link to={`/compass?view=goal&id=${goalId}`} className="font-semibold text-app-accent">{goal.plan.title}</Link> · lesson {place + 1} of {goal.total}
      </span>
      <span className="ml-auto flex flex-wrap items-center gap-2">
        {done ? <span className="font-semibold text-app-ok">✓ Done</span> : (
          <button type="button" aria-pressed={Boolean(worked)} onClick={() => compass.toggleSession(goalId, stepId)} title="Counts today as done, without finishing the lesson" className={BUTTON.plain}>
            {worked ? '✓ Worked on it today' : 'Stop here for today'}
          </button>
        )}
        {done && following && <button type="button" onClick={() => openStep(goalId, following.id)} className={BUTTON.main}>Next: {following.title}</button>}
      </span>
    </aside>
  )
}
