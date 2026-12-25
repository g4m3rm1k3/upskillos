// Widgets for the "going deeper" lessons (steps/deeper.js). Each runs the learner's own functions through
// `fns` (cmosOut, arrivals, runMachine, runTuring, cacheAccess, translateAddress, hammingEncode, roundTo,
// drawLine, plotGraph, ...) and steps through what they do, one decision at a time.
import { useMemo, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'

const Tabs = ({ label, value, options, onChange }) => <div className="fcu-tabs" role="tablist" aria-label={label}>
  {options.map(([key, text]) => <button key={key} type="button" role="tab" aria-selected={value === key} onClick={() => onChange(key)}>{text}</button>)}
</div>

const Bit = ({ label, value, onClick }) => <button type="button" className="fcu-d-bit" aria-pressed={!!value} aria-label={`${label}: ${value}`} onClick={onClick}><small>{label}</small>{value}</button>

const StepPanel = ({ steps, label }) => <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame?.say}</p><StepButtons steps={steps} label={label} /></div>

// ── 1.11 CMOS ──

const GATES = {
  nand: { up: { kind: 'parallel', inputs: ['a', 'b'] }, down: { kind: 'series', inputs: ['a', 'b'] } },
  nor: { up: { kind: 'series', inputs: ['a', 'b'] }, down: { kind: 'parallel', inputs: ['a', 'b'] } },
  not: { up: { kind: 'series', inputs: ['a'] }, down: { kind: 'series', inputs: ['a'] } },
}

/** One transistor as a switch: a blade that closes the gap when it conducts. A p-type has a bubble. */
function Switch({ x, y, type, input, on }) {
  return <g className={on ? 'fcu-d-sw on' : 'fcu-d-sw'}>
    <line x1={x} y1={y - 16} x2={x} y2={y - 8} />
    <line x1={x} y1={y - 8} x2={on ? x : x + 11} y2={on ? y + 8 : y + 5} className="fcu-d-blade" />
    <line x1={x} y1={y + 8} x2={x} y2={y + 16} />
    <circle cx={x} cy={y - 8} r="2.5" className="fcu-d-contact" /><circle cx={x} cy={y + 8} r="2.5" className="fcu-d-contact" />
    {type === 'p' && <circle cx={x - 14} cy={y} r="3.5" className="fcu-d-bubble" />}
    <text x={x - 22} y={y + 4} textAnchor="end" className="fcu-sym-small">{type}·{input}</text>
  </g>
}

/** A network of switches between y1 and y2: in a row (series) or side by side (parallel). */
function Network({ net, type, y1, y2, values }) {
  const conducts = name => type === 'p' ? values[name] === 0 : values[name] === 1
  if (net.kind === 'series' || net.inputs.length === 1) {
    const gap = (y2 - y1) / (net.inputs.length + 1)
    return <g>{net.inputs.map((name, i) => <Switch key={name} x={150} y={y1 + gap * (i + 1)} type={type} input={name} on={conducts(name)} />)}
      <path className="fcu-wire" d={net.inputs.map((_, i) => `M150 ${i === 0 ? y1 : y1 + gap * i + 16} V${y1 + gap * (i + 1) - 16}`).join(' ') + ` M150 ${y1 + gap * net.inputs.length + 16} V${y2}`} /></g>
  }
  const mid = (y1 + y2) / 2, xs = [110, 190]
  return <g>
    <path className="fcu-wire" d={`M150 ${y1} V${y1 + 14} M110 ${y1 + 14} H190 M110 ${y1 + 14} V${mid - 16} M190 ${y1 + 14} V${mid - 16} M110 ${mid + 16} V${y2 - 14} M190 ${mid + 16} V${y2 - 14} M110 ${y2 - 14} H190 M150 ${y2 - 14} V${y2}`} />
    {net.inputs.map((name, i) => <Switch key={name} x={xs[i]} y={mid} type={type} input={name} on={conducts(name)} />)}
  </g>
}

function conductsNet(net, type, values) {
  const each = net.inputs.map(name => type === 'p' ? values[name] === 0 : values[name] === 1)
  return net.kind === 'series' ? each.every(Boolean) : each.some(Boolean)
}

function CmosDrawing({ gate, values, out }) {
  const up = conductsNet(gate.up, 'p', values), down = conductsNet(gate.down, 'n', values)
  const label = out === 'short' ? 'SHORT: live to ground' : out === 'float' ? 'floating: no value' : `output ${out}`
  return <svg viewBox="0 0 360 300" className="fcu-schematic fcu-d-cmos" role="img" aria-label={`Pull-up ${gate.up.kind} ${up ? 'conducts' : 'open'}, pull-down ${gate.down.kind} ${down ? 'conducts' : 'open'}: ${label}`}>
    <line x1="60" y1="14" x2="240" y2="14" className={up ? 'fcu-d-rail live' : 'fcu-d-rail'} /><text x="250" y="18" className="fcu-sym-small">live (1)</text>
    <Network net={gate.up} type="p" y1={14} y2={150} values={values} />
    <circle cx="150" cy="150" r="5" className={`fcu-d-node v${out}`} />
    <line x1="150" y1="150" x2="250" y2="150" className="fcu-wire" />
    <text x="258" y="146" className={`fcu-d-out v${out}`}>{label}</text>
    <Network net={gate.down} type="n" y1={150} y2={286} values={values} />
    <line x1="80" y1="286" x2="220" y2="286" className={down ? 'fcu-d-rail ground live' : 'fcu-d-rail ground'} /><text x="230" y="290" className="fcu-sym-small">ground (0)</text>
    <text x="236" y="84" className="fcu-sym-small">pull-up: {up ? 'on' : 'off'}</text><text x="236" y="222" className="fcu-sym-small">pull-down: {down ? 'on' : 'off'}</text>
  </svg>
}

export function CmosWidget({ fns }) {
  const [mode, setMode] = useState('nand')
  const [values, setValues] = useState({ a: 1, b: 1 })
  const [own, setOwn] = useState({ up: 'series', down: 'series' })
  const gate = mode === 'own' ? { up: { kind: own.up, inputs: ['a', 'b'] }, down: { kind: own.down, inputs: ['a', 'b'] } } : GATES[mode]
  const outOf = v => {
    if (mode === 'nand') return fns.cmosNand(v.a, v.b)
    if (mode === 'nor') return fns.cmosNor ? fns.cmosNor(v.a, v.b) : fns.cmosOut(conductsNet(gate.up, 'p', v), conductsNet(gate.down, 'n', v))
    if (mode === 'not') return fns.cmosNot(v.a)
    return fns.cmosOut(conductsNet(gate.up, 'p', v), conductsNet(gate.down, 'n', v))
  }
  const out = outOf(values)
  const rows = (mode === 'not' ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]]).map(([a, b]) => ({ a, b, out: outOf({ a, b: b ?? 0 }) }))
  const bad = rows.filter(r => r.out === 'short' || r.out === 'float').length
  return <div className="fcu-widget">
    <Tabs label="CMOS widget" value={mode} onChange={setMode} options={[['nand', 'NAND'], ['nor', 'NOR'], ['not', 'NOT'], ['own', 'Build your own']]} />
    <div className="fcu-toggle-row">
      <Bit label="a" value={values.a} onClick={() => setValues(v => ({ ...v, a: 1 - v.a }))} />
      {mode !== 'not' && <Bit label="b" value={values.b} onClick={() => setValues(v => ({ ...v, b: 1 - v.b }))} />}
      {mode === 'own' && ['up', 'down'].map(side => <label key={side} className="fcu-input-label">pull-{side} ({side === 'up' ? 'p' : 'n'}-switches) <select value={own[side]} onChange={e => setOwn(o => ({ ...o, [side]: e.target.value }))}><option value="series">in a row</option><option value="parallel">side by side</option></select></label>)}
    </div>
    <div className="fcu-d-split">
      <div className="fcu-panel"><CmosDrawing gate={gate} values={mode === 'not' ? { a: values.a } : values} out={out} /></div>
      <div className="fcu-panel">
        <table className="fcu-values"><caption>Every input</caption><thead><tr><th>a</th>{mode !== 'not' && <th>b</th>}<th>output</th></tr></thead>
          <tbody>{rows.map(r => <tr key={`${r.a}${r.b}`} className={r.a === values.a && (mode === 'not' || r.b === values.b) ? 'fcu-row-now' : r.out === 'short' || r.out === 'float' ? 'fcu-row-err' : ''}><td>{r.a}</td>{mode !== 'not' && <td>{r.b}</td>}<td>{String(r.out)}</td></tr>)}</tbody></table>
        <p className={bad ? 'fcu-no-text' : 'fcu-ok-text'}>{bad ? `${bad} row${bad > 1 ? 's' : ''} short or float: the two networks aren't mirror images.` : 'Exactly one network conducts on every row.'}</p>
        <p className="fcu-muted">p-switches close on 0, n-switches on 1. In a row: all must close. Side by side: any one.</p>
      </div>
    </div>
  </div>
}

// ── 2.9 Clock speed ──

export function ClockSpeedWidget({ fns }) {
  const [n, setN] = useState(4)
  const [period, setPeriod] = useState(10)
  const [worst, setWorst] = useState(true)
  const timing = { clkToQ: 1, setup: 1 }
  const gates = useMemo(() => fns.rippleGates(n), [fns, n])
  const times = useMemo(() => fns.arrivals(gates, timing.clkToQ), [fns, gates]) // eslint-disable-line react-hooks/exhaustive-deps
  const need = fns.minPeriod(gates, timing)
  const path = fns.slowestPath ? fns.slowestPath(gates, timing.clkToQ) : []
  const a = worst ? 2 ** n - 1 : 2 ** (n - 1) - 2 ** (n - 2) + 1, b = 1
  const sum = (a + b) % 2 ** n
  const deadline = period - timing.setup
  // A sum bit the carry hasn't reached yet still shows a ⊕ b, as if no carry were coming.
  const early = i => ((a >> i) & 1) ^ ((b >> i) & 1)
  const captured = Array.from({ length: n }, (_, i) => times[`s${i}`] <= deadline ? (sum >> i) & 1 : early(i))
  const got = captured.reduce((t, bit, i) => t + bit * 2 ** i, 0)
  const names = Object.keys(times), scale = 300 / Math.max(period, need + 2)
  return <div className="fcu-widget">
    <div className="fcu-sliders">
      <label className="fcu-slider">bits: {n}<input type="range" min={2} max={8} value={n} onChange={e => setN(Number(e.target.value))} /></label>
      <label className="fcu-slider">clock period: {period} ns ({Math.round(1000 / period)} MHz)<input type="range" min={3} max={30} value={period} onChange={e => setPeriod(Number(e.target.value))} /></label>
    </div>
    <div className="fcu-toggle-row"><button type="button" aria-pressed={worst} onClick={() => setWorst(w => !w)}>{worst ? 'Worst case: the carry ripples all the way' : 'A sum with few carries'}</button>
      <span className="fcu-input-label">{a} + {b}: shortest safe period {need} ns</span></div>
    <div className="fcu-panel fcu-hscroll">
      <svg viewBox={`0 0 400 ${names.length * 18 + 30}`} className="fcu-schematic" role="img" aria-label={`Settling times; the register captures at ${deadline} ns`}>
        {names.map((g, i) => <g key={g} className={path.includes(g) ? 'fcu-d-crit' : ''}>
          <text x="4" y={i * 18 + 16} className="fcu-sym-small">{g}</text>
          <rect x={40} y={i * 18 + 6} width={Math.max(1, times[g] * scale)} height="11" className={times[g] <= deadline ? 'fcu-d-settle ok' : 'fcu-d-settle late'} />
          <text x={44 + times[g] * scale} y={i * 18 + 16} className="fcu-sym-small">{times[g]}</text>
        </g>)}
        <line x1={40 + deadline * scale} y1="0" x2={40 + deadline * scale} y2={names.length * 18 + 10} className="fcu-d-deadline" />
        <text x={40 + deadline * scale} y={names.length * 18 + 24} textAnchor="middle" className="fcu-sym-small">capture by {deadline} ns</text>
      </svg>
    </div>
    <p className={got === sum ? 'fcu-ok-text' : 'fcu-no-text'} role="status">The register captures {captured.slice().reverse().join('')} = {got}; the right sum is {sum}. {got === sum ? (period >= need ? 'Safe at this clock.' : 'Right by luck: some bits hadn\'t settled, but a ⊕ b happened to be the right answer for them.') : 'Too fast: the carry hadn\'t reached the late bits, so they still showed a ⊕ b, as if no carry were coming.'}</p>
    <p className="fcu-muted">Highlighted rows: the slowest path, {path.join(' → ')}.</p>
  </div>
}

// ── 4.7 State machines and the tape ──

const DIV3 = { r0: { 0: 'r0', 1: 'r1' }, r1: { 0: 'r2', 1: 'r0' }, r2: { 0: 'r1', 1: 'r2' } }
const RULES = {
  INCREMENT: { start: { 0: ['0', 1, 'start'], 1: ['1', 1, 'start'], _: ['_', -1, 'carry'] }, carry: { 1: ['0', -1, 'carry'], 0: ['1', 1, 'halt'], _: ['1', 1, 'halt'] } },
  FLIP: { start: { 0: ['1', 1, 'start'], 1: ['0', 1, 'start'], _: ['_', 1, 'halt'] } },
}
const STATE_AT = { r0: [90, 85], r1: [250, 85], r2: [170, 195] }

function Div3({ fns }) {
  const [text, setText] = useState('110')
  const clean = text.replace(/[^01]/g, '').slice(0, 16)
  const frames = useMemo(() => {
    let state = 'r0'
    const out = [{ state, at: -1, say: 'Start in r0: nothing read yet, remainder 0.' }]
    ;[...clean].forEach((ch, i) => {
      const next = DIV3[state][ch]
      out.push({ state: next, from: state, ch, at: i, say: `Read ${ch}: remainder (2 × ${state[1]} + ${ch}) mod 3 = ${next[1]}. Move ${state} → ${next}.` })
      state = next
    })
    const ok = fns.runMachine(DIV3, 'r0', ['r0'], clean)
    out.push({ state, at: clean.length, say: `${clean || 'Nothing'} is ${parseInt(clean || '0', 2)}. runMachine says ${ok ? 'accept: it divides by 3' : 'reject: it does not divide by 3'}.` })
    return out
  }, [clean, fns])
  const steps = useSteps(frames, clean, 800)
  const f = steps.frame
  return <div>
    <label className="fcu-input-label">binary number <input className="fcu-mono-in" value={text} onChange={e => setText(e.target.value)} spellCheck={false} /></label>
    <div className="fcu-d-split">
      <div className="fcu-panel"><svg viewBox="0 0 340 240" className="fcu-schematic" role="img" aria-label={`State diagram, now in ${f.state}`}>
        {Object.entries(DIV3).flatMap(([s, edges]) => Object.entries(edges).map(([ch, t]) => {
          const [x1, y1] = STATE_AT[s], [x2, y2] = STATE_AT[t], now = f.from === s && f.ch === ch
          if (s === t) return <g key={s + ch} className={now ? 'fcu-d-edge now' : 'fcu-d-edge'}><path d={`M${x1 - 10} ${y1 - 24} C${x1 - 40} ${y1 - 70}, ${x1 + 40} ${y1 - 70}, ${x1 + 10} ${y1 - 24}`} /><text x={x1} y={y1 - 56} textAnchor="middle" className="fcu-sym-small">{ch}</text></g>
          const mx = (x1 + x2) / 2 + (y2 - y1) * 0.15, my = (y1 + y2) / 2 - (x2 - x1) * 0.15
          return <g key={s + ch} className={now ? 'fcu-d-edge now' : 'fcu-d-edge'}><path d={`M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`} /><text x={mx} y={my} textAnchor="middle" className="fcu-sym-small">{ch}</text></g>
        }))}
        {Object.entries(STATE_AT).map(([s, [x, y]]) => <g key={s}><circle cx={x} cy={y} r="24" className={f.state === s ? 'fcu-d-state now' : 'fcu-d-state'} />{s === 'r0' && <circle cx={x} cy={y} r="19" className="fcu-d-state inner" />}<text x={x} y={y + 5} textAnchor="middle">{s}</text></g>)}
      </svg></div>
      <div className="fcu-panel"><p className="fcu-d-tape" aria-label="Input">{[...clean].map((ch, i) => <span key={i} className={i === f.at ? 'now' : i < f.at ? 'read' : ''}>{ch}</span>)}</p>
        <p className="fcu-muted">Double ring: the accepting state. The state is all the machine remembers.</p></div>
    </div>
    <StepPanel steps={steps} label="Read a bit" />
  </div>
}

function Tape({ fns }) {
  const [name, setName] = useState('INCREMENT')
  const [text, setText] = useState('1011')
  const clean = text.replace(/[^01]/g, '').slice(0, 12)
  const frames = useMemo(() => {
    const rules = RULES[name], cells = [...clean]
    let state = 'start', head = 0, offset = 0
    const out = [{ cells: [...cells], head, state, say: `${name} on ${clean || 'an empty tape'}. The head starts on the first cell.` }]
    for (let steps = 0; state !== 'halt' && steps < 60; steps++) {
      const symbol = cells[head] ?? '_'
      const [write, move, next] = rules[state][symbol]
      const say = `In ${state}, reading ${symbol}: write ${write}, move ${move > 0 ? 'right' : 'left'}, go to ${next}.`
      cells[head] = write
      head += move
      if (head < 0) { cells.unshift('_'); head = 0; offset += 1 }
      state = next
      out.push({ cells: [...cells], head, state, say })
    }
    const result = fns.runTuring(rules, clean)
    out.push({ ...out.at(-1), say: `Halted. runTuring gives ${JSON.stringify(result.tape)} after ${result.steps} steps.` })
    return out.map(f => ({ ...f, offset }))
  }, [name, clean, fns])
  const steps = useSteps(frames, name + clean, 600)
  const f = steps.frame
  const shown = [...f.cells, '_', '_']
  return <div>
    <div className="fcu-toggle-row"><Examples label="Machine" examples={[{ label: 'INCREMENT' }, { label: 'FLIP' }]} value={name === 'FLIP' ? 1 : 0} onChange={i => setName(i ? 'FLIP' : 'INCREMENT')} />
      <label className="fcu-input-label">tape <input className="fcu-mono-in" value={text} onChange={e => setText(e.target.value)} spellCheck={false} /></label></div>
    <div className="fcu-panel">
      <p className="fcu-d-tape big" aria-label={`Tape ${shown.join('')}, head on cell ${f.head}`}>{shown.map((ch, i) => <span key={i} className={i === f.head ? 'now' : ''}>{ch}</span>)}</p>
      <p className="fcu-input-label">state: <strong>{f.state}</strong></p>
      <table className="fcu-values"><caption>The rules</caption><thead><tr><th>state</th><th>reads</th><th>write, move, next</th></tr></thead>
        <tbody>{Object.entries(RULES[name]).flatMap(([s, r]) => Object.entries(r).map(([sym, [w, m, nx]]) => <tr key={s + sym} className={s === f.state && (f.cells[f.head] ?? '_') === sym ? 'fcu-row-now' : ''}><td>{s}</td><td>{sym}</td><td>{w}, {m > 0 ? 'right' : 'left'}, {nx}</td></tr>))}</tbody></table>
    </div>
    <StepPanel steps={steps} label="One step" />
  </div>
}

export function MachinesWidget({ fns }) {
  const [mode, setMode] = useState('fsm')
  return <div className="fcu-widget">
    <Tabs label="Machines widget" value={mode} onChange={setMode} options={[['fsm', 'Divide by 3: a state machine'], ['tape', 'A Turing machine']]} />
    {mode === 'fsm' ? <Div3 fns={fns} /> : <Tape fns={fns} />}
  </div>
}

// ── 5.7 Cache ──

export function CacheWidget({ fns }) {
  const [order, setOrder] = useState('rows')
  const addresses = useMemo(() => Array.from({ length: 64 }, (_, i) => order === 'rows' ? i : (i % 8) * 8 + Math.floor(i / 8)), [order])
  const frames = useMemo(() => {
    const cache = fns.makeCache(4, 8), seen = {}
    const out = [{ i: -1, tags: [...cache.tags], seen: {}, hits: 0, misses: 0, say: `Sum the 8 × 8 grid ${order === 'rows' ? 'along the rows' : 'down the columns'}. The cache has 4 lines of 8 words; it starts empty.` }]
    addresses.forEach((a, i) => {
      const hit = fns.cacheAccess(cache, a)
      seen[a] = hit ? 'hit' : 'miss'
      const block = Math.floor(a / 8)
      out.push({ i, tags: [...cache.tags], seen: { ...seen }, hits: cache.hits, misses: cache.misses, say: `Read (${Math.floor(a / 8)}, ${a % 8}) at address ${a}: block ${block}, line ${block % 4}. ${hit ? 'Hit.' : `Miss: block ${block} fetched.`}` })
    })
    return out
  }, [addresses, fns, order])
  const steps = useSteps(frames, order, 120)
  const f = steps.frame, time = f.hits + f.misses * 20
  return <div className="fcu-widget">
    <div className="fcu-toggle-row" role="group" aria-label="Order">{[['rows', 'Sum by rows'], ['cols', 'Sum by columns']].map(([k, t]) => <button key={k} type="button" aria-pressed={order === k} onClick={() => setOrder(k)}>{t}</button>)}</div>
    <div className="fcu-d-split">
      <div className="fcu-panel"><p className="fcu-input-label">the grid in memory (row r, column c at address 8r + c)</p>
        <div className="fcu-d-grid" role="img" aria-label={`${f.hits} hits, ${f.misses} misses so far`}>{Array.from({ length: 64 }, (_, a) => <span key={a} className={`${f.seen[a] ?? ''} ${addresses[f.i] === a ? 'now' : ''}`}>{a}</span>)}</div></div>
      <div className="fcu-panel"><table className="fcu-values"><caption>Cache lines</caption><thead><tr><th>line</th><th>holds block</th><th>addresses</th></tr></thead>
        <tbody>{f.tags.map((t, line) => <tr key={line} className={f.i >= 0 && Math.floor(addresses[f.i] / 8) % 4 === line ? 'fcu-row-now' : ''}><td>{line}</td><td>{t ?? '—'}</td><td>{t === null ? '' : `${t * 8}–${t * 8 + 7}`}</td></tr>)}</tbody></table>
        <p className="fcu-input-label">hits {f.hits} · misses {f.misses}</p>
        <p>Wait: {f.hits} × 1 + {f.misses} × 20 = <strong>{time}</strong> ticks</p></div>
    </div>
    <StepPanel steps={steps} label="Next read" />
  </div>
}

// ── 6.7 Virtual memory ──

const TABLES = { A: { 0: { frame: 2, write: true }, 1: { frame: 6, write: false } }, B: { 0: { frame: 5, write: true }, 2: { frame: 1, write: true } } }

export function VirtualWidget({ fns }) {
  const [who, setWho] = useState('A')
  const [address, setAddress] = useState(21)
  const [writing, setWriting] = useState(false)
  const [tables, setTables] = useState(TABLES)
  const [free, setFree] = useState([0, 3, 4, 7])
  const table = tables[who]
  const result = fns.translateAddress(table, address, 16, writing)
  const page = Math.floor(address / 16), offset = address % 16
  const bits = address.toString(2).padStart(6, '0')
  const frames = useMemo(() => {
    const out = [{ at: 'split', say: `${address} in binary is ${bits}. The top 2 bits are the page (${page}), the low 4 the offset (${offset}): 16 words to a page.` }]
    const entry = table[page]
    out.push({ at: 'look', say: entry ? `Program ${who}'s table: page ${page} → frame ${entry.frame}${entry.write ? '' : ', read-only'}.` : `Program ${who}'s table has no entry for page ${page}.` })
    if (result.fault) out.push({ at: 'fault', say: result.fault === 'page' ? 'Page fault: the kernel must bring the page in. Press the handler button.' : 'Protection fault: a write to a read-only page. The kernel stops the program.' })
    else out.push({ at: 'phys', say: `Physical = ${entry.frame} × 16 + ${offset} = ${result.physical}.` })
    return out
  }, [address, bits, page, offset, table, who, result])
  const steps = useSteps(frames, `${who}${address}${writing}${JSON.stringify(table)}`, 900)
  const owner = frame => Object.entries(tables).flatMap(([w, t]) => Object.entries(t).filter(([, e]) => e.frame === frame).map(([p]) => `${w} page ${p}`))[0]
  const handle = () => { const t = { ...table }, f = [...free]; if (fns.handleFault ? fns.handleFault(t, page, f) : false) { setTables(ts => ({ ...ts, [who]: t })); setFree(f) } }
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <span role="group" aria-label="Program">{['A', 'B'].map(w => <button key={w} type="button" aria-pressed={who === w} onClick={() => setWho(w)}>Program {w}</button>)}</span>
      <label className="fcu-input-label">address <input type="number" min={0} max={63} value={address} onChange={e => setAddress(Math.max(0, Math.min(63, Number(e.target.value) || 0)))} style={{ width: 70 }} /></label>
      <button type="button" aria-pressed={writing} onClick={() => setWriting(w => !w)}>{writing ? 'Write' : 'Read'}</button>
      <button type="button" onClick={() => { setTables(TABLES); setFree([0, 3, 4, 7]) }}>Reset tables</button>
    </div>
    <div className="fcu-d-split">
      <div className="fcu-panel">
        <p className="fcu-d-addr" aria-label={`Page bits ${bits.slice(0, 2)}, offset bits ${bits.slice(2)}`}><span className="page">{bits.slice(0, 2)}</span><span className="off">{bits.slice(2)}</span></p>
        <p className="fcu-muted">page {page} · offset {offset}</p>
        <table className="fcu-values"><caption>Program {who}'s page table</caption><thead><tr><th>page</th><th>frame</th><th>write?</th></tr></thead>
          <tbody>{[0, 1, 2, 3].map(p => <tr key={p} className={p === page && steps.i >= 1 ? 'fcu-row-now' : ''}><td>{p}</td><td>{table[p]?.frame ?? '—'}</td><td>{table[p] ? (table[p].write ? 'yes' : 'no') : ''}</td></tr>)}</tbody></table>
        <p className={result.fault ? 'fcu-no-text' : 'fcu-ok-text'} role="status">{steps.i >= steps.last ? (result.fault ? `${result.fault} fault` : `physical address ${result.physical}`) : '…'}</p>
        {result.fault === 'page' && steps.i >= steps.last && <button type="button" className="fcu-primary" onClick={handle} disabled={!free.length}>Run handleFault (free frames: {free.join(', ') || 'none'})</button>}
      </div>
      <div className="fcu-panel"><p className="fcu-input-label">real memory: 8 frames of 16 words</p>
        <div className="fcu-d-frames">{Array.from({ length: 8 }, (_, fr) => <div key={fr} className={`${owner(fr)?.[0] === 'A' ? 'a' : owner(fr)?.[0] === 'B' ? 'b' : ''} ${!result.fault && steps.i >= steps.last && table[page]?.frame === fr ? 'now' : ''}`}><b>frame {fr}</b> {fr * 16}–{fr * 16 + 15} <span>{owner(fr) ?? 'free'}</span></div>)}</div></div>
    </div>
    <StepPanel steps={steps} label="Next" />
  </div>
}

// ── 8.7 Hamming ──

const REGION = { 1: [70, 92], 2: [190, 92], 4: [130, 196], 3: [130, 78], 5: [96, 150], 6: [164, 150], 7: [130, 128] }

export function HammingWidget({ fns }) {
  const [data, setData] = useState([1, 0, 1, 1])
  const [flips, setFlips] = useState([])
  const sent = fns.hammingEncode(data)
  const got = sent.map((b, i) => flips.includes(i + 1) ? 1 - b : b)
  const s = fns.syndrome(got)
  const decoded = fns.hammingDecode ? fns.hammingDecode(got) : null
  const groups = { 1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7] }
  const fails = Object.fromEntries(Object.entries(groups).map(([g, ps]) => [g, ps.reduce((x, p) => x ^ got[p - 1], 0) === 1]))
  const toggle = k => setFlips(f => f.includes(k) ? f.filter(x => x !== k) : [...f, k])
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><span className="fcu-input-label">data</span>{data.map((b, i) => <Bit key={i} label={`d${i + 1}`} value={b} onClick={() => { setData(d => d.map((x, j) => j === i ? 1 - x : x)); setFlips([]) }} />)}
      <button type="button" onClick={() => setFlips([])}>Undamage</button></div>
    <div className="fcu-d-split">
      <div className="fcu-panel"><p className="fcu-input-label">on the wire: click a bit to flip it</p>
        <div className="fcu-d-word">{got.map((b, i) => <button key={i} type="button" className={`${[1, 2, 4].includes(i + 1) ? 'check' : 'data'} ${flips.includes(i + 1) ? 'flipped' : ''}`} aria-label={`position ${i + 1}, ${[1, 2, 4].includes(i + 1) ? 'check' : 'data'} bit, ${b}${flips.includes(i + 1) ? ', flipped' : ''}`} onClick={() => toggle(i + 1)}><small>{i + 1}</small>{b}</button>)}</div>
        <p className="fcu-muted">Positions 1, 2, 4 are checks; 3, 5, 6, 7 carry d1 to d4.</p>
        <p role="status" className={flips.length > 1 ? 'fcu-no-text' : 'fcu-ok-text'}>syndrome = {Object.entries(fails).filter(([, f]) => f).map(([g]) => g).join(' + ') || '0'} = <strong>{s}</strong>. {s ? `Bit ${s} is flipped back.` : 'No damage.'} {decoded && `Decoded: ${decoded.join('')} ${decoded.join() === data.join() ? '✓ the data sent' : '✗ not what was sent: two flips fool it'}.`}</p>
      </div>
      <div className="fcu-panel"><svg viewBox="0 0 260 260" className="fcu-schematic" role="img" aria-label={`Parity groups: ${Object.entries(fails).map(([g, f]) => `group ${g} ${f ? 'fails' : 'passes'}`).join(', ')}`}>
        <circle cx="100" cy="100" r="70" className={fails[1] ? 'fcu-d-group fail' : 'fcu-d-group'} /><text x="30" y="30" className="fcu-sym-small">group 1</text>
        <circle cx="160" cy="100" r="70" className={fails[2] ? 'fcu-d-group fail' : 'fcu-d-group'} /><text x="196" y="30" className="fcu-sym-small">group 2</text>
        <circle cx="130" cy="155" r="70" className={fails[4] ? 'fcu-d-group fail' : 'fcu-d-group'} /><text x="112" y="250" className="fcu-sym-small">group 4</text>
        {Object.entries(REGION).map(([k, [x, y]]) => <g key={k} className={Number(k) === s ? 'fcu-d-culprit' : ''}><text x={x} y={y} textAnchor="middle" className="fcu-d-pos">{got[k - 1]}</text><text x={x} y={y + 13} textAnchor="middle" className="fcu-sym-small">#{k}</text></g>)}
      </svg></div>
    </div>
  </div>
}

// ── 10.7 Floating point ──

export function FloatWidget({ fns }) {
  const [bits, setBits] = useState(4)
  const [text, setText] = useState('0.1')
  const x = Number(text) || 0
  const r = fns.roundTo(x, bits), gap = x ? fns.floatGap(x, bits) : 0
  const parts = x ? fns.floatParts(x, bits) : null
  const lo = x ? 2 ** Math.floor(Math.log2(Math.abs(x))) : 0, hi = lo * 2
  const ticks = x ? Array.from({ length: 2 ** (bits - 1) + 1 }, (_, i) => lo + i * (hi - lo) / 2 ** (bits - 1)) : []
  const px = v => 20 + (v - lo) / (hi - lo || 1) * 360
  const sum = fns.roundTo(fns.roundTo(0.1, bits) + fns.roundTo(0.2, bits), bits), three = fns.roundTo(0.3, bits)
  return <div className="fcu-widget">
    <div className="fcu-sliders">
      <label className="fcu-slider">significant binary digits: {bits}<input type="range" min={2} max={10} value={bits} onChange={e => setBits(Number(e.target.value))} /></label>
      <label className="fcu-input-label">value <input className="fcu-mono-in" value={text} onChange={e => setText(e.target.value)} style={{ width: 100 }} /></label>
    </div>
    <div className="fcu-examples" role="group" aria-label="Values">{['0.1', '0.3', '1', '6.5', '100', '1000'].map(v => <button key={v} type="button" className={text === v ? 'fcu-on' : ''} onClick={() => setText(v)}>{v}</button>)}</div>
    {x !== 0 && <div className="fcu-panel">
      <svg viewBox="0 0 400 80" className="fcu-schematic" role="img" aria-label={`Every number with ${bits} digits from ${lo} to ${hi}; ${x} rounds to ${r}`}>
        <line x1="20" y1="40" x2="380" y2="40" className="fcu-wire" />
        {ticks.map((t, i) => <g key={i}><line x1={px(t)} y1="30" x2={px(t)} y2="50" className={t === r ? 'fcu-d-tick now' : 'fcu-d-tick'} />{(i === 0 || i === ticks.length - 1 || t === r || ticks.length <= 5) && <text x={px(t)} y="68" textAnchor="middle" className="fcu-sym-small">{+t.toPrecision(4)}</text>}</g>)}
        <circle cx={px(Math.abs(x))} cy="40" r="5" className="fcu-d-want" /><text x={px(Math.abs(x))} y="20" textAnchor="middle" className="fcu-sym-small">{x}</text>
      </svg>
      <p>{x} is stored as <strong>{r}</strong>{r === x ? ' exactly' : `, off by ${+Math.abs(r - x).toPrecision(3)}`}. In binary: {parts.sign < 0 ? '−' : ''}{parts.digits} × 2^{parts.exp}. The gap to the next number: <strong>{gap}</strong>.</p>
    </div>}
    <p className="fcu-panel">With {bits} digits: 0.1 + 0.2 gives {sum}; 0.3 is stored as {three}. {sum === three ? 'They agree at this precision.' : 'They differ: each rounding left its own error.'}</p>
  </div>
}

// ── 10.8 Pixels ──

const FUNCS = { 'x²': [x => x * x, -2, 2, 0, 4], 'sin x': [Math.sin, 0, 6.283, -1, 1], 'x³ − x': [x => x ** 3 - x, -1.5, 1.5, -1.5, 1.5], '|x|': [Math.abs, -3, 3, 0, 3] }

function PixelGrid({ screen, lit = [], now }) {
  return <div className="fcu-d-pixels" style={{ gridTemplateColumns: `repeat(${screen.w}, 1fr)` }} role="img" aria-label={`Screen ${screen.w} by ${screen.h}, ${screen.pixels.filter(Boolean).length} pixels lit`}>
    {screen.pixels.map((p, i) => <span key={i} className={`${p || lit.includes(i) ? 'on' : ''} ${now === i ? 'now' : ''}`} />)}
  </div>
}

function LineMode({ fns }) {
  const [ends, setEnds] = useState([1, 1, 14, 6])
  const [x0, y0, x1, y1] = ends
  const W = 16, H = 10
  const frames = useMemo(() => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), lit = []
    const out = [{ lit: [], say: `From (${x0}, ${y0}) to (${x1}, ${y1}): ${n} steps along ${Math.abs(x1 - x0) >= Math.abs(y1 - y0) ? 'x' : 'y'}.` }]
    for (let i = 0; i <= n; i++) {
      const t = n ? i / n : 0, ex = x0 + (x1 - x0) * t, ey = y0 + (y1 - y0) * t, x = Math.round(ex), y = Math.round(ey)
      lit.push(y * W + x)
      out.push({ lit: [...lit], now: y * W + x, say: `Step ${i}: (${+ex.toFixed(2)}, ${+ey.toFixed(2)}) rounds to (${x}, ${y}), position ${y} × ${W} + ${x} = ${y * W + x}.` })
    }
    return out
  }, [x0, y0, x1, y1])
  const steps = useSteps(frames, ends.join(), 250)
  const screen = useMemo(() => { const s = fns.makeScreen(W, H); if (steps.i >= steps.last) fns.drawLine(s, x0, y0, x1, y1); return s }, [fns, x0, y0, x1, y1, steps.i, steps.last])
  const set = (k, v, max) => setEnds(e => e.map((x, j) => j === k ? Math.max(0, Math.min(max, v)) : x))
  return <div>
    <div className="fcu-toggle-row">{['x0', 'y0', 'x1', 'y1'].map((name, k) => <label key={name} className="fcu-input-label">{name} <input type="number" value={ends[k]} min={0} max={k % 2 ? H - 1 : W - 1} onChange={e => set(k, Number(e.target.value) || 0, k % 2 ? H - 1 : W - 1)} style={{ width: 56 }} /></label>)}</div>
    <div className="fcu-panel"><PixelGrid screen={screen} lit={steps.frame.lit} now={steps.frame.now} />
      <p className="fcu-muted">{steps.i >= steps.last ? 'The last frame is drawn by your drawLine.' : 'Stepping; the finished line comes from your drawLine.'}</p></div>
    <StepPanel steps={steps} label="Next pixel" />
  </div>
}

function GraphMode({ fns }) {
  const [name, setName] = useState('x²')
  const [col, setCol] = useState(10)
  const [f, xMin, xMax, yMin, yMax] = FUNCS[name]
  const W = 32, H = 16
  const screen = useMemo(() => { if (!fns.plotGraph) return null; const s = fns.makeScreen(W, H); fns.plotGraph(s, f, xMin, xMax, yMin, yMax); return s }, [fns, f, xMin, xMax, yMin, yMax])
  const x = xMin + col * (xMax - xMin) / (W - 1), y = f(x), row = Math.round((yMax - y) * (H - 1) / (yMax - yMin))
  return <div>
    <div className="fcu-examples" role="group" aria-label="Function">{Object.keys(FUNCS).map(k => <button key={k} type="button" className={name === k ? 'fcu-on' : ''} onClick={() => setName(k)}>y = {k}</button>)}</div>
    {screen ? <div className="fcu-panel"><PixelGrid screen={screen} now={row >= 0 && row < H ? row * W + col : -1} />
      <label className="fcu-slider">column {col}<input type="range" min={0} max={W - 1} value={col} onChange={e => setCol(Number(e.target.value))} /></label>
      <p>Column {col} stands for x = {xMin} + {col} × {+((xMax - xMin) / (W - 1)).toFixed(3)} = {+x.toFixed(3)}. y = {+y.toFixed(3)}, which is row ({yMax} − {+y.toFixed(3)}) × {H - 1} / {yMax - yMin} ≈ <strong>{row}</strong>.</p></div>
      : <p className="fcu-muted">Write plotGraph (this lesson's turn) and the graph is drawn here by your code.</p>}
  </div>
}

export function PixelsWidget({ fns }) {
  const [mode, setMode] = useState('line')
  return <div className="fcu-widget">
    <Tabs label="Pixels widget" value={mode} onChange={setMode} options={[['line', 'A line, pixel by pixel'], ['graph', 'A graph of a function']]} />
    {mode === 'line' ? <LineMode fns={fns} /> : <GraphMode fns={fns} />}
  </div>
}
