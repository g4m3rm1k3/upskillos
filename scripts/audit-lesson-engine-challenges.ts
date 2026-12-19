// Lesson Engine challenge audit: runs every challenge's STARTING code against its own tests,
// with the engine's own harness and grader, on this computer's toolchains (the desktop app's
// runtime modules, never the online compilers).
//
// Starting code that passes every test means the tests check nothing; a challenge where no
// assertion runs is either starting code that doesn't compile or a broken test. Findings and
// what each verdict means: docs/audits/lesson-engine-challenges-2026-12-19.md.
//
//   npx vite-node scripts/audit-lesson-engine-challenges.ts [course id ...] [--out file.json]
//
// Run it from the repository root. CSS, React, Vue and project (WPF) challenges are skipped:
// they need a browser page or have their own desktop test.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SERIES } from '../src/labs/lesson-engine/series'
import { parseLesson } from '../src/engines/lesson-engine/parser'
import { runTests, runSqlTests, runProgramOutputTest } from '../src/engines/lesson-engine/testRunner'
import type { ExecutionResult, OutputLine } from '../src/engines/lesson-engine/types'
import { runJSInline } from '../src/utils/inlineRunner.js'
import { autoWrap } from '../src/utils/codeRunner.js'

const ROOT = process.cwd().replace(/\\/g, '/')
const CONTENT = `${ROOT}/src/labs/lesson-engine/content/`
const require = createRequire(import.meta.url)
const Babel = require(`${ROOT}/node_modules/@babel/standalone`)
const RUNTIMES: Record<string, any> = {
  python: require(`${ROOT}/desktop/app/runtimes/python.cjs`),
  cpp: require(`${ROOT}/desktop/app/runtimes/cpp.cjs`),
  dotnet: require(`${ROOT}/desktop/app/runtimes/dotnet.cjs`),
  java: require(`${ROOT}/desktop/app/runtimes/java.cjs`),
}
const userData = join(tmpdir(), 'oc-lesson-audit')
mkdirSync(userData, { recursive: true })
const fakeApp = { getPath: () => userData, isPackaged: false, getAppPath: () => `${ROOT}/desktop/app` }
const LOCAL: Record<string, string> = { python: 'python', py: 'python', cpp: 'cpp', 'c++': 'cpp', csharp: 'dotnet', cs: 'dotnet', java: 'java' }
const TIMEOUT_MS = 90000

const toLines = (text: string, kind: OutputLine['kind']) => text.replace(/\r\n/g, '\n').split('\n').filter(Boolean).map(t => ({ kind, text: t }))

async function runLocal(runtime: string, code: string): Promise<ExecutionResult> {
  const events: any[] = []
  let wake = () => {}
  const res = await RUNTIMES[runtime].runCode(fakeApp, code, (e: any) => { events.push(e); wake() })
  if (!res?.ok) return { lines: [{ kind: 'error', text: `local ${runtime} unavailable: ${res?.reason}` }] }
  const mine = () => events.filter(e => e.runId === res.runId)
  const timedOut = await new Promise<boolean>(resolve => {
    const timer = setTimeout(() => resolve(true), TIMEOUT_MS)
    wake = () => { if (mine().some(e => e.stream === 'exit')) { clearTimeout(timer); resolve(false) } }
    wake()
  })
  const text = (s: string) => mine().filter(e => e.stream === s).map(e => e.text).join('')
  const lines = [...toLines(text('stdout'), 'stdout')]
  const stderr = text('stderr')
  const code_ = mine().find(e => e.stream === 'exit')?.code
  if (timedOut) lines.push({ kind: 'error', text: `timed out after ${TIMEOUT_MS / 1000}s` })
  else if (code_ !== 0) lines.push({ kind: 'error', text: (stderr.trim() || `exit code ${code_}`).slice(0, 400) })
  return { lines }
}

// Same routing as the engine's executor.ts, minus the online compilers.
async function executor(code: string, lang: string): Promise<ExecutionResult> {
  const norm = lang.toLowerCase()
  if (norm === 'javascript' || norm === 'js' || norm === 'typescript' || norm === 'ts') {
    const src = norm.startsWith('t') ? Babel.transform(code, { filename: 'x.ts', presets: ['typescript'] }).code : code
    const r = await runJSInline(src)
    const lines: OutputLine[] = r.output && r.output !== '(no output)' ? toLines(r.output, 'stdout') : []
    if (r.error) lines.push({ kind: 'error', text: r.error })
    return { lines }
  }
  const runtime = LOCAL[norm]
  if (!runtime) return { lines: [{ kind: 'error', text: `NO LOCAL RUNNER for ${lang}` }] }
  const wrapped = runtime === 'python' || runtime === 'java' ? code : autoWrap(runtime === 'dotnet' ? 'csharp' : 'cpp', code)
  return runLocal(runtime, wrapped)
}

type Row = { course: string; level: number; file: string; step: string; lang: string; verdict: string; passed: number; total: number; note?: string }
const rows: Row[] = []
const args = process.argv.slice(2)
const outAt = args.indexOf('--out')
const outFile = outAt >= 0 ? args[outAt + 1] : join(tmpdir(), 'lesson-engine-challenge-audit.json')
const only = outAt < 0 ? args : args.filter((_, i) => i !== outAt && i !== outAt + 1)

for (const series of SERIES) {
  if (only.length && !only.includes(series.id)) continue
  for (const level of series.levels) {
    const lesson = parseLesson(readFileSync(CONTENT + level.file, 'utf8'))
    for (const step of lesson.steps) {
      if (!step.tests) continue
      const base = { course: series.id, level: level.level, file: level.file, step: step.title }
      if (step.project) { rows.push({ ...base, lang: `project-${step.project.kind}`, verdict: 'skipped', passed: 0, total: 0, note: 'project challenge: wpfMastery.desktop.test.ts covers it' }); continue }
      const lang = (step.challenge?.lang ?? lesson.lang).toLowerCase()
      const code = step.challenge?.code ?? ''
      if (['css', 'jsx', 'react', 'vue'].includes(lang)) { rows.push({ ...base, lang, verdict: 'skipped', passed: 0, total: 0, note: 'needs a browser page' }); continue }
      const programLang = lang.endsWith('-program') ? lang.slice(0, -8) : null
      let results
      try {
        results = lang === 'sql' || lang === 'sqlite' ? await runSqlTests(code, step.tests, executor)
          : programLang ? await runProgramOutputTest(code, step.tests, programLang, executor)
          : await runTests(code, step.tests, lang, executor)
      } catch (e: any) {
        rows.push({ ...base, lang, verdict: 'crashed', passed: 0, total: 0, note: String(e?.message ?? e).slice(0, 300) }); continue
      }
      const assertions = results.filter(r => r.detail !== 'Runtime error' && r.label !== 'No test results')
      const passed = assertions.filter(r => r.passed).length
      const errors = results.filter(r => r.detail === 'Runtime error' || r.label === 'No test results').map(r => r.label)
      const noRunner = errors.some(e => e.startsWith('NO LOCAL RUNNER') || e.startsWith('local '))
      const verdict = noRunner ? 'no-local-runner'
        : assertions.length === 0 ? 'no-assertions-ran'
        : passed === assertions.length && errors.length === 0 ? 'STARTER-PASSES'
        : passed > 0 ? 'starter-partly-passes'
        : 'starter-fails'
      rows.push({ ...base, lang, verdict, passed, total: assertions.length, note: errors[0]?.slice(0, 300) })
      process.stdout.write(`${verdict.padEnd(22)} ${series.id} L${level.level} ${step.title}\n`)
    }
  }
}

writeFileSync(outFile, JSON.stringify(rows, null, 1))
console.log(`\nResults: ${outFile}`)
const tally: Record<string, number> = {}
for (const r of rows) tally[r.verdict] = (tally[r.verdict] ?? 0) + 1
console.log('\nSUMMARY', tally)
