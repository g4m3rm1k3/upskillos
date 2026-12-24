import { useNavigate } from 'react-router-dom'
import { Check, ArrowRight } from 'lucide-react'
import { usePinLauncher } from '../../hooks/usePinLauncher.js'
import { GLASS_META } from '../../styles/courseColors.js'
import { resolveEntry, launchEntry } from './TopicTable.jsx'
import { SPOTLIGHT } from '../../data/spotlight.js'
import { catalogSections } from '../../data/catalogSections.js'
import { PATHS } from '../../paths/learningPaths.ts'
import PathCards from '../../paths/PathCards.jsx'
import CatalogSection from './CatalogSection.jsx'

const sections = catalogSections([
  ...PATHS.map(path => ({ ...path, kind: 'path' })),
  ...SPOTLIGHT.map(item => ({ ...item, entry: resolveEntry(item) })).filter(item => item.entry),
])
// Start with the Lesson Engine's subject.
sections.sort((a, b) => Number(b.id === 'programming') - Number(a.id === 'programming'))

export default function SpotlightGrid() {
  const navigate = useNavigate()
  const { openPin } = usePinLauncher()

  return (
    <section aria-labelledby="spotlight-heading" className="relative space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 px-1">
        <h2 id="spotlight-heading" className="text-3xl font-black tracking-tight text-app-text"><span aria-hidden className="mr-2 text-amber-500">★</span>Spotlight</h2>
        <select
          aria-label="Jump to subject"
          value=""
          className="rounded-xl border border-app-line-strong bg-app-panel px-3 py-2 text-sm font-semibold text-app-text shadow-sm focus-visible:outline-app-accent"
          onChange={event => {
            const target = document.getElementById('spotlight-' + event.target.value)
            target?.focus({ preventScroll: true })
            target?.scrollIntoView({ block: 'start' })
          }}
        >
          <option value="" disabled>Jump to subject</option>
          {sections.map(({ id, topic }) => <option key={id} value={id}>{topic.label}</option>)}
        </select>
      </div>
      {sections.map(section => (
        <div key={section.id} id={'spotlight-' + section.id} tabIndex={-1} className="scroll-mt-4 rounded-3xl focus-visible:outline-app-accent">
          <CatalogSection section={section}>
            {(kind, items, meta) => kind === 'path'
              ? <PathCards paths={items} meta={meta} />
              : <div className="grid gap-4 lg:grid-cols-2">
                  {items.map(item => (
                    <SpotlightCard key={item.key} item={item} onOpen={() => launchEntry(item.entry, { navigate, openPin })} />
                  ))}
                </div>}
          </CatalogSection>
        </div>
      ))}
    </section>
  )
}

function SpotlightCard({ item, onOpen }) {
  const { entry } = item
  const meta = GLASS_META[entry.cardItem.color] ?? GLASS_META.slate
  const featured = item.key === 'lesson-engine'
  return (
    <article className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl border ${meta.border} bg-app-panel p-5 shadow-sm ${featured ? 'lg:col-span-2' : 'lg:only:col-span-2'}`}>
      <div aria-hidden className={`absolute inset-0 bg-gradient-to-br ${meta.header} opacity-[0.06] pointer-events-none`} />
      <div className="relative flex items-center gap-3">
        <span className="text-3xl" aria-hidden>{entry.cardItem.icon || entry.emoji}</span>
        <h5 className="text-lg font-extrabold tracking-tight text-app-text">{entry.label}</h5>
        <span className="ml-auto text-xs font-bold uppercase tracking-wide text-app-muted">{entry.badgeKind}</span>
      </div>
      <p className="relative mt-3 text-sm font-semibold text-app-text">{item.headline}</p>
      <details className="relative mt-3 text-sm text-app-muted" open={featured}>
        <summary className="cursor-pointer font-semibold text-app-accent focus-visible:outline-app-accent">About {entry.label}</summary>
        <p className="mt-2 leading-relaxed">{item.description}</p>
        <ul className={`mt-3 grid gap-2 ${featured ? 'md:grid-cols-3' : ''}`}>
          {item.highlights.map(highlight => (
            <li key={highlight} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-app-ok" aria-hidden />
              {highlight}
            </li>
          ))}
        </ul>
        <p className="mt-3"><strong>Best for</strong> {item.bestFor}</p>
      </details>
      <div className="relative mt-auto pt-4">
        <button type="button" onClick={onOpen}
          className="inline-flex items-center gap-2 rounded-xl bg-app-accent px-4 py-2 text-sm font-bold text-app-on-accent shadow-sm hover:brightness-110 focus-visible:outline-offset-2 focus-visible:outline-app-accent">
          Open {entry.label}<ArrowRight size={16} aria-hidden />
        </button>
      </div>
    </article>
  )
}
