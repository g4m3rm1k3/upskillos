// "Look inside": opens the program on screen. Pick a line, then step through its pieces in the order
// Python works them out. Each one shows what goes in, what comes out and what it does. With guessing on,
// the learner says what kind of thing comes out before seeing it.
import { useEffect, useRef, useState } from 'react'
import { Md } from './Study.jsx'
import { everyValue } from './pyguide.js'
import { openLines, question } from './xraySteps.js'
import { xray } from './xray.js'

function Value({ value }) {
  if (!value || value.kind === 'none') return null
  if (value.kind === 'value') return <p className="st-xr-one">{value.text} <small>{value.type}</small></p>
  if (value.kind === 'table') return <div className="st-xr-scroll"><table><thead><tr><th />{value.cols.map((c, i) => <th key={i}>{c}</th>)}{value.wide > 0 && <th>…</th>}</tr></thead>
    <tbody>{value.rows.map((r, i) => <tr key={i}><th>{value.index[i]}</th>{r.map((x, j) => <td key={j}>{x}</td>)}{value.wide > 0 && <td>…</td>}</tr>)}</tbody></table>
    <small>{value.size}{value.more > 0 && `, ${value.more} more rows not shown`}</small></div>
  if (value.kind === 'list') return <div><p className="st-xr-items">{value.items.map((x, i) => <span key={i}>{x}</span>)}{value.more > 0 && <em>and {value.more} more</em>}</p>{value.size && <small>{value.size}</small>}</div>
  return null
}
const brief = v => !v ? '' : v.kind === 'value' ? v.text : v.size || ''

// The line with the current piece marked; the piece can run over several lines.
function Marked({ row, piece }) {
  if (!piece) return <>{row.text}</>
  const rows = row.text.split('\n')
  return <>{rows.map((text, i) => {
    const n = row.line + i, from = n === piece.line ? piece.col : 0, to = n === piece.endLine ? piece.endCol : text.length
    const inside = n >= piece.line && n <= piece.endLine
    return <span key={i}>{i > 0 && '\n'}{inside ? <>{text.slice(0, from)}<mark>{text.slice(from, to)}</mark>{text.slice(to)}</> : text}</span>
  })}</>
}

function Card({ piece, row, note, last, guessing, picked, onPick }) {
  const ask = guessing && question(piece)
  const hidden = ask && !picked
  const print = piece.op === 'call' && piece.name === 'print'
  return <div className="st-xr-card" aria-live="polite">
    <code className="st-xr-piece">{piece.text}</code>
    {piece.say && <p className="st-xr-say">{piece.say}{everyValue(piece) && ' It does this to every value at once.'}</p>}
    {piece.note && <p className="st-xr-note"><strong>Watch out:</strong> {piece.note}</p>}
    {piece.options?.some(([, m]) => m) && <dl className="st-xr-options">{piece.options.filter(([, m]) => m).map(([k, m]) => <div key={k}><dt>{k}=</dt><dd>{m}</dd></div>)}</dl>}
    {piece.inputs.length > 0 && <div className="st-xr-flow"><strong>Goes in</strong><ul>{piece.inputs.map((x, i) => <li key={i}><code>{x.text}</code>{brief(x.value) && <span> → {brief(x.value)}</span>}</li>)}</ul></div>}
    {ask && <div className="st-xr-ask" role="group" aria-label="What comes out?"><strong>What comes out?</strong>
      <div>{ask.options.map(o => <button key={o} type="button" disabled={!!picked} className={!picked ? '' : o === ask.right ? 'is-right' : o === picked ? 'is-wrong' : ''} onClick={() => onPick(o, o === ask.right)}>{o}</button>)}</div>
      {picked && <p role="status">{picked === ask.right ? `Yes: ${ask.right}.` : `Not this time. It gives ${ask.right}.`}</p>}</div>}
    {!hidden && !print && piece.value && !['none', 'object'].includes(piece.value.kind) && <div className="st-xr-flow st-xr-out"><strong>Comes out</strong><Value value={piece.value} />{piece.times > 1 && <small>It ran {piece.times.toLocaleString('en-US')} times. This is the first{piece.again ? `; then ${piece.again.join(', ')}` : ''}.</small>}</div>}
    {last && !hidden && row.stores?.length > 0 && <p className="st-xr-say">The result is stored as <code>{row.stores.join(', ')}</code>.</p>}
    {last && !hidden && note && <div className="st-xr-whole"><strong>The whole line</strong><Md className="st-compact">{note}</Md></div>}
  </div>
}

/** `notes`: the lesson's own [{ code, meaning }] for these lines, shown once a line is fully open. */
export function LookInside({ code, notes }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [at, setAt] = useState({ row: 0, piece: 0 })
  const [guessing, setGuessing] = useState(true)
  const [picks, setPicks] = useState({})
  const [streak, setStreak] = useState(0)
  const token = useRef(0)
  const panel = useRef(null)
  // Edited code is a different program: close rather than show the old one's values.
  useEffect(() => { token.current++; setRows(null); setError(null); setBusy(false) }, [code])

  async function open() {
    const mine = ++token.current
    setBusy(true); setError(null)
    let result
    try { result = await xray(code) } catch (e) { result = { steps: [], lines: [], error: String(e.message ?? e) } }
    if (mine !== token.current) return
    const opened = openLines(code, result)
    setBusy(false); setError(result.error); setPicks({}); setStreak(0)
    setRows(opened.length ? opened : null)
    setAt({ row: Math.max(0, opened.findIndex(r => r.pieces.length)), piece: 0 })
    requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }))
  }
  if (!rows) return <div className="st-xr-open">
    <button type="button" onClick={open} disabled={busy || !code.trim()}>🔍 {busy ? 'Opening…' : 'Look inside this code'}</button>
    <span className="st-muted">{busy ? 'The first time, Python takes a few seconds to start.' : 'Open any line and see what each piece does.'}</span>
    {error && <p role="alert" className="st-feedback st-bad">Python could not read this program: {error}</p>}
  </div>

  const row = rows[at.row], piece = row.pieces[at.piece]
  const move = by => {
    const p = at.piece + by
    if (p >= 0 && p < Math.max(1, row.pieces.length)) return setAt({ row: at.row, piece: p })
    const next = rows[at.row + by]
    if (next) setAt({ row: at.row + by, piece: by > 0 ? 0 : Math.max(0, next.pieces.length - 1) })
  }
  const first = at.row === 0 && at.piece === 0
  const lastPiece = at.piece >= row.pieces.length - 1
  const end = at.row === rows.length - 1 && lastPiece
  const note = notes?.find(n => n.code.trim() === row.text.trim())?.meaning
  return <section className="st-xr" ref={panel} tabIndex={-1} aria-label="Look inside the code" onKeyDown={e => {
    if (e.key === 'ArrowRight' && !end) { e.preventDefault(); move(1) }
    if (e.key === 'ArrowLeft' && !first) { e.preventDefault(); move(-1) }
  }}>
    <header><strong>🔍 Inside the code</strong>
      <label><input type="checkbox" checked={guessing} onChange={e => setGuessing(e.target.checked)} /> Let me guess first</label>
      {streak > 1 && <span className="st-xr-streak">🔥 {streak} in a row</span>}
      <button type="button" className="st-ghost" onClick={() => { setRows(null); setError(null) }}>Close</button></header>
    {error && <p role="alert" className="st-feedback st-bad">The program stopped with an error: {error}. These are the pieces it finished first.</p>}
    <div className="st-xr-body">
      <ol className="st-xr-lines" aria-label="Lines of the program">{rows.map((r, i) => <li key={i}><button type="button" aria-current={i === at.row ? 'step' : undefined} onClick={() => setAt({ row: i, piece: 0 })}><span>{r.line}</span><code><Marked row={r} piece={i === at.row ? piece : null} /></code></button></li>)}</ol>
      <div>
        {piece ? <Card key={piece.id} piece={piece} row={row} note={note} last={lastPiece} guessing={guessing} picked={picks[piece.id]}
          onPick={(o, right) => { setPicks(p => ({ ...p, [piece.id]: o })); setStreak(s => (right ? s + 1 : 0)) }} />
          : <div className="st-xr-card"><p className="st-xr-say">{row.say}</p>{note && <Md className="st-compact">{note}</Md>}</div>}
        <div className="st-xr-nav"><button type="button" disabled={first} onClick={() => move(-1)}>← Back</button>
          <span>{row.pieces.length > 1 ? `Piece ${at.piece + 1} of ${row.pieces.length} on line ${row.line}` : `Line ${row.line}`}</span>
          <button type="button" className="st-primary" disabled={end} onClick={() => move(1)}>{lastPiece ? 'Next line →' : 'Next piece →'}</button></div>
      </div>
    </div>
  </section>
}
