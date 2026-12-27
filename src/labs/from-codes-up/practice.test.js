// The practice generators, rebuilds and gate targets, checked against the lab's own machine.
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { runDirect, grade } from '../grapher-lab/runner-core.js'
import { STEPS } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'
import { SKILLS, question, record, MASTERY, REBUILDS, rebuildOf, without, TARGETS, solves, rowsOf } from './practice.js'
import { mathsRight } from './maths.js'
import { makeFile, utf8Of } from './byteDrills.js'
import { rng } from './practice.js'

describe('drills', () => {
  it('every skill reviews a real lesson', () => {
    const ids = new Set(STEPS.map(s => s.id))
    for (const s of SKILLS) {
      if (!s.taught) { expect(ids.has(s.lesson), s.id).toBe(true); continue }
      const query = new URLSearchParams(s.taught.href.split('?')[1])
      expect(existsSync(`src/labs/project-studio/tracks/${query.get('lesson')}.md`), s.taught.href).toBe(true)
    }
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

describe('byte drills', () => {
  const ask = (id, seed) => question(SKILLS.find(s => s.id === id), seed)
  const bytesIn = text => text.split(/[ ,]+/).map(b => parseInt(b, 16))
  const bold = q => [...q.prompt.matchAll(/\*\*(.+?)\*\*/g)].map(m => m[1])
  const seeds = Array.from({ length: 200 }, (_, i) => i + 1)

  it('hex answers are accepted however the bytes are written, and only when they are right', () => {
    const q = { kind: 'hex', answer: 'C3 A9' }
    for (const given of ['C3 A9', 'c3a9', '0xC3, 0xA9']) expect(mathsRight(q, given), given).toBe(true)
    for (const given of ['A9 C3', 'C3', '', null]) expect(mathsRight(q, given), String(given)).toBe(false)
  })
  it('masks agree with the expression in the question', () => {
    for (const seed of seeds) {
      const q = ask('masks', seed), x = parseInt(bold(q)[0], 2)
      const value = new Function('x', `return ${q.prompt.match(/`(.+)`/)[1]}`)(x)
      expect(q.kind === 'bits' ? parseInt(q.answer.join(''), 2) : q.answer, q.prompt).toBe(value)
    }
  })
  it('UTF-8 answers agree with a real decoder', () => {
    for (const seed of seeds) {
      const q = ask('utf8', seed)
      if (q.prompt.includes('takes two bytes')) { expect(q.answer).toBe(utf8Of(bold(q)[0])[bold(q)[2] === 'second' ? 1 : 0]); continue }
      const chars = [...new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bold(q)[0].split(', ').map(Number)))]
      expect(q.answer).toBe(q.prompt.includes('How many') ? chars.length : chars[0].codePointAt(0))
    }
  })
  it('byte order agrees with DataView, signed and unsigned', () => {
    for (const seed of seeds) {
      const q = ask('byte-order', seed), little = q.prompt.includes('little-endian')
      const bytes = bytesIn(q.kind === 'hex' ? q.answer : bold(q)[0]), view = new DataView(new Uint8Array(bytes).buffer)
      const value = q.prompt.includes('**signed**') ? view.getInt16(0, little) : view.getUint16(0, little)
      expect(value, q.prompt).toBe(q.kind === 'hex' ? Number(bold(q)[0]) : q.answer)
    }
  })
  it('the file can be read back from its bytes alone', () => {
    const asked = new Set()
    for (const seed of seeds) {
      const q = ask('raw-file', seed)
      const b = q.dump.split('\n').flatMap(line => bytesIn(line.split(':')[1].trim()))
      const countAt = 5 + b[4], scores = Array.from({ length: b[countAt] }, (_, k) => b[countAt + 1 + 2 * k] + 256 * b[countAt + 2 + 2 * k])
      expect(countAt + 1 + 2 * scores.length).toBe(b.length - 1)
      const k = ['first', 'second', 'third', 'fourth'].indexOf(bold(q)[0]), bit = ['sound', 'music', 'hard mode', 'finished'].indexOf(bold(q)[0])
      const want = bit >= 0 ? (b.at(-1) >> bit & 1 ? 'Yes' : 'No') : k < 0 ? scores.length : q.prompt.includes('offset') ? countAt + 1 + 2 * k : scores[k]
      asked.add(bit >= 0 ? 'flag' : k < 0 ? 'count' : q.prompt.includes('offset') ? 'offset' : 'score')
      expect(q.answer, q.prompt).toBe(want)
    }
    expect(asked.size).toBe(4)
    expect(makeFile(rng(3)).bytes.every(b => b >= 0 && b < 256)).toBe(true)
  })
  it('the lessons that link here name drills that exist', () => {
    for (const lesson of ['01-01-01-what-a-file-holds', '01-03-01-place-value', '01-03-02-bits-as-switches', '01-03-03-fixed-width']) {
      const links = [...readFileSync(`src/labs/project-studio/tracks/swe-s01-ignition/${lesson}.md`, 'utf8').matchAll(/from-codes-up\?practice=([\w-]+)/g)].map(m => m[1])
      expect(links.length, lesson).toBeGreaterThan(0)
      for (const id of links) expect(SKILLS.some(s => s.id === id), id).toBe(true)
    }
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
