// Build a query by choosing (Database tab): a table, the joins its foreign keys allow, columns,
// conditions and order. The SQL is written as you choose, each line with what it does.
import { useMemo } from 'react'
import { AlertTriangle, ArrowDownWideNarrow, GraduationCap, ArrowUpNarrowWide, Code2, KeyRound, Link2, Play, Plus, X } from 'lucide-react'
import { OPS, addCondition, addJoin, buildQuery, emptyQuery, joinOptions, queryNodes, queryRecipes, queryWarnings, removeNode, rowMeaning, rowParts, stepCountSql, tableColor } from './querybuild.js'
import { quoteId, relationships } from './model.js'
import { PK_COLOR, relColor, typeColor } from './colors.js'
import ColorKey from './ColorKey.jsx'

// Clause colours (the same on the step numbers, the rows that make each clause, and the SQL).
const CLAUSE = { select: '#5cc98a', where: '#f0a35e', order: '#b48cf0', limit: '#9aa4b2' }
const KEYWORDS = /^(SELECT|DISTINCT|FROM|INNER|LEFT|JOIN|ON|AS|WHERE|AND|ORDER|BY|DESC|LIMIT|IS|NOT|NULL|LIKE)$/

// A line of SQL with its keywords in the clause's colour and each table's name in that table's colour.
function Sql({ text, clause, color, names }) {
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const list = [...names.keys()].sort((a, b) => b.length - a.length)
  const re = new RegExp(`(${[...list.map(esc), '[A-Za-z_]+'].join('|')})`, 'g')
  const parts = text.split(re)
  return parts.map((p, i) => {
    if (names.has(p) && (parts[i + 1]?.startsWith('.') || /(FROM|JOIN|AS)\s*$/.test(parts[i - 1] || '') || /\s$/.test(parts[i - 1] || ''))) return <span key={i} style={{ color: names.get(p), fontWeight: 600 }}>{p}</span>
    if (KEYWORDS.test(p)) return <span key={i} className="qb-kw" style={{ color: clause === 'from' || clause === 'join' ? color : CLAUSE[clause] }}>{p}</span>
    return p
  })
}

export default function QueryBuilder({ design, q, setQ, onRun, onEdit, countRows, dbAt }) {
  const startId = q.nodes[0]?.tableId
  const recipes = useMemo(() => queryRecipes(design, startId), [design, startId])
  const recipe = recipes.find(r => r.id === q.recipe)
  const nodes = useMemo(() => queryNodes(design, q), [design, q])
  const joins = useMemo(() => joinOptions(design, q), [design, q])
  const { sql, lines } = useMemo(() => buildQuery(design, q), [design, q])
  const meaning = useMemo(() => rowMeaning(design, q), [design, q])
  const pieces = useMemo(() => rowParts(design, q), [design, q])
  const colorOf = new Map(nodes.map((n, i) => [n.id, tableColor(i)]))
  // Each foreign key column in its relationship's colour, as on the diagram.
  const fkColor = useMemo(() => new Map(relationships(design).map((r, i) => [r.fromColumn.id, relColor(i)])), [design])
  const names = new Map(nodes.map((n, i) => [quoteId(n.alias), tableColor(i)]))
  const warnings = useMemo(() => queryWarnings(design, q), [design, q])
  // Rows after the FROM and after each join, from the live database: where they multiply or drop.
  const counts = useMemo(() => (countRows ? stepCountSql(design, q).map(countRows) : []), [design, q, countRows, dbAt]) // eslint-disable-line react-hooks/exhaustive-deps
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

        <details className="qb-how">
          <summary>How to build a query</summary>
          <ol>
            <li><b>Say the question first</b>, in words: “which tools does each supplier make?”. The table that question is about is where you start.</li>
            <li><b>Join only what the question needs.</b> → follows a link to the one row it points at (each item’s supplier): rows stay the same. ← brings in the rows that point back (a supplier’s items): each row repeats once per match.</li>
            <li><b>Read “What you’ll get”</b> after every join. If the sentence isn’t what you asked, or the row count jumps where you didn’t expect, undo that join.</li>
            <li><b>Never take two ← branches at once</b> (a supplier’s items and its orders): they multiply each other. Ask one, then the other.</li>
            <li><b>INNER or LEFT?</b> INNER keeps only rows that found a match. LEFT keeps every row and leaves the joined columns empty (NULL) where nothing matched.</li>
            <li><b>Then</b> pick columns, add conditions, sort. Run, and check a row or two against the tables.</li>
          </ol>
        </details>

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
            <span className="qb-num" style={{ background: CLAUSE.select }}>2</span>
            <div className="qb-body">
              <strong>Tables and columns</strong>
              <ColorKey />
              <span className="qb-hint">Tick the columns to show. Each table has its own joins: → goes to the table a row points at, ← brings in the rows that point at it. Each joined table says which table it hangs off, in that table’s colour.</span>
              {nodes.map(n => (
                <div key={n.id} className="qb-table" style={{ '--tc': colorOf.get(n.id) }}>
                  <div className="qb-thead">
                    <b className="qb-tname">{n.alias}</b>{n.alias !== n.table.name && <em> ({n.table.name})</em>}
                    {n.join && <>
                      <select className="ss-in qb-kind" aria-label={`How ${n.alias} is joined`} value={n.join.kind} onChange={e => setNode(n.id, { kind: e.target.value })}
                        title="INNER: only rows that match. LEFT: every row of the table it joins from, matched or not.">
                        <option value="INNER">INNER JOIN</option><option value="LEFT">LEFT JOIN</option>
                      </select>
                      <span className="qb-via">↳ joined to <b style={{ color: colorOf.get(n.join.from) }}>{n.join.fromNode.alias}</b> {n.join.dir === 'out' ? '→' : '←'} on {n.join.rel.fromColumn.name}</span>
                      <button type="button" className="ss-icon-btn" aria-label={`Take ${n.alias} out of the query`} onClick={() => setQ(removeNode(q, n.id))}><X size={13} /></button>
                    </>}
                  </div>
                  <div className="qb-cols">
                    {n.table.columns.map(c => (
                      <button key={c.id} type="button" className={`qb-col${c.pk ? ' is-pk' : ''}${c.fk ? ' is-fk' : ''}${picked(n.id, c.id) ? ' is-on' : ''}`} aria-pressed={picked(n.id, c.id)} onClick={() => toggle(n.id, c.id)}
                        style={{ '--kc': c.fk ? fkColor.get(c.id) : c.pk ? PK_COLOR : undefined }} title={`${c.type}${c.fk ? ` → ${c.fk.table}` : ''}`}>
                        <i className="qb-typedot" style={{ background: typeColor(c.type) }} />
                        {c.pk && <KeyRound size={11} className="qb-pk" />}{c.fk && <Link2 size={11} className="qb-fk" />}{c.name}
                      </button>
                    ))}
                  </div>
                  {joins.some(o => o.from === n.id) && (
                    <label className="qb-row qb-joinfrom">
                      <Plus size={12} /> Join from {n.alias}
                      <select className="ss-in" aria-label={`Join a table to ${n.alias}`} value="" onChange={e => { const o = joins[+e.target.value]; if (o) setQ(addJoin(design, q, o)) }}>
                        <option value="">Choose a link…</option>
                        {joins.map((o, i) => (o.from === n.id ? <option key={i} value={i}>{o.dir === 'out' ? '→' : '←'} {o.label.split(/ [→←] /)[1]} ({o.how})</option> : null))}
                      </select>
                    </label>
                  )}
                </div>
              ))}
              <label className="ss-flag"><input type="checkbox" checked={!!q.distinct} onChange={e => setQ({ ...q, distinct: e.target.checked })} /> Each different row once (DISTINCT)</label>
            </div>
          </div>

          <div className="qb-step">
            <span className="qb-num" style={{ background: CLAUSE.where }}>3</span>
            <div className="qb-body">
              <strong>Keep only rows where…</strong>
              {q.where.map(w => (
                <div key={w.id} className="qb-cond is-clause" style={{ '--cc': CLAUSE.where }}>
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
            <span className="qb-num" style={{ background: CLAUSE.order }}>4</span>
            <div className="qb-body">
              <strong>Sort and limit</strong>
              {q.order.map((o, i) => (
                <div key={i} className="qb-cond is-clause" style={{ '--cc': CLAUSE.order }}>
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
          <div className="qb-get" aria-label="What you’ll get">
            <strong>What you’ll get</strong>
            {pieces.parts.length > 3
              ? <><p>One row of the result is one {pieces.start}, with:</p><ul className="qb-parts">{pieces.parts.map((x, i) => <li key={i}>{x}</li>)}</ul></>
              : <p>{meaning}</p>}
            <div className="qb-flow" aria-label="Rows at each step">
              {nodes.map((n, i) => {
                const c = counts[i], prev = counts[i - 1]
                const grew = i > 0 && c != null && prev != null && c > prev
                const fell = i > 0 && c != null && prev != null && c < prev
                return (
                  <span key={n.id} className="qb-flowstep">
                    {i > 0 && <span className="qb-flowarrow">{n.join.dir === 'out' ? '→' : '←'}</span>}
                    <span style={{ '--tc': colorOf.get(n.id) }} className={`qb-flowbox${grew ? ' is-grew' : ''}${fell ? ' is-fell' : ''}`}
                      title={grew ? `More rows than the step before: each earlier row met several ${n.alias} rows` : fell ? 'Fewer rows than the step before: rows with no match were dropped (INNER JOIN)' : undefined}>
                      <b>{n.alias}</b>{i > 0 && n.join.fromNode.id !== nodes[i - 1].id && <small>joined to {n.join.fromNode.alias}</small>}{c != null && <em>{c} row{c === 1 ? '' : 's'}{grew && prev ? ` (×${(c / prev).toFixed(1).replace(/\.0$/, '')})` : ''}</em>}
                    </span>
                  </span>
                )
              })}
            </div>
            {counts.length > 1 && <span className="qb-hint">Rows after each join, before conditions and the limit. A jump means rows repeat; a drop means rows found no match.</span>}
            {warnings.map(w => <p key={w.kind} className="qb-warn" role="alert"><AlertTriangle size={13} /> {w.text}</p>)}
          </div>
          {lines.map((l, i) => (
            <div key={i} className="qb-line" style={{ '--cc': l.node ? colorOf.get(l.node) : CLAUSE[l.clause] }}><code><Sql text={l.sql} clause={l.clause} color={colorOf.get(l.node)} names={names} />{i === lines.length - 1 ? ';' : ''}</code><span>{l.why}</span></div>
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
