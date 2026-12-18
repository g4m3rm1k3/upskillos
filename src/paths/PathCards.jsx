// One card for each learning path, with how far the learner is.

import { Link } from 'react-router-dom'
import { PATHS } from './learningPaths.ts'
import ProgressBar from './ProgressBar.jsx'
import { usePathProgress } from './usePathProgress.js'

export default function PathCards() {
  const { progressOf } = usePathProgress()
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {PATHS.map(path => {
        const { done, total } = progressOf(path)
        return (
          <li key={path.id}>
            <Link to={`/paths/${path.id}`} className="flex h-full flex-col gap-2 rounded-2xl border border-app-line bg-app-panel p-5 transition hover:border-app-accent">
              <span className="text-lg font-semibold text-app-text"><span aria-hidden className="mr-2">{path.icon}</span>{path.title}</span>
              <span className="text-sm text-app-text">{path.goal}</span>
              <span className="mt-auto pt-2 text-xs text-app-muted">Starts from: {path.startsFrom}</span>
              <ProgressBar done={done} total={total} />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
