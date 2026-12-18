/**
 * The lesson fields the builder's state stands for. `lessonState.ts` goes the other way.
 *
 * This is a view, not the lesson: it leaves out what the builder has no editor for. Saving
 * compares the view before and after editing and makes only that difference to the file.
 */

import { isFields, type Fields } from '../saving/edits.ts'
import type { BuilderState, Item, Meta, Section } from './types.ts'

/** Leaves out empty fields, so an unused field is never written and a cleared one is removed. */
function filled(fields: Fields): Fields {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => {
    if (value === '' || value === null || value === undefined) return false
    if (Array.isArray(value)) return value.length > 0
    return !isFields(value) || Object.keys(value).length > 0
  }))
}

/** A diagram is imported by the file, so its path is marked rather than written as text. */
function imageSource(importPath: string, src: unknown): unknown {
  return importPath ? { importPath } : src
}

function viewViz(item: Item): unknown {
  if (item.type !== 'viz') return viewItem(item)
  const { vizId, title, caption, mathBridge, props, _propsKey } = item
  return { id: vizId, ...filled({ title, caption, mathBridge, [_propsKey]: props }) }
}

function viewItem(item: Item): unknown {
  switch (item.type) {
    case 'prose':
      return item._asMarkdown ? { type: 'prose', md: item.paragraphs.join('\n\n') } : { type: 'prose', paragraphs: item.paragraphs }
    case 'image':
      return { type: 'image', ...filled({ src: imageSource(item.importPath, item.src), alt: item.alt, caption: item.caption }) }
    case 'viz':
      return { type: 'viz', ...viewViz(item) as Fields }
    case 'callout': {
      const { calloutType, title, body } = item
      return item._flat
        ? { type: 'callout', ...filled({ kind: calloutType, title, body }) }
        : { type: 'callout', callout: filled({ type: calloutType, title, body }) }
    }
    default:
      return item.data
  }
}

function viewProse({ prose, callouts, children }: Section): Fields {
  return { prose, callouts, visualizations: children?.map(viewViz) }
}

function sectionValue(section: Section): unknown {
  const { type, items, cells, _id, ...fields } = section
  switch (type) {
    case 'intuition':
    case 'rigor':
      return filled(section.blocks ? { blocks: section.blocks.map(viewItem), callouts: section.callouts } : viewProse(section))
    case 'math': return filled({ ...viewProse(section), equations: section.equations })
    case 'python': return section._pythonKey === 'notebooks' ? { python: { cells } } : { cells }
    case 'assessment': return { questions: items }
    case 'semantics':
    case 'spiral':
    case 'mastery': return filled(fields)
    default: return items
  }
}

/** The name a section has in the lesson file. */
export function sectionKey({ type, _pythonKey }: Section): string {
  return type === 'python' ? _pythonKey ?? type : type
}

function viewNumber(value: Meta['order']): number | undefined {
  return value === '' || !Number.isFinite(Number(value)) ? undefined : Number(value)
}

export function lessonView({ meta, hook, mentalModel, sections }: Pick<BuilderState, 'meta' | 'hook' | 'mentalModel' | 'sections'>): Fields {
  return {
    ...filled({ ...meta, order: viewNumber(meta.order), timeToComplete: viewNumber(meta.timeToComplete) }),
    ...filled({ hook: filled({ ...hook }), mentalModel }),
    ...Object.fromEntries(sections.map(section => [sectionKey(section), sectionValue(section)])),
  }
}
