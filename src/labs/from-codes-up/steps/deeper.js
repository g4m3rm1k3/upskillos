// Going deeper: eight lessons added by the depth audit (Phase 2, item 7). Each fills a gap the course had
// been stepping over, inside the stage where it belongs, and comes after that stage's last lesson:
//   1.11  transistors and CMOS: switches with no moving parts
//   2.9  the slowest path, and how fast the clock may tick
//   4.7  state machines, and Turing's tape
//   5.7  caches: near memory and far memory
//   6.7  virtual memory: every program gets its own addresses
//   8.7  Hamming's code: a frame that repairs itself
//   10.7 floating point: numbers with a moving point
//   10.8 pixels: a framebuffer, lines, and a graph of a function
// curriculum.js appends each one to its stage, so its code lands in that stage's file of the project.

export const deeperLogic = [
  {
    id: 'fcu-1-9-cmos', stage: 'Stage 1 · Logic', num: '1.11', minutes: 40,
    title: 'Going deeper: switches with no moving parts',
    makes: 'Gates from two kinds of transistor switch, a test that finds shorts and floating outputs, and NOR built the same way',
    walk: [
      {"say": "Every gate so far is made of relays: switches moved by a magnet. A relay takes thousands of microseconds to move, it clicks, and its contacts wear out.", "ask": {"kind": "choice", "prompt": "What would a faster switch have to get rid of?", "options": ["The moving arm", "The battery", "The wires"], "answer": "The moving arm", "hint": "What part of a relay takes time to move and wears out?", "why": "The arm. A switch with no moving parts could flip as fast as electricity itself changes."}},
      {"say": "A **transistor** is such a switch. It has three ends: a voltage on its **gate** decides whether current can pass between the other two. Nothing moves, so it switches in about a billionth of a second, and billions fit on one chip. There are two kinds: an **n-type** conducts when its gate is live (1); a **p-type** conducts when its gate is dead (0).", "ask": {"kind": "choice", "prompt": "Which relay from 1.4 behaves like a p-type transistor?", "options": ["The one with break contacts, closed at rest and opened by a live input", "The one with make contacts, closed by a live input"], "answer": "The one with break contacts, closed at rest and opened by a live input", "hint": "A p-type conducts when its input is 0.", "why": "The break-contact relay conducts when its input is dead, like a p-type. The make-contact relay is the n-type."}},
      {"say": "A transistor gate has an output wire and two **networks** of switches. The **pull-up** network joins the output to the live supply: if it conducts, the output is 1. The **pull-down** network joins the output to ground: if it conducts, the output is 0.", "ask": {"kind": "choice", "prompt": "For some input, both networks conduct. What happens?", "options": ["The live supply is wired straight to ground: a short", "The output is 1", "The output is 0"], "answer": "The live supply is wired straight to ground: a short", "hint": "Follow the path from the supply through both networks.", "why": "Current pours straight from the supply to ground through both networks: a short circuit, which wastes power and heats the chip."}},
      {"say": "The opposite fault is just as bad.", "ask": {"kind": "choice", "prompt": "For some input, neither network conducts. What is the output?", "options": ["Not joined to anything, so it has no reliable value", "0", "1"], "answer": "Not joined to anything, so it has no reliable value", "hint": "Is the output connected to the supply or to ground?", "why": "It is connected to nothing, so it drifts: it **floats**. A gate must give every input exactly one path."}},
      {"say": "The trick that guarantees exactly one path: make the two networks mirror images. Where the pull-down has n-types **in a row**, the pull-up has p-types **side by side**. For NOT: one p-type up and one n-type down, both gates fed by the input.", "ask": {"kind": "choice", "prompt": "NOT, with input 1: which network conducts?", "options": ["Pull-down (the n-type)", "Pull-up (the p-type)", "Both"], "answer": "Pull-down (the n-type)", "hint": "An n-type conducts when its gate is 1.", "why": "The n-type conducts and the p-type doesn't, so the output is pulled to ground: 0. With input 0 it is the other way round, so the output is 1."}},
      {"say": "This mirror design is called **CMOS**, and nearly every chip made today is built from it. Below you build NOT, NAND and NOR from the two kinds of switch, and a test that finds an input that shorts or floats."},
    ],
    board: [
      `A relay is a switch moved by a magnet. It takes milliseconds to move, it clicks, and it wears out. A **transistor** is a switch with no moving parts: a voltage on its **gate** decides whether current can pass between its other two ends. It switches in about a billionth of a second, and billions of them fit on a chip.

There are two kinds. An **n-type** switch conducts when its gate is live (1). A **p-type** conducts when its gate is dead (0). That is the relay that closes when pulled and the relay that opens when pulled, from 1.4, without the magnet.`,
      `Wire a gate with two networks of switches. The **pull-up** network joins the output to the live rail, so if it conducts, the output is 1. The **pull-down** network joins the output to ground, so if it conducts, the output is 0. For every input exactly one of them must conduct. If both conduct, live is wired straight to ground: a short, and the chip heats up. If neither does, the output is joined to nothing and drifts: it **floats**, with no reliable value.

Making the two networks mirror images (series where the other has parallel, p where the other has n) gives exactly one path for every input. This is **CMOS**, complementary metal-oxide-semiconductor. Nearly every chip made today is built this way.`,
    ],
    play: { widget: 'cmos', say: 'Choose the inputs and watch which switches conduct and where the current can go. Then build your own gate: pick series or parallel for each network and see which rows short or float.' },
    predict: { q: 'NAND is 0 only when a and b are both 1. Which network needs its two switches **in a row** (series): the pull-up or the pull-down?', a: 'The pull-down. The output must reach ground only when both a and b are 1, so both n-switches must close: in a row. The pull-up must conduct when either is 0, so its p-switches sit side by side.' },
    pieces: [
      {
        note: 'Each switch is a function of its gate. `cmosOut` says what the output wire shows, given whether each network conducts.',
        code: `// nSwitch(gate): an n-type transistor conducts when its gate is 1.
function nSwitch(gate) {
  return gate === 1
}

// pSwitch(gate): a p-type transistor conducts when its gate is 0.
function pSwitch(gate) {
  return gate === 0
}

// cmosOut(up, down): the output wire, given whether the pull-up
// network (to live) and the pull-down network (to ground) conduct.
function cmosOut(up, down) {
  if (up && down) return 'short' // live wired to ground: it burns
  if (up) return 1
  if (down) return 0
  return 'float' // joined to nothing: no reliable value
}`,
      },
      {
        note: 'Side by side (parallel) is `||`: either switch closes the path. In a row (series) is `&&`: both must close. That is 1.2\'s rule for switches, used for transistors.',
        code: `// cmosNot(a): one p-switch up, one n-switch down.
function cmosNot(a) {
  return cmosOut(pSwitch(a), nSwitch(a))
}

// cmosNand(a, b): p-switches side by side (either closes the path
// up); n-switches in a row (both must close the path down).
function cmosNand(a, b) {
  const up = pSwitch(a) || pSwitch(b) // parallel
  const down = nSwitch(a) && nSwitch(b) // series
  return cmosOut(up, down)
}`,
      },
    ],
    flow: { id: 'cmosNand', after: 1, say: 'Step through `cmosNand` for each input: which networks conduct, then what the output shows.' },
    turn: {
      know: 'NOR is 1 only when a and b are both 0. Mirror the networks of NAND.',
      task: 'Build NOR from transistors.',
      needs: [
        'In **codes.js**, write `cmosNor(a, b)`.',
        'The pull-up: two p-switches in a row. The pull-down: two n-switches side by side.',
        'Return `cmosOut(up, down)`.',
      ],
      hint: '`up = pSwitch(a) && pSwitch(b)`, `down = nSwitch(a) || nSwitch(b)`.',
      solution: `// cmosNor(a, b): p-switches in a row (up only if both are 0);
// n-switches side by side (down if either is 1).
function cmosNor(a, b) {
  const up = pSwitch(a) && pSwitch(b) // series
  const down = nSwitch(a) || nSwitch(b) // parallel
  return cmosOut(up, down)
}`,
    },
    checks: [
      { call: '[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => cmosNand(a, b))', expect: [1, 1, 1, 0], message: 'cmosNand gives NAND\'s table.' },
      { call: '[0, 1].map(cmosNot)', expect: [1, 0], message: 'cmosNot gives NOT.' },
      { call: '[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => cmosNor(a, b))', expect: [1, 0, 0, 0], message: 'cmosNor gives NOR\'s table, and never a short or a float.' },
      { call: '[cmosOut(true, true), cmosOut(false, false)]', expect: ['short', 'float'], message: 'Both networks on is a short; neither is a float.' },
    ],
    tryIt: ['cmosNand(1, 1)', 'cmosOut(pSwitch(1) || pSwitch(0), nSwitch(1) || nSwitch(0))'],
    quiz: [
      { q: 'Why must exactly one network conduct for every input?', options: ['Both conducting shorts live to ground; neither leaves the output floating', 'To save transistors', 'So the gate is faster', 'It doesn\'t matter which'], answer: 0, why: 'One path gives a clean 1 or 0. Two paths are a short circuit, and none leaves the wire with no value at all.' },
      { q: 'How many transistors does a CMOS NAND use?', options: ['Four: two p-type up, two n-type down', 'Two', 'One', 'Eight'], answer: 0, why: 'One p-switch and one n-switch for each input: two parallel p-switches above, two series n-switches below.' },
      { q: 'A CMOS gate that is not switching draws almost no current. Why?', options: ['One network is always open, so there is no path from live to ground', 'Transistors need no power', 'The gate turns itself off', 'The output floats'], answer: 0, why: 'Current flows from live to ground only for an instant while the switches change over. That is why phones run on batteries.' },
    ],
    limit: 'Every circuit in this stage forgets: take the inputs away and the output goes. What if a gate\'s output were wired back into its **own** input? Could a circuit **remember**? That is stage 2.',
  },
]

export const deeperProcessor = [
  {
    id: 'fcu-2-9-clock-speed', stage: 'Stage 2 · Processor', num: '2.9', minutes: 40,
    title: 'Going deeper: how fast can the clock tick?',
    makes: 'The time at which each gate settles, the shortest safe clock period, and the slowest path that sets it',
    walk: [
      {"say": "How fast can the clock tick? Between two edges, a register's new value appears a little after the edge (the **clock-to-output** time), runs through the gates, and must reach the next register and settle. The next flip-flop also needs its input steady a little **before** the edge: the **setup** time.", "ask": {"kind": "number", "prompt": "Clock-to-output is 1 ns, the slowest path through the gates takes 6 ns, and setup is 1 ns. What is the shortest safe clock period, in ns?", "answer": 8, "hint": "Add the three.", "why": "1 + 6 + 1 = 8 ns. Tick any faster and some register captures a value that is still changing."}},
      {"say": "Each gate settles its own delay after the **last** of its inputs settles.", "ask": {"kind": "number", "prompt": "A gate with a delay of 2 has inputs that settle at times 3 and 5. When does its output settle?", "answer": 7, "hint": "Wait for the later input, then add the gate's delay.", "why": "The later input settles at 5, plus 2: 7."}},
      {"say": "The ripple adder of 1.9 has a chain: carry 1 waits for carry 0, carry 2 for carry 1, and so on.", "ask": {"kind": "choice", "prompt": "Double the number of bits in a ripple adder. What happens to its longest chain?", "options": ["It doubles", "It stays the same", "It halves"], "answer": "It doubles", "hint": "Each new column adds one more carry to wait for.", "why": "Twice the columns, twice the carries in the chain, so it doubles and the clock must slow down."}},
      {"say": "Measured: a 4-bit ripple adder needs a clock period of 10, an 8-bit one 18.", "ask": {"kind": "number", "prompt": "What period does a 12-bit one need?", "answer": 26, "hint": "Each 4 extra bits added how much?", "why": "Each 4 bits add 8, so 18 + 8 = 26. That's why real adders don't ripple."}},
      {"say": "The slowest chain of gates between two registers is called the **critical path**, and it sets the clock speed: chip designers spend much of their effort shortening it. Below you work out when every gate settles, the shortest safe clock period, and which path is the critical one."},
    ],
    board: [
      `1.10 showed that every gate takes time to answer. Between two clock edges, a register's new value leaves it a moment after the edge (the **clock-to-output** time), runs through gates, and must reach the next register **and settle** before the next edge. The flip-flop of 2.4 also needs its input steady a little **before** the edge, so its first latch can capture it: the **setup time**. (It must also stay steady a little after: the **hold time**.)

So the clock period must be at least clock-to-output + the slowest gate's settling time + setup. Tick faster, and some register captures a value that hasn't finished changing.`,
      `Each gate settles its own delay after the **last** of its inputs settles. Work it out gate by gate: a gate fed by a register settles at clock-to-output + its delay; a gate fed by other gates settles at its delay + the latest of theirs.

The ripple adder of 1.9 has a chain: carry 1 waits for carry 0, carry 2 for carry 1, and so on. Double the bits and the chain doubles, so the clock must slow down. That's why real adders don't ripple, and why the chain that sets the clock speed, the **critical path**, is what chip designers fight.`,
    ],
    play: { widget: 'clockspeed', say: 'A ripple adder between two registers. Shorten the clock period and watch which sum bits are captured before they settle. The timeline shows when each gate settles.' },
    predict: { q: 'Each carry gate takes 2 ns, clock-to-output is 1 ns, setup is 1 ns. For a 4-bit ripple adder, what is the shortest clock period?', a: 'Carry 4 settles at 1 + 4 × 2 = 9 ns, and the top sum bit too. Add 1 ns of setup: 10 ns, a clock of 100 MHz. For 12 bits: 1 + 24 + 1 = 26 ns.' },
    pieces: [
      {
        note: 'A circuit is an object of gates: each has a delay and the names it reads `from`. A name that isn\'t a gate is a register output. `at` works out a gate\'s time once and remembers it.',
        code: `// arrivals(gates, clkToQ): when each gate's output settles,
// counted from the clock edge. A name that is not a gate is a
// register output: it changes clkToQ after the edge.
function arrivals(gates, clkToQ) {
  const time = {}
  const at = name => {
    if (!(name in gates)) return clkToQ
    if (!(name in time)) {
      const g = gates[name]
      time[name] = g.delay + Math.max(...g.from.map(at))
    }
    return time[name]
  }
  Object.keys(gates).forEach(at)
  return time
}

// minPeriod(gates, t): the shortest clock period that works: the
// slowest gate must settle, then stay steady for the setup time.
function minPeriod(gates, t) {
  const times = Object.values(arrivals(gates, t.clkToQ))
  return Math.max(...times) + t.setup
}`,
      },
      {
        note: 'The ripple adder\'s gates, built by a loop. Each bit has a sum gate and a carry gate; both read that bit\'s carry in.',
        code: `// rippleGates(n): an n-bit ripple adder as timed gates. Bit i
// reads a_i, b_i and the carry from bit i - 1; 2 ns per gate.
function rippleGates(n) {
  const gates = {}
  for (let i = 0; i < n; i++) {
    const carryIn = i === 0 ? 'cin' : 'c' + i
    const from = ['a' + i, 'b' + i, carryIn]
    gates['s' + i] = { delay: 2, from }
    gates['c' + (i + 1)] = { delay: 2, from }
  }
  return gates
}`,
      },
    ],
    flow: { id: 'arrivals', after: 0, say: 'Step through `arrivals` on a 3-bit ripple adder: each gate waits for the latest of its inputs.' },
    turn: {
      know: 'The critical path is found backwards: start at the gate that settles last, and keep moving to whichever of its inputs settles last, until you reach a register output.',
      task: 'Find the slowest path.',
      needs: [
        'In **codes.js**, write `slowestPath(gates, clkToQ)`. It returns the names along the slowest path, from a register output to the last gate.',
        'Get the times from `arrivals`. Start at the gate with the largest time.',
        'While the current name is a gate, put it at the front of the list and move to the input with the largest time (a register output counts as `clkToQ`). Finally put the register output at the front.',
      ],
      hint: 'Keep a `name`; `const t = n => n in gates ? times[n] : clkToQ`; pick the input with the largest `t`.',
      solution: `// slowestPath(gates, clkToQ): from the last gate to settle, walk
// back through whichever input settled last, to a register.
function slowestPath(gates, clkToQ) {
  const times = arrivals(gates, clkToQ)
  const t = n => n in gates ? times[n] : clkToQ
  let name = Object.keys(times).reduce((a, b) => t(b) > t(a) ? b : a)
  const path = []
  while (name in gates) {
    path.unshift(name)
    name = gates[name].from.reduce((a, b) => t(b) > t(a) ? b : a)
  }
  path.unshift(name)
  return path
}`,
    },
    checks: [
      { call: 'arrivals(rippleGates(2), 1)', expect: { s0: 3, c1: 3, s1: 5, c2: 5 }, message: 'Bit 1 waits for carry 1, which settles 2 ns after the register outputs.' },
      { call: '[4, 8, 12].map(n => minPeriod(rippleGates(n), { clkToQ: 1, setup: 1 }))', expect: [10, 18, 26], message: 'Each extra bit adds 2 ns to the shortest clock period.' },
      { call: 'slowestPath(rippleGates(3), 1)', expect: ['a0', 'c1', 'c2', 's2'], message: 'The slowest path runs up the carry chain.' },
      { call: 'slowestPath({ x: { delay: 1, from: ["r"] }, y: { delay: 5, from: ["r"] }, z: { delay: 1, from: ["x", "y"] } }, 0)', expect: ['r', 'y', 'z'], message: 'The path goes through the slower input.' },
    ],
    tryIt: ['arrivals(rippleGates(4), 1)', 'slowestPath(rippleGates(4), 1)'],
    quiz: [
      { q: 'Why can\'t the clock tick faster than the slowest path allows?', options: ['A register would capture a value that hasn\'t finished changing', 'The gates would break', 'The clock wire is too long', 'Faster clocks use more instructions'], answer: 0, why: 'At the edge the flip-flop takes whatever is on its input. If the last gate is still changing, that is a mixture of the old and new answers.' },
      { q: 'What is setup time?', options: ['How long a flip-flop\'s input must be steady before the clock edge', 'The time to turn the computer on', 'The delay of one gate', 'The time between instructions'], answer: 0, why: 'The flip-flop\'s first latch must have settled on the input before it closes at the edge.' },
      { q: 'A 64-bit ripple adder, 2 ns per carry gate, 1 ns clock-to-output and 1 ns setup. Shortest period?', options: ['130 ns', '64 ns', '10 ns', '2 ns'], answer: 0, why: '1 + 64 × 2 + 1 = 130 ns, under 8 MHz. Real 64-bit adders work out carries in parallel (carry-lookahead) to cut the chain.' },
    ],
    limit: 'Your processor runs one instruction at a time, written as numbers. Writing those numbers by hand is slow and error-prone. Could the machine translate words like ADD into numbers for you? That is stage 3.',
  },
]

export const deeperLanguages = [
  {
    id: 'fcu-4-7-machines', stage: 'Stage 4 · Languages', num: '4.7', minutes: 45,
    title: 'Going deeper: state machines, and Turing\'s tape',
    makes: 'A machine run from a table of states, one that tells whether a binary number divides by 3, and a machine with a tape that can compute anything',
    walk: [
      {"say": "Your scanner reads text one character at a time, and what it does with each character depends on what it has seen so far: inside a number, inside a name, between tokens. That small memory of what has been seen is called a **state**.", "ask": {"kind": "choice", "prompt": "The scanner is inside a number and reads a letter. What happens?", "options": ["The number ends, and a name begins", "The letter joins the number", "An error"], "answer": "The number ends, and a name begins", "hint": "Remember `2x`.", "why": "From the in-a-number state, a letter moves it to the in-a-name state. A table of states and moves, followed by a loop, is a **finite state machine**."}},
      {"say": "A machine with just three states can tell whether a binary number of any length divides by 3. The state is the remainder so far. Reading bit b after remainder r gives the number 2r + b so far, so the new remainder is (2r + b) mod 3.", "ask": {"kind": "number", "prompt": "Read `110` from the left, starting at remainder 0. What is the final remainder?", "answer": 0, "hint": "After 1: (0 + 1) mod 3 = 1. After the next 1: (2 + 1) mod 3. Then the 0.", "why": "1, then (2 × 1 + 1) mod 3 = 0, then (0 + 0) mod 3 = 0. Remainder 0, so 110 (which is 6) divides by 3."}},
      {"say": "A finite machine has a fixed number of states, so it can only count so high.", "ask": {"kind": "choice", "prompt": "Can a finite state machine check that the brackets balance in text of any length?", "options": ["No: it would need a count with no limit", "Yes, with enough states"], "answer": "No: it would need a count with no limit", "hint": "How many open brackets might it need to remember?", "why": "Text can open more brackets than any fixed number of states can count. In 1936 Alan Turing gave a state machine an endless **tape** to read, write and move along: a **Turing machine**, which can compute anything your processor can."}},
      {"say": "Some Turing machines never stop.", "ask": {"kind": "choice", "prompt": "Could a program look at any machine and its tape and always say whether it will stop?", "options": ["No: Turing proved it can't be done", "Yes, by running it long enough"], "answer": "No: Turing proved it can't be done", "hint": "If it hasn't stopped yet, does that mean it never will?", "why": "Turing proved no program can always decide it: the **halting problem**. Running it longer never settles a machine that hasn't stopped yet, which is why your machine gives up after a step limit."}},
      {"say": "Below you run a state machine from a table, then a Turing machine with its tape."},
    ],
    board: [
      `Your scanner reads text one character at a time, and what it does with each character depends on what it has seen so far: inside a number, inside a name, between tokens. That "what it has seen so far", kept small, is a **state**. Write every state and, for each character, the state to move to, and you have a table. A loop that follows the table is a **finite state machine**. Your processor's control unit is one too: fetch, then execute, then fetch.

A machine with three states can tell whether a binary number of any length divides by 3. The state is the remainder so far: reading bit b after remainder r gives the number 2r + b so far, so the new remainder is (2r + b) mod 3.`,
      `A finite machine has a fixed number of states, so it can only count so high. It can't check that brackets balance in text of any length, because that needs a count with no limit. In 1936 Alan Turing gave such a machine a **tape**: an endless row of cells it can read, write and move along. With that, a table of states can do any computation your processor can, given enough tape. That is a **Turing machine**.

Some Turing machines never stop. Turing proved no program can look at every machine and its tape and always say whether it will stop: the **halting problem**. Your machine gives up after a step limit, which is the most any program can do.`,
    ],
    play: { widget: 'machines', say: 'Feed a binary number to the divide-by-3 machine and watch the state move. Then switch to the tape and watch the add-one machine carry along it.' },
    predict: { q: 'The divide-by-3 machine starts at remainder 0 and reads 1, 1, 0. Which states does it pass through? Does 110 divide by 3?', a: 'r0 → (0×2+1) mod 3 = r1 → (1×2+1) mod 3 = r0 → (0×2+0) mod 3 = r0. It ends in r0, so 110 (six) divides by 3.' },
    pieces: [
      {
        note: '`table[state]?.[ch]` reads the next state, or `undefined` if the table has no entry (the `?.` stops at a missing row instead of failing).',
        code: `// runMachine(table, start, accept, text): a state machine.
// table[state][symbol] is the next state; a missing entry means
// the machine rejects. It accepts if it ends in an accept state.
function runMachine(table, start, accept, text) {
  let state = start
  for (const ch of text) {
    const next = table[state]?.[ch]
    if (next === undefined) return false
    state = next
  }
  return accept.includes(state)
}

// The remainder so far, mod 3: reading bit b after remainder r
// gives remainder (2r + b) mod 3.
const DIV3 = {
  r0: { 0: 'r0', 1: 'r1' },
  r1: { 0: 'r2', 1: 'r0' },
  r2: { 0: 'r1', 1: 'r2' },
}`,
      },
      {
        note: 'The tape is a list that grows: past the right end a cell reads `_` (blank), and moving left of cell 0 adds a blank at the front. Each rule is [symbol to write, move, next state].',
        code: `// runTuring(rules, tape, limit): a state machine with a tape it
// can read, write and move along. rules[state][symbol] is
// [write, move, next]; move is 1 (right) or -1 (left). It stops
// in state 'halt', or gives up after limit steps.
function runTuring(rules, tape, limit = 1000) {
  const cells = [...tape]
  let state = 'start', head = 0, steps = 0
  while (state !== 'halt' && steps < limit) {
    const [write, move, next] = rules[state][cells[head] ?? '_']
    cells[head] = write
    head += move
    if (head < 0) { cells.unshift('_'); head = 0 }
    state = next
    steps += 1
  }
  const text = cells.join('').replace(/^_+|_+$/g, '')
  return { halted: state === 'halt', tape: text, steps }
}

// Add one to a binary number: run right to the end, then carry
// left: 1 becomes 0 and the carry moves on; 0 or blank becomes 1.
const INCREMENT = {
  start: { 0: ['0', 1, 'start'], 1: ['1', 1, 'start'],
    _: ['_', -1, 'carry'] },
  carry: { 1: ['0', -1, 'carry'], 0: ['1', 1, 'halt'],
    _: ['1', 1, 'halt'] },
}`,
      },
    ],
    flow: { id: 'runTuring', after: 1, say: 'Step through `runTuring(INCREMENT, "1011")`: read, write, move, change state, until it halts.' },
    turn: {
      know: 'A Turing machine\'s program is its rules table. A machine that only moves right, one cell per step, stops when it reads a blank.',
      task: 'Write a Turing machine that flips every bit.',
      needs: [
        'In **codes.js**, write `FLIP`, a rules table with one state, `start`.',
        'Reading `0` it writes `1`, reading `1` it writes `0`, and either way it moves right and stays in `start`.',
        'Reading `_` it writes `_` and goes to `halt`.',
      ],
      hint: '`start: { 0: [\'1\', 1, \'start\'], 1: [\'0\', 1, \'start\'], _: [\'_\', 1, \'halt\'] }`.',
      solution: `// Flip each bit, moving right; stop at the first blank.
const FLIP = {
  start: { 0: ['1', 1, 'start'], 1: ['0', 1, 'start'],
    _: ['_', 1, 'halt'] },
}`,
    },
    checks: [
      { call: '["0", "11", "110", "111", "1001"].map(t => runMachine(DIV3, "r0", ["r0"], t))', expect: [true, true, true, false, true], message: 'DIV3 accepts 0, 3, 6 and 9, and rejects 7.' },
      { call: 'runMachine(DIV3, "r0", ["r0"], "12")', expect: false, message: 'A symbol with no entry in the table rejects.' },
      { call: '["1011", "111", "0"].map(t => runTuring(INCREMENT, t).tape)', expect: ['1100', '1000', '1'], message: 'INCREMENT adds one, carrying as far as it needs to.' },
      { call: 'runTuring(FLIP, "1011")', expect: { halted: true, tape: '0100', steps: 5 }, message: 'FLIP flips each bit and halts at the blank.' },
      { call: 'runTuring({ start: { _: ["_", 1, "start"] } }, "", 50).halted', expect: false, message: 'A machine that never halts is stopped by the step limit.' },
    ],
    tryIt: ['runTuring(INCREMENT, "1111")', 'runMachine(DIV3, "r0", ["r0"], "1100")'],
    quiz: [
      { q: 'Why can a 3-state machine check divisibility by 3 for numbers of any length?', options: ['It only needs the remainder so far, which is always 0, 1 or 2', 'It stores the whole number', 'It reads the number backwards', 'It can\'t for long numbers'], answer: 0, why: 'Each new bit turns remainder r into (2r + b) mod 3. Nothing else about the past matters.' },
      { q: 'What does a Turing machine have that a finite state machine lacks?', options: ['A tape it can write on and move along, with no end', 'More states', 'A faster clock', 'Numbers'], answer: 0, why: 'The tape is unlimited memory. With it, a table of states can carry out any computation.' },
      { q: 'Why does runTuring have a step limit?', options: ['Some machines never halt, and no program can always tell which', 'To save memory', 'Tapes are short', 'Turing machines are slow'], answer: 0, why: 'That is the halting problem: there is no general test, so a runner can only stop waiting.' },
    ],
    limit: 'The compiler now turns any Tally program into code. But two programs that give the same answer can take wildly different times. Why are some solutions vastly faster than others? That is stage 5.',
  },
]

export const deeperSpeed = [
  {
    id: 'fcu-5-7-cache', stage: 'Stage 5 · Speed', num: '5.7', minutes: 40,
    title: 'Going deeper: near memory and far memory',
    makes: 'A cache that keeps recently used blocks close, its hits and misses counted, and the order of a loop that makes them',
    walk: [
      {"say": "Your machine reads any word in one step. A real processor doesn't: main memory is on other chips, and a read takes around a hundred clock ticks. So the processor keeps a small fast memory beside it, the **cache**, holding copies of recently used words. Found there is a **hit**; not found is a **miss**.", "ask": {"kind": "choice", "prompt": "A miss fetches a whole block of 8 neighbouring words, not just one. Why?", "options": ["Programs usually read nearby addresses soon after, so the neighbours will probably be wanted", "Memory can only send 8 words at a time", "To fill the cache faster"], "answer": "Programs usually read nearby addresses soon after, so the neighbours will probably be wanted", "hint": "Think of walking through a list.", "why": "Programs mostly read neighbouring addresses close together in time. That habit is called **locality**, and caches only work because of it."}},
      {"say": "In the simplest cache, block number B may only sit in line B mod (number of lines). Take a cache of 4 lines and 8-word blocks: address a is in block a ÷ 8, rounded down.", "ask": {"kind": "number", "prompt": "Which line does address 40 go in?", "answer": 1, "hint": "Block 40 ÷ 8 = 5; then 5 mod 4.", "why": "Block 5, and 5 mod 4 = 1, so line 1, pushing out whatever block was there."}},
      {"say": "Read 64 words in order, 0, 1, 2, …, with that cache. Each block of 8 starts with a miss and then gives 7 hits.", "ask": {"kind": "number", "prompt": "What fraction of the reads are hits?", "answer": 0.875, "hint": "7 of every 8.", "why": "7 ÷ 8 = 0.875."}},
      {"say": "Now read an 8 × 8 grid stored row after row, but go **down the columns**: each read jumps a whole row, 8 words, to a different block.", "ask": {"kind": "choice", "prompt": "Going down the columns, how do the hits compare?", "options": ["Every read can miss", "The same 7 in 8", "Better"], "answer": "Every read can miss", "hint": "Each read is in a different block from the last, and blocks keep pushing each other out.", "why": "Every read lands in a block not in the cache. Same answer, same instruction count, many times the wait."}},
      {"say": "So the order you visit data in can matter as much as how many steps you take. Below you build the cache, with a tag on each line, and measure the hit rate of both orders."},
    ],
    board: [
      `Your machine takes one step to read any word. A real processor doesn't. Main memory is on other chips, and a read takes around a hundred clock ticks. So the processor keeps a small, fast memory beside it, the **cache**, holding copies of words it used recently. A read found there is a **hit** and takes a tick or two. One that isn't is a **miss**: the processor waits while it is fetched.

A miss doesn't fetch one word; it fetches a whole **block** (say 8 words) around it, betting the neighbours will be wanted next. Programs mostly read nearby addresses soon after each other. That habit is called **locality**, and caches only work because of it.`,
      `Where does a block go? In the simplest cache, block number B may only sit in line B mod (number of lines), like the hash table of 5.4. Each line remembers which block it holds (its **tag**), so a read checks one line: is my block there?

Sum a grid stored row after row. Going along the rows reads neighbours: one miss, then seven hits. Going down the columns jumps a whole row each time: every read can miss. Same answer, same instruction count, many times the wait.`,
    ],
    play: { widget: 'cache', say: 'An 8 × 8 grid in memory, summed by rows or by columns. Step through the reads: each one hits or misses its cache line. Compare the total wait.' },
    predict: { q: 'Blocks of 8 words, 4 lines. Read addresses 0, 1, 2, ..., 15 in order. How many misses?', a: 'Two: address 0 brings in block 0 (addresses 0 to 7), and address 8 brings in block 1. The other 14 reads hit.' },
    pieces: [
      {
        note: 'A cache is an object with one tag per line, `null` when empty, and two counts.',
        code: `// makeCache(lines, blockSize): a direct-mapped cache: block B
// may only sit in line B mod lines. Each line holds one block.
function makeCache(lines, blockSize) {
  const tags = new Array(lines).fill(null)
  return { lines, blockSize, tags, hits: 0, misses: 0 }
}

// cacheAccess(cache, address): is the address's block already in
// its line? If so, a hit. If not, a miss: fetch it into the line.
function cacheAccess(cache, address) {
  const block = Math.floor(address / cache.blockSize)
  const line = block % cache.lines
  if (cache.tags[line] === block) {
    cache.hits += 1
    return true
  }
  cache.tags[line] = block // the old block is pushed out
  cache.misses += 1
  return false
}`,
      },
    ],
    flow: { id: 'cacheAccess', after: 0, say: 'Step through `cacheAccess` for a few addresses: split into block and line, compare the tag, hit or fetch.' },
    turn: {
      know: 'An 8 × 8 grid stored row after row puts cell (row, col) at address row × 8 + col.',
      task: 'Measure the hit rate of a whole run of reads.',
      needs: [
        'In **codes.js**, write `hitRate(addresses, lines, blockSize)`.',
        'Make a cache, pass every address to `cacheAccess`, and return hits ÷ the number of addresses.',
      ],
      hint: '`const c = makeCache(lines, blockSize)`, then `addresses.forEach(a => cacheAccess(c, a))`.',
      solution: `// hitRate(addresses, lines, blockSize): the share of reads
// that a fresh cache answers without going to main memory.
function hitRate(addresses, lines, blockSize) {
  const cache = makeCache(lines, blockSize)
  addresses.forEach(a => cacheAccess(cache, a))
  return cache.hits / addresses.length
}`,
    },
    checks: [
      { call: '(() => { const c = makeCache(4, 8); return [0, 1, 8, 0, 40].map(a => cacheAccess(c, a)) })()', expect: [false, true, false, true, false], message: 'A block, once fetched, hits; address 40 is block 5, which goes in line 1.' },
      { call: 'hitRate(Array.from({ length: 64 }, (_, i) => i), 4, 8)', expect: 0.875, message: 'Reading in order: one miss per block of 8.' },
      { call: 'hitRate(Array.from({ length: 64 }, (_, i) => (i % 8) * 8 + Math.floor(i / 8)), 4, 8)', expect: 0, message: 'Down the columns of an 8 × 8 grid, a 4-line cache misses every time.' },
      { call: 'hitRate([0, 32, 0, 32], 4, 8)', expect: 0, message: 'Two blocks that share a line push each other out.' },
    ],
    tryIt: ['hitRate(Array.from({ length: 64 }, (_, i) => i), 8, 8)', '(() => { const c = makeCache(2, 4); [0, 4, 8, 0].forEach(a => cacheAccess(c, a)); return c })()'],
    quiz: [
      { q: 'Why does a miss fetch a whole block, not one word?', options: ['Programs usually read nearby addresses next, so the neighbours will hit', 'Memory can\'t send one word', 'To fill the cache faster', 'Blocks are cheaper to store'], answer: 0, why: 'That is locality. One slow trip pays for the next seven reads.' },
      { q: 'Summing a grid by columns instead of rows: what changes?', options: ['The hit rate, and so the time; the answer and the instruction count stay the same', 'The answer', 'The number of instructions', 'Nothing'], answer: 0, why: 'Each read is the same instruction either way; only where it finds its word changes.' },
      { q: 'Addresses 0 and 32 keep missing in a 4-line cache of 8-word blocks. Why?', options: ['Blocks 0 and 4 both map to line 0 and push each other out', 'The cache is full', 'They are too far apart', 'They are both even'], answer: 0, why: '0 mod 4 = 4 mod 4 = 0. That is a conflict miss; real caches give each line several slots to soften it.' },
    ],
    limit: 'Every program so far has had the machine to itself. A real computer runs many programs at once. How can they share one processor and one memory safely? That is stage 6.',
  },
]

export const deeperOS = [
  {
    id: 'fcu-6-7-virtual', stage: 'Stage 6 · Operating systems', num: '6.7', minutes: 40,
    title: 'Going deeper: every program gets its own addresses',
    makes: 'Address translation through a page table, page faults and protection faults, and a fault handler that brings a page in',
    walk: [
      {"say": "6.4 checked every access against one range. Real systems go further: each program gets its **own** addresses, starting at 0, as if it had the machine to itself. Those addresses are **virtual**, and hardware translates each one to a **physical** address in real memory.", "ask": {"kind": "choice", "prompt": "Two programs both use address 5. Can they clash?", "options": ["No: each one's address 5 is translated to a different place in real memory", "Yes"], "answer": "No: each one's address 5 is translated to a different place in real memory", "hint": "Who decides where address 5 really is?", "why": "Each program's translation sends its address 5 somewhere different, so neither can even name the other's memory."}},
      {"say": "Memory is cut into equal **pages** of 16 words. An address splits into a page number (address ÷ 16, rounded down) and an offset (address mod 16). Each program has a **page table**: page number → the **frame** of real memory holding it. Physical address = frame × 16 + offset.", "ask": {"kind": "number", "prompt": "The page table says page 2 is in frame 5. Where does virtual address 37 go?", "answer": 85, "hint": "37 = 2 × 16 + 5: page 2, offset 5.", "why": "Frame 5: 5 × 16 + 5 = 85."}},
      {"say": "A page with no entry in the table isn't in memory at all.", "ask": {"kind": "choice", "prompt": "The program touches a page with no entry. What happens?", "options": ["A page fault: the kernel loads the page from disk into a free frame, adds the entry, and the program carries on", "The program is stopped for good", "It reads 0"], "answer": "A page fault: the kernel loads the page from disk into a free frame, adds the entry, and the program carries on", "hint": "Like the timer, a fault hands control to the kernel.", "why": "The kernel fixes it and the program continues as if nothing happened. That's how programs can be bigger than memory. An entry can also forbid writing; a write there is a **protection fault**, and that one stops the program."}},
      {"say": "Below you translate addresses through a page table, raising page and protection faults, and write the kernel's fault handler."},
    ],
    board: [
      `6.4 checked every access against one range. Real systems go further: each program gets its **own** addresses, starting at 0, as if it had the machine to itself. Its addresses are **virtual**. On every access, hardware translates them to **physical** addresses in real memory.

Memory is cut into equal **pages** (say 16 words). An address splits into a **page number** (address ÷ 16, rounded down) and an **offset** within the page (address mod 16). With a page size that is a power of two, that is just the high bits and the low bits. Each program has a **page table**: page number → the **frame** of real memory holding it. Physical address = frame × 16 + offset.`,
      `A page with no entry isn't in memory. The access stops with a **page fault**, the kernel runs (as with the timer in 6.2), finds a free frame, loads the page from disk, adds the entry, and the program continues as if nothing happened. That is how programs can be larger than memory. An entry can also forbid writing: a write there is a **protection fault**, and the kernel stops the program.

Two programs can both use address 5; their tables send them to different frames, so neither can even name the other's memory.`,
    ],
    play: { widget: 'virtual', say: 'Two programs, each with its own page table, over one real memory. Type an address and step through the split, the table lookup, and the fault when a page is missing.' },
    predict: { q: 'Pages of 16 words. A program reads address 37, and its page table says page 2 is in frame 5. Which physical address is read?', a: '37 = page 2, offset 5 (37 = 2 × 16 + 5). Frame 5 starts at 80, so physical address 85.' },
    pieces: [
      {
        note: 'An entry is `{ frame, write }`, or missing. The result is an object: a physical address, or the kind of fault.',
        code: `// translateAddress(table, address, pageSize, writing): a
// program's address split into page and offset. The page table
// gives the frame of real memory, or the access faults.
function translateAddress(table, address, pageSize, writing) {
  const page = Math.floor(address / pageSize)
  const offset = address % pageSize
  const entry = table[page]
  if (!entry) return { fault: 'page', page }
  if (writing && !entry.write) return { fault: 'protection', page }
  return { physical: entry.frame * pageSize + offset }
}`,
      },
    ],
    flow: { id: 'translateAddress', after: 0, say: 'Step through `translateAddress`: split, look up, check the permission, add the offset.' },
    turn: {
      know: 'A page fault isn\'t an error in the program: the kernel brings the page in and the program\'s access is tried again.',
      task: 'Write the kernel\'s page-fault handler.',
      needs: [
        'In **codes.js**, write `handleFault(table, page, free)`. `free` is a list of free frame numbers.',
        'If `free` is empty, return false: memory is full.',
        'Otherwise take the first free frame (`free.shift()`), set `table[page] = { frame, write: true }`, and return true.',
      ],
      hint: '`if (free.length === 0) return false`.',
      solution: `// handleFault(table, page, free): give the page a free frame of
// real memory. (The kernel would also copy it in from disk.)
function handleFault(table, page, free) {
  if (free.length === 0) return false
  table[page] = { frame: free.shift(), write: true }
  return true
}`,
    },
    checks: [
      { call: 'translateAddress({ 2: { frame: 5, write: true } }, 37, 16, false)', expect: { physical: 85 }, message: 'Page 2, offset 5, in frame 5: physical 85.' },
      { call: 'translateAddress({ 0: { frame: 1, write: true } }, 20, 16, false)', expect: { fault: 'page', page: 1 }, message: 'A page with no entry faults.' },
      { call: 'translateAddress({ 0: { frame: 3, write: false } }, 4, 16, true)', expect: { fault: 'protection', page: 0 }, message: 'Writing a read-only page is a protection fault.' },
      { call: '[{ 0: { frame: 2, write: true } }, { 0: { frame: 7, write: true } }].map(t => translateAddress(t, 5, 16, false).physical)', expect: [37, 117], message: 'Two programs\' address 5 lands in different places.' },
      { call: '(() => { const t = {}, free = [4]; const r = [handleFault(t, 3, free), translateAddress(t, 50, 16, true), handleFault(t, 1, free)]; return r })()', expect: [true, { physical: 66 }, false], message: 'After the fault the page translates; with no free frame the handler says no.' },
    ],
    tryIt: ['translateAddress({ 1: { frame: 0, write: true } }, 17, 16, true)', 'translateAddress({}, 0, 16, false)'],
    quiz: [
      { q: 'Why split an address into page and offset, rather than map every address?', options: ['One table entry covers a whole page, so the table stays small', 'Offsets are faster', 'Memory has no addresses', 'Pages are safer'], answer: 0, why: 'With 16-word pages the table needs one entry per 16 words. Real pages are 4096 bytes.' },
      { q: 'Two programs both store to address 5. What happens?', options: ['Their page tables send them to different frames, so neither sees the other\'s value', 'The second overwrites the first', 'The kernel refuses one', 'They share it'], answer: 0, why: 'Each program\'s addresses are translated through its own table.' },
      { q: 'What is a page fault?', options: ['An access to a page with no entry: the kernel brings it in and the program carries on', 'A crash', 'A disk error', 'A bad instruction'], answer: 0, why: 'It is how pages are loaded only when first used, and why a program can be bigger than memory.' },
    ],
    limit: 'The kernel keeps programs and files safe while the power is on. A crash or power cut loses whatever was in memory. How can data survive failure, and be found fast among millions of records? That is stage 7.',
  },
]

export const deeperNetworks = [
  {
    id: 'fcu-8-7-hamming', stage: 'Stage 8 · Networks', num: '8.7', minutes: 40,
    title: 'Going deeper: a frame that repairs itself',
    makes: 'Seven bits that carry four, three parity checks that name the damaged bit, and a decoder that flips it back',
    walk: [
      {"say": "A checksum says a frame was damaged, and the frame is sent again. Where resending is slow or impossible, on a disk, a spacecraft or a memory chip, it is better to **repair** it. That needs to know **which** bit flipped. A **parity bit** makes the number of 1s in a group even.", "ask": {"kind": "choice", "prompt": "One bit in a group flips. What happens to the group's count of 1s?", "options": ["It becomes odd, so the check fails", "It stays even"], "answer": "It becomes odd, so the check fails", "hint": "A flip adds or removes one 1.", "why": "One more or one fewer 1 makes an even count odd. But one check only says \"something in this group\"."}},
      {"say": "Number the bits 1 to 7. Put bit k in group 1 if k's binary has a 1 in the ones place, group 2 for the twos place, group 4 for the fours place. So group 1 is 1, 3, 5, 7; group 2 is 2, 3, 6, 7; group 4 is 4, 5, 6, 7.", "ask": {"kind": "number", "prompt": "Groups 2 and 4 fail and group 1 passes. Which bit flipped?", "answer": 6, "hint": "Add the failing groups' numbers.", "why": "2 + 4 = 6: bit 6 is in groups 2 and 4 but not 1. The failing checks spell the position in binary."}},
      {"say": "Positions 1, 2 and 4 hold the check bits; 3, 5, 6 and 7 carry data. Seven bits carry four, and any single flip is repaired. Richard Hamming invented this in 1950. Below you encode, find the flipped bit and repair it."},
    ],
    board: [
      `A checksum says a frame was damaged; the frame is thrown away and sent again. Where resending is slow or impossible (a disk, a spacecraft, memory chips), it would be better to **repair** it. That needs to know **which** bit flipped.

A **parity bit** makes the number of 1s in a group even. If one bit in the group flips, the count turns odd and the check fails. One check says "something in this group". Three overlapping groups can say exactly which bit: give each bit a position 1 to 7, and put bit k in group 1 if k's binary has a 1 in the ones place, group 2 for the twos place, group 4 for the fours place.`,
      `Then a flipped bit at position k fails exactly the groups whose numbers add up to k. Read the failing checks as a binary number and you get the position. Zero failing checks: no damage. Positions 1, 2 and 4 are the check bits themselves (each is in only its own group); 3, 5, 6 and 7 carry the data. Seven bits carry four, and any single flip is repaired.

Richard Hamming invented this in 1950, tired of a relay computer stopping on every error at weekends. The bits it adds cost something: 3 for every 4. That is the price of repair, and the reason a code is designed for the damage a wire really does.`,
    ],
    play: { widget: 'hamming', say: 'Four data bits become seven. Click any bit to flip it on the wire. The three circles are the three parity groups: the ones that fail point at one bit.' },
    predict: { q: 'Bit 6 flips. Which checks fail?', a: '6 is 110 in binary: the twos and fours places. Checks 2 and 4 fail, check 1 passes. 2 + 4 = 6.' },
    pieces: [
      {
        note: '`^` is XOR on bits: the parity of several bits is all of them XORed, 1 when the number of 1s is odd. The data goes in positions 3, 5, 6, 7.',
        code: `// hammingEncode(d): 4 data bits into 7. Positions 1, 2 and 4
// are checks: each makes its group's number of 1s even.
function hammingEncode([d1, d2, d3, d4]) {
  const p1 = d1 ^ d2 ^ d4 // group 1: positions 3, 5, 7
  const p2 = d1 ^ d3 ^ d4 // group 2: positions 3, 6, 7
  const p4 = d2 ^ d3 ^ d4 // group 4: positions 5, 6, 7
  return [p1, p2, d1, p4, d2, d3, d4]
}

// syndrome(c): re-check each group, its check bit included. The
// failing groups, added up, are the position of the bad bit.
function syndrome(c) {
  const at = k => c[k - 1] // positions count from 1
  const s1 = at(1) ^ at(3) ^ at(5) ^ at(7)
  const s2 = at(2) ^ at(3) ^ at(6) ^ at(7)
  const s4 = at(4) ^ at(5) ^ at(6) ^ at(7)
  return s1 * 1 + s2 * 2 + s4 * 4
}`,
      },
    ],
    flow: { id: 'syndrome', after: 0, say: 'Step through `syndrome` on a damaged word: each group is re-checked, and the failing ones add up to a position.' },
    turn: {
      know: 'The data bits are at positions 3, 5, 6 and 7, which are indexes 2, 4, 5 and 6 in the list.',
      task: 'Write the decoder that repairs and unpacks.',
      needs: [
        'In **codes.js**, write `hammingDecode(code)`.',
        'Copy the code. If `syndrome` is not 0, flip the bit at that position (index position − 1).',
        'Return the four data bits: `[c[2], c[4], c[5], c[6]]`.',
      ],
      hint: '`const c = [...code], k = syndrome(c); if (k) c[k - 1] ^= 1`.',
      solution: `// hammingDecode(code): repair a single flipped bit (if any),
// then take out the four data bits.
function hammingDecode(code) {
  const c = [...code]
  const k = syndrome(c)
  if (k !== 0) c[k - 1] ^= 1 // flip it back
  return [c[2], c[4], c[5], c[6]]
}`,
    },
    checks: [
      { call: 'hammingEncode([1, 0, 1, 1])', expect: [0, 1, 1, 0, 0, 1, 1], message: 'Check bits 0, 1 and 0 make each group even.' },
      { call: 'syndrome([0, 1, 1, 0, 0, 0, 1])', expect: 6, message: 'With bit 6 flipped, groups 2 and 4 fail: 6.' },
      { call: 'syndrome(hammingEncode([0, 1, 1, 0]))', expect: 0, message: 'An undamaged word passes every check.' },
      { call: 'Array.from({ length: 16 }, (_, n) => [8, 4, 2, 1].map(b => n & b ? 1 : 0)).every(d => [0, 1, 2, 3, 4, 5, 6].every(i => { const c = hammingEncode(d); c[i] ^= 1; return hammingDecode(c).join() === d.join() }))', expect: true, message: 'Every single flip of every 4-bit word is repaired.' },
    ],
    tryIt: ['hammingEncode([0, 0, 0, 1])', 'hammingDecode([1, 1, 0, 1, 0, 0, 1])'],
    quiz: [
      { q: 'Why do the three checks name the damaged bit?', options: ['Bit k is in exactly the groups that make up k in binary, so those are the ones that fail', 'Each check guards one bit', 'They count the 1s', 'They don\'t; they only detect'], answer: 0, why: 'The failing groups, read as binary digits, spell the position.' },
      { q: 'Two bits flip. What does this code do?', options: ['It "repairs" the wrong bit: it was built for one flip', 'Repairs both', 'Always detects it', 'Nothing changes'], answer: 0, why: 'Two flips give the syndrome of some third position. An extra overall parity bit (SECDED) can at least detect two.' },
      { q: 'What does repair cost here?', options: ['3 extra bits for every 4 data bits', 'Nothing', 'A resend', 'One bit'], answer: 0, why: 'Seven bits on the wire carry four. Longer Hamming codes cost less per bit: 4 checks guard 11 data bits.' },
    ],
    limit: 'Two machines can now talk reliably, even over a wire that damages and loses messages. A service people rely on runs on many machines at once, and some are always failing. How do they act as one? That is stage 9.',
  },
]

export const deeperGeometry = [
  {
    id: 'fcu-10-7-float', stage: 'Stage 10 · Geometry and physics', num: '10.7', minutes: 40,
    title: 'Going deeper: numbers with a moving point',
    makes: 'A number kept to a fixed count of binary digits, the gap to the next number it can hold, and why 0.1 + 0.2 isn\'t 0.3',
    walk: [
      {"say": "Positions and speeds need fractions. JavaScript's numbers are **floating point**: a sign, a fixed count of binary significant digits, and a power of two saying where the point goes: scientific notation in base 2. 6.5 is 1.101 × 2² in binary.", "ask": {"kind": "number", "prompt": "With 4 significant binary digits, the numbers near 1 are 1, 1.125, 1.25, … What is the gap between them?", "answer": 0.125, "hint": "The last of 4 digits after 1. is worth 1/8.", "why": "1/8 = 0.125."}},
      {"say": "The digits are fixed; only the point moves.", "ask": {"kind": "number", "prompt": "With the same 4 digits, what is the gap between numbers near 8?", "answer": 1, "hint": "8 is 1.000 × 2³: the last digit is worth 2³ ÷ 8.", "why": "1: eight times the gap near 1. The gap grows with the size of the number."}},
      {"say": "0.1 has no exact binary form: it is 0.000110011… for ever, like 1/3 in decimal. It is rounded, and so is 0.2, and their sum rounds once more.", "ask": {"kind": "choice", "prompt": "In JavaScript, is `0.1 + 0.2 === 0.3`?", "options": ["No", "Yes"], "answer": "No", "hint": "Three roundings rarely land exactly where one does.", "why": "The sum lands one step above the rounded 0.3. So compare with a tolerance, and remember that a huge number has huge gaps: adding a tiny step to it can change nothing."}},
      {"say": "Now you've worked it out by hand. Below you round to a number of digits and measure gaps."},
    ],
    board: [
      `Positions, speeds and angles need fractions, and huge and tiny values. Your 12-bit machine had whole numbers only. JavaScript's numbers are **floating point**: a number is stored as a sign, a fixed count of binary **significant digits**, and a power of two saying where the point goes. It's scientific notation in base 2: 6.5 is 1.101 × 2² in binary.

The digits are fixed (53 of them in a JavaScript number); only the point moves. So between 1 and 2 the numbers it can hold are packed tightly, between 1024 and 2048 they're 1024 times further apart, and the **gap** to the next number grows with the size.`,
      `0.1 has no exact binary form: it is 0.000110011001100... forever, like 1/3 in decimal. Stored, it's rounded to 53 digits, and so is 0.2, and their sum rounds once more, landing one step above the rounded 0.3. So \`0.1 + 0.2 === 0.3\` is false in nearly every language.

Two habits follow. Compare with a tolerance, not \`===\`. And mind the gap: a physics scene far from the origin loses fine detail, because a big coordinate has big gaps, and adding a tiny step to a huge number can change nothing at all.`,
    ],
    play: { widget: 'float', say: 'A number line showing every number a float of a few digits can hold. Change the digits and the value: see the gaps grow, and 0.1 land beside a number it can hold.' },
    predict: { q: 'Keep 4 significant binary digits. 1 is 1.000, and the next number up is 1.001. How big is that gap? And just above 8 (1.000 × 2³)?', a: '1.001 − 1.000 in binary is 1/8 = 0.125. At 8 everything is scaled by 2³ = 8, so the gap is 1.' },
    pieces: [
      {
        note: '`Math.floor(Math.log2(|x|))` is the power of two at or below x: where the point goes. Scaling by 2^(bits − 1 − exp) moves the digits to keep in front of the point, so `Math.round` drops the rest.',
        code: `// roundTo(x, bits): x kept to bits significant binary digits,
// as a float stores it: scale the digits to keep in front of the
// point, round off the rest, and scale back.
function roundTo(x, bits) {
  if (x === 0) return 0
  const exp = Math.floor(Math.log2(Math.abs(x)))
  const scale = 2 ** (bits - 1 - exp)
  return Math.round(x * scale) / scale
}

// floatParts(x, bits): sign, power of two, and digits: x is
// (sign) 1.digits × 2^exp, rounded to bits digits.
function floatParts(x, bits) {
  const r = roundTo(x, bits)
  const exp = Math.floor(Math.log2(Math.abs(r)))
  const whole = Math.abs(r) * 2 ** (bits - 1 - exp)
  const bin = whole.toString(2) // e.g. '1101'
  const digits = bin[0] + '.' + bin.slice(1)
  return { sign: r < 0 ? -1 : 1, exp, digits }
}`,
      },
    ],
    flow: { id: 'roundTo', after: 0, say: 'Step through `roundTo(0.1, 4)`: find the power, scale, round, scale back.' },
    turn: {
      know: 'With b digits and the point at 2^exp, the last digit is worth 2^(exp − (b − 1)). That is the gap to the next number up.',
      task: 'Write the gap between a number and the next one a float can hold.',
      needs: [
        'In **codes.js**, write `floatGap(x, bits)`.',
        'Find `exp` as `roundTo` does, and return `2 ** (exp - (bits - 1))`.',
      ],
      hint: '`const exp = Math.floor(Math.log2(Math.abs(x)))`.',
      solution: `// floatGap(x, bits): how far it is from x to the next number
// with bits significant digits: the worth of the last digit.
function floatGap(x, bits) {
  const exp = Math.floor(Math.log2(Math.abs(x)))
  return 2 ** (exp - (bits - 1))
}`,
    },
    checks: [
      { call: '[roundTo(0.1, 4), roundTo(6.5, 4), roundTo(6.5, 2)]', expect: [0.1015625, 6.5, 6], message: '0.1 can\'t be held in 4 digits; 6.5 (1.101 × 2²) can, but not in 2.' },
      { call: 'floatParts(6.5, 4)', expect: { sign: 1, exp: 2, digits: '1.101' }, message: '6.5 is 1.101 × 2².' },
      { call: '[floatGap(1, 4), floatGap(8, 4), floatGap(1024, 8)]', expect: [0.125, 1, 8], message: 'The gap grows with the size of the number.' },
      { call: 'roundTo(roundTo(1024, 8) + 1, 8)', expect: 1024, message: 'Adding 1 to 1024 changes nothing when the gap there is 8.' },
      { call: '[floatGap(1, 53), floatGap(2 ** 52, 53)]', expect: [2 ** -52, 1], message: 'A JavaScript number: gaps of 2⁻⁵² near 1, and 1 near 2⁵², where fractions are gone.' },
    ],
    tryIt: ['roundTo(0.1, 53) === 0.1', 'floatParts(0.1, 8)', '0.1 + 0.2'],
    quiz: [
      { q: 'Why is 0.1 + 0.2 not exactly 0.3 in JavaScript?', options: ['0.1, 0.2 and 0.3 have no exact binary form, so each is rounded, and the roundings don\'t cancel', 'JavaScript has a bug', 'Addition is slow', 'Floats have no fractions'], answer: 0, why: '0.1 in binary repeats forever, like 1/3 in decimal. Stored numbers are the nearest of the ones a float can hold.' },
      { q: 'Why do gaps between floats grow with size?', options: ['The count of digits is fixed; only the point moves, so the last digit is worth more', 'Big numbers use fewer bits', 'It\'s a rounding error', 'They don\'t'], answer: 0, why: 'At 2^exp the last of b digits is worth 2^(exp − b + 1).' },
      { q: 'How should two computed floats be compared?', options: ['Check the difference is smaller than a small tolerance', 'With ===', 'Convert to text', 'Round both to integers'], answer: 0, why: 'Two ways of computing the same value can round differently by a gap or two.' },
    ],
    limit: 'Numbers are only half of a picture. A screen is a grid of dots, each one a number in memory. How does a line, or a graph of a function, become dots?',
  },
  {
    id: 'fcu-10-8-pixels', stage: 'Stage 10 · Geometry and physics', num: '10.8', minutes: 40,
    title: 'Going deeper: from numbers to pixels',
    makes: 'A framebuffer, a line drawn pixel by pixel, and a graph of any function on the screen',
    walk: [
      {"say": "A screen is a grid of **pixels**, each a number in memory saying how bright it is. The display reads that memory row after row, many times a second: the **framebuffer**. Pixel (x, y) is at position y × width + x, with row 0 at the top.", "ask": {"kind": "number", "prompt": "On a screen 4 pixels wide, at what position is pixel (1, 1)?", "answer": 5, "hint": "1 × 4 + 1.", "why": "Row 1 starts at 4, plus 1: position 5. Everything on a screen, text included, is made of writes like this."}},
      {"say": "A line between two points passes between pixel centres, so it must be approximated. Step along the **longer** direction one pixel at a time, rounding the other coordinate to the nearest pixel.", "ask": {"kind": "choice", "prompt": "Why step along the longer direction?", "options": ["So there are no gaps: every column (or row) gets exactly one pixel", "It's faster", "To make the line thicker"], "answer": "So there are no gaps: every column (or row) gets exactly one pixel", "hint": "Imagine a steep line stepped one column at a time.", "why": "Stepping along the short direction would jump several pixels at a time and leave holes."}},
      {"say": "A graph of y = f(x) is the same idea: for each column work out its x, compute f(x), turn that into a row, and join each point to the last with a line. That is a graphing calculator, from relays to pixels. Below you write the framebuffer, lines and plotGraph."},
    ],
    board: [
      `A screen is a grid of **pixels**. Each one is a number in memory saying how bright it is. The display reads that memory row after row, left to right, many times a second, and lights each dot to match. That memory is the **framebuffer**. Pixel (x, y) is at position y × width + x, the same way the grid of 5.7 was stored, with row 0 at the top.

To draw, a program only writes numbers into the framebuffer. Everything you see on a screen, text included, is made of such writes.`,
      `A line from (x0, y0) to (x1, y1) passes between pixel centres, so it must be approximated. Step along the longer direction one pixel at a time; at each step the other coordinate has moved by a fraction, which you round to the nearest pixel. Steps along the longer direction mean no gaps: every column (or row) gets exactly one pixel.

A graph of y = f(x) is the same idea. For each column, work out which x it stands for, compute f(x), turn that y into a row, and join each point to the last with a line. That's a graphing calculator, from relays to pixels.`,
    ],
    play: { widget: 'pixels', say: 'Drag the ends of a line and step through it pixel by pixel. Then pick a function and watch the graph drawn column by column.' },
    predict: { q: 'A line from (0, 0) to (6, 2). Along which direction does it step, how many pixels does it light, and which row is pixel x = 3 in?', a: 'x changes by 6, y by 2: step along x, 7 pixels (0 to 6). At x = 3, y has moved 3/6 of 2 = 1: row 1.' },
    pieces: [
      {
        note: 'A screen is its size plus one list of pixels, row after row. `plotPixel` ignores points off the screen, so a graph can run off the edge safely.',
        code: `// makeScreen(w, h): a framebuffer: one number per pixel, row
// after row, as the display reads it, left to right.
function makeScreen(w, h) {
  return { w, h, pixels: new Array(w * h).fill(0) }
}

// plotPixel(screen, x, y): light pixel (x, y). Row 0 is the top;
// row y starts at position y × w.
function plotPixel(screen, x, y) {
  if (x < 0 || y < 0 || x >= screen.w || y >= screen.h) return
  screen.pixels[y * screen.w + x] = 1
}

// screenRows(screen): the screen as text, # for a lit pixel.
function screenRows(screen) {
  const rows = []
  for (let y = 0; y < screen.h; y++) {
    const row = screen.pixels.slice(y * screen.w, (y + 1) * screen.w)
    rows.push(row.map(p => p ? '#' : '.').join(''))
  }
  return rows
}`,
      },
      {
        note: '`n` is the number of steps along the longer direction. At step i the line is the fraction i / n of the way, in both directions at once.',
        code: `// drawLine(screen, x0, y0, x1, y1): one pixel per step along the
// longer direction; the other coordinate is rounded.
function drawLine(screen, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= n; i++) {
    const t = n === 0 ? 0 : i / n
    const x = Math.round(x0 + (x1 - x0) * t)
    const y = Math.round(y0 + (y1 - y0) * t)
    plotPixel(screen, x, y)
  }
}`,
      },
    ],
    flow: { id: 'drawLine', after: 1, say: 'Step through `drawLine` from (0, 0) to (6, 2): one step per column, the row rounded.' },
    turn: {
      know: 'Column c of a screen w wide stands for x = xMin + c × (xMax − xMin) / (w − 1). A value y is row (yMax − y) × (h − 1) / (yMax − yMin), rounded, so bigger y is higher up.',
      task: 'Draw the graph of a function.',
      needs: [
        'In **codes.js**, write `plotGraph(screen, f, xMin, xMax, yMin, yMax)`.',
        'For each column c, work out x, then y = f(x), then the row as above.',
        'From the second column on, `drawLine` from the previous column\'s point to this one, so steep parts have no gaps.',
      ],
      hint: 'Keep `prev`, the last [column, row]; `if (prev) drawLine(screen, prev[0], prev[1], c, row)`.',
      solution: `// plotGraph(screen, f, xMin, xMax, yMin, yMax): y = f(x), one
// point per column, each joined to the last by a line.
function plotGraph(screen, f, xMin, xMax, yMin, yMax) {
  const { w, h } = screen
  let prev = null
  for (let c = 0; c < w; c++) {
    const x = xMin + c * (xMax - xMin) / (w - 1)
    const row = Math.round((yMax - f(x)) * (h - 1) / (yMax - yMin))
    if (prev) drawLine(screen, prev[0], prev[1], c, row)
    else plotPixel(screen, c, row)
    prev = [c, row]
  }
}`,
    },
    checks: [
      { call: '(() => { const s = makeScreen(4, 2); plotPixel(s, 1, 1); plotPixel(s, 9, 0); return s.pixels })()', expect: [0, 0, 0, 0, 0, 1, 0, 0], message: 'Pixel (1, 1) is at position 1 × 4 + 1 = 5; off-screen points are ignored.' },
      { call: '(() => { const s = makeScreen(7, 3); drawLine(s, 0, 0, 6, 2); return screenRows(s) })()', expect: ['##.....', '..###..', '.....##'], message: 'A shallow line: one pixel per column, the row rounded.' },
      { call: '(() => { const s = makeScreen(3, 5); drawLine(s, 0, 0, 2, 4); return screenRows(s) })()', expect: ['#..', '.#.', '.#.', '..#', '..#'], message: 'A steep line steps along y, so it has no gaps.' },
      { call: '(() => { const s = makeScreen(5, 5); plotGraph(s, x => x * x, -2, 2, 0, 4); return screenRows(s) })()', expect: ['#...#', '#...#', '.#.#.', '.#.#.', '..#..'], message: 'y = x² from −2 to 2: a valley, its steep sides joined up.' },
    ],
    tryIt: ['(() => { const s = makeScreen(9, 5); plotGraph(s, Math.sin, 0, 6.28, -1, 1); return screenRows(s) })()'],
    quiz: [
      { q: 'Where in the framebuffer is pixel (x, y) on a screen w wide?', options: ['y × w + x', 'x × w + y', 'x + y', 'x × y'], answer: 0, why: 'Rows are stored one after another, each w long; row y starts after y whole rows.' },
      { q: 'Why does drawLine step along the longer direction?', options: ['So every step moves at most one pixel the other way, leaving no gaps', 'It is faster', 'To round less', 'It doesn\'t matter'], answer: 0, why: 'Stepping along x on a steep line would jump several rows per column and leave holes.' },
      { q: 'Why does plotGraph join each point to the last with a line?', options: ['Where the curve is steep, neighbouring columns are many rows apart', 'To make it thicker', 'For colour', 'To handle negative x'], answer: 0, why: 'Without the joins, a steep curve would be a few scattered dots.' },
    ],
    limit: 'One processor does one thing at a time. A scene of a million particles needs many processors at once, and they must not trip over each other.',
  },
]
