// Stage 2: Memory and a processor. How can a machine remember, and follow instructions? It opens with
// the learner's own circuit simulator: every gate answers one tick late (lesson 1.10's delay), all at
// once, so a gate whose output is wired back into its input can be run, stepped and watched. Memory
// falls out of that feedback: a gate that holds itself on, a latch, a latch with an enable, and the
// edge-triggered flip-flop that registers are made of. (Lessons 2.5 onwards build the processor.)

const STAGE = 'Stage 2 · Memory'

export const stage2 = [
  {
    id: 'fcu-2-1-feedback', stage: STAGE, num: '2.1', minutes: 40,
    title: 'A gate that feeds itself',
    makes: 'A circuit simulator that runs any set of gates tick by tick, and a gate that holds itself on',
    walk: [
      {"say": "Every circuit in stage 1 flows one way and forgets: take the inputs away and the output goes. Now try something new. Wire an OR gate's output back into one of its own inputs. Its other input is a wire called **set**.", "ask": {"kind": "choice", "prompt": "Set goes live for a moment, so the output goes live. Then set goes dead again. What is the output now?", "options": ["Still live: it feeds itself a live input", "Dead, because set is dead"], "answer": "Still live: it feeds itself a live input", "hint": "OR is live if either input is. What is on the input wired back from the output?", "why": "The output's own live value is on one input, so OR stays live. The circuit **remembers** that set was pressed."}},
      {"say": "That's the first circuit with a memory. But look at what it can't do.", "ask": {"kind": "choice", "prompt": "Once that output is live, can anything make it dead again?", "options": ["Yes, making set dead", "No, nothing can"], "answer": "No, nothing can", "hint": "With set dead, what keeps the OR live?", "why": "Its own output keeps it live for ever. A memory you can't change is not much use. The next lesson fixes that."}},
      {"say": "How do you work out a circuit whose output depends on itself? You can't evaluate it once. Lesson 1.10 gives the answer: a gate's output **now** is its answer to the inputs it saw **a moment ago**. So run the circuit in **ticks**: at each tick, every gate reads the wires as they were and puts out its answer, which appears at the next tick.", "ask": {"kind": "choice", "prompt": "Two NOT gates in a ring: x is NOT y and y is NOT x. Both start live. After one tick, with every gate reading the old values, what are they?", "options": ["Both dead", "x dead, y live", "x live, y dead"], "answer": "Both dead", "hint": "Each NOT reads the other's old value, which is live.", "why": "Each one sees the other live, so each puts out dead: both dead. Next tick both live again: the ring flickers."}},
      {"say": "Suppose instead a program updated x first, and y then read the **new** x.", "ask": {"kind": "choice", "prompt": "What would y become?", "options": ["Live", "Dead"], "answer": "Live", "hint": "x becomes dead first. Then y = NOT x.", "why": "x becomes dead, then y reads it and becomes live. A different answer, just from the order the code visited the gates. Real relays don't take turns, so every gate must read the old values at the same time."}},
      {"say": "A **wave** lists a wire's values tick by tick. A NOT gate's output starts live, and its input is the wave [0, 1, 1] over three ticks.", "ask": {"kind": "choice", "prompt": "What is the output's wave?", "options": ["[1, 1, 0]", "[1, 0, 0]", "[0, 1, 1]"], "answer": "[1, 1, 0]", "hint": "The output answers one tick late, and starts live.", "why": "Tick 0 shows the starting value, 1. Tick 1 answers tick 0's input (0): 1. Tick 2 answers tick 1's input (1): 0."}},
      {"say": "Below you describe a circuit as data, write a step that moves every gate forward one tick at once, and run it for as many ticks as you like: a **simulator**, the kind chip designers use."},
    ],
    board: [
      `Every circuit in stage 1 flowed one way: inputs in at the left, an answer out at the right. Now wire an OR gate's **output back into one of its own inputs**. The other input is a wire called *set*.

To see what that does you can't just evaluate it once: the output depends on itself. But lesson 1.10 gave the answer. A gate takes time. Its output **now** is its answer to the inputs it saw **a moment ago**. So run the circuit in **ticks**: at each tick, every gate looks at the wires as they are and puts out its answer, which appears on its output wire at the **next** tick.`,
      `All the gates do this **at the same time**, each one reading the old values. That's the important part: a gate mustn't see an answer another gate is putting out during the same tick, or the result would depend on which gate the code happened to visit first. Real relays don't take turns.

Describe a circuit as data: for each output wire, which gate drives it and which wires go into that gate. Then one function moves the whole circuit forward one tick, and another runs it for as many ticks as you like. That's a **simulator**, the same kind chip designers use.`,
    ],
    play: { widget: 'feedback', say: 'Press set for a moment and watch the output, tick by tick: it turns on, and stays on after set is released. Then try the AND version. Step through any run to see each tick\'s values.' },
    predict: { q: 'The OR\'s output q starts dead and set is dead. At tick 2, set is live for one tick only. What is q at ticks 2, 3, 4 and 10?', a: 'Tick 2: still dead (the OR answers one tick late). Tick 3: live, its answer to set being live. Tick 4: live again: set is dead now, but q itself is live, and q is one of the OR\'s inputs. It stays live at tick 10 and forever. The circuit **remembers** that set was pressed.' },
    pieces: [
      {
        note: 'The gates a circuit can use, by name, made from the gates you built in stage 1. A circuit is an object: each key is a wire driven by a gate, `{ gate: \'OR\', ins: [\'set\', \'q\'] }`.',
        code: `// The gates a circuit may use, by name: the ones built in
// lessons 1.3 and 1.4. A circuit is an object whose keys are
// wires, each driven by one gate from some input wires:
//   { q: { gate: 'OR', ins: ['set', 'q'] } }
const GATES = {
  NOT: a => NOT(a),
  AND: (a, b) => AND(a, b),
  OR: (a, b) => OR(a, b),
  NAND: (a, b) => NAND(a, b),
}`,
      },
      {
        note: '`{ ...values }` makes a new object with the same keys and values. `Object.entries(obj)` lists `[key, value]` pairs. The new values are written into `next`, and every gate reads from `values`: that\'s what makes all gates move at once.',
        code: `// step(circuit, values): the whole circuit, one tick later.
// values holds every wire's value now, inputs included.
// Every gate reads the wires as they are NOW (values) and
// its answer appears on its output wire at the NEXT tick
// (next). Reading only old values means all the gates move
// at once, as real relays do: none sees another's new
// answer in the same tick.
function step(circuit, values) {
  const next = { ...values } // input wires keep their values
  for (const [wire, part] of Object.entries(circuit)) {
    const ins = part.ins.map(name => values[name])
    next[wire] = GATES[part.gate](...ins)
  }
  return next
}`,
      },
      {
        note: 'Input wires are set from outside at each tick, from a wave (lesson 1.10). `Object.keys(obj)` lists the keys.',
        code: `// run(circuit, start, inputs, ticks): every wire's value at
// every tick. start: the values at tick 0. inputs: a wave for
// each input wire, { set: [false, true, false] }, applied
// at the start of each tick before it is recorded.
function run(circuit, start, inputs, ticks) {
  let values = { ...start }
  const history = []
  for (let t = 0; t < ticks; t = t + 1) {
    for (const name of Object.keys(inputs)) {
      values[name] = inputs[name][t]
    }
    history.push(values)
    values = step(circuit, values)
  }
  return history
}

// waveOf(history, wire): one wire's value at every tick.
function waveOf(history, wire) {
  return history.map(values => values[wire])
}`,
      },
    ],
    flow: { id: 'step', after: 1, say: 'Step through `step(HOLD, values)` for one tick: every gate reads the old values, and the answers all land in `next` together.' },
    turn: {
      know: 'The circuit with an OR fed by `set` and by its own output is `{ q: { gate: \'OR\', ins: [\'set\', \'q\'] } }`. `Array.from({ length: 8 }, (_, t) => t === 2)` is a wave that is live only at tick 2.',
      task: 'Build the circuit that holds itself on, press set for one tick, and return what q does.',
      needs: [
        'In **codes.js**, write `const HOLD` for the circuit above, then `heldOn(pulseAt)`.',
        '`heldOn` runs HOLD for 8 ticks from `{ set: false, q: false }`, with set live only at tick `pulseAt`.',
        'Return the wave of `q`.',
      ],
      hint: '`const set = Array.from({ length: 8 }, (_, t) => t === pulseAt)`, then `return waveOf(run(HOLD, { set: false, q: false }, { set }, 8), \'q\')`.',
      solution: `// HOLD: an OR gate whose output is fed back into its input.
const HOLD = { q: { gate: 'OR', ins: ['set', 'q'] } }

// heldOn(pulseAt): press set for one tick; q from then on.
function heldOn(pulseAt) {
  const set = Array.from({ length: 8 }, (_, t) => t === pulseAt)
  const history = run(HOLD, { set: false, q: false }, { set }, 8)
  return waveOf(history, 'q')
}`,
    },
    checks: [
      { call: 'GATES.NAND(true, true)', expect: false, message: 'GATES.NAND is your NAND.' },
      { call: 'step({ q: { gate: "OR", ins: ["set", "q"] } }, { set: true, q: false })', expect: { set: true, q: true }, message: 'One tick after set is live, the OR\'s output is live.' },
      { call: 'step({ x: { gate: "NOT", ins: ["y"] }, y: { gate: "NOT", ins: ["x"] } }, { x: true, y: true })', expect: { x: false, y: false }, message: 'Both gates read the old values: both see true and both answer false. If y had seen x\'s new value, y would be true.' },
      { call: 'waveOf(run({ q: { gate: "NOT", ins: ["a"] } }, { a: false, q: true }, { a: [false, true, true] }, 3), "q")', expect: [true, true, false], message: 'q answers a one tick late.' },
      { call: 'heldOn(2)', expect: [false, false, false, true, true, true, true, true], message: 'q turns on the tick after set, and holds itself on.' },
      { call: 'heldOn(5)', expect: [false, false, false, false, false, false, true, true], message: 'Pressed later, remembered from then on.' },
    ],
    tryIt: ['heldOn(0)', 'waveOf(run(HOLD, { set: false, q: true }, { set: [false, false, false] }, 3), "q")', 'step(HOLD, { set: false, q: false })'],
    quiz: [
      { q: 'Why does step read every gate\'s inputs from values and write into next?', options: ['So all gates move at once, each seeing only the old values, as real relays do', 'To save memory', 'Because objects can\'t be changed', 'So the inputs change'], answer: 0, why: 'If a gate could see another gate\'s new answer in the same tick, the result would depend on the order the code visits the gates. Real gates don\'t take turns.' },
      { q: 'After set is released, why does q stay live?', options: ['q is one of the OR\'s own inputs, and it is live, so the OR keeps answering live', 'The battery remembers', 'set is still live inside the gate', 'OR gates are slow to turn off'], answer: 0, why: 'OR(set, q) with q live is live, whatever set is. The output holds itself up.' },
      { q: 'What can this circuit not do?', options: ['Be turned off again: nothing can make q dead once it is live', 'Turn on', 'Run in the simulator', 'Remember'], answer: 0, why: 'Once q is live, OR(anything, live) is live. Memory you can\'t clear is only half of memory.' },
    ],
    limit: 'It remembers, but only one thing, forever: once on, nothing can turn it off. A memory needs a way to **reset**. Can two gates, each feeding the other, be set **and** reset?',
  },

  {
    id: 'fcu-2-2-latch', stage: STAGE, num: '2.2', minutes: 40,
    title: 'Two NANDs that hold each other: the latch',
    makes: 'The set-reset latch, a test for whether a circuit has settled, and the input that breaks it',
    walk: [
      {"say": "The OR loop remembers but can never forget. Try two NAND gates instead. Wire the first one's output, **q**, into the second, and the second one's output, **qBar**, into the first. Each gate's other input is a control wire: **notS** into the first, **notR** into the second.", "ask": {"kind": "choice", "prompt": "A NAND has one input live. What does it do with its other input?", "options": ["Inverts it", "Passes it straight through", "Ignores it and stays live"], "answer": "Inverts it", "hint": "NAND(1, x) is NOT (1 AND x).", "why": "1 AND x is just x, so NAND(1, x) is NOT x."}},
      {"say": "So with both controls live, the two NANDs are two NOTs in a ring: q = NOT qBar and qBar = NOT q.", "ask": {"kind": "number", "prompt": "How many steady states can that ring sit in?", "answer": 2, "hint": "Try q live, then try q dead. Does each one keep itself going?", "why": "q live with qBar dead, or q dead with qBar live. Each keeps itself going, so the ring stays in whichever it is in: a one-bit memory."}},
      {"say": "A NAND with a **dead** input is live whatever its other input says.", "ask": {"kind": "choice", "prompt": "Pull notS dead for a moment. What is q?", "options": ["Live", "Dead"], "answer": "Live", "hint": "q comes from the NAND whose input is notS.", "why": "A dead input forces that NAND live, so q is live, and then qBar = NAND(1, 1) is dead."}},
      {"say": "Now let notS come back to live.", "ask": {"kind": "choice", "prompt": "Does q stay live?", "options": ["Yes", "No"], "answer": "Yes", "hint": "With notS live, q is NOT qBar. What is qBar?", "why": "qBar is dead, so q = NOT qBar stays live. Pulling notS dead **set** the memory, and it stays set."}},
      {"say": "The other control works the same way on the other gate.", "ask": {"kind": "choice", "prompt": "How do you make q dead (**reset** it)?", "options": ["Pull notR dead for a moment", "Pull notS dead again", "Make both controls live"], "answer": "Pull notR dead for a moment", "hint": "Which gate makes qBar?", "why": "A dead notR forces qBar live, which makes q dead, and the ring holds that."}},
      {"say": "One input is forbidden.", "ask": {"kind": "choice", "prompt": "Both controls are pulled dead together, then released together. What happens?", "options": ["Both outputs are live, then the ring races and ends up either way", "q is set", "q is reset"], "answer": "Both outputs are live, then the ring races and ends up either way", "hint": "Two dead controls force both NANDs live. Then what does the ring do when they're released?", "why": "Both outputs are forced live, which a working memory never shows. Released together, both gates flip at once and the ring may flicker before falling into one state, depending on which gate is faster. Circuits avoid that input."}},
      {"say": "You'll need to know when a circuit has stopped changing: step it until a tick changes nothing. That is called **settling**, and some circuits, like the flickering ring, never settle. Below you write a settle function and the latch, and test what it remembers."},
    ],
    board: [
      `Take two NAND gates. Wire the first one's output, **q**, into the second; the second one's output, **qBar**, into the first. Each gate's other input is a control wire: **notS** into the first, **notR** into the second.

With both controls **live**, a NAND with one live input just inverts the other. So the two gates are two NOTs in a ring: q = NOT qBar and qBar = NOT q. That ring has **two** steady states, q live with qBar dead, or the other way round, and it stays in whichever it's in. It's a one-bit memory.`,
      `To change it, pull one control **dead** for a moment. A NAND with a dead input is live whatever its other input says. Pull notS dead and q is forced live, which makes qBar dead, which keeps q live after notS comes back. That **sets** the latch. Pulling notR dead **resets** it. (The controls work when dead, which is why their names start with *not*.)

You need a way to tell when a circuit has stopped changing: step it until a tick changes nothing. That's called **settling**. Some circuits never settle.`,
    ],
    play: { widget: 'srlatch', say: 'Pull notS or notR low (dead) and let go, and watch the two NANDs hold each other. Then pull both low together and release them at the same moment: watch what the latch does. Step tick by tick.' },
    predict: { q: 'Both controls are pulled dead, then released at the same tick. What do q and qBar do?', a: 'While both are dead, both NANDs are forced live: q and qBar are both 1. Released together, each NAND sees two live inputs and answers dead; then each sees a dead input and answers live; and so on. With perfectly equal delays they flip together for ever and never settle. Real latches eventually fall one way or the other, unpredictably. Either way, it\'s an input a latch must never be given.' },
    pieces: [
      {
        note: 'The latch as data. Each NAND\'s output is the other one\'s input: the cross-coupling.',
        code: `// SR_LATCH: two NANDs, each fed by the other's output. With
// both controls live, each NAND just inverts the other: two
// steady states, which is one bit of memory. Pulling notS
// dead forces q live (set); pulling notR dead forces qBar
// live, so q dead (reset).
const SR_LATCH = {
  q: { gate: 'NAND', ins: ['notS', 'qBar'] },
  qBar: { gate: 'NAND', ins: ['notR', 'q'] },
}`,
      },
      {
        note: 'Settling: step until a tick changes nothing, and report how many ticks that took. A ring that keeps flipping never settles, so give up after `limit` ticks and return `null`.',
        code: `// sameValues(a, b): does every wire in a have the same value
// in b?
function sameValues(a, b) {
  for (const wire of Object.keys(a)) {
    if (a[wire] !== b[wire]) return false
  }
  return true
}

// settle(circuit, values, limit): step until a tick changes
// nothing. Returns { values, ticks }, or null if it is still
// changing after limit ticks: it may never settle.
function settle(circuit, values, limit) {
  let now = values
  for (let t = 0; t < limit; t = t + 1) {
    const next = step(circuit, now)
    if (sameValues(now, next)) return { values: now, ticks: t }
    now = next
  }
  return null
}`,
      },
    ],
    flow: { id: 'settle', after: 1, say: 'Step through `settle` as the latch is set: each round steps the circuit and compares, until a tick changes nothing.' },
    turn: {
      know: '`{ ...from, notS, notR }` copies `from` and then sets `notS` and `notR` to the values of the variables with those names. Reading a property of `null` throws an error, so check for `null` before using a result.',
      task: 'Write the function that tells you what the latch holds after its controls are set.',
      needs: [
        'In **codes.js**, write `latchAfter(notS, notR, from)`. `from` is the latch\'s state before, such as `{ q: false, qBar: true }`.',
        'Settle SR_LATCH from `from` with the controls set to `notS` and `notR`, with a limit of 10 ticks.',
        'Return the settled value of `q`, or `null` if it never settled.',
      ],
      hint: '`const done = settle(SR_LATCH, { ...from, notS, notR }, 10)`. If `done` is `null`, return `null`; otherwise `return done.values.q`.',
      solution: `// latchAfter(notS, notR, from): set the controls, let the
// latch settle, and read q (null if it never settles).
function latchAfter(notS, notR, from) {
  const done = settle(SR_LATCH, { ...from, notS, notR }, 10)
  if (done === null) return null
  return done.values.q
}`,
    },
    checks: [
      { call: 'sameValues({ a: true, b: false }, { a: true, b: false })', expect: true, message: 'Every wire matches.' },
      { call: 'sameValues({ a: true }, { a: false })', expect: false, message: 'One wire differs.' },
      { call: 'settle(SR_LATCH, { notS: false, notR: true, q: false, qBar: true }, 10)', expect: { values: { notS: false, notR: true, q: true, qBar: false }, ticks: 2 }, message: 'Setting: q goes live after one tick, qBar dead after two, then nothing changes.' },
      { call: 'settle(SR_LATCH, { notS: true, notR: true, q: true, qBar: true }, 10)', expect: null, message: 'Both outputs live with both controls live: the two NANDs flip together for ever.' },
      { call: 'latchAfter(false, true, { q: false, qBar: true })', expect: true, message: 'Pulling notS dead sets the latch.' },
      { call: 'latchAfter(true, true, { q: true, qBar: false })', expect: true, message: 'Both controls live: it holds what it had.' },
      { call: 'latchAfter(true, false, { q: true, qBar: false })', expect: false, message: 'Pulling notR dead resets it.' },
      { call: 'latchAfter(true, true, { q: true, qBar: true })', expect: null, message: 'Released from the forbidden state, it never settles.' },
    ],
    tryIt: ['latchAfter(false, true, { q: false, qBar: true })', 'settle(SR_LATCH, { notS: true, notR: false, q: true, qBar: false }, 10)', 'waveOf(run(SR_LATCH, { notS: true, notR: true, q: true, qBar: true }, {}, 6), "q")'],
    quiz: [
      { q: 'With both controls live, why does the latch keep whatever it has?', options: ['Each NAND then just inverts the other, so q = NOT qBar and qBar = NOT q hold each other up', 'The controls store the value', 'NAND gates remember', 'Current keeps flowing round'], answer: 0, why: 'NAND(1, x) is NOT x. Two NOTs in a ring agree with each other in two ways, and stay in whichever they are in.' },
      { q: 'Why does settle compare a tick with the one before?', options: ['If a tick changes nothing, every later tick will change nothing too', 'To count the gates', 'Because the limit is 10', 'To find the inputs'], answer: 0, why: 'step depends only on the values. The same values give the same next values, so once a tick changes nothing the circuit is at rest for good.' },
      { q: 'Why must notS and notR never be released from dead at the same moment?', options: ['Both outputs are live, and the two NANDs then flip together; which way it ends is not decided', 'It burns out the relays', 'It resets the latch', 'It sets the latch'], answer: 0, why: 'Nothing in the circuit breaks the tie. In the simulator they flip for ever; real latches fall one way, unpredictably.' },
    ],
    limit: 'The latch changes the instant a control is pulled. In a big circuit, the controls come from other gates, which glitch (lesson 1.10) before they settle. How can a latch be told to **ignore** its inputs until they have settled, and only then take a value?',
  },

  {
    id: 'fcu-2-3-clock', stage: STAGE, num: '2.3', minutes: 40,
    title: 'Wait, then capture: the clock and the D latch',
    makes: 'A clock wave and a latch that copies its data input only while it is enabled',
    walk: [
      {"say": "The latch remembers whatever its controls tell it. But its controls come from other circuits, and lesson 1.10 showed that circuits glitch while their signals are on the way.", "ask": {"kind": "choice", "prompt": "What could a glitch on notS do to a latch?", "options": ["Set it by mistake, and the latch remembers the mistake", "Nothing: latches ignore glitches"], "answer": "Set it by mistake, and the latch remembers the mistake", "hint": "A latch keeps whatever happened, however briefly.", "why": "Even a brief dead pulse sets it, and remembering is the latch's whole job, so the mistake stays."}},
      {"say": "So give the latch an **enable** wire, **en**. While en is dead, the latch ignores everything. While en is live, it copies one **data** wire, **d**. Two NANDs in front of the latch do it: notS = NAND(d, en) and notR = NAND(NOT d, en).", "ask": {"kind": "choice", "prompt": "en is dead. What are notS and notR?", "options": ["Both live, so the latch holds", "Both dead", "notS dead, notR live"], "answer": "Both live, so the latch holds", "hint": "A NAND with a dead input is live.", "why": "Both NANDs see a dead en, so both are live, and a latch with both controls live holds what it has."}},
      {"say": "Now the clock half where the latch listens: en is live, so the two NANDs pass d through to the controls.", "ask": {"kind": "choice", "prompt": "en is live and d is live. Which control goes dead?", "options": ["notS, which sets q live", "notR, which resets q", "Neither"], "answer": "notS, which sets q live", "hint": "notS = NAND(d, en) with both inputs live.", "why": "NAND(1, 1) is dead, so notS is dead and q is set live: q copies d."}},
      {"say": "Look at the two control gates together.", "ask": {"kind": "choice", "prompt": "Can notS and notR ever both be dead (the forbidden input)?", "options": ["No, because d and NOT d are never both live", "Yes, when en is live"], "answer": "No, because d and NOT d are never both live", "hint": "notS needs d live; notR needs NOT d live.", "why": "One of d and NOT d is always dead, so at most one control goes dead. The forbidden input can't happen."}},
      {"say": "Now drive en from a **clock**: a wire that goes dead, live, dead, live, steadily, for ever.", "ask": {"kind": "choice", "prompt": "Why is it useful that en stays dead for a while before each live half?", "options": ["The circuits feeding d have time to finish glitching and settle", "It saves power"], "answer": "The circuits feeding d have time to finish glitching and settle", "hint": "What did lesson 1.10 say about reading a circuit too early?", "why": "While en is dead, d can glitch harmlessly. When en goes live, d has settled, and the latch copies the right value. Each live half is one step of the machine."}},
      {"say": "Every computer has a clock. A \"3 GHz\" processor's clock ticks 3 thousand million times a second.", "ask": {"kind": "number", "prompt": "If every path in the machine must settle within one tick at 3 GHz, about how long is one tick, in nanoseconds (thousand-millionths of a second)? Give it to two decimal places.", "answer": 0.33, "within": 0.005, "hint": "1 second ÷ 3,000,000,000 is 1/3 of a nanosecond.", "why": "1/3 of a nanosecond, about 0.33. In that time light travels about 10 cm, so the slowest path in the chip must settle faster than that."}},
      {"say": "Below you build a clock wave, the enabled latch, and watch it copy d only while the clock is live."},
    ],
    board: [
      `Lesson 1.10 ended with the honest way to read a circuit: wait until every change has had time to pass through, then read. Build that into the latch. Add an **enable** wire, **en**. While en is dead, the latch ignores everything. While en is live, it copies one **data** wire, **d**: q becomes whatever d is.

The gates: two NANDs in front of the latch. One makes notS = NAND(d, en): dead only when en is live and d is live, which sets the latch. The other makes notR = NAND(NOT d, en): dead only when en is live and d is dead, which resets it. With en dead both are live, so the latch holds. And since d and NOT d can't both be live, the forbidden input can't happen.`,
      `Now drive en from a **clock**: a wire that goes dead, live, dead, live, steadily, for ever. While it's dead, the circuits feeding d have time to finish glitching and settle. When it goes live, the latch takes d's settled value. Each live half of the clock is one moment where the machine takes a step.

Every computer has one. A "3 GHz" processor's clock goes round three thousand million times a second, and the clock's speed is limited by exactly lesson 1.10: the slowest path has to settle before the next tick.`,
    ],
    play: { widget: 'dlatch', say: 'Change d while en is dead (nothing happens) and while it is live (q follows d). Then let the clock drive en and wiggle d. Step through a run tick by tick.' },
    predict: { q: 'en is live, and d changes from 0 to 1 and back to 0 while en stays live. What does q do?', a: 'q follows d: it goes to 1 and back to 0, a few ticks late each time. While en is live the latch is **transparent**: d shows straight through. That will turn out to be a problem.' },
    pieces: [
      {
        note: '`Math.floor(t / half) % 2` counts which half-period tick `t` falls in, and whether that count is odd.',
        code: `// clock(ticks, half): dead for half ticks, live for half
// ticks, repeating. Which half a tick falls in is
// Math.floor(t / half); the odd halves are live.
function clock(ticks, half) {
  return Array.from({ length: ticks }, (_, t) => {
    return Math.floor(t / half) % 2 === 1
  })
}`,
      },
      {
        note: 'The D latch: the SR latch with two NANDs in front. Each gate is written out, so the simulator can step every one of them.',
        code: `// D_LATCH: while en is live, q copies d. notS is dead only
// when d and en are both live (set); notR only when NOT d
// and en are (reset). With en dead, both stay live: hold.
// d and NOT d are never both live, so notS and notR are
// never both dead: the forbidden input can't happen.
const D_LATCH = {
  notD: { gate: 'NOT', ins: ['d'] },
  notS: { gate: 'NAND', ins: ['d', 'en'] },
  notR: { gate: 'NAND', ins: ['notD', 'en'] },
  q: { gate: 'NAND', ins: ['notS', 'qBar'] },
  qBar: { gate: 'NAND', ins: ['notR', 'q'] },
}

// D_START: the latch at rest, holding 0, with d and en dead.
const D_START = {
  d: false, en: false, notD: true, notS: true,
  notR: true, q: false, qBar: true,
}`,
      },
    ],
    flow: { id: 'dlatch', after: 1, say: 'Step through one capture: d is 1, en goes live, and the change passes through the gates in order, one tick each.' },
    turn: {
      know: 'You have `run`, `waveOf`, `D_LATCH` and `D_START`. Two waves of the same length can be run together: `run(D_LATCH, D_START, { d: dWave, en: enWave }, dWave.length)`.',
      task: 'Write the function that runs the D latch on a data wave and an enable wave, and gives q.',
      needs: [
        'In **codes.js**, write `latchQ(dWave, enWave)`.',
        'Run D_LATCH from D_START for `dWave.length` ticks, with the two waves as the inputs `d` and `en`.',
        'Return the wave of `q`.',
      ],
      hint: '`return waveOf(run(D_LATCH, D_START, { d: dWave, en: enWave }, dWave.length), \'q\')`.',
      solution: `// latchQ(dWave, enWave): what the D latch holds at each tick.
function latchQ(dWave, enWave) {
  const inputs = { d: dWave, en: enWave }
  const history = run(D_LATCH, D_START, inputs, dWave.length)
  return waveOf(history, 'q')
}`,
    },
    checks: [
      { call: 'clock(6, 1)', expect: [false, true, false, true, false, true], message: 'Half-period 1: dead, live, dead, live...' },
      { call: 'clock(12, 3).map(Number).join("")', expect: '000111000111', message: 'Three ticks dead, three live.' },
      { call: 'settle(D_LATCH, D_START, 10).ticks', expect: 0, message: 'D_START is at rest: nothing changes.' },
      { call: 'latchQ([1,1,1,1,1,1].map(Boolean), [0,0,0,0,0,0].map(Boolean))', expect: [false, false, false, false, false, false], message: 'en dead: d is ignored.' },
      { call: 'latchQ([0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0].map(Boolean), [0,0,0,0,1,1,1,0,0,0,0,0,1,1,1,0].map(Boolean)).map(Number).join("")', expect: '0000001111111110', message: 'Captures 1 while en is live at ticks 4 to 6, holds it, then captures 0 at ticks 12 to 14.' },
    ],
    tryIt: ['clock(16, 4)', 'latchQ(clock(12, 2), clock(12, 6))', 'run(D_LATCH, D_START, { d: [true, true, true, true], en: [true, true, true, true] }, 4)'],
    quiz: [
      { q: 'Why can the D latch never be given the forbidden input?', options: ['notS needs d live and notR needs NOT d live, and they can\'t both be', 'The clock prevents it', 'en is never live', 'NOT gates are slow'], answer: 0, why: 'notS is dead only for d = 1, notR only for d = 0. Both dead would need d to be both.' },
      { q: 'What is the dead half of the clock for?', options: ['Giving the circuits that feed d time to settle before the latch takes its value', 'Resting the relays', 'Resetting every latch', 'Counting'], answer: 0, why: 'Glitches (1.10) die out while the latch ignores d. When en goes live, d is settled.' },
      { q: 'While en is live, q follows d. Why is that a problem in a machine that loops?', options: ['If q feeds back into d through other gates, the value can race round the loop many times in one live half', 'It isn\'t a problem', 'q flickers off', 'The clock stops'], answer: 0, why: 'A counter adds 1 to q and feeds it back to d. While the latch is transparent, the new value would be added to again and again within one clock half.' },
    ],
    limit: 'A transparent latch lets a value race round a loop during one live half of the clock. What if the latch took its value only at the single **instant** the clock goes from dead to live?',
  },

  {
    id: 'fcu-2-4-flipflop', stage: STAGE, num: '2.4', minutes: 45,
    title: 'Capture at one instant: the flip-flop and the register',
    makes: 'An edge-triggered flip-flop made of two latches, a power-on state, and a register of any width',
    walk: [
      {"say": "The enabled latch copies d the whole time en is live: it is **transparent**.", "ask": {"kind": "choice", "prompt": "While en is live, d changes three times. How many times does q change?", "options": ["Three times", "Once", "Never"], "answer": "Three times", "hint": "While en is live, q copies d continuously.", "why": "Three times: q follows every change of d while en is live. Later, when a circuit feeds a register's output back into its own input, that would let the value race round the loop many times in one tick."}},
      {"say": "Fix: put two latches in a row. The first, the **master**, is enabled while the clock is **dead**. The second, the **slave**, takes the master's output as its d and is enabled while the clock is **live**.", "ask": {"kind": "choice", "prompt": "The clock goes from dead to live. What does the master do?", "options": ["Stops following d, and holds the value d had at that instant", "Starts following d"], "answer": "Stops following d, and holds the value d had at that instant", "hint": "The master is enabled only while the clock is dead.", "why": "Its enable has just gone dead, so it freezes the value d had at that instant, the **rising edge**. Meanwhile the slave opens and copies it to the output."}},
      {"say": "Now the clock stays live for a while.", "ask": {"kind": "choice", "prompt": "d changes while the clock is live. Does the output change?", "options": ["No", "Yes"], "answer": "No", "hint": "The slave copies the master. Is the master following d now?", "why": "No. The master is closed, so the slave keeps copying the same frozen value. And while the clock is dead, the slave is closed instead."}},
      {"say": "So the output can only change at one moment in each cycle.", "ask": {"kind": "number", "prompt": "How many times per clock cycle can the output change?", "answer": 1, "hint": "Only at the rising edge.", "why": "Once, at the rising edge. That two-latch circuit is a **flip-flop**."}},
      {"say": "Many flip-flops sharing one clock hold a number that changes all at once, once per tick: a **register**. Each flip-flop here is 11 gates.", "ask": {"kind": "number", "prompt": "How many gates are in a 4-bit register?", "answer": 44, "hint": "4 flip-flops of 11 gates.", "why": "4 × 11 = 44 gates."}},
      {"say": "One real problem is left: when the power comes on, nothing has set the latches. If every wire starts dead, a latch has q and qBar both dead and rings when released. Real chips have a **reset** at power-on; here every wire starts live except the outputs named q. Below you write a function that makes a latch's gates, then a flip-flop, then a register."},
    ],
    board: [
      `Put two D latches in a row. The first, the **master**, is enabled while the clock is **dead**: it follows d. The second, the **slave**, takes the master's output as its d, and is enabled while the clock is **live**.

When the clock goes from dead to live (its **rising edge**), the master stops following and holds the value d had at that instant, and the slave opens and copies it to the output. While the clock stays live, d can do what it likes: the master is closed. Then while the clock is dead again, the slave is closed and holds the output steady. The output changes only once per cycle, at the edge. That's a **flip-flop**.`,
      `Circuits are now big enough that writing every gate by hand is tedious, so write a function that **makes** the gates of a latch, with names given a prefix so two latches don't clash: \`m.q\` for the master's q, \`s.q\` for the slave's. Then a flip-flop is two calls, and n flip-flops sharing one clock is a **register**: n bits that change together, once per tick.

One more real problem: when power arrives, what's in the latches? Nothing has set them. If every wire starts dead, q and qBar are both dead, and a latch released from that state rings like the forbidden input. Real chips have a **reset** at power-on. Here: start every wire live except the outputs named q.`,
    ],
    play: { widget: 'flipflop', say: 'Watch the master and slave latches against the clock. Wiggle d while the clock is live: the output ignores it. Step through the edge to see the master close and the slave open.' },
    predict: { q: 'd is 1 only for a short pulse while the clock is live, and 0 at every rising edge. What does the output do?', a: 'Nothing: it stays 0. The master was closed during the pulse (clock live), and at every rising edge d was 0. A flip-flop only cares about d at the edge.' },
    pieces: [
      {
        note: 'A template literal, `` `${p}q` ``, puts a value inside text: with `p` being `\'m.\'` it is `\'m.q\'`. A key in square brackets, `{ [name]: value }`, uses the value of `name` as the key.',
        code: `// latchGates(p, d, en): the five gates of a D latch, every
// wire name starting with the prefix p, data from wire d,
// enable from wire en. Two latches with different prefixes
// can sit in one circuit without their wires clashing.
function latchGates(p, d, en) {
  return {
    [\`\${p}notD\`]: { gate: 'NOT', ins: [d] },
    [\`\${p}notS\`]: { gate: 'NAND', ins: [d, en] },
    [\`\${p}notR\`]: { gate: 'NAND', ins: [\`\${p}notD\`, en] },
    [\`\${p}q\`]: { gate: 'NAND', ins: [\`\${p}notS\`, \`\${p}qBar\`] },
    [\`\${p}qBar\`]: { gate: 'NAND', ins: [\`\${p}notR\`, \`\${p}q\`] },
  }
}`,
      },
      {
        note: 'Spreading two objects into one, `{ ...a, ...b }`, merges their keys. The master is enabled by NOT clock, the slave by the clock itself.',
        code: `// flipFlop(p, d, clk): a master latch open while the clock
// is dead, and a slave open while it is live, fed by the
// master. The output, p + 's.q', changes only at the rising
// edge: then the master closes on d and the slave copies it.
function flipFlop(p, d, clk) {
  return {
    [\`\${p}notClk\`]: { gate: 'NOT', ins: [clk] },
    ...latchGates(\`\${p}m.\`, d, \`\${p}notClk\`),
    ...latchGates(\`\${p}s.\`, \`\${p}m.q\`, clk),
  }
}

// powerOn(circuit): a safe state to start from. Every wire
// live except each latch's q, so no latch starts with q and
// qBar both dead (which would ring, as in lesson 2.2).
function powerOn(circuit) {
  const values = {}
  for (const wire of Object.keys(circuit)) {
    values[wire] = !wire.endsWith('q')
  }
  return values
}

// flipFlopQ(dWave, clkWave): settle from power-on, then run
// a flip-flop on the two waves and read its output.
function flipFlopQ(dWave, clkWave) {
  const ff = flipFlop('', 'd', 'clk')
  const start = { ...powerOn(ff), d: dWave[0], clk: clkWave[0] }
  const ready = settle(ff, start, 40).values
  const inputs = { d: dWave, clk: clkWave }
  return waveOf(run(ff, ready, inputs, dWave.length), 's.q')
}`,
      },
    ],
    flow: { id: 'edge', after: 1, say: 'Step through one clock cycle of the flip-flop: which latch is open in each half, and when the output changes.' },
    turn: {
      know: 'A loop can merge objects as it goes: `circuit = { ...circuit, ...more }`. Text can be joined with a number: `` `r${i}.` `` with i = 2 is `"r2."`.',
      task: 'A register: n flip-flops on one clock. Write the function that builds its gates.',
      needs: [
        'In **codes.js**, write `register(width)`.',
        'Bit `i` (from 0) is a flip-flop with prefix `` `r${i}.` ``, data wire `` `d${i}` ``, and clock wire `\'clk\'`.',
        'Return all their gates merged into one circuit object.',
      ],
      hint: 'Start with `let circuit = {}`; for each `i` below `width`, merge in `flipFlop(\`r${i}.\`, \`d${i}\`, \'clk\')`. Return `circuit`.',
      solution: `// register(width): width flip-flops sharing one clock. Bit i
// takes data from wire d0, d1, ... and its output is ri.s.q.
function register(width) {
  let circuit = {}
  for (let i = 0; i < width; i = i + 1) {
    circuit = { ...circuit, ...flipFlop(\`r\${i}.\`, \`d\${i}\`, 'clk') }
  }
  return circuit
}`,
    },
    checks: [
      { call: 'Object.keys(latchGates("m.", "d", "en"))', expect: ['m.notD', 'm.notS', 'm.notR', 'm.q', 'm.qBar'], message: 'Five gates, each name prefixed.' },
      { call: 'latchGates("x.", "data", "go")["x.notR"].ins', expect: ['x.notD', 'go'], message: 'Inside wires get the prefix; the d and en wires are used as given.' },
      { call: 'Object.keys(flipFlop("", "d", "clk")).length', expect: 11, message: 'NOT clock, and two latches of five gates.' },
      { call: 'flipFlop("", "d", "clk")["s.notS"].ins', expect: ['m.q', 'clk'], message: 'The slave takes the master\'s q as its data, enabled by the clock.' },
      { call: 'powerOn(SR_LATCH)', expect: { q: false, qBar: true }, message: 'Every wire live except the ones named q.' },
      { call: 'flipFlopQ(Array.from({ length: 24 }, (_, t) => (t >= 2 && t < 6) || (t >= 13 && t < 15)), clock(24, 4)).map(Number).join("")', expect: '000000111111111100000000', message: 'd is 1 at the edge at tick 4, so the output becomes 1; the pulse at ticks 13–14 comes while the clock is live and is ignored; d is 0 at the edge at tick 20.' },
      { call: 'Object.keys(register(4)).length', expect: 44, message: 'Four flip-flops of 11 gates.' },
      { call: 'register(2)["r1.m.notS"].ins', expect: ['d1', 'r1.notClk'], message: 'Bit 1\'s master takes d1, enabled by its NOT clock.' },
    ],
    tryIt: ['flipFlopQ(clock(16, 1), clock(16, 4))', 'Object.keys(register(2))', 'powerOn(flipFlop("", "d", "clk"))'],
    quiz: [
      { q: 'Why does the flip-flop\'s output ignore d while the clock is live?', options: ['The master latch is closed then, holding what d was at the rising edge', 'The slave is closed', 'd is disconnected', 'The clock resets it'], answer: 0, why: 'The master is enabled by NOT clock. While the clock is live, the master holds, and the slave can only copy what the master holds.' },
      { q: 'Why does powerOn leave the q wires dead and set everything else live?', options: ['So no latch starts with q and qBar both dead, which would make it ring', 'Because q is the output', 'To set every latch to 1', 'It is arbitrary'], answer: 0, why: 'q dead with qBar live is one of a latch\'s two steady states. Both dead would release into the same flip-flop ring as the forbidden input.' },
      { q: 'What makes n flip-flops a register rather than n separate bits?', options: ['They share one clock, so all n bits change together at the same edge', 'They are next to each other', 'They have the same prefix', 'They store a number'], answer: 0, why: 'A register is read and written as one value: every bit captures at the same instant.' },
    ],
    limit: 'A register holds a number and changes it once per clock tick. Feed its output through the adder of lesson 1.9 and back into its own input, and what does it do, tick after tick?',
  },
]
