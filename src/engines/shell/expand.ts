// What the shell does to a command's words before the command sees them: $NAME, $(command),
// $((sums)), ~, {a,b} and file name patterns such as *.js.
import { calculate } from './arithmetic'
import { HOME, join } from './files'
import { globPattern } from './patterns'
import type { Shell } from './shell'
import { endOfSubstitution, type Piece, type Word } from './syntax'

/** A word on its way: its text, and its file name pattern if it has one. */
type Field = { text: string; glob: string; isPattern: boolean }

const literal = (text: string) => text.replace(/[\\*?[]/g, '\\$&')

function replaceVariables(shell: Shell, text: string): string {
  let result = ''
  for (let i = 0; i < text.length;) {
    if (text.startsWith('$(', i)) {
      const end = endOfSubstitution(text, i), isSum = text.startsWith('$((', i)
      result += isSum
        ? calculate(replaceVariables(shell, text.slice(i + 3, end - 2)), { isWhole: true, variable: (name) => shell.valueOf(name) })
        : shell.outputOf(text.slice(i + 2, end - 1))
      i = end
      continue
    }
    const name = /^\$(?:\{(\w+)\}|(\w+)|(\?))/.exec(text.slice(i))
    result += name ? shell.valueOf(name[1] ?? name[2] ?? name[3]) : text[i]
    i += name ? name[0].length : 1
  }
  return result
}

/** `a{b,c}` is two words: `ab ac`. */
function expandBraces(word: Word): Word[] {
  for (const [i, piece] of word.entries()) {
    const match = piece.quote ? null : /^(.*?)\{([^{}]*,[^{}]*)\}(.*)$/s.exec(piece.text)
    if (!match || match[1].endsWith('$')) continue
    const [, before, choices, after] = match
    return choices.split(',').flatMap((choice) =>
      expandBraces([...word.slice(0, i), { text: before + choice + after, quote: '' as const }, ...word.slice(i + 1)]))
  }
  return [word]
}

/** One word can become several: an unquoted variable is cut at its spaces. */
function fieldsOf(shell: Shell, word: Word): Field[] {
  const fields: Field[] = []
  let current: Field | null = null
  const add = (text: string, isQuoted: boolean) => {
    current ??= { text: '', glob: '', isPattern: false }
    current.text += text
    current.glob += isQuoted ? literal(text) : text
    current.isPattern ||= !isQuoted && /[*?[]/.test(text)
  }
  const end = () => { if (current) fields.push(current); current = null }

  for (const [i, { text, quote }] of word.entries()) {
    if (quote === "'") { add(text, true); continue }
    if (quote === '"') { add(replaceVariables(shell, text), true); continue }
    const start = i === 0 && /^~(?=\/|$)/.test(text) && (text.length > 1 || word.length === 1) ? shell.valueOf('HOME') || HOME : ''
    if (start) add(start, true)
    const rest = start ? text.slice(1) : text
    if (!rest.includes('$')) { if (rest) add(rest, false); continue }
    const value = replaceVariables(shell, rest), parts = value.split(/\s+/)
    parts.forEach((part, at) => { if (at > 0) end(); if (part) add(part, false) })
  }
  end()
  return fields
}

/** The paths that fit a pattern, or none. Names that start with a dot only fit a pattern that does too. */
function matchingPaths(shell: Shell, glob: string): string[] {
  const isAbsolute = glob.startsWith('/')
  let found = [{ path: isAbsolute ? '/' : shell.cwd, typed: isAbsolute ? '/' : '' }]
  for (const part of glob.split('/').filter(Boolean)) {
    const pattern = globPattern(part)
    found = found.flatMap(({ path, typed }) => {
      const prefix = typed && !typed.endsWith('/') ? `${typed}/` : typed
      if (!/[*?[]/.test(part)) {
        const next = join(path, part.replace(/\\(.)/g, '$1'))
        return part === '.' || part === '..' || shell.files.has(next) ? [{ path: shell.path(prefix + part), typed: prefix + part.replace(/\\(.)/g, '$1') }] : []
      }
      if (!shell.files.isFolder(path)) return []
      return shell.files.list(path)
        .filter((name) => pattern.test(name) && (!name.startsWith('.') || part.startsWith('.')))
        .map((name) => ({ path: join(path, name), typed: prefix + name }))
    })
  }
  return found.map(({ typed }) => typed)
}

/** The words a command gets. A pattern that fits no file stays as it was typed, as in Bash. */
export const expandWords = (shell: Shell, words: Word[]): string[] =>
  words.flatMap(expandBraces).flatMap((word) => fieldsOf(shell, word)).flatMap(({ text, glob, isPattern }) => {
    const paths = isPattern ? matchingPaths(shell, glob) : []
    return paths.length ? paths : [text]
  })

/** A word that must stay one word, such as a value or the file after `>`. */
export const expandToText = (shell: Shell, word: Piece[]): string => fieldsOf(shell, word).map(({ text }) => text).join(' ')
