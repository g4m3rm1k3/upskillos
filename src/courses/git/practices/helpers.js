// What the goals of the practices ask about a repository.
import { firstLine } from '../../../engines/git/repository'

export const GAME = 'Dungeon Explorer\n\nWin: reach the exit room.\nLose: health drops to zero.\n\nRooms: 10 per level\nLevels: 3'
export const CONTROLS = 'CONTROLS\n\nMove: arrow keys\nInteract: space\nPause: escape'

/** The content of a file in a commit (by default the latest), or undefined if it is not there. */
export const committed = (git, path, hash = git.tip) => git.filesAt(hash).get(path)

/** The first lines of the messages in the current history, newest first. */
export const titles = git => git.getHistory().map(commit => firstLine(commit.message))

/** The paths that a commit changed, compared with its parent. */
export function changedIn(git, hash = git.tip) {
  const after = git.tree(hash), before = git.tree(git.getCommit(hash)?.parent)
  return [...new Set([...before.keys(), ...after.keys()])].filter(path => before.get(path) !== after.get(path)).sort()
}

/** The commit with this title on any branch or tag, or undefined. */
export const commitTitled = (git, title) =>
  git.reachable([...Object.values(git.branches), ...[...git.tags.values()].map(tag => tag.target)])
    .find(commit => firstLine(commit.message) === title)

/** Whether every commit of one branch is also in another. */
export const contains = (git, branch, other) => Boolean(git.branches[other]) && git.isAncestor(git.branches[other], git.branches[branch] ?? null)

export const isMerge = (git, hash = git.tip) => Boolean(git.getCommit(hash)?.mergeParent)

export const hasMarkers = text => /^(<{7}|={7}|>{7})/m.test(text ?? '')

/** The branches other than main. */
export const featureBranches = git => Object.keys(git.branches).filter(name => name !== 'main')
