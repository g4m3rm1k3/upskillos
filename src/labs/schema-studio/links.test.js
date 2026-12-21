import { describe, expect, it } from 'vitest'
import { createDatabase, introspectSchema, openDatabaseFile, runSqlScript } from '../db-shared/dbEngine.js'
import { designFromSchema, designSql, removeColumn, renameTable, updateColumn } from './model.js'
import { docDataOf } from './docs.js'
import { docOnly, fillFromDesign, syncDesign } from './links.js'
import { makeTable, newItem, scratchOf } from './scratch.js'

async function designOf(sql) {
  const db = await createDatabase(sql)
  const d = designFromSchema(introspectSchema(db))
  db.close()
  return d
}
const SQL = `
CREATE TABLE owner (owner_id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT);
CREATE TABLE pet (
  pet_id INTEGER PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES owner(owner_id),
  weight REAL CHECK (weight > 0)
);`
const T = (d, name) => d.tables.find(t => t.name === name)
// An edit as the app makes it: the change, then syncDesign from the design before it.
const edit = (d, fn) => syncDesign(d, fn(d))
const data = d => docDataOf(d)

describe('starting from a database', () => {
  it('fills the document with what the tables already say', async () => {
    const { design, added } = fillFromDesign(await designOf(SQL), { name: 'clinic' })
    expect(added).toEqual({ candidates: 2, glossary: 2, rules: 3 })
    const doc = data(design)
    expect(doc.header.name).toBe('clinic')
    expect(doc.candidates.map(c => [c.candidate, c.decision])).toEqual([['owner', 'Entity'], ['pet', 'Entity']])
    expect(doc.rules.map(r => [r.type, r.where])).toEqual([
      ['Mandatory one-to-many', 'Foreign key'], ['Uniqueness', 'UNIQUE constraint'], ['Validation', 'CHECK constraint']])
    expect(doc.rules[0].text).toContain('Each pet must belong to one owner')
    // A second fill adds nothing.
    expect(fillFromDesign(design).added).toEqual({ candidates: 0, glossary: 0, rules: 0 })
  })

  it('opens a database file, BLOB keys and all, and its SQL runs again', async () => {
    const src = await createDatabase(`CREATE TABLE tool (id BLOB PRIMARY KEY, name TEXT);
      INSERT INTO tool VALUES (X'00ff10', 'end mill');`)
    const bytes = src.export()
    src.close()
    const db = await openDatabaseFile(bytes)
    const d = designFromSchema(introspectSchema(db))
    db.close()
    expect(T(d, 'tool').rows).toEqual([["X'00ff10'", 'end mill']])
    const again = await createDatabase()
    expect(runSqlScript(again, designSql(d)).ok).toBe(true)
    expect(again.exec('SELECT hex(id) FROM tool')[0].values[0][0]).toBe('00FF10')
    again.close()
    await expect(openDatabaseFile(new TextEncoder().encode('not a database'))).rejects.toThrow('isn’t a SQLite')
  })
})

describe('one name everywhere', () => {
  it('a table renamed in the design is renamed in the document', async () => {
    let d = fillFromDesign(await designOf(SQL)).design
    d = { ...d, docData: { ...d.docData, trace: [{ item: 'UR-01', how: '', where: 'owner.email, pet' }], excludeTables: ['owner'] } }
    d = edit(d, x => renameTable(x, T(x, 'owner').id, 'client'))
    const doc = data(d)
    expect(doc.glossary.map(g => g.term)).toEqual(['client', 'pet'])
    expect(doc.candidates[0].candidate).toBe('client')
    expect(doc.rules[0].text).toContain('Each pet must belong to one client')
    expect(doc.trace[0].where).toBe('client.email, pet')
    expect(doc.excludeTables).toEqual(['client'])
  })

  it('a name typed in the document renames the table', async () => {
    let d = fillFromDesign(await designOf(SQL)).design
    d = edit(d, x => ({ ...x, docData: { ...x.docData, glossary: x.docData.glossary.map(g => (g.term === 'pet' ? { ...g, term: 'animal' } : g)) } }))
    expect(d.tables.map(t => t.name)).toEqual(['owner', 'animal'])
    expect(data(d).candidates[1].candidate).toBe('animal')
    expect(data(d).rules[0].text).toContain('Each animal must belong')
  })

  it('process steps link to the table they name, and follow it', async () => {
    let d = await designOf(SQL)
    const steps = [{ text: 'Register the owner', touches: [{ thing: 'Owners', crud: ['C'] }] }]
    d = edit(d, x => ({ ...x, docData: { processes: [{ name: 'Sign up', steps }] } }))
    expect(data(d).processes[0].steps[0].touches[0]).toMatchObject({ thing: 'Owners', tableId: T(d, 'owner').id })
    d = edit(d, x => renameTable(x, T(x, 'owner').id, 'client'))
    expect(data(d).processes[0].steps[0].touches[0].thing).toBe('client')
  })

  it('keeps an edited rule, and drops a generated one whose constraint went', async () => {
    let d = fillFromDesign(await designOf(SQL)).design
    d = edit(d, x => ({ ...x, docData: { ...x.docData, rules: x.docData.rules.map((r, i) => (i === 2 ? { ...r, text: 'Weights are in kg and positive.' } : r)) } }))
    expect(data(d).rules[2].edited).toBe(true)
    d = edit(d, x => updateColumn(x, T(x, 'owner').id, T(x, 'owner').columns.find(c => c.name === 'email').id, { unique: false }))
    expect(data(d).rules.map(r => r.type)).toEqual(['Mandatory one-to-many', 'Validation'])
    d = edit(d, x => updateColumn(x, T(x, 'pet').id, T(x, 'pet').columns.find(c => c.name === 'weight').id, { check: '' }))
    expect(data(d).rules[1]).toMatchObject({ text: 'Weights are in kg and positive.' })
    expect(data(d).rules[1].auto).toBeUndefined()
  })

  it('Scratch items follow the column they became', async () => {
    let d = { tables: [], scratch: { items: [newItem({ name: 'owner phone', group: 'Owner' })] } }
    d = makeTable(d, scratchOf(d).items, 'owner').design
    const t = T(d, 'owner')
    const c = t.columns.find(x => x.name === 'owner_phone')
    d = edit(d, x => updateColumn(x, t.id, c.id, { name: 'phone' }))
    expect(scratchOf(d).items[0]).toMatchObject({ name: 'phone', tableId: t.id, colId: c.id })
    d = edit(d, x => removeColumn(x, t.id, c.id))
    expect(scratchOf(d).items[0]).toMatchObject({ tableId: '', colId: '' })
  })

  it('changes nothing when nothing needs it', async () => {
    const d = syncDesign(null, fillFromDesign(await designOf(SQL)).design)
    const moved = { ...d, tables: d.tables.map(t => ({ ...t, x: t.x + 5 })) }
    expect(syncDesign(d, moved)).toBe(moved)
  })
})

describe('the document, not yet in the design', () => {
  it('lists entities with no table and attributes that are not columns', async () => {
    const d = { ...(await designOf(SQL)), docData: {
      candidates: [{ candidate: 'Visit', decision: 'Entity' }, { candidate: 'Owner', decision: 'Entity' }],
      processes: [{ name: 'Book', steps: [{ text: 'Book a visit', touches: [{ thing: 'Visit', crud: ['C'] }], attrs: 'date, reason' },
        { text: 'Update owner', touches: [{ thing: 'owner', crud: ['U'] }], attrs: 'email, phone' }] }],
    } }
    const r = docOnly(d)
    expect(r.things.map(t => t.name)).toEqual(['Visit'])
    expect(r.attrs.map(a => `${a.group}.${a.name}`)).toEqual(['Visit.date', 'Visit.reason', 'owner.phone'])
  })
})

describe('reading SQL back', () => {
  it('finds a CHECK however the statement is laid out', async () => {
    const d = await designOf(`CREATE TABLE item (id INTEGER PRIMARY KEY, qty INTEGER CHECK (qty > 0), "unit price" REAL CHECK ("unit price" >= 0), note TEXT);`)
    expect(T(d, 'item').columns.map(c => c.check)).toEqual(['', 'qty > 0', '"unit price" >= 0', ''])
  })

  it('builds with foreign key checks off when the design says so', async () => {
    const d = { ...(await designOf(SQL)), foreignKeys: false }
    T(d, 'pet').rows = [['1', '99', '3']] // owner 99 isn't there
    expect(designSql(d)).toMatch(/^PRAGMA foreign_keys = OFF;/)
    const off = await createDatabase('', { foreignKeys: false })
    expect(runSqlScript(off, designSql(d)).ok).toBe(true)
    off.close()
    const on = await createDatabase()
    expect(runSqlScript(on, designSql({ ...d, foreignKeys: undefined })).ok).toBe(false)
    on.close()
  })
})

describe('subtype tables', () => {
  it('words a key that is also a foreign key as a subtype', async () => {
    const d = await designOf(`CREATE TABLE holder (id INTEGER PRIMARY KEY, name TEXT);
      CREATE TABLE boring_holder (id INTEGER PRIMARY KEY REFERENCES holder(id), min_bore REAL);`)
    const r = fillFromDesign(d).design.docData.rules[0]
    expect(r).toMatchObject({ type: 'One-to-one', where: 'Foreign key' })
    expect(r.text).toMatch(/^Every boring_holder is also a holder/)
  })
})

describe('retyping a linked name', () => {
  it('keeps the link while the name is blank, then renames the table', async () => {
    let d = fillFromDesign(await designOf(SQL)).design
    const setTerm = term => x => ({ ...x, docData: { ...x.docData, glossary: x.docData.glossary.map((g, i) => (i === 1 ? { ...g, term } : g)) } })
    d = edit(d, setTerm(''))
    expect(d.tables.map(t => t.name)).toEqual(['owner', 'pet'])
    expect(data(d).glossary[1].link).toBeTruthy()
    d = edit(d, setTerm('animal'))
    expect(d.tables.map(t => t.name)).toEqual(['owner', 'animal'])
  })
})

describe('seed scripts follow renames', () => {
  it('rewrites identifiers, not strings or comments, even when the name was cleared first', async () => {
    let d = await designOf(SQL)
    d = { ...d, seeds: [{ id: 's', name: 'seed.sql', on: true, sql: "-- pet rows\nINSERT INTO pet (pet_id, owner_id, weight) VALUES (1, 1, 2); SELECT 'pet' FROM \"pet\";" }] }
    const pet = T(d, 'pet')
    d = edit(d, x => renameTable(x, pet.id, ''))
    expect(T(d, '').wasNamed).toBe('pet')
    d = edit(d, x => renameTable(x, pet.id, 'animal'))
    expect(d.seeds[0].sql).toBe("-- pet rows\nINSERT INTO animal (animal_id, owner_id, weight) VALUES (1, 1, 2); SELECT 'pet' FROM \"animal\";")
    expect(T(d, 'animal').wasNamed).toBeUndefined()
    const w = T(d, 'animal').columns.find(c => c.name === 'weight')
    d = edit(d, x => updateColumn(x, w.tableId ?? T(x, 'animal').id, w.id, { name: 'weight_kg' }))
    expect(d.seeds[0].sql).toContain('(animal_id, owner_id, weight_kg)')
    // owner_id is in two tables: renaming one leaves the script alone.
    const oid = T(d, 'animal').columns.find(c => c.name === 'owner_id')
    d = edit(d, x => updateColumn(x, T(x, 'animal').id, oid.id, { name: 'keeper_id' }))
    expect(d.seeds[0].sql).toContain('owner_id')
  })
})
