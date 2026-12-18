// Turns a question as a lesson writes it into what Question.jsx shows. No React here.
import { resolveAnswer, type QuizQuestion } from './quizGrading'

/** A question in a lesson. The older field names are still in use. */
export interface WrittenQuestion extends QuizQuestion {
  text?: string
  /** Older lessons name the text `question`. */
  question?: string
  hint?: string
  hints?: string[]
  /** Why the answer is right. The learner sees it after answering, never before. */
  explanation?: string
}

// "All of them", "Neither", "None of the above": only make sense after the other options.
const COMES_LAST = /^(all|none|both|neither|either|any)( of .{1,20})?[.!]?$|\bof the above\b/i
// "Both A and C" names the other options by letter, so none of them may move.
const NAMES_A_LETTER = /\b[A-D],? (and|or|nor) [A-D]\b|\b(options?|answers?|choices?) [A-D]\b/i

/** Numbers from 0 to 1 that depend only on `text`. */
function randomFrom(text: string) {
  let state = 2166136261
  for (const letter of text) state = Math.imul(state ^ letter.codePointAt(0)!, 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * The options in the order to show them: mixed, so that the place of the right answer says
 * nothing, and the same on every visit. `seed` is the question's text.
 */
export function orderOptions(options: string[], seed: string): string[] {
  if (options.some((option) => NAMES_A_LETTER.test(option))) return options
  const random = randomFrom(seed)
  const mixed = options.filter((option) => !COMES_LAST.test(option))
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]]
  }
  return [...mixed, ...options.filter((option) => COMES_LAST.test(option))]
}

export function presentQuestion(written: WrittenQuestion) {
  const text = written.text ?? written.question ?? ''
  const hints = written.hints ?? (written.hint ? [written.hint] : [])
  return {
    type: written.type ?? 'choice',
    text,
    options: orderOptions(written.options ?? [], text),
    answer: resolveAnswer(written),
    hints,
    // Without an explanation, the last hint comes closest to one.
    explanation: written.explanation ?? hints.at(-1) ?? null,
  }
}
