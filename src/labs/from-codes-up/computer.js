// My Computer: Tally programs compiled, assembled and run on the learner's own machine (compile,
// assembleFor, cpuStep2), with every step recorded so the page can replay it. Each stage falls back to the
// lab's result only when the learner's code for it fails, and says so. Challenges are checked by running
// the learner's program again with other starting values, so writing the answer in doesn't pass.

export const STEP_LIMIT = 5000

/**
 * The sandbox call: compile, assemble and run one program, falling back to `fallback` ({ asm, words })
 * for a stage the project can't do. Each step is [pc, op, arg, a, sp, writes].
 */
export const machineCall = (src, fallback = null) => `(() => {
  const src = ${JSON.stringify(src)}, fb = ${JSON.stringify(fallback)}, out = {}
  const fail = e => ({ ok: false, error: String((e && e.message) || e) })
  try { out.asm = { ok: true, v: compile(src) } } catch (e) { out.asm = fail(e) }
  const asm = out.asm.ok ? out.asm.v : fb && fb.asm
  if (asm == null) return out
  try { const r = assembleFor(asm, assembleWith2); if (r.error) throw new Error(r.error); out.words = { ok: true, v: r.words } } catch (e) { out.words = fail(e) }
  const words = out.words.ok ? out.words.v : fb && fb.words
  if (!words) return out
  try {
    const start = memory2(words)
    let cpu = { pc: 0, a: 0, sp: 0, mem: start, halted: false }
    const steps = []
    while (!cpu.halted && steps.length < ${STEP_LIMIT}) {
      const prev = cpu, d = decode2(read2(cpu.mem, cpu.pc))
      cpu = cpuStep2(cpu)
      const writes = []
      for (let i = 0; i < prev.mem.length; i++) if (cpu.mem[i] !== prev.mem[i]) writes.push([i, cpu.mem[i]])
      steps.push([prev.pc, d.op, d.arg, cpu.a, cpu.sp, writes])
    }
    out.run = { ok: true, v: { start, steps, halted: cpu.halted, mem: cpu.mem } }
  } catch (e) { out.run = fail(e) }
  return out
})()`

/** Where each label lives and which line each address came from, read from the assembly text. */
export function layout(asm) {
  const labels = {}, lineOf = [], data = []
  let address = 0
  ;(asm ?? '').split('\n').forEach((line, i) => {
    const m = /^\s*([A-Za-z_]\w*):/.exec(line)
    if (m) labels[m[1]] = address
    const rest = line.replace(/^\s*[A-Za-z_]\w*:/, '').trim()
    if (!rest) return
    if (m && /^DATA\b/i.test(rest)) data.push({ name: m[1], address })
    lineOf[address] = i
    address += 1
  })
  return { labels, lineOf, data, size: address }
}

/** The memory after k steps of a run. */
export function memoryAt(run, k) {
  const mem = run.start.slice()
  for (let i = 0; i < k; i++) for (const [at, v] of run.steps[i][5]) mem[at] = v
  return mem
}

/** Signed reading of a 12-bit word (the machine's numbers wrap at 4096). */
export const signed = v => v >= 2048 ? v - 4096 : v

/** Pick, for each stage, the learner's result when it worked, else the lab's with the reason. */
export function mergeRuns(mine, lab) {
  const out = {}
  for (const k of ['asm', 'words', 'run']) {
    if (mine?.[k]?.ok) out[k] = { v: mine[k].v, yours: true }
    else out[k] = { v: lab?.[k]?.ok ? lab[k].v : null, yours: false, why: mine?.[k]?.error ?? (mine ? 'an earlier stage failed' : 'your project did not run'), error: lab?.[k]?.ok ? null : lab?.[k]?.error }
  }
  return out
}

/** Replace the first `name = number` for each starting value; null if a name isn't set at the start. */
export function withValues(src, values) {
  let text = src
  for (const [name, v] of Object.entries(values)) {
    const re = new RegExp(`(^|[^A-Za-z0-9_])${name}\\s*=\\s*\\d+`)
    if (!re.test(text)) return null
    text = text.replace(re, (_, before) => `${before}${name} = ${v}`)
  }
  return text
}

/** The value of out once a run ends: { value, halted } or { error }. */
export function outOf(asm, run) {
  if (!run) return { error: 'the program did not run' }
  const at = layout(asm).labels.out
  if (at === undefined) return { error: 'the program never sets out' }
  return { value: signed(run.mem[at]), halted: run.halted, steps: run.steps.length }
}

const fib = n => { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a }

/**
 * Programs for the machine. `start` is the program's first line, which the checker rewrites; `solution`
 * is the lab's program, never shown: it only measures the cycle count to beat.
 */
export const CHALLENGES = [
  { id: 'computer:max', title: 'The bigger of two', vars: ['x', 'y'], start: 'x = 3 y = 9',
    task: 'Leave the bigger of x and y in out.', cases: [[3, 9], [9, 3], [5, 5], [0, 4]], expect: (x, y) => Math.max(x, y),
    hint: 'Tally only has <. Put one of them in out first; then if out < the other { … } fixes it up when it was the smaller.',
    solution: 'x = 3 y = 9 out = x if x < y { out = y }' },
  { id: 'computer:sum', title: '1 + 2 + … + n', vars: ['n'], start: 'n = 10',
    task: 'Leave the sum of the whole numbers from 1 to n in out.', cases: [[10], [1], [0], [50]], expect: n => n * (n + 1) / 2,
    hint: 'while n { … } runs while n isn\'t 0. Each time round, add n to out and take 1 from n.',
    solution: 'n = 10 out = 0 while n { out = out + n n = n - 1 }' },
  { id: 'computer:mul', title: 'Multiply without ×', vars: ['x', 'y'], start: 'x = 6 y = 7',
    task: 'Leave x × y in out. Tally has no ×: your processor can only add and subtract.', cases: [[6, 7], [0, 5], [9, 1], [12, 12]], expect: (x, y) => x * y,
    hint: 'x × y is x added y times. Count y down to 0, adding x to out each time round.',
    solution: 'x = 6 y = 7 out = 0 while y { out = out + x y = y - 1 }' },
  { id: 'computer:div', title: 'Whole-number division', vars: ['x', 'y'], start: 'x = 42 y = 6',
    task: 'Leave how many whole times y fits into x in out (y is at least 1).', cases: [[42, 6], [7, 2], [0, 3], [100, 7]], expect: (x, y) => Math.floor(x / y),
    hint: 'Take y away from x for as long as it fits, counting each time. "y fits" is y < x + 1, because Tally has only <.',
    solution: 'x = 42 y = 6 out = 0 while y < x + 1 { x = x - y out = out + 1 }' },
  { id: 'computer:fib', title: 'Fibonacci', vars: ['n'], start: 'n = 10',
    task: 'Leave the nth Fibonacci number in out: 0, 1, 1, 2, 3, 5, 8, … (n = 0 gives 0).', cases: [[10], [0], [1], [15]], expect: fib,
    hint: 'Keep the last two numbers of the sequence, a and b. Each step the next is a + b; slide along: a takes b, b takes the sum. Do it n times.',
    solution: 'n = 10 a = 0 b = 1 while n { t = a + b a = b b = t n = n - 1 } out = a' },
]

/** The programs a challenge runs: the learner's, with each case's starting values. */
export const casesOf = (challenge, src) => challenge.cases.map(values => ({ values, src: withValues(src, Object.fromEntries(challenge.vars.map((v, i) => [v, values[i]]))) }))

export const EXAMPLES = [
  { label: 'out = 5 + 3', src: 'out = 5 + 3' },
  { label: 'Count down from 5', src: 'n = 5 out = 0\nwhile n {\n  out = out + 1\n  n = n - 1\n}' },
  { label: 'Overflow: 4095 + 1', src: 'out = 4095 + 1' },
  { label: 'Brackets', src: 'a = 10 b = 4\nout = a - (b - 1)' },
]
