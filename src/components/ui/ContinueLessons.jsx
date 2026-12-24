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
      <h2 id="continue-heading" className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
        <Clock size={18} className="text-indigo-500 dark:text-indigo-400" /> Continue where you left off
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(item => {
          const theme = GLASS_META[item.courseColor] ?? GLASS_META.slate
          return (
            <Link
              key={item.key}
              to={item.path}
              className="group flex items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-lg transition-all"
            >
              <div className="min-w-0">
                <div className={`text-[11px] font-bold uppercase tracking-wide mb-1 ${theme.text}`}>{item.courseLabel}</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100 truncate" title={item.title}>{item.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{item.position}</div>
              </div>
              <span className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 h-9 rounded-full border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 group-hover:bg-slate-50 dark:group-hover:bg-slate-800 transition-all">
                <Play size={12} className="fill-current" /> Continue
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
