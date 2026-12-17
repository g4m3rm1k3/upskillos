// The Docs tab: the function the step is in, what its line calls, then every function and
// class in the learner's code, each with its signature and docstring. The same idea as the
// page FastAPI builds: write the docstring once, beside the code, and read it here.
import { useState } from 'react'
import { useCodeLensTheme } from './ThemeContext'
import { docsAt, ownDocs, summaryOf, type DocEntry, type ProgramDocs } from './docsModel'
import type { TraceEvent } from './types'

const MONO = 'JetBrains Mono, monospace'

type Open = (file: string, line: number) => void

function Place({ entry, onOpen }: { entry: DocEntry; onOpen: Open }) {
  const { theme: { ui } } = useCodeLensTheme()
  if (!entry.own) return <span style={{ color: ui.textFaint, fontSize: 11 }}>{entry.module || 'built into Python'}</span>
  return (
    <button onClick={() => onOpen(entry.file ?? '', entry.line!)} title="Show it in the editor"
      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: ui.accent, fontSize: 11, textAlign: 'left' }}>
      {entry.file ? `${entry.file} ` : ''}line {entry.line}
    </button>
  )
}

function Card({ entry, code, onOpen }: { entry: DocEntry; code?: string; onOpen: Open }) {
  const { theme: { ui } } = useCodeLensTheme()
  const [all, setAll] = useState(false)
  const { text, more } = summaryOf(entry.doc)
  return (
    <div style={{ border: `1px solid ${ui.border}`, borderLeft: `3px solid ${entry.own ? ui.accent : ui.borderStrong}`, borderRadius: 8, padding: '8px 10px', background: ui.panelBg }}>
      {code && code !== entry.name && (
        <div style={{ fontSize: 11, color: ui.textMuted, marginBottom: 3 }}>
          <code style={{ fontFamily: MONO, color: ui.cyan }}>{code}</code> is
        </div>
      )}
      <div style={{ fontFamily: MONO, fontSize: 12, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
        {entry.kind === 'class' && <span style={{ color: ui.purple }}>class </span>}
        <span style={{ color: ui.textBright, fontWeight: 700 }}>{entry.name}</span>
        <span style={{ color: ui.textMuted }}>{entry.signature ?? ''}</span>
      </div>
      <Place entry={entry} onOpen={onOpen} />
      {entry.doc
        ? <div style={{ marginTop: 6, fontSize: 12, lineHeight: 1.6, color: ui.textSoft, whiteSpace: all ? 'pre-wrap' : undefined, overflowWrap: 'anywhere' }}>{all ? entry.doc : text}</div>
        : <div style={{ marginTop: 6, fontSize: 12, color: ui.textFaint }}>No docstring{entry.own ? ' yet' : ''}.</div>}
      {more && (
        <button onClick={() => setAll(!all)} aria-expanded={all} style={{ background: 'none', border: 'none', padding: 0, marginTop: 4, cursor: 'pointer', color: ui.accent, fontSize: 11 }}>
          {all ? 'Show less' : 'Show all of it'}
        </button>
      )}
    </div>
  )
}

export default function DocsPanel({ docs, event, onOpen }: { docs: ProgramDocs; event: TraceEvent | null; onOpen: Open }) {
  const { theme: { ui } } = useCodeLensTheme()
  const { inside, calls } = docsAt(docs, event)
  const own = ownDocs(docs)
  const total = own.reduce((n, [, entries]) => n + entries.length, 0)
  const written = own.reduce((n, [, entries]) => n + entries.filter(e => e.doc).length, 0)
  const heading = { fontSize: 11, fontWeight: 700, color: ui.textMuted, margin: '2px 0' } as const
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {inside && <><div style={heading}>You are inside</div><Card key={`in ${inside.file} ${inside.name}`} entry={inside} onOpen={onOpen} /></>}
      <div style={heading}>This line calls{calls.length > 1 ? ', in this order' : ''}</div>
      {calls.length ? calls.map(({ code, entry }) => <Card key={`${code} ${entry.name}`} entry={entry} code={code} onOpen={onOpen} />)
        : <div style={{ fontSize: 12, color: ui.textFaint }}>Nothing.</div>}
      {total > 0 && (
        <>
          <div style={{ ...heading, marginTop: 8 }}>Your code: {written} of {total} have a docstring</div>
          {written < total && (
            <details style={{ fontSize: 12, color: ui.textSoft, lineHeight: 1.6 }}>
              <summary style={{ cursor: 'pointer', color: ui.accent, fontSize: 11 }}>How to write one</summary>
              A docstring is text in triple quotes on the first line inside a function or class. Python keeps it with the function, so this tab, your editor and <code style={{ fontFamily: MONO }}>help()</code> can all show it. Say what it does for whoever calls it:
              <pre style={{ fontFamily: MONO, fontSize: 12, margin: '6px 0 0', color: ui.textBright, overflowX: 'auto' }}>{'def area(width, height):\n    """Return the area of a rectangle."""\n    return width * height'}</pre>
            </details>
          )}
          {own.map(([file, entries]) => (
            <div key={file}>
              {file && <div style={{ fontFamily: MONO, fontSize: 11, color: ui.textMuted, margin: '4px 0' }}>{file}</div>}
              {entries.map(entry => (
                <button key={`${entry.name} ${entry.line}`} onClick={() => onOpen(file, entry.line!)} title="Show it in the editor" style={{
                  display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer',
                  borderBottom: `1px solid ${ui.border}`, padding: `4px 4px 4px ${4 + 14 * (entry.name.split('.').length - 1)}px`,
                }}>
                  <span style={{ fontFamily: MONO, fontSize: 11.5, overflowWrap: 'anywhere' }}>
                    {entry.kind === 'class' && <span style={{ color: ui.purple }}>class </span>}
                    <span style={{ color: ui.textBright }}>{entry.name.split('.').at(-1)}</span>
                    <span style={{ color: ui.textFaint }}>{entry.signature ?? ''}</span>
                  </span>
                  <span style={{ display: 'block', fontSize: 11.5, lineHeight: 1.5, color: entry.doc ? ui.textSoft : ui.textFaint }}>{entry.doc ? summaryOf(entry.doc).text : 'No docstring yet.'}</span>
                </button>
              ))}
            </div>
          ))}
        </>
      )}
    </div>
  )
}
