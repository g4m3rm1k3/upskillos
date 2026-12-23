// The data table, as JMP shows it: a row-state column (click to select, Shift for a range,
// Ctrl/⌘ to add or remove one), each column marked continuous (#) or nominal (Aa), excluded rows
// faded with ⊘, selected rows highlighted. Only the visible rows are drawn, so thousands stay smooth.
// Double-click a cell to edit it.
import { useEffect, useRef, useState } from 'react'
import { cellOf } from '../statistics-lab/bench/table.js'
import { columnKind } from './model.js'

const ROW = 28

export default function Table({ ws, onSelect, onCell, onMatch }) {
  const box = useRef(null)
  const [scroll, setScroll] = useState(0)
  const [height, setHeight] = useState(480)
  const [anchor, setAnchor] = useState(null)
  const [editing, setEditing] = useState(null) // [row, col]
  const { table } = ws
  const sel = new Set(ws.selected)
  const ex = new Set(ws.excluded)
  useEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setHeight(el.clientHeight || 480))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // Scroll the first selected row into view when the selection comes from another view.
  const first = ws.selected[0]
  useEffect(() => {
    const el = box.current
    if (!el || first == null) return
    const top = first * ROW
    if (top < el.scrollTop || top > el.scrollTop + el.clientHeight - ROW * 2) el.scrollTop = Math.max(0, top - ROW * 3)
  }, [first])

  const from = Math.max(0, Math.floor(scroll / ROW) - 6)
  const to = Math.min(table.rows.length, from + Math.ceil(height / ROW) + 14)
  const kinds = table.columns.map(c => columnKind(table, c))
  const click = (e, i) => {
    const mode = e.shiftKey ? 'range' : e.ctrlKey || e.metaKey ? 'toggle' : 'replace'
    if (mode === 'range' && anchor != null) {
      const [a, b] = anchor < i ? [anchor, i] : [i, anchor]
      onSelect(Array.from({ length: b - a + 1 }, (_, k) => a + k), 'add')
    } else {
      onSelect([i], mode)
      setAnchor(i)
    }
  }
  const counts = `${table.rows.length} rows · ${ws.selected.length} selected · ${ws.excluded.length} excluded`
  return (
    <div className="wb-table-wrap">
      <div className="wb-table-scroll" ref={box} onScroll={e => setScroll(e.currentTarget.scrollTop)} role="grid" aria-label={`Data table: ${counts}`} aria-rowcount={table.rows.length + 1}>
        <table className="wb-table">
          <thead>
            <tr>
              <th className="wb-rowhead" aria-label="Row" />
              {table.columns.map((c, j) => (
                <th key={c} className={kinds[j] === 'continuous' ? 'is-num' : ''} title={kinds[j] === 'continuous' ? 'Continuous: numbers' : 'Nominal: categories'}>
                  <span className={`wb-kind is-${kinds[j]}`}>{kinds[j] === 'continuous' ? '#' : 'Aa'}</span>{c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {from > 0 && <tr style={{ height: from * ROW }} aria-hidden="true"><td colSpan={table.columns.length + 1} /></tr>}
            {table.rows.slice(from, to).map((r, k) => {
              const i = from + k
              const cls = [sel.has(i) && 'is-sel', ex.has(i) && 'is-ex'].filter(Boolean).join(' ')
              return (
                <tr key={i} className={cls} aria-selected={sel.has(i)} aria-rowindex={i + 2}>
                  <th className="wb-rowhead" scope="row">
                    <button type="button" onClick={e => click(e, i)} aria-label={`Row ${i + 1}${ex.has(i) ? ', excluded' : ''}`}>
                      {ex.has(i) && <span className="wb-ex" aria-hidden="true">⊘</span>}{i + 1}
                    </button>
                  </th>
                  {r.map((v, j) => (
                    <td key={j} className={kinds[j] === 'continuous' ? 'is-num' : ''}
                      onClick={e => { if (e.altKey) onMatch(table.columns[j], i) }}
                      onDoubleClick={() => setEditing([i, j])}>
                      {editing && editing[0] === i && editing[1] === j
                        ? <input autoFocus defaultValue={v ?? ''} aria-label={`${table.columns[j]}, row ${i + 1}`}
                            onBlur={e => { onCell(i, j, cellOf(e.target.value)); setEditing(null) }}
                            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setEditing(null) }} />
                        : v === null ? <span className="wb-missing">·</span> : String(v)}
                    </td>
                  ))}
                </tr>
              )
            })}
            {to < table.rows.length && <tr style={{ height: (table.rows.length - to) * ROW }} aria-hidden="true"><td colSpan={table.columns.length + 1} /></tr>}
          </tbody>
        </table>
      </div>
      <p className="wb-table-foot">{counts}</p>
    </div>
  )
}
