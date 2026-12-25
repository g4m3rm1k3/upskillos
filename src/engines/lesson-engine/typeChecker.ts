// Type-checks a TypeScript challenge with the real TypeScript compiler, in strict mode, the way
// `tsc --strict` would. The runner strips types before running code, so without this a TypeScript
// challenge could be passed with no types at all, or with types that allow the wrong calls.
//
// The compiler and its standard library files are loaded the first time a TypeScript challenge is
// graded (the live-machine lab loads the same package), then kept. The same code runs in the page,
// under vitest and under vite-node, so the course's tests grade exactly as the page does.
import type * as TS from 'typescript'

type Ts = typeof TS
export interface TypeProblem { line: number; code: number; message: string }

// The standard library files, as text, each loaded on first use. `exhaustive` lets the glob look inside
// node_modules, which Vite's build otherwise skips (the dev server doesn't, so only a build shows it).
const LIB_FILES = import.meta.glob('../../../node_modules/typescript/lib/lib.*.d.ts', { query: '?raw', import: 'default', exhaustive: true }) as Record<string, () => Promise<string>>
const DEFAULT_LIB = 'lib.es2022.full.d.ts'
const MAIN = '/challenge.ts'

let tsPromise: Promise<Ts> | null = null
const loadTs = () => (tsPromise ??= import('typescript').then(m => ((m as { default?: Ts }).default ?? m) as Ts))

const libText = new Map<string, string>()
const libSource = new Map<string, TS.SourceFile>()

// Loads a library file and every file it names with `/// <reference lib="…" />`.
async function loadLib(name: string): Promise<void> {
  if (libText.has(name)) return
  const key = Object.keys(LIB_FILES).find(path => path.endsWith(`/${name}`))
  if (!key) { libText.set(name, ''); return }
  const text = await LIB_FILES[key]()
  libText.set(name, text)
  const refs = [...text.matchAll(/\/\/\/\s*<reference\s+lib="([^"]+)"/g)].map(m => `lib.${m[1].toLowerCase()}.d.ts`)
  await Promise.all(refs.map(loadLib))
}

let ready: Promise<Ts> | null = null
const prepare = () => (ready ??= Promise.all([loadTs(), loadLib(DEFAULT_LIB)]).then(([ts]) => ts))

export const typeCheckOptions = (ts: Ts): TS.CompilerOptions => ({
  strict: true,
  noEmit: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleDetection: ts.ModuleDetectionKind.Force,
  skipLibCheck: true,
  types: [],
})

/** Every error strict TypeScript reports for `code`, with its line in `code` (1-based). */
export async function typeCheck(code: string): Promise<TypeProblem[]> {
  const ts = await prepare()
  // A trailing `export {}` makes the file a module, so the learner's names (name, open, close…) don't
  // collide with the browser's globals. (moduleDetection only applies to files the compiler parses itself.)
  const source = `${code}\nexport {};\n`
  const main = ts.createSourceFile(MAIN, source, ts.ScriptTarget.ES2022, true)
  const base = (fileName: string) => fileName.replace(/^.*[\\/]/, '')
  const host: TS.CompilerHost = {
    getSourceFile: fileName => {
      if (fileName === MAIN) return main
      const name = base(fileName)
      const text = libText.get(name)
      if (text === undefined) return undefined
      let source = libSource.get(name)
      if (!source) { source = ts.createSourceFile(name, text, ts.ScriptTarget.ES2022, true); libSource.set(name, source) }
      return source
    },
    getDefaultLibFileName: () => `/${DEFAULT_LIB}`,
    writeFile: () => {},
    getCurrentDirectory: () => '/',
    getDirectories: () => [],
    directoryExists: () => true,
    fileExists: fileName => fileName === MAIN || libText.has(base(fileName)),
    readFile: fileName => (fileName === MAIN ? source : libText.get(base(fileName))),
    getCanonicalFileName: fileName => fileName,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
  }
  const program = ts.createProgram([MAIN], typeCheckOptions(ts), host)
  // Without its standard library the compiler can't know what an Array is; say so rather than grade.
  const global = program.getGlobalDiagnostics()
  if (global.length) throw new Error(`The TypeScript checker could not load its standard library: ${ts.flattenDiagnosticMessageText(global[0].messageText, ' ')}`)
  const diagnostics = [...program.getSyntacticDiagnostics(main), ...program.getSemanticDiagnostics(main)]
  return diagnostics
    .filter(d => d.category === ts.DiagnosticCategory.Error)
    .map(d => ({
      line: d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : 1,
      code: d.code,
      message: ts.flattenDiagnosticMessageText(d.messageText, ' '),
    }))
}

// "Cannot find name 'x'" and "Cannot find name 'x'. Did you mean 'y'?"
const MISSING_NAME = [2304, 2552]

/**
 * Grades the type side of a TypeScript challenge. The learner's code must type-check in strict mode;
 * each `rejects:` line of the test names code that must NOT type-check against it, such as a call
 * with the wrong argument type (`rejects: formatId(true)`), and each `accepts:` line code that must
 * (`accepts: const b: Book = { title: "T", author: "A", pages: 1 }`, an optional field left out).
 */
export async function gradeTypes(code: string, rejects: string[], accepts: string[] = []) {
  const problems = await typeCheck(code)
  const shown = problems.slice(0, 3).map(p => `line ${p.line}: ${p.message}`)
  if (problems.length > 3) shown.push(`…and ${problems.length - 3} more`)
  const results = [{
    label: 'Type-checks in strict TypeScript',
    passed: problems.length === 0,
    detail: problems.length ? shown.join('\n') : undefined,
  }]
  const lines = code.split('\n').length
  for (const expr of accepts) {
    const after = await typeCheck(`${code}\n${expr};\n`)
    const added = after.filter(p => p.line > lines)
    results.push({
      label: `TypeScript accepts ${expr}`,
      passed: added.length === 0,
      detail: added.length ? `TypeScript rejects it: ${added[0].message}` : undefined,
    })
  }
  for (const expr of rejects) {
    // Checked without @ts-expect-error, so the reason is visible: a name the code doesn't define
    // ("Cannot find name") is no proof that the types rule the line out.
    const after = await typeCheck(`${code}\n${expr};\n`)
    const added = after.filter(p => p.line > lines)
    const real = added.filter(p => !MISSING_NAME.includes(p.code))
    results.push({
      label: `TypeScript rejects ${expr}`,
      passed: real.length > 0,
      detail: real.length ? undefined
        : added.length ? `The check uses something your code doesn't define: ${added[0].message}`
        : 'TypeScript accepts this, so your types allow something they should rule out.',
    })
  }
  return results
}

/** Splits a TypeScript challenge's test into its `rejects:` and `accepts:` lines and the runtime test lines. */
export function splitTypeTests(testCode: string) {
  const rejects: string[] = []
  const accepts: string[] = []
  const runtime: string[] = []
  for (const line of testCode.split('\n')) {
    const m = line.trim().match(/^(rejects|accepts):\s*(.+)$/)
    if (m) (m[1] === 'rejects' ? rejects : accepts).push(m[2].replace(/;\s*$/, ''))
    else runtime.push(line)
  }
  return { rejects, accepts, runtime: runtime.join('\n') }
}
