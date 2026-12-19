// Commands for work that is not committed yet, and for committing it.
import type { ColorName, Line } from '../../terminalText'
import { firstLine, shortHash, type GitRepository, type StagedChange } from '../repository'
import { fail, isCommitName, line, lines, oneOf, readOptions, type GitCommand } from './shared'
import { conflictLines, diffBetween } from './show'

const STATUS_LABEL: Record<StagedChange['change'], string> = { 'new file': 'new file:   ', modified: 'modified:   ', deleted: 'deleted:    ' }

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

export const CHANGES: Record<string, GitCommand> = {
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
      if (!amend && !merging && !changed.length && !git.unmerged.size) return CHANGES.status.run(git, [])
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
  diff: {
    help: 'Show unstaged changes (--staged: staged ones; or two commits)',
    run: (git, args) => {
      const { rest, paths, has } = readOptions(args)
      const names = rest.flatMap(name => (name.includes('..') ? name.split(/\.{2,3}/) : [name])).filter(Boolean)
      const isCommit = (name: string) => isCommitName(git, name)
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
        return [...CHANGES.status.run(git, []), ...(action === 'pop' ? [line(`Dropped ${name}`, 'gray')] : [])]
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
}
