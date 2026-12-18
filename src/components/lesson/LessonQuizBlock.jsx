// The graded quiz at the end of a lesson. Each answer is kept in ProgressContext, so it survives
// navigation and syncs with the account. The score is always worked out from those answers.
import { useState, useCallback, useEffect } from 'react'
import { useProgress } from '../../hooks/useProgress.js'
import Question from './Question.jsx'

const RESULTS = [
  { from: 1, label: 'Complete', colour: 'text-app-ok', border: 'border-app-ok', advice: 'This lesson is marked complete in your progress.' },
  { from: 0.6, label: 'Partial credit', colour: 'text-app-warn', border: 'border-app-warn', advice: 'Review what you missed, then try those questions again.' },
  { from: 0, label: 'Needs review', colour: 'text-app-error', border: 'border-app-error', advice: 'Go back through the lesson, then try the questions you missed again.' },
]

export default function LessonQuizBlock({ lessonId, questions }) {
  const { setQuizScore, markCheckpoint, setQuizStates, getQuizStates, ensureQuizTotal } = useProgress()
  const total = questions.length

  // Question states live inside oc-progress so they sync to Firebase automatically.
  const [questionStates, setQuestionStates] = useState(() => getQuizStates(lessonId))

  useEffect(() => {
    setQuestionStates(getQuizStates(lessonId))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId])

  // Seed quiz.total as soon as this block mounts — see ensureQuizTotal's
  // comment in ProgressContext.jsx for why this matters (otherwise an
  // unattempted quiz is indistinguishable from "no quiz" and a reading
  // checkpoint can wrongly mark the lesson complete).
  useEffect(() => {
    ensureQuizTotal(lessonId, total)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, total])

  // Derive score directly from question state — never from a separate counter.
  const submitted = Object.entries(questionStates).filter(([, s]) => s.submitted)
  const correct = submitted.filter(([, s]) => s.correct).length
  const attempted = submitted.length
  const allAttempted = attempted === total

  // Keep ProgressContext score in sync whenever the derived score changes.
  useEffect(() => {
    if (attempted > 0) {
      setQuizScore(lessonId, correct, attempted, total)
    }
    if (allAttempted && correct === total) {
      markCheckpoint(lessonId, 'quiz-passed')
    }
  }, [lessonId, correct, attempted, allAttempted, total, setQuizScore, markCheckpoint])

  const handleQuestionChange = useCallback((index, newState) => {
    // Compute `next` directly instead of inside setQuestionStates' updater —
    // React invokes that updater during this component's render phase, so
    // calling setQuizStates (a different provider's setState) from in there
    // triggered a real "update while rendering a different component"
    // warning. Only called from the click handler below, so questionStates
    // is never stale here.
    const next = { ...questionStates, [index]: newState }
    setQuestionStates(next)
    setQuizStates(lessonId, next)
  }, [questionStates, lessonId, setQuizStates])

  const result = allAttempted ? RESULTS.find(({ from }) => correct / total >= from) : null
  const remaining = total - attempted

  return (
    <section className="mx-4 mt-20 overflow-hidden rounded-3xl border border-app-line bg-app-panel lg:mx-0">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-app-line px-4 py-5 sm:px-8">
        <div>
          <h2 className="text-2xl font-black text-app-text">Lesson quiz</h2>
          <p className="text-sm text-app-muted">
            {total} question{total !== 1 && 's'}. Answer all of them correctly to complete the lesson.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5 text-xs text-app-muted">
          {attempted > 0 && (
            <p><span className="text-2xl font-black tabular-nums text-app-text">{correct}</span> / {total} correct</p>
          )}
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-app-line">
              <div className="h-full bg-app-accent transition-all duration-500" style={{ width: `${(attempted / total) * 100}%` }} />
            </div>
            {attempted}/{total} answered
          </div>
        </div>
      </header>

      <div className="space-y-6 bg-app-sunk p-4 sm:p-8">
        {questions.map((question, i) => (
          <Question
            key={`${lessonId}-${question.id ?? i}`}
            question={question}
            number={i + 1}
            state={questionStates[i]}
            onChange={(state) => handleQuestionChange(i, state)}
          />
        ))}
        {result && (
          <div className={`rounded-xl border bg-app-panel p-4 ${result.border}`}>
            <p className={`font-semibold ${result.colour}`}>{correct}/{total} correct: {result.label}</p>
            <p className="mt-1 text-sm text-app-muted">{result.advice}</p>
          </div>
        )}
        {!result && attempted > 0 && (
          <p className="text-center text-xs text-app-muted">
            {remaining} question{remaining !== 1 && 's'} left. Answer all {total} to see your result.
          </p>
        )}
      </div>
    </section>
  )
}
