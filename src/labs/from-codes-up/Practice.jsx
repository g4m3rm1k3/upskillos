// The practice page: drills with fresh questions and a mastery streak, rebuilding a function from a blank
// page, and building circuits from the fewest NAND gates. Nothing here hands over code: every answer is
// the learner's, and every result says why.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ProjectEditor } from '../grapher-lab/code.jsx'
import { runInSandbox } from '../grapher-lab/sandbox.js'
import { grade } from '../grapher-lab/runner-core.js'
import { STEPS } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'
import { Md, Code } from './Lesson.jsx'
import { mathsRight } from './maths.js'
import { SKILLS, question, record, MASTERY, REBUILDS, rebuildOf, without, TARGETS, rowsOf, evaluate, solves } from './practice.js'

const show = v => JSON.stringify(v)

// ── Drills ──

function Respond({ q, onSubmit, locked }) {
  const [given, setGiven] = useState(q.kind === 'bits' ? q.answer.map(() => null) : '')
  const ready = q.kind === 'bits' ? given.every(v => v !== null) : String(given).trim() !== ''
  if (q.kind === 'choice') return <div className="fcu-ask-choices">{q.options.map(o => <button key={o} type="button" disabled={locked} onClick={() => onSubmit(o)}>{o}</button>)}</div>
  return <form className="fcu-ask-form" onSubmit={e => { e.preventDefault(); if (ready && !locked) onSubmit(given) }}>
    {q.kind === 'hex' ? <input autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-label="Your answer in hexadecimal" value={given} disabled={locked} onChange={e => setGiven(e.target.value)} />
      : q.kind === 'number' ? <input autoFocus inputMode="decimal" aria-label="Your answer" value={given} disabled={locked} onChange={e => setGiven(e.target.value)} />
      : <div className="fcu-p-bits">{q.labels.map((label, i) => <span key={label} className="fcu-ask-bit" role="group" aria-label={label}><small>{label}</small>{[0, 1].map(v => <button key={v} type="button" disabled={locked} aria-pressed={given[i] === v} onClick={() => setGiven(g => g.map((x, j) => j === i ? v : x))}>{v}</button>)}</span>)}</div>}
    <button type="submit" className="fcu-primary" disabled={!ready || locked}>Check</button>
  </form>
}

function Drills({ practice, setPractice, progress = {}, onGo, markDone }) {
  // The chosen drill is the saved one, so a link to a drill changes it even while this page is open.
  const skill = SKILLS.find(s => s.id === practice.skill) ?? SKILLS[0]
  const seed = practice.seeds?.[skill.id] ?? 1
  const q = useMemo(() => question(skill, seed), [skill, seed])
  const [hinted, setHinted] = useState(false)
  const [result, setResult] = useState(null)
  const nextRef = useRef(null)
  useEffect(() => { setHinted(false); setResult(null) }, [skill.id, seed])
  useEffect(() => { if (result) nextRef.current?.focus() }, [result])
  const state = practice.skills?.[skill.id] ?? {}
  const submit = given => {
    const right = mathsRight(q, given)
    setResult({ right, given })
    const after = record(state, { right, hinted })
    setPractice(p => ({ ...p, skills: { ...p.skills, [skill.id]: after } }))
    if (after.mastered && !state.mastered) markDone(`practice:${skill.id}`)
  }
  const next = () => setPractice(p => ({ ...p, skill: skill.id, seeds: { ...p.seeds, [skill.id]: seed + 1 } }))
  const lesson = STEPS.find(s => s.id === skill.lesson)
  const answerText = q.kind === 'bits' ? q.answer.join(' ') : String(q.answer)
  return <div className="fcu-p-drills">
    <ul className="fcu-p-skills" aria-label="Skills">{SKILLS.map(s => {
      const st = practice.skills?.[s.id] ?? {}
      return <li key={s.id}><button type="button" aria-current={s.id === skill.id ? 'true' : undefined} onClick={() => setPractice(p => ({ ...p, skill: s.id }))}>
        <span>{s.title}</span>
        <span className="fcu-p-meter" aria-label={st.mastered ? 'mastered' : `${st.streak ?? 0} of ${MASTERY} in a row`}>{st.mastered ? '✓' : Array.from({ length: MASTERY }, (_, i) => <i key={i} className={i < (st.streak ?? 0) ? 'on' : ''} />)}</span>
      </button></li>
    })}</ul>
    <section className="fcu-card fcu-p-question" aria-live="polite">
      <div className="fcu-card-head"><div><div className="fcu-eyebrow">{skill.title} · question {seed}</div></div>
        <span className="fcu-muted">{state.mastered ? '✓ mastered' : `${state.streak ?? 0} of ${MASTERY} in a row, no hints`}</span></div>
      <div className="fcu-p-know"><div className="fcu-eyebrow">What you need to know</div><Md>{skill.know}</Md>
        {lesson && !progress[lesson.id] && <p className="fcu-muted">You haven't passed lesson {lesson.num} yet, where this is built step by step. <button type="button" className="fcu-textlink" onClick={() => onGo(lesson)}>Do lesson {lesson.num}: {lesson.title}</button> first, or try it with the note above.</p>}
        {skill.taught && <p className="fcu-muted">Taught step by step in <a className="fcu-textlink" href={skill.taught.href}>{skill.taught.name}</a>.</p>}
      </div>
      <div className="fcu-eyebrow">Your question</div>
      <Md>{q.prompt}</Md>
      {q.code && <Code code={q.code} label="The program" />}
      {q.dump && <pre className="fcu-p-dump" aria-label="The file's bytes in hexadecimal">{q.dump}</pre>}
      <Respond key={`${skill.id}-${seed}`} q={q} onSubmit={submit} locked={Boolean(result)} />
      {!result && (hinted ? <p className="fcu-p-hint"><strong>Hint.</strong> {q.hint}</p> : <button type="button" className="fcu-textlink" onClick={() => setHinted(true)}>Show a hint (this one won't count toward the streak)</button>)}
      {result && <div className={result.right ? 'fcu-p-result right' : 'fcu-p-result'}>
        <p><strong>{result.right ? (hinted ? 'Right, with a hint.' : 'Right.') : `Not quite: the answer is ${answerText}.`}</strong> {q.why}</p>
        <button ref={nextRef} type="button" className="fcu-primary" onClick={next}>Next question →</button>
        {!result.right && lesson && <button type="button" className="fcu-textlink" onClick={() => onGo(lesson)}>Go over lesson {lesson.num}: {lesson.title}</button>}
      </div>}
    </section>
  </div>
}

// ── Rebuilds ──

function Rebuilds({ practice, setPractice, progress, onGo, dark, markDone }) {
  const [name, setName] = useState(practice.rebuildName ?? REBUILDS[0])
  const r = useMemo(() => rebuildOf(name), [name])
  const code = practice.rebuild?.[name] ?? ''
  const [test, setTest] = useState(null)
  useEffect(() => setTest(null), [name])
  const run = async () => {
    try { new Function(code) } catch (e) { setTest({ error: `The browser can't read it: ${e.message}.` }); return }
    if (!new RegExp(`function\\s+${name}\\s*\\(`).test(code)) { setTest({ error: `Write a function called ${name}.` }); return }
    const base = without(joinFiles(referenceFiles(STEPS.indexOf(r.step))).source, name)
    setTest({ running: true })
    const res = await runInSandbox({ 'project.js': `${base}\n${code}\n` }, r.step.checks.map(c => c.call))
    if (res.error) { setTest({ error: res.error }); return }
    const rows = r.step.checks.map((c, i) => ({ check: c, result: res.results[i], ok: grade(c, res.results[i]) }))
    setTest({ rows })
    if (rows.every(x => x.ok)) markDone(`rebuild:${name}`)
  }
  return <div className="fcu-p-rebuild">
    <ul className="fcu-p-skills" aria-label="Functions to rebuild">{REBUILDS.map(n => <li key={n}><button type="button" aria-current={n === name ? 'true' : undefined} onClick={() => { setName(n); setPractice(p => ({ ...p, rebuildName: n })) }}>
      <code>{n}</code><span className="fcu-p-meter">{progress[`rebuild:${n}`] ? '✓' : ''}</span></button></li>)}</ul>
    <section className="fcu-card">
      <div className="fcu-eyebrow">Rebuild from a blank page · from lesson {r.step.num}</div>
      <h2><code>{name}</code></h2>
      <p>{r.about}</p>
      <p className="fcu-muted">Its first line is <code>{r.header}</code>. The rest of the project is the lab's, as it was after lesson {r.step.num}, with <code>{name}</code> taken out, so only your function is judged. <button type="button" className="fcu-textlink" onClick={() => onGo(r.step)}>Open lesson {r.step.num}</button> if you get stuck, but try from memory first.</p>
      <div className="fcu-p-editor"><ProjectEditor path={`rebuild-${name}.js`} code={code} onChange={text => setPractice(p => ({ ...p, rebuild: { ...p.rebuild, [name]: text } }))} onRun={run} dark={dark} /></div>
      <div className="fcu-toggle-row"><button type="button" className="fcu-primary" onClick={run} disabled={test?.running}>Run lesson {r.step.num}'s checks</button><span className="fcu-muted">or Ctrl+Enter in the editor</span></div>
      {test?.error && <p className="fcu-no-text" role="status">{test.error}</p>}
      {test?.rows && <ul className="fcu-p-checks" role="status">{test.rows.map((x, i) => <li key={i} className={x.ok ? 'ok' : 'no'}>{x.ok ? '✓' : '✗'} {x.check.message}{!x.ok && <span> You gave {x.result?.ok ? show(x.result.value) : `an error: ${x.result?.error}`}; the check wants {show(x.check.expect)}.</span>}</li>)}</ul>}
      {test?.rows?.every(x => x.ok) && <p className="fcu-ok-text"><strong>Rebuilt from memory.</strong> Every check of lesson {r.step.num} passes with your <code>{name}</code>.</p>}
    </section>
  </div>
}

// ── Fewest gates ──

function Gates({ practice, setPractice, markDone }) {
  const [id, setId] = useState(practice.gate ?? TARGETS[0].id)
  const target = TARGETS.find(t => t.id === id)
  const saved = practice.gates?.[id] ?? { gates: [], wiring: {} }
  const { gates, wiring } = saved
  const [row, setRow] = useState(0)
  const rows = rowsOf(target)
  const save = next => {
    const merged = { ...saved, ...next }
    const ok = solves(target, merged.gates, merged.wiring)
    const best = ok ? Math.min(saved.best ?? Infinity, merged.gates.length) : saved.best
    setPractice(p => ({ ...p, gate: id, gates: { ...p.gates, [id]: { ...merged, best } } }))
    if (ok && merged.gates.length <= target.best) markDone(`gates:${id}`)
  }
  const wires = i => [...target.inputs, ...gates.slice(0, i).map((_, k) => `g${k + 1}`)]
  const all = wires(gates.length)
  const ok = solves(target, gates, wiring)
  const values = evaluate(target, gates, rows[Math.min(row, rows.length - 1)])
  const outputs = Object.keys(target.outputs)
  return <div className="fcu-p-gates">
    <ul className="fcu-p-skills" aria-label="Circuits">{TARGETS.map(t => {
      const s = practice.gates?.[t.id]
      return <li key={t.id}><button type="button" aria-current={t.id === id ? 'true' : undefined} onClick={() => { setId(t.id); setRow(0) }}>
        <span>{t.title}</span><span className="fcu-p-meter">{s?.best ? `${s.best}${s.best <= t.best ? ' ✓' : ''}` : ''}</span></button></li>
    })}</ul>
    <section className="fcu-card">
      <div className="fcu-eyebrow">Fewest gates · NAND only · best known: {target.best}</div>
      <h2>{target.title}</h2>
      <p className="fcu-muted">Every gate is a NAND: its output is 0 only when both its inputs are 1. Wire each gate's two inputs to a circuit input or an earlier gate, then choose which wire is each output. The table checks every row as you go.</p>
      <ol className="fcu-p-netlist">{gates.map((g, i) => <li key={i}>
        <b>g{i + 1}</b> = NAND(
        {['x', 'y'].map(side => <select key={side} aria-label={`g${i + 1} input ${side === 'x' ? 1 : 2}`} value={g[side]} onChange={e => save({ gates: gates.map((h, k) => k === i ? { ...h, [side]: e.target.value } : h) })}>{wires(i).map(w => <option key={w} value={w}>{w}</option>)}</select>)})
        <span className="fcu-p-val" title="its value on the selected row">= {values[`g${i + 1}`]}</span>
        <button type="button" aria-label={`Remove g${i + 1}`} onClick={() => save({ gates: gates.filter((_, k) => k !== i).map(h => ({ x: h.x === `g${i + 1}` ? target.inputs[0] : h.x, y: h.y === `g${i + 1}` ? target.inputs[0] : h.y })), wiring: {} })}>✕</button>
      </li>)}</ol>
      <div className="fcu-toggle-row">
        <button type="button" onClick={() => save({ gates: [...gates, { x: target.inputs[0], y: target.inputs.at(-1) }] })}>+ Add a NAND gate</button>
        {outputs.map(o => <label key={o} className="fcu-input-label">{o} is <select value={wiring[o] ?? ''} onChange={e => save({ wiring: { ...wiring, [o]: e.target.value } })}><option value="">choose a wire</option>{all.map(w => <option key={w} value={w}>{w}</option>)}</select></label>)}
        <button type="button" onClick={() => save({ gates: [], wiring: {} })} disabled={!gates.length}>Clear</button>
      </div>
      <table className="fcu-values"><thead><tr>{target.inputs.map(n => <th key={n}>{n}</th>)}{outputs.map(o => <th key={o}>{o} wanted</th>)}{outputs.map(o => <th key={o + 'g'}>{o} yours</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => {
          const v = evaluate(target, gates, r), wrong = outputs.some(o => v[wiring[o]] !== target.outputs[o](r))
          return <tr key={i} className={i === row ? 'fcu-row-now' : wrong ? 'fcu-row-err' : ''} onClick={() => setRow(i)}>
            {r.map((x, k) => <td key={k}>{x}</td>)}{outputs.map(o => <td key={o}>{target.outputs[o](r)}</td>)}{outputs.map(o => <td key={o + 'g'}>{wiring[o] ? v[wiring[o]] : '?'}</td>)}</tr>
        })}</tbody></table>
      <p className="fcu-muted">Click a row to see every gate's value on it, beside the gate.</p>
      <p className={ok ? 'fcu-ok-text' : 'fcu-muted'} role="status">{ok ? (gates.length <= target.best ? `Solved with ${gates.length} gates: as few as anyone knows.` : `Solved with ${gates.length} gates. The best known is ${target.best}: can you share a gate between two jobs?`) : `${rows.filter(r => { const v = evaluate(target, gates, r); return outputs.every(o => v[wiring[o]] === target.outputs[o](r)) }).length} of ${rows.length} rows right.`}</p>
    </section>
  </div>
}

export default function Practice({ practice = {}, setPractice, progress, onGo, onComputer, dark, markDone }) {
  const tab = practice.tab ?? 'drills'
  const mastered = SKILLS.filter(s => practice.skills?.[s.id]?.mastered).length
  return <div className="fcu-practice">
    <header className="fcu-p-head"><div className="fcu-eyebrow">Practice and mastery</div>
      <h1>Practise until it's yours</h1>
      <p className="fcu-muted">{mastered} of {SKILLS.length} skills mastered · {REBUILDS.filter(n => progress[`rebuild:${n}`]).length} of {REBUILDS.length} functions rebuilt · {TARGETS.filter(t => progress[`gates:${t.id}`]).length} of {TARGETS.length} circuits at the best count. For fewer cycles, take <button type="button" className="fcu-textlink" onClick={onComputer}>My Computer's programs</button> under their cycle targets.</p>
      <div className="fcu-tabs" role="tablist" aria-label="Practice">{[['drills', 'Drills'], ['rebuild', 'Rebuild from a blank page'], ['gates', 'Fewest gates']].map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setPractice(p => ({ ...p, tab: k }))}>{t}</button>)}</div>
    </header>
    {tab === 'drills' ? <Drills practice={practice} setPractice={setPractice} progress={progress} onGo={onGo} markDone={markDone} />
      : tab === 'rebuild' ? <Rebuilds practice={practice} setPractice={setPractice} progress={progress} onGo={onGo} dark={dark} markDone={markDone} />
        : <Gates practice={practice} setPractice={setPractice} markDone={markDone} />}
  </div>
}
