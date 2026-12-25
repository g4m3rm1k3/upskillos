// Code surfaces: the learner's project files in Monaco, and read-only highlighted code with optional
// highlighted lines (the lines a step adds to a function the learner already has).
import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import Prism from '../../utils/prism.js'
import { setupOpenCalcMonaco } from '../../utils/monacoThemes.js'

const TOKENS = {
  dark: { comment: '7f8796', keyword: 'f472b6', number: 'fdba74', string: '86efac', identifier: 'e5e7eb', delimiter: '9ca3af' },
  light: { comment: '8a8f98', keyword: 'be185d', number: 'c2410c', string: '15803d', identifier: '1f2937', delimiter: '6b7280' },
}

export function defineThemes(monaco) {
  setupOpenCalcMonaco(monaco)
  monaco.languages.typescript?.javascriptDefaults?.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false })
  for (const [mode, colors] of Object.entries(TOKENS)) {
    monaco.editor.defineTheme(`gr-${mode}`, {
      base: mode === 'dark' ? 'vs-dark' : 'vs', inherit: true,
      rules: Object.entries(colors).map(([token, foreground]) => ({ token, foreground, ...(token === 'comment' && { fontStyle: 'italic' }) })),
      colors: mode === 'dark'
        ? { 'editor.background': '#12141a', 'editor.foreground': '#e5e7eb', 'editorLineNumber.foreground': '#4b5263', 'editor.lineHighlightBackground': '#1b1e27' }
        : { 'editor.background': '#fbfbfa', 'editor.foreground': '#1f2937', 'editorLineNumber.foreground': '#b4b8c0', 'editor.lineHighlightBackground': '#f3f4f6' },
    })
  }
}

/** The project editor fills its pane. Ctrl/Cmd + Enter runs the checks. */
export function ProjectEditor({ path, code, onChange, onRun, dark }) {
  const run = useRef(onRun)
  run.current = onRun
  return <Editor height="100%" language="javascript" path={path} value={code} theme={dark ? 'gr-dark' : 'gr-light'}
    beforeMount={defineThemes} onChange={value => onChange(value ?? '')}
    onMount={(editor, monaco) => {
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => run.current())
      // Tab indents code here, so Escape is the keyboard way out: it moves focus to the Run button.
      editor.addCommand(monaco.KeyCode.Escape, () => editor.getContainerDomNode().closest('.gr-bench')?.querySelector('.gr-bench-actions button')?.focus(), '!suggestWidgetVisible && !findWidgetVisible && !parameterHintsVisible')
    }}
    loading={<pre className="gr-code gr-editor-loading">{code}</pre>}
    options={{ ariaLabel: `${path}, a file in your project. Ctrl+Enter runs the checks; Escape leaves the editor.`, minimap: { enabled: false }, fontSize: 13.5, lineHeight: 21, fontFamily: "'JetBrains Mono', 'Cascadia Code', ui-monospace, monospace", padding: { top: 10, bottom: 10 }, scrollBeyondLastLine: false, automaticLayout: true, tabSize: 2, overviewRulerLanes: 0, scrollbar: { verticalScrollbarSize: 8 }, wordWrap: 'off' }} />
}

const highlight = code => Prism.highlight(code, Prism.languages.javascript, 'javascript')

/** Read-only code. `marked` is a Set of line indexes to highlight as new. */
export function CodeView({ code, inline = false, label, copy = false, marked }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 1400); return () => clearTimeout(t) }, [copied])
  if (inline) return <code className="gr-code gr-code-inline" dangerouslySetInnerHTML={{ __html: highlight(code) }} />
  return <div className="gr-code-block">
    {copy && <button type="button" className="gr-copy" onClick={() => navigator.clipboard?.writeText(code).then(() => setCopied(true), () => {})}>{copied ? 'Copied' : 'Copy'}</button>}
    <pre className="gr-code" aria-label={label}>{code.split('\n').map((line, i) => <span key={i} className={marked?.has(i) ? 'gr-line gr-line-new' : 'gr-line'} dangerouslySetInnerHTML={{ __html: highlight(line) || ' ' }} />)}</pre>
  </div>
}
