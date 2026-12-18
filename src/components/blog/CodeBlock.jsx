import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { useNavigate } from 'react-router-dom'
import { runCode, RUNNABLE_LANGS, WANDBOX_COMPILER, IMG_SENTINEL, IMG_SENTINEL_END } from '../../utils/codeRunner.js'
import { useGlobalTheme } from '../../context/ThemeContext.jsx'
import { setupOpenCalcMonaco } from '../../utils/monacoThemes.js'
import { LANG_LABEL, THEME_BG, CopyButton, HighlightedCode } from '../markdown/codeDisplay.jsx'
import CodeSettingsModal, { getCodeFontFamily, getCodeFontSize } from '../ui/CodeSettingsModal.jsx'
import { Settings } from 'lucide-react'

// ── "Open With" helpers — hand code off to a standalone lab via localStorage,
// mirroring the pattern MarkdownHub.jsx already uses for its own code blocks.
const CODELENS_LANG_MAP = { javascript: 'js', js: 'js', typescript: 'ts', ts: 'ts', python: 'py', py: 'py', go: 'go' }

function openInCodeLens(code, lang, navigateFn) {
  try {
    const clLang = CODELENS_LANG_MAP[lang] ?? 'js'
    localStorage.setItem('codelens-handoff', JSON.stringify({ code, lang: clLang, ts: Date.now() }))
    navigateFn('/codelens')
  } catch (e) {
    console.error('Failed to hand off to CodeLens:', e)
  }
}

// The Abstraction Visualizer only traces plain JavaScript (no lang param, no
// TypeScript stripping in "Your Code" mode) — gate the button accordingly.
function openInAbstractionViz(code, navigateFn) {
  try {
    localStorage.setItem('abstraction-viz-handoff', JSON.stringify({ code, ts: Date.now() }))
    navigateFn('/lab/abstraction-viz')
  } catch (e) {
    console.error('Failed to hand off to Abstraction Visualizer:', e)
  }
}

const MonacoEditor = lazy(() => import('@monaco-editor/react').then((m) => ({ default: m.default })))

const MONACO_LANG = {
  python: 'python', py: 'python',
  javascript: 'javascript', js: 'javascript',
  typescript: 'typescript', ts: 'typescript',
  matlab: 'plaintext', m: 'plaintext',
  cpp: 'cpp', 'c++': 'cpp', c: 'c',
  java: 'java', rust: 'rust', go: 'go', ruby: 'ruby',
  php: 'php', swift: 'swift', r: 'r', julia: 'julia',
  lua: 'lua', haskell: 'haskell',
  csharp: 'csharp', 'c#': 'csharp', scala: 'scala', kotlin: 'kotlin',
  perl: 'perl', bash: 'shell', sh: 'shell', shell: 'shell',
  powershell: 'powershell', ps1: 'powershell',
}

const PISTON_LANGS = new Set(['kotlin', 'powershell', 'ps1'])

const STDIN_PATTERNS = {
  python: /\binput\s*\(/, py: /\binput\s*\(/,
  c: /\bscanf\s*\(|\bfgets\s*\(|\bgetchar\s*\(/,
  cpp: /\bscanf\s*\(|\bcin\s*>>|\bstd::cin\b|\bgetline\s*\(/, 'c++': /\bscanf\s*\(|\bcin\s*>>|\bstd::cin\b|\bgetline\s*\(/,
  java: /\bScanner\b|\bSystem\.in\b/,
  rust: /\bstdin\(\)|\bread_line\b/,
  go: /\bfmt\.Scan\b|\bbufio\.NewReader\b/,
  ruby: /\bgets\b/,
  kotlin: /\breadLine\s*\(\)/,
  haskell: /\bgetLine\b|\bgetContents\b/,
  bash: /\bread\s/, sh: /\bread\s/, shell: /\bread\s/,
  javascript: /\bprompt\s*\(/, js: /\bprompt\s*\(/,
}

function needsStdin(lang, code) {
  const re = STDIN_PATTERNS[lang]
  return re ? re.test(code) : false
}

// Splits output on __OC_IMG__....__OC_IMG_END__ markers and renders
// base64 PNG images inline alongside any text output.
function OutputBody({ output, isError }) {
  const textClass = `m-0 px-4 pb-3 text-[13px] leading-[1.6] font-mono overflow-x-auto whitespace-pre-wrap ${
    isError ? 'text-app-error' : 'text-app-text'
  }`

  const parts = output.split(new RegExp(`(${IMG_SENTINEL}[\\s\\S]*?${IMG_SENTINEL_END})`))

  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith(IMG_SENTINEL) && part.endsWith(IMG_SENTINEL_END)) {
          const b64 = part.slice(IMG_SENTINEL.length, part.length - IMG_SENTINEL_END.length).trim()
          return (
            <div key={i} className="px-4 pb-3">
              <img
                src={`data:image/png;base64,${b64}`}
                alt="matplotlib figure"
                className="max-w-full rounded-lg border border-app-line"
                style={{ display: 'block' }}
              />
            </div>
          )
        }
        const text = part.trim()
        if (!text) return null
        return <pre key={i} className={textClass}>{text}</pre>
      })}
    </>
  )
}

/**
 * @param {{ language?: string, code: string, cellIndex?: number,
 * getPriorContext?: (index: number | undefined, language: string, code: string) => string,
 * onCodeChange?: (index: number | undefined, language: string, code: string) => void }} props
 */
export default function CodeBlock({ language = '', code, cellIndex, getPriorContext, onCodeChange }) {
  const { isDarkGlobal, themeStyles, codeTypography } = useGlobalTheme()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const navigate = useNavigate()
  const trimmedCode = code.trimEnd()
  const isTerminalOutput = !language
  const lang = language.toLowerCase()
  const isRunnable = RUNNABLE_LANGS.has(lang)
  const isPiston = PISTON_LANGS.has(lang)
  const isWandbox = lang in WANDBOX_COMPILER
  const isCodeLensable = CODELENS_LANG_MAP[lang] != null
  const isAbstractionVizable = lang === 'javascript' || lang === 'js'
  const label = LANG_LABEL[lang] || language || 'output'
  const monacoLang = MONACO_LANG[lang] || 'plaintext'
  const monacoTheme = themeStyles?.monaco ?? (isDarkGlobal ? 'vs-dark' : 'vs')
  const codeBgColor = THEME_BG[monacoTheme] ?? (isDarkGlobal ? '#1e1e2e' : '#f6f8fa')

  const [editing, setEditing] = useState(false)
  const [editorCode, setEditorCode] = useState(trimmedCode)
  const [output, setOutput] = useState(null)
  const [running, setRunning] = useState(false)
  const [isError, setIsError] = useState(false)
  const [stdinValue, setStdinValue] = useState('')
  const showStdin = isRunnable && needsStdin(lang, editorCode)

  const fontSizePx = parseInt(getCodeFontSize(codeTypography?.fontSize)) || 14
  const lineHeight = fontSizePx * 1.5
  const lineCount = editorCode.split('\n').length
  const editorHeight = Math.min(Math.max(lineCount * lineHeight + 24, 80), 560)

  const prevCode = useRef(trimmedCode)
  useEffect(() => {
    if (prevCode.current !== trimmedCode) {
      prevCode.current = trimmedCode
      setEditorCode(trimmedCode)
      setOutput(null)
    }
  }, [trimmedCode])

  function handleEditorChange(v) {
    const updated = v ?? ''
    setEditorCode(updated)
    onCodeChange?.(cellIndex, lang, updated)
  }

  async function handleRun() {
    setRunning(true)
    setOutput(null)
    setIsError(false)
    onCodeChange?.(cellIndex, lang, editorCode)
    try {
      const priorCode = getPriorContext ? getPriorContext(cellIndex, lang, editorCode) : ''
      const result = await runCode(language, editorCode, priorCode, stdinValue)
      const err = typeof result === 'string' && (result.startsWith('Error:') || result.startsWith('No runner'))
      setOutput(result || '(no output)')
      setIsError(err)
    } catch (e) {
      setOutput('Error: ' + e.message)
      setIsError(true)
    } finally {
      setRunning(false)
    }
  }

  // Terminal / plain output block
  if (isTerminalOutput) {
    return (
      <div className="my-3 rounded-xl overflow-hidden border border-app-line bg-app-panel">
        <div className="px-4 py-1.5 flex items-center gap-2 bg-app-sunk border-b border-app-line">
          <span className="text-xs font-mono flex-1 text-app-muted">output</span>
          <CopyButton getText={() => trimmedCode} />
        </div>
        <pre className="m-0 px-4 py-3 text-[13px] leading-[1.6] font-mono overflow-x-auto whitespace-pre-wrap text-app-text">
          {trimmedCode}
        </pre>
      </div>
    )
  }

  return (
    <div className="my-4 rounded-xl border border-app-line">
      {/* Header */}
      <div className="rounded-t-xl flex items-center justify-between px-4 py-2 border-b border-app-line bg-app-sunk">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold font-mono text-app-text">
            {label}
          </span>
          {isWandbox && isRunnable && (
            <span className="text-[10px] font-mono text-app-muted">via Wandbox</span>
          )}
          {!isWandbox && isPiston && isRunnable && (
            <span className="text-[10px] font-mono text-app-muted">via Piston</span>
          )}
          {(lang === 'matlab' || lang === 'm') && (
            <span className="text-[10px] font-mono text-app-muted">via OpenMAT</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 relative">
          <CodeSettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
          <CopyButton getText={() => editing ? editorCode : trimmedCode} />
          {editing && editorCode !== trimmedCode && (
            <button
              onClick={() => { setEditorCode(trimmedCode); setOutput(null); onCodeChange?.(cellIndex, lang, trimmedCode) }}
              className="text-[11px] text-app-muted hover:text-app-text transition-colors px-2 py-0.5 rounded"
            >
              Reset
            </button>
          )}
          {isCodeLensable && (
            <button
              onClick={() => openInCodeLens(editing ? editorCode : trimmedCode, lang, navigate)}
              title="Open in CodeLens visualizer"
              className="text-[11px] transition-colors px-2 py-0.5 rounded border border-app-line text-app-accent hover:bg-app-accent-soft"
            >
              ↗ CodeLens
            </button>
          )}
          {isAbstractionVizable && (
            <button
              onClick={() => openInAbstractionViz(editing ? editorCode : trimmedCode, navigate)}
              title="Open in Abstraction Visualizer"
              className="text-[11px] transition-colors px-2 py-0.5 rounded border border-app-line text-app-accent hover:bg-app-accent-soft"
            >
              ↗ Abstraction
            </button>
          )}
          <button 
            onClick={() => setSettingsOpen(!settingsOpen)}
            className="text-[11px] font-semibold px-3 py-1.5 rounded-md border border-app-line bg-app-panel text-app-text hover:bg-app-accent-soft hover:text-app-accent transition-colors flex items-center justify-center gap-1.5"
            title="Code Settings"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          {isRunnable && !editing && (
            <button
              onClick={() => setEditing(true)}
              className="text-[11px] font-semibold px-3 py-1.5 rounded-md border border-app-line bg-app-panel text-app-text hover:bg-app-accent-soft hover:text-app-accent transition-colors flex items-center justify-center gap-1.5"
            >
              Edit
            </button>
          )}

          {isRunnable && (
            <button
              onClick={handleRun}
              disabled={running}
              className="flex items-center gap-1.5 text-[11px] font-semibold px-4 py-1.5 rounded-md bg-app-accent text-app-on-accent hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {running ? (
                <>
                  <span className="inline-block w-3 h-3 border-2 border-app-on-accent border-t-transparent rounded-full animate-spin" />
                  Running…
                </>
              ) : (
                <>▶ Run</>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Code area */}
      <div style={{ backgroundColor: codeBgColor }}>
        {editing ? (
          <Suspense fallback={<div className="px-4 py-3 text-app-muted text-sm font-mono">Loading editor…</div>}>
            <MonacoEditor
              height={`${editorHeight}px`}
              language={monacoLang}
              value={editorCode}
              onChange={handleEditorChange}
              theme={monacoTheme}
              beforeMount={setupOpenCalcMonaco}
              options={{
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                fontSize: codeTypography ? parseInt(getCodeFontSize(codeTypography.fontSize)) : 13,
                fontFamily: codeTypography ? getCodeFontFamily(codeTypography.font) : "'JetBrains Mono', Consolas, 'Courier New', monospace",
                fontLigatures: codeTypography ? codeTypography.ligatures : true,
                padding: { top: 12, bottom: 12 },
                wordWrap: 'off',
                folding: false,
                renderLineHighlight: 'gutter',
              }}
            />
          </Suspense>
        ) : (
          <div 
        className="rounded-b-xl overflow-hidden"
        style={{ 
          backgroundColor: codeBgColor, 
          color: isDarkGlobal ? '#ccc' : '#24292e',
          fontFamily: codeTypography ? getCodeFontFamily(codeTypography.font) : undefined,
          fontSize: codeTypography ? getCodeFontSize(codeTypography.fontSize) : undefined,
          fontVariantLigatures: codeTypography?.ligatures ? 'normal' : 'none'
        }}
      >
            <HighlightedCode code={trimmedCode} language={lang} />
          </div>
        )}
      </div>

      {/* Stdin panel — shown when code contains input calls */}
      {showStdin && (
        <div className="border-t border-app-line">
          <div className="flex items-center justify-between px-3 py-1.5 bg-app-sunk">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-app-warn">Stdin</span>
              <span className="text-[10px] text-app-muted">one value per line</span>
            </div>
            {stdinValue && (
              <button
                onClick={() => setStdinValue('')}
                className="text-[10px] text-app-muted hover:text-app-text transition-colors"
              >
                Clear
              </button>
            )}
          </div>
          <textarea
            value={stdinValue}
            onChange={e => setStdinValue(e.target.value)}
            placeholder="Type program inputs here…"
            rows={Math.min(Math.max(stdinValue.split('\n').length, 2), 6)}
            spellCheck={false}
            className="w-full px-4 py-2.5 text-[13px] font-mono leading-relaxed bg-app-panel text-app-text border-0 outline-none resize-none placeholder:text-app-muted"
          />
        </div>
      )}

      {/* Output panel */}
      {output !== null && (
        <div className="border-t border-app-line bg-app-panel">
          <div className="flex items-center justify-between px-3 py-1">
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${isError ? 'text-app-error' : 'text-app-ok'}`}>
              {isError ? 'Error' : 'Output'}
            </span>
            <CopyButton getText={() => output.replace(new RegExp(`${IMG_SENTINEL}[\\s\\S]*?${IMG_SENTINEL_END}`, 'g'), '[image]')} />
          </div>
          <OutputBody output={output} isError={isError} />
        </div>
      )}
    </div>
  )
}
