// Small interactive pictures for the maths of a step. The tree explorer is drawn by the reference
// version of the very parser the learner is building.
import { useMemo, useState } from 'react'
import { STEPS } from './curriculum.js'
import { snapshot } from './project.js'
import { loadFunctions } from './runner-core.js'
import { TreeView, fmtNumber } from './values.jsx'

let engine = null
function referenceEngine() {
  if (!engine) engine = loadFunctions(snapshot(STEPS, STEPS.findIndex(s => s.id === 'gr-calculate') + 1), ['tokenize', 'parse', 'evaluate'])
  return engine
}

/** Horner's rule, one digit at a time. */
function PlaceValue() {
  const [text, setText] = useState('347')
  const [k, setK] = useState(0)
  const digits = text.replace(/\D/g, '').slice(0, 9)
  const shown = Math.min(k, digits.length)
  const values = [0]
  for (const d of digits) values.push(values.at(-1) * 10 + Number(d))
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>Numeral <input value={text} onChange={e => { setText(e.target.value); setK(0) }} inputMode="numeric" maxLength={9} /></label>
      <button type="button" onClick={() => setK(Math.max(0, shown - 1))} disabled={shown === 0}>← Back</button>
      <button type="button" className="gr-primary" onClick={() => setK(shown + 1)} disabled={shown >= digits.length}>Read next digit →</button>
    </div>
    <div className="gr-pv-digits" aria-label="Digits read so far">{[...digits].map((d, i) => <span key={i} className={i < shown ? 'gr-pv-read' : i === shown ? 'gr-pv-next' : ''}>{d}</span>)}</div>
    <p className="gr-pv-step" role="status">{shown === 0 ? 'value starts at 0' : <>value = {fmtNumber(values[shown - 1])} × 10 + {digits[shown - 1]} = <strong>{fmtNumber(values[shown])}</strong></>}</p>
    <div className="gr-pv-history">{values.slice(0, shown + 1).map((v, i) => <span key={i}>{i ? '→ ' : ''}{fmtNumber(v)}</span>)}</div>
  </div>
}

function findReducible(node) {
  if (node.type !== 'binary') return null
  const inner = findReducible(node.left) || findReducible(node.right)
  if (inner) return inner
  return node.left.type === 'number' && node.right.type === 'number' ? node : null
}
const replaceNode = (node, target, value) => node === target ? { type: 'number', value } : node.type === 'binary' ? { ...node, left: replaceNode(node.left, target, value), right: replaceNode(node.right, target, value) } : node
const symbol = op => ({ '*': '×', '/': '÷', '-': '−' }[op] || op)

/** Type an expression, see its tree, and collapse it from the bottom up. */
function TreeExplorer({ start }) {
  const [text, setText] = useState(start)
  const parsed = useMemo(() => { try { return { tree: referenceEngine().parse(referenceEngine().tokenize(text)) } } catch (e) { return { error: e.message } } }, [text])
  const [tree, setTree] = useState(null)
  const current = tree || parsed.tree
  const next = current && findReducible(current)
  const nextValue = next && referenceEngine().evaluate(next)
  return <div className="gr-widget">
    <div className="gr-widget-bar">
      <label>Expression <input value={text} onChange={e => { setText(e.target.value); setTree(null) }} spellCheck={false} /></label>
      <button type="button" className="gr-primary" disabled={!next} onClick={() => setTree(replaceNode(current, next, nextValue))}>Collapse one step</button>
      <button type="button" disabled={!tree} onClick={() => setTree(null)}>Start again</button>
    </div>
    {parsed.error ? <p className="gr-feedback gr-error" role="alert">{parsed.error}</p> : <>
      <div className="gr-tree gr-tree-big" role="img" aria-label="Expression tree">{current.type === 'number' ? <span className="gr-leaf gr-leaf-final">{fmtNumber(current.value)}</span> : <TreeView node={current} active={next} />}</div>
      <p className="gr-pv-step" role="status">{next ? <>Next: {fmtNumber(next.left.value)} {symbol(next.op)} {fmtNumber(next.right.value)} = <strong>{fmtNumber(nextValue)}</strong></> : <>Done: the whole tree is <strong>{fmtNumber(current.value)}</strong></>}</p>
    </>}
  </div>
}

const STARTS = { 'gr-trees': '2+3*4', 'gr-evaluate': '(2+3)*4', 'gr-parse-sums': '10-4-3', 'gr-parse-products': '2*3+4*5', 'gr-parentheses': '((1+2)*(3+4))-1', 'gr-powers': '2^3^2', 'gr-unary-minus': '-3^2+(-3)^2', 'gr-calculate': '2+3*(4-1)^2/9' }

export function Widget({ step }) {
  if (step.widget === 'place-value') return <PlaceValue />
  if (step.widget === 'tree') return <TreeExplorer key={step.id} start={STARTS[step.id] || '2+3*4'} />
  return null
}
