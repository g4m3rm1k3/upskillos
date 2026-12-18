// The practice terminal's commands. `runCommandLine` takes what the learner typed and returns
// the lines to show. It knows nothing about the page: a line is a list of texts, each with a
// colour name that the terminal component turns into a colour.
import { firstLine, GitError, shortHash, type Commit, type GitRepository, type LoggedCommit, type MergeOptions, type RebaseStep, type StagedChange } from './repository'
import type { ColorName, Line, Part } from '../terminalText'
import { diffLines } from './textDiff'

export type CommandResult = { clear: true } | { clear?: false; lines: Line[] }

const line = (text: string, color?: ColorName): Line => [{ text, color }]
const lines = (text: string, color?: ColorName): Line[] => text.split('\n').map(part => line(part, color))
const fail = (message: string): never => { throw new GitError(message) }
const isIn = (table: object, name: string) => Object.prototype.hasOwnProperty.call(table, name)

// ── Reading what was typed ────────────────────────────────────────────────────

/** Splits a line into words, keeping "quoted text" together. Operators become words of their own. */
export function splitWords(input: string): { text: string; quoted: boolean }[] {
  const words: { text: string; quoted: boolean }[] = []
  let text = '', quote = '', started = false, quoted = false
  const end = () => { if (started) words.push({ text, quoted }); text = ''; started = false; quoted = false }
  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quote) {
      if (char === quote) quote = ''
      else text += char
    } else if (char === '"' || char === "'") { quote = char; started = true; quoted = true }
    else if (/\s/.test(char)) end()
    else if (char === '#' && !started) break   // a comment, as in the lesson's examples
    else if (char === '>' || (char === '&' && input[i + 1] === '&')) {
      end()
      const double = input[i + 1] === char
      words.push({ text: double ? char + char : char, quoted: false })
      if (double) i++
    } else { text += char; started = true }
  }
  end()
  return words
}

// Separates options from the rest. Options in `takesValue` use the next word as their value.
function readOptions(args: string[], takesValue: string[] = []) {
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

// ── The shell commands ────────────────────────────────────────────────────────

type ShellCommand = (git: GitRepository, args: string[]) => Line[]
const needsFile = (name: string, file: string | undefined) => file ?? fail(`${name}: missing file operand`)
const readable = (git: GitRepository, name: string, file: string | undefined) =>
  git.workingDir.get(needsFile(name, file)) ?? fail(`${name}: ${file}: No such file or directory`)

const SHELL: Record<string, ShellCommand> = {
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
  help: () => HELP,
}

function echoed(args: string[]) {
  return args[0] === '-e' ? args.slice(1).join(' ').replace(/\\n/g, '\n') : args.join(' ')
}

// ── Showing things ────────────────────────────────────────────────────────────

const authorName = (commit: Commit) => commit.author.replace(/ <.*/, '')

function showDiff(path: string, before: string | undefined, after: string | undefined): Line[] {
  const header: Line[] = [line(`diff --git a/${path} b/${path}`, 'white')]
  if (before === undefined) header.push(line('new file', 'white'))
  if (after === undefined) header.push(line('deleted file', 'white'))
  const body = diffLines(before ?? '', after ?? '').map(({ kind, text }) =>
    kind === 'same' ? line(`  ${text}`, 'gray') : kind === 'added' ? line(`+ ${text}`, 'green') : line(`- ${text}`, 'red'))
  return [...header, ...body, []]
}

function diffBetween(before: Map<string, string>, after: Map<string, string>, only: string[]): Line[] {
  return [...new Set([...before.keys(), ...after.keys()])].sort()
    .filter(path => before.get(path) !== after.get(path) && (!only.length || only.includes(path)))
    .flatMap(path => showDiff(path, before.get(path), after.get(path)))
}

function commitHeader(git: GitRepository, commit: LoggedCommit): Line[] {
  return [
    [{ text: `commit ${commit.hash}`, color: 'yellow' }, ...refLabels(git, commit.hash)],
    ...(commit.mergeParent ? [line(`Merge: ${shortHash(commit.parent!)} ${shortHash(commit.mergeParent)}`)] : []),
    line(`Author: ${commit.author}`),
    line(`Date:   ${new Date(commit.timestamp).toLocaleString()}`),
    [],
    ...lines(commit.message).map(parts => [{ ...parts[0], text: `    ${parts[0].text}` }]),
    [],
  ]
}

function refLabels(git: GitRepository, hash: string): Part[] {
  const here = hash === git.tip ? [git.isDetached ? 'HEAD' : `HEAD -> ${git.head}`] : []
  const labels = [...here, ...git.labelsOn(hash)]
  return labels.length ? [{ text: ` (${labels.join(', ')})`, color: 'cyan' }] : []
}

const onelineOf = (git: GitRepository, commit: LoggedCommit): Line =>
  [{ text: shortHash(commit.hash), color: 'yellow' }, ...refLabels(git, commit.hash), { text: ` ${firstLine(commit.message)}` }]

// `git log --graph`: one column for each line of history being followed.
function drawGraph(commits: LoggedCommit[], describe: (commit: LoggedCommit) => Line[]): Line[] {
  const out: Line[] = []
  let columns: (string | null)[] = []
  const bars = (count: number) => '| '.repeat(count)
  for (const commit of commits) {
    let column = columns.indexOf(commit.hash)
    if (column < 0) { columns.push(commit.hash); column = columns.length - 1 }
    // Two lines of history that meet at this commit become one.
    for (let other = columns.lastIndexOf(commit.hash); other > column; other = columns.lastIndexOf(commit.hash)) {
      out.push(line(`${bars(other - 1)}|/${' |'.repeat(columns.length - other - 1)}`, 'red'))
      columns.splice(other, 1)
    }
    const [first, ...more] = describe(commit)
    out.push([{ text: `${bars(column)}* ${bars(columns.length - column - 1)}`, color: 'red' }, ...first])
    columns[column] = commit.parent
    if (commit.mergeParent) {
      out.push(line(`${bars(column)}|\\${' |'.repeat(columns.length - column - 1)}`, 'red'))
      columns.splice(column + 1, 0, commit.mergeParent)
    }
    columns = columns.filter(hash => hash !== null)
    for (const rest of more) out.push([{ text: bars(columns.length), color: 'red' }, ...rest])
  }
  return out
}

const DURATIONS: Record<string, number> = { second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5, month: 2592e6, year: 31536e6 }
function readDate(text: string): number {
  if (text === 'yesterday') return Date.now() - DURATIONS.day
  const ago = text.match(/^(\d+)[ .](second|minute|hour|day|week|month|year)s?[ .]ago$/)
  const time = ago ? Date.now() - Number(ago[1]) * DURATIONS[ago[2]] : Date.parse(text)
  return Number.isNaN(time) ? fail(`fatal: cannot read the date '${text}'. Try '1 week ago' or '2026-01-31'.`) : time
}

const STATUS_LABEL: Record<StagedChange['change'], string> = { 'new file': 'new file:   ', modified: 'modified:   ', deleted: 'deleted:    ' }

function conflictLines(conflicts: string[], advice: string): Line[] {
  return [
    ...conflicts.flatMap(path => [line(`Auto-merging ${path}`), line(`CONFLICT (content): Merge conflict in ${path}`, 'red')]),
    ...lines(advice, 'yellow'),
  ]
}

const oneOf = (args: string[], what: string) => args[0] ?? fail(`error: ${what} required`)

// ── The Git commands ──────────────────────────────────────────────────────────

type GitCommand = { help?: string; run: (git: GitRepository, args: string[]) => Line[] }

const COMMANDS: Record<string, GitCommand> = {
  init: { help: 'Create an empty repository', run: () => [line('Reinitialized existing Git repository in .git/', 'green')] },

  status: {
    help: 'Show the state of the working folder and staging area',
    run: (git, args) => {
      const status = git.status(), out: Line[] = []
      if (args.some(arg => ['-s', '--short', '--porcelain'].includes(arg))) return shortStatus(status)
      out.push(git.isDetached
        ? [{ text: 'HEAD detached at ', color: 'red' }, { text: shortHash(git.head) }]
        : [{ text: 'On branch ' }, { text: git.head, color: 'green' }])
      const remote = git.remoteBranches[`origin/${git.head}`]
      if (remote && git.tip) out.push(...aheadBehind(git, remote))
      if (!git.tip) out.push([], line('No commits yet'))
      if (git.operation) out.push(line(git.unmerged.size ? `You are in the middle of a ${git.operation.kind}. Fix the conflicts, then 'git add' each file.` : `All conflicts fixed: run "git ${git.operation.kind === 'merge' ? 'commit' : `${git.operation.kind} --continue`}".`, 'yellow'))
      const section = (title: string, hints: string[], color: ColorName, entries: string[]) => {
        if (entries.length) out.push([], line(title), ...hints.map(hint => line(`  (${hint})`, 'gray')), ...entries.map(entry => line(`\t${entry}`, color)))
      }
      section('Changes to be committed:', ['use "git restore --staged <file>..." to unstage'], 'green', status.stagedChanges.map(({ path, change }) => STATUS_LABEL[change] + path))
      section('Unmerged paths:', ['use "git add <file>..." to mark resolution'], 'red', status.unmerged.map(path => `both modified:   ${path}`))
      section('Changes not staged for commit:', ['use "git add <file>..." to update what will be committed', 'use "git restore <file>..." to discard changes in working directory'], 'red',
        [...status.modified.map(path => STATUS_LABEL.modified + path), ...status.deleted.map(path => STATUS_LABEL.deleted + path)])
      section('Untracked files:', ['use "git add <file>..." to include in what will be committed'], 'red', status.untracked)
      if (!status.staged.length && !status.unmerged.length) {
        if (status.modified.length || status.deleted.length) out.push([], line('no changes added to commit', 'gray'))
        else out.push(status.untracked.length ? [] : line('nothing to commit, working tree clean', 'green'))
      }
      return out
    },
  },

  add: {
    help: 'Stage files for the next commit (git add . stages everything)',
    run: (git, args) => {
      if (!args.length) fail("Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?")
      for (const path of args) {
        if (['.', '-A', '--all'].includes(path)) git.addAll()
        else git.add(path)
      }
      return []
    },
  },

  commit: {
    help: 'Record the staged changes (-m "message", -am, --amend)',
    run: (git, args) => {
      const { has, options } = readOptions(args.flatMap(arg => (arg === '-am' ? ['-a', '-m'] : [arg])), ['-m', '--message'])
      const message = options.get('-m') ?? options.get('--message'), amend = has('--amend')
      const merging = git.operation?.kind === 'merge'
      if (has('-a', '--all')) { const { modified, deleted } = git.status(); for (const path of [...modified, ...deleted]) git.add(path) }
      if (!message && !amend && !merging) fail('Aborting commit due to empty commit message.\nUse: git commit -m "your message here"')
      const before = git.tree(git.tip), changed = git.status().stagedChanges
      if (!amend && !merging && !changed.length && !git.unmerged.size) return COMMANDS.status.run(git, [])
      const hash = git.commit(message || (merging && !amend ? git.operation!.message : ''), { amend })
      const commit = git.getCommit(hash)!
      const root = commit.parent ? '' : '(root-commit) '
      const changes = [...new Set([...before.keys(), ...git.index.keys()])].filter(path => before.get(path) !== git.index.get(path)).length
      return [
        [{ text: `[${git.isDetached ? 'detached HEAD' : git.head} ${root}${shortHash(hash)}] `, color: 'yellow' }, { text: firstLine(commit.message) }],
        line(` ${changes} file${changes === 1 ? '' : 's'} changed`, 'gray'),
      ]
    },
  },

  log: {
    help: 'Show the history (--oneline, --graph, --all, --grep, -S, -- <file>)',
    run: (git, args) => {
      const { options, rest, paths, has } = readOptions(args, ['-n', '--grep', '-S', '--since', '--after', '--author', '--follow'])
      const file = paths[0] ?? options.get('--follow')
      if (!git.tip && !has('--all')) fail(`fatal: your current branch '${git.head}' does not have any commits yet`)
      const [range] = rest, [from, to] = range?.includes('..') ? range.split('..') : [undefined, range]
      let commits = git.reachable(has('--all')
        ? [git.tip, ...Object.values(git.branches), ...Object.values(git.remoteBranches), ...[...git.tags.values()].map(tag => tag.target)]
        : [git.resolve(to || 'HEAD')])
      if (from !== undefined) {
        const known = new Set(git.reachable([git.resolve(from || 'HEAD')]).map(commit => commit.hash))
        commits = commits.filter(commit => !known.has(commit.hash))
      }
      const grep = options.get('--grep'), author = options.get('--author'), since = options.get('--since') ?? options.get('--after')
      const search = options.get('-S') ?? [...options.keys()].find(key => /^-S./.test(key))?.slice(2)
      const count = (files: Map<string, string>) => [...files.values()].reduce((total, text) => total + text.split(search!).length - 1, 0)
      if (grep) commits = commits.filter(commit => new RegExp(grep, has('-i') ? 'i' : '').test(commit.message))
      if (author) commits = commits.filter(commit => commit.author.toLowerCase().includes(author.toLowerCase()))
      if (since) { const start = readDate(since); commits = commits.filter(commit => commit.timestamp >= start) }
      if (search) commits = commits.filter(commit => count(git.filesAt(commit.hash)) !== count(git.filesAt(commit.parent)))
      if (file) commits = commits.filter(commit => git.tree(commit.hash).get(file) !== git.tree(commit.parent).get(file))
      const limit = options.get('-n') ?? [...options.keys()].find(key => /^-\d+$/.test(key))?.slice(1)
      if (limit) commits = commits.slice(0, Number(limit))
      const describe = (commit: LoggedCommit) => (has('--oneline') ? [onelineOf(git, commit)] : commitHeader(git, commit))
      const picked = new Set(commits.map(commit => commit.hash))
      // With some commits filtered out, the graph follows only the ones that are left.
      return has('--graph')
        ? drawGraph(commits.map(commit => ({ ...commit, parent: picked.has(commit.parent ?? '') ? commit.parent : null })), describe)
        : commits.flatMap(describe)
    },
  },

  show: {
    help: 'Show a commit and what it changed',
    run: (git, args) => {
      const name = args[0] ?? 'HEAD', [revision, path] = name.split(':')
      if (path) return lines(git.filesAt(git.resolve(revision || 'HEAD')).get(path) ?? fail(`fatal: path '${path}' does not exist in '${revision}'`))
      const hash = git.resolve(name), commit = git.getCommit(hash)!, tag = git.tags.get(name)
      return [
        ...(tag?.message ? [line(`tag ${name}`, 'yellow'), line(`Date:   ${new Date(tag.timestamp).toLocaleString()}`), [], line(tag.message), []] : []),
        ...commitHeader(git, { hash, ...commit }),
        ...diffBetween(git.filesAt(commit.parent), git.filesAt(hash), []),
      ]
    },
  },

  diff: {
    help: 'Show unstaged changes (--staged: staged ones; or two commits)',
    run: (git, args) => {
      const { rest, paths, has } = readOptions(args)
      const names = rest.flatMap(name => (name.includes('..') ? name.split(/\.{2,3}/) : [name])).filter(Boolean)
      const isCommit = (name: string) => { try { git.resolve(name); return true } catch { return false } }
      const commits = names.filter(isCommit), only = [...names.filter(name => !isCommit(name)), ...paths]
      const unknown = only.find(path => !git.workingDir.has(path) && !git.index.has(path))
      if (unknown) fail(`fatal: ambiguous argument '${unknown}': unknown revision or path not in the working tree.`)
      const staged = new Map([...git.index].map(([path, hash]) => [path, git.blob(hash)]))
      const working = new Map([...git.workingDir].filter(([path]) => git.index.has(path)))
      const out = has('--staged', '--cached') ? diffBetween(git.filesAt(git.tip), staged, only)
        : commits.length === 2 ? diffBetween(git.filesAt(git.resolve(commits[0])), git.filesAt(git.resolve(commits[1])), only)
        : diffBetween(commits.length ? git.filesAt(git.resolve(commits[0])) : staged, working, only)
      return out.length ? out : [line('(no differences)', 'gray')]
    },
  },

  restore: {
    help: 'Discard changes in a file (--staged: only unstage it)',
    run: (git, args) => {
      const { rest, options, has } = readOptions(args, ['--source', '-s'])
      const status = git.status(), staged = has('--staged', '-S'), source = options.get('--source') ?? options.get('-s')
      const files = rest.flatMap(path => (path !== '.' ? [path] : staged ? status.staged : [...status.modified, ...status.deleted]))
      if (!rest.length) fail('fatal: you must specify path(s) to restore')
      for (const path of files) {
        if (staged) git.unstage(path)
        if (!staged || has('--worktree', '-W')) git.restore(path, source)
      }
      return []
    },
  },

  reset: {
    help: 'Move the branch to another commit (--soft, --mixed, --hard)',
    run: (git, args) => {
      const { rest, paths, has } = readOptions(args)
      const isFile = (name: string) => git.index.has(name) || git.tree(git.tip).has(name)
      const files = [...paths, ...rest.filter(isFile)]
      if (files.length) { files.forEach(path => git.unstage(path)); return unstagedSummary(git) }
      const mode = has('--hard') ? 'hard' : has('--soft') ? 'soft' : 'mixed'
      const hash = git.reset(mode, rest[0] ?? 'HEAD')
      if (mode === 'hard') return [line(`HEAD is now at ${shortHash(hash)} ${firstLine(git.getCommit(hash)!.message)}`)]
      return mode === 'mixed' ? unstagedSummary(git) : []
    },
  },

  revert: {
    help: 'Undo a commit by adding a new commit that reverses it',
    run: (git, args) => runApply(git, args, 'revert'),
  },
  'cherry-pick': {
    help: 'Copy one commit onto the current branch',
    run: (git, args) => runApply(git, args, 'cherry-pick'),
  },

  branch: {
    help: 'List, create, rename (-m) and delete (-d) branches',
    run: (git, args) => {
      const { rest, has } = readOptions(args)
      if (has('-d', '-D', '--delete')) {
        const name = oneOf(rest, 'branch name'), hash = git.deleteBranch(name, { force: has('-D') })
        return [line(`Deleted branch ${name}${hash ? ` (was ${shortHash(hash)})` : ''}.`)]
      }
      if (has('-m', '-M')) { git.renameBranch(oneOf(rest.slice(-1), 'branch name'), rest.length > 1 ? rest[0] : undefined); return [] }
      if (has('--show-current')) return git.isDetached ? [] : [line(git.head)]
      if (rest.length) { git.branch(rest[0], rest[1]); return [] }
      const local = Object.keys(git.branches).filter(name => git.branches[name]).sort()
      const width = Math.max(...local.map(name => name.length), 0)
      const detail = (name: string) => {
        const hash = git.branches[name]!
        return has('-v', '-vv') ? ` ${' '.repeat(width - name.length)}${shortHash(hash)} ${firstLine(git.getCommit(hash)!.message)}` : ''
      }
      return [
        ...(git.isDetached ? [line(`* (HEAD detached at ${shortHash(git.head)})`, 'green')] : []),
        ...(has('-r') ? [] : local.map(name => line(`${name === git.head ? '* ' : '  '}${name}${detail(name)}`, name === git.head ? 'green' : undefined))),
        ...(has('-a', '-r') ? Object.keys(git.remoteBranches).map(name => line(`  ${has('-a') ? 'remotes/' : ''}${name}`, 'red')) : []),
      ]
    },
  },

  switch: {
    help: 'Change branch (-c: create it first)',
    run: (git, args) => {
      const { rest, has } = readOptions(args), create = has('-c', '--create')
      const name = args[0] === '-' ? previousBranch(git) : oneOf(rest, 'branch name')
      if (!create && !has('--detach') && git.branches[name] === undefined && !git.remoteBranches[`origin/${name}`]) {
        fail(`fatal: invalid reference: ${name}${isCommitName(git, name) ? '\nhint: to look at a commit, use git switch --detach' : `\nhint: to create the branch, use git switch -c ${name}`}`)
      }
      return changeBranch(git, name, create, rest[1])
    },
  },
  checkout: {
    help: 'Change branch or visit a commit (-b: create a branch; -- <file>: discard changes)',
    run: (git, args) => {
      const { rest, paths, has } = readOptions(args)
      if (paths.length) { paths.forEach(path => git.restore(path, rest[0])); return [] }
      const name = args[0] === '-' ? previousBranch(git) : oneOf(rest, 'branch or commit')
      const isRef = has('-b') || git.branches[name] !== undefined || isCommitName(git, name) || git.remoteBranches[`origin/${name}`]
      if (!isRef && git.index.has(name)) { git.restore(name); return [line('Updated 1 path from the index')] }
      return changeBranch(git, name, has('-b'), rest[1])
    },
  },

  merge: {
    help: 'Join another branch into this one (--no-ff, --ff-only; --abort: give up on a conflict)',
    run: (git, args) => {
      const { rest, has } = readOptions(args, ['-m'])
      if (has('--abort')) { git.abortOperation('merge'); return [] }
      if (has('--continue')) { git.continueOperation('merge'); return [line('Merge finished.', 'green')] }
      return showMerge(git, oneOf(rest, 'branch name'), { fastForward: has('--no-ff') ? 'never' : has('--ff-only') ? 'only' : undefined })
    },
  },

  rebase: {
    help: 'Replay your commits on top of another branch (-i: edit the list first)',
    run: (git, args) => {
      const { rest, has } = readOptions(args)
      if (has('--abort')) { git.abortOperation('rebase'); return [line('The branch is back where it was before the rebase.')] }
      if (has('--continue')) return showRebase(git, git.continueOperation('rebase'))
      const onto = oneOf(rest, 'branch or commit')
      if (has('-i', '--interactive')) {
        if (!git.isClean) fail('error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.')
        git.plan = { onto, steps: git.rebaseSteps(onto) }
        return showPlan(git)
      }
      const replayed = git.rebaseSteps(onto).length, result = git.rebase(onto)
      if (result.status === 'up-to-date') return [line(`Current branch ${git.head} is up to date.`)]
      return showRebase(git, result, replayed)
    },
  },

  stash: {
    help: 'Set uncommitted changes aside (list, pop, apply, show, drop, clear)',
    run: (git, args) => {
      const action = args[0] && !args[0].startsWith('-') ? args[0] : 'push'
      const { options, rest, has } = readOptions(args[0] === action ? args.slice(1) : args, ['-m', '--message'])
      const position = Number((rest[0] ?? '0').replace(/^stash@\{(\d+)\}$/, '$1'))
      if (action === 'push' || action === 'save') {
        const title = git.stash({ message: options.get('-m') ?? options.get('--message') ?? (action === 'save' ? rest.join(' ') : undefined), untracked: has('-u', '--include-untracked') })
        return [line(title ? `Saved working directory and index state ${title}` : 'No local changes to save')]
      }
      if (action === 'list') return git.stashes.map((stash, i) => [{ text: `stash@{${i}}`, color: 'yellow' }, { text: `: ${stash.message}` }])
      if (action === 'pop' || action === 'apply') {
        const name = `stash@{${position}}`, conflicts = git.applyStash(position, { drop: action === 'pop' })
        if (conflicts.length) return conflictLines(conflicts, 'The stash entry is kept in case you need it again.')
        return [...COMMANDS.status.run(git, []), ...(action === 'pop' ? [line(`Dropped ${name}`, 'gray')] : [])]
      }
      if (action === 'show') {
        const stash = git.stashes[position] ?? fail(`error: stash@{${position}} is not a valid reference`)
        return diffBetween(stash.base, stash.files, [])
      }
      if (action === 'drop') { git.dropStash(position); return [line(`Dropped stash@{${position}}`)] }
      if (action === 'clear') { git.stashes = []; return [] }
      return fail(`error: unknown stash command: ${action}`)
    },
  },

  tag: {
    help: 'Name a commit, such as a release (-a -m: with a message; -d: delete)',
    run: (git, args) => {
      const { options, rest, has } = readOptions(args, ['-m', '-a'])
      const message = options.get('-m'), names = options.get('-a') ? [options.get('-a')!, ...rest] : rest
      if (has('-d')) { const name = oneOf(rest, 'tag name'); return [line(git.tags.delete(name) ? `Deleted tag '${name}'` : `error: tag '${name}' not found.`)] }
      if (!names.length || has('-l')) return [...git.tags.keys()].sort().map(name => line(name))
      if (has('-a') && !message) fail('fatal: no tag message?\nUse: git tag -a v1.0.0 -m "your message"')
      git.tag(names[0], { message, target: names[1] })
      return []
    },
  },

  reflog: {
    help: 'List every commit HEAD has been on, to find lost work',
    run: git => git.reflog.map(({ hash, note }, i) => [{ text: shortHash(hash), color: 'yellow' }, { text: ` HEAD@{${i}}: ${note}` }]),
  },

  bisect: {
    help: 'Find the commit that broke something (start, good, bad, reset)',
    run: (git, args) => {
      const [action, name] = args
      if (action === 'start') {
        git.startBisect()
        return lines("status: waiting for both good and bad commits\n(mark this commit with 'git bisect bad', and an older one that worked with 'git bisect good <hash>')", 'gray')
      }
      if (action === 'reset') { git.endBisect(); return [line(`Back on ${git.head}`)] }
      if (action !== 'good' && action !== 'bad') fail('usage: git bisect start | bad [<commit>] | good [<commit>] | reset')
      const { found, left } = git.markBisect(action as 'good' | 'bad', name)
      if (found) return [line(`${found} is the first bad commit`, 'green'), ...commitHeader(git, { hash: found, ...git.getCommit(found)! }), line("Run 'git bisect reset' to go back to your branch.", 'gray')]
      if (left === undefined) return [line(`status: waiting for a ${action === 'bad' ? 'good' : 'bad'} commit`, 'gray')]
      return [line(`Bisecting: ${left} revision${left === 1 ? '' : 's'} left to test after this`), line(`[${git.tip}] ${firstLine(git.getCommit(git.tip)!.message)}`), line("Look at the files, then say 'git bisect good' or 'git bisect bad'.", 'gray')]
    },
  },

  blame: {
    help: 'Show which commit last changed each line of a file',
    run: (git, args) => {
      const file = oneOf(args.filter(arg => !arg.startsWith('-')), 'file')
      if (!git.tree(git.tip).has(file)) fail(`fatal: no such path '${file}' in HEAD`)
      let owners: { text: string; commit: LoggedCommit | null }[] = [], text = ''
      const versions: [LoggedCommit | null, string][] = git.getHistory().reverse().map(commit => [commit, git.filesAt(commit.hash).get(file) ?? ''])
      for (const [commit, next] of [...versions, [null, git.readFile(file)] as [null, string]]) {
        let at = 0
        owners = diffLines(text, next).flatMap(change => (change.kind === 'added' ? [{ text: change.text, commit }] : change.kind === 'same' ? [owners[at++]] : (at++, [])))
        text = next
      }
      return owners.map(({ text: content, commit }, i) => [
        { text: commit ? shortHash(commit.hash) : '0000000', color: 'yellow' },
        { text: ` (${commit ? authorName(commit) : 'Not Committed Yet'} ${new Date(commit?.timestamp ?? Date.now()).toISOString().slice(0, 10)} ${i + 1}) `, color: 'gray' },
        { text: content },
      ])
    },
  },

  rm: {
    help: 'Delete a file and stage the deletion (--cached: keep the file)',
    run: (git, args) => {
      const { rest, has } = readOptions(args)
      oneOf(rest, 'file')
      return rest.map(path => { git.remove(path, { cached: has('--cached') }); return line(`rm '${path}'`) })
    },
  },
  mv: {
    help: 'Rename a file and stage the rename',
    run: (git, args) => {
      if (!git.index.has(args[0]) || !args[1]) fail('usage: git mv <source> <destination> (the source must be tracked)')
      git.renameFile(args[0], args[1]); git.remove(args[0], { cached: true }); git.add(args[1])
      return []
    },
  },
  clean: {
    help: 'Delete untracked files (-n: only list them; -f: delete)',
    run: (git, args) => {
      const flags = args.join(''), { untracked } = git.status()
      if (flags.includes('n')) return untracked.map(path => line(`Would remove ${path}`))
      if (!flags.includes('f')) fail('fatal: clean.requireForce is true and -f not given: refusing to clean')
      return untracked.map(path => { git.deleteFile(path); return line(`Removing ${path}`) })
    },
  },

  config: {
    help: 'Read and change settings (--list; user.name "You"; alias.st status)',
    run: (git, args) => {
      const { rest, has } = readOptions(args), [key, value] = rest
      if (has('--list', '-l')) return [...git.config].map(([name, setting]) => line(`${name}=${setting}`))
      if (has('--unset')) { git.config.delete(oneOf(rest, 'setting').toLowerCase()); return [] }
      const name = oneOf(rest, 'setting (such as user.name)').toLowerCase()
      if (!name.includes('.')) fail(`error: key does not contain a section: ${key}`)
      if (value === undefined) return git.config.has(name) ? [line(git.config.get(name)!)] : []
      git.config.set(name, value)
      return []
    },
  },

  remote: { help: 'Show where you push to and fetch from', run: (_git, args) => (args[0] === '-v'
    ? ['fetch', 'push'].map(use => line(`origin\thttps://github.com/you/dungeon-explorer.git (${use})`))
    : args.length ? fail('This practice repository has one remote, origin, which cannot be changed.') : [line('origin')]) },
  fetch: {
    help: 'Download new commits without changing your files',
    run: git => {
      const updates = git.fetch()
      return updates.length ? [line('From https://github.com/you/dungeon-explorer'), ...updates.map(({ name, from, to }) => line(from ? `   ${shortHash(from)}..${shortHash(to)}  ${name} -> origin/${name}` : ` * [new branch]      ${name} -> origin/${name}`))] : []
    },
  },
  pull: {
    help: 'Fetch, then merge into your branch',
    run: (git, args) => {
      const fetched = COMMANDS.fetch.run(git, []), remote = `origin/${git.head}`
      if (!git.remoteBranches[remote]) return [...fetched, line('There is nothing on the server for this branch yet.', 'gray')]
      return [...fetched, ...(args.includes('--rebase') ? COMMANDS.rebase.run(git, [remote]) : showMerge(git, remote))]
    },
  },
  push: {
    help: 'Upload your commits (-u origin <branch> the first time)',
    run: (git, args) => {
      const { rest, has } = readOptions(args), name = rest[1] ?? git.head
      if (has('--tags') || git.tags.has(name)) return [...(has('--tags') ? git.tags.keys() : [name])].map(tag => line(` * [new tag]         ${tag} -> ${tag}`))
      if (git.isDetached && !rest[1]) fail('fatal: You are not currently on a branch.')
      const setUpstream = has('-u', '--set-upstream'), { from, to } = git.push(name, { setUpstream: setUpstream || Boolean(rest[1]), force: has('-f', '--force', '--force-with-lease') })
      if (from === to) return [line('Everything up-to-date')]
      return [
        line('To https://github.com/you/dungeon-explorer.git'),
        line(from ? `   ${shortHash(from)}..${shortHash(to)}  ${name} -> ${name}` : ` * [new branch]      ${name} -> ${name}`),
        ...(setUpstream ? [line(`branch '${name}' set up to track 'origin/${name}'.`)] : []),
      ]
    },
  },

  'cat-file': {
    help: 'Look inside an object (-p: its content; -t: its type)',
    run: (git, args) => {
      const { rest, has } = readOptions(args), hash = objectNamed(git, oneOf(rest, 'object')), object = git.objects.get(hash)!
      if (has('-t')) return [line(object.type)]
      if (object.type === 'tree') return treeListing(object.data)
      if (object.type !== 'commit') return lines(object.data as string)
      const { tree, parent, mergeParent, author, timestamp, message } = object.data, time = Math.floor(timestamp / 1000)
      return [line(`tree ${tree}`), ...[parent, mergeParent].filter(Boolean).map(id => line(`parent ${id}`)), line(`author ${author} ${time}`), line(`committer ${author} ${time}`), [], ...lines(message)]
    },
  },
  'ls-tree': { help: 'List the files in a commit', run: (git, args) => treeListing(git.objects.get(git.getCommit(git.resolve(args[0] ?? 'HEAD'))!.tree)!.data as string) },
  'ls-files': { help: 'List the tracked files', run: git => [...git.index.keys()].sort().map(path => line(path)) },
  'rev-parse': { help: 'Show the full hash a name stands for', run: (git, args) => [line(args.includes('--abbrev-ref') ? (git.isDetached ? 'HEAD' : git.head) : args[0] === '--short' ? shortHash(git.resolve(args[1] ?? 'HEAD')) : git.resolve(oneOf(args, 'name')))] },
  'hash-object': { help: 'Show the hash Git would give a file', run: (git, args) => [line(git.hashFile(readable(git, 'hash-object', args.find(arg => !arg.startsWith('-')))))] },

  help: { run: () => HELP },
}

function shortStatus(status: ReturnType<GitRepository['status']>): Line[] {
  const codes = new Map<string, [string, string]>()
  const set = (path: string, at: 0 | 1, code: string) => { const pair = codes.get(path) ?? [' ', ' ']; pair[at] = code; codes.set(path, pair) }
  for (const { path, change } of status.stagedChanges) set(path, 0, change === 'new file' ? 'A' : change === 'modified' ? 'M' : 'D')
  for (const path of status.modified) set(path, 1, 'M')
  for (const path of status.deleted) set(path, 1, 'D')
  for (const path of status.unmerged) codes.set(path, ['U', 'U'])
  const tracked = [...codes].sort(([a], [b]) => (a < b ? -1 : 1))
  return [...tracked, ...status.untracked.sort().map(path => [path, ['?', '?']] as [string, [string, string]])]
    .map(([path, [staged, working]]) => [{ text: staged, color: staged === '?' ? 'red' : 'green' }, { text: working, color: 'red' }, { text: ` ${path}` }])
}

function aheadBehind(git: GitRepository, remote: string): Line[] {
  const mine = new Set(git.getHistory().map(commit => commit.hash)), theirs = new Set(git.reachable([remote]).map(commit => commit.hash))
  const ahead = [...mine].filter(hash => !theirs.has(hash)).length, behind = [...theirs].filter(hash => !mine.has(hash)).length
  const name = `'origin/${git.head}'`, commits = (count: number) => `${count} commit${count === 1 ? '' : 's'}`
  if (ahead && behind) return lines(`Your branch and ${name} have diverged,\nand have ${ahead} and ${behind} different commits each, respectively.`)
  return [line(ahead ? `Your branch is ahead of ${name} by ${commits(ahead)}.` : behind ? `Your branch is behind ${name} by ${commits(behind)}, and can be fast-forwarded.` : `Your branch is up to date with ${name}.`)]
}

function unstagedSummary(git: GitRepository): Line[] {
  const { modified, deleted } = git.status()
  if (!modified.length && !deleted.length) return []
  return [line('Unstaged changes after reset:'), ...modified.map(path => line(`M\t${path}`)), ...deleted.map(path => line(`D\t${path}`))]
}

function runApply(git: GitRepository, args: string[], kind: 'revert' | 'cherry-pick'): Line[] {
  const { rest, has } = readOptions(args)
  if (has('--abort')) { git.abortOperation(kind); return [] }
  if (has('--continue')) git.continueOperation(kind)
  else {
    const { hash, conflicts } = git.applyCommit(oneOf(rest, 'commit'), kind)
    if (conflicts.length) return [line(`error: could not ${kind === 'revert' ? 'revert' : 'apply'} ${shortHash(hash)}`, 'red'), ...conflictLines(conflicts, `Edit the file, 'git add' it, then run 'git ${kind} --continue'.\nOr give up with 'git ${kind} --abort'.`)]
  }
  return [[{ text: `[${git.isDetached ? 'detached HEAD' : git.head} ${shortHash(git.tip!)}] `, color: 'yellow' }, { text: firstLine(git.getCommit(git.tip)!.message) }]]
}

const isCommitName = (git: GitRepository, name: string) => { try { git.resolve(name); return true } catch { return false } }

function previousBranch(git: GitRepository): string {
  return git.reflog.find(entry => entry.note.startsWith('checkout: moving from'))?.note.match(/from (\S+) to/)?.[1] ?? fail('fatal: there is no previous branch')
}

function changeBranch(git: GitRepository, name: string, create: boolean, from?: string): Line[] {
  if (create) { git.switchToNew(name, from); return [line(`Switched to a new branch '${name}'`)] }
  if (name === git.head) return [line(`Already on '${name}'`)]
  if (git.branches[name] === undefined && git.remoteBranches[`origin/${name}`]) {
    git.switchToNew(name, `origin/${name}`); git.upstream.add(name)
    return [line(`branch '${name}' set up to track 'origin/${name}'.`), line(`Switched to a new branch '${name}'`)]
  }
  git.checkout(name)
  if (!git.isDetached) return [line(`Switched to branch '${name}'`)]
  return [line(`Note: switching to '${name}'.`), [], line("You are in 'detached HEAD' state: you are looking at an old commit, not at a branch. Go back with 'git switch main', or start a branch here with 'git switch -c <name>'.", 'gray'), [], line(`HEAD is now at ${shortHash(git.tip!)} ${firstLine(git.getCommit(git.tip)!.message)}`)]
}

function showMerge(git: GitRepository, name: string, options?: MergeOptions): Line[] {
  const { status, hash, from, conflicts } = git.merge(name, options)
  if (status === 'already-up-to-date') return [line('Already up to date.')]
  if (status === 'fast-forward') return [line(`Updating ${from ? shortHash(from) : '0000000'}..${shortHash(hash)}`), line('Fast-forward')]
  if (status === 'merged') return [line("Merge made by the 'ort' strategy.")]
  return conflictLines(conflicts, "Automatic merge failed; fix conflicts and then commit the result.\nEdit the file, 'git add' it, then 'git commit'. Or give up with 'git merge --abort'.")
}

function showRebase(git: GitRepository, { status, conflicts }: { status: string; conflicts: string[] }, replayed?: number): Line[] {
  if (status === 'conflict') return conflictLines(conflicts, "Edit the file, 'git add' it, then run 'git rebase --continue'.\nOr give up with 'git rebase --abort'.")
  return [line(`Successfully rebased and updated ${git.isDetached ? 'detached HEAD' : `refs/heads/${git.head}`}.`, 'green'), ...(replayed ? [line(`(${replayed} commit${replayed === 1 ? '' : 's'} replayed)`, 'gray')] : [])]
}

function objectNamed(git: GitRepository, name: string): string {
  if (/^[0-9a-f]{4,40}$/.test(name)) { const found = [...git.objects.keys()].find(hash => hash.startsWith(name)); if (found) return found }
  const treeOf = name.match(/^(.+)\^\{tree\}$/)
  if (treeOf) return git.getCommit(git.resolve(treeOf[1]))!.tree
  const [revision, path] = name.split(':')
  if (path) return git.tree(git.resolve(revision || 'HEAD')).get(path) ?? fail(`fatal: path '${path}' does not exist in '${revision}'`)
  return isCommitName(git, name) ? git.resolve(name) : fail(`fatal: Not a valid object name ${name}`)
}
const treeListing = (data: string): Line[] => (data ? data.split('\n').map(entry => { const at = entry.lastIndexOf(':'); return line(`100644 blob ${entry.slice(at + 1)}\t${entry.slice(0, at)}`) }) : [])

// ── The list `git rebase -i` opens ────────────────────────────────────────────
// Real Git opens the list in a text editor. The terminal has none, so short commands edit it.

const ACTIONS: Record<string, RebaseStep['action']> = { pick: 'pick', p: 'pick', reword: 'reword', r: 'reword', squash: 'squash', s: 'squash', fixup: 'fixup', f: 'fixup', drop: 'drop', d: 'drop' }

function showPlan(git: GitRepository): Line[] {
  return [
    ...git.plan!.steps.map((step, i): Line => [{ text: `${i + 1}  `, color: 'gray' }, { text: step.action.padEnd(7), color: step.action === 'pick' ? 'green' : 'yellow' }, { text: `${shortHash(step.hash)} ${firstLine(step.newMessage ?? step.message)}` }]),
    [],
    ...lines([
      'Oldest first. Real Git opens this list in your editor; here you change it with:',
      '  squash 2              join commit 2 with the one above (fixup 2: and drop its message)',
      '  reword 1 "message"    give commit 1 (or the one you squash into it) a new message',
      '  drop 3                leave commit 3 out',
      '  move 3 1              move commit 3 to place 1',
      '  done                  save and run the list      cancel   change nothing',
    ].join('\n'), 'gray'),
  ]
}

function editPlan(git: GitRepository, [action, ...args]: string[]): Line[] {
  const { steps, onto } = git.plan!
  if (action === 'cancel' || action === ':q!') { git.plan = null; return [line('Nothing was changed.')] }
  if (action === 'done' || action === ':wq') {
    git.plan = null
    // A message given to a commit that others are squashed into belongs to the joined commit.
    const toRun = steps.filter(step => step.action !== 'drop').map((step, i, kept) => {
      let first = i
      while (first > 0 && (kept[first].action === 'squash' || kept[first].action === 'fixup')) first--
      return { ...step, newMessage: step.newMessage ?? kept[first].newMessage }
    })
    return showRebase(git, git.rebase(onto, toRun))
  }
  const at = (text: string | undefined) => (steps[Number(text) - 1] ? Number(text) - 1 : fail(`There is no commit ${text ?? ''} in the list. Use a number from 1 to ${steps.length}.`))
  if (action === 'move') { const from = at(args[0]), to = at(args[1]); steps.splice(to, 0, ...steps.splice(from, 1)); return showPlan(git) }
  if (!ACTIONS[action]) fail("You are editing the rebase list. Use squash, fixup, reword, drop, pick or move with a number, then 'done' or 'cancel'.")
  const step = steps[at(args[0])]
  step.action = ACTIONS[action]
  if (step.action === 'reword') step.newMessage = args[1] ?? fail('Use: reword 1 "the new message"')
  return showPlan(git)
}

// ── Running a line ────────────────────────────────────────────────────────────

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
      break
    }
  }
  return { lines: out }
}
