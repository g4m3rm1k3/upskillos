// The morning look: one tile per characteristic, worst first, each saying why it is where it is.
import { useMemo, useState } from 'react'
import { overview, STATUS } from './analysis.js'
import { toleranceText } from './engine/parse.js'
import { Sparkline } from './Charts.jsx'
import { StatusChip, Why, num } from './ui.jsx'

export default function Overview({ study, openChart }) {
  const all = useMemo(() => overview(study), [study])
  const [itemId, setItemId] = useState('all')
  const list = itemId === 'all' ? all : all.filter(a => a.item.id === itemId)
  const counts = Object.fromEntries(Object.keys(STATUS).map(k => [k, list.filter(a => a.status === k).length]))
  return (
    <div className="ql-page">
      <Why id="overview" title="The overview: where to look first" more={<>
        <p><b>Act</b>: a reading is out of tolerance in the last five samples, the chart shows a signal nobody has explained, or Cpk (or Ppk) is below 1.00.</p>
        <p><b>Watch</b>: stable but Cpk is between 1.00 and 1.33, capability is still preliminary, or signals have notes but are still in the stage.</p>
        <p><b>Good</b>: no signals, in tolerance, Cpk at least 1.33 on enough data. <b>Collecting</b>: fewer than two samples.</p>
        <p>With thirty characteristics on a part, most will be boringly good. The point of the overview is that you only need to open the few that are not.</p>
      </>}>
        <p>Every characteristic, worst first. Start at the top-left tile, open its chart, and deal with it. When the first tile says Good, you are done for now.</p>
      </Why>
      <div className="ql-ov-head">
        <div className="ql-counts">
          {['act', 'watch', 'ok', 'new'].map(k => <span key={k} className={`ql-count is-${k}`}><b>{counts[k]}</b> {STATUS[k].label}</span>)}
        </div>
        {study.items.length > 1 && (
          <select value={itemId} onChange={e => setItemId(e.target.value)} aria-label="Item">
            <option value="all">All items</option>
            {study.items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        )}
      </div>
      {list.length === 0 ? <div className="ql-empty">No characteristics yet. Add them in Setup.</div> : (
        <div className="ql-tiles">
          {list.map(a => (
            <button type="button" key={a.char.id} className={`ql-tile is-${a.status}`} onClick={() => openChart(a.char.id)}>
              <div className="ql-tile-top">
                <span className="ql-balloon-badge">{a.char.balloon}</span>
                <span className="ql-tile-name">{a.char.name}</span>
                <StatusChip status={a.status} />
              </div>
              <Sparkline a={a} />
              <div className="ql-tile-figs">
                <span><small>{a.capability?.cpk != null ? 'Cpk' : 'Ppk'}</small><b>{num(a.index, 2)}</b></span>
                <span><small>Samples</small><b>{a.rows.length}</b></span>
                <span><small>Tolerance</small><b className="is-small">{toleranceText(a.char)}</b></span>
              </div>
              <p className="ql-tile-why">{a.reasons.length ? a.reasons.join('; ') : a.status === 'new' ? 'Enter a few samples to start.' : 'Stable, in tolerance and capable.'}</p>
              {study.items.length > 1 && <p className="ql-tile-item">{a.item.name}</p>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
