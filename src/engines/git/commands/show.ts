// Commits, differences and conflicts as lines of text. Nothing here changes the repository.
import type { Line, Part } from '../../terminalText'
import { firstLine, shortHash, type GitRepository, type LoggedCommit } from '../repository'
import { diffLines } from '../textDiff'
import { line, lines } from './shared'

function showDiff(path: string, before: string | undefined, after: string | undefined): Line[] {
  const header: Line[] = [line(`diff --git a/${path} b/${path}`, 'white')]
  if (before === undefined) header.push(line('new file', 'white'))
  if (after === undefined) header.push(line('deleted file', 'white'))
  const body = diffLines(before ?? '', after ?? '').map(({ kind, text }) =>
    kind === 'same' ? line(`  ${text}`, 'gray') : kind === 'added' ? line(`+ ${text}`, 'green') : line(`- ${text}`, 'red'))
  return [...header, ...body, []]
}

export function diffBetween(before: Map<string, string>, after: Map<string, string>, only: string[]): Line[] {
  return [...new Set([...before.keys(), ...after.keys()])].sort()
    .filter(path => before.get(path) !== after.get(path) && (!only.length || only.includes(path)))
    .flatMap(path => showDiff(path, before.get(path), after.get(path)))
}

function refLabels(git: GitRepository, hash: string): Part[] {
  const here = hash === git.tip ? [git.isDetached ? 'HEAD' : `HEAD -> ${git.head}`] : []
  const labels = [...here, ...git.labelsOn(hash)]
  return labels.length ? [{ text: ` (${labels.join(', ')})`, color: 'cyan' }] : []
}

export function commitHeader(git: GitRepository, commit: LoggedCommit): Line[] {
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

export const onelineOf = (git: GitRepository, commit: LoggedCommit): Line =>
  [{ text: shortHash(commit.hash), color: 'yellow' }, ...refLabels(git, commit.hash), { text: ` ${firstLine(commit.message)}` }]

// `git log --graph`: one column for each line of history being followed.
export function drawGraph(commits: LoggedCommit[], describe: (commit: LoggedCommit) => Line[]): Line[] {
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

export function conflictLines(conflicts: string[], advice: string): Line[] {
  return [
    ...conflicts.flatMap(path => [line(`Auto-merging ${path}`), line(`CONFLICT (content): Merge conflict in ${path}`, 'red')]),
    ...lines(advice, 'yellow'),
  ]
}

export function showRebase(git: GitRepository, { status, conflicts }: { status: string; conflicts: string[] }, replayed?: number): Line[] {
  if (status === 'conflict') return conflictLines(conflicts, "Edit the file, 'git add' it, then run 'git rebase --continue'.\nOr give up with 'git rebase --abort'.")
  return [line(`Successfully rebased and updated ${git.isDetached ? 'detached HEAD' : `refs/heads/${git.head}`}.`, 'green'), ...(replayed ? [line(`(${replayed} commit${replayed === 1 ? '' : 's'} replayed)`, 'gray')] : [])]
}

export const treeListing = (data: string): Line[] => (data ? data.split('\n').map(entry => { const at = entry.lastIndexOf(':'); return line(`100644 blob ${entry.slice(at + 1)}\t${entry.slice(0, at)}`) }) : [])
