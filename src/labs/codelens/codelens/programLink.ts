// A program handed to CodeLens from outside: in a link (`#/codelens?lang=cs&code=…`), or in a file
// opened from disk. Either way it only fills the editor: nothing runs until the learner presses Run,
// so a link someone else wrote can't run code on this machine by being opened.
import type { Lang } from './types'

/** The longest program a link carries. Past this, browsers and chat apps start cutting URLs. */
export const MAX_LINK_CODE = 20_000
/** The largest file Open file reads: source code, not data. */
export const MAX_FILE_BYTES = 1_000_000

/** Languages that run only where their tools are (the desktop app, or the Go backend). */
export const NATIVE_LANGS: readonly Lang[] = ['c', 'cpp', 'cs', 'go']

// Each language by its own id and the names people write for it in a link.
const ALIASES: Record<string, Lang> = {
  js: 'js', javascript: 'js',
  ts: 'ts', typescript: 'ts',
  py: 'py', python: 'py',
  go: 'go', golang: 'go',
  c: 'c',
  cpp: 'cpp', 'c++': 'cpp', cxx: 'cpp',
  cs: 'cs', csharp: 'cs', 'c#': 'cs',
}

// A file's language by its extension. Headers go with the language that includes them.
const EXTENSIONS: Record<string, Lang> = {
  js: 'js', mjs: 'js', cjs: 'js', jsx: 'js',
  ts: 'ts', mts: 'ts', cts: 'ts', tsx: 'ts',
  py: 'py', pyw: 'py',
  go: 'go',
  c: 'c', h: 'c',
  cpp: 'cpp', cc: 'cpp', cxx: 'cpp', hpp: 'cpp', hh: 'cpp',
  cs: 'cs',
}

/** The file types Open file offers in its picker. */
export const FILE_ACCEPT = Object.keys(EXTENSIONS).map(ext => `.${ext}`).join(',')

/** A language id or alias as CodeLens's own id, or null when it isn't one CodeLens knows. */
export function languageOf(name: string | null | undefined): Lang | null {
  return ALIASES[String(name ?? '').trim().toLowerCase()] ?? null
}

/** A file's language from its name, or null for a file CodeLens can't trace. */
export function languageOfFile(fileName: string): Lang | null {
  const dot = fileName.lastIndexOf('.')
  return dot < 0 ? null : EXTENSIONS[fileName.slice(dot + 1).toLowerCase()] ?? null
}

export interface LinkedProgram { code: string; lang: Lang }

/**
 * The program in a link's query (`?lang=…&code=…`), or null when there's none. A link with code but
 * no language, or one CodeLens doesn't know, falls back to JavaScript, the language it opens in.
 */
export function readProgramLink(search: string): LinkedProgram | null {
  const params = new URLSearchParams(search)
  const code = params.get('code')
  if (!code) return null
  return { code: code.slice(0, MAX_LINK_CODE), lang: languageOf(params.get('lang')) ?? 'js' }
}

/**
 * A link that opens CodeLens with this program in the editor. `page` is the app's own address, up to
 * its `#` (where the app is served from), or null when there's no shareable address.
 */
export function programLink(page: string, program: LinkedProgram): { link: string } | { error: string } {
  if (program.code.length > MAX_LINK_CODE)
    return { error: `This program is too long for a link (${program.code.length.toLocaleString()} characters, the limit is ${MAX_LINK_CODE.toLocaleString()}). Share the file instead.` }
  const query = new URLSearchParams({ lang: program.lang, code: program.code })
  return { link: `${page.split('#')[0]}#/codelens?${query}` }
}
