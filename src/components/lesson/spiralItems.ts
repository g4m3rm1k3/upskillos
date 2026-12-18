// What a lesson's `spiral` entries mean. Lessons were written over time with several
// field names; everything is turned into one shape here so the component only draws.
// No React: tested in spiralItems.test.ts.
import { findLessonById } from '../../courses/lessonLookup'

/** Any shape found in src/courses. New lessons should use { lessonId, label, note }. */
export type RawSpiralItem = string | {
  lessonId?: string
  id?: string
  label?: string
  topic?: string
  where?: string
  note?: string
  why?: string
  reason?: string
  preview?: string
}

export interface SpiralItem {
  title?: string
  note?: string
  /** Set when the entry names a lesson that exists. */
  href?: string
}

function toSpiralItem(raw: RawSpiralItem, courseId?: string): SpiralItem | null {
  if (typeof raw === 'string') {
    const lesson = findLessonById(raw, courseId)
    if (lesson) return lesson
    return raw.trim() ? { note: raw } : null
  }
  const id = raw.lessonId ?? raw.id
  const lesson = id ? findLessonById(id, courseId) : null
  const label = raw.label ?? raw.topic
  const item: SpiralItem = {
    title: (label && raw.where ? `${label} (${raw.where})` : label) || lesson?.title,
    note: raw.note || raw.why || raw.reason || raw.preview,
    href: lesson?.href,
  }
  return item.title || item.note ? item : null
}

/** The entries worth showing; one with nothing to say is dropped instead of drawn as a blank card. */
export function toSpiralItems(raw: RawSpiralItem[] = [], courseId?: string): SpiralItem[] {
  return raw.map(entry => toSpiralItem(entry, courseId)).filter(item => item !== null)
}

/** True when the entries are study advice, not topics or lessons to go back to. */
export const isAdvice = (items: SpiralItem[]) => items.every(item => !item.title)
