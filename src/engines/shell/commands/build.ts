// Stand-ins for the C++ compilers: nothing is compiled. The source says what its program prints, in
// a comment: `// __OUTPUT__: Hello`. make does run the steps of a Makefile.
import { ShellError } from '../files'
import type { ShellCommand } from '../shell'
import { withEscapes } from './text'
import { need, readOptions } from './shared'

const OUTPUT = /\/\/\s*__OUTPUT__:\s*(.*)/
const NO_OUTPUT = '(This practice terminal does not run C++, and this source does not say what it prints.)'

const compiler: ShellCommand = {
  help: 'compile a C++ program', manual: 'g++ main.cpp -o game\nThen run it with ./game. Without -o, the program is called a.out.',
  run: ({ shell, files }, args) => {
    // -Wall, -std=c++20 and the like make no difference here.
    const { value, rest } = readOptions(args.filter((arg) => !/^-[^o]/.test(arg)), { values: 'o' })
    need(rest[0], 'no input files')
    const sources = rest.map((typed) => files.read(shell.path(typed), typed))
    const output = sources.map((text) => OUTPUT.exec(text)?.[1]).find((text) => text !== undefined)
    files.makeProgram(shell.path(value('o') ?? 'a.out'), `${withEscapes(output ?? NO_OUTPUT)}\n`)
  },
}

type Target = { needs: string[]; steps: string[] }

function readMakefile(text: string): Map<string, Target> {
  const targets = new Map<string, Target>()
  let current: Target | undefined
  for (const line of text.split('\n')) {
    const rule = /^([\w.-]+)\s*:(?!=)\s*(.*)$/.exec(line)
    if (rule) targets.set(rule[1], current = { needs: rule[2].split(/\s+/).filter(Boolean), steps: [] })
    else if (line.startsWith('\t')) current?.steps.push(line.trim())
  }
  return targets
}

const make: ShellCommand = {
  help: 'run the steps of a Makefile', manual: 'make [target]\nRuns the lines below "target:" in the Makefile, first those of the targets it needs. Without a name: the first target.',
  run: ({ shell, files, out }, args) => {
    if (!files.has(shell.path('Makefile'))) throw new ShellError('*** No targets specified and no makefile found.  Stop.')
    const targets = readMakefile(files.read(shell.path('Makefile'))), done = new Set<string>()
    const build = (name: string) => {
      if (done.has(name)) return
      done.add(name)
      const target = targets.get(name)
      if (!target && files.has(shell.path(name))) return
      if (!target) throw new ShellError(`*** No rule to make target '${name}'.  Stop.`)
      target.needs.forEach(build)
      for (const step of target.steps) {
        out(`${step}\n`)
        const child = shell.child()
        for (const { text, color } of child.runScript(step)) out(text, color)
        if (child.status) throw new ShellError(`*** [Makefile: ${name}] Error ${child.status}`)
      }
    }
    build(args[0] ?? need([...targets.keys()].find((name) => !name.startsWith('.')), '*** No targets.  Stop.'))
  },
}

export const BUILD_COMMANDS: Record<string, ShellCommand> = { 'g++': compiler, gcc: compiler, 'clang++': compiler, make }
