import { describe, expect, it } from 'vitest'
import { builderReducer } from '../state/builderReducer'
import { draftOf, lessonToState, newItem, newLessonToState } from '../state/lessonState'
import { IMPORTED, evaluateLesson } from './evaluateLesson'
import { editedLesson, lessonSource } from './saveLesson'

const LESSON = `import beamUrl from '../diagrams/beam.svg?url'

// Shared by two examples.
const STEPS = [
  'Read the question', // first
  'Draw it',
]

export default {
  id: 'demo-001',
  title: "Newton's law",
  tags: ['force', 'mass'], // used by search
  unknownField: { keep: () => 42 },

  // ── Intuition ──
  intuition: {
    blocks: [
      { type: 'prose', paragraphs: [String.raw\`Force is $\\vec F$\`, 'Second, with a comma'] }, // opening
      { type: 'image', src: beamUrl, alt: 'A beam' },
      { type: 'viz', id: 'Beam', anchor: 'beam', initialProps: { onLoad: () => 1, length: 3 } },
    ],
  },
  quiz: [{ id: 'q1', text: 'Why?', options: ['a', 'b'] }],
  examples: [{ title: 'One', steps: STEPS }],
}
`

const open = source => lessonToState(evaluateLesson(source), 'demo-1', 'demo', source)
const sectionOf = (state, type) => state.sections.find(section => section.type === type)
const save = (state, ...actions) => lessonSource(actions.reduce(builderReducer, state))

describe('saving a lesson', () => {
  const lesson = open(LESSON)
  const intuition = sectionOf(lesson, 'intuition')
  const block = index => ({ sectionId: intuition._id, list: 'blocks', itemId: intuition.blocks[index]._id })

  it('leaves the file alone when nothing was edited', () => {
    expect(save(lesson)).toBe(LESSON)
  })

  it('changes only the text that was edited, and keeps how it was quoted', () => {
    expect(save(lesson, { type: 'SET_META', key: 'title', value: "Newton's second law" }))
      .toBe(LESSON.replace("Newton's law", "Newton's second law"))
    expect(save(lesson, { type: 'UPDATE_ITEM', ...block(0), updates: { paragraphs: ['Force is $\\vec G$', 'Second, with a comma'] } }))
      .toBe(LESSON.replace('\\vec F', '\\vec G'))
  })

  it('moves an item with its comment', () => {
    const lines = LESSON.split('\n')
    const first = lines.findIndex(line => line.includes('// opening'))
    ;[lines[first], lines[first + 1]] = [lines[first + 1], lines[first]]
    expect(save(lesson, { type: 'MOVE_ITEM', ...block(0), by: 1 })).toBe(lines.join('\n'))
  })

  it('adds and removes fields, items and sections', () => {
    expect(save(lesson, { type: 'SET_META', key: 'tags', value: ['force'] })).toBe(LESSON.replace(", 'mass'", ''))
    expect(save(lesson, { type: 'SET_META', key: 'tags', value: [] }))
      .toBe(LESSON.replace("\n  tags: ['force', 'mass'], // used by search", ''))
    expect(save(lesson, { type: 'REMOVE_SECTION', id: sectionOf(lesson, 'quiz')._id }))
      .toBe(LESSON.replace(/\n {2}quiz:.*/, ''))
    expect(save(lesson, { type: 'SET_META', key: 'subtitle', value: 'F = ma' }))
      .toBe(LESSON.replace(/\n}\n$/, "\n  subtitle: 'F = ma',\n}\n"))
  })

  it('edits a constant where it is defined', () => {
    const examples = sectionOf(lesson, 'examples')
    const items = [{ ...examples.items[0], steps: ['Read the question', 'Draw the forces'] }]
    expect(save(lesson, { type: 'UPDATE_SECTION', id: examples._id, updates: { items } }))
      .toBe(LESSON.replace('Draw it', 'Draw the forces'))
  })

  it('imports a new diagram once, and reuses an existing import', () => {
    const addImage = name => ({
      type: 'ADD_ITEM', sectionId: intuition._id, list: 'blocks',
      item: { ...newItem('image'), importPath: `../diagrams/${name}.svg` },
    })
    const saved = save(lesson, addImage('free-body'), addImage('beam'), addImage('free-body'))
    expect(saved).toContain("import beamUrl from '../diagrams/beam.svg?url'\nimport freeBodyUrl from '../diagrams/free-body.svg?url'\n")
    expect(evaluateLesson(saved).intuition.blocks.slice(3).map(({ src }) => src))
      .toEqual(['free-body', 'beam', 'free-body'].map(name => `${IMPORTED}../diagrams/${name}.svg?url`))
  })

  it('keeps functions that the raw-data editor cannot show', () => {
    expect(save(lesson, { type: 'UPDATE_ITEM', ...block(2), updates: { props: { length: 5 } } }))
      .toBe(LESSON.replace('length: 3', 'length: 5'))
  })

  it('writes a new lesson, quoting the keys and escaping the text that need it', () => {
    const files = { '/home/user/main.cpp': 'int main() {\n  return `${x}`;\n}\n', plain: "it's \"quoted\"" }
    const cells = [{ type: 'code', files }]
    const state = newLessonToState({ id: 'new-1', title: 'New', python: { cells } }, 'demo-1', 'new')
    expect(evaluateLesson(lessonSource(state))).toEqual({ id: 'new-1', title: 'New', python: { cells } })
    expect(editedLesson(state)).toEqual({ id: 'new-1', title: 'New', python: { cells } })
  })

  it('restores a draft onto the lesson, even if the lesson has changed since', () => {
    const edits = [
      { type: 'MOVE_ITEM', ...block(1), by: 1 },
      { type: 'ADD_ITEM', sectionId: intuition._id, list: 'blocks', item: { ...newItem('image'), importPath: '../diagrams/new.svg' } },
    ]
    const draft = JSON.parse(JSON.stringify(draftOf(edits.reduce(builderReducer, lesson))))
    const reopen = source => lessonSource(lessonToState(evaluateLesson(source), 'demo-1', 'demo', source, draft))
    expect(reopen(LESSON)).toBe(save(lesson, ...edits))

    const retitled = source => source.replace("Newton's law", 'Force and motion')
    expect(reopen(retitled(LESSON))).toBe(retitled(save(lesson, ...edits)))
  })
})
