// Keeps the repository from getting harder to work in:
//   node scripts/check-code-health.mjs             fails when something got worse
//   node scripts/check-code-health.mjs --tighten   also lowers the limits of files that got smaller
//
// 1. A source file has at most LIMIT lines. Older, larger files are listed in scripts/code-health.json
//    with the size they had; they may shrink but not grow. Splitting one takes it off the list.
// 2. The top level holds only what is listed there.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const listFile = path.join(root, 'scripts/code-health.json')
const LIMIT = 800
const ROOM = 20   // a listed file may gain this many lines, so that a small fix doesn't need a split
const CODE = /^(src|desktop|backend|scripts|packages)\/.*\.(js|jsx|ts|tsx|mjs|cjs)$/
// Lessons, documents, data tables and tests are long for good reasons.
const NOT_CODE = /^src\/(courses|docs|data|posts|concepts|practice)\/|\/tracks\/|\/lessons?\/|\/series\/|\/fixtures\/|\.test\.|\.d\.ts$|\/__tests__\//

const tracked = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean)
const committed = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean)
const sizes = {}
for (const file of new Set(tracked)) {
  if (!CODE.test(file) || NOT_CODE.test(file) || !existsSync(path.join(root, file))) continue
  const lines = readFileSync(path.join(root, file), 'utf8').split('\n').length
  if (lines > LIMIT) sizes[file] = lines
}
const topLevel = [...new Set(committed.map(f => f.split('/')[0]))].sort()
const sorted = o => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])))
const write = list => writeFileSync(listFile, JSON.stringify(list, null, 2) + '\n')

if (!existsSync(listFile)) {
  write({ about: `Files over ${LIMIT} lines, with the most lines each may have, and what may sit at the top level. npm run health checks both; see scripts/check-code-health.mjs.`, topLevel, largeFiles: sorted(sizes) })
  console.log(`Written: ${Object.keys(sizes).length} large files`)
  process.exit(0)
}

const list = JSON.parse(readFileSync(listFile, 'utf8'))
const problems = []
for (const [file, lines] of Object.entries(sizes)) {
  const allowed = list.largeFiles[file]
  if (!allowed) problems.push(`${file} has ${lines} lines; the limit is ${LIMIT}. Split it: docs/contributing/code-organization.md`)
  else if (lines > allowed + ROOM) problems.push(`${file} grew from ${allowed} to ${lines} lines. Put the new part in a file of its own`)
}
for (const name of topLevel) if (!list.topLevel.includes(name)) problems.push(`${name} is new at the top level. Put it in an existing folder, or list it in scripts/code-health.json and in the repository tour`)

if (process.argv.includes('--tighten')) {
  const largeFiles = {}
  for (const [file, allowed] of Object.entries(list.largeFiles)) if (sizes[file]) largeFiles[file] = Math.min(allowed, sizes[file])
  if (JSON.stringify(sorted(largeFiles)) !== JSON.stringify(list.largeFiles)) { write({ ...list, largeFiles: sorted(largeFiles) }); console.log('Limits lowered for files that got smaller') }
}
if (problems.length) { console.error(problems.map(p => `✗ ${p}`).join('\n')); process.exit(1) }
console.log(`✓ Code health: no file grew past its limit (${Object.keys(sizes).length} still over ${LIMIT} lines)`)
