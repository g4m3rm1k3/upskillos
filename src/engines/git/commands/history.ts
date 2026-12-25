// Commands that read the history, name a commit, or repeat or reverse one.
import type { Line } from '../../terminalText'
import { firstLine, shortHash, type Commit, type GitRepository, type LoggedCommit } from '../repository'
import { diffLines } from '../textDiff'
import { fail, line, lines, oneOf, readOptions, type GitCommand } from './shared'
import { commitHeader, conflictLines, diffBetween, drawGraph, onelineOf } from './show'

const authorName = (commit: Commit) => commit.author.replace(/ <.*/, '')

const DURATIONS: Record<string, number> = { second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5, month: 2592e6, year: 31536e6 }
function readDate(text: string): number {
  if (text === 'yesterday') return Date.now() - DURATIONS.day
  const ago = text.match(/^(\d+)[ .](second|minute|hour|day|week|month|year)s?[ .]ago$/)
  const time = ago ? Date.now() - Number(ago[1]) * DURATIONS[ago[2]] : Date.parse(text)
  return Number.isNaN(time) ? fail(`fatal: cannot read the date '${text}'. Try '1 week ago' or '2026-01-31'.`) : time
}

// `A..B`: the commits on B that aren't on A, oldest first, as cherry-pick reads a range.
function expandRange(git: GitRepository, arg: string): string[] {
  const at = arg.indexOf('..')
  if (at < 0) return [git.resolve(arg)]
  const known = new Set(git.reachable([git.resolve(arg.slice(0, at) || 'HEAD')]).map(c => c.hash))
  return git.reachable([git.resolve(arg.slice(at + 2) || 'HEAD')]).filter(c => !known.has(c.hash)).reverse().map(c => c.hash)
}

function runApply(git: GitRepository, args: string[], kind: 'revert' | 'cherry-pick'): Line[] {
  const { rest, has } = readOptions(args)
  if (has('--abort')) { git.pickQueue = []; git.abortOperation(kind); return [] }
  const done: Line[] = []
  const report = () => done.push([{ text: `[${git.isDetached ? 'detached HEAD' : git.head} ${shortHash(git.tip!)}] `, color: 'yellow' }, { text: firstLine(git.getCommit(git.tip)!.message) }])
  if (has('--continue')) { git.continueOperation(kind); report() }
  else {
    if (!rest.length) fail(`fatal: ${kind} needs a commit`)
    git.pickQueue = kind === 'cherry-pick' ? rest.flatMap(arg => expandRange(git, arg)) : [git.resolve(oneOf(rest, 'commit'))]
    if (!git.pickQueue.length) fail('error: empty commit set passed')
    git.pickOrigin = has('-x')
  }
  // Several commits apply one after another; a conflict stops the run until --continue.
  while (git.pickQueue.length) {
    const next = git.pickQueue.shift()!
    const { hash, conflicts } = git.applyCommit(next, kind, { recordOrigin: git.pickOrigin })
    if (conflicts.length) return [...done, line(`error: could not ${kind === 'revert' ? 'revert' : 'apply'} ${shortHash(hash)}`, 'red'), ...conflictLines(conflicts, `Edit the file, 'git add' it, then run 'git ${kind} --continue'.\nOr give up with 'git ${kind} --abort'.`)]
    report()
  }
  return done
}

export const HISTORY: Record<string, GitCommand> = {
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
  blame: {
    help: 'Show which commit last changed each line of a file',
    run: (git, args) => {
      const { options, rest } = readOptions(args, ['-L'])
      const file = oneOf(rest, 'file')
      // -L 10,20: only those lines (numbered from 1, both included).
      const range = options.get('-L')?.match(/^(\d+),(\d+)$/)
      if (options.has('-L') && !range) fail(`fatal: -L needs a range such as 10,20`)
      if (!git.tree(git.tip).has(file)) fail(`fatal: no such path '${file}' in HEAD`)
      let owners: { text: string; commit: LoggedCommit | null }[] = [], text = ''
      const versions: [LoggedCommit | null, string][] = git.getHistory().reverse().map(commit => [commit, git.filesAt(commit.hash).get(file) ?? ''])
      for (const [commit, next] of [...versions, [null, git.readFile(file)] as [null, string]]) {
        let at = 0
        owners = diffLines(text, next).flatMap(change => (change.kind === 'added' ? [{ text: change.text, commit }] : change.kind === 'same' ? [owners[at++]] : (at++, [])))
        text = next
      }
      const [from, to] = range ? [Number(range[1]), Number(range[2])] : [1, owners.length]
      if (range && (from < 1 || to > owners.length || from > to)) fail(`fatal: file ${file} has only ${owners.length} lines`)
      return owners.map(({ text: content, commit }, i): Line => [
        { text: commit ? shortHash(commit.hash) : '0000000', color: 'yellow' },
        { text: ` (${commit ? authorName(commit) : 'Not Committed Yet'} ${new Date(commit?.timestamp ?? Date.now()).toISOString().slice(0, 10)} ${i + 1}) `, color: 'gray' },
        { text: content },
      ]).slice(from - 1, to)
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
      if (action === 'run') fail("This terminal can't run test scripts, so 'git bisect run' isn't available here. Mark each commit with good, bad or skip.")
      if (action !== 'good' && action !== 'bad' && action !== 'skip') fail('usage: git bisect start | bad [<commit>] | good [<commit>] | skip | reset')
      const { found, left, candidates } = git.markBisect(action as 'good' | 'bad' | 'skip', name)
      if (candidates) return [line("There are only 'skip'ped commits left to test.\nThe first bad commit could be any of:"), ...candidates.map(h => line(h)), line('We cannot bisect more!', 'gray')]
      if (found) return [line(`${found} is the first bad commit`, 'green'), ...commitHeader(git, { hash: found, ...git.getCommit(found)! }), line("Run 'git bisect reset' to go back to your branch.", 'gray')]
      if (left === undefined) return [line(`status: waiting for a ${action === 'bad' ? 'good' : 'bad'} commit`, 'gray')]
      return [line(`Bisecting: ${left} revision${left === 1 ? '' : 's'} left to test after this`), line(`[${git.tip}] ${firstLine(git.getCommit(git.tip)!.message)}`), line("Look at the files, then say 'git bisect good' or 'git bisect bad' ('git bisect skip' if this commit can't be tested).", 'gray')]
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
  revert: {
    help: 'Undo a commit by adding a new commit that reverses it',
    run: (git, args) => runApply(git, args, 'revert'),
  },
  'cherry-pick': {
    help: 'Copy one commit onto the current branch',
    run: (git, args) => runApply(git, args, 'cherry-pick'),
  },
}
