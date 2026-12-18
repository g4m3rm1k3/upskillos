// A short exercise made from a lesson's own examples: which explanation belongs to this step?
import { useMemo, useState } from 'react'
import KatexBlock from '../math/KatexBlock.jsx'
import MarkdownProse from '../math/MarkdownProse.jsx'
import { matchingStep } from './matchingStep.js'

const LOOK = {
  open: 'border-app-line bg-app-panel hover:border-app-accent',
  right: 'border-app-ok bg-app-sunk',
  wrong: 'border-app-error bg-app-sunk',
}

export default function MatchTheStep({ lesson }) {
  const question = useMemo(() => matchingStep(lesson), [lesson])
  const [choice, setChoice] = useState(null)
  if (!question) return null

  const isRight = choice === question.answer
  return (
    <section className="mt-10 rounded-2xl border border-app-line bg-app-sunk p-5 text-app-text">
      <h3 className="text-lg font-semibold">Match the step</h3>
      <p className="mb-4 mt-1 text-sm text-app-muted">
        This line is from {question.source ? `the example “${question.source}”` : 'an example above'}. Which explanation belongs to it?
      </p>
      <div className="mb-3 overflow-x-auto rounded-lg border border-app-line bg-app-panel p-3">
        <KatexBlock expr={question.step} />
      </div>
      <div className="space-y-2">
        {question.options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={choice === option}
            onClick={() => setChoice(option)}
            className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${LOOK[choice !== option ? 'open' : isRight ? 'right' : 'wrong']}`}
          >
            <MarkdownProse text={option} className="[&_p]:mb-0 [&_p]:text-sm" />
          </button>
        ))}
      </div>
      {choice !== null && (
        <p role="status" className={`mt-3 text-sm font-medium ${isRight ? 'text-app-ok' : 'text-app-error'}`}>
          {isRight ? 'Correct.' : 'That one explains another step. Compare this line with the one before it in the example.'}
        </p>
      )}
    </section>
  )
}
