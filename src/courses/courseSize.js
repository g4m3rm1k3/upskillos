// How big a course is, from the lesson files themselves, for the places that describe a course before
// it is opened (catalog cards, the course page). A course with fewer than STUB_LESSONS lessons is
// still being written, and says so: a card promising a deep dive that opens on one lesson misleads.
import { getChapters } from './courseLoader.js'

export const STUB_LESSONS = 5

export function courseSize(key) {
  const chapters = getChapters(key)
  const lessons = chapters.reduce((n, ch) => n + ch.lessons.length, 0)
  return { lessons, chapters: chapters.length, inProgress: lessons < STUB_LESSONS }
}

export function courseSizeText({ lessons, chapters, inProgress }) {
  const count = `${lessons} ${lessons === 1 ? 'lesson' : 'lessons'}`
  return inProgress ? `${count} · still being written` : `${count} · ${chapters} ${chapters === 1 ? 'chapter' : 'chapters'}`
}
