import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { useEditorTheme } from '../../../hooks/useEditorTheme.js'
import { newLines } from '../../../reference/style-a-page-data.js'
import { FILE_COLOR, FILES, tabClass } from './ui.jsx'
import './CodePane.css'

/**
 * HTML, CSS and JavaScript in one editor. `mark` is what the last change is compared with: { base, broken },
 * and the lines that are new since then turn green (red for a deliberate mistake).
 */
export default function CodePane({ draftKey, files, tab, onTab, onType, mark, children }) {
  const editorTheme = useEditorTheme()
  const [editor, setEditor] = useState(null)
  const code = files[tab]

  // When a button changes the code, the editor reports that too, through the handler from the render before.
  // Reading the newest code here is what tells it apart from typing.
  const live = useRef({ code, onType })
  useLayoutEffect(() => { live.current = { code, onType } })
  const onChange = useCallback((next = '') => { if (next !== live.current.code) live.current.onType(next) }, [])

  useEffect(() => {
    if (!editor || !mark) return
    const lines = newLines(mark.base[tab], code)
    const name = mark.broken ? 'code-line-broken' : 'code-line-new'
    const marks = editor.createDecorationsCollection(lines.map(line => ({
      range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 },
      options: { isWholeLine: true, className: name, linesDecorationsClassName: `${name}-edge` },
    })))
    // Typing keeps its own place on the screen; a button has to show where the line went.
    if (lines.length && !mark.typed) editor.revealLinesInCenterIfOutsideViewport(lines[0], lines.at(-1))
    return () => marks.clear()
  }, [editor, mark, tab, code])

  return (
    <section aria-label="Code" className="style-page-code flex flex-col border-r border-app-line bg-app-panel">
      <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-app-line bg-app-sunk px-3 py-1.5">
        {Object.entries(FILES).map(([file, [label]]) => (
          <button key={file} type="button" aria-pressed={tab === file} onClick={() => onTab(file)} className={tabClass(tab === file)} style={{ borderBottom: `3px solid ${tab === file ? FILE_COLOR[file] : 'transparent'}` }}>{label}</button>
        ))}
        <span className="ml-auto flex items-center gap-2">
          {children}
        </span>
      </div>
      <div className="min-h-0 flex-1">
        <Editor
          height="100%"
          onMount={setEditor}
          path={`style-a-page/${draftKey}.${tab}`}
          language={FILES[tab][1]}
          {...editorTheme}
          value={code}
          onChange={onChange}
          options={{ occurrencesHighlight: 'off', fontSize: 14, minimap: { enabled: false }, wordWrap: 'on', scrollBeyondLastLine: false, automaticLayout: true, folding: false, tabSize: 2, padding: { top: 12 } }}
        />
      </div>
    </section>
  )
}
