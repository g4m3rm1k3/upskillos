import { useEffect, useState } from 'react'
import { useSolvedChallenges } from '../notebooks/useSolvedChallenges.js'

/**
 * The goals of a terminal practice, ticked as the learner reaches them, in order. Reaching all of
 * them is saved with the lesson, under `practiceId`.
 * `state` is what each goal's `done` looks at: the practice's shell or repository.
 */
export default function PracticeGoals({ practiceId, goals, state, onRestart }) {
  const [reached, setReached] = useState(0)
  const [hintShown, setHintShown] = useState(-1)
  const { isSolved, markSolved } = useSolvedChallenges()
  const savedId = `practice:${practiceId}`, isDone = reached === goals.length, wasSolved = isSolved(savedId)

  // Runs after every redraw, because commands change `state` in place.
  useEffect(() => {
    if (!isDone && goals[reached].done(state)) setReached(reached + 1)
  })
  useEffect(() => {
    if (isDone && !wasSolved) markSolved(savedId)
  }, [isDone, wasSolved, savedId]) // eslint-disable-line react-hooks/exhaustive-deps -- markSolved is new on every render

  const restart = () => {
    setReached(0)
    setHintShown(-1)
    onRestart()
  }

  return (
    <section className="mb-3 rounded-lg border border-app-line bg-app-panel p-4 text-sm text-app-text" aria-label="Goals">
      <div className="mb-2 flex items-center justify-between gap-3">
        <strong aria-live="polite">{isDone ? '✓ All goals reached' : `Goals: ${reached} of ${goals.length}`}</strong>
        <div className="flex items-center gap-3">
          {wasSolved && <span className="text-xs font-bold text-app-ok">✓ Solved</span>}
          <button type="button" onClick={restart} className="rounded border border-app-line px-2 py-1 text-xs text-app-muted hover:text-app-text">Start again</button>
        </div>
      </div>
      <ol className="space-y-2">
        {goals.map((goal, i) => (
          <li key={goal.text} className={i === reached ? '' : 'text-app-muted'}>
            <span className={i < reached ? 'font-bold text-app-ok' : ''}>{i < reached ? '✓' : `${i + 1}.`}</span> {goal.text}
            {i === reached && (hintShown === i
              ? <p className="mt-1 text-app-muted">{goal.hint}</p>
              : <button type="button" onClick={() => setHintShown(i)} className="ml-2 text-xs text-app-accent underline">Hint</button>)}
          </li>
        ))}
      </ol>
    </section>
  )
}
