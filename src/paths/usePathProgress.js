import { useCallback } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import { useProgress } from '../hooks/useProgress.js'
import { pathProgress, stepStatus } from './pathProgress.ts'

const NO_MARKS = {}

/** The learner's progress along any path, and a way to mark a step as known. */
export function usePathProgress() {
  const { getLessonProgress } = useProgress()
  const { pushNow } = useAuth() ?? {}
  const [marks, setMarks] = useLocalStorage('oc-paths', NO_MARKS)
  const lessonStatus = stepId => getLessonProgress(stepId).status

  const setKnown = useCallback((stepId, known) => {
    setMarks(current => ({ ...current, [stepId]: { known, at: Date.now() } }))
    pushNow?.()
  }, [setMarks, pushNow])

  return {
    statusOf: stepId => stepStatus(stepId, marks, lessonStatus),
    progressOf: path => pathProgress(path, marks, lessonStatus),
    setKnown,
  }
}
