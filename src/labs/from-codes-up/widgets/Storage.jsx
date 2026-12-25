// Stage 7, storage. Every count comes from the learner's functions (sampleTable, scanFor, buildIndex,
// indexFind, buildTree, treeFind, applyUntil, total, crashTotals, loggedSteps, runSteps, recover,
// transferSteps, crashTest), or the lab's until the lesson passes. The step modes walk the same work
// one block, one index entry, one node or one crash point at a time.
import { useMemo, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'
import { CostPlot } from './Speed.jsx'

const rowsOf = b => { const out = []; for (let i = 0; i < b.length; i += 2) out.push([b[i], b[i + 1]]); return out }
const SIZES = [20, 100, 200, 400, 800]
const reads = (disk, f) => { disk.reads = 0; const value = f(); return { value, reads: disk.reads } }

/** The table's blocks, each with its rows; hot blocks outlined, read ones tinted. */
function Blocks({ disk, hot = [], read = [], found }) {
  return <div className="fcu-disk-blocks" aria-label="The table's blocks">
    {disk.dir.t.map((k, i) => <div key={k} className={`fcu-block ${read.includes(k) ? 'fcu-file-0' : 'fcu-block-free'} ${hot.includes(k) ? 'fcu-block-hot' : ''}`}>
      <small>block {k}{i === 0 ? ' · first' : ''}</small>
      <span className="fcu-rows">{rowsOf(disk.blocks[k]).map(([key, v]) => <span key={key} className={key === found ? 'fcu-row-hit' : ''}>{key}<i>→{v}</i></span>)}</span>
    </div>)}
  </div>
}

/** 7.1: a table scan, block by block, and the cost against size. */
export function TableScanWidget({ fns }) {
  const [n, setN] = useState(20)
  const [key, setKey] = useState(15)
  const disk = useMemo(() => fns.sampleTable(n), [fns, n])
  const frames = useMemo(() => {
    const list = disk.dir.t, fr = [{ say: `Table "t": ${n} rows in ${list.length} blocks. Looking for key ${key}.`, read: [], hot: [] }]
    for (let i = 0; i < list.length; i += 1) {
      const hit = rowsOf(disk.blocks[list[i]]).find(r => r[0] === key)
      fr.push({ say: `Read ${i + 1}: block ${list[i]} holds keys ${rowsOf(disk.blocks[list[i]]).map(r => r[0]).join(' and ')}. ${hit ? `Key ${key} is here: its value is ${hit[1]}.` : 'Not here.'}`, read: list.slice(0, i + 1), hot: [list[i]], found: hit ? key : null })
      if (hit) return fr
    }
    fr.push({ say: `All ${list.length} blocks read: key ${key} isn't in the table.`, read: list, hot: [] })
    return fr
  }, [disk, key, n])
  const steps = useSteps(frames, `${n}-${key}`, 700)
  const real = useMemo(() => { const d = fns.sampleTable(n); return reads(d, () => fns.scanFor(d, 't', key)) }, [fns, n, key])
  const series = useMemo(() => [{ name: 'scan, missing key', cls: 'fcu-s0', points: SIZES.map(s => { const d = fns.sampleTable(s); return [s, reads(d, () => fns.scanFor(d, 't', -1)).reads] }) }], [fns])
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <Examples examples={[10, 20, 40].map(s => ({ label: `${s} rows`, input: s }))} value={[10, 20, 40].indexOf(n)} onChange={i => setN([10, 20, 40][i])} label="Table size" />
      <label className="fcu-check">key <input type="number" value={key} onChange={e => setKey(Number(e.target.value) || 0)} style={{ width: 70 }} /></label>
    </div>
    <div className="fcu-panel">
      <Blocks disk={disk} hot={steps.frame.hot} read={steps.frame.read} found={steps.frame.found} />
      <p className="fcu-muted">Your scanFor gives <b>{String(real.value)}</b> after <b>{real.reads}</b> block reads.</p>
      <CostPlot series={series} xLabel="rows in the table" yLabel="blocks read" />
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next block" /></div>
  </div>
}

/** 7.2: the index halved to one block, beside the table. */
export function IndexWidget({ fns }) {
  const [key, setKey] = useState(29)
  const n = 40
  const disk = useMemo(() => fns.sampleTable(n), [fns])
  const index = useMemo(() => fns.buildIndex(fns.sampleTable(n), 't'), [fns])
  const frames = useMemo(() => {
    let lo = 0, hi = index.length - 1, found = -1
    const fr = [{ say: `The index: ${index.length} entries, each a block's first key and the block. Key ${key}: halve the entries.`, lo, hi, mid: -1, found }]
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2), e = index[mid]
      const ok = e[0] <= key
      fr.push({ say: `Look at entry ${mid}: block ${e[1]} starts at key ${e[0]}. ${ok ? `${e[0]} ≤ ${key}, so it could be the block; a later one might be closer, so look right.` : `${e[0]} > ${key}: the block is to the left.`}`, lo, hi, mid, found: ok ? mid : found })
      if (ok) { found = mid; lo = mid + 1 } else hi = mid - 1
    }
    const d = fns.sampleTable(n), r = reads(d, () => fns.indexFind(d, index, key))
    fr.push({ say: found < 0 ? `${key} is below every first key: no block can hold it, and nothing is read.` : `Only block ${index[found][1]} can hold ${key}. One read: your indexFind gives ${r.value} with ${r.reads} read${r.reads === 1 ? '' : 's'}, where a scan would read up to ${index.length}.`, lo, hi, mid: -1, found, block: found >= 0 ? index[found][1] : null, value: r.value })
    return fr
  }, [index, key, fns])
  const steps = useSteps(frames, String(key), 800)
  const fr = steps.frame
  const series = useMemo(() => [
    { name: 'scan', cls: 'fcu-s0', points: SIZES.map(s => { const d = fns.sampleTable(s); return [s, reads(d, () => fns.scanFor(d, 't', s)).reads] }) },
    { name: 'index', cls: 'fcu-s1', points: SIZES.map(s => { const d = fns.sampleTable(s), ix = fns.buildIndex(d, 't'); return [s, reads(d, () => fns.indexFind(d, ix, s)).reads] }) },
  ], [fns])
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><label className="fcu-check">key <input type="number" value={key} onChange={e => setKey(Number(e.target.value) || 0)} style={{ width: 70 }} /></label></div>
    <div className="fcu-panel">
      <p className="fcu-input-label">the index (first key → block)</p>
      <div className="fcu-cells" aria-label="The index">{index.map((e, i) => <span key={i} className={`fcu-cell ${i === fr.mid ? 'fcu-cell-now' : ''} ${i >= fr.lo && i <= fr.hi ? 'fcu-cell-range' : ''} ${i === fr.found && fr.mid === -1 && steps.i === steps.last ? 'fcu-cell-now' : ''}`}><b>{e[0]}</b><small>b{e[1]}</small></span>)}</div>
      <Blocks disk={disk} hot={fr.block != null ? [fr.block] : []} read={fr.block != null ? [fr.block] : []} found={fr.block != null ? key : null} />
      <CostPlot series={series} xLabel="rows in the table" yLabel="blocks read" />
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

/** The tree's levels, root first: each a list of nodes. */
function levelsOf(root) {
  const out = []
  let level = [root]
  while (level.length) { out.push(level); level = level.flatMap(nd => (nd.leaf ? [] : nd.kids)) }
  return out
}

/** 7.3: a B+ tree drawn level by level; a lookup lights one node per level. */
export function BTreeWidget({ fns }) {
  const [fan, setFan] = useState(3)
  const [key, setKey] = useState(41)
  const n = 64
  const root = useMemo(() => fns.buildTree(fns.buildIndex(fns.sampleTable(n), 't'), fan), [fns, fan])
  const levels = useMemo(() => levelsOf(root), [root])
  const frames = useMemo(() => {
    const fr = [{ say: `${n} rows, ${n / 2} blocks, fan-out ${fan}: ${levels.length} level${levels.length === 1 ? '' : 's'} of nodes. Key ${key}.`, path: [], at: null }]
    let node = root
    const path = [node]
    fr.push({ say: `Read the root (read 1). Its keys: ${node.keys.join(', ')}.`, path: [...path], at: node })
    while (true) {
      const i = fns.pick(node.keys, key)
      if (i < 0) { fr.push({ say: `${key} is smaller than every key in this node: it isn't in the table.`, path: [...path], at: node }); return fr }
      if (node.leaf) {
        const d = fns.sampleTable(n), r = reads(d, () => fns.treeFind(d, root, key))
        fr.push({ say: `A leaf: the last key ≤ ${key} is ${node.keys[i]}, which names data block ${node.kids[i]}. Reading it makes ${path.length + 1} reads. Your treeFind gives ${r.value} with ${r.reads} reads.`, path: [...path], at: node, pick: i, block: node.kids[i] })
        return fr
      }
      fr.push({ say: `The last key ≤ ${key} here is ${node.keys[i]} (entry ${i}): go down to that child.`, path: [...path], at: node, pick: i })
      node = node.kids[i]
      path.push(node)
      fr.push({ say: `Read ${path.length}: a node ${node.leaf ? 'on the leaf level' : 'one level down'}, keys ${node.keys.join(', ')}.`, path: [...path], at: node })
    }
  }, [root, levels, key, fan, fns])
  const steps = useSteps(frames, `${fan}-${key}`, 900)
  const fr = steps.frame
  const big = useMemo(() => [1000, 100000].map(rows => {
    const d = fns.sampleTable(rows), ix = fns.buildIndex(d, 't')
    return [rows, ...[4, 16, 100].map(f => { const t = fns.buildTree(ix, f); return reads(d, () => fns.treeFind(d, t, rows)).reads }), Math.ceil(rows / 2)]
  }), [fns])
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <Examples examples={[2, 3, 4, 8].map(f => ({ label: `fan-out ${f}`, input: f }))} value={[2, 3, 4, 8].indexOf(fan)} onChange={i => setFan([2, 3, 4, 8][i])} label="Fan-out" />
      <label className="fcu-check">key <input type="number" value={key} onChange={e => setKey(Number(e.target.value) || 0)} style={{ width: 70 }} /></label>
    </div>
    <div className="fcu-panel">
      <div className="fcu-tree-levels" aria-label="The tree, root first">
        {levels.map((lv, li) => <div key={li} className="fcu-tree-level"><span className="fcu-input-label">{li === 0 ? 'root' : li === levels.length - 1 ? 'leaves' : `level ${li}`}</span>
          {lv.map((nd, ni) => <span key={ni} className={`fcu-node ${fr.path.includes(nd) ? 'fcu-node-path' : ''} ${fr.at === nd ? 'fcu-node-now' : ''}`}>
            {nd.keys.map((k, ki) => <b key={ki} className={fr.at === nd && fr.pick === ki ? 'fcu-node-pick' : ''}>{k}</b>)}
          </span>)}
        </div>)}
        <div className="fcu-tree-level"><span className="fcu-input-label">data</span><span className="fcu-muted">{fr.block != null ? `block ${fr.block}: ${rowsOf(fns.sampleTable(n).blocks[fr.block]).map(r => `${r[0]}→${r[1]}`).join(', ')}` : `${n / 2} blocks of 2 rows`}</span></div>
      </div>
      <table className="fcu-values fcu-cap-line"><caption>Reads for one lookup, from your treeFind</caption>
        <thead><tr><th>rows</th><th>fan 4</th><th>fan 16</th><th>fan 100</th><th>scan (worst)</th></tr></thead>
        <tbody>{big.map(r => <tr key={r[0]}>{r.map((v, i) => <td key={i}>{v.toLocaleString()}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

function Balances({ data, label }) {
  const t = Object.values(data).reduce((s, v) => s + v, 0)
  return <div className="fcu-balances" aria-label={label}>
    {Object.entries(data).map(([k, v]) => <div key={k} className="fcu-balance"><span className="fcu-input-label">{k}</span><span className="fcu-balance-bar" style={{ width: `${v}%` }} /><b>{v}</b></div>)}
    <div className={`fcu-balance-total ${t === 150 ? 'fcu-ok' : 'fcu-bad'}`}>total <b>{t}</b>{t === 150 ? ' ✓' : ` ✗ (${t < 150 ? 'lost' : 'made'} ${Math.abs(150 - t)})`}</div>
  </div>
}

const START = { a: 100, b: 50 }
const ORDERS = [{ label: 'a first, then b', input: [['a', 70], ['b', 80]] }, { label: 'b first, then a', input: [['b', 80], ['a', 70]] }]

/** 7.4: a transfer as plain writes; every crash point. */
export function CrashWidget({ fns }) {
  const [which, setWhich] = useState(0)
  const writes = ORDERS[which].input
  const totals = useMemo(() => fns.crashTotals(START, writes), [fns, writes])
  const frames = totals.map((t, c) => ({ c, say: `The power fails after ${c} of ${writes.length} writes. ${c === 0 ? 'Nothing was written: still consistent.' : c === writes.length ? 'Both written: consistent again.' : `Only ${writes.slice(0, c).map(w => w[0]).join(', ')} changed: the total is ${t}.`}` }))
  const steps = useSteps(frames, String(which), 1100)
  const c = steps.frame.c
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={ORDERS} value={which} onChange={setWhich} label="Order of the writes" /></div>
    <div className="fcu-panel">
      <ol className="fcu-wal-steps">{writes.map(([k, v], i) => <li key={i} className={i < c ? 'fcu-step-done' : 'fcu-step-lost'}>write {k} = {v}{i === c - 1 ? <span className="fcu-crash"> ⚡ crash here</span> : null}</li>)}{c === 0 && <li className="fcu-crash">⚡ crash before any write</li>}</ol>
      <Balances data={fns.applyUntil(START, writes, c)} label="Balances on the disk" />
      <table className="fcu-values fcu-cap-line"><caption>crashTotals: every crash point</caption>
        <thead><tr><th>crash after</th>{totals.map((_, i) => <th key={i}>{i}</th>)}</tr></thead>
        <tbody><tr><th>total</th>{totals.map((t, i) => <td key={i} className={`${i === c ? 'fcu-td-now' : ''} ${t === 150 ? '' : 'fcu-err-cell'}`}>{t}</td>)}</tr></tbody>
      </table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next crash point" /></div>
  </div>
}

const stepText = s => (s.log ? `log ${JSON.stringify(s.log)}` : `data ${s.data[0]} = ${s.data[1]}`)

/** 7.5: logged steps, a crash point, then recovery record by record. */
export function WalWidget({ fns }) {
  const [crash, setCrash] = useState(4)
  const steps0 = useMemo(() => fns.loggedSteps([['a', 70], ['b', 80]], 1), [fns])
  const state = useMemo(() => fns.runSteps({ data: START, log: [] }, steps0, crash), [fns, steps0, crash])
  const frames = useMemo(() => {
    const committed = new Set(state.log.filter(r => r[0] === 'commit').map(r => r[1]))
    const data = { ...state.data }
    const fr = [{ say: `After the crash: ${state.log.length} log record${state.log.length === 1 ? '' : 's'}, data a ${data.a}, b ${data.b}. Recovery first looks for commit records: ${committed.size ? 'transaction 1 committed' : 'none, so transaction 1 never happened'}.`, data: { ...data }, at: -1 }]
    state.log.forEach((r, i) => {
      const redo = r[0] === 'set' && committed.has(r[1])
      if (redo) data[r[2]] = r[3]
      fr.push({ say: redo ? `Record ${i}: set ${r[2]} = ${r[3]} of committed transaction 1: replay it.` : r[0] === 'commit' ? `Record ${i}: the commit record. Nothing to replay.` : `Record ${i}: a write of a transaction with no commit: ignore it.`, data: { ...data }, at: i, redo })
    })
    const real = fns.recover(state).data
    fr.push({ say: `Recovered: a ${real.a}, b ${real.b}, total ${real.a + real.b}. ${committed.size ? 'The transfer is finished.' : 'As if it never started.'}`, data: real, at: -2 })
    return fr
  }, [state, fns])
  const steps = useSteps(frames, String(crash), 1000)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row" role="radiogroup" aria-label="Crash after how many steps">
      <span className="fcu-input-label">crash after</span>
      {steps0.map((_, i) => i).concat(steps0.length).map(i => <button key={i} type="button" role="radio" aria-checked={crash === i} className={crash === i ? 'fcu-on' : ''} onClick={() => setCrash(i)}>{i}</button>)}
    </div>
    <div className="fcu-panel fcu-wal">
      <div>
        <p className="fcu-input-label">the steps</p>
        <ol start={0} className="fcu-wal-steps">{steps0.map((s, i) => <li key={i} className={i < crash ? 'fcu-step-done' : 'fcu-step-lost'}>{stepText(s)}{i === crash - 1 && <span className="fcu-crash"> ⚡</span>}</li>)}</ol>
      </div>
      <div>
        <table className="fcu-values fcu-cap-line"><caption>The log on the disk</caption><tbody>
          {state.log.length ? state.log.map((r, i) => <tr key={i} className={fr.at === i ? (fr.redo ? 'fcu-row-wrote' : 'fcu-row-now') : ''}><td>{i}</td><td className="fcu-left">{JSON.stringify(r)}</td></tr>) : <tr><td className="fcu-muted">empty</td></tr>}
        </tbody></table>
        <Balances data={fr.data} label="Balances" />
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next record" /></div>
  </div>
}

const GATES = [{ label: 'one logged transfer', input: 'one' }, { label: 'two logged transfers', input: 'two' }, { label: 'unlogged writes', input: 'raw' }]

/** 7.6: every crash point of the chosen steps, recovered, in one table. */
export function WalGateWidget({ fns }) {
  const [which, setWhich] = useState(0)
  const kind = GATES[which].input
  const steps0 = useMemo(() => {
    const first = fns.transferSteps(START, 'a', 'b', 30, 1)
    if (kind === 'one') return first
    if (kind === 'two') return [...first, ...fns.transferSteps({ a: 70, b: 80 }, 'b', 'a', 5, 2)]
    return [{ data: ['a', 70] }, { data: ['b', 80] }]
  }, [fns, kind])
  const results = useMemo(() => fns.crashTest({ data: START, log: [] }, steps0), [fns, steps0])
  const frames = results.map((d, c) => {
    const s = fns.runSteps({ data: START, log: [] }, steps0, c), t = fns.total(d)
    return { c, s, d, say: `Crash after ${c} step${c === 1 ? '' : 's'}: the disk holds a ${s.data.a}, b ${s.data.b} and ${s.log.length} log records. After recovery: a ${d.a}, b ${d.b}, total ${t}${t === 150 ? ' ✓' : ' ✗'}.` }
  })
  frames.push({ c: -1, say: results.every(d => fns.total(d) === 150) ? `All ${results.length} crash points recover to 150, and only to states that are all-before or all-after a transfer.` : 'One crash point still loses money: without the log there is nothing to recover from.' })
  const steps = useSteps(frames, kind, 700)
  const c = steps.frame.c
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={GATES} value={which} onChange={setWhich} label="Steps" /></div>
    <div className="fcu-panel">
      <table className="fcu-values fcu-gate-table fcu-cap-line"><caption>crashTest: every crash point, recovered</caption>
        <thead><tr><th>crash after</th><th>last step done</th><th>on disk a, b</th><th>log</th><th>recovered a, b</th><th>total</th></tr></thead>
        <tbody>{results.map((d, i) => { const s = fns.runSteps({ data: START, log: [] }, steps0, i), t = fns.total(d); return <tr key={i} className={i === c ? 'fcu-row-now' : ''}>
          <td>{i}</td><td className="fcu-left">{i ? stepText(steps0[i - 1]) : '—'}</td><td>{s.data.a}, {s.data.b}</td><td>{s.log.length}</td><td>{d.a}, {d.b}</td><td className={t === 150 ? '' : 'fcu-err-cell'}>{t}</td>
        </tr> })}</tbody>
      </table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next crash point" /></div>
  </div>
}
