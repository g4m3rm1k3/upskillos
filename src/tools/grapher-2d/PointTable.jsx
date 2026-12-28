// The table of one entry: type x and y, or paste two columns from a spreadsheet.
import { Plus, X } from 'lucide-react'
import { EMPTY_ROWS, outside, pointsOf, readCell, readPaste, windowFor } from './table.js'

const cellClass = 'w-full min-w-0 bg-slate-50 dark:bg-slate-800 border rounded px-2 py-1 font-mono text-xs text-slate-700 dark:text-slate-200 outline-none focus:ring-1 focus:ring-indigo-400'
const smallButton = 'px-2 py-1 text-[11px] font-semibold rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 disabled:opacity-40'

export default function PointTable({ rows, joined, settings, onChange, onWindow }) {
  const points = pointsOf(rows), hidden = outside(points, settings)
  const setRows = next => onChange({ rows: next })
  const setCell = (r, c, value) => {
    const next = rows.map((row, i) => i === r ? row.map((cell, k) => k === c ? value : cell) : row)
    setRows(r === rows.length - 1 && value ? [...next, ['', '']] : next)
  }
  function paste(event, r) {
    const pasted = readPaste(event.clipboardData.getData('text'))
    if (!pasted) return
    event.preventDefault()
    const next = [...rows.slice(0, r), ...pasted, ...rows.slice(r + pasted.length)]
    if (next.at(-1).some(Boolean)) next.push(['', ''])
    setRows(next)
    onWindow(windowFor(pointsOf(next)))
  }
  function down(event, r, c) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    event.currentTarget.closest('[data-table]').querySelector(`[data-cell="${r + 1}-${c}"]`)?.focus()
  }
  return (
    <div data-table className="space-y-1.5">
      <div className="grid grid-cols-[1fr_1fr_1.25rem] gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400"><span className="px-2">x</span><span className="px-2">y</span></div>
      <div className="max-h-56 overflow-y-auto space-y-1 p-px">
        {rows.map((row, r) => (
          <div key={r} className="grid grid-cols-[1fr_1fr_1.25rem] gap-1 items-center">
            {row.map((cell, c) => {
              const bad = cell.trim() !== '' && !Number.isFinite(readCell(cell))
              return <input key={c} data-cell={`${r}-${c}`} value={cell} inputMode="text" autoComplete="off" aria-label={`${c ? 'y' : 'x'}, row ${r + 1}`} aria-invalid={bad} title={bad ? 'Not a number' : undefined}
                onChange={e => setCell(r, c, e.target.value)} onPaste={e => paste(e, r)} onKeyDown={e => down(e, r, c)}
                className={`${cellClass} ${bad ? 'border-red-500' : 'border-slate-200 dark:border-slate-700'}`} />
            })}
            <button onClick={() => setRows(rows.length > 1 ? rows.filter((_, i) => i !== r) : [['', '']])} aria-label={`Remove row ${r + 1}`} className="text-slate-400 hover:text-red-500"><X className="w-3.5 h-3.5" /></button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <button onClick={() => setRows([...rows, ['', '']])} className={smallButton}><Plus className="inline w-3 h-3" /> Row</button>
        <button onClick={() => onWindow(windowFor(points))} disabled={!points.length} className={smallButton}>Fit view</button>
        <button onClick={() => setRows(EMPTY_ROWS)} disabled={!rows.flat().some(Boolean)} className={smallButton}>Clear</button>
        <label className="ml-auto flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300"><input type="checkbox" checked={Boolean(joined)} onChange={e => onChange({ joined: e.target.checked })} /> Join points</label>
      </div>
      <p role="status" className="text-[11px] text-slate-500 dark:text-slate-400">
        {!points.length ? 'Type numbers, or paste two columns from a spreadsheet.' : `${points.length} ${points.length === 1 ? 'point' : 'points'}.${hidden ? ` ${hidden} outside the window: press Fit view.` : ''}`}
      </p>
    </div>
  )
}
