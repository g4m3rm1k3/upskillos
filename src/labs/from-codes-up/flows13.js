// Flow charts for stage 11 (parallel computing), in the form described in flows.js.
import { loopChart } from './flows7.js'

/** The 11.1 lister, written out here so the chart can trace it call by call. */
function lists(a, b, depth, frames) {
  frames.push({ at: 'call', via: depth ? 'rec' : null, vars: { a, b, depth }, say: `interleavings(${a}, ${b}).` })
  if (a === 0 || b === 0) {
    const only = a === 0 ? Array(b).fill(1) : Array(a).fill(0)
    frames.push({ at: 'empty', via: 'e1', vars: {}, say: a === 0 ? 'No steps of thread 0 left.' : 'No steps of thread 1 left.' })
    frames.push({ at: 'one', via: 'x1', vars: { result: `[[${only}]]` }, say: `Only one order: [${only}].` })
    return [only]
  }
  frames.push({ at: 'empty', via: 'e1', vars: {}, say: 'Both threads still have steps.' })
  frames.push({ at: 'zero', via: 'e2', vars: { 'first step': 0 }, say: `Thread 0 first, then interleave (${a - 1}, ${b}).` })
  const z = lists(a - 1, b, depth + 1, frames).map(s => [0, ...s])
  frames.push({ at: 'one1', via: 'e3', vars: { 'first step': 1, 'so far': z.length }, say: `Back in (${a}, ${b}): ${z.length} lists start with 0. Now thread 1 first, then (${a}, ${b - 1}).` })
  const o = lists(a, b - 1, depth + 1, frames).map(s => [1, ...s])
  frames.push({ at: 'join', via: 'e4', vars: { count: z.length + o.length }, say: `(${a}, ${b}): ${z.length} + ${o.length} = ${z.length + o.length} orders.` })
  return [...z, ...o]
}

const interleavings = {
  title: 'interleavings(a, b)',
  width: 480,
  height: 352,
  blocks: {
    call: { kind: 'data', box: [90, 10, 260, 40], text: 'interleavings(a, b)' },
    empty: { kind: 'check', diamond: [220, 100, 120, 26], text: 'a or b is 0?' },
    one: { kind: 'done', box: [356, 82, 120, 36], text: 'the one order\nleft' },
    zero: { kind: 'data', box: [90, 160, 260, 40], text: '0, then each of\ninterleavings(a − 1, b)' },
    one1: { kind: 'data', box: [90, 230, 260, 40], text: '1, then each of\ninterleavings(a, b − 1)' },
    join: { kind: 'done', box: [90, 300, 260, 40], text: 'return both lists, joined' },
  },
  edges: {
    e1: { points: [[220, 50], [220, 74]] },
    x1: { points: [[340, 100], [356, 100]], label: 'yes', at: [338, 90] },
    e2: { points: [[220, 126], [220, 160]], label: 'no', at: [228, 140] },
    e3: { points: [[220, 200], [220, 230]] },
    e4: { points: [[220, 270], [220, 300]] },
    rec: { points: [[90, 180], [30, 180], [30, 30], [90, 30]], label: 'call', at: [34, 110] },
  },
  examples: [{ label: '(1, 1)', input: [1, 1] }, { label: '(2, 1)', input: [2, 1] }, { label: '(2, 2)', input: [2, 2] }],
  trace([a, b]) {
    const frames = []
    lists(a, b, 0, frames)
    return frames
  },
}

/** Two threads, A and B, both running lock L, then one step inside, then unlock. Order says who runs. */
const testAndSet = {
  ...loopChart('a thread taking lock L', 'next step: lock L', 'testAndSet(L)\nwas 1?', [
    { id: 'spin', text: 'taken: stay on this step\n(spin), lose the turn' },
  ], 'it was 0:\nyou have it'),
  examples: [{ label: 'A first, B tries', input: [0, 1, 1, 0, 1, 0, 1] }, { label: 'B first', input: [1, 0, 0, 1, 0, 1, 0] }],
  trace(order) {
    const ops = ['lock', 'work', 'unlock']
    const pc = [0, 0]
    let L = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { L: 0 }, say: 'Both threads start at lock L. L = 0: free.' }]
    for (const t of order) {
      const name = 'AB'[t]
      if (pc[t] >= 3) continue
      const op = ops[pc[t]]
      if (op === 'lock') {
        const old = L
        L = 1
        frames.push({ at: 'cond', via, vars: { thread: name, 'testAndSet gave': old, L }, say: `${name}: testAndSet sets L to 1 and gives back ${old}, in one step.` })
        if (old === 1) { frames.push({ at: 'spin', via: 'y', vars: { thread: name }, say: `${old}: someone has it. ${name} stays on lock and tries next turn.` }); via = 'back'; continue }
        frames.push({ at: 'done', via: 'n', vars: { thread: name, L }, say: `0: it was free, and now ${name} holds it.` })
        pc[t]++
      } else if (op === 'work') {
        pc[t]++
        frames.push({ at: 'done', via: null, vars: { thread: name }, say: `${name} works inside the critical section.` })
      } else {
        L = 0
        pc[t]++
        frames.push({ at: 'init', via: null, vars: { thread: name, L }, say: `${name} unlocks: L = 0. The other thread's next try will succeed.` })
      }
      via = 'a'
    }
    return frames
  },
}

const findCycle = {
  title: 'findCycle(graph): visit(n)',
  width: 480,
  height: 372,
  blocks: {
    open: { kind: 'data', box: [90, 10, 260, 40], text: 'mark n open, push it on path' },
    more: { kind: 'check', diamond: [220, 100, 120, 26], text: 'another arrow\nn → m?' },
    pop: { kind: 'done', box: [356, 82, 120, 36], text: 'pop n, mark\ndone, null' },
    isOpen: { kind: 'check', diamond: [220, 180, 120, 26], text: 'm open (on\nthe path)?' },
    cycle: { kind: 'refuse', box: [356, 162, 120, 36], text: 'cycle: path\nfrom m on' },
    unseen: { kind: 'check', diamond: [220, 260, 120, 26], text: 'm unseen?' },
    visit: { kind: 'data', box: [90, 320, 260, 40], text: 'visit(m)' },
  },
  edges: {
    e1: { points: [[220, 50], [220, 74]] },
    x1: { points: [[340, 100], [356, 100]], label: 'no', at: [338, 90] },
    e2: { points: [[220, 126], [220, 154]], label: 'yes', at: [228, 140] },
    x2: { points: [[340, 180], [356, 180]], label: 'yes', at: [338, 170] },
    e3: { points: [[220, 206], [220, 234]], label: 'no', at: [228, 220] },
    skip: { points: [[100, 260], [30, 260], [30, 100], [100, 100]], label: 'no: done', at: [34, 200] },
    e4: { points: [[220, 286], [220, 320]], label: 'yes', at: [228, 302] },
    rec: { points: [[350, 340], [460, 340], [460, 30], [350, 30]], label: 'call', at: [430, 250] },
  },
  examples: [
    { label: 'A → B → A', input: { A: ['B'], B: ['A'] } },
    { label: 'D → A → B → C → A', input: { D: ['A'], A: ['B'], B: ['C'], C: ['A'] } },
    { label: 'A → B → C (no cycle)', input: { A: ['B'], B: ['C'], C: [] } },
  ],
  trace(graph) {
    const state = {}, path = [], frames = []
    let found = null
    const show = () => ({ path: path.join(' → ') || '(empty)', done: Object.keys(state).filter(k => state[k] === 'done').join(', ') || 'none' })
    const visit = (n, via) => {
      state[n] = 'open'; path.push(n)
      frames.push({ at: 'open', via, vars: { n, ...show() }, say: `Visit ${n}: it is on the path now.` })
      for (const m of graph[n] ?? []) {
        frames.push({ at: 'more', via: 'e1', vars: { n, m }, say: `${n} waits for ${m}.` })
        frames.push({ at: 'isOpen', via: 'e2', vars: { [m]: state[m] ?? 'unseen' }, say: state[m] === 'open' ? `${m} is on the path.` : `${m} is not on the path.` })
        if (state[m] === 'open') {
          found = path.slice(path.indexOf(m))
          frames.push({ at: 'cycle', via: 'x2', vars: { cycle: found.join(' → ') + ' → ' + m }, say: `A cycle: ${found.join(' → ')} and back to ${m}. Everyone in it waits for the next.` })
          return true
        }
        frames.push({ at: 'unseen', via: 'e3', vars: {}, say: state[m] ? `${m} is done: nothing new there.` : `${m} is unseen: go deeper.` })
        if (!state[m]) { if (visit(m, ['e4', 'rec'])) return true } else frames.push({ at: 'more', via: 'skip', vars: {}, say: 'Next arrow.' })
      }
      frames.push({ at: 'more', via: 'e1', vars: { n }, say: `${n} has no more arrows.` })
      path.pop(); state[n] = 'done'
      frames.push({ at: 'pop', via: 'x1', vars: { n, ...show() }, say: `${n} is fully explored with no cycle through it: done.` })
      return false
    }
    for (const n of Object.keys(graph)) if (!state[n] && visit(n, null)) break
    if (!found) frames.push({ at: 'pop', via: null, vars: { result: 'null' }, say: 'Every node is done and no cycle: no deadlock.' })
    return frames
  },
}

const splitSum = {
  ...loopChart('splitSum(list, k)', 'len = ceil(n / k); split\ninto chunks, all at once', 'another\npartial sum?', [
    { id: 'add', text: 'total = total + it\n(one step each)' },
  ], 'time = len +\nchunks − 1'),
  examples: [{ label: '1 to 12, k = 3', input: [12, 3] }, { label: '1 to 12, k = 4', input: [12, 4] }, { label: '1 to 12, k = 12', input: [12, 12] }],
  trace([n, k]) {
    const list = Array.from({ length: n }, (_, i) => i + 1)
    const len = Math.ceil(n / k), parts = []
    for (let i = 0; i < n; i += len) parts.push(list.slice(i, i + len).reduce((s, x) => s + x, 0))
    const frames = [{ at: 'init', via: null, vars: { len, partials: `[${parts}]`, 'time so far': len }, say: `${parts.length} workers each add ${len} numbers at the same time: ${len} steps, giving [${parts}].` }]
    let total = parts[0], via = 'a', time = len
    for (let i = 1; i < parts.length; i++) {
      frames.push({ at: 'cond', via, vars: { next: parts[i] }, say: `Partial sum ${i}: ${parts[i]}.` })
      total += parts[i]; time++
      frames.push({ at: 'add', via: 'y', vars: { total, time }, say: `One worker adds it: ${total}. This part can't be split.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'All partial sums added.' })
    frames.push({ at: 'done', via: 'n', vars: { total, time, speedup: Math.round((n / time) * 100) / 100 }, say: `${len} + ${parts.length - 1} = ${time} steps against ${n} for one worker.` })
    return frames
  },
}

const pipeline = {
  ...loopChart('pipeline(items, stages)', 'queue 0 = items;\nthe other queues empty', 'items still\nnot out?', [
    { id: 'tick', text: 'tick: for each worker,\nlast to first' },
    { id: 'move', text: 'take one from my queue,\ndo my stage, pass it on' },
  ], 'return the\nlast queue'),
  examples: [{ label: '3 items, 2 stages', input: [3, 2] }, { label: '4 items, 3 stages', input: [4, 3] }],
  trace([n, s]) {
    const q = [Array.from({ length: n }, (_, i) => `i${i + 1}`), ...Array.from({ length: s }, () => [])]
    const show = () => Object.fromEntries(q.map((x, i) => [i === 0 ? 'in' : i === s ? 'out' : `q${i}`, `[${x.join(' ')}]`]))
    const frames = [{ at: 'init', via: null, vars: show(), say: `${n} items wait for ${s} workers.` }]
    let ticks = 0, via = 'a'
    while (q[s].length < n) {
      frames.push({ at: 'cond', via, vars: { out: q[s].length }, say: `${q[s].length} of ${n} out.` })
      ticks++
      frames.push({ at: 'tick', via: 'y', vars: { tick: ticks }, say: `Tick ${ticks}.` })
      const moved = []
      for (let i = s - 1; i >= 0; i--) if (q[i].length) { const it = q[i].shift(); q[i + 1].push(it); moved.push(`worker ${i + 1} moves ${it}`) }
      frames.push({ at: 'move', via: 'e0', vars: show(), say: `${moved.join('; ')}: all at once.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'Everything is out.' })
    frames.push({ at: 'done', via: 'n', vars: { ticks, 'one worker': n * s }, say: `${ticks} ticks = ${n} + ${s} − 1, against ${n * s} stage-steps for one worker.` })
    return frames
  },
}

/** Two opposite transfers, a→b and b→a, each locking two accounts; turns alternate. */
const orderedLocks = {
  title: 'two transfers taking two locks',
  width: 480,
  height: 360,
  blocks: {
    order: { kind: 'data', box: [90, 10, 260, 40], text: 'choose the lock order:\nas written, or a then b' },
    first: { kind: 'data', box: [90, 80, 260, 40], text: 'each takes its first lock' },
    wait: { kind: 'check', diamond: [220, 170, 120, 26], text: 'second lock\nheld by other?' },
    dead: { kind: 'refuse', box: [356, 152, 120, 36], text: 'each waits\nfor the other' },
    move: { kind: 'data', box: [90, 230, 260, 40], text: 'move the money, unlock' },
    done: { kind: 'done', box: [90, 300, 260, 40], text: 'both finish; total kept' },
  },
  edges: {
    e1: { points: [[220, 50], [220, 80]] },
    e2: { points: [[220, 120], [220, 144]] },
    x2: { points: [[340, 170], [356, 170]], label: 'yes', at: [338, 160] },
    e3: { points: [[220, 196], [220, 230]], label: 'no', at: [228, 212] },
    e4: { points: [[220, 270], [220, 300]] },
  },
  examples: [{ label: 'lock from, then to', input: 'written' }, { label: 'alphabetical', input: 'sorted' }],
  trace(mode) {
    const t1 = ['a', 'b'], t2 = mode === 'sorted' ? ['a', 'b'] : ['b', 'a']
    const frames = [{ at: 'order', via: null, vars: { 'T1 (a→b) locks': t1.join(' then '), 'T2 (b→a) locks': t2.join(' then ') }, say: mode === 'sorted' ? 'Both take a first, whatever the direction.' : 'Each locks its "from" account first.' }]
    const held = { a: null, b: null }
    held[t1[0]] = 'T1'
    const t2got = held[t2[0]] === null
    if (t2got) held[t2[0]] = 'T2'
    frames.push({ at: 'first', via: 'e1', vars: { 'a held by': held.a ?? 'nobody', 'b held by': held.b ?? 'nobody' }, say: t2got ? `T1 takes ${t1[0]}, T2 takes ${t2[0]}.` : `T1 takes a. T2 tries a too: taken, so T2 spins, holding nothing.` })
    const stuck = t2got && held[t1[1]] === 'T2' && held[t2[1]] === 'T1'
    frames.push({ at: 'wait', via: 'e2', vars: { 'T1 wants': t1[1], 'T2 wants': t2got ? t2[1] : 'a' }, say: stuck ? `T1 wants ${t1[1]} (T2 has it); T2 wants ${t2[1]} (T1 has it).` : 'T1 wants b: free, since T2 holds nothing.' })
    if (stuck) { frames.push({ at: 'dead', via: 'x2', vars: { 'wait-for': 'T1 → T2 → T1' }, say: 'A cycle in the wait-for graph: deadlock. Neither moves again.' }); return frames }
    frames.push({ at: 'move', via: 'e3', vars: { 'T1 holds': 'a, b' }, say: 'T1 moves the money and unlocks both. Then T2 takes a and b and does the same.' })
    frames.push({ at: 'done', via: 'e4', vars: { total: 200 }, say: 'Both finished. One order for everyone means nobody holds a later lock while waiting for an earlier one.' })
    return frames
  },
}

export const FLOWS13 = { interleavings, testAndSet, findCycle, splitSum, pipeline, orderedLocks }
