import type { ExecutionResult, TraceEvent } from './types'
import type { StatementInfo } from './jsStatements'
import { innermostFrame } from './traceOutcomes'
import { refId, visibleVariables } from './tableModel'

export function display(value: unknown): string {
  const id = refId(value)
  if (id !== null) return '#' + id
  const text = JSON.stringify(value) ?? 'undefined'
  return text.length > 90 ? text.slice(0, 89) + '…' : text
}

export interface FlowNode {
  index: number
  file: string
  line: number
  depth: number
  kind: 'start' | 'end' | 'action' | 'decision' | 'iteration' | 'call' | 'return' | 'error'
  label: string
  column?: number
  statement?: string
  visit: number
  previous?: number
  next?: number
  yes?: number
  no?: number
  result?: boolean
  caller?: string
  callee?: string
  detail?: string
}

// The event index is the only clock. A step with no new control transfer
// stays on the previous node. Keep separate visits, even on a single line.
export function diagramModel(run: ExecutionResult, source: string) {
  const nodes: FlowNode[] = []
  const positions: number[] = []
  const messages: FlowNode[] = []
  const last = new Map<string, FlowNode>()
  const calls: string[] = []
  const files = new Map<string, string[]>()
  function lineAt(file: string, line: number) {
    if (!files.has(file)) files.set(file, (run.files ? run.files[file] ?? '' : source).split('\n'))
    return files.get(file)?.[line - 1]?.trim() ?? ''
  }
  const events = run.events
  const js = events.some(e => e.nodeType || e.explainLanguage === 'javascript' || e.explainLanguage === 'typescript')
  function read(event: TraceEvent, index: number): FlowNode | null {
    const line = event.sourceLocation?.line ?? 0
    const file = run.files ? event.sourceLocation?.file ?? '' : ''
    const depth = event.stackSnapshot?.length ?? 0
    const stmt: StatementInfo | undefined = event.statement
    const code = lineAt(file, line)
    const node: FlowNode = { index, file, line, depth, column: event.sourceLocation?.column, statement: stmt?.kind, visit: 1, kind: 'action', label: stmt?.code || code || event.type.replace(/_/g, ' ') }
    switch (event.type) {
      case 'program_start': return { ...node, kind: 'start', label: 'Start' }
      case 'program_end': return { ...node, kind: 'end', label: 'End' }
      case 'error_thrown': return { ...node, kind: 'error', label: event.message || event.error?.message || 'Exception' }
      case 'function_call':
      case 'function_return': {
        const returning = event.type === 'function_return'
        const name = event.functionName || (returning ? calls.at(-1) : innermostFrame(event)?.name) || 'function'
        if (returning) calls.pop()
        const caller = calls.at(-1) ?? 'Program'
        if (!returning) calls.push(name)
        const detail = returning
          ? ('returnValue' in event ? display(event.returnValue) : '')
          : (Array.isArray(event.args) ? event.args.map(display).join(', ') : event.args ? display(event.args) : '')
        return { ...node, kind: returning ? 'return' : 'call', caller, callee: name, detail,
          label: returning ? 'Return from ' + name + (detail ? ' → ' + detail : '') : name + '(' + detail + ')' }
      }
      case 'conditional_branch':
      case 'loop_iteration': {
        const iteration = event.type === 'loop_iteration'
        const header = events[loopHeaders.get(JSON.stringify([file, line, depth])) ?? -1]?.statement
        const control = iteration || event.branch === 'body' || event.branch === 'exit' ? header : pending.get(depth)
        if (!iteration) pending.delete(depth)
        return { ...node, kind: iteration ? 'iteration' : 'decision',
          label: iteration ? 'Iteration ' + event.iteration : event.condition || code || 'Condition',
          yes: control?.body?.[0], no: control?.orelse?.[0],
          result: iteration || typeof event.result !== 'boolean' ? undefined : event.result }
      }
      case 'statement_enter': {
        if (event.nodeType === 'BlockStatement' || event.loopPass) return null
        if (!stmt) return node
        const isLoop = ['For', 'While', 'CFor', 'AsyncFor'].includes(stmt.kind)
        if (isLoop) loopHeaders.set(JSON.stringify([file, line, depth]), index)
        if (js && stmt.kind === 'If') {
          // A function can run inside the condition before its result arrives.
          pending.set(depth, stmt)
        }
        if (js || !(isLoop || stmt.kind === 'If')) {
          if (stmt.kind === 'Return' && stmt.expression) node.label = 'return ' + stmt.expression
          return node
        }
        const next = event.outcome?.nextLine
        const inBody = (range?: number[]) => !!range && next >= range[0] && next <= range[1]
        const known = !!stmt.body && stmt.body[0] !== line && next != null && next !== line
        const result = !known ? undefined : inBody(stmt.body) ? true :
          inBody(stmt.orelse) || next > stmt.body![1] ? false : undefined
        return { ...node, kind: 'decision', label: stmt.condition || stmt.code || code,
          yes: stmt.body?.[0], no: stmt.orelse?.[0], result }
      }
      default: return !js && line && !['statement_exit', 'scope_enter', 'scope_exit'].includes(event.type) ? node : null
    }
  }
  const loopHeaders = new Map<string, number>()
  const pending = new Map<number, StatementInfo>()
  events.forEach((event, index) => {
    const node = read(event, index)
    if (node || !nodes.length) {
      const item: FlowNode = node ?? { index, file: '', line: 0, depth: 0, visit: 1, kind: 'start', label: 'Start' }
      const key = JSON.stringify([item.file, item.line, item.kind, event.sourceLocation?.astNodeId, item.callee])
      const prev = last.get(key)
      if (prev) {
        prev.next = index
        item.previous = prev.index
        item.visit = prev.visit + 1
      }
      last.set(key, item)
      nodes.push(item)
      if (item.callee) messages.push(item)
    }
    positions.push(nodes.length - 1)
  })
  return { nodes, positions, messages, lineAt }
}

export type DiagramModel = ReturnType<typeof diagramModel>

export function jumps(model: DiagramModel, events: TraceEvent[], step: number) {
  const current = events[step]
  const line = current?.sourceLocation
  const depth = current?.stackSnapshot?.length ?? 0
  const targets: Record<string, number> = {
    'Next line': -1, 'Step into': -1, 'Step over': -1, 'Step out': -1, 'Decision': -1, 'Iteration': -1,
  }
  for (let i = model.positions[step] + 1; i < model.nodes.length; i++) {
    const n = model.nodes[i]
    const moved = n.line && (n.line !== line?.line || n.file !== model.nodes[model.positions[step]].file || n.depth !== depth)
    if (targets['Next line'] < 0 && moved) targets['Next line'] = n.index
    if (targets['Step over'] < 0 && moved && n.depth <= depth && n.kind !== 'call') targets['Step over'] = n.index
    if (targets['Step out'] < 0 && n.depth < depth && n.kind !== 'end') targets['Step out'] = n.index
    if (targets['Step into'] < 0 && n.depth > depth) targets['Step into'] = n.index
    if (targets.Decision < 0 && n.kind === 'decision') targets.Decision = n.index
    if (targets.Iteration < 0 && (n.kind === 'iteration' || (n.kind === 'decision' && n.result &&
      ['For','While','CFor','AsyncFor'].includes(events[n.index].statement?.kind)))) targets.Iteration = n.index
    if (Object.values(targets).every(t => t >= 0)) break
  }
  return targets
}

export function nextChange(events: TraceEvent[], step: number, name: string) {
  const before = new Map(visibleVariables(events[step])).get(name)
  const id = refId(before)
  for (let i = step + 1; i < events.length; i++) {
    const pair = visibleVariables(events[i]).find(([key]) => key === name)
    if (pair && JSON.stringify(pair[1]) !== JSON.stringify(before)) return i
    if (id !== null && events[i].heapDelta?.some(d => d.objectId === id)) return i
  }
  return -1
}
