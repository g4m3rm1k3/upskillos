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
  /** A right answer, shown after a run that didn't pass. Tests prove that the check accepts it. */
  solution?: string
  /** The same answer as files, for a challenge whose output is a page. */
  solvedFiles?: Files
  hint?: string
  /** One or two sentences on why the solution works, shown with it and after a run that passes. */
  why?: string
  files?: Files
  startFiles?: Files
  defaultTab?: string
  tests?: { call: string; expected: unknown }[]
  validate?: (ctx: Record<string, unknown>) => unknown
  /** What a page must do, each tried on a fresh copy of it: ['label', async t => {…}, options]. See pageTools.js. */
  checks?: [label: string, test: (t: Record<string, unknown>) => unknown, options?: PageOptions][]
  checkOptions?: PageOptions
}

/** How a checked page differs from a normal one: its timers run `speed` times faster, a fetch takes `delay` ms or fails. */
export interface PageOptions { speed?: number; offline?: boolean; delay?: number }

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

/** The name a challenge is saved under, or null for a step the player can't check. */
export function challengeKey(lesson: { id: string; segments: Segment[] }, segment?: Segment): string | null {
  if (segment?.type !== 'challenge' || !(segment.validate || segment.checks)) return null
  return `${lesson.id}:${segment.id ?? `step-${lesson.segments.indexOf(segment)}`}`
}

export const challengeKeys = (lesson: { id: string; segments: Segment[] }): string[] =>
  lesson.segments.map(segment => challengeKey(lesson, segment)).filter(key => key !== null)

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

// What the learner has typed for each challenge, by challengeKey. Kept on this device, like other labs' drafts.
const draftsOf = (seriesId: string) => `lab-drafts:${seriesId}`

export function loadDrafts(seriesId: string): Record<string, Files> {
  try { return JSON.parse(localStorage.getItem(draftsOf(seriesId)) ?? '{}') ?? {} } catch { return {} }
}

/** Saves one challenge's code, or forgets it when `files` is null. */
export function saveDraft(seriesId: string, key: string, files: Files | null) {
  const { [key]: _old, ...others } = loadDrafts(seriesId)
  try {
    localStorage.setItem(draftsOf(seriesId), JSON.stringify(files ? { ...others, [key]: files } : others))
  } catch {
    // Storage is full or blocked: the code stays in the editor only.
  }
}

export function clearPlace(lessonId: string) {
  try { localStorage.removeItem(KEY + lessonId) } catch { /* storage is blocked: nothing was saved */ }
}
