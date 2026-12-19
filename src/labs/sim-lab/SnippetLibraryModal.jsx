import { useIsDark } from '../../utils/useIsDark.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Search, X } from 'lucide-react'
import { buildSandbox } from '../../utils/simSandbox.js'
import { DEFAULT_SIM_SNIPPET, SIM_SNIPPETS } from './simSnippets.js'

function excerpt(code, range) {
  const [startText, endText] = String(range).split(/[–-]/)
  const start = Number.parseInt(startText, 10)
  const end = Number.parseInt(endText || startText, 10)
  if (!Number.isFinite(start)) return []
  return code.split('\n').slice(start - 1, end).map((line, index) => ({
    number: start + index,
    text: line,
  }))
}

const levelColor = {
  Beginner: 'border-app-line text-app-ok',
  Intermediate: 'border-app-line text-app-warn',
  Advanced: 'border-app-line text-app-error',
}

export default function SnippetLibraryModal({ onClose }) {
  const darkMode = useIsDark()
  const [selected, setSelected] = useState(DEFAULT_SIM_SNIPPET)
  const [query, setQuery] = useState('')
  const [previewReady, setPreviewReady] = useState(false)
  const [copyState, setCopyState] = useState('idle')
  const previewRef = useRef(null)
  const previewSrcdoc = useRef(buildSandbox())
  const closeRef = useRef(null)

  const total = useMemo(
    () => SIM_SNIPPETS.reduce((sum, category) => sum + category.items.length, 0),
    []
  )

  const filteredCategories = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return SIM_SNIPPETS
    return SIM_SNIPPETS.map(category => ({
      ...category,
      items: category.items.filter(item => [
        item.label,
        item.summary,
        item.level,
        item.kind,
        category.category,
        ...(item.concepts || []),
      ].join(' ').toLowerCase().includes(needle)),
    })).filter(category => category.items.length)
  }, [query])

  const selectedCategory = SIM_SNIPPETS.find(category =>
    category.items.some(item => item.key === selected.key)
  )

  useEffect(() => {
    closeRef.current?.focus()
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    function onMessage({ data, source }) {
      if (source === previewRef.current?.contentWindow && data?.type === 'sim_ready') {
        setPreviewReady(true)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => {
    if (!previewReady) return
    const target = previewRef.current?.contentWindow
    target?.postMessage({ type: 'theme', dark: darkMode }, '*')
    target?.postMessage({ type: 'run', code: selected.previewCode, mode: selected.mode }, '*')
  }, [selected, darkMode, previewReady])

  useEffect(() => setCopyState('idle'), [selected])

  async function copySnippet() {
    let copied = false
    try {
      await navigator.clipboard.writeText(selected.code)
      copied = true
    } catch {
      try {
        const textarea = document.createElement('textarea')
        textarea.value = selected.code
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        copied = document.execCommand('copy')
        textarea.remove()
      } catch {
        copied = false
      }
    }
    setCopyState(copied ? 'copied' : 'failed')
    window.setTimeout(() => setCopyState('idle'), 1800)
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sim-snippet-title"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className={`[container-type:inline-size] flex h-full max-h-[94vh] w-full max-w-[1680px] flex-col overflow-hidden rounded-2xl border shadow-2xl border-app-line bg-app-panel text-app-text`}>
        <header className={`flex shrink-0 items-center gap-3 border-b px-4 py-3 sm:px-5 border-app-line`}>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-app-accent">Simulation learning playground</p>
            <h2 id="sim-snippet-title" className="truncate text-lg font-bold">Explore the code, understand each step, preview it, then copy it</h2>
          </div>
          <div className={`hidden rounded-full border px-3 py-1 text-xs font-semibold sm:block border-app-line text-app-muted`}>
            {total} lessons · {SIM_SNIPPETS.length} topics
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close snippet library"
            className={`rounded-lg p-2 transition-colors hover:bg-app-accent-soft`}
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto in-wide:grid-cols-[220px_minmax(320px,1.05fr)_minmax(300px,0.95fr)] in-wide:overflow-hidden">
          <aside className={`max-h-64 border-b in-wide:max-h-none in-wide:min-h-0 in-wide:overflow-y-auto in-wide:border-b-0 in-wide:border-r border-app-line bg-app-sunk`}>
            <div className={`sticky top-0 z-10 border-b p-3 border-app-line bg-app-sunk`}>
              <label className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 border-app-line bg-app-panel`}>
                <Search className={`h-4 w-4 text-app-muted`} />
                <input
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  placeholder="Search lessons…"
                  aria-label="Search simulation lessons"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-app-muted"
                />
                {query && (
                  <button type="button" onClick={() => setQuery('')} aria-label="Clear lesson search" className="text-app-muted">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </label>
            </div>

            <nav aria-label="Simulation lesson library" className="p-2.5">
              {filteredCategories.map(category => (
                <section key={category.category} className="mb-4 last:mb-0">
                  <div className="mb-1 flex items-center justify-between px-2">
                    <h3 className={`text-[10px] font-black uppercase tracking-widest ${category.color}`}>{category.category}</h3>
                    <span className={`text-[10px] text-app-muted`}>{category.items.length}</span>
                  </div>
                  <div className="space-y-1">
                    {category.items.map(item => (
                      <button
                        key={item.key}
                        type="button"
                        aria-current={selected.key === item.key ? 'true' : undefined}
                        onClick={() => setSelected(item)}
                        className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                          selected.key === item.key
                            ? 'border-app-accent bg-app-accent text-app-on-accent shadow-sm'
                            : 'border-transparent text-app-text hover:border-app-line hover:bg-app-accent-soft'
                        }`}
                      >
                        <span className="block truncate text-xs font-bold">{item.label}</span>
                        <span className={`mt-0.5 block truncate text-[10px] ${selected.key === item.key ? 'text-app-on-accent' : 'text-app-muted'}`}>
                          {item.level} · {item.kind}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
              {!filteredCategories.length && (
                <p className={`px-3 py-8 text-center text-sm text-app-muted`}>No lessons match “{query}”.</p>
              )}
            </nav>
          </aside>

          <main className={`border-b p-4 sm:p-6 in-wide:min-h-0 in-wide:overflow-y-auto in-wide:border-b-0 in-wide:border-r border-app-line`}>
            <article className="mx-auto max-w-3xl select-text">
              <div className="mb-5">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${levelColor[selected.level] || levelColor.Beginner}`}>{selected.level}</span>
                  <span className="rounded-full bg-app-accent-soft px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-app-accent">{selected.kind}</span>
                  <span className={`text-xs text-app-muted`}>{selectedCategory?.category} · {selected.mode.toUpperCase()}</span>
                </div>
                <h3 className="text-2xl font-black sm:text-3xl">{selected.label}</h3>
                <p className={`mt-2 text-sm leading-6 text-app-muted`}>{selected.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(selected.concepts || []).map(concept => (
                    <span key={concept} className={`rounded-md border px-2 py-1 text-[10px] font-semibold border-app-line bg-app-sunk text-app-muted`}>{concept}</span>
                  ))}
                </div>
              </div>

              <section className={`mb-5 rounded-xl border p-4 border-app-line bg-app-sunk`}>
                <h4 className="mb-2 text-xs font-black uppercase tracking-widest text-app-accent">Core idea</h4>
                <ul className={`space-y-2 text-sm leading-6 text-app-muted`}>
                  {selected.explanation.map(point => (
                    <li key={point} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-app-accent" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="mb-5">
                <div className="mb-2 flex items-end justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-app-accent">Code walkthrough</h4>
                    <p className={`mt-1 text-xs text-app-muted`}>Read the actual lines, then see what they calculate and why.</p>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {selected.walkthrough.map(step => (
                    <div key={`${step.lines}-${step.title}`} className={`overflow-hidden rounded-xl border border-app-line bg-app-sunk`}>
                      <div className="p-3.5">
                        <p className="text-[10px] font-black uppercase tracking-widest text-app-accent">Lines {step.lines}</p>
                        <h5 className="mt-1 text-sm font-bold">{step.title}</h5>
                        <p className={`mt-1.5 text-xs leading-5 text-app-muted`}>{step.detail}</p>
                      </div>
                      <pre className={`overflow-x-auto border-t p-3 text-[11px] leading-5 border-app-line bg-app-panel text-app-text`}>
                        {excerpt(selected.code, step.lines).map(line => (
                          <div key={line.number} className="flex">
                            <span className="mr-3 w-5 shrink-0 select-none text-right text-app-muted">{line.number}</span>
                            <code>{line.text || ' '}</code>
                          </div>
                        ))}
                      </pre>
                    </div>
                  ))}
                </div>
              </section>

              <section className={`overflow-hidden rounded-xl border border-app-line bg-app-panel`}>
                <div className="flex items-center justify-between border-b border-app-line px-3 py-2">
                  <div>
                    <span className="block text-[10px] font-black uppercase tracking-widest text-app-muted">Copyable JavaScript</span>
                    <span className="block text-[9px] text-app-muted">Paste it where you want in the editor</span>
                  </div>
                  <button
                    type="button"
                    onClick={copySnippet}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold text-app-on-accent transition-colors ${
                      copyState === 'copied' ? 'bg-app-ok' : copyState === 'failed' ? 'bg-app-error' : 'bg-app-accent'
                    }`}
                  >
                    {copyState === 'copied' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy code'}
                  </button>
                </div>
                <pre className="max-h-[44vh] overflow-auto p-4 text-[12px] leading-5 text-app-text"><code>{selected.code}</code></pre>
              </section>
            </article>
          </main>

          <section className={`flex min-h-[360px] flex-col p-4 sm:p-5 in-wide:min-h-0 border-app-line bg-app-sunk`}>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-app-ok">Live preview</p>
                <p className={`mt-0.5 text-xs text-app-muted`}>A runnable demonstration of the selected lesson</p>
              </div>
              <span className={`rounded-md px-2 py-1 font-mono text-[10px] uppercase bg-app-sunk text-app-muted`}>{selected.mode}</span>
            </div>
            <div className={`relative min-h-[300px] flex-1 overflow-hidden rounded-xl border in-wide:min-h-0 border-app-line bg-app-panel`}>
              {!previewReady && (
                <div className={`absolute inset-0 z-10 flex items-center justify-center text-xs text-app-muted`}>Loading preview…</div>
              )}
              <iframe
                ref={previewRef}
                srcDoc={previewSrcdoc.current}
                sandbox="allow-scripts"
                title={`${selected.label} lesson preview`}
                className="h-full w-full border-0"
              />
            </div>
            <p className={`mt-3 text-[10px] leading-4 text-app-muted`}>
              The preview runs a complete demonstration. The copy button copies the focused technique so you can place it deliberately in your own file.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
