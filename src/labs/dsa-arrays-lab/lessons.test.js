import { describe, expect, it } from 'vitest'
import { expectGuide, expectJsExercise, expectPythonExercise, hasPython, runLocalPython } from '../../components/exercise/checkLab.testkit.js'
import { runJs } from '../../components/exercise/runExercise.js'
import { pythonChecks, tests } from './checks.js'
import { guides } from './guides.js'
import { LESSONS_DATA, PY_BLANKS, PY_SOLUTIONS, PY_STARTERS } from './lessons.js'

describe.each(LESSONS_DATA.map((l, i) => [l.title, l, i]))('%s', (_, lesson, i) => {
  it('JavaScript: the starting code fails and the answer passes', () => {
    expectJsExercise({ starter: lesson.starterCode, blanks: lesson.blanks, solutions: lesson.solutions, test: tests[i] })
  })
  it.runIf(hasPython && PY_STARTERS[i])('Python: the answer passes', () => {
    expectPythonExercise({ starter: PY_STARTERS[i], blanks: PY_BLANKS[i], solutions: PY_SOLUTIONS[i], checks: pythonChecks[i] })
  })
  it('is taught first, without the answer', () => expectGuide(guides[i], [...lesson.solutions, ...(PY_SOLUTIONS[i] ?? [])]))
})

it('catches the usual mistakes', () => {
  const js = (i, code) => runJs({ code, starter: LESSONS_DATA[i].starterCode, blanks: [], test: tests[i] })
  // one place too far
  expect(js(0, 'function arrayGet(a, i) { if (i < 0 || i > a.length) return null; return a[i] }').testResult.ok).toBe(false)
  // shifting from the wrong end
  expect(js(1, 'function arrayInsert(arr, i, v) { const a = [...arr]; for (let j = i; j < arr.length; j++) a[j + 1] = a[j]; a[i] = v; return a }').testResult.ok).toBe(false)
  // giving up after the first value
  expect(js(3, 'function linearSearch(a, t) { for (let i = 0; i < a.length; i++) { if (a[i] === t) return i; return -1 } }').testResult.ok).toBe(false)
  // never shrinking the range, and never moving along the list
  expect(js(4, 'function binarySearch(a, t) { let lo = 0, hi = a.length - 1; while (lo <= hi) { const m = lo + Math.floor((hi - lo) / 2); if (a[m] === t) return m; if (a[m] < t) lo = m; else hi = m } return -1 }').error).toMatch(/without ending/)
  expect(js(5, 'function traverse(head) { const r = []; let c = head; while (c) r.push(c.val); return r }').error).toMatch(/without ending/)
})

it.runIf(hasPython)('says which line of the learner’s Python failed, and stops an endless loop', () => {
  expect(runLocalPython({ code: 'def array_get(arr, i):\n    return arr[i]', checks: pythonChecks[0] }).error).toBe('IndexError on line 2: list index out of range')
  expect(runLocalPython({ code: 'def array_get(arr, i):\n    while True: pass', checks: pythonChecks[0] }).error).toMatch(/TimeoutError.*without ending/)
})
