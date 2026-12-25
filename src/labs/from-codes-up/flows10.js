// Flow charts for stage 8 (networks), in the form described in flows.js. The traces use the same seeded
// wire as the lesson (s = s × 16807 mod 2147483647), so a trace's losses match the learner's runs.
import { loopChart } from './flows7.js'

function wire(seed, loss, repeat = 0) {
  let s = seed
  const draw = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  return { pass: () => draw() >= loss, again: () => draw() < repeat }
}
const sumOf = data => data.reduce((s, b, i) => (s + b * (i + 1)) % 251, 0)
const ITEMS = ['h', 'e', 'l', 'l', 'o']
const G = { A: ['B', 'C'], B: ['A', 'D'], C: ['A', 'D', 'E'], D: ['B', 'C', 'F'], E: ['C', 'F'], F: ['D', 'E'] }

const frameOk = {
  ...loopChart('frameOk(frame) → checksum(data)', 'sum = 0', 'another byte\nat position i?', [
    { id: 'add', text: 'sum = (sum + byte × (i + 1))\nmod 251' },
  ], 'equal to\nframe.sum?'),
  examples: [{ label: '[10, 20] sent as is', input: [[10, 20], 50] }, { label: 'swapped to [20, 10]', input: [[20, 10], 50] }, { label: 'a bit flipped', input: [[10, 28], 50] }],
  trace([data, sent]) {
    const frames = [{ at: 'init', via: null, vars: { data: JSON.stringify(data), 'frame.sum': sent }, say: 'The receiver works the checksum out again from the data that arrived.' }]
    let sum = 0, via = 'a'
    data.forEach((b, i) => {
      frames.push({ at: 'cond', via, vars: { i, byte: b }, say: `Position ${i}: byte ${b}.` })
      const before = sum
      sum = (sum + b * (i + 1)) % 251
      frames.push({ at: 'add', via: 'y', vars: { sum }, say: `${before} + ${b} × ${i + 1} = ${before + b * (i + 1)}${before + b * (i + 1) >= 251 ? `, mod 251 = ${sum}` : ''}.` })
      via = 'back'
    })
    frames.push({ at: 'cond', via, vars: {}, say: 'Every byte counted.' })
    frames.push({ at: 'done', via: 'n', vars: { computed: sum, sent, ok: sum === sent }, say: sum === sent ? 'They match: the frame is accepted.' : `${sum} ≠ ${sent}: damaged, thrown away.` })
    return frames
  },
}

const transmit = {
  ...loopChart('transmit(wire, frames)', 'out = []', 'another frame f?', [
    { id: 'pass', text: 'wire.pass()? one draw', diamond: true, exit: { id: 'lost', text: 'lost: next', kind: 'refuse' } },
    { id: 'push', text: 'out gets f', after: 'yes' },
    { id: 'again', text: 'wire.again()? another\ndraw: if so, f again' },
  ], 'return out'),
  examples: [{ label: 'seed 31337, loss 0.3, repeat 0.2', input: [31337, 0.3, 0.2] }, { label: 'seed 3, loss 0.5', input: [3, 0.5, 0] }],
  trace([seed, loss, repeat]) {
    let s = seed
    const draw = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
    const out = [], frames = [{ at: 'init', via: null, vars: { seed, loss, repeat }, say: `Seed ${seed}: every draw below follows from it.` }]
    let via = 'a'
    for (const f of ITEMS) {
      frames.push({ at: 'cond', via, vars: { f }, say: `Frame "${f}".` })
      const d = draw()
      frames.push({ at: 'pass', via: 'y', vars: { draw: d.toFixed(3) }, say: d >= loss ? `${d.toFixed(3)} ≥ ${loss}: it survives.` : `${d.toFixed(3)} < ${loss}: lost on the wire.` })
      if (d < loss) { frames.push({ at: 'lost', via: 'x0', vars: {}, say: 'Nothing arrives.' }); via = 'back'; continue }
      out.push(f)
      frames.push({ at: 'push', via: 'e0', vars: { out: out.join('') }, say: `"${f}" arrives.` })
      const r = draw()
      if (r < repeat) out.push(f)
      frames.push({ at: 'again', via: 'e1', vars: { draw: r.toFixed(3), out: out.join('') }, say: r < repeat ? `${r.toFixed(3)} < ${repeat}: it arrives twice.` : 'Once only.' })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'All frames sent.' })
    frames.push({ at: 'done', via: 'n', vars: { out: out.join('') }, say: `Arrived: "${out.join('')}".` })
    return frames
  },
}

const stopWait = {
  ...loopChart('sendReliable(wire, items): one seq', 'sends = sends + 1', 'frame arrived?\n(wire.pass())', [
    { id: 'take', text: 'seq = got.length? take it\n(else a repeat: ignore)' },
    { id: 'ack', text: 'ack back? (wire.pass())', diamond: true, exit: { id: 'nextSeq', text: 'next seq' } },
  ], 'no ack: send\nagain'),
  examples: [{ label: 'seed 7, loss 0.3', input: [7, 0.3] }, { label: 'seed 11, loss 0.5', input: [11, 0.5] }],
  trace([seed, loss]) {
    const w = wire(seed, loss), got = [], frames = []
    let sends = 0
    for (let seq = 0; seq < ITEMS.length && frames.length < 60; seq++) {
      while (true) {
        sends++
        frames.push({ at: 'init', via: null, vars: { seq, sends, got: got.join('') }, say: `Send frame ${seq} ("${ITEMS[seq]}"): send ${sends}.` })
        const arrived = w.pass()
        frames.push({ at: 'cond', via: 'a', vars: { arrived }, say: arrived ? 'It arrives.' : 'Lost on the way.' })
        if (!arrived) { frames.push({ at: 'done', via: 'n', vars: {}, say: 'No ack comes, so after waiting the sender tries again.' }); continue }
        const fresh = seq === got.length
        if (fresh) got.push(ITEMS[seq])
        frames.push({ at: 'take', via: 'y', vars: { got: got.join('') }, say: fresh ? `The receiver expected ${seq}: it takes "${ITEMS[seq]}".` : `The receiver already has ${seq}: a repeat, ignored, but acknowledged again.` })
        const acked = w.pass()
        frames.push({ at: 'ack', via: 'e0', vars: { acked }, say: acked ? 'The ack gets back.' : 'The ack is lost.' })
        if (acked) { frames.push({ at: 'nextSeq', via: 'x1', vars: { sends }, say: seq === ITEMS.length - 1 ? `Done: "${got.join('')}" in ${sends} sends.` : `On to frame ${seq + 1}.` }); break }
        frames.push({ at: 'done', via: null, vars: {}, say: 'The sender hears nothing, so it sends the same frame again.' })
      }
    }
    return frames
  },
}

const nextHop = {
  ...loopChart('nextHop(graph, from, to): bfs', 'queue = [from]\nparent[from] = none', 'queue not empty?', [
    { id: 'take', text: 'node = queue.shift()' },
    { id: 'nbrs', text: 'each unreached neighbour:\nparent = node, queue it' },
  ], 'walk back from\nto via parents'),
  examples: [{ label: 'A to F', input: ['A', 'F'] }, { label: 'E to B', input: ['E', 'B'] }],
  trace([from, to]) {
    const dist = { [from]: 0 }, parent = { [from]: null }, queue = [from]
    const frames = [{ at: 'init', via: null, vars: { queue: from }, say: `Start at ${from}, 0 hops.` }]
    let via = 'a'
    while (queue.length) {
      frames.push({ at: 'cond', via, vars: { queue: queue.join(' ') }, say: `${queue.length} waiting.` })
      const node = queue.shift()
      frames.push({ at: 'take', via: 'y', vars: { node, hops: dist[node] }, say: `Take ${node} from the front (${dist[node]} hops).` })
      const added = []
      for (const n of G[node]) if (!(n in dist)) { dist[n] = dist[node] + 1; parent[n] = node; queue.push(n); added.push(n) }
      frames.push({ at: 'nbrs', via: 'e0', vars: { added: added.join(', ') || 'none', queue: queue.join(' ') }, say: added.length ? `${added.join(', ')} reached from ${node}, ${dist[node] + 1} hops.` : `All of ${node}'s neighbours were already reached.` })
      via = 'back'
    }
    const path = [to]
    while (parent[path[0]] !== null) path.unshift(parent[path[0]])
    frames.push({ at: 'cond', via, vars: {}, say: 'The queue is empty: every reachable machine has its parent.' })
    frames.push({ at: 'done', via: 'n', vars: { path: path.join(' → '), 'next hop': path[1] }, say: `Back from ${to}: ${[...path].reverse().join(' ← ')}. ${from} forwards to ${path[1]}.` })
    return frames
  },
}

const goBackN = {
  ...loopChart('windowSend(wire, items, w)', 'base = 0, got = []', 'base < n ?', [
    { id: 'send', text: 'send base .. base + w − 1\nstop at the first lost' },
    { id: 'recv', text: 'receiver takes them\nin order only' },
    { id: 'ack', text: 'ack back? base = got.length' },
  ], 'return got,\ntrips'),
  examples: [{ label: 'hello, window 3, loss 0.2', input: [7, 0.2, 3] }, { label: 'hello, window 2, no loss', input: [1, 0, 2] }],
  trace([seed, loss, win]) {
    const w = wire(seed, loss), got = []
    let base = 0, trips = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { w: win }, say: `Window ${win}: up to ${win} frames per round trip.` }]
    while (base < ITEMS.length && trips < 20) {
      trips++
      frames.push({ at: 'cond', via, vars: { base, trip: trips }, say: `Round trip ${trips}, from frame ${base}.` })
      const sent = []
      let lostAt = null
      for (let i = base; i < base + win && i < ITEMS.length; i++) { if (!w.pass()) { lostAt = i; break } sent.push(i); if (i === got.length) got.push(ITEMS[i]) }
      frames.push({ at: 'send', via: 'y', vars: { arrived: sent.join(', ') || 'none', lost: lostAt ?? 'none' }, say: lostAt === null ? `Frames ${sent.join(', ')} all arrive.` : `Frame ${lostAt} is lost; the rest of this trip is discarded.` })
      frames.push({ at: 'recv', via: 'e0', vars: { got: got.join('') }, say: `The receiver has "${got.join('')}".` })
      const acked = w.pass()
      if (acked) base = got.length
      frames.push({ at: 'ack', via: 'e1', vars: { base }, say: acked ? `The ack "have everything before ${got.length}" gets back: the window slides to ${base}.` : 'The ack is lost: the sender starts from the same base next trip.' })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: { base }, say: 'All acknowledged.' })
    frames.push({ at: 'done', via: 'n', vars: { got: got.join(''), trips }, say: `"${got.join('')}" in ${trips} round trips.` })
    return frames
  },
}

const serveOnce = {
  title: 'serve(server, req)',
  width: 480, height: 296,
  blocks: {
    seen: { kind: 'check', diamond: [240, 40, 110, 28], text: 'req.id in\nserver.replies?' },
    old: { kind: 'done', box: [372, 22, 104, 36], text: 'return the\nold reply' },
    add: { kind: 'data', box: [110, 100, 260, 44], text: 'now = balance + amount\nserver.data[key] = now' },
    keep: { kind: 'data', box: [110, 175, 260, 44], text: 'server.replies[id] = now\n(remember it)' },
    done: { kind: 'done', box: [150, 250, 180, 36], text: 'return now' },
  },
  edges: {
    yes: { points: [[350, 40], [372, 40]], label: 'yes', at: [350, 28] },
    no: { points: [[240, 68], [240, 100]], label: 'no', at: [248, 86] },
    b: { points: [[240, 144], [240, 175]] },
    c: { points: [[240, 219], [240, 250]] },
  },
  examples: [{ label: 'id 1, then id 1 again', input: [1, 1] }, { label: 'id 1, then id 2', input: [1, 2] }],
  trace(ids) {
    const data = {}, replies = {}, frames = []
    ids.forEach((id, k) => {
      frames.push({ at: 'seen', via: null, vars: { request: `${k + 1}: id ${id}, add 5`, remembered: Object.keys(replies).join(', ') || 'none' }, say: `Request id ${id} arrives.` })
      if (id in replies) { frames.push({ at: 'old', via: 'yes', vars: { reply: replies[id], balance: data.a }, say: `Id ${id} was done already: the same reply, ${replies[id]}, and the balance stays ${data.a}.` }); return }
      data.a = (data.a ?? 0) + 5
      frames.push({ at: 'add', via: 'no', vars: { balance: data.a }, say: `New: add 5, balance ${data.a}.` })
      replies[id] = data.a
      frames.push({ at: 'keep', via: 'b', vars: { remembered: Object.keys(replies).join(', ') }, say: `Remember: id ${id} was answered ${data.a}.` })
      frames.push({ at: 'done', via: 'c', vars: { reply: data.a }, say: 'Reply sent (it may still be lost on the way back).' })
    })
    return frames
  },
}

export const FLOWS10 = { frameOk, transmit, stopWait, nextHop, goBackN, serveOnce }
