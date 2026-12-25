// Stage 13, products. The widgets run the learner's to-do app (todoReducer, applyAll, renderTodo,
// changedCells, makeHistory, record, undo, redo, saveTodo, loadTodo, randomEvents, invariantsOk,
// stillFails, buggyReducer, shrink, soak, screenOk, same) and replay every session event by event.
import { useMemo, useState } from 'react'
import { Examples, StepButtons, useSteps } from '../steps.jsx'

const EMPTY = { items: [], nextId: 1 }

function evText(ev) {
  if (ev.type === 'add') return `add "${ev.text}"`
  if (ev.type === 'clear') return 'clear'
  return `${ev.type} ${ev.id}`
}

/** The list as a person sees it, with buttons that send events. */
function TodoList({ state, send, hot }) {
  const [text, setText] = useState('')
  const add = () => { send({ type: 'add', text: text.trim() }); setText('') }
  return <div className="fcu-todo">
    <div className="fcu-todo-add">
      <input value={text} placeholder="new item" aria-label="New item" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add() }} />
      <button type="button" className="fcu-primary" onClick={add}>add</button>
      <button type="button" onClick={() => send({ type: 'clear' })}>clear done</button>
    </div>
    <ul className="fcu-todo-items">
      {state.items.map((it, i) => <li key={i} className={`${it.done ? 'fcu-todo-done' : ''} ${hot === it.id ? 'fcu-todo-hot' : ''}`}>
        <label><input type="checkbox" checked={it.done} onChange={() => send({ type: 'toggle', id: it.id })} /> <small>#{it.id}</small> {it.text}</label>
        <button type="button" aria-label={`remove ${it.text}`} onClick={() => send({ type: 'remove', id: it.id })}>✕</button>
      </li>)}
      {!state.items.length && <li className="fcu-muted">nothing yet: add an item</li>}
    </ul>
  </div>
}

/** A state as a small table of data. */
function StateView({ state, caption }) {
  return <table className="fcu-values fcu-state-table"><caption>{caption}</caption>
    <thead><tr><th>id</th><th className="fcu-left">text</th><th>done</th></tr></thead>
    <tbody>{state.items.map((it, i) => <tr key={i}><td>{it.id}</td><td className="fcu-left">{it.text}</td><td>{String(it.done)}</td></tr>)}
      <tr><th colSpan={2} className="fcu-left">nextId</th><td>{state.nextId}</td></tr></tbody>
  </table>
}

/** 13.1: the app, its event log, and a replay of the log through the learner's reducer. */
export function ReducerWidget({ fns }) {
  const [log, setLog] = useState([{ type: 'add', text: 'milk' }, { type: 'add', text: 'bread' }, { type: 'toggle', id: 1 }])
  const live = fns.applyAll(fns.todoReducer, EMPTY, log)
  const frames = useMemo(() => {
    const fr = [{ s: EMPTY, prev: null, say: `Replay from the empty state: ${log.length} event${log.length === 1 ? '' : 's'} in the log.` }]
    let s = EMPTY
    log.forEach((ev, i) => {
      const next = fns.todoReducer(s, ev)
      fr.push({ s: next, prev: s, i, say: `Event ${i + 1}, ${evText(ev)}: ${next === s ? 'your reducer returned the same state (nothing to do).' : `a new state. The old one still has ${s.items.length} item${s.items.length === 1 ? '' : 's'}: untouched.`}` })
      s = next
    })
    return fr
  }, [fns, log])
  const steps = useSteps(frames, JSON.stringify(log), 900)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-panel fcu-products">
      <div><p className="fcu-input-label">the app</p><TodoList state={live} send={ev => setLog(l => [...l, ev])} /></div>
      <div><p className="fcu-input-label">event log</p>
        <ol className="fcu-event-log">{log.map((ev, i) => <li key={i} className={fr.i === i ? 'fcu-ev-now' : i < (fr.i ?? -1) ? 'fcu-ev-done' : ''} title={JSON.stringify(ev)}><code>{evText(ev)}</code></li>)}</ol>
        <button type="button" onClick={() => setLog([])}>Empty the log</button></div>
      <StateView state={fr.s} caption={fr.prev ? `state after event ${fr.i + 1}` : 'the starting state'} />
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next event" /></div>
  </div>
}

/** A screen as a grid of cells, with the changed ones lit. */
function Screen({ lines, lit, caption }) {
  const on = new Set(lit.map(([r, c]) => `${r},${c}`))
  return <figure className="fcu-screen-wrap"><figcaption className="fcu-input-label">{caption}</figcaption>
    <div className="fcu-screen" role="img" aria-label={`${caption}: ${lines.map(l => l.trim()).filter(Boolean).join(' / ')}`}>
      {lines.map((l, r) => <div key={r} className="fcu-screen-row">{[...l].map((ch, c) => <span key={c} className={on.has(`${r},${c}`) ? 'fcu-cell-lit' : ''}>{ch === ' ' ? '\u00a0' : ch}</span>)}</div>)}
    </div></figure>
}

/** 13.2: the screen before and after an event, and the learner's diff. */
export function ScreenWidget({ fns }) {
  const [state, setState] = useState(() => fns.applyAll(fns.todoReducer, EMPTY, [{ type: 'add', text: 'milk' }, { type: 'add', text: 'bread' }, { type: 'add', text: 'call mum' }]))
  const [prev, setPrev] = useState(null)
  const before = fns.renderTodo(prev ?? state), after = fns.renderTodo(state)
  const cells = fns.changedCells(before, after)
  const send = ev => { setPrev(state); setState(s => fns.todoReducer(s, ev)) }
  const total = after.length * (after[0]?.length ?? 0)
  const frames = [{ n: 0, say: prev ? `Your changedCells found ${cells.length} cell${cells.length === 1 ? '' : 's'} to redraw, out of ${total}.` : 'Send an event from the list; the old screen and the new one will be compared.' },
    ...cells.map(([r, c, ch], i) => ({ n: i + 1, say: `Redraw row ${r}, column ${c}: "${before[r][c]}" becomes "${ch}".` }))]
  const steps = useSteps(frames, JSON.stringify(cells) + JSON.stringify(state), 500)
  const lit = cells.slice(0, steps.frame.n || cells.length)
  return <div className="fcu-widget">
    <div className="fcu-panel fcu-products">
      <TodoList state={state} send={send} />
      <Screen lines={before} lit={[]} caption="old screen" />
      <Screen lines={after} lit={lit} caption="new screen" />
    </div>
    <p className="fcu-muted">Redrawn: <b>{cells.length}</b> of {total} cells. Try ticking an item, then removing the first one.</p>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next cell" /></div>
  </div>
}

const short = s => s.items.map(it => `${it.done ? '✓' : ''}${it.text}`).join(', ') || 'empty'

/** 13.3: the history as a timeline, with do, undo and redo. */
export function UndoWidget({ fns }) {
  const [h, setH] = useState(() => [{ type: 'add', text: 'milk' }, { type: 'add', text: 'bread' }].reduce((acc, ev) => fns.record(acc, fns.todoReducer, ev), fns.makeHistory(EMPTY)))
  const [last, setLast] = useState('Two adds recorded: the empty list and "milk" are in the past. Undo, then add something new.')
  const send = ev => { const dropped = h.future.length; setH(fns.record(h, fns.todoReducer, ev)); setLast(`Recorded ${evText(ev)}.${dropped ? ` The future (${dropped} state${dropped > 1 ? 's' : ''}) was dropped: those redos no longer make sense.` : ''}`) }
  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <button type="button" onClick={() => { setH(fns.undo(h)); setLast(h.past.length ? 'Undo: the present moved to the front of the future.' : 'Nothing to undo: your undo returned the same history.') }} disabled={!h.past.length}>↶ Undo</button>
      <button type="button" onClick={() => { setH(fns.redo(h)); setLast(h.future.length ? 'Redo: the first future state is the present again.' : 'Nothing to redo.') }} disabled={!h.future.length}>Redo ↷</button>
      <button type="button" onClick={() => { setH(fns.makeHistory(EMPTY)); setLast('Started again.') }}>Start again</button>
    </div>
    <div className="fcu-panel fcu-products">
      <TodoList state={h.present} send={send} />
      <div className="fcu-timeline" aria-label="History timeline">
        {h.past.map((s, i) => <span key={`p${i}`} className="fcu-tl fcu-tl-past" title={`past ${i + 1}`}><small>past</small>{short(s)}</span>)}
        <span className="fcu-tl fcu-tl-now"><small>present</small>{short(h.present)}</span>
        {h.future.map((s, i) => <span key={`f${i}`} className="fcu-tl fcu-tl-future"><small>future</small>{short(s)}</span>)}
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{last} Past {h.past.length}, future {h.future.length}.</p></div>
  </div>
}

/** 13.4: saved text, loaded back, and an old-format file migrated. */
export function SaveWidget({ fns }) {
  const [state, setState] = useState(() => fns.applyAll(fns.todoReducer, EMPTY, [{ type: 'add', text: 'milk' }, { type: 'add', text: 'bread' }, { type: 'remove', id: 1 }, { type: 'toggle', id: 2 }]))
  const [old, setOld] = useState('x|milk\n |bread\n |pay rent')
  const saved = fns.saveTodo(state)
  const back = fns.loadTodo(saved)
  const ok = JSON.stringify(back) === JSON.stringify(state)
  let migrated = null, error = null
  try { migrated = fns.loadTodo(old) } catch (e) { error = String(e.message || e) }
  return <div className="fcu-widget">
    <div className="fcu-panel fcu-products">
      <div><p className="fcu-input-label">the app</p><TodoList state={state} send={ev => setState(s => fns.todoReducer(s, ev))} /></div>
      <div><p className="fcu-input-label">saveTodo writes (version 2)</p><pre className="fcu-saved">{saved}</pre>
        <p className={ok ? 'fcu-feedback fcu-pass' : 'fcu-feedback fcu-fail'}>{ok ? '✓ loadTodo(saveTodo(state)) is exactly the state' : '✗ the round trip lost something'}</p></div>
      <div><label className="fcu-input-label" htmlFor="fcu-old-save">an old version 1 file</label>
        <textarea id="fcu-old-save" className="fcu-old-save" rows={4} value={old} onChange={e => setOld(e.target.value)} />
        {error ? <p className="fcu-feedback fcu-fail">loadTodo threw: {error}</p> : <StateView state={migrated} caption="your loadTodo migrates it to" />}</div>
    </div>
  </div>
}

/** 13.5: a random session against the buggy reducer, its failure, and the shrink stepped. */
export function ShrinkWidget({ fns }) {
  const [seed, setSeed] = useState(2)
  const events = useMemo(() => fns.randomEvents(seed, 30), [fns, seed])
  const frames = useMemo(() => {
    let s = EMPTY, failAt = -1
    for (let i = 0; i < events.length; i++) { s = fns.buggyReducer(s, events[i]); if (!fns.invariantsOk(s)) { failAt = i; break } }
    const fr = [{ list: events, say: `Seed ${seed}: 30 random events against buggyReducer.` }]
    if (failAt < 0) { fr.push({ list: events, say: 'No invariant broke in this session. Try another seed.' }); return fr }
    fr.push({ list: events, bad: failAt, say: `After event ${failAt + 1} (${evText(events[failAt])}) two items share an id: the invariant breaks.` })
    const tried = []
    const result = fns.shrink(events, l => { const f = fns.stillFails(fns.buggyReducer, l); tried.push([l, f]); return f })
    tried.forEach(([l, f]) => { if (f) fr.push({ list: l, say: `Removed one event; still fails. Keep the ${l.length}-event list.` }) })
    fr.push({ list: result, say: `No single removal still fails: shrunk from 30 events to ${result.length} after ${tried.length} tries. ${result.map(evText).join(', ')}.` })
    return fr
  }, [fns, events, seed])
  const steps = useSteps(frames, String(seed), 350)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><label className="fcu-input-label">seed <input type="number" min={1} value={seed} onChange={e => setSeed(Math.max(1, Number(e.target.value) || 1))} style={{ width: 70 }} /></label>
      <button type="button" onClick={() => setSeed(s => s + 1)}>next seed</button></div>
    <div className="fcu-panel">
      <ol className="fcu-event-log fcu-event-wrap">{fr.list.map((ev, i) => <li key={i} className={fr.bad === i ? 'fcu-ev-bad' : ''}><code>{evText(ev)}</code></li>)}</ol>
      <p className="fcu-muted">{fr.list.length} event{fr.list.length === 1 ? '' : 's'}{fr.bad !== undefined ? ' · red: where the invariant first broke' : ''}</p>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const KINDS = [{ label: 'your todoReducer', input: 'todoReducer' }, { label: 'buggyReducer', input: 'buggyReducer' }]

/** 13.6: 200 sessions through the learner's soak; a failed one replayed. */
export function SoakWidget({ fns }) {
  const [kind, setKind] = useState(0)
  const reducer = fns[KINDS[kind].input]
  const seeds = useMemo(() => Array.from({ length: 200 }, (_, i) => i + 1), [])
  const failed = useMemo(() => new Set(fns.soak(reducer, seeds, 30)), [fns, reducer, seeds])
  const [seed, setSeed] = useState(1)
  const frames = useMemo(() => {
    let h = fns.makeHistory(EMPTY)
    const fr = [{ s: EMPTY, say: `Seed ${seed}: ${failed.has(seed) ? 'your soak marked it failed' : 'your soak passed it'}. Replay its events.` }]
    for (const ev of fns.randomEvents(seed, 30)) {
      const before = JSON.stringify(h.present)
      h = fns.record(h, reducer, ev)
      const s = h.present
      const checks = [['invariants', fns.invariantsOk(s)], ['screen', fns.screenOk(s)], ['undo', JSON.stringify(fns.undo(h).present) === before], ['redo', fns.same(fns.redo(fns.undo(h)).present, s)], ['save/load', fns.same(fns.loadTodo(fns.saveTodo(s)), s)]]
      const bad = checks.filter(c => !c[1]).map(c => c[0])
      fr.push({ s, checks, say: `${evText(ev)}: ${bad.length ? `FAILED ${bad.join(', ')}. The session stops here.` : 'all five checks pass.'}` })
      if (bad.length) break
    }
    return fr
  }, [fns, reducer, seed, failed])
  const steps = useSteps(frames, `${kind}-${seed}`, 250)
  const fr = steps.frame
  return <div className="fcu-widget">
    <div className="fcu-toggle-row"><Examples examples={KINDS} value={kind} onChange={setKind} label="Reducer" /></div>
    <div className="fcu-panel">
      <div className="fcu-seed-grid" role="group" aria-label="200 sessions: pick one to replay">{seeds.map(s => <button key={s} type="button" className={`fcu-seed ${failed.has(s) ? 'fcu-seed-dead' : 'fcu-seed-ok'} ${s === seed ? 'fcu-order-now' : ''}`} onClick={() => setSeed(s)} aria-label={`seed ${s}: ${failed.has(s) ? 'failed' : 'passed'}`} title={`seed ${s}`} />)}</div>
      <p className="fcu-muted">From your soak: <b className="fcu-key-ok">{200 - failed.size} passed</b> · <b className="fcu-key-dead">{failed.size} failed</b>. Click a square to replay that session.</p>
      <div className="fcu-products">
        <StateView state={fr.s} caption="state now" />
        {fr.checks && <table className="fcu-values"><caption>checks after this event</caption><tbody>{fr.checks.map(([n, ok]) => <tr key={n}><th className="fcu-left">{n}</th><td className={ok ? '' : 'fcu-err-cell'}>{ok ? '✓' : '✗'}</td></tr>)}</tbody></table>}
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{fr.say}</p><StepButtons steps={steps} label="Next event" /></div>
  </div>
}
