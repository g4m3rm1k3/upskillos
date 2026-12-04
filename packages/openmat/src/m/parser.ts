// MATLAB parser: tokens to a syntax tree.
import { tokenize, Token, LexError } from './lexer.js'

// ── syntax tree ─────────────────────────────────────────────────────────────

export type Expr =
  | { k: 'num'; v: number; imag: boolean }
  | { k: 'str'; v: string }
  | { k: 'dstr'; v: string }
  | { k: 'id'; name: string }
  | { k: 'colon' }
  | { k: 'end' }
  | { k: 'bin'; op: string; l: Expr; r: Expr }
  | { k: 'un'; op: string; e: Expr }
  | { k: 'post'; op: string; e: Expr }
  | { k: 'index'; e: Expr; brace: boolean; args: Expr[] }
  | { k: 'field'; e: Expr; name: string | null; dyn: Expr | null }
  | { k: 'matrix'; rows: Expr[][] }
  | { k: 'cell'; rows: Expr[][] }
  | { k: 'range'; start: Expr; step: Expr | null; stop: Expr }
  | { k: 'anon'; params: string[]; body: Expr; text: string }
  | { k: 'fnref'; name: string }

export type Stmt = { line: number } & (
  | { k: 'expr'; e: Expr; print: boolean }
  | { k: 'assign'; lhs: Array<Expr | null>; rhs: Expr; print: boolean }
  | { k: 'if'; branches: Array<{ cond: Expr; body: Stmt[] }>; orelse: Stmt[] | null }
  | { k: 'for'; v: Expr; iter: Expr; body: Stmt[] }
  | { k: 'while'; cond: Expr; body: Stmt[] }
  | { k: 'switch'; e: Expr; cases: Array<{ match: Expr; body: Stmt[] }>; otherwise: Stmt[] | null }
  | { k: 'try'; body: Stmt[]; id: string | null; handler: Stmt[] }
  | { k: 'break' } | { k: 'continue' } | { k: 'return' }
  | { k: 'global'; names: string[] } | { k: 'persistent'; names: string[] }
  | { k: 'cmd'; name: string; args: string[]; print: boolean }
)

export interface FunctionDef {
  name: string
  params: string[]
  outs: string[]
  body: Stmt[]
  line: number
  /** functions written inside this one (nested functions are treated as local functions) */
}

export interface ClassDef {
  name: string
  superclass: string | null
  props: Array<{ name: string; init: Expr | null }>
  methods: FunctionDef[]
}

export interface Program {
  body: Stmt[]
  functions: FunctionDef[]
  classdef: ClassDef | null
}

export class ParseError extends Error {
  line: number
  constructor(message: string, line: number) { super(message); this.line = line }
}

// ── parser ──────────────────────────────────────────────────────────────────

export function parse(src: string): Program {
  let toks: Token[]
  try { toks = tokenize(src) } catch (e) {
    if (e instanceof LexError) throw new ParseError(e.message, e.line)
    throw e
  }
  return new Parser(toks, src).program()
}

const BLOCK_END = new Set(['end', 'endif', 'endfor', 'endwhile', 'endfunction', 'endswitch', 'end_try_catch'])

class Parser {
  private p = 0
  /** true while directly inside [ ] or { } (whitespace separates elements) */
  private matrix: boolean[] = [false]
  /** depth of index/argument brackets: `end` means "last index" inside them */
  private indexDepth = 0

  constructor(private toks: Token[], private src: string) {}

  private cur(): Token { return this.toks[this.p] }
  private peek(n = 1) { return this.toks[this.p + n] }
  private next() { return this.toks[this.p++] }
  private isOp(v: string, t = this.cur()) { return t.t === 'op' && t.v === v }
  private isKw(v: string, t = this.cur()) { return t.t === 'kw' && t.v === v }
  private fail(msg: string, t = this.cur()): never { throw new ParseError(msg, t.line) }
  private expectOp(v: string, what: string) {
    if (!this.isOp(v)) this.fail(`Expected '${v}' ${what}, found ${describe(this.cur())}.`)
    return this.next()
  }
  private get inMatrix() { return this.matrix[this.matrix.length - 1] }

  program(): Program {
    const functions: FunctionDef[] = []
    let classdef: ClassDef | null = null
    const body: Stmt[] = []
    this.skipNewlines()
    if (this.isKw('classdef')) classdef = this.classdef()
    while (this.cur().t !== 'eof') {
      if (this.isKw('function')) { functions.push(...this.functionDef()); this.skipNewlines(); continue }
      const before = this.p
      const stmts = this.block(new Set(['function']))
      body.push(...stmts)
      if (this.cur().t !== 'eof' && !this.isKw('function')) {
        if (this.p === before) this.fail(`Unexpected ${describe(this.cur())}.`)
        if (this.cur().t === 'kw' && BLOCK_END.has(this.cur().v)) this.fail(`This 'end' has no matching if, for, while, switch, try or function above it.`)
        this.fail(`Unexpected ${describe(this.cur())}.`)
      }
    }
    return { body, functions, classdef }
  }

  private skipNewlines() {
    while (this.cur().t === 'nl' || this.isOp(';') || this.isOp(',')) this.next()
  }

  /** Statements until one of the stop keywords (not consumed) or eof. */
  private block(stop: Set<string>): Stmt[] {
    const out: Stmt[] = []
    while (true) {
      this.skipNewlines()
      const t = this.cur()
      if (t.t === 'eof') return out
      if (t.t === 'kw' && (stop.has(t.v) || BLOCK_END.has(t.v))) return out
      out.push(this.statement())
    }
  }

  private endBlock(what: string, startLine: number) {
    if (this.cur().t === 'kw' && BLOCK_END.has(this.cur().v)) { this.next(); return }
    throw new ParseError(`This '${what}' (line ${startLine}) has no matching 'end'.`, startLine)
  }

  /** `;` suppresses display; `,` or newline shows it. */
  private terminator(): boolean {
    if (this.isOp(';')) { this.next(); return false }
    if (this.isOp(',')) { this.next(); return true }
    if (this.cur().t === 'nl' || this.cur().t === 'eof') return true
    if (this.cur().t === 'kw' && (BLOCK_END.has(this.cur().v) || ['else', 'elseif', 'case', 'otherwise', 'catch'].includes(this.cur().v))) return true
    this.fail(`Unexpected ${describe(this.cur())} after a complete statement. Did you miss an operator or a ';'?`)
  }

  private statement(): Stmt {
    const t = this.cur()
    const line = t.line
    if (t.t === 'cmd') {
      this.next()
      return { k: 'cmd', name: t.v, args: t.args ?? [], print: this.terminator(), line }
    }
    if (t.t === 'kw') {
      switch (t.v) {
        case 'if': return this.ifStmt()
        case 'for': case 'parfor': return this.forStmt()
        case 'while': return this.whileStmt()
        case 'switch': return this.switchStmt()
        case 'try': return this.tryStmt()
        case 'break': case 'continue': case 'return': this.next(); this.terminator(); return { k: t.v, line } as Stmt
        case 'global': case 'persistent': {
          this.next()
          const names: string[] = []
          while (this.cur().t === 'id') names.push(this.next().v)
          this.terminator()
          return { k: t.v, names, line } as Stmt
        }
        case 'function': this.fail(`A function definition cannot be inside a block here. Put functions at the end of the script.`)
        default: this.fail(`Unexpected '${t.v}'.`)
      }
    }
    // [a, b] = ...
    if (this.isOp('[') && this.isMultiAssign()) {
      this.next()
      const lhs: Array<Expr | null> = []
      this.matrix.push(true)
      while (!this.isOp(']')) {
        if (this.isOp(',')) { this.next(); continue }
        if (this.isOp('~')) { this.next(); lhs.push(null); continue }
        lhs.push(this.lvalue())
      }
      this.matrix.pop()
      this.next()
      this.expectOp('=', 'after [outputs]')
      const rhs = this.expr()
      return { k: 'assign', lhs, rhs, print: this.terminator(), line }
    }
    const e = this.expr()
    if (this.isOp('=')) {
      this.next()
      if (!isLvalue(e)) this.fail(`The left side of '=' must be a variable name, like x or s.field or v(3).`)
      const rhs = this.expr()
      return { k: 'assign', lhs: [e], rhs, print: this.terminator(), line }
    }
    return { k: 'expr', e, print: this.terminator(), line }
  }

  private isMultiAssign(): boolean {
    let depth = 0
    for (let j = this.p; j < this.toks.length; j++) {
      const t = this.toks[j]
      if (t.t === 'nl' || t.t === 'eof') return false
      if (t.t === 'op' && (t.v === '[' || t.v === '(' || t.v === '{')) depth++
      if (t.t === 'op' && (t.v === ']' || t.v === ')' || t.v === '}')) {
        depth--
        if (depth === 0) { const n = this.toks[j + 1]; return n.t === 'op' && n.v === '=' }
      }
    }
    return false
  }

  private lvalue(): Expr {
    if (this.cur().t !== 'id') this.fail(`Expected a variable name, found ${describe(this.cur())}.`)
    this.matrix.push(false)
    const e = this.postfix({ k: 'id', name: this.next().v }, true)
    this.matrix.pop()
    return e
  }

  private ifStmt(): Stmt {
    const line = this.next().line
    const branches = [{ cond: this.expr(), body: this.block(new Set(['elseif', 'else'])) }]
    let orelse: Stmt[] | null = null
    while (true) {
      if (this.isKw('elseif')) { this.next(); branches.push({ cond: this.expr(), body: this.block(new Set(['elseif', 'else'])) }); continue }
      if (this.isKw('else')) {
        this.next()
        // Octave-style `else if` on one line is a nested if
        orelse = this.block(new Set())
      }
      break
    }
    this.endBlock('if', line)
    return { k: 'if', branches, orelse, line }
  }

  private forStmt(): Stmt {
    const line = this.next().line
    const paren = this.isOp('(') && this.forHasParen()
    if (paren) this.next()
    if (this.cur().t !== 'id') this.fail(`Expected a loop variable after 'for'.`)
    const v = this.lvalue()
    this.expectOp('=', "after the loop variable (for k = 1:10)")
    const iter = this.expr()
    if (paren) this.expectOp(')', 'to close the for loop header')
    const body = this.block(new Set())
    this.endBlock('for', line)
    return { k: 'for', v, iter, body, line }
  }

  private forHasParen(): boolean {
    // `for (k = 1:n)` vs `for k = (1:n)`: the parenthesis wraps the whole header
    const n = this.peek()
    const n2 = this.peek(2)
    return n.t === 'id' && n2.t === 'op' && n2.v === '='
  }

  private whileStmt(): Stmt {
    const line = this.next().line
    const cond = this.expr()
    const body = this.block(new Set())
    this.endBlock('while', line)
    return { k: 'while', cond, body, line }
  }

  private switchStmt(): Stmt {
    const line = this.next().line
    const e = this.expr()
    this.skipNewlines()
    const cases: Array<{ match: Expr; body: Stmt[] }> = []
    let otherwise: Stmt[] | null = null
    while (true) {
      this.skipNewlines()
      if (this.isKw('case')) { this.next(); const match = this.expr(); cases.push({ match, body: this.block(new Set(['case', 'otherwise'])) }); continue }
      if (this.isKw('otherwise')) { this.next(); otherwise = this.block(new Set(['case', 'otherwise'])); continue }
      break
    }
    this.endBlock('switch', line)
    return { k: 'switch', e, cases, otherwise, line }
  }

  private tryStmt(): Stmt {
    const line = this.next().line
    const body = this.block(new Set(['catch']))
    let id: string | null = null
    let handler: Stmt[] = []
    if (this.isKw('catch')) {
      const c = this.next()
      if (this.cur().t === 'id' && this.cur().line === c.line) id = this.next().v
      handler = this.block(new Set())
    }
    this.endBlock('try', line)
    return { k: 'try', body, id, handler, line }
  }

  /** function [a, b] = name(x, y) ... end   (end optional) */
  functionDef(): FunctionDef[] {
    const line = this.next().line
    let outs: string[] = []
    let name: string
    if (this.isOp('[')) {
      this.next()
      while (!this.isOp(']')) {
        if (this.isOp(',')) { this.next(); continue }
        if (this.cur().t !== 'id') this.fail('Expected an output name in the function header.')
        outs.push(this.next().v)
      }
      this.next()
      this.expectOp('=', 'after the function outputs')
      name = this.fnName()
    } else {
      const first = this.fnName()
      if (this.isOp('=')) { this.next(); outs = [first]; name = this.fnName() } else name = first
    }
    const params: string[] = []
    if (this.isOp('(')) {
      this.next()
      while (!this.isOp(')')) {
        if (this.isOp(',')) { this.next(); continue }
        if (this.isOp('~')) { this.next(); params.push('~'); continue }
        if (this.cur().t !== 'id') this.fail('Expected a parameter name in the function header.')
        params.push(this.next().v)
      }
      this.next()
    }
    const nested: FunctionDef[] = []
    const body: Stmt[] = []
    while (true) {
      body.push(...this.block(new Set(['function'])))
      if (this.isKw('function')) {
        // A function inside a function body: nested function (if this one has `end`)
        // or the next function in a file without `end`s. Both become local functions.
        const save = this.p
        const inner = this.functionDef()
        nested.push(...inner)
        // after a nested function with its own end we keep reading this body;
        // in an end-less file the rest is parsed by the inner call already
        if (this.p === save) break
        continue
      }
      break
    }
    if (this.cur().t === 'kw' && BLOCK_END.has(this.cur().v)) this.next()
    return [{ name, params, outs, body, line }, ...nested]
  }

  private fnName(): string {
    if (this.cur().t !== 'id') this.fail('Expected a function name.')
    let name = this.next().v
    // set.Prop / get.Prop methods in classdef
    while (this.isOp('.') && this.peek().t === 'id') { this.next(); name += '.' + this.next().v }
    return name
  }

  private classdef(): ClassDef {
    const line = this.next().line
    if (this.isOp('(')) { while (!this.isOp(')')) this.next(); this.next() }
    if (this.cur().t !== 'id') this.fail('Expected a class name after classdef.')
    const name = this.next().v
    let superclass: string | null = null
    if (this.isOp('<')) { this.next(); superclass = this.next().v; while (this.isOp('&')) { this.next(); this.next() } }
    const props: ClassDef['props'] = []
    const methods: FunctionDef[] = []
    while (true) {
      this.skipNewlines()
      if (this.isKw('properties') || this.isKw('events') || this.isKw('enumeration')) {
        const section = this.next().v
        if (this.isOp('(')) { while (!this.isOp(')')) this.next(); this.next() }
        while (true) {
          this.skipNewlines()
          if (this.cur().t === 'kw' && BLOCK_END.has(this.cur().v)) { this.next(); break }
          if (this.cur().t === 'cmd') { const t = this.next(); if (section === 'properties') props.push({ name: t.v, init: null }); continue }
          if (this.cur().t !== 'id') this.fail(`Expected a property name in classdef ${name}.`)
          const pname = this.next().v
          // skip size/class validation like `L (1,1) double`
          let init: Expr | null = null
          while (this.cur().t !== 'nl' && !this.isOp(';') && !this.isOp('=') && this.cur().t !== 'eof') this.next()
          if (this.isOp('=')) { this.next(); init = this.expr() }
          if (section === 'properties') props.push({ name: pname, init })
        }
        continue
      }
      if (this.isKw('methods')) {
        this.next()
        if (this.isOp('(')) { while (!this.isOp(')')) this.next(); this.next() }
        while (true) {
          this.skipNewlines()
          if (this.cur().t === 'kw' && BLOCK_END.has(this.cur().v)) { this.next(); break }
          if (!this.isKw('function')) this.fail(`Only function definitions can go inside a methods block.`)
          methods.push(...this.functionDef())
        }
        continue
      }
      if (this.cur().t === 'kw' && BLOCK_END.has(this.cur().v)) { this.next(); break }
      if (this.cur().t === 'eof') throw new ParseError(`classdef ${name} has no closing 'end'.`, line)
      this.fail(`Unexpected ${describe(this.cur())} in classdef ${name}.`)
    }
    return { name, superclass, props, methods }
  }

  // ── expressions ──────────────────────────────────────────────────────────

  expr(): Expr { return this.oror() }

  private binLevel(ops: string[], nextLevel: () => Expr): Expr {
    let l = nextLevel()
    while (this.cur().t === 'op' && ops.includes(this.cur().v) && !this.splitsElement()) {
      const op = this.next().v
      l = { k: 'bin', op, l, r: nextLevel() }
    }
    return l
  }

  /** Inside [ ], `a -b` is two elements but `a - b` and `a-b` are one. */
  private splitsElement(): boolean {
    if (!this.inMatrix) return false
    const t = this.cur()
    if (!t.sp) return false
    if (t.t === 'op' && (t.v === '+' || t.v === '-')) return !this.peek().sp
    return false
  }

  private oror = (): Expr => this.binLevel(['||'], this.andand)
  private andand = (): Expr => this.binLevel(['&&'], this.or)
  private or = (): Expr => this.binLevel(['|'], this.and)
  private and = (): Expr => this.binLevel(['&'], this.cmp)
  private cmp = (): Expr => this.binLevel(['<', '<=', '>', '>=', '==', '~='], this.range)

  private range = (): Expr => {
    // a bare ':' as an index argument
    if (this.isOp(':') && this.indexDepth > 0) {
      const n = this.peek()
      if (n.t === 'op' && (n.v === ',' || n.v === ')' || n.v === '}')) { this.next(); return { k: 'colon' } }
    }
    const start = this.additive()
    if (!this.isOp(':') || this.splitsElement()) return start
    this.next()
    const mid = this.additive()
    if (this.isOp(':') && !this.splitsElement()) {
      this.next()
      return { k: 'range', start, step: mid, stop: this.additive() }
    }
    return { k: 'range', start, step: null, stop: mid }
  }

  private additive = (): Expr => this.binLevel(['+', '-'], this.multiplicative)
  private multiplicative = (): Expr => this.binLevel(['*', '/', '\\', '.*', './', '.\\'], this.unary)

  private unary = (): Expr => {
    if (this.cur().t === 'op' && (this.cur().v === '-' || this.cur().v === '+' || this.cur().v === '~')) {
      const op = this.next().v
      return { k: 'un', op, e: this.unary() }
    }
    return this.power()
  }

  private power = (): Expr => {
    let l = this.postfix(this.primary(), false)
    while (this.cur().t === 'op' && (this.cur().v === '^' || this.cur().v === '.^') && !this.splitsElement()) {
      const op = this.next().v
      // the exponent may carry its own sign: 2^-1
      let r: Expr
      if (this.cur().t === 'op' && (this.cur().v === '-' || this.cur().v === '+' || this.cur().v === '~')) {
        const u = this.next().v
        r = { k: 'un', op: u, e: this.postfix(this.primary(), false) }
      } else r = this.postfix(this.primary(), false)
      l = this.postfix({ k: 'bin', op, l, r }, false, true)
    }
    return l
  }

  /** Calls, indexing, fields and transposes after a primary. */
  private postfix(e: Expr, lvalue: boolean, transposeOnly = false): Expr {
    while (true) {
      const t = this.cur()
      if (t.t !== 'op') return e
      if (!transposeOnly && (t.v === '(' || t.v === '{')) {
        if (this.inMatrix && t.sp) return e
        this.next()
        const close = t.v === '(' ? ')' : '}'
        this.matrix.push(false)
        this.indexDepth++
        const args: Expr[] = []
        while (!this.isOp(close)) {
          if (this.cur().t === 'eof' || this.cur().t === 'nl') this.fail(`Missing '${close}'.`, t)
          args.push(this.expr())
          if (this.isOp(',')) this.next()
          else if (!this.isOp(close)) this.fail(`Expected ',' or '${close}' in the argument list, found ${describe(this.cur())}.`)
        }
        this.indexDepth--
        this.matrix.pop()
        this.next()
        e = { k: 'index', e, brace: t.v === '{', args }
        continue
      }
      if (!transposeOnly && t.v === '.' && !(this.inMatrix && t.sp)) {
        this.next()
        if (this.cur().t === 'id' || this.cur().t === 'kw') { e = { k: 'field', e, name: this.next().v, dyn: null }; continue }
        if (this.isOp('(')) {
          this.next()
          this.matrix.push(false)
          const dyn = this.expr()
          this.matrix.pop()
          this.expectOp(')', 'to close a dynamic field name s.(name)')
          e = { k: 'field', e, name: null, dyn }
          continue
        }
        this.fail(`Expected a field name after '.'.`)
      }
      if (!lvalue && (t.v === "'" || t.v === ".'")) { this.next(); e = { k: 'post', op: t.v, e }; continue }
      return e
    }
  }

  private primary(): Expr {
    const t = this.cur()
    switch (t.t) {
      case 'num': this.next(); return { k: 'num', v: t.n!, imag: !!t.imag }
      case 'str': this.next(); return { k: 'str', v: t.v }
      case 'dstr': this.next(); return { k: 'dstr', v: t.v }
      case 'id': this.next(); return { k: 'id', name: t.v }
      case 'kw':
        if (t.v === 'end' && this.indexDepth > 0) { this.next(); return { k: 'end' } }
        this.fail(`Unexpected '${t.v}' inside an expression.`)
      case 'cmd':
        this.fail(`Unexpected '${t.v}'.`)
      case 'op': break
      default: this.fail(t.t === 'nl' || t.t === 'eof' ? 'The line ends before the expression is complete.' : `Unexpected ${describe(t)}.`)
    }
    if (t.v === '(') {
      this.next()
      this.matrix.push(false)
      const saved = this.indexDepth
      // `end` inside keeps referring to an enclosing index
      const e = this.expr()
      this.indexDepth = saved
      this.matrix.pop()
      this.expectOp(')', 'to close the bracket')
      return e
    }
    if (t.v === '[' || t.v === '{') return this.matrixLit()
    if (t.v === '@') {
      this.next()
      if (this.isOp('(')) {
        const start = this.cur()
        this.next()
        const params: string[] = []
        while (!this.isOp(')')) {
          if (this.isOp(',')) { this.next(); continue }
          if (this.isOp('~')) { this.next(); params.push('~'); continue }
          if (this.cur().t !== 'id') this.fail('Expected a parameter name in @( ).')
          params.push(this.next().v)
        }
        this.next()
        this.matrix.push(false)
        const saved = this.indexDepth
        this.indexDepth = 0
        const body = this.expr()
        this.indexDepth = saved
        this.matrix.pop()
        return { k: 'anon', params, body, text: '@(' + params.join(',') + ') ' + this.sourceBetween(start, this.cur()).replace(/^\([^)]*\)\s*/, '') }
      }
      if (this.cur().t === 'id') {
        let name = this.next().v
        while (this.isOp('.') && this.peek().t === 'id') { this.next(); name += '.' + this.next().v }
        return { k: 'fnref', name }
      }
      this.fail(`Expected a function name or (params) after '@'.`)
    }
    if (t.v === ':') { this.next(); return { k: 'colon' } }
    this.fail(`Unexpected ${describe(t)}.`)
  }

  private matrixLit(): Expr {
    const open = this.next()
    const close = open.v === '[' ? ']' : '}'
    this.matrix.push(true)
    const saved = this.indexDepth
    // `end` inside keeps referring to an enclosing index
    const rows: Expr[][] = []
    let row: Expr[] = []
    while (true) {
      const t = this.cur()
      if (t.t === 'eof') this.fail(`Missing '${close}' for the '${open.v}' opened on line ${open.line}.`, open)
      if (this.isOp(close)) { this.next(); break }
      if (this.isOp(';') || t.t === 'nl') { this.next(); if (row.length) rows.push(row); row = []; continue }
      if (this.isOp(',')) { this.next(); continue }
      row.push(this.expr())
    }
    if (row.length) rows.push(row)
    this.indexDepth = saved
    this.matrix.pop()
    return open.v === '[' ? { k: 'matrix', rows } : { k: 'cell', rows }
  }

  /** Approximate source text for display of anonymous functions. */
  private sourceBetween(a: Token, b: Token): string {
    const parts: string[] = []
    for (let j = this.toks.indexOf(a); j < this.toks.length && this.toks[j] !== b; j++) {
      const t = this.toks[j]
      const text = t.t === 'str' ? `'${t.v.replace(/'/g, "''")}'` : t.t === 'dstr' ? `"${t.v}"` : t.v
      parts.push((t.sp && parts.length ? ' ' : '') + text)
    }
    return parts.join('')
  }
}

function isLvalue(e: Expr): boolean {
  if (e.k === 'id') return true
  if (e.k === 'index' || e.k === 'field') return isLvalue(e.e)
  return false
}

function describe(t: Token): string {
  if (t.t === 'eof') return 'the end of the code'
  if (t.t === 'nl') return 'the end of the line'
  if (t.t === 'str') return `'${t.v}'`
  return `'${t.v}'`
}
