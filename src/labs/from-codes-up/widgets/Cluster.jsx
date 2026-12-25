// Stage 9, large systems. The widgets run the learner's functions (makeNode, write, readKey, catchUp,
// heartbeats, suspect, majority, quorumWrite, quorumRead, makeMachines, requestVote, makeRing, ringOwner,
// modOwner, moved, commitIndex, crashPairs) and step through the same work one message, tick, vote or
// machine at a time.
import { useMemo, useRef, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'

/** 9.1: a leader and two followers; write, catch up over lossy wires, read from each. */
export function ReplicasWidget({ fns }) {
  const [loss, setLoss] = useState(0.4)
  const [nodes, setNodes] = useState(() => ({ leader: fns.makeNode(), f: [fns.makeNode(), fns.makeNode()] }))
  const [last, setLast] = useState(null)
  const [n, setN] = useState(1)
  const wires = useRef(null)
  if (!wires.current || wires.current.loss !== loss) wires.current = { loss, w: [fns.makeWire(48271, loss, 0), fns.makeWire(69621, loss, 0)] }
  const doWrite = key => { const leader = structuredClone(nodes.leader); fns.write(leader, key, n); setNodes({ ...nodes, leader }); setN(v => v + 1); setLast({ kind: 'write', key, value: n }) }
  const doCatch = () => {
    const f = nodes.f.map(x => structuredClone(x))
    const runs = f.map((node, k) => {
      const before = node.log.length, events = []
      const w = wires.current.w[k]
      const rec = { pass: () => { const r = w.pass(); events.push(r); return r } }
      const copied = fns.catchUp(nodes.leader, node, rec)
      return { before, events, copied }
    })
    setNodes({ ...nodes, f }); setLast({ kind: 'catch', runs })
  }
  const frames = useMemo(() => {
    if (!last) return [{ say: 'Write a few values on the leader, then catch the followers up. The followers\' wires lose some messages.' }]
    if (last.kind === 'write') return [{ say: `The leader appended set ${last.key} = ${last.value}. The followers don't have it yet: catch them up.` }]
    const fr = [{ say: 'Catch-up: each follower asks for the entries from its own length on.', hot: [] }]
    last.runs.forEach((r, k) => {
      r.events.forEach((ok, j) => fr.push({ say: `Follower ${k + 1}, entry ${r.before + j}: ${ok ? 'crossed, appended' : 'lost on the wire, so copying stops for now'}.`, hot: [k, r.before + j, ok] }))
      if (!r.events.length) fr.push({ say: `Follower ${k + 1} had nothing to copy.`, hot: [] })
    })
    fr.push({ say: `Copied ${last.runs.map(r => r.copied).join(' and ')}. ${nodes.f.some(x => x.log.length < nodes.leader.log.length) ? 'A follower is still behind: its reads can be stale. Catch up again.' : 'Both followers have the whole log.'}`, hot: [] })
    return fr
  }, [last, nodes])
  const steps = useSteps(frames, JSON.stringify(last), 700)
  const hot = steps.frame.hot ?? []
  const all = [['leader', nodes.leader], ['follower 1', nodes.f[0]], ['follower 2', nodes.f[1]]]
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <button type="button" onClick={() => doWrite('x')}>write x = {n}</button>
      <button type="button" onClick={() => doWrite('y')}>write y = {n}</button>
      <button type="button" className="fcu-primary" onClick={doCatch}>Catch up</button>
      <label className="fcu-input-label">loss <input type="range" min={0} max={0.8} step={0.1} value={loss} onChange={e => setLoss(Number(e.target.value))} /> {loss.toFixed(1)}</label>
      <button type="button" onClick={() => { setNodes({ leader: fns.makeNode(), f: [fns.makeNode(), fns.makeNode()] }); setLast(null); setN(1) }}>Start again</button>
    </div>
    <div className="fcu-panel fcu-replicas">
      {all.map(([name, node], k) => <div key={name} className={`fcu-proc ${k === 0 ? 'fcu-proc-now' : ''}`}>
        <div className="fcu-proc-head"><b>{name}</b><span className="fcu-proc-status" title="entries held, of the leader's">{node.log.length}/{nodes.leader.log.length}</span></div>
        <table className="fcu-values fcu-proc-code"><tbody>
          {nodes.leader.log.map((e, i) => { const has = i < node.log.length, isHot = k > 0 && hot[0] === k - 1 && hot[1] === i; return <tr key={i} className={isHot ? (hot[2] ? 'fcu-row-wrote' : 'fcu-row-err') : ''}><td>{i}</td><td className={`fcu-left ${has ? '' : 'fcu-missing'}`}>{has ? `${e[1]} = ${e[2]}` : 'missing'}</td></tr> })}
          {!nodes.leader.log.length && <tr><td className="fcu-muted">empty log</td></tr>}
        </tbody></table>
        <p className="fcu-proc-out">read x: <b>{String(fns.readKey(node, 'x'))}</b> · y: <b>{String(fns.readKey(node, 'y'))}</b>{k > 0 && fns.readKey(node, 'x') !== fns.readKey(nodes.leader, 'x') ? <span className="fcu-stale"> stale</span> : null}</p>
      </div>)}
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next message" /></div>
  </div>
}

/** 9.2: heartbeats on a timeline; the timeout decides; false alarms against detection delay. */
export function HeartbeatWidget({ fns }) {
  const [loss, setLoss] = useState(0.5)
  const [dies, setDies] = useState(20)
  const [timeout, setTimeoutN] = useState(3)
  const [seed, setSeed] = useState(48271)
  const T = 40
  const heard = useMemo(() => fns.heartbeats(fns.makeWire(seed, loss, 0), dies, T), [fns, loss, dies, seed])
  const at = fns.suspect(heard, timeout)
  const frames = useMemo(() => {
    let quiet = 0
    const fr = [{ t: -1, quiet: 0, say: `The machine ${dies >= T ? 'stays alive' : `dies at tick ${dies}`}; the wire loses ${Math.round(loss * 100)}% of heartbeats. Timeout ${timeout}.` }]
    for (let t = 0; t < T; t++) {
      quiet = heard[t] ? 0 : quiet + 1
      const over = t === at
      fr.push({ t, quiet, say: `Tick ${t}: ${heard[t] ? 'heartbeat, the count resets' : `silent, ${quiet} in a row`}.${over ? ` That reaches ${timeout}: declared dead${t < dies ? ', but it is alive: a false suspicion' : `, ${t - dies} ticks after it really died`}.` : ''}` })
      if (over) break
    }
    if (at < 0) fr.push({ t: T - 1, quiet, say: 'Never declared dead in 40 ticks.' })
    return fr
  }, [heard, at, timeout, dies, loss])
  const steps = useSteps(frames, `${loss}-${dies}-${timeout}-${seed}`, 250)
  const fr = steps.frame
  const table = useMemo(() => [1, 2, 3, 4, 5, 6].map(to => [to, fns.suspect(fns.heartbeats(fns.makeWire(seed, loss, 0), 99, T), to), fns.suspect(fns.heartbeats(fns.makeWire(seed, loss, 0), 20, T), to)]), [fns, loss, seed])
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <label className="fcu-input-label">loss <input type="range" min={0} max={0.8} step={0.1} value={loss} onChange={e => setLoss(Number(e.target.value))} /> {loss.toFixed(1)}</label>
      <label className="fcu-input-label">seed <input type="number" min={1} value={seed} onChange={e => setSeed(Math.max(1, Number(e.target.value) || 1))} style={{ width: 80 }} /></label>
      <label className="fcu-input-label">dies at <input type="range" min={0} max={T} value={dies} onChange={e => setDies(Number(e.target.value))} /> {dies >= T ? 'never' : dies}</label>
      <label className="fcu-input-label">timeout <input type="number" min={1} max={10} value={timeout} onChange={e => setTimeoutN(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} style={{ width: 50 }} /></label>
    </div>
    <div className="fcu-panel">
      <div className="fcu-ticks" aria-label="Heartbeats tick by tick">{heard.map((h, t) => <span key={t} className={`fcu-tick ${h ? 'fcu-tick-heard' : ''} ${t >= dies ? 'fcu-tick-dead' : ''} ${t === fr.t ? 'fcu-tick-now' : ''} ${t === at && t <= fr.t ? 'fcu-tick-suspect' : ''} ${t > fr.t ? 'fcu-tick-future' : ''}`} title={`tick ${t}`}><b>{h ? '♥' : '·'}</b><small>{t}</small></span>)}</div>
      <p className="fcu-muted">♥ heard · grey ticks: after the real death · silent in a row now: <b>{fr.quiet}</b> · your suspect gives <b>{at}</b></p>
      <table className="fcu-values fcu-cap-line"><caption>From your suspect, same wire</caption>
        <thead><tr><th>timeout</th>{table.map(r => <th key={r[0]}>{r[0]}</th>)}</tr></thead>
        <tbody>
          <tr><th className="fcu-left">alive: false alarm at</th>{table.map(r => <td key={r[0]} className={r[1] >= 0 ? 'fcu-err-cell' : ''}>{r[1] < 0 ? 'none' : r[1]}</td>)}</tr>
          <tr><th className="fcu-left">dies at 20: noticed at</th>{table.map(r => <td key={r[0]}>{r[2] < 0 ? 'never' : r[2] < 20 ? `${r[2]} (early)` : r[2]}</td>)}</tr>
        </tbody>
      </table>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next tick" /></div>
  </div>
}

/** 9.3: five replicas; choose who a write and a read reach; the overlap carries the new version. */
export function QuorumWidget({ fns }) {
  const [w, setW] = useState([true, true, true, false, false])
  const [r, setR] = useState([false, false, true, true, true])
  const result = useMemo(() => {
    const reps = Array.from({ length: 5 }, () => ({ version: 1, value: 'old' }))
    const ok = fns.quorumWrite(reps, 'new', 2, w)
    return { reps, ok, read: fns.quorumRead(reps, r) }
  }, [fns, w, r])
  const need = fns.majority(5)
  const overlap = w.map((x, i) => x && r[i])
  const frames = [
    { phase: 0, say: 'Every replica holds version 1, "old". Choose which replicas the write reaches (top row) and which the read reaches (bottom row).' },
    { phase: 1, say: result.ok ? `The write of v2 "new" reaches ${w.filter(Boolean).length}: a majority (${need}), so it counts.` : `The write reaches only ${w.filter(Boolean).length}: fewer than ${need}, so it is refused and stores nothing.` },
    { phase: 2, say: result.read === null ? `The read reaches only ${r.filter(Boolean).length}: refused rather than risk an old answer.` : `The read asks ${r.filter(Boolean).length} replicas and believes the highest version: "${result.read}".${result.ok ? ` The overlap (${overlap.map((o, i) => (o ? i : null)).filter(i => i !== null).join(', ') || 'none'}) is what guarantees it.` : ''}` },
  ]
  const steps = useSteps(frames, `${w}-${r}`, 1200)
  const ph = steps.frame.phase
  const row = (list, set, label) => <div className="fcu-toggle-row" role="group" aria-label={label}><span className="fcu-input-label">{label}</span>{list.map((x, i) => <label key={i} className="fcu-check"><input type="checkbox" checked={x} onChange={() => set(l => l.map((v, j) => (j === i ? !v : v)))} />{i}</label>)}</div>
  return <div className="fcu-widget">
    {row(w, setW, 'write reaches')}
    {row(r, setR, 'read reaches')}
    <div className="fcu-panel">
      <div className="fcu-replica-row">{result.reps.map((rep, i) => {
        const shown = ph >= 1 ? rep : { version: 1, value: 'old' }
        return <div key={i} className={`fcu-replica ${ph >= 1 && w[i] && result.ok ? 'fcu-rep-written' : ''} ${ph >= 2 && r[i] ? 'fcu-rep-read' : ''} ${ph >= 2 && overlap[i] && result.ok ? 'fcu-rep-overlap' : ''}`}>
          <small>replica {i}</small><b>v{shown.version}</b><span>{shown.value}</span>
        </div>
      })}</div>
      <p className="fcu-muted">majority of 5 = {need} · green: has the write · blue outline: answered the read · thick: in both</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const SCEN = [
  { label: 'A wins term 1', input: [['A', 1, ['B', 'C']]] },
  { label: 'two candidates, one term', input: [['A', 3, ['B', 'C']], ['E', 3, ['C', 'D']]] },
  { label: 'split vote, then term 2', input: [['A', 1, ['B']], ['C', 1, ['D']], ['E', 2, ['B', 'D']]] },
]

/** 9.4: elections stepped one vote request at a time, with the learner's requestVote. */
export function ElectionWidget({ fns }) {
  const [which, setWhich] = useState(0)
  const frames = useMemo(() => {
    const ms = fns.makeMachines(['A', 'B', 'C', 'D', 'E'])
    const snap = () => ms.map(m => ({ ...m }))
    const fr = [{ ms: snap(), say: 'Five machines in term 0, no votes.' }]
    for (const [cand, term, reach] of SCEN[which].input) {
      const me = ms.find(m => m.name === cand)
      me.term = term; me.votedFor = cand
      let votes = 1
      fr.push({ ms: snap(), cur: cand, say: `${cand} starts term ${term}, votes for itself (1 vote) and asks ${reach.join(' and ')}.` })
      for (const name of reach) {
        const m = ms.find(x => x.name === name)
        const before = { ...m }
        const ok = fns.requestVote(m, cand, term)
        if (ok) votes++
        fr.push({ ms: snap(), cur: cand, ask: name, say: `${name} (term ${before.term}, voted ${before.votedFor ?? 'nobody'}): ${ok ? `votes for ${cand}` : term < before.term ? 'refuses: an older term' : `refuses: it already voted for ${m.votedFor} in term ${term}`}. ${cand} has ${votes}.` })
      }
      fr.push({ ms: snap(), cur: cand, say: votes >= fns.majority(5) ? `${votes} of 5 is a majority: ${cand} leads term ${term}.` : `${votes} of 5 is not a majority: no leader from ${cand} in term ${term}.` })
    }
    return fr
  }, [fns, which])
  const steps = useSteps(frames, String(which), 1000)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={SCEN} value={which} onChange={setWhich} label="Scenario" /></div>
    <div className="fcu-panel">
      <div className="fcu-replica-row">{fr.ms.map(m => <div key={m.name} className={`fcu-replica ${m.name === fr.cur ? 'fcu-rep-cand' : ''} ${m.name === fr.ask ? 'fcu-rep-read' : ''} ${m.votedFor && m.votedFor === fr.cur ? 'fcu-rep-written' : ''}`}>
        <b>{m.name}</b><small>term {m.term}</small><span>{m.votedFor ? `voted ${m.votedFor}` : 'no vote'}</span>
      </div>)}</div>
      <p className="fcu-muted">orange: the candidate · blue outline: being asked · green: voted for the candidate</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next request" /></div>
  </div>
}

const ALL = ['alpha', 'bravo', 'delta', 'hotel', 'fox', 'golf']
const KEYS = Array.from({ length: 200 }, (_, i) => `id${i * 7919}`)
const COLORS = ['fcu-k0', 'fcu-k1', 'fcu-k2', 'fcu-k3', 'fcu-k4', 'fcu-k5']

/** 9.5: the ring; machines and keys by hash; add or remove a machine and count what moves. */
export function RingWidget({ fns }) {
  const [on, setOn] = useState(['alpha', 'bravo', 'delta', 'hotel'])
  const [prev, setPrev] = useState(null)
  const [key, setKey] = useState('cat')
  const ring = useMemo(() => fns.makeRing(on), [fns, on])
  const toggle = m => { setPrev(on); setOn(o => (o.includes(m) ? (o.length > 1 ? o.filter(x => x !== m) : o) : ALL.filter(x => o.includes(x) || x === m))) }
  const counts = useMemo(() => {
    if (!prev) return null
    const a = fns.makeRing(prev)
    return { ring: fns.moved(KEYS, k => fns.ringOwner(a, k), k => fns.ringOwner(ring, k)), mod: fns.moved(KEYS, k => fns.modOwner(k, prev), k => fns.modOwner(k, on)) }
  }, [fns, prev, ring, on])
  const p = fns.hash(key, 1000)
  const frames = useMemo(() => {
    const fr = [{ say: `"${key}" hashes to ${p}. Go round the ring from ${p} to the first machine.`, at: -1 }]
    for (const [i, r] of ring.entries()) { fr.push({ say: `${r.name} at ${r.pos}: ${r.pos >= p ? `at or after ${p}. It owns "${key}".` : 'before it, keep going.'}`, at: i }); if (r.pos >= p) return fr }
    fr.push({ say: `Nothing at or after ${p}: wrap round past 999 to ${ring[0].name}.`, at: 0 })
    return fr
  }, [ring, key, p])
  const steps = useSteps(frames, key + on.join(), 900)
  const xy = (pos, r) => [200 + r * Math.sin((pos / 1000) * 2 * Math.PI), 170 - r * Math.cos((pos / 1000) * 2 * Math.PI)]
  return <div className="fcu-widget">
    <div className="fcu-toggle-row" role="group" aria-label="Machines on the ring">
      <span className="fcu-input-label">machines</span>{ALL.map(m => <label key={m} className="fcu-check"><input type="checkbox" checked={on.includes(m)} onChange={() => toggle(m)} />{m}</label>)}
    </div>
    <div className="fcu-panel fcu-ring-panel">
      <svg viewBox="-30 0 460 340" className="fcu-schematic fcu-ring" role="img" aria-label={`Ring: ${ring.map(r => `${r.name} at ${r.pos}`).join(', ')}`}>
        <circle cx={200} cy={170} r={130} className="fcu-ring-line" />
        <text x={200} y={30} textAnchor="middle" className="fcu-sym-small">0 / 1000</text>
        {KEYS.map(k => { const [x, y] = xy(fns.hash(k, 1000), 116); const owner = fns.ringOwner(ring, k); return <circle key={k} cx={x} cy={y} r={2.6} className={`fcu-ring-key ${COLORS[ALL.indexOf(owner)]}`} /> })}
        {ring.map((r, i) => { const [x, y] = xy(r.pos, 130); const [lx, ly] = xy(r.pos, 146); const side = Math.sin((r.pos / 1000) * 2 * Math.PI); return <g key={r.name} className={`fcu-ring-m ${COLORS[ALL.indexOf(r.name)]} ${steps.frame.at === i ? 'fcu-now' : ''}`}><circle cx={x} cy={y} r={8} /><text x={lx} y={ly + 4} textAnchor={side > 0.2 ? 'start' : side < -0.2 ? 'end' : 'middle'} className="fcu-sym-small">{r.name} {r.pos}</text></g> })}
        {(() => { const [x, y] = xy(p, 130); return <g className="fcu-ring-probe"><line x1={200} y1={170} x2={x} y2={y} /><text x={200} y={176} textAnchor="middle">"{key}" @ {p}</text></g> })()}
      </svg>
      <div>
        <label className="fcu-input-label">look up <input type="text" value={key} onChange={e => setKey(e.target.value || 'a')} style={{ width: 100 }} spellCheck={false} /></label>
        <p className="fcu-muted">owner: <b>{fns.ringOwner(ring, key)}</b> (by remainder: {fns.modOwner(key, on)})</p>
        <table className="fcu-values fcu-cap-line"><caption>Keys per machine (200 keys)</caption><tbody>
          {ring.map(r => <tr key={r.name}><td className={`fcu-left ${COLORS[ALL.indexOf(r.name)]}`}>■ {r.name}</td><td>{KEYS.filter(k => fns.ringOwner(ring, k) === r.name).length}</td></tr>)}
        </tbody></table>
        {counts ? <p className="fcu-verdict">last change moved <b>{counts.ring}</b> keys on the ring, <b>{counts.mod}</b> by remainder</p> : <p className="fcu-muted">Tick or untick a machine to count the keys that move.</p>}
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next machine" /></div>
  </div>
}

/** 9.6: five log lengths, the commit line, and crashes. */
export function CommitWidget({ fns }) {
  const [lens, setLens] = useState([7, 5, 9, 3, 5])
  const [down, setDown] = useState([])
  const commit = fns.commitIndex(lens)
  const safe = lens.some((l, k) => !down.includes(k) && l >= commit)
  const pairs = useMemo(() => fns.crashPairs(5).map(([i, j]) => [i, j, lens.some((l, k) => k !== i && k !== j && l >= commit)]), [fns, lens, commit])
  const sorted = [...lens].sort((a, b) => b - a)
  const frames = [{ k: -1, say: `Lengths ${lens.join(', ')}. Sort them largest first: ${sorted.join(', ')}.` }, ...sorted.slice(0, 3).map((l, k) => ({ k, say: `${k + 1} machine${k ? 's have' : ' has'} at least ${l} entries.${k === 2 ? ` Three is a majority of five: entries up to ${l} are committed.` : ''}` }))]
  const steps = useSteps(frames, lens.join(), 1000)
  return <div className="fcu-widget">
    <div className="fcu-panel">
      <div className="fcu-commit">
        {lens.map((l, k) => <div key={k} className={`fcu-commit-row ${down.includes(k) ? 'fcu-crashed' : ''}`}>
          <span className="fcu-input-label">m{k}</span>
          <input type="range" min={0} max={10} value={l} aria-label={`machine ${k} log length`} onChange={e => setLens(v => v.map((x, j) => (j === k ? Number(e.target.value) : x)))} />
          <span className="fcu-commit-bar">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < l ? (i < commit ? 'fcu-e-commit' : 'fcu-e-has') : ''} />)}</span>
          <b>{l}</b>
          <button type="button" aria-pressed={down.includes(k)} onClick={() => setDown(d => (d.includes(k) ? d.filter(x => x !== k) : [...d, k]))}>{down.includes(k) ? 'restart' : 'crash'}</button>
        </div>)}
      </div>
      <p className={`fcu-verdict ${safe ? 'fcu-ok' : 'fcu-bad'}`}>commitIndex = {commit} · with {down.length ? `m${down.join(', m')} crashed` : 'nobody crashed'}: {safe ? 'the committed entries are still held' : 'committed entries lost'}{down.length > 2 ? ' (more than two crashes: the guarantee doesn\'t cover this)' : ''}</p>
      <div className="fcu-cells" aria-label="Every pair of crashes">{pairs.map(([i, j, ok]) => <span key={`${i}${j}`} className={`fcu-cell ${ok ? 'fcu-cell-range' : 'fcu-cell-lost'}`}><b>{ok ? '✓' : '✗'}</b><small>m{i}+m{j}</small></span>)}</div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}
