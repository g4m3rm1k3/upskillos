import { describe, expect, it } from 'vitest'
import { docDataOf } from './docs.js'
import { exampleDesign } from './examples.js'
import { checklistFill, descriptionDraft, questionFromHint, questionHints } from './endResult.js'

const design = exampleDesign()
const data = docDataOf(design)
const fresh = { ...data, endResult: { description: '', questions: ['Which pets has an owner?'], checklist: [] } }

describe('1.4 filled from earlier sections', () => {
  it('drafts a description from the processes and roles, leaving what it replaces to the writer', () => {
    const d = descriptionDraft(design, fresh)
    expect(d).toMatch(/^The finished database holds Owner, Pet, Visit, /)
    expect(d).toContain('Receptionists')
    expect(d).toContain('use it to record a visit')
    expect(d.endsWith('It replaces ____.')).toBe(true)
  })

  it('suggests questions from steps that read data and from Must requirements, once each', () => {
    const hints = questionHints(fresh)
    expect(hints[0]).toMatchObject({ from: 'P1 step 1', reads: ['Owner'] })
    expect(hints.some(h => h.from.startsWith('UR-'))).toBe(true)
    expect(hints.some(h => h.from === 'P3 step 2')).toBe(false) // creates only
    expect(questionFromHint(hints[0])).toBe('Which Owner …? (from P1 step 1: The receptionist finds the owner, or registers them)')
    const used = { ...fresh, endResult: { ...fresh.endResult, usedHints: ['P1 step 1'] } }
    expect(questionHints(used).some(h => h.from === 'P1 step 1')).toBe(false)
  })

  it('fills the checklist with each objective, Must requirement, rule and question, skipping ones present', () => {
    const items = checklistFill(fresh)
    const firsts = items.map(i => i.text.split(' ')[0])
    expect(firsts).toContain('O1.1')
    expect(firsts).toContain('BR-09')
    expect(firsts).toContain('Q1')
    expect(items.find(i => i.text.startsWith('BR-09')).text).toBe('BR-09 is enforced (UNIQUE constraint): Each supplier email is unique')
    expect(items.every(i => i.done === false)).toBe(true)
    const again = checklistFill({ ...fresh, endResult: { ...fresh.endResult, checklist: items } })
    expect(again).toEqual([])
  })
})

describe('2.2 candidates from 1.3 and Scratch', () => {
  it('lists each thing as an Entity followed by its attributes, with where they came from', async () => {
    const { candidatesFill } = await import('./endResult.js')
    const rows = candidatesFill(design, { ...data, candidates: [] })
    expect(rows[0]).toEqual({ candidate: 'Owner', decision: 'Entity', reason: 'Touched by P1 (1.3)', ref: '' })
    expect(rows[1]).toEqual({ candidate: 'owner name', decision: 'Attribute', reason: 'Detail of Owner (P1 step 1)', ref: '' })
    expect(rows.find(r => r.candidate === 'Stock item').reason).toBe('Touched by P2 and P4 (1.3)')
    // "quantity" is on Visit line and on Stock order: the second is named for its thing.
    expect(rows.filter(r => r.candidate.startsWith('quantity')).map(r => r.candidate).slice(0, 2)).toEqual(['quantity', 'quantity (Stock order)'])
    // Tables count too: a table is an Entity, its non-key columns Attributes.
    expect(rows.find(r => r.candidate === 'visit_sheet')).toMatchObject({ decision: 'Entity', reason: 'A table in the design' })
    expect(rows.some(r => r.candidate.startsWith('stock_order'))).toBe(false)
    // Already listed (the example's own 2.2): nothing twice.
    const again = candidatesFill(design, { ...data, candidates: rows })
    expect(again).toEqual([])
    expect(candidatesFill(design, data).some(r => r.candidate === 'Owner' || r.candidate.startsWith('species'))).toBe(false)
  })
})
