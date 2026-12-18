#!/usr/bin/env node
// Syntax-checks every embedded JS sandbox cell (the canvas/DOM "startCode"
// blocks used by geometry/CNC/etc visualizations) using acorn (already a
// dependency). This is a lighter check than scripts/check_python_cells.mjs —
// it parses the code but doesn't execute it, since these cells need a real
// DOM/canvas to run meaningfully (scripts/run_js_cells.mjs does that, in a browser). It still catches real syntax errors
// (unbalanced braces, stray tokens) before a student hits them.
//
// Usage:
//   node scripts/check_js_cells.mjs                  # every lesson
//   node scripts/check_js_cells.mjs <courseId>        # only that course
//   node scripts/check_js_cells.mjs --files <file> [file...]  # PR diff

import { register } from 'module'
import { relative } from 'path'
import { pathToFileURL } from 'url'
import * as acorn from 'acorn'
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

async function main() {
  const args = process.argv.slice(2)
  const files = lessonFilesFromArgs(args)

  let failed = false
  let cellCount = 0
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
      cellCount++
      for (const { field, problem } of cellProblems(cell)) {
        failed = true
        lessonFailed = true
        console.error(`✗ ${label} — ${field} of the cell "${cellName(cell)}"\n    ${problem}`)
      }
    }

    if (!lessonFailed) console.log(`✓ ${label}`)
  }

  console.log(`\n${lessonsWithCells} lesson(s) with JS cells, ${cellCount} cell(s) checked.`)
  process.exit(failed ? 1 : 0)
}

main()
