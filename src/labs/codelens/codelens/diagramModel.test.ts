import { describe, expect, it } from 'vitest'
import { run } from '../../../engines/js/interpreter/interpreter.js'
import { diagramModel, jumps, nextChange } from './diagramModel'
import { jsFlow, layoutFlow, rowFor } from './sourceFlow'
import { callLinks, type CallLink } from './callLinks'
import { gutterWidth, packLanes } from './CallGutter'
import { annotateJavaScriptTrace } from './interpreter/jsExecutionClient'
import { INSPECTOR_IDS, layouts, presetWorkspace, restoreWorkspace, type Layout } from './inspectorLayoutState'
import { SNIPPET_CATEGORIES } from './snippets'
import { LIBRARY } from './library'
import type { ExecutionResult, TraceEvent } from './types'

function trace(source: string) {
  const result = run(source) as ExecutionResult
  annotateJavaScriptTrace(result.events, source, 'js')
  return result
}

describe('diagrams on the CodeLens timeline', () => {
  it('retains the unvisited arm and steps into and back out of a recursive function', () => {
    const code = 'function f(n) {\n if (n > 0) {\n return f(n-1)\n } else {\n return 0\n }\n}\nf(2)'
    const result = trace(code)
    const model = diagramModel(result, code)
    const decisions = model.nodes.filter(n => n.kind === 'decision')
    expect(decisions.map(n => n.result)).toEqual([true, true, false])
    expect(decisions[0]).toMatchObject({ yes: 3, no: 5, line: 2 })
    expect(decisions[0].next).toBe(decisions[1].index)
    expect(decisions[2].previous).toBe(decisions[1].index)
    const links = callLinks(result.events, 'js')
    expect(links.map(l => [l.from.line, l.to.line])).toEqual([[8, 1], [3, 1], [3, 1]])
    const active = (step: number) => links.filter(l => l.start <= step && step < l.end)
    expect(active(decisions[2].index)).toHaveLength(3)
    expect(active(links[2].end)).toHaveLength(2)
    expect(active(result.events.length - 1)).toHaveLength(0)
    expect(active(decisions[0].index)).toHaveLength(1)
    expect(jumps(model, result.events, 0).Decision).toBe(decisions[0].index)
    expect(jumps(model, result.events, decisions[2].index)['Step out']).toBe(links[2].end)
  })
  it('joins the two sides and directs break, continue and return to the right targets', () => {
    const [routine] = jsFlow('while (ok) { if (skip) continue; if (done) break; work() } finish()')
    const chart = layoutFlow(routine.body)
    expect(chart.map(r => r.next)).toEqual([1,2,0,4,6,0,7])
    expect(chart[0].alternate).toBe(6)
    expect(chart[1].alternate).toBe(3)
    expect(chart[3].alternate).toBe(5)
    expect(jsFlow('try { work() } catch (e) {}')).toEqual([])
    const f = jsFlow('function choose(a: number) { if (a) return 4; return 0 }')[0]
    expect(layoutFlow(f.body).map(r => r.next)).toEqual([1,3,3])
  })
  it('distinguishes a false guard from its unvisited same-line return', () => {
    const code = 'function f(n) { if (n) return 2; return 1 }\nf(0)'
    const rows = layoutFlow(jsFlow(code).find(r => r.name === 'f')!.body)
    const model = diagramModel(trace(code), code)
    const selected = model.nodes.filter(n => n.kind === 'decision' || n.statement === 'Return')
    expect(selected.map(n => rowFor(rows,n))).toEqual([0,2])
  })
  it('indexes loop passes, the false exit and changes to a watched binding', () => {
    const code = 'let x=0;\nwhile (x<2) {\n x++;\n}'
    const result = trace(code)
    const m = diagramModel(result, code)
    expect(m.nodes.filter(n => n.kind === 'decision').map(n => n.result)).toEqual([true, true, false])
    expect(m.nodes.filter(n => n.kind === 'iteration')).toHaveLength(2)
    const first = jumps(m, result.events, 0).Iteration
    expect(nextChange(result.events, first, 'x')).toBeGreaterThan(first)
  })
  it('keeps files distinct and leaves an incomplete condition unknown', () => {
    const events: TraceEvent[] = [
      { type: 'statement_enter', stepId: 0, sourceLocation: { file: 'a', line: 1 } },
      { type: 'function_call', stepId: 1, functionName: 'f', calledFrom: { file: 'a', line: 1 }, sourceLocation: { file: 'b', line: 1 } },
      { type: 'statement_enter', stepId: 2, statement: { kind: 'If', body: [2,3] }, sourceLocation: { file: 'b', line: 1 } },
    ]
    const m = diagramModel({ events, output: [], error: null, status: 'stopped', files: { a: 'f()', b: 'if x:' } }, '')
    expect(m.nodes.at(-1)).toMatchObject({ label: 'if x:', result: undefined, visit: 1 })
    expect(callLinks(events, 'py')[0]).toMatchObject({ from: { file: 'a' }, to: { file: 'b' } })
  })
  it('keeps every inspector once in presets and restores earlier layouts', () => {
    for (const name of Object.keys(layouts) as Layout[]) {
      const state = presetWorkspace(name)
      expect(state.panes.flatMap(p => p.tabs).sort()).toEqual([...INSPECTOR_IDS].sort())
      expect(restoreWorkspace(state)).toEqual(state)
    }
    const old = restoreWorkspace({ panes: [{ tabs: ['picture'], active: 'picture' }] })
    expect(old.panes[0].active).toBe('picture')
    expect(old.panes[0].tabs).toContain('diagrams')
  })
  it('covers the snippet menu and detects any new library language without a trace test', () => {
    for (const category of SNIPPET_CATEGORIES) for (const item of category.items) {
      const result = trace(item.code)
      expect(diagramModel(result, item.code).nodes.some(n => n.line > 0), item.name).toBe(true)
    }
    for (const example of LIBRARY) for (const lang of Object.keys(example.variants)) {
      expect(['js', 'ts', 'py', 'cs', 'cpp', 'c']).toContain(lang)
    }
  })
})

describe('call connector strip', () => {
  const link = (start: number, end: number): CallLink => ({ from: { line: 1 }, to: { line: 2 }, name: 'f', start, end, depth: 0 })
  it('is only as wide as the most calls open at once', () => {
    const one = gutterWidth([link(0, 5), link(6, 9)])
    expect(one).toBeLessThan(10)
    expect(gutterWidth([link(0, 9), link(1, 8)])).toBeGreaterThan(one)
    // Deep recursion is capped, and the circles tell the shared lane apart.
    expect(gutterWidth(Array.from({ length: 30 }, (_, i) => link(i, 99 - i)))).toBeLessThanOrEqual(16)
  })
  it('shares a lane between lines that do not overlap on screen', () => {
    const [a, b, c] = packLanes([{ link: link(0, 9), a: 10, b: 40 }, { link: link(1, 9), a: 60, b: 90 }, { link: link(2, 9), a: 20, b: 70 }])
    expect([a.lane, b.lane, c.lane]).toEqual([0, 0, 1])
  })
})
