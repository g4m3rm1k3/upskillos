// Stage 4, Tally. Every token, tree, value, statement result and line of assembly shown comes from the
// learner's functions (kindOf, scan, parserOf, parseExpr, show, evaluate, parseProgram, test, newContext,
// compileBlock, compile, then assembleFor, runCpu2 ... to run it), or the lab's until the lesson passes.
import { useMemo, useState } from 'react'
import { StepButtons, useSteps } from '../steps.jsx'
import { Tabs } from './Processor.jsx'
import { Machine2 } from './Machine2.jsx'

const attempt = f => { try { return { value: f() } } catch (e) { return { error: String(e.message || e) } } }

/** 4.1: the source, character by character, and the tokens the scanner makes. */
export function ScanWidget({ fns }) {
  const [source, setSource] = useState('total = total + 25\nn2=n2-1')
  const toks = attempt(() => fns.scan(source))
  const list = toks.value ?? []
  const frames = [{ k: -1, say: `${source.length} characters. Each one is a digit, a letter, a space, a symbol, or something Tally doesn't know.` },
    ...list.map((t, k) => ({ k, say: `At ${t.at}: ${JSON.stringify(source[t.at])} is a ${fns.kindOf(source[t.at])}, so ${t.type === 'number' ? 'a number starts; digits continue it' : t.type === 'name' ? 'a name starts; letters and digits continue it' : t.type === 'bad' ? 'Tally has no such character: a bad token, kept for the parser to report' : 'it is a token on its own'}. Token ${k + 1}: ${t.type} "${t.text}"${t.text.length > 1 ? `, characters ${t.at} to ${t.at + t.text.length - 1}` : ''}.` }))]
  const steps = useSteps(frames, source, 1100)
  const cur = list[steps.frame.k]
  const kindClass = ch => `fcu-ch fcu-ch-${fns.kindOf(ch)}`

  return <div className="fcu-widget">
    <div className="fcu-panel">
      <label className="fcu-text-field">Tally source <textarea value={source} onChange={e => setSource(e.target.value)} rows={3} spellCheck={false} className="fcu-mono-in" /></label>
      <p className="fcu-input-label">characters, by kind</p>
      <div className="fcu-chars" aria-label="The source, one box per character">
        {[...source].map((ch, i) => <span key={i} className={`${kindClass(ch)} ${cur && i >= cur.at && i < cur.at + cur.text.length ? 'fcu-ch-now' : ''}`} title={`${i}: ${fns.kindOf(ch)}`}>
          <b>{ch === ' ' ? '·' : ch === '\n' ? '↵' : ch}</b><small>{i}</small>
        </span>)}
      </div>
      <p className="fcu-input-label">tokens</p>
      {toks.error ? <p className="fcu-feedback fcu-fail">{toks.error}</p>
        : <div className="fcu-token-row">{list.map((t, k) => <span key={k} className={`fcu-token fcu-tok-${t.type} ${steps.frame.k === k ? 'fcu-token-kept' : ''}`} style={{ opacity: steps.frame.k === -1 || k <= steps.frame.k ? 1 : 0.3 }}>{t.text}<small> {t.type} @{t.at}</small></span>)}</div>}
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next token" /></div>
  </div>
}

/** Positions for a tree: leaves spread left to right, each parent centred over its children. */
function layout(node) {
  const nodes = [], edges = []
  let slot = 0
  const place = (n, depth, id) => {
    let x
    if ('op' in n) {
      const l = place(n.left, depth + 1, id + 'L'), r = place(n.right, depth + 1, id + 'R')
      x = (l.x + r.x) / 2
      edges.push([id, l.id], [id, r.id])
    } else x = slot++ * 72 + 40
    const item = { id, x, y: depth * 64 + 30, n }
    nodes.push(item) // post-order: children before parents, as the parser and evaluator finish them
    return item
  }
  place(node, 0, 'T')
  return { nodes, edges, width: Math.max(160, slot * 72 + 8), height: Math.max(...nodes.map(n => n.y)) + 40 }
}

function TreeSvg({ tree, upTo, values }) {
  const { nodes, edges, width, height } = layout(tree)
  const at = Object.fromEntries(nodes.map((n, i) => [n.id, { ...n, i }]))
  return <svg viewBox={`0 0 ${width} ${height}`} className="fcu-schematic fcu-tree" style={{ maxWidth: width * 1.2 }} role="img" aria-label="The expression tree">
    {edges.map(([a, b]) => <line key={a + b} x1={at[a].x} y1={at[a].y} x2={at[b].x} y2={at[b].y} className={`fcu-tree-edge ${at[a].i <= upTo ? 'fcu-on' : ''}`} />)}
    {nodes.map((n, i) => <g key={n.id} className={`fcu-tree-node ${i <= upTo ? 'fcu-on' : ''} ${i === upTo ? 'fcu-now' : ''} ${'op' in n.n ? 'fcu-tree-op' : ''}`}>
      <circle cx={n.x} cy={n.y} r={20} />
      <text x={n.x} y={n.y + 5} textAnchor="middle">{'op' in n.n ? n.n.op : 'num' in n.n ? n.n.num : n.n.name}</text>
      {values && i <= upTo && <text x={n.x} y={n.y + 36} textAnchor="middle" className="fcu-tree-val">= {values[n.id]}</text>}
    </g>)}
  </svg>
}

/** A tree as text, for lessons before the learner has written show (4.3). */
const showTree = n => ('num' in n ? String(n.num) : 'name' in n ? n.name : `(${showTree(n.left)} ${n.op} ${showTree(n.right)})`)

/** 4.2 and 4.3: an expression's tree, built (parse) or worked out (evaluate). */
function TreeWidget({ fns, mode }) {
  const sh = fns.show ?? showTree
  const [source, setSource] = useState(mode === 'eval' ? '(a + 1) - b' : 'a - (b - c) + 1')
  const [vars, setVars] = useState({ a: 5, b: 9, c: 1 })
  const parsed = attempt(() => {
    const p = fns.parserOf(source)
    const tree = fns.parseExpr(p)
    if (p.i < p.tokens.length) throw new Error(`unexpected ${p.tokens[p.i].text} after the expression`)
    return tree
  })
  const tree = parsed.value
  const order = tree ? layout(tree).nodes : []
  const names = [...new Set(order.filter(n => 'name' in n.n).map(n => n.n.name))]
  const values = useMemo(() => (mode === 'eval' && tree ? Object.fromEntries(order.map(n => [n.id, fns.evaluate(n.n, vars)])) : null), [tree && JSON.stringify(tree), vars, mode]) // eslint-disable-line react-hooks/exhaustive-deps
  const frames = tree ? order.map(n => ({
    say: mode === 'eval'
      ? ('op' in n.n ? `${sh(n.n)}: both parts known, ${values[n.id + 'L']} ${n.n.op} ${values[n.id + 'R']} = ${values[n.id]}.` : 'num' in n.n ? `A number: ${n.n.num}.` : `Look up ${n.n.name}: ${values[n.id]}.`)
      : ('op' in n.n ? `parseExpr joins ${sh(n.n.left)} and ${sh(n.n.right)} under ${n.n.op}: ${sh(n.n)}.` : `parseTerm reads ${'num' in n.n ? `the number ${n.n.num}` : `the name ${n.n.name}`}: a leaf.`),
  })) : [{ say: parsed.error }]
  const steps = useSteps(frames, source + JSON.stringify(vars), 1100)

  return <div className="fcu-widget">
    <div className="fcu-panel">
      <label className="fcu-text-field">Expression <input type="text" value={source} onChange={e => setSource(e.target.value)} spellCheck={false} className="fcu-mono-in" /></label>
      {mode === 'eval' && names.length > 0 && <div className="fcu-var-row">{names.map(n => <label key={n} className="fcu-check">{n} <input type="number" min={0} max={4095} value={vars[n] ?? 0} onChange={e => setVars(v => ({ ...v, [n]: Math.max(0, Math.min(4095, Number(e.target.value) || 0)) }))} style={{ width: 70 }} /></label>)}</div>}
      {tree ? <>
        <TreeSvg tree={tree} upTo={steps.i} values={values} />
        <div className="fcu-readouts"><div><span>show(tree)</span><strong>{sh(tree)}</strong></div>{values && <div><span>evaluate gives</span><strong>{values.T}</strong></div>}</div>
      </> : <p className="fcu-feedback fcu-fail" role="status">{parsed.error}</p>}
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}
export const TreeParseWidget = ({ fns }) => <TreeWidget fns={fns} mode="parse" />
export const TreeEvalWidget = ({ fns }) => <TreeWidget fns={fns} mode="eval" />

const condText = (fns, c) => (c.op === '<' ? `${fns.show(c.left)} < ${fns.show(c.right)}` : fns.show(c))
function Outline({ fns, statements, now, prefix = '' }) {
  return <ul className="fcu-outline">{statements.map((s, k) => {
    const id = `${prefix}${k}`
    return <li key={id}><span className={now === id ? 'fcu-outline-now' : ''}>{s.kind === 'assign' ? `${s.name} = ${fns.show(s.value)}` : `${s.kind} ${condText(fns, s.cond)} {`}</span>
      {s.kind !== 'assign' && <><Outline fns={fns} statements={s.body} now={now} prefix={`${id}.`} /><span>{'}'}</span></>}</li>
  })}</ul>
}

const INTERP = `n = 4
out = 0
while n {
  out = out + n
  n = n - 1
}`

/** 4.4: a program run statement by statement, with the learner's evaluate and test. */
export function InterpWidget({ fns }) {
  const [source, setSource] = useState(INTERP)
  const parsed = attempt(() => fns.parseProgram(source))
  const frames = useMemo(() => {
    if (!parsed.value) return [{ id: null, vars: {}, say: parsed.error }]
    const vars = {}, f = [{ id: null, vars: {}, say: 'Every variable starts at 0.' }]
    const run = (stmts, prefix) => {
      for (let k = 0; k < stmts.length && f.length < 400; k += 1) {
        const s = stmts[k], id = `${prefix}${k}`
        if (s.kind === 'assign') { vars[s.name] = fns.evaluate(s.value, vars); f.push({ id, vars: { ...vars }, say: `${fns.show(s.value)} is ${vars[s.name]}: ${s.name} = ${vars[s.name]}.` }); continue }
        for (let round = 0; f.length < 400; round += 1) {
          const ok = fns.test(s.cond, vars)
          f.push({ id, vars: { ...vars }, say: `${s.kind} ${condText(fns, s.cond)}: ${ok ? 'holds' : 'fails'}${s.cond.op === '<' ? ` (the difference's top bit is ${ok ? 1 : 0})` : ` (it is ${ok ? 'not 0' : '0'})`}.${ok ? ' Run the block.' : s.kind === 'while' ? ' Leave the loop.' : ' Skip the block.'}` })
          if (!ok) break
          run(s.body, `${id}.`)
          if (s.kind === 'if') break
        }
      }
    }
    run(parsed.value, '')
    if (f.length >= 400) f.push({ id: null, vars: { ...vars }, say: 'Stopped after 400 steps: the loop may never end.' })
    else f.push({ id: null, vars: { ...vars }, say: 'The end of the program.' })
    return f
  }, [source, fns]) // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useSteps(frames, source, 800)
  const vars = steps.frame.vars

  return <div className="fcu-widget">
    <div className="fcu-panel fcu-asm-grid">
      <label className="fcu-text-field">Tally program <textarea value={source} onChange={e => setSource(e.target.value)} rows={Math.max(7, source.split('\n').length + 1)} spellCheck={false} className="fcu-mono-in fcu-asm-editor" /></label>
      <div>
        <p className="fcu-input-label">as parsed (the statement running is marked)</p>
        {parsed.value ? <Outline fns={fns} statements={parsed.value} now={steps.frame.id} /> : <p className="fcu-feedback fcu-fail" role="status">{parsed.error}</p>}
        <table className="fcu-values" aria-label="Variables"><caption>variables</caption>
          <tbody>{Object.keys(vars).length ? Object.entries(vars).map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>) : <tr><td className="fcu-muted">none set yet</td></tr>}</tbody>
        </table>
      </div>
    </div>
    <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next" /></div>
  </div>
}

const TALLY = {
  'three sums': 'a = 7\nb = a + a\nout = b - (4 - 1)',
  multiply: 'x = 6\ny = 7\nout = 0\nwhile y {\n  out = out + x\n  y = y - 1\n}',
  fibonacci: 'a = 0\nb = 1\nn = 10\nwhile n {\n  t = a + b\n  a = b\n  b = t\n  n = n - 1\n}\nout = a',
  'largest of three': 'a = 30\nb = 75\nc = 41\nout = a\nif out < b { out = b }\nif out < c { out = c }',
}
const COLORS = 6

/** 4.5 and 4.6: Tally, the assembly the learner's compiler writes, and the machine running it. */
function CompilerWidget({ fns, choices }) {
  const [source, setSource] = useState(TALLY[choices[0]])
  const [tab, setTab] = useState('lines')
  const parsed = attempt(() => fns.parseProgram(source))
  const groups = attempt(() => { const ctx = fns.newContext(); return parsed.value.map(s => fns.compileBlock([s], ctx)) })
  const asm = attempt(() => fns.compile(source))
  const error = parsed.error ?? groups.error ?? asm.error
  const tail = asm.value ? asm.value.split('\n').slice(groups.value.flat().length) : []
  const frames = !error ? [{ k: -1, say: `${parsed.value.length} statements at the top. Each becomes lines of assembly; then HALT and a DATA word for every variable, temporary and constant.` },
    ...parsed.value.map((s, k) => ({ k, say: `${s.kind === 'assign' ? `${s.name} = ${fns.show(s.value)}` : `${s.kind} ${condText(fns, s.cond)} { … }`} → ${groups.value[k].length} lines: ${groups.value[k].join(' · ')}.` }))]
    : [{ k: -1, say: error }]
  const steps = useSteps(frames, source, 1500)
  const compare = useMemo(() => {
    if (error) return null
    const interp = attempt(() => fns.execute(fns.parseProgram(source), {}))
    const r = fns.assembleFor(asm.value, fns.assembleWith2)
    if (r.error || interp.error) return { error: r.error ?? interp.error }
    const cpu = fns.runCpu2(fns.memory2(r.words), 20000)
    const table = fns.symbols(asm.value)
    return { rows: Object.keys(interp.value).map(k => [k, interp.value[k], fns.read2(cpu.mem, table[k])]), halted: cpu.halted, steps: cpu.steps, words: r.words.length }
  }, [source, asm.value, error, fns]) // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="fcu-widget">
    <div className="fcu-toggle-row">
      <Tabs tabs={[['lines', 'Tally → assembly'], ['run', 'Run on the machine']]} value={tab} onChange={setTab} label="View" />
      <div className="fcu-examples" aria-label="Load a program">{choices.map(p => <button key={p} type="button" className={source === TALLY[p] ? 'fcu-on' : ''} onClick={() => setSource(TALLY[p])}>{p}</button>)}</div>
    </div>
    {tab === 'lines' ? <div className="fcu-panel fcu-asm-grid">
      <div>
        <label className="fcu-text-field">Tally <textarea value={source} onChange={e => setSource(e.target.value)} rows={Math.max(6, source.split('\n').length + 1)} spellCheck={false} className="fcu-mono-in fcu-asm-editor" /></label>
        {!error && <ol className="fcu-stmts">{parsed.value.map((s, k) => <li key={k} className={`fcu-g${k % COLORS} ${steps.frame.k === k ? 'fcu-stmt-now' : ''}`}>{s.kind === 'assign' ? `${s.name} = ${fns.show(s.value)}` : `${s.kind} ${condText(fns, s.cond)} { ${s.body.length} statement${s.body.length === 1 ? '' : 's'} }`}</li>)}</ol>}
      </div>
      <div>
        <p className="fcu-input-label">assembly your compiler wrote</p>
        {error ? <p className="fcu-feedback fcu-fail" role="status">{error}</p>
          : <pre className="fcu-asm-out">{groups.value.map((g, k) => g.map((line, j) => <span key={`${k}-${j}`} className={`fcu-g${k % COLORS} ${steps.frame.k === k ? 'fcu-stmt-now' : ''}`}>{line}</span>))}{tail.map((line, j) => <span key={`t${j}`} className="fcu-muted">{line}</span>)}</pre>}
      </div>
    </div> : error ? <p className="fcu-feedback fcu-fail" role="status">{error}</p> : <Machine2 key={asm.value} fns={fns} program={asm.value} />}
    {compare && (compare.error ? <p className="fcu-feedback fcu-fail">{compare.error}</p>
      : <div className="fcu-panel"><table className="fcu-values" aria-label="The interpreter and the machine compared">
        <caption>interpreter and machine compared ({compare.words} words, {compare.steps} instructions{compare.halted ? '' : ', did not halt'})</caption>
        <thead><tr><th>variable</th><th>interpreter</th><th>machine</th><th></th></tr></thead>
        <tbody>{compare.rows.map(([k, a, b]) => <tr key={k}><th>{k}</th><td>{a}</td><td>{b}</td><td>{a === b ? '✓' : '✗'}</td></tr>)}</tbody>
      </table></div>)}
    {tab === 'lines' && <div className="fcu-panel fcu-step-panel"><p className="fcu-step-say" aria-live="polite">{steps.frame.say}</p><StepButtons steps={steps} label="Next statement" /></div>}
  </div>
}
export const CompilerWidget1 = ({ fns }) => <CompilerWidget fns={fns} choices={['three sums']} />
export const CompilerWidget2 = ({ fns }) => <CompilerWidget fns={fns} choices={['multiply', 'fibonacci', 'largest of three']} />
