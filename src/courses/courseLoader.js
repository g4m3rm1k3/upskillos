// Auto-discovers courses from src/courses/{courseId}/{N}-{chapterSlug}/{NNN}-{lessonSlug}.js
// Paths are parsed eagerly for structure; lesson content is loaded lazily on demand.

import { GLASS_META } from '../styles/courseColors.js'
import LESSON_TITLES from '../data/lessonTitles.json'
// "<chapterId>/<slug>" (as in the lesson's route) -> the lesson's own `id` field, pre-built by
// scripts/build-lesson-ids.mjs (runs automatically before dev/build). Used
// to construct stable, rename-proof progress keys instead of the old
// route-derived ones (which broke when lesson files got renamed — confirmed
// real incident).
import LESSON_IDS from '../data/lessonIds.json'

// Lazy: only the paths are read here. The pattern leaves out viz/ folders and their tests.
const ALL_MODULES = import.meta.glob('./*/[0-9]*/[0-9]*.js')

const META_MODULES = import.meta.glob('./*/meta.json', { eager: true })

const COLORS = Object.keys(GLASS_META)

function slugToTitle(slug) {
  return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

// Build structural tree from file paths only — no content loaded
// tree: { [courseId]: { [chapterNum]: { number, title, lessons: [{ title, slug, order, _path }] } } }
const tree = {}

for (const filePath of Object.keys(ALL_MODULES)) {
  const rel = filePath.replace(/^\.\//, '')
  const parts = rel.split('/')
  if (parts.length !== 3) continue

  const [courseId, chapterFolder, filename] = parts

  const chm = chapterFolder.match(/^(\d+)-(.+)$/)
  if (!chm) continue
  const chapterNum = parseInt(chm[1], 10)
  const chapterTitle = slugToTitle(chm[2])

  const fm = filename.replace(/\.js$/, '').match(/^(\d+)-(.+)$/)
  if (!fm) continue
  const lessonOrder = parseInt(fm[1], 10)
  const lessonSlug = fm[2]

  const chapterId = `${courseId}-${chapterNum}`
  if (!tree[courseId]) tree[courseId] = {}
  if (!tree[courseId][chapterNum]) {
    tree[courseId][chapterNum] = { number: chapterId, title: chapterTitle, lessons: [] }
  }
  tree[courseId][chapterNum].lessons.push({
    title: LESSON_TITLES[`${courseId}-${chapterNum}/${lessonSlug}`] ?? slugToTitle(lessonSlug),
    slug: lessonSlug,
    id: LESSON_IDS[`${chapterId}/${lessonSlug}`] ?? null,
    _order: lessonOrder,
    _path: filePath,
  })
}

export function getChapters(courseId) {
  return Object.entries(tree[courseId] ?? {})
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .map(([, ch]) => ({
      ...ch,
      lessons: [...ch.lessons]
        .sort((a, b) => a._order - b._order)
        .map(({ _order, _path, ...l }) => l),
      course: courseId,
    }))
}

export function getAllChapters() {
  return Object.keys(tree).flatMap(getChapters)
}

// "<courseId>/<slug>" -> id, the shape of the old route-derived progress keys that
// progressMigration.ts converts. Built from LESSON_IDS (synchronous, no lazy loading). When two
// chapters of a course share a slug, an old "<courseId>/<slug>" key cannot say which lesson it
// meant, so that slug is left out and its old progress is not guessed at.
let LEGACY_ID_LOOKUP = null
export function getLessonIdLookup() {
  if (LEGACY_ID_LOOKUP) return LEGACY_ID_LOOKUP
  const lookup = {}, ambiguous = new Set()
  for (const [key, id] of Object.entries(LESSON_IDS)) {
    const m = key.match(/^(.+)-\d+\/(.+)$/)
    if (!m) continue
    const legacyKey = `${m[1]}/${m[2]}`
    if (legacyKey in lookup) ambiguous.add(legacyKey)
    lookup[legacyKey] = id
  }
  for (const key of ambiguous) delete lookup[key]
  LEGACY_ID_LOOKUP = lookup
  return lookup
}

const courseIds = [...new Set([
  ...Object.keys(tree),
  ...Object.keys(META_MODULES).map(p => p.replace(/^\.\//, '').replace('/meta.json', '')),
])].sort()

export function getAllCourses() {
  return courseIds.map((courseId, i) => {
    const mod = META_MODULES[`./${courseId}/meta.json`]
    const data = mod?.default ?? mod ?? {}
    return {
      key: courseId,
      label: data.label ?? slugToTitle(courseId),
      description: data.description ?? '',
      icon: data.icon ?? '📚',
      color: GLASS_META[data.color] ? data.color : COLORS[i % COLORS.length],
      domain: data.domain ?? 'other',
      path: `/course/${courseId}`,
    }
  })
}

export function getCourseMeta(courseId) {
  const mod = META_MODULES[`./${courseId}/meta.json`]
  if (!mod && !tree[courseId]) return null
  const data = mod?.default ?? mod ?? {}
  const i = courseIds.indexOf(courseId)
  return {
    id: courseId,
    label: data.label ?? slugToTitle(courseId),
    description: data.description ?? '',
    icon: data.icon ?? '📚',
    color: GLASS_META[data.color] ? data.color : COLORS[i >= 0 ? i % COLORS.length : 0],
  }
}

function chapterLessons(chapterId) {
  const [, courseId, chapterNum] = chapterId.match(/^(.+)-(\d+)$/) ?? []
  return tree[courseId]?.[Number(chapterNum)]?.lessons ?? []
}

/** The lesson's file as this folder's globs name it, or undefined when there is no such lesson. */
export function lessonFilePath(chapterId, slug) {
  return chapterLessons(chapterId).find(l => l.slug === slug)?._path
}

/** Where a new lesson at the end of a chapter goes, as `{ path, order }`. */
export function newLessonFile(chapterId, slug) {
  const lessons = chapterLessons(chapterId)
  const order = Math.max(0, ...lessons.map(l => l._order)) + 1
  const folder = lessons[0]._path.split('/').slice(0, -1).join('/')
  return { path: `${folder}/${String(order).padStart(3, '0')}-${slug}.js`, order }
}

/** True when a lesson in any course already has this id. Ids are what progress is saved under. */
export function isLessonIdTaken(id) {
  return Object.values(LESSON_IDS).includes(id)
}

// Lazy-load a single lesson's full content on demand
export async function loadLesson(chapterId, slug) {
  const mod = await ALL_MODULES[lessonFilePath(chapterId, slug)]?.()
  if (!mod) return null
  if (mod.default) return mod.default
  if (mod.lesson) return mod.lesson
  // Old-format lessons use a named export (e.g. `export { LESSON_GEO_1_1 }`).
  // Pick the first non-default own key that resolves to a plain object.
  const named = Object.entries(mod).find(([k, v]) => k !== 'default' && v && typeof v === 'object' && !Array.isArray(v))
  return named?.[1] ?? null
}
