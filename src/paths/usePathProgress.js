import { useCallback } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { updateLocalStorageKey, useLocalStorage } from '../hooks/useLocalStorage.js'
import { useProgress } from '../hooks/useProgress.js'
import { getSeries } from '../labs/lesson-engine/series.ts'
import { pathProgress, seriesStatus, stepStatus } from './pathProgress.ts'

const NO_MARKS = {}
const NO_LEVELS = []

/** The learner's progress along any path, and a way to mark a step as known. */
export function usePathProgress() {
  const { getLessonProgress } = useProgress()
  const { pushNow } = useAuth() ?? {}
  const [marks] = useLocalStorage('oc-paths', NO_MARKS)
  // The levels done in Lesson Engine, as "series:level". The lab writes this key itself.
  const [levelsDone] = useLocalStorage('oc-lesson-progress', NO_LEVELS)
  const lessonStatus = stepId => {
    if (!stepId.startsWith('series:')) return getLessonProgress(stepId).status
    const series = getSeries(stepId.slice('series:'.length))
    return series ? seriesStatus(series.id, series.levels.map(l => l.level), levelsDone) : 'not-started'
  }

  const setKnown = useCallback((stepId, known) => {
    updateLocalStorageKey('oc-paths', current => ({ ...current, [stepId]: { known, at: Date.now() } }))
    pushNow?.()
  }, [pushNow])

  return {
    marks,
    statusOf: stepId => stepStatus(stepId, marks, lessonStatus),
    progressOf: path => pathProgress(path, marks, lessonStatus),
    setKnown,
  }
}
