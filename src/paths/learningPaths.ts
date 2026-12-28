// Learning paths: an ordered choice of lessons and labs that leads to one goal.
// Each file in catalog/ is a path; its file name is the path's id and its address, #/paths/<id>.
//
// A step is named by an id that never changes: a lesson by its progress key
// ("calculus::ch2-000", the course and the lesson's id), a lab by "lab:<folder>", and a whole
// Lesson Engine series by "series:<its id in lesson-engine/series.ts>". A Project Studio project is
// "project:<its folder in project-studio/tracks>".

import { getAllChapters, getCourseMeta } from '../courses/courseLoader.js'
import { buildProgressKey } from '../context/progressMigration.ts'
import { LABS } from '../labs/labRegistryLoader.js'
import { SERIES } from '../labs/lesson-engine/series.ts'
import { SERIES as PROJECT_SERIES } from '../labs/project-studio/series.js'

export interface Stage {
  title: string
  /** Why these steps come now, and what they make possible. */
  why: string
  steps: string[]
  /** Something to make or explain from memory before the next stage: how the learner knows it stuck. */
  checkpoint?: string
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
  kind: 'lesson' | 'lab' | 'series' | 'project'
  title: string
  /** The course a lesson belongs to, "Lab", or a series' length, or where a project is. */
  from: string
  /** A lesson's address, the lab's name for useOpenLab, the series' id, or the project's folder. */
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
  const series = SERIES.map((s): Step => ({ id: `series:${s.id}`, kind: 'series', title: s.label, from: `Lesson Engine · ${s.levels.length} levels`, target: s.id }))
  // Only a project's name comes from here; loading its lessons would put all of Project Studio on the home page.
  const projects = PROJECT_SERIES.flatMap(s =>
    s.chapters.map(([key, label]): Step => ({ id: `project:${key}`, kind: 'project', title: label.replace(/^[\d+]+ · /, ''), from: `Project Studio · ${s.label}`, target: key })))
  return new Map([...lessons, ...labs, ...series, ...projects].map(step => [step.id, step]))
}

/** Every step there is: all lessons, labs, series and projects. */
export function listSteps(): Step[] {
  stepsById ??= allSteps()
  return [...stepsById.values()]
}

/** The lesson, lab, series or project a step id names, or undefined when there is none. */
export function findStep(id: string): Step | undefined {
  stepsById ??= allSteps()
  return stepsById.get(id)
}
