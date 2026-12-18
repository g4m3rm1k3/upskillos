// What most commands need: reading options, and reading text from files or the pipe.
import { ShellError } from '../files'
import type { Context } from '../shell'

/** `flags` are the letters a command knows; `values` are the letters that take the next word. */
type Known = { flags?: string; values?: string; long?: Record<string, string> }

export type Options = { has: (letter: string) => boolean; value: (letter: string) => string | undefined; rest: string[] }

/** Sorts `-la`, `-n 5`, `-n5`, `-5` and `--all` from the rest. An unknown one is an error, as in a real shell. */
export function readOptions(args: string[], { flags = '', values = '', long = {} }: Known): Options {
  const found = new Map<string, string>(), rest: string[] = []
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--') { rest.push(...args.slice(i + 1)); break }
    if (arg === '-' || !arg.startsWith('-')) { rest.push(arg); continue }
    if (/^-\d+$/.test(arg) && values.includes('n')) { found.set('n', arg.slice(1)); continue }
    if (arg.startsWith('--')) {
      const [name, value] = arg.slice(2).split(/=(.*)/s), letter = long[name]
      if (!letter) throw new ShellError(`unrecognized option '${arg}'`)
      found.set(letter, values.includes(letter) ? value ?? args[++i] ?? '' : '')
      continue
    }
    for (let at = 1; at < arg.length; at++) {
      const letter = arg[at]
      if (values.includes(letter)) {
        const value = arg.slice(at + 1) || args[++i]
        if (value === undefined) throw new ShellError(`option requires an argument -- '${letter}'`)
        found.set(letter, value)
        break
      }
      if (!flags.includes(letter)) throw new ShellError(`invalid option -- '${letter}'`)
      found.set(letter, '')
    }
  }
  return { has: (letter) => found.has(letter), value: (letter) => found.get(letter), rest }
}

/** Does something for each path, and goes on after an error. Returns 1 if any failed. */
export function forEachPath(context: Context, typed: string[], action: (path: string, typed: string) => void): number {
  let status = 0
  for (const each of typed) {
    try {
      action(context.shell.path(each), each)
    } catch (error) {
      if (!(error instanceof ShellError)) throw error
      context.error(`${context.name}: ${error.message}`)
      status = 1
    }
  }
  return status
}

/** The text to work on: each named file, or what came in through the pipe. */
export function readInputs(context: Context, typed: string[]): { texts: { name: string; text: string }[]; status: number } {
  if (!typed.length) {
    if (context.input === null) throw new ShellError('it needs a file name, or text from a pipe')
    return { texts: [{ name: '', text: context.input }], status: 0 }
  }
  const texts: { name: string; text: string }[] = []
  const status = forEachPath(context, typed, (path, name) => {
    texts.push({ name, text: name === '-' ? context.input ?? '' : context.files.read(path, name) })
  })
  return { texts, status }
}

/** The lines of a text, without the empty one after the last line break. */
export function linesOf(text: string): string[] {
  const lines = text.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  return lines
}

/** How many bytes a text takes: an accented letter takes two. */
export const byteCount = (text: string) => new TextEncoder().encode(text).length

/** The value, or an error if it was left out. */
export function need(value: string | undefined, message: string): string {
  if (value === undefined) throw new ShellError(message)
  return value
}

export function wholeNumber(text: string, what: string): number {
  if (!/^[+-]?\d+$/.test(text)) throw new ShellError(`invalid ${what}: '${text}'`)
  return Number(text)
}
