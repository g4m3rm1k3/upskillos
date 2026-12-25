// Grades a Git challenge by the repository it leaves, not by which commands were typed.
//
// The challenge has a ```test git fence and a hidden ```solution holding commands that do the task.
// The fence's lines are commands that build the starting repository (files, commits, branches),
// run in the practice terminal's in-memory Git (src/engines/git). Lines starting `compare:` choose
// what is compared afterwards (default: head branches files staged):
//   head       the current branch (or the commit a detached HEAD is on)
//   branches   every branch's history, newest first along first parents, merges marked
//   files      the working folder's files and their text
//   staged     which paths are staged, and what is modified, deleted or untracked
//   tags       each tag and the commit it names
//   stash      the stash entries' messages
//   remote     the branches on the simulated server
// Lines starting `then:` are commands run after both, before comparing (git log, a checkout).
// The learner's commands and the solution's each run on a fresh copy; commits compare by message
// and content, since hashes include the time.
import { GitRepository, firstLine } from '../git/repository'
import { runCommandLine } from '../git/commands'
import type { TestResult } from './types'

// Every repository the grader builds starts at the same moment, so the same commands always give
// the same commit hashes: a hash the learner reads in the transcript exists in the graded copy too.
const START = Date.UTC(2026, 0, 5, 9, 0, 0)
export function gradingRepository(): GitRepository {
  const git = new GitRepository()
  git.now = () => START
  return git
}

export type GitAspect = 'head' | 'branches' | 'files' | 'staged' | 'tags' | 'stash' | 'remote'
const ALL: GitAspect[] = ['head', 'branches', 'files', 'staged', 'tags', 'stash', 'remote']
const DEFAULT: GitAspect[] = ['head', 'branches', 'files', 'staged']

export interface GitSpec { setup: string[]; then: string[]; compare: GitAspect[] }

/** Command lines of a script: blank lines and # comments are skipped. */
export function commandLines(text: string): string[] {
  return text.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
}

export function parseGitSpec(text: string): GitSpec {
  const spec: GitSpec = { setup: [], then: [], compare: [...DEFAULT] }
  for (const line of commandLines(text)) {
    const m = line.match(/^(compare|then):\s*(.*)$/)
    if (m?.[1] === 'compare') spec.compare = m[2].split(/[\s,]+/).filter((a): a is GitAspect => (ALL as string[]).includes(a))
    else if (m?.[1] === 'then') spec.then.push(m[2])
    else spec.setup.push(line)
  }
  return spec
}

/** Runs commands in order; returns the first one Git refused, with Git's message. */
export function runCommands(git: GitRepository, commands: string[]): { command: string; error: string } | null {
  for (const command of commands) {
    const result = runCommandLine(git, command)
    if ('error' in result && result.error) return { command, error: result.error.replace(/\s+/g, ' ').trim() }
  }
  return null
}

function describeCommit(git: GitRepository, hash: string): string {
  const c = git.getCommit(hash)
  if (!c) return '(none)'
  const merged = c.mergeParent ? ` (merging "${firstLine(git.getCommit(c.mergeParent)?.message ?? '')}")` : ''
  // The body counts too (a squash keeps both messages, cherry-pick -x adds a line), shown after the title.
  const body = c.message.split('\n').slice(1).map(l => l.trim()).filter(Boolean).join(' / ')
  return `"${firstLine(c.message)}"${body ? ` (body: "${body}")` : ''}${merged}`
}

function history(git: GitRepository, tip: string | null): string[] {
  const out: string[] = []
  for (let h = tip; h; h = git.getCommit(h)?.parent ?? null) out.push(describeCommit(git, h))
  return out
}

const filesText = (files: Map<string, string>) => [...files.keys()].sort().map(p => `${p}: ${JSON.stringify(files.get(p))}`)

/** What a repository looks like, aspect by aspect, as comparable lines. */
export function snapshot(git: GitRepository, aspects: GitAspect[]): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const a of aspects) {
    if (a === 'head') out.head = [git.head in git.branches ? `on branch ${git.head}` : `detached at ${describeCommit(git, git.head)}`]
    if (a === 'branches') {
      for (const name of Object.keys(git.branches).sort()) out[`branch ${name}`] = history(git, git.branches[name])
      out.branches = Object.keys(git.branches).sort()
    }
    if (a === 'files') out.files = filesText(git.workingDir)
    if (a === 'staged') {
      const s = git.status()
      out.staged = [...s.stagedChanges.map(c => `staged ${c.change}: ${c.path}`), ...s.modified.map(p => `modified, not staged: ${p}`),
        ...s.deleted.map(p => `deleted, not staged: ${p}`), ...s.untracked.map(p => `untracked: ${p}`), ...s.unmerged.map(p => `conflicted: ${p}`)].sort()
    }
    if (a === 'tags') out.tags = [...git.tags.keys()].sort().map(t => {
      const tag = git.tags.get(t)!
      return `${t} on ${describeCommit(git, tag.target)}, ${tag.message ? `annotated "${tag.message}"` : 'lightweight'}`
    })
    if (a === 'stash') out.stash = git.stashes.map(s => s.message)
    if (a === 'remote') {
      for (const name of Object.keys(git.server).sort()) out[`origin/${name} on the server`] = history(git, git.server[name])
      out['branches tracking the server'] = Object.keys(git.branches).filter(b => git.upstream.has(b) && b in git.server).sort()
    }
  }
  return out
}

const listOf = (xs: string[] | undefined) => !xs || !xs.length ? 'nothing' : xs.join(', ')

/** Plain sentences for every aspect that differs. */
export function compareSnapshots(mine: Record<string, string[]>, design: Record<string, string[]>): string[] {
  const problems: string[] = []
  for (const key of new Set([...Object.keys(design), ...Object.keys(mine)])) {
    const m = mine[key], d = design[key]
    if (JSON.stringify(m) === JSON.stringify(d)) continue
    if (key.startsWith('branch ') || key.endsWith(' on the server')) {
      if (!m) { problems.push(`${key} is missing; the answer has it (${listOf(d)})`); continue }
      if (!d) { problems.push(`${key} exists; the answer has no such branch`); continue }
      problems.push(`${key} has commits ${listOf(m)}; the answer has ${listOf(d)}`)
    } else if (key === 'branches') {
      continue // reported branch by branch
    } else {
      const extra = (m ?? []).filter(x => !(d ?? []).includes(x)), missing = (d ?? []).filter(x => !(m ?? []).includes(x))
      const parts = [missing.length ? `missing ${missing.join(', ')}` : '', extra.length ? `has ${extra.join(', ')} that the answer doesn't` : '']
        .filter(Boolean)
      problems.push(`${key}: ${parts.length ? parts.join('; ') : `${listOf(m)}; the answer has ${listOf(d)}`}`)
    }
  }
  return problems
}

export async function runGitTests(code: string, specText: string, solution: string): Promise<TestResult[]> {
  if (!solution.trim()) return [{ label: 'The lesson has no answer to compare with', passed: false, detail: 'Missing ```solution fence' }]
  const mine = commandLines(code)
  if (!mine.length) return [{ label: 'Type your commands first', passed: false }]
  const spec = parseGitSpec(specText)
  const build = () => {
    const git = gradingRepository()
    const failed = runCommands(git, spec.setup)
    if (failed) throw new Error(`The lesson's starting repository failed at "${failed.command}": ${failed.error}`)
    return git
  }
  const design = build()
  const solved = runCommands(design, commandLines(solution))
  if (solved) return [{ label: 'The lesson\'s answer runs', passed: false, detail: `"${solved.command}": ${solved.error}` }]
  runCommands(design, spec.then)
  const git = build()
  const failed = runCommands(git, mine)
  if (failed) return [{ label: 'Every command runs', passed: false, detail: `Git refused "${failed.command}": ${failed.error}` }]
  runCommands(git, spec.then)
  const want = snapshot(design, spec.compare), got = snapshot(git, spec.compare)
  const results: TestResult[] = [{ label: 'Every command runs', passed: true }]
  const named: Record<string, string> = {
    head: 'HEAD is where the answer leaves it', branches: "Branches and their commits match the answer's",
    files: "The working folder's files match the answer's", staged: "What is staged matches the answer's",
    tags: "Tags match the answer's", stash: "The stash matches the answer's", remote: "The server's branches match the answer's",
  }
  for (const aspect of spec.compare) {
    const keys = (k: string) => aspect === 'branches' ? k === 'branches' || k.startsWith('branch ') : aspect === 'remote' ? k.endsWith(' on the server') || k === 'branches tracking the server' : k === aspect
    const pick = (s: Record<string, string[]>) => Object.fromEntries(Object.entries(s).filter(([k]) => keys(k)))
    const problems = compareSnapshots(pick(got), pick(want))
    results.push(problems.length
      ? { label: named[aspect], passed: false, detail: problems.join('\n') }
      : { label: named[aspect], passed: true })
  }
  return results
}

/** What the learner's commands print in the practice terminal, from the starting repository, then
 *  the history and status they leave: shown in the output panel when the tests run. */
export function gitTranscript(code: string, specText: string): { text: string; failed: boolean } {
  const spec = parseGitSpec(specText)
  const git = gradingRepository()
  runCommands(git, spec.setup)
  const out: string[] = []
  let failed = false
  const show = (command: string) => {
    const result = runCommandLine(git, command)
    out.push(`$ ${command}`)
    if ('lines' in result && result.lines) out.push(...result.lines.map(l => l.map(p => p.text).join('')))
    return 'error' in result && !!result.error
  }
  for (const command of commandLines(code)) {
    if (show(command)) { failed = true; out.push('', '(stopped: Git refused that command)'); break }
  }
  out.push('', '── afterwards ──')
  show('git log --oneline --graph --all')
  show('git status')
  return { text: out.join('\n'), failed }
}
