// Every problem has a help ladder (two hints and a worked solution), and the worked solution's bold
// answer agrees with the answer the Problems tab accepts, so the working and the checker never disagree.
import { describe, expect, it } from 'vitest'
import { MODULES } from './curriculum.js'
import { PROBLEMS } from './problems.js'
import { SOLUTIONS } from './solutions.js'

// Every module's problems have help.
const COVERED = MODULES

/** Numbers written in bold: **3.05**, **x ≈ 0.7921.**, **−0.75** m/s, **1/2**. */
function boldNumbers(text) {
  const out = []
  for (const [, raw] of text.matchAll(/\*\*([^*]+)\*\*/g)) {
    const s = raw.replace(/−/g, '-').replace(/^[a-z]\s*[=≈]\s*/i, '').replace(/[.,]$/, '').trim()
    const m = /^(-?\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?/.exec(s)
    if (m) out.push(m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]))
  }
  return out
}

describe('Grapher Lab problem help', () => {
  it('belongs to real problems and has two hints and a solution', () => {
    const ids = new Set(PROBLEMS.map(p => p.id))
    for (const [id, help] of Object.entries(SOLUTIONS)) {
      expect(ids.has(id), id).toBe(true)
      expect(help.hints.length, id).toBe(2)
      for (const text of [...help.hints, help.solution]) expect(text.trim().length, id).toBeGreaterThan(10)
    }
  })
  it.each(COVERED)('%s: every problem has help', module => {
    for (const p of PROBLEMS.filter(p => p.module === module)) expect(SOLUTIONS[p.id], p.id).toBeTruthy()
  })
  it.each(Object.keys(SOLUTIONS))('%s: the worked answer agrees with the checker', id => {
    const p = PROBLEMS.find(q => q.id === id)
    const close = n => Math.abs(n - p.answer) <= Math.max(2e-3 * Math.max(1, Math.abs(p.answer)), p.tolerance ?? 0)
    expect(boldNumbers(SOLUTIONS[id].solution).some(close), `${id}: wants ${p.answer}`).toBe(true)
  })
})
