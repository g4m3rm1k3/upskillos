import { expect, it } from 'vitest'
import { lessonSource } from '../lesson-builder/saving/saveLesson'
import { lessonToState } from '../lesson-builder/state/lessonState'
import { insertVizIntoLessonState } from './insertVizIntoLesson.js'

const VIZ = { vizId: 'UnitCircle', title: 'A circle', props: { radius: 2 } }

it.each([
  ['a section that mixes text and pictures', "{ blocks: [{ type: 'prose', paragraphs: ['Hi'] }] }", 'blocks', 2],
  ['a section with its text first', "{ prose: ['Hi'] }", 'visualizations', 1],
  ['a lesson without the section', null, 'blocks', 1],
])('adds the visualization to %s', (_, intuition, list, count) => {
  const source = `export default {\n  title: 'T',${intuition ? `\n  intuition: ${intuition},` : ''}\n}\n`
  const evaluate = text => new Function(text.replace('export default', 'return'))()
  const state = lessonToState(evaluate(source), 'calculus-1', 't', source)

  const saved = evaluate(lessonSource(insertVizIntoLessonState(state, 'intuition', VIZ)))
  expect(saved.intuition[list]).toHaveLength(count)
  const added = saved.intuition[list].at(-1)
  expect(added).toMatchObject({ title: 'A circle' })
  expect(added.id ?? added.vizId).toBe('UnitCircle')
  expect(added.props ?? added.initialProps).toEqual({ radius: 2 })
})
