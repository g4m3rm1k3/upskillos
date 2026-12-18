import { useContext } from 'react'
import { ProgressContext } from '../../context/ProgressContext.jsx'
import { LessonKeyContext } from '../lesson/LessonKeyContext.js'

/**
 * Which notebook challenges the learner has solved in this lesson. They are saved with the lesson's
 * progress, so they reach the learner's other devices. Outside a lesson nothing is saved.
 */
export function useSolvedChallenges() {
  const lessonKey = useContext(LessonKeyContext)
  const progress = useContext(ProgressContext)
  const solved = progress?.progress[lessonKey]?.solvedChallenges ?? []
  return {
    isSolved: (id) => solved.includes(id),
    markSolved: (id) => { if (lessonKey && progress) progress.markChallengeSolved(lessonKey, id) },
  }
}
