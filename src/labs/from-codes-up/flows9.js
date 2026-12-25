// Flow charts for stage 7 (storage), in the form described in flows.js. The traces redo the reference
// code's work on small tables: rows [key, key × 10] two to a block, as sampleTable makes them.
import { loopChart } from './flows7.js'

const table = n => Array.from({ length: Math.ceil(n / 2) }, (_, b) => [b * 2 + 1, b * 20 + 10, b * 2 + 2, b * 20 + 20].slice(0, Math.min(4, (n - b * 2) * 2)))
const pickOf = (keys, key) => { let at = -1; keys.forEach((k, i) => { if (k <= key) at = i }); return at }

const scanFor = {
  ...loopChart('scanFor(disk, name, key)', 'blocks = disk.dir[name]', 'another block?', [
    { id: 'read', text: 'b = readBlock(disk, k)\none read, counted' },
    { id: 'rows', text: 'a row in b\nhas the key?', diamond: true, exit: { id: 'hit', text: 'return\nits value' } },
  ], 'return null'),
  examples: [{ label: 'key 7 of 10', input: [10, 7] }, { label: 'key 99 of 10', input: [10, 99] }, { label: 'key 1 of 10', input: [10, 1] }],
  trace([n, key]) {
    const blocks = table(n)
    const frames = [{ at: 'init', via: null, vars: { blocks: blocks.length, key }, say: `${n} rows in ${blocks.length} blocks. Looking for key ${key}.` }]
    let via = 'a'
    for (let k = 0; k < blocks.length; k += 1) {
      frames.push({ at: 'cond', via, vars: { k, reads: k }, say: `Block ${k} is next.` })
      frames.push({ at: 'read', via: 'y', vars: { b: JSON.stringify(blocks[k]), reads: k + 1 }, say: `Read ${k + 1}: block ${k} holds keys ${blocks[k].filter((_, i) => i % 2 === 0).join(' and ')}.` })
      const i = blocks[k].findIndex((v, j) => j % 2 === 0 && v === key)
      frames.push({ at: 'rows', via: 'e0', vars: {}, say: i >= 0 ? `Key ${key} is here.` : `Not here.` })
      if (i >= 0) { frames.push({ at: 'hit', via: 'x1', vars: { value: blocks[k][i + 1], reads: k + 1 }, say: `Found after ${k + 1} read${k ? 's' : ''}.` }); return frames }
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'No blocks left.' })
    frames.push({ at: 'done', via: 'n', vars: { reads: blocks.length }, say: `Every one of the ${blocks.length} blocks was read to be sure.` })
    return frames
  },
}

const indexFind = {
  ...loopChart('indexFind(disk, index, key)', 'lo = 0, hi = last entry\nfound = -1', 'lo <= hi ?', [
    { id: 'mid', text: 'mid = middle of lo..hi\n(no disk read)' },
    { id: 'le', text: 'first key ≤ key?\nyes: found = mid, lo = mid + 1\nno: hi = mid − 1' },
  ], 'read block\nindex[found]'),
  examples: [{ label: 'key 77 of 100', input: [100, 77] }, { label: 'key 0 (below all)', input: [100, 0] }],
  trace([n, key]) {
    const index = table(n).map((b, k) => [b[0], k])
    let lo = 0, hi = index.length - 1, found = -1, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { entries: index.length, key }, say: `The index holds ${index.length} first keys: 1, 3, 5, … one per block.` }]
    while (true) {
      frames.push({ at: 'cond', via, vars: { lo, hi, found }, say: lo <= hi ? `Entries ${lo}..${hi} are left.` : 'Nothing left to halve.' })
      if (lo > hi) break
      const mid = Math.floor((lo + hi) / 2)
      frames.push({ at: 'mid', via: 'y', vars: { mid, 'first key': index[mid][0] }, say: `Entry ${mid}: block ${index[mid][1]} starts at key ${index[mid][0]}.` })
      if (index[mid][0] <= key) { found = mid; lo = mid + 1 } else hi = mid - 1
      frames.push({ at: 'le', via: 'e0', vars: { lo, hi, found }, say: index[mid][0] <= key ? `${index[mid][0]} ≤ ${key}: a candidate; look right for a closer one.` : `${index[mid][0]} > ${key}: look left.` })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: { block: found >= 0 ? index[found][1] : 'none', reads: found >= 0 ? 1 : 0 }, say: found >= 0 ? `Block ${index[found][1]} is the only one that can hold ${key}: one read.` : `${key} is below every key: nothing to read.` })
    return frames
  },
}

function treeOf(n, fan) {
  const chunk = list => { const out = []; for (let i = 0; i < list.length; i += fan) out.push(list.slice(i, i + fan)); return out }
  let level = chunk(table(n).map((b, k) => [b[0], k])).map(p => ({ leaf: true, keys: p.map(e => e[0]), kids: p.map(e => e[1]) }))
  while (level.length > 1) level = chunk(level).map(p => ({ leaf: false, keys: p.map(x => x.keys[0]), kids: p }))
  return level[0]
}
const treeFind = {
  ...loopChart('treeFind(disk, root, key)', 'node = readNode(root)\none read', 'node is not\na leaf?', [
    { id: 'pick', text: 'i = pick(node.keys, key)', diamond: false },
    { id: 'down', text: 'node = readNode(kids[i])\none read per level' },
  ], 'leaf: read\nthe block'),
  examples: [{ label: '1000 rows, fan 16, key 777', input: [1000, 16, 777] }, { label: '1000 rows, fan 4, key 777', input: [1000, 4, 777] }],
  trace([n, fan, key]) {
    let node = treeOf(n, fan), reads = 1, via = 'a'
    const frames = [{ at: 'init', via: null, vars: { 'root keys': node.keys.join(', '), reads }, say: `Read the root: ${node.keys.length} keys.` }]
    while (true) {
      frames.push({ at: 'cond', via, vars: {}, say: node.leaf ? 'A leaf: its entries name data blocks.' : 'An inner node: its entries name nodes.' })
      if (node.leaf) break
      const i = pickOf(node.keys, key)
      frames.push({ at: 'pick', via: 'y', vars: { keys: node.keys.slice(0, 8).join(', ') + (node.keys.length > 8 ? ' …' : ''), i, 'starts at': node.keys[i] }, say: `The last key ≤ ${key} is ${node.keys[i]}, at ${i}.` })
      node = node.kids[i]; reads += 1
      frames.push({ at: 'down', via: 'e0', vars: { reads }, say: `Down a level: read ${reads}.` })
      via = 'back'
    }
    const i = pickOf(node.keys, key)
    frames.push({ at: 'done', via: 'n', vars: { block: node.kids[i], reads: reads + 1 }, say: `The leaf says block ${node.kids[i]}. Reading it makes ${reads + 1} reads in all, against ${Math.ceil(n / 2)} blocks in the table.` })
    return frames
  },
}

const MOVE = [['a', 70], ['b', 80]]
const crashTotals = {
  ...loopChart('crashTotals(data, writes)', 'points 0 .. writes.length', 'another crash\npoint c?', [
    { id: 'apply', text: 'applyUntil(data, writes, c)\nthe first c writes' },
    { id: 'sum', text: 'its total goes in the list' },
  ], 'return totals'),
  examples: [{ label: 'a then b', input: MOVE }, { label: 'b then a', input: [['b', 80], ['a', 70]] }],
  trace(writes) {
    const frames = [{ at: 'init', via: null, vars: { data: 'a 100, b 50', writes: writes.map(w => `${w[0]}=${w[1]}`).join(', ') }, say: `${writes.length} writes, so ${writes.length + 1} places the power could fail.` }]
    const totals = []
    let via = 'a'
    for (let c = 0; c <= writes.length; c += 1) {
      const d = { a: 100, b: 50 }
      writes.slice(0, c).forEach(([k, v]) => { d[k] = v })
      frames.push({ at: 'cond', via, vars: { c }, say: `A crash after ${c} write${c === 1 ? '' : 's'}.` })
      frames.push({ at: 'apply', via: 'y', vars: { a: d.a, b: d.b }, say: c === 0 ? 'Nothing written.' : `Written: ${writes.slice(0, c).map(w => w[0]).join(', ')}.` })
      totals.push(d.a + d.b)
      frames.push({ at: 'sum', via: 'e0', vars: { totals: totals.join(', ') }, say: d.a + d.b === 150 ? 'The total is right.' : `The total is ${d.a + d.b}: ${d.a + d.b < 150 ? 'money lost' : 'money made from nothing'}.` })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: { totals: totals.join(', ') }, say: 'Every crash point tried.' })
    return frames
  },
}

const stepsOf = id => [...MOVE.map(([k, v]) => ({ log: ['set', id, k, v] })), { log: ['commit', id] }, ...MOVE.map(w => ({ data: w }))]
const runTo = (steps, c) => { const data = { a: 100, b: 50 }, log = []; steps.slice(0, c).forEach(s => (s.log ? log.push(s.log) : (data[s.data[0]] = s.data[1]))); return { data, log } }
const recover = {
  ...loopChart('recover(state)', 'committed = ids with a\ncommit record in the log', 'another log\nrecord r?', [
    { id: 'ok', text: 'a set of a\ncommitted id?', diamond: true, exit: { id: 'redo', text: 'data[key]\n= value', kind: 'data' } },
    { id: 'skip', text: 'ignore it', after: 'no' },
  ], 'return\ndata, log'),
  examples: [{ label: 'crash after 2 steps', input: 2 }, { label: 'crash after 4 steps', input: 4 }],
  trace(c) {
    const s = runTo(stepsOf(1), c), committed = new Set(s.log.filter(r => r[0] === 'commit').map(r => r[1])), data = { ...s.data }
    const frames = [{ at: 'init', via: null, vars: { log: s.log.length, committed: [...committed].join(', ') || 'none', data: `a ${data.a}, b ${data.b}` }, say: committed.size ? 'Transaction 1 has a commit record: it must be finished.' : 'No commit record: transaction 1 never happened, and the data was never touched.' }]
    let via = 'a'
    for (const r of s.log) {
      frames.push({ at: 'cond', via, vars: { r: JSON.stringify(r) }, say: `Record ${JSON.stringify(r)}.` })
      const yes = r[0] === 'set' && committed.has(r[1])
      frames.push({ at: 'ok', via: 'y', vars: {}, say: yes ? 'A write of a committed transaction.' : r[0] === 'commit' ? 'A commit record: nothing to replay.' : 'Its transaction never committed.' })
      if (yes) { data[r[2]] = r[3]; frames.push({ at: 'redo', via: 'x0', vars: { data: `a ${data.a}, b ${data.b}` }, say: `${r[2]} = ${r[3]}, whether or not it was already.` }) } else frames.push({ at: 'skip', via: 'e0', vars: {}, say: 'Skipped.' })
      via = 'back'
    }
    frames.push({ at: 'cond', via, vars: {}, say: 'The log is done.' })
    frames.push({ at: 'done', via: 'n', vars: { data: `a ${data.a}, b ${data.b}`, total: data.a + data.b }, say: `Total ${data.a + data.b}.` })
    return frames
  },
}

const crashTest = {
  ...loopChart('crashTest(state, steps)', 'points 0 .. steps.length', 'another crash\npoint c?', [
    { id: 'run', text: 'runSteps(state, steps, c)\nthen the power fails' },
    { id: 'rec', text: 'recover(...)\nits data goes in the list' },
  ], 'return\nthe list'),
  examples: [{ label: 'logged transfer', input: true }, { label: 'unlogged writes', input: false }],
  trace(logged) {
    const steps = logged ? stepsOf(1) : MOVE.map(w => ({ data: w }))
    const frames = [{ at: 'init', via: null, vars: { steps: steps.length }, say: `${steps.length} steps: ${steps.map(s => (s.log ? `log ${s.log[0]}` : `write ${s.data[0]}`)).join(', ')}.` }]
    let via = 'a'
    for (let c = 0; c <= steps.length; c += 1) {
      const s = runTo(steps, c)
      frames.push({ at: 'cond', via, vars: { c }, say: `Crash after ${c} step${c === 1 ? '' : 's'}.` })
      frames.push({ at: 'run', via: 'y', vars: { log: s.log.length, a: s.data.a, b: s.data.b }, say: `On the disk: ${s.log.length} log record${s.log.length === 1 ? '' : 's'}, a ${s.data.a}, b ${s.data.b} (total ${s.data.a + s.data.b}).` })
      const done = new Set(s.log.filter(r => r[0] === 'commit').map(r => r[1])), d = { ...s.data }
      s.log.forEach(r => { if (r[0] === 'set' && done.has(r[1])) d[r[2]] = r[3] })
      frames.push({ at: 'rec', via: 'e0', vars: { a: d.a, b: d.b, total: d.a + d.b }, say: d.a + d.b === 150 ? `After recovery: a ${d.a}, b ${d.b}. Total 150.` : `After recovery: total ${d.a + d.b}. Nothing in the log could repair it.` })
      via = 'back'
    }
    frames.push({ at: 'done', via: 'n', vars: {}, say: logged ? 'Every crash point recovers to all-before or all-after.' : 'Without the log, one crash point still loses money.' })
    return frames
  },
}

export const FLOWS9 = { scanFor, indexFind, treeFind, crashTotals, recover, crashTest }
