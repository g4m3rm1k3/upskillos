import { useIsDark } from '../../utils/useIsDark.js'
import { useEditorTheme } from '../../hooks/useEditorTheme.js'
import { useLabDraft } from '../../hooks/useLabProgress.js'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import { SIM_TEMPLATES } from './simTemplates.js'
import SnippetLibraryModal from './SnippetLibraryModal.jsx'
import { Play, RotateCcw, ChevronDown, Terminal, Code2, X, Sun, Moon, ArrowLeft } from 'lucide-react'
import { buildSandbox } from '../../utils/simSandbox.js'

// ── Group templates ───────────────────────────────────────────────────────────
const GROUPS = ['Starter', 'Applied', 'Physics']

// ── Component ─────────────────────────────────────────────────────────────────
export default function SimLabPage() {
  const navigate = useNavigate()
  // The learner's version of each template, and which one they were on, stay after the lab closes.
  const [template, setTemplate]       = useLocalStorage('lab-place:sim-lab', SIM_TEMPLATES[0].key)
  const activeTpl = SIM_TEMPLATES.find(t => t.key === template) ?? SIM_TEMPLATES[0]
  const [code, setCode, startAgain]   = useLabDraft('sim-lab', activeTpl.key, activeTpl.code)
  const [logs, setLogs]               = useState([])
  const [consoleOpen, setConsoleOpen] = useState(false)
  const [snippetOpen, setSnippetOpen] = useState(false)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [ready, setReady]             = useState(false)
  const darkMode = useIsDark()
  const editorTheme = useEditorTheme()

  const iframeRef  = useRef(null)
  const logsEndRef = useRef(null)
  const srcdoc     = useRef(buildSandbox())

  useEffect(() => {
    document.title = 'Sim Lab — UpSkillOS'
    return () => { document.title = 'UpSkillOS' }
  }, [])

  // Forward messages from sandbox
  useEffect(() => {
    function onMsg({ data, source }) {
      if (!iframeRef.current || source !== iframeRef.current.contentWindow) return
      if (data?.type === 'sim_ready') setReady(true)
      if (data?.type === 'log') {
        const color = data.level === 'error' ? 'var(--app-error)' : data.level === 'warn' ? 'var(--app-warn)' : 'var(--app-text)'
        setLogs(prev => [...prev.slice(-199), { text: data.args.join(' '), color }])
      }
      if (data?.type === 'error') {
        setLogs(prev => [...prev.slice(-199), { text: data.message, color: 'var(--app-error)' }])
        setConsoleOpen(true)
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  // Sync theme to sandbox
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'theme', dark: darkMode }, '*')
  }, [darkMode, ready])

  // Auto-scroll console
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  const run = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'run', code, mode: activeTpl.mode || '3d' }, '*'
    )
  }, [code, activeTpl])

  const reset = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'reset' }, '*')
  }, [])

  // A template runs as soon as its code, or the learner's version of it, is in the editor.
  const runNext = useRef(false)
  useEffect(() => {
    if (!runNext.current) return undefined
    runNext.current = false
    const timer = setTimeout(run, 50)
    return () => clearTimeout(timer)
  }, [run])

  function pickTemplate(key) {
    const t = SIM_TEMPLATES.find(t => t.key === key)
    if (!t) return
    setTemplate(key)
    setTemplateOpen(false)
    if (key === activeTpl.key) run()
    else runNext.current = true
  }

  return (
    <div className={`flex flex-col h-full bg-app-bg text-app-text overflow-hidden select-none`}>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className={`flex items-center gap-2 px-3 py-2 bg-app-sunk border-b border-app-line shrink-0 flex-wrap`}>

        {/* Back to Labs */}
        <button
          onClick={() => navigate('/')}
          className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-semibold transition-colors border border-app-line-strong bg-app-panel hover:bg-app-accent-soft text-app-muted hover:text-app-text`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Labs
        </button>

        <div className={`w-px h-5 bg-app-line mx-0.5`} />

        <span className={`text-sm font-black tracking-wider text-app-text`}>SIM LAB</span>

        {/* Mode badge */}
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${
          activeTpl.mode === '2d' ? 'bg-app-panel text-app-ok' : 'bg-app-panel text-app-accent'
        }`}>
          {activeTpl.mode ?? '3d'}
        </span>

        {/* Template picker */}
        <div className="relative">
          <button
            onClick={() => setTemplateOpen(o => !o)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-app-line-strong bg-app-panel hover:bg-app-accent-soft text-xs font-semibold transition-colors`}
          >
            <span>{activeTpl.icon}</span>
            <span>{activeTpl.label}</span>
            <ChevronDown className="h-3 w-3 opacity-50" />
          </button>
          {templateOpen && (
            <div className={`absolute top-full left-0 mt-1 w-64 bg-app-sunk border-app-line border rounded-lg shadow-2xl z-50 py-1 overflow-y-auto max-h-80`}>
              {GROUPS.map(grp => {
                const items = SIM_TEMPLATES.filter(t => t.group === grp)
                return (
                  <div key={grp}>
                    <div className={`px-3 pt-2 pb-0.5 text-[10px] font-black uppercase tracking-widest text-app-muted`}>{grp}</div>
                    {items.map(t => (
                      <button
                        key={t.key}
                        onClick={() => pickTemplate(t.key)}
                        className={`w-full text-left px-3 py-2 text-xs transition-colors flex items-start gap-2 ${
                          t.key === template
                            ? 'text-app-accent bg-app-accent-soft'
                            : 'text-app-text hover:bg-app-accent-soft'
                        }`}
                      >
                        <span className="mt-0.5">{t.icon}</span>
                        <span>
                          <span className="font-semibold block">{t.label}</span>
                          <span className={`text-app-muted`}>{t.desc}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Run */}
        <button
          onClick={run}
          disabled={!ready}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-app-accent disabled:opacity-40 text-xs font-bold text-app-on-accent transition-colors"
        >
          <Play className="h-3.5 w-3.5" />
          Run
        </button>

        {/* Reset */}
        <button
          onClick={reset}
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md border border-app-line-strong bg-app-panel hover:bg-app-accent-soft text-xs font-semibold transition-colors`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>

        {code !== activeTpl.code && (
          <button
            onClick={() => { runNext.current = true; startAgain() }}
            className="px-2 py-1.5 rounded-md border border-app-line-strong bg-app-panel hover:bg-app-accent-soft text-xs font-semibold transition-colors"
          >
            Back to the original code
          </button>
        )}

        {/* Snippets */}
        <button
          onClick={() => setSnippetOpen(o => !o)}
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-semibold transition-colors ${
            snippetOpen
              ? 'bg-app-accent text-app-on-accent'
              : `border border-app-line-strong bg-app-panel hover:bg-app-accent-soft text-app-text`
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Snippets
        </button>

        <div className="flex-1" />

        {/* Console toggle */}
        <button
          onClick={() => setConsoleOpen(o => !o)}
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-semibold transition-colors ${
            consoleOpen
              ? 'bg-app-sunk text-app-text'
              : `border border-app-line-strong bg-app-panel hover:bg-app-accent-soft text-app-muted`
          }`}
        >
          <Terminal className="h-3.5 w-3.5" />
          Console
          {logs.length > 0 && (
            <span className="ml-1 rounded-full bg-app-accent text-app-on-accent text-[10px] w-4 h-4 flex items-center justify-center font-bold">
              {logs.length > 9 ? '9+' : logs.length}
            </span>
          )}
        </button>
      </div>

      {snippetOpen && <SnippetLibraryModal onClose={() => setSnippetOpen(false)} />}

      {/* ── Main split ─────────────────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0">

        {/* Editor + console */}
        <div className={`flex flex-col w-1/2 border-r border-app-line min-h-0`}>
          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              language="javascript"
              value={code}
              onChange={v => setCode(v ?? '')}
              {...editorTheme}
              options={{
                fontSize: 13,
                lineHeight: 20,
                fontFamily: '"Fira Code", "JetBrains Mono", monospace',
                fontLigatures: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 12, bottom: 12 },
                tabSize: 2,
                wordWrap: 'on',
                renderLineHighlight: 'gutter',
                smoothScrolling: true,
              }}
            />
          </div>

          {/* Console panel */}
          {consoleOpen && (
            <div className={`h-40 shrink-0 border-t border-app-line flex flex-col bg-app-panel`}>
              <div className={`flex items-center justify-between px-3 py-1 border-b border-app-line`}>
                <span className={`text-[10px] font-black uppercase tracking-widest text-app-muted`}>Console</span>
                <div className="flex gap-2">
                  <button onClick={() => setLogs([])} className={`text-[10px] text-app-muted hover:text-app-text`}>Clear</button>
                  <button onClick={() => setConsoleOpen(false)}><X className={`h-3 w-3 text-app-muted hover:text-app-text`} /></button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-1 font-mono text-[11px] space-y-0.5">
                {logs.length === 0
                  ? <span className="text-app-muted">No output yet — run a simulation to see logs.</span>
                  : logs.map((l, i) => <div key={i} style={{ color: l.color }}>{l.text}</div>)
                }
                <div ref={logsEndRef} />
              </div>
            </div>
          )}
        </div>

        {/* Sandbox iframe */}
        <div className={`flex-1 bg-app-panel relative`}>
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div className={`text-xs text-app-muted animate-pulse`}>Loading Three.js engine…</div>
            </div>
          )}
          <iframe
            ref={iframeRef}
            srcDoc={srcdoc.current}
            sandbox="allow-scripts"
            className="w-full h-full border-0"
            title="Simulation sandbox"
          />
        </div>
      </div>
    </div>
  )
}
