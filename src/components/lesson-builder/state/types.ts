import type { Fields } from '../saving/edits.ts'
import type { ParsedLesson } from '../saving/parseLesson.ts'
import type { PythonKey, SectionType } from './sectionTypes.ts'

export interface Meta {
  id: string
  slug: string
  chapter: string
  order: number | string
  title: string
  subtitle: string
  tags: string[]
  aliases: string
  coreConcept: string
  prerequisites: string[]
  timeToComplete: number | string
  nextLesson: string
}

export interface Hook {
  question: string
  realWorldContext: string
  previewVisualizationId: string
}

export interface VizItem {
  _id: string
  type: 'viz'
  vizId: string
  title: string
  caption: string
  mathBridge: string
  props: Fields
  /** Which name this lesson gives the props. Both are in use. */
  _propsKey: 'props' | 'initialProps'
}

/** One item of a section: a group of paragraphs, a picture, a visualization, a callout… */
export type Item =
  | { _id: string; type: 'prose'; paragraphs: string[]; _asMarkdown?: boolean }
  | { _id: string; type: 'image'; importPath: string; src?: unknown; alt: string; caption: string }
  | VizItem
  | { _id: string; type: 'callout'; calloutType: string; title: string; body: string; _flat?: boolean }
  /** Anything without an editor of its own. It can be edited as raw data. */
  | { _id: string; type: 'other'; data: unknown }

export interface Section {
  _id: string
  type: SectionType
  /** Intuition, rigor and math have `blocks`, or the older `prose` with `children`. */
  blocks?: Item[]
  prose?: string[]
  children?: Item[]
  callouts?: unknown[]
  equations?: unknown[]
  /** Examples, challenges, quiz and the other plain lists. */
  items?: unknown[]
  /** The Python notebook. */
  cells?: unknown[]
  _pythonKey?: PythonKey
  [field: string]: unknown
}

/** The lesson being edited, as it was when it was opened. */
export interface OriginalLesson {
  lesson: Fields
  parsed: ParsedLesson
  /** What `lessonView` gave before any edits. */
  view: Fields
}

export interface BuilderState {
  /** For example `calculus-2`. Empty until a new lesson has been given a place. */
  chapterId: string
  lessonSlug: string
  meta: Meta
  hook: Hook
  mentalModel: string[]
  sections: Section[]
  /** Null for a new lesson. */
  original: OriginalLesson | null
}
