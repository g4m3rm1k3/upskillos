import { useState } from 'react'
import Question from './Question.jsx'

/**
 * A question in the middle of a lesson, to test yourself before moving on. It is not scored,
 * not saved, and not part of completing the lesson.
 */
export default function InlineCheck(question) {
  const [state, setState] = useState()
  return (
    <div className="my-6 rounded-2xl border-2 border-dashed border-app-line-strong p-4 sm:p-5">
      <p className="mb-3 text-[11px] font-black uppercase tracking-[0.15em] text-app-accent">Quick check</p>
      <Question question={question} state={state} onChange={setState} />
    </div>
  )
}
