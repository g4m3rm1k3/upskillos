// "Follow it down": one line of Tally, out = a + b, followed through every layer the learner built, from
// the compiler to the relay contacts. The trace runs in the sandbox as one call (traceCall) against the
// learner's project and again against the lab's; each layer uses the learner's result when it worked.
// Every stop asks a question first (stops), answered from that layer's data, before it shows anything.
import { STEPS, codeOf } from './curriculum.js'
import { statements, topDefinitions } from './project.js'

/** The sandbox call. a and b are whole numbers 0–99. Each layer is tried on its own. */
export const traceCall = (a, b) => `(() => {
  const src = "out = ${a} + ${b}", L = {}
  const at = (k, f) => { try { L[k] = { ok: true, v: f() } } catch (e) { L[k] = { ok: false, error: String((e && e.message) || e) } } }
  const n = v => Number(v)
  at('tokens', () => scan(src))
  at('tree', () => parseProgram(src))
  at('asm', () => compile(src))
  at('words', () => { const r = assembleFor(L.asm.v, assembleWith2); if (r.error) throw new Error(r.error); return r.words })
  at('cpu', () => {
    let cpu = { pc: 0, a: 0, sp: 0, mem: memory2(L.words.v), halted: false }
    const states = []
    for (let k = 0; k < 40 && !cpu.halted; k++) {
      const pc = cpu.pc, word = read2(cpu.mem, pc), d = decode2(word), before = cpu.mem.slice(0, 16)
      cpu = cpuStep2(cpu)
      states.push({ pc, word, op: d.op, arg: d.arg, aBefore: states.length ? states[states.length - 1].a : 0, a: cpu.a, nextPc: cpu.pc, before, mem: cpu.mem.slice(0, 16) })
    }
    return states
  })
  // Below the processor, a layer needs only the two numbers: from the ADD when the processor ran,
  // otherwise a and b themselves (a machine without a processor can still add with gates).
  const W = typeof WORD === 'number' ? WORD : 12
  const s = L.cpu.ok ? L.cpu.v.find(x => x.op === 'ADD') : null
  const x = s ? s.aBefore : ${a}, y = s ? s.before[s.arg] : ${b}
  at('alu', () => {
    const r = alu('add', x, y, W)
    return { x, y, width: W, xb: toBits(x, W), yb: toBits(y, W), value: r.value, zero: r.zero }
  })
  at('columns', () => {
    const xb = toBits(x, W), yb = toBits(y, W), cols = []
    let c = false
    for (let i = xb.length - 1; i >= 0; i--) {
      const fa = fullAdder(xb[i], yb[i], c), h1 = halfAdder(xb[i], yb[i]), h2 = halfAdder(h1.sum, c)
      cols.unshift({ i, a: xb[i], b: yb[i], cin: n(c), sum: n(fa.sum), carry: n(fa.carry),
        h1: { sum: n(h1.sum), carry: n(h1.carry) }, h2: { sum: n(h2.sum), carry: n(h2.carry) } })
      c = fa.carry
    }
    return { cols, sum: addBits(xb, yb) }
  })
  at('xor', () => {
    const cols = L.columns.v.cols
    const f = [...cols].reverse().find(c => c.a && c.b) || [...cols].reverse().find(c => c.cin) || cols[cols.length - 1]
    const a = f.a, b = f.b, m = NAND(a, b), p = NAND(a, m), q = NAND(b, m)
    return { column: cols.length - 1 - f.i, a, b, n: n(m), p: n(p), q: n(q), out: n(NAND(p, q)), xor: n(xorN(a, b)) }
  })
  at('nand', () => {
    const { a, b } = L.xor.v
    return { a, b, contactA: n(breakContact(a)), contactB: n(breakContact(b)), out: n(NAND(a, b)) }
  })
  return L
})()`

export const LAYERS = ['tokens', 'tree', 'asm', 'words', 'cpu', 'alu', 'columns', 'xor', 'nand']

/** The functions each layer calls, for "your code" and "built in lesson". */
export const LAYER_FUNCTIONS = {
  tokens: ['scan'], tree: ['parseProgram', 'parseExpr'], asm: ['compile', 'compileExpr'], words: ['assembleFor', 'assembleWith2'],
  cpu: ['cpuStep2', 'decode2'], alu: ['alu', 'add'], columns: ['addBits', 'fullAdder'], xor: ['xorN', 'NAND'], nand: ['NAND', 'breakRelay'],
}

/** The lesson that first defines a function. */
export function builtIn(name) {
  const def = new RegExp(`^function ${name}\\(`, 'm')
  return STEPS.find(step => codeOf(step).some(code => def.test(code))) ?? null
}

/** The learner's definition of a function, with its comment, from their files: { file, code } or null. */
export function sourceOf(files, name) {
  for (const [file, text] of Object.entries(files)) {
    const found = statements(text ?? '').find(s => topDefinitions(s.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n')).includes(name))
    if (found) return { file, code: found }
  }
  return null
}

/** For each layer, the learner's result when it worked, else the lab's, with why. */
export function mergeTraces(mine, lab) {
  const out = {}
  for (const k of LAYERS) {
    const m = mine?.[k], l = lab?.[k]
    if (m?.ok) out[k] = { v: m.v, yours: true, differs: l?.ok && JSON.stringify(m.v) !== JSON.stringify(l.v) }
    else out[k] = { v: l?.ok ? l.v : null, yours: false, why: mine ? (m?.error ?? 'not reached') : 'your project did not run' }
  }
  return out
}

const bits = (list, from = 0) => list.slice(from).join('')

/** The leftmost column with any 1 in it (x, y or carry in): the columns from there to the right are asked. */
export const firstBusy = cols => { const k = cols.findIndex(c => c.a || c.b || c.cin); return k < 0 ? cols.length - 1 : k }

/**
 * The stops, top to bottom. Each has a crumb, a title, the layer it shows, and asks(T) giving its
 * questions from the trace: { kind: 'number' | 'choice' | 'bits', prompt, answer, options?, labels?, why, hint }.
 */
export const STOPS = [
  { id: 'source', crumb: 'Program', title: 'The program', layer: null, asks: () => [] },
  { id: 'tokens', crumb: 'Tokens', title: 'Characters to tokens: your scanner', layer: 'tokens',
    asks: (T, { a, b }) => [{ kind: 'number', prompt: `How many tokens will scan make from \`out = ${a} + ${b}\`?`, answer: T.tokens.v.length,
      hint: 'A token is one name, one number or one symbol. Spaces only separate them.',
      why: `out, =, ${a}, +, ${b}: each name, number and symbol is one token. The spaces are skipped, so they make none.` }] },
  { id: 'tree', crumb: 'Tree', title: 'Tokens to a tree: your parser', layer: 'tree',
    asks: (T, { a, b }) => [{ kind: 'choice', prompt: 'parseProgram makes one assign statement. What sits at the top of the tree for its value?', options: ['+', String(a), String(b), 'out'], answer: T.tree.v[0].value.op ?? '+',
      hint: 'The tree records what is combined with what. Which token joins the other two?',
      why: `The + joins two terms, so it is the parent and ${a} and ${b} are its leaves. out isn't in the value at all: it is the name the value goes into.` }] },
  { id: 'asm', crumb: 'Assembly', title: 'The tree to assembly: your compiler', layer: 'asm',
    asks: (T, { a, b }) => {
      const first = /LOADI\s+(\d+)/.exec(T.asm.v)?.[1]
      return [{ kind: 'choice', prompt: 'The compiler works out the right side first and parks it in a temporary, _t0. Which number does the first instruction load?', options: [String(b), String(a)], answer: first,
        hint: 'compileExpr: for left + right, right first, parked; then left into a; then ADD the parked value.',
        why: `The right side, ${b}, is loaded and stored in _t0. Then ${a} goes into a, and ADD _t0 adds the parked ${b}. a holds only one number, so one side must wait in memory.` }]
    } },
  { id: 'words', crumb: 'Machine code', title: 'Assembly to words: your assembler', layer: 'words',
    asks: T => {
      const w = T.words.v[0], op = Math.floor(w / 256), arg = w % 256
      return [{ kind: 'number', prompt: `LOADI is opcode ${op} and its argument fills the low 8 bits of the word. What number is the word for LOADI ${arg}?`, answer: w,
        hint: 'The opcode sits above 8 bits of argument. What do you multiply by to move a number 8 bits left?',
        why: `${op} × 256 + ${arg} = ${w}. 256 is 2⁸, so multiplying by 256 moves the opcode 8 places left, above the argument.` }]
    } },
  { id: 'cpu', crumb: 'CPU', title: 'Fetch, decode, execute: your processor', layer: 'cpu',
    asks: T => T.cpu.v.map((s, k) => ({ kind: 'number', step: k, prompt: `Step ${k + 1}: pc = ${s.pc} fetches word ${s.word}, which decodes to ${s.op}${s.op === 'HALT' ? '' : ' ' + s.arg}. What is in a after it runs?`, answer: s.a,
      hint: { LOADI: 'LOADI puts its argument itself into a.', STORE: 'STORE copies a into memory. Does a change?', ADD: `ADD adds the word at address ${s.arg} to a.`, HALT: 'HALT only stops the clock.' }[s.op] ?? 'Look at what the instruction does to a.',
      why: { LOADI: `LOADI ${s.arg} puts ${s.arg} itself into a.`, STORE: `STORE copies a into address ${s.arg}; a keeps ${s.a}.`, ADD: `ADD reads ${s.before[s.arg]} from address ${s.arg} and the ALU adds it to ${s.aBefore}: ${s.a}.`, HALT: `HALT stops; a still holds ${s.a}.` }[s.op] ?? `a is ${s.a}.` })) },
  { id: 'alu', crumb: 'ALU', title: 'The ADD inside: your ALU', layer: 'alu',
    asks: T => {
      const carries = T.columns.v?.cols.filter(c => c.carry).length ?? 0, { x, y, width } = T.alu.v
      return [{ kind: 'number', prompt: `ADD hands the ALU x = ${x} and y = ${y} as ${width}-bit numbers: ${bits(T.alu.v.xb)} and ${bits(T.alu.v.yb)}. Adding them column by column from the right, how many columns carry 1 into the next?`, answer: carries,
        hint: 'Right to left: 1 + 1 is 10 in binary, write 0 and carry 1. A column with a carry in adds three bits.',
        why: `Working right to left, ${carries} column${carries === 1 ? '' : 's'} add${carries === 1 ? 's' : ''} up to 2 or more, and so carr${carries === 1 ? 'ies' : 'y'} 1 into the next. The table in the next stop shows each one.` }]
    } },
  { id: 'columns', crumb: 'Adder', title: 'Column by column: your ripple adder', layer: 'columns',
    asks: T => {
      const cols = T.columns.v.cols
      return cols.slice(firstBusy(cols)).reverse().map(c => ({ kind: 'bits', column: cols.length - 1 - c.i, labels: ['sum', 'carry out'], prompt: `Column ${cols.length - 1 - c.i} (from the right): ${c.a} + ${c.b} + carry in ${c.cin}. What are its sum and carry out?`, answer: [c.sum, c.carry],
        hint: 'Count the 1s: the sum bit is 1 when the count is odd; carry out is 1 when the count is 2 or 3.',
        why: `${c.a} + ${c.b} + ${c.cin} = ${c.a + c.b + c.cin}, which is ${(c.a + c.b + c.cin).toString(2).padStart(2, '0')} in binary: sum ${c.sum}, carry ${c.carry}.` }))
    } },
  { id: 'xor', crumb: 'XOR', title: 'One column\'s sum bit: XOR from four NANDs', layer: 'xor',
    asks: T => {
      const { a, b, n, p, q, out } = T.xor.v
      return [
        { kind: 'bits', labels: ['n = NAND(a, b)'], prompt: `In xorN(${a}, ${b}), the first NAND gets both inputs. What is n?`, answer: [n], hint: 'NAND is dead only when both inputs are live.', why: `NAND(${a}, ${b}) is ${n}: ${a && b ? 'both inputs are live, so it is dead' : 'not both inputs are live, so it stays live'}.` },
        { kind: 'bits', labels: ['p = NAND(a, n)', 'q = NAND(b, n)'], prompt: `n feeds two more NANDs, one with a = ${a} and one with b = ${b}. What are p and q?`, answer: [p, q], hint: 'Same rule: dead only when both of its inputs are live.', why: `NAND(${a}, ${n}) = ${p} and NAND(${b}, ${n}) = ${q}.` },
        { kind: 'bits', labels: ['out = NAND(p, q)'], prompt: 'The last NAND joins p and q. What comes out?', answer: [out], hint: 'Dead only when p and q are both live.', why: `NAND(${p}, ${q}) = ${out}, which is ${a} XOR ${b}: live when exactly one input is live.` },
      ]
    } },
  { id: 'nand', crumb: 'Relays', title: 'One NAND: two relays side by side', layer: 'nand',
    asks: T => {
      const { a, b, contactA, contactB, out } = T.nand.v
      return [
        { kind: 'bits', labels: ['contact A closed', 'contact B closed'], prompt: `NAND(${a}, ${b}): each input drives the coil of a break relay, whose contacts are closed at rest and pulled open by the coil. Is each contact closed (1) or open (0)?`, answer: [contactA, contactB], hint: 'A live coil pulls its arm and opens a break contact.', why: `A live input pulls its arm open; a dead one leaves it closed. A: ${contactA ? 'closed' : 'open'}, B: ${contactB ? 'closed' : 'open'}.` },
        { kind: 'bits', labels: ['output live'], prompt: 'The two contacts are side by side (in parallel) between the live feed and the output. Is the output live?', answer: [out], hint: 'Side by side: current gets through if either path is closed.', why: `Current reaches the output if either contact is closed. ${out ? 'At least one is closed, so it is live.' : 'Both are open, so it is dead: that is NAND(1, 1) = 0.'}` },
      ]
    } },
  { id: 'back', crumb: 'Back up', title: 'Back up to the answer', layer: null, asks: () => [] },
]

/** Is an answer right? Numbers and choices compare as text; bits compare element by element. */
export function isRight(question, given) {
  if (question.kind === 'bits') return Array.isArray(given) && question.answer.every((v, i) => Number(given[i]) === Number(v))
  return String(given ?? '').trim() === String(question.answer)
}
