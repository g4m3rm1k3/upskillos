// Flow charts for stage 14 (invention), in the form described in flows.js.
import { loopChart } from './flows7.js'

const r2 = x => Math.round(x * 100) / 100
const meanOf = xs => xs.reduce((s, x) => s + x, 0) / xs.length
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 } }
function insCount(list) { const a = [...list]; let c = 0; for (let i = 1; i < a.length; i++) { let j = i; while (j > 0) { c++; if (a[j - 1] <= a[j]) break; [a[j - 1], a[j]] = [a[j], a[j - 1]]; j-- } } return c }
function mergeCount(list) { let c = 0; const ms = l => { if (l.length <= 1) return l; const m = Math.floor(l.length / 2), a = ms(l.slice(0, m)), b = ms(l.slice(m)), out = []; let i = 0, j = 0; while (i < a.length && j < b.length) { c++; out.push(a[i] <= b[j] ? a[i++] : b[j++]) } return [...out, ...a.slice(i), ...b.slice(j)] }; ms(list); return c }

const winRate = {
  ...loopChart('winRate(sortA, sortB, make, seeds)', 'wins = 0', 'another seed?', [
    { id: 'make', text: 'list = make(seed)\n(the same list for both)' },
    { id: 'cmp', text: 'A\'s comparisons fewer\nthan B\'s? wins + 1' },
  ], 'wins / seeds'),
  examples: [{ label: 'nearly sorted, seeds 1–4', input: 'near' }, { label: 'random, seeds 1–4', input: 'rand' }],
  trace(kind) {
    let wins = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { wins }, say: 'Insertion sort (A) against merge sort (B), lists of 16.' }]
    for (let s = 1; s <= 4; s++) {
      const r = rng(s)
      const list = kind === 'near' ? (() => { const a = Array.from({ length: 16 }, (_, i) => i + 1); for (let k = 0; k < 2; k++) { const i = Math.floor(r() * 15); [a[i], a[i + 1]] = [a[i + 1], a[i]] } return a })() : Array.from({ length: 16 }, () => Math.floor(r() * 100))
      frames.push({ at: 'cond', via, vars: { seed: s }, say: `Seed ${s}.` })
      frames.push({ at: 'make', via: 'y', vars: { list: list.join(' ') }, say: kind === 'near' ? 'Nearly sorted.' : 'Random.' })
      const a = insCount(list), b = mergeCount(list)
      if (a < b) wins++
      frames.push({ at: 'cmp', via: 'e0', vars: { A: a, B: b, wins }, say: a < b ? `${a} < ${b}: a win for insertion sort.` : `${a} is not fewer than ${b}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'All seeds tried.' })
    frames.push({ at: 'done', via: 'n', vars: { rate: wins / 4 }, say: `Win rate ${wins / 4}.` })
    return frames
  },
}

const stdDev = {
  ...loopChart('stdDev(xs)', 'm = mean(xs)', 'another x?', [
    { id: 'sq', text: '(x − m)²: its squared\ndistance from the mean' },
  ], 'sqrt(mean of\nthe squares)'),
  examples: [{ label: '2 4 4 4 5 5 7 9', input: [2, 4, 4, 4, 5, 5, 7, 9] }, { label: '297 304 314', input: [297, 304, 314] }],
  trace(xs) {
    const m = meanOf(xs), sq = []
    const frames = [{ at: 'init', via: null, vars: { m: r2(m) }, say: `Mean ${r2(m)}.` }]
    let via = 'a'
    for (const x of xs) {
      frames.push({ at: 'cond', via, vars: { x }, say: `${x}.` })
      sq.push((x - m) ** 2)
      frames.push({ at: 'sq', via: 'y', vars: { squares: sq.map(r2).join(' ') }, say: `(${x} − ${r2(m)})² = ${r2((x - m) ** 2)}.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'All squared.' })
    frames.push({ at: 'done', via: 'n', vars: { 'mean square': r2(meanOf(sq)), sd: r2(Math.sqrt(meanOf(sq))) }, say: `√${r2(meanOf(sq))} = ${r2(Math.sqrt(meanOf(sq)))}.` })
    return frames
  },
}

const permutation = {
  ...loopChart('permutationTest(a, b, seed, rounds)', 'observed = |mean a − mean b|\npool = a and b together', 'another round?', [
    { id: 'shuf', text: 'shuffle the pool;\nfirst |a| vs the rest' },
    { id: 'gap', text: 'gap ≥ observed?\nif so, hits + 1' },
  ], 'p = hits /\nrounds'),
  examples: [{ label: 'a = 5 6 7, b = 1 2 3', input: [[5, 6, 7], [1, 2, 3]] }, { label: 'a = 2 5 3, b = 4 1 3', input: [[2, 5, 3], [4, 1, 3]] }],
  trace([a, b]) {
    const obs = Math.abs(meanOf(a) - meanOf(b)), pool = [...a, ...b], r = rng(1)
    let hits = 0, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { observed: r2(obs) }, say: `Real gap ${r2(obs)}.` }]
    for (let k = 1; k <= 6; k++) {
      frames.push({ at: 'cond', via, vars: { round: k }, say: `Round ${k}.` })
      const s = [...pool]
      for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [s[i], s[j]] = [s[j], s[i]] }
      const g = Math.abs(meanOf(s.slice(0, a.length)) - meanOf(s.slice(a.length)))
      frames.push({ at: 'shuf', via: 'y', vars: { first: s.slice(0, a.length).join(' '), rest: s.slice(a.length).join(' ') }, say: 'Dealt into two new groups.' })
      if (g >= obs) hits++
      frames.push({ at: 'gap', via: 'e0', vars: { gap: r2(g), hits }, say: g >= obs ? `Gap ${r2(g)}: as big as the real one.` : `Gap ${r2(g)}: smaller.` })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'Six rounds here; the real test uses a thousand.' })
    frames.push({ at: 'done', via: 'n', vars: { p: r2(hits / 6) }, say: hits ? `${hits} of 6 shuffles matched the real gap.` : 'No shuffle matched it.' })
    return frames
  },
}

const crossover = {
  ...loopChart('crossover(sizes, seeds)', 'ans = null; start at\nthe largest size', 'another size\n(going down)?', [
    { id: 'means', text: 'mean comparisons of\nboth sorts at this size' },
    { id: 'lead', text: 'merge lower?', diamond: true, exit: { id: 'stop', kind: 'refuse', text: 'no: stop\nhere' } },
    { id: 'keep', text: 'yes: ans = this size', after: undefined },
  ], 'return ans'),
  examples: [{ label: 'sizes 2–16', input: [2, 3, 4, 5, 6, 8, 10, 12, 16] }],
  trace(sizes) {
    const ins = { 2: 1, 3: 2.57, 4: 4.6, 5: 6.93, 6: 9.93, 8: 17.83, 10: 26.7, 12: 38.2, 16: 67.77 }
    const mer = { 2: 1, 3: 2, 4: 4.73, 5: 6.97, 6: 9.13, 8: 15.9, 10: 21.87, 12: 28.37, 16: 45.93 }
    let ans = null, via = 'a'
    const frames = [{ at: 'init', via: null, vars: {}, say: 'Means over 30 seeds (measured in 14.4).' }]
    for (let k = sizes.length - 1; k >= 0; k--) {
      const n = sizes[k]
      frames.push({ at: 'cond', via, vars: { n }, say: `Size ${n}.` })
      frames.push({ at: 'means', via: 'y', vars: { insertion: ins[n], merge: mer[n] }, say: `Insertion ${ins[n]}, merge ${mer[n]}.` })
      const lead = mer[n] < ins[n]
      frames.push({ at: 'lead', via: 'e0', vars: {}, say: lead ? 'Merge is lower.' : 'Merge is not lower.' })
      if (!lead) { frames.push({ at: 'stop', via: 'x1', vars: { ans }, say: `Stop: merge doesn't stay ahead below ${ans}.` }); return frames }
      ans = n
      frames.push({ at: 'keep', via: 'e1', vars: { ans }, say: `So far merge stays ahead from ${n}.` })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: { ans }, say: `From ${ans}.` })
    return frames
  },
}

const synthesize = {
  ...loopChart('synthesize(examples, rounds)', 'pool = x, 1, 2', 'another round?', [
    { id: 'sig', text: 'each expression: its\noutputs on the inputs' },
    { id: 'dup', text: 'outputs seen before?\nthen drop it' },
    { id: 'hit', text: 'outputs = wanted?', diamond: true, exit: { id: 'found', text: 'return it' } },
    { id: 'grow', text: 'pool = kept + every\npair joined by + − ×', after: 'no' },
  ], 'null'),
  examples: [{ label: '(1→2) (2→5) (3→10)', input: [[1, 2], [2, 5], [3, 10]] }, { label: '(1→3) (2→4)', input: [[1, 3], [2, 4]] }],
  trace(examples) {
    const ev = (e, x) => (e === 'x' ? x : typeof e === 'number' ? e : (([op, a, b]) => { const l = ev(a, x), r = ev(b, x); return op === '+' ? l + r : op === '-' ? l - r : l * r })(e))
    const show = e => (Array.isArray(e) ? `(${show(e[1])} ${e[0]} ${show(e[2])})` : String(e))
    const want = JSON.stringify(examples.map(q => q[1]))
    let pool = ['x', 1, 2], via = 'a'
    const frames = [{ at: 'init', via: null, vars: { wanted: want }, say: `Wanted outputs ${want}.` }]
    for (let round = 0; round <= 2; round++) {
      frames.push({ at: 'cond', via, vars: { round, pool: pool.length }, say: `Round ${round}: ${pool.length} expressions to test.` })
      const seen = new Set(), kept = []
      let found = null
      for (const e of pool) { const sig = JSON.stringify(examples.map(([x]) => ev(e, x))); if (seen.has(sig)) continue; seen.add(sig); kept.push(e); if (sig === want) { found = e; break } }
      frames.push({ at: 'sig', via: 'y', vars: { first: kept.slice(0, 4).map(show).join(', ') }, say: 'Each one evaluated on the example inputs.' })
      frames.push({ at: 'dup', via: 'e0', vars: { kept: kept.length, dropped: pool.length - kept.length }, say: `${pool.length - kept.length} behaved like one already kept.` })
      frames.push({ at: 'hit', via: 'e1', vars: {}, say: found ? `${show(found)} matches.` : 'None match yet.' })
      if (found) { frames.push({ at: 'found', via: 'x2', vars: { answer: show(found) }, say: 'Found.' }); return frames }
      if (round === 2) break
      const next = []
      for (const op of ['+', '-', '*']) for (const a of kept) for (const b of kept) next.push([op, a, b])
      pool = [...kept, ...next]
      frames.push({ at: 'grow', via: 'e2', vars: { built: next.length }, say: `Joined into ${next.length} new expressions.` })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: {}, say: 'Out of rounds: nothing fits.' })
    return frames
  },
}

const skipMerge = {
  title: 'skipMergeSort(list, count)',
  width: 480,
  height: 330,
  blocks: {
    base: { kind: 'check', diamond: [220, 30, 120, 24], text: '0 or 1 items?' },
    ret: { kind: 'done', box: [356, 12, 120, 36], text: 'return it' },
    halves: { kind: 'data', box: [90, 84, 260, 40], text: 'sort both halves\n(skipMergeSort again)' },
    check: { kind: 'check', diamond: [220, 180, 130, 28], text: 'left\'s last ≤\nright\'s first?' },
    join: { kind: 'done', box: [366, 162, 110, 36], text: 'join them:\n1 comparison' },
    merge: { kind: 'data', box: [90, 250, 260, 40], text: 'merge them as before' },
  },
  edges: {
    x0: { points: [[340, 30], [356, 30]], label: 'yes', at: [338, 20] },
    e1: { points: [[220, 54], [220, 84]], label: 'no', at: [228, 70] },
    e2: { points: [[220, 124], [220, 152]] },
    x2: { points: [[350, 180], [366, 180]], label: 'yes', at: [348, 170] },
    e3: { points: [[220, 208], [220, 250]], label: 'no', at: [228, 228] },
  },
  examples: [{ label: '[1, 2, 3, 4]', input: [1, 2, 3, 4] }, { label: '[3, 1, 4, 2]', input: [3, 1, 4, 2] }],
  trace(list) {
    const mid = list.length / 2, l = [...list.slice(0, mid)].sort((a, b) => a - b), r = [...list.slice(mid)].sort((a, b) => a - b)
    const frames = [
      { at: 'base', via: null, vars: { list: `[${list}]` }, say: `${list.length} items: not trivially sorted.` },
      { at: 'halves', via: 'e1', vars: { left: `[${l}]`, right: `[${r}]` }, say: 'Both halves sorted (each by the same function).' },
      { at: 'check', via: 'e2', vars: { "left's last": l[l.length - 1], "right's first": r[0] }, say: `Is ${l[l.length - 1]} ≤ ${r[0]}?` },
    ]
    if (l[l.length - 1] <= r[0]) frames.push({ at: 'join', via: 'x2', vars: { result: `[${[...l, ...r]}]`, comparisons: 1 }, say: 'Yes: already in order. Join; merging would have cost 2.' })
    else frames.push({ at: 'merge', via: 'e3', vars: { result: `[${[...l, ...r].sort((a, b) => a - b)}]` }, say: 'No: merge as usual. The check cost one extra comparison.' })
    return frames
  },
}

export const FLOWS16 = { winRate, stdDev, permutation, crossover, synthesize, skipMerge }
