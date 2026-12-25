// Break it, fix it: a fault planted in one part of the machine. See the symptom, probe the broken machine
// with calls you can work out by hand, name the broken part, then read its code and repair it. The fault
// goes into the learner's own machine when their code for the rest works; otherwise into the lab's.
import { useEffect, useMemo, useState } from 'react'
import { ProjectEditor } from '../grapher-lab/code.jsx'
import { ValueView } from '../grapher-lab/values.jsx'
import { runDirect } from '../grapher-lab/runner-core.js'
import { runInSandbox } from '../grapher-lab/sandbox.js'
import { STEPS } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'
import { FAULTS, findStatement, partsOf } from './faults.js'
import { builtIn } from './trace.js'

let labSource = null
const lab = () => (labSource ??= joinFiles(referenceFiles(STEPS.length - 1)).source)
const same = (r, want) => r && want && r.ok === want.ok && JSON.stringify(r.ok ? r.value : r.error) === JSON.stringify(want.ok ? want.value : want.error)
const Value = ({ r }) => !r ? <span className="fcu-muted">…</span> : r.ok ? <ValueView value={r.value} /> : <span className="fcu-error">stopped: {r.error}</span>

/** Choose the machine: the learner's, if it gives the lab's answers with the working part in place. */
async function chooseBase(files, fault, working) {
  const joined = joinFiles(files)
  if (joined.error) return { source: lab(), yours: false, why: joined.error }
  const want = runDirect(lab(), fault.checks)
  const r = await runInSandbox({ 'project.js': `${joined.source}\n${working}\n` }, fault.checks)
  if (!r.error && fault.checks.every((_, i) => same(r.results[i], want[i]))) return { source: joined.source, yours: true }
  const lesson = builtIn(fault.culprit.split('.')[0]) ?? builtIn('cpuStep2')
  return { source: lab(), yours: false, why: `your machine doesn't do everything this part needs yet${lesson ? ` (it is built by ${lesson.num})` : ''}` }
}

function Workspace({ fault, files, saved, save, solved, onSolved, dark }) {
  const { working, faulty } = useMemo(() => partsOf(fault), [fault])
  const [base, setBase] = useState(null)
  const [symptoms, setSymptoms] = useState(null)
  const [probes, setProbes] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [test, setTest] = useState(null)
  const expected = useMemo(() => runDirect(lab(), fault.symptoms), [fault])
  const picked = saved?.picked === fault.culprit
  const code = saved?.code ?? faulty
  const broken = base ? `${base.source}\n${faulty}\n` : null

  useEffect(() => {
    let live = true
    setBase(null); setSymptoms(null); setProbes([]); setMessage(''); setTest(null)
    chooseBase(files, fault, working).then(async b => {
      if (!live) return
      setBase(b)
      const r = await runInSandbox({ 'project.js': `${b.source}\n${faulty}\n` }, fault.symptoms)
      if (live) setSymptoms(r.error ? fault.symptoms.map(() => ({ ok: false, error: r.error })) : r.results)
    })
    return () => { live = false }
  }, [fault]) // eslint-disable-line react-hooks/exhaustive-deps -- the machine is chosen when the fault opens

  async function probe(call) {
    if (!call.trim() || !broken) return
    setBusy(true)
    const r = await runInSandbox({ 'project.js': broken }, [call])
    setProbes(list => [...list.slice(-12), { call, r: r.error ? { ok: false, error: r.error } : r.results[0] }])
    setBusy(false)
  }
  function pick(name) {
    if (name === fault.culprit) { save({ ...saved, picked: name }); setMessage(''); return }
    save({ ...saved, tries: (saved?.tries ?? 0) + 1 })
    setMessage(fault.nearly?.[name] ?? `Not ${name}. Probe it with inputs whose answer you can work out by hand: if it answers right, the fault is somewhere else.`)
  }
  async function repair() {
    try { new Function(code) } catch (e) { setTest({ error: `Your repair has a typo the browser can't read: ${e.message}. Look at the line you changed.` }); return }
    if (!findStatement(code, fault.culprit)) { setTest({ error: `Your repair has to define ${fault.culprit}: keep its first line.` }); return }
    setBusy(true)
    const calls = [...new Set([...fault.checks, ...fault.symptoms])], want = runDirect(lab(), calls)
    const r = await runInSandbox({ 'project.js': `${base.source}\n${code}\n` }, calls)
    const rows = calls.map((call, i) => ({ call, r: r.error ? { ok: false, error: r.error } : r.results[i], want: want[i] }))
    const ok = !r.error && rows.every(x => same(x.r, x.want))
    setTest({ error: r.error, rows })
    if (ok) onSolved()
    setBusy(false)
  }

  return <section className="fcu-card fcu-fault">
    <div className="fcu-eyebrow">{fault.layer} fault{solved ? ' · ✓ repaired' : ''}</div>
    <h2>{fault.title}</h2>
    <p>{fault.story}</p>
    {base && <p className={base.yours ? 'fcu-source fcu-yes' : 'fcu-source'}>{base.yours ? '● The fault is planted in your own machine.' : `○ Planted in the lab's machine: ${base.why}.`}</p>}

    <h3 className="fcu-eyebrow">1 · The symptom</h3>
    <table className="fcu-trace-words fcu-symptoms"><thead><tr><th>call</th><th>the broken machine gives</th><th>it should give</th></tr></thead>
      <tbody>{fault.symptoms.map((call, i) => <tr key={call} className={symptoms ? (same(symptoms[i], expected[i]) ? '' : 'fcu-row-bad') : ''}><td><code>{call.startsWith('(() =>') ? `Tally: ${JSON.parse(call.match(/compile\((".*?")\)/)[1])}` : call}</code></td><td><Value r={symptoms?.[i]} /></td><td><Value r={expected[i]} /></td></tr>)}</tbody></table>

    <h3 className="fcu-eyebrow">2 · Probe the broken machine</h3>
    <p className="fcu-muted">Call any function. Work out what the right answer would be before you look.</p>
    <div className="fcu-try">{fault.probes.map(p => <button key={p} type="button" className="fcu-try-chip" disabled={busy || !broken} onClick={() => probe(p)}><code>{p}</code></button>)}</div>
    <form className="fcu-repl" onSubmit={e => { e.preventDefault(); probe(input); setInput('') }}>
      <span aria-hidden="true">›</span><input aria-label="Probe: call a function on the broken machine" value={input} onChange={e => setInput(e.target.value)} placeholder={fault.probes[0]} spellCheck={false} />
      <button type="submit" disabled={busy || !input.trim() || !broken}>Probe</button>
    </form>
    {probes.length > 0 && <div className="fcu-probes" aria-live="polite">{probes.map((p, i) => <div key={i} className="fcu-entry"><div className="fcu-call"><span aria-hidden="true">›</span><code>{p.call}</code></div><div className="fcu-out"><Value r={p.r} /></div></div>)}</div>}

    <h3 className="fcu-eyebrow">3 · Which part is broken?</h3>
    <div className="fcu-ask-choices">{fault.suspects.map(s => <button key={s} type="button" aria-pressed={picked && s === fault.culprit} disabled={picked} onClick={() => pick(s)}><code>{s}</code></button>)}</div>
    {message && <p className="fcu-ask-no" role="status">{message}</p>}

    {picked && <>
      <h3 className="fcu-eyebrow">4 · Repair it</h3>
      <div className="fcu-muted">This is the broken <code>{fault.culprit}</code>, in the machine now. Find the line that's wrong and fix it. <details className="fcu-inline-hint"><summary>Hint</summary>{fault.hint}</details></div>
      <div className="gr-bench fcu-repair">
        <div className="fcu-repair-editor"><ProjectEditor path={`repair-${fault.id.replace(':', '-')}.js`} code={code} onChange={text => save({ ...saved, code: text })} onRun={repair} dark={dark} /></div>
        <div className="gr-bench-actions fcu-move"><button type="button" className="fcu-primary" disabled={busy} onClick={repair}>✓ Test my repair</button><button type="button" onClick={() => { save({ ...saved, code: faulty }); setTest(null) }}>Undo my changes</button></div>
      </div>
      {test && (test.error ? <p className="fcu-ask-no">{test.error}</p> : <div className={`fcu-feedback ${test.rows.every(x => same(x.r, x.want)) ? 'fcu-pass' : ''}`}>
        <h3>{test.rows.every(x => same(x.r, x.want)) ? 'Repaired: the machine gives the right answer to every check.' : `${test.rows.filter(x => same(x.r, x.want)).length} of ${test.rows.length} checks give the right answer.`}</h3>
        <ul className="fcu-checks">{test.rows.map((x, i) => <li key={i} className={same(x.r, x.want) ? 'fcu-ok' : 'fcu-no'}><span aria-hidden="true">{same(x.r, x.want) ? '✓' : '○'}</span><div><code>{x.call.startsWith('(() =>') ? `Tally: ${JSON.parse(x.call.match(/compile\((".*?")\)/)[1])}` : x.call}</code>{!same(x.r, x.want) && <p>Gives <Value r={x.r} />; should give <Value r={x.want} />.</p>}</div></li>)}</ul>
      </div>)}
      {solved && <div className="fcu-know"><strong>What was wrong:</strong> {fault.lesson}</div>}
    </>}
  </section>
}

export default function BreakIt({ files, faults, setFaults, progress, markDone, dark }) {
  const [open, setOpen] = useState(faults?.open ?? FAULTS[0].id)
  const fault = FAULTS.find(f => f.id === open) ?? FAULTS[0]
  const fixed = FAULTS.filter(f => progress[f.id]).length
  return <div className="fcu-follow fcu-breakit">
    <header className="fcu-computer-head"><div><h2>Break it, fix it</h2><p className="fcu-muted">A fault has been planted in one part of the machine. Find it from the outside, the way an engineer would, then repair it. {fixed} of {FAULTS.length} repaired.</p></div></header>
    <div className="fcu-breakit-grid">
      <nav aria-label="Faults"><ol className="fcu-faults">{FAULTS.map(f => <li key={f.id}><button type="button" aria-current={f.id === fault.id ? 'true' : undefined} onClick={() => { setOpen(f.id); setFaults({ ...faults, open: f.id }) }}>
        <small>{progress[f.id] ? '✓ ' : ''}{f.layer}</small><span>{f.title}</span></button></li>)}</ol></nav>
      <Workspace key={fault.id} fault={fault} files={files} saved={faults?.[fault.id]} save={next => setFaults({ ...faults, open: fault.id, [fault.id]: next })}
        solved={Boolean(progress[fault.id])} onSolved={() => markDone(fault.id)} dark={dark} />
    </div>
  </div>
}
