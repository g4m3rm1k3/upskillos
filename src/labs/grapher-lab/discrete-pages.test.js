// The Logic and Networks pages run the reference engine here: every example gives the answer its
// note promises, typed edges are read or rejected with a line number, and every mode draws.
import { describe, expect, it } from 'vitest'
import { STEPS } from './curriculum.js'
import { referenceSource } from './reference.js'
import { runProgram } from './runner-core.js'
import { LOGIC_EXAMPLES, LOGIC_START, NETWORK_EXAMPLES, NETWORK_MODES, NETWORK_START, logicCall, networkCall, networkPicture, readNetwork } from './discrete-pages.js'

const SOURCE = referenceSource(STEPS.length)
const value = r => { expect(r.ok, r.error).toBe(true); return r.value }
const logic = setup => value(runProgram(SOURCE, [logicCall(setup)]).results[0])
const network = (setup, mode = setup.mode) => {
  const read = readNetwork(setup.text)
  expect(read.errors).toEqual([])
  return runProgram(SOURCE, [networkCall(read.text, setup.start)], networkPicture(read.text, setup.start, mode))
}

describe('Logic page', () => {
  it('starts with modus ponens: valid', () => {
    const out = logic(LOGIC_START)
    expect(out.names).toEqual(['p', 'q'])
    expect(out.rows.length).toBe(4)
    expect(out.valid).toBe(true)
  })
  it('gives each example the verdict its note promises', () => {
    const verdict = Object.fromEntries(LOGIC_EXAMPLES.map(e => [e.label, logic(e)]))
    expect(verdict['Modus ponens'].valid).toBe(true)
    expect(verdict['Affirming the consequent'].valid).toBe(false)
    expect(verdict.Chain.valid).toBe(true)
    expect(verdict.Chain.rows.length).toBe(8)
    expect(verdict['De Morgan'].equivalent).toBe(true)
    expect(verdict.Converse.equivalent).toBe(false)
  })
  it('finds the counterexample row for affirming the consequent', () => {
    const out = logic(LOGIC_EXAMPLES[1])
    const bad = out.rows.filter(r => r.values[0] && r.values[1] && !r.values[2])
    expect(bad.map(r => r.letters)).toEqual([[false, true]])
  })
  it('names the kind of each formula', () => {
    expect(logic({ formulas: 'p or not p\np and not p\np', conclusion: '' }).kinds).toEqual(['tautology', 'contradiction', 'contingency'])
  })
  it('reports a formula it cannot read, with which one', () => {
    const out = logic({ formulas: 'p -> q\np + q', conclusion: '' })
    expect(out.errors[0].at).toBe(1)
    expect(out.errors[0].message).toMatch(/symbol/)
  })
  it('refuses more than six letters', () => {
    expect(logic({ formulas: 'a and b and c and d and e and f and g', conclusion: '' }).errors[0].message).toMatch(/6 letters/)
  })
})

describe('Networks page', () => {
  it('reads edges one per line or with commas, and tidies spaces', () => {
    expect(readNetwork('A - B 4, B-C\nD').text).toBe('A-B 4, B-C, D')
    expect(readNetwork('A-B, C').nodes).toEqual(['A', 'B', 'C'])
  })
  it('points to the line of an edge it cannot read', () => {
    const { errors } = readNetwork('A-B\nA->B\nC-C')
    expect(errors.map(e => e.line)).toEqual([2, 3])
  })
  it('notices a negative length', () => {
    expect(readNetwork('A-B -2').negative).toBe(true)
  })
  for (const [mode] of NETWORK_MODES) {
    it(`draws the city in ${mode} mode`, () => {
      const out = network(NETWORK_START, mode)
      expect(out.pictureError).toBe(null)
    })
  }
  it('finds the city\'s distances, tree and colouring', () => {
    const facts = value(network(NETWORK_START).results[0])
    expect(facts.dist).toEqual({ A: 0, B: 3, C: 1, D: 8, E: 11, F: 13 })
    expect(facts.treeWeight).toBe(13)
    expect(facts.tree.length).toBe(5)
    expect(facts.pieces.length).toBe(1)
  })
  it('gives each example what its note promises', () => {
    const facts = Object.fromEntries(NETWORK_EXAMPLES.map(e => {
      const out = network(e.setup)
      expect(out.pictureError, e.label).toBe(null)
      return [e.label, value(out.results[0])]
    }))
    expect(facts['City roads'].dist.B).toBe(3)
    expect(facts['Königsberg'].euler).toBe('none')
    expect(Object.values(facts['Königsberg'].degrees).every(d => d % 2 === 1)).toBe(true)
    expect(facts['Odd cycle'].colours).toBe(3)
    expect(facts.Islands.pieces.length).toBe(3)
    expect(facts.Islands.dist.D).toBe(null)
    expect(facts.Islands.treeWeight).toBe(6)
  })
})
