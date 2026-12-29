// The rules behind the part on solving problems: programs followed line by line, a counter and a bracket
// checker, searching, a function that calls itself, and two ways to sort with their steps counted.
import { toHex } from './bits.js'

// ── A hex dump, in the pieces the lesson builds ─────────────────────────────
export const hexPart = piece => piece.map(toHex).join(' ')
export const textPart = piece => piece.map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('')
export const dumpLines = (bytes, width) => Array.from({ length: Math.ceil(bytes.length / width) }, (_, i) => {
  const piece = bytes.slice(i * width, i * width + width)
  return { at: i * width, hex: hexPart(piece), text: textPart(piece) }
})

// ── Programs to follow. Each step is the line about to run and the state after it. ───────────
const snap = state => JSON.parse(JSON.stringify(state))
export const PROGRAMS = {
  'copy and change': {
    code: ['x = 5', 'y = x', 'x = x + 1', 'y = y + x'],
    run: () => { const s = {}, out = []; const go = (line, change) => { Object.assign(s, change); out.push({ line, state: snap(s) }) }; go(0, { x: 5 }); go(1, { y: 5 }); go(2, { x: 6 }); go(3, { y: 11 }); return out },
  },
  'add them up': {
    code: ['total = 0', 'for n in [4, 8, 15]:', '    total = total + n'],
    run: () => { const s = { total: 0 }, out = [{ line: 0, state: snap(s) }]; for (const n of [4, 8, 15]) { s.n = n; out.push({ line: 1, state: snap(s) }); s.total += n; out.push({ line: 2, state: snap(s) }) } return out },
  },
  'keep the biggest': {
    code: ['numbers = [3, 41, 12, 57, 9]', 'biggest = numbers[0]', 'for n in numbers:', '    if n > biggest:', '        biggest = n'],
    run: () => { const all = [3, 41, 12, 57, 9], s = {}, out = [{ line: 0, state: {} }]; s.biggest = 3; out.push({ line: 1, state: snap(s) }); for (const n of all) { s.n = n; out.push({ line: 2, state: snap(s) }); if (n > s.biggest) { s.biggest = n; out.push({ line: 4, state: snap(s) }) } } return out },
  },
  'halve it': {
    code: ['n = 13', 'bits = ""', 'while n > 0:', '    bits = str(n % 2) + bits', '    n = n // 2'],
    run: () => { const s = { n: 13 }, out = [{ line: 0, state: snap(s) }]; s.bits = ''; out.push({ line: 1, state: snap(s) }); while (s.n > 0) { s.bits = s.n % 2 + s.bits; out.push({ line: 3, state: snap(s) }); s.n = Math.floor(s.n / 2); out.push({ line: 4, state: snap(s) }) } return out },
  },
}

// ── A dictionary that counts, and a stack that checks brackets ──────────────
export const countSteps = text => { const counts = {}; return [...text].map(c => { counts[c] = (counts[c] ?? 0) + 1; return { item: c, now: { ...counts }, says: counts[c] === 1 ? `"${c}" is new. It gets a place of its own, with 1.` : `"${c}" is there already. Its count goes up to ${counts[c]}.` } }) }
const PAIR = { ')': '(', ']': '[', '}': '{' }
export function bracketSteps(text) {
  const stack = [], steps = []
  for (const c of text) {
    let says = 'No bracket, so nothing changes.', wrong = false
    if ('([{'.includes(c)) { stack.push(c); says = `${c} opens. Put it on top of the pile.` } else if (c in PAIR) {
      const top = stack.at(-1)
      if (top === PAIR[c]) { stack.pop(); says = `${c} closes, and ${top} is on top. They fit, so take it off.` } else { wrong = true; says = top ? `${c} closes, but ${top} is on top. That doesn't fit.` : `${c} closes, but the pile is empty. Nothing was opened.` }
    }
    steps.push({ item: c, now: [...stack], says, wrong })
    if (wrong) break
  }
  return steps
}
export const isBalanced = text => { const s = bracketSteps(text); return !s.some(x => x.wrong) && !(s.at(-1)?.now.length) }

// ── Searching ───────────────────────────────────────────────────────────────
export function halving(size, target) {
  const steps = []
  let low = 0, high = size - 1
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    steps.push({ low, high, mid, found: mid === target })
    if (mid === target) break
    if (mid < target) low = mid + 1; else high = mid - 1
  }
  return steps
}
export const mostSteps = size => Math.floor(Math.log2(size)) + 1

// ── A function that calls itself ────────────────────────────────────────────
export const FOLDER = { 'photos': { 'cat.png': 300, 'trip': { 'sea.png': 500, 'hill.png': 200 } }, 'notes.txt': 10 }
/** Every call and return of size(folder), with the calls that are waiting. */
export function folderSteps(folder = FOLDER) {
  const steps = [], stack = []
  const push = says => steps.push({ stack: stack.map(f => ({ ...f })), says })
  function size(node, name) {
    const frame = { name, total: 0 }
    stack.push(frame)
    push(`Call size(${name}). Its own total starts at 0.`)
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === 'number') { frame.total += value; push(`${key} is a file. Add its ${value}. No new call.`) } else {
        push(`${key} is a folder: the same problem, only smaller. ${name} waits.`)
        const inside = size(value, key)
        frame.total += inside
        push(`Back in ${name}, which goes on where it stopped. ${key} gave ${inside}.`)
      }
    }
    push(`${name} is finished. It gives back ${frame.total}.`)
    stack.pop()
    return frame.total
  }
  const total = size(folder, 'home')
  return { steps, total }
}

// ── Sorting, with comparisons counted ───────────────────────────────────────
export function selection(items) {
  const a = [...items], frames = []
  let compared = 0
  for (let i = 0; i < a.length; i++) {
    let smallest = i
    for (let j = i + 1; j < a.length; j++) { compared++; if (a[j] < a[smallest]) smallest = j }
    ;[a[i], a[smallest]] = [a[smallest], a[i]]
    frames.push({ items: [...a], done: i + 1, compared, says: `The smallest of the ${a.length - i} left is ${a[i]}. Finding it took ${a.length - i - 1} comparisons.` })
  }
  return { items: a, compared, frames }
}
export function merging(items) {
  let runs = items.map(x => [x]), compared = 0
  const frames = []
  while (runs.length > 1) {
    const next = [], before = compared
    for (let i = 0; i < runs.length; i += 2) {
      const a = [...runs[i]], b = [...(runs[i + 1] ?? [])], out = []
      while (a.length && b.length) { compared++; out.push(a[0] <= b[0] ? a.shift() : b.shift()) }
      next.push([...out, ...a, ...b])
    }
    runs = next
    frames.push({ runs: runs.map(r => [...r]), items: runs.flat(), compared, says: `Pairs are merged: ${runs.length === 1 ? 'one sorted row' : `${runs.length} sorted pieces`} now, for ${compared - before} comparisons in this round.` })
  }
  return { items: runs[0] ?? [], compared, frames }
}
export const shuffled = (n, seed = 7) => { const a = Array.from({ length: n }, (_, i) => i + 1); let s = seed; for (let i = n - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = Math.floor(s / 65536) % (i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }
