#!/usr/bin/env node
// Runs every lesson's JavaScript cells in a real browser, in the same sandboxed page the
// notebook gives them (src/components/notebooks/cellDocument.js).
//
//   - An example cell must run without an error.
//   - A challenge's solution must run without an error and pass the challenge's own check.
//     Its starting code is not run: it is unfinished on purpose.
//   - A challenge with `checks` must not meet all of them at the start, and must when solved.
//   - An exercise with a TODO or a ??? in it may stop with an error, but must not hang.
//
// check_js_cells.mjs only reads the code, so it is quick enough for every change; this takes a
// few minutes for the whole catalogue and loads the libraries that cells take from a CDN.
//
// Usage:
//   node scripts/run_js_cells.mjs                          # every lesson
//   node scripts/run_js_cells.mjs <courseId>               # only that course
//   node scripts/run_js_cells.mjs --files <file> [file...]

import { register } from 'node:module'
import { relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { judgeChallenge, solutionOf } from '../src/components/notebooks/cellCode.js'
import { buildCellDocument } from '../src/components/notebooks/cellDocument.js'
import { cellName, extractJsCells } from './lib/js-cells.mjs'
import { lessonFilesFromArgs, repoRoot } from './lib/lesson-files.mjs'

register('./lib/asset-import-hooks.mjs', import.meta.url)

const PAGES = 4
// The notebook reads a challenge's output this long after Run.
const SETTLE_MS = 300
// It judges again when more is printed, so a solution that fails at first gets a longer run.
const LATE_OUTPUT_MS = 3000
const LOAD_LIMIT_MS = 15_000

async function cellsToRun(files) {
  const jobs = []
  for (const file of files) {
    const lesson = (await import(pathToFileURL(file).href)).default
    for (const cell of extractJsCells(lesson)) {
      const isChallenge = cell.type === 'challenge'
      const start = { html: cell.html, css: cell.css, js: cell.startCode }
      const solution = solutionOf(cell)
      // Some challenges leave their solution out, so there is nothing to judge.
      if (isChallenge && !Object.keys(solution).length) continue
      const code = isChallenge ? { ...start, ...solution } : start
      const isUnfinished = !isChallenge && /\bTODO\b|YOUR CODE|\?\?\?/.test(code.js ?? '')
      const job = { cell, code, isChallenge, isUnfinished, label: relative(repoRoot, file).replaceAll('\\', '/') }
      if (code.js || cell.checks) jobs.push(job)
      if (cell.checks) jobs.push({ ...job, code: start, isStart: true })
    }
  }
  return jobs
}

/** Runs one cell in an iframe and returns what it printed. */
function runInFrame(page, { cell, code }, settleMs) {
  const srcdoc = buildCellDocument({ ...code, cellIndex: 0, dark: true, checks: cell.checks, plainPage: cell.plainPage })
  return page.evaluate(([srcdoc, settle, limit]) => new Promise((resolve) => {
    const logs = []
    let checks = null
    const listen = ({ data }) => {
      if (data?.type === 'jsnb_console') logs.push({ level: data.level, msg: data.msg })
      if (data?.type === 'jsnb_checks') checks = data.checks
    }
    const frame = document.createElement('iframe')
    const finish = (timedOut) => {
      window.removeEventListener('message', listen)
      frame.remove()
      resolve({ logs, checks, timedOut })
    }
    window.addEventListener('message', listen)
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.style.cssText = 'width:900px;height:500px'
    const timer = setTimeout(() => finish(true), limit)
    frame.onload = () => { clearTimeout(timer); setTimeout(() => finish(false), settle) }
    frame.srcdoc = srcdoc
    document.body.append(frame)
  }), [srcdoc, settleMs, LOAD_LIMIT_MS])
}

/** A cell that blocks its page can't report anything, so this wait has a limit outside the page too. */
async function runWithLimit(page, job, settleMs) {
  let timer
  const limit = new Promise((resolve) => {
    timer = setTimeout(resolve, LOAD_LIMIT_MS * 2, { logs: [], timedOut: true })
  })
  const outcome = await Promise.race([runInFrame(page, job, settleMs), limit])
  clearTimeout(timer)
  return outcome
}

function problemWith({ cell, code, isChallenge, isUnfinished, isStart }, { logs, checks, timedOut }) {
  if (timedOut) return 'did not finish loading'
  const error = logs.find(({ level, msg }) => level === 'error' && /^(Uncaught|Runtime error|Syntax error)/.test(msg))
  if (error) return isUnfinished ? null : error.msg
  if (cell.checks) {
    const missed = cell.checks.filter((_, i) => !checks?.[i]).map(({ label }) => label)
    if (isStart) return missed.length ? null : 'it meets every check before the learner starts'
    return missed.length ? `the solution does not meet: ${missed.join('; ')}` : null
  }
  if (!isChallenge || !cell.check) return null
  const { pass, message } = judgeChallenge(cell, code.js, logs, cell.html)
  return pass ? null : `the solution fails its own check${message ? `: ${message}` : ''}`
}

const jobs = await cellsToRun(lessonFilesFromArgs(process.argv.slice(2)))
const total = jobs.length
const problems = []
const browser = await chromium.launch()
try {
  await Promise.all(Array.from({ length: PAGES }, async () => {
    let page = await browser.newPage()
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      let outcome = await runWithLimit(page, job, SETTLE_MS)
      let problem = problemWith(job, outcome)
      if (problem && job.isChallenge && !outcome.timedOut) {
        outcome = await runWithLimit(page, job, LATE_OUTPUT_MS)
        problem = problemWith(job, outcome)
      }
      if (problem) problems.push({ ...job, problem })
      if (outcome.timedOut) {
        await page.close()
        page = await browser.newPage()
      }
    }
  }))
} finally {
  await browser.close()
}

for (const { label, cell, isChallenge, problem } of problems.sort((a, b) => a.label.localeCompare(b.label))) {
  console.error(`✗ ${label} — ${isChallenge ? 'solution' : 'code'} of the cell "${cellName(cell)}"\n    ${problem}`)
}
console.log(`\n${total} cell(s) run, ${problems.length} with a problem.`)
process.exit(problems.length ? 1 : 0)
