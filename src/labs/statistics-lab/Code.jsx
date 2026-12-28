// Python code surfaces: an editable Monaco editor in the app's editor theme, a read-only highlighted
// view, and the output of a run (printed text, the last value, matplotlib figures, check results).
import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import Prism from '../../utils/prism.js'
import 'prismjs/components/prism-python'
import { setupOpenCalcMonaco } from '../../utils/monacoThemes.js'
import { useGlobalTheme } from '../../context/ThemeContext.jsx'

// The editor grows with its content; Ctrl/Cmd + Enter runs, through a ref so the binding never goes stale.
export function PyEditor({ label, code, onChange, onRun, disabled, fill = false }) {
  const { themeStyles, isDarkGlobal } = useGlobalTheme()
  const [height, setHeight] = useState(Math.max(6, code.split('\n').length + 1) * 21 + 24)
  const run = useRef(onRun)
  run.current = disabled ? () => {} : onRun
  return <div className="st-editor">
    <div className="st-editor-bar"><span>{label}</span><kbd>Ctrl ↵ runs</kbd></div>
    <Editor height={fill ? '100%' : `${Math.min(height, 560)}px`} language="python" value={code}
      theme={themeStyles?.monaco ?? (isDarkGlobal ? 'open-calc-dark' : 'open-calc-light')}
      beforeMount={setupOpenCalcMonaco} onChange={value => onChange(value ?? '')}
      onMount={(editor, monaco) => {
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => run.current())
        if (!fill) editor.onDidContentSizeChange(event => setHeight(event.contentHeight + 4))
      }}
      loading={<pre className="st-code">{code}</pre>}
      options={{ ...(fill && { wordWrap: 'on', lineNumbersMinChars: 3, stickyScroll: { enabled: false } }), ariaLabel: label, minimap: { enabled: false }, fontSize: 13.5, lineHeight: 21, padding: { top: 12, bottom: 12 }, scrollBeyondLastLine: false, automaticLayout: true, tabSize: 4, overviewRulerLanes: 0, scrollbar: { alwaysConsumeMouseWheel: false, verticalScrollbarSize: 8 } }} />
  </div>
}

export function CodeView({ code, inline = false, label }) {
  const html = Prism.highlight(code, Prism.languages.python, 'python')
  if (inline) return <code className="st-inline-code" dangerouslySetInnerHTML={{ __html: html }} />
  return <pre className="st-code" aria-label={label}><code dangerouslySetInnerHTML={{ __html: html }} /></pre>
}

/** What a run printed and drew. `result` is runPython's answer, or null before the first run. */
export function Output({ result, running, empty = 'Run the code to see what it prints and draws.' }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!running) { setSlow(false); return }
    const t = setTimeout(() => setSlow(true), 2500)
    return () => clearTimeout(t)
  }, [running])
  if (running) return <div className="st-output" aria-busy="true"><div className="st-output-empty"><p>{slow ? 'Starting Python and loading pandas and matplotlib. The first run takes a few seconds; later runs are quick.' : 'Running…'}</p></div></div>
  if (!result) return <div className="st-output"><div className="st-output-empty"><p>{empty}</p></div></div>
  const allPass = result.checks?.length && result.checks.every(c => c.pass)
  return <div className="st-output" role="status">
    {result.checks && <div className={`st-feedback ${allPass ? 'st-good' : 'st-bad'}`}>
      <strong>{allPass ? 'All checks passed.' : 'Not yet: keep going.'}</strong>
      <ul className="st-checks">{result.checks.map((c, i) => <li key={i} className={c.pass ? 'st-pass' : 'st-fail'}><span aria-hidden="true">{c.pass ? '✓' : '○'}</span><span><strong>{c.name}</strong>{c.pass ? '' : `: ${c.message}`}</span></li>)}</ul>
    </div>}
    {result.error && <pre className="st-console st-err" aria-label="Python error">{result.error}</pre>}
    {result.figures?.map((png, i) => <img key={i} className="st-figure" src={`data:image/png;base64,${png}`} alt={result.figureAlts?.[i] || 'A matplotlib figure'} />)}
    {result.output && <pre className="st-console" aria-label="Printed output">{result.output.trimEnd()}</pre>}
    {result.value && <pre className="st-console" aria-label="Value of the last line">{result.value}</pre>}
    {!result.error && !result.output && !result.value && !result.figures?.length && <p className="st-muted">The code ran and printed nothing. Use print(...) to show a value.</p>}
  </div>
}
