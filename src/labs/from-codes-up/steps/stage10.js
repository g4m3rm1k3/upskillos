// Stage 8: Networks. How do machines talk when messages can be lost? Frames with a checksum; a wire that
// drops and repeats frames, driven by a seeded random number generator so every run can be replayed;
// sequence numbers, acknowledgements and retries; routes through a graph of machines found by
// breadth-first search; a sliding window; and a server that does each request exactly once.

const STAGE = 'Stage 8 · Networks'

const G = '{ A: ["B", "C"], B: ["A", "D"], C: ["A", "D", "E"], D: ["B", "C", "F"], E: ["C", "F"], F: ["D", "E"] }'
const ITEMS = '["h", "e", "l", "l", "o"]'

export const stage10 = [
  {
    id: 'fcu-8-1-frames', stage: STAGE, num: '8.1', minutes: 30,
    title: 'Frames: a message that can tell it was damaged',
    makes: 'A frame with a sequence number and a checksum, and a test that catches damage',
    walk: [
      {"say": "**On your machine.** This lab began with bits sent as pulses down a wire: Morse and the telegraph, repeated by relays, in stage 0. A network is many such wires between machines like the one you built. Arriving bytes reach the processor the way your keyboard's codes did in 4.17, one word at a time in a word the device writes.", "ask": {"kind": "number", "prompt": "A byte is 8 bits and your machine's word is 12. How many bits of the word are left over when one byte arrives in it?", "answer": 4, "hint": "12 − 8.", "why": "4 bits spare, the same as when a character code (1.8) sat in a word."}},
      {"say": "A wire between two machines carries bits, and noise can flip any of them. So data is sent in **frames**: a sequence number, the data bytes, and a **checksum**, a number computed from the data. The receiver computes it again from what arrived.", "ask": {"kind": "choice", "prompt": "The checksum the receiver computes differs from the one in the frame. What does that mean?", "options": ["The frame was damaged, so it is thrown away", "The sender made a mistake", "Nothing"], "answer": "The frame was damaged, so it is thrown away", "hint": "Both ends compute it the same way from the same data.", "why": "If the data arrived intact, the two would match. A mismatch means something changed on the way."}},
      {"say": "A plain sum of the bytes is a weak checksum.", "ask": {"kind": "choice", "prompt": "The bytes 10, 20 arrive swapped as 20, 10. Does a plain sum notice?", "options": ["No: the sum is 30 either way", "Yes"], "answer": "No: the sum is 30 either way", "hint": "Add them both ways round.", "why": "Addition doesn't care about order, so a swap slips through. Our checksum weights each byte by its position: byte 0 × 1 + byte 1 × 2 + …, mod 251, so a swap changes it."}},
      {"say": "251 is prime, which spreads the results evenly, the same reason the hash table used a prime size. A checksum says that something changed, not which bit; real networks use stronger codes built on the same idea. Below you make frames, check them and flip bits to test."},
    ],
    board: [
      `A wire between two machines carries bits, like the telegraph of stage 0, and noise can flip any of them. A machine sends data in **frames**: a sequence number (which frame this is), the data bytes, and a **checksum**, a number computed from the data. The receiver computes the checksum again from what arrived; if it differs from the one in the frame, the frame was damaged, and it is thrown away.

The checksum here weights each byte by its position: \`(sum + byte × (position + 1)) mod 251\`. A plain sum would miss two bytes swapped; the weights catch that. 251 is prime, which spreads the results evenly, the same reason the hash table of 5.4 used a prime size.`,
      `A checksum can't say **which** bit flipped, only that something did, and a few damages can cancel out by chance. Real networks use stronger codes (CRCs) built from the same idea: a number computed from the data, sent with it.`,
    ],
    play: { widget: 'frames', say: 'A frame and its checksum. Click a bit to flip it, or swap two bytes, and watch the receiver\'s check. Step through the checksum byte by byte.' },
    predict: { q: 'The data is [10, 20]. What is the checksum? And if the bytes are swapped to [20, 10]?', a: '10 × 1 + 20 × 2 = 50. Swapped: 20 × 1 + 10 × 2 = 40. The checksums differ, so the swap is caught; a plain sum (30 both times) would miss it.' },
    pieces: [
      {
        note: 'A frame is an object; the checksum is computed when it is made. flipBit returns a damaged copy, as noise would.',
        code: `// checksum(data): each byte weighted by its position, mod 251.
function checksum(data) {
  let sum = 0
  data.forEach((byte, i) => { sum = (sum + byte * (i + 1)) % 251 })
  return sum
}

// makeFrame(seq, data): a frame as the sender builds it.
function makeFrame(seq, data) {
  return { seq, data: [...data], sum: checksum(data) }
}

// flipBit(frame, i, bit): a copy with one bit of byte i flipped.
function flipBit(frame, i, bit) {
  const data = [...frame.data]
  data[i] = data[i] ^ (1 << bit) // ^ flips: 1 where they differ
  return { ...frame, data }
}`,
      },
    ],
    flow: { id: 'frameOk', after: 0, say: 'Step through the receiver\'s check: compute the checksum again, compare.' },
    turn: {
      know: 'The receiver trusts nothing in the frame but checks it: the data must give the checksum the frame carries.',
      task: 'Write the receiver\'s check.',
      needs: [
        'In **codes.js**, write `frameOk(frame)`.',
        'Return true if `checksum(frame.data)` equals `frame.sum`, otherwise false.',
      ],
      hint: '`return checksum(frame.data) === frame.sum`.',
      solution: `// frameOk(frame): does the data still give the checksum the
// sender computed? If not, it was damaged on the way.
function frameOk(frame) {
  return checksum(frame.data) === frame.sum
}`,
    },
    checks: [
      { call: 'frameOk(makeFrame(0, [10, 20]))', expect: true, message: 'An undamaged frame passes.' },
      { call: 'frameOk(flipBit(makeFrame(0, [10, 20]), 1, 3))', expect: false, message: 'One flipped bit is caught.' },
      { call: 'frameOk({ seq: 0, data: [20, 10], sum: checksum([10, 20]) })', expect: false, message: 'Swapped bytes are caught.' },
      { call: '[0, 1, 2, 3, 4, 5, 6, 7].every(b => !frameOk(flipBit(makeFrame(3, [72, 105, 33]), 2, b)))', expect: true, message: 'Every single-bit flip in a byte is caught.' },
    ],
    tryIt: ['makeFrame(0, [72, 105])', 'flipBit(makeFrame(0, [72, 105]), 0, 0)'],
    quiz: [
      { q: 'Why does the checksum weight bytes by position?', options: ['So that swapping two bytes changes it; a plain sum would not', 'To make it bigger', 'For speed', 'It doesn\'t matter'], answer: 0, why: '10 then 20 gives 50, 20 then 10 gives 40: the order shows.' },
      { q: 'What does the receiver do with a damaged frame?', options: ['Throws it away; the sender will have to send it again', 'Repairs it', 'Uses it anyway', 'Sends it back'], answer: 0, why: 'A checksum detects damage but can\'t repair it.' },
      { q: 'Can a checksum miss damage?', options: ['Yes: several changes can by chance give the same checksum', 'Never', 'Only one-bit flips', 'Only at the start'], answer: 0, why: 'There are only 251 possible checksums, and many more possible damages.' },
    ],
    limit: 'A damaged frame is thrown away, so it is as good as lost. Wires also lose frames outright, and sometimes deliver one twice. A test needs a wire that does that the same way every time.',
  },

  {
    id: 'fcu-8-2-wire', stage: STAGE, num: '8.2', minutes: 30,
    title: 'A lossy wire you can replay',
    makes: 'A wire that drops and repeats frames, from a seeded random generator',
    walk: [
      {"say": "To test a protocol against loss, the loss must be **repeatable**: a bug that appears once in a thousand runs has to be replayed to be fixed. So the wire's randomness comes from a rule: s becomes s × 16807 mod 2147483647. The numbers look random, but the same starting number, the **seed**, always gives the same sequence.", "ask": {"kind": "number", "prompt": "With seed 1, what is the next number?", "answer": 16807, "hint": "1 × 16807, mod a much bigger number.", "why": "16807. Divide by 2147483647 for a number between 0 and 1."}},
      {"say": "Each frame draws one number: below the loss rate, the frame is lost. A frame that gets through draws again: below the repeat rate, it is delivered twice.", "ask": {"kind": "choice", "prompt": "Two runs with seed 42 and the same rates. Do they lose the same frames?", "options": ["Yes, exactly the same", "No, different ones"], "answer": "Yes, exactly the same", "hint": "Same seed, same sequence.", "why": "Same seed, same numbers, same losses: a failure can be replayed as often as needed. This is a **pseudo-random generator**."}},
      {"say": "Below you build the generator and a lossy wire with it."},
    ],
    board: [
      `To test a protocol against loss, the loss has to be **repeatable**: a bug that appears once in a thousand runs must be replayed to be fixed. So the wire's "randomness" comes from a **pseudo-random generator**: a rule that turns one number into the next, \`s = s × 16807 mod 2147483647\`. The numbers look random, but the same **seed** (starting number) always gives the same sequence. Divide by 2147483647 to get a number between 0 and 1.

Each frame draws one number: below the loss rate, the frame is lost. A frame that gets through draws again: below the repeat rate, it is delivered twice.`,
      `16807 and 2147483647 (a prime, 2³¹ − 1) are the classic "minimal standard" generator. Every product stays below 2⁵³, so JavaScript's numbers hold it exactly.`,
    ],
    play: { widget: 'wire', say: 'Frames going down a wire. Change the seed and the loss rate; the same seed always gives the same losses. Step frame by frame and see each draw.' },
    predict: { q: 'With loss 0 and repeat 0, what arrives? With loss 1?', a: 'Loss 0: every frame, once, in order. Loss 1: nothing, because every draw is below 1.' },
    pieces: [
      {
        note: 'The wire keeps its generator\'s state inside: each call to draw moves it on. That makes the wire an object with behaviour, like the processes of stage 6.',
        code: `// makeWire(seed, loss, repeat): a wire whose losses come from
// a seeded generator, so a run can be replayed exactly.
function makeWire(seed, loss, repeat) {
  let s = seed
  const draw = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647 // between 0 and 1
  }
  return {
    pass: () => draw() >= loss, // survives this trip?
    again: () => draw() < repeat, // delivered twice?
  }
}`,
      },
    ],
    flow: { id: 'transmit', after: 0, say: 'Step frames down the wire: each one draws to survive, then draws to be repeated.' },
    turn: {
      know: 'Call `wire.pass()` once per frame; if it survives, deliver it, then call `wire.again()` once: if true, deliver it a second time. Calling them in exactly this order keeps runs repeatable.',
      task: 'Write the transmission.',
      needs: [
        'In **codes.js**, write `transmit(wire, frames)`.',
        'For each frame: skip it if `wire.pass()` is false; otherwise add it to the result, and add it again if `wire.again()` is true.',
        'Return the list of frames that arrived.',
      ],
      hint: '`const out = []; for (const f of frames) { if (!wire.pass()) continue; out.push(f); if (wire.again()) out.push(f) } return out`.',
      solution: `// transmit(wire, frames): what arrives at the other end.
function transmit(wire, frames) {
  const out = []
  for (const f of frames) {
    if (!wire.pass()) continue // lost
    out.push(f)
    if (wire.again()) out.push(f) // repeated
  }
  return out
}`,
    },
    checks: [
      { call: `transmit(makeWire(1, 0, 0), ${ITEMS})`, expect: ['h', 'e', 'l', 'l', 'o'], message: 'No loss: everything, once.' },
      { call: `transmit(makeWire(1, 1, 0), ${ITEMS})`, expect: [], message: 'Loss 1: nothing.' },
      { call: `transmit(makeWire(31337, 0.3, 0.2), ${ITEMS})`, expect: ['e', 'l', 'l', 'o', 'o'], message: 'Seed 31337: h lost, o repeated.' },
      { call: `JSON.stringify(transmit(makeWire(42, 0.3, 0.3), ${ITEMS})) === JSON.stringify(transmit(makeWire(42, 0.3, 0.3), ${ITEMS}))`, expect: true, message: 'The same seed replays the same run.' },
    ],
    tryIt: [`transmit(makeWire(3, 0.5, 0), ${ITEMS})`, `transmit(makeWire(5, 0, 1), ${ITEMS})`],
    quiz: [
      { q: 'Why use a seeded generator instead of true randomness?', options: ['The same seed replays the same losses, so a failure can be reproduced and fixed', 'It is more random', 'It is faster', 'True randomness doesn\'t exist'], answer: 0, why: 'Tests must be repeatable.' },
      { q: 'What does the seed decide?', options: ['The whole sequence of draws, and so every loss and repeat', 'Only the first frame', 'The loss rate', 'Nothing'], answer: 0, why: 'Each number comes from the one before; the seed is the first.' },
      { q: 'Why must pass and again be called in a fixed order?', options: ['Each call uses up a draw; a different order would give a different run', 'For speed', 'JavaScript requires it', 'It doesn\'t matter'], answer: 0, why: 'The sequence is fixed, so which call gets which draw must be too.' },
    ],
    limit: 'Frames go missing and arrive twice. The sender can\'t see what arrived, unless the receiver says so.',
  },

  {
    id: 'fcu-8-3-acks', stage: STAGE, num: '8.3', minutes: 40,
    title: 'Acknowledgements, retries and duplicates',
    makes: 'Stop-and-wait: send, wait for the acknowledgement, retry; the receiver ignores repeats',
    walk: [
      {"say": "Frames get lost. The receiver answers each frame it accepts with an **acknowledgement**: \"got number 3\". The sender sends frame 3 and waits.", "ask": {"kind": "choice", "prompt": "No ack comes back in time. What should the sender do?", "options": ["Send frame 3 again", "Move on to frame 4", "Give up"], "answer": "Send frame 3 again", "hint": "It doesn't know whether 3 arrived.", "why": "Without an ack it must assume 3 was lost and resend it. This is **stop-and-wait**."}},
      {"say": "But the ack itself can be lost. Then frame 3 did arrive, and the sender sends it again anyway.", "ask": {"kind": "choice", "prompt": "How does the receiver avoid using frame 3 twice?", "options": ["It remembers which number it expects next, acks an older number again, but doesn't use it", "It can't tell", "It uses every frame"], "answer": "It remembers which number it expects next, acks an older number again, but doesn't use it", "hint": "What is the sequence number for?", "why": "Expecting 4, it sees 3 again: it acks it (so the sender moves on) but throws the copy away."}},
      {"say": "With no loss, 5 items take 5 sends. Every loss costs a resend. Below you write the sender and receiver, and count sends."},
    ],
    board: [
      `The receiver answers each frame it accepts with an **acknowledgement** (an ack): "got number 3". The sender sends frame 3 and waits. If the ack comes back, it moves on to 4. If nothing comes back in time, it sends 3 **again**. This is **stop-and-wait**.

But the ack can be lost too. Then frame 3 did arrive, and the sender sends it again anyway. The receiver must not accept it twice. That is what the sequence number is for: the receiver remembers which number it expects next, and a frame with an older number is acknowledged again but not used.`,
      `In this lesson one trip of the wire is one \`wire.pass()\`: the frame's trip, then, if it arrived, the ack's trip back. \`sends\` counts every transmission, retries included.`,
    ],
    play: { widget: 'acks', say: 'A sender and a receiver with a lossy wire between them. Step through: frames out, acks back, losses, retries, and duplicates ignored.' },
    predict: { q: 'Frame 0 arrives, but its ack is lost. What does the sender do, and what does the receiver do with the second copy?', a: 'The sender hears nothing, so it sends frame 0 again. The receiver already has 0 and expects 1, so it ignores the data but sends the ack again.' },
    pieces: [],
    flow: { id: 'stopWait', after: 0, say: 'Step through stop-and-wait: send, ack or not, retry or move on.' },
    turn: {
      know: 'The receiver\'s state is the list `got`; the number it expects next is `got.length`. For each seq: loop: count a send; the frame arrives if `wire.pass()`; if it arrives and seq is the one expected, push the item; the ack returns if the frame arrived and `wire.pass()` again; when the ack returns, go on to the next seq.',
      task: 'Write stop-and-wait.',
      needs: [
        'In **codes.js**, write `sendReliable(wire, items)`.',
        'Send each item in turn, retrying until its ack comes back.',
        'The receiver adds an item only if its seq equals `got.length`.',
        'Return `{ got, sends }`.',
      ],
      hint: '`for (let seq = 0; seq < items.length; seq++) { while (true) { sends++; const arrived = wire.pass(); if (arrived && seq === got.length) got.push(items[seq]); if (arrived && wire.pass()) break } }`.',
      solution: `// sendReliable(wire, items): stop-and-wait. Each frame is sent
// until its ack comes back; repeats are not used twice.
function sendReliable(wire, items) {
  const got = [] // the receiver's copy
  let sends = 0
  for (let seq = 0; seq < items.length; seq++) {
    while (true) {
      sends = sends + 1
      const arrived = wire.pass()
      // the receiver takes only the seq it expects
      if (arrived && seq === got.length) got.push(items[seq])
      const acked = arrived && wire.pass() // the ack's trip
      if (acked) break
    }
  }
  return { got, sends }
}`,
    },
    checks: [
      { call: `sendReliable(makeWire(1, 0, 0), ${ITEMS})`, expect: { got: ['h', 'e', 'l', 'l', 'o'], sends: 5 }, message: 'No loss: one send each.' },
      { call: `sendReliable(makeWire(7, 0.3, 0), ${ITEMS}).got`, expect: ['h', 'e', 'l', 'l', 'o'], message: 'With loss: everything, once, in order.' },
      { call: `sendReliable(makeWire(7, 0.3, 0), ${ITEMS}).sends`, expect: 9, message: 'Retries cost sends: 9 for 5 items.' },
      { call: `sendReliable(makeWire(11, 0.5, 0), ${ITEMS}).got.join("")`, expect: 'hello', message: 'Half lost: still exactly hello.' },
    ],
    tryIt: [`sendReliable(makeWire(11, 0.5, 0), ${ITEMS})`, `sendReliable(makeWire(2, 0.8, 0), ["x"])`],
    quiz: [
      { q: 'Why does the receiver need sequence numbers?', options: ['A lost ack makes the sender repeat a frame; the number shows it is a repeat', 'To sort frames', 'For the checksum', 'It doesn\'t'], answer: 0, why: 'Without them, a repeated "l" would make "helllo".' },
      { q: 'Why acknowledge a repeated frame again?', options: ['Its first ack was lost, and the sender is still waiting for one', 'Politeness', 'To count frames', 'It shouldn\'t'], answer: 0, why: 'Otherwise the sender would retry for ever.' },
      { q: 'What does stop-and-wait waste?', options: ['Time: only one frame is ever on its way, so the wire sits idle during each round trip', 'Memory', 'Sequence numbers', 'Nothing'], answer: 0, why: 'The sliding window of 8.5 fixes this.' },
    ],
    limit: 'Two machines can talk reliably over one wire. A network has many machines, and a message must find its way through several wires.',
  },

  {
    id: 'fcu-8-4-routing', stage: STAGE, num: '8.4', minutes: 40,
    title: 'Routing: finding a way through the network',
    makes: 'Breadth-first search for the fewest hops, and the next hop each machine forwards to',
    walk: [
      {"say": "A network is a **graph**: machines are nodes, wires are edges. A message from A to F hops from machine to machine. A's neighbours are B and C; B's are A and D; C's are A, D and E; D's are B, C and F; E's are C and F.", "ask": {"kind": "number", "prompt": "What is the fewest number of hops from A to F?", "answer": 3, "hint": "Try A → B → D → F.", "why": "3 hops, A → B → D → F (or A → C → E → F). No 2-hop route exists, since neither B nor C touches F."}},
      {"say": "**Breadth-first search** finds the fewest hops for every machine: visit A's neighbours (1 hop), then their unvisited neighbours (2 hops), and so on, remembering for each machine the one it was reached **from**, its parent. A queue keeps the order: first in, first out.", "ask": {"kind": "choice", "prompt": "Why does breadth-first search find the fewest hops?", "options": ["It finishes every machine at 1 hop before any at 2, so the first time it reaches a machine is by a shortest route", "It tries every path", "It's luck"], "answer": "It finishes every machine at 1 hop before any at 2, so the first time it reaches a machine is by a shortest route", "hint": "In what order are machines visited?", "why": "Machines are reached in order of distance, so the first route found to each is a shortest one."}},
      {"say": "No machine needs the whole path. Each keeps a **routing table**: for each destination, the neighbour to forward to, the **next hop**. The internet works this way. Below you write breadth-first search and the next hop."},
    ],
    board: [
      `A network is a **graph**: machines are nodes, wires are edges. Write it as each machine's list of neighbours. A message from A to F must hop from machine to machine. The fewest hops is found by **breadth-first search**: visit A's neighbours (1 hop), then their unvisited neighbours (2 hops), and so on, remembering for each machine the one it was reached **from**. A queue keeps the order: first in, first out.

The machine remembered as "reached from" is its **parent**. Walk back from F through parents to A, and you have a shortest path.`,
      `No machine needs the whole path. Each keeps a **routing table**: for each destination, the neighbour to forward to, the **next hop**. A message goes one hop, and that machine looks up its own table. The internet works this way, with tables built by machines telling their neighbours what they can reach.`,
    ],
    play: { widget: 'routing', say: 'A network of six machines. Pick the source and destination and step through the search, ring by ring. Cut a wire and watch the route change.' },
    predict: { q: 'In the network A–B, A–C, B–D, C–D, C–E, D–F, E–F: how many hops from A to F, and what is A\'s next hop?', a: 'Three hops, for example A, B, D, F or A, C, E, F. Breadth-first search reaches B before C (B is listed first), so its path is A, B, D, F and the next hop is B.' },
    pieces: [
      {
        note: 'bfs gives, for every machine it reached, its distance and its parent. `queue.shift()` takes the first item off the front.',
        code: `// bfs(graph, start): hops from start, and each machine's parent.
function bfs(graph, start) {
  const dist = { [start]: 0 }
  const parent = { [start]: null }
  const queue = [start]
  while (queue.length > 0) {
    const node = queue.shift() // first in, first out
    for (const next of graph[node]) {
      if (next in dist) continue // already reached
      dist[next] = dist[node] + 1
      parent[next] = node
      queue.push(next)
    }
  }
  return { dist, parent }
}`,
      },
    ],
    flow: { id: 'nextHop', after: 0, say: 'Step through finding the next hop: search, then walk back from the destination.' },
    turn: {
      know: 'From `to`, follow `parent` back until the machine whose parent is `from`: that is the next hop. If `to` was never reached, there is no route: return null. If `to` is `from`, return from.',
      task: 'Write the next-hop lookup.',
      needs: [
        'In **codes.js**, write `nextHop(graph, from, to)`.',
        'Run bfs from `from`. If `to` isn\'t in its parent table, return null; if `to === from`, return from.',
        'Walk back from `to` until the parent is `from`, and return that machine.',
      ],
      hint: '`let at = to; while (parent[at] !== from) at = parent[at]; return at`.',
      solution: `// nextHop(graph, from, to): the neighbour of from on a
// shortest path to to, or null if to can't be reached.
function nextHop(graph, from, to) {
  const { parent } = bfs(graph, from)
  if (!(to in parent)) return null // no route
  if (to === from) return from
  let at = to
  while (parent[at] !== from) at = parent[at] // walk back
  return at
}`,
    },
    checks: [
      { call: `nextHop(${G}, "A", "F")`, expect: 'B', message: 'A forwards to B.' },
      { call: `bfs(${G}, "A").dist.F`, expect: 3, message: 'Three hops (this tests bfs, which is given; nextHop is next).' },
      { call: `nextHop(${G}, "E", "B")`, expect: 'C', message: 'E reaches B through C.' },
      { call: `nextHop(${G}, "D", "D")`, expect: 'D', message: 'Already there.' },
      { call: 'nextHop({ A: ["B"], B: ["A"], C: [] }, "A", "C")', expect: null, message: 'C is cut off: no route.' },
      { call: `["B", "C", "D", "E", "F"].map(to => nextHop(${G}, "A", to))`, expect: ['B', 'C', 'B', 'C', 'B'], message: 'A\'s routing table.' },
    ],
    tryIt: [`bfs(${G}, "F")`, `nextHop(${G}, "F", "A")`],
    quiz: [
      { q: 'Why does breadth-first search find the fewest hops?', options: ['It reaches every machine at distance 1 before any at distance 2, and so on', 'It tries every path', 'It is random', 'It doesn\'t'], answer: 0, why: 'The queue keeps the rings in order, so the first time a machine is reached is by a shortest path.' },
      { q: 'What does a routing table hold?', options: ['For each destination, the neighbour to forward to', 'Every path', 'The whole graph', 'Only the neighbours'], answer: 0, why: 'Each machine only decides the next hop.' },
      { q: 'What happens when a wire is cut?', options: ['The search finds another shortest path if there is one, and the tables change', 'Messages are lost for ever', 'Nothing', 'The network stops'], answer: 0, why: 'Routes are recomputed from the graph as it is now.' },
    ],
    limit: 'Messages can now cross the network reliably. But stop-and-wait sends one frame per round trip, and a round trip across the world takes a tenth of a second.',
  },

  {
    id: 'fcu-8-5-window', stage: STAGE, num: '8.5', minutes: 40,
    title: 'A sliding window: many frames in flight',
    makes: 'Go-back-N: up to w frames per round trip, with one cumulative ack',
    walk: [
      {"say": "Stop-and-wait sends one frame per round trip. Across an ocean a round trip is a long time.", "ask": {"kind": "number", "prompt": "20 frames with stop-and-wait and no loss: how many round trips?", "answer": 20, "hint": "One frame per trip.", "why": "20 trips, almost all of it waiting."}},
      {"say": "So send several frames without waiting: up to a **window** of w per round trip. The receiver accepts them in order and sends one **cumulative ack**, \"I have everything before n\".", "ask": {"kind": "number", "prompt": "20 frames, a window of 4, no loss: how many round trips?", "answer": 5, "hint": "4 frames per trip.", "why": "20 ÷ 4 = 5 trips."}},
      {"say": "After the first frame lost in a trip, the receiver discards the rest of that trip; the sender's ack tells it where to start again.", "ask": {"kind": "choice", "prompt": "The ack says \"everything before 6\". Where does the next trip start?", "options": ["At frame 6", "At frame 0", "After the last frame sent"], "answer": "At frame 6", "hint": "Everything before 6 is safe.", "why": "The window slides to 6 and resends from there: **go-back-N**. TCP, which carries web pages, uses a window like this."}},
      {"say": "With no loss, n items take about n ÷ w round trips instead of n, and TCP grows its window while nothing is lost. Below you write the windowed sender with its cumulative acks and measure the round trips."},
    ],
    board: [
      `Send several frames without waiting: up to a **window** of w. Here time goes in **round trips**: in each trip the sender sends frames base, base + 1, …, up to w of them. The receiver accepts them in order: each one that arrives and is the next expected is taken; after the first one lost, it discards the rest of that trip (it would have to hold them out of order otherwise). It then sends one **cumulative ack**, "I have everything before n".

If that ack gets back, the sender's base jumps to n: the window **slides**. If the ack is lost, the sender sends from the same base again, and the receiver ignores what it already has. This is **go-back-N**.`,
      `With no loss, n items take about n / w round trips instead of n. TCP, which carries web pages, uses a window like this, and grows it while nothing is lost.`,
    ],
    play: { widget: 'window', say: 'The window sliding over the items. Change the window size and the loss; step round trip by round trip. The chart counts round trips against window size.' },
    predict: { q: '20 items, no loss. How many round trips with a window of 1, of 4, of 20?', a: '20, 5 and 1. Each trip carries a full window.' },
    pieces: [],
    flow: { id: 'goBackN', after: 0, say: 'Step through one round trip of go-back-N.' },
    turn: {
      know: 'Keep `base` (the sender\'s first unacked item) and `got` (the receiver\'s list). Each trip: count it; for each i from base while i < base + w and i < n: if `wire.pass()` and `i === got.length`, take it; if it was lost, stop this trip\'s sending (break). Then the ack: if `wire.pass()`, set `base = got.length`. Repeat while base < n.',
      task: 'Write go-back-N.',
      needs: [
        'In **codes.js**, write `windowSend(wire, items, w)`.',
        'Run round trips until base reaches `items.length`, as described.',
        'Return `{ got, trips }`.',
      ],
      hint: 'Inside the trip loop: `for (let i = base; i < base + w && i < items.length; i++) { if (!wire.pass()) break; if (i === got.length) got.push(items[i]) }`, then the ack.',
      solution: `// windowSend(wire, items, w): go-back-N. Each round trip sends
// up to w frames from base; one cumulative ack slides the window.
function windowSend(wire, items, w) {
  const got = []
  let base = 0
  let trips = 0
  while (base < items.length) {
    trips = trips + 1
    for (let i = base; i < base + w && i < items.length; i++) {
      if (!wire.pass()) break // lost: the rest are discarded
      if (i === got.length) got.push(items[i]) // in order only
    }
    if (wire.pass()) base = got.length // the ack got back
  }
  return { got, trips }
}`,
    },
    checks: [
      { call: 'windowSend(makeWire(1, 0, 0), Array.from({ length: 20 }, (_, i) => i), 4).trips', expect: 5, message: 'No loss, window 4: 5 trips.' },
      { call: 'windowSend(makeWire(1, 0, 0), Array.from({ length: 20 }, (_, i) => i), 1).trips', expect: 20, message: 'Window 1 is stop-and-wait.' },
      { call: `windowSend(makeWire(7, 0.2, 0), ${ITEMS}, 3).got.join("")`, expect: 'hello', message: 'With loss: still in order, once.' },
      { call: '(w => [1, 4, 16].map(n => windowSend(makeWire(9, 0.1, 0), Array.from({ length: 40 }, (_, i) => i), n).trips))()', expect: [43, 12, 6], message: 'Bigger windows, fewer trips, even with loss.' },
    ],
    tryIt: [`windowSend(makeWire(7, 0.2, 0), ${ITEMS}, 3)`, 'windowSend(makeWire(3, 0.5, 0), [1, 2, 3, 4, 5, 6], 6)'],
    quiz: [
      { q: 'Why does a window speed things up?', options: ['Several frames travel in each round trip, instead of one', 'Frames get smaller', 'The wire gets faster', 'Fewer acks are lost'], answer: 0, why: 'Round trips, not frames, are the slow part.' },
      { q: 'What does a cumulative ack say?', options: ['Everything before n has arrived', 'Frame n arrived', 'Frame n was lost', 'The window size'], answer: 0, why: 'One ack covers the whole trip.' },
      { q: 'Why does go-back-N discard frames after a lost one?', options: ['The receiver only takes frames in order, so it doesn\'t have to hold any', 'They are damaged', 'To save the wire', 'It doesn\'t'], answer: 0, why: 'Simple receivers; the cost is resending those frames.' },
    ],
    limit: 'Data arrives exactly once. But a request to a server is different: if the reply is lost, the client asks again, and a server that does the request twice can take money twice.',
  },

  {
    id: 'fcu-8-6-gate', stage: STAGE, num: '8.6', minutes: 35,
    title: 'Gate: a request done exactly once',
    makes: 'A server that remembers each request\'s id, so a retried request isn\'t done twice',
    walk: [
      {"say": "A client asks a server to \"add 5 to a\", and the server replies with the new balance. The reply can be lost, so the client **retries** until a reply arrives.", "ask": {"kind": "number", "prompt": "The server does every request it receives. Two replies are lost, so the request arrives three times. a started at 0: what is it now?", "answer": 15, "hint": "Each arrival adds 5.", "why": "15, not 5: the retries did the work again."}},
      {"say": "The cure is the receiver's trick from 8.3, one level up. Each request carries an **id**.", "ask": {"kind": "choice", "prompt": "What should the server do with a request whose id it has already done?", "options": ["Not do it again; send back the reply it remembered", "Do it again", "Ignore it with no reply"], "answer": "Not do it again; send back the reply it remembered", "hint": "The client still needs a reply.", "why": "It returns the remembered reply, so the client gets its answer and the work happens exactly once."}},
      {"say": "Payment systems call that id an **idempotency key**: doing it twice is the same as doing it once. Below you write the server and prove it against a lossy wire."},
    ],
    board: [
      `A client sends a request to a server: \`{ id, op: "add", key, amount }\`. The server does it and replies with the new balance. The reply can be lost, so the client **retries** the same request until a reply arrives. If the server simply does every request it receives, a retried "add 5" adds 10, or 15.

The cure is the receiver's trick from 8.3, one level up: the server remembers each request **id** it has done, with its reply. A request with an id it has seen is not done again; the remembered reply is sent back. Retrying is now safe: the request takes effect **exactly once**.`,
      `Payment systems call the id an **idempotency key**: "doing it twice is the same as doing it once". The client-side retry loop is given; the server is yours.`,
    ],
    play: { widget: 'exactlyOnce', say: 'A client adding money through a lossy wire. Step through requests, lost replies and retries. Compare the server that remembers ids with one that doesn\'t.' },
    predict: { q: 'The client sends add 5 three times as three separate requests (ids 1, 2, 3), and every reply is lost once before one arrives. With ids remembered, what is the balance? Without?', a: 'Remembered: 15, each request done once. Without: each request is done every time it arrives, so up to 30.' },
    pieces: [
      {
        note: 'call is the client: it retries a request until a reply makes it back across the wire. The request\'s trip and the reply\'s trip each draw from the wire. naiveServe is the server without memory, for comparison.',
        code: `// makeServer(): balances, and the replies sent so far by id.
function makeServer() {
  return { data: {}, replies: {} }
}

// call(wire, server, serve, req): send until a reply gets back.
function call(wire, server, serve, req) {
  let tries = 0
  while (true) {
    tries = tries + 1
    if (!wire.pass()) continue // the request was lost
    const reply = serve(server, req) // the server acts
    if (wire.pass()) return { reply, tries } // reply got back
  }
}

// naiveServe(server, req): does every request it receives.
function naiveServe(server, req) {
  const now = (server.data[req.key] ?? 0) + req.amount
  server.data[req.key] = now
  return now
}`,
      },
    ],
    flow: { id: 'serveOnce', after: 0, say: 'Step through the server: seen this id? If so, the old reply; if not, do it and remember.' },
    turn: {
      know: '`server.replies` maps id to the reply already sent. A request whose id is in it is answered from memory. Otherwise do the add, store the reply under the id, and return it.',
      task: 'Write the exactly-once server.',
      needs: [
        'In **codes.js**, write `serve(server, req)`.',
        'If `req.id` is in `server.replies`, return that reply without changing anything.',
        'Otherwise add `req.amount` to `server.data[req.key]` (0 if missing), remember the new balance as the reply for `req.id`, and return it.',
      ],
      hint: '`if (req.id in server.replies) return server.replies[req.id]`; then do the add as naiveServe does, and store `server.replies[req.id] = now`.',
      solution: `// serve(server, req): do each request id once; a repeat gets
// the reply that was sent the first time.
function serve(server, req) {
  if (req.id in server.replies) return server.replies[req.id]
  const now = (server.data[req.key] ?? 0) + req.amount
  server.data[req.key] = now
  server.replies[req.id] = now // remembered for retries
  return now
}`,
    },
    checks: [
      { call: '(s => [serve(s, { id: 1, key: "a", amount: 5 }), serve(s, { id: 1, key: "a", amount: 5 }), s.data.a])(makeServer())', expect: [5, 5, 5], message: 'The same id twice: done once.' },
      { call: '(s => { [1, 2, 3].forEach(id => call(makeWire(id * 7, 0.5, 0), s, serve, { id, key: "a", amount: 5 })); return s.data.a })(makeServer())', expect: 15, message: 'Three requests over a lossy wire: exactly 15.' },
      { call: '(s => { [1, 2, 3].forEach(id => call(makeWire(id * 7, 0.5, 0), s, naiveServe, { id, key: "a", amount: 5 })); return s.data.a > 15 })(makeServer())', expect: true, message: 'The naive server adds too much on the same wire.' },
      { call: '(s => [serve(s, { id: 1, key: "a", amount: 5 }), serve(s, { id: 2, key: "a", amount: 5 })])(makeServer())', expect: [5, 10], message: 'Different ids are different requests.' },
    ],
    tryIt: ['(s => [call(makeWire(14, 0.5, 0), s, serve, { id: 1, key: "a", amount: 5 }), s])(makeServer())', '(s => [call(makeWire(14, 0.5, 0), s, naiveServe, { id: 1, key: "a", amount: 5 }), s])(makeServer())'],
    quiz: [
      { q: 'Why can\'t the client tell whether its request was done when no reply comes?', options: ['The request may have been lost, or done with the reply lost: both look the same', 'Servers never reply', 'The wire hides it', 'It can'], answer: 0, why: 'That is why it must retry, and why the server must be safe to retry.' },
      { q: 'What makes retrying safe?', options: ['The server remembers each id and answers repeats from memory', 'Retrying less often', 'A faster wire', 'Checksums'], answer: 0, why: 'The request then takes effect exactly once.' },
      { q: 'Where else did this stage use the same idea?', options: ['8.3: the receiver ignored a frame whose sequence number it already had', '8.1', '8.4', 'Nowhere'], answer: 0, why: 'Numbers that identify repeats, at two different levels.' },
    ],
    limit: 'Two machines can now cooperate across a lossy network. Real services run on many machines at once, and some of them are always failing.',
  },
]
