// The examples library: a searchable list of ready-made scripts.
// Picking one hands it to the studio, which adds it as its own file.
import { useEffect, useRef, useState } from 'react'

export interface Example {
  id: string
  label: string
  description: string
  featured?: boolean
  code: string
}

interface Props {
  examples: Example[]
  onPick: (example: Example) => void
}

export default function ExamplesMenu({ examples, onPick }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc) }
  }, [open])

  const q = query.trim().toLowerCase()
  const shown = examples
    .filter(e => !q || `${e.label} ${e.description}`.toLowerCase().includes(q))
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured))

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        Examples ▾
      </button>
      {open && (
        <div className="absolute left-0 top-full z-30 mt-1 flex max-h-[26rem] w-[min(24rem,90vw)] flex-col rounded border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search examples"
            aria-label="Search examples"
            className="m-2 rounded border border-slate-300 bg-transparent px-2 py-1 text-xs dark:border-slate-700"
          />
          <ul className="min-h-0 flex-1 overflow-auto pb-1" aria-label="Examples">
            {shown.map(e => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => { onPick(e); setOpen(false); setQuery('') }}
                  className="block w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="block text-xs font-semibold">{e.label}{e.featured ? ' ★' : ''}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{e.description}</span>
                </button>
              </li>
            ))}
            {!shown.length && <li className="px-3 py-2 text-[11px] text-slate-500">No example matches.</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
