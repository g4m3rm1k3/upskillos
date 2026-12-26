import { describe, expect, it } from 'vitest'
import { expectGuide, expectJsExercise, expectPythonExercise, hasPython } from '../../components/exercise/checkLab.testkit.js'
import { runJs } from '../../components/exercise/runExercise.js'
import { nodeClass, pythonChecks, tests } from './checks.js'
import { guides } from './guides.js'
import { LESSONS, PY_BLANKS, PY_SOLUTIONS, PY_STARTERS } from './lessons.js'

describe.each(LESSONS.map((l, i) => [l.title, l, i]))('%s', (_, lesson, i) => {
  it('JavaScript: the starting code fails and the answer passes', () => {
    expectJsExercise({ starter: lesson.starterCode, blanks: lesson.blanks, solutions: lesson.solutions, test: tests[i] })
  })
  it.runIf(hasPython)('Python: the answer passes', () => {
    expectPythonExercise({ starter: PY_STARTERS[i], blanks: PY_BLANKS[i], solutions: PY_SOLUTIONS[i], checks: pythonChecks[i], prelude: i > 0 ? nodeClass : '' })
  })
  it('is taught first, without the answer', () => expectGuide(guides[i], [...lesson.solutions, ...(PY_SOLUTIONS[i])]))
})

it('catches the usual mistakes', () => {
  const js = (i, code) => runJs({ code, starter: LESSONS[i].starterCode, blanks: [], test: tests[i] })
  // a new node linked to itself: the checks must fail, not hang
  expect(js(1, 'function prepend(h, value) { const n = { value, next: null }; n.next = n; return n } function append(h, value) { return prepend(h, value) }').testResult.ok).toBe(false)
  // returning the old head, which is now the last node
  expect(js(3, 'function reverseList(head) { let prev = null, cur = head; while (cur) { const next = cur.next; cur.next = prev; prev = cur; cur = next } return head }').testResult.ok).toBe(false)
  // comparing before moving
  expect(js(4, 'function hasCycle(head) { let s = head, f = head; while (f && f.next) { if (s === f) return true; s = s.next; f = f.next.next } return false }').testResult.ok).toBe(false)
})
