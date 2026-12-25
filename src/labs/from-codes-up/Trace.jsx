// "Follow it down": out = a + b through every layer the learner built. One stop at a time; each stop asks
// before it shows (the picture fills in as questions are answered), and beside it is the learner's own
// function for that layer. Plan: docs/plans/from-codes-up-plan.md, Phase 2 item 2.
import { useEffect, useMemo, useState } from 'react'
import { runDirect } from '../grapher-lab/runner-core.js'
import { runInSandbox } from '../grapher-lab/sandbox.js'
import { STEPS } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'
import { LAYER_FUNCTIONS, STOPS, builtIn, firstBusy, isRight, mergeTraces, sourceOf, traceCall } from './trace.js'
import { Code } from './Lesson.jsx'

let labProject = null
const lab = () => (labProject ??= joinFiles(referenceFiles(STEPS.length - 1)).source)

// ── Pictures: each takes the layer's data and how many of the stop's questions are answered ──

const MID = { textAnchor: 'middle' }
const Cell = ({ v, hidden }) => <span className={`fcu-bit ${hidden ? 'fcu-bit-q' : v ? 'fcu-bit-1' : 'fcu-bit-0'}`}>{hidden ? '?' : v}</span>

function TreeSvg({ node }) {
  const nodes = [], edges = []
  const place = (n, depth, left, right) => {
    const x = (left + right) / 2, y = 30 + depth * 64, id = nodes.length
    nodes.push({ x, y, label: n.op ?? (n.num !== undefined ? String(n.num) : n.name), leaf: !n.op })
    if (n.op) for (const [child, l, r] of [[n.left, left, x], [n.right, x, right]]) { const c = place(child, depth + 1, l, r); edges.push([id, c]) }
    return id
  }
  place(node, 0, 0, 320)
  const h = Math.max(...nodes.map(n => n.y)) + 34
  return <svg className="fcu-trace-tree" viewBox={`0 0 320 ${h}`} role="img" aria-label="The value's tree">
    {edges.map(([a, b], i) => <line key={i} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} />)}
    {nodes.map((n, i) => <g key={i} transform={`translate(${n.x} ${n.y})`}><circle r="19" className={n.leaf ? 'leaf' : ''} /><text dy="5">{n.label}</text></g>)}
  </svg>
}

function Picture({ id, T, done, input }) {
  if (id === 'tokens') return done ? <div className="fcu-tokens">{T.tokens.v.map((t, i) => <span key={i} className="fcu-token"><code>{t.text}</code><small>{t.type} · at {t.at}</small></span>)}</div>
    : <pre className="fcu-trace-src">{input.split('').map((ch, i) => <span key={i} title={`character ${i}`}>{ch}</span>)}</pre>
  if (id === 'tree') return done ? <div><p className="fcu-muted">assign → <code>{T.tree.v[0].name}</code>, value:</p><TreeSvg node={T.tree.v[0].value} /></div>
    : <div className="fcu-tokens">{T.tokens.v?.map((t, i) => <span key={i} className="fcu-token"><code>{t.text}</code></span>)}</div>
  if (id === 'asm') return done ? <pre className="fcu-trace-asm">{T.asm.v}</pre> : <TreeSvg node={T.tree.v[0].value} />
  if (id === 'words') {
    const lines = T.asm.v.split('\n')
    return <table className="fcu-trace-words"><thead><tr><th>address</th><th>assembly</th><th>opcode (4 bits)</th><th>argument (8 bits)</th><th>word</th></tr></thead>
      <tbody>{T.words.v.map((w, i) => <tr key={i}><td>{i}</td><td><code>{lines[i]}</code></td>
        <td>{done ? (w >> 8).toString(2).padStart(4, '0') : '?'}</td><td>{done ? (w & 255).toString(2).padStart(8, '0') : '?'}</td><td><b>{done ? w : '?'}</b></td></tr>)}</tbody></table>
  }
  if (id === 'cpu') {
    const k = Math.min(done, T.cpu.v.length - 1), s = T.cpu.v[k], after = done > k
    const mem = after ? s.mem : s.before
    return <div className="fcu-trace-cpu">
      <div className="fcu-regs"><span>pc <b>{after ? s.nextPc : s.pc}</b></span><span>a <b>{after ? s.a : s.aBefore}</b></span><span>instruction <b>{s.op}{s.op === 'HALT' ? '' : ' ' + s.arg}</b></span></div>
      <div className="fcu-mem" role="table" aria-label="Memory, addresses 0 to 15">{mem.map((w, i) => <span key={i} role="cell" className={[i === s.pc ? 'fcu-mem-pc' : '', after && s.op === 'STORE' && i === s.arg ? 'fcu-mem-new' : '', s.op === 'ADD' && i === s.arg ? 'fcu-mem-read' : ''].join(' ')}><small>{i}</small>{w}</span>)}</div>
      <p className="fcu-muted">{done >= T.cpu.v.length ? `Halted. out (address ${T.cpu.v.find(x => x.op === 'STORE' && x.arg)?.arg ?? '?'}) holds ${T.cpu.v.at(-1).a}.` : `Step ${k + 1} of ${T.cpu.v.length}: the word at pc is fetched and decoded; ${after ? 'it has run.' : 'predict a before it runs.'}`}</p>
    </div>
  }
  if (id === 'alu' || id === 'columns') {
    const cols = T.columns.v?.cols ?? [], asked = cols.length - firstBusy(cols)
    const shownFrom = id === 'columns' ? (done >= asked ? 0 : cols.length - done) : Infinity
    const hide = (k, row) => id === 'alu' ? !done : k < shownFrom - (row === 'carry in' ? 1 : 0)
    return <div className="fcu-trace-adder" role="table" aria-label="The adder's columns">
      {[['carry in', c => c.cin, true], ['x', c => c.a], ['y', c => c.b], ['sum', c => c.sum, true], ['carry out', c => c.carry, true]].map(([label, get, q]) =>
        <div key={label} role="row"><span role="rowheader">{label}</span>{cols.map((c, k) => <Cell key={k} v={get(c)} hidden={q && hide(k, label)} />)}</div>)}
      {(id === 'alu' ? done : done >= asked) ? <p className="fcu-muted">{T.alu.v.x} + {T.alu.v.y} = <b>{T.alu.v.value}</b>{T.alu.v.zero ? ' (zero flag on)' : ''}</p> : null}
    </div>
  }
  if (id === 'xor') {
    const { a, b, n, p, q, out } = T.xor.v, v = (x, after) => done >= after ? x : '?'
    const wire = (x, after) => `fcu-wire ${done < after ? 'q' : x ? 'live' : 'dead'}`
    return <svg className="fcu-trace-gates" viewBox="0 0 520 210" role="img" aria-label={`xorN(${a}, ${b}) as four NAND gates`}>
      <text x="12" y="52">a = {a}</text><text x="12" y="162">b = {b}</text>
      <path className={`fcu-wire ${a ? 'live' : 'dead'}`} d="M60 48 H100 V95 H120 M100 48 V30 H250" /><path className={`fcu-wire ${b ? 'live' : 'dead'}`} d="M60 158 H100 V121 H120 M100 158 V180 H250" />
      <path className={wire(n, 1)} d="M190 103 H220 V60 H250 M220 103 V146 H250" />
      <path className={wire(p, 2)} d="M320 45 H360 V90 H390" /><path className={wire(q, 2)} d="M320 160 H360 V116 H390" />
      <path className={wire(out, 3)} d="M460 103 H508" />
      {[[120, 80, 'n', v(n, 1)], [250, 15, 'p', v(p, 2)], [250, 130, 'q', v(q, 2)], [390, 70, 'out', v(out, 3)]].map(([x, y, name, val]) =>
        <g key={name} transform={`translate(${x} ${y})`}><rect width="70" height="56" rx="8" /><text x="35" y="24">NAND</text><text x="35" y="44">{name} = {val}</text></g>)}
    </svg>
  }
  if (id === 'nand') {
    const { a, b, contactA, contactB, out } = T.nand.v
    const contact = (x, closed, show) => <g transform={`translate(${x} 70)`}><circle cx="0" cy="0" r="4" /><circle cx="0" cy="60" r="4" />
      {show ? <line className={closed ? 'live' : 'dead'} x1="0" y1="0" x2={closed ? 0 : 22} y2={closed ? 60 : 52} /> : <text x="8" y="34">?</text>}</g>
    return <svg className="fcu-trace-relays" viewBox="0 0 420 210" role="img" aria-label={`NAND(${a}, ${b}) as two break relays side by side`}>
      <text x="10" y="24">feed: live</text><path className="fcu-wire live" d="M80 40 H330 M120 40 V70 M290 40 V70" />
      <rect x="28" y="80" width="56" height="40" rx="6" className={a ? 'coil-on' : ''} /><text x="56" y="105" style={MID}>a = {a}</text>
      <rect x="336" y="80" width="56" height="40" rx="6" className={b ? 'coil-on' : ''} /><text x="364" y="105" style={MID}>b = {b}</text>
      <path className="fcu-wire q" d="M84 100 H112 M336 100 H300" /><text x="98" y="91" className="fcu-muted-svg" style={MID}>pulls</text>
      {contact(120, contactA, done >= 1)}{contact(290, contactB, done >= 1)}
      <path className={`fcu-wire ${done >= 2 ? (out ? 'live' : 'dead') : 'q'}`} d="M120 130 V160 H290 V130 M205 160 V185" />
      <circle cx="205" cy="194" r="11" className={done >= 2 && out ? 'lamp-on' : 'lamp'} /><text x="230" y="199">output {done >= 2 ? (out ? 'live' : 'dead') : '?'}</text>
    </svg>
  }
  return null
}

// ── One question ──

function Ask({ q, state, onAnswer }) {
  const [given, setGiven] = useState(q.kind === 'bits' ? q.answer.map(() => null) : '')
  const ready = q.kind === 'bits' ? given.every(x => x !== null) : String(given).trim() !== ''
  const submit = value => onAnswer(value ?? given)
  return <div className="fcu-ask">
    <p className="fcu-ask-q">{q.prompt}</p>
    {q.kind === 'choice' ? <div className="fcu-ask-choices">{q.options.map(o => <button key={o} type="button" onClick={() => submit(o)}><code>{o}</code></button>)}</div>
      : <form onSubmit={e => { e.preventDefault(); if (ready) submit() }} className="fcu-ask-form">
        {q.kind === 'number' ? <input autoFocus inputMode="numeric" aria-label="Your answer" value={given} onChange={e => setGiven(e.target.value)} />
          : q.labels.map((label, i) => <span key={label} className="fcu-ask-bit" role="group" aria-label={label}>{label}: {[0, 1].map(v => <button key={v} type="button" aria-pressed={given[i] === v} onClick={() => setGiven(g => g.map((x, j) => j === i ? v : x))}>{v}</button>)}</span>)}
        <button type="submit" className="fcu-primary" disabled={!ready}>Check</button>
      </form>}
    {state.tries > 0 && <p className="fcu-ask-no" role="status">Not yet. {q.hint}</p>}
    {state.tries > 1 && <button type="button" className="fcu-textlink" onClick={() => onAnswer(null, true)}>Show me the answer and why</button>}
  </div>
}

// ── The page ──

export default function Trace({ files, trace, setTrace, onGo }) {
  const [a, b] = [trace?.a ?? 5, trace?.b ?? 3]
  const input = `out = ${a} + ${b}`
  const [mine, setMine] = useState(null)
  const [state, setState] = useState({}) // stop id → [{ tries, done, shown }]
  const at = Math.min(trace?.at ?? 0, STOPS.length - 1), stop = STOPS[at]
  const labTrace = useMemo(() => runDirect(lab(), [traceCall(a, b)])[0]?.value, [a, b])
  useEffect(() => {
    let live = true
    setMine(null); setState({})
    const joined = joinFiles(files)
    if (joined.error) { setMine({ failed: joined.error }); return undefined }
    runInSandbox({ 'project.js': joined.source }, [traceCall(a, b)]).then(r => { if (live) setMine(r.error ? { failed: r.error } : r.results[0]?.ok ? r.results[0].value : { failed: r.results[0]?.error }) })
    return () => { live = false }
  }, [a, b]) // eslint-disable-line react-hooks/exhaustive-deps -- the trace is taken when the page opens or the numbers change
  const T = useMemo(() => mergeTraces(mine && !mine.failed ? mine : null, labTrace), [mine, labTrace])
  const questions = useMemo(() => stop.asks(T, { a, b }), [stop, T, a, b])
  const answered = state[stop.id] ?? []
  const doneCount = answered.filter(x => x?.done).length
  const current = questions[doneCount]
  const finished = doneCount >= questions.length
  const go = k => setTrace({ ...trace, a, b, at: k, reached: Math.max(trace?.reached ?? 0, k) })
  const answer = (value, reveal = false) => setState(s => {
    const list = [...(s[stop.id] ?? [])], item = { ...(list[doneCount] ?? { tries: 0 }) }
    if (reveal) Object.assign(item, { done: true, shown: true })
    else if (isRight(current, value)) item.done = true
    else item.tries += 1
    list[doneCount] = item
    return { ...s, [stop.id]: list }
  })
  const layer = stop.layer && T[stop.layer]
  const setNumbers = (x, y) => setTrace({ a: x, b: y, at: 0, reached: 0, finished: trace?.finished })

  if (!labTrace) return <p className="fcu-muted">Preparing the trace…</p>
  return <div className="fcu-follow">
    <nav className="fcu-trace-crumbs" aria-label="Layers, top to bottom">
      <ol>{STOPS.map((s, k) => <li key={s.id}><button type="button" aria-current={k === at ? 'step' : undefined} disabled={k > (trace?.reached ?? 0)} onClick={() => go(k)}>{s.crumb}</button></li>)}</ol>
    </nav>
    <div className="fcu-trace-body">
      <section className="fcu-card fcu-trace-stop">
        <div className="fcu-eyebrow">Layer {at + 1} of {STOPS.length}</div>
        <h2>{stop.title}</h2>
        {stop.id === 'source' && <>
          <p>One line of Tally, the language you built in Stage 4. You'll follow it down through every layer you built, to the relay contacts, predicting each step before you see it.</p>
          <pre className="fcu-trace-src big">{input}</pre>
          <div className="fcu-trace-numbers"><label>a <input type="number" min="0" max="99" value={a} onChange={e => setNumbers(Math.max(0, Math.min(99, Math.trunc(+e.target.value || 0))), b)} /></label>
            <label>b <input type="number" min="0" max="99" value={b} onChange={e => setNumbers(a, Math.max(0, Math.min(99, Math.trunc(+e.target.value || 0))))} /></label>
            <span className="fcu-muted">0 to 99. Try 5 + 3 first, then 63 + 1 to see a long carry.</span></div>
          {mine?.failed && <p className="fcu-muted">Your project didn't run ({mine.failed}), so every layer uses the lab's code for now.</p>}
        </>}
        {stop.id === 'back' && <>
          <p>The ADD's result, <b>{T.cpu.v?.at(-1).a}</b>, was stored at address {T.cpu.v?.filter(x => x.op === 'STORE').at(-1)?.arg}: that word of memory is <code>out</code>. You just followed it from the text to relay contacts and back.</p>
          <ul className="fcu-trace-summary">{STOPS.filter(s => s.layer).map(s => <li key={s.id} className={T[s.layer].yours ? 'fcu-ok' : ''}>{T[s.layer].yours ? '✓' : '○'} {s.crumb}: {T[s.layer].yours ? 'your code' : 'the lab\'s code'}</li>)}</ul>
          <p>Now change the numbers and follow it again: <button type="button" className="fcu-textlink" onClick={() => setNumbers(63, 1)}>63 + 1</button> sends a carry up six columns, one full adder after another.</p>
        </>}
        {layer && <p className={layer.yours ? 'fcu-source fcu-yes' : 'fcu-source'}>{layer.yours ? `● This layer is running on your code${layer.differs ? ', and it gives a different result from the lab\'s: look closely' : ''}.` : `○ This layer is running on the lab's code: yours ${/not defined/.test(layer.why) ? 'isn\'t written yet' : 'stopped'} (${layer.why}).`}</p>}
        {layer && <Picture id={stop.id} T={T} done={doneCount} input={input} />}
        {answered.map((x, i) => x?.done && <p key={i} className="fcu-ask-yes">{x.shown ? '○' : '✓'} {questions[i]?.why}</p>)}
        {!finished && current && <Ask key={`${stop.id}-${doneCount}`} q={current} state={answered[doneCount] ?? { tries: 0 }} onAnswer={answer} />}
        <div className="fcu-trace-nav">
          <button type="button" disabled={at === 0} onClick={() => go(at - 1)}>↑ Up a layer</button>
          {at < STOPS.length - 1 ? <button type="button" className="fcu-primary" disabled={!finished} onClick={() => go(at + 1)}>{finished ? '↓ Down a layer' : 'Answer to go down'}</button>
            : <button type="button" className="fcu-primary" onClick={() => { setTrace({ ...trace, finished: true }); go(0) }}>Start again from the top</button>}
        </div>
      </section>
      <aside className="fcu-card fcu-trace-code" aria-label="Your code at this layer">
        <div className="fcu-eyebrow">Your code at this layer</div>
        {stop.layer ? LAYER_FUNCTIONS[stop.layer].map(name => {
          const src = sourceOf(files, name), lesson = builtIn(name)
          return <div key={name}>{src ? <><p className="fcu-muted"><code>{name}</code> in <b>{src.file}</b></p><Code code={src.code} label={`Your ${name}`} /></>
            : <p className="fcu-muted"><code>{name}</code> isn't in your project yet. {lesson && <>It's built in <button type="button" className="fcu-textlink" onClick={() => onGo(lesson)}>{lesson.num} {lesson.title}</button>.</>}</p>}</div>
        }) : <p className="fcu-muted">Each layer shows the functions you wrote for it here, so you can match every step to your own code.</p>}
      </aside>
    </div>
  </div>
}
