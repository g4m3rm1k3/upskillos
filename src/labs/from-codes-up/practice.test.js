// The practice generators, rebuilds and gate targets, checked against the lab's own machine.
import { describe, expect, it } from 'vitest'
import { runDirect, grade } from '../grapher-lab/runner-core.js'
import { STEPS } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'
import { SKILLS, question, record, MASTERY, REBUILDS, rebuildOf, without, TARGETS, solves, rowsOf } from './practice.js'
import { mathsRight } from './maths.js'

describe('drills', () => {
  it('every skill reviews a real lesson', () => {
    const ids = new Set(STEPS.map(s => s.id))
    for (const s of SKILLS) expect(ids.has(s.lesson), s.id).toBe(true)
  })
  it('every skill teaches its method, with a worked example, before it asks', () => {
    for (const s of SKILLS) {
      expect(s.know?.length > 120, s.id).toBe(true)
      expect(s.know, s.id).toMatch(/Example:/)
    }
  })

  it.each(SKILLS.map(s => [s.id, s]))('%s makes 40 sound questions whose answer checks as right', (_id, skill) => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = question(skill, seed)
      expect(q.prompt && q.hint && q.why, `${skill.id} seed ${seed}`).toBeTruthy()
      if (q.kind === 'bits') expect(q.labels.length).toBe(q.answer.length)
      if (q.kind === 'choice') expect(q.options).toContain(q.answer)
      expect(mathsRight(q, q.kind === 'number' ? String(q.answer) : q.answer), `${skill.id} seed ${seed}`).toBe(true)
    }
  })

  it('the same seed gives the same question, and seeds vary', () => {
    for (const s of SKILLS) {
      expect(question(s, 7).prompt).toBe(question(s, 7).prompt)
      expect(new Set([1, 2, 3, 4, 5, 6].map(seed => question(s, seed).prompt + (question(s, seed).code ?? ''))).size, s.id).toBeGreaterThan(2)
    }
  })

  it('Tally answers come from the machine and agree with the worked reasoning', () => {
    const tally = SKILLS.find(s => s.id === 'tally')
    for (let seed = 1; seed <= 40; seed++) {
      const q = question(tally, seed)
      expect(q.why.trim().endsWith(`${q.answer}.`) || q.why.includes(`= ${q.answer}`) || (q.answer === 0 && q.why.includes('stays 0')), `${q.code} → ${q.answer}: ${q.why}`).toBe(true)
    }
  })

  it('three right in a row without a hint masters a skill; a hint or a miss resets the streak', () => {
    let s = {}
    for (let i = 0; i < MASTERY - 1; i++) s = record(s, { right: true })
    expect(s.mastered).toBe(false)
    s = record(s, { right: true, hinted: true })
    expect(s.streak).toBe(0)
    for (let i = 0; i < MASTERY; i++) s = record(s, { right: true })
    expect(s.mastered).toBe(true)
    expect(record(s, { right: false }).mastered).toBe(true)
  })
})

describe('rebuilds', () => {
  it.each(REBUILDS)('%s: taken out, its lesson fails; the reference put back, it passes', name => {
    const r = rebuildOf(name)
    expect(r, name).toBeTruthy()
    expect(r.about.length, name).toBeGreaterThan(15)
    const index = STEPS.indexOf(r.step)
    const source = joinFiles(referenceFiles(index)).source
    const calls = r.step.checks.map(c => c.call)
    const taken = without(source, name)
    expect(taken).not.toMatch(new RegExp(`function\\s+${name}\\s*\\(`))
    const failing = runDirect(taken, calls).filter((res, i) => !grade(r.step.checks[i], res))
    expect(failing.length, `${name} out`).toBeGreaterThan(0)
    const back = runDirect(source, calls).every((res, i) => grade(r.step.checks[i], res))
    expect(back).toBe(true)
  })
})

describe('fewest gates', () => {
  const g = (x, y) => ({ x, y })
  const BEST = {
    not: [[g('a', 'a')], { out: 'g1' }],
    and: [[g('a', 'b'), g('g1', 'g1')], { out: 'g2' }],
    or: [[g('a', 'a'), g('b', 'b'), g('g1', 'g2')], { out: 'g3' }],
    xor: [[g('a', 'b'), g('a', 'g1'), g('b', 'g1'), g('g2', 'g3')], { out: 'g4' }],
    mux: [[g('s', 's'), g('a', 'g1'), g('b', 's'), g('g2', 'g3')], { out: 'g4' }],
    half: [[g('a', 'b'), g('a', 'g1'), g('b', 'g1'), g('g2', 'g3'), g('g1', 'g1')], { sum: 'g4', carry: 'g5' }],
    full: [[g('a', 'b'), g('a', 'g1'), g('b', 'g1'), g('g2', 'g3'), g('g4', 'cin'), g('g4', 'g5'), g('cin', 'g5'), g('g6', 'g7'), g('g1', 'g5')], { sum: 'g8', carry: 'g9' }],
  }
  it.each(TARGETS.map(t => [t.id, t]))('%s can be built in its best count', (_id, t) => {
    const [gates, wiring] = BEST[t.id]
    expect(gates.length).toBe(t.best)
    expect(solves(t, gates, wiring)).toBe(true)
    expect(rowsOf(t).length).toBe(2 ** t.inputs.length)
  })
  it('a wrong circuit does not solve', () => {
    expect(solves(TARGETS.find(t => t.id === 'xor'), [g('a', 'b')], { out: 'g1' })).toBe(false)
  })
})
