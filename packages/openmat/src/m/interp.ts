// The MATLAB interpreter: runs a parsed program against values.
import { parse, Program, Expr, Stmt, FunctionDef, ClassDef, ParseError } from './parser.js'
import {
  MValue, Tensor, FnHandle, Struct, MError, num, str, tensor, toStr, isTrue, numel, className, elementOf, cellRow, struct1, isChar,
} from './values.js'
import * as ops from './ops.js'
import { indexParen, indexBrace, getField, assignParen, assignBrace, setField, IndexArg } from './indexing.js'
import { displayAssignment } from './display.js'

export type Builtin = (args: MValue[], nargout: number, interp: Interp) => MValue[]

export interface InterpOptions {
  /** Other files of the project: path -> source. Functions are found by file name. */
  files?: Record<string, string>
  /** Where printed text goes. */
  out: (text: string) => void
  builtins: Map<string, Builtin>
  /** Called for names no builtin knows (the older engine's library). */
  fallback?: (name: string) => Builtin | null
  /** Stop a run after this many milliseconds (endless loops). */
  timeLimitMs?: number
}

class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {}

/** Where an error happened. */
export interface ErrorPlace { file: string; line: number; fn: string }

export class RunError extends Error {
  identifier: string
  place: ErrorPlace | null
  stack2: ErrorPlace[]
  constructor(message: string, identifier: string, place: ErrorPlace | null, stack2: ErrorPlace[]) {
    super(message)
    this.identifier = identifier
    this.place = place
    this.stack2 = stack2
  }
}

interface FileUnit {
  name: string
  program: Program
  fns: Map<string, FunctionDef>
}

export class Frame {
  vars = new Map<string, MValue>()
  globals = new Set<string>()
  constructor(public unit: FileUnit, public fnName: string, public nargin = 0, public nargout = 0) {}
}

const MAX_DEPTH = 256

export class Interp {
  globals = new Map<string, MValue>()
  persistents = new Map<string, Map<string, MValue>>()
  private units = new Map<string, FileUnit | null>()
  private classes = new Map<string, { def: ClassDef; unit: FileUnit }>()
  /** Functions written in scripts run earlier in this session (earlier cells, the editor script). */
  private sharedFns = new Map<string, { def: FunctionDef; unit: FileUnit }>()
  private depth = 0
  private started = Date.now()
  private steps = 0
  private endStack: Array<{ v: MValue | undefined; pos: number; count: number }> = []
  private current: ErrorPlace = { file: '', line: 0, fn: '' }
  /** Folders added with addpath; files in them are found by name. */
  paths = new Set<string>([''])
  files: Record<string, string>
  lastWarning = ''
  /** The workspace the running statement belongs to (for clear, exist, eval, syms). */
  frame: Frame | null = null

  constructor(public opts: InterpOptions) {
    this.files = { ...(opts.files ?? {}) }
  }

  // ── entry ────────────────────────────────────────────────────────────────

  runScript(source: string, frame: Frame | null, fileName = 'script'): Frame {
    let program: Program
    try { program = parse(source) } catch (e) {
      if (e instanceof ParseError) throw new RunError(e.message, 'MATLAB:parse', { file: fileName, line: e.line, fn: '' }, [])
      throw e
    }
    const unit: FileUnit = { name: fileName, program, fns: new Map(program.functions.map(f => [f.name, f])) }
    if (program.classdef) {
      this.classes.set(program.classdef.name, { def: program.classdef, unit })
      return frame ?? new Frame(unit, '')
    }
    for (const fn of program.functions) this.sharedFns.set(fn.name, { def: fn, unit })
    const f = frame ?? new Frame(unit, '')
    f.unit = unit
    this.started = Date.now()
    try {
      this.execBlock(program.body, f)
    } catch (e) {
      if (e instanceof ReturnSignal) return f
      if (e instanceof BreakSignal || e instanceof ContinueSignal) return f
      throw this.toRunError(e)
    }
    return f
  }

  toRunError(e: unknown): RunError {
    if (e instanceof RunError) return e
    const msg = e instanceof Error ? e.message : String(e)
    const id = e instanceof MError ? e.identifier : ''
    return new RunError(msg, id, { ...this.current }, [])
  }

  // ── files ────────────────────────────────────────────────────────────────

  /** Find `name.m` among the project files (any folder on the path). */
  private findFile(name: string): string | null {
    const want = name + '.m'
    for (const path of Object.keys(this.files)) {
      const norm = path.replace(/\\/g, '/')
      const base = norm.split('/').pop()
      if (base !== want) continue
      const dir = norm.includes('/') ? norm.slice(0, norm.lastIndexOf('/')) : ''
      // same folder as the main file, a folder on the path, or a private/ folder
      if (this.paths.has(dir) || dir === '' || [...this.paths].some(p => dir === p || dir.endsWith('/' + p) || p.endsWith('/' + dir) || dir === p.replace(/^\.\//, '')) || dir.endsWith('private')) return path
    }
    // any folder: MATLAB would need addpath, but a missing addpath should not hide the function
    for (const path of Object.keys(this.files)) if (path.replace(/\\/g, '/').split('/').pop() === want) return path
    return null
  }

  private loadUnit(name: string): FileUnit | null {
    if (this.units.has(name)) return this.units.get(name)!
    const path = this.findFile(name)
    if (!path) { this.units.set(name, null); return null }
    let program: Program
    try { program = parse(this.files[path]) } catch (e) {
      if (e instanceof ParseError) throw new RunError(e.message, 'MATLAB:parse', { file: path, line: e.line, fn: name }, [])
      throw e
    }
    const unit: FileUnit = { name: path, program, fns: new Map(program.functions.map(f => [f.name, f])) }
    if (program.classdef) this.classes.set(program.classdef.name, { def: program.classdef, unit })
    this.units.set(name, unit)
    return unit
  }

  hasFunction(name: string, frame: Frame | null): boolean {
    if (frame?.unit.fns.has(name)) return true
    if (this.sharedFns.has(name)) return true
    if (this.opts.builtins.has(name)) return true
    if (this.classes.has(name)) return true
    if (this.loadUnit(name)) return true
    return !!this.opts.fallback?.(name)
  }

  // ── statements ───────────────────────────────────────────────────────────

  private tick() {
    if (++this.steps % 2000 === 0) {
      const limit = this.opts.timeLimitMs ?? 8000
      if (Date.now() - this.started > limit) {
        throw new MError(`The code ran for more than ${Math.round(limit / 1000)} seconds and was stopped. Check for a loop that never ends (a while condition that never becomes false).`, 'OpenMAT:timeout')
      }
    }
  }

  execBlock(stmts: Stmt[], f: Frame) {
    for (const s of stmts) this.exec(s, f)
  }

  private exec(s: Stmt, f: Frame) {
    this.current = { file: f.unit.name, line: s.line, fn: f.fnName }
    this.frame = f
    this.tick()
    try {
      this.execInner(s, f)
    } catch (e) {
      if (e instanceof BreakSignal || e instanceof ContinueSignal || e instanceof ReturnSignal || e instanceof RunError) throw e
      // first place the error is seen is where it happened
      const place = { file: f.unit.name, line: s.line, fn: f.fnName }
      const msg = e instanceof Error ? e.message : String(e)
      const id = e instanceof MError ? e.identifier : ''
      throw new RunError(msg, id, place, [])
    }
  }

  private execInner(s: Stmt, f: Frame) {
    switch (s.k) {
      case 'expr': return this.execExprStmt(s.e, s.print, f)
      case 'assign': return this.execAssign(s.lhs, s.rhs, s.print, f)
      case 'cmd': return this.execCommand(s.name, s.args, s.print, f)
      case 'if': {
        for (const b of s.branches) {
          if (this.cond(b.cond, f)) { this.execBlock(b.body, f); return }
        }
        if (s.orelse) this.execBlock(s.orelse, f)
        return
      }
      case 'for': return this.execFor(s, f)
      case 'while': {
        while (this.cond(s.cond, f)) {
          this.tick()
          try { this.execBlock(s.body, f) } catch (e) {
            if (e instanceof BreakSignal) break
            if (e instanceof ContinueSignal) continue
            throw e
          }
        }
        return
      }
      case 'switch': {
        const v = this.eval(s.e, f)
        for (const c of s.cases) {
          const m = this.eval(c.match, f)
          if (switchMatches(v, m)) { this.execBlock(c.body, f); return }
        }
        if (s.otherwise) this.execBlock(s.otherwise, f)
        return
      }
      case 'try': {
        try {
          this.execBlock(s.body, f)
        } catch (e) {
          if (e instanceof BreakSignal || e instanceof ContinueSignal || e instanceof ReturnSignal) throw e
          const re = this.toRunError(e)
          if (s.id) this.setVar(f, s.id, makeException(re.message, re.identifier, re.place))
          this.execBlock(s.handler, f)
        }
        return
      }
      case 'break': throw new BreakSignal()
      case 'continue': throw new ContinueSignal()
      case 'return': throw new ReturnSignal()
      case 'global':
        for (const n of s.names) {
          f.globals.add(n)
          if (!this.globals.has(n)) this.globals.set(n, tensor(0, 0, []))
        }
        return
      case 'persistent': {
        const key = f.unit.name + ':' + f.fnName
        if (!this.persistents.has(key)) this.persistents.set(key, new Map())
        const store = this.persistents.get(key)!
        for (const n of s.names) {
          if (!store.has(n)) store.set(n, tensor(0, 0, []))
          f.globals.add('persistent:' + n)
        }
        return
      }
    }
  }

  private cond(e: Expr, f: Frame): boolean {
    const v = this.eval(e, f)
    if (v.kind === 'tensor' && v.rows * v.cols === 0) return false
    return isTrue(v)
  }

  private execFor(s: Extract<Stmt, { k: 'for' }>, f: Frame) {
    const assign = (v: MValue) => {
      if (s.v.k === 'id') this.setVar(f, s.v.name, v)
      else this.assignTo(s.v, v, f)
    }
    const runBody = (): boolean => {
      try { this.execBlock(s.body, f) } catch (e) {
        if (e instanceof BreakSignal) return false
        if (e instanceof ContinueSignal) return true
        throw e
      }
      return true
    }
    // fast path for ranges: no array is built
    if (s.iter.k === 'range') {
      const a = this.scalarOf(this.eval(s.iter.start, f))
      const step = s.iter.step ? this.scalarOf(this.eval(s.iter.step, f)) : 1
      const b = this.scalarOf(this.eval(s.iter.stop, f))
      const r = ops.range(a, step, b)
      for (let k = 0; k < r.cols; k++) {
        this.tick()
        assign(num(r.re[k]))
        if (!runBody()) break
      }
      return
    }
    const it = this.eval(s.iter, f)
    const [rows, cols] = it.kind === 'tensor' || it.kind === 'cell' || it.kind === 'struct' || it.kind === 'string' ? [it.rows, it.cols] : [1, 1]
    if (rows * cols === 0) {
      // MATLAB leaves the loop variable empty and skips the body
      return
    }
    for (let j = 0; j < cols; j++) {
      this.tick()
      let v: MValue
      if (it.kind === 'tensor') v = rows === 1 ? elementOf(it, j) : indexParen(it, ['colon', num(j + 1)])
      else if (it.kind === 'cell' || it.kind === 'struct' || it.kind === 'string') v = indexParen(it, ['colon', num(j + 1)])
      else v = it
      assign(v)
      if (!runBody()) break
    }
  }

  private scalarOf(v: MValue): number {
    if (v.kind !== 'tensor' || v.re.length === 0) throw new MError(`A range needs numbers, got ${className(v)}.`)
    return v.re[0]
  }

  private execExprStmt(e: Expr, print: boolean, f: Frame) {
    // a bare variable shows under its own name
    if (e.k === 'id' && this.getVar(f, e.name) !== undefined) {
      if (print) this.opts.out(displayAssignment(e.name, this.getVar(f, e.name)!) + '\n')
      return
    }
    const vals = this.evalMulti(e, f, 0)
    if (vals.length === 0) return
    this.setVar(f, 'ans', vals[0])
    if (print) this.opts.out(displayAssignment('ans', vals[0]) + '\n')
  }

  private execAssign(lhs: Array<Expr | null>, rhs: Expr, print: boolean, f: Frame) {
    if (lhs.length === 1) {
      const target = lhs[0]!
      // deletion and growth need the old value; plain assignment just evaluates
      const v = this.evalSingleForAssign(rhs, f)
      this.assignTo(target, v, f)
      if (print) this.showVar(target, f)
      return
    }
    const want = lhs.length
    const vals = this.evalMulti(rhs, f, want)
    const needed = lhs.reduce((n, x, i) => (x ? i + 1 : n), 0)
    if (vals.length < needed) {
      throw new MError(`Too many outputs requested: the right side gives ${vals.length} value${vals.length === 1 ? '' : 's'}, but ${needed} names are on the left.`)
    }
    lhs.forEach((t, i) => { if (t) this.assignTo(t, vals[i], f) })
    if (print) lhs.forEach(t => { if (t) this.showVar(t, f) })
  }

  private evalSingleForAssign(rhs: Expr, f: Frame): MValue {
    const vals = this.evalMulti(rhs, f, 1)
    if (vals.length === 0) {
      const what = rhs.k === 'index' && rhs.e.k === 'id' ? `'${rhs.e.name}'` : 'The right side'
      throw new MError(`${what} does not return a value, so there is nothing to assign.`)
    }
    return vals[0]
  }

  private showVar(target: Expr, f: Frame) {
    let base = target
    while (base.k === 'index' || base.k === 'field') base = base.e
    if (base.k === 'id') this.opts.out(displayAssignment(base.name, this.getVar(f, base.name)!) + '\n')
  }

  private execCommand(name: string, args: string[], print: boolean, f: Frame) {
    // a variable used like `x 1` is not a command; MATLAB reports it as an error
    if (this.getVar(f, name) !== undefined) {
      throw new MError(`'${name}' is a variable, so '${name} ${args.join(' ')}' is not valid. Did you mean ${name}(${args.join(', ')}) or ${name} = ${args.join(' ')}?`)
    }
    const vals = this.callFunction(name, args.map(a => str(a)), 0, f)
    if (vals.length && print && name !== 'syms') {
      this.setVar(f, 'ans', vals[0])
      this.opts.out(displayAssignment('ans', vals[0]) + '\n')
    }
  }

  // ── variables ────────────────────────────────────────────────────────────

  getVar(f: Frame, name: string): MValue | undefined {
    if (f.globals.size) {
      if (f.globals.has(name)) return this.globals.get(name)
      if (f.globals.has('persistent:' + name)) return this.persistents.get(f.unit.name + ':' + f.fnName)!.get(name)
    }
    return f.vars.get(name)
  }

  setVar(f: Frame, name: string, v: MValue) {
    if (f.globals.size) {
      if (f.globals.has(name)) { this.globals.set(name, v); return }
      if (f.globals.has('persistent:' + name)) { this.persistents.get(f.unit.name + ':' + f.fnName)!.set(name, v); return }
    }
    f.vars.set(name, v)
  }

  // ── assignment into parts ───────────────────────────────────────────────

  private assignTo(target: Expr, v: MValue, f: Frame) {
    const chain: Array<{ type: 'paren' | 'brace'; args: Expr[] } | { type: 'field'; name: string | null; dyn: Expr | null }> = []
    let base = target
    while (base.k === 'index' || base.k === 'field') {
      if (base.k === 'index') chain.unshift({ type: base.brace ? 'brace' : 'paren', args: base.args })
      else chain.unshift({ type: 'field', name: base.name, dyn: base.dyn })
      base = base.e
    }
    if (base.k !== 'id') throw new MError('Cannot assign to this expression.')
    const name = base.name
    if (chain.length === 0) { this.setVar(f, name, v); return }
    const cur = this.getVar(f, name)
    const updated = this.assignChain(cur, chain, v, f, name)
    this.setVar(f, name, updated)
  }

  private assignChain(cur: MValue | undefined, chain: any[], rhs: MValue, f: Frame, name: string): MValue {
    if (chain.length === 0) return rhs
    const [op, ...rest] = chain
    if (op.type === 'field') {
      const field = op.name ?? toStr(this.eval(op.dyn, f), 'a dynamic field name')
      let sub: MValue | undefined
      if (cur && cur.kind === 'struct' && cur.data.length === 1 && cur.keys.includes(field)) sub = cur.data[0][field]
      else if (cur && cur.kind === 'object') sub = cur.props[field]
      const newSub = rest.length ? this.assignChain(sub, rest, rhs, f, `${name}.${field}`) : rhs
      return setField(cur, field, newSub, name)
    }
    const args = this.evalArgs(op.args, f, cur)
    if (op.type === 'paren') {
      if (rest.length === 0) return assignParen(cur, args, rhs, name)
      // s(2).field = v  /  s(3).a.b = v
      let sub: MValue | undefined
      try { sub = cur ? indexParen(cur, args, name) : undefined } catch { sub = undefined }
      if (sub && cur && cur.kind === 'struct' && sub.kind === 'struct' && sub.data.length === 0) sub = undefined
      if (!sub && cur && cur.kind === 'struct') {
        sub = { kind: 'struct', rows: 1, cols: 1, keys: [...cur.keys], data: [Object.fromEntries(cur.keys.map(k => [k, tensor(0, 0, [])]))] }
      }
      const newSub = this.assignChain(sub, rest, rhs, f, name)
      return assignParen(cur && cur.kind === 'tensor' && cur.rows * cur.cols === 0 ? undefined : cur, args, newSub, name)
    }
    // brace
    if (rest.length === 0) return assignBrace(cur, args, rhs, name)
    let sub: MValue | undefined
    try { sub = cur && cur.kind === 'cell' ? indexBrace(cur, args, name)[0] : undefined } catch { sub = undefined }
    const newSub = this.assignChain(sub, rest, rhs, f, name)
    return assignBrace(cur, args, newSub, name)
  }

  // ── expressions ──────────────────────────────────────────────────────────

  eval(e: Expr, f: Frame): MValue {
    switch (e.k) {
      case 'num': return e.imag ? { kind: 'tensor', cls: 'double', rows: 1, cols: 1, re: [0], im: [e.v] } : num(e.v)
      case 'str': return str(e.v)
      case 'dstr': return { kind: 'string', rows: 1, cols: 1, data: [e.v] }
      case 'bin': return this.binary(e, f)
      case 'un': {
        const v = this.eval(e.e, f)
        if (v.kind === 'opaque' && v.cls === 'sym') return this.symOp(e.op === '-' ? 'neg' : e.op, [v])
        return e.op === '-' ? ops.uminus(v) : e.op === '+' ? ops.uplus(v) : ops.not(v)
      }
      case 'post': {
        const v = this.eval(e.e, f)
        if (v.kind === 'opaque' && v.cls === 'sym') return v
        return ops.transpose(v, e.op === "'")
      }
      case 'matrix': return this.matrixLit(e.rows, f)
      case 'cell': {
        const rows = e.rows.map(r => r.flatMap(x => {
          // inside { }, a cs-list (c{:}) spreads; each value becomes one cell element, except nested cells concatenate
          const vals = this.evalMulti(x, f, 1)
          return vals.map(v => ({ kind: 'cell', rows: 1, cols: 1, data: [v] }) as MValue)
        }))
        if (rows.length === 0) return { kind: 'cell', rows: 0, cols: 0, data: [] }
        return ops.vertcat(rows.map(r => r.length ? ops.horzcat(r) : { kind: 'cell', rows: 0, cols: 0, data: [] }))
      }
      case 'range': {
        const a = this.eval(e.start, f), b = this.eval(e.stop, f)
        const step = e.step ? this.scalarOf(this.eval(e.step, f)) : 1
        if ((a.kind === 'tensor' && a.re.length === 0) || (b.kind === 'tensor' && b.re.length === 0)) return tensor(1, 0, [])
        const r = ops.range(this.scalarOf(a), step, this.scalarOf(b))
        return isChar(a) && isChar(b) ? { ...r, cls: 'char' } : r
      }
      case 'anon': return this.makeAnon(e, f)
      case 'fnref': return this.makeFnRef(e.name, f)
      case 'colon': return str(':')
      case 'end': {
        const top = this.endStack[this.endStack.length - 1]
        if (!top) throw new MError("'end' can only be used inside an index, like x(end).")
        return num(endValue(top.v, top.pos, top.count))
      }
      default: {
        const vals = this.evalMulti(e, f, 1)
        if (vals.length === 0) {
          const what = e.k === 'index' && e.e.k === 'id' ? `'${e.e.name}'` : e.k === 'id' ? `'${e.name}'` : 'This expression'
          throw new MError(`${what} does not return a value here.`)
        }
        return vals[0]
      }
    }
  }

  private binary(e: Extract<Expr, { k: 'bin' }>, f: Frame): MValue {
    if (e.op === '&&' || e.op === '||') {
      const l = this.eval(e.l, f)
      const lt = shortCircuitTruth(l, e.op)
      if (e.op === '&&' && !lt) return { kind: 'tensor', cls: 'logical', rows: 1, cols: 1, re: [0] }
      if (e.op === '||' && lt) return { kind: 'tensor', cls: 'logical', rows: 1, cols: 1, re: [1] }
      const r = this.eval(e.r, f)
      return { kind: 'tensor', cls: 'logical', rows: 1, cols: 1, re: [shortCircuitTruth(r, e.op) ? 1 : 0] }
    }
    const l = this.eval(e.l, f), r = this.eval(e.r, f)
    if ((l.kind === 'opaque' && l.cls === 'sym') || (r.kind === 'opaque' && r.cls === 'sym')) return this.symOp(e.op, [l, r])
    switch (e.op) {
      case '+': return ops.plus(l, r)
      case '-': return ops.minus(l, r)
      case '*': return ops.mtimes(l, r)
      case '.*': return ops.times(l, r)
      case '/': return ops.mrdivide(l, r)
      case './': return ops.rdivide(l, r)
      case '\\': return ops.mldivide(l, r)
      case '.\\': return ops.ldivide(l, r)
      case '^': return ops.mpower(l, r)
      case '.^': return ops.power(l, r)
      case '&': case '|': return ops.logical(e.op, l, r)
      default: return ops.compare(e.op, l, r)
    }
  }

  /** Symbolic arithmetic is handled by the 'symop' builtin (mathjs expressions). */
  private symOp(op: string, args: MValue[]): MValue {
    const b = this.opts.builtins.get('__symop')
    if (!b) throw new MError('Symbolic math is not available.')
    return b([str(op), ...args], 1, this)[0]
  }

  private matrixLit(rows: Expr[][], f: Frame): MValue {
    if (rows.length === 0) return tensor(0, 0, [])
    const rowVals = rows.map(r => {
      const items = r.flatMap(x => this.evalMulti(x, f, 1))
      if (items.some(v => v.kind === 'opaque' && v.cls === 'sym')) return this.symOp('[]', items)
      return ops.horzcat(items)
    })
    if (rowVals.some(v => v.kind === 'opaque' && v.cls === 'sym')) return this.symOp('[;]', rowVals)
    return ops.vertcat(rowVals)
  }

  /** Evaluate an expression that may produce several values (calls, c{:}, s.field of a struct array). */
  evalMulti(e: Expr, f: Frame, nargout: number): MValue[] {
    if (e.k === 'id') {
      const v = this.getVar(f, e.name)
      if (v !== undefined) return [v]
      return this.callFunction(e.name, [], nargout, f)
    }
    if (e.k === 'index' || e.k === 'field') return this.evalChain(e, f, nargout)
    return [this.eval(e, f)]
  }

  private evalChain(e: Expr, f: Frame, nargout: number): MValue[] {
    // flatten into base + operations
    const chain: Expr[] = []
    let base: Expr = e
    while (base.k === 'index' || base.k === 'field') { chain.unshift(base); base = base.e }
    let vals: MValue[]
    let i = 0
    let baseName: string | undefined
    if (base.k === 'id') {
      baseName = base.name
      const v = this.getVar(f, base.name)
      if (v !== undefined) vals = [v]
      else {
        // qualified names: containers.Map(...), pkg.fn(...), Class.method(...)
        let qname = base.name
        let j = 0
        while (j < chain.length && chain[j].k === 'field' && (chain[j] as any).name && !this.hasFunction(qname, f) && this.hasFunction(qname + '.' + (chain[j] as any).name, f)) {
          qname += '.' + (chain[j] as any).name
          j++
        }
        const callOp = chain[j]
        const isLast = (k: number) => k === chain.length - 1
        if (callOp && callOp.k === 'index' && !callOp.brace) {
          const args = this.evalCallArgs(callOp.args, f)
          vals = this.callFunction(qname, args, isLast(j) ? nargout : 1, f)
          i = j + 1
        } else {
          vals = this.callFunction(qname, [], chain.length === j ? nargout : 1, f)
          i = j
        }
      }
    } else {
      vals = [this.eval(base, f)]
    }
    for (; i < chain.length; i++) {
      const op = chain[i] as any
      const isLast = i === chain.length - 1
      if (vals.length !== 1) {
        if (vals.length === 0) throw new MError('Cannot index into nothing: the expression before the index produced no value.')
        throw new MError('Cannot index into a list of several values (for example s.field of a struct array). Put them in [ ] or { } first.')
      }
      const cur = vals[0]
      if (op.k === 'field') {
        const field = op.name ?? toStr(this.eval(op.dyn!, f), 'a dynamic field name')
        // obj.method(args)
        if (cur.kind === 'object') {
          const cls = this.classes.get(cur.className)
          const m = cls?.def.methods.find(mm => mm.name === field)
          if (m) {
            const next = chain[i + 1]
            let args: MValue[] = []
            if (next && next.k === 'index' && !next.brace) { args = this.evalCallArgs(next.args, f); i++ }
            vals = this.callUser(m, [cur, ...args], i === chain.length - 1 ? nargout : 1, cls!.unit)
            continue
          }
        }
        if (cur.kind === 'map') {
          const b = this.opts.builtins.get('__mapmethod')
          if (b && ['keys', 'values', 'isKey', 'remove', 'length'].includes(field)) {
            const next = chain[i + 1]
            let args: MValue[] = []
            if (next && next.k === 'index' && !next.brace) { args = this.evalCallArgs(next.args, f); i++ }
            vals = b([str(field), cur, ...args], 1, this)
            continue
          }
        }
        vals = getField(cur, field, baseName)
        continue
      }
      // index
      if (cur.kind === 'opaque' && cur.cls === 'sym' && (cur.v as any)?.items && !op.brace) {
        const args = this.evalCallArgs(op.args, f)
        vals = this.opts.builtins.get('__symindex')!([cur, ...args], 1, this)
        continue
      }
      if (cur.kind === 'fn' && !op.brace) {
        const args = this.evalCallArgs(op.args, f)
        vals = this.callHandle(cur, args, isLast ? nargout : 1)
        continue
      }
      const args = this.evalArgs(op.args, f, cur)
      vals = op.brace ? indexBrace(cur, args, baseName) : [indexParen(cur, args, baseName)]
    }
    return vals
  }

  /** Index arguments, with `end` bound to the value being indexed. */
  private evalArgs(args: Expr[], f: Frame, target: MValue | undefined): IndexArg[] {
    const out: IndexArg[] = []
    args.forEach((a, pos) => {
      if (a.k === 'colon') { out.push('colon'); return }
      this.endStack.push({ v: target, pos, count: args.length })
      try {
        const vals = this.evalMulti(a, f, 1)
        for (const v of vals) out.push(v)
      } finally { this.endStack.pop() }
    })
    return out
  }

  /** Function call arguments; c{:} and s.field spread into several arguments. */
  private evalCallArgs(args: Expr[], f: Frame): MValue[] {
    const out: MValue[] = []
    for (const a of args) {
      if (a.k === 'colon') { out.push(str(':')); continue }
      out.push(...this.evalMulti(a, f, 1))
    }
    return out
  }

  // ── functions ────────────────────────────────────────────────────────────

  callFunction(name: string, args: MValue[], nargout: number, f: Frame | null): MValue[] {
    // local functions of the current file
    const local = f?.unit.fns.get(name)
    if (local) return this.callUser(local, args, nargout, f!.unit)
    const shared = this.sharedFns.get(name)
    if (shared) return this.callUser(shared.def, args, nargout, shared.unit)
    // method of an object argument: twice(obj)
    const method = this.methodFor(name, args)
    if (method) return this.callUser(method, args, nargout, method.unit)
    // class constructor
    if (this.classes.has(name)) return this.construct(name, args, nargout)
    // a function file in the project
    const unit = this.loadUnit(name)
    if (unit) {
      if (unit.program.classdef) return this.construct(name, args, nargout)
      const main = unit.program.functions[0]
      if (main && main.name === name) return this.callUser(main, args, nargout, unit)
      if (main) return this.callUser(main, args, nargout, unit)
      // a script file: run it in the caller's workspace
      if (f) { this.execBlock(unit.program.body, Object.assign(f, {})); return [] }
    }
    const b = this.opts.builtins.get(name) ?? this.opts.fallback?.(name)
    if (b) return b(args, nargout, this)
    throw new MError(this.undefinedMessage(name, f), 'MATLAB:UndefinedFunction')
  }

  private undefinedMessage(name: string, f: Frame | null): string {
    const known = [...(f ? f.vars.keys() : []), ...(f ? f.unit.fns.keys() : []), ...this.opts.builtins.keys()]
    const close = known.filter(k => !k.startsWith('__') && editDistance(k.toLowerCase(), name.toLowerCase()) <= (name.length > 5 ? 2 : 1)).slice(0, 3)
    let msg = `'${name}' is not defined. It is not a variable, and no function or file has that name.`
    if (close.length) msg += ` Did you mean ${close.map(c => `'${c}'`).join(' or ')}?`
    else if (f && !f.fnName) msg += ' If it is a function in another file, add that file to the project.'
    return msg
  }

  callUser(def: FunctionDef, args: MValue[], nargout: number, unit: FileUnit): MValue[] {
    if (++this.depth > MAX_DEPTH) {
      this.depth = 0
      throw new MError(`Too many nested calls (more than ${MAX_DEPTH}) in '${def.name}'. A function probably calls itself without a stopping condition.`, 'MATLAB:recursionLimit')
    }
    const savedFrame = this.frame
    const savedPlace = this.current
    try {
      const f = new Frame(unit, def.name, args.length, nargout)
      const hasVarargin = def.params[def.params.length - 1] === 'varargin'
      const fixed = hasVarargin ? def.params.slice(0, -1) : def.params
      if (args.length > fixed.length && !hasVarargin) {
        throw new MError(`Too many inputs: ${def.name} takes ${fixed.length} input${fixed.length === 1 ? '' : 's'} (${fixed.join(', ') || 'none'}), but was given ${args.length}.`, 'MATLAB:TooManyInputs')
      }
      fixed.forEach((p, k) => { if (k < args.length && p !== '~') f.vars.set(p, args[k]) })
      if (hasVarargin) f.vars.set('varargin', cellRow(args.slice(fixed.length)))
      f.vars.set('nargin', num(args.length))
      f.vars.set('nargout', num(nargout))
      const hasVarargout = def.outs[def.outs.length - 1] === 'varargout'
      const fixedOuts = hasVarargout ? def.outs.slice(0, -1) : def.outs
      if (nargout > fixedOuts.length && !hasVarargout) {
        throw new MError(`Too many outputs: ${def.name} returns ${fixedOuts.length} value${fixedOuts.length === 1 ? '' : 's'}${fixedOuts.length ? ` (${fixedOuts.join(', ')})` : ''}, but ${nargout} were requested.`, 'MATLAB:TooManyOutputs')
      }
      try {
        this.execBlock(def.body, f)
      } catch (e) {
        if (!(e instanceof ReturnSignal)) {
          if (e instanceof BreakSignal || e instanceof ContinueSignal) { /* break outside a loop ends the function */ }
          else throw e
        }
      }
      const outs: MValue[] = []
      const want = Math.max(1, nargout)
      for (let k = 0; k < fixedOuts.length && k < want; k++) {
        const v = f.vars.get(fixedOuts[k])
        if (v === undefined) {
          if (k === 0 && nargout === 0) return []
          throw new MError(`The output '${fixedOuts[k]}' of ${def.name} was never given a value. Assign it before the function ends (check every if/else branch).`, 'MATLAB:unassignedOutputs')
        }
        outs.push(v)
      }
      if (hasVarargout && want > fixedOuts.length) {
        const vo = f.vars.get('varargout')
        if (vo && vo.kind === 'cell') outs.push(...vo.data.slice(0, want - fixedOuts.length))
      }
      return outs
    } finally {
      this.depth--
      this.frame = savedFrame
      this.current = savedPlace
    }
  }

  private makeAnon(e: Extract<Expr, { k: 'anon' }>, f: Frame): FnHandle {
    const captured = new Map<string, MValue>()
    const params = new Set(e.params)
    walkIds(e.body, name => {
      if (params.has(name) || captured.has(name)) return
      const v = this.getVar(f, name)
      if (v !== undefined) captured.set(name, v)
    })
    const unit = f.unit
    return {
      kind: 'fn', params: e.params, body: e.body, captured, text: e.text,
      native: (args, nargout) => {
        const frame = new Frame(unit, f.fnName ? f.fnName + '/@' : '@', args.length, nargout)
        captured.forEach((v, k) => frame.vars.set(k, v))
        e.params.forEach((p, k) => { if (k < args.length) frame.vars.set(p, args[k]) })
        if (args.length > e.params.length && e.params[e.params.length - 1] !== 'varargin') {
          throw new MError(`Too many inputs to ${e.text}: it takes ${e.params.length}.`)
        }
        if (e.params[e.params.length - 1] === 'varargin') frame.vars.set('varargin', cellRow(args.slice(e.params.length - 1)))
        const saved = this.frame
        this.frame = frame
        try { return this.evalMulti(e.body, frame, nargout) } finally { this.frame = saved }
      },
    }
  }

  private makeFnRef(name: string, f: Frame): FnHandle {
    const unit = f.unit
    return {
      kind: 'fn', name, text: '@' + name,
      native: (args, nargout) => {
        const frame = new Frame(unit, f.fnName)
        return this.callFunction(name, args, nargout, frame)
      },
    }
  }

  callHandle(h: MValue, args: MValue[], nargout: number): MValue[] {
    if (h.kind !== 'fn') {
      if (h.kind === 'tensor' && isChar(h)) return this.callFunction(toStr(h), args, nargout, null)
      throw new MError(`Expected a function handle like @sin or @(x) x.^2, got ${className(h)}.`)
    }
    if (h.native) return h.native(args, nargout)
    return this.callFunction(h.name!, args, nargout, null)
  }

  /** Call a handle and return exactly one value (for builtins like arrayfun, ode45). */
  call1(h: MValue, args: MValue[]): MValue {
    const r = this.callHandle(h, args, 1)
    if (!r.length) throw new MError('The function did not return a value.')
    return r[0]
  }

  // ── classdef ─────────────────────────────────────────────────────────────

  private construct(name: string, args: MValue[], nargout: number): MValue[] {
    const cls = this.classes.get(name) ?? (this.loadUnit(name), this.classes.get(name))
    if (!cls) throw new MError(`Class ${name} is not defined.`)
    const props: Record<string, MValue> = {}
    const initFrame = new Frame(cls.unit, name)
    for (const p of cls.def.props) props[p.name] = p.init ? this.eval(p.init, initFrame) : tensor(0, 0, [])
    let obj: MValue = { kind: 'object', className: name, props }
    const ctor = cls.def.methods.find(m => m.name === name)
    if (ctor) {
      // constructor: first output is the object; seed it before running
      const f = new Frame(cls.unit, name, args.length, 1)
      const outName = ctor.outs[0] ?? 'obj'
      f.vars.set(outName, obj)
      ctor.params.forEach((p, k) => { if (k < args.length) f.vars.set(p, args[k]) })
      f.vars.set('nargin', num(args.length))
      try { this.execBlock(ctor.body, f) } catch (e) { if (!(e instanceof ReturnSignal)) throw e }
      obj = f.vars.get(outName) ?? obj
    }
    return [obj]
  }

  /** Method called with function syntax: twice(obj). */
  methodFor(name: string, args: MValue[]): FunctionDef & { unit: FileUnit } | null {
    const obj = args.find(a => a.kind === 'object') as any
    if (!obj) return null
    const cls = this.classes.get(obj.className)
    const m = cls?.def.methods.find(mm => mm.name === name)
    return m ? Object.assign(m, { unit: cls!.unit }) : null
  }
}

// ── helpers ─────────────────────────────────────────────────────────────────

function endValue(v: MValue | undefined, pos: number, count: number): number {
  if (!v) return 0
  const n = numel(v)
  if (count === 1) return n
  const [r, c] = v.kind === 'tensor' || v.kind === 'cell' || v.kind === 'struct' || v.kind === 'string' ? [v.rows, v.cols] : [1, 1]
  if (pos === 0) return r
  if (pos === 1) return count === 2 ? c : c
  return 1
}

function shortCircuitTruth(v: MValue, op: string): boolean {
  if (v.kind !== 'tensor') throw new MError(`Operands of '${op}' must be logical values, got ${className(v)}.`)
  if (v.re.length !== 1) {
    if (v.re.length === 0) return false
    throw new MError(`Operands of '${op}' must be single true/false values, but one has ${v.re.length} elements. Use all(...) or any(...), or '&' / '|' for element-by-element logic.`)
  }
  return isTrue(v)
}

function switchMatches(v: MValue, m: MValue): boolean {
  if (m.kind === 'cell') return m.data.some(x => switchMatches(v, x))
  const vText = v.kind === 'string' || isChar(v)
  const mText = m.kind === 'string' || isChar(m)
  if (vText || mText) {
    if (!(vText && mText)) return false
    return toStr(v) === toStr(m)
  }
  if (v.kind === 'tensor' && m.kind === 'tensor') {
    if (m.re.length !== 1 || v.re.length !== 1) return v.re.length === m.re.length && v.re.every((x, k) => x === m.re[k])
    return v.re[0] === m.re[0]
  }
  return false
}

function walkIds(e: Expr | any, visit: (name: string) => void) {
  if (!e || typeof e !== 'object') return
  if (e.k === 'id') { visit(e.name); return }
  if (e.k === 'anon') {
    const inner = new Set<string>(e.params)
    walkIds(e.body, n => { if (!inner.has(n)) visit(n) })
    return
  }
  for (const key of Object.keys(e)) {
    const val = e[key]
    if (Array.isArray(val)) val.forEach(x => Array.isArray(x) ? x.forEach(y => walkIds(y, visit)) : walkIds(x, visit))
    else if (val && typeof val === 'object') walkIds(val, visit)
  }
}

export function makeException(message: string, identifier: string, place: ErrorPlace | null): Struct {
  const stack: Struct = {
    kind: 'struct', rows: 1, cols: 1, keys: ['file', 'name', 'line'],
    data: [{ file: str(place?.file ?? ''), name: str(place?.fn ?? ''), line: num(place?.line ?? 0) }],
  }
  return struct1({ message: str(message), identifier: str(identifier), stack })
}

export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  }
  return dp[a.length][b.length]
}
