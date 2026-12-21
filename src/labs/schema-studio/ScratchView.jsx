// The Scratch tab: somewhere to think before there are tables. Jot down data items with a
// type in any order (one at a time or a typed list), sort them into groups, and make tables
// from them; park the ones you drop, with a reason, which the document's 2.1 lists as left
// out. Or type (or paste) a small sheet of rows, where values that repeat are coloured: a
// repeated value hints at a table of its own. Or just write notes. All saved with the project
// (scratch.js).
import { useState } from 'react'
import { ArrowDownAZ, Archive, ArchiveRestore, FileText, ListPlus, Plus, Table2, Trash2, X } from 'lucide-react'
import { TYPES } from './model.js'
import { docDataOf } from './docs.js'
import { processThings, thingKey } from './mapping.js'
import { docOnly } from './links.js'
import {
  addToTable, exampleToolList, sendToScratch, cellKey, groupsOf, itemsFromLines, makeTable, makeTablesFromGroups, newItem, parkItem, pasteIntoSheet,
  scratchOf, sheetRepeats, sheetToItems, sheetToTable, updateItem, withScratch,
} from './scratch.js'

// Group names to pick from: the groups so far, then the tables, the things the processes
// touch (1.3) and the entities of 2.1.
function groupSuggestions(design, groups) {
  const seen = new Set()
  const out = []
  const add = n => { const k = thingKey(n); if (k && !seen.has(k)) { seen.add(k); out.push(String(n).trim()) } }
  groups.forEach(g => add(g.name))
  design.tables.forEach(t => add(t.name))
  const data = docDataOf(design)
  processThings(data).forEach(t => add(t.name))
  data.candidates.filter(c => /^entity/i.test(c.decision || '')).forEach(c => add(c.candidate))
  return out
}

const cols = n => `${n} column${n === 1 ? '' : 's'}`

function AddSeveral({ onAdd, onClose }) {
  const [text, setText] = useState('')
  const n = itemsFromLines(text).length
  return (
    <div className="sc-several">
      <textarea className="ss-in" rows={6} autoFocus value={text} onChange={e => setText(e.target.value)} aria-label="Data items, one per line"
        placeholder={'One data item per line, for example:\nowner name\nowner phone | TEXT | 555-0101 | Owner\npet birth date | DATE\n\nAfter the name you can add | type | example | group.'} />
      <div className="sc-tools">
        <button type="button" className="ss-btn-sm ss-primary" disabled={!n} onClick={() => { onAdd(itemsFromLines(text)); onClose() }}><Plus size={13} /> Add {n || ''} item{n === 1 ? '' : 's'}</button>
        <button type="button" className="ss-btn-sm" onClick={onClose}>Cancel</button>
      </div>
    </div>
  )
}

function ItemsList({ design, s, commit, commitTyping, say }) {
  const [picked, setPicked] = useState(() => new Set())
  const [skipGroups, setSkipGroups] = useState(() => new Set())
  const [into, setInto] = useState('')
  const [several, setSeveral] = useState(false)
  const [showParked, setShowParked] = useState(true)
  const items = s.items.filter(i => !i.parked && !i.tableId)
  const parked = s.items.filter(i => i.parked)
  const used = s.items.filter(i => !i.parked && i.tableId)
  const [showUsed, setShowUsed] = useState(false)
  const tableAt = it => design.tables.findIndex(t => t.id === it.tableId)
  const groups = groupsOf(s.items)
  const chosenGroups = groups.filter(g => !skipGroups.has(g.key))
  const chosen = items.filter(i => picked.has(i.id))
  const put = (id, patch) => commitTyping(updateItem(design, id, patch))
  const pick = (id, on) => setPicked(p => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n })
  const done = (d, text) => { commit(d); setPicked(new Set()); say(text) }
  const setItems = list => commit(withScratch(design, { items: [...list, ...parked, ...used] }))
  // Shown gathered by group, in the order each group first appears, ungrouped last; the list
  // itself keeps the order typed. k is the item's place in that list.
  const gk = it => thingKey(it.group)
  const order = [...new Set(items.map(gk).filter(Boolean)), '']
  const shown = []
  for (const key of order) {
    const members = items.map((it, k) => ({ it, k })).filter(x => gk(x.it) === key)
    if (!members.length) continue
    const name = String(members[0].it.group || '').trim()
    const table = key ? design.tables.find(t => thingKey(t.name) === key) : null
    const several = order.length > 1
    members.forEach((m, j) => shown.push({ ...m, head: j === 0 && several ? { key: key || '_none', name, n: members.length, table } : null }))
  }
  return (
    <section className="sc-card sc-items" aria-label="Unsorted data">
      <header>
        <h3>Unsorted data <span className="sc-count">{items.length}</span></h3>
        <p>Every piece of data you think you’ll need, in any order: a name, a type, an example. Give items the same <b>group</b> and they gather under it, ready to become a table (or to join the table of that name). Park the ones you decide against.</p>
      </header>
      <div className="sc-tools">
        <button type="button" className="ss-btn-sm" onClick={() => setItems([...items].sort((a, b) => a.name.localeCompare(b.name)))} disabled={items.length < 2}><ArrowDownAZ size={13} /> Sort by name</button>
      </div>
      <div className="dv-grid-wrap">
        <table className="dv-grid sc-grid" aria-label="Unsorted data items">
          <thead><tr><th style={{ width: 26 }}><input type="checkbox" aria-label="Pick all" checked={items.length > 0 && chosen.length === items.length} onChange={e => setPicked(new Set(e.target.checked ? items.map(i => i.id) : []))} /></th>
            <th>Data item</th><th style={{ width: 130 }}>Type</th><th style={{ width: 44 }} title="Required: every row must have a value (NOT NULL)">Req.</th><th>Example</th><th>Note</th><th style={{ width: 130 }}>Group</th><th style={{ width: 54 }} /></tr></thead>
          <tbody>
            {shown.map(({ it, k, head }) => [head && (
              <tr key={`g-${head.key}`} className="sc-grouprow">
                <td colSpan={8}>{head.name ? <><b>{head.name}</b> <span className="sc-count">{head.n}</span>{head.table ? <span className="sc-hint"> joins the table {head.table.name}</span> : <span className="sc-hint"> a new table</span>}</> : <span className="sc-hint">No group yet</span>}</td>
              </tr>
            ), (
              <tr key={it.id} className={picked.has(it.id) ? 'is-picked' : ''}>
                <td><input type="checkbox" aria-label={`Pick ${it.name || 'item'}`} checked={picked.has(it.id)} onChange={e => pick(it.id, e.target.checked)} /></td>
                <td><input className="ss-in" value={it.name} placeholder={k === 0 ? 'e.g. owner phone' : ''} aria-label="Data item" autoFocus={k === items.length - 1 && !it.name}
                  onChange={e => put(it.id, { name: e.target.value })}
                  onKeyDown={e => { if (e.key === 'Enter' && k === items.length - 1) setItems([...items, newItem({ group: it.group })]) }} />
                  {it.from && <div className="sc-from" title="Where in the document it came from">from {it.from}</div>}</td>
                <td><select className="ss-in" value={TYPES.includes(it.type) ? it.type : 'TEXT'} aria-label="Type" onChange={e => put(it.id, { type: e.target.value })}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></td>
                <td className="sc-center"><input type="checkbox" checked={!!it.required} aria-label={`${it.name || 'Item'} is required`} title="Required: becomes NOT NULL" onChange={e => put(it.id, { required: e.target.checked })} /></td>
                <td><input className="ss-in" value={it.example} placeholder={k === 0 ? 'e.g. 555-0101' : ''} aria-label="Example" onChange={e => put(it.id, { example: e.target.value })} /></td>
                <td><input className="ss-in" value={it.note} aria-label="Note" onChange={e => put(it.id, { note: e.target.value })} /></td>
                <td><input className="ss-in" value={it.group} list="sc-groups" placeholder={k === 0 ? 'e.g. Owner' : ''} aria-label="Group" onChange={e => put(it.id, { group: e.target.value })} /></td>
                <td className="sc-rowbtns">
                  <button type="button" className="ss-icon" aria-label={`Park ${it.name || 'item'}`} title="Park it: set it aside with a reason (listed in 2.1 as left out)" onClick={() => { commit(parkItem(design, it.id, true)); setShowParked(true) }}><Archive size={13} /></button>
                  <button type="button" className="ss-icon" aria-label="Delete item" onClick={() => setItems(items.filter(i => i.id !== it.id))}><Trash2 size={13} /></button>
                </td>
              </tr>
            )])}
          </tbody>
        </table>
        <datalist id="sc-groups">{groupSuggestions(design, groups).map(n => <option key={n} value={n} />)}</datalist>
        <div className="sc-tools">
          <button type="button" className="ss-btn-sm" onClick={() => setItems([...items, newItem()])}><Plus size={13} /> Add data item</button>
          <button type="button" className="ss-btn-sm" aria-expanded={several} onClick={() => setSeveral(v => !v)}><ListPlus size={13} /> Add several</button>
        </div>
        {several && <AddSeveral onClose={() => setSeveral(false)} onAdd={list => { setItems([...items, ...list]); say(`Added ${list.length} item${list.length === 1 ? '' : 's'}.`) }} />}
      </div>

      {groups.length > 0 && (
        <div className="sc-groups" role="group" aria-label="Groups">
          <span className="sc-label">Groups:</span>
          {groups.map(g => (
            <label key={g.key} className="sc-groupchip" title={g.items.map(i => i.name || '?').join(', ')}>
              <input type="checkbox" checked={!skipGroups.has(g.key)} onChange={e => setSkipGroups(p => { const n = new Set(p); if (e.target.checked) n.delete(g.key); else n.add(g.key); return n })} />
              {g.name} <span className="sc-count">{g.items.length}</span>
            </label>
          ))}
          <button type="button" className="ss-btn-sm ss-primary" disabled={!chosenGroups.length}
            onClick={() => { const r = makeTablesFromGroups(design, new Set(chosenGroups.map(g => g.key))); done(r.design, `Made ${r.tables.map(t => `${t.name} (${cols(t.columns.length)})`).join(', ')}. They are on the Diagram tab.`) }}>
            <Table2 size={13} /> Make {chosenGroups.length === 1 ? 'a table' : `${chosenGroups.length} tables`} from {chosenGroups.length === groups.length ? (groups.length === 1 ? 'the group' : 'the groups') : 'the ticked groups'}
          </button>
        </div>
      )}

      {chosen.length > 0 && (
        <div className="sc-picked">
          <strong>{chosen.length} picked</strong>
          <button type="button" className="ss-btn-sm ss-primary" onClick={() => {
            const r = makeTable(design, chosen, chosen.find(i => String(i.group || '').trim())?.group || 'new_table')
            done(r.design, `Made ${r.table.name} with ${cols(r.table.columns.length)}. It is on the Diagram tab.`)
          }}><Table2 size={13} /> Make a table</button>
          {design.tables.length > 0 && (
            <>
              <span>or add to</span>
              <select className="ss-in sc-into" value={into} aria-label="Table to add to" onChange={e => setInto(e.target.value)}>
                <option value="">choose a table…</option>
                {design.tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <button type="button" className="ss-btn-sm" disabled={!into} onClick={() => {
                const t = design.tables.find(x => x.id === into)
                done(addToTable(design, chosen, into), `Added ${cols(chosen.length)} to ${t.name}.`)
              }}>Add</button>
            </>
          )}
          <button type="button" className="ss-icon" aria-label="Clear picks" onClick={() => setPicked(new Set())}><X size={13} /></button>
        </div>
      )}

      {used.length > 0 && (
        <details className="sc-parked" open={showUsed} onToggle={e => setShowUsed(e.currentTarget.open)}>
          <summary>In tables <span className="sc-count">{used.length}</span> <span className="sc-hint">kept here; delete the table and they come back to the list</span></summary>
          <table className="dv-grid" aria-label="Items in tables">
            <thead><tr><th style={{ width: '30%' }}>Data item</th><th>Table</th><th>Column</th><th style={{ width: 54 }} /></tr></thead>
            <tbody>
              {[...used].sort((a, b) => tableAt(a) - tableAt(b)).map(it => (
                <tr key={it.id}>
                  <td>{it.name}{it.from && <div className="sc-from">from {it.from}</div>}</td>
                  <td>{design.tables.find(t => t.id === it.tableId)?.name}</td>
                  <td>{design.tables.find(t => t.id === it.tableId)?.columns.find(c => c.id === it.colId)?.name ?? ''}</td>
                  <td className="sc-rowbtns">
                    <button type="button" className="ss-icon" aria-label={`Use ${it.name || 'item'} again`} title="Back to the list, to use in another table (the table keeps its column)" onClick={() => commit(updateItem(design, it.id, { tableId: '' }))}><ArchiveRestore size={13} /></button>
                    <button type="button" className="ss-icon" aria-label={`Delete ${it.name || 'item'}`} onClick={() => commit(withScratch(design, { items: s.items.filter(i => i.id !== it.id) }))}><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      {parked.length > 0 && (
        <details className="sc-parked" open={showParked} onToggle={e => setShowParked(e.currentTarget.open)}>
          <summary>Parked <span className="sc-count">{parked.length}</span> <span className="sc-hint">set aside; each is listed in the document’s 2.1 as left out, with your reason</span></summary>
          <table className="dv-grid" aria-label="Parked items">
            <thead><tr><th style={{ width: '30%' }}>Data item</th><th>Why it was left out</th><th style={{ width: 54 }} /></tr></thead>
            <tbody>
              {parked.map(it => (
                <tr key={it.id}>
                  <td><input className="ss-in" value={it.name} aria-label="Parked item" onChange={e => put(it.id, { name: e.target.value })} /></td>
                  <td><input className="ss-in" value={it.reason} placeholder="e.g. derived from other data; out of scope (0.1)" aria-label={`Why ${it.name || 'it'} was left out`} onChange={e => put(it.id, { reason: e.target.value })} /></td>
                  <td className="sc-rowbtns">
                    <button type="button" className="ss-icon" aria-label={`Bring back ${it.name || 'item'}`} title="Bring it back to the list (and out of 2.1)" onClick={() => commit(parkItem(design, it.id, false))}><ArchiveRestore size={13} /></button>
                    <button type="button" className="ss-icon" aria-label="Delete parked item" onClick={() => commit(withScratch(parkItem(design, it.id, false), { items: s.items.filter(i => i.id !== it.id) }))}><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  )
}

function Sheet({ design, s, set, commit, say }) {
  const { headings, rows } = s.sheet
  const [name, setName] = useState('')
  const put = sheet => set({ sheet: { ...s.sheet, ...sheet } })
  const setCell = (r, c, v) => put({ rows: rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)) })
  const repeats = sheetRepeats(s.sheet)
  // Cells copied from a spreadsheet fill the grid from where they're pasted.
  const onPaste = (r, c) => e => {
    const text = e.clipboardData.getData('text/plain')
    if (!/[\t\n]/.test(text.replace(/\n+$/, ''))) return
    e.preventDefault()
    commit(withScratch(design, { sheet: pasteIntoSheet(s.sheet, r, c, text) }))
    say('Pasted into the sheet.')
  }
  const width = headings.length
  const repeated = repeats.reduce((n, m) => n + m.size, 0)
  return (
    <section className="sc-card" aria-label="Scratch sheet">
      <header>
        <h3>Scratch sheet</h3>
        <p>Type some headings and made-up rows (or paste cells from a spreadsheet) to see what the data looks like. Values that repeat are coloured: a repeated value usually belongs in a table of its own.</p>
      </header>
      <div className="dv-grid-wrap">
        <table className="dv-grid sc-sheet" aria-label="Scratch sheet">
          <thead>
            <tr>
              {headings.map((h, c) => (
                <th key={c}>
                  <span className="sc-headcell">
                    <input className="ss-in" value={h} placeholder={`heading ${c + 1}`} aria-label={`Heading ${c + 1}`} onPaste={onPaste(-1, c)} onChange={e => put({ headings: headings.map((x, j) => (j === c ? e.target.value : x)) })} />
                    <button type="button" className="ss-icon" aria-label={`Delete column ${c + 1}`} disabled={width === 1} onClick={() => put({ headings: headings.filter((_, j) => j !== c), rows: rows.map(r => r.filter((_, j) => j !== c)) })}><X size={12} /></button>
                  </span>
                </th>
              ))}
              <th><button type="button" className="ss-icon" aria-label="Add column" onClick={() => put({ headings: [...headings, ''], rows: rows.map(r => [...r, '']) })}><Plus size={13} /></button></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((v, c) => {
                  const rep = repeats[c]?.get(cellKey(v))
                  return (
                    <td key={c} className={rep ? `sc-rep sc-rep-${rep.n % 6}` : undefined} title={rep ? `“${v}” appears in ${rep.count} rows` : undefined}>
                      <span className="sc-cell">
                        <input className="ss-in" value={v} aria-label={`Row ${r + 1}, ${headings[c] || `column ${c + 1}`}`} onPaste={onPaste(r, c)} onChange={e => setCell(r, c, e.target.value)} />
                        {rep && <span className="sc-repn">×{rep.count}</span>}
                      </span>
                    </td>
                  )
                })}
                <td><button type="button" className="ss-icon" aria-label={`Delete row ${r + 1}`} disabled={rows.length === 1} onClick={() => put({ rows: rows.filter((_, i) => i !== r) })}><Trash2 size={12} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <span className="sc-tools">
          <button type="button" className="ss-btn-sm" onClick={() => put({ rows: [...rows, headings.map(() => '')] })}><Plus size={13} /> Add row</button>
          <button type="button" className="ss-btn-sm" title="A made-up shop tool list: one row per tool, with its cutter, holder and storage place. It repeats data on purpose, to normalize."
            onClick={() => {
              const blank = [...headings, ...rows.flat()].every(v => !String(v ?? '').trim())
              if (!blank && !window.confirm('Replace the sheet with the example tool list?')) return
              commit(withScratch(design, { sheet: exampleToolList() }))
              setName('tool_list')
              say('Loaded an example tool list. Look at the coloured repeats, then Turn into a table and open Normalization: the suggested dependencies show what to split out.')
            }}><Table2 size={13} /> Example: a tool list</button>
        </span>
      </div>
      {repeated > 0 && (
        <p className="sc-hint">
          Repeating: {repeats.map((m, c) => (m.size ? `${headings[c] || `column ${c + 1}`} (${m.size} value${m.size === 1 ? '' : 's'})` : null)).filter(Boolean).join(', ')}.
          Facts that repeat with these values (a phone with an owner, say) can move to their own table.
        </p>
      )}
      <div className="sc-tools">
        <button type="button" className="ss-btn-sm" onClick={() => {
          const add = sheetToItems(s.sheet)
          if (!add.length) return say('Type some headings first.')
          commit(withScratch(design, { items: [...s.items, ...add] }))
          say(`Sent ${add.length} heading${add.length === 1 ? '' : 's'} to Unsorted data, with types guessed from your rows.`)
        }}><ListPlus size={13} /> Send headings to Unsorted data</button>
        <span className="ss-sep" />
        <input className="ss-in sc-into" value={name} placeholder="table name" aria-label="New table name" onChange={e => setName(e.target.value)} />
        <button type="button" className="ss-btn-sm" onClick={() => {
          const r = sheetToTable(design, s.sheet, name.trim() || 'sheet')
          if (!r.table.columns.length) return say('Type some headings first.')
          commit(r.design)
          const n = r.table.rows.length
          say(`Made ${r.table.name}: ${cols(r.table.columns.length)} and ${n} sample row${n === 1 ? '' : 's'}. It is on the Diagram tab, ready to normalize.`)
        }}><Table2 size={13} /> Turn into a table</button>
      </div>
    </section>
  )
}

// What the document names that the design doesn't have yet (links.js docOnly): things with no
// table, and process-step attributes that aren't columns or Scratch items. Worked out fresh
// each time, so it is always what's missing now.
function FromDocument({ design, commit, say }) {
  const { things, attrs } = docOnly(design)
  if (!things.length && !attrs.length) return null
  const sendAttrs = list => {
    const r = sendToScratch(design, list)
    commit(r.design)
    say(`Added ${r.added} item${r.added === 1 ? '' : 's'} to Unsorted data, grouped by the thing each describes.`)
  }
  const makeFor = name => {
    const r = makeTable(design, [], name)
    commit(r.design)
    say(`Made ${r.table.name}. It is on the Diagram tab; the document's rows for it now follow its name.`)
  }
  return (
    <section className="sc-card" aria-label="From the document">
      <header>
        <h3><FileText size={14} /> From the document <span className="sc-count">{things.length + attrs.length}</span></h3>
        <p>Named in the document but not in the design yet. Make the table, or send the data to Unsorted data to sort first.</p>
      </header>
      {things.length > 0 && (
        <ul className="sc-fromdoc">
          {things.map(t => (
            <li key={t.name}>
              <b>{t.name}</b> <span className="sc-from">{t.from}{t.inScratch ? ' · has a group in Unsorted data' : ''}</span>
              <button type="button" className="ss-btn-sm" onClick={() => makeFor(t.name)}><Table2 size={13} /> Make the table</button>
            </li>
          ))}
        </ul>
      )}
      {attrs.length > 0 && (
        <>
          <ul className="sc-fromdoc">
            {attrs.map(a => (
              <li key={`${a.group}|${a.name}`}>
                {a.name} <span className="sc-from">of {a.group || '?'} · {a.from}</span>
                <button type="button" className="ss-btn-sm" onClick={() => sendAttrs([a])}><ListPlus size={13} /> To Unsorted data</button>
              </li>
            ))}
          </ul>
          {attrs.length > 1 && <button type="button" className="ss-btn-sm" onClick={() => sendAttrs(attrs)}><ListPlus size={13} /> Send all {attrs.length}</button>}
        </>
      )}
    </section>
  )
}

export default function ScratchView({ design, commit, commitTyping }) {
  const s = scratchOf(design)
  const [msg, setMsg] = useState('')
  const set = patch => commitTyping(withScratch(design, patch))
  const props = { design, s, set, commit, commitTyping, say: setMsg }
  return (
    <div className="sc-root">
      <div className="ss-pane-bar">
        <strong>Scratch</strong>
        <span className="sc-hint">Think here before you have tables. Items follow the tables and columns they become; parked items are listed in the document (2.1) as left out.</span>
        {msg && <span className="sc-msg" role="status">{msg}</span>}
      </div>
      <div className="sc-body">
        <ItemsList {...props} />
        <div className="sc-side">
          <FromDocument {...props} />
          <Sheet {...props} />
          <section className="sc-card" aria-label="Notes">
            <header><h3>Notes</h3></header>
            <textarea className="ss-in sc-notes" value={s.notes} rows={8} placeholder="Anything: what the data is for, questions to ask, ideas to try." aria-label="Notes"
              onChange={e => set({ notes: e.target.value })} />
          </section>
        </div>
      </div>
    </div>
  )
}
