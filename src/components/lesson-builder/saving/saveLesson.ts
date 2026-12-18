/** Saving a lesson from the builder: what the file becomes, and what the lesson will be. */

import { lessonView } from '../state/lessonView.ts'
import type { BuilderState } from '../state/types.ts'
import { applyEdits, type Fields } from './edits.ts'
import { parseLesson } from './parseLesson.ts'
import { patchLesson, writeLesson } from './patchLesson.ts'

/** The source of the lesson file with the builder's edits in it. */
export function lessonSource(state: BuilderState): string {
  const { original } = state
  const view = lessonView(state)
  return original ? patchLesson(original.parsed, original.lesson, original.view, view) : writeLesson(view)
}

/** The lesson as the file will define it. */
export function editedLesson(state: BuilderState): Fields {
  const { original } = state
  const view = lessonView(state)
  return original ? applyEdits(original.lesson, original.view, view) as Fields : view
}

/** The state to go on editing from, once the file holds these edits. */
export function afterSaving(state: BuilderState): BuilderState {
  return { ...state, original: { lesson: editedLesson(state), parsed: parseLesson(lessonSource(state)), view: lessonView(state) } }
}
