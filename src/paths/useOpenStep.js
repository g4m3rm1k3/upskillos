import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useOpenLab } from '../components/desktop/useOpenLab.js'
import { findStep } from './learningPaths.ts'

/** Opens a step: a lesson as a page that knows the path or goal it was opened from (`?path=<id>` or `?goal=<id>`), a lab, series or project in its window over the current page. */
export function useOpenStep(pathId, from = 'path') {
  const navigate = useNavigate()
  const openLab = useOpenLab()
  return useCallback((stepId, id = pathId) => {
    const { kind, target } = findStep(stepId)
    if (kind === 'lab') openLab(target)
    else if (kind === 'series') openLab('lesson-engine', `?series=${target}`)
    else if (kind === 'project') openLab('project-studio', `?track=${target}`)
    else navigate(id ? `${target}?${from}=${id}` : target)
  }, [navigate, openLab, pathId, from])
}
