import type { TestResult, Executor } from './types'

export const OC_PREFIX = '__OC_TEST__'

// Assert lines commonly carry an explanatory trailing comment ("assert x > 3   // must
// be descriptive"), which the contract encourages. In JS the assertion expression gets
// wrapped in `!!( ... )` — a trailing `//` there comments out the closing paren and
// everything after it on that line, breaking the harness. Strip a trailing `//` comment
// before using the expression, but only when the `//` is not inside a string literal
// (a URL like 'https://example.com' must survive intact). The label shown to the
// learner still uses the untouched original line, comment included.
export function stripTrailingLineComment(line: string): string {
  let quote: string | null = null
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quote) {
      if (ch === '\\') { i++; continue }
      if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue }
    if (ch === '/' && line[i + 1] === '/') return line.slice(0, i).trimEnd()
  }
  return line
}

// A test fence is not always a flat list of assertions — authors legitimately write
// setup/preamble lines between them for readability (`const i1 = im.report(...)` then
// several `assert i1....` lines, then `const i2 = ...`). These must run in their
// original source order, interleaved with the assertions, not bucketed into "run all
// setup first, then all assertions" — bucketing silently reorders side effects (e.g. a
// later `im.resolve(i1.id)` would run before an earlier `assert im.openIncidents()...`
// that depends on it not having happened yet). Every harness below walks lines once, in
// order, and only treats an `assert `-prefixed line specially.

function buildPythonHarness(userCode: string, testCode: string): string {
  const lines = testCode.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))

  const out = [userCode, '']

  for (const line of lines) {
    if (!line.startsWith('assert ')) {
      out.push(line)
      continue
    }
    const escaped = line.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
    // Print immediately (not buffered) so a later preamble line that throws doesn't
    // discard results already earned by assertions that ran before it.
    out.push(`try:`)
    out.push(`    ${line}`)
    out.push(`    print('${OC_PREFIX}PASS|${escaped}')`)
    out.push(`except AssertionError:`)
    out.push(`    print('${OC_PREFIX}FAIL|${escaped}')`)
    out.push(`except Exception as __e:`)
    out.push(`    print('${OC_PREFIX}ERROR|${escaped}|' + str(__e))`)
  }

  return out.join('\n')
}

function buildJSHarness(userCode: string, testCode: string): string {
  const lines = testCode.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//'))

  const out = [userCode, '']

  for (const line of lines) {
    if (!line.startsWith('assert ')) {
      out.push(line)
      continue
    }
    const expr = stripTrailingLineComment(line.slice('assert '.length))
    const label = JSON.stringify(line)
    out.push(`try {`)
    out.push(`  const __ok = !!(${expr});`)
    out.push(`  console.log('${OC_PREFIX}' + JSON.stringify({label:${label},passed:__ok,detail:__ok?undefined:'Assertion failed'}));`)
    out.push(`} catch(__e) {`)
    out.push(`  console.log('${OC_PREFIX}' + JSON.stringify({label:${label},passed:false,detail:String(__e?.message ?? __e)}));`)
    out.push(`}`)
  }
  return out.join('\n')
}

// C++ challenges define a free function or class (userCode) with no `main()` of its
// own — the harness supplies one. Each `assert ` line becomes a C++ boolean expression
// checked inside try/catch (not the `<cassert>` macro, which aborts the whole program on
// the first failure and gives no per-assertion result). Preamble lines are emitted
// verbatim inside main(), in order, same interleaving rule as every other language.
function buildCppHarness(userCode: string, testCode: string): string {
  const lines = testCode.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//'))

  const body: string[] = []
  for (const line of lines) {
    if (!line.startsWith('assert ')) {
      body.push(`    ${line}`)
      continue
    }
    const expr = stripTrailingLineComment(line.slice('assert '.length))
    const escaped = line.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    body.push(`    try {`)
    body.push(`        bool __ok = (${expr});`)
    body.push(`        cout << "${OC_PREFIX}" << (__ok ? "PASS" : "FAIL") << "|${escaped}" << endl;`)
    body.push(`    } catch (const exception& __e) {`)
    body.push(`        cout << "${OC_PREFIX}ERROR|${escaped}|" << __e.what() << endl;`)
    body.push(`    } catch (...) {`)
    body.push(`        cout << "${OC_PREFIX}ERROR|${escaped}|unknown exception" << endl;`)
    body.push(`    }`)
  }

  return [
    '#include <iostream>',
    '#include <string>',
    '#include <vector>',
    '#include <cmath>',
    '#include <algorithm>',
    '#include <stdexcept>',
    'using namespace std;',
    '',
    userCode,
    '',
    'int main() {',
    ...body,
    '    return 0;',
    '}',
  ].join('\n')
}

// C# and Java challenges may define either a standalone class (the harness places it
// before the generated entry point) or a bare static method (the harness nests it
// inside the generated class, since neither language allows a free function at file
// scope). Detected the same way `wrapCSharp`/`wrapJava` in codeRunner.js already decide
// whether to wrap: does the userCode contain its own `class` declaration?
function buildDotnetStyleHarness(
  userCode: string,
  testCode: string,
  opts: { entryClass: string; mainSig: string; boolType: string; printStmt: (expr: string) => string; excMessageExpr: (v: string) => string },
): string {
  const lines = testCode.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//'))
  const hasOwnClass = /\bclass\s+\w/.test(userCode)

  const body: string[] = []
  for (const line of lines) {
    if (!line.startsWith('assert ')) {
      body.push(`        ${line}`)
      continue
    }
    const expr = stripTrailingLineComment(line.slice('assert '.length))
    const escaped = line.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    body.push(`        try {`)
    body.push(`            ${opts.boolType} __ok = (${expr});`)
    body.push(`            ${opts.printStmt(`"${OC_PREFIX}" + (__ok ? "PASS" : "FAIL") + "|${escaped}"`)}`)
    body.push(`        } catch (Exception __e) {`)
    body.push(`            ${opts.printStmt(`"${OC_PREFIX}ERROR|${escaped}|" + ${opts.excMessageExpr('__e')}`)}`)
    body.push(`        }`)
  }

  const entry = [
    `class ${opts.entryClass} {`,
    ...(hasOwnClass ? [] : [`    ${userCode.split('\n').join('\n    ')}`]),
    `    ${opts.mainSig} {`,
    ...body,
    `    }`,
    `}`,
  ].join('\n')

  return hasOwnClass ? [userCode, '', entry].join('\n') : entry
}

function buildCSharpHarness(userCode: string, testCode: string): string {
  const body = buildDotnetStyleHarness(userCode, testCode, {
    entryClass: 'Program',
    mainSig: 'static void Main()',
    boolType: 'bool',
    printStmt: expr => `Console.WriteLine(${expr});`,
    excMessageExpr: v => `${v}.Message`,
  })
  return ['using System;', 'using System.Collections.Generic;', 'using System.Linq;', '', body].join('\n')
}

function buildJavaHarness(userCode: string, testCode: string): string {
  const body = buildDotnetStyleHarness(userCode, testCode, {
    entryClass: 'Main',
    mainSig: 'public static void main(String[] args)',
    boolType: 'boolean',
    printStmt: expr => `System.out.println(${expr});`,
    excMessageExpr: v => `${v}.getMessage()`,
  })
  return ['import java.util.*;', '', body].join('\n')
}

// Kotlin, unlike Java/C#, allows top-level functions and classes directly at file
// scope — there is no synthesized entry-point class to nest userCode inside or
// alongside (buildDotnetStyleHarness's hasOwnClass branching doesn't apply here).
// userCode (the student's functions/classes) is emitted as-is, followed by a single
// generated `fun main()` holding the interleaved preamble/assertion lines — the same
// PASS/FAIL/ERROR-over-stdout contract every other harness here uses, verified live
// against Judge0 (ce.judge0.com, language id 111) on 2026-08-04.
function buildKotlinHarness(userCode: string, testCode: string): string {
  const lines = testCode.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//'))

  const body: string[] = []
  for (const line of lines) {
    if (!line.startsWith('assert ')) {
      body.push(`    ${line}`)
      continue
    }
    const expr = stripTrailingLineComment(line.slice('assert '.length))
    const escaped = line.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    body.push(`    try {`)
    body.push(`        val __ok: Boolean = (${expr})`)
    body.push(`        println("${OC_PREFIX}" + (if (__ok) "PASS" else "FAIL") + "|${escaped}")`)
    body.push(`    } catch (__e: Exception) {`)
    body.push(`        println("${OC_PREFIX}ERROR|${escaped}|" + __e.message)`)
    body.push(`    }`)
  }

  return [userCode, '', 'fun main() {', ...body, '}'].join('\n')
}

// Shared by runCSSTests and runJSXTests: same interleaving rule, but assertions report
// into a `results` array via `results.push(...)` (read back through postMessage) rather
// than printing OC_PREFIX-tagged stdout lines.
function buildInterleavedAssertions(testCode: string): string {
  const lines = testCode.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//'))
  const out: string[] = []
  for (const line of lines) {
    if (!line.startsWith('assert ')) {
      out.push(line)
      continue
    }
    const expr = stripTrailingLineComment(line.slice('assert '.length))
    const label = JSON.stringify(line)
    out.push(`try {
  var __ok = Boolean(${expr});
  results.push({label:${label},passed:__ok,detail:__ok?undefined:'Expected true'});
} catch(e) {
  results.push({label:${label},passed:false,detail:e.message});
}`)
  }
  return out.join('\n')
}

export function buildTestHarness(userCode: string, testCode: string, lang: string): string {
  const norm = lang.toLowerCase()
  if (norm === 'python' || norm === 'py') return buildPythonHarness(userCode, testCode)
  if (norm === 'cpp' || norm === 'c++' || norm === 'c') return buildCppHarness(userCode, testCode)
  if (norm === 'csharp' || norm === 'cs' || norm === 'c#') return buildCSharpHarness(userCode, testCode)
  if (norm === 'java') return buildJavaHarness(userCode, testCode)
  if (norm === 'kotlin') return buildKotlinHarness(userCode, testCode)
  return buildJSHarness(userCode, testCode)
}

export function parseTestResults(output: string[]): TestResult[] {
  return output
    .filter(l => l.startsWith(OC_PREFIX))
    .map(l => {
      // JS uses JSON so pipes, escapes and template syntax survive as labels.
      // Keep the legacy protocol for the compiled-language and Python harnesses.
      const payload = l.slice(OC_PREFIX.length)
      if (payload.startsWith('{')) {
        try {
          const result = JSON.parse(payload)
          if (typeof result.label === 'string' && typeof result.passed === 'boolean') return result as TestResult
        } catch {}
        return { label: 'Invalid test result', passed: false, detail: payload }
      }
      const parts = l.slice(OC_PREFIX.length).split('|')
      const status = parts[0]
      const label = parts[1] ?? ''
      const detail = parts[2]
      return {
        label,
        passed: status === 'PASS',
        detail: status === 'ERROR' ? `Error: ${detail}` : status === 'FAIL' ? 'Assertion failed' : undefined,
      }
    })
}

export async function runTests(
  userCode: string,
  testCode: string,
  lang: string,
  executor: Executor,
): Promise<TestResult[]> {
  const harness = buildTestHarness(userCode, testCode, lang)
  const result = await executor(harness, lang)
  const stdout = result.lines.filter(l => l.kind === 'stdout').map(l => l.text)
  const errors = result.lines.filter(l => l.kind === 'error')
  const results = parseTestResults(stdout)
  // A later setup failure must not turn an incomplete run into a passing run.
  for (const error of errors) results.push({ label: error.text, passed: false, detail: 'Runtime error' })
  if (!results.length) results.push({ label: 'No test results', passed: false, detail: 'The test run produced no assertions.' })
  return results
}

// For challenges where there's nothing callable to test directly — either the concept
// (early C++ levels, before functions) or the design (a Java `void process()` method
// whose contract IS what it prints, e.g. an interface with printing implementations)
// means the observable behaviour is stdout, not a return value. Compile and run the
// learner's whole program for real, capture its stdout, then grade that captured text
// with plain JS assertions — same "bind the artifact, grade it with JS" trick as
// runSqlTests, generalised to program output instead of query text. `lang` is whichever
// real language the program compiles as (cpp, java, csharp, ...); tag the challenge
// fence `` ```challenge <lang>-program `` to route here instead of the per-assertion path.
export async function runProgramOutputTest(
  programCode: string,
  testCode: string,
  lang: string,
  executor: Executor,
): Promise<TestResult[]> {
  const result = await executor(programCode, lang)
  const errors = result.lines.filter(l => l.kind === 'error')
  if (errors.length) {
    return [{ label: errors[0].text, passed: false, detail: 'Compile/runtime error' }]
  }
  const stdout = result.lines.filter(l => l.kind === 'stdout').map(l => l.text).join('\n')
  const preamble = `const output = ${JSON.stringify(stdout)};`
  return runTests(preamble, testCode, 'javascript', executor)
}

// SQL challenges (sql-fundamentals) grade the learner's raw query TEXT, not a query
// result set — no database execution needed. The test fence binds it via a `code`
// variable (e.g. `var q = code.trim().toLowerCase()...; assert q.startsWith('select')`).
// Route through the JS runtime with `code` pre-bound, instead of the (nonexistent) SQL
// test harness — the assertions are already plain JS.
export async function runSqlTests(
  rawQuery: string,
  testCode: string,
  executor: Executor,
): Promise<TestResult[]> {
  const preamble = `const code = ${JSON.stringify(rawQuery)};`
  return runTests(preamble, testCode, 'javascript', executor)
}

// Grades a challenge the way the lesson page does: the challenge fence's language picks the
// runner. `html` is the step's html example, which CSS challenges style. Shared by
// ChallengeStep.tsx, the course answer tests and scripts/audit-lesson-engine-challenges.ts,
// so all three grade alike.
export async function gradeChallenge(
  code: string,
  testCode: string,
  lang: string,
  executor: Executor,
  html = '',
): Promise<TestResult[]> {
  const norm = lang.toLowerCase()
  if (norm === 'css') return runCSSTests(code, html, testCode)
  if (norm === 'jsx' || norm === 'react') return runJSXTests(code, testCode, 'react')
  if (norm === 'vue') return runJSXTests(code, testCode, 'vue')
  if (norm === 'sql' || norm === 'sqlite') return runSqlTests(code, testCode, executor)
  if (norm.endsWith('-program')) return runProgramOutputTest(code, testCode, norm.slice(0, -'-program'.length), executor)
  return runTests(code, testCode, lang, executor)
}

// ── JSX/React/Vue test runner ─────────────────────────────────────────────────
// Transpiles JSX with @babel/standalone (runtime: classic → React.createElement),
// injects React/Vue UMD from CDN, runs assertions via postMessage from the iframe.
// Same iframe/postMessage pattern as runCSSTests.

export function runJSXTests(
  userCode: string,
  testCode: string,
  framework: 'react' | 'vue' = 'react',
): Promise<TestResult[]> {
  return new Promise(async resolve => {
    const assertBlocks = buildInterleavedAssertions(testCode)

    // Transpile JSX → plain JS using @babel/standalone (already a local dep)
    let transpiledCode = userCode
    try {
      const Babel = await import('@babel/standalone').then(m => m.default ?? m) as any
      const presets: any[] = [['react', { runtime: 'classic' }]]
      transpiledCode = Babel.transform(userCode, { presets, filename: 'challenge.jsx' }).code ?? userCode
    } catch (e) {
      resolve([{ label: 'JSX transpile error', passed: false, detail: (e as Error).message }])
      return
    }

    const cdnScripts = framework === 'vue'
      ? `<script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>`
      : `<script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
         <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>`

    const doc = `<!DOCTYPE html>
<html>
<head>${cdnScripts}</head>
<body><div id="root"></div>
<script>
var results = [];
try {
${transpiledCode}
${assertBlocks}
} catch(e) {
  results.push({label:'Runtime error',passed:false,detail:e.message});
}
window.parent.postMessage({type:'__OC_JSX__',results:results},'*');
</script>
</body>
</html>`

    let done = false
    const timer = setTimeout(() => {
      if (done) return
      done = true
      window.removeEventListener('message', onMsg)
      try { document.body.removeChild(frame) } catch {}
      resolve([{ label: 'Tests timed out', passed: false, detail: 'No response from iframe after 8s' }])
    }, 8000)

    function onMsg(e: MessageEvent) {
      if (e.source !== frame.contentWindow || e.data?.type !== '__OC_JSX__' || !Array.isArray(e.data.results)) return
      if (done) return
      done = true
      clearTimeout(timer)
      window.removeEventListener('message', onMsg)
      try { document.body.removeChild(frame) } catch {}
      resolve(e.data.results as TestResult[])
    }

    window.addEventListener('message', onMsg)
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:800px;height:600px;visibility:hidden;pointer-events:none'
    frame.srcdoc = doc
    document.body.appendChild(frame)
  })
}

// ── CSS test runner ──────────────────────────────────────────────────────────
// Injects the student's CSS into an iframe alongside the provided HTML structure,
// then runs test assertions using getComputedStyle. Tests outcomes, not implementation.

export function runCSSTests(
  userCSS: string,
  htmlStructure: string,
  testCode: string,
): Promise<TestResult[]> {
  return new Promise(resolve => {
    const assertBlocks = buildInterleavedAssertions(testCode)

    const doc = `<!DOCTYPE html>
<html>
<head><style>${userCSS}</style></head>
<body>
${htmlStructure}
<script>
var results = [];
try {
${assertBlocks}
} catch(e) {
  results.push({label:'Setup error',passed:false,detail:e.message});
}
window.parent.postMessage({type:'__OC_CSS__',results:results},'*');
</script>
</body>
</html>`

    let done = false
    const timer = setTimeout(() => {
      if (done) return
      done = true
      window.removeEventListener('message', onMsg)
      try { document.body.removeChild(frame) } catch {}
      resolve([{ label: 'Tests timed out', passed: false, detail: 'No response from iframe after 5s' }])
    }, 5000)

    function onMsg(e: MessageEvent) {
      if (e.source !== frame.contentWindow || e.data?.type !== '__OC_CSS__' || !Array.isArray(e.data.results)) return
      if (done) return
      done = true
      clearTimeout(timer)
      window.removeEventListener('message', onMsg)
      try { document.body.removeChild(frame) } catch {}
      resolve(e.data.results as TestResult[])
    }

    window.addEventListener('message', onMsg)

    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:600px;height:400px;visibility:hidden;pointer-events:none'
    frame.srcdoc = doc
    document.body.appendChild(frame)
  })
}
