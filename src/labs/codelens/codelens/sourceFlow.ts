import type { FlowNode } from './diagramModel'
import { parse } from '@babel/parser'

export interface Block {
  line: number
  column?: number
  text: string
  kind: 'if' | 'loop' | 'return' | 'break' | 'continue' | 'action'
  yes?: Block[]
  no?: Block[]
}
export interface Routine { name: string; line: number; end: number; body: Block[] }
export interface ChartRow extends Block { next: number; alternate?: number }

// Edges point to row indices, including the synthetic exit at rows.length.
// Build continuations backwards so joins, early returns and nested loops
// never depend on guessing which source line ran next.
export function layoutFlow(body: Block[]): ChartRow[] {
  const reversed: ChartRow[] = []
  const originals: Block[] = []
  const positions = new Map<Block, number>()
  function flatten(items: Block[]) {
    for (const item of items) {
      positions.set(item, positions.size)
      if (item.yes) flatten(item.yes)
      if (item.no) flatten(item.no)
    }
  }
  flatten(body)
  if (positions.size > 300) return []
  function emit(block: Block[], after: number, loop?: { test: number; exit: number }) {
    let next = after
    for (let i = block.length - 1; i >= 0; i--) {
      const b = block[i]
      const id = reversed.length
      const row: ChartRow = { ...b, next }
      reversed.push(row)
      originals.push(b)
      if (b.kind === 'if' || b.kind === 'loop') {
        const repeat = b.kind === 'loop'
        row.alternate = emit(b.no ?? [], next, loop)
        row.next = emit(b.yes ?? [], repeat ? id : next, repeat ? { test: id, exit: next } : loop)
      } else if (b.kind === 'return') row.next = -1
      else if (b.kind === 'break' && loop) row.next = loop.exit
      else if (b.kind === 'continue' && loop) row.next = loop.test
      next = id
    }
    return next
  }
  const first = emit(body, -1)
  const order: number[] = []
  function visit(id: number) {
    if (id < 0 || order.includes(id)) return
    order.push(id)
    const row = reversed[id]
    visit(row.next)
    if (row.alternate !== undefined) visit(row.alternate)
  }
  visit(first)
  order.sort((a,b) => positions.get(originals[a])! - positions.get(originals[b])!)
  const index = (id: number) => id < 0 ? order.length : order.indexOf(id)
  return order.map(id => {
    const row = reversed[id]
    return { ...row, next: index(row.next), alternate: row.alternate === undefined ? undefined : index(row.alternate) }
  })
}

// Keep unsupported compound statements on the trace view. Never run user
// expressions or insert their text as markup.
export function jsFlow(source: string): Routine[] {
  if (source.length > 100_000) return []
  try {
    const program = parse(source, { sourceType: 'unambiguous', plugins: ['typescript'] }).program
    const routines: Routine[] = []
    const text = (node: any) => source.slice(node.start, node.end).trim()
    function routine(name: string, node: any, statements: any[]) {
      const body = statements.flatMap(statement)
      if (body.length) routines.push({ name, line: node.loc.start.line, end: node.loc.end.line, body })
    }
    function statement(n: any): Block[] {
      if (!n || n.type === 'EmptyStatement' || n.type.startsWith('TS')) return []
      if (n.type === 'BlockStatement') return n.body.flatMap(statement)
      if (n.type.startsWith('Export')) return statement(n.declaration)
      if (['TryStatement','SwitchStatement','DoWhileStatement','LabeledStatement','WithStatement'].includes(n.type)) throw new Error('Use trace')
      const { line, column } = n.loc.start
      if (n.type === 'FunctionDeclaration') {
        routine(n.id?.name ?? 'function', n, n.body.body)
        return []
      }
      if (n.type === 'ClassDeclaration') {
        for (const m of n.body.body) if (m.type === 'ClassMethod') routine(n.id.name + '.' + text(m.key), m, m.body.body)
        return [{ kind: 'action', line, column, text: 'class ' + n.id.name }]
      }
      if (n.type === 'IfStatement') return [{ kind: 'if', line, column, text: text(n.test), yes: statement(n.consequent), no: statement(n.alternate) }]
      if (['WhileStatement','ForStatement','ForOfStatement','ForInStatement'].includes(n.type)) {
        const condition = n.test ? text(n.test) : n.right ? 'Next in ' + text(n.right) + '?' : 'true'
        return [{ kind: 'loop', line, column, text: condition, yes: statement(n.body) }]
      }
      if (n.type === 'VariableDeclaration') for (const d of n.declarations) {
        if (['ArrowFunctionExpression','FunctionExpression'].includes(d.init?.type) && d.init.body.type === 'BlockStatement') {
          routine(text(d.id), d.init, d.init.body.body)
        }
      }
      const kind = ['ReturnStatement','ThrowStatement'].includes(n.type) ? 'return' : n.type === 'BreakStatement' ? 'break' : n.type === 'ContinueStatement' ? 'continue' : 'action'
      return [{ kind, line, column, text: text(n).split('\n')[0].slice(0, 150) }]
    }
    routine('Program', program, program.body)
    return routines.reverse()
  } catch { return [] }
}

// A short guard and its return often share a line. Match the statement
// that ran, so a false decision never paints the unexecuted return.
export function rowFor(rows: ChartRow[], node: FlowNode): number {
  const matches = rows.flatMap((r, i) => r.line === node.line ? [i] : [])
  if (matches.length < 2) return matches[0] ?? -1
  const kind = node.kind === 'decision' || node.kind === 'iteration' ? 'control'
    : node.statement === 'Return' || node.statement === 'Raise' ? 'return' : null
  const eligible = matches.filter(i => kind === 'control' ? rows[i].alternate !== undefined : !kind || rows[i].kind === kind)
  return eligible.find(i => rows[i].column === node.column) ?? eligible[0] ?? -1
}
