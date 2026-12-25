// Stage 9: Large systems. How do many machines act as one service, when some are always failing? A leader
// copies its log to followers over the stage 8 wire; heartbeats and timeouts decide who is dead; writes
// and reads that each reach a majority always overlap; an election gives at most one leader per term;
// keys are spread over machines by hashing, on a ring so that adding a machine moves few keys; and the
// gate shows that an entry on a majority of five machines survives any two crashes.

const STAGE = 'Stage 9 · Large systems'

const LEAD = '(l => { write(l, "x", 1); write(l, "y", 2); write(l, "x", 3); return l })(makeNode())'
const KEYS = 'Array.from({ length: 200 }, (_, i) => "id" + i * 7919)'
const FOUR = '["alpha", "bravo", "delta", "hotel"]'
const FIVE = '["alpha", "bravo", "delta", "hotel", "fox"]'

export const stage11 = [
  {
    id: 'fcu-9-1-replicas', stage: STAGE, num: '9.1', minutes: 35,
    title: 'Replicas: copying the log to followers',
    makes: 'A leader whose log is copied to followers, in order, over a lossy wire',
    walk: [
      {"say": "**On your machine.** The write-ahead log of 7.5 lets one machine survive losing its power: the log is on the disk, and recovery replays it. It cannot help when the disk itself is gone. This stage keeps the same log on several machines, sent with the retries and acknowledgements of stage 8, so losing one whole machine loses nothing.", "ask": {"kind": "choice", "prompt": "What does a single machine's log, on its own, fail to survive?", "options": ["The machine's disk being destroyed", "A power cut in the middle of a write", "A crash during recovery"], "answer": "The machine's disk being destroyed", "hint": "Where is the log kept?", "why": "The log is on that disk. Power cuts and crashes during recovery are what 7.5 already handles; a lost disk needs a copy somewhere else."}},
      {"say": "One machine holding the only copy of the data loses it when it dies. So keep copies, **replicas**, on several machines. One **leader** takes every write and appends it to its log (stage 7's idea); **followers** copy the log, entry by entry, in order. A machine's data is its log replayed: the last set of a key wins.", "ask": {"kind": "number", "prompt": "The log is: set x 1, set y 2, set x 3. What is x?", "answer": 3, "hint": "The last set of x wins.", "why": "x was set to 1, then to 3: the later entry wins."}},
      {"say": "Copying goes over the lossy wire of stage 8. A follower takes entries strictly in order, so a lost entry stops copying until the next attempt.", "ask": {"kind": "choice", "prompt": "A follower has only the first 2 of those 3 entries. What does it say x is?", "options": ["1", "3"], "answer": "1", "hint": "It hasn't seen the third entry.", "why": "Its log ends before \"set x 3\", so it says 1: a **stale read** from a follower that is behind."}},
      {"say": "A follower never needs more than its own log length to say what it is missing: \"I have 2 entries, send from 2\". Below you write the leader's log, a follower that catches up over a lossy wire, and reads from each."},
    ],
    board: [
      `One machine holding the only copy of the data loses it when it dies. So keep copies, **replicas**, on several machines. The simplest arrangement: one **leader** takes every write and appends it to its **log** (stage 7's idea: a list of \`["set", key, value]\` entries); **followers** copy the log, entry by entry, in order. Any machine's data is its log replayed: the last set of a key wins.

Copying goes over the stage 8 wire, which loses messages. A follower takes entries strictly in order, so when one is lost, copying stops until the next attempt, and the follower is **behind**: a read from it returns an old value. That is a **stale read**.`,
      `A follower never needs anything but its own log length to say what it is missing: "I have 2 entries, send from 2". The leader sends from there.`,
    ],
    play: { widget: 'replicas', say: 'A leader and two followers. Write values, then step the catch-up: entries cross the wire one by one, and a lost one stops a follower. Read from each machine.' },
    predict: { q: 'The leader\'s log: x = 1, y = 2, x = 3. A follower got only the first two entries. What does a read of x from the follower give?', a: '1. Its log stops before x = 3, so the last set of x it has is x = 1: a stale read.' },
    pieces: [
      {
        note: 'A node is just its log. readKey replays the log from the start; real systems keep the replayed values too, but the log is what is copied.',
        code: `// makeNode(): a machine holding a log.
function makeNode() {
  return { log: [] }
}

// write(leader, key, value): the leader appends a write.
function write(leader, key, value) {
  leader.log.push(['set', key, value])
}

// readKey(node, key): the last value this node's log sets for
// key, or null.
function readKey(node, key) {
  let value = null
  for (const [, k, v] of node.log) if (k === key) value = v
  return value
}`,
      },
    ],
    flow: { id: 'catchUp', after: 0, say: 'Step through a catch-up: from the follower\'s length, each entry crosses the wire or stops the copying.' },
    turn: {
      know: 'The follower is missing the leader\'s entries from `follower.log.length` on. Each one crosses with `wire.pass()`; on the first loss, stop. Change the follower in place, like write.',
      task: 'Write the catch-up.',
      needs: [
        'In **codes.js**, write `catchUp(leader, follower, wire)`.',
        'Starting at the follower\'s log length, send each missing leader entry: if `wire.pass()`, push it onto the follower\'s log; otherwise stop.',
        'Return the number of entries copied.',
      ],
      hint: '`let copied = 0; for (let i = follower.log.length; i < leader.log.length; i++) { if (!wire.pass()) break; follower.log.push(leader.log[i]); copied++ } return copied`.',
      solution: `// catchUp(leader, follower, wire): copy the entries the
// follower is missing, in order, until one is lost.
function catchUp(leader, follower, wire) {
  let copied = 0
  for (let i = follower.log.length; i < leader.log.length; i++) {
    if (!wire.pass()) break // lost: the rest must wait
    follower.log.push(leader.log[i])
    copied = copied + 1
  }
  return copied
}`,
    },
    checks: [
      { call: `(l => { const f = makeNode(); return [catchUp(l, f, makeWire(1, 0, 0)), readKey(f, "x")] })(${LEAD})`, expect: [3, 3], message: 'No loss: everything copied; x is 3.' },
      { call: `(l => { const f = makeNode(); catchUp(l, f, makeWire(31337, 0.3, 0)); return [f.log.length, readKey(f, "x")] })(${LEAD})`, expect: [0, null], message: 'Seed 31337 loses the first entry: nothing copied yet.' },
      { call: `(l => { const f = makeNode(); const w = makeWire(5, 0.5, 0); const got = [1, 2, 3, 4].map(() => catchUp(l, f, w)); return [got, readKey(f, "x")] })(${LEAD})`, expect: [[0, 2, 1, 0], 3], message: 'Repeated attempts: the follower catches up.' },
      { call: `(l => { const f = makeNode(); f.log.push(l.log[0], l.log[1]); return [readKey(f, "x"), readKey(l, "x")] })(${LEAD})`, expect: [1, 3], message: 'Behind: a stale read.' },
    ],
    tryIt: [LEAD, `(l => { const f = makeNode(); catchUp(l, f, makeWire(3, 0.5, 0)); return f })(${LEAD})`],
    quiz: [
      { q: 'Why must a follower take entries strictly in order?', options: ['Replaying a log out of order can give a different last value for a key', 'Wires are in order', 'To save memory', 'It needn\'t'], answer: 0, why: 'x = 1 then x = 3 ends at 3; the other way round ends at 1.' },
      { q: 'What is a stale read?', options: ['A read from a replica that hasn\'t got the latest writes yet', 'A read of deleted data', 'A slow read', 'A failed read'], answer: 0, why: 'The follower is correct for its log; its log is behind.' },
      { q: 'What does a follower tell the leader to say what it is missing?', options: ['Its log length: send from there', 'Every entry it has', 'Nothing', 'The last value'], answer: 0, why: 'Logs only grow at the end, so a length says it all.' },
    ],
    limit: 'If the leader dies, someone must notice. But on a lossy wire, a machine that is merely quiet looks exactly like one that is dead.',
  },

  {
    id: 'fcu-9-2-heartbeats', stage: STAGE, num: '9.2', minutes: 30,
    title: 'Heartbeats: deciding a machine is dead',
    makes: 'A failure detector: silence for too many ticks means dead, sometimes wrongly',
    walk: [
      {"say": "How do you know a machine has died? Each tick, every live machine sends a tiny \"I'm alive\" message, a **heartbeat**. A monitor counts the ticks in a row it has heard nothing; when that count reaches the **timeout**, it declares the machine dead.", "ask": {"kind": "choice", "prompt": "The wire also loses heartbeats. With a very short timeout, what can go wrong?", "options": ["A live machine is declared dead after a few unlucky losses", "A dead machine is never noticed"], "answer": "A live machine is declared dead after a few unlucky losses", "hint": "A short run of lost messages looks like silence.", "why": "A few losses in a row reach a short timeout: a **false suspicion**."}},
      {"say": "So make the timeout long.", "ask": {"kind": "choice", "prompt": "What does a long timeout cost?", "options": ["A real death takes longer to notice", "Nothing"], "answer": "A real death takes longer to notice", "hint": "How long until the monitor reacts to real silence?", "why": "The monitor waits the whole timeout before reacting."}},
      {"say": "No timeout is both fast and always right, because from outside a lost message and a dead machine look exactly the same. Below you send heartbeats over a lossy wire and measure when a monitor suspects, for different timeouts."},
    ],
    board: [
      `Each tick, every live machine sends a **heartbeat**, a tiny "I'm alive" message. A monitor counts how many ticks in a row it has heard nothing; when that reaches the **timeout**, it declares the machine dead.

The wire loses heartbeats too. A short timeout notices a real death quickly but sometimes declares a live machine dead after a few unlucky losses: a **false suspicion**. A long timeout is rarely wrong but slow to notice. No timeout is both fast and always right, because a lost message and a dead machine look identical from outside.`,
    ],
    play: { widget: 'heartbeat', say: 'Ticks along a timeline: heard or silent. Move the timeout and the death tick, and watch when the monitor decides. Find a timeout that never suspects the live machine.' },
    predict: { q: 'A machine dies at tick 5 (it sends at ticks 0 to 4). The wire loses nothing. With a timeout of 3, at which tick is it declared dead?', a: 'Ticks 5, 6 and 7 are silent: three in a row at tick 7, so it is declared dead at tick 7.' },
    pieces: [
      {
        note: 'heartbeats gives, for each tick, whether the monitor heard one: the machine must be alive, and the heartbeat must survive the wire.',
        code: `// heartbeats(wire, diesAt, ticks): heard or not, tick by tick.
// The machine sends while tick < diesAt.
function heartbeats(wire, diesAt, ticks) {
  return Array.from({ length: ticks }, (_, t) => {
    return t < diesAt && wire.pass()
  })
}`,
      },
    ],
    flow: { id: 'suspect', after: 0, say: 'Step through the monitor: count silent ticks in a row, reset on a heartbeat.' },
    turn: {
      know: 'Keep a count of silent ticks in a row. A heard tick sets it back to 0; a silent one adds 1. The first tick at which it reaches the timeout is the answer.',
      task: 'Write the monitor.',
      needs: [
        'In **codes.js**, write `suspect(heard, timeout)`, where heard is the list from heartbeats.',
        'Return the first tick at which `timeout` silent ticks in a row have passed, or -1 if that never happens.',
      ],
      hint: '`let quiet = 0; for (let t = 0; t < heard.length; t++) { quiet = heard[t] ? 0 : quiet + 1; if (quiet >= timeout) return t } return -1`.',
      solution: `// suspect(heard, timeout): the tick at which the monitor
// declares the machine dead, or -1.
function suspect(heard, timeout) {
  let quiet = 0 // silent ticks in a row
  for (let t = 0; t < heard.length; t++) {
    quiet = heard[t] ? 0 : quiet + 1
    if (quiet >= timeout) return t
  }
  return -1
}`,
    },
    checks: [
      { call: 'suspect(heartbeats(makeWire(1, 0, 0), 5, 20), 3)', expect: 7, message: 'Dead at 5, declared at 7.' },
      { call: 'suspect(heartbeats(makeWire(1, 0, 0), 99, 20), 3)', expect: -1, message: 'Alive and no loss: never suspected.' },
      { call: 'suspect(heartbeats(makeWire(11, 0.5, 0), 99, 40), 2)', expect: 1, message: 'Alive, half lost, timeout 2: falsely suspected at tick 1.' },
      { call: 'suspect(heartbeats(makeWire(11, 0.5, 0), 99, 40), 5)', expect: -1, message: 'A longer timeout: no false suspicion in 40 ticks.' },
      { call: 'suspect(heartbeats(makeWire(11, 0.5, 0), 20, 40), 5)', expect: 24, message: 'But it notices the real death (at 20) later.' },
    ],
    tryIt: ['heartbeats(makeWire(11, 0.5, 0), 99, 12)', 'suspect([true, false, false, true, false, false, false], 3)'],
    quiz: [
      { q: 'Why can\'t a monitor be certain a machine is dead?', options: ['Lost heartbeats and a dead machine look the same from outside', 'Machines lie', 'Clocks differ', 'It can'], answer: 0, why: 'Only silence is observed, and silence has two causes.' },
      { q: 'What does a longer timeout trade?', options: ['Fewer false suspicions for slower detection', 'Speed for memory', 'Nothing', 'More messages'], answer: 0, why: 'The checks show both: timeout 5 raises no false alarm, but notices the real death at tick 20 only at tick 24.' },
      { q: 'Why reset the count on a heartbeat?', options: ['A heard heartbeat proves the machine was alive then', 'To save memory', 'Timeouts must be short', 'It shouldn\'t'], answer: 0, why: 'Only silence in a row counts.' },
    ],
    limit: 'Because suspicion can be wrong, a "dead" leader may still be alive and taking writes. Two machines must never both accept writes as the leader. Counting on a majority makes that impossible.',
  },

  {
    id: 'fcu-9-3-majorities', stage: STAGE, num: '9.3', minutes: 35,
    title: 'Majorities: any two always overlap',
    makes: 'A write that counts only if a majority has it, and a read from any majority that finds it',
    walk: [
      {"say": "With 5 replicas, call any 3 of them a **majority**: more than half.", "ask": {"kind": "choice", "prompt": "Can two majorities of 5 have no replica in common?", "options": ["No: 3 + 3 = 6 is more than 5, so they share at least one", "Yes"], "answer": "No: 3 + 3 = 6 is more than 5, so they share at least one", "hint": "Try to pick two groups of 3 from 5 with nobody in both.", "why": "Six places, only five replicas: at least one is in both. That single fact runs most of this stage."}},
      {"say": "A write goes to whichever replicas can be reached, with a **version** one higher than before, and counts as done only if a majority stored it. A read asks whichever replicas can be reached, needs a majority of answers, and returns the highest version among them.", "ask": {"kind": "choice", "prompt": "A write reached replicas 1, 2, 3. A later read reaches 3, 4, 5. Does it see the new value?", "options": ["Yes: replica 3 has it, with the higher version", "No"], "answer": "Yes: replica 3 has it, with the higher version", "hint": "Which replica is in both groups?", "why": "The two majorities overlap at replica 3, whose higher version wins."}},
      {"say": "Only 2 of the 5 replicas can be reached.", "ask": {"kind": "choice", "prompt": "What should a read do?", "options": ["Refuse: \"not now\"", "Return what the 2 say"], "answer": "Refuse: \"not now\"", "hint": "2 isn't a majority, so the overlap isn't guaranteed.", "why": "Without a majority, the latest write might be on none of them. Better to say \"not now\" than to return something wrong: during a bad split, part of the system stops."}},
      {"say": "Now you've worked it out by hand. Below you write quorum reads and writes."},
    ],
    board: [
      `With 5 replicas, call any 3 of them a **majority** (more than half). Two majorities of 5 can't be disjoint: 3 + 3 = 6 is more than 5, so they share at least one replica. That one fact runs most of this stage.

A **write** goes to whichever replicas are reachable, with a **version** number one higher than before; it counts as done only if a majority stored it. A **read** asks whichever replicas are reachable and needs a majority of answers; it returns the value with the highest version among them. Because the read's majority overlaps the write's majority, at least one answer has the new version.`,
      `If fewer than a majority can be reached, the system refuses: better to say "not now" than to return or accept something that may be wrong. This is the price of consistency: during a bad split, part of the system stops.`,
    ],
    play: { widget: 'quorum', say: 'Five replicas. Choose which ones a write reaches and which ones a read reaches; the overlap is outlined. Try to make the read miss the write.' },
    predict: { q: 'A write of version 2 reaches replicas 0, 1, 2. A read reaches 2, 3, 4. Which replica guarantees the read sees version 2?', a: 'Replica 2, in both majorities. Its version 2 beats the version 1 that replicas 3 and 4 hold.' },
    pieces: [
      {
        note: 'A replica is `{ version, value }`. reached is a list of true/false, one per replica: which ones the message got to.',
        code: `// majority(n): the fewest replicas that are more than half.
function majority(n) {
  return Math.floor(n / 2) + 1
}

// quorumWrite(replicas, value, version, reached): store on the
// reached replicas; done only if a majority stored it.
function quorumWrite(replicas, value, version, reached) {
  const count = reached.filter(r => r).length
  if (count < majority(replicas.length)) return false // refused
  reached.forEach((r, i) => { if (r) replicas[i] = { version, value } })
  return true
}`,
      },
    ],
    flow: { id: 'quorumRead', after: 0, say: 'Step through a majority read: count the answers, keep the highest version.' },
    turn: {
      know: 'Only reached replicas answer. If fewer than `majority(replicas.length)` answer, return null. Otherwise keep the answer with the highest version.',
      task: 'Write the majority read.',
      needs: [
        'In **codes.js**, write `quorumRead(replicas, reached)`.',
        'Return null if fewer than a majority are reached.',
        'Otherwise return the value of the reached replica with the highest version.',
      ],
      hint: '`let best = null; replicas.forEach((rep, i) => { if (reached[i] && (best === null || rep.version > best.version)) best = rep })`.',
      solution: `// quorumRead(replicas, reached): ask a majority, believe the
// highest version among the answers.
function quorumRead(replicas, reached) {
  const count = reached.filter(r => r).length
  if (count < majority(replicas.length)) return null // refused
  let best = null
  replicas.forEach((rep, i) => {
    if (!reached[i]) return
    if (best === null || rep.version > best.version) best = rep
  })
  return best.value
}`,
    },
    checks: [
      { call: '(r => { quorumWrite(r, "new", 2, [true, true, true, false, false]); return quorumRead(r, [false, false, true, true, true]) })(Array.from({ length: 5 }, () => ({ version: 1, value: "old" })))', expect: 'new', message: 'The read\'s majority overlaps the write\'s at replica 2.' },
      { call: '(r => quorumRead(r, [true, true, false, false, false]))(Array.from({ length: 5 }, () => ({ version: 1, value: "old" })))', expect: null, message: 'Two of five isn\'t a majority: refused.' },
      { call: '(r => [quorumWrite(r, "new", 2, [true, true, false, false, false]), quorumRead(r, [true, true, true, true, true])])(Array.from({ length: 5 }, () => ({ version: 1, value: "old" })))', expect: [false, 'old'], message: 'A write that reached only two is refused, and reads don\'t see it.' },
      { call: '(n => { const sets = []; for (let m = 0; m < 1 << n; m++) { const s = Array.from({ length: n }, (_, i) => Boolean(m & (1 << i))); if (s.filter(x => x).length >= majority(n)) sets.push(s) } const r0 = Array.from({ length: n }, () => ({ version: 1, value: "old" })); return sets.every(w => sets.every(rd => { const r = r0.map(x => ({ ...x })); quorumWrite(r, "new", 2, w); return quorumRead(r, rd) === "new" })) })(5)', expect: true, message: 'Every majority write, every majority read: always found.' },
    ],
    tryIt: ['majority(5)', '(r => { quorumWrite(r, "a", 2, [true, true, true, false, false]); return r })(Array.from({ length: 5 }, () => ({ version: 1, value: "old" })))'],
    quiz: [
      { q: 'Why must two majorities of the same group overlap?', options: ['Each has more than half, so together they have more members than the group', 'By luck', 'Because of versions', 'They needn\'t'], answer: 0, why: 'Two majorities of five have 3 + 3 = 6 members between them, more than 5.' },
      { q: 'Why does the read take the highest version?', options: ['The overlapping replica has the newest write, and its version shows it', 'Higher numbers are better', 'To be fast', 'It takes any'], answer: 0, why: 'Others in the read majority may still hold the old version.' },
      { q: 'What does the system do when no majority is reachable?', options: ['Refuses reads and writes until one is', 'Guesses', 'Uses one replica', 'Waits for ever silently'], answer: 0, why: 'Refusing is how it stays correct during a split.' },
    ],
    limit: 'Majorities make reads and writes safe. Someone must still lead: when the leader is suspected dead, the others must pick exactly one new leader, even while messages are lost.',
  },

  {
    id: 'fcu-9-4-election', stage: STAGE, num: '9.4', minutes: 40,
    title: 'Leader election: one vote per term',
    makes: 'Votes with terms, so at most one leader is chosen in each term',
    walk: [
      {"say": "When the leader dies, a new one must be chosen, and there must never be two. Time is split into numbered **terms**. A machine that suspects the leader starts a new term, votes for itself, and asks the others. Each machine gives **at most one vote per term**, to the first candidate that asks.", "ask": {"kind": "number", "prompt": "Of 5 machines, how many votes does a candidate need to become leader?", "answer": 3, "hint": "A majority.", "why": "3, a majority of 5."}},
      {"say": "Two candidates, A and E, stand in the same term.", "ask": {"kind": "choice", "prompt": "Can both win that term?", "options": ["No: their majorities would overlap, and the overlapping machine votes only once", "Yes"], "answer": "No: their majorities would overlap, and the overlapping machine votes only once", "hint": "9.3: any two majorities share a machine.", "why": "Each would need 3 votes, so some machine would have voted twice in one term, which it never does. If votes split and nobody wins, a later term tries again."}},
      {"say": "A vote belongs to a term: a machine that hears of a higher term moves to it and forgets its old vote, and a request from an older term is refused. This is the heart of **Raft**, the election many real databases use. Below you write the vote and the election."},
    ],
    board: [
      `Time is split into numbered **terms**. A machine that suspects the leader is dead becomes a **candidate**: it starts a new term (one higher than any it has seen), votes for itself, and asks the others for their votes. Each machine gives **at most one vote per term**, to the first candidate that asks. A candidate with votes from a majority becomes leader for that term.

Two candidates in the same term can't both win: each needs a majority, majorities overlap, and the overlapping machine voted only once. If votes split and nobody wins, a later term tries again. This is the heart of **Raft**, the election many real databases use.`,
      `A machine that hears of a higher term moves to it and forgets its old vote: a vote belongs to a term. A request from an **older** term is refused: that candidate is out of date.`,
    ],
    play: { widget: 'election', say: 'Five machines. Start elections, choose which machines each candidate can reach, and watch the votes. Make two candidates run in the same term.' },
    predict: { q: 'Term 3. Candidate A reaches B and C first and gets their votes. Then candidate E, also in term 3, reaches C and D. Can E win?', a: 'No. E has its own vote and D\'s: 2. C already voted in term 3. A has 3 of 5, a majority: A leads term 3.' },
    pieces: [
      {
        note: 'A machine is `{ name, term, votedFor }`. runElection does the candidate\'s side: new term, own vote, then asks each reachable machine with requestVote (your turn) and counts.',
        code: `// makeMachines(names): every machine in term 0, no vote yet.
function makeMachines(names) {
  return names.map(name => ({ name, term: 0, votedFor: null }))
}

// runElection(ms, cand, term, reach): cand asks the machines
// named in reach for votes in term. Leader if a majority.
function runElection(ms, cand, term, reach) {
  const me = ms.find(m => m.name === cand)
  me.term = term
  me.votedFor = cand // votes for itself
  let votes = 1
  for (const m of ms) {
    if (m === me || !reach.includes(m.name)) continue
    if (requestVote(m, cand, term)) votes = votes + 1
  }
  return { votes, leader: votes >= majority(ms.length) }
}`,
      },
    ],
    flow: { id: 'requestVote', after: 0, say: 'Step through one machine deciding a vote request.' },
    turn: {
      know: 'Three cases. An older term than the machine\'s: refuse. A newer term: the machine moves to it (`term = that term`, `votedFor = null`). Then, in the same term: grant if it hasn\'t voted, or already voted for this candidate; record the vote. Change the machine in place.',
      task: 'Write the voter.',
      needs: [
        'In **codes.js**, write `requestVote(machine, cand, term)`, returning true for a vote.',
        'If `term < machine.term`, return false.',
        'If `term > machine.term`, set the machine\'s term to it and its vote to null.',
        'Grant if `votedFor` is null or already cand: set `votedFor = cand` and return true; otherwise false.',
      ],
      hint: '`if (term < machine.term) return false; if (term > machine.term) { machine.term = term; machine.votedFor = null } if (machine.votedFor === null || machine.votedFor === cand) { machine.votedFor = cand; return true } return false`.',
      solution: `// requestVote(machine, cand, term): one vote per term, to the
// first candidate that asks in that term.
function requestVote(machine, cand, term) {
  if (term < machine.term) return false // an out-of-date candidate
  if (term > machine.term) {
    machine.term = term // a new term: the old vote is void
    machine.votedFor = null
  }
  if (machine.votedFor === null || machine.votedFor === cand) {
    machine.votedFor = cand
    return true
  }
  return false
}`,
    },
    checks: [
      { call: '(ms => runElection(ms, "A", 1, ["B", "C"]))(makeMachines(["A", "B", "C", "D", "E"]))', expect: { votes: 3, leader: true }, message: 'A reaches two others: 3 of 5.' },
      { call: '(ms => [runElection(ms, "A", 3, ["B", "C"]).leader, runElection(ms, "E", 3, ["C", "D"]).leader])(makeMachines(["A", "B", "C", "D", "E"]))', expect: [true, false], message: 'Same term: C already voted, E can\'t win.' },
      { call: '(ms => [runElection(ms, "A", 3, ["B", "C"]).leader, runElection(ms, "E", 4, ["C", "D"]).leader])(makeMachines(["A", "B", "C", "D", "E"]))', expect: [true, true], message: 'A later term: votes start again, E leads term 4.' },
      { call: '(ms => { ms[1].term = 5; return [requestVote(ms[1], "A", 4), ms[1].votedFor] })(makeMachines(["A", "B"]))', expect: [false, null], message: 'An older term is refused.' },
      { call: '(ms => [runElection(ms, "A", 1, ["B"]).leader, runElection(ms, "C", 1, ["D"]).leader])(makeMachines(["A", "B", "C", "D", "E"]))', expect: [false, false], message: 'A split vote: nobody leads term 1.' },
    ],
    tryIt: ['(ms => { runElection(ms, "A", 1, ["B", "C"]); return ms })(makeMachines(["A", "B", "C", "D", "E"]))', 'requestVote({ name: "B", term: 0, votedFor: null }, "A", 1)'],
    quiz: [
      { q: 'Why can two candidates never both win the same term?', options: ['Each needs a majority, majorities overlap, and the shared machine votes once per term', 'They run at different times', 'Terms are random', 'They can'], answer: 0, why: 'The overlap argument of 9.3 again.' },
      { q: 'Why does a newer term clear a machine\'s vote?', options: ['A vote belongs to one term; a new term is a new election', 'To save memory', 'To favour new candidates', 'It doesn\'t'], answer: 0, why: 'Otherwise a split vote could block every later election.' },
      { q: 'What happens after a split vote?', options: ['No leader that term; someone starts a later term', 'Both lead', 'The lower name wins', 'The system stops for ever'], answer: 0, why: 'Raft makes candidates wait random times, so one usually goes first next time.' },
    ],
    limit: 'A replicated group keeps one data set safe. When the data is too big for one group, it must be split across many groups, and every client must agree on which group holds which key.',
  },

  {
    id: 'fcu-9-5-sharding', stage: STAGE, num: '9.5', minutes: 35,
    title: 'Sharding: spreading keys over machines',
    makes: 'Keys placed by hash, first by remainder, then on a ring so adding a machine moves few keys',
    walk: [
      {"say": "When the data is too big for one machine, split the keys into **shards**, each on its own machine. Every client must compute the same machine for a key without asking anyone, so use the hash of 5.4: machine = hash(key, n).", "ask": {"kind": "choice", "prompt": "A 5th machine is added, so n goes from 4 to 5. What happens to most keys?", "options": ["They move to a different machine, so their data must be copied", "They stay where they are"], "answer": "They move to a different machine, so their data must be copied", "hint": "hash(key, 4) and hash(key, 5) are unrelated.", "why": "Changing n changes almost every remainder, so most keys get a new machine."}},
      {"say": "**Consistent hashing** fixes that. Put both machines and keys on a **ring** of positions 0 to 999, by hashing their names, and give each key to the first machine at or after its position, going round.", "ask": {"kind": "choice", "prompt": "A new machine joins the ring. Which keys move to it?", "options": ["Only those between its position and the machine before it", "Most keys", "None"], "answer": "Only those between its position and the machine before it", "hint": "Who owned those keys before?", "why": "Only the keys in its stretch of the ring move; everyone else's owner is unchanged."}},
      {"say": "Now you've worked it out by hand. Below you build the ring and count how many keys move each way."},
    ],
    board: [
      `Split the keys into **shards**, each on its own machine (or replicated group). Every client must compute the same machine for a key without asking anyone, so use the hash function of 5.4: machine number = \`hash(key, n)\`. The hash spreads keys evenly.

The trouble comes when a machine is added: \`hash(key, 4)\` and \`hash(key, 5)\` are unrelated, so most keys change machine, and all that data must move. **Consistent hashing** fixes it: put both machines and keys on a **ring** of positions 0 to 999 (by hashing their names), and give each key to the first machine at or after its position, going round. A new machine takes only the keys between its position and the machine before it.`,
    ],
    play: { widget: 'ring', say: 'The ring with machines and keys. Add or remove a machine and count the keys that move, against the remainder method.' },
    predict: { q: '200 keys on 4 machines; add a fifth. Roughly what share of keys moves with the remainder method? With the ring?', a: 'Remainder: about 4 in 5, since a key stays put only when hash(key, 4) and hash(key, 5) happen to agree. Ring: only the keys in the new machine\'s arc (the checks below find 161 against 23).' },
    pieces: [
      {
        note: 'modOwner is the remainder method. makeRing places machines at hash(name, 1000), sorted by position. moved counts keys whose owner differs before and after.',
        code: `// modOwner(key, machines): the machine by remainder.
function modOwner(key, machines) {
  return machines[hash(key, machines.length)]
}

// makeRing(machines): machines placed round a ring of 1000
// positions, sorted by position.
function makeRing(machines) {
  return machines
    .map(name => ({ name, pos: hash(name, 1000) }))
    .sort((a, b) => a.pos - b.pos)
}

// moved(keys, before, after): keys whose owner changes, where
// before and after each map a key to its owner.
function moved(keys, before, after) {
  return keys.filter(k => before(k) !== after(k)).length
}`,
      },
    ],
    flow: { id: 'ringOwner', after: 0, say: 'Step round the ring from the key\'s position to the first machine.' },
    turn: {
      know: 'The key\'s position is `hash(key, 1000)`. The ring is sorted by pos. The owner is the first machine with `pos >= ` the key\'s position; if there is none, go round to the first machine of the ring.',
      task: 'Write the ring lookup.',
      needs: [
        'In **codes.js**, write `ringOwner(ring, key)`.',
        'Return the name of the first machine at or after the key\'s position, wrapping round to `ring[0]`.',
      ],
      hint: '`const p = hash(key, 1000); const m = ring.find(r => r.pos >= p); return (m ?? ring[0]).name`.',
      solution: `// ringOwner(ring, key): the first machine at or after the
// key's position on the ring, going round past 999 to 0.
function ringOwner(ring, key) {
  const p = hash(key, 1000)
  const m = ring.find(r => r.pos >= p)
  return (m ?? ring[0]).name // past the last: wrap round
}`,
    },
    checks: [
      { call: `ringOwner(makeRing(${FOUR}), "cat")`, expect: 'delta', message: 'cat (262) belongs to delta (472).' },
      { call: `ringOwner(makeRing(${FOUR}), "pig")`, expect: 'bravo', message: 'pig (990) is past alpha (918): it wraps round to bravo (218).' },
      { call: `(keys => moved(keys, k => modOwner(k, ${FOUR}), k => modOwner(k, ${FIVE})))(${KEYS})`, expect: 161, message: 'Remainder: 161 of 200 keys move.' },
      { call: `(keys => { const a = makeRing(${FOUR}), b = makeRing(${FIVE}); return moved(keys, k => ringOwner(a, k), k => ringOwner(b, k)) })(${KEYS})`, expect: 23, message: 'Ring: only 23 move, all to fox.' },
    ],
    tryIt: ['makeRing(["alpha", "bravo", "delta", "hotel", "fox"])', 'hash("cat", 1000)'],
    quiz: [
      { q: 'Why must the owner be computed from the key alone?', options: ['Every client must find the same machine without asking a central list', 'For speed only', 'Keys are secret', 'It needn\'t'], answer: 0, why: 'A hash gives every client the same answer independently.' },
      { q: 'Why does the remainder method move so many keys?', options: ['hash mod 4 and hash mod 5 are unrelated, so most keys change machine', 'Hashes change', 'Machines forget keys', 'It doesn\'t'], answer: 0, why: '161 of 200 in the check, against 23 on the ring.' },
      { q: 'Which keys move when a machine joins the ring?', options: ['Only those between its position and the previous machine\'s: they move to it', 'All of them', 'Half of them', 'None'], answer: 0, why: 'Every other key keeps its first machine going round.' },
    ],
    limit: 'Last, the guarantee the whole stage has been building towards: a committed entry must survive machines crashing, whichever ones crash.',
  },

  {
    id: 'fcu-9-6-gate', stage: STAGE, num: '9.6', minutes: 35,
    title: 'Gate: committed entries survive any two crashes',
    makes: 'The commit point of a replicated log, and a proof by trying every crash',
    walk: [
      {"say": "Five machines replicate the leader's log, each with some length. An entry is **committed** when a majority holds it. So the commit point is the largest length that at least 3 of the 5 have.", "ask": {"kind": "number", "prompt": "The log lengths are 7, 5, 9, 3 and 5. What is the commit point?", "answer": 5, "hint": "Sort largest first: 9, 7, 5, 5, 3. Take the third.", "why": "Three machines (9, 7, 5) have at least 5 entries; only two have 7. So 5: the third largest, the **median**."}},
      {"say": "The claim: whichever two machines crash, every committed entry is still on a survivor.", "ask": {"kind": "choice", "prompt": "Why must that be true?", "options": ["At least 3 machines hold it and only 2 crash, so one holder survives", "Because the leader never crashes"], "answer": "At least 3 machines hold it and only 2 crash, so one holder survives", "hint": "Count the holders.", "why": "Three holders, two crashes: one holder is left. Below you don't take that on trust: you try every pair of crashes."}},
      {"say": "And a new leader needs a majority of votes, which overlaps the holders; with Raft's rule (vote only for a candidate whose log is at least as long as yours), the new leader has every committed entry too. Below you compute the commit point and test every pair of crashes."},
    ],
    board: [
      `Five machines replicate the leader's log (9.1); each has some length. An entry is **committed** when a majority holds it (9.3): then the leader may tell the client it is done. So the commit point is the largest length that at least 3 of the 5 have: sort the lengths from largest to smallest and take the third, the **median**.

The claim: whichever **two** machines crash, every committed entry is still on at least one survivor. Three machines hold it, only two crash, so one holder survives. And a new leader must win a majority of votes (9.4), which overlaps the holders, so with Raft's extra rule (vote only for a candidate whose log is at least as long as yours) the new leader has it too. Don't take the argument on trust: try every pair.`,
    ],
    play: { widget: 'commit', say: 'Five logs of different lengths and the commit line at the median. Crash any two machines and check the committed entries are still held somewhere.' },
    predict: { q: 'Lengths 7, 5, 9, 3, 5. What is the commit point, and if the machines with lengths 9 and 7 crash, who still holds entry 5?', a: 'Sorted 9, 7, 5, 5, 3: the third is 5, so entries up to 5 are committed. Without 9 and 7, the two machines of length 5 still hold them.' },
    pieces: [
      {
        note: 'crashPairs lists every pair of machine numbers, the two that crash.',
        code: `// crashPairs(n): every pair [i, j] of n machines, i < j.
function crashPairs(n) {
  const out = []
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) out.push([i, j])
  }
  return out
}`,
      },
    ],
    flow: { id: 'commitPoint', after: 0, say: 'Step through finding the commit point: sort, then count down to a majority.' },
    turn: {
      know: '`[...list].sort((a, b) => b - a)` sorts a copy from largest to smallest. The commit point is the entry at position `majority(n) - 1` of that list: that many machines have at least that length.',
      task: 'Write the commit point.',
      needs: [
        'In **codes.js**, write `commitIndex(lengths)`.',
        'Return the largest length held by at least a majority of the machines.',
      ],
      hint: '`return [...lengths].sort((a, b) => b - a)[majority(lengths.length) - 1]`.',
      solution: `// commitIndex(lengths): the longest prefix of the log that a
// majority of machines hold: the majority-th largest length.
function commitIndex(lengths) {
  const sorted = [...lengths].sort((a, b) => b - a)
  return sorted[majority(lengths.length) - 1]
}`,
    },
    checks: [
      { call: 'commitIndex([7, 5, 9, 3, 5])', expect: 5, message: 'The median of five.' },
      { call: 'commitIndex([10, 0, 0, 0, 0])', expect: 0, message: 'Only the leader has it: nothing committed.' },
      { call: 'commitIndex([4, 4, 4])', expect: 4, message: 'Three machines, all equal.' },
      { call: '(L => crashPairs(5).every(([i, j]) => L.some((len, k) => k !== i && k !== j && len >= commitIndex(L))))([7, 5, 9, 3, 5])', expect: true, message: 'Every pair of crashes leaves a holder of the committed entries.' },
      { call: '(L => crashPairs(5).every(([i, j]) => L.some((len, k) => k !== i && k !== j && len >= 7)))([7, 5, 9, 3, 5])', expect: false, message: 'Entry 7 is not committed, and some crashes do lose it.' },
    ],
    tryIt: ['crashPairs(4)', 'commitIndex([1, 2, 3, 4, 5, 6, 7])'],
    quiz: [
      { q: 'Why is the commit point the majority-th largest length?', options: ['Exactly that many machines have at least that length, which is a majority', 'It is the average', 'It is the leader\'s length', 'It is the smallest'], answer: 0, why: 'Any larger length is held by fewer than a majority.' },
      { q: 'Why does a committed entry survive any two crashes of five?', options: ['Three machines hold it and only two crash', 'Crashes are rare', 'The leader never crashes', 'It doesn\'t'], answer: 0, why: 'The check tries all ten pairs.' },
      { q: 'What did this stage build?', options: ['Replication, failure detection, majorities, elections, sharding and commitment: the core of a distributed database', 'A faster disk', 'A compiler', 'A network'], answer: 0, why: 'Each piece rests on stage 8\'s lossy wire and stage 7\'s log.' },
    ],
    limit: 'Everything so far has been numbers and text. The next stage computes with space and motion: points, shapes, light and physics.',
  },
]
