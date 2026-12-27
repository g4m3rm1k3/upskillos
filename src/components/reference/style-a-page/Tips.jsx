import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { findTips, tipsFor } from '../../../reference/style-tips.js'
import { Code, FILE_COLOR, FILES, FOCUS, Language, tabClass } from './ui.jsx'

/** Opens the quick lookup at one tip. */
export const OpenTip = createContext(() => {})

/** The way in to the quick lookup, the same on every screen. */
export function LookUpButton({ onClick }) {
  return <button type="button" onClick={onClick} className={`shrink-0 rounded-full border border-app-accent bg-app-accent-soft px-3 py-1 text-sm font-semibold text-app-accent hover:bg-app-sunk ${FOCUS}`}>How do I write that again?</button>
}

/** Links from a line of code to the tips that explain how it is written. */
export function TipLinks({ code, whole }) {
  const openTip = useContext(OpenTip)
  const tips = tipsFor(whole ? code.split('\n')[0] : code) // wrapped code is old lines inside a new first one
  if (!tips.length) return null
  return (
    <p className="m-0 flex flex-wrap gap-x-3 gap-y-1 text-xs">
      <span className="text-app-muted">Look up:</span>
      {tips.map(tip => <button key={tip.id} type="button" onClick={() => openTip(tip.id)} className={`text-app-accent underline ${FOCUS}`}>{tip.name}</button>)}
    </p>
  )
}

/** The quick lookup: one question, the code, one sentence. `tip` is the id to open at, or '' for the top. */
export function TipsDialog({ tip, onClose }) {
  const dialog = useRef(null)
  const [query, setQuery] = useState('')
  const [only, setOnly] = useState(null) // one language, or all of them
  const groups = findTips(query).filter(group => !only || group.file === only)
  useEffect(() => {
    dialog.current?.showModal?.()
    if (tip) dialog.current?.querySelector(`#tip-${tip}`)?.scrollIntoView?.({ block: 'center' })
  }, [tip])
  return (
    <dialog ref={dialog} aria-label="How do I write that again?" onClose={onClose}
      onClick={event => { if (event.target === dialog.current) dialog.current.close() }}
      // Escape closes this, and must not also close the reference window behind it.
      onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dialog.current.close() } }}
      className="m-auto h-[80vh] w-[min(680px,94vw)] overflow-hidden rounded-xl border border-app-line-strong bg-app-panel p-0 text-app-text backdrop:bg-black/50">
      <div className="flex h-full flex-col">
        <div className="flex items-end gap-3 border-b border-app-line bg-app-sunk p-4">
          <label className="flex-1 text-sm font-bold text-app-heading">How do I write that again?
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Try: ::after, remove class, parent" className={`mt-1 block w-full rounded-lg border border-app-line-strong bg-app-panel px-3 py-2 text-sm font-normal text-app-text ${FOCUS}`} />
          </label>
          <button type="button" onClick={() => dialog.current.close()} aria-label="Close" className={`rounded-lg border border-app-line-strong bg-app-panel px-3 py-2 text-sm ${FOCUS}`}>✕</button>
        </div>
        <div role="group" aria-label="Language" className="flex gap-1 border-b border-app-line bg-app-sunk px-4 pb-2">
          <button type="button" aria-pressed={!only} onClick={() => setOnly(null)} className={tabClass(!only)}>All</button>
          {Object.entries(FILES).map(([file, [label]]) => <button key={file} type="button" aria-pressed={only === file} onClick={() => setOnly(file)} className={tabClass(only === file)} style={{ borderBottom: `3px solid ${FILE_COLOR[file]}` }}>{label}</button>)}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {groups.map(group => (
            <section key={group.title} aria-label={group.title} className="mb-6">
              <h2 className="mb-2 mt-0 flex items-center gap-2 text-base font-bold text-app-heading"><Language file={group.file} />{group.title}</h2>
              {group.tips.map(item => (
                <div key={item.id} id={`tip-${item.id}`} style={{ borderLeft: `4px solid ${FILE_COLOR[group.file]}` }} className={`border-t border-app-line px-3 py-3 text-sm leading-relaxed ${item.id === tip ? 'bg-app-accent-soft' : ''}`}>
                  <h3 className="m-0 text-sm font-semibold">{item.ask} <span className="font-normal text-app-muted">· {item.name}</span></h3>
                  <div className="my-1.5"><Code file={item.file ?? (/^\s*</.test(item.code) ? 'html' : group.file)}>{item.code}</Code></div>
                  <p className="m-0">{item.text}</p>
                </div>
              ))}
            </section>
          ))}
          {!groups.length && <p className="text-sm text-app-muted">Nothing matches that. Try one word, or the symbol itself.</p>}
        </div>
      </div>
    </dialog>
  )
}
