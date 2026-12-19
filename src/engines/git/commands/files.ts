// The shell commands for the files of the working folder.
import type { Line } from '../../terminalText'
import type { GitRepository } from '../repository'
import { fail, line, lines } from './shared'

type ShellCommand = (git: GitRepository, args: string[]) => Line[]
const needsFile = (name: string, file: string | undefined) => file ?? fail(`${name}: missing file operand`)
export const readable = (git: GitRepository, name: string, file: string | undefined) =>
  git.workingDir.get(needsFile(name, file)) ?? fail(`${name}: ${file}: No such file or directory`)

export function echoed(args: string[]) {
  return args[0] === '-e' ? args.slice(1).join(' ').replace(/\\n/g, '\n') : args.join(' ')
}

export const SHELL: Record<string, ShellCommand> = {
  ls: (git, args) => {
    const names = [...git.workingDir.keys()].filter(name => args.some(arg => /^-\w*a/.test(arg)) || !name.startsWith('.')).sort()
    return names.length ? [names.map(name => ({ text: `${name}  `, color: 'cyan' }))] : [line('(empty working directory)', 'gray')]
  },
  cat: (git, args) => lines(readable(git, 'cat', args[0])),
  touch: (git, args) => {
    const file = needsFile('touch', args[0])
    if (!git.workingDir.has(file)) git.writeFile(file, '')
    return []
  },
  rm: (git, args) => {
    for (const file of args.filter(arg => !arg.startsWith('-'))) { readable(git, 'rm', file); git.deleteFile(file) }
    return []
  },
  mv: (git, args) => { readable(git, 'mv', args[0]); git.renameFile(args[0], needsFile('mv', args[1])); return [] },
  echo: (_git, args) => lines(echoed(args)),
}
