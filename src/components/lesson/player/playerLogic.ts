// What the narrated lesson player does with a lesson's steps: no React and no drawing here.
import { parse } from 'acorn'
import { addLoopGuards, makeLoopGuard } from '../../notebooks/cellCode.js'

/** How long one loop may hold the page before it is stopped. */
const LOOP_LIMIT_MS = 3000

export type Language = 'javascript' | 'html' | 'react' | 'web'
/** The learner's code by tab. A lesson in one language keeps it all in `main`; a web lesson has three tabs. */
export type Files = Record<string, string>

export interface Segment {
  type: 'narration' | 'challenge' | 'codelens' | 'checkpoint'
  id?: string
  text?: string
  code?: string | null
  startCode?: string
  /** A right answer, kept so a test can prove the check accepts it (challengeChecks.test.ts). Not shown. */
  solution?: string
  /** One or two sentences on why the solution works, shown with it. Falls back to the hint. */
  why?: string
  files?: Files
  startFiles?: Files
  defaultTab?: string
  tests?: { call: string; expected: unknown }[]
  validate?: (ctx: Record<string, unknown>) => unknown
}

export interface RunResult { logs: string[]; result?: unknown; error: string | null }

const WEB_TABS = ['html', 'css', 'js']

export const tabsFor = (language?: Language): string[] => (language === 'web' ? WEB_TABS : ['main'])

/** The code a step puts in the editor, or null when it leaves the editor as it is. */
export function filesOf(segment: Segment | undefined, language?: Language): Files | null {
  if (!segment) return null
  const files = segment.startFiles ?? segment.files
  const code = segment.startCode ?? segment.code
  if (language === 'web') return files || code != null ? { html: code ?? '', css: '', js: '', ...files } : null
  return code != null ? { main: code } : null
}

export const emptyFiles = (language?: Language): Files =>
  Object.fromEntries(tabsFor(language).map(tab => [tab, '']))

/** The tab to show first: the step's own choice, or the last one that has something in it. */
export function tabFor(segment: Segment | undefined, files: Files, language?: Language): string {
  const tabs = tabsFor(language)
  if (segment?.defaultTab && tabs.includes(segment.defaultTab)) return segment.defaultTab
  return [...tabs].reverse().find(tab => files[tab]?.trim()) ?? tabs[0]
}

/** Which lines of `next` are not in `previous`, counted from 0. Blank lines never count as new. */
export function newLines(previous: string, next: string): number[] {
  const before = new Set(previous.split('\n').map(line => line.trimEnd()))
  return next.split('\n').flatMap((line, i) => (line.trim() && !before.has(line.trimEnd()) ? [i] : []))
}

/** `next` with only the first `typed` characters of its new lines written, so new code appears to be typed in. */
export function partlyTyped(previous: string, next: string, typed: number): string {
  const fresh = new Set(newLines(previous, next))
  let left = typed
  return next.split('\n').map((line, i) => {
    if (!fresh.has(i)) return line
    const shown = line.slice(0, Math.max(0, left))
    left -= line.length
    return shown
  }).join('\n')
}

export function charactersToType(previous: string, next: string): number {
  const lines = next.split('\n')
  return newLines(previous, next).reduce((sum, i) => sum + lines[i].length, 0)
}

/**
 * Makes the last statement's value the result of the run, the way a console does. The code is parsed, so a
 * last line such as `a(); b()` returns b's value. Wrapping the whole line in `return (...)` made it a syntax
 * error, and the challenge could never pass.
 */
export function addImplicitReturn(code: string): string {
  let program
  try {
    program = parse(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true })
  } catch {
    return code
  }
  const last = program.body[program.body.length - 1]
  if (!last || last.type !== 'ExpressionStatement') return code
  const expression = code.slice(last.expression.start, last.expression.end)
  return code.slice(0, last.start) + `return (${expression})` + code.slice(last.end)
}

export function runJavaScript(code: string): RunResult {
  const logs: string[] = []
  const show = (value: unknown) => (typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value))
  const fakeConsole = {
    log: (...args: unknown[]) => { logs.push(args.map(show).join(' ')) },
    error: (...args: unknown[]) => { logs.push('[error] ' + args.join(' ')) },
    warn: (...args: unknown[]) => { logs.push('[warn] ' + args.join(' ')) },
  }
  try {
    // Every loop calls __loopGuard, so one that never ends stops with a message instead of freezing the page.
    const result = new Function('console', '__loopGuard', `"use strict";\n${addLoopGuards(addImplicitReturn(code))}`)(fakeConsole, makeLoopGuard(LOOP_LIMIT_MS))
    if (result !== undefined) logs.push(String(result))
    return { logs, result, error: null }
  } catch (error) {
    return { logs, error: (error as Error).message }
  }
}

/** The page the preview shows, or null for a lesson whose output is the console. */
export function previewPage(files: Files, language?: Language): string | null {
  if (language === 'html') return files.main
  if (language === 'web') return `<!DOCTYPE html>
<html>
<head><style>${files.css}</style></head>
<body>
${files.html}
<script type="module">
${files.js}
</script>
</body>
</html>`
  if (language === 'react') return `<!DOCTYPE html>
<html>
<head><style>body{margin:0;font-family:sans-serif;}</style></head>
<body>
<div id="root"></div>
<script src="https://unpkg.com/react@18/umd/react.development.js"></script>
<script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
<script type="text/babel" data-type="module">
${files.main}
</script>
</body>
</html>`
  return null
}

/** Checks a challenge. `detail` lists each test call when the lesson gives some. */
export function checkChallenge(segment: Segment, files: Files, run: RunResult): { passed: boolean; detail: string | null } {
  const code = files.main
  // Most lesson checks run the code again, without the loop guard: a loop that never ends would freeze the page.
  if (run.error?.startsWith('A loop ran for')) return { passed: false, detail: null }
  try {
    if (segment.validate?.({ ...run, code, files })) return { passed: true, detail: null }
  } catch {
    // The lesson's check reads the learner's unfinished output: if it throws, the answer isn't right yet.
  }
  if (!segment.tests) return { passed: false, detail: null }
  const silent = { log() {}, error() {}, warn() {} }
  const detail = segment.tests.map(({ call, expected }) => {
    const wanted = `(expected ${JSON.stringify(expected)})`
    try {
      const got = new Function('console', '__loopGuard', `"use strict";\n${addLoopGuards(code)}\nreturn (${call})`)(silent, makeLoopGuard(LOOP_LIMIT_MS))
      return `${call} → ${JSON.stringify(got)} ${wanted} ${got === expected ? '✓' : '✗'}`
    } catch (error) {
      return `${call} → error: ${(error as Error).message} ${wanted} ✗`
    }
  }).join('\n')
  return { passed: false, detail }
}

/** The step to start from when the learner jumps to a checkpoint: the first one after the checkpoint before it. */
export function sectionStart(segments: Segment[], checkpointId: string): number {
  const end = segments.findIndex(segment => segment.id === checkpointId)
  if (end === -1) return -1
  // Checkpoints in a row end the same section, so step back over them first.
  let start = end
  while (start > 0 && segments[start - 1].type === 'checkpoint') start -= 1
  while (start > 0 && segments[start - 1].type !== 'checkpoint') start -= 1
  return start
}

const KEY = 'lesson_cp_'

export interface SavedPlace { cpId: string; segIdx: number; files: Files }

export function savePlace(lessonId: string, place: SavedPlace) {
  try {
    localStorage.setItem(KEY + lessonId, JSON.stringify({ ...place, code: place.files.main ?? '' }))
  } catch {
    // Storage is full or blocked: the lesson still works, it just won't resume.
  }
}

export function loadPlace(lessonId: string, language?: Language): SavedPlace | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY + lessonId) ?? 'null')
    if (!saved) return null
    // Places saved before the two players were merged hold one-language code in `code`.
    const files = language === 'web' ? { ...emptyFiles(language), ...saved.files } : { main: saved.code ?? '' }
    return { cpId: saved.cpId, segIdx: saved.segIdx, files }
  } catch {
    return null
  }
}

export function clearPlace(lessonId: string) {
  try { localStorage.removeItem(KEY + lessonId) } catch { /* storage is blocked: nothing was saved */ }
}
