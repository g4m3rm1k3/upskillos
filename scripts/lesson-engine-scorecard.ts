// Lesson Engine scorecard: measures every course against the per-level bar in
// docs/plans/lesson-engine-overhaul-plan.md ("What good means for one level"), the parts a script can see.
//
//   npx vite-node scripts/lesson-engine-scorecard.ts            writes docs/generated/lesson-engine-scorecard.md
//   npx vite-node scripts/lesson-engine-scorecard.ts --json f   also writes every level's numbers to f
//
// It reads the lessons only (no code runs), so it takes a second. Correctness (does each challenge
// work?) is the challenge audit's job: scripts/audit-lesson-engine-challenges.ts.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { SERIES } from '../src/labs/lesson-engine/series'
import { parseLesson } from '../src/engines/lesson-engine/parser'

const ROOT = process.cwd().replace(/\\/g, '/')
const CONTENT = `${ROOT}/src/labs/lesson-engine/content/`
const FIXTURES = `${ROOT}/src/engines/lesson-engine/__fixtures__/`
const OUT = `${ROOT}/docs/generated/lesson-engine-scorecard.md`

// The bar's thresholds.
const MAX_READING_WORDS = 600   // about three screens of prose without something to do
const MIN_CHALLENGES = 2

// Fences that make the learner do something (activities). `check`, `playground` and `hint` are
// planned engine features (plan Phase 1); counting them now means the scorecard needs no change
// when they arrive.
const ACTIVITY_FENCES = new Set(['output', 'check', 'playground', 'challenge'])

type Grading = 'behaviour' | 'property' | 'query-text' | 'keyword' | 'project' | 'none'

interface LevelScore {
  series: string
  level: number
  title: string
  missing?: boolean
  predicts: number
  checks: number
  playgrounds: number
  hints: number
  challenges: number
  outputsShown: number          // ```text blocks: outputs printed straight under the code
  longestReading: number        // most prose words between two activities (or start/end)
  grading: Grading[]
}

const words = (s: string) => (s.match(/[A-Za-z0-9']+/g) ?? []).length

// How a challenge's tests decide pass or fail. A heuristic, good enough to sort courses by.
function classify(lang: string, tests: string | null, isProject: boolean, page = false): Grading {
  if (isProject) return 'project'
  if (page) return 'behaviour'   // the page grader compares what the page looks like
  if (!tests) return 'none'
  const l = lang.toLowerCase()
  if (l === 'css' || /getComputedStyle/.test(tests)) return 'property'
  if (l === 'sql' || l === 'sqlite') return 'query-text'
  // Tests that look for words inside a string the learner filled in.
  if (/\.(includes|indexOf|match)\(\s*['"`]/.test(tests) || /\.toLowerCase\(\)\s*\.\s*includes/.test(tests)) return 'keyword'
  return 'behaviour'
}

function scoreLevel(series: string, level: number, title: string, file: string): LevelScore {
  const base: LevelScore = { series, level, title, predicts: 0, checks: 0, playgrounds: 0, hints: 0, challenges: 0, outputsShown: 0, longestReading: 0, grading: [] }
  const path = CONTENT + file
  if (!existsSync(path)) return { ...base, missing: true }
  const raw = readFileSync(path, 'utf8').replace(/\r\n/g, '\n')

  // Walk the file fence by fence: count fence kinds and the prose between activities.
  const body = raw.replace(/^---\n[\s\S]*?\n---\n/, '')
  const fenceRe = /^```([^\n]*)\n[\s\S]*?^```\s*$/gm
  let last = 0
  let reading = 0
  let m: RegExpExecArray | null
  while ((m = fenceRe.exec(body))) {
    reading += words(body.slice(last, m.index))
    last = m.index + m[0].length
    const kind = m[1].trim().split(/\s+/)[0].toLowerCase()
    if (kind === 'output') base.predicts++
    else if (kind === 'check') base.checks++
    else if (kind === 'playground') base.playgrounds++
    else if (kind === 'hint') base.hints++
    else if (kind === 'text' || kind === 'plaintext') base.outputsShown++
    if (ACTIVITY_FENCES.has(kind)) {
      base.longestReading = Math.max(base.longestReading, reading)
      reading = 0
    }
  }
  reading += words(body.slice(last))
  base.longestReading = Math.max(base.longestReading, reading)

  const lesson = parseLesson(raw)
  for (const step of lesson.steps) {
    const isProjectChallenge = !!step.project && !step.challenge && !!step.tests
    if (step.challenge || isProjectChallenge) {
      base.challenges++
      base.grading.push(classify(step.challenge?.lang ?? lesson.lang, step.tests, isProjectChallenge, !!step.testKind))
    }
  }
  return base
}

// A level meets the bar a script can see when: it is active often enough, has enough challenges,
// and every challenge is graded on behaviour (or is a project with its own desktop test).
function meetsBar(s: LevelScore) {
  return !s.missing
    && s.longestReading <= MAX_READING_WORDS
    && s.challenges >= MIN_CHALLENGES
    && s.grading.every(g => g === 'behaviour' || g === 'project')
}

const levels: LevelScore[] = []
for (const series of SERIES) for (const l of series.levels) levels.push(scoreLevel(series.id, l.level, l.title, l.file))

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '-')
const rows: string[] = []
const totals = { levels: 0, atBar: 0, predicts: 0, checks: 0, challenges: 0, behaviour: 0, outputsShown: 0 }

for (const series of SERIES) {
  const ls = levels.filter(l => l.series === series.id && !l.missing)
  const g = ls.flatMap(l => l.grading)
  const behaviour = g.filter(x => x === 'behaviour' || x === 'project').length
  const weak = (['property', 'query-text', 'keyword', 'none'] as Grading[])
    .map(k => [k, g.filter(x => x === k).length] as const).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k}`).join(', ')
  const atBar = ls.filter(meetsBar).length
  const solutions = existsSync(`${FIXTURES}${series.id}-solutions.json`) ? 'yes' : ''
  const longest = Math.max(0, ...ls.map(l => l.longestReading))
  const predicts = ls.reduce((a, l) => a + l.predicts, 0)
  const checks = ls.reduce((a, l) => a + l.checks, 0)
  const challenges = ls.reduce((a, l) => a + l.challenges, 0)
  const shown = ls.reduce((a, l) => a + l.outputsShown, 0)
  totals.levels += ls.length; totals.atBar += atBar; totals.predicts += predicts; totals.checks += checks
  totals.challenges += challenges; totals.behaviour += behaviour; totals.outputsShown += shown
  rows.push(`| ${series.label} | ${ls.length} | ${atBar} | ${predicts} | ${checks} | ${(challenges / Math.max(1, ls.length)).toFixed(1)} | ${pct(behaviour, g.length)} | ${weak || '-'} | ${longest} | ${solutions} |`)
}

const missing = levels.filter(l => l.missing)
const md = `<!-- Generated by scripts/lesson-engine-scorecard.ts. Do not edit by hand: run \`npx vite-node scripts/lesson-engine-scorecard.ts\`. -->

# Lesson Engine scorecard

Each course measured against the per-level bar in [the overhaul plan](../plans/lesson-engine-overhaul-plan.md), the parts a script can see. A level is **at the bar** when the longest stretch of reading between two activities is at most ${MAX_READING_WORDS} words, it has at least ${MIN_CHALLENGES} challenges, and every challenge is graded on behaviour.

Activities are: predict the output (\`output\` fences), quick checks (\`check\`), live controls (\`playground\`) and challenges. Grading is sorted by a heuristic: **property** checks a CSS property was typed; **query-text** checks a SQL query's text; **keyword** looks for words in a string; **behaviour** checks what the code does.

**All courses:** ${totals.atBar} of ${totals.levels} levels at the bar; ${totals.predicts} predict points and ${totals.outputsShown} outputs printed straight under the code; ${totals.checks} quick checks; ${totals.challenges} challenges, ${pct(totals.behaviour, totals.challenges)} graded on behaviour.

| Course | Levels | At bar | Predicts | Checks | Challenges per level | Graded on behaviour | Weak grading | Longest reading (words) | Answers stored |
|---|---|---|---|---|---|---|---|---|---|
${rows.join('\n')}
${missing.length ? `\nLevels listed in series.ts with no file: ${missing.map(l => `${l.series} ${l.level}`).join(', ')}.\n` : ''}`

writeFileSync(OUT, md)
const jsonAt = process.argv.indexOf('--json')
if (jsonAt > 0 && process.argv[jsonAt + 1]) writeFileSync(process.argv[jsonAt + 1], JSON.stringify(levels, null, 2))
console.log(`${totals.atBar}/${totals.levels} levels at the bar; ${totals.challenges} challenges, ${pct(totals.behaviour, totals.challenges)} on behaviour; wrote ${OUT.replace(ROOT + '/', '')}`)
