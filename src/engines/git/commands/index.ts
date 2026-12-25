// The practice terminal's commands. `runCommandLine` takes what the learner typed and returns
// the lines to show. It knows nothing about the page: a line is a list of texts, each with a
// colour name that the terminal component turns into a colour.
import type { Line } from '../../terminalText'
import { GitError, type GitRepository } from '../repository'
import { BRANCHES } from './branches'
import { CHANGES } from './changes'
import { echoed, readable, SHELL } from './files'
import { HISTORY } from './history'
import { INSIDE } from './objects'
import { editPlan } from './rebasePlan'
import { SERVER } from './server'
import { fail, isIn, line, lines, type GitCommand } from './shared'
import { splitWords } from './words'

/** `error` is Git's message when it refused a command (the lines show it in red too). */
export type CommandResult = { clear: true } | { clear?: false; lines: Line[]; error?: string }

const COMMANDS: Record<string, GitCommand> = {
  ...CHANGES, ...HISTORY, ...BRANCHES, ...SERVER, ...INSIDE,
  help: { run: () => HELP },
}

const HELP: Line[] = [
  line('Git commands:'),
  ...Object.entries(COMMANDS).filter(([, command]) => command.help).map(([name, command]): Line => [{ text: `  ${name.padEnd(13)}`, color: 'cyan' }, { text: command.help! }]),
  [],
  line('Files: ls   cat <file>   echo "text" > <file>   echo "text" >> <file>   touch   mv   rm   clear'),
  line('Practice: teammate   (someone else pushes a commit, so you have something to fetch)'),
]

function runOne(git: GitRepository, words: { text: string; quoted: boolean }[]): Line[] {
  const redirect = words.findIndex(word => !word.quoted && (word.text === '>' || word.text === '>>'))
  const [name, ...args] = words.slice(0, redirect < 0 ? undefined : redirect).map(word => word.text)
  if (redirect >= 0) {
    const file = words[redirect + 1]?.text ?? fail('syntax error: a file name must follow >')
    if (name !== 'echo' && name !== 'cat') fail(`This terminal can only send the output of echo or cat to a file.`)
    const text = name === 'echo' ? echoed(args) : readable(git, 'cat', args[0]), old = git.readFile(file)
    git.writeFile(file, words[redirect].text === '>>' && old ? `${old}\n${text}` : text)
    return []
  }
  if (git.plan && name !== 'git') return editPlan(git, [name, ...args])
  if (name === 'teammate') { git.teammatePush(); return [line("A teammate pushed a commit to main on the server. Run 'git fetch' to see it.", 'blue')] }
  if (name !== 'git') return (isIn(SHELL, name) ? SHELL[name] : fail(`command not found: ${name}\nType "git help" for the commands you can use.`))(git, args)
  if (git.plan) fail("Finish editing the rebase list first: 'done' to run it, 'cancel' to change nothing.")
  if (!args.length || args[0] === '--help' || args[0] === '-h') return HELP
  if (args[0] === '--version') return [line('git version 2.x (practice terminal)')]
  const alias = git.config.get(`alias.${args[0]}`)
  const [sub, ...rest] = alias && !isIn(COMMANDS, args[0]) ? [...splitWords(alias).map(word => word.text), ...args.slice(1)] : args
  if (!isIn(COMMANDS, sub)) fail(`git: '${sub}' is not a git command this terminal knows. See 'git help'.`)
  return COMMANDS[sub].run(git, rest)
}

/** Runs a typed line, which may join commands with &&. Errors come back as red lines. */
export function runCommandLine(git: GitRepository, input: string): CommandResult {
  const out: Line[] = [], steps: { text: string; quoted: boolean }[][] = [[]]
  for (const word of splitWords(input)) {
    if (word.text === '&&' && !word.quoted) steps.push([])
    else steps[steps.length - 1].push(word)
  }
  for (const step of steps) {
    if (!step.length) continue
    if (step[0].text === 'clear') return { clear: true }
    try {
      out.push(...runOne(git, step))
    } catch (error) {
      if (!(error instanceof GitError)) throw error
      out.push(...lines(error.message, 'red'))
      return { lines: out, error: error.message }
    }
  }
  return { lines: out }
}
