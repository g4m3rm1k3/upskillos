// Stage 11, parallel computing. The widgets run the learner's functions (makeThread, stepThread, isDone,
// runSchedule, interleavings, testAndSet through the lock step, seededOrder, waitGraph, findCycle,
// splitSum, amdahl, pipeline, moveOps, lockedTransfer, safeTransfer, bankRun) and replay every schedule
// one thread step at a time, so a lost update, a spin or a deadlock can be watched as it happens.
import { useMemo, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'
import { CostPlot } from './Speed.jsx'

const INC = [['read', 'r', 'c'], ['add', 'r', 1], ['write', 'c', 'r']]
const LOCKED = [['lock', 'L'], ...INC, ['unlock', 'L']]
const XY = [['lock', 'X'], ['lock', 'Y'], ['unlock', 'Y'], ['unlock', 'X']]
const YX = [['lock', 'Y'], ['lock', 'X'], ['unlock', 'X'], ['unlock', 'Y']]

/** What a step says, in the words of the lesson. */
function opText(op) {
  if (op[0] === 'read') return `${op[1]} = ${op[2]}`
  if (op[0] === 'add') return `${op[1]} = ${op[1]} ${op[2] < 0 ? '−' : '+'} ${Math.abs(op[2])}`
  if (op[0] === 'write') return `${op[1]} = ${op[2]}`
  return `${op[0]} ${op[1]}`
}

/** Replays a schedule with the learner's stepThread, one frame per step. */
function replay(fns, threads, mem, order, limit = 400) {
  const ts = structuredClone(threads)
  const m = { ...mem }
  const snap = () => ({ ts: structuredClone(ts), mem: { ...m } })
  const frames = [{ ...snap(), who: -1 }]
  for (let i = 0; frames.length <= limit && !ts.every(fns.isDone); i++) {
    const k = i < order.length ? order[i] : i % ts.length
    const th = ts[k]
    if (fns.isDone(th)) continue
    const op = th.ops[th.pc], pc = th.pc
    fns.stepThread(th, m)
    frames.push({ ...snap(), who: k, op, pc, moved: th.pc !== pc })
  }
  return frames
}

/** One thread as a column: its steps with the pc marked, and its registers. */
function ThreadCol({ th, active, spun, cls = '' }) {
  return <div className={`fcu-proc fcu-thread ${active ? 'fcu-proc-now' : ''} ${cls}`}>
    <div className="fcu-proc-head"><b>thread {th.name}</b><span className="fcu-proc-status">{th.pc >= th.ops.length ? 'done' : spun ? 'waits' : `pc ${th.pc}`}</span></div>
    <ol className="fcu-thread-ops">{th.ops.map((op, i) => <li key={i} className={`${i === th.pc ? 'fcu-op-next' : ''} ${i < th.pc ? 'fcu-op-done' : ''}`}><code>{opText(op)}</code></li>)}</ol>
    <p className="fcu-proc-out">registers: {Object.keys(th.regs).length ? Object.entries(th.regs).map(([k, v]) => <b key={k}> {k} = {v}</b>) : <span className="fcu-muted"> none yet</span>}</p>
  </div>
}

/** Shared memory, with the word just written lit. */
function MemRow({ mem, hot, keys }) {
  return <div className="fcu-mem-row" aria-label="Shared memory">{keys.map(k => <span key={k} className={`fcu-mem-cell ${hot === k ? 'fcu-mem-hot' : ''}`}><small>{k}</small><b>{String(mem[k] ?? 0)}</b></span>)}</div>
}

function sayStep(fr, names) {
  if (fr.who < 0) return null
  const n = names[fr.who]
  if (!fr.moved) return `${n}: ${opText(fr.op)}: testAndSet gave 1, the lock is taken. ${n} stays on this step (spins).`
  if (fr.op[0] === 'read') return `${n} reads ${fr.op[2]} = ${fr.mem[fr.op[2]] ?? 0} into its own register ${fr.op[1]}.`
  if (fr.op[0] === 'add') return `${n} adds in its register: ${fr.op[1]} = ${fr.ts[fr.who].regs[fr.op[1]]}. Memory doesn't change.`
  if (fr.op[0] === 'write') return `${n} writes ${fr.op[2]} into ${fr.op[1]}: ${fr.op[1]} = ${fr.mem[fr.op[1]]}.`
  if (fr.op[0] === 'lock') return `${n}: testAndSet gave 0, so ${n} holds ${fr.op[1]} now.`
  return `${n} unlocks ${fr.op[1]}.`
}

/** 11.1: two incrementing threads; pick any of the 20 interleavings and step it. */
export function RaceWidget({ fns }) {
  const all = useMemo(() => fns.interleavings(3, 3), [fns])
  const [pick, setPick] = useState(1)
  const order = all[Math.min(pick, all.length - 1)] ?? []
  const threads = useMemo(() => [fns.makeThread('A', INC), fns.makeThread('B', INC)], [fns])
  const results = useMemo(() => all.map(o => fns.runSchedule(threads, { c: 0 }, o).mem.c), [fns, all, threads])
  const frames = useMemo(() => {
    const fr = replay(fns, threads, { c: 0 }, order)
    return fr.map((f, i) => ({ ...f, say: i === 0 ? `Order ${order.map(t => 'AB'[t]).join(' ')}. Counter c = 0; both threads will add 1.` : sayStep(f, ['A', 'B']) + (i === fr.length - 1 ? ` Finished: c = ${f.mem.c}${f.mem.c === 1 ? ': one increment was lost.' : '.'}` : '') }))
  }, [fns, threads, order])
  const steps = useSteps(frames, String(pick), 800)
  const fr = steps.frame
  const lost = results.filter(c => c === 1).length
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">interleaving <input type="number" min={1} max={all.length} value={pick + 1} onChange={e => setPick(Math.max(0, Math.min(all.length - 1, (Number(e.target.value) || 1) - 1)))} style={{ width: 56 }} /> of {all.length}</label>
      <button type="button" onClick={() => setPick(p => (p + all.length - 1) % all.length)}>◀ previous</button>
      <button type="button" onClick={() => setPick(p => (p + 1) % all.length)}>next ▶</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-order" aria-label="Who runs at each step">{order.map((t, i) => <span key={i} className={`fcu-order-cell fcu-t${t} ${i === steps.i - 1 ? 'fcu-order-now' : ''}`}>{'AB'[t]}</span>)}</div>
      <div className="fcu-threads">
        <ThreadCol th={fr.ts[0]} active={fr.who === 0} />
        <div className="fcu-shared"><small>shared memory</small><MemRow mem={fr.mem} keys={['c']} hot={fr.op?.[0] === 'write' ? 'c' : null} /></div>
        <ThreadCol th={fr.ts[1]} active={fr.who === 1} />
      </div>
      <div className="fcu-order fcu-order-all" aria-label="The counter at the end of each interleaving">{all.map((o, i) => <button type="button" key={i} className={`fcu-order-cell ${results[i] === 1 ? 'fcu-res-bad' : 'fcu-res-ok'} ${i === pick ? 'fcu-order-now' : ''}`} onClick={() => setPick(i)} title={o.map(t => 'AB'[t]).join(' ')} aria-label={`interleaving ${i + 1}: c = ${results[i]}`}>{results[i]}</button>)}</div>
      <p className="fcu-muted">The final counter for each of the {all.length} orders, from your runSchedule: <b>{lost}</b> end at 1 (an update lost), {all.length - lost} at 2.</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next step" /></div>
  </div>
}

/** 11.2: the same threads with and without the lock, under a seeded schedule; 200 seeds counted. */
export function LocksWidget({ fns }) {
  const [locked, setLocked] = useState(true)
  const [seed, setSeed] = useState(7)
  const ops = locked ? LOCKED : INC
  const threads = useMemo(() => [fns.makeThread('A', ops), fns.makeThread('B', ops)], [fns, ops])
  const order = useMemo(() => fns.seededOrder(seed, 2, 60), [fns, seed])
  const frames = useMemo(() => {
    const fr = replay(fns, threads, { c: 0 }, order)
    return fr.map((f, i) => ({ ...f, say: i === 0 ? `Seed ${seed} chooses who runs: ${order.slice(0, 14).map(t => 'AB'[t]).join(' ')} …` : sayStep(f, ['A', 'B']) + (i === fr.length - 1 ? ` Finished: c = ${f.mem.c}.` : '') }))
  }, [fns, threads, order, seed])
  const steps = useSteps(frames, `${locked}-${seed}`, 700)
  const fr = steps.frame
  const tally = useMemo(() => {
    const count = o => Array.from({ length: 200 }, (_, i) => fns.runSchedule([fns.makeThread('A', o), fns.makeThread('B', o)], { c: 0 }, fns.seededOrder(i + 1, 2, 60)).mem.c).filter(c => c !== 2).length
    return { plain: count(INC), locked: count(LOCKED) }
  }, [fns])
  const spins = frames.filter(f => f.who >= 0 && !f.moved).length
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <div role="radiogroup" aria-label="Lock" className="fcu-examples">
        <button type="button" role="radio" aria-checked={!locked} className={!locked ? 'fcu-on' : ''} onClick={() => setLocked(false)}>no lock</button>
        <button type="button" role="radio" aria-checked={locked} className={locked ? 'fcu-on' : ''} onClick={() => setLocked(true)}>lock L around it</button>
      </div>
      <label className="fcu-input-label">seed <input type="number" min={1} value={seed} onChange={e => setSeed(Math.max(1, Number(e.target.value) || 1))} style={{ width: 70 }} /></label>
      <button type="button" onClick={() => setSeed(s => s + 1)}>next seed</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-threads">
        <ThreadCol th={fr.ts[0]} active={fr.who === 0} spun={fr.who === 0 && !fr.moved} />
        <div className="fcu-shared"><small>shared memory</small><MemRow mem={fr.mem} keys={locked ? ['L', 'c'] : ['c']} hot={fr.op?.[0] === 'write' ? 'c' : fr.op?.[0] === 'lock' || fr.op?.[0] === 'unlock' ? 'L' : null} />{locked && <small>L held by: <b>{fr.mem['owner L'] ?? 'nobody'}</b></small>}</div>
        <ThreadCol th={fr.ts[1]} active={fr.who === 1} spun={fr.who === 1 && !fr.moved} />
      </div>
      <table className="fcu-values fcu-cap-line"><caption>200 seeds, from your seededOrder and runSchedule</caption>
        <thead><tr><th /><th>lost an update</th><th>spins this seed</th></tr></thead>
        <tbody>
          <tr><th className="fcu-left">no lock</th><td className={tally.plain ? 'fcu-err-cell' : ''}>{tally.plain} of 200</td><td>{locked ? '' : spins}</td></tr>
          <tr><th className="fcu-left">lock L</th><td className={tally.locked ? 'fcu-err-cell' : ''}>{tally.locked} of 200</td><td>{locked ? spins : ''}</td></tr>
        </tbody>
      </table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next step" /></div>
  </div>
}

/** The wait-for graph between threads A and B. */
function WaitGraph({ graph, cycle }) {
  const pos = { A: [70, 60], B: [250, 60] }
  const inCycle = n => cycle?.includes(n)
  return <svg viewBox="0 0 320 120" className="fcu-schematic fcu-waitgraph" role="img" aria-label={`Wait-for graph: ${Object.entries(graph).map(([k, v]) => (v.length ? `${k} waits for ${v.join(', ')}` : `${k} waits for nobody`)).join('; ')}${cycle ? '. Cycle: deadlock.' : ''}`}>
    <defs><marker id="fcu-wf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" className="fcu-wf-head" /></marker></defs>
    {Object.entries(graph).flatMap(([from, tos]) => tos.map(to => {
      const [x1, y1] = pos[from], [x2, y2] = pos[to], up = from === 'A' ? -18 : 18
      return <path key={from + to} d={`M${x1 + (x2 > x1 ? 28 : -28)},${y1 + up / 2} Q${(x1 + x2) / 2},${y1 + up * 2.2} ${x2 + (x2 > x1 ? -28 : 28)},${y2 + up / 2}`} className={`fcu-wf-edge ${cycle ? 'fcu-wf-cycle' : ''}`} markerEnd="url(#fcu-wf-arrow)" />
    }))}
    {Object.keys(pos).map(n => <g key={n}><circle cx={pos[n][0]} cy={pos[n][1]} r={26} className={`fcu-wf-node ${inCycle(n) ? 'fcu-wf-cycle' : ''}`} /><text x={pos[n][0]} y={pos[n][1] + 5} textAnchor="middle" className="fcu-sym">{n}</text></g>)}
  </svg>
}

/** 11.3: the learner chooses who steps; locks, the wait-for graph and findCycle follow. */
export function DeadlockWidget({ fns }) {
  const [ordered, setOrdered] = useState(false)
  const [order, setOrder] = useState([])
  const threads = useMemo(() => [fns.makeThread('A', XY), fns.makeThread('B', ordered ? XY : YX)], [fns, ordered])
  const st = useMemo(() => fns.runUntil(threads, {}, order), [fns, threads, order])
  const graph = fns.waitGraph(st.threads, st.mem)
  const cycle = fns.findCycle(graph)
  const done = st.threads.every(fns.isDone)
  const blocked = k => (graph[st.threads[k].name] ?? []).length > 0
  const say = cycle ? `Deadlock: findCycle finds ${cycle.join(' → ')} → ${cycle[0]}. Whatever you press now, nobody moves. Start again${ordered ? '' : ', or switch to one lock order'}.`
    : done ? 'Both threads finished. Try another order of presses.'
    : order.length === 0 ? `Press a thread to run its next step. ${ordered ? 'Both take X first.' : 'A takes X then Y; B takes Y then X.'} Try to make them deadlock.`
    : `${'AB'[order[order.length - 1]]} ran a step. ${['A', 'B'].map((n, k) => (blocked(k) ? `${n} waits for ${graph[n][0]}` : null)).filter(Boolean).join('; ') || 'Nobody is waiting.'}`
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <div role="radiogroup" aria-label="Lock order" className="fcu-examples">
        <button type="button" role="radio" aria-checked={!ordered} className={!ordered ? 'fcu-on' : ''} onClick={() => { setOrdered(false); setOrder([]) }}>A: X then Y · B: Y then X</button>
        <button type="button" role="radio" aria-checked={ordered} className={ordered ? 'fcu-on' : ''} onClick={() => { setOrdered(true); setOrder([]) }}>both: X then Y</button>
      </div>
      <button type="button" className="fcu-primary" disabled={fns.isDone(st.threads[0])} onClick={() => setOrder(o => [...o, 0])}>Step A</button>
      <button type="button" className="fcu-primary" disabled={fns.isDone(st.threads[1])} onClick={() => setOrder(o => [...o, 1])}>Step B</button>
      <button type="button" onClick={() => setOrder(o => o.slice(0, -1))} disabled={!order.length}>Undo</button>
      <button type="button" onClick={() => setOrder([])}>Start again</button>
    </div>
    <div className="fcu-panel">
      <div className="fcu-threads">
        <ThreadCol th={st.threads[0]} active={order[order.length - 1] === 0} spun={blocked(0)} />
        <div className="fcu-shared"><small>locks</small><MemRow mem={{ X: st.mem['owner X'] ?? '—', Y: st.mem['owner Y'] ?? '—' }} keys={['X', 'Y']} /><small>(who holds each)</small></div>
        <ThreadCol th={st.threads[1]} active={order[order.length - 1] === 1} spun={blocked(1)} />
      </div>
      <div className="fcu-geo"><WaitGraph graph={graph} cycle={cycle} />
        <p className="fcu-muted">An arrow: that thread's next step is a lock the other holds (your waitGraph). Red: findCycle found a cycle. Presses so far: {order.map(t => 'AB'[t]).join(' ') || 'none'}.</p></div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className={`fcu-step-say ${cycle ? 'fcu-fail' : ''}`} aria-live="polite">{say}</p></div>
  </div>
}

const KS = [1, 2, 4, 5, 10, 20, 25, 50, 100]

/** 11.4: the sum split over k workers; parallel chunks, then the serial combine. */
export function SpeedupWidget({ fns }) {
  const N = 100
  const list = useMemo(() => Array.from({ length: N }, (_, i) => i + 1), [])
  const [k, setK] = useState(4)
  const r = fns.splitSum(list, k)
  const len = Math.ceil(N / k), chunks = Math.ceil(N / len)
  const frames = useMemo(() => {
    const fr = [{ t: 0, say: `${chunks} worker${chunks > 1 ? 's' : ''}, ${len} numbers each. Your splitSum says ${r.time} steps, total ${r.total}.` }]
    fr.push({ t: len, say: `Steps 1 to ${len}: every worker adds its own chunk, all at the same time.` })
    for (let j = 1; j < chunks; j++) fr.push({ t: len + j, say: `Step ${len + j}: one worker adds partial sum ${j + 1}. The others wait.` })
    fr.push({ t: len + chunks - 1, say: `${len} + ${chunks - 1} = ${len + chunks - 1} steps; speedup ${(N / r.time).toFixed(2)} against one worker's ${N}.` })
    return fr
  }, [chunks, len, r.time, r.total])
  const steps = useSteps(frames, String(k), 900)
  const t = steps.frame.t
  const series = [
    { name: 'your speedup', cls: 'fcu-s0', points: KS.map(x => [x, Math.round((N / fns.splitSum(list, x).time) * 100) / 100]) },
    { name: 'ideal (k), to 10', cls: 'fcu-s1', points: KS.map(x => [x, Math.min(x, 10)]) },
  ]
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <span className="fcu-input-label">workers k</span>
      <div role="radiogroup" aria-label="Workers" className="fcu-examples">{KS.map(x => <button key={x} type="button" role="radio" aria-checked={k === x} className={k === x ? 'fcu-on' : ''} onClick={() => setK(x)}>{x}</button>)}</div>
    </div>
    <div className="fcu-panel">
      <div className="fcu-chunks" aria-label="Chunks per worker">{Array.from({ length: chunks }, (_, w) => <div key={w} className="fcu-chunk" style={{ flex: Math.min(len, N - w * len) }}><span className={`fcu-chunk-fill ${t >= len ? 'fcu-chunk-full' : ''}`} style={{ width: `${Math.min(1, t / len) * 100}%` }} />{chunks <= 10 && <small>worker {w + 1}</small>}</div>)}</div>
      <div className="fcu-combine" aria-label="Combining">{Array.from({ length: chunks - 1 }, (_, j) => <span key={j} className={`fcu-combine-step ${t >= len + j + 1 ? 'fcu-on' : ''}`} />)}{chunks === 1 && <span className="fcu-muted">nothing to combine</span>}</div>
      <p className="fcu-muted">top: the chunks, added in parallel · bottom: one square per serial addition · time {Math.min(t, r.time)} of {r.time}</p>
      <CostPlot series={series} xLabel="workers k" yLabel="speedup" />
      <p className="fcu-muted">Amdahl: with 10% serial work, 1000 workers give at most {fns.amdahl(0.1, 1000).toFixed(2)}.</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next step" /></div>
  </div>
}

const STAGES = [['+1', x => x + 1], ['×2', x => x * 2], ['−3', x => x - 3], ['×10', x => x * 10]]

/** 11.5: items through s workers joined by queues, tick by tick. */
export function PipelineWidget({ fns }) {
  const [n, setN] = useState(5)
  const [s, setS] = useState(3)
  const items = useMemo(() => Array.from({ length: n }, (_, i) => i + 1), [n])
  const yours = fns.pipeline(items, STAGES.slice(0, s).map(x => x[1]))
  const frames = useMemo(() => {
    const q = [items.map(v => ({ id: v, v })), ...Array.from({ length: s }, () => [])]
    const snap = () => q.map(x => x.map(it => ({ ...it })))
    const fr = [{ q: snap(), say: `${n} items wait in the first queue. ${s} workers, one stage each.` }]
    let tick = 0
    while (q[s].length < n && tick < 50) {
      tick++
      const moved = []
      for (let i = s - 1; i >= 0; i--) if (q[i].length) { const it = q[i].shift(); it.v = STAGES[i][1](it.v); q[i + 1].push(it); moved.push(`worker ${i + 1} (${STAGES[i][0]}) item ${it.id}`) }
      fr.push({ q: snap(), say: `Tick ${tick}: ${moved.join(', ')}.${q[s].length === n ? ` All out after ${tick} ticks = ${n} + ${s} − 1, against ${n * s} for one worker doing every stage.` : ''}` })
    }
    return fr
  }, [items, n, s])
  const steps = useSteps(frames, `${n}-${s}`, 800)
  const q = steps.frame.q
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">items <input type="range" min={1} max={10} value={n} onChange={e => setN(Number(e.target.value))} /> {n}</label>
      <label className="fcu-input-label">stages <input type="range" min={1} max={4} value={s} onChange={e => setS(Number(e.target.value))} /> {s}</label>
    </div>
    <div className="fcu-panel">
      <div className="fcu-pipe">{q.map((items2, i) => <div key={i} className="fcu-pipe-part">
        <div className={`fcu-queue ${i === s ? 'fcu-queue-out' : ''}`} aria-label={i === 0 ? 'input queue' : i === s ? 'output' : `queue ${i}`}><small>{i === 0 ? 'in' : i === s ? 'out' : `queue ${i}`}</small>{items2.map(it => <span key={it.id} className="fcu-item" title={`item ${it.id}`}>{it.v}</span>)}</div>
        {i < s && <div className="fcu-worker"><b>worker {i + 1}</b><code>x {STAGES[i][0]}</code></div>}
      </div>)}</div>
      <p className="fcu-muted">Your pipeline gives out [{yours.out.join(', ')}] in <b>{yours.ticks}</b> ticks.</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next tick" /></div>
  </div>
}

const MODES = [
  { label: 'no locks', input: 'moveOps' },
  { label: 'lock from, then to', input: 'lockedTransfer' },
  { label: 'alphabetical order', input: 'safeTransfer' },
]
const JOBS = [['a', 'b', 10], ['b', 'a', 20], ['b', 'c', 30], ['c', 'a', 40]]

/** 11.6: four transfer threads under 200 seeds; every outcome shown, any one replayed. */
export function BankWidget({ fns }) {
  const [mode, setMode] = useState(2)
  const [seed, setSeed] = useState(1)
  const make = fns[MODES[mode].input]
  const lists = useMemo(() => JOBS.map(j => make(...j)), [make])
  const outcomes = useMemo(() => Array.from({ length: 200 }, (_, i) => fns.bankRun(lists, i + 1)), [fns, lists])
  const frames = useMemo(() => {
    const ths = lists.map((ops, i) => fns.makeThread('T' + i, ops))
    const fr = replay(fns, ths, { a: 100, b: 100, c: 100 }, fns.seededOrder(seed, 4, 300), 300)
    const out = []
    fr.forEach((f, i) => {
      if (i === 0) { out.push({ ...f, say: `Seed ${seed}. Accounts 100, 100, 100: total 300. Four transfers start.` }); return }
      if (!f.moved && out.length && !out[out.length - 1].moved && out[out.length - 1].who >= 0) return // fold repeated spins
      const n = 'T' + f.who
      const total = f.mem.a + f.mem.b + f.mem.c
      out.push({ ...f, say: `${n}: ${opText(f.op)}${f.moved ? '' : ' (taken, spins)'}. Total in memory now ${total}.` })
    })
    const last = out[out.length - 1], fin = last.ts.every(fns.isDone)
    out.push({ ...last, who: -1, say: fin ? `All four finished. Total ${last.mem.a + last.mem.b + last.mem.c}.` : 'Nobody can move: every unfinished thread waits for a lock another holds. Deadlock.' })
    return out
  }, [fns, lists, seed])
  const steps = useSteps(frames, `${mode}-${seed}`, 400)
  const fr = steps.frame
  const dead = outcomes.filter(o => !o.finished).length, wrong = outcomes.filter(o => o.finished && o.total !== 300).length
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={MODES} value={mode} onChange={setMode} label="Transfers" /></div>
    <div className="fcu-panel">
      <div className="fcu-seed-grid" role="group" aria-label="200 seeds: pick one to replay">{outcomes.map((o, i) => <button key={i} type="button" className={`fcu-seed ${!o.finished ? 'fcu-seed-dead' : o.total !== 300 ? 'fcu-seed-wrong' : 'fcu-seed-ok'} ${i + 1 === seed ? 'fcu-order-now' : ''}`} onClick={() => setSeed(i + 1)} aria-label={`seed ${i + 1}: ${!o.finished ? 'deadlock' : `total ${o.total}`}`} title={`seed ${i + 1}`} />)}</div>
      <p className="fcu-muted">From your bankRun: <b className="fcu-key-ok">{200 - dead - wrong} kept 300</b> · <b className="fcu-key-wrong">{wrong} wrong total</b> · <b className="fcu-key-dead">{dead} deadlocked</b>. Click a square to replay that seed.</p>
      <div className="fcu-threads fcu-threads-4">{fr.ts.map((th, k) => <ThreadCol key={k} th={th} active={fr.who === k} spun={fr.who === k && !fr.moved} />)}</div>
      <MemRow mem={{ ...fr.mem, total: fr.mem.a + fr.mem.b + fr.mem.c }} keys={['a', 'b', 'c', 'total']} hot={fr.op?.[0] === 'write' ? fr.op[1] : null} />
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next step" /></div>
  </div>
}
