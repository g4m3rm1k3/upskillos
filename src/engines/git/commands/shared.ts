// What every command file uses: building lines, stopping with an error, and reading options.
import type { ColorName, Line } from '../../terminalText'
import { GitError, type GitRepository } from '../repository'

export const line = (text: string, color?: ColorName): Line => [{ text, color }]
export const lines = (text: string, color?: ColorName): Line[] => text.split('\n').map(part => line(part, color))
export const fail = (message: string): never => { throw new GitError(message) }
export const isIn = (table: object, name: string) => Object.prototype.hasOwnProperty.call(table, name)

export type GitCommand = { help?: string; run: (git: GitRepository, args: string[]) => Line[] }

// Separates options from the rest. Options in `takesValue` use the next word as their value.
export function readOptions(args: string[], takesValue: string[] = []) {
  const options = new Map<string, string>(), rest: string[] = [], paths: string[] = []
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--') { paths.push(...args.slice(i + 1)); break }
    if (!arg.startsWith('-')) { rest.push(arg); continue }
    const equals = arg.startsWith('--') ? arg.indexOf('=') : -1
    if (equals > 0) options.set(arg.slice(0, equals), arg.slice(equals + 1))
    else if (takesValue.includes(arg)) {
      const value = args[++i] ?? fail(`error: option '${arg}' needs a value`)
      // A second -m is the next paragraph of the message.
      options.set(arg, arg === '-m' && options.has(arg) ? `${options.get(arg)}\n\n${value}` : value)
    }
    else options.set(arg, '')
  }
  return { options, rest, paths, has: (...names: string[]) => names.some(name => options.has(name)) }
}

export const oneOf = (args: string[], what: string) => args[0] ?? fail(`error: ${what} required`)

export const isCommitName = (git: GitRepository, name: string) => { try { git.resolve(name); return true } catch { return false } }
