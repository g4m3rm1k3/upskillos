import { expect, it } from 'vitest'
import { resolveAnswer } from '../components/lesson/quizGrading'

const lessons = import.meta.glob('./*/*/[0-9]*.js', { import: 'default' })

/** Every object inside a lesson that offers options to choose from. */
function questionsIn(lesson) {
  const found = []
  const seen = new Set()
  const visit = (value) => {
    if (!value || typeof value !== 'object' || seen.has(value)) return
    seen.add(value)
    if (Array.isArray(value.options) && value.options.length > 1) found.push(value)
    Object.values(value).forEach(visit)
  }
  visit(lesson)
  return found
}

/** What is wrong with the answer key of one question, or null. */
function problemWith(q) {
  if (typeof q.check === 'function' && q.options.every((option) => option?.label)) {
    const accepted = q.options.filter((option) => q.check(option.label)).length
    return accepted === 1 ? null : `accepts ${accepted} of its options`
  }
  if (!q.options.every((option) => typeof option === 'string') || (q.answer ?? q.correct) == null) return null
  const answer = resolveAnswer(q).toLowerCase()
  const right = q.options.filter((option) => option.toLowerCase() === answer).length
  return right === 1 ? null : `${right} of its options match the stored answer "${resolveAnswer(q)}"`
}

// A key that matches no option can never be answered, and one that matches several marks a
// wrong choice as right. Neither shows until a learner meets the question.
it('has exactly one right option in every multiple-choice question', async () => {
  const wrong = []
  for (const [file, load] of Object.entries(lessons)) {
    for (const q of questionsIn(await load())) {
      const problem = problemWith(q)
      if (problem) wrong.push(`${file} ${q.id ?? ''}: ${problem}`)
    }
  }
  expect(wrong).toEqual([])
}, 300_000)
