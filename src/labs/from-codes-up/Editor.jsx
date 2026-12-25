// The project editor: Monaco with a model for every file, so Go to Definition (F12) and Find All
// References (Shift+F12) work across the whole project, and a definition in another file opens that file.
import { useEffect, useRef } from 'react'
import Editor from '@monaco-editor/react'
import { defineThemes } from '../grapher-lab/code.jsx'
import { FILES } from './project.js'

const NAMES = new Set(FILES.map(f => f.name))
// Monaco has one opener for the whole page; it calls whichever editor is showing.
let openFile = null
let openerReady = false

function syncModels(monaco, files, active) {
  for (const { name } of FILES) {
    if (name === active) continue // the editor itself keeps the open file
    const uri = monaco.Uri.parse(name), text = files[name] ?? ''
    const model = monaco.editor.getModel(uri)
    if (!model) monaco.editor.createModel(text, 'javascript', uri)
    else if (model.getValue() !== text) model.setValue(text)
  }
}

/** `reveal` is { file, line, column } to move to once `path` shows that file. */
export default function FilesEditor({ files, path, onChange, onRun, onOpen, reveal, dark }) {
  const monacoRef = useRef(null), editorRef = useRef(null), run = useRef(onRun)
  run.current = onRun
  openFile = onOpen
  useEffect(() => { if (monacoRef.current) syncModels(monacoRef.current, files, path) }, [files, path])
  useEffect(() => {
    const editor = editorRef.current
    if (!editor || !reveal || reveal.file !== path) return
    const id = setTimeout(() => {
      editor.setPosition({ lineNumber: reveal.line, column: reveal.column ?? 1 })
      editor.revealLineInCenter(reveal.line)
      editor.focus()
    }, 0)
    return () => clearTimeout(id)
  }, [reveal, path])

  return <Editor height="100%" language="javascript" path={path} value={files[path] ?? ''} theme={dark ? 'gr-dark' : 'gr-light'}
    beforeMount={defineThemes} onChange={value => onChange(path, value ?? '')}
    onMount={(editor, monaco) => {
      monacoRef.current = monaco; editorRef.current = editor
      syncModels(monaco, files, path)
      if (!openerReady && monaco.editor.registerEditorOpener) {
        monaco.editor.registerEditorOpener({
          openCodeEditor(_source, resource, selection) {
            const name = resource.path.replace(/^\//, '')
            if (!NAMES.has(name) || !openFile) return false
            const at = selection && ('startLineNumber' in selection ? { line: selection.startLineNumber, column: selection.startColumn } : { line: selection.lineNumber, column: selection.column })
            openFile(name, at)
            return true
          },
        })
        openerReady = true
      }
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => run.current())
      // Tab indents code here, so Escape is the keyboard way out: it moves focus to the Run button.
      editor.addCommand(monaco.KeyCode.Escape, () => editor.getContainerDomNode().closest('.gr-bench')?.querySelector('.gr-bench-actions button')?.focus(), '!suggestWidgetVisible && !findWidgetVisible && !parameterHintsVisible && !referenceSearchVisible')
    }}
    loading={<pre className="gr-code gr-editor-loading">{files[path] ?? ''}</pre>}
    options={{ ariaLabel: `${path}, a file in your project. Ctrl+Enter runs the checks; F12 goes to a definition, Shift+F12 lists every use; Escape leaves the editor.`, minimap: { enabled: false }, fontSize: 13.5, lineHeight: 21, fontFamily: "'JetBrains Mono', 'Cascadia Code', ui-monospace, monospace", padding: { top: 10, bottom: 10 }, scrollBeyondLastLine: false, automaticLayout: true, tabSize: 2, overviewRulerLanes: 0, scrollbar: { verticalScrollbarSize: 8 }, wordWrap: 'off' }} />
}
