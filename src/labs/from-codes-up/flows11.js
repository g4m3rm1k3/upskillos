// Flow charts for stage 9 (large systems), in the form described in flows.js. The traces redo the
// reference code's work with the same seeded wire and the same string hash as the lessons.
import { loopChart } from './flows7.js'

function wire(seed, loss) {
  let s = seed
  return { pass: () => { s = (s * 16807) % 2147483647; return s / 2147483647 >= loss } }
}
const hash = (key, size) => { let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % size; return h }
const LOG = [['set', 'x', 1], ['set', 'y', 2], ['set', 'x', 3]]

const catchUp = {
  ...loopChart('catchUp(leader, follower, wire)', 'i = follower.log.length', 'i < leader\'s length?', [
    { id: 'pass', text: 'wire.pass()?', diamond: true, exit: { id: 'stop', text: 'lost: stop', kind: 'refuse' } },
    { id: 'push', text: 'follower gets entry i\ncopied + 1, i + 1', after: 'yes' },
  ], 'return copied'),
  examples: [{ label: 'empty follower, no loss', input: [0, 1, 0] }, { label: 'has 1, seed 5, loss 0.5', input: [1, 5, 0.5] }],
  trace([have, seed, loss]) {
    const w = wire(seed, loss)
    let copied = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { 'follower has': have, 'leader has': LOG.length }, say: `The follower has ${have} entr${have === 1 ? 'y' : 'ies'}: it needs ${have} onwards.` }]
    for (let i = have; i <= LOG.length; i++) {
      frames.push({ at: 'cond', via, vars: { i }, say: i < LOG.length ? `Entry ${i}: ${JSON.stringify(LOG[i])}.` : 'Nothing more to send.' })
      if (i === LOG.length) break
      const ok = w.pass()
      frames.push({ at: 'pass', via: 'y', vars: {}, say: ok ? 'It crosses the wire.' : 'Lost on the wire.' })
      if (!ok) { frames.push({ at: 'stop', via: 'x0', vars: { copied }, say: `Copying stops; the follower is ${LOG.length - i} behind until the next try.` }); return frames }
      copied++
      frames.push({ at: 'push', via: 'e0', vars: { copied }, say: 'Appended, in order.' })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: { copied }, say: 'The follower has the whole log.' })
    return frames
  },
}

const suspect = {
  ...loopChart('suspect(heard, timeout)', 'quiet = 0', 'another tick t?', [
    { id: 'count', text: 'heard? quiet = 0\nsilent? quiet + 1' },
    { id: 'over', text: 'quiet ≥ timeout?', diamond: true, exit: { id: 'dead', text: 'return t:\ndead', kind: 'refuse' } },
  ], 'return -1'),
  examples: [{ label: 'dies at 5, timeout 3', input: [[true, true, true, true, true, false, false, false, false], 3] }, { label: 'lossy but alive, timeout 3', input: [[true, false, false, true, false, true, false, false, true], 3] }],
  trace([heard, timeout]) {
    let quiet = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { timeout }, say: `Declare dead after ${timeout} silent ticks in a row.` }]
    for (let t = 0; t < heard.length; t++) {
      frames.push({ at: 'cond', via, vars: { t, heard: heard[t] }, say: `Tick ${t}: ${heard[t] ? 'a heartbeat' : 'silence'}.` })
      quiet = heard[t] ? 0 : quiet + 1
      frames.push({ at: 'count', via: 'y', vars: { quiet }, say: heard[t] ? 'Alive then: the count resets.' : `${quiet} silent in a row.` })
      frames.push({ at: 'over', via: 'e0', vars: {}, say: quiet >= timeout ? 'That is the timeout.' : 'Not yet.' })
      if (quiet >= timeout) { frames.push({ at: 'dead', via: 'x1', vars: { t }, say: `Declared dead at tick ${t}.` }); return frames }
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'No more ticks.' })
    frames.push({ at: 'done', via: 'n', vars: {}, say: 'Never suspected.' })
    return frames
  },
}

const REPS = [{ version: 2, value: 'new' }, { version: 2, value: 'new' }, { version: 2, value: 'new' }, { version: 1, value: 'old' }, { version: 1, value: 'old' }]
const quorumRead = {
  ...loopChart('quorumRead(replicas, reached)', 'fewer than a majority\nreached: return null', 'another replica i?', [
    { id: 'ans', text: 'reached[i]?', diamond: true, exit: { id: 'skip', text: 'no answer', kind: 'data' } },
    { id: 'best', text: 'higher version than best?\nthen best = it', after: 'yes' },
  ], 'return\nbest.value'),
  examples: [{ label: 'read 2, 3, 4', input: [false, false, true, true, true] }, { label: 'read 3, 4 only', input: [false, false, false, true, true] }],
  trace(reached) {
    const count = reached.filter(Boolean).length
    const frames = [{ at: 'init', via: null, vars: { replicas: REPS.map(r => `v${r.version}`).join(' '), reached: count }, say: `The write of v2 reached 0, 1, 2. This read reaches ${count} of 5.` }]
    if (count < 3) { frames.push({ at: 'done', via: null, vars: { result: 'null' }, say: `${count} is not a majority of 5: the read is refused, rather than risk the old value.` }); return frames }
    let best = null, via = 'a'
    REPS.forEach((r, i) => {
      frames.push({ at: 'cond', via, vars: { i }, say: `Replica ${i}.` })
      frames.push({ at: 'ans', via: 'y', vars: {}, say: reached[i] ? `It answers: v${r.version} "${r.value}".` : 'It is not reached.' })
      if (!reached[i]) { frames.push({ at: 'skip', via: 'x0', vars: {}, say: 'Skipped.' }); via = 'back'; return }
      const better = best === null || r.version > best.version
      if (better) best = r
      frames.push({ at: 'best', via: 'e0', vars: { best: `v${best.version} "${best.value}"` }, say: better ? 'The best so far.' : 'Not newer than the best.' })
      via = 'back'
    })
    frames.push({ at: 'cond', via, vars: {}, say: 'All replicas looked at.' })
    frames.push({ at: 'done', via: 'n', vars: { result: best.value }, say: 'Replica 2 is in both majorities, so the newest version is always among the answers.' })
    return frames
  },
}

const requestVote = {
  title: 'requestVote(machine, cand, term)',
  width: 480, height: 400,
  blocks: {
    old: { kind: 'check', diamond: [240, 34, 110, 26], text: 'term <\nmachine.term?' },
    no1: { kind: 'refuse', box: [372, 16, 104, 36], text: 'refuse:\nout of date' },
    newer: { kind: 'check', diamond: [240, 110, 110, 26], text: 'term >\nmachine.term?' },
    move: { kind: 'data', box: [356, 92, 120, 36], text: 'move to term,\nvote = none' },
    free: { kind: 'check', diamond: [240, 200, 120, 30], text: 'not voted, or\nvoted for cand?' },
    no2: { kind: 'refuse', box: [372, 182, 104, 36], text: 'refuse:\nvoted already' },
    yes: { kind: 'done', box: [140, 270, 200, 40], text: 'votedFor = cand\nreturn true' },
  },
  edges: {
    y1: { points: [[350, 34], [372, 34]], label: 'yes', at: [350, 24] },
    n1: { points: [[240, 60], [240, 84]], label: 'no', at: [248, 76] },
    y2: { points: [[350, 110], [356, 110]], label: 'yes', at: [334, 98] },
    back2: { points: [[416, 128], [416, 150], [240, 150], [240, 170]] },
    n2: { points: [[130, 110], [100, 110], [100, 150], [240, 150], [240, 170]], label: 'no', at: [104, 104] },
    n3: { points: [[360, 200], [372, 200]], label: 'no', at: [356, 190] },
    y3: { points: [[240, 230], [240, 270]], label: 'yes', at: [248, 252] },
  },
  examples: [{ label: 'fresh machine, term 1', input: [{ term: 0, votedFor: null }, 'A', 1] }, { label: 'voted for A in 3; E asks in 3', input: [{ term: 3, votedFor: 'A' }, 'E', 3] }, { label: 'term 5; A asks in 4', input: [{ term: 5, votedFor: null }, 'A', 4] }, { label: 'voted in 3; E asks in 4', input: [{ term: 3, votedFor: 'A' }, 'E', 4] }],
  trace([m0, cand, term]) {
    const m = { ...m0 }
    const frames = [{ at: 'old', via: null, vars: { 'machine term': m.term, votedFor: m.votedFor ?? 'none', cand, term }, say: `${cand} asks for a vote in term ${term}.` }]
    if (term < m.term) { frames.push({ at: 'no1', via: 'y1', vars: {}, say: `The machine is already in term ${m.term}: ${cand} is out of date.` }); return frames }
    frames.push({ at: 'newer', via: 'n1', vars: {}, say: term > m.term ? `Term ${term} is newer than ${m.term}.` : 'The same term.' })
    if (term > m.term) { m.term = term; m.votedFor = null; frames.push({ at: 'move', via: 'y2', vars: { 'machine term': m.term, votedFor: 'none' }, say: 'The machine moves to the new term; its old vote belonged to the old term.' }) }
    frames.push({ at: 'free', via: term === m0.term ? 'n2' : 'back2', vars: { votedFor: m.votedFor ?? 'none' }, say: m.votedFor === null ? 'It hasn\'t voted in this term.' : m.votedFor === cand ? `It already voted for ${cand}: say yes again.` : `It already voted for ${m.votedFor} in this term.` })
    if (m.votedFor === null || m.votedFor === cand) { frames.push({ at: 'yes', via: 'y3', vars: { votedFor: cand }, say: 'Vote granted, and remembered.' }) } else frames.push({ at: 'no2', via: 'n3', vars: {}, say: 'One vote per term: refused.' })
    return frames
  },
}

const FOUR = ['alpha', 'bravo', 'delta', 'hotel']
const ringOwner = {
  ...loopChart('ringOwner(ring, key)', 'p = hash(key, 1000)', 'another machine\nround the ring?', [
    { id: 'pos', text: 'its pos ≥ p?', diamond: true, exit: { id: 'own', text: 'that one\nowns key' } },
  ], 'none: wrap to\nring[0]'),
  examples: [{ label: 'cat', input: 'cat' }, { label: 'dog', input: 'dog' }, { label: 'pig (wraps)', input: 'pig' }],
  trace(key) {
    const ring = FOUR.map(name => ({ name, pos: hash(name, 1000) })).sort((a, b) => a.pos - b.pos)
    const p = hash(key, 1000)
    const frames = [{ at: 'init', via: null, vars: { p, ring: ring.map(r => `${r.name}@${r.pos}`).join(' ') }, say: `"${key}" sits at ${p} on the ring.` }]
    let via = 'a'
    for (const r of ring) {
      frames.push({ at: 'cond', via, vars: { machine: r.name, pos: r.pos }, say: `${r.name} at ${r.pos}.` })
      frames.push({ at: 'pos', via: 'y', vars: {}, say: r.pos >= p ? `${r.pos} ≥ ${p}.` : `${r.pos} < ${p}: keep going round.` })
      if (r.pos >= p) { frames.push({ at: 'own', via: 'x0', vars: { owner: r.name }, say: `${r.name} is the first machine at or after ${p}.` }); return frames }
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: `No machine sits at ${p} or beyond.` })
    frames.push({ at: 'done', via: 'n', vars: { owner: ring[0].name }, say: `Past 999 the ring starts again at 0: ${ring[0].name} owns it.` })
    return frames
  },
}

const commitPoint = {
  ...loopChart('commitIndex(lengths)', 'sorted = lengths,\nlargest first', 'fewer than a\nmajority counted?', [
    { id: 'count', text: 'next length: one more\nmachine has at least it' },
  ], 'that one is\ncommitted'),
  examples: [{ label: '7, 5, 9, 3, 5', input: [7, 5, 9, 3, 5] }, { label: '10, 0, 0, 0, 0', input: [10, 0, 0, 0, 0] }],
  trace(lengths) {
    const sorted = [...lengths].sort((a, b) => b - a), need = Math.floor(lengths.length / 2) + 1
    const frames = [{ at: 'init', via: null, vars: { sorted: sorted.join(', '), majority: need }, say: `Sorted: ${sorted.join(', ')}. A majority of ${lengths.length} is ${need}.` }]
    let via = 'a'
    for (let k = 0; k < need; k++) {
      frames.push({ at: 'cond', via, vars: { counted: k }, say: `${k} counted.` })
      frames.push({ at: 'count', via: 'y', vars: { length: sorted[k], machines: k + 1 }, say: `${k + 1} machine${k ? 's have' : ' has'} at least ${sorted[k]} entries.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: { counted: need }, say: 'A majority counted.' })
    frames.push({ at: 'done', via: 'n', vars: { commit: sorted[need - 1] }, say: `Entries up to ${sorted[need - 1]} are on ${need} machines: committed. Any 2 crashes leave at least one holder.` })
    return frames
  },
}

export const FLOWS11 = { catchUp, suspect, quorumRead, requestVote, ringOwner, commitPoint }
