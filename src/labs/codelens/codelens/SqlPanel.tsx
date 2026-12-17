// The SQL tab of a project trace: what the current line asked the database, then everything
// before it. Each statement shows the value sent for every placeholder, the rows that came
// back, and for a change, the table afterwards with the touched rows marked.
import { useMemo, type ReactNode } from 'react'
import { useCodeLensTheme } from './ThemeContext'
import { describeSql, sqlHistory, sqlItems, sqlPieces, statementsById, tidySql, type SqlEntry, type SqlItem, type SqlTableChange, type SqlValue } from './sqlModel'
import type { TraceEvent } from './types'

const MONO = 'JetBrains Mono, monospace'

function show(value: SqlValue): string {
  return value === null ? 'NULL' : typeof value === 'string' ? `'${value}'` : String(value)
}

function Sentence({ text }: { text: string }) {
  const { theme: { ui } } = useCodeLensTheme()
  return <>{text.split(/(`[^`]+`)/).map((part, i) => part.startsWith('`') && part.length > 1
    ? <code key={i} style={{ fontFamily: MONO, color: ui.cyan }}>{part.slice(1, -1)}</code> : part)}</>
}

function Grid({ columns, children, label }: { columns: string[]; children: ReactNode; label: string }) {
  const { theme: { ui } } = useCodeLensTheme()
  return (
    <div style={{ overflowX: 'auto', marginTop: 6 }}>
      <table aria-label={label} style={{ borderCollapse: 'collapse', fontFamily: MONO, fontSize: 11 }}>
        <thead><tr>{columns.map((name, i) => (
          <th key={i} scope="col" style={{ textAlign: 'left', padding: '3px 8px', color: ui.textMuted, borderBottom: `1px solid ${ui.borderStrong}`, whiteSpace: 'nowrap' }}>{name}</th>
        ))}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function Cell({ value, old, color, struck }: { value: SqlValue; old?: SqlValue; color?: string; struck?: boolean }) {
  const { theme: { ui } } = useCodeLensTheme()
  const text = show(value)
  return (
    <td title={text} style={{
      padding: '3px 8px', maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      borderBottom: `1px solid ${ui.border}`, color: color ?? (value === null ? ui.textFaint : ui.text),
      textDecoration: struck ? 'line-through' : undefined,
    }}>
      {old !== undefined && <span style={{ color: ui.textFaint }}><s>{show(old)}</s> → </span>}
      {text}
    </td>
  )
}

function TableAfter({ change }: { change: SqlTableChange }) {
  const { theme: { ui } } = useCodeLensTheme()
  const style = {
    added: { color: ui.green, sign: '+ added' }, changed: { color: ui.amber, sign: '~ changed' },
    removed: { color: ui.red, sign: '− removed' }, same: { color: undefined, sign: '' },
  }
  const hidden = change.total + change.rows.filter(row => row.state === 'removed').length - change.rows.length
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 11, color: ui.textMuted }}>
        The table <code style={{ fontFamily: MONO, color: ui.cyan }}>{change.name}</code> afterwards{hidden > 0 ? ` (${hidden} more rows not shown)` : ''}
      </div>
      <Grid columns={['', ...change.columns]} label={`${change.name} afterwards`}>
        {change.rows.map((row, i) => (
          <tr key={i}>
            <td style={{ padding: '3px 8px', fontSize: 10, whiteSpace: 'nowrap', color: style[row.state].color, borderBottom: `1px solid ${ui.border}` }}>{style[row.state].sign}</td>
            {row.values.map((value, c) => {
              const changed = row.old !== undefined && row.old[c] !== value
              return <Cell key={c} value={value} old={changed ? row.old![c] : undefined}
                color={row.state === 'changed' ? (changed ? style.changed.color : undefined) : style[row.state].color} struck={row.state === 'removed'} />
            })}
          </tr>
        ))}
      </Grid>
    </div>
  )
}

function Item({ item, onSeek }: { item: SqlItem; onSeek?: (step: number) => void }) {
  const { theme: { ui } } = useCodeLensTheme()
  const { entry, statement, fetched, step } = item
  const refused = !!statement?.error
  return (
    <div style={{ border: `1px solid ${refused ? ui.red : ui.border}`, borderRadius: 8, padding: '8px 10px', background: ui.panelBg }}>
      <div style={{ display: 'flex', gap: 8, fontSize: 12, lineHeight: 1.5, color: refused ? ui.redSoft : ui.textSoft }}>
        <span style={{ flex: 1 }}><Sentence text={describeSql(item)} /></span>
        {onSeek && step !== undefined && (
          <button onClick={() => onSeek(step)} title="Go to the line that did this" style={{ alignSelf: 'flex-start', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: ui.accent, fontSize: 11, whiteSpace: 'nowrap' }}>
            step {step + 1}
          </button>
        )}
      </div>
      {statement && (
        <pre style={{ margin: '6px 0 0', fontFamily: MONO, fontSize: 12, lineHeight: 1.6, whiteSpace: 'pre-wrap', color: ui.textBright, maxHeight: 260, overflow: 'auto' }}>
          {sqlPieces({ ...statement, sql: tidySql(statement.sql) }).map((piece, i) => piece.value === undefined ? piece.text : (
            <span key={i} title="The value Python sent for this placeholder">
              {piece.text}<span style={{ background: ui.accentBg, color: ui.accentBright, borderRadius: 4, padding: '1px 4px', marginLeft: 3 }}>{show(piece.value)}</span>
            </span>
          ))}
        </pre>
      )}
      {entry.op === 'execute' && entry.many !== undefined && entry.many > 0 && (
        <Grid columns={(entry.params as SqlValue[][])[0].map((_, i) => `? ${i + 1}`)} label="The values sent, one row for each run">
          {(entry.params as SqlValue[][]).map((values, i) => <tr key={i}>{values.map((value, c) => <Cell key={c} value={value} />)}</tr>)}
        </Grid>
      )}
      {fetched && fetched.rows.length > 0 && (
        <Grid columns={statement?.columns ?? fetched.rows[0].map((_, i) => `${i + 1}`)} label="The rows that came back">
          {fetched.rows.map((row, i) => <tr key={i}>{row.map((value, c) => <Cell key={c} value={value} />)}</tr>)}
        </Grid>
      )}
      {fetched && fetched.count > fetched.rows.length && <div style={{ fontSize: 11, color: ui.textFaint, marginTop: 4 }}>{fetched.count - fetched.rows.length} more rows not shown.</div>}
      {entry.op === 'execute' && entry.table && entry.table.rows.length > 0 && <TableAfter change={entry.table} />}
    </div>
  )
}

export default function SqlPanel({ events, step, onSeek }: { events: TraceEvent[]; step: number; onSeek: (step: number) => void }) {
  const { theme: { ui } } = useCodeLensTheme()
  const statements = useMemo(() => statementsById(events), [events])
  const history = useMemo(() => sqlHistory(events, step, statements).reverse(), [events, step, statements])
  const event = events[step]
  const now = sqlItems(((event?.outcome?.sql ?? []) as SqlEntry[]).map(entry => ({ entry })), statements)
  const heading = { fontSize: 11, fontWeight: 700, color: ui.textMuted, margin: '2px 0' } as const
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={heading}>This line{event?.outcome?.calls?.length && now.length ? ' (inside the functions it calls)' : ''}</div>
      {now.length ? now.map((item, i) => <Item key={i} item={item} />)
        : <div style={{ fontSize: 12, color: ui.textFaint }}>Doesn't use the database.</div>}
      <div style={{ ...heading, marginTop: 8 }}>So far, newest first</div>
      {history.length ? history.map((item, i) => <Item key={i} item={item} onSeek={onSeek} />)
        : <div style={{ fontSize: 12, color: ui.textFaint }}>Nothing yet at this step.</div>}
    </div>
  )
}
