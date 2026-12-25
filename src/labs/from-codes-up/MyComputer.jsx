// My Computer: the machine the learner built, running their Tally programs. Write a program, then step it
// or run it on your own compiler, assembler and processor, watching the assembly line, registers,
// variables and all 256 words of memory. The challenges are programs to write for this machine; they are
// checked with other starting values and timed in cycles against the lab's own program.
import { useEffect, useMemo, useRef, useState } from 'react'
import { runDirect } from '../grapher-lab/runner-core.js'
import { runInSandbox } from '../grapher-lab/sandbox.js'
import { STEPS } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'
import { LAYERS, STOPS, mergeTraces, traceCall } from './trace.js'
import { CHALLENGES, EXAMPLES, casesOf, layout, machineCall, memoryAt, mergeRuns, outOf, signed } from './computer.js'

let labSource = null
const lab = () => (labSource ??= joinFiles(referenceFiles(STEPS.length - 1)).source)
const labRun = src => runDirect(lab(), [machineCall(src)])[0]?.value ?? null

/** Run a program on the learner's machine (sandbox), each stage falling back to the lab's. */
async function runOnMine(files, src) {
  const labR = labRun(src)
  const joined = joinFiles(files)
  if (joined.error) return { merged: mergeRuns(null, labR), note: `Your project didn't run (${joined.error}), so this is the lab's machine.` }
  const r = await runInSandbox({ 'project.js': joined.source }, [machineCall(src, { asm: labR?.asm?.v ?? null, words: labR?.words?.v ?? null })])
  if (r.error || !r.results?.[0]?.ok) return { merged: mergeRuns(null, labR), note: `Your machine stopped (${r.error ?? r.results?.[0]?.error}), so this is the lab's.` }
  return { merged: mergeRuns(r.results[0].value, labR) }
}

function Parts({ files }) {
  const [T, setT] = useState(null)
  useEffect(() => {
    let live = true
    const labT = runDirect(lab(), [traceCall(5, 3)])[0]?.value
    const joined = joinFiles(files)
    if (joined.error) { setT(mergeTraces(null, labT)); return undefined }
    runInSandbox({ 'project.js': joined.source }, [traceCall(5, 3)]).then(r => { if (live) setT(mergeTraces(r.results?.[0]?.ok ? r.results[0].value : null, labT)) })
    return () => { live = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- read once when the page opens
  if (!T) return <p className="fcu-muted">Checking which parts are yours…</p>
  const mine = LAYERS.filter(k => T[k].yours).length
  return <div className="fcu-parts" aria-label="The machine's parts">
    <span className="fcu-muted">{mine} of {LAYERS.length} parts are yours:</span>
    {LAYERS.map(k => <span key={k} className={T[k].yours ? 'fcu-part fcu-yes' : 'fcu-part'} title={T[k].yours ? 'Your code' : `The lab's code: ${T[k].why}`}>{T[k].yours ? '✓' : '○'} {STOPS.find(s => s.layer === k).crumb}</span>)}
  </div>
}

function Memory({ mem, pc, writes, vars }) {
  const varAt = new Map(vars.map(v => [v.address, v.name]))
  return <div className="fcu-mem256" role="table" aria-label="Memory, 256 words">
    {mem.map((w, i) => <span key={i} role="cell" title={`address ${i}${varAt.has(i) ? `: ${varAt.get(i)}` : ''}: ${w}`}
      className={[i === pc ? 'pc' : '', writes.has(i) ? 'new' : '', varAt.has(i) ? 'var' : '', w ? '' : 'zero'].join(' ')}>{w}</span>)}
  </div>
}

function Challenge({ c, solved, active, onOpen, onCheck, result, busy }) {
  const target = useMemo(() => { const r = labRun(casesOf(c, c.solution)[0].src); return r?.run?.ok ? r.run.v.steps.length : null }, [c])
  return <li className={`fcu-challenge ${active ? 'fcu-on' : ''}`}>
    <div className="fcu-challenge-head"><b>{solved ? '✓ ' : ''}{c.title}</b>{solved?.cycles && <small className="fcu-muted">{solved.cycles} cycles{target ? ` · lab's program: ${target}` : ''}</small>}</div>
    <p>{c.task} Start your program with <code>{c.start}</code>: the checker changes those numbers.</p>
    {active ? <div className="fcu-move">
      <button type="button" className="fcu-primary" disabled={busy} onClick={onCheck}>Check on my machine</button>
      <details><summary>Hint</summary><p>{c.hint}</p></details>
    </div> : <button type="button" onClick={onOpen}>Work on this</button>}
    {active && result && (result.error ? <p className="fcu-ask-no">{result.error}</p> : <ul className="fcu-checks">{result.rows.map((r, i) => <li key={i} className={r.pass ? 'fcu-ok' : 'fcu-no'}>
      <span aria-hidden="true">{r.pass ? '✓' : '○'}</span><div>{c.vars.map((v, j) => `${v} = ${r.values[j]}`).join(', ')}: {r.error ? <span className="fcu-error">{r.error}</span> : <>out = <b>{r.got}</b>{r.pass ? '' : `, wanted ${r.want}`} <small className="fcu-muted">({r.steps} cycles{r.halted ? '' : `, still running after ${r.steps}: a loop that never ends?`})</small></>}</div>
    </li>)}</ul>)}
    {active && result?.rows?.every(r => r.pass) && target && <p className="fcu-muted">{result.rows[0].steps <= target ? `${result.rows[0].steps} cycles: as fast as the lab's program or faster.` : `${result.rows[0].steps} cycles; the lab's program takes ${target}. Fewer instructions inside the loop is where cycles go.`}</p>}
  </li>
}

export default function MyComputer({ files, computer, setComputer, progress, markDone }) {
  const src = computer?.src ?? EXAMPLES[1].src
  const [loaded, setLoaded] = useState(null) // { src, merged, note }
  const [k, setK] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const timer = useRef(null)
  const setSrc = next => { setComputer({ ...computer, src: next }); setPlaying(false) }
  const fresh = loaded?.src === src
  const run = loaded?.merged.run.v, asm = loaded?.merged.asm.v
  const total = run?.steps.length ?? 0
  const lay = useMemo(() => layout(asm), [asm])

  async function load() {
    if (fresh) return loaded
    setBusy(true)
    const next = { src, ...(await runOnMine(files, src)) }
    setLoaded(next); setK(0); setBusy(false)
    return next
  }
  const step = async d => { const l = await load(); const n = l.merged.run.v?.steps.length ?? 0; setK(x => Math.max(0, Math.min(n, (l === loaded ? x : 0) + d))) }
  const toEnd = async () => { const l = await load(); setK(l.merged.run.v?.steps.length ?? 0); setPlaying(false) }
  const play = async () => { if (playing) { setPlaying(false); return } const l = await load(); if ((l === loaded ? k : 0) >= (l.merged.run.v?.steps.length ?? 0)) setK(0); setPlaying(true) }
  useEffect(() => {
    if (!playing) return undefined
    timer.current = setInterval(() => setK(x => { if (x >= total) { setPlaying(false); return x } return x + 1 }), 120)
    return () => clearInterval(timer.current)
  }, [playing, total])

  const active = CHALLENGES.find(c => c.id === computer?.challenge)
  async function check() {
    setBusy(true); setResult(null)
    const cases = casesOf(active, src)
    if (cases.some(x => !x.src)) { setResult({ error: `Start the program by setting ${active.vars.join(' and ')} to numbers, like ${active.start}: the checker swaps in other numbers there.` }); setBusy(false); return }
    const rows = []
    for (const { values, src: s } of cases) {
      const { merged } = await runOnMine(files, s)
      const o = outOf(merged.asm.v, merged.run.v), want = active.expect(...values)
      rows.push(o.error ? { values, error: o.error, pass: false } : { values, got: o.value, want, steps: o.steps, halted: o.halted, pass: o.halted && o.value === want })
    }
    setResult({ rows })
    if (rows.every(r => r.pass)) markDone(active.id, { cycles: rows[0].steps })
    setBusy(false)
  }

  const s = k > 0 ? run?.steps[k - 1] : null
  const mem = run ? memoryAt(run, k) : null
  const nextStep = run && k < total ? run.steps[k] : null
  const pc = nextStep ? nextStep[0] : null
  const line = nextStep ? lay.lineOf[nextStep[0]] : null
  const writes = new Set(s ? s[5].map(([at]) => at) : [])
  const stages = loaded?.merged

  return <div className="fcu-follow fcu-computer">
    <header className="fcu-computer-head">
      <div><h2>My Computer</h2><p className="fcu-muted">Your compiler, your assembler and your processor, running a program you write in your own language.</p></div>
      <Parts files={files} />
    </header>
    <div className="fcu-computer-grid">
      <section className="fcu-card">
        <div className="fcu-eyebrow">Program (Tally)</div>
        <textarea className="fcu-computer-src" aria-label="Your Tally program" spellCheck={false} value={src} onChange={e => setSrc(e.target.value)} rows={8} />
        <div className="fcu-move">
          <select aria-label="Load an example" value="" onChange={e => { const ex = EXAMPLES[+e.target.value]; if (ex) setSrc(ex.src) }}>
            <option value="">Examples…</option>{EXAMPLES.map((ex, i) => <option key={ex.label} value={i}>{ex.label}</option>)}
          </select>
          <span className="fcu-muted">= + - &lt; while if ( ). The answer is whatever ends in <code>out</code>.</span>
        </div>
        <div className="fcu-move fcu-computer-controls" role="group" aria-label="Run the machine">
          <button type="button" className="fcu-primary" disabled={busy} onClick={play}>{playing ? '⏸ Pause' : '▶ Run'}</button>
          <button type="button" disabled={busy || k === 0} onClick={() => step(-1)}>← Step back</button>
          <button type="button" disabled={busy} onClick={() => step(1)}>Step →</button>
          <button type="button" disabled={busy} onClick={toEnd}>⏭ To the end</button>
          <button type="button" disabled={busy || !loaded} onClick={() => { setK(0); setPlaying(false) }}>↺ Reset</button>
        </div>
        {loaded && !fresh && <p className="fcu-muted">You changed the program: Run or Step compiles it again.</p>}
        {loaded?.note && <p className="fcu-muted">{loaded.note}</p>}
        {stages && <p className="fcu-computer-stages">{[['asm', 'compiled'], ['words', 'assembled'], ['run', 'ran']].map(([key, verb]) => <span key={key} className={stages[key].yours ? 'fcu-part fcu-yes' : 'fcu-part'} title={stages[key].yours ? '' : stages[key].why}>{stages[key].yours ? `✓ ${verb} by your code` : `○ ${verb} by the lab's code`}</span>)}</p>}
        {stages && !asm && <p className="fcu-ask-no">The program can't be compiled: {stages.asm.why}{stages.asm.error ? ` (the lab's compiler says: ${stages.asm.error})` : ''}</p>}
        {asm && <pre className="fcu-computer-asm" aria-label="The assembly your compiler made">{asm.split('\n').map((l, i) => <span key={i} className={i === line ? 'now' : ''}>{l || ' '}{'\n'}</span>)}</pre>}
      </section>
      <section className="fcu-card">
        <div className="fcu-eyebrow">The processor</div>
        {run ? <>
          <div className="fcu-regs"><span>step <b>{k} / {total}</b></span><span>pc <b>{nextStep ? nextStep[0] : '—'}</b></span><span>a <b>{s ? signed(s[3]) : 0}</b></span><span>sp <b>{s ? s[4] : 0}</b></span></div>
          <p className="fcu-muted" aria-live="polite">{k === 0 ? 'Powered on: pc = 0, a = 0. Step to fetch the first word.' : `Ran ${s[1]}${s[1] === 'HALT' || s[1] === 'RET' ? '' : ' ' + s[2]}${writes.size ? `, which wrote address ${[...writes].join(', ')}` : ''}.`}{k === total && (run.halted ? ' Halted.' : ` Stopped after ${total} steps: the program never reached HALT.`)}</p>
          <table className="fcu-trace-words"><thead><tr><th>variable</th><th>address</th><th>value</th></tr></thead>
            <tbody>{lay.data.filter(v => !v.name.startsWith('_k')).map(v => <tr key={v.name} className={writes.has(v.address) ? 'fcu-row-new' : ''}><td><code>{v.name}</code>{v.name.startsWith('_t') ? <small className="fcu-muted"> temporary</small> : ''}</td><td>{v.address}</td><td><b>{signed(mem[v.address])}</b></td></tr>)}</tbody></table>
          <div className="fcu-eyebrow">Memory</div>
          <Memory mem={mem} pc={pc} writes={writes} vars={lay.data} />
          <p className="fcu-muted fcu-mem-key"><span className="pc">pc</span><span className="new">just written</span><span className="var">a variable</span> Addresses 0–{lay.size - 1} hold the program and its data.</p>
        </> : <p className="fcu-muted">Press Run or Step: your compiler turns the program into assembly, your assembler into words, and your processor runs them one at a time.</p>}
      </section>
    </div>
    <section className="fcu-card">
      <div className="fcu-eyebrow">Programs for your machine</div>
      <p className="fcu-muted">Write each one yourself in the program box. The checker runs it on your machine with other starting values, and counts its cycles: one cycle per instruction.</p>
      <ul className="fcu-challenges">{CHALLENGES.map(c => <Challenge key={c.id} c={c} solved={progress[c.id]} active={c.id === active?.id} busy={busy} result={c.id === active?.id ? result : null}
        onOpen={() => { setComputer({ ...computer, challenge: c.id, src: computer?.drafts?.[c.id] ?? `${c.start}\n` , drafts: { ...computer?.drafts, [active?.id ?? 'free']: src } }); setResult(null) }} onCheck={check} />)}</ul>
    </section>
  </div>
}
