#!/usr/bin/env node
// Compiles and runs the C++ course's programs (src/courses/c-plus-plus/programs/) with the g++ on
// this machine, and compares what each prints with the .out.txt beside it. A program that reads
// input gets its .in.txt. Then does the same for the practices (.../c-plus-plus/practices/): the
// solution has to pass every check, and the starting code has to compile and fail at least one.
//
// Usage:
//   node scripts/run_cpp_programs.mjs                 # every program
//   node scripts/run_cpp_programs.mjs loops regex     # those lessons only
//   node scripts/run_cpp_programs.mjs --write loops   # record what they print now

import { execFile } from 'node:child_process'
import { existsSync, globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRACTICES } from '../src/courses/c-plus-plus/practices/index.js'
import { buildCheckProgram, readCheckResults } from '../src/engines/cpp/checks.js'
import { CPP_FLAGS } from '../src/engines/cpp/flags.js'

const PROGRAMS = fileURLToPath(new URL('../src/courses/c-plus-plus/programs/', import.meta.url))
const AT_ONCE = 4

// What these print depends on the moment or the machine (times, addresses, which thread is first),
// so they only have to compile and end well.
const VARIES = new Set(readFileSync(join(PROGRAMS, 'varies.txt'), 'utf8').split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('#')))

const args = process.argv.slice(2)
const isWriting = args.includes('--write')
const lessons = args.filter((arg) => !arg.startsWith('--'))
const isWanted = (lesson) => !lessons.length || lessons.includes(lesson)
const programs = globSync('*/*.cpp', { cwd: PROGRAMS })
  .map((file) => file.replaceAll('\\', '/').replace(/\.cpp$/, ''))
  .filter((name) => isWanted(name.split('/')[0]))
  .sort()
const practices = isWriting ? [] : Object.keys(PRACTICES).filter(isWanted)

function run(command, commandArgs, { input = '', timeout, cwd }) {
  return new Promise((resolve) => {
    const child = execFile(command, commandArgs, { timeout, cwd, maxBuffer: 1e7 }, (error, stdout, stderr) =>
      resolve({ status: error ? error.code ?? 'stopped after the time limit' : 0, stdout, stderr }))
    child.stdin.on('error', () => {})   // a program that ends without reading closes its input
    child.stdin.end(input)
  })
}

const tidy = (text) => text.replaceAll('\r', '').replace(/[ \t]+$/gm, '').trimEnd()
// Windows writes the paths a program prints with \, where the lab's compiler (Linux) writes /.
const withForwardSlashes = (text) => (process.platform === 'win32' ? text.replace(/\\+/g, '/') : text)
const readIfThere = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '')

/** Compiles a file and runs it in a folder of its own: { problem } or { stdout }. */
async function compileAndRun(file, input) {
  const ownFolder = mkdtempSync(join(folder, 'run-'))   // where the program's files go
  const program = join(ownFolder, 'program')
  const compiled = await run('g++', [...CPP_FLAGS, '-static', `-I${join(PROGRAMS, 'headers')}`, file, '-o', program], { timeout: 180_000 })
  if (compiled.status === 'ENOENT') throw new Error('There is no g++ on this machine.')
  if (compiled.status) return { problem: `does not compile:\n${compiled.stderr.split('\n').filter((line) => /error|undefined/.test(line)).slice(0, 3).join('\n')}` }
  const { status, stdout, stderr } = await run(program, [], { input, timeout: 20_000, cwd: ownFolder })
  return { stdout, problem: status ? `ends with status ${status}. ${stderr.slice(0, 200)}` : null }
}

async function checkProgram(name) {
  const source = join(PROGRAMS, name)
  const { problem, stdout } = await compileAndRun(`${source}.cpp`, readIfThere(`${source}.in.txt`))
  if (problem) return problem
  const printed = withForwardSlashes(tidy(stdout)), recorded = tidy(readIfThere(`${source}.out.txt`))
  if (printed === recorded || (VARIES.has(name) && recorded && !isWriting)) return null
  if (isWriting) { writeFileSync(`${source}.out.txt`, `${printed}\n`); return null }
  return `prints something else.\n--- recorded\n${recorded}\n--- printed\n${printed}`
}

async function checkPractice(lesson) {
  const { start, solution, checks } = PRACTICES[lesson]
  const runCode = (part, code) => {
    const file = join(folder, `${lesson}-${part}.cpp`)
    writeFileSync(file, code)
    return compileAndRun(file, '')
  }
  const started = await runCode('start', start)
  if (started.problem?.startsWith('does not compile')) return `practice: the starting code ${started.problem}`
  const solved = await runCode('solution', buildCheckProgram(solution, checks))
  if (solved.problem) return `practice: the solution ${solved.problem}`
  const failed = readCheckResults(solved.stdout, checks).findIndex(({ isPassed }) => !isPassed)
  if (failed >= 0) return `practice: the solution fails "${checks[failed].text}". ${readCheckResults(solved.stdout, checks)[failed].problem}`
  const { stdout = '' } = await runCode('start-checked', buildCheckProgram(start, checks))
  return readCheckResults(stdout, checks).every(({ isPassed }) => isPassed) ? 'practice: the starting code already passes every check.' : null
}

const folder = mkdtempSync(join(tmpdir(), 'cpp-programs-'))
const problems = []
const queue = [...programs.map((name) => [name, checkProgram]), ...practices.map((name) => [name, checkPractice])]
try {
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, check] = next
      const problem = await check(name)
      if (problem) problems.push(`${name} ${problem}`)
    }
  }))
} finally {
  rmSync(folder, { recursive: true, force: true })
}
problems.sort().forEach((problem) => console.log(`✗ ${problem}\n`))
console.log(`${programs.length} programs and ${practices.length} practices, ${problems.length} with problems.`)
process.exitCode = problems.length ? 1 : 0
