import { useState } from 'react'
import Question from './Question.jsx'

/**
 * The "Understanding check" in the middle of a lesson (`lesson.assessment`). Nothing is scored
 * or saved; LessonQuizBlock is the graded quiz at the end.
 */
export default function AssessmentBlock({ assessment }) {
  const questions = assessment?.questions ?? []
  const [states, setStates] = useState({})
  if (questions.length === 0) return null

  return (
    <section className="mt-12 overflow-hidden rounded-3xl border border-app-line bg-app-panel">
      <header className="border-b border-app-line px-6 py-5">
        <h2 className="text-lg font-bold text-app-text">Understanding check</h2>
        <p className="mt-0.5 text-xs text-app-muted">
          {questions.length} question{questions.length !== 1 && 's'}, not graded
        </p>
      </header>
      <div className="space-y-6 p-4 sm:p-6">
        {questions.map((question, i) => (
          <Question
            key={question.id ?? i}
            question={question}
            number={i + 1}
            state={states[i]}
            onChange={(state) => setStates((all) => ({ ...all, [i]: state }))}
          />
        ))}
      </div>
    </section>
  )
}
