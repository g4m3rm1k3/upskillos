// Every Help example loads something that works: its Calculator lines run on the reference engine
// without an error or a usage problem, its Graphs entries are read as the kind of curve the topic is
// about and can be evaluated, and its surface evaluates to a number.
import { describe, expect, it } from 'vitest'
import { STEPS } from './curriculum.js'
import { referenceSource } from './reference.js'
import { loadFunctions, runProgram } from './runner-core.js'
import { readGraphEntry, usageProblem } from './help.js'
import { HELP_GROUPS, HELP_TOPICS } from './help-topics.js'
import { logicCall, networkCall, networkPicture, readNetwork } from './discrete-pages.js'
import { GEOMETRY_CALLS, SIM_CALLS, SIM_START, geometryPicture, matrixCalls, readGeometry, readMatrix, simulationPicture } from './workshop-pages.js'

const SOURCE = referenceSource(STEPS.length)
const { run } = loadFunctions(SOURCE, ['run'])
const PAGES = ['calculator', 'graphs', 'graphs3d', 'simulation', 'geometry', 'matrix', 'logic', 'networks']
const examples = HELP_TOPICS.flatMap(topic => topic.examples.map(ex => [`${topic.title}: ${ex.label}`, topic, ex]))
// Lines whose point is that the answer is undefined.
const UNDEFINED_ON_PURPOSE = new Set(['g(-5)'])

function defsFrom(lines = []) {
  const m = {}
  for (const line of lines) run(line, m)
  return m
}
const at = (m, expr, x, y, t) => { const scope = { ...m }; run(`x:=${x}`, scope); run(`y:=${y}`, scope); run(`t:=${t}`, scope); return run(expr, scope) }

describe('Help topics', () => {
  it('have unique ids, a body and at least two examples (or one per page they show)', () => {
    expect(new Set(HELP_TOPICS.map(t => t.id)).size).toBe(HELP_TOPICS.length)
    for (const t of HELP_TOPICS) {
      expect(t.body.length, t.id).toBeGreaterThan(80)
      expect(t.examples.length, t.id).toBeGreaterThanOrEqual(2)
    }
    expect(HELP_GROUPS.flatMap(g => g.topics).length).toBe(HELP_TOPICS.length)
  })

  it.each(examples)('%s loads and runs', (name, topic, ex) => {
    const { load } = ex
    expect(PAGES).toContain(load.page)
    expect(ex.explain.length).toBeGreaterThan(10)
    const m = {}
    for (const line of load.lines || []) {
      expect(usageProblem(line), line).toBe(null)
      const value = run(line, m)
      if (!UNDEFINED_ON_PURPOSE.has(line)) expect(value === null || Number.isNaN(value), `${line} gave ${value}`).toBe(false)
    }
    for (const text of load.functions || []) {
      const entry = readGraphEntry(text)
      expect(['error', 'empty'], `${text}: ${entry.error}`).not.toContain(entry.kind)
      const scope = defsFrom(load.lines)
      const exprs = entry.kind === 'parametric' ? [entry.x, entry.y] : entry.kind === 'inequality' ? [] : [entry.expr]
      for (const expr of exprs) expect(Number.isFinite(at(scope, expr, 0.7, 0.3, 0.4)), `${text}: ${expr}`).toBe(true)
    }
    if (load.surface) expect(Number.isFinite(at({}, load.surface, 0.7, 0.3, 0))).toBe(true)
    if (load.mode3d) expect(['surface', 'contours']).toContain(load.mode3d)
    if (load.sim) {
      expect(Object.keys(load.sim).sort()).toEqual(Object.keys(SIM_START).sort())
      const out = runProgram(SOURCE, SIM_CALLS, simulationPicture(load.sim, load.lines || []))
      expect(out.pictureError).toBe(null)
      expect(out.results[0].value).toBe(null)
      expect(out.frames.length).toBeGreaterThan(10)
    }
    if (load.geometry) {
      const { objects, errors } = readGeometry(load.geometry)
      expect(errors).toEqual([])
      const out = runProgram(SOURCE, GEOMETRY_CALLS, geometryPicture(objects, load.lines || []))
      expect(out.pictureError).toBe(null)
      expect(out.results[0].value).toEqual([])
      expect(out.results[1].value.some(m => m.points.length)).toBe(true)
    }
    if (load.matrix) {
      const { matrix, error } = readMatrix(load.matrix)
      expect(error).toBeUndefined()
      expect(runProgram(SOURCE, matrixCalls(matrix)).results[0].ok).toBe(true)
    }
    if (load.logic) {
      const result = runProgram(SOURCE, [logicCall(load.logic)]).results[0]
      expect(result.ok, result.error).toBe(true)
      expect(result.value.errors).toEqual([])
    }
    if (load.network) {
      const read = readNetwork(load.network.text)
      expect(read.errors).toEqual([])
      const out = runProgram(SOURCE, [networkCall(read.text, load.network.start)], networkPicture(read.text, load.network.start, load.network.mode))
      expect(out.pictureError).toBe(null)
      expect(out.results[0].ok, out.results[0].error).toBe(true)
    }
  })

  it('the curves topic shows each kind of entry', () => {
    const kinds = HELP_TOPICS.flatMap(t => t.examples.flatMap(e => (e.load.functions || []).map(f => readGraphEntry(f).kind)))
    for (const kind of ['function', 'implicit', 'inequality', 'polar', 'parametric', 'slopefield']) expect(kinds).toContain(kind)
  })
})
