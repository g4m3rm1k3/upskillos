// Reading and writing parts of values: v(i,j), c{i}, s.name, and deletion v(i) = [].
import {
  MValue, Tensor, Cell, Struct, StringArr, MError, tensor, className, numel, castNum, isInt, NumClass, maxOf, codesToString,
} from './values.js'

export type IndexArg = MValue | 'colon'

type Grid = Tensor | Cell | Struct | StringArr

const isGrid = (v: MValue): v is Grid => v.kind === 'tensor' || v.kind === 'cell' || v.kind === 'struct' || v.kind === 'string'

function describeName(name: string | undefined) { return name ? `'${name}'` : 'the array' }

/** Turn one index argument into 0-based positions along an extent. */
function positions(arg: IndexArg, extent: number, name?: string, allowGrow = false): number[] {
  if (arg === 'colon') return Array.from({ length: extent }, (_, i) => i)
  if (arg.kind !== 'tensor') {
    if (arg.kind === 'string' || arg.kind === 'cell') throw new MError(`Indexes must be numbers or logical values, not text. To look up by name use a struct field (s.name) or containers.Map.`)
    throw new MError(`Indexes must be numbers or logical values, not ${className(arg)}.`)
  }
  if (arg.cls === 'logical') {
    if (arg.re.length > extent && arg.re.slice(extent).some(x => x !== 0) && !allowGrow) {
      throw new MError(`The logical index has ${arg.re.length} elements but ${describeName(name)} has only ${extent}.`)
    }
    const out: number[] = []
    arg.re.forEach((x, i) => { if (x !== 0) out.push(i) })
    return out
  }
  return arg.re.map(x => {
    if (!Number.isInteger(x) || x < 1) {
      if (x === 0) throw new MError(`Index 0 is not allowed: MATLAB counts from 1, so the first element is ${name ?? 'x'}(1).`)
      throw new MError(`Indexes must be positive whole numbers; got ${x}.`)
    }
    if (x > extent && !allowGrow) {
      throw new MError(`Index ${x} is out of range: ${describeName(name)} has ${extent} element${extent === 1 ? '' : 's'} there.`)
    }
    return x - 1
  })
}

function argIsVectorShape(arg: IndexArg): [number, number] | null {
  if (arg === 'colon') return null
  if (arg.kind !== 'tensor') return null
  return [arg.rows, arg.cols]
}

// ── generic element access ──────────────────────────────────────────────────

function pick(v: Grid, lin: number[], rows: number, cols: number): Grid {
  if (v.kind === 'tensor') {
    const re = lin.map(k => v.re[k])
    const im = v.im ? lin.map(k => v.im![k]) : undefined
    return tensor(rows, cols, re, v.cls, im)
  }
  const data = lin.map(k => (v.data as any[])[k])
  return { ...v, rows, cols, data } as Grid
}

// ── v(...) ──────────────────────────────────────────────────────────────────

export function indexParen(v: MValue, args: IndexArg[], name?: string): MValue {
  if (v.kind === 'fn') throw new MError('internal: call of handle through indexParen')
  if (v.kind === 'map') {
    if (args.length !== 1 || args[0] === 'colon') throw new MError('A containers.Map is looked up with one key: m(key).')
    return mapGet(v, args[0])
  }
  if (!isGrid(v)) throw new MError(`${className(v)} values cannot be indexed with ( ).`)
  const n = v.rows * v.cols
  if (args.length === 0) return v
  if (args.length === 1) {
    const a = args[0]
    if (a === 'colon') return pick(v, Array.from({ length: n }, (_, i) => i), n, n ? 1 : 0)
    const lin = positions(a, n, name)
    const shape = argIsVectorShape(a)!
    let rows: number, cols: number
    const srcIsVector = v.rows === 1 || v.cols === 1
    const idxIsVector = shape[0] === 1 || shape[1] === 1
    if (a.kind === 'tensor' && a.cls === 'logical') {
      // a mask on a row gives a row; on anything else, a column
      if (v.rows === 1) { rows = 1; cols = lin.length } else { rows = lin.length; cols = 1 }
    } else if (srcIsVector && idxIsVector && n > 0) {
      if (v.rows === 1 && v.cols !== 1) { rows = 1; cols = lin.length } else if (v.cols === 1 && v.rows !== 1) { rows = lin.length; cols = 1 } else { rows = shape[0]; cols = shape[1] }
    } else { rows = shape[0]; cols = shape[1] }
    return pick(v, lin, rows, cols)
  }
  // trailing indexes must be 1 (or :)
  for (let k = 2; k < args.length; k++) {
    const a = args[k]
    if (a !== 'colon' && !(a.kind === 'tensor' && a.re.every(x => x === 1))) {
      throw new MError('Only 2-D arrays are supported: a third index must be 1.')
    }
  }
  const ri = positions(args[0], v.rows, name)
  const ci = positions(args[1], v.cols, name)
  const lin: number[] = []
  for (const c of ci) for (const r of ri) lin.push(c * v.rows + r)
  return pick(v, lin, ri.length, ci.length)
}

// ── c{...} ──────────────────────────────────────────────────────────────────

export function indexBrace(v: MValue, args: IndexArg[], name?: string): MValue[] {
  if (v.kind !== 'cell') {
    if (v.kind === 'string') {
      const sub = indexParen(v, args, name) as StringArr
      return sub.data.map(s => ({ kind: 'tensor', cls: 'char', rows: s.length ? 1 : 0, cols: s.length, re: Array.from(s, ch => ch.charCodeAt(0)) }) as Tensor)
    }
    throw new MError(`{ } indexing is only for cell arrays, and ${name ?? 'this value'} is ${className(v)}. Use ( ) instead, like ${name ?? 'x'}(1).`)
  }
  const sub = indexParen(v, args, name) as Cell
  return sub.data
}

// ── s.name ──────────────────────────────────────────────────────────────────

export function getField(v: MValue, field: string, name?: string): MValue[] {
  if (v.kind === 'struct') {
    if (!v.keys.includes(field)) {
      const hint = v.keys.length ? ` Its fields are: ${v.keys.join(', ')}.` : ' It has no fields yet.'
      throw new MError(`${name ?? 'The struct'} has no field '${field}'.${hint}`)
    }
    return v.data.map(d => d[field])
  }
  if (v.kind === 'object') {
    if (!(field in v.props)) throw new MError(`${v.className} has no property '${field}'.`)
    return [v.props[field]]
  }
  if (v.kind === 'map') {
    if (field === 'Count') return [{ kind: 'tensor', cls: 'double', rows: 1, cols: 1, re: [v.map.size] }]
    if (field === 'KeyType') return [charValue(v.keyType)]
    if (field === 'ValueType') return [charValue('any')]
    throw new MError(`containers.Map has no property '${field}'. Use keys(m), values(m), isKey(m, k) or m.Count.`)
  }
  if (v.kind === 'opaque' && v.v && typeof v.v === 'object' && field in (v.v as any)) {
    return [{ kind: 'opaque', v: (v.v as any)[field], cls: 'opaque' }]
  }
  throw new MError(`${name ?? 'This value'} is ${className(v)}, not a struct, so it has no field '${field}'.`)
}

function charValue(s: string): Tensor {
  return { kind: 'tensor', cls: 'char', rows: s.length ? 1 : 0, cols: s.length, re: Array.from(s, c => c.charCodeAt(0)) }
}

// ── assignment ──────────────────────────────────────────────────────────────

function emptyLike(rhs: MValue): Grid {
  if (rhs.kind === 'cell') return { kind: 'cell', rows: 0, cols: 0, data: [] }
  if (rhs.kind === 'struct') return { kind: 'struct', rows: 0, cols: 0, keys: [...rhs.keys], data: [] }
  if (rhs.kind === 'string') return { kind: 'string', rows: 0, cols: 0, data: [] }
  if (rhs.kind === 'tensor') return tensor(0, 0, [], rhs.cls)
  throw new MError(`${className(rhs)} values cannot be stored in an array with ( ). Use a cell array: c{k} = value.`)
}

function fillValue(v: Grid): any {
  if (v.kind === 'tensor') return 0
  if (v.kind === 'cell') return { kind: 'tensor', cls: 'double', rows: 0, cols: 0, re: [] }
  if (v.kind === 'string') return ''
  if (v.kind === 'struct') return Object.fromEntries(v.keys.map(k => [k, { kind: 'tensor', cls: 'double', rows: 0, cols: 0, re: [] }]))
}

/** Resize a grid to at least rows x cols, padding with zeros / empties. */
function grow(v: Grid, rows: number, cols: number): Grid {
  if (rows <= v.rows && cols <= v.cols) return v
  const R = Math.max(rows, v.rows), C = Math.max(cols, v.cols)
  if (v.kind === 'tensor') {
    const re = new Array(R * C).fill(0)
    const im = v.im ? new Array(R * C).fill(0) : undefined
    for (let j = 0; j < v.cols; j++) for (let i = 0; i < v.rows; i++) {
      re[j * R + i] = v.re[j * v.rows + i]
      if (im) im[j * R + i] = v.im![j * v.rows + i]
    }
    return { ...v, rows: R, cols: C, re, ...(im ? { im } : {}) }
  }
  const data = new Array(R * C)
  for (let k = 0; k < R * C; k++) data[k] = fillValue(v)
  for (let j = 0; j < v.cols; j++) for (let i = 0; i < v.rows; i++) data[j * R + i] = (v.data as any[])[j * v.rows + i]
  if (v.kind === 'struct') for (let k = 0; k < data.length; k++) data[k] = { ...data[k] }
  return { ...v, rows: R, cols: C, data } as Grid
}

/** Values of rhs as a flat list of elements of the target's kind. */
function rhsElements(target: Grid, rhs: MValue, count: number): { re?: number[]; im?: number[]; data?: any[]; cls?: NumClass } {
  if (target.kind === 'tensor') {
    if (rhs.kind !== 'tensor') {
      if (rhs.kind === 'cell') throw new MError(`Cannot put a cell into a numeric array with ( ). Did you mean { }? If the array should hold mixed values, create it as a cell array first: c = {};`)
      if (rhs.kind === 'struct') throw new MError(`Cannot put a struct into a numeric array. If you are building a list of structs, start it as s = struct([]) or assign s(1) = ... first.`)
      throw new MError(`Cannot put ${className(rhs)} into a numeric array.`)
    }
    const n = rhs.re.length
    if (n !== 1 && n !== count) throw sizeMismatch(count, rhs)
    return {
      re: n === 1 ? new Array(count).fill(rhs.re[0]) : rhs.re,
      im: rhs.im ? (n === 1 ? new Array(count).fill(rhs.im[0]) : rhs.im) : undefined,
      cls: rhs.cls,
    }
  }
  if (target.kind === 'cell') {
    if (rhs.kind !== 'cell') throw new MError(`To store a value in a cell array use { }: c{k} = value. With ( ), the right side must itself be a cell: c(k) = {value}.`)
    const n = rhs.data.length
    if (n !== 1 && n !== count) throw sizeMismatch(count, rhs)
    return { data: n === 1 ? new Array(count).fill(rhs.data[0]) : rhs.data }
  }
  if (target.kind === 'struct') {
    if (rhs.kind !== 'struct') throw new MError(`Only structs can be stored in a struct array; got ${className(rhs)}.`)
    const n = rhs.data.length
    if (n !== 1 && n !== count) throw sizeMismatch(count, rhs)
    return { data: n === 1 ? new Array(count).fill(rhs.data[0]) : rhs.data }
  }
  // string array
  let texts: string[]
  if (rhs.kind === 'string') texts = rhs.data
  else if (rhs.kind === 'tensor' && rhs.cls === 'char') texts = [codesToString(rhs.re)]
  else if (rhs.kind === 'tensor') texts = rhs.re.map(String)
  else throw new MError(`Cannot put ${className(rhs)} into a string array.`)
  if (texts.length !== 1 && texts.length !== count) throw sizeMismatch(count, rhs)
  return { data: texts.length === 1 ? new Array(count).fill(texts[0]) : texts }
}

function sizeMismatch(count: number, rhs: MValue) {
  const n = numel(rhs)
  return new MError(`Cannot assign ${n} value${n === 1 ? '' : 's'} to ${count} position${count === 1 ? '' : 's'}: the left and right sides must have the same number of elements.`)
}

/** Merge the class of the existing array with what is assigned into it. */
function mergedClass(target: Tensor, rhsCls: NumClass | undefined, wasEmpty: boolean): NumClass {
  if (!rhsCls) return target.cls
  if (wasEmpty) return rhsCls
  if (isInt(target.cls)) return target.cls
  if (target.cls === 'logical' && rhsCls !== 'logical') return rhsCls === 'char' ? 'double' : rhsCls
  if (target.cls === 'char' && rhsCls !== 'char') return rhsCls === 'logical' ? 'double' : rhsCls
  return target.cls === 'single' || rhsCls === 'single' ? 'single' : (isInt(rhsCls) ? rhsCls : target.cls)
}

export function assignParen(base: MValue | undefined, args: IndexArg[], rhs: MValue, name?: string): MValue {
  if (base && base.kind === 'map') {
    if (args.length !== 1 || args[0] === 'colon') throw new MError('A containers.Map is set with one key: m(key) = value.')
    return mapSet(base, args[0], rhs)
  }
  // deletion: v(idx) = []
  if (rhs.kind === 'tensor' && rhs.rows === 0 && rhs.cols === 0 && rhs.cls === 'double' && base && isGrid(base) && !(base.kind === 'cell' && false)) {
    return deleteParts(base, args, name)
  }
  const wasUndefined = !base
  let v: Grid
  if (!base || (base.kind === 'tensor' && base.rows * base.cols === 0 && rhs.kind !== 'tensor')) v = emptyLike(rhs)
  else if (!isGrid(base)) throw new MError(`${name ?? 'This value'} is ${className(base)} and cannot be indexed with ( ).`)
  else v = base
  if (v.kind === 'tensor' && rhs.kind === 'string') v = { kind: 'string', rows: v.rows, cols: v.cols, data: v.re.map(String) }
  const wasEmpty = v.rows * v.cols === 0

  if (args.length === 1) {
    const a = args[0]
    const n = v.rows * v.cols
    let lin: number[]
    if (a === 'colon') lin = Array.from({ length: n }, (_, i) => i)
    else lin = positions(a, n, name, true)
    const maxK = lin.length ? maxOf(lin) + 1 : 0
    if (maxK > n) {
      if (v.rows === 0 && v.cols === 0) v = grow(v, 1, maxK)
      else if (v.rows === 1) v = grow(v, 1, maxK)
      else if (v.cols === 1) v = grow(v, maxK, 1)
      else throw new MError(`Cannot grow a ${v.rows}x${v.cols} matrix with a single index ${maxK}: use two indexes, like ${name ?? 'A'}(row, col) = value.`)
    }
    return writeElements(v, lin, rhs, wasEmpty)
  }
  for (let k = 2; k < args.length; k++) {
    const a = args[k]
    if (a !== 'colon' && !(a.kind === 'tensor' && a.re.every(x => x === 1))) throw new MError('Only 2-D arrays are supported: a third index must be 1.')
  }
  // A(i, :) = row  on an empty A takes its width from the right side
  let rowsArg = args[0], colsArg = args[1]
  let targetRows = v.rows, targetCols = v.cols
  if (wasEmpty && rhs.kind !== 'fn') {
    const rr = rhs.kind === 'tensor' || rhs.kind === 'cell' || rhs.kind === 'struct' || rhs.kind === 'string' ? rhs : null
    if (rowsArg === 'colon' && rr) targetRows = Math.max(targetRows, numel(rhs) === 1 ? 1 : rr.rows)
    if (colsArg === 'colon' && rr) targetCols = Math.max(targetCols, numel(rhs) === 1 ? 1 : (rowsArg === 'colon' ? rr.cols : numel(rhs)))
  }
  const ri = rowsArg === 'colon' ? Array.from({ length: targetRows }, (_, i) => i) : positions(rowsArg, v.rows, name, true)
  const ci = colsArg === 'colon' ? Array.from({ length: targetCols }, (_, i) => i) : positions(colsArg, v.cols, name, true)
  const needR = Math.max(targetRows, ri.length ? maxOf(ri) + 1 : 0)
  const needC = Math.max(targetCols, ci.length ? maxOf(ci) + 1 : 0)
  v = grow(v, needR, needC)
  const lin: number[] = []
  for (const c of ci) for (const r of ri) lin.push(c * v.rows + r)
  // shape check (allow same count; MATLAB also allows matching non-singleton dims)
  return writeElements(v, lin, rhs, wasEmpty || wasUndefined)
}

function writeElements(v: Grid, lin: number[], rhs: MValue, wasEmpty: boolean): Grid {
  const el = rhsElements(v, rhs, lin.length)
  if (v.kind === 'tensor') {
    const cls = mergedClass(v, el.cls, wasEmpty)
    const re = v.re.slice()
    let im = v.im ? v.im.slice() : undefined
    if (el.im && !im) im = new Array(re.length).fill(0)
    lin.forEach((k, i) => {
      re[k] = isInt(cls) || cls === 'logical' && el.cls === 'logical' ? castNum(el.re![i], cls) : el.re![i]
      if (im) im[k] = el.im ? el.im[i] : 0
    })
    const finalCls = cls === 'logical' && el.cls !== 'logical' ? 'double' : cls
    return tensor(v.rows, v.cols, finalCls === 'char' || isInt(finalCls) ? re.map(x => castNum(x, finalCls)) : re, finalCls, im)
  }
  const data = (v.data as any[]).slice()
  if (v.kind === 'struct' && rhs.kind === 'struct') {
    // merge field lists
    const keys = [...v.keys]
    for (const k of rhs.keys) if (!keys.includes(k)) keys.push(k)
    const empty = () => ({ kind: 'tensor', cls: 'double', rows: 0, cols: 0, re: [] })
    lin.forEach((k, i) => { data[k] = { ...el.data![i] } })
    for (let k = 0; k < data.length; k++) {
      const d = { ...data[k] }
      for (const key of keys) if (!(key in d)) d[key] = empty()
      data[k] = d
    }
    return { ...v, keys, data }
  }
  lin.forEach((k, i) => { data[k] = el.data![i] })
  return { ...v, data } as Grid
}

export function deleteParts(v: Grid, args: IndexArg[], name?: string): Grid {
  const n = v.rows * v.cols
  if (args.length === 1) {
    const del = new Set(args[0] === 'colon' ? Array.from({ length: n }, (_, i) => i) : positions(args[0], n, name))
    const keep = Array.from({ length: n }, (_, i) => i).filter(i => !del.has(i))
    if (v.rows !== 1 && v.cols !== 1 && del.size > 0 && del.size < n) {
      return pick(v, keep, 1, keep.length)
    }
    return v.cols === 1 && v.rows !== 1 ? pick(v, keep, keep.length, 1) : pick(v, keep, keep.length ? 1 : (v.rows === 1 ? 1 : 0), keep.length)
  }
  const allRows = args[0] === 'colon' || positions(args[0], v.rows, name).length === v.rows
  const allCols = args[1] === 'colon' || positions(args[1], v.cols, name).length === v.cols
  if (allRows) {
    const del = new Set(args[1] === 'colon' ? Array.from({ length: v.cols }, (_, i) => i) : positions(args[1], v.cols, name))
    const keepC = Array.from({ length: v.cols }, (_, i) => i).filter(i => !del.has(i))
    const lin: number[] = []
    for (const c of keepC) for (let r = 0; r < v.rows; r++) lin.push(c * v.rows + r)
    return pick(v, lin, v.rows, keepC.length)
  }
  if (allCols) {
    const del = new Set(positions(args[0], v.rows, name))
    const keepR = Array.from({ length: v.rows }, (_, i) => i).filter(i => !del.has(i))
    const lin: number[] = []
    for (let c = 0; c < v.cols; c++) for (const r of keepR) lin.push(c * v.rows + r)
    return pick(v, lin, keepR.length, v.cols)
  }
  throw new MError('To delete from a matrix, delete whole rows A(i, :) = [] or whole columns A(:, j) = [].')
}

export function assignBrace(base: MValue | undefined, args: IndexArg[], rhs: MValue, name?: string): MValue {
  let v: MValue | undefined = base
  if (!v || (v.kind === 'tensor' && v.rows * v.cols === 0)) v = { kind: 'cell', rows: 0, cols: 0, data: [] }
  if (v.kind !== 'cell') throw new MError(`${name ?? 'This value'} is ${className(v)}, not a cell array, so { } cannot be used to assign into it. Use ( ), or make it a cell first: ${name ?? 'c'} = {};`)
  return assignParen(v, args, { kind: 'cell', rows: 1, cols: 1, data: [rhs] }, name)
}

export function setField(base: MValue | undefined, field: string, rhs: MValue, name?: string): MValue {
  if (!base || (base.kind === 'tensor' && base.rows * base.cols === 0)) {
    return { kind: 'struct', rows: 1, cols: 1, keys: [field], data: [{ [field]: rhs }] }
  }
  if (base.kind === 'object') return { ...base, props: { ...base.props, [field]: rhs } }
  if (base.kind !== 'struct') {
    throw new MError(`${name ?? 'This value'} is ${className(base)}, so it cannot have fields. Use a new name for the struct, or clear ${name ?? 'it'} first.`)
  }
  if (base.data.length !== 1) {
    if (base.data.length === 0) return { kind: 'struct', rows: 1, cols: 1, keys: base.keys.includes(field) ? base.keys : [...base.keys, field], data: [{ ...Object.fromEntries(base.keys.map(k => [k, tensor(0, 0, [])])), [field]: rhs }] }
    throw new MError(`${name ?? 'This'} is a ${base.rows}x${base.cols} struct array; pick one element first, like ${name ?? 's'}(2).${field} = value.`)
  }
  const keys = base.keys.includes(field) ? base.keys : [...base.keys, field]
  return { ...base, keys, data: [{ ...base.data[0], [field]: rhs }] }
}

// ── containers.Map ──────────────────────────────────────────────────────────

function mapKey(m: { keyType: string }, k: IndexArg): string | number {
  if (k === 'colon') throw new MError('Map keys cannot be :.')
  if (k.kind === 'tensor' && k.cls === 'char') return codesToString(k.re)
  if (k.kind === 'string' && k.data.length === 1) return k.data[0]
  if (k.kind === 'tensor' && k.re.length === 1) return k.re[0]
  throw new MError('A map key must be one text or one number.')
}

function mapGet(m: Extract<MValue, { kind: 'map' }>, k: IndexArg): MValue {
  const key = mapKey(m, k)
  if (!m.map.has(key)) throw new MError(`The key '${key}' is not in the map. Check with isKey(m, key) first.`)
  return m.map.get(key)!
}

function mapSet(m: Extract<MValue, { kind: 'map' }>, k: IndexArg, v: MValue): MValue {
  // containers.Map is a handle object in MATLAB: change it in place
  m.map.set(mapKey(m, k), v)
  return m
}
