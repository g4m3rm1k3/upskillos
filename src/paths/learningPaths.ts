// Learning paths: an ordered choice of lessons and labs that leads to one goal.
// Each file in catalog/ is a path; its file name is the path's id and its address, #/paths/<id>.
//
// A step is named by an id that never changes: a lesson by its progress key
// ("calculus::ch2-000", the course and the lesson's id), a lab by "lab:<folder>".

import { getAllChapters, getCourseMeta } from '../courses/courseLoader.js'
import { buildProgressKey } from '../context/progressMigration.ts'
import { LABS } from '../labs/labRegistryLoader.js'

export interface Stage {
  title: string
  /** Why these steps come now, and what they make possible. */
  why: string
  steps: string[]
  /** Optional steps don't count towards finishing the path. */
  optional?: boolean
}

export interface LearningPath {
  id: string
  title: string
  icon: string
  topic?: string
  /** Where the path starts: what the learner can already do. */
  startsFrom: string
  /** What the learner can do at the end. */
  goal: string
  /** Where it goes in the list. */
  order: number
  stages: Stage[]
}

export interface Step {
  id: string
  kind: 'lesson' | 'lab'
  title: string
  /** The course a lesson belongs to, or "Lab". */
  from: string
  /** A lesson's address, or the lab's name for useOpenLab. */
  target: string
}

const FILES = import.meta.glob('./catalog/*.js', { eager: true, import: 'default' }) as Record<string, Omit<LearningPath, 'id'>>

export const PATHS: LearningPath[] = Object.entries(FILES)
  .map(([file, path]) => ({ id: file.split('/').pop()!.replace('.js', ''), ...path }))
  .sort((a, b) => a.order - b.order)

export function getPath(id: string | null | undefined): LearningPath | undefined {
  return PATHS.find(path => path.id === id)
}

let stepsById: Map<string, Step> | null = null

function allSteps(): Map<string, Step> {
  const lessons = getAllChapters().flatMap(({ number, course, lessons: inChapter }) =>
    inChapter.map((lesson: { id: string; slug: string; title: string }): Step => ({
      id: buildProgressKey(course, lesson), kind: 'lesson', title: lesson.title,
      from: getCourseMeta(course)?.label ?? course, target: `/chapter/${number}/${lesson.slug}`,
    })))
  const labs = LABS.map((lab): Step => ({ id: `lab:${lab.key}`, kind: 'lab', title: lab.label, from: 'Lab', target: lab.key }))
  return new Map([...lessons, ...labs].map(step => [step.id, step]))
}

/** The lesson or lab a step id names, or undefined when there is none. */
export function findStep(id: string): Step | undefined {
  stepsById ??= allSteps()
  return stepsById.get(id)
}
