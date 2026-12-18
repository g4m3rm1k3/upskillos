import { useEffect, useState } from 'react'

/** The goals of a practice, ticked as the repository reaches them. A reached goal stays ticked. */
export default function GitGoals({ goals, git, onRestart }) {
  const [reached, setReached] = useState(() => goals.map(() => false))
  const [hintShown, setHintShown] = useState(-1)
  const current = reached.indexOf(false)

  // Goals build on each other, so only the next one is checked. Runs after every redraw,
  // because the repository changes in place.
  useEffect(() => {
    if (current >= 0 && goals[current].done(git)) setReached(before => before.map((done, i) => done || i === current))
  })

  const restart = () => {
    setReached(goals.map(() => false))
    setHintShown(-1)
    onRestart()
  }

  return (
    <section className="mb-3 rounded-lg border border-app-line bg-app-panel p-4 text-sm text-app-text" aria-label="Goals">
      <div className="mb-2 flex items-center justify-between">
        <strong aria-live="polite">{current < 0 ? '✓ All goals reached' : `Goals: ${reached.filter(Boolean).length} of ${goals.length}`}</strong>
        <button type="button" onClick={restart} className="rounded border border-app-line px-2 py-1 text-xs text-app-muted hover:text-app-text">Start again</button>
      </div>
      <ol className="space-y-2">
        {goals.map((goal, i) => (
          <li key={goal.text} className={i === current ? '' : 'text-app-muted'}>
            <span className={reached[i] ? 'font-bold text-app-ok' : ''}>{reached[i] ? '✓' : `${i + 1}.`}</span> {goal.text}
            {i === current && (hintShown === i
              ? <p className="mt-1 text-app-muted">{goal.hint}</p>
              : <button type="button" onClick={() => setHintShown(i)} className="ml-2 text-xs text-app-accent underline">Hint</button>)}
          </li>
        ))}
      </ol>
    </section>
  )
}
