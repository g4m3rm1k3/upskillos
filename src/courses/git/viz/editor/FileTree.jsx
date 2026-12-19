// The editor's left column: the branch, and the files with their Git letters.
import { useState } from 'react'
import FileMenu from './FileMenu.jsx'

export default function FileTree({ workspace, label, showBranching }) {
  const [menu, setMenu] = useState(null)   // { x, y, file }
  const [renaming, setRenaming] = useState(null)
  return (
    <div className="flex w-44 flex-shrink-0 flex-col border-r border-app-line bg-app-sunk">
      <div className="border-b border-app-line px-3 py-2">
        <div className="truncate text-[9px] font-bold uppercase tracking-widest text-app-muted">{label}</div>
        <BranchPicker workspace={workspace} showBranching={showBranching} />
      </div>
      <div className="px-3 pb-0.5 pt-2 text-[9px] font-bold uppercase tracking-widest text-app-muted">Explorer</div>
      <div className="flex-1 overflow-auto">
        {workspace.files.map(file => (renaming === file
          ? <NameInput key={file} name={file} onDone={(name) => { workspace.rename(file, name); setRenaming(null) }} />
          : (
            <FileRow key={file} file={file} workspace={workspace}
              onMenu={(event) => { event.preventDefault(); setMenu({ x: event.clientX, y: event.clientY, file }) }} />
          )))}
      </div>
      {menu && (
        <FileMenu x={menu.x} y={menu.y} isDeleted={!workspace.git.workingDir.has(menu.file)}
          onRename={() => setRenaming(menu.file)} onDelete={() => workspace.remove(menu.file)} onRestore={() => workspace.restore(menu.file)}
          onClose={() => setMenu(null)} />
      )}
    </div>
  )
}

function BranchPicker({ workspace, showBranching }) {
  const [isNaming, setIsNaming] = useState(false)
  const { git, goTo, createBranch } = workspace
  const branches = Object.keys(git.branches)
  const color = git.isDetached ? 'text-app-warn' : 'text-app-ok'
  return (
    <>
      <div className="mt-0.5 flex items-center gap-1">
        <div className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${git.isDetached ? 'bg-app-warn' : 'bg-app-ok'}`} />
        {showBranching && branches.length > 1 && !git.isDetached ? (
          <select aria-label="Branch" value={git.head} onChange={event => goTo(event.target.value)}
            className={`min-w-0 flex-1 cursor-pointer bg-transparent text-[10px] outline-none ${color}`}>
            {branches.map(name => <option key={name} value={name} className="bg-app-sunk">{name}</option>)}
          </select>
        ) : (
          <span className={`flex-1 truncate text-[10px] ${color}`}>{git.isDetached ? `${git.head.slice(0, 7)} (detached)` : git.head}</span>
        )}
        {showBranching && !isNaming && !git.isDetached && (
          <button onClick={() => setIsNaming(true)} className="flex-shrink-0 px-0.5 text-[11px] leading-none text-app-muted hover:text-app-text" title="New branch">+</button>
        )}
      </div>
      {showBranching && isNaming && (
        <NameInput name="" placeholder="branch-name" onDone={(name) => { if (!name.trim() || createBranch(name.trim())) setIsNaming(false) }} />
      )}
    </>
  )
}

/** Enter, or leaving the field, accepts the name. Escape gives an empty one, which changes nothing. */
function NameInput({ name, placeholder, onDone }) {
  const [text, setText] = useState(name)
  const onKeyDown = (event) => {
    if (event.key === 'Enter') onDone(text)
    if (event.key === 'Escape') onDone('')
  }
  return (
    <input autoFocus aria-label={placeholder ?? `New name for ${name}`} placeholder={placeholder}
      value={text} onChange={event => setText(event.target.value)} onKeyDown={onKeyDown} onBlur={() => onDone(text)}
      className="my-0.5 w-full rounded border border-app-accent bg-app-panel px-1 py-0.5 text-xs text-app-text outline-none" />
  )
}

function FileRow({ file, workspace, onMenu }) {
  const mark = workspace.markOf(file)
  const isGone = !workspace.git.workingDir.has(file)
  return (
    <button onClick={() => !isGone && workspace.openFile(file)} onContextMenu={onMenu} style={{ color: mark?.color }}
      className={`flex w-full min-w-0 items-center gap-2 px-3 py-1 text-left text-app-text ${file === workspace.activeFile ? 'bg-app-accent-soft' : ''}`}>
      <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" className="flex-shrink-0" opacity={isGone ? 0.4 : 0.6}>
        <path d="M13.71 4.29l-3-3A1 1 0 0 0 10 1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5a1 1 0 0 0-.29-.71zM13 14H4V2h6v3h3v9z" />
      </svg>
      <span className={`truncate text-xs ${isGone ? 'line-through' : ''}`}>{file}</span>
      <span className="ml-auto flex flex-shrink-0 items-center gap-1">
        {workspace.unsaved.has(file) && <span className="h-1.5 w-1.5 rounded-full bg-app-muted" title="Unsaved" />}
        {mark && <span className="text-[9px] font-bold">{mark.letter}</span>}
      </span>
    </button>
  )
}
