// Flow charts for Tally 2 (lessons 4.8–4.14), in the form described in flows.js. Loops use loopChart from
// flows7.js; straight runs of compiled lines use linearChart below, one box per step, top to bottom.
import { loopChart } from './flows7.js'

/** blocks and edges for a straight run of steps: items [{ id, text, kind? }], edges e1… between them. */
function linearChart(title, items) {
  const blocks = {}, edges = {}
  items.forEach((item, k) => {
    const y = 10 + k * 62
    blocks[item.id] = { kind: item.kind ?? (k === items.length - 1 ? 'done' : 'data'), box: [90, y, 300, 42], text: item.text }
    if (k > 0) edges[`e${k}`] = { points: [[240, y - 20], [240, y]] }
  })
  return { title, width: 480, height: 10 + items.length * 62, blocks, edges }
}

const parseProduct = {
  ...loopChart('parseProduct(p)', 'left = parseTerm2(p)', 'next is * or / ?', [
    { id: 'op', text: 'op = take(p)' },
    { id: 'right', text: 'right = parseTerm2(p)' },
    { id: 'join', text: 'left = { op, left, right }\n(the tree so far goes left)' },
  ], 'return left'),
  examples: [{ label: '2 * 3 / 4', input: '2 * 3 / 4' }, { label: 'a * b * c * d', input: 'a * b * c * d' }, { label: '7', input: '7' }],
  trace(src) {
    const t = src.split(' ')
    let tree = t[0]
    const frames = [{ at: 'init', via: null, vars: { left: tree }, say: `The first term: ${tree}.` }]
    let via = 'a'
    for (let i = 1; i < t.length; i += 2) {
      frames.push({ at: 'cond', via, vars: { next: t[i] }, say: `The next token is ${t[i]}: keep going.` })
      frames.push({ at: 'op', via: 'y', vars: { op: t[i] }, say: `Take the ${t[i]}.` })
      frames.push({ at: 'right', via: 'e0', vars: { right: t[i + 1] }, say: `Read the next term: ${t[i + 1]}.` })
      tree = `(${tree} ${t[i]} ${t[i + 1]})`
      frames.push({ at: 'join', via: 'e1', vars: { left: tree }, say: `The tree so far becomes the left side: ${tree}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: { next: 'none' }, say: 'No * or / next: the product is finished.' })
    frames.push({ at: 'done', via: 'n', vars: { result: tree }, say: `${tree}: grouped from the left.` })
    return frames
  },
}

const AFTER = [
  ['call', '( ?', 'a call:\n{ kind: do }'],
  ['store', '[ ?', 'a store:\nxs[i] = v'],
  ['text', '= then text ?', 'list of codes\nand a 0'],
  ['list', '= then [ ?', 'list of\nnumbers'],
]
const parseAfterName = {
  title: 'parseAfterName(p, name)',
  width: 480, height: 400,
  blocks: {
    start: { kind: 'data', box: [90, 10, 220, 36], text: 'the name is read;\nlook at the next token' },
    ...Object.fromEntries(AFTER.flatMap(([id, q, out], k) => [
      [`q${id}`, { kind: 'check', diamond: [200, 90 + k * 70, 90, 24], text: q }],
      [id, { kind: 'done', box: [330, 72 + k * 70, 140, 36], text: out }],
    ])),
    assign: { kind: 'done', box: [90, 350, 220, 36], text: 'assign:\nname = expression' },
  },
  edges: {
    in: { points: [[200, 46], [200, 66]] },
    ...Object.fromEntries(AFTER.flatMap(([id], k) => [
      [`y${id}`, { points: [[290, 90 + k * 70], [330, 90 + k * 70]], label: 'yes', at: [294, 82 + k * 70] }],
      [`n${id}`, { points: [[200, 114 + k * 70], [200, k === AFTER.length - 1 ? 350 : 136 + k * 70]], label: 'no', at: [208, 128 + k * 70] }],
    ])),
  },
  examples: [{ label: 'f(1, x)', input: 'call' }, { label: 'xs[2] = 7', input: 'store' }, { label: 's = "Hi"', input: 'text' }, { label: 'xs = [5, 3]', input: 'list' }, { label: 'x = 2 * 3', input: 'assign' }],
  trace(kind) {
    const frames = [{ at: 'start', via: null, vars: { kind: '?' }, say: 'A statement that starts with a name. One look at what follows decides.' }]
    let via = 'in'
    for (const [id, q] of AFTER) {
      frames.push({ at: `q${id}`, via, vars: { asking: q }, say: id === kind ? `Yes: ${q.replace(' ?', '')}.` : `Not ${q.replace(' ?', '')}.` })
      if (id === kind) {
        frames.push({ at: id, via: `y${id}`, vars: { kind: id === 'call' ? 'do' : id === 'text' ? 'list' : id }, say: 'That decides the statement.' })
        return frames
      }
      via = `n${id}`
    }
    frames.push({ at: 'assign', via, vars: { kind: 'assign' }, say: 'Nothing else matched: an ordinary assignment.' })
    return frames
  },
}

const callFn = {
  ...loopChart('callFn(name, args, prog)', 'fn = prog.fns[name]\nvars = {}  (fresh for this call)', 'another parameter?', [
    { id: 'set', text: 'vars[param] = its argument' },
  ], 'run the body,\nreturn its value'),
  examples: [{ label: 'sq(5)', input: { name: 'sq', params: ['n'], args: [5], result: 25 } }, { label: 'add(2, 3)', input: { name: 'add', params: ['a', 'b'], args: [2, 3], result: 5 } }, { label: 'fact(3)', input: { name: 'fact', params: ['n'], args: [3], result: 6 } }],
  trace({ name, params, args, result }) {
    const frames = [{ at: 'init', via: null, vars: { vars: '{}' }, say: `Call ${name}: a new, empty set of variables, nobody else's.` }]
    const vars = {}
    let via = 'a'
    params.forEach((p, i) => {
      frames.push({ at: 'cond', via, vars: { param: p }, say: `Parameter ${p}.` })
      vars[p] = args[i]
      frames.push({ at: 'set', via: 'y', vars: { vars: JSON.stringify(vars) }, say: `${p} = ${args[i]}, in this call's own variables.` })
      via = 'back'
    })
    frames.push({ at: 'cond', via, vars: {}, say: 'Every parameter has its value.' })
    frames.push({ at: 'done', via: 'n', vars: { returned: result }, say: `The body runs with ${JSON.stringify(vars)} and returns ${result}. The variables are thrown away.` })
    return frames
  },
}

const compileItem = {
  ...linearChart('compileItem(xs[i])', [
    { id: 'pos', text: 'compile i: its value in a' },
    { id: 'park', text: 'STORE _t (park i)' },
    { id: 'start', text: 'LOADI xs (the address where xs starts)' },
    { id: 'add', text: 'ADD _t: start + i, the item\'s address' },
    { id: 'ptr', text: 'STORE _p (keep the address)' },
    { id: 'read', text: 'LOADX _p: a = the word at that address' },
  ]),
  examples: [{ label: 'xs at 40, i = 2', input: { start: 40, i: 2, items: [5, 3, 8, 1] } }, { label: 'xs at 61, i = 0', input: { start: 61, i: 0, items: [9] } }],
  trace({ start, i, items }) {
    return [
      { at: 'pos', via: null, vars: { a: i }, say: `i is ${i}.` },
      { at: 'park', via: 'e1', vars: { _t: i }, say: 'Park it: a is needed for the address.' },
      { at: 'start', via: 'e2', vars: { a: start }, say: `The assembler turned xs into ${start}.` },
      { at: 'add', via: 'e3', vars: { a: start + i }, say: `${start} + ${i} = ${start + i}.` },
      { at: 'ptr', via: 'e4', vars: { _p: start + i }, say: `_p now points at word ${start + i}.` },
      { at: 'read', via: 'e5', vars: { a: items[i] }, say: `The word at ${start + i} is ${items[i]}: xs[${i}].` },
    ]
  },
}

const compileCall = {
  ...linearChart('compileCall(f(args))', [
    { id: 'save', text: 'each saved word v: LOAD v, PUSH' },
    { id: 'args', text: 'each argument: its lines, PUSH' },
    { id: 'params', text: 'each parameter, last first: POP, STORE f_p' },
    { id: 'call', text: 'CALL _fn_f (pushes the way back)' },
    { id: 'keep', text: 'STORE _r (keep the answer)' },
    { id: 'restore', text: 'saved words, last first: POP, STORE v;\nthen LOAD _r' },
  ]),
  examples: [{ label: 'main: sq(4)', input: { saved: [], args: ['4'], params: ['n'], f: 'sq' } }, { label: 'in fact: fact(n - 1)', input: { saved: ['fact_n'], args: ['n - 1'], params: ['n'], f: 'fact' } }, { label: 'f(1) + f(2), depth 1', input: { saved: ['_t0'], args: ['1'], params: ['n'], f: 'f' } }],
  trace({ saved, args, params, f }) {
    return [
      { at: 'save', via: null, vars: { saved: saved.join(', ') || 'none' }, say: saved.length ? `Push ${saved.join(', ')}: the call could overwrite ${saved.length > 1 ? 'them' : 'it'}.` : 'Nothing to save: no function writes these words.' },
      { at: 'args', via: 'e1', vars: { pushed: args.join(', ') }, say: `Work out ${args.join(', ')} and push ${args.length > 1 ? 'each' : 'it'}.` },
      { at: 'params', via: 'e2', vars: { into: params.map(p => `${f}_${p}`).join(', ') }, say: 'Pop them into the parameter words, last first: the stack gives back the last push first.' },
      { at: 'call', via: 'e3', vars: { stack: 'return address on top' }, say: `CALL pushes the way back and jumps into ${f}.` },
      { at: 'keep', via: 'e4', vars: { _r: 'the answer' }, say: 'RET came back with the answer in a. Keep it in _r.' },
      { at: 'restore', via: 'e5', vars: { restored: saved.join(', ') || 'none' }, say: saved.length ? `Pop ${saved.join(', ')} back: this call's values are as they were.` : 'Nothing to restore. LOAD _r: the answer is in a.' },
    ]
  },
}

const mulTally = {
  ...loopChart('mul(x, y)', 'r = 0, n = 12', 'n > 0 ?', [
    { id: 'dbl', text: 'r = r + r (everything one place left)' },
    { id: 'add', text: 'if y < 0 (its top bit is 1): r = r + x' },
    { id: 'shift', text: 'y = y + y (next bit to the top)\nn = n - 1' },
  ], 'return r'),
  examples: [{ label: '5 × 3', input: [5, 3] }, { label: '6 × 2', input: [6, 2] }, { label: '25 × 81', input: [25, 81] }],
  trace([x, y]) {
    let r = 0, yy = y
    const frames = [{ at: 'init', via: null, vars: { x, y: yy.toString(2).padStart(12, '0'), r }, say: `Multiply ${x} by ${y}, reading y's 12 bits from the top.` }]
    let via = 'a'
    for (let n = 12; n > 0; n--) {
      frames.push({ at: 'cond', via, vars: { n }, say: `${n} rounds left.` })
      r = (r * 2) % 4096
      frames.push({ at: 'dbl', via: 'y', vars: { r }, say: `Double r: ${r}.` })
      const top = yy >= 2048
      if (top) r = (r + x) % 4096
      frames.push({ at: 'add', via: 'e0', vars: { top: top ? 1 : 0, r }, say: top ? `The top bit of y is 1: add ${x}, r = ${r}.` : 'The top bit of y is 0: nothing to add.' })
      yy = (yy * 2) % 4096
      frames.push({ at: 'shift', via: 'e1', vars: { y: yy.toString(2).padStart(12, '0') }, say: 'Double y: its next bit moves to the top.' })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: { n: 0 }, say: 'Twelve rounds done.' })
    frames.push({ at: 'done', via: 'n', vars: { result: r }, say: `${x} × ${y} = ${r}.` })
    return frames
  },
}

const digitsTally = {
  ...loopChart('digits(n)', 'i = 4 (the rightmost place of "00000")', 'i + 1 ≠ 0 ?\n(i still 0 or more)', [
    { id: 'q', text: 'q = n / 10' },
    { id: 'put', text: 'out[i] = n - q * 10 + 48\n(last digit, as its code)' },
    { id: 'next', text: 'n = q, i = i - 1' },
  ], 'return 0'),
  examples: [{ label: '2025', input: 2025 }, { label: '7', input: 7 }, { label: '1984', input: 1984 }],
  trace(start) {
    let n = start
    const out = [48, 48, 48, 48, 48]
    const text = () => String.fromCharCode(...out)
    const frames = [{ at: 'init', via: null, vars: { n, out: text() }, say: `Write ${start} into "00000" from the right.` }]
    let via = 'a'
    for (let i = 4; i >= 0; i--) {
      frames.push({ at: 'cond', via, vars: { i }, say: `Position ${i}.` })
      const q = Math.floor(n / 10)
      frames.push({ at: 'q', via: 'y', vars: { q }, say: `${n} / 10 = ${q}.` })
      out[i] = n - q * 10 + 48
      frames.push({ at: 'put', via: 'e0', vars: { digit: n - q * 10, code: out[i], out: text() }, say: `The last digit is ${n} - ${q * 10} = ${n - q * 10}, code ${out[i]}.` })
      n = q
      frames.push({ at: 'next', via: 'e1', vars: { n, i: i - 1 < 0 ? 4095 : i - 1 }, say: i === 0 ? 'i becomes 0 - 1, which is 4095 in 12 bits.' : `Go on with ${n}, one place left.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: { 'i + 1': 0 }, say: '4095 + 1 wraps to 0: stop.' })
    frames.push({ at: 'done', via: 'n', vars: { out: text() }, say: `"${text()}".` })
    return frames
  },
}

export const FLOWS18 = { parseProduct, parseAfterName, callFn, compileItem, compileCall, mulTally, digitsTally }
