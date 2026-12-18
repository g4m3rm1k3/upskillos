#!/usr/bin/env node
// Runs every lesson's Python cells in Pyodide, the Python that the app's notebook uses.
//
// Cells of one lesson share their names, from top to bottom, as in the notebook; each lesson
// starts empty. A cell fails the check if it
//   - stops with an error, unless the learner has to complete it (it has a `challengeType`, or
//     its code has a blank, a TODO or a `pass`);
//   - has `expectError: 'TypeError'` and does not stop with that error;
//   - takes longer than 30 seconds, because it would freeze the learner's page.
//
// Usage:
//   node scripts/check_python_cells.mjs                          # every lesson (several minutes)
//   node scripts/check_python_cells.mjs <courseId>               # only that course
//   node scripts/check_python_cells.mjs --files <file> [file...]

import { once } from 'node:events'
import { register } from 'node:module'
import { relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'
import { lessonFilesFromArgs, repoRoot } from './lib/lesson-files.mjs'
import { problemWith, pythonCells } from './lib/python-cells.mjs'

const TIME_LIMIT = 30_000
const WORKERS = 2

// Lessons import diagrams the Vite way (`import url from './x.svg?url'`), which Node can't load.
register('./lib/asset-import-hooks.mjs', import.meta.url)

const startPython = async () => {
  const worker = new Worker(new URL('./lib/python-worker.mjs', import.meta.url))
  await once(worker, 'message')
  return worker
}

/** The error text of one cell, null if it ran, or 'late'. */
async function runCell(worker, message) {
  const answered = once(worker, 'message').then(([{ error }]) => error)
  worker.postMessage(message)
  let timer
  const late = new Promise((resolve) => { timer = setTimeout(resolve, TIME_LIMIT, 'late') })
  return Promise.race([answered, late]).finally(() => clearTimeout(timer))
}

/** Checks one worker's share of the lessons. Python can't be interrupted, so a late cell ends its worker. */
async function work(queue, report) {
  let worker = await startPython()
  for (let lesson = queue.shift(); lesson; lesson = queue.shift()) {
    const problems = []
    for (const [i, cell] of lesson.cells.entries()) {
      const error = await runCell(worker, { code: cell.code, isNewLesson: i === 0 })
      const problem = error === 'late'
        ? `It runs for more than ${TIME_LIMIT / 1000} seconds. The cells after it were not run.`
        : problemWith(cell, error, lesson.cells.slice(0, i))
      if (problem) problems.push(`cell "${cell.cellTitle ?? cell.id ?? i + 1}": ${problem}`)
      if (error !== 'late') continue
      await worker.terminate()
      worker = await startPython()
      break
    }
    report(lesson, problems)
  }
  await worker.terminate()
}

const lessons = []
for (const file of lessonFilesFromArgs(process.argv.slice(2))) {
  const cells = pythonCells((await import(pathToFileURL(file).href)).default)
  if (cells.length) lessons.push({ name: relative(repoRoot, file).replaceAll('\\', '/'), cells })
}

let problemCount = 0
const report = ({ name }, problems) => {
  problemCount += problems.length
  if (problems.length) console.log([name, ...problems].join('\n  '))
}
const queue = [...lessons]
await Promise.all(Array.from({ length: Math.min(WORKERS, lessons.length) }, () => work(queue, report)))

const cellCount = lessons.reduce((sum, { cells }) => sum + cells.length, 0)
console.log(`${cellCount} Python cells run in ${lessons.length} lessons, ${problemCount} with a problem.`)
process.exit(problemCount ? 1 : 0)
