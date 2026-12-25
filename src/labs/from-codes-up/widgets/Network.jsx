// Stage 8, networks. The widgets run the learner's functions (checksum, makeFrame, flipBit, frameOk,
// makeWire, transmit, sendReliable, bfs, nextHop, windowSend, call, serve, naiveServe) through a recording
// wire: it passes each call on to the learner's wire and writes down the answer, so the sequence
// diagrams show exactly what the learner's code did, trip by trip.
import { useMemo, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'
import { CostPlot } from './Speed.jsx'

/** A wire that records every pass/again answer of the learner's wire, in order. */
function recording(fns, seed, loss, repeat = 0, log = []) {
  const w = fns.makeWire(seed, loss, repeat)
  return { log, wire: { pass: () => { const r = w.pass(); log.push({ call: 'pass', r }); return r }, again: () => { const r = w.again(); log.push({ call: 'again', r }); return r } } }
}
/** The generator's k-th draw, for showing the number behind each answer. */
function draws(seed, n) { const out = []; let s = seed; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; out.push(s / 2147483647) } return out }

/** A UML sequence diagram: two lifelines and the messages between them, the first `upTo` lit. */
function Sequence({ left, right, messages, upTo }) {
  const W = 520, top = 34, gap = 30, H = top + messages.length * gap + 16, xl = 70, xr = 360
  return <div className="fcu-seq-wrap"><svg viewBox={`0 0 ${W} ${H}`} className="fcu-schematic fcu-seq" role="img" aria-label={`Sequence diagram, ${left} and ${right}: ${messages.map(m => `${m.label}${m.lost ? ' lost' : ''}`).join('; ')}`}>
    <defs><marker id="fcu-seq-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" className="fcu-seq-headfill" /></marker></defs>
    {[[xl, left], [xr, right]].map(([x, name]) => <g key={name}><rect x={x - 52} y={4} width={104} height={22} rx={5} className="fcu-seq-actor" /><text x={x} y={19} textAnchor="middle" className="fcu-sym-small fcu-seq-name">{name}</text><line x1={x} y1={26} x2={x} y2={H - 6} className="fcu-seq-life" /></g>)}
    {messages.map((m, i) => {
      const y = top + i * gap + 10, from = m.dir === 'right' ? xl : xr, to = m.dir === 'right' ? xr : xl, end = m.lost ? from + (to - from) * 0.62 : to
      const cls = `fcu-seq-msg ${i < upTo ? 'fcu-on' : ''} ${i === upTo - 1 ? 'fcu-now' : ''} ${m.lost ? 'fcu-lost' : ''}`
      return <g key={i} className={cls}>
        <line x1={from} y1={y} x2={end} y2={y} markerEnd={m.lost ? undefined : 'url(#fcu-seq-head)'} />
        {m.lost && <text x={end} y={y + 4.5} textAnchor="middle" className="fcu-seq-x">✕</text>}
        <text x={(from + to) / 2 + (m.lost ? (from - to) * 0.12 : 0)} y={y - 7} textAnchor="middle" className="fcu-sym-small">{m.label}</text>
        {m.note && <text x={xr + 8} y={y + 4} textAnchor="start" className="fcu-sym-small fcu-seq-note">{m.note}</text>}
      </g>
    })}
  </svg></div>
}

const bitsOf = b => Array.from({ length: 8 }, (_, k) => (b >> (7 - k)) & 1)

/** 8.1: a frame's bytes as bits; flip bits or swap bytes and watch the receiver's check. */
export function FramesWidget({ fns }) {
  const [text, setText] = useState('Hi!')
  const [flips, setFlips] = useState([])
  const [swap, setSwap] = useState(false)
  const codes = useMemo(() => [...text.slice(0, 6)].map(c => c.charCodeAt(0) % 256), [text])
  const sent = useMemo(() => fns.makeFrame(0, codes), [fns, codes])
  const got = useMemo(() => {
    let f = sent
    for (const [i, bit] of flips) if (i < f.data.length) f = fns.flipBit(f, i, bit)
    if (swap && f.data.length > 1) f = { ...f, data: [f.data[1], f.data[0], ...f.data.slice(2)] }
    return f
  }, [sent, flips, swap, fns])
  const ok = fns.frameOk(got), sum = fns.checksum(got.data)
  const frames = useMemo(() => {
    let s = 0
    const fr = [{ say: `The receiver recomputes the checksum from the ${got.data.length} bytes that arrived.`, at: -1, s }]
    got.data.forEach((b, i) => { const before = s; s = (s + b * (i + 1)) % 251; fr.push({ say: `Byte ${i} is ${b}: ${before} + ${b} × ${i + 1} = ${before + b * (i + 1)}${before + b * (i + 1) >= 251 ? `, mod 251 → ${s}` : ''}.`, at: i, s }) })
    fr.push({ say: ok ? `${sum} equals the frame's ${sent.sum}: accepted.` : `${sum} ≠ ${sent.sum}: the frame was damaged, so it is thrown away.`, at: -1, s: sum })
    return fr
  }, [got, ok, sum, sent])
  const steps = useSteps(frames, JSON.stringify(got), 700)
  const toggle = (i, k) => { const bit = 7 - k; setFlips(f => (f.some(x => x[0] === i && x[1] === bit) ? f.filter(x => !(x[0] === i && x[1] === bit)) : [...f, [i, bit]])) }
  const flipped = (i, k) => flips.some(x => x[0] === i && x[1] === 7 - k)
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">message <input type="text" value={text} maxLength={6} onChange={e => { setText(e.target.value); setFlips([]) }} style={{ width: 90 }} spellCheck={false} /></label>
      <button type="button" aria-pressed={swap} onClick={() => setSwap(s => !s)}>Swap the first two bytes</button>
      <button type="button" onClick={() => { setFlips([]); setSwap(false) }}>Undamage</button>
    </div>
    <div className="fcu-panel">
      <p className="fcu-input-label">frame seq {sent.seq} · checksum sent {sent.sum} · click a bit to flip it on the wire</p>
      <table className="fcu-values fcu-frame-bits"><tbody>
        {got.data.map((b, i) => <tr key={i} className={steps.frame.at === i ? 'fcu-row-now' : ''}>
          <td>{i}</td><td>{String.fromCharCode(b)}</td><td>{b}</td>
          <td className="fcu-bitstr">{bitsOf(b).map((v, k) => <button key={k} type="button" className={`fcu-bit ${flipped(i, k) ? 'fcu-bit-flip' : ''}`} aria-label={`byte ${i} bit ${7 - k}: ${v}`} onClick={() => toggle(i, k)}>{v}</button>)}</td>
          <td>× {i + 1}</td>
        </tr>)}
      </tbody></table>
      <p className={`fcu-verdict ${ok ? 'fcu-ok' : 'fcu-bad'}`}>receiver: checksum({JSON.stringify(got.data)}) = {sum}, frame says {sent.sum} → frameOk {String(ok)}</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next byte" /></div>
  </div>
}

const WORD = [...'hello world']

/** 8.2: frames down the wire, each answer from the learner's wire, each number from the generator. */
export function WireWidget({ fns }) {
  const [seed, setSeed] = useState(31337)
  const [loss, setLoss] = useState(0.3)
  const [repeat, setRepeat] = useState(0.2)
  const run = useMemo(() => { const r = recording(fns, seed, loss, repeat); const out = fns.transmit(r.wire, WORD); return { out, log: r.log } }, [fns, seed, loss, repeat])
  const nums = useMemo(() => draws(seed, run.log.length), [seed, run.log.length])
  const frames = useMemo(() => {
    const fr = [{ say: `Seed ${seed}. Each frame draws a number: below ${loss} it is lost; a survivor draws again: below ${repeat} it is repeated.`, k: -1, out: '' }]
    let c = 0, out = ''
    for (const ch of WORD) {
      const p = run.log[c]
      if (!p) break
      const d1 = nums[c]; c++
      if (!p.r) { fr.push({ say: `"${ch}": draw ${d1.toFixed(3)} < ${loss}: lost.`, k: c - 1, out }); continue }
      out += ch
      const a = run.log[c], d2 = nums[c]; c++
      if (a?.r) out += ch
      fr.push({ say: `"${ch}": draw ${d1.toFixed(3)} ≥ ${loss}: it arrives. Then ${d2?.toFixed(3)}${a?.r ? ` < ${repeat}: and again` : ': once'}.`, k: c - 1, out })
    }
    fr.push({ say: `Your transmit delivered "${run.out.join('')}" from "${WORD.join('')}". The same seed gives this every time.`, k: run.log.length, out: run.out.join('') })
    return fr
  }, [run, nums, seed, loss, repeat])
  const steps = useSteps(frames, `${seed}-${loss}-${repeat}`, 700)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">seed <input type="number" min={1} value={seed} onChange={e => setSeed(Math.max(1, Number(e.target.value) || 1))} style={{ width: 90 }} /></label>
      <label className="fcu-input-label">loss <input type="range" min={0} max={1} step={0.1} value={loss} onChange={e => setLoss(Number(e.target.value))} /> {loss.toFixed(1)}</label>
      <label className="fcu-input-label">repeat <input type="range" min={0} max={1} step={0.1} value={repeat} onChange={e => setRepeat(Number(e.target.value))} /> {repeat.toFixed(1)}</label>
    </div>
    <div className="fcu-panel">
      <p className="fcu-input-label">the draws, in order (each call uses the next one)</p>
      <div className="fcu-cells">{run.log.map((l, i) => <span key={i} className={`fcu-cell ${i <= fr.k ? 'fcu-cell-range' : ''} ${i === fr.k ? 'fcu-cell-now' : ''}`}><b>{nums[i].toFixed(2)}</b><small>{l.call} {l.r ? '✓' : '✗'}</small></span>)}</div>
      <div className="fcu-wire-ends"><span className="fcu-input-label">sent</span><code>{WORD.join('')}</code><span className="fcu-input-label">arrived</span><code>{fr.out || '—'}</code></div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next frame" /></div>
  </div>
}

/** 8.3: stop-and-wait as a sequence diagram, from the learner's sendReliable. */
export function AcksWidget({ fns }) {
  const [seed, setSeed] = useState(7)
  const [loss, setLoss] = useState(0.3)
  const items = [...'hello']
  const run = useMemo(() => { const r = recording(fns, seed, loss); const res = fns.sendReliable(r.wire, items); return { res, log: r.log } }, [fns, seed, loss])
  const msgs = useMemo(() => {
    const out = [], got = []
    let c = 0
    for (let seq = 0; seq < items.length && c < run.log.length; seq++) {
      while (c < run.log.length) {
        const arrived = run.log[c++].r
        const fresh = arrived && seq === got.length
        if (fresh) got.push(items[seq])
        out.push({ dir: 'right', label: `frame ${seq} "${items[seq]}"`, lost: !arrived, note: arrived ? (fresh ? `took it: ${got.join('')}` : 'repeat: ignored') : '', say: arrived ? (fresh ? `Frame ${seq} arrives; the receiver expected ${seq}, so it takes "${items[seq]}".` : `Frame ${seq} arrives again: the receiver already has it (it expects ${got.length}), so it ignores the data.`) : `Frame ${seq} is lost on the way.` })
        if (!arrived) continue
        const acked = run.log[c++]?.r
        out.push({ dir: 'left', label: `ack ${seq}`, lost: !acked, say: acked ? `The ack for ${seq} gets back: the sender moves on.` : `The ack for ${seq} is lost: the sender can't tell, and will send ${seq} again.` })
        if (acked) break
      }
    }
    return out
  }, [run])
  const frames = [{ say: `Sending "hello" over a wire that loses ${Math.round(loss * 100)}% of trips (seed ${seed}).` }, ...msgs.map(m => ({ say: m.say })), { say: `Received "${run.res.got.join('')}" exactly once each, in ${run.res.sends} sends for ${items.length} frames.` }]
  const steps = useSteps(frames, `${seed}-${loss}`, 800)
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">seed <input type="number" min={1} value={seed} onChange={e => setSeed(Math.max(1, Number(e.target.value) || 1))} style={{ width: 80 }} /></label>
      <label className="fcu-input-label">loss <input type="range" min={0} max={0.7} step={0.1} value={loss} onChange={e => setLoss(Number(e.target.value))} /> {loss.toFixed(1)}</label>
    </div>
    <div className="fcu-panel">
      <Sequence left="sender" right="receiver" messages={msgs} upTo={Math.min(steps.i, msgs.length)} />
      <p className="fcu-muted">sendReliable gave got = "{run.res.got.join('')}", sends = {run.res.sends}.</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next message" /></div>
  </div>
}

const POS = { A: [60, 100], B: [180, 40], C: [180, 160], D: [300, 40], E: [300, 160], F: [420, 100] }
const EDGES = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F']]

/** 8.4: the network graph; breadth-first search ring by ring; cut wires to reroute. */
export function RoutingWidget({ fns }) {
  const [cut, setCut] = useState([])
  const [from, setFrom] = useState('A')
  const [to, setTo] = useState('F')
  const graph = useMemo(() => {
    const g = Object.fromEntries(Object.keys(POS).map(k => [k, []]))
    EDGES.filter(e => !cut.includes(e.join(''))).forEach(([a, b]) => { g[a].push(b); g[b].push(a) })
    Object.values(g).forEach(l => l.sort())
    return g
  }, [cut])
  const { dist, parent } = useMemo(() => fns.bfs(graph, from), [fns, graph, from])
  const rings = Math.max(0, ...Object.values(dist))
  const frames = useMemo(() => {
    const fr = [{ ring: 0, say: `Start at ${from}: 0 hops.` }]
    for (let r = 1; r <= rings; r++) {
      const ring = Object.keys(dist).filter(k => dist[k] === r)
      fr.push({ ring: r, say: `${r} hop${r === 1 ? '' : 's'}: ${ring.map(k => `${k} (from ${parent[k]})`).join(', ')}.` })
    }
    const hop = fns.nextHop(graph, from, to)
    const path = []
    if (to in parent) { let at = to; while (at !== null) { path.unshift(at); at = parent[at] } }
    fr.push({ ring: rings, path, say: hop === null ? `${to} can't be reached from ${from}: nextHop gives null.` : `Back from ${to} through the parents: ${path.join(' → ')}. ${from}'s next hop is ${hop}.` })
    return fr
  }, [dist, parent, rings, from, to, graph, fns])
  const steps = useSteps(frames, `${from}${to}${cut.join()}`, 900)
  const fr = steps.frame
  const onPath = (a, b) => { const p = fr.path ?? []; const i = p.indexOf(a), j = p.indexOf(b); return i >= 0 && j >= 0 && Math.abs(i - j) === 1 }
  const table = Object.keys(POS).filter(k => k !== from).map(k => [k, fns.nextHop(graph, from, k)])
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">from <select value={from} onChange={e => setFrom(e.target.value)}>{Object.keys(POS).map(k => <option key={k}>{k}</option>)}</select></label>
      <label className="fcu-input-label">to <select value={to} onChange={e => setTo(e.target.value)}>{Object.keys(POS).map(k => <option key={k}>{k}</option>)}</select></label>
      <span className="fcu-muted">click a wire to cut or mend it</span>
    </div>
    <div className="fcu-panel">
      <svg viewBox="0 0 480 200" className="fcu-schematic fcu-net" role="img" aria-label={`Network; route ${(fr.path ?? []).join(' to ') || 'not yet found'}`}>
        {EDGES.map(([a, b]) => { const id = a + b, off = cut.includes(id); return <g key={id} className={`fcu-net-edge ${off ? 'fcu-cut' : ''} ${onPath(a, b) ? 'fcu-on' : ''}`} onClick={() => setCut(c => (c.includes(id) ? c.filter(x => x !== id) : [...c, id]))} role="button" tabIndex={0} aria-label={`${off ? 'mend' : 'cut'} the wire ${a}–${b}`} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCut(c => (c.includes(id) ? c.filter(x => x !== id) : [...c, id])) } }}>
          <line x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} className="fcu-net-hit" />
          <line x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} className="fcu-net-line" />
        </g> })}
        {Object.entries(POS).map(([k, [x, y]]) => { const d = dist[k], lit = d !== undefined && d <= fr.ring; return <g key={k} className={`fcu-net-node ${lit ? 'fcu-on' : ''} ${k === from ? 'fcu-src' : ''} ${k === to ? 'fcu-dst' : ''}`}>
          <circle cx={x} cy={y} r={20} /><text x={x} y={y + 5} textAnchor="middle">{k}</text>
          {lit && <text x={x} y={y + 36} textAnchor="middle" className="fcu-sym-small">{d} hop{d === 1 ? '' : 's'}</text>}
        </g> })}
      </svg>
      <table className="fcu-values fcu-cap-line"><caption>{from}'s routing table, from your nextHop</caption>
        <thead><tr><th>to</th>{table.map(([k]) => <th key={k}>{k}</th>)}</tr></thead>
        <tbody><tr><th>next hop</th>{table.map(([k, h]) => <td key={k} className={h === null ? 'fcu-err-cell' : ''}>{h ?? 'none'}</td>)}</tr></tbody>
      </table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next ring" /></div>
  </div>
}

const TEXT = [...'hello world']

/** 8.5: go-back-N trip by trip, replayed from the learner's wire answers; trips against window size. */
export function WindowWidget({ fns }) {
  const [win, setWin] = useState(4)
  const [loss, setLoss] = useState(0.2)
  const seed = 7
  const run = useMemo(() => { const r = recording(fns, seed, loss); const res = fns.windowSend(r.wire, TEXT, win); return { res, log: r.log } }, [fns, win, loss])
  const trips = useMemo(() => {
    const out = [], got = []
    let base = 0, c = 0
    while (base < TEXT.length && c < run.log.length) {
      const sent = []
      for (let i = base; i < base + win && i < TEXT.length; i++) {
        const ok = run.log[c++]?.r
        if (!ok) { sent.push([i, 'lost']); for (let j = i + 1; j < base + win && j < TEXT.length; j++) sent.push([j, 'unsent']); break }
        const fresh = i === got.length
        if (fresh) got.push(TEXT[i])
        sent.push([i, fresh ? 'took' : 'repeat'])
      }
      const acked = run.log[c++]?.r
      const from = base
      if (acked) base = got.length
      out.push({ from, sent, acked, base, got: got.join('') })
    }
    return out
  }, [run, win])
  const frames = [{ say: `Window ${win}: each round trip sends up to ${win} frames from base. Loss ${loss}.`, t: -1 }, ...trips.map((t, k) => ({ t: k, say: `Trip ${k + 1}, from ${t.from}: ${t.sent.map(([i, s]) => `${i} ${s === 'took' ? 'taken' : s === 'repeat' ? 'repeat' : s === 'lost' ? 'lost' : 'discarded'}`).join(', ')}. ${t.acked ? `Ack "everything before ${t.base}" gets back: the window slides to ${t.base}.` : 'The ack is lost: same base next trip.'}` })), { t: trips.length - 1, say: `"${run.res.got.join('')}" in ${run.res.trips} round trips, from your windowSend.` }]
  const steps = useSteps(frames, `${win}-${loss}`, 900)
  const t = trips[steps.frame.t]
  const series = useMemo(() => [{ name: '40 items, loss 0.1', cls: 'fcu-s0', points: [1, 2, 4, 8, 16].map(w => [w, fns.windowSend(fns.makeWire(9, 0.1, 0), Array.from({ length: 40 }, (_, i) => i), w).trips]) }], [fns])
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <Examples examples={[1, 2, 4, 8].map(w => ({ label: `window ${w}`, input: w }))} value={[1, 2, 4, 8].indexOf(win)} onChange={i => setWin([1, 2, 4, 8][i])} label="Window size" />
      <label className="fcu-input-label">loss <input type="range" min={0} max={0.6} step={0.1} value={loss} onChange={e => setLoss(Number(e.target.value))} /> {loss.toFixed(1)}</label>
    </div>
    <div className="fcu-panel">
      <div className="fcu-cells" aria-label="The items, with the window">{TEXT.map((ch, i) => {
        const s = t?.sent.find(x => x[0] === i)?.[1]
        return <span key={i} className={`fcu-cell ${t && i < t.from ? 'fcu-cell-done' : ''} ${s ? 'fcu-cell-range' : ''} ${s === 'lost' ? 'fcu-cell-lost' : ''} ${s === 'took' ? 'fcu-cell-now' : ''}`}><b>{ch === ' ' ? '␣' : ch}</b><small>{i}{s ? ` ${s === 'took' ? '✓' : s === 'lost' ? '✗' : s === 'repeat' ? '↺' : '–'}` : ''}</small></span>
      })}</div>
      <p className="fcu-muted">{t ? `receiver has "${t.got}" · ack ${t.acked ? `back, base → ${t.base}` : 'lost'}` : 'Nothing sent yet.'} · ✓ taken, ↺ repeat ignored, ✗ lost, – discarded</p>
      <CostPlot series={series} xLabel="window size" yLabel="round trips" />
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next trip" /></div>
  </div>
}

/** 8.6: three add-5 requests through a lossy wire, as a client–server sequence diagram. */
export function ExactlyOnceWidget({ fns }) {
  const [which, setWhich] = useState(0)
  const serveFn = which === 0 ? fns.serve : fns.naiveServe
  const run = useMemo(() => {
    const server = fns.makeServer(), events = []
    for (const id of [1, 2, 3]) {
      const r = recording(fns, id * 7, 0.5)
      const w = { pass: () => { const v = r.wire.pass(); events.push({ kind: 'pass', v, id }); return v }, again: r.wire.again }
      const s = (srv, req) => { const rep = serveFn(srv, req); events.push({ kind: 'served', id, rep, bal: srv.data.a }); return rep }
      fns.call(w, server, s, { id, key: 'a', amount: 5 })
    }
    return { events, balance: server.data.a }
  }, [fns, serveFn])
  const msgs = useMemo(() => {
    const out = []
    const ev = run.events
    for (let k = 0; k < ev.length; k++) {
      const e = ev[k]
      if (e.kind !== 'pass') continue
      const prev = out[out.length - 1]
      const isReply = prev && prev.dir === 'right' && !prev.lost && prev.served && !prev.replied
      if (!isReply) {
        const served = ev[k + 1]?.kind === 'served' ? ev[k + 1] : null
        out.push({ dir: 'right', label: `add 5 (id ${e.id})`, lost: !e.v, served, note: served ? `balance ${served.bal}` : '', say: e.v ? `Request id ${e.id} arrives. The server ${which === 0 && served && out.some(m => m.served && m.served.id === e.id) ? 'has seen this id: it sends the old reply without adding' : 'adds 5'}: balance ${served?.bal}.` : `Request id ${e.id} is lost on the way.` })
      } else {
        prev.replied = true
        out.push({ dir: 'left', label: `reply ${prev.served.rep}`, lost: !e.v, say: e.v ? `The reply ${prev.served.rep} gets back: request ${e.id} is finished.` : `The reply is lost. The client can't tell whether the add happened, so it sends id ${e.id} again.` })
      }
    }
    return out
  }, [run, which])
  const frames = [{ say: `Three requests, each "add 5", over a wire that loses half the trips. Server: ${which === 0 ? 'your serve, which remembers ids' : 'naiveServe, which does whatever arrives'}.` }, ...msgs.map(m => ({ say: m.say })), { say: `Final balance ${run.balance}: ${run.balance === 15 ? 'exactly 15, each request done once.' : `not 15: retried requests were done again, ${(run.balance - 15) / 5} extra time${run.balance === 20 ? '' : 's'}.`}` }]
  const steps = useSteps(frames, String(which), 800)
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={[{ label: 'serve (remembers ids)', input: 0 }, { label: 'naiveServe', input: 1 }]} value={which} onChange={setWhich} label="Server" /></div>
    <div className="fcu-panel">
      <Sequence left="client" right="server" messages={msgs} upTo={Math.min(steps.i, msgs.length)} />
      <p className={`fcu-verdict ${run.balance === 15 ? 'fcu-ok' : 'fcu-bad'}`}>balance after three add-5 requests: {run.balance}</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next message" /></div>
  </div>
}
