// A small Git repository held in memory, for the practice terminal and panels in the Git
// course. It keeps the same four things real Git does (objects, refs, the index and the
// working folder) and changes them the way Git does. `repository.test.ts` runs the same
// commands here and in real Git and compares the results.
import { sha1 } from './sha1'
import { mergeTexts } from './textDiff'

export type Files = Map<string, string>
export type Commit = {
  tree: string
  parent: string | null
  mergeParent?: string
  message: string
  timestamp: number
  author: string
}
export type GitObject = { type: 'blob' | 'tree'; data: string } | { type: 'commit'; data: Commit }
export type LoggedCommit = Commit & { hash: string }
export type StagedChange = { path: string; change: 'new file' | 'modified' | 'deleted' }
export type RebaseStep = {
  action: 'pick' | 'reword' | 'squash' | 'fixup' | 'drop'
  hash: string
  message: string
  newMessage?: string
}
type Tag = { target: string; message?: string; timestamp: number }
type Stash = { message: string; base: Files; files: Files; untracked: string[] }
// A merge, rebase, cherry-pick or revert that stopped on a conflict.
type Operation = {
  kind: 'merge' | 'rebase' | 'cherry-pick' | 'revert'
  original: string
  message: string
  mergeParent?: string
  todo?: RebaseStep[]
  amend?: boolean
}
/** What to do when the branch could simply move forward: by default it does. */
export type MergeOptions = { fastForward?: 'never' | 'only' }
export type MergeResult = {
  status: 'already-up-to-date' | 'fast-forward' | 'merged' | 'conflict'
  hash: string
  from: string | null
  conflicts: string[]
}

/** A command Git would refuse. The message is what Git would print. */
export class GitError extends Error {}

export const shortHash = (hash: string) => hash.slice(0, 7)
export const firstLine = (message: string) => message.split('\n')[0]
const union = (...maps: Map<string, unknown>[]) => [...new Set(maps.flatMap(map => [...map.keys()]))].sort()
const listed = (paths: string[]) => paths.map(path => `\t${path}`).join('\n')

export class GitRepository {
  objects = new Map<string, GitObject>()
  branches: Record<string, string | null> = Object.assign(Object.create(null), { main: null })
  /** The current branch, or a commit hash when HEAD is detached. */
  head = 'main'
  /** path -> blob hash: what the next commit will contain. */
  index = new Map<string, string>()
  workingDir: Files = new Map()
  tags = new Map<string, Tag>()
  stashes: Stash[] = []
  reflog: { hash: string; note: string }[] = []
  config = new Map([['user.name', 'User'], ['user.email', 'user@opencalc.io'], ['init.defaultbranch', 'main']])
  operation: Operation | null = null
  unmerged = new Set<string>()
  /** The list that `git rebase -i` is waiting for the learner to edit. */
  plan: { onto: string; steps: RebaseStep[] } | null = null
  bisect: { original: string; good: Set<string>; bad: string | null; skipped?: Set<string> } | null = null
  /** Where HEAD was before the last reset, merge or rebase, as Git keeps it in ORIG_HEAD. */
  origHead: string | null = null
  /** Commits a cherry-pick of several still has to apply after a conflict is resolved. */
  pickQueue: string[] = []
  /** Whether that cherry-pick was run with -x, so the commits after a conflict keep the note. */
  pickOrigin = false
  /** The branches on the simulated server, and this repository's last view of them. */
  server: Record<string, string> = Object.create(null)
  remoteBranches: Record<string, string> = Object.create(null)
  upstream = new Set(['main'])
  private clock = 0
  /** Where commit times come from. A grader fixes it, so the same commands give the same hashes on every build. */
  now: () => number = Date.now

  // ── Working folder ──────────────────────────────────────────────────────────
  writeFile(path: string, content: string) { this.workingDir.set(path, content) }
  readFile(path: string) { return this.workingDir.get(path) ?? '' }
  deleteFile(path: string) { this.workingDir.delete(path) }
  renameFile(from: string, to: string) {
    const content = this.workingDir.get(from)
    if (content === undefined) return
    this.workingDir.delete(from)
    this.workingDir.set(to, content)
  }

  // ── Objects ─────────────────────────────────────────────────────────────────
  private store(object: GitObject): string {
    const body = object.type === 'commit' ? JSON.stringify(object.data) : object.data
    const hash = sha1(`${object.type} ${new TextEncoder().encode(body).length}\0${body}`)
    this.objects.set(hash, object)
    return hash
  }
  hashFile(content: string) { return sha1(`blob ${new TextEncoder().encode(content).length}\0${content}`) }

  getCommit(hash: string | null | undefined): Commit | null {
    const object = hash ? this.objects.get(hash) : undefined
    return object?.type === 'commit' ? object.data : null
  }
  blob(hash: string): string {
    const object = this.objects.get(hash)
    return object?.type === 'blob' ? object.data : ''
  }
  /** path -> blob hash for the files in a commit. */
  tree(commitHash: string | null): Map<string, string> {
    const object = this.objects.get(this.getCommit(commitHash)?.tree ?? '')
    if (object?.type !== 'tree' || !object.data) return new Map()
    return new Map(object.data.split('\n').map(line => {
      const at = line.lastIndexOf(':')
      return [line.slice(0, at), line.slice(at + 1)] as const
    }))
  }
  filesAt(commitHash: string | null): Files {
    return new Map([...this.tree(commitHash)].map(([path, hash]) => [path, this.blob(hash)]))
  }
  private writeTree(entries: Map<string, string>) {
    const lines = [...entries].sort(([a], [b]) => (a < b ? -1 : 1)).map(([path, hash]) => `${path}:${hash}`)
    return this.store({ type: 'tree', data: lines.join('\n') })
  }
  private writeCommit(message: string, parent: string | null, entries: Map<string, string>, { mergeParent, author }: { mergeParent?: string; author?: string } = {}) {
    // Never the same time twice, so sorting by time always puts a commit after its parent.
    this.clock = Math.max(this.now(), this.clock + 1)
    return this.store({
      type: 'commit',
      data: {
        tree: this.writeTree(entries),
        parent,
        ...(mergeParent ? { mergeParent } : {}),
        message,
        timestamp: this.clock,
        author: author ?? `${this.config.get('user.name')} <${this.config.get('user.email')}>`,
      },
    })
  }

  // ── Names for commits ───────────────────────────────────────────────────────
  get isDetached() { return this.branches[this.head] === undefined }
  /** The commit HEAD is on, or null before the first commit. */
  get tip(): string | null { return this.isDetached ? this.head : this.branches[this.head] }

  /** The commit a name stands for: HEAD, a branch, a tag, a hash or its start, with ~n or ^ after it. */
  resolve(name: string): string {
    const unknown = new GitError(`fatal: ambiguous argument '${name}': unknown revision or path not in the working tree.`)
    const [, base, steps] = name.match(/^(.*?)((?:~\d*|\^)*)$/)!
    let hash: string | null = null
    if (base === 'HEAD' || base === '@') hash = this.tip
    else if (base === 'ORIG_HEAD') hash = this.origHead
    else if (/^HEAD@\{\d+\}$/.test(base)) hash = this.reflog[Number(base.match(/\d+/)![0])]?.hash ?? null
    else if (this.branches[base]) hash = this.branches[base]
    else if (this.remoteBranches[base]) hash = this.remoteBranches[base]
    else if (this.tags.has(base)) hash = this.tags.get(base)!.target
    else if (/^[0-9a-f]{4,40}$/.test(base)) hash = [...this.objects].find(([key, object]) => object.type === 'commit' && key.startsWith(base))?.[0] ?? null
    if (!hash) throw unknown
    for (const step of steps.match(/~\d*|\^/g) ?? []) {
      for (let n = step.length > 1 ? Number(step.slice(1)) : 1; n > 0; n--) {
        hash = this.getCommit(hash)?.parent ?? null
        if (!hash) throw unknown
      }
    }
    return hash
  }

  // ── History ─────────────────────────────────────────────────────────────────
  /** Every commit reachable from the given commits, newest first. */
  reachable(from: (string | null | undefined)[]): LoggedCommit[] {
    const found = new Map<string, LoggedCommit>(), queue = [...from]
    while (queue.length) {
      const hash = queue.pop(), commit = this.getCommit(hash)
      if (!hash || !commit || found.has(hash)) continue
      found.set(hash, { hash, ...commit })
      queue.push(commit.parent, commit.mergeParent)
    }
    return [...found.values()].sort((a, b) => b.timestamp - a.timestamp)
  }
  getHistory() { return this.reachable([this.tip]) }
  isAncestor(ancestor: string, descendant: string | null) {
    return this.reachable([descendant]).some(commit => commit.hash === ancestor)
  }
  mergeBase(a: string, b: string): string | null {
    const fromA = new Set(this.reachable([a]).map(commit => commit.hash))
    return this.reachable([b]).find(commit => fromA.has(commit.hash))?.hash ?? null
  }
  /** Other branches, remote branches and tags that point at a commit. */
  labelsOn(hash: string): string[] {
    return [
      ...Object.keys(this.branches).filter(name => this.branches[name] === hash && name !== this.head),
      ...Object.keys(this.remoteBranches).filter(name => this.remoteBranches[name] === hash),
      ...[...this.tags].filter(([, tag]) => tag.target === hash).map(([name]) => `tag: ${name}`),
    ]
  }

  // ── Status and staging ──────────────────────────────────────────────────────
  isIgnored(path: string): boolean {
    let ignored = false
    for (const raw of this.readFile('.gitignore').split('\n')) {
      const line = raw.trim()
      if (!line || line.startsWith('#')) continue
      const negated = line.startsWith('!'), pattern = negated ? line.slice(1) : line
      const name = pattern.replace(/^\/|\/$/g, '').replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')
      const matcher = new RegExp(`${pattern.startsWith('/') ? '^' : '(^|/)'}${name}${pattern.endsWith('/') ? '/' : '(/|$)'}`)
      if (matcher.test(path)) ignored = !negated
    }
    return ignored
  }

  status() {
    const committed = this.tree(this.tip)
    const stagedChanges: StagedChange[] = union(committed, this.index)
      .filter(path => !this.unmerged.has(path) && committed.get(path) !== this.index.get(path))
      .map(path => ({ path, change: !committed.has(path) ? 'new file' : this.index.has(path) ? 'modified' : 'deleted' }))
    const tracked = [...this.index.keys()].filter(path => !this.unmerged.has(path))
    return {
      branch: this.head,
      staged: stagedChanges.map(entry => entry.path),
      stagedChanges,
      modified: tracked.filter(path => this.workingDir.has(path) && this.hashFile(this.readFile(path)) !== this.index.get(path)),
      deleted: tracked.filter(path => !this.workingDir.has(path)),
      untracked: [...this.workingDir.keys()].filter(path => !this.index.has(path) && !this.unmerged.has(path) && !this.isIgnored(path)),
      unmerged: [...this.unmerged],
    }
  }
  /** No staged, unstaged or conflicted changes. Untracked files do not count. */
  get isClean() {
    const { staged, modified, deleted, unmerged } = this.status()
    return !staged.length && !modified.length && !deleted.length && !unmerged.length
  }

  add(path: string) {
    if (this.workingDir.has(path)) {
      if (!this.index.has(path) && this.isIgnored(path)) throw new GitError(`The following paths are ignored by one of your .gitignore files:\n${path}`)
      this.index.set(path, this.store({ type: 'blob', data: this.readFile(path) }))
    } else if (!this.index.delete(path) && !this.unmerged.has(path)) {
      throw new GitError(`fatal: pathspec '${path}' did not match any files`)
    }
    this.unmerged.delete(path)
  }
  addAll() {
    const { modified, deleted, untracked, unmerged } = this.status()
    for (const path of [...modified, ...deleted, ...untracked, ...unmerged]) this.add(path)
  }
  unstage(path: string) {
    const committed = this.tree(this.tip).get(path)
    if (!committed && !this.index.has(path)) throw new GitError(`error: pathspec '${path}' did not match any file(s) known to git`)
    if (committed) this.index.set(path, committed)
    else this.index.delete(path)
  }
  /** `git restore <file>`: the working copy goes back to the staged version, or to the one in a commit. */
  restore(path: string, source?: string) {
    const hash = (source ? this.tree(this.resolve(source)) : this.index).get(path)
    if (!hash) throw new GitError(`error: pathspec '${path}' did not match any file(s) known to git`)
    this.writeFile(path, this.blob(hash))
  }
  /** The editor's "discard" button: back to the last commit. A file that was never committed is removed. */
  discardChanges(path: string) {
    const committed = this.tree(this.tip).get(path)
    if (committed) {
      this.index.set(path, committed)
      this.writeFile(path, this.blob(committed))
    } else {
      this.index.delete(path)
      this.deleteFile(path)
    }
  }
  remove(path: string, { cached = false } = {}) {
    if (!this.index.has(path)) throw new GitError(`fatal: pathspec '${path}' did not match any files`)
    this.index.delete(path)
    if (!cached) this.deleteFile(path)
  }

  // ── Moving HEAD ─────────────────────────────────────────────────────────────
  private moveTip(hash: string, note: string) {
    if (this.isDetached) this.head = hash
    else this.branches[this.head] = hash
    this.reflog.unshift({ hash, note })
  }

  // Changes the working folder and index from one set of files to another. A file that is the
  // same in both is left alone, with any edits in it. Refuses to overwrite an edit.
  private replaceFiles(from: Map<string, string>, to: Map<string, string>, command: string) {
    const changed = union(from, to).filter(path => from.get(path) !== to.get(path))
    const current = (path: string) => (this.workingDir.has(path) ? this.hashFile(this.readFile(path)) : undefined)
    const inTheWay = changed.filter(path => current(path) !== to.get(path) && (current(path) !== from.get(path) || this.index.get(path) !== from.get(path)))
    if (inTheWay.length) this.refuseToOverwrite(inTheWay, command)
    for (const path of changed) {
      const hash = to.get(path)
      if (hash) {
        this.index.set(path, hash)
        this.writeFile(path, this.blob(hash))
      } else {
        this.index.delete(path)
        this.deleteFile(path)
      }
    }
  }
  private refuseToOverwrite(paths: string[], command: string): never {
    const untracked = paths.every(path => !this.index.has(path))
    throw new GitError([
      `error: ${untracked ? 'The following untracked working tree files' : 'Your local changes to the following files'} would be overwritten by ${command}:`,
      listed(paths),
      `Please ${untracked ? 'move or remove them' : 'commit your changes or stash them'} before you ${command === 'checkout' ? 'switch branches' : command}.`,
      'Aborting',
    ].join('\n'))
  }
  private overwriteWorkingFiles(tree: Map<string, string>) {
    for (const path of union(this.index, this.tree(this.tip))) this.deleteFile(path)
    for (const [path, hash] of tree) this.writeFile(path, this.blob(hash))
  }

  checkout(target: string) {
    this.refuseDuringOperation()
    const isBranch = this.branches[target] !== undefined
    let hash: string | null
    try {
      hash = isBranch ? this.branches[target] : this.resolve(target)
    } catch {
      throw new GitError(`error: pathspec '${target}' did not match any file(s) known to git`)
    }
    const from = this.isDetached ? shortHash(this.head) : this.head
    this.replaceFiles(this.tree(this.tip), this.tree(hash), 'checkout')
    this.head = isBranch ? target : hash!
    if (hash) this.reflog.unshift({ hash, note: `checkout: moving from ${from} to ${target}` })
  }

  /** soft: only the branch moves. mixed: the index too. hard: the working files too. */
  reset(mode: 'soft' | 'mixed' | 'hard', name = 'HEAD'): string {
    const hash = this.resolve(name), tree = this.tree(hash)
    this.origHead = this.tip
    if (mode === 'hard') this.overwriteWorkingFiles(tree)
    if (mode !== 'soft') {
      this.index = tree
      this.unmerged.clear()
      this.operation = null
    }
    this.moveTip(hash, `reset: moving to ${name}`)
    return hash
  }

  // ── Commits ─────────────────────────────────────────────────────────────────
  commit(message: string, { amend = false } = {}): string {
    if (this.unmerged.size) throw new GitError("error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add <file>'.")
    const previous = this.getCommit(this.tip)
    if (amend && !previous) throw new GitError('fatal: You have nothing to amend.')
    const mergeParent = amend ? previous!.mergeParent : this.operation?.mergeParent
    if (!amend && !mergeParent && !this.status().staged.length) throw new GitError('nothing to commit')
    const text = message || previous?.message || ''
    const hash = this.writeCommit(text, amend ? previous!.parent : this.tip, this.index, { mergeParent })
    const kind = amend ? ' (amend)' : !previous ? ' (initial)' : mergeParent ? ' (merge)' : ''
    this.moveTip(hash, `commit${kind}: ${firstLine(text)}`)
    if (this.operation?.kind !== 'rebase') this.operation = null
    return hash
  }

  // ── Branches and tags ───────────────────────────────────────────────────────
  branch(name: string, from?: string) {
    if (this.branches[name] !== undefined) throw new GitError(`fatal: a branch named '${name}' already exists`)
    if (name === 'HEAD' || name.startsWith('-') || /[\s~^:?*[\\]/.test(name)) throw new GitError(`fatal: '${name}' is not a valid branch name`)
    const hash = from ? this.resolve(from) : this.tip
    if (!hash) throw new GitError(`fatal: not a valid object name: '${this.head}'`)
    this.branches[name] = hash
  }
  switchToNew(name: string, from?: string) {
    if (!from && !this.tip) return this.renameBranch(name)   // no commits yet: there is nothing to branch from
    this.branch(name, from)
    try {
      this.checkout(name)
    } catch (error) {
      delete this.branches[name]
      throw error
    }
  }
  renameBranch(to: string, from = this.head) {
    if (this.branches[from] === undefined) throw new GitError(`error: no branch named '${from}'`)
    if (this.branches[to] !== undefined) throw new GitError(`fatal: a branch named '${to}' already exists`)
    this.branches[to] = this.branches[from]
    delete this.branches[from]
    if (this.head === from) this.head = to
  }
  deleteBranch(name: string, { force = false } = {}): string | null {
    const hash = this.branches[name]
    if (hash === undefined) throw new GitError(`error: branch '${name}' not found`)
    if (name === this.head) throw new GitError(`error: cannot delete branch '${name}': you are on it`)
    if (!force && hash && !this.isAncestor(hash, this.tip)) {
      throw new GitError(`error: the branch '${name}' is not fully merged\nhint: If you are sure you want to delete it, run 'git branch -D ${name}'`)
    }
    delete this.branches[name]
    this.upstream.delete(name)
    return hash
  }
  tag(name: string, { message, target = 'HEAD' }: { message?: string; target?: string } = {}) {
    if (this.tags.has(name)) throw new GitError(`fatal: tag '${name}' already exists`)
    this.tags.set(name, { target: this.resolve(target), message, timestamp: this.now() })
  }

  // ── Combining changes ───────────────────────────────────────────────────────
  private refuseDuringOperation() {
    if (this.operation || this.unmerged.size) throw new GitError(`error: you need to resolve your current ${this.operation?.kind ?? 'merge'} first`)
  }
  private refuseIfStaged(command: string) {
    const { staged } = this.status()
    if (staged.length) this.refuseToOverwrite(staged, command)
  }

  // Applies the change from `base` to `theirs` on top of HEAD. Returns the paths in conflict.
  private applyChange(base: Files, theirs: Files, label: string, command: string, ourLabel = 'HEAD'): string[] {
    const before = this.tree(this.tip), ours = this.filesAt(this.tip)
    const result = new Map(before), conflicts = new Map<string, string>()
    for (const path of union(base, ours, theirs)) {
      const was = base.get(path), mine = ours.get(path), other = theirs.get(path)
      if (other === was || other === mine) continue
      if (mine === was) {
        if (other === undefined) result.delete(path)
        else result.set(path, this.store({ type: 'blob', data: other }))
      } else if (mine === undefined || other === undefined) {
        // Deleted on one side, changed on the other: keep the changed version to decide about.
        conflicts.set(path, (mine ?? other)!)
      } else {
        const merged = mergeTexts(was ?? '', mine, other, { ours: ourLabel, theirs: label })
        if (merged.conflict) conflicts.set(path, merged.text)
        else result.set(path, this.store({ type: 'blob', data: merged.text }))
      }
    }
    const edited = [...conflicts.keys()].filter(path => this.workingDir.has(path) && this.hashFile(this.readFile(path)) !== before.get(path))
    if (edited.length) this.refuseToOverwrite(edited, command)
    this.replaceFiles(before, result, command)
    for (const [path, text] of conflicts) {
      this.writeFile(path, text)
      this.unmerged.add(path)
    }
    return [...conflicts.keys()]
  }

  merge(name: string, { fastForward }: MergeOptions = {}): MergeResult {
    this.refuseDuringOperation()
    let theirs: string
    try {
      theirs = this.resolve(name)
    } catch {
      throw new GitError(`merge: ${name} - not something we can merge`)
    }
    const from = this.tip
    this.origHead = from
    if (from && this.isAncestor(theirs, from)) return { status: 'already-up-to-date', hash: from, from, conflicts: [] }
    const canMoveForward = !from || this.isAncestor(from, theirs)
    if (!canMoveForward && fastForward === 'only') throw new GitError('fatal: Not possible to fast-forward, aborting.')
    if (!from || (canMoveForward && fastForward !== 'never')) {
      this.replaceFiles(this.tree(from), this.tree(theirs), 'merge')
      this.moveTip(theirs, `merge ${name}: Fast-forward`)
      return { status: 'fast-forward', hash: theirs, from, conflicts: [] }
    }
    this.refuseIfStaged('merge')
    const conflicts = this.applyChange(this.filesAt(this.mergeBase(from, theirs)), this.filesAt(theirs), name, 'merge')
    const message = `Merge branch '${name}'${this.head === 'main' || this.isDetached ? '' : ` into ${this.head}`}`
    this.operation = { kind: 'merge', original: from, message, mergeParent: theirs }
    if (conflicts.length) return { status: 'conflict', hash: from, from, conflicts }
    return { status: 'merged', hash: this.commit(message), from, conflicts }
  }

  /** Copies one commit's change onto HEAD (cherry-pick), or undoes it with a new commit (revert). */
  /** `recordOrigin` (cherry-pick -x) adds the line "(cherry picked from commit <hash>)" to the message. */
  applyCommit(name: string, kind: 'cherry-pick' | 'revert', { recordOrigin = false } = {}): { hash: string; conflicts: string[] } {
    this.refuseDuringOperation()
    const hash = this.resolve(name), commit = this.getCommit(hash)!
    if (commit.mergeParent) throw new GitError(`error: commit ${hash} is a merge but no -m option was given.\nfatal: ${kind} failed`)
    this.refuseIfStaged(kind)
    const before = this.filesAt(commit.parent), after = this.filesAt(hash), title = firstLine(commit.message)
    const undo = kind === 'revert'
    const conflicts = undo
      ? this.applyChange(after, before, `parent of ${shortHash(hash)} (${title})`, kind)
      : this.applyChange(before, after, `${shortHash(hash)} (${title})`, kind)
    const message = undo ? `Revert "${title}"` : recordOrigin ? `${commit.message}\n\n(cherry picked from commit ${hash})` : commit.message
    if (!conflicts.length) return { hash: this.commit(message), conflicts }
    this.operation = { kind, original: this.tip!, message }
    return { hash, conflicts }
  }

  /** The commits on this branch that are not on `onto`, oldest first. */
  rebaseSteps(onto: string): RebaseStep[] {
    const target = this.resolve(onto)
    return this.reachable([this.tip]).reverse()
      .filter(commit => !commit.mergeParent && !this.isAncestor(commit.hash, target))
      .map(commit => ({ action: 'pick', hash: commit.hash, message: commit.message }))
  }
  rebase(onto: string, steps?: RebaseStep[]): { status: 'up-to-date' | 'done' | 'conflict'; conflicts: string[] } {
    this.refuseDuringOperation()
    const target = this.resolve(onto), original = this.resolve('HEAD')
    this.origHead = original
    if (!this.isClean) throw new GitError('error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.')
    if (!steps && this.isAncestor(target, original)) return { status: 'up-to-date', conflicts: [] }
    const todo = (steps ?? this.rebaseSteps(onto)).filter(step => step.action !== 'drop')
    if (todo[0]?.action === 'squash' || todo[0]?.action === 'fixup') throw new GitError(`error: cannot '${todo[0].action}' without a previous commit`)
    this.replaceFiles(this.tree(original), this.tree(target), 'rebase')
    this.moveTip(target, `rebase (start): checkout ${onto}`)
    this.operation = { kind: 'rebase', original, message: '', todo }
    return this.runRebase()
  }
  private runRebase(): { status: 'done' | 'conflict'; conflicts: string[] } {
    const operation = this.operation!
    while (operation.todo!.length) {
      const step = operation.todo!.shift()!, commit = this.getCommit(step.hash)!
      const previous = this.getCommit(this.tip)!
      operation.amend = step.action === 'squash' || step.action === 'fixup'
      operation.message = step.newMessage
        ?? (step.action === 'squash' ? `${previous.message}\n\n${commit.message}` : operation.amend ? previous.message : commit.message)
      const conflicts = this.applyChange(this.filesAt(commit.parent), this.filesAt(step.hash), `${shortHash(step.hash)} (${firstLine(commit.message)})`, 'rebase')
      if (conflicts.length) return { status: 'conflict', conflicts }
      this.commitRebaseStep()
    }
    this.operation = null
    this.reflog.unshift({ hash: this.tip!, note: 'rebase (finish)' })
    return { status: 'done', conflicts: [] }
  }
  private commitRebaseStep() {
    const { message, amend } = this.operation!
    // A change that is already in the new base leaves nothing to commit, and Git skips it.
    if (amend || this.status().staged.length) this.commit(message, { amend })
  }

  continueOperation(kind: Operation['kind']): { status: 'done' | 'conflict'; conflicts: string[] } {
    if (this.operation?.kind !== kind) throw new GitError(`fatal: no ${kind} in progress`)
    if (this.unmerged.size) throw new GitError(`${[...this.unmerged].map(path => `${path}: needs merge`).join('\n')}\nYou must edit all merge conflicts and then\nmark them as resolved using git add`)
    if (kind === 'rebase') {
      this.commitRebaseStep()
      return this.runRebase()
    }
    this.commit(this.operation.message)
    return { status: 'done', conflicts: [] }
  }
  abortOperation(kind: Operation['kind']) {
    if (this.operation?.kind !== kind) throw new GitError(kind === 'merge' ? 'fatal: There is no merge to abort (MERGE_HEAD missing).' : `fatal: no ${kind} in progress`)
    this.reset('hard', this.operation.original)
  }

  // ── Stash ───────────────────────────────────────────────────────────────────
  /** Sets the uncommitted changes aside. Returns the entry's title, or null when there are none. */
  stash({ message, untracked = false }: { message?: string; untracked?: boolean } = {}): string | null {
    if (!this.tip) throw new GitError('You do not have the initial commit yet')
    const extra = untracked ? this.status().untracked : []
    if (this.isClean && !extra.length) return null
    const kept = [...this.index.keys(), ...extra].filter(path => this.workingDir.has(path))
    const on = this.isDetached ? '(no branch)' : this.head
    const title = message ? `On ${on}: ${message}` : `WIP on ${on}: ${shortHash(this.tip)} ${firstLine(this.getCommit(this.tip)!.message)}`
    this.stashes.unshift({ message: title, base: this.filesAt(this.tip), files: new Map(kept.map(path => [path, this.readFile(path)])), untracked: extra })
    for (const path of extra) this.deleteFile(path)
    this.overwriteWorkingFiles(this.tree(this.tip))
    this.index = this.tree(this.tip)
    return title
  }
  applyStash(position = 0, { drop = false } = {}): string[] {
    const stash = this.stashes[position]
    if (!stash) throw new GitError(this.stashes.length ? `error: stash@{${position}} is not a valid reference` : 'No stash entries found.')
    const conflicts = this.applyChange(stash.base, stash.files, 'Stashed changes', 'merge', 'Updated upstream')
    // The changes come back as edits, not staged. New files that were staged stay staged, as in Git.
    for (const [path, hash] of this.tree(this.tip)) this.index.set(path, hash)
    for (const path of stash.untracked) this.index.delete(path)
    if (drop && !conflicts.length) this.stashes.splice(position, 1)
    return conflicts
  }
  dropStash(position = 0) {
    if (!this.stashes[position]) throw new GitError(`error: stash@{${position}} is not a valid reference`)
    this.stashes.splice(position, 1)
  }

  // ── The simulated server ────────────────────────────────────────────────────
  fetch(): { name: string; from?: string; to: string }[] {
    const updates = Object.entries(this.server)
      .map(([name, to]) => ({ name, from: this.remoteBranches[`origin/${name}`] as string | undefined, to }))
      .filter(update => update.from !== update.to)
    for (const { name, to } of updates) this.remoteBranches[`origin/${name}`] = to
    return updates
  }
  /** `named`: the remote and branch were given (`git push origin x`), which works without an
   *  upstream and, as in Git, doesn't set one; only -u does. */
  push(name = this.head, { setUpstream = false, force = false, named = false } = {}): { from?: string; to: string } {
    const to = this.branches[name]
    if (!to) throw new GitError(`error: src refspec ${name} does not match any`)
    if (!setUpstream && !named && !this.upstream.has(name)) {
      throw new GitError(`fatal: The current branch ${name} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${name}`)
    }
    const from = this.server[name] as string | undefined
    if (from && !force && !this.isAncestor(from, to)) {
      throw new GitError(` ! [rejected]        ${name} -> ${name} (fetch first)\nerror: failed to push some refs to 'origin'\nhint: Updates were rejected because the remote contains work that you do not have locally.\nhint: Use 'git pull' before pushing again.`)
    }
    if (setUpstream) this.upstream.add(name)
    this.server[name] = to
    this.remoteBranches[`origin/${name}`] = to
    return { from, to }
  }
  /** A teammate pushes a commit to main on the server, so there is something to fetch. */
  teammatePush(): string {
    const parent = this.server.main ?? this.branches.main ?? null
    const entries = this.tree(parent), notes = entries.get('team-notes.txt')
    const lines = notes ? this.blob(notes).split('\n') : []
    lines.push(`Note ${lines.length + 1} from a teammate`)
    entries.set('team-notes.txt', this.store({ type: 'blob', data: lines.join('\n') }))
    this.server.main = this.writeCommit(`Add team note ${lines.length}`, parent, entries, { author: 'Teammate <teammate@opencalc.io>' })
    return this.server.main
  }

  // ── Bisect ──────────────────────────────────────────────────────────────────
  startBisect() { this.bisect = { original: this.head, good: new Set(), bad: null } }
  /** Marks a commit, then checks out the middle of what is left. `found` is the first bad commit. */
  /** skip: this commit can't be tested; bisect picks another. `candidates`: only skipped commits are left. */
  markBisect(mark: 'good' | 'bad' | 'skip', name = 'HEAD'): { found?: string; left?: number; candidates?: string[] } {
    if (!this.bisect) throw new GitError('You need to start by "git bisect start"')
    const hash = this.resolve(name)
    if (mark === 'good') this.bisect.good.add(hash)
    else if (mark === 'bad') this.bisect.bad = hash
    else (this.bisect.skipped ??= new Set()).add(hash)
    if (!this.bisect.bad || !this.bisect.good.size) return {}
    const known = new Set(this.reachable([...this.bisect.good]).map(commit => commit.hash))
    const suspects = this.reachable([this.bisect.bad]).filter(commit => !known.has(commit.hash))
    if (suspects.length <= 1) return { found: suspects[0]?.hash ?? this.bisect.bad }
    const skipped = this.bisect.skipped ?? new Set<string>()
    // The bad commit itself is known; only the others can still be tested.
    const testable = suspects.filter(c => c.hash !== this.bisect!.bad && !skipped.has(c.hash))
    if (!testable.length) {
      const left = suspects.filter(c => c.hash === this.bisect!.bad || skipped.has(c.hash))
      return left.length === 1 ? { found: left[0].hash } : { candidates: left.map(c => c.hash) }
    }
    const middle = suspects[Math.floor(suspects.length / 2)]
    const next = testable.includes(middle) ? middle : testable.reduce((best, c) => Math.abs(suspects.indexOf(c) - suspects.indexOf(middle)) < Math.abs(suspects.indexOf(best) - suspects.indexOf(middle)) ? c : best)
    this.checkout(next.hash)
    return { left: Math.floor((suspects.length - 1) / 2) }
  }
  endBisect() {
    if (!this.bisect) throw new GitError('We are not bisecting.')
    const { original } = this.bisect
    this.bisect = null
    this.checkout(original)
  }
}
