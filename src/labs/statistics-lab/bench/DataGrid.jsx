// The Data Bench's table, editable in place: type in a cell (Enter or Tab moves on), rename a column
// in its header, sort, delete a row or column, add rows and columns. Numeric columns are marked # and
// text columns Aa, as pandas would read them.
import { useState } from 'react'
import { cellOf, isNumeric } from './table.js'

const PAGE = 100

function HeaderCell({ name, numeric, sort, onRename, onSort, onDelete }) {
  const [draft, setDraft] = useState(null)
  return <th className={numeric ? '' : 'st-text'} aria-sort={sort?.col === name ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}>
    <div className="sb-th">
      <span className="sb-type" title={numeric ? 'numbers' : 'text'}>{numeric ? '#' : 'Aa'}</span>
      <input aria-label={`Column name ${name}`} value={draft ?? name} onChange={e => setDraft(e.target.value)}
        onBlur={() => { if (draft !== null) onRename(draft); setDraft(null) }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setDraft(null); e.currentTarget.blur() } }} />
      <button type="button" className="sb-icon" title={`Sort by ${name}`} aria-label={`Sort by ${name}`} onClick={onSort}>{sort?.col === name ? (sort.dir > 0 ? '▲' : '▼') : '↕'}</button>
      <button type="button" className="sb-icon" title={`Delete column ${name}`} aria-label={`Delete column ${name}`} onClick={onDelete}>×</button>
    </div>
  </th>
}

export default function DataGrid({ table, onChange }) {
  const [all, setAll] = useState(false)
  const [sort, setSort] = useState(null)
  const shown = all ? table.rows.length : Math.min(PAGE, table.rows.length)
  const numeric = table.columns.map(c => isNumeric(table, c))

  const setCell = (r, c, text) => {
    const v = cellOf(text)
    if (table.rows[r][c] === v) return
    onChange({ ...table, rows: table.rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)) })
  }
  const rename = (c, name) => {
    const clean = name.trim()
    if (!clean || clean === table.columns[c] || table.columns.includes(clean)) return
    onChange({ ...table, columns: table.columns.map((x, j) => (j === c ? clean : x)) })
  }
  const sortBy = c => {
    const name = table.columns[c], dir = sort?.col === name ? -sort.dir : 1
    setSort({ col: name, dir })
    const key = v => (v === null ? [2, 0] : typeof v === 'number' ? [0, v] : [1, v])
    onChange({ ...table, rows: [...table.rows].sort((a, b) => { const x = key(a[c]), y = key(b[c]); return x[0] - y[0] || (x[1] < y[1] ? -dir : x[1] > y[1] ? dir : 0) }) })
  }
  const deleteColumn = c => { if (table.columns.length > 1) onChange({ ...table, columns: table.columns.filter((_, j) => j !== c), rows: table.rows.map(r => r.filter((_, j) => j !== c)) }) }
  const addColumn = () => { let n = table.columns.length + 1; while (table.columns.includes(`column_${n}`)) n++; onChange({ ...table, columns: [...table.columns, `column_${n}`], rows: table.rows.map(r => [...r, null]) }) }
  const addRow = () => { onChange({ ...table, rows: [...table.rows, table.columns.map(() => null)] }); setAll(true) }
  const deleteRow = r => onChange({ ...table, rows: table.rows.filter((_, i) => i !== r) })
  // Enter moves down, Tab across: as in a spreadsheet.
  const move = (e, r, c) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    e.currentTarget.blur()
    e.currentTarget.closest('table')?.querySelector(`[data-cell="${r + (e.shiftKey ? -1 : 1)}-${c}"]`)?.focus()
  }

  return <div className="sb-grid">
    <div className="st-table-wrap sb-grid-wrap">
      <table className="st-table sb-edit">
        <thead><tr><th className="st-text sb-rownum">#</th>{table.columns.map((name, c) => <HeaderCell key={`${c}-${name}`} name={name} numeric={numeric[c]} sort={sort} onRename={v => rename(c, v)} onSort={() => sortBy(c)} onDelete={() => deleteColumn(c)} />)}</tr></thead>
        <tbody>{table.rows.slice(0, shown).map((row, r) => <tr key={r}>
          <td className="st-index sb-rownum"><span>{r}</span><button type="button" className="sb-icon sb-row-x" aria-label={`Delete row ${r}`} title="Delete this row" onClick={() => deleteRow(r)}>×</button></td>
          {row.map((v, c) => <td key={c} className={numeric[c] ? '' : 'st-text'}>
            <input data-cell={`${r}-${c}`} aria-label={`${table.columns[c]}, row ${r}`} defaultValue={v ?? ''} key={`${v}`} className={v === null ? 'sb-empty' : ''}
              onBlur={e => setCell(r, c, e.target.value)} onKeyDown={e => move(e, r, c)} />
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="sb-grid-bar">
      <span>{table.rows.length} rows × {table.columns.length} columns{shown < table.rows.length ? `, showing the first ${shown}` : ''}. Row numbers start at 0, as pandas counts them.</span>
      {table.rows.length > PAGE && <button type="button" onClick={() => setAll(!all)}>{all ? `Show the first ${PAGE}` : `Show all ${table.rows.length}`}</button>}
      <button type="button" onClick={addRow}>+ Row</button>
      <button type="button" onClick={addColumn}>+ Column</button>
    </div>
  </div>
}
