// How far a learner is along a path. A step counts when its lesson is complete, or when the
// learner has said they know it. What is saved belongs to the step, not the path: a lesson that
// is done is done in every path, and changing a path never loses anyone's progress.

import type { LearningPath } from './learningPaths.ts'

type Stages = Pick<LearningPath, 'stages'>

/** The learner's own marks, by step id. `at` decides between two devices. */
export type StepMarks = Record<string, { known: boolean; at: number }>

export type StepStatus = 'complete' | 'known' | 'started' | 'new'

/** A lesson's or a series' status from its saved progress: 'complete', 'in-progress' or 'not-started'. */
type LessonStatus = (stepId: string) => string

export function stepStatus(stepId: string, marks: StepMarks, lessonStatus: LessonStatus): StepStatus {
  const status = /^(lab|project):/.test(stepId) ? 'not-started' : lessonStatus(stepId)
  if (status === 'complete') return 'complete'
  if (marks[stepId]?.known) return 'known'
  return status === 'in-progress' ? 'started' : 'new'
}

/** A Lesson Engine series' status, from its level numbers and the saved "series:level" keys. */
export function seriesStatus(seriesId: string, levels: number[], completed: string[]): string {
  const done = levels.filter(level => completed.includes(`${seriesId}:${level}`)).length
  if (done === 0) return 'not-started'
  return done === levels.length ? 'complete' : 'in-progress'
}

const isDone = (status: StepStatus) => status === 'complete' || status === 'known'

export interface PathProgress {
  done: number
  total: number
  /** The first step that still has to be done, or null at the end. */
  next: string | null
}

export function pathProgress(path: Stages, marks: StepMarks, lessonStatus: LessonStatus): PathProgress {
  const required = path.stages.filter(stage => !stage.optional).flatMap(stage => stage.steps)
  const left = required.filter(step => !isDone(stepStatus(step, marks, lessonStatus)))
  return { done: required.length - left.length, total: required.length, next: left[0] ?? null }
}

export interface Place {
  /** Its number among the steps that count, or null for an optional step. */
  position: number | null
  count: number
  following: string | null
}

/** Where a step is in a path, and the step after it. */
export function placeInPath(path: Stages, stepId: string): Place | null {
  const steps = path.stages.flatMap(stage => stage.steps)
  const required = path.stages.filter(stage => !stage.optional).flatMap(stage => stage.steps)
  const index = steps.indexOf(stepId)
  if (index < 0) return null
  return { position: required.indexOf(stepId) + 1 || null, count: required.length, following: steps[index + 1] ?? null }
}
