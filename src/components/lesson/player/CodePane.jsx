import { useEffect, useRef } from 'react'
import Editor from '@monaco-editor/react'
import { ExternalLink } from 'lucide-react'
import { useEditorTheme } from '../../../hooks/useEditorTheme.js'

const TABS = {
  html: { label: 'HTML', language: 'html' },
  css: { label: 'CSS', language: 'css' },
  js: { label: 'JavaScript', language: 'javascript' },
}
const FILE = { html: 'script.html', react: 'script.jsx' }

/** Marks the lines a step has just added, for three seconds. */
function useFreshLines(editorRef, lines) {
  useEffect(() => {
    const editor = editorRef.current
    if (!editor || !lines?.length) return undefined
    const marks = editor.createDecorationsCollection(lines.map(line => ({
      range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 },
      options: { isWholeLine: true, className: 'lesson-new-line' },
    })))
    const timer = setTimeout(() => marks.clear(), 3000)
    return () => { clearTimeout(timer); marks.clear() }
  }, [editorRef, lines])
}

export default function CodePane({ player, onOpenCodeLens }) {
  const { language, tabs, tab, files } = player
  const editorTheme = useEditorTheme()
  const editorRef = useRef(null)
  useFreshLines(editorRef, player.freshLines)

  return (
    <section aria-label="Code" className="flex min-h-0 flex-1 flex-col bg-app-panel">
      <div className="flex shrink-0 items-center gap-1 border-b border-app-line bg-app-sunk px-3 py-1.5">
        {tabs.length > 1
          ? tabs.map(name => (
            <button
              key={name}
              type="button"
              aria-pressed={tab === name}
              onClick={() => player.setTab(name)}
              className={`rounded px-3 py-1 text-xs font-semibold ${tab === name ? 'bg-app-panel text-app-accent' : 'text-app-muted hover:text-app-text'}`}
            >
              {TABS[name].label}
            </button>
          ))
          : <span className="px-1 font-mono text-xs text-app-muted">{FILE[language] ?? 'script.js'}</span>}
        {onOpenCodeLens && files.main?.trim() && (
          <button
            type="button"
            onClick={onOpenCodeLens}
            title="Step through this code in CodeLens"
            className="ml-auto flex items-center gap-1.5 rounded border border-app-line-strong px-2 py-1 text-xs font-semibold text-app-accent hover:bg-app-accent-soft"
          >
            <ExternalLink size={12} /> CodeLens
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1">
        <Editor
          height="100%"
          language={TABS[tab]?.language ?? (language === 'html' ? 'html' : 'javascript')}
          {...editorTheme}
          value={files[tab]}
          onMount={editor => { editorRef.current = editor }}
          onChange={code => player.edit(code ?? '')}
          options={{
            fontSize: 13,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            padding: { top: 12, bottom: 24 },
            folding: false,
            contextmenu: false,
          }}
        />
      </div>
    </section>
  )
}
