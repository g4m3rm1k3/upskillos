import { describe, expect, it } from 'vitest'
import { isMachineCode, isSentence, readExample } from './readExample.js'

describe('readExample', () => {
  it('keeps a question with its written solution', () => {
    const example = readExample({ title: 'T', problem: 'Why?', solution: 'Because.' })
    expect(example).toMatchObject({ question: 'Why?', written: 'Because.', steps: [], result: '' })
  })

  it('joins a solution given as a list of paragraphs', () => {
    expect(readExample({ problem: 'Q', solution: ['One.', 'Two.'] }).written).toBe('One.\n\nTwo.')
  })

  it('shows a body or prose with no question as written text', () => {
    expect(readExample({ title: 'T', body: 'Text' })).toMatchObject({ question: '', written: 'Text' })
    expect(readExample({ title: 'T', prose: 'Text' })).toMatchObject({ question: '', written: 'Text' })
  })

  it('reads the prose of an example with steps as its question', () => {
    expect(readExample({ prose: 'Find r.', steps: [{ expression: 'r = 1' }] })).toMatchObject({ question: 'Find r.', written: '' })
  })

  it('reads steps that are strings, formulas with annotations, and explanations with maths', () => {
    const { steps } = readExample({ steps: ['Set it up.', { expression: 'x=1', annotation: 'A' }, { math: 'y=2', explanation: 'B' }] })
    expect(steps.map(s => [s.expression, s.text])).toEqual([['', 'Set it up.'], ['x=1', 'A'], ['y=2', 'B']])
  })

  it('ends a stepped example on its solution, answer and conclusion', () => {
    expect(readExample({ steps: ['a'], answer: '4', conclusion: 'So it is even.' }).result).toBe('4\n\nSo it is even.')
    expect(readExample({ steps: ['a'], solution: 'x = 1' }).result).toBe('x = 1')
  })

  it('offers only hints the lesson wrote', () => {
    const { steps } = readExample({ steps: [{ expression: 'x', hint: 'H' }, { expression: 'x', hints: ['1', '2'] }, { expression: 'x' }] })
    expect(steps.map(s => s.hints)).toEqual([['H'], ['1', '2'], []])
  })

  it('drops a picture listed twice', () => {
    const { visualizations } = readExample({ visualizationId: 'V', visualizations: [{ id: 'V' }, { id: 'W' }, {}] })
    expect(visualizations.map(v => v.id)).toEqual(['V', 'W'])
  })
})

describe('isSentence', () => {
  it.each(['One table per entity type', 'LEFT JOIN (not INNER)', 'area: $x^2$'])('%s is words', text => expect(isSentence(text)).toBe(true))
  it.each(['r = \\sqrt{4}', 'a + b = c', 'sin x', 'x^2 plus that', '#100 = 10'])('%s is a formula', text => expect(isSentence(text)).toBe(false))
})

it('tells G-code from a formula', () => {
  expect(['X25.4', 'G21 G90', 'G01 Z-5.0 F50'].every(isMachineCode)).toBe(true)
  expect(['x = 1', 'A + B', '25'].some(isMachineCode)).toBe(false)
})
