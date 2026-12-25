import { describe, expect, it } from 'vitest'
import { runDirect } from '../grapher-lab/runner-core.js'
import { STEPS } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'
import { LAYERS, LAYER_FUNCTIONS, STOPS, builtIn, isRight, mergeTraces, sourceOf, traceCall } from './trace.js'

const traceWith = (files, a, b) => runDirect(joinFiles(files).source, [traceCall(a, b)])[0]

describe('following out = a + b down', () => {
  const full = referenceFiles(STEPS.length - 1)
  it('every layer works on the finished project, and the machine gets the right answer', () => {
    for (const [a, b] of [[5, 3], [99, 1], [0, 0], [15, 15]]) {
      const r = traceWith(full, a, b)
      expect(r.ok, r.error).toBe(true)
      for (const k of LAYERS) expect(r.value[k].ok, `${k}: ${r.value[k].error}`).toBe(true)
      const states = r.value.cpu.v
      expect(states.at(-1).op).toBe('HALT')
      expect(states.at(-1).a).toBe(a + b)
      expect(r.value.alu.v.value).toBe(a + b)
      expect(r.value.xor.v.out).toBe(r.value.xor.v.xor)
    }
  })

  it('every stop has questions its own answers pass', () => {
    const T = mergeTraces(null, traceWith(full, 5, 3).value)
    for (const stop of STOPS) for (const q of stop.asks(T, { a: 5, b: 3 })) {
      expect(isRight(q, q.answer), `${stop.id}: ${q.prompt}`).toBe(true)
      expect(q.why.length, stop.id).toBeGreaterThan(20)
      if (q.kind === 'choice') expect(q.options).toContain(String(q.answer))
    }
    expect(STOPS.find(s => s.id === 'tokens').asks(T, { a: 5, b: 3 })[0].answer).toBe(5)
    expect(STOPS.find(s => s.id === 'words').asks(T, { a: 5, b: 3 })[0].answer).toBe(1795)
    expect(STOPS.find(s => s.id === 'alu').asks(T, { a: 5, b: 3 })[0].answer).toBe(3)
  })

  it('a project that stops at Stage 2 uses the lab\'s code from the compiler down, and says why', () => {
    const early = referenceFiles(STEPS.findIndex(s => s.num === '2.8'))
    const mine = traceWith(early, 5, 3).value, lab = traceWith(full, 5, 3).value
    const T = mergeTraces(mine, lab)
    expect(T.tokens.yours).toBe(false)
    expect(T.tokens.why).toMatch(/scan/)
    expect(T.nand.yours).toBe(true)
  })

  it('every layer function is built in some lesson and found in the files', () => {
    for (const names of Object.values(LAYER_FUNCTIONS)) for (const name of names) {
      expect(builtIn(name), name).not.toBeNull()
      expect(sourceOf(full, name)?.code, name).toMatch(new RegExp(`function ${name}\\(`))
    }
  })
})

describe('the adder stop', () => {
  it('asks every column from the right up to the highest busy one', async () => {
    const { mergeTraces: merge } = await import('./trace.js')
    const full = referenceFiles(STEPS.length - 1)
    const T = merge(null, runDirect(joinFiles(full).source, [traceCall(99, 1)])[0].value)
    const qs = STOPS.find(s => s.id === 'columns').asks(T, { a: 99, b: 1 })
    expect(qs.length).toBe(7) // 99 = 1100011: seven columns, the carry stops in column 6
    expect(qs[0].prompt).toMatch(/^Column 0/)
    expect(qs[0].answer).toEqual([0, 1])
  })
})
