// The editor's right column: the commit box, branches to merge, the changed files and the history.
import { useState } from 'react'
import CommitGraph from './CommitGraph.jsx'

const TITLE = 'text-[9px] uppercase tracking-widest text-app-muted'

export default function SourceControl({ workspace, showBranching }) {
  const { git, history, goTo, visitCommit, flashHash, otherBranches } = workspace
  const branchesWithCommits = Object.keys(git.branches).filter(name => git.branches[name])
  return (
    <div className="flex w-60 flex-shrink-0 flex-col border-l border-app-line bg-app-sunk">
      <div className="flex items-center justify-between border-b border-app-line px-3 py-2">
        <span className={`font-bold ${TITLE}`}>Source Control</span>
        <span className="text-[9px] text-app-muted">git</span>
      </div>
      <CommitBox workspace={workspace} />
      {showBranching && otherBranches.length > 0 && <MergeList workspace={workspace} />}
      <ChangeList workspace={workspace} />
      <div className="flex-1 overflow-auto">
        <div className={`px-3 pb-1 pt-2 font-bold ${TITLE}`}>Git Graph</div>
        {git.isDetached && branchesWithCommits.map(name => (
          <button key={name} onClick={() => goTo(name)} className="mx-3 mb-1 block rounded border border-app-ok px-2 py-1 text-[10px] font-bold text-app-ok">↩ Return to {name}</button>
        ))}
        {history.length
          ? <CommitGraph git={git} commits={history} flashHash={flashHash} onVisit={visitCommit} />
          : <div className="px-3 pb-2 text-[10px] text-app-muted">No commits yet.</div>}
      </div>
    </div>
  )
}

function CommitBox({ workspace }) {
  const { canCommit, commit, error } = workspace
  const [message, setMessage] = useState('')
  const send = () => { if (commit(message)) setMessage('') }
  return (
    <div className="border-b border-app-line p-3">
      <input type="text" placeholder="Message (Enter to commit)" value={message}
        onChange={event => setMessage(event.target.value)} onKeyDown={event => event.key === 'Enter' && send()}
        className="mb-2 w-full rounded border border-app-line bg-transparent px-2 py-1 text-xs text-app-text placeholder-app-muted outline-none focus:border-app-accent" />
      <button onClick={send} disabled={!canCommit}
        className={`w-full rounded py-1.5 text-xs font-bold ${canCommit ? 'bg-app-accent text-app-on-accent' : 'cursor-not-allowed bg-app-line text-app-muted'}`}>
        ✓ Commit
      </button>
      {error && <div role="alert" className="mt-1 whitespace-pre-wrap text-[10px] text-app-error">{error}</div>}
    </div>
  )
}

function MergeList({ workspace }) {
  const { git, otherBranches, merge, mergeError } = workspace
  return (
    <div className="flex-shrink-0 border-b border-app-line px-3 py-1.5">
      {mergeError && <div role="alert" className="mb-1 text-[10px] text-app-error">{mergeError}</div>}
      {otherBranches.map(name => (
        <div key={name} className="flex items-center gap-1 py-0.5">
          <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-app-warn" />
          <span className="truncate text-[10px] text-app-muted">{name}</span>
          <button onClick={() => merge(name)} title={`Merge ${name} into ${git.head}`}
            className="ml-auto flex-shrink-0 rounded px-1.5 py-0.5 text-[9px] text-app-ok hover:bg-app-accent-soft">↓ merge</button>
        </div>
      ))}
    </div>
  )
}

function ChangeList({ workspace }) {
  const { unsaved, changes, staged, save, stage, restore } = workspace
  if (!unsaved.size && !changes.length && !staged.length) return null
  return (
    <div className="max-h-36 flex-shrink-0 overflow-auto border-b border-app-line px-3 py-2">
      <FileGroup title="Unsaved" files={[...unsaved.keys()].map(file => ({ file }))}>
        {({ file }) => <SmallButton title={`Save ${file}`} onClick={() => save(file)}>Save</SmallButton>}
      </FileGroup>
      <FileGroup title="Changes" files={changes}>
        {({ file, letter, canRestore, canStage }) => (
          <>
            {canRestore && <SmallButton title={letter === 'D' ? 'Restore file' : 'Discard changes (git restore)'} onClick={() => restore(file)}>↩</SmallButton>}
            {canStage && <SmallButton title="Stage this file" onClick={() => stage(file)}>+</SmallButton>}
          </>
        )}
      </FileGroup>
      <FileGroup title="Staged" files={staged.map(entry => ({ ...entry, color: 'var(--app-ok)' }))} />
    </div>
  )
}

function FileGroup({ title, files, children }) {
  if (!files.length) return null
  return (
    <div className="mb-1">
      <div className={`mb-1 ${TITLE}`}>{title}</div>
      {files.map(entry => (
        <div key={entry.file} className="flex items-center gap-1 py-0.5 text-app-text" style={{ color: entry.color }}>
          <span className={`flex-1 truncate text-[11px] ${entry.letter === 'D' ? 'line-through' : ''}`}>{entry.file}</span>
          {entry.letter && <span className="text-[9px] font-bold">{entry.letter}</span>}
          {children?.(entry)}
        </div>
      ))}
    </div>
  )
}

const SmallButton = props => <button {...props} className="rounded px-1 py-0.5 text-[10px] text-app-accent hover:bg-app-accent-soft" />
