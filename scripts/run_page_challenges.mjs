#!/usr/bin/env node
// Tries every challenge whose answer is a page (React Mastery and CSS Mastery) in a real browser, with the
// player's own checker: the untouched starting code must fail, and the recorded answer must pass every check.
// Takes a few minutes for everything. It starts its own small server and stops it again.
//
// Usage:
//   node scripts/run_page_challenges.mjs                 # both labs
//   node scripts/run_page_challenges.mjs css 05 06       # those lessons of one lab
//   node scripts/run_page_challenges.mjs css --parts     # also leaves out each part of an answer in turn, and
//                                                        # lists the parts no check misses (some are only looks)

import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const PAGES = 3
const root = fileURLToPath(new URL('..', import.meta.url))
const [onlyLab, ...onlyLessons] = process.argv.slice(2).filter(arg => arg !== '--parts')
const withParts = process.argv.includes('--parts')
const labs = { // each folder has a series.js and a challenges/index.js
  react: '/src/labs/react-mastery/series.js', css: '/src/labs/css-mastery/series.js' }
const wanted = Object.entries(labs).filter(([lab]) => !onlyLab || lab === onlyLab)

const server = await createServer({
  root, configFile: false, logLevel: 'error', cacheDir: join(tmpdir(), 'upskillos-page-challenges'),
  server: { port: 0, hmr: false, watch: null },
  optimizeDeps: { entries: [], include: ['@babel/standalone', 'acorn'] },
})
await server.listen()
const address = `http://localhost:${server.httpServer.address().port}/blank`
const browser = await chromium.launch()

async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  await page.route('**/blank', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Checks</title><body>' }))
  await page.goto(address)
  return page
}

/** Runs in the browser: the names of a lab's page challenges. */
const listChallenges = async path => {
  const { series } = await import(path)
  return series.flatMap(({ id, lesson }) => lesson.segments
    .filter(step => step.type === 'challenge').map(step => ({ lesson: id, id: step.id, hasChecks: Boolean(step.checks) })))
}

/** Runs in the browser: checks one challenge's starting code and its answer. */
const tryChallenge = async ([path, lessonId, id, withParts]) => {
  const [{ series }, { checkPage }, { filesOf }] = await Promise.all([
    import(path), import('/src/components/lesson/player/pageChecks.js'), import('/src/components/lesson/player/playerLogic.ts'),
  ])
  const { lesson } = series.find(entry => entry.id === lessonId)
  const step = lesson.segments.find(segment => segment.id === id)
  const start = await checkPage(step, filesOf(step, lesson.language), lesson.language)
  const answer = await checkPage(step, step.solvedFiles, lesson.language)
  const unmissed = []
  if (withParts) {
    const [{ default: help }, { solve }] = await Promise.all([
      import(path.replace('series.js', 'challenges/index.js')), import('/src/components/lesson/player/lessonSeries.ts'),
    ])
    const { answer: parts } = help[`${lessonId} ${id}`]
    for (const part of parts.length > 1 ? parts : []) {
      const files = solve(filesOf(step, lesson.language), parts.filter(other => other !== part))
      if ((await checkPage(step, files, lesson.language)).passed) unmissed.push(part[2] || `(nothing in place of ${part[1].trim()})`)
    }
  }
  return { unmissed, free: start.passed, passed: answer.passed, problems: answer.results.filter(result => !result.passed) }
}

const problems = []
let tried = 0
try {
  const pages = [await openPage()]
  const queue = []
  for (const [lab, path] of wanted) {
    for (const challenge of await pages[0].evaluate(listChallenges, path)) {
      if (onlyLessons.length && !onlyLessons.includes(challenge.lesson)) continue
      if (challenge.hasChecks) queue.push({ lab, path, ...challenge })
      else problems.push(`${lab} ${challenge.lesson} ${challenge.id}: it has no checks`)
    }
  }
  while (pages.length < PAGES) pages.push(await openPage())
  await Promise.all(pages.map(async page => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const name = `${next.lab} ${next.lesson} ${next.id}`
      const result = await page.evaluate(tryChallenge, [next.path, next.lesson, next.id, withParts])
      tried += 1
      if (result.free) problems.push(`${name}: the untouched starting code passes`)
      for (const part of result.unmissed) console.log(`? ${name} passes without: ${part.trim().split('\n')[0]}`)
      if (!result.passed) problems.push(`${name}: the recorded answer fails\n${result.problems.map(({ label, message }) => `    ${label}: ${message}`).join('\n')}`)
    }
  }))
} finally {
  await browser.close()
  await server.close()
}

console.log(`Tried ${tried} challenges.`)
for (const problem of problems) console.log(`✗ ${problem}`)
if (!problems.length) console.log('✓ Every starting code fails and every answer passes.')
process.exit(problems.length ? 1 : 0)
