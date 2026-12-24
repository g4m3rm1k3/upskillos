// "Continue where you left off": the lessons opened and not finished, each with where the learner is
// in it and one click back. Renders nothing when there are none.
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Play } from 'lucide-react'
import { useProgress } from '../../hooks/useProgress.js'
import { continueLessons } from '../../data/continueLessons.js'
import { GLASS_META } from '../../styles/courseColors.js'

export default function ContinueLessons({ limit = 6, className = '' }) {
  const { progress, getLessonProgress } = useProgress()
  const items = useMemo(() => continueLessons(progress, getLessonProgress, limit), [progress, getLessonProgress, limit])
  if (!items.length) return null
  return (
    <section className={className} aria-labelledby="continue-heading">
      <h2 id="continue-heading" className="text-xl font-extrabold tracking-tight text-app-text mb-4 flex items-center gap-2">
        <Clock size={18} className="text-indigo-500 dark:text-indigo-400" /> Continue where you left off
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(item => {
          const theme = GLASS_META[item.courseColor] ?? GLASS_META.slate
          return (
            <Link
              key={item.key}
              to={item.path}
              className={`group flex items-center justify-between gap-3 p-4 bg-app-panel rounded-2xl border ${theme.border} shadow-sm hover:border-app-accent hover:shadow-md focus-visible:outline-app-accent transition`}
            >
              <div className="min-w-0">
                <div className={`text-[11px] font-bold uppercase tracking-wide mb-1 ${theme.text}`}>{item.courseLabel}</div>
                <div className="font-semibold text-app-text truncate" title={item.title}>{item.title}</div>
                <div className="text-xs text-app-muted mt-1">{item.position}</div>
              </div>
              <span className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 h-9 rounded-full bg-app-accent-soft text-xs font-bold text-app-accent group-hover:bg-app-accent group-hover:text-app-on-accent transition-all">
                <Play size={12} className="fill-current" /> Continue
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
