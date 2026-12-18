// The practice terminal's shell. `run` takes what the learner typed and returns the lines to show.
// It knows nothing about the page. The commands themselves are in commands/.
import { toLines, type ColorName, type Line, type Part } from '../terminalText'
import { COMMANDS } from './commands'
import { expandToText, expandWords } from './expand'
import { baseName, Files, fullPath, HOME, ShellError } from './files'
import { parseLine, type Command, type Word } from './syntax'

export type Context = {
  shell: Shell
  files: Files
  name: string
  /** What came in through a pipe or `<`, or null. */
  input: string | null
  /** Whether the output goes to the screen: ls and grep then use colours. */
  isScreen: boolean
  out: (text: string, color?: ColorName) => void
  /** Writes a line of text that is not output but an error. */
  error: (message: string) => void
}
/** Does its work and returns its exit status; nothing means 0, success. */
export type ShellCommand = {
  run: (context: Context, args: string[]) => number | void
  help: string
  manual: string
  /** Part of the shell itself, not a program in /usr/bin. */
  isBuiltin?: boolean
}

type Variable = { value: string; isExported: boolean }
type Question = { text: string; onYes: () => void }
type Stream = { parts: Part[] }

const START = { HOME, USER: 'user', SHELL: '/bin/bash', PATH: '/usr/local/bin:/usr/bin:/bin', HOSTNAME: 'upskill' }
const NOT_FOUND = 127, NOT_ALLOWED = 126
const textOf = ({ parts }: Stream) => parts.map(({ text }) => text).join('')
const TOOLS_WITH_A_COURSE = ['git', 'node', 'npm', 'python', 'python3', 'pip', 'docker', 'ssh', 'curl', 'nano', 'vim', 'cmake', 'gdb', 'valgrind']

export class Shell {
  files: Files
  cwd: string
  previousCwd: string
  variables = new Map<string, Variable>()
  aliases = new Map<string, string>()
  /** The lines typed so far, oldest first. */
  history: string[] = []
  /** The exit status of the last command: 0 means that it worked. */
  status = 0
  /** The last line that ran, and what it showed. For checking a goal. */
  last = { line: '', output: '' }
  /** Set by `exit` in a script: the lines after it don't run. */
  isOver = false
  private questions: Question[] = []
  private isClearing = false
  private depth = 0

  constructor({ files = {}, cwd = HOME }: { files?: Files | Record<string, string | null>; cwd?: string } = {}) {
    const programs = [...COMMANDS].filter(([, { isBuiltin }]) => !isBuiltin).map(([name]) => name)
    this.files = files instanceof Files ? files : new Files(files, programs)
    this.cwd = this.previousCwd = cwd
    for (const [name, value] of Object.entries(START)) this.variables.set(name, { value, isExported: true })
    const settings = files instanceof Files ? undefined : this.files.text(`${HOME}/.bashrc`)
    if (settings) this.runScript(settings)
  }

  get isScript() { return this.depth > 0 }
  get shortCwd() { return this.cwd === HOME || this.cwd.startsWith(`${HOME}/`) ? `~${this.cwd.slice(HOME.length)}` : this.cwd }
  get prompt() { return this.questions[0]?.text ?? `user@upskill:${this.shortCwd}$` }

  path(typed: string) { return fullPath(this.cwd, typed) }
  valueOf(name: string) {
    if (name === '?') return String(this.status)
    return name === 'PWD' ? this.cwd : this.variables.get(name)?.value ?? ''
  }
  set(name: string, value: string, isExported = this.variables.get(name)?.isExported ?? false) { this.variables.set(name, { value, isExported }) }
  /** Asks the learner something before a command goes on. The next line typed is the answer. */
  ask(text: string, onYes: () => void) { this.questions.push({ text, onYes }) }
  get isAsking() { return this.questions.length > 0 }
  clear() { this.isClearing = true }

  /** A new shell in the same folder and files, with the exported variables only: what a script runs in. */
  child(): Shell {
    const child = new Shell({ files: this.files, cwd: this.cwd })
    child.variables = new Map([...this.variables].filter(([, { isExported }]) => isExported).map(([name, variable]) => [name, { ...variable }]))
    child.depth = this.depth + 1
    if (child.depth > 20) throw new ShellError('bash: this script keeps starting itself')
    return child
  }

  /** Runs a typed line. With `isCleared`, the lines go on an empty screen. */
  run(line: string): { lines: Line[]; isCleared: boolean } {
    this.isClearing = false
    const screen: Stream = { parts: [] }
    const question = this.questions.shift()
    if (question) {
      if (/^y/i.test(line.trim())) this.guard(screen, () => { question.onYes(); return 0 })
    } else if (line.trim()) {
      this.history.push(line.trim())
      this.runLine(line, screen)
      this.last = { line: line.trim(), output: textOf(screen) }
    }
    return { lines: toLines(screen.parts), isCleared: this.isClearing }
  }

  /** What a line prints, without the line breaks at the end: the value of `$(line)`. */
  outputOf(line: string): string {
    const output: Stream = { parts: [] }
    const child = this.child()
    child.variables = new Map(this.variables)
    child.runLine(line, { parts: [] }, output)
    return textOf(output).replace(/\n+$/, '')
  }

  /** Runs the lines of a script, and returns what they print. */
  runScript(text: string): Part[] {
    const screen: Stream = { parts: [] }
    this.status = 0
    for (const line of text.split('\n')) if (line.trim() && !this.isOver) this.runLine(line, screen)
    return screen.parts
  }

  private guard(screen: Stream, action: () => number | void) {
    try {
      this.status = action() ?? 0
    } catch (error) {
      if (!(error instanceof ShellError)) throw error
      screen.parts.push({ text: `${error.message}\n`, color: 'red' })
      this.status = error.status
    }
  }

  private runLine(line: string, screen: Stream, output = screen) {
    this.guard(screen, () => {
      for (const { when, pipeline } of parseLine(line)) {
        if (when === 'success' ? this.status !== 0 : when === 'failure' && this.status === 0) continue
        let input: string | null = null
        pipeline.forEach((command, i) => {
          const isLast = i === pipeline.length - 1, piped: Stream = { parts: [] }
          this.guard(screen, () => this.runCommand(command, input, isLast ? output : piped, screen))
          if (!isLast) input = textOf(piped)
        })
      }
      return this.status
    })
  }

  private runCommand(command: Command, pipedIn: string | null, output: Stream, screen: Stream): number {
    const words = this.withAlias(command.words)
    const assignments: Word[] = []
    while (words.length && words[0][0]?.quote === '' && /^[A-Za-z_]\w*=/.test(words[0][0].text)) assignments.push(words.shift()!)
    const args = expandWords(this, words)

    // The shell opens the files before the command starts, which is why `sort a > a` empties a.
    let input = pipedIn, out = output, errors = screen
    const writers: (() => void)[] = []
    for (const { to, isAppend, file } of command.redirects) {
      const typed = expandToText(this, file), path = this.path(typed)
      const explain = (action: () => void) => { try { action() } catch (error) { throw error instanceof ShellError ? new ShellError(`bash: ${error.message}`) : error } }
      if (to === 'input') { explain(() => { input = this.files.read(path, typed) }); continue }
      const before = isAppend && this.files.has(path) ? this.files.read(path, typed) : ''
      explain(() => this.files.write(path, before, typed))
      const stream: Stream = { parts: [] }
      if (to !== 'error') out = stream
      if (to !== 'out') errors = stream
      writers.push(() => { if (stream.parts.length) this.files.write(path, before + textOf(stream), typed) })
    }
    if (command.errorsToOutput) errors = out

    const own = assignments.map((word) => {
      const [first, ...rest] = word, at = first.text.indexOf('=')
      return [first.text.slice(0, at), expandToText(this, [{ ...first, text: first.text.slice(at + 1) }, ...rest])] as const
    })
    if (!args.length) {
      for (const [name, value] of own) this.set(name, value)
      return 0
    }
    const saved = new Map(this.variables)
    for (const [name, value] of own) this.set(name, value, true)
    try {
      return this.call(args, {
        shell: this, files: this.files, input, isScreen: out === screen,
        out: (text, color) => { out.parts.push({ text, color }) },
        error: (message) => { errors.parts.push({ text: `${message}\n`, color: 'red' }) },
      })
    } finally {
      if (own.length) this.variables = saved
      for (const write of writers) write()
    }
  }

  /** Runs a command that is already cut into words. xargs and find use it to run another command. */
  call([typed, ...args]: string[], around: Omit<Context, 'name'>): number {
    const { command, name, output } = this.find(typed)
    const context: Context = { ...around, name }
    if (output !== undefined) { context.out(output); return 0 }
    if (!command) return this.reportMissing(typed, context)
    if (args.length === 1 && args[0] === '--help' && name !== 'echo') { context.out(`${command.manual}\n`); return 0 }
    try {
      return command.run(context, args) ?? 0
    } catch (error) {
      if (!(error instanceof ShellError)) throw error
      context.error(`${name}: ${error.message}`)
      return 1
    }
  }

  /** The path of a program: the one typed, or the first folder of $PATH that has it. */
  programPath(typed: string): string | undefined {
    if (typed.includes('/')) return this.files.has(this.path(typed)) ? this.path(typed) : undefined
    return this.valueOf('PATH').split(':').filter(Boolean).map((folder) => fullPath(folder, typed)).find((path) => this.files.at(path)?.type === 'program')
  }

  private find(typed: string): { name: string; command?: ShellCommand; output?: string } {
    if (COMMANDS.get(typed)?.isBuiltin) return { name: typed, command: COMMANDS.get(typed) }
    const path = this.programPath(typed)
    if (!path) return { name: typed }
    const entry = this.files.at(path)!, name = baseName(path), bash = COMMANDS.get('bash')!
    if (entry.type === 'dir') throw new ShellError(`bash: ${typed}: Is a directory`)
    if (!this.files.canRun(path)) throw new ShellError(`bash: ${typed}: Permission denied`, NOT_ALLOWED)
    if (entry.type === 'file') return { name, command: { ...bash, run: (context, args) => bash.run(context, [path, ...args]) } }
    if (entry.owner === 'root') return { name, command: COMMANDS.get(name) }
    return { name, output: entry.text }
  }

  private reportMissing(typed: string, { error }: Context) {
    if (typed.includes('/')) error(`bash: ${typed}: No such file or directory`)
    else if (TOOLS_WITH_A_COURSE.includes(typed)) error(`${typed}: not installed in this practice terminal`)
    else error(`${typed}: command not found. Type help to see the commands.`)
    return NOT_FOUND
  }

  /** An alias stands for the words of its text, if it is the first word and not quoted. */
  private withAlias(words: Word[], used: string[] = []): Word[] {
    const first = words[0], name = first?.length === 1 && !first[0].quote ? first[0].text : ''
    const text = this.aliases.get(name)
    if (text === undefined || used.includes(name)) return [...words]
    const steps = parseLine(text)
    if (steps.length > 1 || steps[0]?.pipeline.length !== 1) throw new ShellError(`${name}: this terminal only knows aliases for a single command`)
    return this.withAlias([...steps[0].pipeline[0].words, ...words.slice(1)], [...used, name])
  }

  /** What Tab does: completes the last word as far as it is certain, and lists the choices. */
  complete(line: string): { line: string; choices: string[] } {
    const word = line.slice(line.search(/\S*$/)), isCommand = !line.slice(0, line.length - word.length).trim()
    const slash = word.lastIndexOf('/') + 1, start = word.slice(slash)
    const folder = word.slice(0, slash).replace(/^~(?=\/)/, HOME)
    const names = isCommand && !slash
      ? [...COMMANDS.keys(), ...this.aliases.keys()]
      : this.files.isFolder(this.path(folder || '.')) ? this.files.list(this.path(folder || '.')).filter((name) => start.startsWith('.') || !name.startsWith('.')) : []
    const choices = names.filter((name) => name.startsWith(start)).sort()
    if (!choices.length) return { line, choices }
    let common = choices[0]
    while (!choices.every((name) => name.startsWith(common))) common = common.slice(0, -1)
    const isFolder = !isCommand || slash ? this.files.isFolder(this.path(folder + common)) : false
    const end = choices.length > 1 ? '' : isFolder ? '/' : ' '
    return { line: line.slice(0, line.length - start.length) + common + end, choices }
  }
}
