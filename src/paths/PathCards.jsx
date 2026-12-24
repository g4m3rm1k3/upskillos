// One card for each learning path, with how far the learner is.

import { ArrowUpRight } from 'lucide-react'
import { GLASS_META } from '../styles/courseColors.js'
import { Link } from 'react-router-dom'
import { PATHS } from './learningPaths.ts'
import ProgressBar from './ProgressBar.jsx'
import { usePathProgress } from './usePathProgress.js'

export default function PathCards({ paths = PATHS, meta = GLASS_META.indigo }) {
  const { progressOf } = usePathProgress()
  return (
    <ul className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr))]">
      {paths.map(path => {
        const { done, total } = progressOf(path)
        return (
          <li key={path.id}>
            <Link to={`/paths/${path.id}`} className={`relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl border ${meta.border} bg-app-panel p-5 shadow-sm transition hover:shadow-md hover:border-app-accent focus-visible:outline-2 focus-visible:outline-app-accent focus-visible:outline-offset-2`}>
              <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${meta.header}`} />
              <span className="flex items-center gap-3 text-lg font-extrabold tracking-tight text-app-text">
                <span aria-hidden className="text-3xl">{path.icon}</span>{path.title}
                <ArrowUpRight aria-hidden className="ml-auto shrink-0 text-app-accent" size={18} />
              </span>
              <span className="text-sm leading-relaxed text-app-text">{path.goal}</span>
              <span className="mt-auto pt-2 text-xs text-app-muted"><strong>Starting point</strong><br />{path.startsFrom}</span>
              <ProgressBar done={done} total={total} />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
