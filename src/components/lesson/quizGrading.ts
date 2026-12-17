// Grading shared by every lesson question block (LessonQuizBlock, AssessmentBlock).
// No React here: plain functions, tested in quizGrading.test.ts.
import { evaluate as mathEval, simplify as mathSimplify } from 'mathjs'

export interface QuizQuestion {
  type?: 'choice' | 'input' | string
  options?: string[]
  /** The correct option's text, its index in `options`, or an expression for input questions. */
  answer?: string | number
  /** Older lessons name the answer `correct`. */
  correct?: string | number
}

/**
 * The text a learner's answer is compared with. A numeric answer on a question
 * with options is the index of the correct option, so it becomes that option's text.
 */
export function resolveAnswer(q: QuizQuestion): string {
  const index = typeof q.answer === 'number' ? q.answer
    : typeof q.correct === 'number' ? q.correct : undefined
  if (typeof index === 'number' && Array.isArray(q.options) && q.options[index] !== undefined) return q.options[index]
  return String(q.answer ?? q.correct ?? '')
}

/**
 * True when the learner's answer matches: exactly (ignoring case), as an equal
 * number or equivalent expression (checked with mathjs), or ignoring spaces
 * and one pair of outer parentheses.
 */
export function evaluateAnswer(userRaw: string | null | undefined, correctRaw: string): boolean {
  if (!userRaw?.trim()) return false
  const user = userRaw.trim()
  const correct = correctRaw.trim()

  if (user.toLowerCase() === correct.toLowerCase()) return true

  try {
    const scope = { x: 2.7183, t: 1.4142, n: 3 }
    const uVal = mathEval(user, { ...scope })
    const cVal = mathEval(correct, { ...scope })

    if (typeof uVal === 'number' && typeof cVal === 'number') {
      if (Math.abs(uVal - cVal) < 1e-6) return true
    }

    const diff = mathSimplify(`(${user}) - (${correct})`)
    const diffVal = mathEval(diff.toString(), { ...scope })
    if (typeof diffVal === 'number' && Math.abs(diffVal) < 1e-6) return true
  } catch {
    // not an expression: fall through to the text comparison
  }

  const norm = (s: string) => s.toLowerCase().replace(/\s/g, '').replace(/^\((.+)\)$/, '$1')
  return norm(user) === norm(correct)
}
