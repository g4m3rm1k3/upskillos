import { ArrowUpRight } from 'lucide-react'
import { catalogSections } from '../../data/catalogSections.js'
import CatalogSection from './CatalogSection.jsx'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppCard from './AppCard.jsx'
import ItemInfoModal from './ItemInfoModal.jsx'
import { getAllCourses, getChapters } from '../../courses/courseLoader.js'
import { courseSize, courseSizeText } from '../../courses/courseSize.js'
import { LABS } from '../../labs/labRegistryLoader.js'
import { GAMES } from '../../games/registry.js'
import { usePinLauncher } from '../../hooks/usePinLauncher.js'
import { useProgress } from '../../hooks/useProgress.js'
import { buildProgressKey } from '../../context/progressMigration.ts'
import { GLASS_META } from '../../styles/courseColors.js'

const ALL_COURSES = getAllCourses()

// Real progress only exists for courses right now (see HomePage.jsx's
// in-progress computation for why) — null for anything else, including
// courses with 0% or 100% (nothing useful to show either way).
function courseProgressPct(r, getLessonProgress) {
  if (r.kind !== 'course' || !r.chapters) return null
  const total = r.chapters.reduce((n, ch) => n + ch.lessons.length, 0)
  if (total === 0) return null
  const completed = r.chapters.reduce((n, ch) =>
    n + ch.lessons.filter(l => getLessonProgress(buildProgressKey(r.key, l)).status === 'complete').length, 0)
  const pct = completed / total
  return pct > 0 && pct < 1 ? { pct, completed, total } : null
}

function PremiumHeaderBackground({ meta }) {
  return (
    <>
      <div className={`absolute inset-0 opacity-[0.15] dark:opacity-[0.25] bg-gradient-to-br ${meta.header} mix-blend-multiply dark:mix-blend-screen pointer-events-none group-hover/fieldset:opacity-[0.25] dark:group-hover/fieldset:opacity-[0.35] transition-opacity duration-300`} />
      <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-transparent dark:from-white/10 opacity-50 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent opacity-0 group-hover/fieldset:opacity-100 transform -translate-x-full group-hover/fieldset:translate-x-full transition-all duration-700 pointer-events-none" />
    </>
  )
}

// Resolves one curated { kind, key, differentiator } entry into real,
// live display data from the registry that actually owns it — this file
// never duplicates label/emoji/color/tags, only the curated differentiator.
export function resolveEntry(entry) {
  if (entry.kind === 'course') {
    const meta = ALL_COURSES.find(c => c.key === entry.key)
    if (!meta) return null
    return {
      kind: 'course',
      badgeKind: 'course',
      key: entry.key,
      label: meta.label,
      emoji: meta.icon,
      differentiator: entry.differentiator,
      cardItem: { ...meta, description: entry.differentiator ?? meta.description },
      chapters: getChapters(entry.key),
      size: courseSize(entry.key),
      path: meta.path,
    }
  }
  const registry = entry.kind === 'lab' ? LABS : entry.kind === 'game' ? GAMES : null
  if (!registry) return null
  const reg = registry.find(r => r.key === entry.key)
  if (!reg) return null
  return {
    kind: entry.kind,
    // Labs carry their own kind (lab/lesson/sandbox/builder/visualizer) — surface
    // that on the badge instead of the generic registry-selector kind.
    badgeKind: entry.kind === 'lab' ? (reg.kind ?? 'lab') : entry.kind,
    key: entry.key,
    label: reg.label,
    emoji: reg.emoji,
    differentiator: entry.differentiator,
    cardItem: { ...reg, desc: entry.differentiator ?? reg.desc },
    path: reg.path,
    event: reg.event,
    color: reg.color,
  }
}

// Opens a resolved entry: a course by route, a lab or game through the pin launcher
// (which opens it the same way the sidebar pins do). Shared with SpotlightGrid.
export function launchEntry(entry, { navigate, openPin }) {
  if (entry.kind === 'course') {
    navigate(entry.path)
    return
  }
  openPin({
    id: entry.key,
    label: entry.label,
    emoji: entry.emoji,
    type: entry.kind,
    path: entry.path,
    event: entry.event,
    color: entry.color,
    ...(entry.kind === 'lab' ? { labKey: entry.key } : { gameKey: entry.key }),
  })
}

const TINT = {
  teal: 'bg-teal-50/50 dark:bg-teal-950/10 border-teal-200/70 dark:border-teal-500/25',
  slate: 'bg-slate-50/50 dark:bg-slate-900/20 border-slate-200/70 dark:border-slate-700/50',
}

const KIND_LABEL = { course: 'COURSE', lesson: 'LESSON', lab: 'LAB', sandbox: 'SANDBOX', builder: 'BUILDER', visualizer: 'VISUALIZER', game: 'GAME' }

// (SubGroup removed for flat grid rendering)

// Searches people often run, offered when a search finds nothing.
const POPULAR = ['python', 'calculus', 'machine learning', 'databases', 'game development', 'linear algebra']

export default function TopicTable({ groupByTopic = false, group, query, matchItem, onSearch }) {
  const { getLessonProgress } = useProgress()
  const { openPin } = usePinLauncher()
  const navigate = useNavigate()
  const [openItem, setOpenItem] = useState(null)

  const resolved = group.items.map(resolveEntry).filter(Boolean)
  // Exact matches first; when there are none, close spellings ("pythn" finds Python).
  const kindsOf = (r) => ({ kind: r.kind, badgeKind: r.badgeKind })
  const exact = query ? resolved.filter((r) => matchItem(r.cardItem, query, kindsOf(r))) : resolved
  const fuzzy = Boolean(query) && exact.length === 0
  const filtered = fuzzy ? resolved.filter((r) => matchItem(r.cardItem, query, kindsOf(r), { fuzzy: true })) : exact

  function renderGrid(entries) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 relative z-10 mt-2">
        {entries.map((r) => {
          const meta = GLASS_META[r.cardItem.color] ?? GLASS_META.slate;
          const progressPct = courseProgressPct(r, getLessonProgress)
          return (
            <div
              key={`${r.kind}-${r.key}`}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setOpenItem(r)
                }
              }}
              onClickCapture={(e) => { e.preventDefault(); e.stopPropagation(); setOpenItem(r) }}
              className="h-[110px] cursor-pointer min-w-0 rounded-2xl focus-visible:outline-app-accent"
            >
              <fieldset
                className={`h-full min-w-0 w-full border-[2px] ${meta.border} bg-white/80 dark:bg-[#0b0f19]/95 backdrop-blur-2xl rounded-[20px] transition-all duration-300 hover:-translate-y-1 group/fieldset relative z-10 overflow-hidden`}
                style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}
                onMouseEnter={(e) => { if (document.documentElement.classList.contains('dark')) e.currentTarget.style.boxShadow = meta.glow }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.05)' }}
              >
                <legend className={`px-2 mx-4 text-[10px] font-black uppercase tracking-wider ${meta.text} relative z-20 bg-[#f8fafc] dark:bg-[#0b0f19] rounded-full`}>
                  {KIND_LABEL[r.badgeKind] ?? r.badgeKind.toUpperCase()}
                  <ArrowUpRight aria-hidden size={12} className="ml-1 inline-block transition-transform group-hover/fieldset:translate-x-0.5" />
                </legend>

                {progressPct !== null && (
                  <div className="absolute top-2.5 right-3 z-20">
                    <span className={`text-[10px] font-bold ${meta.text} bg-white/40 dark:bg-black/30 px-2 py-1 rounded-full backdrop-blur-sm border border-black/5 dark:border-white/5 shadow-sm`}>
                      {progressPct.completed} / {progressPct.total}
                    </span>
                  </div>
                )}

                {/* Wrap content in a rounded overflow-hidden container to clip PremiumHeaderBackground */}
                <div className="absolute inset-0 z-0 overflow-hidden rounded-[18px] pointer-events-none">
                  <PremiumHeaderBackground meta={meta} />
                  <div className={`absolute right-[-10px] top-1/2 -translate-y-1/2 pointer-events-none select-none leading-none font-black text-[80px] tracking-tighter opacity-[0.06] dark:opacity-[0.12] ${meta.text}`}>
                    {r.cardItem.cover?.mark || r.cardItem.icon || r.cardItem.emoji}
                  </div>
                </div>

                <div className="relative z-10 flex items-center h-full px-4 pb-2 pt-0 min-w-0">
                  <span className="text-[2.5rem] leading-none filter drop-shadow-sm transition-transform duration-300 group-hover/fieldset:scale-110 mr-3">
                    {r.cardItem.icon || r.cardItem.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    <h4 className={`font-extrabold text-[15px] leading-tight drop-shadow-sm tracking-tight ${meta.text} truncate`}>
                      {r.cardItem.label}
                    </h4>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] font-medium block truncate mt-1" title={r.cardItem.description || r.cardItem.desc}>
                      {r.cardItem.description || r.cardItem.desc}
                    </span>
                    {r.size && (
                      <span className={`text-[10px] font-bold block mt-1 ${r.size.inProgress ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}>
                        {courseSizeText(r.size)}
                      </span>
                    )}
                    {progressPct !== null && (
                      <div className="mt-2.5 w-full h-1.5 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full ${meta.bar} transition-all duration-500`} style={{ width: `${progressPct.pct * 100}%` }} />
                      </div>
                    )}
                  </div>
                </div>
              </fieldset>
            </div>
          )
        })}
      </div>
    )
  }

  function launch(entry) {
    setOpenItem(null)
    launchEntry(entry, { navigate, openPin })
  }

  const groupMeta = filtered.length > 0 ? (GLASS_META[filtered[0].cardItem.color] ?? GLASS_META.slate) : GLASS_META.slate;

  return (
    <fieldset className={`rounded-[32px] border-[2px] ${groupMeta.outerBorder} px-6 pb-6 pt-2 sm:px-8 sm:pb-8 sm:pt-2 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-2xl relative shadow-[0_20px_40px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.2)] min-w-0 z-10`}>
      
      {/* Subtle Background Glow for the Table Container */}
      <div className={`absolute -top-40 -left-40 w-96 h-96 bg-gradient-to-br ${groupMeta.header} rounded-full blur-[100px] opacity-[0.15] dark:opacity-[0.25] pointer-events-none`} />

      <legend className={`px-4 mx-2 sm:mx-4 text-3xl font-black tracking-tight bg-gradient-to-r ${groupMeta.header} bg-clip-text text-transparent filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.1)]`}>
        {group.label}
      </legend>

      {query && (
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2" role="status">
          {filtered.length === 0
            ? `No matches for "${query}"${group.label.includes(`"${query}"`) ? '' : ` in ${group.label}`}.`
            : fuzzy
              ? `No exact matches for "${query}". ${filtered.length} close ${filtered.length === 1 ? 'match' : 'matches'}:`
              : `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'}`}
        </p>
      )}
      {filtered.length === 0 ? (
        <div className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          <p>Try a shorter or different word{onSearch ? ', or one of these:' : '.'}</p>
          {onSearch && (
            <div className="flex flex-wrap gap-2 mt-3">
              {POPULAR.map((topic) => (
                <button key={topic} type="button" onClick={() => onSearch(topic)} className="px-3 py-1.5 rounded-full border border-slate-300 dark:border-slate-600 bg-white/70 dark:bg-slate-800/70 hover:border-indigo-400 font-semibold">
                  {topic}
                </button>
              ))}
              <button type="button" onClick={() => onSearch('')} className="px-3 py-1.5 rounded-full font-semibold text-indigo-600 dark:text-indigo-300 hover:underline">
                Clear the search
              </button>
            </div>
          )}
        </div>
      ) : (
        groupByTopic ? (
          <div className="relative mt-4 space-y-5">
            {catalogSections(filtered).map(section => (
              <CatalogSection key={section.id} section={section}>
                {(_, entries) => renderGrid(entries)}
              </CatalogSection>
            ))}
          </div>
        ) : renderGrid(filtered)
      )}

      <ItemInfoModal item={openItem} onClose={() => setOpenItem(null)} onLaunch={() => launch(openItem)} getLessonProgress={getLessonProgress} />
    </fieldset>
  )
}
