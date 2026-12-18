// Keeps a learner on their path while they are in one of its lessons: where they are, and what is next.
// The path is in the lesson's address (?path=<id>), so a link or the back button keeps it.

import { Link, useSearchParams } from 'react-router-dom'
import { findStep, getPath } from './learningPaths.ts'
import { placeInPath } from './pathProgress.ts'
import { useOpenStep } from './useOpenStep.js'
import { usePathProgress } from './usePathProgress.js'

export default function PathBar({ stepId }) {
  const [search] = useSearchParams()
  const path = getPath(search.get('path'))
  const { statusOf, setKnown } = usePathProgress()
  const openStep = useOpenStep(path?.id)
  const place = path && placeInPath(path, stepId)
  if (!place) return null

  const status = statusOf(stepId)
  const following = place.following && findStep(place.following)
  return (
    <aside aria-label="Your learning path" className="my-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-app-line bg-app-panel px-4 py-3 text-sm max-sm:mx-3">
      <span className="text-app-muted">
        <Link to={`/paths/${path.id}`} className="font-semibold text-app-accent"><span aria-hidden>{path.icon}</span> {path.title}</Link>
        {' '}{place.position ? `step ${place.position} of ${place.count}` : 'optional step'}
      </span>
      <span className="ml-auto flex flex-wrap items-center gap-3">
        {status === 'complete' ? <span className="text-app-ok">✓ Complete</span> : (
          <label className="flex items-center gap-2 text-app-text">
            <input type="checkbox" checked={status === 'known'} onChange={event => setKnown(stepId, event.target.checked)} />
            I know this
          </label>
        )}
        {following && (
          <button type="button" onClick={() => openStep(following.id)} className="rounded-lg bg-app-accent px-3 py-1.5 text-app-on-accent">
            Next: {following.title}
          </button>
        )}
      </span>
    </aside>
  )
}
