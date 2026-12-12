// The code editor: F5 runs the project, Ctrl+Enter runs the %% section the
// cursor is in, and an error line is underlined with its message.
import { useEffect, useRef } from 'react'
import Editor from '@monaco-editor/react'
import { setupOpenCalcMonaco } from '../../../utils/monacoThemes.js'

export interface EditorError { line: number; message: string }

interface Props {
  path: string
  value: string
  onChange: (text: string) => void
  /** gets the editor's own text: a key pressed right after a paste can beat React's re-render */
  onRun: (text: string) => void
  onRunSection: (line: number, text: string) => void
  error: EditorError | null
  /** set to move the cursor to a line; `nonce` makes the same line jump twice */
  reveal: { line: number; nonce: number } | null
  dark: boolean
}

export default function EditorPane({ path, value, onChange, onRun, onRunSection, error, reveal, dark }: Props) {
  const editorRef = useRef<any>(null)
  const monacoRef = useRef<any>(null)
  // commands are bound once at mount, so they call through refs to stay current
  const runRef = useRef(onRun)
  const sectionRef = useRef(onRunSection)
  runRef.current = onRun
  sectionRef.current = onRunSection

  useEffect(() => {
    const editor = editorRef.current
    const monaco = monacoRef.current
    const model = editor?.getModel?.()
    if (!monaco || !model) return
    monaco.editor.setModelMarkers(model, 'openmat', error ? [{
      startLineNumber: error.line, endLineNumber: error.line, startColumn: 1, endColumn: model.getLineMaxColumn(error.line),
      message: error.message, severity: monaco.MarkerSeverity.Error,
    }] : [])
  }, [error, path, value])

  useEffect(() => {
    const editor = editorRef.current
    if (!editor || !reveal) return
    editor.revealLineInCenter(reveal.line)
    editor.setPosition({ lineNumber: reveal.line, column: 1 })
    editor.focus()
  }, [reveal])

  return (
    <Editor
      height="100%"
      path={path}
      beforeMount={setupOpenCalcMonaco}
      language={path.endsWith('.m') ? 'openmat' : 'plaintext'}
      theme={dark ? 'openmat-dark' : 'openmat-light'}
      value={value}
      onChange={v => onChange(v ?? '')}
      options={{
        minimap: { enabled: false },
        fontSize: 13,
        lineHeight: 20,
        scrollBeyondLastLine: false,
        automaticLayout: true,
        padding: { top: 8, bottom: 8 },
        ariaLabel: `Editor: ${path}`,
      }}
      onMount={(editor: any, monaco: any) => {
        editorRef.current = editor
        monacoRef.current = monaco
        editor.addCommand(monaco.KeyCode.F5, () => runRef.current(editor.getValue()))
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
          sectionRef.current(editor.getPosition()?.lineNumber ?? 1, editor.getValue())
        })
      }}
    />
  )
}
