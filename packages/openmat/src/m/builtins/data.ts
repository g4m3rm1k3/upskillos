// Cells, structs, containers.Map, and functions that apply a function to each element.
import {
  MValue, Tensor, Cell, Struct, MapObj, MError, num, bool, tensor, str, toStr, toNum, className, isChar, cellRow, numel, dims, elementOf, rowVec, colVec,
} from '../values.js'
import { vertcat, horzcat } from '../ops.js'
import { indexParen } from '../indexing.js'
import { sizeArgs } from './numeric.js'
import type { Builtin, Interp } from '../interp.js'

const emptyD = () => tensor(0, 0, [])

/** Split name/value options ('UniformOutput', false) off the end of an argument list. */
function takeOptions(args: MValue[], names: string[]): { rest: MValue[]; opts: Record<string, MValue> } {
  const opts: Record<string, MValue> = {}
  let end = args.length
  while (end >= 2) {
    const k = args[end - 2]
    if ((isChar(k) || k.kind === 'string') && names.includes(toStr(k).toLowerCase())) {
      opts[toStr(k).toLowerCase()] = args[end - 1]
      end -= 2
    } else break
  }
  return { rest: args.slice(0, end), opts }
}

function resolveFn(interp: Interp, f: MValue, fn: string): MValue {
  if (f.kind === 'fn') return f
  if (isChar(f) || f.kind === 'string') {
    const name = toStr(f)
    return { kind: 'fn', name, text: '@' + name, native: (a, n) => interp.callFunction(name, a, n, interp.frame) }
  }
  throw new MError(`${fn} needs a function handle first, like ${fn}(@length, ...) or ${fn}(@(x) x*2, ...).`)
}

function applyEach(interp: Interp, fn: string, f: MValue, n: number, shape: [number, number], argAt: (k: number) => MValue[], uniform: boolean, nargout: number): MValue[] {
  const outs = Math.max(1, nargout)
  const results: MValue[][] = Array.from({ length: outs }, () => [])
  for (let k = 0; k < n; k++) {
    const r = interp.callHandle(f, argAt(k), outs)
    if (r.length < outs) {
      if (uniform && nargout === 0 && r.length === 0) continue
      throw new MError(`${fn}: the function returned no value for element ${k + 1}.`)
    }
    for (let o = 0; o < outs; o++) results[o].push(r[o])
  }
  return results.map(list => {
    if (!uniform) return { kind: 'cell', rows: shape[0], cols: shape[1], data: list } as Cell
    const re: number[] = []
    let cls: Tensor['cls'] = 'double'
    list.forEach((v, k) => {
      if (v.kind !== 'tensor' || v.re.length !== 1) {
        throw new MError(`${fn}: element ${k + 1} gave ${v.kind === 'tensor' ? `${v.rows}x${v.cols} values` : className(v)}, not one number. Add 'UniformOutput', false to collect the results in a cell array.`)
      }
      if (k === 0) cls = v.cls
      else if (v.cls !== cls) cls = cls === 'logical' && v.cls === 'logical' ? 'logical' : 'double'
      re.push(v.re[0])
    })
    return tensor(shape[0], shape[1], re, list.length ? cls : 'double')
  })
}

function isEqual(a: MValue, b: MValue, nanEqual = false): boolean {
  const aT = a.kind === 'tensor', bT = b.kind === 'tensor'
  if (aT && bT) {
    if (a.rows !== b.rows || a.cols !== b.cols) return false
    for (let k = 0; k < a.re.length; k++) {
      const x = a.re[k], y = b.re[k]
      if (x !== y && !(nanEqual && Number.isNaN(x) && Number.isNaN(y))) return false
      if ((a.im?.[k] ?? 0) !== (b.im?.[k] ?? 0)) return false
    }
    return true
  }
  if ((a.kind === 'string' || isChar(a)) && (b.kind === 'string' || isChar(b))) return toStr(a) === toStr(b)
  if (a.kind !== b.kind) return false
  if (a.kind === 'cell' && b.kind === 'cell') return a.rows === b.rows && a.cols === b.cols && a.data.every((x, k) => isEqual(x, b.data[k], nanEqual))
  if (a.kind === 'struct' && b.kind === 'struct') {
    if (a.rows !== b.rows || a.cols !== b.cols || a.keys.length !== b.keys.length) return false
    return a.data.every((d, k) => a.keys.every(key => key in b.data[k] && isEqual(d[key], b.data[k][key], nanEqual)))
  }
  if (a.kind === 'string' && b.kind === 'string') return a.data.length === b.data.length && a.data.every((s, k) => s === b.data[k])
  return a === b
}

function textList(v: MValue): string[] | null {
  if (isChar(v)) return [toStr(v)]
  if (v.kind === 'string') return v.data
  if (v.kind === 'cell' && v.data.every(x => isChar(x) || x.kind === 'string')) return v.data.map(x => toStr(x))
  return null
}

export function dataBuiltins(interp: () => Interp): Record<string, Builtin> {
  return {
    cell: (args) => {
      const { rows, cols } = sizeArgs(args, 'cell')
      return [{ kind: 'cell', rows, cols, data: Array.from({ length: rows * cols }, emptyD) }]
    },
    cellfun: (args, nargout) => {
      const { rest, opts } = takeOptions(args, ['uniformoutput', 'errorhandler'])
      const uniform = opts.uniformoutput ? toNum(opts.uniformoutput) !== 0 : true
      const f = resolveFn(interp(), rest[0], 'cellfun')
      const cells = rest.slice(1)
      if (!cells.length) throw new MError('cellfun needs a cell array after the function.')
      for (const c of cells) if (c.kind !== 'cell') throw new MError(`cellfun works on cell arrays; got ${className(c)}. For numeric arrays use arrayfun.`)
      const first = cells[0] as Cell
      for (const c of cells) if (numel(c) !== numel(first)) throw new MError('cellfun: all cell arrays must be the same size.')
      return applyEach(interp(), 'cellfun', f, first.data.length, [first.rows, first.cols], k => cells.map(c => (c as Cell).data[k]), uniform, nargout)
    },
    arrayfun: (args, nargout) => {
      const { rest, opts } = takeOptions(args, ['uniformoutput', 'errorhandler'])
      const uniform = opts.uniformoutput ? toNum(opts.uniformoutput) !== 0 : true
      const f = resolveFn(interp(), rest[0], 'arrayfun')
      const arrays = rest.slice(1)
      if (!arrays.length) throw new MError('arrayfun needs an array after the function.')
      const first = arrays[0]
      const [r, c] = dims(first)
      const elem = (v: MValue, k: number): MValue => {
        if (v.kind === 'tensor') return elementOf(v, k)
        if (v.kind === 'struct') return { ...v, rows: 1, cols: 1, data: [v.data[k]] }
        if (v.kind === 'cell') return { kind: 'cell', rows: 1, cols: 1, data: [v.data[k]] }
        if (v.kind === 'string') return { kind: 'string', rows: 1, cols: 1, data: [v.data[k]] }
        return v
      }
      return applyEach(interp(), 'arrayfun', f, r * c, [r, c], k => arrays.map(a => elem(a, k)), uniform, nargout)
    },
    structfun: (args, nargout) => {
      const { rest, opts } = takeOptions(args, ['uniformoutput', 'errorhandler'])
      const uniform = opts.uniformoutput ? toNum(opts.uniformoutput) !== 0 : true
      const f = resolveFn(interp(), rest[0], 'structfun')
      const s = rest[1]
      if (s.kind !== 'struct' || s.data.length !== 1) throw new MError('structfun needs a single struct.')
      const r = applyEach(interp(), 'structfun', f, s.keys.length, [s.keys.length, 1], k => [s.data[0][s.keys[k]]], uniform, nargout)
      if (!uniform) return r.map(c => ({ kind: 'struct', rows: 1, cols: 1, keys: s.keys, data: [Object.fromEntries(s.keys.map((key, k) => [key, (c as Cell).data[k]]))] }) as Struct)
      return r
    },
    num2cell: (args) => {
      const v = args[0]
      const [r, c] = dims(v)
      const data: MValue[] = []
      for (let k = 0; k < r * c; k++) data.push(v.kind === 'tensor' ? elementOf(v, k) : v.kind === 'cell' ? v.data[k] : v.kind === 'struct' ? { ...v, rows: 1, cols: 1, data: [v.data[k]] } : v)
      return [{ kind: 'cell', rows: r, cols: c, data }]
    },
    cell2mat: (args) => {
      const c = args[0]
      if (c.kind !== 'cell') throw new MError(`cell2mat needs a cell array, got ${className(c)}.`)
      if (c.data.length === 0) return [emptyD()]
      const rows: MValue[] = []
      for (let i = 0; i < c.rows; i++) {
        const items: MValue[] = []
        for (let j = 0; j < c.cols; j++) items.push(c.data[j * c.rows + i])
        rows.push(horzcat(items))
      }
      return [vertcat(rows)]
    },
    iscellstr: (args) => [bool(args[0].kind === 'cell' && args[0].data.every(x => isChar(x)))],

    // structs
    struct: (args) => {
      if (args.length === 0) return [{ kind: 'struct', rows: 1, cols: 1, keys: [], data: [{}] }]
      if (args.length === 1 && args[0].kind === 'tensor' && args[0].rows * args[0].cols === 0) return [{ kind: 'struct', rows: 0, cols: 0, keys: [], data: [] }]
      if (args.length === 1 && args[0].kind === 'struct') return [args[0]]
      if (args.length % 2) throw new MError("struct needs name/value pairs: struct('name', value, ...).")
      const keys: string[] = []
      const vals: MValue[] = []
      for (let k = 0; k < args.length; k += 2) { keys.push(toStr(args[k], 'a struct field name')); vals.push(args[k + 1]) }
      // a cell value makes a struct array (one element per cell); {x} keeps x whole
      let n = 1, shape: [number, number] = [1, 1]
      for (const v of vals) if (v.kind === 'cell' && v.data.length !== 1) {
        if (n !== 1 && v.data.length !== n) throw new MError('struct: cell values must all be the same size.')
        n = v.data.length; shape = [v.rows, v.cols]
      }
      const data: Array<Record<string, MValue>> = []
      for (let e = 0; e < n; e++) {
        const d: Record<string, MValue> = {}
        keys.forEach((key, k) => {
          const v = vals[k]
          d[key] = v.kind === 'cell' ? (v.data.length === 1 ? v.data[0] : v.data[e]) : v
        })
        data.push(d)
      }
      return [{ kind: 'struct', rows: n === 0 ? 0 : shape[0], cols: n === 0 ? 0 : shape[1], keys, data }]
    },
    fieldnames: (args) => {
      const s = args[0]
      if (s.kind === 'struct') return [{ kind: 'cell', rows: s.keys.length, cols: s.keys.length ? 1 : 0, data: s.keys.map(k => str(k)) }]
      if (s.kind === 'object') { const ks = Object.keys(s.props); return [{ kind: 'cell', rows: ks.length, cols: 1, data: ks.map(k => str(k)) }] }
      throw new MError(`fieldnames needs a struct, got ${className(s)}.`)
    },
    isfield: (args) => {
      const s = args[0]
      const names = textList(args[1])
      if (!names) return [bool(false)]
      const has = (n: string) => s.kind === 'struct' && s.keys.includes(n)
      if (args[1].kind === 'cell') return [tensor((args[1] as Cell).rows, (args[1] as Cell).cols, names.map(n => +has(n)), 'logical')]
      return [bool(has(names[0]))]
    },
    rmfield: (args) => {
      const s = args[0]
      if (s.kind !== 'struct') throw new MError('rmfield needs a struct.')
      const names = textList(args[1]) ?? []
      for (const n of names) if (!s.keys.includes(n)) throw new MError(`rmfield: the struct has no field '${n}'.`)
      return [{ ...s, keys: s.keys.filter(k => !names.includes(k)), data: s.data.map(d => Object.fromEntries(Object.entries(d).filter(([k]) => !names.includes(k)))) }]
    },
    setfield: (args) => {
      const s = args[0]
      const name = toStr(args[1])
      if (s.kind !== 'struct' || s.data.length !== 1) return [{ kind: 'struct', rows: 1, cols: 1, keys: [name], data: [{ [name]: args[2] }] }]
      return [{ ...s, keys: s.keys.includes(name) ? s.keys : [...s.keys, name], data: [{ ...s.data[0], [name]: args[2] }] }]
    },
    getfield: (args) => {
      const s = args[0]
      const name = toStr(args[1])
      if (s.kind !== 'struct' || !s.keys.includes(name)) throw new MError(`getfield: no field '${name}'.`)
      return [s.data[0][name]]
    },
    orderfields: (args) => {
      const s = args[0]
      if (s.kind !== 'struct') throw new MError('orderfields needs a struct.')
      return [{ ...s, keys: [...s.keys].sort() }]
    },
    isequal: (args) => [bool(args.slice(1).every(b => isEqual(args[0], b)))],
    isequaln: (args) => [bool(args.slice(1).every(b => isEqual(args[0], b, true)))],
    deal: (args, nargout) => {
      const n = Math.max(1, nargout)
      if (args.length === 1) return Array.from({ length: n }, () => args[0])
      if (args.length !== n) throw new MError(`deal: give one input, or as many inputs as outputs (${n}).`)
      return args
    },
    ismember: (args, nargout) => {
      const [a, s] = args
      const aText = textList(a), sText = textList(s)
      if (aText && sText) {
        const loc = aText.map(x => sText.indexOf(x) + 1)
        const shape = a.kind === 'cell' ? [a.rows, a.cols] : [1, 1]
        const tf = a.kind === 'cell' ? tensor(shape[0], shape[1], loc.map(x => +(x > 0)), 'logical') : bool(loc[0] > 0)
        return [tf, a.kind === 'cell' ? tensor(shape[0], shape[1], loc) : num(loc[0])].slice(0, Math.max(1, nargout))
      }
      if (a.kind !== 'tensor' || s.kind !== 'tensor') throw new MError('ismember needs two numeric arrays, or text and a cell array of texts.')
      const loc = a.re.map(x => s.re.indexOf(x) + 1)
      return [tensor(a.rows, a.cols, loc.map(x => +(x > 0)), 'logical'), tensor(a.rows, a.cols, loc)].slice(0, Math.max(1, nargout))
    },
    unique: (args, nargout) => {
      const v = args[0]
      const stable = args.slice(1).some(a => isChar(a) && toStr(a) === 'stable')
      const list = textList(v)
      if (list && v.kind !== 'tensor') {
        const order = stable ? list.filter((x, k) => list.indexOf(x) === k) : [...new Set(list)].sort()
        const firstIdx = order.map(x => list.indexOf(x) + 1)
        const j = list.map(x => order.indexOf(x) + 1)
        return [{ kind: 'cell', rows: order.length, cols: 1, data: order.map(x => str(x)) } as MValue, colVec(firstIdx), colVec(j)].slice(0, Math.max(1, nargout))
      }
      const t = v as Tensor
      if (t.kind !== 'tensor') throw new MError(`unique needs an array, got ${className(v)}.`)
      const xs = t.re
      const vals = stable ? xs.filter((x, k) => xs.indexOf(x) === k) : [...new Set(xs)].sort((a, b) => a - b)
      const out = t.rows === 1 ? rowVec(vals, t.cls) : colVec(vals, t.cls)
      const firstIdx = vals.map(x => xs.indexOf(x) + 1)
      const j = xs.map(x => vals.indexOf(x) + 1)
      return [out, colVec(firstIdx), colVec(j)].slice(0, Math.max(1, nargout))
    },

    // containers.Map
    'containers.Map': (args) => {
      const { rest, opts } = takeOptions(args, ['keytype', 'valuetype', 'uniformvalues'])
      const keyType = opts.keytype ? (toStr(opts.keytype) === 'char' ? 'char' : 'double') : 'char'
      const m: MapObj = { kind: 'map', keyType, map: new Map() }
      if (rest.length >= 2) {
        const ks = rest[0], vs = rest[1]
        const keyList: Array<string | number> = ks.kind === 'cell' ? ks.data.map(k => (isChar(k) || k.kind === 'string' ? toStr(k) : toNum(k))) : isChar(ks) || ks.kind === 'string' ? [toStr(ks)] : (ks as Tensor).re
        const valList: MValue[] = vs.kind === 'cell' && ks.kind === 'cell' ? vs.data : [vs]
        if (keyList.length !== valList.length) throw new MError('containers.Map: give one value per key.')
        if (keyList.length && typeof keyList[0] === 'number') m.keyType = 'double'
        keyList.forEach((k, i) => m.map.set(k, valList[i]))
      }
      return [m]
    },
    keys: (args) => {
      const m = args[0]
      if (m.kind !== 'map') throw new MError('keys needs a containers.Map.')
      const ks = [...m.map.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
      return [cellRow(ks.map(k => (typeof k === 'number' ? num(k) : str(k))))]
    },
    values: (args) => {
      const m = args[0]
      if (m.kind !== 'map') throw new MError('values needs a containers.Map.')
      if (args[1]) {
        const ks = args[1] as Cell
        return [cellRow(ks.data.map(k => { const key = isChar(k) ? toStr(k) : toNum(k); if (!m.map.has(key)) throw new MError(`The key '${key}' is not in the map.`); return m.map.get(key)! }))]
      }
      const ks = [...m.map.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
      return [cellRow(ks.map(k => m.map.get(k)!))]
    },
    isKey: (args) => {
      const m = args[0]
      if (m.kind !== 'map') throw new MError('isKey needs a containers.Map.')
      const k = args[1]
      if (k.kind === 'cell') return [tensor(k.rows, k.cols, k.data.map(x => +m.map.has(isChar(x) ? toStr(x) : toNum(x))), 'logical')]
      return [bool(m.map.has(isChar(k) || k.kind === 'string' ? toStr(k) : toNum(k)))]
    },
    remove: (args) => {
      const m = args[0]
      if (m.kind !== 'map') throw new MError('remove needs a containers.Map.')
      const ks = args[1].kind === 'cell' ? (args[1] as Cell).data : [args[1]]
      for (const k of ks) {
        const key = isChar(k) || k.kind === 'string' ? toStr(k) : toNum(k)
        if (!m.map.has(key)) throw new MError(`The key '${key}' is not in the map.`)
        m.map.delete(key)
      }
      return [m]
    },
    __mapmethod: (args, nargout) => {
      const name = toStr(args[0])
      const b = dataBuiltins(interp)[name === 'length' ? 'keys' : name]
      if (name === 'length') return [num((args[1] as MapObj).map.size)]
      return b(args.slice(1), nargout, interp())
    },
  }
}

export { isEqual, indexParen }
