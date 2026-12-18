// Edits that have not been saved to a file yet, kept in this browser.

import { same } from '../saving/edits'

const PREFIX = 'oc-lesson-draft:'

const keyOf = (chapterId, lessonSlug) => `${PREFIX}${chapterId}/${lessonSlug}`

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

export function readDraft(chapterId, lessonSlug) {
  return read(keyOf(chapterId, lessonSlug))
}

/** Saves `{ title, isNew, draft }`, or forgets it once nothing differs from the lesson. */
export function writeDraft(chapterId, lessonSlug, entry) {
  if (same(entry.draft.before, entry.draft.after)) return removeDraft(chapterId, lessonSlug)
  localStorage.setItem(keyOf(chapterId, lessonSlug), JSON.stringify(entry))
}

export function removeDraft(chapterId, lessonSlug) {
  localStorage.removeItem(keyOf(chapterId, lessonSlug))
}

/** Every draft in this browser, as `{ chapterId, lessonSlug, title, isNew }`. */
export function listDrafts() {
  return Object.keys(localStorage).filter(key => key.startsWith(PREFIX)).flatMap(key => {
    const entry = read(key)
    const [chapterId, lessonSlug] = key.slice(PREFIX.length).split('/')
    return entry ? [{ chapterId, lessonSlug, title: entry.title || lessonSlug, isNew: entry.isNew }] : []
  })
}
