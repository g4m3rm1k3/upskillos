// Lessons 4.8–4.14: Tally 2. Three views, each through the learner's own functions. Tally2TreeWidget draws
// the tree expr2 builds, numbered in the order evaluation finishes each node. Tally2RunWidget shows the
// statements parseProgram2 finds and, from 4.10, what run2 leaves in the variables and lists.
// Tally2CompileWidget compiles with compile2 (and library() once it exists), runs the result on the
// second machine beside the interpreter, and steps the machine so the stack can be watched.
import { useEffect, useMemo, useRef, useState } from 'react'

const attempt = f => { try { return { ok: true, value: f() } } catch (e) { return { ok: false, error: String(e?.message ?? e) } } }
const looksLikeText = items => items.length > 1 && items[items.length - 1] === 0 && items.slice(0, -1).every(c => c >= 32 && c < 127)
const showList = items => (looksLikeText(items) ? `"${String.fromCharCode(...items.slice(0, -1))}" + 0` : `[${items.join(', ')}]`)

function Examples({ list, onPick }) {
  return <div className="fcu-toggle-row" role="group" aria-label="Examples">
    <span className="fcu-muted">examples:</span>
    {list.map(([label, src]) => <button key={label} type="button" onClick={() => onPick(src)}>{label}</button>)}
  </div>
}

// ---- trees (4.8)
function label(node) {
  if ('num' in node) return String(node.num)
  if ('name' in node) return node.name
  if ('call' in node) return `${node.call}( )`
  if ('index' in node) return `${node.index}[ ]`
  return node.op
}
function kids(node) {
  if ('call' in node) return node.args
  if ('index' in node) return [node.at]
  if ('op' in node) return [node.left, node.right]
  return []
}
function numberTree(node, counter) {
  const children = kids(node).map(k => numberTree(k, counter))
  counter.n += 1
  return { node, children, order: counter.n }
}
function TreeNode({ t }) {
  return <div className="fcu-t2-node">
    <span className={t.children.length ? 'fcu-t2-label fcu-t2-op' : 'fcu-t2-label'} title={`finished ${t.order}${t.order === 1 ? 'st' : t.order === 2 ? 'nd' : t.order === 3 ? 'rd' : 'th'}`}>
      {label(t.node)}<sup>{t.order}</sup>
    </span>
    {t.children.length > 0 && <div className="fcu-t2-kids">{t.children.map((c, i) => <TreeNode key={i} t={c} />)}</div>}
  </div>
}

export function Tally2TreeWidget({ fns }) {
  const [src, setSrc] = useState('2 + 3 * 4')
  const tree = attempt(() => fns.expr2(src))
  const numbered = tree.ok ? numberTree(tree.value, { n: 0 }) : null
  return <div className="fcu-widget">
    <div className="fcu-panel">
      <label className="fcu-text-field">Expression <input className="fcu-mono-in" value={src} onChange={e => setSrc(e.target.value)} spellCheck={false} /></label>
      <Examples list={[['2 + 3 * 4', '2 + 3 * 4'], ['(2 + 3) * 4', '(2 + 3) * 4'], ['8 / 4 / 2', '8 / 4 / 2'], ['call', 'f(2 * x, g(y)) + 1'], ['list item', 'xs[i + 1] * 2']]} onPick={setSrc} />
      {tree.ok
        ? <>
          <p className="fcu-muted">show2 → <code>{attempt(() => fns.show2(tree.value)).value ?? '…'}</code>. The small numbers give the order in which each node is finished: a node waits for everything under it.</p>
          <div className="fcu-hscroll fcu-t2-tree" role="img" aria-label={`The tree of ${src}`}><TreeNode t={numbered} /></div>
        </>
        : <p className="fcu-error" role="alert">{tree.error}</p>}
    </div>
  </div>
}

// ---- statements and running (4.9, 4.10)
const RUN_EXAMPLES = [
  ['function', 'fn sq(n) { return n * n }\na = sq(5) + sq(3)'],
  ['own variables', 'x = 1\nfn f() {\n  x = 99\n  return x\n}\ny = f()'],
  ['recursion', 'fn fact(n) {\n  if n { return n * fact(n - 1) }\n  return 1\n}\nf = fact(5)'],
  ['list', 'xs = [5, 3, 8, 1]\ns = 0\ni = 0\nwhile i < 4 {\n  s = s + xs[i]\n  i = i + 1\n}'],
  ['text', 's = "hello"\ni = 0\nwhile s[i] {\n  s[i] = s[i] - 32\n  i = i + 1\n}'],
]
function describe(s, fns) {
  const sh = n => attempt(() => fns.show2(n)).value ?? '…'
  if (s.kind === 'fn') return `define ${s.name}(${s.params.join(', ')}) with ${s.body.length} statement${s.body.length === 1 ? '' : 's'}`
  if (s.kind === 'assign') return `${s.name} = ${sh(s.value)}`
  if (s.kind === 'list') return `make ${s.name} = ${showList(s.items)}`
  if (s.kind === 'store') return `${s.name}[${sh(s.at)}] = ${sh(s.value)}`
  if (s.kind === 'do') return `call ${sh(s.call)}`
  if (s.kind === 'return') return `return ${sh(s.value)}`
  return `${s.kind} ${sh(s.cond.op === '<' ? s.cond.left : s.cond)}${s.cond.op === '<' ? ` < ${sh(s.cond.right)}` : ''} with ${s.body.length} inside`
}

export function Tally2RunWidget({ fns }) {
  const [src, setSrc] = useState(RUN_EXAMPLES[2][1])
  const parsed = attempt(() => fns.parseProgram2(src))
  const ran = fns.run2 ? attempt(() => fns.run2(src)) : null
  return <div className="fcu-widget">
    <div className="fcu-panel">
      <label className="fcu-text-field">Tally 2 program <textarea value={src} onChange={e => setSrc(e.target.value)} rows={Math.max(6, src.split('\n').length + 1)} spellCheck={false} className="fcu-mono-in fcu-asm-editor" /></label>
      <Examples list={RUN_EXAMPLES} onPick={setSrc} />
      {!parsed.ok && <p className="fcu-error" role="alert">Parser: {parsed.error}</p>}
      {parsed.ok && <ol className="fcu-t2-statements" aria-label="Statements found by parseProgram2">
        {parsed.value.map((s, i) => <li key={i}><span className="fcu-chip">{s.kind}</span> <code>{describe(s, fns)}</code></li>)}
      </ol>}
      {ran && (ran.ok
        ? <table className="fcu-values fcu-truth" aria-label="What run2 left at the end">
          <thead><tr><th>main variable or list</th><th>at the end</th></tr></thead>
          <tbody>
            {Object.entries(ran.value.vars).map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}
            {Object.entries(ran.value.lists).map(([k, v]) => <tr key={k}><td>{k}</td><td><code>{showList(v)}</code></td></tr>)}
          </tbody>
        </table>
        : <p className="fcu-error" role="alert">run2: {ran.error}</p>)}
      {!fns.run2 && <p className="fcu-muted">Running comes in 4.10; here the parser shows what each statement is.</p>}
    </div>
  </div>
}

// ---- compiling and the machine (4.11–4.14)
const COMPILE_EXAMPLES = [
  ['list', 'xs = [5, 3, 8, 1]\ns = 0\ni = 0\nwhile i < 4 {\n  s = s + xs[i]\n  i = i + 1\n}'],
  ['text', 's = "hello"\ni = 0\nwhile s[i] {\n  s[i] = s[i] - 32\n  i = i + 1\n}'],
  ['recursion', 'fn sum(n) {\n  if n { return n + sum(n - 1) }\n  return 0\n}\nf = sum(5)'],
  ['multiply', 'a = 7 * 1000\nb = 1000 * 7'],
]

export function Tally2CompileWidget({ fns }) {
  const [src, setSrc] = useState(COMPILE_EXAMPLES[0][1])
  const [step, setStep] = useState(0)
  const [num, setNum] = useState(2025)
  const lib = fns.library ? attempt(() => fns.library()).value ?? '' : ''
  const asm = attempt(() => fns.compile2(src, lib))
  const machine = asm.ok ? attempt(() => fns.runTally2(src, lib)) : null
  const interp = attempt(() => fns.run2(lib ? `${lib}\n${src}` : src))
  const same = machine?.ok && interp.ok && JSON.stringify(machine.value.vars) === JSON.stringify(interp.value.vars) && JSON.stringify(machine.value.lists) === JSON.stringify(interp.value.lists)
  const states = useMemo(() => {
    if (!asm.ok) return []
    const r = attempt(() => fns.assembleFor(asm.value, fns.assembleWith2))
    if (!r.ok || r.value.error) return []
    let cpu = { pc: 0, a: 0, sp: 0, mem: fns.memory2(r.value.words), halted: false }
    const out = [cpu]
    while (!cpu.halted && out.length < 3000) { cpu = fns.cpuStep2(cpu); out.push(cpu) }
    return out
  }, [asm.ok, asm.value, fns])
  const at = Math.min(step, Math.max(0, states.length - 1))
  const cpu = states[at]
  const lines = asm.ok ? asm.value.split('\n') : []
  const now = cpu ? attempt(() => fns.decode2(fns.read2(cpu.mem, cpu.pc))).value : null
  const lineAt = useMemo(() => { // address → line number: every line except a bare label takes an address
    const out = []
    lines.forEach((l, i) => { if (l.trim() && !/^\S+:$/.test(l.trim())) out.push(i) })
    return out
  }, [lines.join('\n')])
  const nowLine = cpu && !cpu.halted ? lineAt[cpu.pc] : -1
  const stack = cpu && cpu.sp !== 0 ? cpu.mem.slice(cpu.sp, 256) : []
  const listRef = useRef(null)
  useEffect(() => { listRef.current?.querySelector('.fcu-t2-now')?.scrollIntoView({ block: 'nearest' }) }, [nowLine])
  const pick = s => { setSrc(s); setStep(0) }

  return <div className="fcu-widget">
    <div className="fcu-panel">
      <label className="fcu-text-field">Tally 2 program <textarea value={src} onChange={e => pick(e.target.value)} rows={Math.max(6, src.split('\n').length + 1)} spellCheck={false} className="fcu-mono-in fcu-asm-editor" /></label>
      <Examples list={COMPILE_EXAMPLES} onPick={pick} />
      {fns.digitsProgram && <div className="fcu-toggle-row">
        <label className="fcu-check">number below 2048: <input type="number" min={0} max={2047} value={num} onChange={e => setNum(Math.max(0, Math.min(2047, Number(e.target.value) || 0)))} style={{ width: 80 }} /></label>
        <button type="button" className="fcu-primary" onClick={() => pick(fns.digitsProgram(num).trim())}>Use digitsProgram({num})</button>
      </div>}
      <p className="fcu-muted">{lib ? 'With your library: mul and div are compiled in when the program uses * or /.' : 'No library yet (4.13), so * and / will say there is no function called mul or div.'}</p>
      {!asm.ok && <p className="fcu-error" role="alert">compile2: {asm.error}</p>}
      {asm.ok && <div className="fcu-t2-split">
        <div>
          <div className="fcu-eyebrow">Assembly, {lines.length} lines</div>
          <ol ref={listRef} className="fcu-t2-asm" aria-label="The compiled assembly">
            {lines.map((l, i) => <li key={i} className={i === nowLine ? 'fcu-t2-now' : ''} aria-current={i === nowLine ? 'step' : undefined}><code>{l}</code></li>)}
          </ol>
        </div>
        <div>
          <div className="fcu-eyebrow">Your machine and your interpreter</div>
          {machine && !machine.ok && <p className="fcu-error" role="alert">machine: {machine.error}</p>}
          {machine?.ok && <table className="fcu-values fcu-truth" aria-label="Results on the machine and in the interpreter">
            <thead><tr><th>name</th><th>machine</th><th>interpreter</th></tr></thead>
            <tbody>
              {Object.entries(machine.value.vars).map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td><td>{interp.ok ? interp.value.vars[k] ?? 0 : '…'}</td></tr>)}
              {Object.entries(machine.value.lists).map(([k, v]) => <tr key={k}><td>{k}</td><td><code>{showList(v)}</code></td><td><code>{interp.ok && interp.value.lists[k] ? showList(interp.value.lists[k]) : '…'}</code></td></tr>)}
            </tbody>
          </table>}
          {machine?.ok && <p className={same ? 'fcu-ok-text' : 'fcu-error'}>{same ? '✓ They agree.' : '✗ They differ.'} {machine.value.words} of 256 words, {machine.value.steps} steps.</p>}
          {cpu && <div className="fcu-t2-step">
            <label className="fcu-check">step <input type="range" min={0} max={states.length - 1} value={at} onChange={e => setStep(Number(e.target.value))} aria-label="Machine step" /> {at} of {states.length - 1}{states.length >= 3000 && !states[states.length - 1].halted ? ' (the first 3000 steps)' : ''}</label>
            <div className="fcu-toggle-row">
              <button type="button" onClick={() => setStep(Math.max(0, at - 1))} aria-label="Step back">←</button>
              <button type="button" onClick={() => setStep(Math.min(states.length - 1, at + 1))} aria-label="Step forward">→</button>
              <button type="button" onClick={() => { const i = states.findIndex((s, k) => k > at && now && s.sp !== cpu.sp); if (i > 0) setStep(i) }}>Next stack change</button>
            </div>
            <p className="fcu-muted">pc {cpu.pc} · a {cpu.a} · sp {cpu.sp} · next: <code>{cpu.halted ? 'halted' : (lines[nowLine] ?? `${now?.op ?? '?'} ${now?.arg ?? ''}`).trim()}</code> (marked in the assembly)</p>
            <div className="fcu-t2-stack" aria-label="The stack, top first">
              <span className="fcu-muted">stack, top first:</span>
              {stack.length ? stack.map((v, i) => <span key={i} className="fcu-cell fcu-cell-range"><b>{v}</b><small>{cpu.sp + i}</small></span>) : <span className="fcu-muted">empty</span>}
            </div>
          </div>}
        </div>
      </div>}
    </div>
  </div>
}
