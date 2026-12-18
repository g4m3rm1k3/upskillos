/** Turns a lesson into the state the builder edits. `lessonView.ts` goes the other way. */

import { applyEdits, isFields, isImportedFile, type Fields } from '../saving/edits.ts'
import { importedPaths, parseLesson } from '../saving/parseLesson.ts'
import { lessonView } from './lessonView.ts'
import { LIST_SECTIONS, PYTHON_KEYS, SECTION_TYPES, type PythonKey, type SectionType } from './sectionTypes.ts'
import type { BuilderState, Hook, Item, Meta, Section, VizItem } from './types.ts'

let nextId = 0
export const newId = () => `item-${nextId++}`

const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const texts = (value: unknown) => list(value) as string[]

const EMPTY_META: Meta = {
  id: '', slug: '', chapter: '', order: '', title: '', subtitle: '', tags: [],
  aliases: '', coreConcept: '', prerequisites: [], timeToComplete: '', nextLesson: '',
}

export function newViz(fields: Partial<VizItem> = {}): VizItem {
  return { _id: newId(), type: 'viz', vizId: '', title: '', caption: '', mathBridge: '', props: {}, _propsKey: 'initialProps', ...fields }
}

export function newNotebook(): VizItem {
  return newViz({ vizId: 'PythonNotebook', props: { initialCells: [] } })
}

export function newItem(type: string): Item {
  const _id = newId()
  switch (type) {
    case 'image': return { _id, type, importPath: '', alt: '', caption: '' }
    case 'viz': return newViz()
    case 'callout': return { _id, type, calloutType: 'insight', title: '', body: '' }
    default: return { _id, type: 'prose', paragraphs: [] }
  }
}

const FIRST_ITEM: Partial<Record<SectionType, () => Fields>> = {
  examples: () => ({ title: 'Example 1', problem: '', steps: [], answer: '' }),
  challenges: () => ({ title: 'Challenge 1', problem: '', hint: '', answer: '' }),
  quiz: () => ({ id: 'q1', type: 'choice', text: '', options: ['', '', '', ''], answer: '', hints: [] }),
}

export function newSection(type: SectionType): Section {
  const _id = newId()
  switch (type) {
    case 'intuition':
    case 'rigor': return { _id, type, blocks: [], callouts: [] }
    case 'math': return { _id, type, prose: [], equations: [], callouts: [], children: [] }
    case 'python': return { _id, type, cells: [{ id: 'py1', cellTitle: '', prose: '', code: '' }], _pythonKey: 'python' }
    case 'semantics': return { _id, type, core: [], rulesOfThumb: [] }
    case 'spiral': return { _id, type, recoveryPoints: [], futureLinks: [] }
    case 'mastery': return { _id, type, targetLevel: 1 }
    default: {
      const first = FIRST_ITEM[type]
      return { _id, type, items: first ? [first()] : [] }
    }
  }
}

function readViz(viz: unknown): Item {
  if (!isFields(viz) || typeof viz.id !== 'string') return { _id: newId(), type: 'other', data: viz }
  // A lesson page uses `initialProps` where there are both.
  const _propsKey = viz.initialProps !== undefined || viz.props === undefined ? 'initialProps' : 'props'
  const props = viz[_propsKey]
  return newViz({
    vizId: viz.id,
    title: text(viz.title),
    caption: text(viz.caption),
    mathBridge: text(viz.mathBridge),
    props: isFields(props) ? props : {},
    _propsKey,
  })
}

function readBlock(block: unknown, paths: Map<unknown, string>): Item {
  const _id = newId()
  if (!isFields(block)) return { _id, type: 'other', data: block }
  switch (block.type) {
    case 'prose':
      if (Array.isArray(block.paragraphs)) return { _id, type: 'prose', paragraphs: block.paragraphs }
      if (typeof block.md === 'string') return { _id, type: 'prose', paragraphs: [block.md], _asMarkdown: true }
      break
    case 'image':
      return {
        _id, type: 'image', src: block.src, alt: text(block.alt), caption: text(block.caption),
        importPath: isImportedFile(block.src) ? block.src.importPath : paths.get(block.src) ?? '',
      }
    case 'viz':
      return readViz(block)
    case 'callout': {
      const _flat = !isFields(block.callout)
      const callout = _flat ? block : block.callout as Fields
      return { _id, type: 'callout', calloutType: text(_flat ? block.kind : callout.type), title: text(callout.title), body: text(callout.body), _flat }
    }
  }
  return { _id, type: 'other', data: block }
}

function pythonCells(lesson: Fields, key: PythonKey): unknown[] {
  const value = lesson[key]
  const holder = isFields(value) ? value : {}
  const notebook = key === 'notebooks' ? holder.python : holder
  return isFields(notebook) ? list(notebook.cells) : []
}

/** Reads a lesson's sections. `paths` gives the file behind each picture's address. */
class SectionReader {
  private readonly lesson: Fields
  private readonly paths: Map<unknown, string>

  constructor(lesson: Fields, paths: Map<unknown, string>) {
    this.lesson = lesson
    this.paths = paths
  }

  read(type: SectionType): Section | null {
    const value = this.lesson[type]
    if (LIST_SECTIONS.includes(type)) return list(value).length ? { _id: newId(), type, items: list(value) } : null

    switch (type) {
      case 'intuition':
      case 'rigor': return this.readProseSection(type)
      case 'python': return this.readPython()
    }
    if (!isFields(value)) return null

    const _id = newId()
    switch (type) {
      case 'math': return { _id, type, ...this.readProse(value), equations: list(value.equations) }
      case 'semantics': return { _id, type, core: list(value.core), rulesOfThumb: list(value.rulesOfThumb) }
      case 'spiral': return { _id, type, recoveryPoints: list(value.recoveryPoints), futureLinks: list(value.futureLinks) }
      case 'assessment': return Array.isArray(value.questions) ? { _id, type, items: value.questions } : null
      case 'mastery': return { ...value, _id, type }
      default: return null
    }
  }

  private readProse(section: Fields) {
    return { prose: texts(section.prose), callouts: list(section.callouts), children: list(section.visualizations).map(readViz) }
  }

  private readProseSection(type: 'intuition' | 'rigor'): Section | null {
    const section = this.lesson[type]
    if (!isFields(section)) return null
    if (!list(section.blocks).length) return { _id: newId(), type, ...this.readProse(section) }
    const blocks = list(section.blocks).map(block => readBlock(block, this.paths))
    return { _id: newId(), type, blocks, callouts: list(section.callouts) }
  }

  private readPython(): Section | null {
    for (const _pythonKey of PYTHON_KEYS) {
      const cells = pythonCells(this.lesson, _pythonKey)
      if (cells.length) return { _id: newId(), type: 'python', cells, _pythonKey }
    }
    return null
  }
}

function readMeta(lesson: Fields): Meta {
  const given = Object.keys(EMPTY_META).filter(key => lesson[key] !== undefined && lesson[key] !== null)
  return { ...EMPTY_META, ...Object.fromEntries(given.map(key => [key, lesson[key]])) }
}

function readHook(hook: unknown): Hook {
  // Some lessons give the hook as one string. It is shown, and edited, as the question.
  const fields = isFields(hook) ? hook : { question: hook }
  return {
    question: text(fields.question),
    realWorldContext: text(fields.realWorldContext),
    previewVisualizationId: text(fields.previewVisualizationId),
  }
}

function readState(lesson: Fields, paths: Map<unknown, string>): Omit<BuilderState, 'chapterId' | 'lessonSlug' | 'original'> {
  const reader = new SectionReader(lesson, paths)
  return {
    meta: readMeta(lesson),
    hook: readHook(lesson.hook),
    mentalModel: texts(lesson.mentalModel),
    sections: SECTION_TYPES.map(({ type }) => reader.read(type)).filter(section => section !== null),
  }
}

/** The edits somebody has made but not saved: the lesson's fields before and after them. */
export interface Draft { before: Fields; after: Fields }

export function lessonToState(lesson: Fields, chapterId: string, lessonSlug: string, source: string, draft?: Draft): BuilderState {
  const parsed = parseLesson(source)
  const paths = importedPaths(parsed, lesson)
  const opened = readState(lesson, paths)
  const original = { lesson, parsed, view: lessonView(opened) }
  const edited = draft && readState(applyEdits(lesson, draft.before, draft.after) as Fields, paths)
  return { chapterId, lessonSlug, ...(edited ?? opened), original }
}

export function draftOf(state: BuilderState): Draft {
  return { before: state.original?.view ?? {}, after: lessonView(state) }
}

/** A lesson that has no file yet. */
export function newLessonToState(lesson: Fields, chapterId: string, lessonSlug: string): BuilderState {
  return { chapterId, lessonSlug, ...readState(lesson, new Map()), original: null }
}
