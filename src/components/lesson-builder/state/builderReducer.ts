import { newId, newSection } from './lessonState.ts'
import { SECTION_TYPES, type SectionType } from './sectionTypes.ts'
import type { BuilderState, Hook, Item, Meta, Section } from './types.ts'

/** The two lists of items a section can have. */
export type ItemList = 'blocks' | 'children'

interface ItemPlace { sectionId: string; list: ItemList; itemId: string }

export type BuilderAction =
  | { type: 'LOAD'; state: BuilderState }
  | { type: 'SET_META'; key: keyof Meta; value: unknown }
  | { type: 'SET_HOOK'; key: keyof Hook; value: string }
  | { type: 'SET_MENTAL_MODEL'; value: string[] }
  | { type: 'ADD_SECTION'; sectionType: SectionType }
  | { type: 'REMOVE_SECTION'; id: string }
  | { type: 'UPDATE_SECTION'; id: string; updates: Partial<Section> }
  | { type: 'ADD_ITEM'; sectionId: string; list: ItemList; item: Item }
  | ({ type: 'UPDATE_ITEM'; updates: Partial<Item> } & ItemPlace)
  | ({ type: 'MOVE_ITEM'; by: -1 | 1 } & ItemPlace)
  | ({ type: 'REMOVE_ITEM' } & ItemPlace)
  | { type: 'CONVERT_TO_BLOCKS'; sectionId: string }

const PAGE_ORDER = SECTION_TYPES.map(info => info.type)

function updateSection(state: BuilderState, id: string, update: (section: Section) => Section): BuilderState {
  return { ...state, sections: state.sections.map(section => (section._id === id ? update(section) : section)) }
}

function updateItems(state: BuilderState, { sectionId, list }: { sectionId: string; list: ItemList }, update: (items: Item[]) => Item[]) {
  return updateSection(state, sectionId, section => ({ ...section, [list]: update(section[list] ?? []) }))
}

function moved(items: Item[], itemId: string, by: number): Item[] {
  const from = items.findIndex(item => item._id === itemId)
  const to = from + by
  if (from < 0 || to < 0 || to >= items.length) return items
  const result = [...items]
  ;[result[from], result[to]] = [result[to], result[from]]
  return result
}

export function builderReducer(state: BuilderState, action: BuilderAction): BuilderState {
  switch (action.type) {
    case 'LOAD': return action.state
    case 'SET_META': return { ...state, meta: { ...state.meta, [action.key]: action.value } }
    case 'SET_HOOK': return { ...state, hook: { ...state.hook, [action.key]: action.value } }
    case 'SET_MENTAL_MODEL': return { ...state, mentalModel: action.value }

    case 'ADD_SECTION': {
      // A lesson has one of each, and the page decides where each goes.
      if (state.sections.some(section => section.type === action.sectionType)) return state
      const sections = [...state.sections, newSection(action.sectionType)]
      sections.sort((a, b) => PAGE_ORDER.indexOf(a.type) - PAGE_ORDER.indexOf(b.type))
      return { ...state, sections }
    }
    case 'REMOVE_SECTION': return { ...state, sections: state.sections.filter(section => section._id !== action.id) }
    case 'UPDATE_SECTION': return updateSection(state, action.id, section => ({ ...section, ...action.updates }))

    case 'ADD_ITEM': return updateItems(state, action, items => [...items, action.item])
    case 'UPDATE_ITEM':
      return updateItems(state, action, items =>
        items.map(item => (item._id === action.itemId ? { ...item, ...action.updates } as Item : item)))
    case 'MOVE_ITEM': return updateItems(state, action, items => moved(items, action.itemId, action.by))
    case 'REMOVE_ITEM': return updateItems(state, action, items => items.filter(item => item._id !== action.itemId))

    case 'CONVERT_TO_BLOCKS':
      return updateSection(state, action.sectionId, ({ prose = [], children = [], ...section }) => ({
        ...section,
        blocks: [...(prose.length ? [{ _id: newId(), type: 'prose' as const, paragraphs: prose }] : []), ...children],
      }))
  }
}
