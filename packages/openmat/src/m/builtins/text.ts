// Text builtins: printing, formatting and string handling.
import {
  MValue, Tensor, MError, num, bool, tensor, str, toStr, toNum, className, isChar, cellRow, numel, dims, maxOf, minOf, codesToString,
} from '../values.js'
import { dispText, displayAssignment } from '../display.js'
import type { Builtin, Interp } from '../interp.js'

// ── sprintf ─────────────────────────────────────────────────────────────────

type Item = number | string

function flattenArgs(args: MValue[], fn: string): Item[] {
  const items: Item[] = []
  for (const a of args) {
    if (a.kind === 'tensor') {
      if (a.cls === 'char') {
        if (a.rows <= 1) items.push(toStr(a))
        else for (let j = 0; j < a.cols; j++) for (let i = 0; i < a.rows; i++) items.push(String.fromCharCode(a.re[j * a.rows + i]))
      } else items.push(...a.re)
    } else if (a.kind === 'string') items.push(...a.data)
    else if (a.kind === 'cell') throw new MError(`${fn} cannot print a cell array. Take the element out with { }, like c{k}, or use strjoin(c, ', ').`)
    else if (a.kind === 'opaque') items.push(String((a.v as any)?.toString?.() ?? a.v))
    else throw new MError(`${fn} cannot print ${className(a)} values.`)
  }
  return items
}

function unescape(fmt: string): string {
  return fmt.replace(/\\(n|t|r|\\|a|b|f|v|x[0-9A-Fa-f]{1,2}|[0-7]{1,3})/g, (_, c: string) => {
    if (c === 'n') return '\n'
    if (c === 't') return '\t'
    if (c === 'r') return '\r'
    if (c === '\\') return '\\'
    if (c === 'a') return '\x07'
    if (c === 'b') return '\b'
    if (c === 'f') return '\f'
    if (c === 'v') return '\v'
    if (c[0] === 'x') return String.fromCharCode(parseInt(c.slice(1), 16))
    return String.fromCharCode(parseInt(c, 8))
  })
}

function expForm(x: number, p: number, upper: boolean): string {
  let s = x.toExponential(p)
  s = s.replace(/e([+-])(\d)$/, 'e$10$2')
  return upper ? s.toUpperCase() : s
}

function gForm(x: number, p: number, upper: boolean, alt: boolean): string {
  if (p === 0) p = 1
  if (x === 0) return '0'
  const e = Math.floor(Math.log10(Math.abs(x)))
  let s: string
  // C rule: use exponent form when exp < -4 or exp >= precision (after rounding)
  const rounded = Number(x.toPrecision(p))
  const e2 = rounded === 0 ? e : Math.floor(Math.log10(Math.abs(rounded)))
  if (e2 < -4 || e2 >= p) {
    s = expForm(x, p - 1, upper)
    if (!alt) s = s.replace(/\.?0+(e)/i, '$1')
  } else {
    s = x.toFixed(Math.max(0, p - 1 - e2))
    if (!alt && s.includes('.')) s = s.replace(/\.?0+$/, '')
  }
  return upper ? s.toUpperCase() : s
}

function special(x: number): string | null {
  if (Number.isNaN(x)) return 'NaN'
  if (x === Infinity) return 'Inf'
  if (x === -Infinity) return '-Inf'
  return null
}

function convert(spec: { flags: string; width: number | null; prec: number | null; conv: string }, item: Item): string {
  const { flags, conv } = spec
  let prec = spec.prec
  let s: string
  const lc = conv.toLowerCase()
  if (typeof item === 'string') {
    if (lc === 's' || lc === 'c') s = prec != null && lc === 's' ? item.slice(0, prec) : item
    else {
      // numeric conversion of text: MATLAB prints the text as is when it is not a number
      s = item
    }
  } else {
    const x = item
    const sp = special(x)
    if (lc === 'c') s = String.fromCharCode(x)
    else if (lc === 's') s = Number.isInteger(x) ? String.fromCharCode(x) : (sp ?? expForm(x, prec ?? 6, false))
    else if (sp) s = sp
    else if (lc === 'd' || lc === 'i' || lc === 'u') {
      if (!Number.isInteger(x)) s = expForm(x, prec ?? 6, false)
      else s = String(Math.abs(x))
      if (Number.isInteger(x) && x < 0) s = '-' + s
    } else if (lc === 'x' || lc === 'o') {
      s = Number.isInteger(x) ? Math.abs(x).toString(lc === 'x' ? 16 : 8) : expForm(x, prec ?? 6, false)
      if (conv === 'X') s = s.toUpperCase()
    } else if (lc === 'f') s = x.toFixed(prec ?? 6)
    else if (lc === 'e') s = expForm(x, prec ?? 6, conv === 'E')
    else s = gForm(x, prec ?? 6, conv === 'G', flags.includes('#'))
    if (typeof x === 'number' && !sp && lc !== 'c' && lc !== 's') {
      if (flags.includes('+') && x >= 0) s = '+' + s
      else if (flags.includes(' ') && x >= 0) s = ' ' + s
    }
  }
  const width = spec.width ?? 0
  if (s.length < width) {
    if (flags.includes('-')) s = s.padEnd(width)
    else if (flags.includes('0') && typeof item === 'number' && Number.isFinite(item) && !'sc'.includes(lc)) {
      const sign = /^[+\- ]/.test(s) ? s[0] : ''
      s = sign + s.slice(sign.length).padStart(width - sign.length, '0')
    } else s = s.padStart(width)
  }
  return s
}

export function formatText(fmtIn: string, args: MValue[], fn = 'sprintf'): string {
  const fmt = unescape(fmtIn)
  const items = flattenArgs(args, fn)
  const re = /%(%|([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d+))?([diouxXeEfgGcs]))/g
  const specs = [...fmt.matchAll(re)].filter(m => m[1] !== '%')
  if (specs.length === 0) return fmt.replace(/%%/g, '%')
  let out = ''
  let k = 0
  let first = true
  while (first || k < items.length) {
    first = false
    let last = 0
    let stopped = false
    for (const m of fmt.matchAll(re)) {
      out += fmt.slice(last, m.index)
      last = m.index! + m[0].length
      if (m[1] === '%') { out += '%'; continue }
      let width: number | null = m[3] == null ? null : m[3] === '*' ? Number(items[k++]) : Number(m[3])
      let prec: number | null = m[4] == null ? null : m[4] === '*' ? Number(items[k++]) : Number(m[4])
      if (k >= items.length) {
        if (items.length === 0) { continue }
        stopped = true
        break
      }
      out += convert({ flags: m[2] ?? '', width, prec, conv: m[5] }, items[k++])
    }
    if (!stopped) out += fmt.slice(last).replace(/%%/g, '%')
    if (items.length === 0 || stopped) break
  }
  return out
}

// ── number to text ──────────────────────────────────────────────────────────

export function num2strScalar(x: number): string {
  const sp = special(x)
  if (sp) return sp
  if (Number.isInteger(x)) return String(x)
  const digits = Math.min(16, Math.max(5, Math.floor(Math.log10(Math.abs(x))) + 5))
  return gForm(x, digits, false, false)
}

function num2strB(args: MValue[]): MValue[] {
  const v = args[0]
  if (isChar(v)) return [v]
  if (v.kind === 'string') return [str(v.data.join(' '))]
  if (v.kind !== 'tensor') throw new MError(`num2str needs a number, got ${className(v)}.`)
  let one: (x: number, k: number) => string
  if (args[1] && isChar(args[1])) {
    const f = toStr(args[1])
    one = x => formatText(f, [num(x)])
  } else if (args[1]) {
    const p = toNum(args[1])
    one = x => special(x) ?? gForm(x, p, false, false)
  } else one = x => num2strScalar(x)
  const cplx = (k: number) => {
    const re = one(v.re[k], k), im = v.im ? v.im[k] : 0
    if (!im) return re
    return `${re}${im < 0 ? '-' : '+'}${one(Math.abs(im), k)}i`
  }
  if (v.rows * v.cols === 1) return [str(cplx(0))]
  if (v.rows * v.cols === 0) return [str('')]
  const cells = v.re.map((_, k) => cplx(k))
  const w = maxOf(cells.map(c => c.length))
  const lines: string[] = []
  for (let i = 0; i < v.rows; i++) {
    const parts: string[] = []
    for (let j = 0; j < v.cols; j++) parts.push(cells[j * v.rows + i].padStart(w))
    lines.push(parts.join('  '))
  }
  // drop the leading spaces every row shares
  const minLead = minOf(lines.map(l => l.length - l.trimStart().length))
  return [charMatrix(lines.map(l => l.slice(minLead)))]
}

export function charMatrix(lines: string[]): Tensor {
  const w = Math.max(0, ...lines.map(l => l.length))
  const r = lines.length
  const re = new Array(r * w)
  for (let i = 0; i < r; i++) for (let j = 0; j < w; j++) re[j * r + i] = (lines[i][j] ?? ' ').charCodeAt(0)
  return tensor(r, w, re, 'char')
}

function mat2strB(args: MValue[]): MValue[] {
  const v = args[0]
  const p = args[1] ? toNum(args[1]) : 15
  const f = (x: number) => special(x) ?? (Number.isInteger(x) ? String(x) : gForm(x, p, false, false))
  if (isChar(v)) return [str(`'${toStr(v)}'`)]
  if (v.kind !== 'tensor') throw new MError(`mat2str needs a numeric or char array, got ${className(v)}.`)
  const el = (k: number) => v.cls === 'logical' ? (v.re[k] ? 'true' : 'false') : f(v.re[k])
  if (v.rows * v.cols === 1) return [str(el(0))]
  const rows: string[] = []
  for (let i = 0; i < v.rows; i++) {
    const parts: string[] = []
    for (let j = 0; j < v.cols; j++) parts.push(el(j * v.rows + i))
    rows.push(parts.join(' '))
  }
  return [str(`[${rows.join(';')}]`)]
}

// ── text inputs ─────────────────────────────────────────────────────────────

/** A text argument, or each text of a cell / string array. */
function texts(v: MValue, fn: string): { list: string[]; shape: [number, number]; scalar: boolean; kind: 'char' | 'cell' | 'string' } {
  if (isChar(v)) return { list: [toStr(v)], shape: [1, 1], scalar: true, kind: 'char' }
  if (v.kind === 'string') return { list: v.data, shape: [v.rows, v.cols], scalar: v.data.length === 1, kind: 'string' }
  if (v.kind === 'cell') return { list: v.data.map(x => (isChar(x) || x.kind === 'string' ? toStr(x) : (() => { throw new MError(`${fn}: every cell must hold text.`) })())), shape: [v.rows, v.cols], scalar: false, kind: 'cell' }
  if (v.kind === 'tensor' && v.rows * v.cols === 0) return { list: [''], shape: [1, 1], scalar: true, kind: 'char' }
  throw new MError(`${fn} needs text (a 'char' or "string"), got ${className(v)}.`)
}

function textResult(list: string[], like: ReturnType<typeof texts>): MValue {
  if (like.kind === 'char') return str(list[0])
  if (like.kind === 'string') return { kind: 'string', rows: like.shape[0], cols: like.shape[1], data: list }
  return { kind: 'cell', rows: like.shape[0], cols: like.shape[1], data: list.map(s => str(s)) }
}

const mapText = (fn: string, f: (s: string) => string): Builtin => (args) => {
  if (args[0].kind === 'tensor' && args[0].cls !== 'char') return [args[0]]
  const t = texts(args[0], fn)
  return [textResult(t.list.map(f), t)]
}

function logicalLike(values: boolean[], t: ReturnType<typeof texts>): MValue {
  if (t.scalar && t.kind !== 'cell') return bool(values[0])
  return tensor(t.shape[0], t.shape[1], values.map(Number), 'logical')
}

function isTextValue(v: MValue) { return isChar(v) || v.kind === 'string' }

const strcmpLike = (fn: string, eq: (a: string, b: string) => boolean): Builtin => (args) => {
  const [a, b] = args
  const aText = isTextValue(a) || a.kind === 'cell', bText = isTextValue(b) || b.kind === 'cell'
  if (!aText || !bText) return [bool(false)]
  const A = a.kind === 'cell' ? a.data.map(x => (isTextValue(x) ? toStr(x) : null)) : a.kind === 'string' ? a.data : [toStr(a)]
  const B = b.kind === 'cell' ? b.data.map(x => (isTextValue(x) ? toStr(x) : null)) : b.kind === 'string' ? b.data : [toStr(b)]
  const n = Math.max(A.length, B.length)
  if (A.length > 1 && B.length > 1 && A.length !== B.length) throw new MError(`${fn}: the two cell arrays must be the same size.`)
  const out: number[] = []
  for (let k = 0; k < n; k++) {
    const x = A[A.length === 1 ? 0 : k], y = B[B.length === 1 ? 0 : k]
    out.push(+(x != null && y != null && eq(x, y)))
  }
  const shapeFrom = a.kind === 'cell' || (a.kind === 'string' && a.data.length > 1) ? a : b.kind === 'cell' || (b.kind === 'string' && b.data.length > 1) ? b : null
  if (!shapeFrom) return [bool(!!out[0])]
  const [r, c] = dims(shapeFrom)
  return [tensor(r, c, out, 'logical')]
}

function regexFrom(pat: string, flags = 'g'): RegExp {
  // MATLAB uses (?<name>...) like JS; translate a few MATLAB-only forms
  const p = pat.replace(/\(\?i\)/g, () => { flags += flags.includes('i') ? '' : 'i'; return '' })
  try { return new RegExp(p, flags) } catch (e: any) { throw new MError(`The pattern '${pat}' is not a valid regular expression: ${e.message}`) }
}

const regexpB = (ignoreCase: boolean): Builtin => (args, nargout) => {
  const s = toStr(args[0], 'regexp text')
  const pat = toStr(args[1], 'regexp pattern')
  const opts = args.slice(2).map(a => toStr(a).toLowerCase())
  const once = opts.includes('once')
  const re = regexFrom(pat, 'g' + (ignoreCase || opts.includes('ignorecase') ? 'i' : ''))
  const matches = [...s.matchAll(re)]
  const pick = once ? matches.slice(0, 1) : matches
  const results: Record<string, () => MValue> = {
    start: () => tensor(1, pick.length, pick.map(m => m.index! + 1)),
    end: () => tensor(1, pick.length, pick.map(m => m.index! + m[0].length)),
    match: () => (once ? (pick[0] ? str(pick[0][0]) : str('')) : cellRow(pick.map(m => str(m[0])))),
    tokens: () => {
      const tok = (m: RegExpMatchArray) => cellRow(m.slice(1).map(x => str(x ?? '')))
      return once ? (pick[0] ? tok(pick[0]) : cellRow([])) : cellRow(pick.map(tok))
    },
    names: () => {
      const g = pick[0]?.groups ?? {}
      return { kind: 'struct', rows: 1, cols: 1, keys: Object.keys(g), data: [Object.fromEntries(Object.entries(g).map(([k, v]) => [k, str(v ?? '')]))] }
    },
    split: () => cellRow(s.split(new RegExp(re.source, re.flags.replace('g', ''))).map(x => str(x))),
  }
  const selected = opts.filter(o => o in results)
  const order = selected.length ? selected : ['start', 'end', 'te', 'match', 'tokens', 'names', 'split'].filter(o => o in results)
  return order.slice(0, Math.max(1, nargout)).map(o => results[o]())
}

function containsLike(fn: string, test: (s: string, p: string) => boolean): Builtin {
  return (args) => {
    const t = texts(args[0], fn)
    const pats = texts(args[1], fn).list
    const ic = args.length >= 4 && toStr(args[2]).toLowerCase() === 'ignorecase' && toNum(args[3]) !== 0
    const vals = t.list.map(s => pats.some(p => (ic ? test(s.toLowerCase(), p.toLowerCase()) : test(s, p))))
    return [logicalLike(vals, t)]
  }
}

function strsplitB(args: MValue[]): MValue[] {
  const s = toStr(args[0], 'strsplit text')
  if (args.length < 2) return [cellRow(s.trim() === '' ? [str('')] : s.split(/\s+/).map(x => str(x)))]
  const delims = texts(args[1], 'strsplit').list.map(d => unescape(d))
  const re = new RegExp(delims.map(d => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'))
  return [cellRow(s.split(re).map(x => str(x)))]
}

function strjoinB(args: MValue[]): MValue[] {
  const t = texts(args[0], 'strjoin')
  const d = args[1] ? unescape(toStr(args[1])) : ' '
  return [str(t.list.join(d))]
}

function strrepB(args: MValue[]): MValue[] {
  const t = texts(args[0], 'strrep')
  const a = toStr(args[1]), b = toStr(args[2])
  return [textResult(t.list.map(s => (a === '' ? s : s.split(a).join(b))), t)]
}

function strcatB(args: MValue[]): MValue[] {
  if (args.some(a => a.kind === 'cell')) {
    const n = maxOf(args.map(a => (a.kind === 'cell' ? a.data.length : 1)))
    const shape = (args.find(a => a.kind === 'cell') as any)
    const out: MValue[] = []
    for (let k = 0; k < n; k++) out.push(str(args.map(a => (a.kind === 'cell' ? toStr(a.data[a.data.length === 1 ? 0 : k]) : toStr(a))).join('')))
    return [{ kind: 'cell', rows: shape.rows, cols: shape.cols, data: out }]
  }
  if (args.some(a => a.kind === 'string')) return [{ kind: 'string', rows: 1, cols: 1, data: [args.map(a => toStr(a)).join('')] }]
  // char arguments lose trailing whitespace
  return [str(args.map(a => (isChar(a) ? toStr(a).replace(/[ \t\n\v\f\r]+$/, '') : a.kind === 'tensor' ? codesToString(a.re) : toStr(a))).join(''))]
}

function stringB(args: MValue[]): MValue[] {
  const v = args[0]
  if (v.kind === 'string') return [v]
  if (isChar(v)) return [{ kind: 'string', rows: 1, cols: 1, data: [toStr(v)] }]
  if (v.kind === 'cell') return [{ kind: 'string', rows: v.rows, cols: v.cols, data: v.data.map(x => toStr(x)) }]
  if (v.kind === 'tensor') return [{ kind: 'string', rows: v.rows, cols: v.cols, data: v.re.map(x => v.cls === 'logical' ? (x ? 'true' : 'false') : num2strScalar(x)) }]
  throw new MError(`Cannot convert ${className(v)} to a string.`)
}

function charB(args: MValue[]): MValue[] {
  if (args.length > 1) return [charMatrix(args.map(a => toStr(a)))]
  const v = args[0]
  if (isChar(v)) return [v]
  if (v.kind === 'tensor') return [{ ...v, cls: 'char', re: v.re.map(x => Math.round(x)) }]
  if (v.kind === 'string') return [v.data.length === 1 ? str(v.data[0]) : charMatrix(v.data)]
  if (v.kind === 'cell') return [charMatrix(v.data.map(x => toStr(x)))]
  if (v.kind === 'opaque' && v.cls === 'sym') return [str(String((v.v as any).toString()))]
  throw new MError(`Cannot convert ${className(v)} to char.`)
}

function str2doubleB(args: MValue[]): MValue[] {
  const conv = (s: string) => {
    const t = s.trim().replace(/,/g, '')
    if (t === '' || !/^[-+]?(\d+\.?\d*|\.\d+)([eEdD][-+]?\d+)?$|^[-+]?(Inf|inf|NaN|nan)$/.test(t)) return NaN
    return Number(t.replace(/[dD]/, 'e').replace(/^([-+]?)inf$/i, '$1Infinity'))
  }
  const v = args[0]
  if (v.kind === 'cell' || (v.kind === 'string' && v.data.length > 1)) {
    const t = texts(v, 'str2double')
    return [tensor(t.shape[0], t.shape[1], t.list.map(conv))]
  }
  if (isChar(v) || v.kind === 'string') return [num(conv(toStr(v)))]
  return [num(NaN)]
}

// ── output ──────────────────────────────────────────────────────────────────

export function textBuiltins(interp: () => Interp, write: (s: string) => void, files: {
  fileWrite: (fid: number, text: string) => boolean
}): Record<string, Builtin> {
  return {
    disp: (args) => {
      if (args.length === 0) throw new MError('disp needs a value to show.')
      const t = dispText(args[0])
      if (args[0].kind === 'tensor' && args[0].rows * args[0].cols === 0 && args[0].cls !== 'char') return []
      write(t + '\n')
      return []
    },
    display: (args) => { write(displayAssignment('ans', args[0]) + '\n'); return [] },
    fprintf: (args, nargout) => {
      let fid = 1
      let rest = args
      if (args.length > 1 && args[0].kind === 'tensor' && args[0].cls !== 'char' && numel(args[0]) === 1) {
        fid = args[0].re[0]
        rest = args.slice(1)
      } else if (args.length === 1 && args[0].kind === 'tensor' && args[0].cls !== 'char') {
        throw new MError('fprintf needs a format text first, like fprintf(\'%d\\n\', x).')
      }
      if (rest.length === 0) return []
      const text = formatText(toStr(rest[0], 'the fprintf format'), rest.slice(1), 'fprintf')
      if (fid === 1 || fid === 2) write(text)
      else if (!files.fileWrite(fid, text)) throw new MError(`fprintf: file id ${fid} is not open. Use fid = fopen(name, 'w') first.`)
      return nargout > 0 ? [num(text.length)] : []
    },
    sprintf: (args) => [str(formatText(toStr(args[0], 'the sprintf format'), args.slice(1)))],
    compose: (args) => [{ kind: 'string', rows: 1, cols: 1, data: [formatText(toStr(args[0]), args.slice(1))] }],
    num2str: num2strB,
    int2str: (args) => num2strB([{ ...(args[0] as Tensor), re: (args[0] as Tensor).re.map(x => Math.round(x)) }]),
    mat2str: mat2strB,
    str2double: str2doubleB,
    string: stringB,
    char: charB,
    strlength: (args) => { const t = texts(args[0], 'strlength'); return [t.scalar && t.kind !== 'cell' ? num(t.list[0].length) : tensor(t.shape[0], t.shape[1], t.list.map(s => s.length))] },
    newline: () => [str('\n')],
    blanks: (args) => [str(' '.repeat(toNum(args[0])))],
    upper: mapText('upper', s => s.toUpperCase()),
    lower: mapText('lower', s => s.toLowerCase()),
    strtrim: mapText('strtrim', s => s.replace(/^[\s\0]+|[\s\0]+$/g, '')),
    deblank: mapText('deblank', s => s.replace(/[\s\0]+$/, '')),
    strcmp: strcmpLike('strcmp', (a, b) => a === b),
    strcmpi: strcmpLike('strcmpi', (a, b) => a.toLowerCase() === b.toLowerCase()),
    strncmp: (args) => { const n = toNum(args[2]); return strcmpLike('strncmp', (a, b) => a.length >= n && b.length >= n && a.slice(0, n) === b.slice(0, n))(args.slice(0, 2), 1, interp()) },
    strncmpi: (args) => { const n = toNum(args[2]); return strcmpLike('strncmpi', (a, b) => a.length >= n && b.length >= n && a.slice(0, n).toLowerCase() === b.slice(0, n).toLowerCase())(args.slice(0, 2), 1, interp()) },
    contains: containsLike('contains', (s, p) => s.includes(p)),
    startsWith: containsLike('startsWith', (s, p) => s.startsWith(p)),
    endsWith: containsLike('endsWith', (s, p) => s.endsWith(p)),
    strfind: (args) => {
      const s = toStr(args[0]), p = toStr(args[1])
      const out: number[] = []
      if (p.length) for (let k = s.indexOf(p); k >= 0; k = s.indexOf(p, k + 1)) out.push(k + 1)
      return [out.length ? tensor(1, out.length, out) : tensor(1, 0, [])]
    },
    strsplit: strsplitB,
    split: (args) => { const r = strsplitB(args)[0] as any; return [{ kind: 'string', rows: r.cols, cols: 1, data: r.data.map((x: MValue) => toStr(x)) }] },
    strjoin: strjoinB,
    join: strjoinB,
    strrep: strrepB,
    replace: strrepB,
    erase: (args) => strrepB([args[0], args[1], str('')]),
    strcat: strcatB,
    regexp: regexpB(false),
    regexpi: regexpB(true),
    regexprep: (args) => {
      const t = texts(args[0], 'regexprep')
      const re = regexFrom(toStr(args[1]), 'g' + (args.slice(3).some(a => isChar(a) && toStr(a).toLowerCase() === 'ignorecase') ? 'i' : ''))
      const rep = toStr(args[2]).replace(/\$(\d)/g, '$$$1')
      return [textResult(t.list.map(s => s.replace(re, rep)), t)]
    },
    isspace: (args) => { const s = toStr(args[0]); return [tensor(1, s.length, Array.from(s, c => +/\s/.test(c)), 'logical')] },
    isletter: (args) => { const s = toStr(args[0]); return [tensor(1, s.length, Array.from(s, c => +/[A-Za-z]/.test(c)), 'logical')] },
    isstrprop: (args) => {
      const s = toStr(args[0]), kind = toStr(args[1])
      const test: Record<string, RegExp> = { alpha: /[A-Za-z]/, digit: /[0-9]/, alphanum: /[A-Za-z0-9]/, wspace: /\s/, upper: /[A-Z]/, lower: /[a-z]/, punct: /[!-/:-@[-`{-~]/ }
      const r = test[kind] ?? /$^/
      return [tensor(1, s.length, Array.from(s, c => +r.test(c)), 'logical')]
    },
    fliplr_text: (args) => [str(toStr(args[0]).split('').reverse().join(''))],
    iscellstr: (args) => [bool(args[0].kind === 'cell' && args[0].data.every(x => isChar(x)))],
  }
}
