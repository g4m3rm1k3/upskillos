import { describe, expect, it } from 'vitest'
import { expectGuide, expectJsExercise, expectPythonExercise, hasPython } from '../../components/exercise/checkLab.testkit.js'
import { runJs } from '../../components/exercise/runExercise.js'
import { pythonChecks, tests } from './checks.js'
import { guides } from './guides.js'
import { LESSONS_DATA, PY_BLANKS, PY_SOLUTIONS, PY_STARTERS } from './lessons.js'

describe.each(LESSONS_DATA.map((l, i) => [l.title, l, i]))('%s', (_, lesson, i) => {
  it('JavaScript: the starting code fails and the answer passes', () => {
    expectJsExercise({ starter: lesson.starterCode, blanks: lesson.blanks, solutions: lesson.solutions, test: tests[i] })
  })
  it.runIf(hasPython)('Python: the answer passes', () => {
    expectPythonExercise({ starter: PY_STARTERS[i], blanks: PY_BLANKS[i], solutions: PY_SOLUTIONS[i], checks: pythonChecks[i] })
  })
  it('is taught first, without the answer', () => expectGuide(guides[i], [...lesson.solutions, ...PY_SOLUTIONS[i]]))
})

it('catches the usual mistakes', () => {
  const wrong = (i, line) => {
    const { starterCode, blanks } = LESSONS_DATA[i]
    return runJs({ code: starterCode.replace(blanks[0], line), starter: starterCode, blanks: [], test: tests[i] }).testResult.ok
  }
  expect(wrong(1, 'dp[i] = Math.max(dp[i - 1], dp[i - 1] + nums[i]);')).toBe(false) // robbing neighbours
  expect(wrong(2, 'dp[a] = dp[a - c] + 1;')).toBe(false)                             // keeping the last coin tried
  expect(wrong(3, 'dp[i][j] = dp[i - 1][j] + 1;')).toBe(false)                       // using one letter twice
  expect(wrong(4, 'dp[i][w] = Math.max(dp[i - 1][w], dp[i][w - wt] + val);')).toBe(false) // taking an item twice
  expect(wrong(5, 'dp[i][j] = 1 + dp[i - 1][j - 1];')).toBe(false)                   // only ever replacing
})
