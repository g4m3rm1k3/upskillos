import { describe, it, expect } from 'vitest'
import { PICTURES } from './pictures.js'
import { STEPS } from './curriculum.js'

// Each picture's drawing is checked by curriculum.test.js ("draws its picture without an error").
describe('pictures.js', () => {
  it('gives pictures only to steps that exist', () => {
    const ids = new Set(STEPS.map(step => step.id))
    expect(Object.keys(PICTURES).filter(id => !ids.has(id))).toEqual([])
  })
  it('is used: each of its pictures is the one its step shows', () => {
    const byId = Object.fromEntries(STEPS.map(step => [step.id, step]))
    expect(Object.keys(PICTURES).filter(id => byId[id].picture !== PICTURES[id])).toEqual([])
  })
})
