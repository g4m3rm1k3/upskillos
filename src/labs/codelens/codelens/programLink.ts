// A program handed to CodeLens from outside: in a link, or in a file opened from disk. Either way it
// only fills the editor: nothing runs until the learner presses Run, so a link someone else wrote
// can't run code on this machine by being opened.
//
// Two link forms, both read forever:
//   #/codelens?lang=cs&z=<packed>    what Copy link makes: the program compressed (deflate, at its
//                                    strongest, with the language's preset dictionary from
//                                    linkDictionaries.ts), in URL-safe base64. Code is full of
//                                    characters a URL must escape (newlines, quotes, braces) and of
//                                    repeats, so this is about 40% of the plain form's length.
//   #/codelens?lang=cs&code=<text>   plain text, for links written by hand.
import { deflateSync, inflateSync } from 'fflate'
import { LINK_DICTIONARIES_V1 } from './linkDictionaries'
import type { Lang } from './types'

/** The longest link Copy link makes. Past this, browsers and chat apps start cutting URLs. */
export const MAX_LINK_LENGTH = 30_000
/** A message longer than this is sent by Discord as a file, not as text; most chat apps are near it. */
export const CHAT_MESSAGE_LIMIT = 2_000
/** The most a link can unpack to. A tiny link can unpack to gigabytes (a "zip bomb"); this stops it. */
export const MAX_CODE_BYTES = 200_000
/** The largest file Open file reads: source code, not data. */
export const MAX_FILE_BYTES = 1_000_000

/** What the popup says when a browser is asked to run one of them (DesktopAppDialog.jsx). */
export const nativeRequest = (label: string) => ({
  feature: `Running ${label} in CodeLens`,
  why: `CodeLens compiles your ${label} program on your own computer and steps through the real thing. A web page can’t do that.`,
  needs: label === 'C#' ? 'You also need the .NET SDK, free from Microsoft.' : 'You also need a C++ compiler (g++) and the GDB debugger, both free.',
  here: 'Python, JavaScript and TypeScript run here in the browser.',
})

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

const encoder = new TextEncoder()
const dictionary = (lang: Lang) => encoder.encode(LINK_DICTIONARIES_V1[lang])

// URL-safe base64 (RFC 4648 §5, no padding): only letters, digits, - and _, which no URL escapes.
function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function fromBase64Url(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('not base64url')
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - text.length % 4) % 4))
  return Uint8Array.from(binary, ch => ch.charCodeAt(0))
}

/** The program packed for a link's `z`. */
export function packProgram(program: LinkedProgram): string {
  return toBase64Url(deflateSync(encoder.encode(program.code), { level: 9, mem: 12, dictionary: dictionary(program.lang) }))
}

/** A `z` unpacked, or why it couldn't be. */
export function unpackProgram(packed: string, lang: Lang): { code: string } | { error: string } {
  const damaged = 'This link is damaged or cut short (chat apps sometimes cut long links), so CodeLens can\'t read its program. Ask for the link again.'
  if (packed.length > MAX_LINK_LENGTH) return { error: 'This link is too long for CodeLens to open.' }
  try {
    // One byte more than allowed: inflate stops when the buffer is full, so a full one means too much.
    const out = inflateSync(fromBase64Url(packed), { out: new Uint8Array(MAX_CODE_BYTES + 1), dictionary: dictionary(lang) })
    if (out.length > MAX_CODE_BYTES) return { error: `This link's program is larger than CodeLens opens from a link (${MAX_CODE_BYTES.toLocaleString()} bytes).` }
    return { code: new TextDecoder('utf-8', { fatal: true }).decode(out) }
  } catch {
    return { error: damaged }
  }
}

/**
 * The program in a link's query, or why it can't be read, or null when the link has none. A plain
 * `code` with no language, or one CodeLens doesn't know, opens as JavaScript, the language CodeLens
 * starts in. A packed one needs its language: it was packed with that language's dictionary.
 */
export function readProgramLink(search: string): LinkedProgram | { error: string } | null {
  const params = new URLSearchParams(search)
  const packed = params.get('z'), code = params.get('code'), lang = languageOf(params.get('lang'))
  if (packed) {
    if (!lang) return { error: 'This link doesn\'t say which language its program is in, so CodeLens can\'t read it.' }
    const unpacked = unpackProgram(packed, lang)
    return 'error' in unpacked ? unpacked : { code: unpacked.code, lang }
  }
  if (!code) return null
  return { code: code.slice(0, MAX_CODE_BYTES), lang: lang ?? 'js' }
}

/**
 * A link that opens CodeLens with this program in the editor, packed. `page` is the app's own address
 * (anything from `#` on is replaced). `note` says when it's longer than a chat message can hold.
 */
export function programLink(page: string, program: LinkedProgram): { link: string; note: string | null } | { error: string } {
  const link = `${page.split('#')[0]}#/codelens?lang=${program.lang}&z=${packProgram(program)}`
  if (link.length > MAX_LINK_LENGTH)
    return { error: `This program is too long for a link (the link would be ${link.length.toLocaleString()} characters, the limit is ${MAX_LINK_LENGTH.toLocaleString()}). Share the file instead.` }
  const note = link.length > CHAT_MESSAGE_LIMIT
    ? `The link is ${link.length.toLocaleString()} characters: more than a chat message holds (Discord sends anything over ${CHAT_MESSAGE_LIMIT.toLocaleString()} as a file). Share the file instead, or a shorter program.`
    : null
  return { link, note }
}
