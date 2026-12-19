import { useMemo, useRef, useState } from 'react'
import { KeyRound, Link2, Plus, Sparkles, Table2, Trash2, X } from 'lucide-react'

const CARD_W = 248
const HEADER_H = 38
const ROW_H = 26

function autoLayout(tables, savedPos) {
  const pos = {}
  const cols = Math.max(2, Math.ceil(Math.sqrt(Math.max(1, tables.length))))
  tables.forEach((t, i) => {
    if (savedPos?.[t.name]) {
      pos[t.name] = savedPos[t.name]
    } else {
      const col = i % cols
      const row = Math.floor(i / cols)
      pos[t.name] = {
        x: 28 + col * (CARD_W + 76),
        y: 28 + row * 230,
      }
    }
  })
  return pos
}

function buildCreateSql(tableName, cols) {
  const cleanName = tableName.trim().replace(/[^a-zA-Z0-9_]/g, '_') || 'new_table'
  const lines = cols
    .filter((c) => c.name.trim())
    .map((c) => {
      const colName = c.name.trim().replace(/[^a-zA-Z0-9_]/g, '_')
      const parts = [`  ${colName}`, c.type]
      if (c.pk) parts.push('PRIMARY KEY')
      if (c.notNull && !c.pk) parts.push('NOT NULL')
      if (c.unique && !c.pk) parts.push('UNIQUE')
      if (c.fkTable) parts.push(`REFERENCES ${c.fkTable}(${c.fkCol || 'id'})`)
      return parts.join(' ')
    })
  return `CREATE TABLE ${cleanName} (\n${lines.join(',\n')}\n);`
}

export default function ErdCanvas({
  schema,
  savedPositions,
  onSavePositions,
  onRunGeneratedSql,
  onSelectTable,
  selectedTable,
  defaultBuilderOpen = false,
}) {
  const { tables = [], relationships = [] } = schema || {}
  const canvasRef = useRef(null)
  const [drag, setDrag] = useState(null)
  const [builderOpen, setBuilderOpen] = useState(defaultBuilderOpen)
  const [newTableName, setNewTableName] = useState('')
  const [newCols, setNewCols] = useState([
    { name: 'id', type: 'INTEGER', pk: true, notNull: true, unique: false, fkTable: '', fkCol: 'id' },
    { name: 'name', type: 'TEXT', pk: false, notNull: true, unique: false, fkTable: '', fkCol: 'id' },
  ])

  const positions = useMemo(() => autoLayout(tables, savedPositions), [tables, savedPositions])

  const canvasBounds = useMemo(() => {
    let maxX = 680
    let maxY = 360
    for (const t of tables) {
      const p = positions[t.name] || { x: 24, y: 24 }
      const h = HEADER_H + Math.max(1, t.columns.length) * ROW_H + 16
      maxX = Math.max(maxX, p.x + CARD_W + 60)
      maxY = Math.max(maxY, p.y + h + 60)
    }
    return { w: maxX, h: maxY }
  }, [tables, positions])

  function handlePointerDown(e, tableName) {
    if (e.button !== 0) return
    const p = positions[tableName] || { x: 24, y: 24 }
    setDrag({
      tableName,
      startX: e.clientX,
      startY: e.clientY,
      origX: p.x,
      origY: p.y,
    })
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  function handlePointerMove(e) {
    if (!drag) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    const next = {
      ...positions,
      [drag.tableName]: {
        x: Math.max(12, Math.round(drag.origX + dx)),
        y: Math.max(12, Math.round(drag.origY + dy)),
      },
    }
    onSavePositions?.(next)
  }

  function handlePointerUp() {
    if (drag) setDrag(null)
  }

  const generatedSql = useMemo(() => buildCreateSql(newTableName, newCols), [newTableName, newCols])

  function handleApplyBuilder() {
    if (!newTableName.trim()) return
    onRunGeneratedSql?.(generatedSql)
    setBuilderOpen(false)
    setNewTableName('')
    setNewCols([
      { name: 'id', type: 'INTEGER', pk: true, notNull: true, unique: false, fkTable: '', fkCol: 'id' },
      { name: 'name', type: 'TEXT', pk: false, notNull: true, unique: false, fkTable: '', fkCol: 'id' },
    ])
  }

  return (
    <div className="db-erd-wrap">
      <div className="db-erd-toolbar">
        <div className="db-erd-legend">
          <span><KeyRound size={13} className="db-ico-pk" /> PK</span>
          <span><Link2 size={13} className="db-ico-fk" /> FK (1 ──&lt; ∞)</span>
          <span className="db-pill-mini">NN = NOT NULL</span>
          <span className="db-pill-mini">UQ = UNIQUE</span>
          <span className="db-muted">Drag tables to arrange · Auto-synced with live SQLite</span>
        </div>
        {onRunGeneratedSql && (
          <button
            type="button"
            className="db-btn-accent"
            onClick={() => setBuilderOpen((v) => !v)}
          >
            <Plus size={14} /> Visual Table Builder
          </button>
        )}
      </div>

      {builderOpen && (
        <div className="db-builder-drawer">
          <div className="db-builder-head">
            <div>
              <strong><Sparkles size={14} /> Visual Table Builder</strong>
              <span className="db-muted">Design visually — generates real SQL you can inspect and run.</span>
            </div>
            <button type="button" className="db-icon-btn" onClick={() => setBuilderOpen(false)} aria-label="Close builder">
              <X size={15} />
            </button>
          </div>
          <div className="db-builder-body">
            <label className="db-field">
              <span>Table Name</span>
              <input
                type="text"
                placeholder="e.g. orders"
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
              />
            </label>

            <div className="db-builder-cols">
              {newCols.map((col, idx) => (
                <div key={idx} className="db-builder-col-row">
                  <input
                    type="text"
                    placeholder="column_name"
                    value={col.name}
                    onChange={(e) =>
                      setNewCols((prev) => prev.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c)))
                    }
                  />
                  <select
                    value={col.type}
                    onChange={(e) =>
                      setNewCols((prev) => prev.map((c, i) => (i === idx ? { ...c, type: e.target.value } : c)))
                    }
                  >
                    <option value="INTEGER">INTEGER</option>
                    <option value="TEXT">TEXT</option>
                    <option value="REAL">REAL</option>
                  </select>
                  <label className="db-chk">
                    <input
                      type="checkbox"
                      checked={col.pk}
                      onChange={(e) =>
                        setNewCols((prev) => prev.map((c, i) => (i === idx ? { ...c, pk: e.target.checked } : c)))
                      }
                    />
                    PK
                  </label>
                  <label className="db-chk">
                    <input
                      type="checkbox"
                      checked={col.notNull}
                      onChange={(e) =>
                        setNewCols((prev) => prev.map((c, i) => (i === idx ? { ...c, notNull: e.target.checked } : c)))
                      }
                    />
                    NN
                  </label>
                  <label className="db-chk">
                    <input
                      type="checkbox"
                      checked={col.unique}
                      onChange={(e) =>
                        setNewCols((prev) => prev.map((c, i) => (i === idx ? { ...c, unique: e.target.checked } : c)))
                      }
                    />
                    UQ
                  </label>
                  <select
                    value={col.fkTable}
                    onChange={(e) =>
                      setNewCols((prev) => prev.map((c, i) => (i === idx ? { ...c, fkTable: e.target.value } : c)))
                    }
                    title="Optional Foreign Key target table"
                  >
                    <option value="">No FK</option>
                    {tables.map((t) => (
                      <option key={t.name} value={t.name}>
                        FK → {t.name}(id)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="db-icon-btn"
                    onClick={() => setNewCols((prev) => prev.filter((_, i) => i !== idx))}
                    disabled={newCols.length <= 1}
                    aria-label="Remove column"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="db-btn-ghost"
                onClick={() =>
                  setNewCols((prev) => [
                    ...prev,
                    { name: '', type: 'TEXT', pk: false, notNull: false, unique: false, fkTable: '', fkCol: 'id' },
                  ])
                }
              >
                <Plus size={13} /> Add Column
              </button>
            </div>

            <div className="db-builder-preview">
              <div className="db-builder-preview-label">Generated SQL (live)</div>
              <pre>{generatedSql}</pre>
              <button
                type="button"
                className="db-btn-primary"
                disabled={!newTableName.trim()}
                onClick={handleApplyBuilder}
              >
                Run & Add Table to Live DB
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className="db-erd-stage"
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        {tables.length === 0 ? (
          <div className="db-erd-empty">
            <Table2 size={34} />
            <strong>No tables in the live database yet</strong>
            <p>
              Run a <code>CREATE TABLE</code> statement in the SQL Console or click{' '}
              <b>Visual Table Builder</b> — your Entity Relationship Diagram will appear here live!
            </p>
          </div>
        ) : (
          <div className="db-erd-inner" style={{ width: canvasBounds.w, height: canvasBounds.h }}>
            <svg
              className="db-erd-svg"
              width={canvasBounds.w}
              height={canvasBounds.h}
              aria-label="Entity Relationship Connectors"
            >
              {relationships.map((rel) => {
                const fromT = tables.find((t) => t.name === rel.fromTable)
                const toT = tables.find((t) => t.name === rel.toTable)
                if (!fromT || !toT) return null
                const fp = positions[rel.fromTable]
                const tp = positions[rel.toTable]
                if (!fp || !tp) return null

                const fromIdx = Math.max(0, fromT.columns.findIndex((c) => c.name === rel.fromColumn))
                const toIdx = Math.max(0, toT.columns.findIndex((c) => c.name === rel.toColumn))

                const fy = fp.y + HEADER_H + fromIdx * ROW_H + ROW_H / 2
                const ty = tp.y + HEADER_H + toIdx * ROW_H + ROW_H / 2

                const fromRight = fp.x + CARD_W / 2 < tp.x + CARD_W / 2
                const fx = fromRight ? fp.x + CARD_W : fp.x
                const tx = fromRight ? tp.x : tp.x + CARD_W
                const dir = fromRight ? 1 : -1
                const bend = Math.max(44, Math.abs(tx - fx) * 0.42)

                const d = `M ${fx} ${fy} C ${fx + dir * bend} ${fy}, ${tx - dir * bend} ${ty}, ${tx} ${ty}`
                // Crow's foot on the "many" (FK) side: fx, fy
                const cfX = fx + dir * 11
                // "One" tick on the PK side: tx, ty
                const oneX = tx - dir * 10

                return (
                  <g key={rel.id} className="db-erd-edge">
                    <path d={d} fill="none" strokeWidth="2.2" />
                    {/* Crow's foot (Many side at FK) */}
                    <line x1={cfX} y1={fy} x2={fx} y2={fy - 6} strokeWidth="2" />
                    <line x1={cfX} y1={fy} x2={fx} y2={fy + 6} strokeWidth="2" />
                    {/* One tick (Parent side at PK) */}
                    <line x1={oneX} y1={ty - 6} x2={oneX} y2={ty + 6} strokeWidth="2.2" />
                    <circle cx={tx} cy={ty} r="3.5" className="db-erd-dot" />
                  </g>
                )
              })}
            </svg>

            {tables.map((t) => {
              const p = positions[t.name] || { x: 24, y: 24 }
              const isSel = selectedTable === t.name
              const isLegacy = t.name.toLowerCase().startsWith('legacy_')
              return (
                <div
                  key={t.name}
                  className={`db-erd-card ${isSel ? 'selected' : ''} ${isLegacy ? 'legacy' : ''}`}
                  style={{ left: p.x, top: p.y, width: CARD_W }}
                  onClick={() => onSelectTable?.(t.name)}
                >
                  <div
                    className="db-erd-card-head"
                    onPointerDown={(e) => handlePointerDown(e, t.name)}
                    title="Drag to move table"
                  >
                    <span className="db-erd-card-name">
                      <Table2 size={13} /> {t.name}
                    </span>
                    <span className="db-erd-rowcount">
                      {t.rowCount} {t.rowCount === 1 ? 'row' : 'rows'}
                    </span>
                  </div>
                  <div className="db-erd-card-cols">
                    {t.columns.map((c) => (
                      <div key={c.name} className="db-erd-col">
                        <span className="db-erd-col-left">
                          {c.pk > 0 ? (
                            <KeyRound size={12} className="db-ico-pk" title="Primary Key" />
                          ) : c.fk ? (
                            <Link2 size={12} className="db-ico-fk" title={`FK → ${c.fk.table}.${c.fk.column}`} />
                          ) : (
                            <span className="db-erd-bullet" />
                          )}
                          <span className={c.pk > 0 ? 'db-col-pk-name' : ''}>{c.name}</span>
                        </span>
                        <span className="db-erd-col-right">
                          <span className="db-col-type">{c.type}</span>
                          {c.notNull && !c.pk && <span className="db-tag-nn">NN</span>}
                          {c.unique && !c.pk && <span className="db-tag-uq">UQ</span>}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
