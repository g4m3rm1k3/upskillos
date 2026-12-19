// What the editor panel knows and can do: the practice repository, the open file, and text that was
// typed but not saved. The parts beside this file only draw it.
import { useState } from 'react'
import { useGitRepository } from '../../useGitRepository.js'
import { useTimedMessage } from '../../useTimedMessage.js'

const LETTER = { 'new file': 'A', modified: 'M', deleted: 'D' }   // as VS Code writes them
const COLOR = { U: 'var(--app-ok)', M: 'var(--app-warn)', D: 'var(--app-error)', '!': 'var(--app-error)' }

const without = (map, key) => new Map([...map].filter(([name]) => name !== key))

export function useWorkspace(params) {
  const { showStaging = false } = params
  const { git, refresh, attempt } = useGitRepository(params)
  const [chosenFile, openFile] = useState(null)
  const [unsaved, setUnsaved] = useState(() => new Map())           // file -> text typed but not saved
  const [deletedText, setDeletedText] = useState(() => new Map())   // file -> its text when it was deleted here
  const [error, showError] = useTimedMessage()
  const [mergeError, showMergeError] = useTimedMessage()
  const [flashHash, flash] = useTimedMessage(1)                     // the commit that was just visited

  const status = git.status()
  const { staged, modified, untracked, deleted, unmerged } = status
  const stagedLetters = new Map(status.stagedChanges.map(({ path, change }) => [path, LETTER[change]]))
  // Files that Git never knew about: only this panel still has their text.
  const lost = [...deletedText.keys()].filter(file => !git.workingDir.has(file) && !deleted.includes(file))
  const activeFile = git.workingDir.has(chosenFile) ? chosenFile : git.workingDir.keys().next().value ?? null

  /** The letter beside a file's name, and its colour. Null for a file without changes. */
  const markOf = (file) => {
    if (deleted.includes(file)) return { letter: 'D', color: COLOR.D }
    if (unmerged.includes(file)) return { letter: '!', color: COLOR['!'] }
    if (staged.includes(file)) return { letter: stagedLetters.get(file), color: 'var(--app-ok)' }
    if (untracked.includes(file)) return { letter: 'U', color: COLOR.U }
    return modified.includes(file) ? { letter: 'M', color: COLOR.M } : null
  }

  const save = (file) => {
    if (!unsaved.has(file)) return
    git.writeFile(file, unsaved.get(file))
    setUnsaved(texts => without(texts, file))
    refresh()
  }

  const rename = (from, typed) => {
    const to = typed.trim()
    if (!to || to === from) return
    if (git.workingDir.has(to)) {
      showError(`There is already a file called ${to}.`)
      return
    }
    git.renameFile(from, to)
    if (activeFile === from) openFile(to)
    if (unsaved.has(from)) setUnsaved(texts => without(texts, from).set(to, texts.get(from)))
    refresh()
  }

  const remove = (file) => {
    setDeletedText(texts => new Map(texts).set(file, unsaved.get(file) ?? git.readFile(file)))
    setUnsaved(texts => without(texts, file))
    git.deleteFile(file)
    refresh()
  }

  /** Puts a file back as it was in the last commit, or as it was when it was deleted here. */
  const restore = (file) => {
    if (git.tree(git.tip).has(file)) git.discardChanges(file)
    else if (deletedText.has(file)) git.writeFile(file, deletedText.get(file))
    setDeletedText(texts => without(texts, file))
    setUnsaved(texts => without(texts, file))
    refresh()
  }

  const stage = file => showError(attempt(() => git.add(file)))

  /** Returns whether the commit was made. */
  const commit = (message) => {
    if (!message.trim()) {
      showError('Enter a commit message first.', 2)
      return false
    }
    unsaved.forEach((text, file) => git.writeFile(file, text))
    setUnsaved(new Map())
    const unresolved = git.status().unmerged.filter(file => git.readFile(file).includes('<<<<<<<'))
    if (unresolved.length) {
      showError(`Fix the conflict in ${unresolved.join(', ')} first: keep the lines you want and delete the <<<<<<<, ======= and >>>>>>> lines.`)
      refresh()
      return false
    }
    const refusal = attempt(() => {
      if (!showStaging) git.addAll()
      git.commit(message.trim())
    })
    showError(refusal === 'nothing to commit' ? 'Nothing to commit.' : refusal)
    return !refusal
  }

  /** Goes to a branch or commit. What was typed is kept when Git refuses to move. */
  const goTo = (target) => {
    const refusal = attempt(() => git.checkout(target))
    showError(refusal)
    if (!refusal) setUnsaved(new Map())
    return !refusal
  }

  const visitCommit = (hash) => {
    if (goTo(hash)) flash(hash)
  }

  /** Returns whether the branch was made. */
  const createBranch = (name) => {
    const refusal = attempt(() => git.branch(name))
    showError(refusal)
    return !refusal
  }

  const merge = (branch) => {
    let conflicts = []
    const refusal = attempt(() => { conflicts = git.merge(branch).conflicts })
    showMergeError(refusal ?? (conflicts.length ? `Conflict in: ${conflicts.join(', ')} — resolve and commit.` : null))
    if (!refusal) setUnsaved(new Map())
  }

  const changes = [
    ...unmerged.map(file => ({ file, letter: '!' })),
    ...modified.map(file => ({ file, letter: 'M' })),
    ...deleted.map(file => ({ file, letter: 'D' })),
    ...untracked.map(file => ({ file, letter: 'U' })),
    ...lost.map(file => ({ file, letter: 'D' })),
  ].map(({ file, letter }) => ({
    file,
    letter,
    color: COLOR[letter],
    canStage: showStaging && letter !== 'D',
    canRestore: letter === 'D' || (letter === 'M' && Boolean(git.tip)),
  }))
  const isMergeReady = git.operation?.kind === 'merge' && !unmerged.length

  return {
    git, unsaved, activeFile, openFile, error, mergeError, flashHash, markOf, changes,
    files: [...new Set([...git.workingDir.keys(), ...deleted])],
    text: activeFile ? unsaved.get(activeFile) ?? git.readFile(activeFile) : '',
    type: text => setUnsaved(texts => new Map(texts).set(activeFile, text)),
    staged: staged.map(file => ({ file, letter: stagedLetters.get(file) })),
    canCommit: showStaging ? staged.length > 0 || isMergeReady : changes.length > lost.length || unsaved.size > 0 || isMergeReady,
    /** Every commit that a branch or HEAD leads to, newest first. */
    history: git.reachable([git.tip, ...Object.values(git.branches)]),
    otherBranches: git.isDetached ? [] : Object.keys(git.branches).filter(name => name !== git.head),
    save, rename, remove, restore, stage, commit, goTo, visitCommit, createBranch, merge,
  }
}
