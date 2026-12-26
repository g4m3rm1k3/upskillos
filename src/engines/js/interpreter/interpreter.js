import * as acorn from 'acorn'
import { Environment, serializeValue } from './environment.js'
import { Heap, mkRef, isRef } from './heap.js'
import { EventType, makeEvent } from '../eventStream.js'

const DEFAULT_LIMITS = Object.freeze({
  maxSteps: 100_000,
  maxEvents: Infinity,
  maxTraceChars: Infinity,
  maxOutputLines: Infinity,
  maxOutputChars: Infinity,
  maxRecursionDepth: Infinity,
  maxHeapObjects: Infinity,
  maxHeapProperties: Infinity,
  maxSnapshotItems: Infinity,
  maxSnapshotChars: Infinity,
  maxRuntimeMs: Infinity,
})

class ExecutionLimitError extends Error {
  constructor(limitKind, message) {
    super(message)
    this.name = 'ExecutionLimitError'
    this.limitKind = limitKind
  }
}

class UnsupportedFeatureError extends SyntaxError {
  constructor(message, line = null) {
    super(message)
    this.name = 'UnsupportedFeatureError'
    this.line = line
  }
}

function findUnsupportedFeature(ast) {
  let found = null

  const visit = (node) => {
    if (found || !node || typeof node !== 'object') return
    const line = node.loc?.start?.line ?? null

    if (
      (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression')
      && node.generator
    ) {
      found = new UnsupportedFeatureError('Generators and `yield` are not supported by CodeLens yet.', line)
      return
    }
    if (
      (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression')
      && node.async
    ) {
      found = new UnsupportedFeatureError('Async functions, `await`, Promises, and the event loop are not supported by CodeLens yet.', line)
      return
    }

    const unsupported = {
      YieldExpression: 'Generators and `yield` are not supported by CodeLens yet.',
      AwaitExpression: 'Async functions, `await`, Promises, and the event loop are not supported by CodeLens yet.',
      ImportDeclaration: 'ES module imports are not supported. CodeLens runs one self-contained file at a time.',
      ExportNamedDeclaration: 'ES module exports are not supported in JavaScript mode. CodeLens runs one self-contained file at a time.',
      ExportDefaultDeclaration: 'ES module exports are not supported in JavaScript mode. CodeLens runs one self-contained file at a time.',
      ExportAllDeclaration: 'ES module exports are not supported in JavaScript mode. CodeLens runs one self-contained file at a time.',
      ImportExpression: 'Dynamic import() is not supported. CodeLens runs one self-contained file at a time.',
      TaggedTemplateExpression: 'Tagged template literals are not supported by CodeLens yet.',
      MetaProperty: 'Module metadata such as import.meta is not supported by CodeLens.',
      StaticBlock: 'Static class initialization blocks are not supported by CodeLens yet.',
    }[node.type]

    if (unsupported) {
      found = new UnsupportedFeatureError(unsupported, line)
      return
    }
    if (node.type === 'ForOfStatement' && node.await) {
      found = new UnsupportedFeatureError('`for await...of` is not supported. Synchronous `for...of` is supported.', line)
      return
    }

    for (const [key, child] of Object.entries(node)) {
      if (key === 'loc' || key === 'start' || key === 'end') continue
      if (Array.isArray(child)) child.forEach(visit)
      else if (child && typeof child === 'object' && child.type) visit(child)
      if (found) return
    }
  }

  visit(ast)
  return found
}

// ── Control-flow sentinels ────────────────────────────────────────────────────

class ReturnSignal  { constructor(v) { this.value = v } }
class BreakSignal   { constructor(label) { this.label = label } }
class ContinueSignal{ constructor(label) { this.label = label } }
class ThrowSignal   { constructor(v) { this.value = v } }
// A throw on its way out of a function. A signal only travels between statements; a call can stand
// in the middle of an expression, and nothing after the throw may be worked out.
class Thrown        { constructor(v) { this.value = v } }

// ── Public entry point ────────────────────────────────────────────────────────

export function run(source, options = {}) {
  let ast
  try {
    ast = acorn.parse(source, { ecmaVersion: 2022, sourceType: 'module', locations: true })
  } catch (e) {
    return {
      events: [],
      output: [],
      error: { type: 'SyntaxError', message: e.message, line: e.loc?.line ?? null },
    }
  }

  const unsupported = findUnsupportedFeature(ast)
  if (unsupported) {
    return {
      events: [],
      output: [],
      error: { type: unsupported.name, message: unsupported.message, line: unsupported.line },
    }
  }

  const interp = new Interpreter(source, ast, options)
  return interp.execute(options.extraGlobals ?? null)
}

// ── Interpreter ───────────────────────────────────────────────────────────────

class Interpreter {
  constructor(source, ast, options = {}) {
    this.source   = source
    this.ast      = ast
    this.limits   = { ...DEFAULT_LIMITS, ...(options.limits ?? {}) }
    this.onEvent  = typeof options.onEvent === 'function' ? options.onEvent : null
    this.onOutput = typeof options.onOutput === 'function' ? options.onOutput : null
    this.startedAt = Date.now()
    this.outputChars = 0
    this.traceChars = 0
    this.events   = []
    this.stepId   = 0
    this.heap     = new Heap({
      maxObjects: this.limits.maxHeapObjects,
      maxProperties: this.limits.maxHeapProperties,
    })
    this.callStack= []   // [{ name, env, returnLine }]
    this.globalEnv= null // set during execute(), included in every stackSnapshot
    this.builtinNames = new Set()
    this.output   = []   // console.log lines
    this.labels   = new Map()
    // prompt() answers, from the CodeLens Input box (src/labs/codelens/codelens/scriptedInput.ts).
    this.stdin    = Array.isArray(options.stdin) ? [...options.stdin] : []
    this.inputRead = []  // answers read since the previous event, reported as `inputRead`
    // Items read with a[i] or obj.field since the previous event, as [objectId, key], reported as
    // `reads` (CodeLens's Picture tab marks them: src/labs/codelens/codelens/pictureModel.ts).
    this.reads    = []
  }

  // ── Execution entry ────────────────────────────────────────────────────────

  execute(extraGlobals = null) {
    const globalEnv = new Environment(null, 'global')
    this.globalEnv = globalEnv
    this._installGlobals(globalEnv)
    this.builtinNames = new Set(globalEnv.bindings.keys())
    if (extraGlobals) {
      for (const [name, fn] of Object.entries(extraGlobals)) {
        // A plain function becomes a single callable native (e.g. __sendResponse).
        // A plain object is installed as-is — a multi-method native namespace,
        // the same shape _installGlobals already uses for console/JSON/Math —
        // each of its own properties is expected to already be a
        // { __kind: 'native', name, fn } value, resolved generically by
        // _evalMember's "native module objects" fallback.
        if (typeof fn === 'function') {
          globalEnv.define(name, { __kind: 'native', name, fn }, 'const')
        } else {
          globalEnv.define(name, fn, 'const')
        }
      }
    }

    let error = null
    try {
      this._emit(EventType.PROGRAM_START, null, globalEnv, {
        source: this.source,
      })
      this._hoistDeclarations(this.ast.body, globalEnv)
      const result = this._evalBody(this.ast.body, globalEnv)
      if (result instanceof ThrowSignal) throw new Thrown(result.value)
    } catch (caught) {
      const e = caught instanceof Thrown ? this._errorLike(caught.value) : caught
      error = {
        message: e?.message ?? String(e),
        type: e?.name ?? e?.constructor?.name ?? 'Error',
        ...(e?.line != null ? { line: e.line } : {}),
        ...(e?.limitKind ? { limitKind: e.limitKind } : {}),
      }
      try {
        this._emit(EventType.ERROR_THROWN, null, globalEnv, {
          errorType: error.type, message: error.message,
        })
      } catch {}
    }

    try {
      this._emit(EventType.PROGRAM_END, null, globalEnv, {
        totalSteps: this.stepId,
        output: this.output,
      })
    } catch {}

    return { events: this.events, output: this.output, error }
  }

  // ── Hoisting ───────────────────────────────────────────────────────────────

  _hoistDeclarations(stmts, env) {
    for (const stmt of stmts) {
      if (stmt.type === 'FunctionDeclaration') {
        const fn = this._makeFunction(stmt, env)
        env.define(stmt.id.name, fn, 'var')
      }
      // Real JS hoists every `var` declared anywhere in a function — even
      // nested inside a for-loop's init, an if-block, a while body — to the
      // top of that function's scope, not just ones written as top-level
      // statements. Recurse into nested control-flow constructs to find all
      // of them, so the very first assignment to e.g. `for (var i = 0; ...)`
      // lands in THIS function's own scope. Without this, an un-hoisted
      // `var i` falls through Environment.assign's "walk up to parent"
      // fallback and gets created as an implicit global — meaning two
      // unrelated functions that each write `for (var i = ...)` end up
      // silently sharing one global `i`, corrupting each other's loop
      // counters the moment one calls the other from inside its own loop.
      this._hoistVarsInStatement(stmt, env)
    }
  }

  // Walks into blocks/loops/if/switch/try nested inside a single statement,
  // hoisting every `var` found — never descending into a nested function or
  // arrow function body, since those get their own separate hoisting pass
  // the moment they're actually called.
  _hoistVarsInStatement(stmt, env) {
    if (!stmt || typeof stmt !== 'object') return
    switch (stmt.type) {
      case 'VariableDeclaration':
        if (stmt.kind === 'var') {
          for (const decl of stmt.declarations) this._hoistPattern(decl.id, env)
        }
        return
      case 'BlockStatement':
        for (const s of stmt.body) this._hoistVarsInStatement(s, env)
        return
      case 'ForStatement':
        if (stmt.init) this._hoistVarsInStatement(stmt.init, env)
        this._hoistVarsInStatement(stmt.body, env)
        return
      case 'ForInStatement':
      case 'ForOfStatement':
        if (stmt.left) this._hoistVarsInStatement(stmt.left, env)
        this._hoistVarsInStatement(stmt.body, env)
        return
      case 'WhileStatement':
      case 'DoWhileStatement':
        this._hoistVarsInStatement(stmt.body, env)
        return
      case 'IfStatement':
        this._hoistVarsInStatement(stmt.consequent, env)
        if (stmt.alternate) this._hoistVarsInStatement(stmt.alternate, env)
        return
      case 'TryStatement':
        this._hoistVarsInStatement(stmt.block, env)
        if (stmt.handler?.body) this._hoistVarsInStatement(stmt.handler.body, env)
        if (stmt.finalizer) this._hoistVarsInStatement(stmt.finalizer, env)
        return
      case 'SwitchStatement':
        for (const c of stmt.cases) {
          for (const s of c.consequent) this._hoistVarsInStatement(s, env)
        }
        return
      case 'LabeledStatement':
        this._hoistVarsInStatement(stmt.body, env)
        return
      default:
        return // FunctionDeclaration, ExpressionStatement, etc. — nothing to recurse into
    }
  }

  // Hoists every identifier bound by a (possibly destructuring) `var`
  // pattern — `var i`, `var { a, b } = ...`, `var [x, ...rest] = ...`.
  _hoistPattern(idNode, env) {
    if (!idNode) return
    if (idNode.type === 'Identifier') {
      env.functionScope().hoist(idNode.name)
    } else if (idNode.type === 'ObjectPattern') {
      for (const prop of idNode.properties) {
        this._hoistPattern(prop.type === 'RestElement' ? prop.argument : prop.value, env)
      }
    } else if (idNode.type === 'ArrayPattern') {
      for (const el of idNode.elements) {
        if (el) this._hoistPattern(el.type === 'RestElement' ? el.argument : el, env)
      }
    } else if (idNode.type === 'AssignmentPattern') {
      this._hoistPattern(idNode.left, env)
    }
  }

  // ── Statement evaluator ────────────────────────────────────────────────────

  _evalStmt(node, env) {
    if (++this.stepId > this.limits.maxSteps) {
      throw new ExecutionLimitError('steps', `Step limit (${this.limits.maxSteps}) reached — possible infinite loop`)
    }
    if ((this.stepId & 63) === 0 && Date.now() - this.startedAt > this.limits.maxRuntimeMs) {
      throw new ExecutionLimitError('timeout', `Runtime limit (${this.limits.maxRuntimeMs} ms) reached`)
    }

    // nodeType lets CodeLens tell apart statements that start on the same line
    // (a for loop, its `let i = 0`, and its body's `{`).
    this._emit(EventType.STATEMENT_ENTER, node, env, { nodeType: node.type })

    let result
    switch (node.type) {
      case 'ExpressionStatement':
        result = this._evalExpr(node.expression, env); break
      case 'EmptyStatement':
        result = undefined; break
      case 'BlockStatement':
        result = this._evalBlock(node, env); break
      case 'VariableDeclaration':
        result = this._evalVarDecl(node, env); break
      case 'FunctionDeclaration':
        // Already hoisted — skip body re-execution but mark as seen
        result = undefined; break
      case 'ClassDeclaration':
        result = this._evalClassDecl(node, env); break
      case 'ReturnStatement':
        result = this._evalReturn(node, env); break
      case 'IfStatement':
        result = this._evalIf(node, env); break
      case 'SwitchStatement':
        result = this._evalSwitch(node, env); break
      case 'WhileStatement':
        result = this._evalWhile(node, env); break
      case 'DoWhileStatement':
        result = this._evalDoWhile(node, env); break
      case 'ForStatement':
        result = this._evalFor(node, env); break
      case 'ForInStatement':
        result = this._evalForIn(node, env); break
      case 'ForOfStatement':
        result = this._evalForOf(node, env); break
      case 'BreakStatement':
        result = new BreakSignal(node.label?.name ?? null); break
      case 'ContinueStatement':
        result = new ContinueSignal(node.label?.name ?? null); break
      case 'ThrowStatement': {
        const val = this._evalExpr(node.argument, env)
        result = new ThrowSignal(val); break
      }
      case 'TryStatement':
        result = this._evalTry(node, env); break
      case 'LabeledStatement':
        result = this._evalLabeled(node, env); break
      case 'ImportDeclaration':
      case 'ExportNamedDeclaration':
      case 'ExportDefaultDeclaration':
        result = undefined; break
      default:
        throw new UnsupportedFeatureError(`Statement syntax ${node.type} is not supported by CodeLens yet.`, node.loc?.start?.line ?? null)
    }

    this._emit(EventType.STATEMENT_EXIT, node, env, { nodeType: node.type, result: serializeValue(result) })
    return result
  }

  _evalBody(stmts, env) {
    for (const stmt of stmts) {
      const r = this._evalStmt(stmt, env)
      if (r instanceof ReturnSignal || r instanceof BreakSignal ||
          r instanceof ContinueSignal || r instanceof ThrowSignal) return r
    }
    return undefined
  }

  _evalBlock(node, env) {
    const blockEnv = env.extend('block')
    this._emit(EventType.SCOPE_ENTER, node, blockEnv, { scopeId: blockEnv.id })
    // Hoist functions inside block
    this._hoistDeclarations(node.body, blockEnv)
    const result = this._evalBody(node.body, blockEnv)
    this._emit(EventType.SCOPE_EXIT, node, blockEnv, { scopeId: blockEnv.id })
    return result
  }

  // ── Variable declarations ──────────────────────────────────────────────────

  _evalVarDecl(node, env) {
    for (const decl of node.declarations) {
      const value = decl.init ? this._evalExpr(decl.init, env) : undefined
      const names = this._destructure(decl.id, value, env, node.kind)

      for (const [name, val] of names) {
        if (node.kind === 'var') {
          env.functionScope().assign(name, val)
        } else {
          env.define(name, val, node.kind)
        }
        this._emit(EventType.VARIABLE_DECLARE, decl, env, {
          name, value: serializeValue(val), kind: node.kind,
        })
      }
    }
  }

  // ── Control flow ───────────────────────────────────────────────────────────

  _evalReturn(node, env) {
    const value = node.argument ? this._evalExpr(node.argument, env) : undefined
    return new ReturnSignal(value)
  }

  _evalIf(node, env) {
    const test = this._evalExpr(node.test, env)
    const branch = test ? 'consequent' : 'alternate'
    this._emit(EventType.CONDITIONAL_BRANCH, node, env, {
      condition: this._nodeSource(node.test),
      result: !!test, branch,
    })
    if (test) return this._evalStmt(node.consequent, env)
    if (node.alternate) return this._evalStmt(node.alternate, env)
  }

  _evalSwitch(node, env) {
    const discriminant = this._evalExpr(node.discriminant, env)
    let matched = false
    for (const cs of node.cases) {
      if (!matched && cs.test !== null) {
        const test = this._evalExpr(cs.test, env)
        matched = test === discriminant
      } else if (cs.test === null) matched = true // default

      if (matched) {
        for (const stmt of cs.consequent) {
          const r = this._evalStmt(stmt, env)
          if (r instanceof BreakSignal && r.label === null) return undefined
          if (r instanceof ReturnSignal || r instanceof ThrowSignal) return r
        }
      }
    }
  }

  _evalWhile(node, env) {
    let iter = 0
    while (true) {
      const test = this._evalExpr(node.test, env)
      this._emit(EventType.CONDITIONAL_BRANCH, node.test, env, {
        condition: this._nodeSource(node.test), result: !!test, branch: test ? 'body' : 'exit',
      })
      if (!test) break
      this._emit(EventType.LOOP_ITERATION, node, env, { loopType: 'while', iteration: ++iter })
      const r = this._evalStmt(node.body, env)
      if (r instanceof BreakSignal && r.label === null) break
      if (r instanceof BreakSignal) return r
      if (r instanceof ReturnSignal || r instanceof ThrowSignal) return r
      // ContinueSignal — just continue
    }
  }

  _evalDoWhile(node, env) {
    let iter = 0
    do {
      this._emit(EventType.LOOP_ITERATION, node, env, { loopType: 'do-while', iteration: ++iter })
      const r = this._evalStmt(node.body, env)
      if (r instanceof BreakSignal && r.label === null) break
      if (r instanceof BreakSignal) return r
      if (r instanceof ReturnSignal || r instanceof ThrowSignal) return r
      const test = this._evalExpr(node.test, env)
      if (!test) break
    } while (true)
  }

  _evalFor(node, env) {
    let forEnv = env.extend('block')
    // A `let` in the loop's head is a fresh variable for each turn, starting from the last turn's
    // value, so a function made in the body keeps its own.
    const perTurn = node.init?.type === 'VariableDeclaration' && node.init.kind === 'let'
    if (node.init) {
      if (node.init.type === 'VariableDeclaration') this._evalVarDecl(node.init, forEnv)
      else this._evalExpr(node.init, forEnv)
    }
    let iter = 0
    while (true) {
      if (node.test) {
        const test = this._evalExpr(node.test, forEnv)
        this._emit(EventType.CONDITIONAL_BRANCH, node.test, forEnv, {
          condition: this._nodeSource(node.test), result: !!test, branch: test ? 'body' : 'exit',
        })
        if (!test) break
      }
      this._emit(EventType.LOOP_ITERATION, node, forEnv, { loopType: 'for', iteration: ++iter })
      const r = this._evalStmt(node.body, forEnv)
      if (r instanceof BreakSignal && r.label === null) break
      if (r instanceof BreakSignal) return r
      if (r instanceof ReturnSignal || r instanceof ThrowSignal) return r
      if (perTurn) {
        const next = env.extend('block')
        for (const [name, binding] of forEnv.bindings) next.bindings.set(name, { ...binding })
        forEnv = next
      }
      if (node.update) this._evalExpr(node.update, forEnv)
    }
  }

  _evalForIn(node, env) {
    const obj = this._evalExpr(node.right, env)
    const keys = isRef(obj) ? this.heap.allKeys(obj) : Object.keys(Object(obj))
    let iter = 0
    for (const key of keys) {
      this._emit(EventType.LOOP_ITERATION, node, env, { loopType: 'for-in', iteration: ++iter })
      const loopEnv = env.extend('block')
      this._assignLoopVar(node.left, key, loopEnv)
      const r = this._evalStmt(node.body, loopEnv)
      if (r instanceof BreakSignal && r.label === null) break
      if (r instanceof ReturnSignal || r instanceof ThrowSignal) return r
    }
  }

  _evalForOf(node, env) {
    const iterable = this._evalExpr(node.right, env)
    let iter = 0
    for (const item of this._eachItem(iterable)) {
      this._emit(EventType.LOOP_ITERATION, node, env, { loopType: 'for-of', iteration: ++iter })
      const loopEnv = env.extend('block')
      this._assignLoopVar(node.left, item, loopEnv)
      const r = this._evalStmt(node.body, loopEnv)
      if (r instanceof BreakSignal && r.label === null) break
      if (r instanceof ReturnSignal || r instanceof ThrowSignal) return r
    }
  }

  // What a for...of visits. An array is read as the loop goes, so items that
  // the loop's own body adds are visited too, as in JavaScript.
  *_eachItem(value) {
    if (!isRef(value) || this.heap.get(value, 'length') === undefined) {
      yield* this._toIterable(value)
      return
    }
    for (let i = 0; i < this.heap.get(value, 'length'); i++) yield this.heap.get(value, String(i))
  }

  _evalLabeled(node, env) {
    const r = this._evalStmt(node.body, env)
    if (r instanceof BreakSignal && r.label === node.label.name) return undefined
    return r
  }

  // ── Try/catch/finally ──────────────────────────────────────────────────────

  // What the program threw, as the name and message to report when nothing catches it.
  _errorLike(value) {
    if (!isRef(value)) return value
    const message = this.heap.get(value, 'message')
    if (message === undefined) return value
    return { name: this.heap.get(value, 'name'), message }
  }

  // Error, or the built-in error that a class extends, directly or not.
  _errorKind(cls) {
    for (let c = cls; c; c = c.superCls) if (c.errorKind) return c.errorKind
    return null
  }

  _evalTry(node, env) {
    let result
    let thrown = null
    const depth = this.callStack.length
    try {
      result = this._evalBlock(node.block, env)
      if (result instanceof ThrowSignal) { thrown = result.value; result = null }
    } catch (e) {
      thrown = e instanceof Thrown ? e.value : e
      this.callStack.length = depth // the calls that the error left
    }

    if (thrown !== null && node.handler) {
      const catchEnv = env.extend('block')
      if (node.handler.param) {
        const names = this._destructure(node.handler.param, thrown, catchEnv, 'let')
        for (const [n, v] of names) catchEnv.define(n, v, 'let')
      }
      this._emit(EventType.ERROR_CAUGHT, node.handler, catchEnv, {
        errorType: thrown?.constructor?.name ?? 'Error',
        message: thrown?.message ?? String(thrown),
      })
      result = this._evalBlock(node.handler.body, catchEnv)
      thrown = null
    }

    if (node.finalizer) {
      const fr = this._evalBlock(node.finalizer, env)
      if (fr instanceof ReturnSignal || fr instanceof ThrowSignal) return fr
    }

    if (thrown !== null) return new ThrowSignal(thrown)
    return result
  }

  // ── Classes ────────────────────────────────────────────────────────────────

  _evalClassDecl(node, env) {
    const cls = this._buildClass(node, env)
    env.define(node.id.name, cls, 'let')
    return cls
  }

  _buildClass(node, env) {
    const superCls = node.superClass ? this._evalExpr(node.superClass, env) : null
    const protoRef = this.heap.allocate('prototype', {}, superCls?.__protoId ?? null)

    // Instance methods close over a derived env that exposes __superClass,
    // enabling super.method() calls from within any instance method.
    const methodEnv = superCls ? env.extend('class-body') : env
    if (superCls) methodEnv.define('__superClass', superCls, 'const')

    const methods = {}
    const instanceFields = []  // PropertyDefinition entries (public or private)
    const accessorMap   = {}   // key → { getter, setter }

    for (const member of node.body.body) {
      // Class field declarations: `#x = 0` or `count = 0`
      if (member.type === 'PropertyDefinition') {
        const isPrivate = member.key.type === 'PrivateIdentifier'
        const key = isPrivate
          ? member.key.name
          : (member.computed ? this._evalExpr(member.key, env) : (member.key.name ?? member.key.value))
        const initVal = member.value ? this._evalExpr(member.value, env) : undefined
        instanceFields.push({ name: key, private: isPrivate, init: initVal })
        continue
      }

      if (member.type !== 'MethodDefinition') continue

      const isPrivate = member.key.type === 'PrivateIdentifier'
      const key = isPrivate
        ? member.key.name
        : (member.computed ? this._evalExpr(member.key, env) : (member.key.name ?? member.key.value))
      const storageKey = isPrivate ? ('__priv_' + key) : key
      const closureEnv = member.static ? env : methodEnv
      const fn = this._makeFunction(member.value, closureEnv, key)

      if (member.static) {
        methods['static:' + key] = fn
      } else if (member.kind === 'get') {
        if (!accessorMap[key]) accessorMap[key] = { getter: null, setter: null }
        accessorMap[key].getter = fn
      } else if (member.kind === 'set') {
        if (!accessorMap[key]) accessorMap[key] = { getter: null, setter: null }
        accessorMap[key].setter = fn
      } else {
        this.heap.set(protoRef, storageKey, fn)
      }
    }

    // Store accessor descriptors on the prototype so _evalMember can intercept them
    for (const [key, acc] of Object.entries(accessorMap)) {
      this.heap.set(protoRef, key, { __kind: 'accessor', getter: acc.getter, setter: acc.setter })
    }

    const cls = {
      __kind:        'class',
      name:          node.id?.name ?? '(anonymous)',
      protoRef,
      superCls,
      __protoId:     protoRef.objectId,
      staticMethods: methods,
      instanceFields,
    }
    return cls
  }

  // ── Expression evaluator ───────────────────────────────────────────────────

  _evalExpr(node, env) {
    if (!node) return undefined
    switch (node.type) {
      case 'Literal':                 return this._evalLiteral(node)
      case 'ThisExpression':          return (() => { try { return env.lookup('this') } catch { return undefined } })()
      case 'TemplateLiteral':         return this._evalTemplate(node, env)
      case 'Identifier':              return this._evalIdentifier(node, env)
      case 'BinaryExpression':        return this._evalBinary(node, env)
      case 'LogicalExpression':       return this._evalLogical(node, env)
      case 'UnaryExpression':         return this._evalUnary(node, env)
      case 'UpdateExpression':        return this._evalUpdate(node, env)
      case 'AssignmentExpression':    return this._evalAssignment(node, env)
      case 'ConditionalExpression':   return this._evalConditional(node, env)
      case 'SequenceExpression':      return this._evalSequence(node, env)
      case 'CallExpression':          return this._evalCall(node, env)
      case 'NewExpression':           return this._evalNew(node, env)
      case 'MemberExpression':        return this._evalMember(node, env)
      case 'ArrayExpression':         return this._evalArray(node, env)
      case 'ObjectExpression':        return this._evalObject(node, env)
      case 'FunctionExpression':
      case 'ArrowFunctionExpression': return this._makeFunction(node, env)
      case 'ClassExpression':         return this._buildClass(node, env)
      case 'SpreadElement':           return this._evalExpr(node.argument, env)
      case 'AssignmentPattern':       return this._evalExpr(node.right, env)
      case 'ChainExpression':         return this._evalChain(node, env)
      case 'Super':                   return { __kind: 'super' }
      default:
        throw new UnsupportedFeatureError(`Expression syntax ${node.type} is not supported by CodeLens yet.`, node.loc?.start?.line ?? null)
    }
  }

  _evalLiteral(node) {
    return node.regex ? new RegExp(node.regex.pattern, node.regex.flags) : node.value
  }

  _evalTemplate(node, env) {
    let result = ''
    for (let i = 0; i < node.quasis.length; i++) {
      result += node.quasis[i].value.cooked ?? ''
      if (i < node.expressions.length) result += this._text(this._evalExpr(node.expressions[i], env))
    }
    return result
  }

  _evalIdentifier(node, env) {
    return env.lookup(node.name)
  }

  _evalBinary(node, env) {
    const left  = this._evalExpr(node.left,  env)
    const right = this._evalExpr(node.right, env)
    const op    = node.operator
    switch (op) {
      case '+':   return this._add(left, right)
      case '-':   return left - right
      case '*':   return left * right
      case '/':   return left / right
      case '%':   return left % right
      case '**':  return left ** right
      case '===': return left === right
      case '!==': return left !== right
      case '==':  return left == right  // eslint-disable-line eqeqeq
      case '!=':  return left != right  // eslint-disable-line eqeqeq
      case '<':   return left < right
      case '<=':  return left <= right
      case '>':   return left > right
      case '>=':  return left >= right
      case '&':   return left & right
      case '|':   return left | right
      case '^':   return left ^ right
      case '<<':  return left << right
      case '>>':  return left >> right
      case '>>>': return left >>> right
      case 'in':
        if (isRef(right)) return this.heap.has(right, String(left))
        return left in Object(right)
      case 'instanceof': return this._instanceof(left, right)
      default:    return undefined
    }
  }

  _add(a, b) {
    if (typeof a === 'string' || typeof b === 'string' || isRef(a) || isRef(b)) return this._text(a) + this._text(b)
    return a + b
  }

  _isList(v) {
    return isRef(v) && this.heap.objects.get(v.objectId)?.type === 'Array'
  }

  // A value as text, as String(v), `${v}` and "" + v give it.
  _text(v) {
    if (!isRef(v)) return String(v)
    const own = this.heap.get(v, 'toString')
    if (own?.__kind === 'function' || own?.__kind === 'native') return String(this._apply(own, [], v, null, new Environment(null)))
    if (this._isList(v)) return this._toIterable(v).map(item => (item == null ? '' : this._text(item))).join(',')
    return '[object Object]'
  }

  _instanceof(val, cls) {
    if (cls?.__kind !== 'class') return false
    if (cls.errorKind) { // a built-in error; val may be one of the engine's own, thrown by undefined.length
      const kind = isRef(val) ? this.heap.objects.get(val.objectId)?.errorKind : val instanceof Error ? val.name : null
      return kind != null && (cls.name === 'Error' || cls.name === kind)
    }
    if (!isRef(val)) return false
    let protoId = this.heap.objects.get(val.objectId)?.prototype ?? null
    while (protoId !== null) {
      if (protoId === cls.__protoId) return true
      protoId = this.heap.objects.get(protoId)?.prototype ?? null
    }
    return false
  }

  _evalLogical(node, env) {
    const left = this._evalExpr(node.left, env)
    if (node.operator === '&&')  return left ? this._evalExpr(node.right, env) : left
    if (node.operator === '||')  return left ? left : this._evalExpr(node.right, env)
    if (node.operator === '??')  return left ?? this._evalExpr(node.right, env)
    return undefined
  }

  _evalUnary(node, env) {
    if (node.operator === 'typeof') {
      try {
        const value = this._evalExpr(node.argument, env)
        // Functions and classes are plain objects in here, with a __kind.
        return ['function', 'class', 'native'].includes(value?.__kind) ? 'function' : typeof value
      }
      catch { return 'undefined' }
    }
    const val = this._evalExpr(node.argument, env)
    switch (node.operator) {
      case '!':   return !val
      case '-':   return -val
      case '+':   return +val
      case '~':   return ~val
      case 'void': return undefined
      case 'delete': {
        if (node.argument.type === 'MemberExpression') {
          const obj  = this._evalExpr(node.argument.object, env)
          const prop = node.argument.computed
            ? this._evalExpr(node.argument.property, env)
            : node.argument.property.name
          if (isRef(obj)) {
            this.heap.objects.get(obj.objectId)?.properties.delete(String(prop))
            return true
          }
        }
        return true
      }
      default: return undefined
    }
  }

  _evalUpdate(node, env) {
    const name = node.argument.type === 'Identifier' ? node.argument.name : null
    const old  = this._evalExpr(node.argument, env)
    const next = node.operator === '++' ? old + 1 : old - 1

    if (name) {
      const prev = serializeValue(old)
      env.assign(name, next)
      this._emit(EventType.VARIABLE_ASSIGN, node, env, {
        name, oldValue: prev, newValue: serializeValue(next),
      })
    } else if (node.argument.type === 'MemberExpression') {
      this._memberSet(node.argument, next, env)
    }

    return node.prefix ? next : old
  }

  _evalAssignment(node, env) {
    // Compound assignment operators: +=, -=, etc.
    if (node.operator !== '=') {
      const current = this._evalExpr(node.left, env)
      const right   = this._evalExpr(node.right, env)
      const op      = node.operator.slice(0, -1)
      const value   = this._evalBinary({ ...node, operator: op, left: { type: '__value', _v: current }, right: { type: '__value', _v: right } }, env)
      return this._doAssign(node.left, value, env)
    }
    const value = this._evalExpr(node.right, env)
    return this._doAssign(node.left, value, env)
  }

  _doAssign(target, value, env) {
    if (target.type === 'Identifier') {
      const old = (() => { try { return env.lookup(target.name) } catch { return undefined } })()
      env.assign(target.name, value)
      this._emit(EventType.VARIABLE_ASSIGN, target, env, {
        name: target.name,
        oldValue: serializeValue(old),
        newValue: serializeValue(value),
      })
    } else if (target.type === 'MemberExpression') {
      this._memberSet(target, value, env)
    } else if (target.type === 'ArrayPattern' || target.type === 'ObjectPattern') {
      this._assignPattern(target, value, env)
    }
    return value
  }

  // Assignment destructuring: [a[i], a[j]] = [a[j], a[i]] or ({ x: p.x } = point). Unlike a
  // declaration (_destructure), each target can be anything assignable, a variable, a.b, a[i] or
  // another pattern, so each goes through _doAssign: a swap of two array items really swaps them.
  _assignPattern(pattern, value, env) {
    if (pattern.type === 'ArrayPattern') {
      const items = this._toIterable(value)
      pattern.elements.forEach((el, i) => {
        if (!el) return
        if (el.type === 'RestElement') {
          const rest = items.slice(i)
          const ref  = this.heap.allocate('Array', { length: rest.length })
          rest.forEach((v, j) => this.heap.set(ref, String(j), v))
          this._assignTarget(el.argument, ref, env)
        } else if (el.type === 'AssignmentPattern') {
          this._assignTarget(el.left, items[i] !== undefined ? items[i] : this._evalExpr(el.right, env), env)
        } else {
          this._assignTarget(el, items[i], env)
        }
      })
    } else {
      const used = new Set()
      for (const prop of pattern.properties) {
        if (prop.type === 'RestElement') {
          const rest = this.heap.allocate('Object', {})
          if (isRef(value)) {
            for (const k of this.heap.ownKeys(value)) if (!used.has(k)) this.heap.set(rest, k, this.heap.get(value, k))
          }
          this._assignTarget(prop.argument, rest, env)
          continue
        }
        const key = String(prop.computed ? this._evalExpr(prop.key, env) : prop.key.name ?? prop.key.value)
        used.add(key)
        const v = isRef(value) ? this.heap.get(value, key) : value?.[key]
        const target = prop.value ?? prop.key
        if (target.type === 'AssignmentPattern') {
          this._assignTarget(target.left, v !== undefined ? v : this._evalExpr(target.right, env), env)
        } else {
          this._assignTarget(target, v, env)
        }
      }
    }
  }

  _assignTarget(target, value, env) {
    // Assigning to a name that was never declared makes it (sloppy-mode JavaScript), as before.
    if (target.type === 'Identifier') {
      try { env.lookup(target.name) } catch { env.define(target.name, undefined, 'var') }
    }
    this._doAssign(target, value, env)
  }

  _evalConditional(node, env) {
    const test = this._evalExpr(node.test, env)
    this._emit(EventType.CONDITIONAL_BRANCH, node, env, {
      condition: this._nodeSource(node.test), result: !!test,
      branch: test ? 'consequent' : 'alternate',
    })
    return test ? this._evalExpr(node.consequent, env) : this._evalExpr(node.alternate, env)
  }

  _evalSequence(node, env) {
    let result
    for (const expr of node.expressions) result = this._evalExpr(expr, env)
    return result
  }

  _evalChain(node, env) {
    try { return this._evalExpr(node.expression, env) }
    catch { return undefined }
  }

  // ── Member expressions ─────────────────────────────────────────────────────

  _evalMember(node, env) {
    // super.prop — look up on parent class prototype, not on current instance
    if (node.object.type === 'Super') {
      const prop = node.computed
        ? String(this._evalExpr(node.property, env))
        : node.property.name
      const superCls = (() => { try { return env.lookup('__superClass') } catch { return undefined } })()
      if (!superCls) return undefined
      const heapVal = this.heap.get(superCls.protoRef, prop)
      if (heapVal?.__kind === 'accessor') {
        if (!heapVal.getter) return undefined
        const thisVal = (() => { try { return env.lookup('this') } catch { return undefined } })()
        return this._apply(heapVal.getter, [], thisVal, node, env)
      }
      return heapVal
    }

    const obj  = this._evalExpr(node.object, env)
    if (node.optional && (obj === null || obj === undefined)) return undefined

    const isPrivate = !node.computed && node.property.type === 'PrivateIdentifier'
    const prop = isPrivate
      ? ('__priv_' + node.property.name)
      : node.computed
        ? String(this._evalExpr(node.property, env))
        : node.property.name

    // Class objects: static method/property lookup
    if (obj?.__kind === 'class') {
      const staticFn = obj.staticMethods?.['static:' + (isPrivate ? node.property.name : prop)]
      if (staticFn !== undefined) return staticFn
      // Native constructors (Array, Map, Set, …) expose selected static
      // helpers directly on the descriptor. User-defined classes keep their
      // methods in staticMethods, so this fallback cannot expose instance
      // state accidentally.
      return obj[prop]
    }

    if (isRef(obj)) {
      const heapVal = this.heap.get(obj, prop)
      if (heapVal !== undefined) {
        // Invoke getter accessor transparently
        if (heapVal?.__kind === 'accessor') {
          if (!heapVal.getter) return undefined
          return this._apply(heapVal.getter, [], obj, node, env)
        }
        if (this.reads.length < 200 && prop !== 'length' && heapVal?.__kind !== 'function' && heapVal?.__kind !== 'native') {
          this.reads.push([obj.objectId, prop])
        }
        return heapVal
      }
      return this._primitiveGet(obj, prop)
    }

    // Native module objects (console, Math, Number, String, Array, Object, etc.)
    if (obj !== null && obj !== undefined && typeof obj === 'object') {
      const val = obj[prop]
      if (val !== undefined) return val
    }

    // Primitive method calls (string, number via native wrappers)
    if (obj !== null && obj !== undefined) return this._primitiveGet(obj, prop)
    throw new TypeError(`Cannot read property '${prop}' of ${obj}`)
  }

  _memberSet(node, value, env) {
    const obj  = this._evalExpr(node.object, env)
    const isPrivate = !node.computed && node.property.type === 'PrivateIdentifier'
    const prop = isPrivate
      ? ('__priv_' + node.property.name)
      : node.computed
        ? String(this._evalExpr(node.property, env))
        : node.property.name

    if (isRef(obj)) {
      const existing = this.heap.get(obj, prop)
      // Call setter if the prototype has an accessor descriptor
      if (existing?.__kind === 'accessor') {
        if (!existing.setter) throw new TypeError(`Cannot set property '${prop}': no setter`)
        return this._apply(existing.setter, [value], obj, node, env)
      }
      const old = this.heap.get(obj, prop)
      this.heap.set(obj, prop, value)
      this._emit(EventType.OBJECT_MUTATE, node, env, {
        objectId: obj.objectId, property: prop,
        oldValue: serializeValue(old), newValue: serializeValue(value),
      })
    } else {
      throw new TypeError(`Cannot set property '${prop}' on ${typeof obj}`)
    }
    return value
  }

  // ── Object / Array literals ────────────────────────────────────────────────

  _evalObject(node, env) {
    const ref = this.heap.allocate('Object', {})
    this._emit(EventType.OBJECT_CREATE, node, env, {
      objectId: ref.objectId, objectType: 'Object',
    })

    for (const prop of node.properties) {
      if (prop.type === 'SpreadElement') {
        const src = this._evalExpr(prop.argument, env)
        if (isRef(src)) {
          for (const k of this.heap.ownKeys(src)) {
            const v = this.heap.get(src, k)
            this.heap.set(ref, k, v)
          }
        }
        continue
      }
      const key = prop.computed
        ? String(this._evalExpr(prop.key, env))
        : String(prop.key.name ?? prop.key.value)
      const val = prop.shorthand ? env.lookup(key) : this._evalExpr(prop.value, env)
      this.heap.set(ref, key, val)
    }
    return ref
  }

  _evalArray(node, env) {
    const ref = this.heap.allocate('Array', { length: 0 })
    this._emit(EventType.OBJECT_CREATE, node, env, {
      objectId: ref.objectId, objectType: 'Array',
    })

    let idx = 0
    for (const el of node.elements) {
      if (!el) { idx++; continue }
      if (el.type === 'SpreadElement') {
        const src = this._evalExpr(el.argument, env)
        for (const item of this._toIterable(src)) {
          this.heap.set(ref, String(idx++), item)
        }
      } else {
        this.heap.set(ref, String(idx++), this._evalExpr(el, env))
      }
    }
    this.heap.set(ref, 'length', idx)
    return ref
  }

  // ── Function calls ─────────────────────────────────────────────────────────

  _evalCall(node, env) {
    // Optional chaining short-circuit
    if (node.optional) {
      const callee = (() => { try { return this._evalExpr(node.callee, env) } catch { return undefined } })()
      if (callee === null || callee === undefined) return undefined
    }

    let fn, thisVal

    // super() — call parent constructor body with the current this (in-place, no new object)
    if (node.callee.type === 'Super') {
      const currThis = (() => { try { return env.lookup('this') } catch { return undefined } })()
      const superCls = (() => { try { return env.lookup('__superClass') ?? env.lookup('__super__') } catch { return undefined } })()
      const args = this._evalArgs(node.arguments, env)
      if (superCls) {
        // Initialize parent instance fields first
        if (superCls.instanceFields?.length) {
          for (const field of superCls.instanceFields) {
            const fkey = field.private ? ('__priv_' + field.name) : field.name
            this.heap.set(currThis, fkey, field.init ?? undefined)
          }
        }
        const ctorFn = this.heap.get(superCls.protoRef, 'constructor')
        if (ctorFn?.__kind === 'function') {
          const { node: fnNode, closure } = ctorFn
          const fnEnv = closure.extend('function')
          fnEnv.define('this', currThis, 'const')
          if (superCls.superCls) fnEnv.define('__superClass', superCls.superCls, 'const')
          this._bindParams(fnNode.params, args, fnEnv)
          if (fnNode.body.type === 'BlockStatement') this._hoistDeclarations(fnNode.body.body, fnEnv)
          const done = this._evalBody(fnNode.body.body, fnEnv)
          if (done instanceof ThrowSignal) throw new Thrown(done.value)
        } else if (this._errorKind(superCls)) {
          this.heap.set(currThis, 'message', args[0] === undefined ? '' : String(args[0]))
        }
      }
      return undefined
    }

    if (node.callee.type === 'MemberExpression') {
      // super.method() — dispatch to parent prototype method with current this
      if (node.callee.object.type === 'Super') {
        const prop = node.callee.computed
          ? String(this._evalExpr(node.callee.property, env))
          : node.callee.property.name
        const superCls = (() => { try { return env.lookup('__superClass') ?? env.lookup('__super__') } catch { return undefined } })()
        thisVal = (() => { try { return env.lookup('this') } catch { return undefined } })()
        fn = superCls ? this.heap.get(superCls.protoRef, prop) : undefined
        const args = this._evalArgs(node.arguments, env)
        return this._apply(fn, args, thisVal, node, env)
      }

      thisVal = this._evalExpr(node.callee.object, env)
      const calleeIsPrivate = !node.callee.computed && node.callee.property.type === 'PrivateIdentifier'
      const prop = calleeIsPrivate
        ? ('__priv_' + node.callee.property.name)
        : node.callee.computed
          ? String(this._evalExpr(node.callee.property, env))
          : node.callee.property.name
      if (thisVal?.__kind === 'class') {
        // Static method call: Animal.create(...)
        fn = thisVal.staticMethods?.['static:' + (calleeIsPrivate ? node.callee.property.name : prop)]
          ?? thisVal[prop]
      } else if (isRef(thisVal)) {
        fn = this.heap.get(thisVal, prop)
        // Accessor in call position: invoke getter to get the function, then call it
        if (fn?.__kind === 'accessor') fn = fn.getter ? this._apply(fn.getter, [], thisVal, node, env) : undefined
        if (fn === undefined) fn = this._primitiveGet(thisVal, prop)
      } else if (thisVal instanceof RegExp) {
        fn = this._primitiveGet(thisVal, prop)
      } else if (typeof thisVal === 'object' && thisVal !== null) {
        fn = thisVal[prop] ?? this._primitiveGet(thisVal, prop)
      } else {
        fn = this._primitiveGet(thisVal, prop)
      }
    } else {
      fn = this._evalExpr(node.callee, env)
      thisVal = null
    }

    const args = this._evalArgs(node.arguments, env)
    return this._apply(fn, args, thisVal, node, env)
  }

  _evalNew(node, env) {
    const cls  = this._evalExpr(node.callee, env)
    const args = this._evalArgs(node.arguments, env)
    return this._construct(cls, args, node, env)
  }

  _evalArgs(argNodes, env) {
    const args = []
    for (const a of argNodes) {
      if (a.type === 'SpreadElement') {
        for (const item of this._toIterable(this._evalExpr(a.argument, env))) args.push(item)
      } else {
        args.push(this._evalExpr(a, env))
      }
    }
    return args
  }

  _apply(fn, args, thisVal, callNode, callerEnv) {
    if (!fn) throw new TypeError(`${this._nodeSource(callNode?.callee)} is not a function`)

    if (fn?.__kind === 'native') {
      const name = fn.name ?? '(native)'
      this._emit(EventType.FUNCTION_CALL, callNode, callerEnv, {
        functionName: name, args: args.map(serializeValue), native: true,
      })
      const result = fn.fn(thisVal, args, this)
      this._emit(EventType.FUNCTION_RETURN, callNode, callerEnv, {
        functionName: name, returnValue: serializeValue(result), native: true,
      })
      return result
    }

    if (fn?.__kind === 'class') return this._construct(fn, args, callNode, callerEnv)

    if (fn?.__kind !== 'function') throw new TypeError(`Value is not a function`)

    if (this.callStack.length >= this.limits.maxRecursionDepth) {
      throw new ExecutionLimitError(
        'recursion',
        `Recursion limit (${this.limits.maxRecursionDepth} frames) reached`,
      )
    }

    const { node: fnNode, closure, name } = fn
    const fnName = name ?? fnNode.id?.name ?? '(anonymous)'

    // Build function scope
    const fnEnv = closure.extend('function')
    fnEnv.name = 'function'

    // Bind `this`
    if (fnNode.type !== 'ArrowFunctionExpression') {
      fnEnv.define('this', thisVal ?? undefined, 'const')
    }

    // Bind parameters
    this._bindParams(fnNode.params, args, fnEnv)

    // Hoist vars/functions inside the function body
    if (fnNode.body.type === 'BlockStatement') {
      this._hoistDeclarations(fnNode.body.body, fnEnv)
    }

    this.callStack.push({ name: fnName, env: fnEnv, line: callNode?.loc?.start?.line })
    // Use fnEnv (not callerEnv) so the new frame's locals include bound params.
    // callerEnv stops the walk immediately when the caller is global scope,
    // making all params invisible at the FUNCTION_CALL event.
    this._emit(EventType.FUNCTION_CALL, callNode, fnEnv, {
      functionName: fnName,
      args: args.map(serializeValue),
    })
    this._emit(EventType.SCOPE_ENTER, fnNode, fnEnv, { scopeId: fnEnv.id })

    let result
    if (fnNode.body.type !== 'BlockStatement') {
      // Arrow function with expression body
      result = this._evalExpr(fnNode.body, fnEnv)
    } else {
      result = this._evalBody(fnNode.body.body, fnEnv)
    }

    const returnValue = result instanceof ReturnSignal
      ? result.value
      : fnNode.body.type !== 'BlockStatement'
        ? result   // expression-body arrow: result is the return value directly
        : undefined
    this._emit(EventType.SCOPE_EXIT, fnNode, fnEnv, { scopeId: fnEnv.id })
    this.callStack.pop()
    this._emit(EventType.FUNCTION_RETURN, callNode, callerEnv, {
      functionName: fnName, returnValue: serializeValue(returnValue),
    })

    if (result instanceof ThrowSignal) throw new Thrown(result.value)
    return returnValue
  }

  _construct(cls, args, callNode, callerEnv) {
    if (cls?.__kind !== 'class') throw new TypeError(`${cls?.name ?? 'Value'} is not a constructor`)

    // Native constructors (Array, Map, Set, etc.) provide their own __construct
    if (cls.__construct?.__kind === 'native') {
      const result = cls.__construct.fn(null, args, this)
      this._emit(EventType.OBJECT_CREATE, callNode, callerEnv, {
        objectId: result?.objectId, objectType: cls.name,
      })
      return result
    }

    const instance = this.heap.allocate(cls.name, {}, cls.__protoId)
    this._emit(EventType.OBJECT_CREATE, callNode, callerEnv, {
      objectId: instance.objectId, objectType: cls.name,
    })

    const errorKind = this._errorKind(cls)
    if (errorKind) {
      this.heap.objects.get(instance.objectId).errorKind = errorKind
      this.heap.set(instance, 'name', errorKind)
      this.heap.set(instance, 'message', args[0] === undefined ? '' : String(args[0]))
    }

    // Initialize class fields (public and private) before constructor runs
    if (cls.instanceFields?.length) {
      for (const field of cls.instanceFields) {
        const key = field.private ? ('__priv_' + field.name) : field.name
        this.heap.set(instance, key, field.init ?? undefined)
      }
    }

    // Find and call constructor
    const ctorFn = this.heap.get(cls.protoRef, 'constructor')
    if (ctorFn?.__kind === 'function') {
      const { node: fnNode, closure } = ctorFn
      const fnEnv = closure.extend('function')
      fnEnv.name = 'function'
      fnEnv.define('this', instance, 'const')

      // Support super()
      if (cls.superCls) {
        fnEnv.define('__super__', cls.superCls, 'const')
      }

      this._bindParams(fnNode.params, args, fnEnv)
      this._hoistDeclarations(fnNode.body.body, fnEnv)
      this.callStack.push({ name: `new ${cls.name}`, env: fnEnv })
      this._emit(EventType.FUNCTION_CALL, callNode, fnEnv, {
        functionName: `new ${cls.name}`, args: args.map(serializeValue),
      })
      const done = this._evalBody(fnNode.body.body, fnEnv)
      this.callStack.pop()
      if (done instanceof ThrowSignal) throw new Thrown(done.value)
      this._emit(EventType.FUNCTION_RETURN, callNode, callerEnv, {
        functionName: `new ${cls.name}`, returnValue: serializeValue(instance),
      })
    }

    return instance
  }

  _bindParams(params, args, env) {
    let argIdx = 0
    for (const param of params) {
      if (param.type === 'RestElement') {
        const rest = args.slice(argIdx)
        const ref  = this.heap.allocate('Array', { length: rest.length })
        rest.forEach((v, i) => this.heap.set(ref, String(i), v))
        env.define(param.argument.name, ref, 'let')
        break
      }
      const val = args[argIdx] !== undefined
        ? args[argIdx]
        : (param.type === 'AssignmentPattern' ? this._evalExpr(param.right, env) : undefined)
      const target = param.type === 'AssignmentPattern' ? param.left : param
      if (target.type === 'Identifier') {
        env.define(target.name, val, 'let')
      } else {
        for (const [name, item] of this._destructure(target, val, env, 'let')) {
          env.define(name, item, 'let')
        }
      }
      argIdx++
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  _makeFunction(node, env, name) {
    return {
      __kind:  'function',
      name:    name ?? node.id?.name ?? null,
      node,
      closure: env,
    }
  }

  _destructure(pattern, value, env, kind) {
    const pairs = []
    if (pattern.type === 'Identifier') {
      pairs.push([pattern.name, value])
    } else if (pattern.type === 'ArrayPattern') {
      const items = this._toIterable(value)
      pattern.elements.forEach((el, i) => {
        if (!el) return
        if (el.type === 'RestElement') {
          const rest = items.slice(i)
          const ref  = this.heap.allocate('Array', { length: rest.length })
          rest.forEach((v, j) => this.heap.set(ref, String(j), v))
          pairs.push([el.argument.name, ref])
        } else if (el.type === 'AssignmentPattern') {
          const v = items[i] !== undefined ? items[i] : this._evalExpr(el.right, env)
          pairs.push(...this._destructure(el.left, v, env, kind))
        } else {
          pairs.push(...this._destructure(el, items[i], env, kind))
        }
      })
    } else if (pattern.type === 'ObjectPattern') {
      for (const prop of pattern.properties) {
        if (prop.type === 'RestElement') {
          const used = new Set(pattern.properties.filter(p => p.type !== 'RestElement').map(p => p.key.name))
          const rest = this.heap.allocate('Object', {})
          if (isRef(value)) {
            for (const k of this.heap.ownKeys(value)) {
              if (!used.has(k)) this.heap.set(rest, k, this.heap.get(value, k))
            }
          }
          pairs.push([prop.argument.name, rest])
        } else {
          const key = prop.computed ? this._evalExpr(prop.key, env) : prop.key.name ?? prop.key.value
          const v   = isRef(value) ? this.heap.get(value, String(key)) : value?.[key]
          const actual = (v === undefined && prop.value?.type === 'AssignmentPattern')
            ? this._evalExpr(prop.value.right, env) : v
          pairs.push(...this._destructure(prop.value?.type === 'AssignmentPattern' ? prop.value.left : (prop.value ?? prop.key), actual, env, kind))
        }
      }
    }
    return pairs
  }

  _assignLoopVar(node, value, env) {
    if (node.type === 'VariableDeclaration') {
      const pairs = this._destructure(node.declarations[0].id, value, env, node.kind)
      for (const [n, v] of pairs) {
        if (node.kind === 'var') env.functionScope().define(n, v, 'var')
        else env.define(n, v, node.kind)
      }
    } else {
      this._doAssign(node, value, env)
    }
  }

  _toIterable(value) {
    if (isRef(value)) {
      const len = this.heap.get(value, 'length')
      if (len !== undefined) {
        const items = []
        for (let i = 0; i < len; i++) items.push(this.heap.get(value, String(i)))
        return items
      }

      // Objects can provide the same iterator protocol learners use in real
      // JavaScript. Symbol.iterator is represented by the stable @@iterator
      // key inside the educational heap so it survives serialization.
      const iteratorFactory = this.heap.get(value, '@@iterator')
      if (iteratorFactory?.__kind === 'function' || iteratorFactory?.__kind === 'native') {
        const iterator = this._apply(iteratorFactory, [], value, null, new Environment(null))
        const next = isRef(iterator)
          ? this.heap.get(iterator, 'next')
          : iterator?.next ?? (iterator?.__kind === 'native' ? iterator : undefined)
        if (next?.__kind === 'function' || next?.__kind === 'native') {
          const items = []
          for (let i = 0; i < this.limits.maxSteps; i++) {
            const result = this._apply(next, [], iterator, null, new Environment(null))
            const done = isRef(result) ? this.heap.get(result, 'done') : result?.done
            if (done) return items
            items.push(isRef(result) ? this.heap.get(result, 'value') : result?.value)
          }
          throw new ExecutionLimitError('steps', `Iterator limit (${this.limits.maxSteps}) reached — possible infinite iterator`)
        }
      }
      return this.heap.ownKeys(value).map(k => this.heap.get(value, k))
    }
    if (typeof value === 'string') return [...value]
    if (value?.[Symbol.iterator]) return [...value]
    return []
  }

  // A plain JavaScript array (or null) as an array on the interpreter's heap.
  _toHeapArray(items) {
    if (items == null) return null
    const ref = this.heap.allocate('Array', { length: 0 })
    items.forEach((v, i) => this.heap.set(ref, String(i), v))
    this.heap.set(ref, 'length', items.length)
    return ref
  }

  // Primitive property access (strings, numbers, arrays).
  _primitiveGet(value, prop) {
    if (value instanceof RegExp) {
      if (prop === 'test') return { __kind: 'native', name: 'RegExp.test', fn: (t, [s]) => t.test(String(s)) }
      if (prop === 'exec') return { __kind: 'native', name: 'RegExp.exec', fn: (t, [s]) => this._toHeapArray(t.exec(String(s))) }
      return value[prop]
    }
    if (typeof value === 'string') {
      if (prop === 'length') return value.length
      if (prop === 'split')  return { __kind: 'native', name: 'String.split', fn: (t, [sep]) => {
        const parts = t.split(sep ?? '')
        const ref   = this.heap.allocate('Array', { length: 0 })
        parts.forEach((p, i) => this.heap.set(ref, String(i), p))
        this.heap.set(ref, 'length', parts.length)
        return ref
      }}
      if (prop === 'includes') return { __kind: 'native', name: 'String.includes', fn: (t, [s, p]) => t.includes(s, p) }
      if (prop === 'indexOf')  return { __kind: 'native', name: 'String.indexOf',  fn: (t, [s, p]) => t.indexOf(s, p) }
      if (prop === 'lastIndexOf') return { __kind: 'native', name: 'String.lastIndexOf', fn: (t, [s, p]) => t.lastIndexOf(s, p) }
      if (prop === 'slice')    return { __kind: 'native', name: 'String.slice',    fn: (t, [s, e]) => t.slice(s, e) }
      if (prop === 'toUpperCase') return { __kind: 'native', name: 'String.toUpperCase', fn: (t) => t.toUpperCase() }
      if (prop === 'toLowerCase') return { __kind: 'native', name: 'String.toLowerCase', fn: (t) => t.toLowerCase() }
      if (prop === 'trim')        return { __kind: 'native', name: 'String.trim',        fn: (t) => t.trim() }
      if (prop === 'trimStart')   return { __kind: 'native', name: 'String.trimStart',   fn: (t) => t.trimStart() }
      if (prop === 'trimEnd')     return { __kind: 'native', name: 'String.trimEnd',     fn: (t) => t.trimEnd() }
      if (prop === 'padStart')    return { __kind: 'native', name: 'String.padStart',    fn: (t, [len, fill]) => t.padStart(len, fill) }
      if (prop === 'padEnd')      return { __kind: 'native', name: 'String.padEnd',      fn: (t, [len, fill]) => t.padEnd(len, fill) }
      if (prop === 'repeat')      return { __kind: 'native', name: 'String.repeat',      fn: (t, [n]) => t.repeat(n) }
      if (prop === 'startsWith')  return { __kind: 'native', name: 'String.startsWith',  fn: (t, [s, p]) => t.startsWith(s, p) }
      if (prop === 'endsWith')    return { __kind: 'native', name: 'String.endsWith',    fn: (t, [s, p]) => t.endsWith(s, p) }
      if (prop === 'replace')     return { __kind: 'native', name: 'String.replace',     fn: (t, [s, r]) => t.replace(s, r) }
      if (prop === 'replaceAll')  return { __kind: 'native', name: 'String.replaceAll',  fn: (t, [s, r]) => t.replaceAll(s, r) }
      if (prop === 'localeCompare') return { __kind: 'native', name: 'String.localeCompare', fn: (t, [s, l, o]) => t.localeCompare(s, l, o) }
      if (prop === 'match')       return { __kind: 'native', name: 'String.match',       fn: (t, [r]) => this._toHeapArray(t.match(r)) }
      if (prop === 'charAt')   return { __kind: 'native', name: 'String.charAt',   fn: (t, [i]) => t.charAt(i) }
      if (prop === 'charCodeAt') return { __kind: 'native', name: 'String.charCodeAt', fn: (t, [i]) => t.charCodeAt(i) }
      if (!isNaN(prop))        return value[prop]
      return undefined
    }
    if (typeof value === 'number') {
      if (prop === 'toFixed')     return { __kind: 'native', name: 'Number.toFixed',     fn: (t, [d]) => t.toFixed(d ?? 0) }
      if (prop === 'toPrecision') return { __kind: 'native', name: 'Number.toPrecision', fn: (t, [p]) => t.toPrecision(p) }
      if (prop === 'toString')    return { __kind: 'native', name: 'Number.toString',    fn: (t, [r]) => t.toString(r) }
      return undefined
    }
    if (isRef(value)) {
      if (prop === 'length') return this.heap.get(value, 'length')
      if (prop === 'toString') return { __kind: 'native', name: 'Object.toString', fn: (t) => this._text(t) }
      if (!this._isList(value)) return undefined
      if (prop === 'push')    return this._arrayMethod('push', value)
      if (prop === 'pop')     return this._arrayMethod('pop', value)
      if (prop === 'shift')   return this._arrayMethod('shift', value)
      if (prop === 'unshift') return this._arrayMethod('unshift', value)
      if (prop === 'map')     return this._arrayMethod('map', value)
      if (prop === 'filter')  return this._arrayMethod('filter', value)
      if (prop === 'reduce')       return this._arrayMethod('reduce', value)
      if (prop === 'reduceRight')  return this._arrayMethod('reduceRight', value)
      if (prop === 'forEach') return this._arrayMethod('forEach', value)
      if (prop === 'find')    return this._arrayMethod('find', value)
      if (prop === 'findIndex') return this._arrayMethod('findIndex', value)
      if (prop === 'some')    return this._arrayMethod('some', value)
      if (prop === 'every')   return this._arrayMethod('every', value)
      if (prop === 'includes') return this._arrayMethod('includes', value)
      if (prop === 'at')      return this._arrayMethod('at', value)
      if (prop === 'indexOf') return this._arrayMethod('indexOf', value)
      if (prop === 'join')    return this._arrayMethod('join', value)
      if (prop === 'slice')   return this._arrayMethod('slice', value)
      if (prop === 'splice')  return this._arrayMethod('splice', value)
      if (prop === 'sort')    return this._arrayMethod('sort', value)
      if (prop === 'reverse') return this._arrayMethod('reverse', value)
      if (prop === 'flat')    return this._arrayMethod('flat', value)
      if (prop === 'flatMap') return this._arrayMethod('flatMap', value)
      if (prop === 'concat')  return this._arrayMethod('concat', value)
      if (prop === 'fill')    return this._arrayMethod('fill', value)
      if (prop === 'keys')    return this._arrayMethod('keys', value)
      if (prop === 'values')  return this._arrayMethod('values', value)
      if (prop === 'entries') return this._arrayMethod('entries', value)
    }
    return undefined
  }

  _arrayMethod(name, arrRef) {
    return {
      __kind: 'native', name: `Array.${name}`,
      fn: (t, args, interp) => {
        const items = () => {
          const len = this.heap.get(arrRef, 'length') ?? 0
          const arr = []
          for (let i = 0; i < len; i++) arr.push(this.heap.get(arrRef, String(i)))
          return arr
        }
        const setItems = (arr) => {
          const old = this.heap.get(arrRef, 'length') ?? 0
          for (let i = 0; i < Math.max(old, arr.length); i++) {
            if (i < arr.length) this.heap.set(arrRef, String(i), arr[i])
            else this.heap.deleteProperty(arrRef, String(i))
          }
          this.heap.set(arrRef, 'length', arr.length)
        }
        const mkArr = (arr) => {
          const ref = this.heap.allocate('Array', { length: arr.length })
          arr.forEach((v, i) => this.heap.set(ref, String(i), v))
          return ref
        }
        const callCb = (cb, cbArgs) => {
          if (cb?.__kind === 'function' || cb?.__kind === 'native') return interp._apply(cb, cbArgs, null, null, new Environment(null))
          return undefined
        }
        const cur = items()

        switch (name) {
          case 'push': {
            const newItems = [...cur, ...args]
            setItems(newItems)
            return newItems.length
          }
          case 'pop': {
            const v = cur.pop(); setItems(cur); return v
          }
          case 'shift': {
            const v = cur.shift(); setItems(cur); return v
          }
          case 'unshift': {
            const newItems = [...args, ...cur]; setItems(newItems); return newItems.length
          }
          case 'map':    return mkArr(cur.map((v, i) => callCb(args[0], [v, i, arrRef])))
          case 'filter': return mkArr(cur.filter((v, i) => callCb(args[0], [v, i, arrRef])))
          case 'reduce': {
            let acc = args.length > 1 ? args[1] : cur[0]
            const start = args.length > 1 ? 0 : 1
            for (let i = start; i < cur.length; i++) acc = callCb(args[0], [acc, cur[i], i, arrRef])
            return acc
          }
          case 'reduceRight': {
            let acc = args.length > 1 ? args[1] : cur[cur.length - 1]
            const end = args.length > 1 ? cur.length - 1 : cur.length - 2
            for (let i = end; i >= 0; i--) acc = callCb(args[0], [acc, cur[i], i, arrRef])
            return acc
          }
          case 'flat': {
            const depth2 = args[0] ?? 1
            const flatten2 = (arr, d) => d > 0 ? arr.flatMap(v => isRef(v) ? flatten2(this._toIterable(v), d - 1) : [v]) : arr
            return mkArr(flatten2(cur, depth2))
          }
          case 'flatMap': return mkArr(cur.flatMap((v, i) => {
            const res = callCb(args[0], [v, i, arrRef])
            return isRef(res) ? this._toIterable(res) : [res]
          }))
          case 'forEach': cur.forEach((v, i) => callCb(args[0], [v, i, arrRef])); return undefined
          case 'find':    return cur.find((v, i) => callCb(args[0], [v, i, arrRef]))
          case 'findIndex': return cur.findIndex((v, i) => callCb(args[0], [v, i, arrRef]))
          case 'some':    return cur.some((v, i) => callCb(args[0], [v, i, arrRef]))
          case 'every':   return cur.every((v, i) => callCb(args[0], [v, i, arrRef]))
          case 'includes': return cur.includes(args[0], args[1])
          case 'at': { const i = Math.trunc(args[0] ?? 0); return cur[i < 0 ? cur.length + i : i] }
          case 'indexOf':  return cur.indexOf(args[0], args[1])
          case 'join':     return cur.map(v => v == null ? '' : this._text(v)).join(args[0] ?? ',')
          case 'slice':    return mkArr(cur.slice(args[0], args[1]))
          case 'splice': {
            const spliced = cur.splice(args[0], args[1] ?? cur.length, ...args.slice(2))
            setItems(cur)
            return mkArr(spliced)
          }
          case 'sort': {
            const sorted = args[0]
              ? cur.sort((a, b) => callCb(args[0], [a, b]))
              : cur.sort()
            setItems(sorted); return arrRef
          }
          case 'reverse': { cur.reverse(); setItems(cur); return arrRef }
          case 'concat':  return mkArr([...cur, ...args.flatMap(a => isRef(a) ? items.call({heap: this.heap, arrRef: a}) : [a])])
          case 'fill': {
            const filled = cur.fill(args[0], args[1], args[2])
            setItems(filled); return arrRef
          }
          case 'flat': {
            const depth = args[0] ?? 1
            const flat = (arr, d) => d > 0 ? arr.flatMap(v => isRef(v) ? flat(this._toIterable(v), d - 1) : [v]) : arr
            return mkArr(flat(cur, depth))
          }
          case 'keys':    return this._toIterator([...cur.keys()])
          case 'values':  return this._toIterator(cur)
          case 'entries': return this._toIterator(cur.map((v, i) => mkArr([i, v])))
          default:        return undefined
        }
      },
    }
  }

  _toIterator(items) {
    let i = 0
    return {
      __kind: 'native', name: 'Iterator',
      fn: () => ({ done: i >= items.length, value: items[i++] }),
      [Symbol.iterator]() { return { next: this.fn } },
    }
  }

  // ── Globals ────────────────────────────────────────────────────────────────

  _installGlobals(env) {
    const self = this

    env.define('undefined', undefined, 'const')
    env.define('null',      null,      'const')
    env.define('true',      true,      'const')
    env.define('false',     false,     'const')
    env.define('Infinity',  Infinity,  'const')
    env.define('NaN',       NaN,       'const')

    // A stable, serializable stand-in is sufficient for computed iterator
    // properties such as [Symbol.iterator] in learner code.
    env.define('Symbol', {
      __kind: 'native', name: 'Symbol',
      iterator: '@@iterator',
    }, 'const')

    env.define('console', { __kind: 'native', name: 'console', fn: null }, 'const')

    const native = (name, fn) => ({ __kind: 'native', name, fn })

    env.define('console', {
      __kind: 'native', name: 'console',
      log:   native('console.log',   (_, args) => { const line = args.map(a => self._display(a)).join(' '); self._pushOutput(line); return undefined }),
      warn:  native('console.warn',  (_, args) => { const line = args.map(a => self._display(a)).join(' '); self._pushOutput('[warn] ' + line); return undefined }),
      error: native('console.error', (_, args) => { const line = args.map(a => self._display(a)).join(' '); self._pushOutput('[error] ' + line); return undefined }),
    }, 'const')

    // prompt(message) answers with the next line of the Input box. The message and the
    // answer are printed as one line, the way a terminal shows a question and what was
    // typed. With no input left it returns null, as a browser does when the dialog is cancelled.
    env.define('prompt', native('prompt', (_, [message]) => {
      const answer = self.stdin.length ? self.stdin.shift() : null
      if (answer !== null) self.inputRead.push(answer)
      const question = message === undefined ? '' : String(message)
      if (question || answer !== null) self._pushOutput(question + (answer ?? ''))
      return answer
    }), 'const')

    // Override MemberExpression lookup for console.log etc.
    env.define('__console_log__', native('console.log', (_, args) => {
      const line = args.map(a => self._display(a)).join(' ')
      self._pushOutput(line)
      return undefined
    }), 'const')

    env.define('Math', {
      __kind: 'native', name: 'Math',
      abs:   native('Math.abs',   (_, [x]) => Math.abs(x)),
      ceil:  native('Math.ceil',  (_, [x]) => Math.ceil(x)),
      floor: native('Math.floor', (_, [x]) => Math.floor(x)),
      round: native('Math.round', (_, [x]) => Math.round(x)),
      sqrt:  native('Math.sqrt',  (_, [x]) => Math.sqrt(x)),
      pow:   native('Math.pow',   (_, [x, y]) => Math.pow(x, y)),
      max:   native('Math.max',   (_, args) => Math.max(...args)),
      min:   native('Math.min',   (_, args) => Math.min(...args)),
      log:   native('Math.log',   (_, [x]) => Math.log(x)),
      log2:  native('Math.log2',  (_, [x]) => Math.log2(x)),
      random: native('Math.random', () => Math.random()),
      // The rest of the standard one- and two-number functions, so maths programs step through too.
      ...Object.fromEntries(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
        'exp', 'expm1', 'log10', 'log1p', 'cbrt', 'sign', 'trunc', 'fround', 'clz32']
        .map(name => [name, native(`Math.${name}`, (_, [x]) => Math[name](x))])),
      atan2: native('Math.atan2', (_, [y, x]) => Math.atan2(y, x)),
      imul:  native('Math.imul',  (_, [a, b]) => Math.imul(a, b)),
      hypot: native('Math.hypot', (_, args) => Math.hypot(...args)),
      PI:    Math.PI,
      E:     Math.E,
      SQRT2: Math.SQRT2, SQRT1_2: Math.SQRT1_2, LN2: Math.LN2, LN10: Math.LN10, LOG2E: Math.LOG2E, LOG10E: Math.LOG10E,
    }, 'const')

    env.define('Number', {
      __kind: 'native', name: 'Number',
      fn: (_, [val]) => {
        if (val === undefined) return NaN
        if (val === null) return 0
        if (isRef(val)) return NaN
        return Number(val)
      },
      isInteger:  native('Number.isInteger',  (_, [x]) => Number.isInteger(x)),
      isFinite:   native('Number.isFinite',   (_, [x]) => Number.isFinite(x)),
      isNaN:      native('Number.isNaN',      (_, [x]) => Number.isNaN(x)),
      parseInt:   native('Number.parseInt',   (_, [x, r]) => parseInt(x, r)),
      parseFloat: native('Number.parseFloat', (_, [x]) => parseFloat(x)),
      MAX_SAFE_INTEGER: Number.MAX_SAFE_INTEGER,
      MIN_SAFE_INTEGER: Number.MIN_SAFE_INTEGER,
    }, 'const')

    env.define('String', {
      __kind: 'native', name: 'String',
      fn: (_, [val]) => {
        return self._text(val)
      },
      fromCharCode: native('String.fromCharCode', (_, args) => String.fromCharCode(...args)),
    }, 'const')

    env.define('Array', {
      __kind: 'class', name: 'Array', __protoId: null, protoRef: null, superCls: null,
      staticMethods: {},
      isArray: native('Array.isArray', (_, [x]) => isRef(x) && self.heap.objects.get(x.objectId)?.type === 'Array'),
      from:    native('Array.from',    (_, [x, mapFn], interp) => {
        const items = self._toIterable(x)
        const ref = self.heap.allocate('Array', { length: items.length })
        const callable = mapFn?.__kind === 'function' || mapFn?.__kind === 'native'
        items.forEach((v, i) => {
          const mapped = callable
            ? interp._apply(mapFn, [v, i], null, null, new Environment(null))
            : v
          self.heap.set(ref, String(i), mapped)
        })
        return ref
      }),
      of:      native('Array.of',      (_, args) => {
        const ref = self.heap.allocate('Array', { length: args.length })
        args.forEach((v, i) => self.heap.set(ref, String(i), v))
        return ref
      }),
      __construct: native('new Array', (_, args) => {
        // new Array(size) — create sparse array of given length
        if (args.length === 1 && typeof args[0] === 'number') {
          const size = args[0]
          const ref = self.heap.allocate('Array', { length: size })
          for (let i = 0; i < size; i++) self.heap.set(ref, String(i), undefined)
          return ref
        }
        // new Array(a, b, c, ...) — array literal shorthand
        const ref = self.heap.allocate('Array', { length: args.length })
        args.forEach((v, i) => self.heap.set(ref, String(i), v))
        return ref
      }),
    }, 'const')

    env.define('Object', {
      __kind: 'native', name: 'Object',
      keys:    native('Object.keys',    (_, [r]) => { const ref = self.heap.allocate('Array', {}); const ks = isRef(r) ? self.heap.ownKeys(r) : Object.keys(r ?? {}); ks.forEach((k, i) => self.heap.set(ref, String(i), k)); self.heap.set(ref, 'length', ks.length); return ref }),
      values:  native('Object.values',  (_, [r]) => { const ref = self.heap.allocate('Array', {}); const vs = isRef(r) ? self.heap.ownKeys(r).map(k => self.heap.get(r, k)) : Object.values(r ?? {}); vs.forEach((v, i) => self.heap.set(ref, String(i), v)); self.heap.set(ref, 'length', vs.length); return ref }),
      assign:  native('Object.assign',  (_, [target, ...srcs]) => { for (const s of srcs) { if (isRef(s)) self.heap.ownKeys(s).forEach(k => self.heap.set(target, k, self.heap.get(s, k))) } return target }),
      entries: native('Object.entries', (_, [r]) => { const ref = self.heap.allocate('Array', {}); const entries = isRef(r) ? self.heap.ownKeys(r).map(k => [k, self.heap.get(r, k)]) : Object.entries(r ?? {}); entries.forEach(([k, v], i) => { const pair = self.heap.allocate('Array', { '0': k, '1': v, length: 2 }); self.heap.set(ref, String(i), pair) }); self.heap.set(ref, 'length', entries.length); return ref }),
      fromEntries: native('Object.fromEntries', (_, [entries]) => {
        const ref = self.heap.allocate('Object', {})
        for (const pair of self._toIterable(entries)) {
          const [key, value] = self._toIterable(pair)
          self.heap.set(ref, String(key), value)
        }
        return ref
      }),
      freeze:  native('Object.freeze',  (_, [r]) => r),
      create:  native('Object.create',  (_, [proto]) => self.heap.allocate('Object', {}, isRef(proto) ? proto.objectId : null)),
    }, 'const')

    env.define('parseInt',   native('parseInt',   (_, [x, r]) => parseInt(x, r)), 'const')
    env.define('parseFloat', native('parseFloat', (_, [x]) => parseFloat(x)), 'const')
    env.define('isNaN',      native('isNaN',      (_, [x]) => isNaN(x)), 'const')
    env.define('isFinite',   native('isFinite',   (_, [x]) => isFinite(x)), 'const')

    env.define('JSON', {
      __kind: 'native', name: 'JSON',
      stringify: native('JSON.stringify', (_, [val]) => {
        function toJs(v) {
          if (v === null || v === undefined || typeof v !== 'object') return v
          if (isRef(v)) {
            const obj = self.heap.objects.get(v.objectId)
            if (!obj) return undefined
            if (obj.type === 'Array') {
              const len = self.heap.get(v, 'length') ?? 0
              const arr = []
              for (let i = 0; i < len; i++) arr.push(toJs(self.heap.get(v, String(i))))
              return arr
            }
            const out = {}
            for (const k of self.heap.ownKeys(v)) out[k] = toJs(self.heap.get(v, k))
            return out
          }
          return v
        }
        return JSON.stringify(toJs(val))
      }),
      parse: native('JSON.parse', (_, [s]) => {
        const parsed = JSON.parse(s)
        function fromJs(v) {
          if (v === null || typeof v !== 'object') return v
          if (Array.isArray(v)) {
            const ref = self.heap.allocate('Array', { length: v.length })
            v.forEach((item, i) => self.heap.set(ref, String(i), fromJs(item)))
            return ref
          }
          const ref = self.heap.allocate('Object', {})
          Object.entries(v).forEach(([k, val]) => self.heap.set(ref, k, fromJs(val)))
          return ref
        }
        return fromJs(parsed)
      }),
    }, 'const')
    env.define('String',     env.lookup('String'), 'const')
    env.define('typeof',     undefined, 'const')

    // Make Map and Set available as native wrappers
    env.define('Map', {
      __kind: 'class', name: 'Map', __protoId: null, protoRef: null, superCls: null,
      staticMethods: {},
      __construct: native('new Map', (_, args, interp) => {
        const ref = self.heap.allocate('Map', {})
        self.heap.set(ref, '__mapData__', self.heap.allocate('Array', { length: 0 }))
        self.heap.set(ref, 'size', 0)
        self._installMapMethods(ref)
        if (args.length > 0 && args[0] != null) {
          const setFn = self.heap.get(ref, 'set')
          for (const pair of self._toIterable(args[0])) {
            const [key, value] = self._toIterable(pair)
            interp._apply(setFn, [key, value], ref, null, new Environment(null))
          }
        }
        return ref
      }),
    }, 'const')

    env.define('Boolean', native('Boolean', (_, [x]) => (isRef(x) ? true : Boolean(x))), 'const')
    for (const kind of ['Error', 'TypeError', 'RangeError', 'SyntaxError']) {
      env.define(kind, {
        __kind: 'class', name: kind, errorKind: kind, __protoId: null, protoRef: null, superCls: null,
        staticMethods: {},
        __construct: native(`new ${kind}`, (_, [message]) => {
          const ref = self.heap.allocate(kind, {})
          self.heap.objects.get(ref.objectId).errorKind = kind
          self.heap.set(ref, 'name', kind)
          self.heap.set(ref, 'message', message === undefined ? '' : String(message))
          return ref
        }),
      }, 'const')
    }

    env.define('Set', {
      __kind: 'class', name: 'Set', __protoId: null, protoRef: null, superCls: null,
      staticMethods: {},
      __construct: native('new Set', (_, args, interp) => {
        const ref = self.heap.allocate('Set', {})
        self._installSetMethods(ref)
        if (args.length > 0 && args[0] != null) {
          const addFn = self.heap.get(ref, 'add')
          const iterable = args[0]
          const len = isRef(iterable) ? (self.heap.get(iterable, 'length') ?? 0) : 0
          for (let i = 0; i < len; i++) {
            const v = self.heap.get(iterable, String(i))
            interp._apply(addFn, [v], ref, null, new Environment(null))
          }
        }
        return ref
      }),
    }, 'const')
  }

  _installMapMethods(ref) {
    const self = this
    const store = new Map() // JS-side storage for this Map instance
    const native = (name, fn) => ({ __kind: 'native', name, fn })
    this.heap.set(ref, 'set',     native('Map.set',     (_, [k, v]) => { store.set(k, v); self.heap.set(ref, 'size', store.size); return ref }))
    this.heap.set(ref, 'get',     native('Map.get',     (_, [k])    => store.get(k)))
    this.heap.set(ref, 'has',     native('Map.has',     (_, [k])    => store.has(k)))
    this.heap.set(ref, 'delete',  native('Map.delete',  (_, [k])    => { const r = store.delete(k); self.heap.set(ref, 'size', store.size); return r }))
    this.heap.set(ref, 'clear',   native('Map.clear',   () => { store.clear(); self.heap.set(ref, 'size', 0) }))
    this.heap.set(ref, 'keys',    native('Map.keys',    () => self._toIterator([...store.keys()])))
    this.heap.set(ref, 'values',  native('Map.values',  () => self._toIterator([...store.values()])))
    this.heap.set(ref, 'entries', native('Map.entries', () => self._toIterator([...store.entries()].map(([k,v]) => { const p = self.heap.allocate('Array', {'0':k,'1':v,length:2}); return p }))))
    this.heap.set(ref, '@@iterator', native('Map[Symbol.iterator]', () => self._toIterator([...store.entries()].map(([k,v]) => { const p = self.heap.allocate('Array', {'0':k,'1':v,length:2}); return p }))))
    this.heap.set(ref, 'forEach', native('Map.forEach', (_, [cb], interp) => { store.forEach((v, k) => interp._apply(cb, [v, k, ref], null, null, new Environment(null))) }))
  }

  _installSetMethods(ref) {
    const self = this
    const store = new Set()
    const native = (name, fn) => ({ __kind: 'native', name, fn })
    this.heap.set(ref, 'add',     native('Set.add',     (_, [v]) => { store.add(v); self.heap.set(ref, 'size', store.size); return ref }))
    this.heap.set(ref, 'has',     native('Set.has',     (_, [v]) => store.has(v)))
    this.heap.set(ref, 'delete',  native('Set.delete',  (_, [v]) => { const r = store.delete(v); self.heap.set(ref, 'size', store.size); return r }))
    this.heap.set(ref, 'clear',   native('Set.clear',   () => { store.clear(); self.heap.set(ref, 'size', 0) }))
    this.heap.set(ref, 'forEach', native('Set.forEach', (_, [cb], interp) => { store.forEach(v => interp._apply(cb, [v, v, ref], null, null, new Environment(null))) }))
    this.heap.set(ref, 'values',  native('Set.values',  () => self._toIterator([...store.values()])))
    this.heap.set(ref, '@@iterator', native('Set[Symbol.iterator]', () => self._toIterator([...store.values()])))
    this.heap.set(ref, 'size', store.size)
  }

  // Serialize a value for the variables panel — shows actual object contents.
  _snapshotValue(v) {
    if (v === null || v === undefined) return v
    if (typeof v !== 'object') return v           // number | boolean | string as-is
    if (v?.__kind === 'function') return `[Function: ${v.name ?? '(anonymous)'}]`
    if (v?.__kind === 'class')    return `[Class: ${v.name}]`
    if (v?.__kind === 'native')   return `[native: ${v.name}]`
    if (v?.__kind === 'reference') {
      return this._display(v, 0, {
        maxItems: this.limits.maxSnapshotItems,
        maxChars: this.limits.maxSnapshotChars,
      })
    }
    return String(v)
  }

  // Like env.snapshot() but uses _snapshotValue so objects show their contents.
  _snapshotLocals(env) {
    if (!env) return {}
    const out = {}
    for (const [k, b] of env.bindings) {
      if (env === this.globalEnv && this.builtinNames.has(k)) continue
      out[k] = b.initialized ? this._snapshotValue(b.value) : '<TDZ>'
    }
    return out
  }

  _display(v, depth = 0, bounds = null) {
    if (depth > 8) return '...'  // prevent infinite recursion on circular structures
    if (v === null)      return 'null'
    if (v === undefined) return 'undefined'
    // Top-level strings are unquoted (console.log("hi") → hi); nested strings are quoted (like Node.js)
    if (typeof v === 'string') return this._boundSnapshotText(depth === 0 ? v : `'${v}'`, bounds)
    if (typeof v !== 'object') return String(v)
    if (v?.__kind === 'function') return `[Function: ${v.name ?? 'anonymous'}]`
    if (v?.__kind === 'class')    return `[class ${v.name}]`
    if (v?.__kind === 'native')   return `[native ${v.name}]`

    // Handle both live refs { __kind:'reference', objectId } and serialized { $ref }
    const heapId = isRef(v) ? v.objectId : (v?.$ref != null ? v.$ref : null)
    if (heapId !== null) {
      const obj = this.heap.objects.get(heapId)
      if (!obj) return '[Object]'
      if (obj.type === 'Array') {
        const len = obj.properties.get('length') ?? 0
        const items = []
        const visibleLength = Math.min(len, bounds?.maxItems ?? Infinity)
        for (let i = 0; i < visibleLength; i++) {
          items.push(this._display(obj.properties.get(String(i)), depth + 1, bounds))
        }
        if (visibleLength < len) items.push(`… ${len - visibleLength} more`)
        return this._boundSnapshotText(items.length ? `[ ${items.join(', ')} ]` : '[]', bounds)
      }
      const pairs = []
      for (const [k, val] of obj.properties) {
        if (k === '__mapData__' || k === 'length') continue
        if (pairs.length >= (bounds?.maxItems ?? Infinity)) break
        pairs.push(`${k}: ${this._display(val, depth + 1, bounds)}`)
      }
      const visibleProperties = [...obj.properties.keys()].filter(k => k !== '__mapData__' && k !== 'length').length
      if (pairs.length < visibleProperties) pairs.push(`… ${visibleProperties - pairs.length} more`)
      return this._boundSnapshotText(pairs.length ? `{ ${pairs.join(', ')} }` : '{}', bounds)
    }
    return String(v)
  }

  _boundSnapshotText(text, bounds) {
    const maxChars = bounds?.maxChars ?? Infinity
    return text.length > maxChars ? `${text.slice(0, Math.max(0, maxChars - 1))}…` : text
  }

  // ── Event emission ─────────────────────────────────────────────────────────

  _emit(type, node, env, payload = {}) {
    if (this.events.length >= this.limits.maxEvents) {
      throw new ExecutionLimitError('events', `Trace event limit (${this.limits.maxEvents}) reached — possible infinite loop or unusually detailed execution`)
    }
    const loc = node?.loc?.start
      ? { line: node.loc.start.line, column: node.loc.start.column, astNodeId: node.start ?? null }
      : null

    // Build stack snapshot.
    // - Global frame is always the bottom frame so top-level names are visible.
    // - For the innermost (top) frame, walk from the CURRENT env up to the
    //   function boundary so block-scoped variables (inside if/for/etc.) appear.
    const functionFrames = this.callStack.map((f, i) => {
      const isTop = i === this.callStack.length - 1
      let locals = {}
      if (isTop && env) {
        // Collect from current env up to (and including) the function scope.
        let e = env
        while (e && e !== this.globalEnv) {
          for (const [k, b] of e.bindings) {
            if (!(k in locals)) {
              locals[k] = b.initialized ? this._snapshotValue(b.value) : '<TDZ>'
            }
          }
          if (e.name === 'function') break
          e = e.parent
        }
      } else {
        locals = this._snapshotLocals(f.env)
      }
      return { name: f.name, line: f.line ?? null, locals }
    })

    let globalLocals = this._snapshotLocals(this.globalEnv)
    // Top-level code inside a block (a loop's `i`, a `let` inside an `if`) has no function
    // frame to show it, so its block scopes are part of the global frame while they exist.
    if (this.callStack.length === 0 && env && env !== this.globalEnv) {
      const blockLocals = {}
      for (let e = env; e && e !== this.globalEnv; e = e.parent) {
        for (const [k, b] of e.bindings) {
          if (!(k in blockLocals)) blockLocals[k] = b.initialized ? this._snapshotValue(b.value) : '<TDZ>'
        }
      }
      globalLocals = { ...globalLocals, ...blockLocals }
    }
    const globalFrame  = { name: '__global__', line: null, locals: globalLocals }

    const stackSnapshot = [...functionFrames, globalFrame]

    const heapDelta = this.heap.drainDeltas()

    const event = makeEvent(type, this.stepId, loc, stackSnapshot, heapDelta, payload)
    // A small cursor, rather than a copy of the complete output on every event.
    event.outputCount = this.output.length
    // Display snapshots contain readable strings; retain object identities separately
    // so Structures can label objects without guessing from equal-looking contents.
    event.heapBindings = {}
    const bindingNames = new Set()
    for (let scope = env ?? this.globalEnv; scope; scope = scope.parent) {
      for (const [name, binding] of scope.bindings) {
        if (bindingNames.has(name)) continue
        bindingNames.add(name)
        if (binding.initialized && isRef(binding.value)) {
          event.heapBindings[name] = binding.value
        }
      }
    }
    if (this.inputRead.length) {
      event.inputRead = this.inputRead
      this.inputRead = []
    }
    if (this.reads.length) {
      event.reads = this.reads
      this.reads = []
    }
    if (Number.isFinite(this.limits.maxTraceChars)) {
      const eventChars = JSON.stringify(event).length
      if (this.traceChars + eventChars > this.limits.maxTraceChars) {
        throw new ExecutionLimitError(
          'trace-size',
          `Trace size limit (${this.limits.maxTraceChars} characters) reached`,
        )
      }
      this.traceChars += eventChars
    }
    this.events.push(event)
    this.onEvent?.(event)
  }

  _pushOutput(line) {
    if (this.output.length >= this.limits.maxOutputLines) {
      throw new ExecutionLimitError('output', `Output line limit (${this.limits.maxOutputLines}) reached`)
    }
    const nextChars = this.outputChars + line.length
    if (nextChars > this.limits.maxOutputChars) {
      throw new ExecutionLimitError('output', `Output size limit (${this.limits.maxOutputChars} characters) reached`)
    }
    this.outputChars = nextChars
    this.output.push(line)
    this.onOutput?.(line)
  }

  _nodeSource(node) {
    if (!node) return ''
    return this.source.slice(node.start, node.end) ?? ''
  }
}

// Handle __value synthetic nodes from compound assignment
const _origEvalExpr = Interpreter.prototype._evalExpr
Interpreter.prototype._evalExpr = function(node, env) {
  if (node?.type === '__value') return node._v
  return _origEvalExpr.call(this, node, env)
}
