// Finds lessons for a goal: paths, courses and labs that share words with what the learner typed.
import { useDeferredValue, useMemo, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { count } from '../dates'
import { findMaterials, getMaterial } from '../goalSources'
import type { TrackSource } from '../types'
import { BUTTON, FIELD } from '../ui'

const same = (a: TrackSource, b: TrackSource) => a.kind === b.kind && a.id === b.id

export default function MaterialPicker({ title, sources, onChange }: { title: string; sources: TrackSource[]; onChange: (sources: TrackSource[]) => void }) {
  const [typed, setTyped] = useState<string | null>(null)
  // Follows the goal's title until the learner searches for something else.
  const query = useDeferredValue(typed ?? title)
  const found = useMemo(() => findMaterials(query, 8), [query])
  // Once something is chosen, more is offered only when the learner searches for it.
  const offered = sources.length && !typed ? [] : found.filter(m => !sources.some(s => same(s, m)))

  return (
    <div className="space-y-3">
      {sources.length > 0 && (
        <ul aria-label="Chosen" className="flex flex-wrap gap-2">
          {sources.map(source => {
            const material = getMaterial(source)
            return (
              <li key={`${source.kind}:${source.id}`} className="flex items-center gap-2 rounded-full border border-app-accent bg-app-accent-soft py-1 pl-3 pr-1 text-sm text-app-text">
                <span aria-hidden>{material?.icon}</span>{material?.title ?? source.id}
                <button type="button" onClick={() => onChange(sources.filter(s => !same(s, source)))} aria-label={`Remove ${material?.title ?? source.id}`} className="rounded-full p-1 text-app-muted hover:text-app-error"><X size={14} aria-hidden /></button>
              </li>
            )
          })}
        </ul>
      )}
      <input type="search" value={typed ?? (sources.length ? '' : title)} onChange={event => setTyped(event.target.value)} aria-label="Search courses, paths and labs" placeholder={sources.length ? 'Add something else: search courses, paths and labs' : 'Search courses, paths and labs'} className={FIELD} />
      {offered.length > 0 ? (
        <ul aria-label="Found in UpSkillOS" className="grid gap-2 sm:grid-cols-2">
          {offered.map(m => (
            <li key={`${m.kind}:${m.id}`}>
              <button type="button" onClick={() => { onChange([...sources, { kind: m.kind, id: m.id }]); setTyped(null) }} aria-label={`Add ${m.title}, ${m.kindLabel}`} className="flex h-full w-full items-start gap-3 rounded-xl border border-app-line bg-app-bg p-3 text-left hover:border-app-accent">
                <span aria-hidden className="text-xl">{m.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-app-text">{m.title}</span>
                  <span className="block text-xs font-medium text-app-accent">{m.kindLabel}{m.count > 1 && ` · ${count(m.count, 'lesson')}`}</span>
                  <span className="mt-0.5 line-clamp-2 block text-xs text-app-muted">{m.about}</span>
                </span>
                <Plus size={16} aria-hidden className="mt-0.5 shrink-0 text-app-accent" />
              </button>
            </li>
          ))}
        </ul>
      ) : !found.length && (!sources.length || typed) && (
        <p className="text-sm text-app-muted">
          Nothing in UpSkillOS matches “{query}”. Try another word, or write your own steps below.
          {typed !== null && <button type="button" onClick={() => setTyped('')} className={BUTTON.quiet}>Show the learning paths</button>}
        </p>
      )}
    </div>
  )
}
