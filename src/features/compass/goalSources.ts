// Finds what in the app a goal could be made of, from what the learner typed, and lists its lessons in
// stages. It matches words against real titles and descriptions; nothing is generated.
import { getAllCourses, getChapters } from '../../courses/courseLoader.js'
import { buildProgressKey } from '../../context/progressMigration.ts'
import { LABS } from '../../labs/labRegistryLoader.js'
import { SERIES } from '../../labs/lesson-engine/series.ts'
import { findStep, getPath, listSteps, PATHS } from '../../paths/learningPaths.ts'
import { isBig } from './goalPlan'
import type { Plan, TrackSource } from './types'

export interface Material extends TrackSource { title: string; icon: string; about: string; kindLabel: string; count: number }
export interface MaterialStage { key: string; title: string; why?: string; steps: string[]; optional?: boolean }

const FILLER = new Set('a an and be become better do for from get good how i in into is it know learn learning master me my of on or study the to understand understanding up use using want with'.split(' '))
export const words = (text: string) => text.toLowerCase().split(/[^a-z0-9+#]+/).filter(w => w && !FILLER.has(w))

type Entry = Material & { titleWords: string[]; aboutWords: string[]; rank: number }
let entries: Entry[] | null = null

function allEntries(): Entry[] {
  const entry = (m: Material, more: string, rank: number): Entry => ({ ...m, titleWords: words(m.title), aboutWords: words(`${m.about} ${more}`), rank })
  const labs = new Map((LABS as { key: string; desc?: string; emoji?: string; kind?: string; tags?: string[] }[]).map(lab => [lab.key, lab]))
  return [
    ...PATHS.map(path => entry({ kind: 'path', id: path.id, title: path.title, icon: path.icon, about: path.goal, kindLabel: 'Learning path', count: stagesOf({ kind: 'path', id: path.id }).filter(s => !s.optional).flatMap(s => s.steps).length }, path.stages.map(s => s.title).join(' '), 3)),
    ...getAllCourses().map(course => entry({ kind: 'course', id: course.key, title: course.label, icon: course.icon, about: course.description, kindLabel: 'Course', count: stagesOf({ kind: 'course', id: course.key }).flatMap(s => s.steps).length }, course.key, 2)).filter(c => c.count),
    ...listSteps().filter(step => isBig(step.id)).flatMap(step => {
      const lab = step.kind === 'lab' ? labs.get(step.target) : undefined
      if (lab?.kind === 'sandbox') return [] // a place to experiment, with nothing to finish
      return [entry({ kind: 'step', id: step.id, title: step.title, icon: lab?.emoji ?? (step.kind === 'project' ? '🛠️' : '📘'), about: lab?.desc ?? step.from, kindLabel: step.kind === 'lab' ? 'Lab' : step.kind === 'series' ? 'Lesson series' : 'Project', count: 1 }, `${lab?.tags?.join(' ') ?? ''} ${step.from}`, 1)]
    }),
  ]
}

const hits = (word: string, list: string[]) => list.some(w => w === word || (word.length > 2 && w.startsWith(word)) || (w.length > 3 && word.startsWith(w)))

/** Paths, courses and labs that share words with `text`, best first. With no text: the learning paths. */
export function findMaterials(text: string, limit = 8): Material[] {
  entries ??= allEntries()
  const wanted = [...new Set(words(text))]
  if (!wanted.length) return entries.filter(e => e.kind === 'path').slice(0, limit)
  return entries
    .map(e => ({ e, score: wanted.reduce((sum, w) => sum + (hits(w, e.titleWords) ? 10 : hits(w, e.aboutWords) ? 3 : 0), 0) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.e.rank - a.e.rank || a.e.titleWords.length - b.e.titleWords.length)
    .slice(0, limit).map(({ e }) => e)
}

export function getMaterial(source: TrackSource): Material | undefined {
  entries ??= allEntries()
  return entries.find(e => e.kind === source.kind && e.id === source.id)
}

/** A source's lessons, in the stages or chapters it has. */
export function stagesOf({ kind, id }: TrackSource): MaterialStage[] {
  if (kind === 'path') return (getPath(id)?.stages ?? []).map((s, i) => ({ key: `path:${id}:${i}`, title: s.title, why: s.why, steps: s.steps, optional: s.optional }))
  if (kind === 'course') return getChapters(id).map((ch: { number: string; title: string; lessons: { id?: string; slug: string }[] }) => ({
    key: `course:${ch.number}`, title: ch.title, steps: ch.lessons.map(l => buildProgressKey(id, l)).filter(step => findStep(step)),
  })).filter((s: MaterialStage) => s.steps.length)
  const step = findStep(id)
  return step ? [{ key: id, title: step.title, steps: [id] }] : []
}

/** How many sittings to suggest for a lab, series or project: a series' own count, or a guess the learner corrects. */
export function suggestedSittings(stepId: string): number {
  const series = stepId.startsWith('series:') && SERIES.find(s => s.id === stepId.slice('series:'.length))
  return series ? series.levels.length : 5
}

/** A goal's chosen steps, under the stages they came from. Each step appears once. */
export function goalStages(plan: Plan): MaterialStage[] {
  const left = new Set(plan.track?.steps ?? [])
  const stages = (plan.track?.sources ?? []).flatMap(stagesOf).map(stage => ({ ...stage, steps: stage.steps.filter(id => left.delete(id)) })).filter(s => s.steps.length)
  const others = [...left].filter(id => findStep(id))
  return others.length ? [...stages, { key: 'others', title: 'Other lessons', steps: others }] : stages
}

/** The steps chosen in the form, in the order the sources teach them. */
export const orderedSteps = (sources: TrackSource[], chosen: Set<string>) => [...new Set(sources.flatMap(stagesOf).flatMap(s => s.steps))].filter(id => chosen.has(id))
