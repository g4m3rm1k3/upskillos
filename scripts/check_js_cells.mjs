#!/usr/bin/env node
// Syntax-checks every embedded JS sandbox cell (the canvas/DOM "startCode"
// blocks used by geometry/CNC/etc visualizations) using acorn (already a
// dependency). This is a lighter check than scripts/check_python_cells.mjs —
// it doesn't run the code, since these cells need a real DOM or canvas
// (scripts/run_js_cells.mjs does that, in a browser). It finds syntax errors, and names that
// nothing defines: those in a click handler stay hidden until a learner clicks.
//
// Usage:
//   node scripts/check_js_cells.mjs                  # every lesson
//   node scripts/check_js_cells.mjs <courseId>        # only that course
//   node scripts/check_js_cells.mjs --files <file> [file...]  # PR diff

import { register } from 'module'
import { relative } from 'path'
import { pathToFileURL } from 'url'
import * as acorn from 'acorn'
import { findUndefinedNames } from './lib/cell-names.mjs'
import { cellName, extractJsCells } from './lib/js-cells.mjs'
import { lessonFilesFromArgs, repoRoot } from './lib/lesson-files.mjs'

// Lessons import diagrams the Vite way (`import url from './x.svg?url'`), which Node can't load.
register('./lib/asset-import-hooks.mjs', import.meta.url)

// The code runs inside a function in the cell's frame, and `???` marks a blank for the learner.
function syntaxError(code) {
  try {
    acorn.parse(code.replaceAll('???', 'BLANK'), { ecmaVersion: 'latest', allowReturnOutsideFunction: true })
    return null
  } catch (error) {
    const line = code.split('\n')[error.loc.line - 1].trim().slice(0, 100)
    return `${error.message}: ${line}`
  }
}

// A challenge to fix a syntax error says so with `startsBroken: true`; its solution must still parse.
function cellProblems(cell) {
  const fields = cell.startsBroken ? ['solutionCode'] : ['startCode', 'solutionCode']
  const problems = fields
    .filter((field) => typeof cell[field] === 'string')
    .map((field) => ({ field, problem: syntaxError(cell[field]) }))
    .filter(({ problem }) => problem)
  if (cell.startsBroken && !syntaxError(cell.startCode)) {
    problems.push({ field: 'startsBroken', problem: 'The starting code has no syntax error, so remove startsBroken.' })
  }
  return problems
}

// Code that should work as it stands. A challenge's start, or an exercise with a blank, may
// leave names for the learner to define.
function finishedCode(cell) {
  const isUnfinished = cell.type === 'challenge' || cell.startsBroken || /\bTODO\b|YOUR CODE|\?\?\?/.test(cell.startCode)
  return [...(isUnfinished ? [] : ['startCode']), 'solutionCode'].filter((field) => typeof cell[field] === 'string' && !syntaxError(cell[field]))
}

/** Reports names that nothing defines, unless the cell lists them in `undefinedOnPurpose`. */
function reportUndefinedNames(cells) {
  const snippets = cells.flatMap(({ label, cell }) =>
    finishedCode(cell).map((field) => ({ label, cell, field, html: cell.html, code: cell[field] })))
  const found = findUndefinedNames(snippets)
  return snippets.filter(({ label, cell, field }, i) => {
    const names = found[i].filter((name) => !cell.undefinedOnPurpose?.includes(name))
    if (names.length) console.error(`✗ ${label} — ${field} of the cell "${cellName(cell)}"\n    Not defined where it is used: ${names.join(', ')}`)
    return names.length > 0
  }).length
}

async function main() {
  const args = process.argv.slice(2)
  const files = lessonFilesFromArgs(args)

  let failed = false
  const allCells = []
  let lessonsWithCells = 0

  for (const file of files) {
    const label = relative(repoRoot, file)
    let mod
    try {
      mod = await import(pathToFileURL(file).href)
    } catch (error) {
      failed = true
      console.error(`✗ ${label}\n    failed to import: ${error.message}`)
      continue
    }

    const lesson = mod.default
    if (!lesson || typeof lesson !== 'object') continue
    const cells = extractJsCells(lesson)
    if (cells.length === 0) continue

    lessonsWithCells++
    let lessonFailed = false

    for (const cell of cells) {
      allCells.push({ label, cell })
      for (const { field, problem } of cellProblems(cell)) {
        failed = true
        lessonFailed = true
        console.error(`✗ ${label} — ${field} of the cell "${cellName(cell)}"\n    ${problem}`)
      }
    }

    if (!lessonFailed) console.log(`✓ ${label}`)
  }

  if (reportUndefinedNames(allCells)) failed = true

  console.log(`\n${lessonsWithCells} lesson(s) with JS cells, ${allCells.length} cell(s) checked.`)
  process.exit(failed ? 1 : 0)
}

main()
