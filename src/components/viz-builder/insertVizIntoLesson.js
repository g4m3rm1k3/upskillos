import { builderReducer } from '../lesson-builder/state/builderReducer'
import { newViz } from '../lesson-builder/state/lessonState'

export const VIZ_TARGET_SECTIONS = [
  { type: 'intuition', label: 'Intuition' },
  { type: 'math', label: 'Math' },
  { type: 'rigor', label: 'Rigor' },
]

/** The lesson with a visualization `{ vizId, title, caption, props }` at the end of a section. */
export function insertVizIntoLessonState(state, sectionType, { vizId, title = '', caption = '', props = {} }) {
  const withSection = builderReducer(state, { type: 'ADD_SECTION', sectionType })
  const section = withSection.sections.find(({ type }) => type === sectionType)
  return builderReducer(withSection, {
    type: 'ADD_ITEM',
    sectionId: section._id,
    list: section.blocks ? 'blocks' : 'children',
    item: newViz({ vizId, title, caption, props }),
  })
}
