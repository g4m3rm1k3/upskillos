// Show a value from the learner's code the way the maths reads: tokens as chips, expression trees
// as trees, numbers as numbers. Anything else falls back to compact JSON.

export const fmtNumber = n => Number.isNaN(n) ? 'NaN' : !Number.isFinite(n) ? (n > 0 ? 'Infinity' : '-Infinity') : String(n)

const isToken = v => v && typeof v === 'object' && !Array.isArray(v) && typeof v.type === 'string' && 'value' in v && Object.keys(v).length === 2
const isTree = v => v && typeof v === 'object' && (v.type === 'number' && Object.keys(v).length === 2 || v.type === 'name' && typeof v.name === 'string' || v.type === 'call' && isTree(v.arg) || v.type === 'binary' && isTree(v.left) && isTree(v.right))

export function TreeView({ node, active }) {
  if (node.type === 'number') return <span className="gr-leaf">{fmtNumber(node.value)}</span>
  if (node.type === 'name') return <span className={`gr-leaf gr-leaf-name ${node === active ? 'gr-leaf-active' : ''}`}>{node.name}</span>
  if (node.type === 'call') return <div className={`gr-tnode ${node === active ? 'gr-tnode-active' : ''}`}><span className="gr-op gr-op-call">{node.name}</span><div className="gr-kids gr-kids-one"><div className="gr-kid"><TreeView node={node.arg} active={active} /></div></div></div>
  return <div className={`gr-tnode ${node === active ? 'gr-tnode-active' : ''}`}>
    <span className="gr-op">{node.op === '*' ? '×' : node.op === '/' ? '÷' : node.op === '-' ? '−' : node.op}</span>
    <div className="gr-kids"><div className="gr-kid"><TreeView node={node.left} active={active} /></div><div className="gr-kid"><TreeView node={node.right} active={active} /></div></div>
  </div>
}

/** Write a value the way it would be typed in JavaScript: { value: 5, end: 4 }. */
export function literal(v, depth = 0) {
  if (depth > 6) return '…'
  if (v && typeof v === 'object' && v.__fn) return `function ${v.__fn}`
  if (v && typeof v === 'object' && v.__undef) return 'undefined'
  if (typeof v === 'number') return fmtNumber(v)
  if (typeof v === 'string') return JSON.stringify(v)
  if (Array.isArray(v)) return `[${v.map(x => literal(x, depth + 1)).join(', ')}]`
  if (v && typeof v === 'object') { const keys = Object.keys(v); return keys.length ? `{ ${keys.map(k => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${literal(v[k], depth + 1)}`).join(', ')} }` : '{}' }
  return String(v)
}

export function ValueView({ value }) {
  if (value && typeof value === 'object' && value.__undef) return <span className="gr-v-muted">undefined</span>
  if (value && typeof value === 'object' && value.__fn) return <span className="gr-v-muted">function {value.__fn}</span>
  if (typeof value === 'number') return <span className="gr-v-number">{fmtNumber(value)}</span>
  if (typeof value === 'string') return <span className="gr-v-string">"{value}"</span>
  if (typeof value === 'boolean' || value === null) return <span className="gr-v-keyword">{String(value)}</span>
  if (Array.isArray(value) && value.length && value.every(isToken)) {
    return <span className="gr-tokens" aria-label={`${value.length} tokens`}>{value.map((token, i) => <span key={i} className={`gr-token gr-token-${token.type}`} title={`type: ${token.type}`}>{typeof token.value === 'number' ? fmtNumber(token.value) : token.value}</span>)}</span>
  }
  if (isTree(value) && value.type !== 'number') return <div className="gr-tree" role="img" aria-label={`Expression tree, top operator ${value.op}`}><TreeView node={value} /></div>
  return <code className="gr-v-json">{literal(value)}</code>
}
