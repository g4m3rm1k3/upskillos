// The checks every lab built on this folder must pass, for its own test file to call: the starting code
// fails, the shown answer passes in each language, and every exercise has its teaching text.
import { spawnSync } from 'node:child_process'
import { expect } from 'vitest'
import { fillBlanks } from '../../utils/fillBlanks.ts'
import { pythonOutcome, pythonScript, runJs } from './runExercise.js'

const PYTHON = ['python', 'python3', 'py'].find(name => spawnSync(name, ['--version']).status === 0)
export const hasPython = Boolean(PYTHON)

/** Runs an answer in the computer's own Python, as the page runs it in Pyodide. */
export function runLocalPython(options) {
  const run = spawnSync(PYTHON, ['-X', 'utf8', '-c', `${pythonScript(options)}\nprint(_exercise_result)`], { encoding: 'utf8' })
  if (run.status !== 0) throw new Error(run.stderr)
  return pythonOutcome(run.stdout)
}

const failures = result => result.error ?? result.testResult.checks.filter(c => !c.pass).map(c => `${c.label}: ${c.got}`)

export function expectJsExercise({ starter, blanks, solutions, test, helpers }) {
  for (const blank of blanks) expect(starter).toContain(blank)
  expect(runJs({ code: starter, starter, blanks, test, helpers }).unfinished).toBe(true)
  const answer = runJs({ code: fillBlanks(starter, blanks, solutions), starter, blanks, test, helpers })
  expect(failures(answer)).toEqual([])
}

export function expectPythonExercise({ starter, blanks, solutions, checks, prelude }) {
  for (const blank of blanks) expect(starter).toContain(blank)
  expect(failures(runLocalPython({ code: fillBlanks(starter, blanks, solutions), checks, prelude }))).toEqual([])
}

/** The teaching text is there, shows code for each language, and doesn't give the answer away. */
export function expectGuide(guide, answers) {
  expect(guide.need.length).toBeGreaterThan(1)
  expect(guide.hints.length).toBeGreaterThan(1)
  expect(guide.why.length).toBeGreaterThan(80)
  const squash = s => s.replace(/[\s;`]/g, '')
  const before = squash([...guide.need.flatMap(n => Object.values(n)), ...guide.hints].join('\n'))
  for (const answer of answers.filter(a => squash(a).length > 12)) expect(before).not.toContain(squash(answer))
}
