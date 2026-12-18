// Commands about the shell itself: variables, aliases, scripts and help.
import { ShellError } from '../files'
import type { Context, Shell, ShellCommand } from '../shell'
import { COMMANDS } from './index'
import { need } from './shared'

const isName = (text: string) => /^[A-Za-z_]\w*$/.test(text)
/** Cuts `NAME=value` in two. Without a `=`, the value is undefined. */
const readPair = (text: string): [name: string, value?: string] => {
  const at = text.indexOf('=')
  return at < 0 ? [text] : [text.slice(0, at), text.slice(at + 1)]
}

const whoami: ShellCommand = { help: 'print your user name', manual: 'whoami', run: ({ shell, out }) => out(`${shell.valueOf('USER')}\n`) }
const hostname: ShellCommand = { help: 'print the name of this computer', manual: 'hostname', run: ({ shell, out }) => out(`${shell.valueOf('HOSTNAME')}\n`) }
const date: ShellCommand = { help: 'print the date and time', manual: 'date', run: ({ out }) => out(`${new Date().toString()}\n`) }
const clear: ShellCommand = { help: 'empty the screen', manual: 'clear\nCtrl+L does the same.', run: ({ shell }) => shell.clear() }
const success: ShellCommand = { isBuiltin: true, help: 'do nothing, and succeed', manual: 'true\nIts exit status is 0.', run: () => 0 }
const failure: ShellCommand = { isBuiltin: true, help: 'do nothing, and fail', manual: 'false\nIts exit status is 1.', run: () => 1 }

const sleep: ShellCommand = {
  help: 'wait some seconds', manual: 'sleep seconds\nThis terminal does not wait; it goes straight on.',
  run: (_, args) => { need(args[0], 'missing operand') },
}

const exit: ShellCommand = {
  isBuiltin: true, help: 'leave the shell, or end a script', manual: 'exit [status]\nCloses a real terminal. This one stays open.',
  run: ({ shell, out }, args) => {
    if (shell.isScript) shell.isOver = true
    else out('A real terminal would close now. This one stays open.\n', 'gray')
    return Number(args[0]) || 0
  },
}

const history: ShellCommand = {
  isBuiltin: true, help: 'list what you typed before', manual: 'history\nThe up arrow brings an earlier line back.',
  run: ({ shell, out }) => shell.history.forEach((line, i) => { out(`${String(i + 1).padStart(5)}  `, 'gray'); out(`${line}\n`) }),
}

// ── Variables and aliases ─────────────────────────────────────────────────────

const showExported = ({ shell, out }: Context, before = '') => {
  for (const [name, { value, isExported }] of shell.variables) if (isExported) out(`${before}${name}=${value}\n`)
}

const env: ShellCommand = { help: 'list the variables that programs get', manual: 'env\nOnly exported variables are in this list.', run: (context) => showExported(context) }

const exportVariable: ShellCommand = {
  isBuiltin: true, help: 'give a variable to programs too', manual: 'export NAME=value\nWithout export, only this shell knows the variable. With it, every program that the shell starts gets a copy.\nNo spaces around the =.',
  run: (context, args) => {
    if (!args.length) showExported(context, 'export ')
    for (const arg of args) {
      const [name, value = context.shell.valueOf(name)] = readPair(arg)
      if (!isName(name)) throw new ShellError(`'${arg}': not a valid identifier. Write export NAME=value, without spaces.`)
      context.shell.set(name, value, true)
    }
  },
}

const unset: ShellCommand = { isBuiltin: true, help: 'forget a variable', manual: 'unset NAME...', run: ({ shell }, args) => args.forEach((name) => shell.variables.delete(name)) }

const alias: ShellCommand = {
  isBuiltin: true, help: 'make a short name for a command', manual: "alias name='command'\nalias          lists them\nExample: alias ll='ls -la'\nIt is gone when you close the terminal, unless it is in ~/.bashrc.",
  run: ({ shell, out }, args) => {
    for (const arg of args.length ? args : [...shell.aliases.keys()].sort()) {
      const [name, text] = readPair(arg)
      if (text !== undefined) shell.aliases.set(name, text)
      else if (shell.aliases.has(name)) out(`alias ${name}='${shell.aliases.get(name)}'\n`)
      else throw new ShellError(`${name}: not found`)
    }
  },
}

const unalias: ShellCommand = {
  isBuiltin: true, help: 'forget an alias', manual: 'unalias name...',
  run: ({ shell }, args) => { for (const name of args) if (!shell.aliases.delete(name)) throw new ShellError(`${name}: not found`) },
}

const type: ShellCommand = {
  isBuiltin: true, help: 'say what a command name is', manual: 'type name...\nAn alias, a part of the shell, or a program in a folder of $PATH.',
  run: ({ shell, out }, args) => {
    for (const name of args) {
      const path = shell.programPath(name)
      if (shell.aliases.has(name)) out(`${name} is aliased to \`${shell.aliases.get(name)}'\n`)
      else if (COMMANDS.get(name)?.isBuiltin) out(`${name} is a shell builtin\n`)
      else if (path) out(`${name} is ${path}\n`)
      else throw new ShellError(`${name}: not found`)
    }
  },
}

// ── Scripts ───────────────────────────────────────────────────────────────────

/** Runs a script's lines in a shell, and shows what they print where this command's output goes. */
function runFile(shell: Shell, typed: string, { files, out, error }: Context): number {
  for (const { text, color } of shell.runScript(files.read(shell.path(typed), typed))) {
    if (color === 'red' && text.endsWith('\n')) error(text.slice(0, -1))
    else out(text, color)
  }
  return shell.status
}

const bash: ShellCommand = {
  help: 'run a script in a new shell', manual: 'bash script.sh [arguments]\nIn the script, $1 is the first argument. It gets the exported variables; its cd and its own variables end with it.\nFor a script in this shell, see source.',
  run: (context, args) => {
    const typed = need(args[0], 'name a script to run'), child = context.shell.child()
    args.forEach((arg, i) => child.set(String(i), arg))
    return runFile(child, typed, context)
  },
}

const source: ShellCommand = {
  isBuiltin: true, help: 'run a script in this shell', manual: 'source file\n. file\nThe lines run as if you typed them, so variables and aliases stay. People use it to read ~/.bashrc again.',
  run: (context, args) => runFile(context.shell, need(args[0], 'filename argument required'), context),
}

// ── Help ──────────────────────────────────────────────────────────────────────

const OPERATORS = {
  'a | b': 'the output of a becomes the input of b', 'a > file': 'the output goes to a file, which is emptied first',
  'a >> file': 'the output is added to the end of a file', 'a < file': 'a reads its input from a file', 'a 2> file': 'only the errors go to a file',
  'a && b': 'b runs if a worked', 'a || b': 'b runs if a failed', 'a ; b': 'b runs after a',
  '*.txt': 'every name that fits', '$NAME': 'the value of a variable', '$(a)': 'what a prints', '$((2 + 3))': 'a sum',
}

const help: ShellCommand = {
  isBuiltin: true, help: 'this list', manual: 'help',
  run: ({ out }) => {
    const show = (name: string, text: string) => { out(`  ${name.padEnd(11)} `, 'green'); out(`${text}\n`) }
    for (const name of [...COMMANDS.keys()].sort()) show(name, COMMANDS.get(name)!.help)
    out('\nBetween commands:\n')
    for (const [form, meaning] of Object.entries(OPERATORS)) show(form, meaning)
    out('\nman <name> tells more. Tab completes a name. The up arrow brings back an earlier line.\n', 'gray')
  },
}

const man: ShellCommand = {
  help: 'explain a command', manual: 'man name',
  run: ({ out }, args) => {
    const name = need(args[0], 'What manual page do you want? For example: man ls'), command = COMMANDS.get(name)
    if (!command) throw new ShellError(`No manual entry for ${name}`)
    out(`${name}: ${command.help}\n\n`, 'yellow')
    out(`${command.manual}\n`)
  },
}

export const SESSION_COMMANDS: Record<string, ShellCommand> = {
  whoami, hostname, date, clear, true: success, ':': success, false: failure, sleep, exit, history, env, export: exportVariable, unset, alias, unalias, type, bash, sh: bash, source, '.': source, help, man,
}
