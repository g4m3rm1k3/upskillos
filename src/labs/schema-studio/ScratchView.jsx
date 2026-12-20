// The Scratch tab: somewhere to think before there are tables. Jot down data items with a
// type in any order, sort them into groups, and make tables from them; or type a small sheet
// of made-up rows; or just write notes. All of it is saved with the project (scratch.js).
import { useState } from 'react'
import { ArrowDownAZ, Layers, ListPlus, Plus, Table2, Trash2, X } from 'lucide-react'
import { TYPES } from './model.js'
import { addToTable, groupsOf, makeTable, makeTablesFromGroups, newItem, scratchOf, sheetToItems, sheetToTable, withScratch } from './scratch.js'

function ItemsList({ design, s, set, commit, say }) {
  const [picked, setPicked] = useState(() => new Set())
  const [into, setInto] = useState('')
  const items = s.items
  const groups = groupsOf(items)
  const chosen = items.filter(i => picked.has(i.id))
  const put = (id, patch) => set({ items: items.map(i => (i.id === id ? { ...i, ...patch } : i)) })
  const pick = (id, on) => setPicked(p => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n })
  const done = (d, text) => { commit(d); setPicked(new Set()); say(text) }
  const cols = n => `${n} column${n === 1 ? '' : 's'}`
  const byGroup = (a, b) => {
    const ga = String(a.group || '').trim().toLowerCase(); const gb = String(b.group || '').trim().toLowerCase()
    return ga === gb ? 0 : !ga ? 1 : !gb ? -1 : ga < gb ? -1 : 1
  }
  return (
    <section className="sc-card sc-items" aria-label="Unsorted data">
      <header>
        <h3>Unsorted data <span className="sc-count">{items.length}</span></h3>
        <p>Every piece of data you think you’ll need, in any order: a name, a type, an example. Give items the same <b>group</b> to sort them into a table.</p>
      </header>
      <div className="sc-tools">
        <button type="button" className="ss-btn-sm" onClick={() => commit(withScratch(design, { items: [...items].sort(byGroup) }))} disabled={items.length < 2}><Layers size={13} /> Sort by group</button>
        <button type="button" className="ss-btn-sm" onClick={() => commit(withScratch(design, { items: [...items].sort((a, b) => a.name.localeCompare(b.name)) }))} disabled={items.length < 2}><ArrowDownAZ size={13} /> Sort by name</button>
        <span className="ss-sep" />
        <button type="button" className="ss-btn-sm ss-primary" disabled={!groups.length}
          title={groups.map(g => `${g.name}: ${g.items.map(i => i.name || '?').join(', ')}`).join('\n')}
          onClick={() => { const r = makeTablesFromGroups(design); done(r.design, `Made ${r.tables.map(t => `${t.name} (${cols(t.columns.length)})`).join(', ')}. They are on the Diagram tab.`) }}>
          <Table2 size={13} /> Make a table from each group{groups.length ? ` (${groups.length})` : ''}
        </button>
      </div>
      <div className="dv-grid-wrap">
        <table className="dv-grid sc-grid" aria-label="Unsorted data items">
          <thead><tr><th style={{ width: 26 }}><input type="checkbox" aria-label="Pick all" checked={items.length > 0 && chosen.length === items.length} onChange={e => setPicked(new Set(e.target.checked ? items.map(i => i.id) : []))} /></th>
            <th>Data item</th><th style={{ width: 130 }}>Type</th><th>Example</th><th>Note</th><th style={{ width: 130 }}>Group</th><th /></tr></thead>
          <tbody>
            {items.map((it, k) => (
              <tr key={it.id} className={picked.has(it.id) ? 'is-picked' : ''}>
                <td><input type="checkbox" aria-label={`Pick ${it.name || 'item'}`} checked={picked.has(it.id)} onChange={e => pick(it.id, e.target.checked)} /></td>
                <td><input className="ss-in" value={it.name} placeholder="e.g. owner phone" aria-label="Data item" autoFocus={k === items.length - 1 && !it.name}
                  onChange={e => put(it.id, { name: e.target.value })}
                  onKeyDown={e => { if (e.key === 'Enter' && k === items.length - 1) commit(withScratch(design, { items: [...items, newItem({ group: it.group })] })) }} /></td>
                <td><select className="ss-in" value={TYPES.includes(it.type) ? it.type : 'TEXT'} aria-label="Type" onChange={e => put(it.id, { type: e.target.value })}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></td>
                <td><input className="ss-in" value={it.example} placeholder="e.g. 555-0101" aria-label="Example" onChange={e => put(it.id, { example: e.target.value })} /></td>
                <td><input className="ss-in" value={it.note} aria-label="Note" onChange={e => put(it.id, { note: e.target.value })} /></td>
                <td><input className="ss-in" value={it.group} list="sc-groups" placeholder="e.g. Owner" aria-label="Group" onChange={e => put(it.id, { group: e.target.value })} /></td>
                <td><button type="button" className="ss-icon" aria-label="Delete item" onClick={() => commit(withScratch(design, { items: items.filter(i => i.id !== it.id) }))}><Trash2 size={13} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <datalist id="sc-groups">{groups.map(g => <option key={g.name} value={g.name} />)}</datalist>
        <button type="button" className="ss-btn-sm" onClick={() => commit(withScratch(design, { items: [...items, newItem()] }))}><Plus size={13} /> Add data item</button>
      </div>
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
    </section>
  )
}

function Sheet({ design, s, set, commit, say }) {
  const { headings, rows } = s.sheet
  const [name, setName] = useState('')
  const put = sheet => set({ sheet: { ...s.sheet, ...sheet } })
  const setCell = (r, c, v) => put({ rows: rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)) })
  const width = headings.length
  return (
    <section className="sc-card" aria-label="Scratch sheet">
      <header>
        <h3>Scratch sheet</h3>
        <p>Type some headings and made-up rows to see what the data looks like. Rows that repeat a value hint at a separate table.</p>
      </header>
      <div className="dv-grid-wrap">
        <table className="dv-grid sc-sheet" aria-label="Scratch sheet">
          <thead>
            <tr>
              {headings.map((h, c) => (
                <th key={c}>
                  <span className="sc-headcell">
                    <input className="ss-in" value={h} placeholder={`heading ${c + 1}`} aria-label={`Heading ${c + 1}`} onChange={e => put({ headings: headings.map((x, j) => (j === c ? e.target.value : x)) })} />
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
                {row.map((v, c) => <td key={c}><input className="ss-in" value={v} aria-label={`Row ${r + 1}, ${headings[c] || `column ${c + 1}`}`} onChange={e => setCell(r, c, e.target.value)} /></td>)}
                <td><button type="button" className="ss-icon" aria-label={`Delete row ${r + 1}`} disabled={rows.length === 1} onClick={() => put({ rows: rows.filter((_, i) => i !== r) })}><Trash2 size={12} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="ss-btn-sm" onClick={() => put({ rows: [...rows, headings.map(() => '')] })}><Plus size={13} /> Add row</button>
      </div>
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
          say(`Made ${r.table.name}: ${r.table.columns.length} column${r.table.columns.length === 1 ? '' : 's'} and ${n} sample row${n === 1 ? '' : 's'}. It is on the Diagram tab, ready to normalize.`)
        }}><Table2 size={13} /> Turn into a table</button>
      </div>
    </section>
  )
}

export default function ScratchView({ design, commit, commitTyping }) {
  const s = scratchOf(design)
  const [msg, setMsg] = useState('')
  const set = patch => commitTyping(withScratch(design, patch))
  const props = { design, s, set, commit, say: setMsg }
  return (
    <div className="sc-root">
      <div className="ss-pane-bar">
        <strong>Scratch</strong>
        <span className="sc-hint">Think here before you have tables. Nothing on this tab goes into the SQL or the document.</span>
        {msg && <span className="sc-msg" role="status">{msg}</span>}
      </div>
      <div className="sc-body">
        <ItemsList {...props} />
        <div className="sc-side">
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
