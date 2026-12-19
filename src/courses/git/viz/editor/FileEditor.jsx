// The middle of the editor: the open file, with line numbers.

export default function FileEditor({ workspace }) {
  const { activeFile: file, text, unsaved, markOf, save, type } = workspace
  if (!file) return <div className="flex flex-1 items-center justify-center text-sm text-app-muted">Select a file to edit</div>

  const isUnsaved = unsaved.has(file)
  const isModified = markOf(file)?.letter === 'M'
  return (
    <div className="flex min-w-0 flex-1 flex-col bg-app-panel">
      <div className="flex items-center border-b border-app-line bg-app-sunk">
        <div className={`flex items-center gap-2 border-t-2 border-app-accent bg-app-panel px-4 py-1.5 text-xs ${isModified ? 'text-app-warn' : 'text-app-text'}`}>
          <span>{file}</span>
          {isUnsaved && <span className="h-2 w-2 flex-shrink-0 rounded-full bg-app-muted" title="Unsaved — Ctrl+S to save" />}
          {!isUnsaved && isModified && <span className="h-2 w-2 flex-shrink-0 rounded-full bg-app-warn" />}
        </div>
        {isUnsaved && (
          <button onClick={() => save(file)} title="Save (Ctrl+S)" className="ml-auto mr-3 rounded px-2 py-0.5 text-[10px] font-medium text-app-accent hover:bg-app-accent-soft">Save</button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="flex min-h-full">
          <div className="min-w-[2.5rem] select-none border-r border-app-line py-3 pl-2 pr-3 text-right text-xs leading-6 text-app-muted">
            {text.split('\n').map((_, i) => <div key={i} className="h-6">{i + 1}</div>)}
          </div>
          {/* As tall as its text, so that the numbers and the text scroll together. */}
          <textarea aria-label={`Text of ${file}`} value={text} onChange={event => type(event.target.value)} spellCheck={false} wrap="off"
            style={{ fontFamily: 'inherit', minHeight: `${text.split('\n').length * 1.5 + 1.5}rem` }}
            className="min-w-0 flex-1 resize-none bg-transparent p-3 text-sm leading-6 text-app-text outline-none" />
        </div>
      </div>
    </div>
  )
}
