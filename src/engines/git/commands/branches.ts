// Commands for branches: making them, moving between them, and joining them.
import type { Line } from '../../terminalText'
import { firstLine, shortHash, type GitRepository, type MergeOptions } from '../repository'
import { showPlan } from './rebasePlan'
import { fail, isCommitName, line, oneOf, readOptions, type GitCommand } from './shared'
import { conflictLines, showRebase } from './show'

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

export function showMerge(git: GitRepository, name: string, options?: MergeOptions): Line[] {
  const { status, hash, from, conflicts } = git.merge(name, options)
  if (status === 'already-up-to-date') return [line('Already up to date.')]
  if (status === 'fast-forward') return [line(`Updating ${from ? shortHash(from) : '0000000'}..${shortHash(hash)}`), line('Fast-forward')]
  if (status === 'merged') return [line("Merge made by the 'ort' strategy.")]
  return conflictLines(conflicts, "Automatic merge failed; fix conflicts and then commit the result.\nEdit the file, 'git add' it, then 'git commit'. Or give up with 'git merge --abort'.")
}

export const BRANCHES: Record<string, GitCommand> = {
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
}
