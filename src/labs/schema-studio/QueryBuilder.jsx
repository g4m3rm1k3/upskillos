// Build a query by choosing (Database tab): a table, the joins its foreign keys allow, columns,
// conditions and order. The SQL is written as you choose, each line with what it does.
import { useMemo } from 'react'
import { ArrowDownWideNarrow, GraduationCap, ArrowUpNarrowWide, Code2, KeyRound, Link2, Play, Plus, X } from 'lucide-react'
import { OPS, addCondition, addJoin, buildQuery, emptyQuery, joinOptions, queryNodes, queryRecipes, removeNode } from './querybuild.js'

export default function QueryBuilder({ design, q, setQ, onRun, onEdit }) {
  const startId = q.nodes[0]?.tableId
  const recipes = useMemo(() => queryRecipes(design, startId), [design, startId])
  const recipe = recipes.find(r => r.id === q.recipe)
  const nodes = useMemo(() => queryNodes(design, q), [design, q])
  const joins = useMemo(() => joinOptions(design, q), [design, q])
  const { sql, lines } = useMemo(() => buildQuery(design, q), [design, q])
  const picked = (node, col) => q.fields.some(f => f.node === node && f.col === col)
  const toggle = (node, col) => setQ({ ...q, fields: picked(node, col) ? q.fields.filter(f => !(f.node === node && f.col === col)) : [...q.fields, { node, col }] })
  const setNode = (id, patch) => setQ({ ...q, nodes: q.nodes.map(n => (n.id === id ? { ...n, join: { ...n.join, ...patch } } : n)) })
  const allCols = nodes.flatMap(n => n.table.columns.map(c => ({ key: `${n.id}|${c.id}`, node: n.id, col: c.id, label: nodes.length > 1 ? `${n.alias}.${c.name}` : c.name })))
  const colSelect = (value, onChange, label) => (
    <select className="ss-in" aria-label={label} value={value} onChange={e => { const [node, col] = e.target.value.split('|'); onChange(node, col) }}>
      {allCols.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
    </select>
  )

  return (
    <div className="qb">
      <div className="qb-build">
        <div className="qb-step">
          <span className="qb-num">1</span>
          <label className="qb-row">Start from the table
            <select className="ss-in" aria-label="Start from the table" value={nodes[0]?.table.id || ''} onChange={e => setQ(emptyQuery(e.target.value))}>
              <option value="" disabled>Choose a table…</option>
              {design.tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        </div>

        {recipes.length > 0 && (
          <div className="qb-recipes" aria-label="Example queries">
            <span className="qb-hint"><GraduationCap size={13} /> Examples for {nodes[0]?.alias}: pick one, read what it teaches, Run it, then change it.</span>
            <div className="qb-recipe-list">
              {recipes.map(r => (
                <button key={r.id} type="button" className={`ss-btn-sm${q.recipe === r.id ? ' ss-primary' : ''}`} onClick={() => setQ({ ...r.q, recipe: r.id })}>{r.title}</button>
              ))}
            </div>
            {recipe && <p className="qb-teaches">{recipe.teaches}</p>}
          </div>
        )}

        {nodes.length > 0 && <>
          <div className="qb-step">
            <span className="qb-num">2</span>
            <div className="qb-body">
              <strong>Tables and columns</strong>
              <span className="qb-hint">Tick the columns to show. Join another table along a foreign key: → goes to the table a row points at, ← brings in the rows that point at it.</span>
              {nodes.map(n => (
                <div key={n.id} className="qb-table">
                  <div className="qb-thead">
                    <b>{n.alias}</b>{n.alias !== n.table.name && <em> ({n.table.name})</em>}
                    {n.join && <>
                      <select className="ss-in qb-kind" aria-label={`How ${n.alias} is joined`} value={n.join.kind} onChange={e => setNode(n.id, { kind: e.target.value })}
                        title="INNER: only rows that match. LEFT: every row of the table it joins from, matched or not.">
                        <option value="INNER">INNER JOIN</option><option value="LEFT">LEFT JOIN</option>
                      </select>
                      <span className="qb-via">{n.join.dir === 'out' ? `${n.join.fromNode.alias} → ${n.alias}` : `${n.join.fromNode.alias} ← ${n.alias}`} on {n.join.rel.fromColumn.name}</span>
                      <button type="button" className="ss-icon-btn" aria-label={`Take ${n.alias} out of the query`} onClick={() => setQ(removeNode(q, n.id))}><X size={13} /></button>
                    </>}
                  </div>
                  <div className="qb-cols">
                    {n.table.columns.map(c => (
                      <button key={c.id} type="button" className={`qb-col${picked(n.id, c.id) ? ' is-on' : ''}`} aria-pressed={picked(n.id, c.id)} onClick={() => toggle(n.id, c.id)} title={`${c.type}${c.fk ? ` → ${c.fk.table}` : ''}`}>
                        {c.pk && <KeyRound size={11} />}{c.fk && <Link2 size={11} />}{c.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {joins.length > 0 && (
                <label className="qb-row">Join
                  <select className="ss-in" aria-label="Join a table" value="" onChange={e => { const o = joins[+e.target.value]; if (o) setQ(addJoin(design, q, o)) }}>
                    <option value="">Choose a link…</option>
                    {joins.map((o, i) => <option key={i} value={i}>{o.label} ({o.how})</option>)}
                  </select>
                </label>
              )}
              <label className="ss-flag"><input type="checkbox" checked={!!q.distinct} onChange={e => setQ({ ...q, distinct: e.target.checked })} /> Each different row once (DISTINCT)</label>
            </div>
          </div>

          <div className="qb-step">
            <span className="qb-num">3</span>
            <div className="qb-body">
              <strong>Keep only rows where…</strong>
              {q.where.map(w => (
                <div key={w.id} className="qb-cond">
                  {colSelect(`${w.node}|${w.col}`, (node, col) => setQ({ ...q, where: q.where.map(x => (x.id === w.id ? { ...x, node, col } : x)) }), 'Condition column')}
                  <select className="ss-in qb-op" aria-label="Comparison" value={w.op} onChange={e => setQ({ ...q, where: q.where.map(x => (x.id === w.id ? { ...x, op: e.target.value } : x)) })}>
                    {OPS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                  {!/NULL/.test(w.op) && <input className="ss-in" aria-label="Value" value={w.value} placeholder={w.op === 'LIKE' ? 'e.g. %drill%' : 'value'} onChange={e => setQ({ ...q, where: q.where.map(x => (x.id === w.id ? { ...x, value: e.target.value } : x)) })} />}
                  <button type="button" className="ss-icon-btn" aria-label="Remove condition" onClick={() => setQ({ ...q, where: q.where.filter(x => x.id !== w.id) })}><X size={13} /></button>
                </div>
              ))}
              <button type="button" className="ss-btn-sm" onClick={() => setQ(addCondition(q, allCols[0].node, allCols[0].col))}><Plus size={13} /> Add a condition</button>
            </div>
          </div>

          <div className="qb-step">
            <span className="qb-num">4</span>
            <div className="qb-body">
              <strong>Sort and limit</strong>
              {q.order.map((o, i) => (
                <div key={i} className="qb-cond">
                  {colSelect(`${o.node}|${o.col}`, (node, col) => setQ({ ...q, order: q.order.map((x, k) => (k === i ? { ...x, node, col } : x)) }), 'Sort column')}
                  <button type="button" className="ss-btn-sm" onClick={() => setQ({ ...q, order: q.order.map((x, k) => (k === i ? { ...x, desc: !x.desc } : x)) })}>
                    {o.desc ? <><ArrowDownWideNarrow size={13} /> Largest first</> : <><ArrowUpNarrowWide size={13} /> Smallest first</>}
                  </button>
                  <button type="button" className="ss-icon-btn" aria-label="Remove sort" onClick={() => setQ({ ...q, order: q.order.filter((_, k) => k !== i) })}><X size={13} /></button>
                </div>
              ))}
              <div className="qb-cond">
                <button type="button" className="ss-btn-sm" onClick={() => setQ({ ...q, order: [...q.order, { node: allCols[0].node, col: allCols[0].col, desc: false }] })}><Plus size={13} /> Sort by</button>
                <label className="ss-flag">At most <input type="number" min="0" className="ss-in db-num" aria-label="Row limit" value={q.limit ?? ''} onChange={e => setQ({ ...q, limit: e.target.value === '' ? '' : Math.max(0, +e.target.value) })} /> rows (0: all)</label>
              </div>
            </div>
          </div>
        </>}
      </div>

      {sql && (
        <div className="qb-sql" aria-label="The SQL, line by line">
          {lines.map((l, i) => (
            <div key={i} className="qb-line"><code>{l.sql}{i === lines.length - 1 ? ';' : ''}</code><span>{l.why}</span></div>
          ))}
          <div className="db-editor-bar">
            <button type="button" className="ss-btn-sm ss-primary" onClick={() => onRun(sql)}><Play size={13} /> Run</button>
            <button type="button" className="ss-btn-sm" onClick={() => onEdit(sql)} title="Put this SQL in the Query editor to change it by hand"><Code2 size={13} /> Open in the SQL editor</button>
          </div>
        </div>
      )}
    </div>
  )
}
