// Formats a value the way Node's console.log (util.inspect) does, so code run in the page prints
// what a learner sees in a terminal or a browser console and what lessons show:
//   undefined, NaN, -0, 10n, [ 1, 2, 3 ], { a: 1, b: 'x' }, Map(1) { 'a' => 1 }, Set(2) { 1, 2 },
//   [Function: greet], [class Point], Point { x: 1 }, 2026-01-01T00:00:00.000Z, /ab+c/g,
//   Error: boom, [Circular *1].
// Top-level strings print raw; strings inside containers are quoted with single quotes. A container
// that would be longer than 72 characters on one line is broken one entry per line, two spaces deep.
// Node also packs long number arrays into columns; that is the one layout not copied here.
const WIDTH = 72
const MAX_DEPTH = 2

function quote(s) {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'"
  return q + s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(new RegExp(q, 'g'), '\\' + q) + q
}

const keyText = k => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : quote(k))

function inspect(v, depth, seen, indent) {
  if (v === null) return 'null'
  switch (typeof v) {
    case 'undefined': return 'undefined'
    case 'string': return quote(v)
    case 'number': return Object.is(v, -0) ? '-0' : String(v)
    case 'bigint': return `${v}n`
    case 'boolean': return String(v)
    case 'symbol': return v.toString()
    case 'function': {
      if (/^class[\s{]/.test(Function.prototype.toString.call(v))) return `[class ${v.name || '(anonymous)'}]`
      return v.name ? `[Function: ${v.name}]` : '[Function (anonymous)]'
    }
  }
  if (seen.includes(v)) return '[Circular *1]'
  if (v instanceof Date) return isNaN(v) ? 'Invalid Date' : v.toISOString()
  if (v instanceof RegExp) return String(v)
  if (v instanceof Error) return v.stack && !/^\s*at /m.test(v.stack) ? v.stack : `${v.name}: ${v.message}`
  if (typeof Promise !== 'undefined' && v instanceof Promise) return 'Promise { <pending> }'

  const next = [...seen, v]
  const inner = indent + '  '
  const item = x => inspect(x, depth + 1, next, inner)
  let open, close, parts
  if (Array.isArray(v)) {
    if (depth > MAX_DEPTH) return '[Array]'
    if (v.length === 0) return '[]'
    open = '['; close = ']'
    parts = []
    for (let i = 0; i < v.length; i++) parts.push(i in v ? item(v[i]) : '<1 empty item>')
    for (const k of Object.keys(v)) if (!/^\d+$/.test(k)) parts.push(`${keyText(k)}: ${item(v[k])}`)
  } else if (v instanceof Map) {
    if (depth > MAX_DEPTH) return '[Map]'
    open = `Map(${v.size}) {`; close = '}'
    parts = [...v].map(([k, x]) => `${item(k)} => ${item(x)}`)
    if (!parts.length) return `Map(0) {}`
  } else if (v instanceof Set) {
    if (depth > MAX_DEPTH) return '[Set]'
    open = `Set(${v.size}) {`; close = '}'
    parts = [...v].map(item)
    if (!parts.length) return `Set(0) {}`
  } else {
    const proto = Object.getPrototypeOf(v)
    const name = proto === null ? '[Object: null prototype]' : proto === Object.prototype ? '' : proto?.constructor?.name ?? ''
    if (depth > MAX_DEPTH) return name ? `[${name}]` : '[Object]'
    const keys = Object.keys(v)
    if (!keys.length) return name ? `${name} {}` : '{}'
    open = name ? `${name} {` : '{'; close = '}'
    parts = keys.map(k => `${keyText(k)}: ${item(v[k])}`)
  }
  const flat = `${open} ${parts.join(', ')} ${close}`
  if (flat.length + indent.length <= WIDTH && !flat.includes('\n')) return flat
  return `${open}\n${parts.map(p => inner + p).join(',\n')}\n${indent}${close}`
}

/** One console.log argument as text: strings raw, everything else inspected. */
export function inspectValue(v) {
  if (typeof v === 'string') return v
  try { return inspect(v, 0, [], '') } catch { return String(v) }
}
