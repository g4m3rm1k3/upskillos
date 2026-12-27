#!/usr/bin/env node
// Generates the project's facts — what exists, counted by the same rules the app uses — so no
// page or document has to state a number by hand.
//
//   node scripts/generate-project-facts.mjs           write the outputs
//   node scripts/generate-project-facts.mjs --check   exit 1 if the committed outputs are stale
//
// Outputs:
//   src/data/projectFacts.json          read by the About page
//   docs/generated/project-inventory.md for people reading the repository
//   docs/generated/first-seen.json      when each entry first appeared (scripts/lib/first-seen.mjs)
//   src/data/whatsNewFeed.json          the newest of them, for What's new in the app
//   README.md                           the blocks between <!-- facts:NAME --> markers
//
// Reads src/data/lessonTitles.json and src/data/lessonIds.json, so run it after
// src/scripts/build-lesson-titles.js and scripts/build-lesson-ids.mjs (npm run facts does).
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { lessonId, newestFeed, updateFirstSeen } from './lib/first-seen.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const rel = p => relative(root, p).split('\\').join('/')
const isDir = p => { try { return statSync(p).isDirectory() } catch { return false } }
const readJson = p => JSON.parse(readFileSync(p, 'utf8'))
const titleFromSlug = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

// The rules below mirror the loaders; if a loader changes, change the rule here with it.
const RULES = {
  course: 'A folder in src/courses/ that has a meta.json or at least one lesson file (src/courses/courseLoader.js).',
  lesson: 'A file src/courses/<course>/<N>-<chapter>/<NNN>-<slug>.js — exactly the pattern the course loader discovers. Its route is /chapter/<course>-<N>/<slug>.',
  chapter: 'A folder src/courses/<course>/<N>-<chapter>/ containing at least one lesson.',
  lab: 'A folder in src/labs/ with a meta.js (src/labs/labRegistryLoader.js).',
  game: 'An entry in GAMES in src/games/registry.js.',
}

// ── Courses and lessons ────────────────────────────────────────────────────────
const coursesDir = join(root, 'src/courses')
const titles = readJson(join(root, 'src/data/lessonTitles.json'))
const ids = readJson(join(root, 'src/data/lessonIds.json'))

const courses = [], lessons = []
for (const courseId of readdirSync(coursesDir).filter(n => isDir(join(coursesDir, n))).sort()) {
  const courseDir = join(coursesDir, courseId)
  const metaPath = join(courseDir, 'meta.json')
  const meta = existsSync(metaPath) ? readJson(metaPath) : null
  let chapters = 0, count = 0
  for (const chapterDir of readdirSync(courseDir).filter(n => /^\d+-.+$/.test(n) && isDir(join(courseDir, n))).sort()) {
    const chapterNum = parseInt(chapterDir, 10)
    const files = readdirSync(join(courseDir, chapterDir)).filter(f => /^\d+-.+\.js$/.test(f)).sort()
    if (files.length) chapters++
    for (const file of files) {
      const slug = file.replace(/\.js$/, '').replace(/^\d+-/, '')
      const path = join(courseDir, chapterDir, file)
      // Both manifests are keyed "<chapterId>/<slug>", the lesson's route without /chapter/.
      const key = `${courseId}-${chapterNum}/${slug}`
      lessons.push({ course: courseId, file: rel(path), route: `/chapter/${key}`, key, id: ids[key] ?? null })
      count++
    }
  }
  if (!meta && !count) continue
  courses.push({
    id: courseId, label: meta?.label ?? titleFromSlug(courseId), domain: meta?.domain ?? 'other',
    description: meta?.description ?? '', chapters, lessons: count,
  })
}

// ── Labs and games ─────────────────────────────────────────────────────────────
// Lab meta.js files lazy-import React components, so their plain fields are read as text.
const labsDir = join(root, 'src/labs')
const field = (text, name) => text.match(new RegExp(`\\b${name}\\s*:\\s*(["'\`])((?:\\\\.|(?!\\1).)*)\\1`))?.[2]
const labs = readdirSync(labsDir).filter(n => existsSync(join(labsDir, n, 'meta.js'))).sort().map(id => {
  const text = readFileSync(join(labsDir, id, 'meta.js'), 'utf8')
  return { id, label: field(text, 'label') ?? titleFromSlug(id), kind: field(text, 'kind') ?? 'lab', path: field(text, 'path') ?? `/lab/${id}` }
})
const { GAMES } = await import(pathToFileURL(join(root, 'src/games/registry.js')).href)
const games = GAMES.map(g => ({ id: g.key, label: g.label, path: g.path ?? `/game/${g.key}` }))

// ── Problems worth fixing ──────────────────────────────────────────────────────
const groupDuplicates = (items, key) => {
  const map = new Map()
  for (const it of items) { const k = key(it); if (k != null) map.set(k, [...(map.get(k) ?? []), it.file]) }
  return [...map].filter(([, files]) => files.length > 1).map(([value, files]) => ({ value, files }))
}
const issues = {
  lessonsWithoutId: lessons.filter(l => !l.id).map(l => l.file),
  lessonsWithoutTitle: lessons.filter(l => !(l.key in titles)).map(l => l.file),
  duplicateIds: groupDuplicates(lessons, l => l.id),
  duplicateRoutes: groupDuplicates(lessons, l => l.route),
  labIdsUsedByGames: games.filter(g => labs.some(l => l.id === g.id)).map(g => g.id),
}
// A lesson whose id-map key is shared with another file gets that file's id at runtime.
const describeIssue = {
  lessonsWithoutId: 'Lesson files whose lesson object has no `id`, or that could not be loaded (see the warnings from scripts/build-lesson-ids.mjs). Progress for these falls back to a route-derived key, which breaks if the file is renamed.',
  lessonsWithoutTitle: 'Lesson files missing from src/data/lessonTitles.json. They show a title made from the filename. Run `node src/scripts/build-lesson-titles.js` and read its warnings.',
  duplicateIds: 'The same lesson `id` in more than one lesson file. Progress is saved as "<course>::<id>", so this only mixes progress up within one course. Across courses it is harmless for progress; ids are still meant to be unique (AGENTS.md).',
  duplicateRoutes: 'More than one file with the same route. Only one of them can be reached.',
  labIdsUsedByGames: 'Identifiers used by both a lab and a game.',
}

// ── Project Studio series ──────────────────────────────────────────────────────
// The lessons that build one real project each: Markdown files in a series' track folders,
// found by the same prefix rule as src/labs/project-studio/series.js.
const tracksDir = join(root, 'src/labs/project-studio/tracks')
const { SERIES } = await import(pathToFileURL(join(root, 'src/labs/project-studio/series.js')).href)
const lessonFiles = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? (e.name === 'support' ? [] : lessonFiles(join(dir, e.name))) : e.name.endsWith('.md') ? [join(dir, e.name)] : [])
const trackDirs = readdirSync(tracksDir).filter(n => isDir(join(tracksDir, n)))
const seriesLessons = Object.fromEntries(SERIES.map(s => [s.key, trackDirs.filter(d => d.startsWith(s.prefix)).flatMap(d => lessonFiles(join(tracksDir, d)))]))
const series = SERIES.map(s => ({ id: s.key, label: s.label, lessons: seriesLessons[s.key].length })).filter(s => s.lessons)

// ── What's new ─────────────────────────────────────────────────────────────────
const { PAGES } = await import(pathToFileURL(join(root, 'src/data/appPages.js')).href)
const toolIds = readdirSync(join(root, 'src/tools')).filter(n => existsSync(join(root, 'src/tools', n, 'meta.js')))
// The registry lazy-imports React pages, so its keys are read as text.
const referenceIds = [...readFileSync(join(root, 'src/data/referenceRegistry.js'), 'utf8').matchAll(/^ {4}key: '([^']+)'/gm)].map(m => m[1])
const firstSeenPath = join(root, 'docs/generated/first-seen.json')
const firstSeen = updateFirstSeen(existsSync(firstSeenPath) ? readJson(firstSeenPath) : {}, [
  ...PAGES.map(p => `page:${p.id}`), ...toolIds.map(id => `tool:${id}`), ...referenceIds.map(id => `reference:${id}`),
  ...courses.map(x => `course:${x.id}`), ...labs.map(x => `lab:${x.id}`), ...games.map(x => `game:${x.id}`), ...series.map(x => `series:${x.id}`),
  ...lessons.map(l => lessonId(`course:${l.course}`, l.id ?? l.key)),
  ...SERIES.flatMap(s => seriesLessons[s.key].map(f => lessonId(`series:${s.key}`, relative(tracksDir, f).split('\\').join('/')))),
], new Date().toISOString().slice(0, 10))

const facts = {
  generatedBy: 'scripts/generate-project-facts.mjs — do not edit by hand; run `npm run facts`',
  rules: RULES,
  counts: { courses: courses.length, chapters: courses.reduce((n, c) => n + c.chapters, 0), lessons: lessons.length, labs: labs.length, games: games.length, projectSeries: series.length, projectLessons: series.reduce((n, s) => n + s.lessons, 0) },
  courses, labs, games, series, issues,
}

// ── Markdown inventory ─────────────────────────────────────────────────────────
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n')
const esc = s => String(s).replace(/\|/g, '\\|')
const issueCount = Object.values(issues).reduce((n, v) => n + v.length, 0)
const md = `<!-- Generated by scripts/generate-project-facts.mjs. Do not edit by hand: run \`npm run facts\`. -->

# Project inventory

${facts.counts.courses} courses · ${facts.counts.chapters} chapters · ${facts.counts.lessons} lessons · ${facts.counts.labs} labs · ${facts.counts.games} games

## How things are counted

${Object.entries(RULES).map(([k, v]) => `- **${k[0].toUpperCase() + k.slice(1)}:** ${v}`).join('\n')}

## Courses

${table(['Course', 'Id', 'Domain', 'Chapters', 'Lessons'], courses.map(c => [esc(c.label), `\`${c.id}\``, c.domain, c.chapters, c.lessons]))}

## Labs

${table(['Lab', 'Id', 'Kind', 'Route'], labs.map(l => [esc(l.label), `\`${l.id}\``, l.kind, `\`${l.path}\``]))}

## Games

${table(['Game', 'Id', 'Route'], games.map(g => [esc(g.label), `\`${g.id}\``, `\`${g.path}\``]))}

## Problems found

${issueCount === 0 ? 'None.' : Object.entries(issues).filter(([, v]) => v.length).map(([k, v]) => `### ${k} (${v.length})\n\n${describeIssue[k]}\n\n${v.map(x => typeof x === 'string' ? `- \`${x}\`` : `- \`${x.value}\`: ${x.files.map(f => `\`${f}\``).join(', ')}`).join('\n')}`).join('\n\n')}
`

// ── README: generated blocks between <!-- facts:NAME --> and <!-- /facts:NAME --> ──
const c = facts.counts
const readmePath = join(root, 'README.md')
const readmeNow = readFileSync(readmePath, 'utf8')
const eol = readmeNow.includes('\r\n') ? '\r\n' : '\n'
const APP = 'https://upskillos.io/#'
const lines = (...rows) => rows.join(eol)
const DOMAINS = { math: 'Mathematics', science: 'Science', data: 'Data and AI', cs: 'Computer science', engineering: 'Engineering and manufacturing', creative: 'Design and tools' }
const domainsInUse = [...new Set([...Object.keys(DOMAINS), ...courses.map(x => x.domain)])].filter(d => courses.some(x => x.domain === d))
// Versions come from what is installed (the lockfile), so the README can't name an old one.
const lock = readJson(join(root, 'package-lock.json')).packages
const major = (name, parts = 1) => lock[`node_modules/${name}`].version.split('.').slice(0, parts).join('.')
const README_BLOCKS = {
  stack: lines('| Layer | Technology |', '|---|---|',
    `| UI | React ${major('react')}, Vite ${major('vite')}, Tailwind CSS ${major('tailwindcss')}, TypeScript ${major('typescript')} for logic and newer code |`,
    '| Routing | `HashRouter`, because the site is plain static files on GitHub Pages |',
    `| Drawing | D3 ${major('d3')}, Three.js r${lock['node_modules/three'].version.split('.')[1]}, KaTeX for formulas |`,
    `| Code in the browser | Pyodide ${major('pyodide', 2)} (Python on WebAssembly), sandboxed JavaScript, Monaco Editor |`,
    '| Sign-in and progress sync | Firebase Auth and Firestore. Optional: without an account, progress stays in the browser |',
    `| Desktop app | Electron ${major('electron')} |`,
    `| Tests | Vitest ${major('vitest')}, and Playwright for checks in a real browser |`),
  courses: lines('| Subject | Courses |', '|---|---|', ...domainsInUse.map(d => `| **${DOMAINS[d] ?? titleFromSlug(d)}** | ${courses.filter(x => x.domain === d).map(x => `[${esc(x.label)}](${APP}/course/${x.id})`).join(' · ')} |`)),
  series: lines(`${c.projectSeries} series, ${c.projectLessons} lessons:`, '', '| Series | Lessons |', '|---|---:|', ...series.map(s => `| ${esc(s.label)} | ${s.lessons} |`)),
  labs: labs.map(l => `[${esc(l.label)}](${APP}${l.path})`).join(' · '),
  games: games.map(g => `[${esc(g.label)}](${APP}${g.path})`).join(' · '),
  headline: `**${c.lessons} course lessons in ${c.courses} courses · ${c.projectLessons} project lessons in ${c.projectSeries} series · ${c.labs} interactive labs · ${c.games} games**`,
}
// Markers sit on their own lines: a line that starts with an HTML comment is rendered as raw HTML.
const readme = Object.entries(README_BLOCKS).reduce((text, [name, body]) =>
  text.replace(new RegExp(`(<!-- facts:${name} -->)[\\s\\S]*?(<!-- /facts:${name} -->)`), `$1${eol}${body}${eol}$2`), readmeNow)

// ── Write or check ─────────────────────────────────────────────────────────────
const outputs = [
  [join(root, 'src/data/projectFacts.json'), JSON.stringify(facts, null, 2) + '\n'],
  [join(root, 'docs/generated/project-inventory.md'), md],
  [firstSeenPath, JSON.stringify(firstSeen, null, 1) + '\n'],
  [join(root, 'src/data/whatsNewFeed.json'), JSON.stringify(newestFeed(firstSeen), null, 1) + '\n'],
  [readmePath, readme],
]
const norm = s => s.replace(/\r\n/g, '\n')
if (process.argv.includes('--check')) {
  const stale = outputs.filter(([p, text]) => !existsSync(p) || norm(readFileSync(p, 'utf8')) !== norm(text)).map(([p]) => rel(p))
  if (stale.length) {
    console.error(`✗ Project facts are out of date: ${stale.join(', ')}`)
    console.error('  Courses, lessons, labs or games changed without regenerating them. Run `npm run facts` and commit the result.')
    process.exit(1)
  }
  console.log(`✓ Project facts are current (${facts.counts.courses} courses, ${facts.counts.lessons} lessons, ${facts.counts.labs} labs, ${facts.counts.games} games).`)
} else {
  for (const [p, text] of outputs) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text) }
  console.log(`✓ Project facts written: ${facts.counts.courses} courses, ${facts.counts.lessons} lessons, ${facts.counts.labs} labs, ${facts.counts.games} games.`)
}
if (issueCount) console.warn(`⚠ ${issueCount} content problem(s) listed under "Problems found" in docs/generated/project-inventory.md`)
