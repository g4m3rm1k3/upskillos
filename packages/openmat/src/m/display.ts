// MATLAB-style display of values (what appears when a statement has no ';').
import {
  MValue, Tensor, toStr, className, maxOf, minOf,
} from './values.js'

export type DisplayFormat = 'short' | 'long' | 'shortg' | 'longg' | 'rat'

const fmtState: { f: DisplayFormat } = { f: 'short' }
export function setFormat(f: string) {
  const k = f.toLowerCase().replace(/\s+/g, '')
  fmtState.f = (['short', 'long', 'shortg', 'longg', 'rat'].includes(k) ? k : 'short') as DisplayFormat
}
export function getFormat() { return fmtState.f }

const decimals = () => (fmtState.f === 'long' || fmtState.f === 'longg' ? 15 : 4)

function special(x: number): string | null {
  if (Number.isNaN(x)) return 'NaN'
  if (x === Infinity) return 'Inf'
  if (x === -Infinity) return '-Inf'
  return null
}

function sigDigits() { return fmtState.f === 'long' || fmtState.f === 'longg' ? 15 : 5 }

/** One number in format short / long. */
export function formatScalar(x: number): string {
  const s = special(x)
  if (s) return s
  if (Number.isInteger(x) && Math.abs(x) < 1e10) return String(x)
  if (fmtState.f === 'shortg' || fmtState.f === 'longg') {
    return trimG(x.toPrecision(sigDigits()))
  }
  if (fmtState.f === 'rat') return rat(x)
  const a = Math.abs(x)
  if (a >= 0.001 && a < 1000) return x.toFixed(decimals())
  return expo(x, decimals())
}

function expo(x: number, d: number): string {
  const [m, e] = x.toExponential(d).split('e')
  const n = Number(e)
  return `${m}e${n < 0 ? '-' : '+'}${String(Math.abs(n)).padStart(2, '0')}`
}

function trimG(s: string): string {
  if (s.includes('e')) {
    const [m, e] = s.split('e')
    const n = Number(e)
    return `${m.includes('.') ? m.replace(/0+$/, '').replace(/\.$/, '') : m}e${n < 0 ? '-' : '+'}${String(Math.abs(n)).padStart(2, '0')}`
  }
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s
}

function rat(x: number): string {
  // continued fraction approximation, like MATLAB's format rat
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x
  for (let i = 0; i < 20; i++) {
    const a = Math.floor(b)
    ;[h1, h0] = [a * h1 + h0, h1]
    ;[k1, k0] = [a * k1 + k0, k1]
    if (Math.abs(x - h1 / k1) < Math.abs(x) * 1e-10 || b - a === 0) break
    b = 1 / (b - a)
  }
  return k1 === 1 ? String(h1) : `${h1}/${k1}`
}

function formatComplex(re: number, im: number): string {
  const r = formatScalar(re)
  const i = formatScalar(Math.abs(im))
  return `${r} ${im < 0 || Object.is(im, -0) ? '-' : '+'} ${i}i`
}

/** Lines of a numeric matrix, right-aligned in columns. */
function matrixLines(t: Tensor): string[] {
  const { rows, cols } = t
  const logical = t.cls === 'logical'
  const allInt = t.re.every(x => (Number.isInteger(x) && Math.abs(x) < 1e10) || !Number.isFinite(x)) && !t.im
  let cells: string[]
  let width: number
  if (t.im) {
    cells = t.re.map((x, k) => formatComplex(x, t.im![k]))
    width = maxOf(cells.map(c => c.length)) + 3
  } else if (logical) {
    cells = t.re.map(x => String(x))
    width = 4
  } else if (allInt) {
    cells = t.re.map(x => special(x) ?? String(x))
    width = Math.max(6, maxOf(cells.map(c => c.length)) + 3)
  } else {
    const finite = t.re.filter(x => Number.isFinite(x) && x !== 0).map(Math.abs)
    const maxA = finite.length ? maxOf(finite) : 1
    const minA = finite.length ? minOf(finite) : 1
    const fixed = fmtState.f === 'short' || fmtState.f === 'long' ? maxA < 1000 && minA >= 0.001 : true
    if (fmtState.f === 'shortg' || fmtState.f === 'longg' || fmtState.f === 'rat') cells = t.re.map(formatScalar)
    else cells = t.re.map(x => special(x) ?? (fixed ? x.toFixed(decimals()) : expo(x, decimals())))
    width = maxOf(cells.map(c => c.length)) + 3
  }
  const lines: string[] = []
  for (let i = 0; i < rows; i++) {
    let line = ''
    for (let j = 0; j < cols; j++) line += cells[j * rows + i].padStart(width)
    lines.push(line)
  }
  return lines
}

const sizeText = (r: number, c: number) => `${r}×${c}`

/** Short description used inside cells and struct field listings. */
export function brief(v: MValue, inCell = false): string {
  switch (v.kind) {
    case 'tensor': {
      if (v.cls === 'char' && v.rows <= 1) return `'${toStr(v)}'`
      const n = v.rows * v.cols
      if (n === 0) return inCell ? `${sizeText(v.rows, v.cols)} ${v.cls}` : '[]'
      if (n === 1) {
        const s = v.im ? formatComplex(v.re[0], v.im[0]) : formatScalar(v.re[0])
        return inCell ? `[${s}]` : s
      }
      if (v.rows === 1 && n <= 10 && !v.im) return `[${v.re.map(x => formatScalar(x)).join(' ')}]`
      return `${inCell ? '' : '['}${sizeText(v.rows, v.cols)} ${v.cls}${inCell ? '' : ']'}`
    }
    case 'string': return v.data.length === 1 ? `"${v.data[0]}"` : `[${sizeText(v.rows, v.cols)} string]`
    case 'cell': return `{${sizeText(v.rows, v.cols)} cell}`
    case 'struct': return `[${sizeText(v.rows, v.cols)} struct]`
    case 'fn': return v.text
    case 'map': return '[1×1 containers.Map]'
    case 'object': return `[1×1 ${v.className}]`
    case 'opaque': return `[${v.cls}]`
  }
}

/** The body shown by disp(v). */
export function dispText(v: MValue): string {
  switch (v.kind) {
    case 'tensor': {
      if (v.cls === 'char') {
        if (v.rows <= 1) return toStr(v)
        return toStr(v)
      }
      const n = v.rows * v.cols
      if (n === 0) return ''
      if (n === 1) return v.im ? formatComplex(v.re[0], v.im[0]) : formatScalar(v.re[0])
      return matrixLines(v).join('\n')
    }
    case 'string': {
      if (v.data.length === 1) return v.data[0]
      return gridLines(v.rows, v.cols, k => `"${v.data[k]}"`).join('\n')
    }
    case 'cell': {
      if (v.data.length === 0) return '{}'
      return gridLines(v.rows, v.cols, k => cellItem(v.data[k])).join('\n')
    }
    case 'struct': return structBody(v).join('\n')
    case 'fn': return v.text
    case 'map': return `  Map with properties:\n\n    Count: ${v.map.size}\n    KeyType: ${v.keyType}\n    ValueType: any`
    case 'object': return [`  ${v.className} with properties:`, '', ...Object.entries(v.props).map(([k, x]) => `    ${k}: ${brief(x)}`)].join('\n')
    case 'opaque': return opaqueText(v.v)
  }
}

function opaqueText(x: unknown): string {
  if (x && typeof x === 'object' && 'toString' in (x as any) && (x as any).toString !== Object.prototype.toString) return String(x)
  try { return JSON.stringify(x) } catch { return String(x) }
}

function cellItem(v: MValue): string {
  if (v.kind === 'tensor' && v.cls === 'char' && v.rows <= 1) return `{'${toStr(v)}'}`
  if (v.kind === 'tensor') {
    const n = v.rows * v.cols
    if (n === 0) return `{${sizeText(v.rows, v.cols)} ${v.cls}}`
    if (n === 1) return `{[${v.im ? formatComplex(v.re[0], v.im[0]) : formatScalar(v.re[0])}]}`
    if (v.rows === 1 && n <= 10 && !v.im) return `{[${v.re.map(x => formatScalar(x)).join(' ')}]}`
    return `{${sizeText(v.rows, v.cols)} ${v.cls}}`
  }
  if (v.kind === 'string' && v.data.length === 1) return `{["${v.data[0]}"]}`
  if (v.kind === 'fn') return `{${v.text}}`
  return `{${sizeText(...(v.kind === 'cell' || v.kind === 'struct' || v.kind === 'string' ? [v.rows, v.cols] as [number, number] : [1, 1] as [number, number]))} ${className(v)}}`
}

function gridLines(rows: number, cols: number, item: (k: number) => string): string[] {
  const items = Array.from({ length: rows * cols }, (_, k) => item(k))
  const widths = Array.from({ length: cols }, (_, j) => maxOf(Array.from({ length: rows }, (_, i) => items[j * rows + i].length)))
  const lines: string[] = []
  for (let i = 0; i < rows; i++) {
    lines.push('    ' + Array.from({ length: cols }, (_, j) => items[j * rows + i].padEnd(widths[j])).join('    ').trimEnd())
  }
  return lines
}

function structBody(v: Extract<MValue, { kind: 'struct' }>): string[] {
  if (v.data.length === 1) {
    const w = Math.max(0, ...v.keys.map(k => k.length))
    return [...v.keys.map(k => `    ${k.padStart(w)}: ${brief(v.data[0][k])}`)]
  }
  return [`  ${sizeText(v.rows, v.cols)} struct array with fields:`, '', ...v.keys.map(k => `    ${k}`)]
}

/** What `name = value` without a semicolon prints. */
export function displayAssignment(name: string, v: MValue): string {
  switch (v.kind) {
    case 'tensor': {
      const n = v.rows * v.cols
      if (v.cls === 'char') {
        if (v.rows <= 1) return `${name} = '${toStr(v)}'`
        const lines: string[] = []
        for (let i = 0; i < v.rows; i++) {
          let s = ''
          for (let j = 0; j < v.cols; j++) s += String.fromCharCode(v.re[j * v.rows + i])
          lines.push(`    '${s}'`)
        }
        return `${name} =\n${lines.join('\n')}`
      }
      if (n === 0) return `${name} =\n     []`
      if (v.cls === 'logical') return `${name} =\n  logical\n${matrixLines(v).join('\n')}`
      if (n === 1) return `${name} = ${v.im ? formatComplex(v.re[0], v.im[0]) : formatScalar(v.re[0])}`
      return `${name} =\n${matrixLines(v).join('\n')}`
    }
    case 'string':
      if (v.data.length === 1) return `${name} = "${v.data[0]}"`
      return `${name} =\n  ${sizeText(v.rows, v.cols)} string array\n${dispText(v)}`
    case 'cell':
      if (v.data.length === 0) return `${name} =\n  ${sizeText(v.rows, v.cols)} empty cell array`
      return `${name} =\n  ${sizeText(v.rows, v.cols)} cell array\n${dispText(v)}`
    case 'struct':
      if (v.data.length === 1) return `${name} = \n  struct with fields:\n\n${structBody(v).join('\n')}`
      return `${name} = \n${structBody(v).join('\n')}`
    case 'fn': return `${name} =\n  function_handle with value:\n    ${v.text}`
    case 'map': return `${name} = \n${dispText(v)}`
    case 'object': return `${name} = \n${dispText(v)}`
    case 'opaque': return `${name} =\n${opaqueText(v.v)}`
  }
}
