// Lesson Engine outputs: proves the output a lesson shows under each example is what the example
// really prints, and (with --convert) turns each proven ```text block into an ```output block, which
// the lesson shows as "What will this print?" with the answer hidden until the learner guesses.
//
//   npx vite-node scripts/lesson-engine-outputs.ts [course id ...] [--convert] [--json file] [--verbose] [--accept file:line ...]
//
// Pairs: a JavaScript, TypeScript or Python example fence whose very next fence is ```text.
// JavaScript and TypeScript run through the page's own runner (runJSInline), Python through the
// python on this computer, each with a timeout. A pair is:
//   match      - the shown text equals the output (trailing spaces and blank edges ignored)
//   format     - they differ only in spaces and line breaks (a long object printed over several
//                lines, a column one space off): --convert replaces the shown text with the
//                printed output, since what prints is what the learner will see
//   mismatch   - it ran and printed something else (or output that changes between runs): the
//                lesson is wrong, the text is not output, or the output is not repeatable
//   error      - it raised: often a lesson showing an error on purpose; left alone
// Only matches and format differences are converted. C++ and C# outputs are proven by courseChallenges.desktop.test.ts.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { SERIES } from '../src/labs/lesson-engine/series'
import { runJSInline } from '../src/utils/inlineRunner.js'

// Examples may throw later from timers or promises (simulated servers, async demos); that belongs
// to the example, not to this script, so it is ignored rather than ending the run.
process.on('uncaughtException', () => {})
process.on('unhandledRejection', () => {})
// An example calling process.exit() would end this script (in the page it does nothing useful).
;(process as any).exit = (code?: number) => { throw new Error(`process.exit(${code ?? ''}) called`) }

const ROOT = process.cwd().replace(/\\/g, '/')
const CONTENT = `${ROOT}/src/labs/lesson-engine/content/`
const require = createRequire(import.meta.url)
const Babel = require(`${ROOT}/node_modules/@babel/standalone`)
const TMP = mkdtempSync(join(tmpdir(), 'le-outputs-'))

const args = process.argv.slice(2)
const convert = args.includes('--convert')
const verbose = args.includes('--verbose')   // name each example before running it (to find one that hangs or crashes)
const jsonAt = args.indexOf('--json')
const jsonFile = jsonAt >= 0 ? args[jsonAt + 1] : null
// --accept file:line (repeatable): a person has checked that the code is right and the shown text
// is wrong; with --convert that block is replaced by the printed output. Needs a repeatable output.
const accepted = new Set(args.flatMap((a, i) => (a === '--accept' && args[i + 1] ? [args[i + 1]] : [])))
const valued = new Set([jsonAt, ...args.flatMap((a, i) => (a === '--accept' ? [i] : []))].filter(i => i >= 0).map(i => i + 1))
const only = args.filter((a, i) => !a.startsWith('--') && !valued.has(i))

const JS = new Set(['javascript', 'js', 'typescript', 'ts'])
const PY = new Set(['python', 'py'])

export const tidy = (t: string) => t.replace(/\r\n/g, '\n').split('\n').map(l => l.trimEnd()).join('\n').replace(/^\n+|\n+$/g, '')

async function run(lang: string, code: string, seed = 1): Promise<{ out: string; error: string | null }> {
  if (JS.has(lang)) {
    const src = lang.startsWith('t') ? Babel.transform(code, { filename: 'x.ts', presets: ['typescript'] }).code : code
    const timeout = new Promise<{ output: string; error: string }>(r => setTimeout(() => r({ output: '', error: 'timed out' }), 5000))
    const r: any = await Promise.race([runJSInline(src), timeout])
    return { out: r.output === '(no output)' ? '' : r.output, error: r.error }
  }
  const file = join(TMP, 'ex.py')
  writeFileSync(file, code)
  const r = spawnSync('python', ['-P', '-X', 'utf8', file], { encoding: 'utf8', timeout: 10000, input: '', cwd: TMP, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONHASHSEED: String(seed) } })
  if (r.error) return { out: r.stdout ?? '', error: String(r.error.message) }
  return { out: r.stdout ?? '', error: r.status === 0 ? null : (r.stderr || `exit ${r.status}`).trim().split('\n').pop()! }
}

interface Pair { file: string; line: number; lang: string; verdict: 'match' | 'format' | 'mismatch' | 'error'; shown: string; got: string; error?: string | null }

const fenceRe = /^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm
const pairs: Pair[] = []
let converted = 0

for (const series of SERIES) {
  if (only.length && !only.includes(series.id)) continue
  for (const level of series.levels) {
    const path = CONTENT + level.file
    let raw: string
    try { raw = readFileSync(path, 'utf8') } catch { continue }
    const crlf = raw.includes('\r\n')
    const text = raw.replace(/\r\n/g, '\n')
    const fences: { info: string; body: string; start: number; end: number }[] = []
    let m: RegExpExecArray | null
    fenceRe.lastIndex = 0
    while ((m = fenceRe.exec(text))) fences.push({ info: m[1].trim(), body: m[2], start: m.index, end: m.index + m[0].length })

    const toConvert: { start: number; end: number; body: string | null }[] = []   // ```text fences to rewrite
    for (let i = 0; i + 1 < fences.length; i++) {
      const lang = fences[i].info.split(/\s+/)[0].toLowerCase()
      const next = fences[i + 1]
      if (!(JS.has(lang) || PY.has(lang)) || next.info.toLowerCase() !== 'text') continue
      // Run twice: output that changes between runs (set order, random numbers, the clock) is
      // never proven, even when one run happens to match.
      if (verbose) process.stderr.write(`running ${level.file}:${text.slice(0, fences[i].start).split('\n').length}\n`)
      const { out, error } = await run(lang, fences[i].body)
      const shown = tidy(next.body)
      const got = tidy(out)
      // Python set and dict-of-set order follows the hash seed: try several seeds when braces appear.
      const seeds = error ? [] : PY.has(lang) && got.includes('{') ? [2, 3, 4, 5, 6] : [2]
      let stable = true
      for (const seed of seeds) {
        if (!stable) break
        stable = tidy((await run(lang, fences[i].body, seed)).out) === got
      }
      const squash = (x: string) => x.replace(/\s+/g, '')
      const line = text.slice(0, next.start).split('\n').length
      const verdict = error ? 'error' : !stable || !got ? 'mismatch' : shown === got ? 'match'
        : squash(shown) === squash(got) || accepted.has(`${level.file}:${line}`) ? 'format' : 'mismatch'
      pairs.push({ file: level.file, line, lang, verdict, shown, got, error })
      if (verdict === 'match' || verdict === 'format') toConvert.push({ start: next.start, end: next.end, body: verdict === 'format' ? got : null })
    }
    if (convert && toConvert.length) {
      let out = text
      for (const f of toConvert.sort((a, b) => b.start - a.start)) {
        const fence = f.body === null ? '```output' + out.slice(f.start + '```text'.length, f.end) : '```output\n' + f.body + '\n```'
        out = out.slice(0, f.start) + fence + out.slice(f.end)
      }
      writeFileSync(path, crlf ? out.replace(/\n/g, '\r\n') : out)
      converted += toConvert.length
    }
  }
}

const by = (v: Pair['verdict']) => pairs.filter(p => p.verdict === v)
const courses = [...new Set(pairs.map(p => p.file.split('/')[0]))]
for (const c of courses) {
  const ps = pairs.filter(p => p.file.startsWith(c + '/'))
  console.log(`${c}: ${ps.filter(p => p.verdict === 'match').length} match, ${ps.filter(p => p.verdict === 'format').length} format, ${ps.filter(p => p.verdict === 'mismatch').length} mismatch, ${ps.filter(p => p.verdict === 'error').length} error`)
}
for (const p of by('mismatch')) console.log(`\nMISMATCH ${p.file}:${p.line}\n--- shown\n${p.shown}\n--- printed\n${p.got}`)
console.log(`\n${pairs.length} pairs: ${by('match').length} match, ${by('format').length} format, ${by('mismatch').length} mismatch, ${by('error').length} error${convert ? `; converted ${converted}` : ''}`)
if (jsonFile) writeFileSync(jsonFile, JSON.stringify(pairs, null, 2))
