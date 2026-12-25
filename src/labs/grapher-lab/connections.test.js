// "How this connects": every hand-written idea joins two real, different steps, and the code links
// point backwards (builds on) and forwards (used again in) as they say.
import { describe, expect, it } from 'vitest'
import { STEPS } from './curriculum.js'
import { IDEAS, codeLinks, ideasFor, unknownIdeaSteps } from './connections.js'

const at = id => STEPS.findIndex(s => s.id === id)

describe('How this connects', () => {
  it('links ideas between real, different steps, each pair once', () => {
    expect(unknownIdeaSteps()).toEqual([])
    for (const c of IDEAS) expect(c.a, c.idea).not.toBe(c.b)
    const pairs = IDEAS.map(c => [c.a, c.b].sort().join(' '))
    expect(new Set(pairs).size).toBe(pairs.length)
  })
  it('shows an idea on both of its steps', () => {
    const c = IDEAS[0]
    expect(ideasFor(STEPS[at(c.a)]).map(x => x.to)).toContain(c.b)
    expect(ideasFor(STEPS[at(c.b)]).map(x => x.to)).toContain(c.a)
  })
  it('builds on earlier steps and is used again later', () => {
    STEPS.forEach((s, i) => {
      for (const b of codeLinks(i).buildsOn) expect(b.at, s.id).toBeLessThan(i)
      for (const u of codeLinks(i).usedIn) expect(u.at, s.id).toBeGreaterThan(i)
    })
    expect(codeLinks(at('gr-gt-walks')).buildsOn.map(b => b.name)).toEqual(expect.arrayContaining(['matrixPower', 'adjacencyMatrix']))
    expect(codeLinks(at('gr-mat-mul')).usedIn.map(u => u.module)).toContain('Recurrences and generating functions')
    expect(codeLinks(at('gr-rc-matrix')).usedIn.map(u => u.module)).toContain('Graphs and trees')
  })
})
