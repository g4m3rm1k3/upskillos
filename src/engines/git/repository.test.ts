import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runCommandLine } from './commands'
import { splitWords } from './commands/words'
import { GitRepository } from './repository'

// Each scenario runs twice: in the practice repository and in real Git, in a temporary folder.
// After it, both must have the same files, the same status, the same branch and the same history.
type Step = string | { write: string; text: string } | { remove: string }
const write = (path: string, ...lines: string[]): Step => ({ write: path, text: lines.join('\n') })
const START: Step[] = [write('a.txt', 'one', 'two', 'three', 'four', 'five'), write('b.txt', 'bee'), 'git add .', 'git commit -m "start"']
const change = (path: string, ...lines: string[]): Step[] => [write(path, ...lines), 'git add .', `git commit -m "change ${path}: ${lines[0]}"`]

const SCENARIOS: Record<string, Step[]> = {
  'a commit of one file keeps the others': [...START, write('a.txt', 'new'), 'git add a.txt', 'git commit -m "only a"', write('c.txt', 'sea')],
  'staged and unstaged edits of the same file': [...START, write('a.txt', 'staged'), 'git add a.txt', write('a.txt', 'later')],
  'deleting a file and committing it': [...START, { remove: 'b.txt' }, 'git add .', 'git commit -m "remove b"'],
  'restore takes the staged version': [...START, write('a.txt', 'staged'), 'git add a.txt', write('a.txt', 'later'), 'git restore a.txt'],
  'restore --staged keeps the edit': [...START, write('a.txt', 'edit'), write('n.txt', 'new'), 'git add .', 'git restore --staged a.txt n.txt'],
  'reset --soft keeps changes staged': [...START, ...change('a.txt', 'x'), 'git reset --soft HEAD~1'],
  'reset keeps changes as edits': [...START, write('n.txt', 'new'), ...change('a.txt', 'x'), 'git reset HEAD~1'],
  'reset --hard drops commits and edits, not untracked files': [...START, ...change('a.txt', 'x'), write('b.txt', 'edit'), write('u.txt', 'mine'), 'git reset --hard HEAD~1'],
  'revert an older commit': [...START, ...change('a.txt', 'x'), ...change('b.txt', 'y'), 'git revert --no-edit HEAD~1'],
  'revert that conflicts': [...START, ...change('b.txt', 'x'), ...change('b.txt', 'y'), 'git revert --no-edit HEAD~1'],
  'amend': [...START, ...change('a.txt', 'x'), write('b.txt', 'also'), 'git add .', 'git commit --amend -m "both"'],
  'switching keeps edits to files that are the same': [...START, 'git switch -c side', ...change('a.txt', 'x'), write('b.txt', 'edit'), 'git switch main'],
  'switching refuses to overwrite an edit': [...START, 'git switch -c side', ...change('a.txt', 'x'), write('a.txt', 'edit'), 'git switch main'],
  'switching refuses to overwrite an untracked file': [...START, 'git switch -c side', ...change('n.txt', 'x'), 'git switch main', write('n.txt', 'mine'), 'git switch side'],
  'fast-forward': [...START, 'git switch -c side', ...change('a.txt', 'x'), 'git switch main', 'git merge side'],
  'merge of different files': [...START, 'git switch -c side', ...change('a.txt', 'x'), 'git switch main', ...change('b.txt', 'y'), 'git merge --no-edit side'],
  'merge of different lines of one file': [...START, 'git switch -c side', ...change('a.txt', 'ONE', 'two', 'three', 'four', 'five'), 'git switch main', ...change('a.txt', 'one', 'two', 'three', 'four', 'FIVE'), 'git merge --no-edit side'],
  'merge that conflicts': [...START, 'git switch -c side', ...change('a.txt', 'one', 'two', 'side', 'four', 'five'), 'git switch main', ...change('a.txt', 'one', 'two', 'main', 'four', 'five'), 'git merge side'],
  'merge, fix, commit': [...START, 'git switch -c side', ...change('b.txt', 'side'), 'git switch main', ...change('b.txt', 'main'), 'git merge side', write('b.txt', 'both'), 'git add b.txt', 'git commit -m "merged"'],
  'merge --abort': [...START, 'git switch -c side', ...change('b.txt', 'side'), 'git switch main', ...change('b.txt', 'main'), write('u.txt', 'mine'), 'git merge side', 'git merge --abort'],
  'merge deletes what the other branch deleted': [...START, 'git switch -c side', 'git rm b.txt', 'git commit -m "gone"', 'git switch main', ...change('a.txt', 'y'), 'git merge --no-edit side'],
  'merging an old branch does nothing': [...START, 'git branch old', ...change('a.txt', 'x'), 'git merge old'],
  'cherry-pick': [...START, 'git switch -c side', ...change('a.txt', 'x'), ...change('b.txt', 'y'), 'git switch main', 'git cherry-pick side'],
  'rebase': [...START, 'git switch -c side', ...change('a.txt', 'x'), ...change('n.txt', 'n'), 'git switch main', ...change('b.txt', 'y'), 'git switch side', 'git rebase main'],
  'rebase that conflicts, then --continue': [...START, 'git switch -c side', ...change('b.txt', 'side'), ...change('a.txt', 'x'), 'git switch main', ...change('b.txt', 'main'), 'git switch side', 'git rebase main', write('b.txt', 'both'), 'git add b.txt', 'git rebase --continue'],
  'rebase --abort': [...START, 'git switch -c side', ...change('b.txt', 'side'), 'git switch main', ...change('b.txt', 'main'), 'git switch side', 'git rebase main', 'git rebase --abort'],
  'stash keeps untracked files in place': [...START, write('a.txt', 'edit'), write('u.txt', 'mine'), 'git stash'],
  'stash -u and pop': [...START, write('a.txt', 'edit'), write('u.txt', 'mine'), 'git stash -u', ...change('b.txt', 'y'), 'git stash pop'],
  'stash pop that conflicts': [...START, write('b.txt', 'stashed'), 'git stash', ...change('b.txt', 'committed'), 'git stash pop'],
  'stash of a new staged file': [...START, write('n.txt', 'new'), 'git add n.txt', 'git stash', 'git stash pop'],
  'rm --cached': [...START, 'git rm --cached b.txt'],
  'ignored files': [...START, write('.gitignore', '*.log', 'build/', '!keep.log'), write('x.log', '1'), write('keep.log', '2'), write('y.txt', '3')],
  'a detached commit, then a branch': [...START, ...change('a.txt', 'x'), 'git checkout HEAD~1', 'git switch -c rescue', ...change('b.txt', 'r')],
  'branch -d refuses unmerged work': [...START, 'git switch -c side', ...change('a.txt', 'x'), 'git switch main', 'git branch -d side'],
  'cherry-pick of a range leaves out its first commit': [...START, 'git switch -c side', ...change('a.txt', 'x'), ...change('n.txt', 'n'), ...change('b.txt', 'y'), 'git switch main', 'git cherry-pick side~2..side'],
  'reset --hard ORIG_HEAD undoes a reset': [...START, ...change('a.txt', 'x'), ...change('b.txt', 'y'), 'git reset --hard HEAD~2', 'git reset --hard ORIG_HEAD'],
  'reset --hard ORIG_HEAD undoes a rebase': [...START, 'git switch -c side', ...change('n.txt', 'n'), 'git switch main', ...change('b.txt', 'y'), 'git switch side', 'git rebase main', 'git reset --hard ORIG_HEAD'],
}

const hasGit = spawnSync('git', ['--version']).status === 0
// Hashes differ, because times do; so does the note Git adds about a commit's name.
const withoutHashes = (text: string) => text.replace(/\b[0-9a-f]{7,40}\b/g, '<hash>')

function inRealGit(steps: Step[]) {
  const folder = mkdtempSync(join(tmpdir(), 'git-scenario-'))
  const env = { ...process.env, GIT_CONFIG_GLOBAL: join(folder, 'no-config'), GIT_CONFIG_NOSYSTEM: '1', GIT_EDITOR: 'true', GIT_CEILING_DIRECTORIES: tmpdir() }
  const work = join(folder, 'work')
  const git = (...args: string[]) => execFileSync('git', args, { cwd: work, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  try {
    mkdirSync(work)
    git('init', '-q', '-b', 'main')
    for (const [key, value] of [['user.name', 'User'], ['user.email', 'u@example.com'], ['core.autocrlf', 'false']]) git('config', key, value)
    for (const step of steps) {
      if (typeof step !== 'string') {
        if ('write' in step) writeFileSync(join(work, step.write), `${step.text}\n`)
        else rmSync(join(work, step.remove))
      } else {
        try { git(...splitWords(step).slice(1).map(word => word.text)) } catch { /* refusals and conflicts are part of a scenario */ }
      }
    }
    return {
      files: Object.fromEntries(readdirSync(work).filter(name => name !== '.git').sort().map(name => [name, withoutHashes(readFileSync(join(work, name), 'utf8').replace(/\n$/, ''))])),
      status: git('status', '--porcelain').split('\n').filter(Boolean).sort(),
      branches: git('branch', '--format=%(refname:short)').split('\n').filter(name => name && !name.startsWith('(')).sort(),
      history: git('log', '--format=%s').trim().split('\n'),
    }
  } finally {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
}

function inPractice(steps: Step[]) {
  const git = new GitRepository()
  for (const step of steps) {
    if (typeof step === 'string') runCommandLine(git, step)
    else if ('write' in step) git.writeFile(step.write, step.text)
    else git.deleteFile(step.remove)
  }
  return {
    files: Object.fromEntries([...git.workingDir].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, text]) => [name, withoutHashes(text)])),
    status: print(git, 'git status --porcelain').filter(Boolean).sort(),
    branches: Object.keys(git.branches).sort(),
    history: git.getHistory().map(commit => commit.message.split('\n')[0]),
  }
}

function print(git: GitRepository, command: string): string[] {
  const result = runCommandLine(git, command)
  return result.clear ? [] : result.lines.map(parts => parts.map(part => part.text).join(''))
}
const script = (...commands: string[]) => {
  const git = new GitRepository()
  return { git, output: commands.map(command => print(git, command).join('\n')) }
}

describe.skipIf(!hasGit)('the practice repository does what real Git does', () => {
  it.each(Object.entries(SCENARIOS))('%s', (_name, steps) => {
    expect(inPractice(steps)).toEqual(inRealGit(steps))
  })

  it('gives a file the hash real Git gives it', () => {
    for (const text of ['', 'hello\n', 'naïve café ✓\n', 'x'.repeat(200)]) {
      const real = execFileSync('git', ['hash-object', '--stdin'], { input: text, encoding: 'utf8' }).trim()
      expect(new GitRepository().hashFile(text)).toBe(real)
    }
  })
})

describe('commands', () => {
  const commits = (...names: string[]) => names.flatMap(name => [`echo "${name}" > ${name}.txt`, 'git add .', `git commit -m "${name}"`])

  it('finds a commit by the short hash that git log prints', () => {
    const { git } = script(...commits('one', 'two'))
    const [short] = print(git, 'git log --oneline')[1].split(' ')
    print(git, `git checkout ${short}`)
    expect(git.workingDir.has('two.txt')).toBe(false)
    expect(print(git, 'git switch main')).toEqual(["Switched to branch 'main'"])
    expect(git.workingDir.has('two.txt')).toBe(true)
  })

  it('gets a commit back from the reflog after reset --hard', () => {
    const { git } = script(...commits('one', 'two'), 'git reset --hard HEAD~1')
    expect(git.workingDir.has('two.txt')).toBe(false)
    print(git, 'git reset --hard HEAD@{1}')
    expect(git.workingDir.has('two.txt')).toBe(true)
  })

  it('squashes commits with rebase -i', () => {
    const { git, output } = script(...commits('base', 'wip', 'typo', 'more'), 'git rebase -i HEAD~3', 'squash 2', 'fixup 3', 'reword 1 "One clean commit"', 'done')
    expect(output.at(-1)).toContain('Successfully rebased')
    expect(git.getHistory().map(commit => commit.message)).toEqual(['One clean commit', 'base'])
    expect([...git.filesAt(git.tip).keys()]).toEqual(['base.txt', 'more.txt', 'typo.txt', 'wip.txt'])
  })

  it('reorders and drops commits with rebase -i, and cancel changes nothing', () => {
    const { git } = script(...commits('base', 'a', 'b', 'c'), 'git rebase -i HEAD~3', 'cancel')
    expect(git.getHistory().map(commit => commit.message)).toEqual(['c', 'b', 'a', 'base'])
    for (const command of ['git rebase -i HEAD~3', 'move 3 1', 'drop 2', 'done']) print(git, command)
    expect(git.getHistory().map(commit => commit.message)).toEqual(['b', 'c', 'base'])
  })

  it('rejects a push when a teammate pushed first, and accepts it after a pull', () => {
    const { git, output } = script(...commits('one'), 'git push', 'teammate', ...commits('two'), 'git push', 'git pull', 'git push')
    expect(output.at(-3)).toContain('[rejected]')
    expect(output.at(-1)).toContain('main -> main')
    expect(git.workingDir.has('team-notes.txt')).toBe(true)
  })

  it('merges with and without a merge commit, as asked', () => {
    const branch = [...commits('base'), 'git switch -c side', ...commits('s'), 'git switch main']
    const plain = script(...branch, 'git merge --ff-only side').git, kept = script(...branch, 'git merge --no-ff side').git
    expect(plain.tip).toBe(plain.branches.side)
    expect(kept.getCommit(kept.tip)).toMatchObject({ parent: kept.resolve('main~1'), mergeParent: kept.branches.side })
    expect(kept.isClean && kept.workingDir.has('s.txt')).toBe(true)
    const { git, output } = script(...branch, ...commits('m'), 'git merge --ff-only side')
    expect(output.at(-1)).toContain('Not possible to fast-forward')
    expect(git.getHistory()[0].message).toBe('m')
  })

  it('makes a paragraph of each -m', () => {
    const { git } = script('echo a > a.txt', 'git add .', 'git commit -m "Subject" -m "Reason"')
    expect(git.getHistory()[0].message).toBe('Subject\n\nReason')
  })

  it('bisects to the first bad commit', () => {
    const { git } = script(...commits('a', 'b', 'c', 'd', 'e', 'f', 'g'))
    const first = git.getHistory().at(-1)!.hash, culprit = git.getHistory().find(commit => commit.message === 'd')!.hash
    print(git, 'git bisect start'); print(git, 'git bisect bad'); print(git, `git bisect good ${first}`)
    let out: string[] = []
    for (let i = 0; i < 5 && !out.join().includes('first bad commit'); i++) out = print(git, `git bisect ${git.workingDir.has('d.txt') ? 'bad' : 'good'}`)
    expect(out[0]).toBe(`${culprit} is the first bad commit`)
    print(git, 'git bisect reset')
    expect(git.head).toBe('main')
  })

  it('cherry-pick -x names the original commit, and keeps doing so after a conflict', () => {
    const { git, output } = script('echo a > a.txt', 'git add .', 'git commit -m "base"', 'git switch -c side', 'echo x > a.txt', 'git commit -am "x"', 'echo n > n.txt', 'git add .', 'git commit -m "n"', 'git switch main', 'echo m > a.txt', 'git commit -am "m"', 'git cherry-pick -x side~1 side', 'echo both > a.txt', 'git add a.txt', 'git cherry-pick --continue')
    expect(output[12]).toContain('CONFLICT')
    const [n, x] = git.getHistory(), side = git.resolve('side')
    expect(n.message).toBe(`n\n\n(cherry picked from commit ${side})`)
    expect(x.message).toBe(`x\n\n(cherry picked from commit ${git.resolve('side~1')})`)
  })

  it('bisect skip tests a neighbour, and names candidates when only skipped commits are left', () => {
    const { git } = script(...commits('a', 'b', 'c', 'd', 'e'))
    const [e, d, c] = git.getHistory().map(commit => commit.hash)
    print(git, 'git bisect start'); print(git, 'git bisect bad'); print(git, `git bisect good ${git.getHistory().at(-1)!.hash}`)
    const skipped = git.tip
    expect(print(git, 'git bisect skip')[0]).toMatch(/^Bisecting/)
    expect(git.tip).not.toBe(skipped)
    // Mark everything around the skipped commit so only it and the bad commit remain.
    for (let i = 0; i < 4 && git.bisect && git.tip !== e; i++) {
      const out = print(git, `git bisect ${git.tip === d || git.tip === e ? 'bad' : 'good'}`)
      if (out.join().includes('cannot bisect more')) { expect(out.slice(1, -1).sort()).toEqual([skipped, d].sort()); return }
      if (out.join().includes('first bad commit')) { expect([c, d]).toContain(out[0].slice(0, 40)); return }
    }
    throw new Error('bisect never finished')
  })

  it('blame -L shows only the asked lines', () => {
    const { git, output } = script('echo -e "a\\nb\\nc" > f.txt', 'git add .', 'git commit -m "first"', 'git blame -L 2,3 f.txt', 'git blame -L 3,9 f.txt')
    expect(output[3].split('\n').map(text => text.at(-1))).toEqual(['b', 'c'])
    expect(output[4]).toContain('has only 3 lines')
    expect(git.head).toBe('main')
  })

  it('blames each line on the commit that last changed it', () => {
    const { git } = script('echo -e "a\\nb" > f.txt', 'git add .', 'git commit -m "first"', 'echo -e "a\\nB" > f.txt', 'git commit -am "second"')
    const [second, first] = git.getHistory().map(commit => commit.hash.slice(0, 7))
    expect(print(git, 'git blame f.txt').map(text => text.slice(0, 7))).toEqual([first, second])
  })

  it('draws branches with log --graph', () => {
    const { output } = script(...commits('base'), 'git switch -c side', ...commits('s'), 'git switch main', ...commits('m'), 'git merge side', 'git log --oneline --graph')
    expect(output.at(-1)!.split('\n').map(text => text.replace(/[0-9a-f]{7}.*$/, '').trimEnd())).toEqual(['*', '|\\', '* |', '| *', '|/', '*'])
  })

  it('runs aliases, && and comments, and stops at the first error', () => {
    const { output } = script('git config --global alias.st status', 'git st', 'git nope && git status', '# just a note', 'git status && git log')
    expect(output[1]).toContain('No commits yet')
    expect(output[2]).not.toContain('On branch')
    expect(output[3]).toBe('')
    expect(output[4]).toMatch(/On branch main[\s\S]*does not have any commits yet/)
  })

  it('never throws at the learner, whatever they type', () => {
    for (const input of ['git', 'git constructor', 'constructor', 'git add', 'git branch -d', 'git checkout', 'git merge', 'echo hi >', 'git log -n', 'git rebase', 'git show zzz', 'git tag -a', 'git stash pop', 'git bisect good', 'git reset --hard nope', '"', '&&', 'git cat-file', 'git blame x', 'git config x', 'git ls-tree', 'git mv', 'git restore', 'git log --since=soon', 'git branch -m', 'git diff nope', 'git commit --amend', 'git push -u origin nope', 'cat', 'mv', 'rm x']) {
      for (const git of [new GitRepository(), script(...commits('one')).git]) expect(() => runCommandLine(git, input), input).not.toThrow()
    }
  })
})
