// Stage 11: Parallel computing. How can many processors work at once without corrupting shared data?
// Threads are lists of tiny steps (read, add, write) on one shared memory; a schedule says who runs next,
// so every interleaving can be listed or replayed from a seed. Lost updates, a lock from an atomic
// test-and-set, deadlock found as a cycle, work split over workers, a pipeline, and a bank that keeps
// its total under every schedule.

const STAGE = 'Stage 11 · Parallel computing'

const TWO = '[makeThread("A", INC), makeThread("B", INC)]'
const TWOL = '[makeThread("A", LOCKED_INC), makeThread("B", LOCKED_INC)]'
const SEEDS = 'Array.from({ length: 200 }, (_, i) => i + 1)'
const HUND = 'Array.from({ length: 100 }, (_, i) => i + 1)'
const BANK = '{ a: 100, b: 100, c: 100 }'

export const stage13 = [
  {
    id: 'fcu-11-1-race', stage: STAGE, num: '11.1', minutes: 40,
    title: 'Two threads, one counter: the lost update',
    makes: 'Threads as step lists on shared memory, and every interleaving of two of them',
    walk: [
      {"say": "**On your machine.** Your compiler turns `c = c + 1` into LOADI 1, STORE _t0, then LOAD c, ADD _t0, STORE c. The value of c is read by LOAD and written back by STORE, with an ADD in between. The timer interrupt of 6.2 can stop a program after any instruction and run another, and that gap is where this stage's first problem lives.", "ask": {"kind": "number", "prompt": "How many instructions run between LOAD c and STORE c?", "answer": 1, "hint": "Look between them in the list.", "why": "Just ADD _t0. One instruction is enough of a gap: if the other program runs there, both read the same old c."}},
      {"say": "A **thread** is a program running with its own pc and registers but sharing memory with other threads. Two threads each add 1 to a counter that starts at 0. If they take clean turns, one finishing before the other starts, nothing can go wrong.", "ask": {"kind": "number", "prompt": "With clean turns, what is the counter at the end?", "answer": 2, "hint": "Each thread adds 1, one after the other.", "why": "0 + 1 = 1, then 1 + 1 = 2."}},
      {"say": "But \"add 1\" is three machine steps: **read** the counter into a register, **add** 1 to the register, **write** it back. Two processors run their steps in an order nobody controls, so the steps can interleave.", "ask": {"kind": "number", "prompt": "A reads 0, B reads 0, A adds and writes 1, B adds and writes 1. What is the counter?", "answer": 1, "hint": "B's register still held the 0 it read before A wrote.", "why": "Both started from 0, so both wrote 1. One increment is **lost**: a **race**, where the result depends on the timing."}},
      {"say": "To find every bad timing, list every order of steps. An order of a steps from A and b steps from B is a string of a A's and b B's. With one step each there are two: AB and BA.", "ask": {"kind": "number", "prompt": "A has 2 steps, B has 1. How many orders are there?", "answer": 3, "hint": "Where can the single B go: first, middle or last?", "why": "AAB, ABA, BAA: three."}},
      {"say": "Counting them is recursion: the first step is either A (then a − 1 and b remain) or B (then a and b − 1 remain). So count(a, b) = count(a − 1, b) + count(a, b − 1), and count(a, 0) = count(0, b) = 1. That gives count(2, 2) = 3 + 3 = 6, and count(3, 2) = count(2, 3) = 10.", "ask": {"kind": "number", "prompt": "How many orders for 3 steps each, count(3, 3)?", "answer": 20, "hint": "count(2, 3) + count(3, 2).", "why": "10 + 10 = 20. Few enough to try every single one."}},
      {"say": "Below you write interleavings, which lists all those orders, run both threads under each, and find exactly the orders that lose an update."},
    ],
    board: [
      `A **thread** is a program running with its own pc and registers, sharing memory with other threads (stage 6's processes, without the protection). Two processors running two threads interleave their steps in an order nobody controls.

"Add 1 to the counter" is really three steps on the machine of stage 2: **read** the counter into a register, **add** 1 to the register, **write** the register back. Two threads doing that can interleave as A reads 0, B reads 0, A writes 1, B writes 1: two increments, counter 1. One update is **lost**. This is a **race**: the result depends on the timing.`,
      `To find every bad timing, don't guess: **list every interleaving**. With a steps in one thread and b in the other, an interleaving is an order of a "A"s and b "B"s: choose the first step (A or B), then interleave the rest. That is recursion: the interleavings of (a, b) are A followed by those of (a − 1, b), plus B followed by those of (a, b − 1).`,
    ],
    play: { widget: 'race', say: 'Two threads incrementing one counter. Pick an interleaving (or step through all 20) and watch the registers and memory. Count the ones that lose an update.' },
    predict: { q: 'Each thread does read, add, write. In the order A A A B B B, what is the counter? In A B A B A B?', a: 'A A A B B B: A finishes (1), then B reads 1 and writes 2. A B A B A B: both read 0, both write 1: the counter is 1.' },
    pieces: [
      {
        note: 'STEP is a table of what each kind of step does, like EXEC2 (3.6) and SERVICES (6.3); a step returns true if the thread moved on. runSchedule copies everything first, runs the thread named by each entry of order, then finishes any leftovers in turn.',
        code: `// makeThread(name, ops): a thread with its own pc and registers.
function makeThread(name, ops) {
  return { name, ops, pc: 0, regs: {} }
}
function isDone(th) { return th.pc >= th.ops.length }

// STEP: what each kind of step does. True: move on.
const STEP = {}
STEP.read = (th, mem, [, reg, addr]) => {
  th.regs[reg] = mem[addr] ?? 0
  return true
}
STEP.add = (th, mem, [, reg, k]) => {
  th.regs[reg] = th.regs[reg] + k
  return true
}
STEP.write = (th, mem, [, addr, reg]) => {
  mem[addr] = th.regs[reg]
  return true
}

// stepThread(th, mem): one step of one thread.
function stepThread(th, mem) {
  if (isDone(th)) return false
  const op = th.ops[th.pc]
  if (STEP[op[0]](th, mem, op)) th.pc = th.pc + 1
  return true
}

// runSchedule(threads, mem, order, limit): order[i] is the
// thread that runs at step i; then the rest take turns.
function runSchedule(threads, mem, order, limit = 2000) {
  const ts = structuredClone(threads)
  const m = { ...mem }
  let steps = 0
  for (let i = 0; steps < limit && !ts.every(isDone); i++) {
    const th = ts[i < order.length ? order[i] : i % ts.length]
    if (isDone(th)) continue
    stepThread(th, m)
    steps = steps + 1
  }
  return { mem: m, steps, finished: ts.every(isDone) }
}

// INC: add 1 to the counter c, as the machine does it.
const INC = [['read', 'r', 'c'], ['add', 'r', 1], ['write', 'c', 'r']]`,
      },
    ],
    flow: { id: 'interleavings', after: 0, say: 'Step through the recursion that lists every interleaving.' },
    turn: {
      know: 'Spreading: `[...x, ...y]` joins two lists; `list.map(s => [0, ...s])` puts a 0 in front of each. When a is 0, the only interleaving is b ones; when b is 0, a zeros.',
      task: 'Write the interleaving lister.',
      needs: [
        'In **codes.js**, write `interleavings(a, b)`: every list of a zeros and b ones.',
        'Zeros first: the lists starting with 0, then those starting with 1.',
      ],
      hint: '`if (a === 0) return [Array(b).fill(1)]; if (b === 0) return [Array(a).fill(0)]; return [...interleavings(a - 1, b).map(s => [0, ...s]), ...interleavings(a, b - 1).map(s => [1, ...s])]`.',
      solution: `// interleavings(a, b): every order of a steps of thread 0
// and b steps of thread 1. First step 0, or first step 1.
function interleavings(a, b) {
  if (a === 0) return [Array(b).fill(1)]
  if (b === 0) return [Array(a).fill(0)]
  return [
    ...interleavings(a - 1, b).map(s => [0, ...s]),
    ...interleavings(a, b - 1).map(s => [1, ...s]),
  ]
}`,
    },
    checks: [
      { call: 'interleavings(2, 1)', expect: [[0, 0, 1], [0, 1, 0], [1, 0, 0]], message: 'Two steps of thread 0 and one of thread 1 interleave three ways, zeros first.' },
      { call: 'interleavings(3, 3).length', expect: 20, message: 'Two increments: 20 interleavings.' },
      { call: `[...new Set(interleavings(3, 3).map(o => runSchedule(${TWO}, { c: 0 }, o).mem.c))].sort()`, expect: [1, 2], message: 'The counter ends at 1 or 2.' },
      { call: `interleavings(3, 3).filter(o => runSchedule(${TWO}, { c: 0 }, o).mem.c === 1).length`, expect: 18, message: '18 of the 20 orders lose an update.' },
    ],
    tryIt: ['interleavings(1, 1)', `runSchedule(${TWO}, { c: 0 }, [0, 1, 0, 1, 0, 1])`],
    quiz: [
      { q: 'Why can two increments give 1?', options: ['Both threads read the old value before either writes', 'Adding is slow', 'Memory forgets', 'They can\'t'], answer: 0, why: 'Each writes its own old-plus-one: the same number.' },
      { q: 'Why list every interleaving instead of trying a few?', options: ['A bad timing may be rare; listing them all can\'t miss one', 'It is faster', 'Threads are random', 'It is required'], answer: 0, why: 'Here 18 of 20 are bad, but in real code it can be one in millions.' },
      { q: 'How does the recursion split the problem?', options: ['Choose who runs first, then interleave the remaining steps', 'Halve each thread', 'Sort the steps', 'It doesn\'t recurse'], answer: 0, why: 'Interleavings of (a, b) = 0 + those of (a − 1, b), and 1 + those of (a, b − 1).' },
    ],
    limit: 'The three steps must happen as one, with nobody else in between. Software alone can\'t promise that: the hardware has to.',
  },

  {
    id: 'fcu-11-2-locks', stage: STAGE, num: '11.2', minutes: 35,
    title: 'Locks from an atomic test-and-set',
    makes: 'A lock built on one indivisible instruction, and the counter fixed under every schedule',
    walk: [
      {"say": "A **lock** is a word in memory: 0 free, 1 taken. Taking it by \"look, and if it is 0, set it to 1\" is two steps, and two threads can both look before either sets.", "ask": {"kind": "number", "prompt": "Both threads look and see 0, then both set it to 1. How many threads think they hold the lock?", "answer": 2, "hint": "Each saw 0, so each went ahead.", "why": "Both do: the lock has the same race it was meant to stop."}},
      {"say": "So processors have one **atomic** instruction, **test-and-set**: it sets the word to 1 and hands back what it was before, in one step no other processor can split. Handed back 0: you got the lock. Handed back 1: someone has it, so try again (**spin**).", "ask": {"kind": "number", "prompt": "L is 0. A does test-and-set, then B does. What does B get back?", "answer": 1, "hint": "A's test-and-set already set L to 1.", "why": "A got 0 (lock taken), B got 1 (busy): exactly one winner."}},
      {"say": "Wrap the increment: lock, read, add, write, unlock. The steps between lock and unlock are a **critical section**.", "ask": {"kind": "choice", "prompt": "With the lock around it, can \"A reads 0, B reads 0\" still happen?", "options": ["Yes", "No"], "answer": "No", "hint": "Where is B while A is between lock and unlock?", "why": "B is spinning on the lock until A has written and unlocked, so B reads 1."}},
      {"say": "A spinning thread can spin any number of times, so the orders can't all be listed. Instead run hundreds of random schedules, each made from a **seed** (stage 8's generator).", "ask": {"kind": "choice", "prompt": "Why make the random orders from seeds?", "options": ["So a failing order can be replayed", "So it runs faster"], "answer": "So a failing order can be replayed", "hint": "What do you need after a failure?", "why": "Same seed, same order: a failure can be rerun step by step and fixed."}},
      {"say": "Below you write test-and-set, the locked increment, and run 200 seeded schedules that must all end at 2."},
    ],
    board: [
      `A **lock** is a word in memory: 0 free, 1 taken. Taking it needs "look at it, and if it is 0, set it to 1" with nobody in between, or two threads can both see 0 and both take it, the same race again. So processors have an **atomic** instruction, **test-and-set**: it sets the word to 1 and hands back what it was before, in one step that no other processor can split. If it handed back 0, you have the lock. If 1, someone else has it: try again (**spin**).

Wrap the increment: lock, read, add, write, unlock. The three steps between are now a **critical section**: only one thread at a time can be inside.`,
      `Instead of listing every interleaving (a spinning thread makes them endless), run hundreds of **random** schedules from seeds, the stage 8 generator again, so any failure can be replayed.`,
    ],
    play: { widget: 'locks', say: 'The same two threads, with and without the lock, under random schedules. Watch a thread spin while the other is inside, and count the schedules that lose an update.' },
    predict: { q: 'A holds the lock. B\'s next step is lock. What happens to B on its turns until A unlocks?', a: 'Each test-and-set returns 1 (taken), so B doesn\'t move on: it spins, spending turns. When A writes 0, B\'s next test-and-set returns 0 and it enters.' },
    pieces: [
      {
        note: 'lock moves on only when your testAndSet hands back 0. The owner is noted for lesson 11.3. seededOrder makes a random-looking schedule from a seed, with the generator of 8.2.',
        code: `// lock and unlock steps.
STEP.lock = (th, mem, [, name]) => {
  if (testAndSet(mem, name) !== 0) return false // spin
  mem['owner ' + name] = th.name
  return true
}
STEP.unlock = (th, mem, [, name]) => {
  mem[name] = 0
  mem['owner ' + name] = null
  return true
}

// LOCKED_INC: the increment as a critical section.
const LOCKED_INC = [['lock', 'L'], ...INC, ['unlock', 'L']]

// seededOrder(seed, n, len): len thread numbers below n.
function seededOrder(seed, n, len) {
  let s = seed
  return Array.from({ length: len }, () => {
    s = (s * 16807) % 2147483647
    return s % n
  })
}`,
      },
    ],
    flow: { id: 'testAndSet', after: 0, say: 'Step through a thread taking a lock, and another spinning on it.' },
    turn: {
      know: 'Read the old value (0 if missing), set the word to 1, return the old value. In hardware this is one instruction; here, one step of a thread, which no other thread can interrupt.',
      task: 'Write test-and-set.',
      needs: ['In **codes.js**, write `testAndSet(mem, name)`: set `mem[name]` to 1 and return what it was (0 if it was unset).'],
      hint: '`const old = mem[name] ?? 0; mem[name] = 1; return old`.',
      solution: `// testAndSet(mem, name): set the word to 1, and say what it
// was. Atomic: one indivisible step.
function testAndSet(mem, name) {
  const old = mem[name] ?? 0
  mem[name] = 1
  return old
}`,
    },
    checks: [
      { call: '(m => [testAndSet(m, "L"), testAndSet(m, "L"), m.L])({})', expect: [0, 1, 1], message: 'First: free (0); second: taken (1).' },
      { call: `${SEEDS}.every(s => runSchedule(${TWOL}, { c: 0 }, seededOrder(s, 2, 60)).mem.c === 2)`, expect: true, message: 'Locked: 2 under all 200 schedules.' },
      { call: `${SEEDS}.filter(s => runSchedule(${TWO}, { c: 0 }, seededOrder(s, 2, 60)).mem.c === 1).length > 0`, expect: true, message: 'Unlocked: some schedules still lose an update.' },
      { call: `runSchedule(${TWOL}, { c: 0 }, [0, 1, 1, 1, 0, 0, 0, 0]).steps`, expect: 13, message: 'B spins three times while A is inside: 13 steps for 10 operations.' },
    ],
    tryIt: ['seededOrder(1, 2, 12)', `runSchedule(${TWOL}, { c: 0 }, [0, 1, 0, 1, 0, 1, 0, 1, 0, 1])`],
    quiz: [
      { q: 'Why must test-and-set be one indivisible step?', options: ['Otherwise two threads can both see 0 and both take the lock', 'For speed', 'Memory requires it', 'It needn\'t'], answer: 0, why: 'A lock built from a separate read and write has the same race it is meant to stop.' },
      { q: 'What does a spinning thread cost?', options: ['Turns: it uses the processor without making progress', 'Nothing', 'Memory', 'It corrupts data'], answer: 0, why: 'The last check counts 3 wasted steps.' },
      { q: 'What is a critical section?', options: ['Code that only one thread at a time may run, between lock and unlock', 'An important function', 'The kernel', 'A crash'], answer: 0, why: 'Inside it the read-add-write can\'t be interleaved.' },
    ],
    limit: 'One lock fixes one counter. With two locks, two threads can each hold one and wait for the other, for ever.',
  },

  {
    id: 'fcu-11-3-deadlock', stage: STAGE, num: '11.3', minutes: 40,
    title: 'Deadlock: a cycle of waiting',
    makes: 'A wait-for graph, and a depth-first search that finds a cycle in it',
    walk: [
      {"say": "Thread A takes lock X then lock Y; thread B takes Y then X. Suppose A gets X and B gets Y. Now A waits for Y and B waits for X.", "ask": {"kind": "choice", "prompt": "Will either thread ever finish?", "options": ["Yes, one will win", "No, both wait for ever"], "answer": "No, both wait for ever", "hint": "Each holds what the other needs and won't let go until done.", "why": "Neither can go on, so neither unlocks: **deadlock**."}},
      {"say": "Draw an arrow from each waiting thread to the thread holding what it wants: the **wait-for graph**. A deadlock is exactly a **cycle**: arrows that lead back to where they started.", "ask": {"kind": "choice", "prompt": "Arrows: A → B, B → C, C → A. Is there a deadlock?", "options": ["Yes", "No"], "answer": "Yes", "hint": "Follow the arrows from A.", "why": "A → B → C → A comes back to A: a cycle, so all three wait for ever."}},
      {"say": "To find a cycle, use **depth-first search**: follow arrows, keeping the current path. Reaching a node already on the path closes a cycle. A node fully explored without that is done for good.", "ask": {"kind": "choice", "prompt": "Arrows: A → B, B → C, and C has none. From A the path is A, B, C, then a dead end. Cycle?", "options": ["Yes", "No"], "answer": "No", "hint": "Did you ever reach a node already on the path?", "why": "C leads nowhere, so nothing loops back: C, B and A are marked done, no cycle."}},
      {"say": "The cure: give the locks an order and make every thread take them in that order. Say both threads take X before Y.", "ask": {"kind": "choice", "prompt": "A holds X. B wants X. Can B be holding Y while it waits?", "options": ["Yes", "No"], "answer": "No", "hint": "Which lock does B take first?", "why": "B must take X before Y, so while waiting for X it holds nothing: no arrow back to A, no cycle."}},
      {"say": "Below you write findCycle with depth-first search, build the wait-for graph of a stuck run, and show the lock order stops the cycle."},
    ],
    board: [
      `Thread A takes lock X then lock Y; thread B takes Y then X. If A gets X and B gets Y, each waits for the other's lock, and both spin for ever: **deadlock**. Draw an arrow from each waiting thread to the thread that holds what it wants: the **wait-for graph**. A deadlock is exactly a **cycle** in it.

Finding a cycle: **depth-first search**. Walk an arrow, and from there another, keeping the current path. Reaching a node that is on the current path closes a cycle. A node fully explored without that is marked done and never entered again. The **cure** is simple: give locks an order and make every thread take them in that order. Then a cycle can't form: nobody holding a later lock ever waits for an earlier one.`,
    ],
    play: { widget: 'deadlock', say: 'Two threads taking two locks. Step a schedule into deadlock and watch the wait-for graph close into a cycle. Switch to ordered locks and try to deadlock it.' },
    predict: { q: 'Graph: A waits for B, B waits for C, C waits for A, D waits for A. Which threads are in the deadlock?', a: 'A, B and C form the cycle. D is stuck too (it waits for A) but is not part of the cycle: it would run if the cycle were broken.' },
    pieces: [
      {
        note: 'waitGraph reads the owners noted by the lock step: a thread whose next step is a lock held by someone else waits for that owner.',
        code: `// waitGraph(threads, mem): who waits for whom.
function waitGraph(threads, mem) {
  const g = {}
  for (const th of threads) {
    const op = th.ops[th.pc]
    const owner = op && op[0] === 'lock' && mem['owner ' + op[1]]
    g[th.name] = owner && owner !== th.name ? [owner] : []
  }
  return g
}

// runUntil(threads, mem, order): run order, then stop; return
// the threads and memory as they are.
function runUntil(threads, mem, order) {
  const ts = structuredClone(threads)
  const m = { ...mem }
  for (const i of order) if (!isDone(ts[i])) stepThread(ts[i], m)
  return { threads: ts, mem: m }
}

// XY takes X then Y; YX takes Y then X.
const XY = [
  ['lock', 'X'], ['lock', 'Y'], ['unlock', 'Y'], ['unlock', 'X'],
]
const YX = [
  ['lock', 'Y'], ['lock', 'X'], ['unlock', 'X'], ['unlock', 'Y'],
]`,
      },
    ],
    flow: { id: 'findCycle', after: 0, say: 'Step through the depth-first search: the path grows, and meeting the path again is a cycle.' },
    turn: {
      know: 'Keep `state[node]`: undefined (unseen), "open" (on the current path) or "done". `path` is the current path. visit(n): mark open, push; for each m in graph[n]: if m is open, return `path.slice(path.indexOf(m))`; if unseen, visit it and pass a cycle up. Then pop, mark done, return null. Try each node of the graph in turn.',
      task: 'Write the cycle finder.',
      needs: [
        'In **codes.js**, write `findCycle(graph)`, where graph maps each node to a list of nodes.',
        'Return the nodes of a cycle in path order, starting where it closes, or null if there is none.',
      ],
      hint: 'Write visit as an inner function using `state` and `path`; then `for (const n of Object.keys(graph)) if (!state[n]) { const c = visit(n); if (c) return c }` and `return null`.',
      solution: `// findCycle(graph): depth-first search. Meeting a node that
// is on the current path closes a cycle.
function findCycle(graph) {
  const state = {}
  const path = []
  const visit = n => {
    state[n] = 'open'
    path.push(n)
    for (const m of graph[n] ?? []) {
      if (state[m] === 'open') return path.slice(path.indexOf(m))
      if (!state[m]) {
        const c = visit(m)
        if (c) return c
      }
    }
    path.pop()
    state[n] = 'done' // fully explored, no cycle through here
    return null
  }
  for (const n of Object.keys(graph)) {
    if (!state[n]) {
      const c = visit(n)
      if (c) return c
    }
  }
  return null
}`,
    },
    checks: [
      { call: 'findCycle({ A: ["B"], B: ["A"] })', expect: ['A', 'B'], message: 'Two waiting on each other.' },
      { call: 'findCycle({ D: ["A"], A: ["B"], B: ["C"], C: ["A"] })', expect: ['A', 'B', 'C'], message: 'D waits, but the cycle is A, B, C.' },
      { call: 'findCycle({ A: ["B"], B: ["C"], C: [] })', expect: null, message: 'A chain, not a cycle.' },
      { call: '(r => findCycle(waitGraph(r.threads, r.mem)))(runUntil([makeThread("A", XY), makeThread("B", YX)], {}, [0, 1, 0, 1, 0, 1]))', expect: ['A', 'B'], message: 'A has X, B has Y: deadlock.' },
      { call: `${SEEDS}.every(s => runSchedule([makeThread("A", XY), makeThread("B", XY)], {}, seededOrder(s, 2, 40), 500).finished)`, expect: true, message: 'Same lock order for both: never deadlocks.' },
    ],
    tryIt: ['runUntil([makeThread("A", XY), makeThread("B", YX)], {}, [0, 1])', 'findCycle({ A: ["A"] })'],
    quiz: [
      { q: 'What is a deadlock, in graph terms?', options: ['A cycle in the wait-for graph', 'A node with no arrows', 'A long path', 'Two locks'], answer: 0, why: 'Everyone in the cycle waits for the next, so nobody moves.' },
      { q: 'Why does a single lock order prevent deadlock?', options: ['Nobody holding a later lock waits for an earlier one, so arrows can\'t close a loop', 'It is faster', 'Locks become free', 'It doesn\'t'], answer: 0, why: 'Every wait points "forward" in the order; a cycle would need one pointing back.' },
      { q: 'Why mark nodes "done"?', options: ['A fully explored node can\'t lead to a new cycle, so it is never searched again', 'To save memory', 'To print them', 'They are deleted'], answer: 0, why: 'That keeps the search to one visit per node.' },
    ],
    limit: 'Shared memory needs locks, and locks bring deadlock. But parallel work is worth it only if it is faster: how much faster can k workers be?',
  },

  {
    id: 'fcu-11-4-speedup', stage: STAGE, num: '11.4', minutes: 35,
    title: 'Splitting work: speedup and its limit',
    makes: 'A sum split over k workers, timed in steps, and the part that can\'t be split',
    walk: [
      {"say": "Summing 100 numbers takes 100 steps on one worker. Split them into k chunks: the workers add their chunks at the same time, which takes one chunk's length, 100 / k. Then the k partial sums are combined one at a time: k − 1 more steps.", "ask": {"kind": "number", "prompt": "With 4 workers, how many steps in all?", "answer": 28, "hint": "25 for the chunks, plus 3 to combine.", "why": "100 / 4 = 25, plus 4 − 1 = 3: 28."}},
      {"say": "Same rule, with more workers: chunks of 100 / k, then k − 1 combines.", "ask": {"kind": "number", "prompt": "With 10 workers?", "answer": 19, "hint": "Chunks of 10, then 9 to combine.", "why": "10 + 9 = 19."}},
      {"say": "Now go all the way: one worker for every number.", "ask": {"kind": "number", "prompt": "With 100 workers?", "answer": 100, "hint": "Each chunk is 1 number, then 99 combines.", "why": "1 + 99 = 100: no faster than one worker. The combining, done one step at a time, ate all the gain."}},
      {"say": "**Speedup** = one worker's time / the new time. With 4 workers it is 100 / 28, about 3.6, not 4.", "ask": {"kind": "number", "prompt": "Speedup with 10 workers, to one decimal place?", "answer": 5.3, "within": 0.06, "hint": "100 / 19.", "why": "100 / 19 ≈ 5.3."}},
      {"say": "**Amdahl's law**: if a fraction s of the work must be done one step at a time, k workers give at most 1 / (s + (1 − s) / k), and never more than 1 / s however many workers.", "ask": {"kind": "number", "prompt": "A tenth of the work is serial (s = 0.1). What speedup can no number of workers beat?", "answer": 10, "hint": "1 / s.", "why": "1 / 0.1 = 10: the serial tenth still takes its full time."}},
      {"say": "Below you write splitSum, which reports the total and the time, and find the number of workers that is fastest."},
    ],
    board: [
      `Summing 100 numbers takes 100 steps on one worker. Split the list into k chunks: the workers add their chunks at the same time, so that part takes one chunk's length, 100 / k. Then the k partial sums must be combined: k − 1 more additions, one after another. Time = chunk + (k − 1); **speedup** = one worker's time / this time.

More workers shrink the chunks but grow the combining. With 100 workers each chunk is one number, and combining takes 99 steps: no faster than one worker. The part that must be done one step at a time limits everything: that is **Amdahl's law**. If a fraction s of the work is serial, k workers can't beat 1 / (s + (1 − s) / k), and never 1 / s, however many there are.`,
    ],
    play: { widget: 'speedup', say: 'The list split among workers. Change k and watch the chunk time shrink and the combining grow; the chart plots speedup against k, with Amdahl\'s curve.' },
    predict: { q: '100 numbers, 4 workers. How many steps, and what is the speedup?', a: 'Chunks of 25 at once: 25 steps; combining 4 partial sums: 3 steps. 28 steps, speedup 100 / 28 ≈ 3.6, not 4.' },
    pieces: [
      {
        note: 'amdahl is the limit from the formula, for comparison with what you measure.',
        code: `// amdahl(serial, k): best speedup on k workers when a
// fraction serial of the work can't be split.
function amdahl(serial, k) {
  return 1 / (serial + (1 - serial) / k)
}`,
      },
    ],
    flow: { id: 'splitSum', after: 0, say: 'Step through a split sum: chunks in parallel, then the combine.' },
    turn: {
      know: 'Chunk length = `Math.ceil(n / k)`. Each worker sums `list.slice(w * len, w * len + len)`. Time = len (the parallel part) + (number of chunks − 1) (the combine).',
      task: 'Write the split sum.',
      needs: [
        'In **codes.js**, write `splitSum(list, k)`, returning `{ total, time }`.',
        'Split into chunks of `Math.ceil(n / k)`, sum each, add the partial sums.',
        '`time` is the chunk length plus the number of chunks minus 1.',
      ],
      hint: '`const len = Math.ceil(list.length / k); const parts = []; for (let i = 0; i < list.length; i += len) parts.push(list.slice(i, i + len).reduce((s, x) => s + x, 0))`; then total and time.',
      solution: `// splitSum(list, k): k workers sum their chunks at the same
// time, then the partial sums are added one by one.
function splitSum(list, k) {
  const len = Math.ceil(list.length / k)
  const parts = []
  for (let i = 0; i < list.length; i += len) {
    parts.push(list.slice(i, i + len).reduce((s, x) => s + x, 0))
  }
  const total = parts.reduce((s, x) => s + x, 0)
  return { total, time: len + parts.length - 1 }
}`,
    },
    checks: [
      { call: `splitSum(${HUND}, 1)`, expect: { total: 5050, time: 100 }, message: 'One worker: 100 steps.' },
      { call: `splitSum(${HUND}, 4)`, expect: { total: 5050, time: 28 }, message: 'Four workers: chunks of 25 at once, then 3 additions to combine: time 28, total 5050.' },
      { call: `splitSum(${HUND}, 10).time`, expect: 19, message: 'Ten: 10 + 9, the best here.' },
      { call: `splitSum(${HUND}, 100).time`, expect: 100, message: 'A hundred: all combining, no faster.' },
      { call: 'Math.round(amdahl(0.1, 1000) * 100) / 100', expect: 9.91, message: '10% serial: never even 10 times faster.' },
    ],
    tryIt: [`[1, 2, 4, 8, 16, 32].map(k => splitSum(${HUND}, k).time)`, 'amdahl(0.05, 16)'],
    quiz: [
      { q: 'Why is 4 workers not 4 times faster here?', options: ['Combining the partial sums is done one step at a time', 'Workers are slow', 'The list is short', 'It is'], answer: 0, why: 'Chunks take 25 steps, combining 3 more: 28, not 25.' },
      { q: 'What does Amdahl\'s law say?', options: ['The serial part limits the speedup, however many workers there are', 'More workers is always faster', 'Speedup equals k', 'Parallel code is wrong'], answer: 0, why: 'With s serial, the limit is 1 / s.' },
      { q: 'Why does 100 workers take as long as 1?', options: ['Each chunk is one number, and combining 100 sums takes 99 steps', 'They deadlock', 'They share memory', 'They don\'t'], answer: 0, why: 'All the work moved into the serial combine.' },
    ],
    limit: 'Combining one by one is the slow part, and shared memory needs locks. Another way: workers that share nothing and pass messages along a line.',
  },

  {
    id: 'fcu-11-5-pipeline', stage: STAGE, num: '11.5', minutes: 35,
    title: 'Message passing: a pipeline',
    makes: 'Workers joined by queues, each doing one stage, all busy at once',
    walk: [
      {"say": "Another way to share work: no shared memory at all. Each worker has a **queue**, a list where items go in at the back and come out at the front.", "ask": {"kind": "number", "prompt": "1, then 2, then 3 go into an empty queue. Which comes out first?", "answer": 1, "hint": "First in, first out.", "why": "1 went in first, so it is at the front."}},
      {"say": "A **pipeline**: worker 1 takes an item, does its stage, and puts the result on worker 2's queue, and so on, like an assembly line. Each tick every worker handles one item.", "ask": {"kind": "number", "prompt": "3 stages. After how many ticks does the first item come out?", "answer": 3, "hint": "It moves one stage per tick.", "why": "One tick per stage: 3."}},
      {"say": "After the first, the next item is always one stage behind, so one comes out every tick.", "ask": {"kind": "number", "prompt": "5 items through 3 stages: how many ticks?", "answer": 7, "hint": "3 for the first, then one per tick for the other 4.", "why": "3 + 4 = 7, the rule n + s − 1."}},
      {"say": "Compare one worker doing every stage of every item itself.", "ask": {"kind": "number", "prompt": "5 items × 3 stages, one at a time: how many ticks?", "answer": 15, "hint": "Multiply.", "why": "15, against the pipeline's 7. And no locks: an item is in exactly one queue at a time."}},
      {"say": "One trap. In a tick, if worker 1 runs first and puts an item on worker 2's queue, and then worker 2 runs, it takes that item the same tick.", "ask": {"kind": "choice", "prompt": "So in what order should the workers run in each tick?", "options": ["Last to first", "First to last"], "answer": "Last to first", "hint": "You want an item to move only one stage per tick.", "why": "Running the last worker first means an item is never handed on and processed again in the same tick."}},
      {"say": "Below you write pipeline, which returns the outputs and the tick count."},
    ],
    board: [
      `Give each worker one job and no shared memory. Worker 1 takes an item from its **queue** (a list: in at the back, out at the front), does its stage, and puts the result on worker 2's queue; and so on. This is a **pipeline**, like an assembly line, and like the stages inside a processor that fetch one instruction while decoding the last.

Each tick every worker handles one item. The first item takes one tick per stage to come out; after that one comes out every tick. n items through s stages take n + s − 1 ticks instead of n × s. No locks are needed: an item belongs to exactly one queue at a time.`,
      `In one tick, run the workers from the **last** to the first, so an item moves only one stage per tick (otherwise it would rush through all the stages in one tick).`,
    ],
    play: { widget: 'pipeline', say: 'Items flowing through three workers. Step tick by tick and watch the queues fill and drain; compare the ticks with doing every stage for every item in turn.' },
    predict: { q: '5 items, 3 stages. How many ticks with a pipeline, and how many stage-steps one worker doing everything would take?', a: '5 + 3 − 1 = 7 ticks. One worker: 5 × 3 = 15.' },
    pieces: [],
    flow: { id: 'pipeline', after: 0, say: 'Step through the pipeline tick by tick.' },
    turn: {
      know: 'Make `queues`: queue 0 holds the items, queues 1 to s are empty. Each tick: for i from s − 1 down to 0, if queue i has an item, shift it, apply `stages[i]`, push onto queue i + 1. Count ticks until queue s holds all the items.',
      task: 'Write the pipeline.',
      needs: [
        'In **codes.js**, write `pipeline(items, stages)`, where stages is a list of functions.',
        'Run ticks as described until every item is out of the last stage.',
        'Return `{ out, ticks }`, out being the last queue.',
      ],
      hint: '`const q = [[...items], ...stages.map(() => [])]; let ticks = 0; while (q[stages.length].length < items.length) { ticks++; for (let i = stages.length - 1; i >= 0; i--) { if (q[i].length) q[i + 1].push(stages[i](q[i].shift())) } }`.',
      solution: `// pipeline(items, stages): each tick every worker moves one
// item on by one stage. Last stage first, so nothing skips.
function pipeline(items, stages) {
  const q = [[...items], ...stages.map(() => [])]
  const last = stages.length
  let ticks = 0
  while (q[last].length < items.length) {
    ticks = ticks + 1
    for (let i = last - 1; i >= 0; i--) {
      if (q[i].length > 0) q[i + 1].push(stages[i](q[i].shift()))
    }
  }
  return { out: q[last], ticks }
}`,
    },
    checks: [
      { call: 'pipeline([1, 2, 3, 4, 5], [x => x + 1, x => x * 2, x => x - 3])', expect: { out: [1, 3, 5, 7, 9], ticks: 7 }, message: '5 items, 3 stages: 7 ticks.' },
      { call: 'pipeline([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [x => x, x => x, x => x, x => x]).ticks', expect: 13, message: '10 items through 4 stages take 10 + 4 − 1 = 13 ticks.' },
      { call: 'pipeline([7], [x => x * 2, x => x + 1]).out', expect: [15], message: 'In order through the stages.' },
      { call: 'pipeline(["a", "b"], [s => s + "1"]).ticks', expect: 2, message: 'One stage: one tick per item.' },
    ],
    tryIt: ['pipeline([1, 2, 3], [x => x * 10, x => x + 1])', 'pipeline(["x", "y", "z"], [s => s.toUpperCase(), s => s + "!"])'],
    quiz: [
      { q: 'Why does a pipeline need no locks?', options: ['Each item is in exactly one queue, handled by one worker at a time', 'Queues are fast', 'Workers are slow', 'It does need them'], answer: 0, why: 'Nothing is shared, so nothing can race.' },
      { q: 'Why run the stages from last to first within a tick?', options: ['So an item moves one stage per tick instead of rushing through all of them', 'For speed', 'Alphabetical order', 'It doesn\'t matter'], answer: 0, why: 'Otherwise item 1 would pass every stage in tick 1.' },
      { q: 'Where else is there a pipeline?', options: ['Inside processors: fetch, decode and execute overlap for different instructions', 'In hash tables', 'In locks', 'Nowhere'], answer: 0, why: 'The 2.8 CPU did them one after another; real processors overlap them.' },
    ],
    limit: 'The last test brings it all together: many threads moving money between accounts at once, under thousands of schedules, with no money lost and no deadlock.',
  },

  {
    id: 'fcu-11-6-gate', stage: STAGE, num: '11.6', minutes: 35,
    title: 'Gate: a bank that keeps its total',
    makes: 'Transfers that lock both accounts in a fixed order, tested under hundreds of random schedules',
    walk: [
      {"say": "Three accounts a, b, c hold 100 each. A **transfer** takes an amount from one account and gives it to another: two read-add-writes.", "ask": {"kind": "number", "prompt": "Move 5 from a to b. What is the total of all three now?", "answer": 300, "hint": "Money only moved.", "why": "a lost 5, b gained 5: still 300. Keeping 300 is the test."}},
      {"say": "Without locks, 11.1's race loses money. Two transfers out of a both read 100, and both write 95.", "ask": {"kind": "number", "prompt": "What is a after both transfers?", "answer": 95, "hint": "The second write overwrote the first.", "why": "One take was lost, but both gives happened, so the total is now 305: wrong."}},
      {"say": "So lock both accounts before moving money. But one thread transferring a to b locks a then b, while another transferring b to a locks b then a.", "ask": {"kind": "choice", "prompt": "What can happen?", "options": ["Deadlock", "Nothing wrong"], "answer": "Deadlock", "hint": "11.3: opposite orders.", "why": "Each can hold one lock and wait for the other's: a cycle."}},
      {"say": "The fix is a lock order: always lock the **alphabetically first** account first, whatever the direction of the transfer.", "ask": {"kind": "choice", "prompt": "A transfer from c to a. Which lock is taken first?", "options": ["La", "Lc"], "answer": "La", "hint": "Alphabetical, not from-then-to.", "why": "a comes before c, so La first, even though money leaves c."}},
      {"say": "Below you write safeTransfer and run four threads under 200 seeded schedules: every run must finish and keep 300."},
    ],
    board: [
      `Three accounts, 100 each, and threads moving money between them. A transfer is two read-add-writes: take from one account, give to the other. Without locks the race of 11.1 loses money. Lock both accounts first and it can't, but if one thread locks a then b while another locks b then a, they deadlock (11.3).

The fix is the lock order: always take the **alphabetically first** account's lock first. Then run four threads under hundreds of seeded schedules: every one must finish, and the total must stay 300.`,
    ],
    play: { widget: 'bank', say: 'Four transfer threads under random schedules: unlocked, locked in the order written, and locked in alphabetical order. The table shows which schedules lose money or deadlock.' },
    predict: { q: 'Thread 1 moves from a to b, thread 2 from b to a, both locking "from" then "to". What can happen? And with alphabetical order?', a: 'Thread 1 holds a and wants b; thread 2 holds b and wants a: deadlock. Alphabetically both take a first, so one of them waits before holding anything, and both finish.' },
    pieces: [
      {
        note: 'moveOps is the money part of a transfer, given. lockedTransfer locks in the order given (the deadlock-prone way). bankRun runs threads under a seeded schedule and reports whether they finished and the total.',
        code: `// moveOps(from, to, amount): the two read-add-writes.
function moveOps(from, to, amount) {
  return [
    ['read', 'r', from], ['add', 'r', -amount], ['write', from, 'r'],
    ['read', 's', to], ['add', 's', amount], ['write', to, 's'],
  ]
}

// lockedTransfer(from, to, amount): lock from, then to.
function lockedTransfer(from, to, amount) {
  return [
    ['lock', 'L' + from], ['lock', 'L' + to],
    ...moveOps(from, to, amount),
    ['unlock', 'L' + to], ['unlock', 'L' + from],
  ]
}

// bankRun(opLists, seed): run the threads; finished? total?
function bankRun(opLists, seed) {
  const ths = opLists.map((ops, i) => makeThread('T' + i, ops))
  const accounts = { a: 100, b: 100, c: 100 }
  const order = seededOrder(seed, ths.length, 300)
  const r = runSchedule(ths, accounts, order, 3000)
  return { finished: r.finished, total: r.mem.a + r.mem.b + r.mem.c }
}

// FOUR(make): four transfers built with make.
const FOUR = make => [
  make('a', 'b', 10), make('b', 'a', 20),
  make('b', 'c', 30), make('c', 'a', 40),
]`,
      },
    ],
    flow: { id: 'orderedLocks', after: 0, say: 'Step through two transfers taking their locks, in the order written and in alphabetical order.' },
    turn: {
      know: '`[from, to].sort()` gives the two account names in alphabetical order. Lock them in that order, do moveOps, unlock in the reverse order.',
      task: 'Write the safe transfer.',
      needs: [
        'In **codes.js**, write `safeTransfer(from, to, amount)`, returning the thread\'s step list.',
        'Lock both accounts in alphabetical order (lock names are "L" + account), then moveOps, then unlock both.',
      ],
      hint: '`const [first, second] = [from, to].sort(); return [["lock", "L" + first], ["lock", "L" + second], ...moveOps(from, to, amount), ["unlock", "L" + second], ["unlock", "L" + first]]`.',
      solution: `// safeTransfer(from, to, amount): both locks, always in
// alphabetical order, so no cycle of waiting can form.
function safeTransfer(from, to, amount) {
  const [first, second] = [from, to].sort()
  return [
    ['lock', 'L' + first], ['lock', 'L' + second],
    ...moveOps(from, to, amount),
    ['unlock', 'L' + second], ['unlock', 'L' + first],
  ]
}`,
    },
    checks: [
      { call: 'safeTransfer("b", "a", 5).slice(0, 2)', expect: [['lock', 'La'], ['lock', 'Lb']], message: 'a\'s lock first, whatever the direction.' },
      { call: `${SEEDS}.every(s => { const r = bankRun(FOUR(safeTransfer), s); return r.finished && r.total === 300 })`, expect: true, message: '200 schedules: all finish, total 300.' },
      { call: `${SEEDS}.some(s => !bankRun(FOUR(lockedTransfer), s).finished)`, expect: true, message: 'Locking in the order written: some schedules deadlock.' },
      { call: `${SEEDS}.some(s => bankRun(FOUR(moveOps), s).total !== 300)`, expect: true, message: 'No locks: some schedules lose or make money.' },
    ],
    tryIt: ['safeTransfer("c", "a", 40)', 'bankRun(FOUR(lockedTransfer), 3)'],
    quiz: [
      { q: 'Why do the unlocked transfers change the total?', options: ['Two threads read-add-write the same account at once and one update is lost', 'Money leaks', 'Rounding', 'They don\'t'], answer: 0, why: 'The lost update of 11.1, on an account.' },
      { q: 'Why can "lock from, then to" deadlock?', options: ['Opposite transfers take the same two locks in opposite orders', 'Locks are slow', 'Too many threads', 'It can\'t'], answer: 0, why: 'a→b holds a wanting b; b→a holds b wanting a.' },
      { q: 'What did this stage build?', options: ['Races found by listing interleavings, locks from an atomic instruction, deadlock found and prevented, speedup measured, pipelines', 'A faster processor', 'A network', 'A compiler'], answer: 0, why: 'The tools for making many processors share work safely.' },
    ],
    limit: 'Every program so far was written out step by step by a person. The next stage builds programs that improve themselves from examples: learning.',
  },
]
