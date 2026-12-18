#!/usr/bin/env node
// Runs every lesson's SQL cells in SQLite, with the code the notebook uses
// (src/components/notebooks/sqlCells.js).
//
//   - The examples run from top to bottom on one database, as "Run all examples" does. One must
//     stop with an error if it has `expectsError`, and must not otherwise.
//   - A challenge's starting code must fail the check, and its solution must pass it.
//
// Usage:
//   node scripts/run_sql_cells.mjs                          # every lesson
//   node scripts/run_sql_cells.mjs <courseId>               # only that course
//   node scripts/run_sql_cells.mjs --files <file> [file...]

import { register } from 'node:module'
import { relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import initSqlJs from 'sql.js'
import { lessonFilesFromArgs, repoRoot } from './lib/lesson-files.mjs'

register('./lib/asset-import-hooks.mjs', import.meta.url)
const { checkChallenge, openDatabase, runSql } = await import('../src/components/notebooks/sqlCells.js')

/** The cells of every SQLNotebook in a lesson, one list for each notebook. */
function sqlNotebooks(value) {
  if (!value || typeof value !== 'object') return []
  if (value.id === 'SQLNotebook') return [(value.initialProps ?? value.props)?.initialCells ?? []]
  return Object.values(value).flatMap(sqlNotebooks)
}

function problemsIn(SQL, cells) {
  const problems = []
  if (new Set(cells.map((cell) => cell.id)).size < cells.length) problems.push('Two cells have the same id.')
  const db = openDatabase(SQL, cells)
  for (const cell of cells.filter(({ setup }) => !setup)) {
    const say = (problem) => problems.push(`${cell.id} "${cell.label}": ${problem}`)
    if (cell.type === 'challenge') {
      if (!cell.task || !cell.solution) { say('A challenge needs a task and a solution.'); continue }
      const solved = checkChallenge(SQL, cells, cell, cell.solution)
      if (!solved.pass) say(`Its solution fails the check. ${solved.message}`)
      if (checkChallenge(SQL, cells, cell, cell.sql).pass) say('Its starting code already passes the check.')
    } else {
      const { error } = runSql(db, cell.sql)
      if (error && !cell.expectsError) say(error)
      if (!error && cell.expectsError) say('It has expectsError, but it runs without one.')
    }
  }
  db.close()
  return problems
}

const SQL = await initSqlJs()
let cellCount = 0
let problemCount = 0
for (const file of lessonFilesFromArgs(process.argv.slice(2))) {
  const lesson = (await import(pathToFileURL(file).href)).default
  for (const cells of sqlNotebooks(lesson)) {
    cellCount += cells.length
    for (const problem of problemsIn(SQL, cells)) {
      problemCount++
      console.log(`${relative(repoRoot, file).replaceAll('\\', '/')}\n  ${problem}`)
    }
  }
}
console.log(`\n${cellCount} SQL cells run, ${problemCount} with a problem.`)
process.exitCode = problemCount ? 1 : 0
