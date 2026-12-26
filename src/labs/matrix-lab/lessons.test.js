import { describe, expect, it } from 'vitest'
import { fillBlanks } from '../../utils/fillBlanks.ts'
import { expectGuide, expectJsExercise, expectPythonExercise, hasPython } from '../../components/exercise/checkLab.testkit.js'
import { runJs } from '../../components/exercise/runExercise.js'
import { helpers, pythonChecks, runMatlab, tests } from './checks.js'
import { guides } from './guides.js'
import { LESSONS, MATLAB_BLANKS, MATLAB_SOLUTIONS, MATLAB_STARTERS, PYTHON_BLANKS, PYTHON_SOLUTIONS, PYTHON_STARTERS } from './lessons.js'

describe.each(LESSONS.map((l, i) => [l.title, l, i]))('%s', (_, lesson, i) => {
  it('JavaScript: the starting code fails and the answer passes', () => {
    expectJsExercise({ starter: lesson.starterCode, blanks: lesson.blanks, solutions: lesson.solutions, test: tests[i], helpers })
  })
  it.runIf(hasPython)('Python: the answer passes', () => {
    expectPythonExercise({ starter: PYTHON_STARTERS[i], blanks: PYTHON_BLANKS[i], solutions: PYTHON_SOLUTIONS[i], checks: pythonChecks[i], prelude: 'from math import *' })
  })
  it('MATLAB: the starting code fails and the answer passes', () => {
    const [starter, blanks] = [MATLAB_STARTERS[i], MATLAB_BLANKS[i]]
    expect(runMatlab({ code: starter, blanks, lesson: i }).unfinished).toBe(true)
    const run = runMatlab({ code: fillBlanks(starter, blanks, MATLAB_SOLUTIONS[i]), blanks, lesson: i })
    expect(run.error ?? run.testResult.checks.filter(c => !c.pass)).toEqual([])
  })
  it('is taught first, without the answer', () => expectGuide(guides[i], [...lesson.solutions, ...PYTHON_SOLUTIONS[i], ...MATLAB_SOLUTIONS[i]]))
})

it('catches the usual mistakes', () => {
  const wrong = (i, ...lines) => {
    const { starterCode, blanks } = LESSONS[i]
    return runJs({ code: fillBlanks(starterCode, blanks, lines), starter: starterCode, blanks: [], test: tests[i], helpers }).testResult.ok
  }
  expect(wrong(0, 'N[r1] = N[r2]; N[r2] = N[r1];')).toBe(false) // the first write destroys a row
  expect(wrong(3, LESSONS[3].solutions[0], 'A[r][col] / A[pivotRow][col]')).toBe(false) // no minus sign
  expect(wrong(5, '1', 'det *= A[i][i];')).toBe(false) // the swaps forgotten
  expect(wrong(7, 'v.reduce((s, x) => s + x, 0)', 'v.map(x => x / norm)')).toBe(false) // added, not squared
})
