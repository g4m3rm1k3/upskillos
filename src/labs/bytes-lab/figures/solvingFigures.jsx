// The figures of the part on solving problems: a big job in small pieces, a program followed line by line,
// a counter and a bracket checker, halving, waiting calls, and two sorts side by side.
import { useMemo, useState } from 'react'
import { utf8 } from '../bits.js'
import { bracketSteps, countSteps, dumpLines, folderSteps, halving, isBalanced, merging, mostSteps, PROGRAMS, selection, shuffled } from '../solving.js'
import { Chips, NumberBox } from './bitFigures.jsx'

/** Back, forward, and where you are. */
export function Stepper({ at, count, onChange, label = 'Step' }) {
  return <div className="bb-row"><button type="button" onClick={() => onChange(at - 1)} disabled={at <= 0}>◀ Back</button><button type="button" className="bb-add" onClick={() => onChange(at + 1)} disabled={at >= count - 1}>Next ▶</button><strong>{label} {Math.min(at + 1, count)} of {count}</strong></div>
}

const PIECES = {
  at: ['line(at, piece)', 'At which byte does this line begin? It is the one piece that needs to know where it is.'],
  hex: ['hex_part(piece)', 'Each byte as two hex digits. It gets a few bytes and gives a text, and knows nothing about lines.'],
  text: ['text_part(piece)', 'Each byte as a character, or a dot where there is none to show. You can check it alone, with three bytes.'],
  row: ['dump(data)', 'It cuts the data into pieces and asks line() for each. The last piece may be shorter.'],
}
export function BreakUp({ text: first = 'Hi é\nA file is bytes.' }) {
  const [text, setText] = useState(first)
  const [part, setPart] = useState('hex')
  const lines = dumpLines(utf8(text), 8)
  const cell = (key, value) => <button type="button" aria-pressed={part === key} onClick={() => setPart(key)}><code>{value}</code></button>
  return <>
    <div className="bb-row"><label className="bb-field"><span>Text</span><input className="wide" value={text.replaceAll('\n', '↵')} maxLength={48} onChange={e => setText(e.target.value.replaceAll('↵', '\n'))} /></label></div>
    <Chips label="The jobs" options={[{ value: 'row', text: 'cut into pieces' }, { value: 'at', text: 'the place' }, { value: 'hex', text: 'the hex digits' }, { value: 'text', text: 'the characters' }]} value={part} onChange={setPart} />
    <div className={`bb-jobs ${part}`}>{lines.map(l => <div key={l.at}>{cell('at', String(l.at).padStart(4, '0'))}{cell('hex', l.hex.padEnd(23))}{cell('text', l.text)}</div>)}{!lines.length && <p>No bytes, so no lines.</p>}</div>
    <p className="bb-say" role="status"><code>{PIECES[part][0]}</code> {PIECES[part][1]}</p>
  </>
}

const shown = value => typeof value === 'string' ? `"${value}"` : String(value)
export function Follow({ program: first = 'copy and change' }) {
  const [name, setName] = useState(first)
  const [at, setAt] = useState(0)
  const steps = useMemo(() => PROGRAMS[name].run(), [name]), step = steps[at], next = steps[at + 1]
  const changed = next && Object.keys(next.state).find(k => next.state[k] !== step.state[k])
  const [guess, setGuess] = useState('')
  const [said, setSaid] = useState('')
  const go = to => { setAt(to); setGuess(''); setSaid('') }
  const answer = next && changed ? String(next.state[changed]) : ''
  return <>
    <Chips label="Program" options={Object.keys(PROGRAMS)} value={name} onChange={n => { setName(n); go(0) }} />
    <div className="bb-side"><ol className="bb-code">{PROGRAMS[name].code.map((line, i) => <li key={i} className={i === step.line ? 'at' : ''}><code>{line}</code></li>)}</ol>
      <div><p className="bb-quiet">After the marked line, the program remembers:</p><div className="bb-vars">{Object.entries(step.state).map(([k, v]) => <span key={k}><small>{k}</small>{shown(v)}</span>)}{!Object.keys(step.state).length && <em>only the list so far</em>}</div></div></div>
    <Stepper at={at} count={steps.length} onChange={go} />
    {next && changed && <form onSubmit={e => { e.preventDefault(); setSaid(guess.trim().replaceAll('"', '') === answer ? 'yes' : 'no') }}><label className="bb-field"><span>Before you go on: what will <code>{changed}</code> be after the next step?</span><input value={guess} onChange={e => { setGuess(e.target.value); setSaid('') }} /></label><button type="submit" disabled={!guess.trim()}>Check</button><span role="status">{said === 'yes' ? '✓ Right. Go on.' : said === 'no' ? 'Not that. Read the next line again, with the values above.' : ''}</span></form>}
  </>
}

export function Holder({ mode: first = 'count letters' }) {
  const [mode, setMode] = useState(first)
  const [texts, setTexts] = useState({ 'count letters': 'banana', 'match brackets': 'f(a[1], (b))' })
  const [at, setAt] = useState(0)
  const text = texts[mode], counting = mode === 'count letters'
  const steps = counting ? countSteps(text) : bracketSteps(text), i = Math.min(at, steps.length - 1), step = steps[i]
  return <>
    <Chips label="Job" options={Object.keys(texts)} value={mode} onChange={m => { setMode(m); setAt(0) }} />
    <div className="bb-row"><label className="bb-field"><span>Text</span><input className="wide" value={text} maxLength={20} onChange={e => { setTexts({ ...texts, [mode]: e.target.value }); setAt(0) }} /></label></div>
    {step && <>
      <p className="bb-tape" aria-hidden="true">{[...text].map((c, k) => <span key={k} className={k === i ? 'at' : k < i ? 'past' : ''}>{c}</span>)}</p>
      {counting ? <div className="bb-vars">{Object.entries(step.now).map(([k, v]) => <span key={k} className={k === step.item ? 'on' : ''}><small>"{k}"</small>{v}</span>)}</div>
        : <div className="bb-pile" aria-label={`The pile, from the bottom: ${step.now.join(' ') || 'empty'}`}>{step.now.map((c, k) => <span key={k}>{c}</span>)}{!step.now.length && <em>the pile is empty</em>}</div>}
      <p className="bb-say" role="status">{step.says}{!counting && i === steps.length - 1 ? isBalanced(text) ? ' The end, and the pile is empty: every bracket has its partner.' : step.wrong ? ' So the brackets don\'t match.' : ' The end, but something is still on the pile: it was never closed.' : ''}</p>
      <Stepper at={i} count={steps.length} onChange={setAt} />
    </>}
  </>
}

export function Halving({ size: first = 64 }) {
  const [size, setSize] = useState(first)
  const [target, setTarget] = useState(45)
  const [at, setAt] = useState(0)
  const goal = Math.min(target, size - 1), steps = halving(size, goal), i = Math.min(at, steps.length - 1), step = steps[i]
  const cells = Math.min(size, 64), scale = size / cells
  return <>
    <div className="bb-row"><Chips label="Numbers in the list" options={[16, 64, 1024, 1048576].map(v => ({ value: v, text: v.toLocaleString('en') }))} value={size} onChange={n => { setSize(n); setAt(0) }} /><NumberBox label="Look for" value={goal} high={size - 1} onChange={v => { setTarget(v); setAt(0) }} /></div>
    <div className="bb-line" aria-hidden="true">{Array.from({ length: cells }, (_, k) => { const from = k * scale, to = from + scale - 1; return <i key={k} className={`${to >= step.low && from <= step.high ? 'on' : ''} ${step.mid >= from && step.mid <= to ? 'at' : ''}`} /> })}</div>
    <p className="bb-say" role="status">Still possible: places {step.low.toLocaleString('en')} to {step.high.toLocaleString('en')}, that is {(step.high - step.low + 1).toLocaleString('en')}. Look in the middle, at {step.mid.toLocaleString('en')}. {step.found ? <strong>Found, after {i + 1} {i ? 'looks' : 'look'}.</strong> : step.mid < goal ? 'Too small, so everything to the left is out.' : 'Too big, so everything to the right is out.'}</p>
    <Stepper at={i} count={steps.length} onChange={setAt} label="Look" />
    <p className="bb-quiet">From the front, one by one, it would take {(goal + 1).toLocaleString('en')} {goal ? 'looks' : 'look'}. By halving it is never more than {mostSteps(size)} in a list of {size.toLocaleString('en')}.</p>
  </>
}

const FOLDERS = folderSteps()
export function Waiting() {
  const [at, setAt] = useState(0)
  const step = FOLDERS.steps[at]
  return <>
    <pre className="bb-tree">{'home\n├─ photos\n│  ├─ cat.png      300\n│  └─ trip\n│     ├─ sea.png   500\n│     └─ hill.png  200\n└─ notes.txt        10'}</pre>
    <p className="bb-quiet">Calls that have begun and aren't finished. The lowest one is working, and the ones above it wait.</p>
    <div className="bb-calls">{step.stack.map((f, i) => <div key={i} className={i === step.stack.length - 1 ? 'on' : ''}><code>size({f.name})</code><span>total so far: <strong>{f.total}</strong></span></div>)}</div>
    <p className="bb-say" role="status">{step.says}</p>
    <Stepper at={at} count={FOLDERS.steps.length} onChange={setAt} />
  </>
}

function Bars({ items, done, runs, label }) {
  const breaks = new Set(); let k = 0
  for (const r of runs ?? []) { breaks.add(k); k += r.length }
  return <div className="bb-bars" role="img" aria-label={label}>{items.map((v, i) => <i key={i} className={`${i < (done ?? 0) ? 'done' : ''} ${breaks.has(i) && i ? 'gap' : ''}`} style={{ height: `${v / items.length * 100}%` }} />)}</div>
}
export function SortRace({ size: first = 16 }) {
  const [size, setSize] = useState(first)
  const [at, setAt] = useState(0)
  const { items, one, two } = useMemo(() => { const items = shuffled(size); return { items, one: selection(items), two: merging(items) } }, [size])
  const a = at ? one.frames[Math.min(at, one.frames.length) - 1] : null, b = at ? two.frames[Math.min(at, two.frames.length) - 1] : null
  return <>
    <div className="bb-row"><Chips label="Numbers to sort" options={[8, 16, 32, 64]} value={size} onChange={n => { setSize(n); setAt(0) }} /></div>
    <div className="bb-race">
      <div><h4>Selection sort: find the smallest, again and again</h4><Bars items={a?.items ?? items} done={a?.done} label="The row while selection sort works" /><p><strong>{(a?.compared ?? 0).toLocaleString('en')}</strong> comparisons{at >= one.frames.length ? ', finished' : ''}</p><p className="bb-quiet">{a?.says ?? 'Nothing sorted yet.'}</p></div>
      <div><h4>Merge sort: join sorted pieces</h4><Bars items={b?.items ?? items} runs={b?.runs} label="The row while merge sort works" /><p><strong>{(b?.compared ?? 0).toLocaleString('en')}</strong> comparisons{at >= two.frames.length ? ', finished' : ''}</p><p className="bb-quiet">{b?.says ?? `${size} pieces of one number each. One number alone is sorted.`}</p></div>
    </div>
    <div className="bb-row"><button type="button" onClick={() => setAt(0)} disabled={!at}>◀ Start again</button><button type="button" className="bb-add" onClick={() => setAt(at + 1)} disabled={at >= size}>Next round ▶</button><button type="button" onClick={() => setAt(size)} disabled={at >= size}>To the end</button><strong>Round {at}</strong></div>
  </>
}
