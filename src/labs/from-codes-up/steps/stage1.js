// Stage 1: Logic. How can matter make a decision? Every device here is built first, as switches and
// relays the learner models in code and steps through, and named only after it works: AND and OR are
// the names of rules the learner found by trying every case, a "gate" is the name for a relay circuit
// whose output can drive the next one's input, and NAND turns out to be enough for everything.
// Ten lessons: a loop, switches in a row and side by side, relays, the relay that inverts, tables
// made into circuits, binary numbers, hexadecimal, character codes, adders, and what goes wrong when a signal takes time to travel.

const STAGE = 'Stage 1 · Logic'

export const stage1 = [
  {
    id: 'fcu-1-1-loop', stage: STAGE, num: '1.1', minutes: 25,
    title: 'Why does a lamp light only when the loop is closed?',
    makes: 'A model of a circuit: which parts conduct, and whether current can flow at all',
    walk: [
      {"say": "Stage 0 sent current down a wire. Now look closely at what a circuit is. A battery pushes electrons out of its − end and pulls them in at its + end. Inside a metal, electrons repel each other far too strongly to bunch up anywhere.", "ask": {"kind": "choice", "prompt": "A wire from the battery's − end leads to a dead end. Why don't electrons flow into it?", "options": ["They would have to pile up at the dead end, and they repel each other too strongly to pile up", "The wire would melt", "Electrons can only move inside a battery"], "answer": "They would have to pile up at the dead end, and they repel each other too strongly to pile up", "hint": "If electrons flowed in, where would they go once they reached the end?", "why": "With nowhere to go they would pile up, and they can't. So electrons move only when there is a path all the way back to the battery: a ring of metal, called a **loop** or **circuit**."}},
      {"say": "Air has no free electrons, so a gap of air is like a dead end. And because the electrons in a loop move only if the whole ring moves, a gap anywhere stops all of them.", "ask": {"kind": "choice", "prompt": "A loop of battery, lamp and wire has a tiny air gap on the far side from the lamp. Does the lamp light?", "options": ["Yes, the gap is far away", "No"], "answer": "No", "hint": "Can any electron in the ring move if the ring is broken somewhere?", "why": "No. The gap breaks the ring, so nothing moves anywhere in it, even right next to the lamp."}},
      {"say": "A **switch** is two metal contacts that you press together (**closed**: the loop is whole) or lift apart (**open**: a gap of air).", "ask": {"kind": "choice", "prompt": "A loop is: battery, closed switch, lamp, open switch. Does the lamp light?", "options": ["Yes", "No"], "answer": "No", "hint": "Does every part of the loop conduct?", "why": "The open switch is a gap, and one gap is enough to stop the loop."}},
      {"say": "So the rule is simple: the lamp lights exactly when **every** part of the loop conducts. A battery, a wire, a lamp and a closed switch conduct; an open switch or a cut wire doesn't. To find a fault, find the first part that doesn't conduct.", "ask": {"kind": "number", "prompt": "A loop has these parts in order, numbered from 0: battery, lamp, closed switch, open switch, cut wire. What number is the first gap?", "answer": 3, "hint": "Count from 0 at the battery and stop at the first part that doesn't conduct.", "why": "0 battery, 1 lamp, 2 closed switch, all conduct. 3 is the open switch: the first gap."}},
      {"say": "Below you model this: each part as an object, whether a part conducts, whether a whole loop is closed, and where its first gap is."},
    ],
    board: [
      `A metal wire is full of **free electrons**: electrons not tied to any one atom, which can drift along inside the metal. A battery pushes electrons out of its **−** end and pulls them in at its **+** end. It can only do that if the electrons it pushes out have a way **back** to it.

Electrons can't leave the metal, and they can't pile up anywhere in it (they repel each other far too strongly). So they move only if the whole ring of metal moves together: out of the battery, through every part, and back in. That ring is a **loop**, or a **circuit**.`,
      `Put a gap anywhere in the loop and **nothing moves anywhere** in it, not even in the wire right next to the battery. Air has no free electrons, so a gap of air stops the whole ring at once.

A **switch** is two metal contacts that you press together (closed: the loop is whole) or lift apart (open: a gap of air). A lamp's thin wire gets hot when electrons push through it. So the lamp lights exactly when **every part of the loop conducts**.`,
    ],
    play: { widget: 'circuit', say: 'Click a switch to open or close it, and click the wire marked ✂ to cut it. Then step through the loop part by part, the way your code will check it.' },
    predict: { q: 'The loop has a battery, switch A, a lamp and switch B, in that order. A is closed, B is open. Does any current flow through switch A?', a: 'No. Electrons can only move if the whole ring moves. B\'s gap stops the ring, so the wire through A is just as still as the wire at B. Where the gap is doesn\'t matter.' },
    pieces: [
      {
        note: 'A part is an object such as `{ kind: \'switch\', closed: true }`. A battery, a lamp and a wire are always a metal path; a switch depends on its contacts; a cut wire never conducts.',
        code: `// conducts(part): can electrons get through this part?
// A part is an object like { kind: 'switch', closed: true }.
function conducts(part) {
  // A switch: metal touching metal when closed, a gap of
  // air (no free electrons) when open.
  if (part.kind === 'switch') return part.closed
  // A cut wire: air between the two ends.
  if (part.kind === 'cut') return false
  // A battery, a lamp, a wire: a metal path all the way.
  return true
}`,
      },
      {
        note: 'Now the whole loop. It needs every part to conduct, so the code can stop at the first part that doesn\'t.',
        code: `// loopClosed(parts): can current flow round this loop?
// Electrons move only if the whole ring moves together, so
// every part must conduct. One gap anywhere stops it all.
function loopClosed(parts) {
  for (const part of parts) {
    if (!conducts(part)) return false // one gap is enough
  }
  return true // every part conducts: the ring can move
}

// The lamp glows when current flows through it, and current
// flows only round a closed loop.
function lampLit(parts) {
  return loopClosed(parts)
}`,
      },
    ],
    flow: { id: 'loop', after: 1, say: 'Step through `loopClosed`. It visits the parts in order and stops at the first gap.' },
    turn: {
      know: 'A list\'s items have positions counted from 0: in `["a", "b"]`, `"b"` is at position 1. A `for (let i = 0; i < list.length; i = i + 1)` loop visits each position, and `list[i]` is the item there.',
      task: 'An electrician with a meter checks a dead circuit part by part. Write the function that says where the first gap is.',
      needs: [
        'In **codes.js**, write `firstGap(parts)`.',
        'Return the position of the first part that does not conduct (use `conducts`).',
        'If every part conducts, return `-1`: the usual "not found" answer.',
      ],
      hint: 'Loop `i` over the positions. If `!conducts(parts[i])`, return `i`. After the loop, return `-1`.',
      solution: `// firstGap(parts): the position of the first part that
// doesn't conduct, or -1 when the whole loop is closed.
function firstGap(parts) {
  for (let i = 0; i < parts.length; i = i + 1) {
    if (!conducts(parts[i])) return i
  }
  return -1
}`,
    },
    checks: [
      { call: 'conducts({ kind: "switch", closed: true })', expect: true, message: 'A closed switch: metal touching metal.' },
      { call: 'conducts({ kind: "switch", closed: false })', expect: false, message: 'An open switch: a gap of air.' },
      { call: 'conducts({ kind: "cut" })', expect: false, message: 'A cut wire never conducts.' },
      { call: 'conducts({ kind: "lamp" })', expect: true, message: 'A lamp is a metal path (a thin one that gets hot).' },
      { call: 'loopClosed([{ kind: "battery" }, { kind: "switch", closed: true }, { kind: "lamp" }])', expect: true, message: 'Every part conducts: the loop is closed.' },
      { call: 'loopClosed([{ kind: "battery" }, { kind: "switch", closed: true }, { kind: "lamp" }, { kind: "switch", closed: false }])', expect: false, message: 'One open switch anywhere stops the whole loop.' },
      { call: 'lampLit([{ kind: "battery" }, { kind: "cut" }, { kind: "lamp" }])', expect: false, message: 'A cut wire keeps the lamp dark.' },
      { call: 'firstGap([{ kind: "battery" }, { kind: "lamp" }, { kind: "switch", closed: false }, { kind: "cut" }])', expect: 2, message: 'The open switch at position 2 comes before the cut at 3.' },
      { call: 'firstGap([{ kind: "battery" }, { kind: "lamp" }])', expect: -1, message: 'A loop with no gap: return -1, meaning nowhere is open.' },
    ],
    tryIt: ['lampLit([{ kind: "battery" }, { kind: "switch", closed: true }, { kind: "lamp" }])', 'firstGap([{ kind: "battery" }, { kind: "cut" }, { kind: "lamp" }])', 'conducts({ kind: "wire" })'],
    quiz: [
      { q: 'Why does an open switch far from the battery stop the current right next to the battery too?', options: ['Electrons can only move if the whole ring moves; they can\'t pile up at the gap', 'The battery senses the gap and switches off', 'Current is used up before it reaches the gap', 'It doesn\'t: current flows up to the gap'], answer: 0, why: 'Electrons repel each other far too strongly to bunch up at a gap, so the whole ring of electrons moves together or not at all.' },
      { q: 'Why can loopClosed return false as soon as it finds one part that doesn\'t conduct?', options: ['One gap is enough to stop the loop, so the other parts can\'t change the answer', 'The later parts are never connected', 'To save memory', 'Because the first part is the battery'], answer: 0, why: 'The loop needs every part. Once one part fails, the answer is false whatever the others are.' },
      { q: 'What makes a closed switch different from an open one, physically?', options: ['Metal touches metal, so free electrons can cross; open, there is air, which has none', 'The closed switch has more electrons', 'The open switch stores the current', 'The closed switch is magnetised'], answer: 0, why: 'Conducting means having free electrons that can drift. Metal does; air doesn\'t.' },
    ],
    limit: 'One switch decides one lamp. What happens when a loop has **two** switches? Is there more than one way to wire them, and do the ways behave differently?',
  },

  {
    id: 'fcu-1-2-series-parallel', stage: STAGE, num: '1.2', minutes: 30,
    title: 'Two switches: in a row, or side by side?',
    makes: 'Series and parallel switches, every combination of inputs, and the table of what the lamp does',
    walk: [
      {"say": "One switch decides one lamp. Now take two switches, A and B, and one lamp. First wire them **in a row**: the loop goes battery, A, B, lamp, back to the battery. There is one path, and it passes through both switches.", "ask": {"kind": "choice", "prompt": "In a row: A is closed and B is open. Does the lamp light?", "options": ["Yes", "No"], "answer": "No", "hint": "The one path goes through B.", "why": "The only path passes through B, which is a gap, so the loop is broken."}},
      {"say": "Now wire them **side by side**: the wire splits into two branches, one through A and one through B, which join again before the lamp. There are two paths, and electrons can use either one.", "ask": {"kind": "choice", "prompt": "Side by side: A is closed and B is open. Does the lamp light?", "options": ["Yes", "No"], "answer": "Yes", "hint": "Is there a path that avoids B?", "why": "The branch through A is a complete loop on its own, so current flows through it."}},
      {"say": "To know a circuit completely, try every combination of the switches.", "ask": {"kind": "number", "prompt": "Each of two switches is open or closed. How many combinations are there?", "answer": 4, "hint": "The same count as 2 slots of on or off in lesson 0.1.", "why": "Open-open, open-closed, closed-open, closed-closed: 4."}},
      {"say": "Go through the 4 combinations for each wiring.", "ask": {"kind": "number", "prompt": "In a row: in how many of the 4 combinations does the lamp light?", "answer": 1, "hint": "The one path needs both switches closed.", "why": "Only when both are closed. One open switch anywhere on the single path stops it."}},
      {"say": "Now the same four combinations with the switches side by side, where either branch can carry the current.", "ask": {"kind": "number", "prompt": "Side by side: in how many of the 4 combinations does the lamp light?", "answer": 3, "hint": "Either branch is enough. Which combination closes neither?", "why": "Every combination except both open: 3."}},
      {"say": "A list of every combination of the inputs, with the output for each, is called a **truth table**. It describes a circuit completely, without any wires.", "ask": {"kind": "number", "prompt": "How many rows does a truth table for three switches have?", "answer": 8, "hint": "Each switch doubles the number of combinations.", "why": "2 × 2 × 2 = 8 rows."}},
      {"say": "The two tables have names. In a row lights the lamp when A **and** B are closed: **AND**. Side by side lights it when A **or** B is closed: **OR**.\n\nBelow you write both wirings, list every combination of n switches (lesson 0.1's patterns, with 1 read as closed), and print the truth table of any circuit."},
    ],
    board: [
      `Two switches, A and B, and one lamp. There are two ways to wire them.

**In a row** (engineers say *in series*): the loop goes battery, A, B, lamp, and back. There's one path, and it passes through both switches.

**Side by side** (*in parallel*): the wire splits into two branches, one through A and one through B, and they join again before the lamp. There are two paths, and the electrons can use either.`,
      `Your loop code from 1.1 already knows how to answer both. In a row is one loop with both switches in it. Side by side is two loops sharing the battery and lamp: the lamp lights if **either** loop is closed.

Then there's a question that has nothing to do with wires: how do you try **every** combination of A and B, and not miss one? Lesson 0.1 already answered it. Every pattern of n slots, with "1" read as closed.`,
    ],
    play: { widget: 'switches', say: 'Flip A and B in both circuits. Each case you try is written into the table. Try all four, then step through the cases to see the path the electrons take.' },
    predict: { q: 'Before you try it: for each wiring, in how many of the four cases does the lamp light?', a: 'In a row: only 1 case, both closed. Side by side: 3 cases, everything except both open. In a row needs both; side by side needs either.' },
    pieces: [
      {
        note: '`a` and `b` say whether each switch is closed (`true`) or open (`false`). Build each wiring as loops of parts, so the answer comes from the loop rule, not from a rule we write down.',
        code: `// series(a, b): switches A and B in a row, in one loop.
// a, b: is each switch closed? There is one path, through
// both, so it is one loop with both switches in it.
function series(a, b) {
  return loopClosed([
    { kind: 'switch', closed: a },
    { kind: 'switch', closed: b },
  ])
}

// parallel(a, b): A and B side by side. Two branches, each
// its own loop through the shared battery and lamp. The
// electrons can take any branch that is closed.
function parallel(a, b) {
  const throughA = loopClosed([{ kind: 'switch', closed: a }])
  const throughB = loopClosed([{ kind: 'switch', closed: b }])
  if (throughA) return true
  return throughB
}`,
      },
      {
        note: 'Every combination of n switches: take every pattern of n slots from lesson 0.1, and read each character "1" as closed. `[...p]` splits a string into its characters, and `.map(f)` makes a new list by applying `f` to each item.',
        code: `// allCases(n): every combination of n switches, as lists of
// true (closed) and false (open). Each pattern from 0.1 is
// one case: "10" means the first closed, the second open.
// Reusing patterns(n) means no case is ever missed.
function allCases(n) {
  return patterns(n).map(p => [...p].map(ch => ch === '1'))
}`,
      },
    ],
    flow: { id: 'table', after: 1, say: 'Step through `truthTable(series, 2)`, the function you write next: one row per case, the rule asked once per row.' },
    turn: {
      know: '`rule(...inputs)` calls `rule` with the items of the list `inputs` as separate arguments: if `inputs` is `[true, false]`, it is `rule(true, false)`. `Number(true)` is `1` and `Number(false)` is `0`. A function can be passed to another function like any value: `truthTable(series, 2)` hands over `series` itself.',
      task: 'Write the function that tries a wiring in every case and records what the lamp does: the table you filled in by hand in the widget.',
      needs: [
        'In **codes.js**, write `truthTable(rule, n)`. `rule` is a function of `n` switches, such as `series`.',
        'Return one row per case from `allCases(n)`, in that order.',
        'A row is the inputs followed by the output, all as numbers: `[1, 0, 0]` means A closed, B open, lamp dark.',
      ],
      hint: 'For each `inputs` in `allCases(n)`: `const out = rule(...inputs)`, then push `[...inputs, out].map(Number)`.',
      solution: `// truthTable(rule, n): ask the rule about every case, and
// write each answer after its inputs, all as 1 and 0.
function truthTable(rule, n) {
  const rows = []
  for (const inputs of allCases(n)) {
    const out = rule(...inputs)
    rows.push([...inputs, out].map(Number))
  }
  return rows
}`,
    },
    checks: [
      { call: 'series(true, true)', expect: true, message: 'Both closed: the one path is whole.' },
      { call: 'series(true, false)', expect: false, message: 'B open breaks the only path.' },
      { call: 'parallel(false, true)', expect: true, message: 'The branch through B is closed.' },
      { call: 'parallel(false, false)', expect: false, message: 'Both branches open: no path at all.' },
      { call: 'allCases(2)', expect: [[false, false], [false, true], [true, false], [true, true]], message: 'The patterns of 0.1, "00" to "11", read as switches.' },
      { call: 'allCases(3).length', expect: 8, message: 'Three switches: 2 × 2 × 2 cases.' },
      { call: 'truthTable(series, 2)', expect: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 1]], message: 'In a row: the lamp lights only when both are closed.' },
      { call: 'truthTable(parallel, 2)', expect: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]], message: 'Side by side: the lamp lights when either is closed.' },
    ],
    tryIt: ['truthTable(series, 2)', 'truthTable(parallel, 2)', 'allCases(3)', 'truthTable((a, b, c) => series(a, parallel(b, c)), 3)'],
    quiz: [
      { q: 'Why does allCases use patterns(n) from lesson 0.1?', options: ['Those are every on/off pattern of n slots, so no combination of switches is missed', 'Switches can only be described as text', 'It is faster than booleans', 'Because 0.1 was about lamps'], answer: 0, why: 'A combination of n switches is exactly a pattern of n on/off slots. The doubling that built the patterns also guarantees every case is there once.' },
      { q: 'In series(a, b), why is the result built from a loop of parts and not just written as a rule?', options: ['So the behaviour comes from how the circuit is wired, which we already modelled', 'JavaScript has no rule for two booleans', 'To make it slower', 'It must be, or the table is wrong'], answer: 0, why: 'We never assumed what a row of switches does: we built it from the loop rule of 1.1 and the table showed what it does.' },
      { q: 'Side by side, A is closed and B is open. Through which branch does the current flow?', options: ['Only through A\'s branch: B\'s has a gap', 'Half through each', 'Through neither', 'Through B\'s, because it is shorter'], answer: 0, why: 'B\'s branch is a loop with a gap, so nothing moves in it. A\'s branch is closed.' },
    ],
    limit: 'The tables have names. In a row lights the lamp when A **and** B are closed, so the rule is called **AND**. Side by side lights it when A **or** B is closed: **OR**. But a finger still works every switch. How could a switch be worked by **electricity** instead, so one circuit can set the switches of the next?',
  },

  {
    id: 'fcu-1-3-relay-gates', stage: STAGE, num: '1.3', minutes: 35,
    title: 'Switches worked by electricity',
    makes: 'Relays in a row and side by side, whose inputs and output are all wires: the first gates',
    walk: [
      {"say": "So far a finger works every switch. Recall the relay from lesson 0.6: current in a coil makes a magnet, the magnet pulls an arm, and the arm presses two contacts together in a **different** loop.", "ask": {"kind": "choice", "prompt": "What closes a relay's contacts?", "options": ["Current in its coil", "A finger", "The current through the contacts themselves"], "answer": "Current in its coil", "hint": "Think of the relay station in lesson 0.6: what pulled the arm down?", "why": "The coil's current. So a relay is a switch worked by electricity."}},
      {"say": "Put two relays where switches A and B were. Each coil is fed by its own wire, and **that wire being live is the input**. In a row: a live feed goes through A's contacts, then through B's contacts, then out to the **output** wire.", "ask": {"kind": "choice", "prompt": "Input A is live and input B is dead. Is the output live?", "options": ["Yes", "No"], "answer": "No", "hint": "B's coil has no current, so where is B's arm?", "why": "B's arm stays up, its contacts stay open, and the path to the output is broken."}},
      {"say": "Try all four combinations of the two inputs.", "ask": {"kind": "number", "prompt": "In how many of the 4 combinations is the output live?", "answer": 1, "hint": "Both arms must be down.", "why": "Only when both inputs are live: the same table as switches in a row, AND. Relays side by side give OR the same way."}},
      {"say": "Here is the important part. The output is a live or dead wire, exactly like an input.", "ask": {"kind": "choice", "prompt": "Can this output feed the coil of another relay?", "options": ["Yes", "No"], "answer": "Yes", "hint": "What does a relay's coil need in order to work?", "why": "A coil only needs a live wire, and the output is one. So one circuit can be the input to the next, and that one to the next, without limit. A circuit with inputs and an output like this is called a **gate**."}},
      {"say": "Chains of relays in a row work the same way, however many there are.", "ask": {"kind": "choice", "prompt": "Three relays in a row, with inputs live, live and dead. Is the output live?", "options": ["Yes", "No"], "answer": "No", "hint": "Every arm on the one path must be down.", "why": "The third arm stays up, so the path is broken. A row is live only when all its inputs are."}},
      {"say": "Below you build a relay's contacts and a whole relay, wire them in a row and side by side, and chain them."},
    ],
    board: [
      `Lesson 0.6 built the relay: current in a **coil** makes a magnet, the magnet pulls an iron **arm** down against its spring, and the arm presses two **contacts** together. Those contacts are a switch, in a **different** loop from the coil.

Now use that differently. Put two relays where the switches A and B were. The switches are no longer worked by fingers: each relay's coil is fed by a wire, and **the wire being live is the input**.`,
      `In a row: a live **feed** wire goes into relay A's contacts, out of them into relay B's contacts, and out of those to the **output** wire. The output is live only when both arms are down.

The output is a live wire, exactly like an input. So it can feed the coil of **another** relay, and that relay's output can feed another. A circuit built from relays can be the input of the next one, without limit. That is the property everything after this depends on.`,
    ],
    play: { widget: 'relaygate', say: 'Turn the input wires A and B on and off, and watch each coil pull its arm. Switch between in a row and side by side, then chain a third relay to the output. Step through every event to see the order things happen in.' },
    predict: { q: 'Two relays in a row. Input A is on, B is off. Is relay B\'s coil magnetised? Is the output live?', a: 'B\'s coil is not magnetised: its own input wire is off. Its arm stays up, its contacts stay open, so the output is dead even though A\'s contacts are closed. The two coils are worked by separate inputs; the contacts are in a row.' },
    pieces: [
      {
        note: 'Split the relay into its two halves, the way it is built: the coil decides whether the arm is **pulled**, and the contact under the arm decides whether a live wire gets through.',
        code: `// makeContact(pulled): the contacts under a relay's arm.
// At rest the spring holds them apart; when the coil's
// magnet pulls the arm down, they are pressed together.
// "Make" is the electricians' word: pulling makes contact.
function makeContact(pulled) {
  return pulled
}

// relay(coil, feed): is the relay's output wire live?
// coil: is current flowing in the coil (the input wire)?
// feed: is the wire going into the contacts live?
// The output is the feed passing through the contacts,
// which is the feed and the contacts in a row: series.
function relay(coil, feed) {
  return series(feed, makeContact(coil))
}`,
      },
      {
        note: 'Two relays in a row: the first one\'s output wire **is** the second one\'s feed. Side by side: both fed from the battery, outputs joined.',
        code: `// relaysInRow(a, b): relay A's output feeds relay B's
// contacts. The battery (always live: true) feeds A.
function relaysInRow(a, b) {
  const afterA = relay(a, true)
  return relay(b, afterA)
}

// relaysSideBySide(a, b): both relays fed by the battery,
// their output wires joined: either can make it live.
function relaysSideBySide(a, b) {
  return parallel(relay(a, true), relay(b, true))
}`,
      },
      {
        note: 'Now that they work, a name. What these two devices share is that their inputs and their output are all live-or-dead wires, so one\'s output can work another\'s coil. A device like that is called a **gate**. Each is named after the rule its table shows, which you found in 1.2.',
        code: `// A gate: a device whose inputs and output are all wires,
// so one gate's output can drive another gate's input.
// These two gates are named after their tables (lesson
// 1.2): in a row is AND, side by side is OR.
const AND = relaysInRow
const OR = relaysSideBySide`,
      },
    ],
    flow: { id: 'allOn', after: 2, say: 'Step through `allOn`, the function you write next: the live feed passes from relay to relay, and one arm left up cuts everything after it.' },
    turn: {
      know: '`for (const x of list)` visits each item. A variable declared with `let` can be given a new value each time round the loop: `feed = relay(x, feed)` replaces it with the relay\'s output.',
      task: 'A row of any number of relays: each one\'s output feeds the next one\'s contacts. Write it.',
      needs: [
        'In **codes.js**, write `allOn(inputs)`. `inputs` is a list of booleans: one coil input per relay.',
        'Start with the battery\'s feed (`true`), and pass it through one `relay` per input, in order.',
        'Return the last relay\'s output. With no relays at all, the battery is wired straight to the output.',
      ],
      hint: '`let feed = true`, then for each `x` of `inputs`: `feed = relay(x, feed)`. Return `feed`.',
      solution: `// allOn(inputs): a row of relays, one per input. Each one's
// output feeds the next one's contacts.
function allOn(inputs) {
  let feed = true // the battery
  for (const x of inputs) {
    feed = relay(x, feed)
  }
  return feed
}`,
    },
    checks: [
      { call: 'makeContact(true)', expect: true, message: 'A pulled arm presses the contacts together.' },
      { call: 'relay(true, true)', expect: true, message: 'Coil on, feed live: the output is live.' },
      { call: 'relay(true, false)', expect: false, message: 'The contacts are closed but nothing live is fed to them.' },
      { call: 'relay(false, true)', expect: false, message: 'Coil off: the spring holds the contacts apart.' },
      { call: 'truthTable(relaysInRow, 2)', expect: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 1]], message: 'Relays in a row have the same table as switches in a row.' },
      { call: 'truthTable(relaysSideBySide, 2)', expect: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]], message: 'Relays side by side have the same table as switches side by side.' },
      { call: 'AND(true, true) && !OR(false, false)', expect: true, message: 'AND and OR are the two relay circuits under their names.' },
      { call: 'relay(AND(true, true), true)', expect: true, message: 'An AND gate\'s output can work the next relay\'s coil.' },
      { call: 'allOn([true, true, true])', expect: true, message: 'Every arm down: the feed gets all the way through.' },
      { call: 'allOn([true, false, true])', expect: false, message: 'The middle arm is up: everything after it is dead.' },
      { call: 'allOn([])', expect: true, message: 'No relays: the battery is wired straight to the output.' },
    ],
    tryIt: ['truthTable(AND, 2)', 'relay(OR(false, true), true)', 'allOn([true, true, false])', 'truthTable((a, b, c) => AND(a, OR(b, c)), 3)'],
    quiz: [
      { q: 'What makes a relay circuit a gate, and a hand switch not one?', options: ['Its inputs and output are all wires, so its output can drive another gate\'s input', 'It is made of iron', 'It has exactly two inputs', 'It is faster'], answer: 0, why: 'A hand switch needs a finger. A relay\'s input is a wire, and so is its output, so gates can feed gates, as many deep as you like.' },
      { q: 'In relay(coil, feed), why is the output series(feed, makeContact(coil))?', options: ['The live feed has to pass through the contacts: the feed and the contacts are in a row', 'Because the coil and contacts are the same wire', 'It is the coil\'s current', 'It is a rule chosen for the table'], answer: 0, why: 'The contacts are a switch in the output loop. The output is live when the feed is live and the switch is closed: a row of two.' },
      { q: 'Relays in a row and switches in a row have the same table. What is different?', options: ['The relays are worked by input wires, so other circuits can work them', 'Nothing at all', 'The relays\' table is reversed', 'The switches are faster'], answer: 0, why: 'The rule is the same, AND. What changed is who works the switches: electricity, so the inputs can come from other gates.' },
    ],
    limit: 'Both gates so far can only **turn something on**. No circuit of make contacts can make an output that is live when its input is **dead**. What if the contacts sat on the other side of the arm?',
  },

  {
    id: 'fcu-1-4-nand', stage: STAGE, num: '1.4', minutes: 40,
    title: 'A relay that opens when pulled, and the gate that makes all the others',
    makes: 'The break-contact relay, NOT and NAND, and every other gate built from NAND alone',
    walk: [
      {"say": "Every relay so far closes its contacts when the coil pulls. With the inputs all dead, every arm is up.", "ask": {"kind": "choice", "prompt": "Using only these relays, can you make an output that is live when its input is dead?", "options": ["Yes", "No"], "answer": "No", "hint": "With the input dead, the arm is up. Are the contacts open or closed?", "why": "No. A dead input leaves the arm up and the contacts open, so the output can only ever follow an input, never do the opposite."}},
      {"say": "Move the contacts to the **top** of the arm. At rest, the spring holds the arm up **against** them, so they are closed. When the coil pulls the arm down, it pulls away from them and they open. Same coil, same arm, same spring; only where the contacts sit has changed. Electricians call these **break** contacts.", "ask": {"kind": "choice", "prompt": "With break contacts, the input is dead. Is the output live?", "options": ["Yes", "No"], "answer": "Yes", "hint": "With no current, where does the spring hold the arm?", "why": "The spring holds the arm against the top contacts, so they are closed and the output is live."}},
      {"say": "And when the input is live, the coil pulls the arm away from the top contacts.", "ask": {"kind": "choice", "prompt": "The input is live. Is the output live?", "options": ["Yes", "No"], "answer": "No", "hint": "The arm is pulled down, away from the top contacts.", "why": "The contacts open, so the output is dead. The output is always the opposite of the input: **NOT**."}},
      {"say": "Now put two break-contact relays side by side, both fed by the battery. The output is live if **either** arm is up.", "ask": {"kind": "number", "prompt": "In how many of the 4 combinations of inputs A and B is the output live?", "answer": 3, "hint": "When are both arms pulled down?", "why": "It goes dead only when both inputs are live and both arms are pulled. The other 3 combinations leave at least one arm up."}},
      {"say": "Write that table's outputs in order: 1, 1, 1, 0. AND's are 0, 0, 0, 1.", "ask": {"kind": "choice", "prompt": "How do the two tables compare?", "options": ["This is AND with every output flipped", "This is OR", "They are the same"], "answer": "This is AND with every output flipped", "hint": "Compare them row by row.", "why": "Every row is the opposite of AND: NOT AND, which is shortened to **NAND**."}},
      {"say": "NAND turns out to be special. Feed the **same** wire A into both of its inputs.", "ask": {"kind": "choice", "prompt": "What does a NAND with both inputs tied to A do?", "options": ["NOT A", "A", "It is always live"], "answer": "NOT A", "hint": "NAND is NOT (A AND B). What is A AND A?", "why": "A AND A is just A, so NAND(A, A) is NOT A. A NAND can be a NOT."}},
      {"say": "So now you have NAND and NOT, and NOT can be made from NAND.", "ask": {"kind": "choice", "prompt": "A NAND of A and B, followed by a NOT. What is that?", "options": ["AND", "OR", "NAND"], "answer": "AND", "hint": "NOT undoes the NOT in NAND.", "why": "NOT (NOT (A AND B)) is A AND B. So AND is two NANDs. OR and every other rule can be built the same way, from NAND alone."}},
      {"say": "Below you build the break contact, NOT and NAND, and then NOT, AND, OR and XOR using **nothing but NAND**: no `&&`, `||` or `!` allowed."},
    ],
    board: [
      `Move the contacts to the **top** of the arm. At rest, the spring holds the arm up, pressing it **against** the top contacts: they're closed. When the coil pulls the arm down, it pulls **away** from them: they open.

Electricians call these **break** contacts: pulling breaks contact. It's the same coil, magnet, arm and spring as before. Only where the contacts sit has changed. And now an input that is **off** gives an output that is **on**.`,
      `Two break-contact relays side by side, both fed by the battery: the output is live if **either** arm is up. It goes dead only when **both** arms are pulled. That is the opposite of AND in every row.

This circuit turns out to be special. Wire copies of it together and you can make AND, OR, the "not" relay, and every other rule there is. You'll do it, using no other device.`,
    ],
    play: { widget: 'nand', say: 'Work the inputs of the break-contact relay and of the two side by side. Then pick a gate built from NAND alone and step through it one NAND at a time.' },
    predict: { q: 'One break-contact relay, fed by the battery. Input on: is the output live? Input off?', a: 'Input on: the coil pulls the arm away from the top contacts, so the output is dead. Input off: the spring holds the arm against them, so the output is live. The output is always the opposite of the input.' },
    pieces: [
      {
        note: 'The same two halves as 1.3, with the contacts moved.',
        code: `// breakContact(pulled): contacts above the arm. At rest the
// spring presses the arm up against them (closed); pulling
// the arm down takes it away from them (open).
function breakContact(pulled) {
  return !pulled
}

// breakRelay(coil, feed): the feed passes through break
// contacts, which are closed while the coil is off.
function breakRelay(coil, feed) {
  return series(feed, breakContact(coil))
}`,
      },
      {
        note: 'Named after they\'re built: one break relay gives the opposite of its input, called **NOT**. Two side by side give the opposite of AND: **NOT AND**, shortened to **NAND**.',
        code: `// NOT(a): one break relay fed by the battery. The output is
// live exactly when the input is not.
function NOT(a) {
  return breakRelay(a, true)
}

// NAND(a, b): two break relays side by side. The output
// stays live while either arm is up; it goes dead only
// when both inputs pull both arms: the opposite of AND.
function NAND(a, b) {
  return parallel(breakRelay(a, true), breakRelay(b, true))
}`,
      },
      {
        note: 'Now use **only** NAND. Feed the same wire to both inputs and you get NOT. NAND then NOT is AND. And OR: the output is dead only when both inputs are dead, which is NAND of the two inputs each inverted. Write them with no `&&`, `||`, `!` or `?`: just calls to NAND.',
        code: `// Every gate from NAND alone: only NAND calls, no other
// logic. If NAND can make these, it can make anything.

// notN(a): both of NAND's inputs on one wire. NAND(a, a) is
// dead only when a is live: the opposite of a.
function notN(a) {
  return NAND(a, a)
}

// andN(a, b): NAND is NOT of AND, so inverting it again
// gives AND back.
function andN(a, b) {
  return notN(NAND(a, b))
}

// orN(a, b): NAND is dead only when both inputs are live.
// Give it NOT a and NOT b: dead only when both are dead.
function orN(a, b) {
  return NAND(notN(a), notN(b))
}`,
      },
    ],
    flow: { id: 'xor', after: 2, say: 'Step through `xorN(1, 0)`, the gate you build next: four NANDs, each fed by wires already settled.' },
    turn: {
      know: 'A gate\'s output can go to several places at once: one wire can feed two gates. In code, that is one variable used twice: `const n = NAND(a, b)`, then `n` passed to two more NANDs.',
      task: 'Build the gate whose output is live when exactly one input is live: **XOR** ("exclusive or"). Its table is 0, 1, 1, 0. You\'ll need it for adding in 1.9.',
      needs: [
        'In **codes.js**, write `xorN(a, b)` using only calls to `NAND`: no `&&`, `||`, `!`, `?` or comparisons.',
        'It takes four NANDs. First `const n = NAND(a, b)`: dead only when both are live.',
        'Then NAND `a` with `n`, NAND `b` with `n`, and NAND those two results.',
      ],
      hint: '`return NAND(NAND(a, n), NAND(b, n))`. Check the case a = 1, b = 1: n is 0, both middle NANDs give 1, and the last gives 0.',
      solution: `// xorN(a, b): live when exactly one input is live. Four
// NANDs; n (dead only when both are live) feeds two of them.
function xorN(a, b) {
  const n = NAND(a, b)
  return NAND(NAND(a, n), NAND(b, n))
}`,
    },
    checks: [
      { call: 'breakContact(false)', expect: true, message: 'At rest the arm is held against the top contacts.' },
      { call: 'breakRelay(true, true)', expect: false, message: 'Coil on pulls the arm away: the output is dead.' },
      { call: 'truthTable(NOT, 1)', expect: [[0, 1], [1, 0]], message: 'NOT: the opposite of the input.' },
      { call: 'truthTable(NAND, 2)', expect: [[0, 0, 1], [0, 1, 1], [1, 0, 1], [1, 1, 0]], message: 'NAND: dead only when both inputs are live.' },
      { call: 'truthTable(notN, 1)', expect: [[0, 1], [1, 0]], message: 'NAND(a, a) behaves as NOT.' },
      { call: 'truthTable(andN, 2)', expect: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 1]], message: 'NOT of NAND is AND.' },
      { call: 'truthTable(orN, 2)', expect: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]], message: 'NAND of the inverted inputs is OR.' },
      { call: 'truthTable(xorN, 2)', expect: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]], message: 'XOR: live when exactly one input is live.' },
      { call: '/&&|\\|\\||!|\\?|==/.test(xorN.toString() + andN.toString() + orN.toString())', expect: false, message: 'The NAND-only gates must use only NAND calls: no &&, ||, !, ? or comparisons.' },
    ],
    tryIt: ['truthTable(xorN, 2)', 'truthTable(a => notN(notN(a)), 1)', 'truthTable((a, b) => notN(xorN(a, b)), 2)', 'NAND(true, true)'],
    quiz: [
      { q: 'The break-contact relay uses the same coil and arm as the make-contact one. What actually changed?', options: ['Where the contacts sit: above the arm, so the spring holds them closed', 'The coil is wound backwards', 'The current flows the other way', 'The spring is removed'], answer: 0, why: 'The arm moves exactly as before. The contacts above it are closed at rest and opened by the pull.' },
      { q: 'Why is NAND(a, a) the same as NOT a?', options: ['Both inputs are the same wire, and NAND is dead only when both are live, so only when a is', 'NAND ignores its second input', 'Because a and a cancel', 'It isn\'t: it is AND'], answer: 0, why: 'With both inputs on a, "both live" just means "a is live". NAND is dead exactly then, which is NOT a.' },
      { q: 'Why does it matter that every gate can be made from NAND alone?', options: ['One kind of device, copied many times, is enough to build any logic at all', 'NAND is the fastest gate', 'Other gates are illegal', 'It saves writing truth tables'], answer: 0, why: 'A factory needs to make only one kind of part. Lesson 1.5 shows every table can be built from AND, OR and NOT, and those come from NAND.' },
    ],
    limit: 'You built XOR by being clever. Is there a way to build a circuit for **any** table, mechanically, without needing a clever idea each time?',
  },

  {
    id: 'fcu-1-5-tables', stage: STAGE, num: '1.5', minutes: 40,
    title: 'Any rule, as a table; any table, as gates',
    makes: 'A builder that turns any truth table into a working circuit, and a test that two circuits always agree',
    walk: [
      {"say": "In 1.4 you built XOR by finding a clever arrangement of NANDs. Is there a way to build a circuit for **any** rule without needing a clever idea? Start from the table. A rule is completely described by its output column, in the order of `allCases`: XOR is 0, 1, 1, 0.", "ask": {"kind": "number", "prompt": "A rule has 3 inputs. How many numbers are in its output column?", "answer": 8, "hint": "One output for each row of the table.", "why": "8 rows, so 8 outputs."}},
      {"say": "Here is the idea. For **one row**, build a little circuit that is live only in that row. For the row A = 1, B = 0: **A AND NOT B**. Each input appears plain where the row has 1, and through NOT where it has 0.", "ask": {"kind": "choice", "prompt": "Which circuit is live only in the row A = 0, B = 1?", "options": ["NOT A AND B", "A AND NOT B", "A OR B"], "answer": "NOT A AND B", "hint": "A is 0 in that row, so A goes through NOT.", "why": "NOT A AND B is live only when A is 0 and B is 1."}},
      {"say": "XOR's table has a 1 in two rows: A = 0, B = 1 and A = 1, B = 0. You now have a circuit for each of those rows.", "ask": {"kind": "choice", "prompt": "How do you join (NOT A AND B) and (A AND NOT B) into one circuit that is XOR?", "options": ["With OR", "With AND", "With NOT"], "answer": "With OR", "hint": "XOR should be live when either row matches.", "why": "OR is live when either of them is, which is exactly in XOR's two rows."}},
      {"say": "That always works: one circuit per row with output 1, all joined with OR. Engineers call each row's circuit a **product** and the whole thing a **sum of products** (AND was once written as multiplication, OR as addition).", "ask": {"kind": "number", "prompt": "How many products does the table 0, 0, 0, 1, 0, 1, 1, 1 need?", "answer": 4, "hint": "One product for each 1.", "why": "Four of the outputs are 1, so four products, joined with OR."}},
      {"say": "How do you know a circuit is right? You don't need to argue about it. The table has only so many rows, so try every one and compare.", "ask": {"kind": "number", "prompt": "How many cases must you try to be sure two circuits with 4 inputs always agree?", "answer": 16, "hint": "The number of rows in a 4-input table.", "why": "2 × 2 × 2 × 2 = 16 cases. Try them all and you have proved the circuits agree."}},
      {"say": "Below you write a circuit for one row, a builder that turns any output column into a working circuit, and a test that two circuits agree on every case."},
    ],
    board: [
      `A rule about yes/no inputs is completely described by its table: the output for each case, in the order \`allCases\` lists them. Write just the output column and you have the rule: XOR is **0, 1, 1, 0**.

Building a circuit from it takes one idea. For **one row**, say A = 1, B = 0, make a little circuit that is live **only** in that row: A, AND NOT B. Every input appears, plain where the row has 1 and through NOT where it has 0. Engineers call that circuit a **product** (AND was once written as multiplication).`,
      `Make one product for every row whose output is 1, and join all their outputs with OR. The result is live exactly in those rows: a **sum of products** (OR was written as addition).

That always works, for any table, with only AND, OR and NOT. To check a circuit is right, you don't need to argue about it. There are only 2ⁿ cases, so **try every one**.`,
    ],
    play: { widget: 'table', say: 'Click the output column to write any rule. The circuit under it is built from your table: one product per 1, joined by OR. Then step through it for any inputs.' },
    predict: { q: 'Table 0, 0, 0, 1 for inputs A, B. How many products, and what is the circuit?', a: 'One 1 means one product: the row A = 1, B = 1, so A AND B. The OR has one input. The sum of products for this table is just AND.' },
    pieces: [
      {
        note: 'A function can make and return another function. The returned one remembers the variables around it where it was made, here `row`, even after `matchRow` has finished. `(...inputs)` collects all the arguments into one list.',
        code: `// matchRow(row): a circuit that is live only for this one
// row of inputs: a "product". row is a case from allCases,
// such as [true, false]. Each input goes into an AND chain,
// plain if the row wants it live, through NOT if dead.
function matchRow(row) {
  return (...inputs) => {
    let out = true
    for (let i = 0; i < row.length; i = i + 1) {
      const wire = row[i] ? inputs[i] : NOT(inputs[i])
      out = AND(out, wire)
    }
    return out
  }
}`,
      },
      {
        note: '`Math.log2(8)` is 3: how many doublings make 8, so a column of 8 outputs is a table of 3 inputs. `.filter(f)` keeps the items for which `f` returns true, and its second argument is each item\'s position.',
        code: `// fromTable(outputs): build a circuit from a table's output
// column, such as [0, 1, 1, 0], in allCases order.
// One product per row whose output is 1, all ORed together.
function fromTable(outputs) {
  const n = Math.log2(outputs.length) // 4 rows: 2 inputs
  const rows = allCases(n).filter((_, i) => outputs[i] === 1)
  const products = rows.map(matchRow)
  return (...inputs) => {
    let out = false // no products: always dead
    for (const product of products) {
      out = OR(out, product(...inputs))
    }
    return out
  }
}`,
      },
    ],
    flow: { id: 'fromTable', after: 1, say: 'Step through the circuit `fromTable([0, 1, 1, 0])` builds, for one set of inputs: each product checks its row, the OR collects them.' },
    turn: {
      know: 'Two circuits are the same rule when they agree in **every** case. With n inputs there are only 2ⁿ cases, so a loop over `allCases(n)` checks them all. `return` inside a loop ends the whole function at once.',
      task: 'Write the test that proves two circuits are the same rule, by trying every case.',
      needs: [
        'In **codes.js**, write `sameRule(f, g, n)`: two rules of `n` inputs.',
        'For each case in `allCases(n)`, call both with that case\'s inputs. If they differ, return `false` at once.',
        'If every case agrees, return `true`.',
      ],
      hint: '`for (const c of allCases(n)) { if (f(...c) !== g(...c)) return false }`, then `return true`.',
      solution: `// sameRule(f, g, n): do f and g agree in every case? With
// n inputs there are 2^n cases, so try them all.
function sameRule(f, g, n) {
  for (const c of allCases(n)) {
    if (f(...c) !== g(...c)) return false
  }
  return true
}`,
    },
    checks: [
      { call: 'matchRow([true, false])(true, false)', expect: true, message: 'The product for row 1, 0 is live in that row.' },
      { call: 'matchRow([true, false])(true, true)', expect: false, message: '... and dead in every other row.' },
      { call: 'truthTable(fromTable([0, 1, 1, 0]), 2)', expect: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]], message: 'The circuit built from 0, 1, 1, 0 has the table 0, 1, 1, 0.' },
      { call: 'fromTable([0, 0, 0, 0])(true, true)', expect: false, message: 'No 1s, no products: the output is always dead.' },
      { call: 'fromTable([0, 0, 0, 1, 0, 1, 1, 1])(true, false, true)', expect: true, message: 'Majority of three: two of three are live.' },
      { call: 'sameRule(fromTable([0, 1, 1, 0]), xorN, 2)', expect: true, message: 'The built circuit and your NAND XOR are the same rule.' },
      { call: 'sameRule(AND, OR, 2)', expect: false, message: 'AND and OR differ (in rows 0, 1 and 1, 0).' },
      { call: 'sameRule(fromTable([1, 1, 1, 0]), NAND, 2)', expect: true, message: 'The table 1, 1, 1, 0 is NAND.' },
    ],
    tryIt: ['truthTable(fromTable([1, 0, 0, 1]), 2)', 'sameRule(fromTable([0, 1, 1, 1]), orN, 2)', 'sameRule((a, b) => NOT(AND(a, b)), (a, b) => OR(NOT(a), NOT(b)), 2)'],
    quiz: [
      { q: 'Why does a product use NOT on the inputs that are 0 in its row?', options: ['So every input must match the row for the AND chain to be live', 'To make the circuit shorter', 'Because NOT is faster', 'To invert the output'], answer: 0, why: 'An input that should be dead goes through NOT, so it is live exactly when it matches. Then the AND is live only if all inputs match.' },
      { q: 'Why is trying every case a proof, and not just a test?', options: ['There are only 2ⁿ cases and every one was tried, so nothing is left unchecked', 'Because the tests passed', 'It isn\'t a proof', 'Because the circuit came from a table'], answer: 0, why: 'A test of some inputs leaves others open. Here the inputs are finite and all were tried.' },
      { q: 'A table of 4 inputs has how many rows, and at most how many products?', options: ['16 rows, at most 16 products', '4 rows, 4 products', '8 rows, 16 products', '16 rows, 4 products'], answer: 0, why: '2⁴ = 16 rows, one product for each row whose output is 1.' },
    ],
    limit: 'Every circuit so far answers one yes or no. How can a set of wires stand for a **number**, so circuits can count and add?',
  },

  {
    id: 'fcu-1-6-binary', stage: STAGE, num: '1.6', minutes: 35,
    title: 'Wires that stand for numbers',
    makes: 'Binary numbers in both directions, and a decoder and encoder made of gates',
    walk: [
      {"say": "Every circuit so far answers one yes or no. How can wires stand for a **number**? Remember Braille: each dot had a value, 1, 2, 4, 8, 16, 32, and a cell was the sum of its raised dots. Do the same with a row of wires: each live wire adds its value, doubling from right to left: 8, 4, 2, 1.", "ask": {"kind": "number", "prompt": "What number do the wires 0110 stand for?", "answer": 6, "hint": "The live wires are worth 4 and 2.", "why": "4 + 2 = 6."}},
      {"say": "This is **binary**: numbers written with two symbols, because a wire has two states. Each wire, each 1 or 0, is called a **bit**.", "ask": {"kind": "number", "prompt": "What number is 1101?", "answer": 13, "hint": "The live wires are worth 8, 4 and 1.", "why": "8 + 4 + 0 + 1 = 13."}},
      {"say": "You can read bits left to right without knowing the place values first: start at 0, and for each bit, **double what you have, then add the bit**. Doubling moves every earlier bit one place left, which doubles its worth. For 101: start 0. First bit 1: 0 × 2 + 1 = 1. Second bit 0: 1 × 2 + 0 = 2.", "ask": {"kind": "number", "prompt": "The third bit is 1. What do you get?", "answer": 5, "hint": "Double the 2 you have, then add the bit.", "why": "2 × 2 + 1 = 5. And 101 is 4 + 1 = 5: the same answer."}},
      {"say": "Now the other way: a number into bits. A number's **last** bit is 1 if it is odd and 0 if it is even, its remainder when halved. Halve it, dropping the remainder, and the next bit is the new number's last bit.", "ask": {"kind": "number", "prompt": "13 is odd, so its last bit is 1. What is 13 halved, dropping the remainder?", "answer": 6, "hint": "13 ÷ 2 is 6 remainder 1.", "why": "6. Its last bit, 0, is 13's next bit."}},
      {"say": "Keep going: 6 is even, last bit 0, halves to 3. 3 is odd, last bit 1, halves to 1. 1 is odd, last bit 1. The bits came out last first: 1, 0, 1, 1.", "ask": {"kind": "choice", "prompt": "So what is 13 in four bits, written the usual way round?", "options": ["1101", "1011", "0111"], "answer": "1101", "hint": "Reverse the order the bits came out in.", "why": "The bits came out 1, 0, 1, 1 from the right, so 13 is 1101, which matches the reading in step 2."}},
      {"say": "Gates can turn bits into a choice of wire. A **decoder** takes some bits and lights exactly one output wire: the one whose number the bits spell.", "ask": {"kind": "number", "prompt": "How many output wires does a decoder for 3 bits need?", "answer": 8, "hint": "3 bits can spell how many different numbers?", "why": "3 bits spell 0 to 7, so 8 wires, one for each number. Each is the product (from 1.5) for its own row."}},
      {"say": "Below you convert numbers both ways, and build a decoder and its opposite, an encoder, from gates."},
    ],
    board: [
      `In lesson 0.3 each Braille dot had a value, 1, 2, 4, 8, 16, 32, doubling each time, and a cell was the sum of its raised dots. Do the same with a row of wires. Each live wire adds its **place value**, and the values double from right to left: 8, 4, 2, 1.

So the wires **1101** stand for 8 + 4 + 0 + 1 = **13**. That's **binary**: numbers written with two symbols, because a wire has two states. Each wire, or each 1 or 0, is a **bit**.`,
      `To read bits left to right without knowing the place values in advance: start at 0, and for each bit **double what you have, then add the bit**. Doubling moves every earlier bit one place left, which doubles its value.

The other way: a number's last bit is its remainder when halved (odd is 1, even is 0). Halve it, dropping the remainder, and repeat. And with gates: a **decoder** takes bits and lights the one wire, out of 2ⁿ, whose number they spell. It's built from the products you wrote in 1.5.`,
    ],
    play: { widget: 'binary', say: 'Click the bits or count up and down, and watch the place values add. The decoder below lights the one output wire whose number the bits spell. Step through the reading, one bit at a time.' },
    predict: { q: 'Count in binary from 0: 000, 001, 010, ... What comes after 011? After 111, with only three wires?', a: 'After 011 (3) comes 100 (4): the two 1s turn to 0 and carry into the next place, like 099 to 100. After 111 (7), three wires have no room for 8, so they wrap round to 000.' },
    pieces: [
      {
        note: 'Bits here are numbers, 1 and 0, written most significant first, the way you write decimal.',
        code: `// fromBits(bits): [1, 1, 0, 1] → 13. Read left to right:
// each new bit doubles everything so far (moving every
// earlier bit one place left) and adds itself.
function fromBits(bits) {
  let value = 0
  for (const bit of bits) {
    value = value * 2 + bit
  }
  return value
}

// toBits(value, width): 13, 4 → [1, 1, 0, 1]. value % 2 is
// the remainder when halved: the last bit. Halve (dropping
// it) and repeat, putting each new bit in front.
function toBits(value, width) {
  const bits = []
  for (let i = 0; i < width; i = i + 1) {
    bits.unshift(value % 2)
    value = Math.floor(value / 2)
  }
  return bits
}`,
      },
      {
        note: '`.unshift(x)` puts `x` at the front of a list. The decoder is lesson 1.5\'s products, one for every row: each one is live only for its own row, so exactly one output is live.',
        code: `// decoder(bits): 2^n output wires, exactly one of them
// live: wire k, where k is the number the bits spell. Wire
// k is the product (lesson 1.5) for row k of allCases.
function decoder(bits) {
  const wires = bits.map(b => b === 1) // 1 → a live wire
  return allCases(bits.length).map(row => matchRow(row)(...wires))
}`,
      },
    ],
    flow: { id: 'fromBits', after: 0, say: 'Step through `fromBits`: double, add, for each bit.' },
    turn: {
      know: '`list.indexOf(x)` gives the position of the first item equal to `x`, or -1 if there is none. A list of 2ⁿ wires needs n bits: `Math.log2(list.length)`.',
      task: 'The decoder\'s opposite: an **encoder** gets 2ⁿ wires with one live, and gives the bits of that wire\'s number. A keyboard does this: one key pressed, its number sent.',
      needs: [
        'In **codes.js**, write `encoder(lines)`. `lines` is a list of booleans with exactly one `true`.',
        'Find the position of the live line, and the number of bits: `Math.log2(lines.length)`.',
        'Return that position as bits, using `toBits`.',
      ],
      hint: '`return toBits(lines.indexOf(true), Math.log2(lines.length))`.',
      solution: `// encoder(lines): 2^n lines, one live. Its position, as bits.
function encoder(lines) {
  const width = Math.log2(lines.length)
  return toBits(lines.indexOf(true), width)
}`,
    },
    checks: [
      { call: 'fromBits([1, 1, 0, 1])', expect: 13, message: '8 + 4 + 0 + 1.' },
      { call: 'fromBits([])', expect: 0, message: 'An empty list of bits is worth 0: start the total at 0.' },
      { call: 'toBits(13, 4)', expect: [1, 1, 0, 1], message: '13 in four bits.' },
      { call: 'toBits(5, 6)', expect: [0, 0, 0, 1, 0, 1], message: 'Leading zeros fill the width.' },
      { call: 'fromBits(toBits(200, 8))', expect: 200, message: 'There and back again.' },
      { call: 'decoder([1, 0])', expect: [false, false, true, false], message: 'Bits 10 spell 2: wire 2 is live.' },
      { call: 'decoder([0, 0, 0]).filter(w => w).length', expect: 1, message: 'Exactly one output is ever live.' },
      { call: 'encoder([false, false, false, true])', expect: [1, 1], message: 'Line 3 is live: bits 11.' },
      { call: 'encoder(decoder([1, 0, 1]))', expect: [1, 0, 1], message: 'Encoder undoes decoder.' },
    ],
    tryIt: ['toBits(42, 8)', 'fromBits([1, 0, 1, 0, 1, 0])', 'decoder([1, 1])', 'encoder(decoder(toBits(6, 3)))'],
    quiz: [
      { q: 'Why does fromBits double the value before adding each new bit?', options: ['Every earlier bit moves one place left, and each place is worth twice the last', 'To avoid negative numbers', 'Because there are two symbols', 'It is a rounding trick'], answer: 0, why: 'Reading 1101: 1, then 1·2+1 = 3, then 3·2+0 = 6, then 6·2+1 = 13. Each doubling shifts what was read one place left.' },
      { q: 'How is the decoder built from things you already have?', options: ['One product from 1.5 for every row, so each output is live only for its own row', 'From toBits', 'From Morse code', 'From the relay chain of 0.6'], answer: 0, why: 'A product is live only for one row. Make one for every row, and the bits light exactly one of them.' },
      { q: '8 wires can stand for how many different numbers?', options: ['256', '8', '255', '16'], answer: 0, why: '2⁸ = 256: the numbers 0 to 255. Same doubling as lesson 0.1.' },
    ],
    limit: 'Wires can hold a number, but only as a long row of bits. Is there a shorter way to write them, and a way for numbers to hold **letters**?',
  },

  {
    id: 'fcu-1-hex', stage: STAGE, num: '1.7', minutes: 35,
    title: 'Bytes and hexadecimal: a shorter way to write bits',
    makes: 'Numbers in any base, both ways, and bits written four at a time as hexadecimal digits',
    walk: [
      {"say": "Eight bits together are a **byte**. A byte is the size that later machines move around as one piece: one character, one small number. Its 8 bits can spell 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 different patterns.", "ask": {"kind": "number", "prompt": "How many different values can one byte hold?", "answer": 256, "hint": "2 multiplied by itself 8 times.", "why": "2⁸ = 256: the numbers 0 to 255."}},
      {"say": "Long rows of bits are hard to read and easy to copy wrong: 10110110. Cut them into groups of 4 from the left: 1011 0110. A group of 4 bits can spell 2 × 2 × 2 × 2 values.", "ask": {"kind": "number", "prompt": "How many values can a group of 4 bits spell?", "answer": 16, "hint": "2⁴.", "why": "16: the numbers 0 to 15."}},
      {"say": "Give each of those 16 values one symbol and every group of 4 bits becomes one symbol. Our digits stop at 9, so letters carry on: A is 10, B 11, C 12, D 13, E 14, F 15. These are the **hexadecimal** digits (hex for short: sixteen).", "ask": {"kind": "choice", "prompt": "The group 1011 is 8 + 2 + 1 = 11. Which hex digit is it?", "options": ["B", "A", "11"], "answer": "B", "hint": "A is 10.", "why": "11 is B. One symbol for four bits."}},
      {"say": "The other group, 0110, is 4 + 2 = 6, so 1011 0110 is written **B6**. Eight bits became two symbols.", "ask": {"kind": "choice", "prompt": "Write 1111 0000 in hex.", "options": ["F0", "0F", "150"], "answer": "F0", "hint": "1111 is 15, and 0000 is 0.", "why": "15 is F and 0 is 0: F0, in the same order as the bits."}},
      {"say": "What number is B6? Hex is just counting with 16 symbols, the way decimal counts with 10. In decimal each place is worth ten times the one to its right: 1, 10, 100. In hex each place is worth **sixteen** times: 1, 16, 256.", "ask": {"kind": "number", "prompt": "B6 is B sixteens and 6 ones. What number is that?", "answer": 182, "hint": "11 × 16 + 6.", "why": "176 + 6 = 182. And 10110110 is 128 + 32 + 16 + 4 + 2 = 182: the same number."}},
      {"say": "So the reading rule from 1.6 works for every base: start at 0 and for each digit **multiply what you have by the base, then add the digit**. For binary the base is 2, for decimal 10, for hex 16. Reading 407 in base 10: 0 × 10 + 4 = 4, then 4 × 10 + 0 = 40.", "ask": {"kind": "number", "prompt": "The last digit is 7. What do you get?", "answer": 407, "hint": "40 × 10 + 7.", "why": "407: the rule rebuilds the number you wrote, which is why it works for any base."}},
      {"say": "And the writing rule too: the last digit is the **remainder** after dividing by the base; divide, drop the remainder, repeat. For 182 in hex: 182 ÷ 16 is 11 remainder 6, so the last digit is 6.", "ask": {"kind": "choice", "prompt": "What is left, 11, as a hex digit?", "options": ["B", "11", "A"], "answer": "B", "hint": "A is 10.", "why": "B. Read the digits last first: B6, as before."}},
      {"say": "Below you write the reading and the writing for any base, and turn rows of bits into hex four at a time. From now on the lab writes bytes in hex whenever bits would be too long to read."},
    ],
    board: [
      `Eight bits make a **byte**: 256 values, 0 to 255. Rows of bits are hard to read, so cut them into groups of 4 from the left. A group of 4 spells 0 to 15, so give each value one symbol: 0 to 9, then A to F for 10 to 15. These are the **hexadecimal** digits. 1011 0110 becomes **B6**: two symbols for a byte.

Hex is ordinary counting with sixteen symbols. Each place is worth sixteen times the one to its right (1, 16, 256), so B6 is 11 × 16 + 6 = 182, the same number the eight bits spell.`,
      `The rules from 1.6 work for **any base**. To read: start at 0, and for each digit multiply by the base, then add the digit. To write: the last digit is the remainder after dividing by the base; divide, drop it, and repeat. Binary is base 2, decimal base 10, hex base 16. Only the base changes.`,
    ],
    play: { widget: 'hex', say: 'Flip the bits of a byte and watch each group of four become one hex digit. Then pick a number and see it written in base 2, 8, 10 and 16, with each place\'s worth.' },
    predict: { q: 'In hex, what comes after 9? After F? After FF?', a: 'After 9 comes A (10): there are still symbols left. After F (15) comes 10, one sixteen and no ones, just as 9 + 1 is 10 in decimal. After FF (255) comes 100: 256, one more than a byte can hold.' },
    pieces: [
      {
        note: '`DIGITS.indexOf(ch)` is a digit\'s value: its position in the list. `.toUpperCase()` lets `\'b6\'` read the same as `\'B6\'`.',
        code: `// DIGITS: the symbols for 0 to 15. After 9 there are no
// more digits, so letters carry on: A is 10, F is 15.
const DIGITS = '0123456789ABCDEF'

// fromBase(text, base): 'B6', 16 → 182. fromBits again, in
// any base: each digit multiplies everything read so far
// by the base, then adds its own value.
function fromBase(text, base) {
  let value = 0
  for (const ch of text.toUpperCase()) {
    value = value * base + DIGITS.indexOf(ch)
  }
  return value
}`,
      },
      {
        note: '`DIGITS[n]` is the symbol for the value n. The width says how many digits to write, with leading zeros, like toBits.',
        code: `// toBase(value, base, width): 182, 16, 2 → 'B6'. The last
// digit is the remainder after dividing by the base;
// divide (dropping it) and repeat, each digit in front.
function toBase(value, base, width) {
  let text = ''
  for (let i = 0; i < width; i = i + 1) {
    text = DIGITS[value % base] + text
    value = Math.floor(value / base)
  }
  return text
}`,
      },
    ],
    flow: { id: 'fromBase', after: 0, say: 'Step through `fromBase`: multiply by the base, add the digit, for each digit.' },
    turn: {
      know: '`bits.slice(i, i + 4)` is the 4 bits starting at position i. `fromBits` from 1.6 turns them into a number from 0 to 15, and `DIGITS[n]` is its symbol. A loop can step by 4: `i = i + 4`.',
      task: 'Write bits as hex directly, **four bits at a time**, without going through the whole number first.',
      needs: [
        'In **codes.js**, write `bitsToHex(bits)`. Its length is a multiple of 4, most significant bit first.',
        'Take the bits 4 at a time from the left, turn each group into its hex digit, and join the digits in order.',
      ],
      hint: 'Start with `let hex = \'\'`; for `i` from 0 in steps of 4, add `DIGITS[fromBits(bits.slice(i, i + 4))]`.',
      solution: `// bitsToHex(bits): every 4 bits, from the left, become one
// hex digit, because 16 = 2 × 2 × 2 × 2.
function bitsToHex(bits) {
  let hex = ''
  for (let i = 0; i < bits.length; i = i + 4) {
    hex = hex + DIGITS[fromBits(bits.slice(i, i + 4))]
  }
  return hex
}`,
    },
    checks: [
      { call: 'fromBase("B6", 16)', expect: 182, message: '11 × 16 + 6.' },
      { call: 'fromBase("ff", 16)', expect: 255, message: 'Small letters read as capitals: FF is the largest byte.' },
      { call: 'fromBase("1101", 2)', expect: 13, message: 'Base 2 is fromBits with text.' },
      { call: 'fromBase("407", 10)', expect: 407, message: 'Base 10 reads the way you write.' },
      { call: 'toBase(182, 16, 2)', expect: 'B6', message: '182 is B sixteens and 6 ones.' },
      { call: 'toBase(5, 2, 4)', expect: '0101', message: 'Leading zeros fill the width.' },
      { call: 'toBase(255, 10, 3)', expect: '255', message: 'Any base, the same steps.' },
      { call: 'fromBase(toBase(4095, 16, 3), 16)', expect: 4095, message: 'There and back again: FFF.' },
      { call: 'bitsToHex([1, 0, 1, 1, 0, 1, 1, 0])', expect: 'B6', message: '1011 is B, 0110 is 6.' },
      { call: 'bitsToHex(toBits(48879, 16))', expect: 'BEEF', message: 'Sixteen bits, four hex digits.' },
      { call: 'fromBase(bitsToHex(toBits(200, 8)), 16)', expect: 200, message: 'Four bits at a time gives the same number as the whole.' },
    ],
    tryIt: ['toBase(255, 16, 2)', 'toBase(255, 2, 8)', 'fromBase("7F", 16)', 'bitsToHex(toBits(2024, 12))', 'toBase(100, 8, 3)'],
    quiz: [
      { q: 'Why does one hex digit stand for exactly four bits?', options: ['Four bits spell 16 values, and there are 16 hex digits', 'Because a byte has 8 bits', 'It is a rule someone chose at random', 'Because hex uses letters'], answer: 0, why: '2⁴ = 16, so each group of four bits has exactly one hex digit, and you can convert a group at a time without knowing the whole number.' },
      { q: 'What is the hex number 10?', options: ['16', '10', '2', '256'], answer: 0, why: 'One sixteen and no ones: 16. It comes right after F (15).' },
      { q: 'fromBase multiplies by the base before adding each digit. Why?', options: ['Every digit already read moves one place left, worth base times more', 'To keep the number small', 'Because hex has letters', 'To make room for the remainder'], answer: 0, why: 'The same reason fromBits doubles: one more digit on the right pushes every earlier digit up one place.' },
    ],
    limit: 'Numbers can now be written compactly. But a message is letters, not numbers. How does a machine that only holds numbers hold a letter?',
  },

  {
    id: 'fcu-1-ascii', stage: STAGE, num: '1.8', minutes: 35,
    title: 'Text as numbers: one table of character codes',
    makes: 'Text to codes and back, capital letters by clearing one bit, and digits read from their codes',
    walk: [
      {"say": "Morse and Braille each gave every letter its own pattern. A machine needs the same, but as **numbers**, and every machine must agree on the same numbers, or a message written on one is nonsense on another. The table almost every computer agrees on starts with **ASCII**: 128 characters, each a number from 0 to 127.", "ask": {"kind": "number", "prompt": "How many bits does it take to spell 128 different codes?", "answer": 7, "hint": "Double 1 until you reach 128.", "why": "2⁷ = 128, so 7 bits. A byte has one bit spare."}},
      {"say": "In the table the capital letters come in order from 65: A is 65, B is 66, C is 67, and so on to Z.", "ask": {"kind": "number", "prompt": "What is the code for H?", "answer": 72, "hint": "H is the eighth letter: count on from A = 65.", "why": "A 65, B 66, … H is 7 places after A: 72."}},
      {"say": "The small letters come in order from 97: a is 97. Write 65 and 97 in binary: 1000001 and 1100001.", "ask": {"kind": "number", "prompt": "They differ in one bit. What is that bit worth?", "answer": 32, "hint": "97 − 65.", "why": "32. Every small letter is its capital with the bit worth 32 switched on, so changing case is clearing or setting one bit."}},
      {"say": "In hex that is easy to see: A is 41 and a is 61, Z is 5A and z is 7A. The designers placed the letters on purpose so that one bit is the whole difference.", "ask": {"kind": "number", "prompt": "q is 113. What is the code for Q?", "answer": 81, "hint": "Take away 32.", "why": "113 − 32 = 81."}},
      {"say": "The digits are characters too: the character 0 is code 48, 1 is 49, up to 9 at 57. So the character 7 is **not** the number 7.", "ask": {"kind": "number", "prompt": "What is the code of the character 7?", "answer": 55, "hint": "48 + 7.", "why": "55. To get the number back, subtract 48, the code of 0."}},
      {"say": "Reading the text \"42\" as a number, then: its codes are 52 and 50. Subtract 48 from each to get 4 and 2, then read them in base 10 as in 1.7: 0 × 10 + 4 = 4, then 4 × 10 + 2.", "ask": {"kind": "number", "prompt": "What number do you get?", "answer": 42, "hint": "4 × 10 + 2.", "why": "42. This is exactly what happens every time a program reads a number someone typed."}},
      {"say": "A space is 32, a newline 10, and the codes below 32 were controls for teleprinters, not characters. Beyond 127, **Unicode** carries on with the same idea for every script and symbol: 0x2800 was the empty Braille cell in 0.3. Below you turn text into codes and back, change case with the 32 bit, and read digits from their codes."},
    ],
    board: [
      `A machine holds only numbers, so text is a list of numbers, one per character, from a table every machine agrees on. Its first 128 codes are **ASCII**: 7 bits each. Capitals run in order from **65** (A = 65 = 41 in hex), small letters from **97** (a = 61 in hex), digit characters from **48** (the character 0), and a space is 32.

The table was laid out on purpose. A small letter is its capital plus 32, exactly one bit, so changing case is clearing or setting that bit. A digit's code minus 48 is its value.`,
      `So the character 7 is code 55, not the number 7. Reading a typed number means taking each character's code, subtracting 48, and reading the digits in base 10, the rule from 1.7. Beyond 127, **Unicode** continues the same table for every writing system, including the Braille cells of lesson 0.3.`,
    ],
    play: { widget: 'ascii', say: 'Type some text and see each character\'s code in decimal, hex and bits, with the 32 bit marked. Click any cell of the table to add that character. Notice where the digits, capitals and small letters start.' },
    predict: { q: 'Sort the words "apple", "Zebra" and "banana" by their codes, the way a computer compares text. Which comes first?', a: '"Zebra": Z is 90 and every capital is below every small letter (97 and up), so a plain code comparison puts all capitalised words first. That is why sorting by code alone looks wrong to people.' },
    pieces: [
      {
        note: '`text.charCodeAt(i)` is the code of character i: the table, built into every browser. `String.fromCharCode(c)` goes the other way.',
        code: `// textToCodes(text): 'Hi' → [72, 105]. charCodeAt(i) looks
// up character i in the table every computer agrees on.
function textToCodes(text) {
  const codes = []
  for (let i = 0; i < text.length; i = i + 1) {
    codes.push(text.charCodeAt(i))
  }
  return codes
}

// codesToText(codes): [72, 105] → 'Hi'. The same table,
// read the other way.
function codesToText(codes) {
  return codes.map(c => String.fromCharCode(c)).join('')
}`,
      },
      {
        note: 'Only codes 97 to 122 (a to z) change. A comma, a space or a digit is left alone.',
        code: `// upperCase(text): every small letter is its capital plus
// 32, one bit. Take the 32 away from a to z (97 to 122).
function upperCase(text) {
  const codes = textToCodes(text).map(c =>
    c >= 97 && c <= 122 ? c - 32 : c)
  return codesToText(codes)
}`,
      },
    ],
    flow: { id: 'upperCase', after: 1, say: 'Step through `upperCase`: each code, and only small letters lose their 32.' },
    turn: {
      know: 'The character 0 is code 48, and the digits follow in order to 9 at 57, so `code - 48` is a digit\'s value. Reading digits in base 10 is fromBase\'s rule: `value = value * 10 + digit`.',
      task: 'Read a typed number: turn the text of digits into the number it spells, **from the codes**, without `Number` or `parseInt`.',
      needs: [
        'In **codes.js**, write `digitsToNumber(text)`. `text` holds only the digits 0 to 9.',
        'Go through `textToCodes(text)`; each code minus 48 is a digit; multiply what you have by 10 and add it.',
        'An empty text is 0.',
      ],
      hint: '`let value = 0`, then for each `code` of `textToCodes(text)`: `value = value * 10 + (code - 48)`.',
      solution: `// digitsToNumber(text): '407' → 407. The character 4 is
// code 52, not 4: subtract 48, the code of 0, first.
function digitsToNumber(text) {
  let value = 0
  for (const code of textToCodes(text)) {
    value = value * 10 + (code - 48)
  }
  return value
}`,
    },
    checks: [
      { call: 'textToCodes("Hi!")', expect: [72, 105, 33], message: 'H, i and ! as codes.' },
      { call: 'textToCodes("")', expect: [], message: 'No characters, no codes.' },
      { call: 'codesToText([67, 111, 100, 101])', expect: 'Code', message: 'C is 67, o 111, d 100, e 101.' },
      { call: 'codesToText(textToCodes("round trip"))', expect: 'round trip', message: 'There and back again.' },
      { call: 'upperCase("Hello, world 2")', expect: 'HELLO, WORLD 2', message: 'Only small letters change; the comma, space and 2 stay.' },
      { call: 'upperCase("ABC{}")', expect: 'ABC{}', message: 'Capitals stay, and so do { and } (123 and 125), just past z.' },
      { call: 'textToCodes("Aa").map(c => toBase(c, 2, 7))', expect: ['1000001', '1100001'], message: 'A and a differ only in the bit worth 32.' },
      { call: 'digitsToNumber("407")', expect: 407, message: '4, 0, 7 from codes 52, 48, 55.' },
      { call: 'digitsToNumber("0")', expect: 0, message: 'The character 0 is code 48, worth 0.' },
      { call: 'digitsToNumber("")', expect: 0, message: 'No digits: 0.' },
      { call: 'digitsToNumber("65535")', expect: 65535, message: 'Any number of digits.' },
    ],
    tryIt: ['textToCodes("Code")', 'textToCodes("Hi").map(c => toBase(c, 16, 2))', 'codesToText([72, 101, 120])', 'upperCase("from codes up")', 'digitsToNumber("2048") + 1'],
    quiz: [
      { q: 'Why must every machine use the same table of codes?', options: ['Text is stored as numbers; with a different table the same numbers would mean other letters', 'Because the table is fastest', 'To save memory', 'Only printers need it'], answer: 0, why: 'The numbers carry no letters themselves. A message is only readable if the reader looks the numbers up in the same table the writer used.' },
      { q: 'How does upperCase turn a into A?', options: ['It takes away 32, the one bit where they differ', 'It looks the letter up in a list of capitals', 'It adds 32', 'It reverses the bits'], answer: 0, why: 'a is 97 (1100001) and A is 65 (1000001). Clearing the bit worth 32 is the whole change.' },
      { q: 'Why does digitsToNumber subtract 48?', options: ['The character 0 has code 48, so code − 48 is the digit\'s value', 'To make the number smaller', 'Because 48 is a space', 'To change the case'], answer: 0, why: 'The digit characters are codes 48 to 57. Their codes are not their values until 48 is taken away.' },
    ],
    limit: 'Bits now stand for numbers, hex and text. Gates can light lamps for them, but can gates **add** two numbers, the way you add on paper, column by column with a carry?',
  },

  {
    id: 'fcu-1-7-adder', stage: STAGE, num: '1.9', minutes: 40,
    title: 'Adding with gates',
    makes: 'A half adder, a full adder and a multi-bit adder, all made of NAND',
    walk: [
      {"say": "Wires can hold numbers. Can gates add them? Add binary the way you add on paper: right to left, one column at a time. A column of two bits has only four cases.", "ask": {"kind": "choice", "prompt": "What is 1 + 1 in binary?", "options": ["10: write 0 and carry 1", "2", "11"], "answer": "10: write 0 and carry 1", "hint": "Binary has only the digits 0 and 1. Two is written 10.", "why": "Two is 10 in binary, so the column shows 0 and 1 is carried into the next column, as 5 + 5 carries a 1 in decimal."}},
      {"say": "Write the four cases as two tables. The column's digit: 0 + 0 → 0, 0 + 1 → 1, 1 + 0 → 1, 1 + 1 → 0. The carry: 0, 0, 0, 1.", "ask": {"kind": "choice", "prompt": "Which gate's table is the digit column, 0, 1, 1, 0?", "options": ["XOR", "AND", "OR"], "answer": "XOR", "hint": "You built it in 1.4: live when exactly one input is.", "why": "XOR. And the carry, 0, 0, 0, 1, is AND. Two gates that add two bits are called a **half adder**."}},
      {"say": "Half, because every column except the rightmost also gets a carry **in** from the column to its right, so it adds three bits.", "ask": {"kind": "choice", "prompt": "What does 1 + 1 + 1 give in one column?", "options": ["Write 1, carry 1", "Write 0, carry 1", "Write 1, carry 0"], "answer": "Write 1, carry 1", "hint": "Three is 11 in binary.", "why": "Three is 11 in binary: write 1, carry 1. A circuit that adds two bits and a carry in is a **full adder**, made from two half adders."}},
      {"say": "Line up one full adder per column, each one's carry out wired into the next one's carry in.", "ask": {"kind": "choice", "prompt": "Add 0111 and 0001 (7 + 1). What is the result?", "options": ["1000", "0110", "1111"], "answer": "1000", "hint": "The rightmost column is 1 + 1, which carries. Follow the carry left.", "why": "1 + 1 writes 0 and carries; then 1 + 0 + 1 writes 0 and carries; again; then 0 + 0 + 1 writes 1. 1000 is 8: the carry rippled across three columns."}},
      {"say": "Four wires hold 0 to 15. Add 15 + 1 and the carry out of the top column has no wire to go to.", "ask": {"kind": "number", "prompt": "On 4 wires, what does 15 + 1 give?", "answer": 0, "hint": "1111 + 0001 carries out of every column.", "why": "Every column carries, the top carry is lost, and the four wires show 0000. A fixed number of wires can only count so high before wrapping round."}},
      {"say": "Below you build a half adder, a full adder and an adder of any width, every gate in them NAND."},
    ],
    board: [
      `Add binary the way you add on paper: right to left, one column at a time. In one column there are only four cases: 0+0 = 0, 0+1 = 1, 1+0 = 1, and 1+1 = **10**, which is 0 here and 1 **carried** into the next column.

Look at those as two tables. The column's digit is 0, 1, 1, 0: **XOR**, which you built from NAND. The carry is 0, 0, 0, 1: **AND**. Two gates that add two bits are called a **half adder**.`,
      `Half, because every column but the rightmost also gets a carry **in** from the column before. Adding three bits takes two half adders: add A and B, then add the carry-in to that. If either step carried, there's a carry out (they can't both carry). That's a **full adder**.

Line up one full adder per column, each one's carry out wired to the next one's carry in, and you can add numbers of any width. Every gate in it is NAND.`,
    ],
    play: { widget: 'adder', say: 'Set the two numbers\' bits and watch every column add. Step through to see the carry ripple from the rightmost column to the left, one full adder at a time.' },
    predict: { q: 'Add 0111 and 0001 (7 + 1). How many columns produce a carry?', a: 'Three. The rightmost: 1 + 1 = 10, carry. The next: 1 + 0 + carry = 10, carry. The next: 1 + 0 + carry = 10, carry. The last: 0 + 0 + carry = 1. The answer is 1000 (8), and the carry crossed three columns.' },
    pieces: [
      {
        note: 'The half adder is the two tables you just read: XOR for the digit, AND for the carry. Using the NAND-built gates means the whole adder is made of one kind of device.',
        code: `// halfAdder(a, b): one column with no carry in.
// The column's digit has the table 0, 1, 1, 0 (XOR) and
// the carry has 0, 0, 0, 1 (AND). Both built from NAND.
function halfAdder(a, b) {
  return { sum: xorN(a, b), carry: andN(a, b) }
}

// fullAdder(a, b, carryIn): one column with a carry in.
// Add a and b, then add the carry in to that digit. Either
// step can carry, never both, so OR joins the two carries.
function fullAdder(a, b, carryIn) {
  const first = halfAdder(a, b)
  const second = halfAdder(first.sum, carryIn)
  return { sum: second.sum, carry: orN(first.carry, second.carry) }
}`,
      },
      {
        note: 'A loop can count down: `for (let i = list.length - 1; i >= 0; i = i - 1)` visits the last item first. That\'s the order you add columns on paper.',
        code: `// addBits(aBits, bBits): two numbers of the same width,
// most significant bit first. One full adder per column,
// right to left; each carry out is the next carry in.
function addBits(aBits, bBits) {
  const sum = []
  let carry = false // nothing carries into the rightmost
  for (let i = aBits.length - 1; i >= 0; i = i - 1) {
    const column = fullAdder(aBits[i], bBits[i], carry)
    sum.unshift(Number(column.sum))
    carry = column.carry
  }
  return { sum, carry: Number(carry) }
}`,
      },
    ],
    flow: { id: 'ripple', after: 1, say: 'Step through `addBits([0, 1, 1, 1], [0, 0, 0, 1])`: one full adder per column, and the carry ripples left.' },
    turn: {
      know: 'You have `toBits(value, width)` and `fromBits(bits)` from 1.6. An object\'s property is read with a dot: `result.sum`.',
      task: 'Make the adder usable with ordinary numbers: turn them into bits, add them with gates, and turn the result back.',
      needs: [
        'In **codes.js**, write `add(x, y, width)`.',
        'Turn `x` and `y` into `width` bits each, add them with `addBits`, and return the sum as a number.',
        'Drop the final carry: with `width` wires, there\'s nowhere to put it. That\'s why `add(15, 1, 4)` is 0.',
      ],
      hint: '`const result = addBits(toBits(x, width), toBits(y, width))`, then `return fromBits(result.sum)`.',
      solution: `// add(x, y, width): add two numbers using only gates. With
// width wires, a carry out of the last column is lost.
function add(x, y, width) {
  const result = addBits(toBits(x, width), toBits(y, width))
  return fromBits(result.sum)
}`,
    },
    checks: [
      { call: 'halfAdder(1, 1)', expect: { sum: false, carry: true }, message: '1 + 1 = 10: digit 0, carry 1.' },
      { call: 'halfAdder(1, 0)', expect: { sum: true, carry: false }, message: '1 + 0 = 1, no carry.' },
      { call: 'fullAdder(1, 1, 1)', expect: { sum: true, carry: true }, message: '1 + 1 + 1 = 11.' },
      { call: 'fullAdder(1, 0, 1)', expect: { sum: false, carry: true }, message: '1 + 0 + 1 = 10.' },
      { call: 'addBits([0, 1, 1, 1], [0, 0, 0, 1])', expect: { sum: [1, 0, 0, 0], carry: 0 }, message: '7 + 1 = 8: the carry ripples across three columns.' },
      { call: 'addBits([1, 1], [0, 1])', expect: { sum: [0, 0], carry: 1 }, message: '3 + 1 = 4, which needs a third wire: the carry comes out.' },
      { call: 'add(5, 3, 4)', expect: 8, message: '0101 + 0011 = 1000.' },
      { call: 'add(200, 100, 8)', expect: 44, message: '300 doesn\'t fit in 8 bits: 300 − 256 = 44.' },
      { call: 'add(15, 1, 4)', expect: 0, message: '1111 + 0001: the carry falls off the end.' },
    ],
    tryIt: ['add(25, 17, 8)', 'addBits(toBits(9, 4), toBits(9, 4))', 'fullAdder(0, 1, 1)', 'add(255, 1, 8)'],
    quiz: [
      { q: 'Why is a column\'s digit XOR of the two bits?', options: ['Its table is 0, 1, 1, 0: 1 + 1 leaves 0 and carries', 'XOR is the only gate with two inputs', 'Because the carry is AND', 'It is a convention'], answer: 0, why: '0+0 → 0, 0+1 → 1, 1+0 → 1, 1+1 → 0 carry 1. The digit column is exactly XOR.' },
      { q: 'In a full adder, why can the two half adders never both carry?', options: ['If a + b carried, its digit is 0, and 0 + carry-in can\'t carry', 'They are wired in parallel', 'The carry-in is always 0', 'They can: then the carry is 2'], answer: 0, why: 'A carry from the first means a = b = 1 and its digit is 0. Adding one bit to 0 gives at most 1, with no carry.' },
      { q: 'Why do adders this size wrap round, so that 255 + 1 = 0 in 8 bits?', options: ['There are only 8 wires: the carry out of the last column has nowhere to go', 'Gates can\'t count past 255', 'The relays reset', 'It is a bug in addBits'], answer: 0, why: '256 needs a ninth bit. With eight wires, that carry is dropped, which leaves the remainder after 256.' },
    ],
    limit: 'The answer appears column by column: the leftmost column has to **wait** for every carry to its right. Real relays take time to move. What do the outputs say while the carries are still on their way?',
  },

  {
    id: 'fcu-1-8-glitch', stage: STAGE, num: '1.10', minutes: 35,
    title: 'When signals take time: delays and glitches',
    makes: 'Signals as waves over time, gates with delays, and the glitch a delay can cause',
    walk: [
      {"say": "Every lesson so far has pretended a gate answers instantly.", "ask": {"kind": "choice", "prompt": "When current starts in a relay's coil, does its arm move at that same instant?", "options": ["Yes", "No"], "answer": "No", "hint": "Think about what has to happen: the magnet builds, then the arm travels.", "why": "No. The magnet takes time to build and the arm takes time to move. Every real gate has a **delay**."}},
      {"say": "To see delays, describe a signal by its value at each **tick** of time: a list like [0, 1, 1, 0], called a **wave**. A gate with a delay of 1 tick puts out, at each tick, its answer to what it saw one tick earlier.", "ask": {"kind": "choice", "prompt": "The wave [0, 1, 1, 0] goes through a wire with a delay of 1 tick. What comes out?", "options": ["[0, 0, 1, 1]", "[1, 1, 0, 0]", "[0, 1, 1, 0]"], "answer": "[0, 0, 1, 1]", "hint": "Everything arrives one tick late. At the first tick, the old value (0) is still showing.", "why": "Every value shifts one tick later, and the first tick still shows the old settled value: [0, 0, 1, 1]."}},
      {"say": "Here is a circuit that should never light: **A AND NOT A**.", "ask": {"kind": "choice", "prompt": "If gates were instant, could A AND NOT A ever be live?", "options": ["Yes", "No"], "answer": "No", "hint": "Can A be live and dead at the same moment?", "why": "No. A and NOT A are always opposite, so AND never sees both live."}},
      {"say": "Now give the NOT a delay of 2 ticks. A turns on. The AND sees A live at once, but the NOT keeps showing its old answer, **live**, until its arm has moved.", "ask": {"kind": "number", "prompt": "For how many ticks does the AND see both of its inputs live?", "answer": 2, "hint": "For as long as the NOT hasn't caught up.", "why": "For the 2 ticks the NOT is still catching up, both inputs are live and the output flashes on. The longer the delay, the longer the flash."}},
      {"say": "That brief wrong output is a **glitch**, and every real circuit has them. So circuits must either wait until their signals settle, or be built so a glitch can't do harm. Below you write waves, delays, gates over time, and measure a glitch."},
    ],
    board: [
      `Every lesson so far has pretended a gate answers **instantly**. A real relay doesn't: when its coil's current changes, the magnet takes time to build, and the arm takes time to move. Lesson 0.6's chain showed the signal rippling from station to station. Every gate has a **delay**.

To see delays, describe a signal by its value at each **tick** of time: a list like \`[false, false, true, true]\`. Call that a **wave**. A gate with a delay of 2 ticks puts out its answer to the input it saw 2 ticks ago.`,
      `Here is a circuit that should never light: **A AND NOT A**. A thing can't be both live and dead. But wire it. When A turns on, the AND sees A live at once, while the NOT is still putting out its old answer, *live*, until its arm moves. For a moment both of AND's inputs are live, and the output **flashes**.

That brief wrong output is a **glitch**. Every real circuit has them. So circuits must either wait until things settle, or be built so a glitch can't do harm. That's where the next stage begins.`,
    ],
    play: { widget: 'glitch', say: 'Change the NOT gate\'s delay and watch the timing diagram: A, NOT A arriving late, and the AND\'s output. Step tick by tick to see the moment both inputs are live.' },
    predict: { q: 'A switches from dead to live at tick 4. The NOT takes 3 ticks. For how many ticks is A AND NOT A live?', a: '3. From tick 4, A is live, and the NOT still shows its answer from before tick 4 (live) until tick 7. The glitch lasts as long as the NOT\'s delay.' },
    pieces: [
      {
        note: '`.map((value, t) => ...)` gives the function each item\'s position as its second argument: here, the tick. Before a delayed gate has seen the first input for long enough, assume it had been settled on that first input.',
        code: `// A wave: a signal's value at each tick of time, as a list
// of booleans. delay(wave, ticks): the same wave, late. At
// tick t, a gate with this delay shows what it saw at tick
// t - ticks; before tick 0 we assume the input had been
// steady at its first value, so the output had settled.
function delay(wave, ticks) {
  return wave.map((_, t) => wave[Math.max(0, t - ticks)])
}

// notWave(wave, ticks): a NOT gate taking ticks to answer:
// its rule applied at each tick, then delayed.
function notWave(wave, ticks) {
  return delay(wave.map(v => NOT(v)), ticks)
}

// andWave(x, y, ticks): an AND gate on two waves.
function andWave(x, y, ticks) {
  return delay(x.map((v, t) => AND(v, y[t])), ticks)
}`,
      },
    ],
    flow: { id: 'glitch', after: 0, say: 'Step through A AND NOT A, tick by tick, with the NOT taking 2 ticks.' },
    turn: {
      know: 'A wave can be built from a rule for each tick: `[0, 1, 2].map(t => t >= 1)` is `[false, true, true]`. To count the `true`s in a list: `list.filter(v => v).length`.',
      task: 'Measure the glitch: how long A AND NOT A stays live when A switches on, for a NOT gate of a given delay.',
      needs: [
        'In **codes.js**, write `glitchLength(notTicks)`.',
        'Make a wave A of 12 ticks that is dead for ticks 0–3 and live from tick 4 on.',
        'Feed A and `notWave(A, notTicks)` into `andWave` with no delay of its own (0 ticks), and return how many ticks the output is live.',
      ],
      hint: '`const a = Array.from({ length: 12 }, (_, t) => t >= 4)` makes the wave. Then `andWave(a, notWave(a, notTicks), 0).filter(v => v).length`.',
      solution: `// glitchLength(notTicks): A switches on at tick 4. How many
// ticks does A AND NOT A wrongly stay live?
function glitchLength(notTicks) {
  const a = Array.from({ length: 12 }, (_, t) => t >= 4)
  const out = andWave(a, notWave(a, notTicks), 0)
  return out.filter(v => v).length
}`,
    },
    checks: [
      { call: 'delay([false, true, true, false], 1)', expect: [false, false, true, true], message: 'Everything one tick late; the first tick holds the settled value.' },
      { call: 'delay([true, false], 0)', expect: [true, false], message: 'No delay: the same wave.' },
      { call: 'notWave([false, true, true, true], 2)', expect: [true, true, true, false], message: 'The NOT answers the change two ticks late.' },
      { call: 'andWave([true, true], [false, true], 0)', expect: [false, true], message: 'AND, tick by tick.' },
      { call: 'glitchLength(0)', expect: 0, message: 'An instant NOT: A AND NOT A is never live.' },
      { call: 'glitchLength(1)', expect: 1, message: 'One tick of delay: a one-tick glitch.' },
      { call: 'glitchLength(3)', expect: 3, message: 'The glitch lasts as long as the NOT is late.' },
    ],
    tryIt: ['glitchLength(5)', 'notWave([false, false, true, true, true], 1)', 'delay([true, false, true, false], 2)'],
    quiz: [
      { q: 'Why does A AND NOT A light at all, if A can\'t be both live and dead?', options: ['The NOT shows its old answer until its arm moves, so for a moment AND sees two live inputs', 'The battery surges', 'AND is faulty', 'Because of the wire\'s resistance'], answer: 0, why: 'Logically the inputs are always opposite. In time, the NOT\'s answer arrives late, and in that gap both are live.' },
      { q: 'What does delay assume before the first tick?', options: ['The input had been steady at its first value, so the output had settled on it', 'The output was dead', 'The output was live', 'Nothing: it errors'], answer: 0, why: 'wave[Math.max(0, t − ticks)] reads the first value for every early tick: the circuit had been sitting on that input.' },
      { q: 'What is the honest way to read a circuit\'s answer, given glitches?', options: ['Wait until every change has had time to pass through, then read it', 'Read it as fast as possible', 'Add more NOT gates', 'Glitches can\'t be avoided, so ignore them'], answer: 0, why: 'Once the slowest path has settled, the outputs are right. Waiting a fixed time before reading is the idea behind a clock, in stage 2.' },
    ],
    limit: 'Every circuit in this stage forgets: take the inputs away and the output goes. What if a gate\'s output were wired back into its **own** input? Could a circuit **remember**? That is stage 2.',
  },
]
