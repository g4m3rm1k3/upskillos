// Everything in the app in one searchable place, and what was added lately.
import { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, X } from 'lucide-react'
import { ENTRIES, KINDS } from '../../data/everything.js'
import { NEWS, isRecent } from '../../data/whatsNewSeen.js'
import { usePinLauncher } from '../../hooks/usePinLauncher.js'
import { useDialog } from '../ui/useDialog.js'
import EntryCard from './EntryCard.jsx'
import WhatsNewList from './WhatsNewList.jsx'
import { searchEverything } from './searchEverything.js'

const NEW_IDS = new Set(NEWS.filter(n => n.key && !n.lessons && isRecent(n.date)).map(n => n.key))
const TABS = [{ id: 'all', label: 'Everything' }, { id: 'new', label: 'What’s new' }, ...KINDS]

function Cards({ entries, onOpen }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map(e => <EntryCard key={e.id} entry={e} isNew={NEW_IDS.has(e.id)} onOpen={onOpen} />)}
    </div>
  )
}

function Results({ query, tab, onOpen, onClear }) {
  const found = useMemo(() => searchEverything(query, tab === 'all' || tab === 'new' ? ENTRIES : ENTRIES.filter(e => e.kind === tab)), [query, tab])
  if (!found.length) {
    return (
      <div className="py-14 text-center text-app-muted">
        <p className="text-sm font-semibold text-app-text">Nothing found for “{query}”.</p>
        <p className="text-xs mt-1">Try one word, such as “calendar”, “python” or “matrix”.</p>
        <button type="button" onClick={onClear} className="mt-4 px-4 py-2 rounded-lg text-sm font-bold bg-app-accent text-app-on-accent">Show everything</button>
      </div>
    )
  }
  return (
    <>
      <p className="text-xs text-app-muted mb-2" role="status">{found.length} found{query.trim() && '. Press Enter to open the first one.'}</p>
      <Cards entries={found} onOpen={onOpen} />
    </>
  )
}

export default function ExplorePanel({ initialTab = 'all', initialQuery = '', onClose }) {
  const [tab, setTab] = useState(initialTab)
  const [query, setQuery] = useState(initialQuery)
  const { openPin } = usePinLauncher()
  const dialog = useDialog({ onClose, label: 'Explore UpSkillOS' })
  const body = useRef(null)
  const searching = Boolean(query.trim())

  const open = entry => { onClose(); openPin(entry.pin) }
  const pickTab = id => { setTab(id); setQuery(''); body.current?.scrollTo?.({ top: 0 }) }
  const onSubmit = e => {
    e.preventDefault()
    const first = searching && searchEverything(query, tab === 'all' || tab === 'new' ? ENTRIES : ENTRIES.filter(x => x.kind === tab))[0]
    if (first) open(first)
  }

  return createPortal(
    <div className="fixed inset-0 z-[2100] flex items-start justify-center p-2 sm:p-6 bg-black/50" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div {...dialog} className="w-full max-w-5xl h-full max-h-[860px] flex flex-col overflow-hidden rounded-2xl bg-app-panel border border-app-line shadow-2xl outline-none">
        <div className="flex-shrink-0 p-4 border-b border-app-line">
          <div className="flex items-center gap-3">
            <form onSubmit={onSubmit} className="relative flex-1">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-app-muted" />
              <input
                data-autofocus
                type="text"
                aria-label="Search everything"
                placeholder="What are you looking for? Try calendar, matrix or python"
                value={query}
                onChange={e => { setQuery(e.target.value); body.current?.scrollTo?.({ top: 0 }) }}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl text-base bg-app-sunk text-app-text border border-app-line-strong placeholder:text-app-muted focus:outline focus:outline-2 focus:outline-app-accent"
              />
            </form>
            <button type="button" aria-label="Close" onClick={onClose} className="p-2 rounded-lg text-app-muted hover:text-app-text hover:bg-app-sunk"><X className="w-5 h-5" /></button>
          </div>
          <div className="flex gap-1.5 mt-3 overflow-x-auto pb-1" role="group" aria-label="Show">
            {TABS.map(t => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => pickTab(t.id)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border ${tab === t.id ? 'bg-app-accent text-app-on-accent border-app-accent' : 'bg-app-sunk text-app-text border-app-line hover:border-app-accent'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div ref={body} className="flex-1 min-h-0 overflow-y-auto p-4">
          {searching ? <Results query={query} tab={tab} onOpen={open} onClear={() => pickTab('all')} />
            : tab === 'new' ? <WhatsNewList onOpen={open} />
              : KINDS.filter(k => tab === 'all' || tab === k.id).map(k => (
                <section key={k.id} className="mb-7">
                  <h3 className="text-base font-bold text-app-text">{k.label}</h3>
                  <p className="text-xs text-app-muted mb-2">{k.hint}</p>
                  <Cards entries={ENTRIES.filter(e => e.kind === k.id)} onOpen={open} />
                </section>
              ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}
