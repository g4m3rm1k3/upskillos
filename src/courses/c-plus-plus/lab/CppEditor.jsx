import Editor from '@monaco-editor/react'
import { useEffect, useRef } from 'react'
import { useEditorTheme } from '../../../hooks/useEditorTheme.js'

const LINE = 19
const CTRL_ENTER = 2048 | 3   // Monaco's numbers for Ctrl (or ⌘) and Enter
const OPTIONS = {
  fontSize: 13,
  lineHeight: LINE,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  padding: { top: 10, bottom: 10 },
  acceptSuggestionOnEnter: 'off',
  scrollbar: { alwaysConsumeMouseWheel: false },   // at its end, the page scrolls on
}

/** A code editor as tall as its code, within limits. Ctrl+Enter runs. */
export default function CppEditor({ label, language = 'cpp', code, onChange, onRun }) {
  const theme = useEditorTheme()
  const run = useRef(onRun)
  useEffect(() => { run.current = onRun })   // Monaco keeps the first command it was given
  const lines = Math.min(32, Math.max(8, code.split('\n').length + 1))
  return (
    <Editor
      {...theme}
      height={lines * LINE + 20}
      language={language}
      value={code}
      onChange={(text) => onChange(text ?? '')}
      onMount={(editor) => editor.addCommand(CTRL_ENTER, () => run.current?.())}
      options={{ ...OPTIONS, ariaLabel: label }}
    />
  )
}
