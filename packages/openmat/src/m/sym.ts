// A small symbolic layer on top of math.js: syms, arithmetic, diff, simplify, subs, double.
import { math } from '../math-instance.js'
import { MValue, MError, num, str, toStr, toNum, isChar, className } from './values.js'
import { brief } from './display.js'
import type { Builtin, Interp } from './interp.js'

export interface SymV { __sym: string; toString(): string }

const mk = (text: string): MValue => {
  let t = text
  try { t = (math as any).simplify(text).toString() } catch { /* keep as written */ }
  const v: SymV = { __sym: t, toString: () => t }
  return { kind: 'opaque', v, cls: 'sym' }
}
const isSym = (v: MValue) => v.kind === 'opaque' && v.cls === 'sym'
const text = (v: MValue): string => {
  if (isSym(v)) return (v as any).v.__sym
  if (v.kind === 'tensor' && v.re.length === 1) return String(v.re[0])
  if (isChar(v)) return toStr(v)
  throw new MError(`Cannot use ${className(v)} in a symbolic expression.`)
}

const OPS: Record<string, string> = { '+': '+', '-': '-', '*': '*', '.*': '*', '/': '/', './': '/', '^': '^', '.^': '^' }

export function symBuiltins(interp: () => Interp): Record<string, Builtin> {
  const wrap1 = (name: string): Builtin => (args) => [mk(`${name}(${text(args[0])})`)]
  return {
    syms: (args) => {
      const f = interp().frame!
      for (const a of args) {
        const name = toStr(a)
        if (['real', 'positive', 'integer', 'rational', 'clear'].includes(name)) continue
        interp().setVar(f, name, mk(name))
      }
      return []
    },
    sym: (args) => [mk(isChar(args[0]) ? toStr(args[0]) : String(toNum(args[0])))],
    __symop: (args) => {
      const op = toStr(args[0])
      const xs = args.slice(1)
      if (op === 'neg') return [mk(`-(${text(xs[0])})`)]
      if (op === '[]') {
        // a row of symbolic expressions, like [1, x, x^2]
        const items = xs.flatMap(x => (isSym(x) && (x as any).v.items ? (x as any).v.items as string[] : x.kind === 'tensor' ? x.re.map(String) : [text(x)]))
        const shown = `[${items.join(', ')}]`
        return [{ kind: 'opaque', v: { __sym: shown, items, toString: () => shown }, cls: 'sym' }]
      }
      if (op === '[;]') {
        if (xs.length === 1) return [xs[0]]
        throw new MError('Symbolic matrices with several rows are not supported yet; use one row at a time.')
      }
      if (op === '==') { const eq = `${text(xs[0])} == ${text(xs[1])}`; return [{ kind: 'opaque', v: { __sym: eq, toString: () => eq }, cls: 'sym' }] }
      const o = OPS[op]
      if (!o) throw new MError(`Operator '${op}' is not supported on symbolic expressions.`)
      return [mk(`(${text(xs[0])}) ${o} (${text(xs[1])})`)]
    },
    __sym_diff: (args) => {
      const f = text(args[0])
      const x = args[1] && isSym(args[1]) ? text(args[1]) : (f.match(/[a-z]\w*/i)?.[0] ?? 'x')
      let n = args.find((a, k) => k > 0 && a.kind === 'tensor') ? toNum(args.find((a, k) => k > 0 && a.kind === 'tensor')!) : 1
      let node: any = (math as any).parse(f)
      while (n-- > 0) node = (math as any).derivative(node, x)
      return [mk(node.toString())]
    },
    __sym_simplify: (args) => [mk(text(args[0]))],
    __symindex: (args) => {
      const items = (args[0] as any).v.items as string[]
      const k = toNum(args[1])
      if (!Number.isInteger(k) || k < 1 || k > items.length) throw new MError(`Index ${k} is out of range: the symbolic row has ${items.length} elements.`)
      return [mk(items[k - 1])]
    },
    __sym_sym2poly: (args) => {
      const f = text(args[0])
      let r: any
      try { r = (math as any).rationalize(f, {}, true) } catch { throw new MError(`sym2poly: '${f}' is not a polynomial.`) }
      const coeffs: number[] = (r.coefficients ?? []).map(Number)
      if (!coeffs.length) return [num(Number((math as any).evaluate(f)))]
      while (coeffs.length > 1 && coeffs[coeffs.length - 1] === 0) coeffs.pop()
      const desc = coeffs.reverse()
      return [{ kind: 'tensor', cls: 'double', rows: 1, cols: desc.length, re: desc }]
    },
    __sym_limit: (args) => {
      // limit(f, x, a): substitute; on 0/0 apply L'Hopital to numerator and denominator
      const f = text(args[0])
      const x = args[1] && isSym(args[1]) ? text(args[1]) : 'x'
      const a = args[2] ? Number(text(args[2])) : 0
      const at = (node: any) => {
        const sub = node.transform((n: any) => (n.isSymbolNode && n.name === x ? new (math as any).ConstantNode(a) : n))
        return (math as any).simplify(sub)
      }
      let num0: any, den0: any
      try {
        const r = (math as any).rationalize(f, {}, true)
        num0 = r.numerator; den0 = r.denominator
      } catch { num0 = (math as any).parse(f); den0 = (math as any).parse('1') }
      if (!den0) den0 = (math as any).parse('1')
      for (let step = 0; step < 8; step++) {
        const n = at(num0), d = at(den0)
        const isZero = (e: any) => e.isConstantNode && Number(e.value) === 0
        if (!(isZero(n) && isZero(d))) return [mk(`(${n.toString()}) / (${d.toString()})`)]
        num0 = (math as any).derivative(num0, x)
        den0 = (math as any).derivative(den0, x)
      }
      throw new MError('limit: could not resolve this 0/0 form.')
    },
    __sym_expand: (args) => {
      try { return [mk((math as any).rationalize(text(args[0])).toString())] } catch { return [mk(text(args[0]))] }
    },
    __sym_subs: (args) => {
      const f = text(args[0])
      if (args.length < 3) throw new MError('subs needs the expression, the symbol and the value: subs(f, x, 2).')
      const scope: Record<string, number> = {}
      const x = text(args[1])
      if (args[2].kind === 'tensor') scope[x] = args[2].re[0]
      else {
        const node = (math as any).parse(f).transform((n: any) => (n.isSymbolNode && n.name === x ? (math as any).parse(`(${text(args[2])})`) : n))
        return [mk(node.toString())]
      }
      const node = (math as any).parse(f).transform((n: any) => (n.isSymbolNode && n.name in scope ? new (math as any).ConstantNode(scope[n.name]) : n))
      try {
        const val = node.evaluate({})
        if (typeof val === 'number') return [num(val)]
      } catch { /* still symbolic */ }
      return [mk(node.toString())]
    },
    __sym_double: (args) => {
      try { return [num(Number((math as any).evaluate(text(args[0]))))] } catch { throw new MError(`double: '${text(args[0])}' still contains symbols; use subs first.`) }
    },
    __sym_char: (args) => [str(text(args[0]))],
    __sym_latex: (args) => [str((math as any).parse(text(args[0])).toTex())],
    __sym_matlabFunction: (args) => {
      const f = text(args[0])
      const code = (math as any).compile(f)
      const vars = [...new Set(((math as any).parse(f).filter((n: any) => n.isSymbolNode && !(n.name in (math as any))) as any[]).map(n => n.name))].sort()
      return [{
        kind: 'fn', text: `@(${vars.join(',')}) ${f}`,
        native: (a) => [num(Number(code.evaluate(Object.fromEntries(vars.map((v, k) => [v, toNum(a[k])])))))],
      }]
    },
    __sym_unary: (args) => wrap1(toStr(args[0]))(args.slice(1), 1, interp()),
    __sym_int: () => { throw new MError('Symbolic integration (int) is not supported yet. For a number, use integral(@(x) ..., a, b).') },
    __sym_solve: () => { throw new MError('solve is not supported yet. For a number, use fzero(@(x) ..., guess).') },
    __sym_pretty: (args) => [str(text(args[0]))],
    __sym_brief: (args) => [str(brief(args[0]))],
  }
}

/** Builtins that switch to the symbolic version when an argument is symbolic. */
export const SYM_AWARE: Record<string, string> = {
  diff: '__sym_diff', simplify: '__sym_simplify', expand: '__sym_expand', subs: '__sym_subs', double: '__sym_double',
  char: '__sym_char', latex: '__sym_latex', matlabFunction: '__sym_matlabFunction', int: '__sym_int', solve: '__sym_solve',
  pretty: '__sym_pretty', vpa: '__sym_double', sym2poly: '__sym_sym2poly', limit: '__sym_limit',
}
export const SYM_UNARY = new Set(['sin', 'cos', 'tan', 'exp', 'log', 'sqrt', 'abs', 'sinh', 'cosh', 'tanh', 'asin', 'acos', 'atan'])
export { isSym }
