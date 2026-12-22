import { describe, expect, it } from 'vitest'
import { createDatabase, introspectSchema } from '../db-shared/dbEngine.js'
import { designFromSchema, renameTable } from './model.js'
import { docDataOf } from './docs.js'
import { fillFromDesign, syncDesign } from './links.js'
import { setTableAnswer, tableClues, walkTables } from './walk.js'

async function designOf(sql) {
  const db = await createDatabase(sql)
  const d = designFromSchema(introspectSchema(db))
  db.close()
  return d
}
const SQL = `
CREATE TABLE vendor (vendor_id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE tool (tool_id INTEGER PRIMARY KEY, vendor_id INTEGER NOT NULL REFERENCES vendor(vendor_id), parent_id INTEGER REFERENCES tool(tool_id));
CREATE TABLE drill (tool_id INTEGER PRIMARY KEY REFERENCES tool(tool_id), point_angle REAL);
CREATE TABLE kit (kit_id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE kit_tool (kit_id INTEGER REFERENCES kit(kit_id), tool_id INTEGER REFERENCES tool(tool_id), PRIMARY KEY (kit_id, tool_id));
CREATE TABLE note (text TEXT);`
const T = (d, name) => d.tables.find(t => t.name === name)
const kinds = (d, name) => tableClues(d, T(d, name)).map(c => c.kind)

describe('the table walk', () => {
  it('starts with tables that point at nothing, then what hangs off them', async () => {
    const d = await designOf(SQL)
    const order = walkTables(d).map(x => x.table.name)
    expect(order.indexOf('vendor')).toBeLessThan(order.indexOf('tool'))
    expect(order.indexOf('tool')).toBeLessThan(order.indexOf('drill'))
    expect(order.indexOf('kit')).toBeLessThan(order.indexOf('kit_tool'))
    expect(order.indexOf('tool')).toBeLessThan(order.indexOf('kit_tool'))
  })

  it('names the pattern each table’s keys make', async () => {
    const d = await designOf(SQL)
    expect(kinds(d, 'drill')).toContain('subtype')
    expect(kinds(d, 'drill')).not.toContain('child')
    expect(kinds(d, 'kit_tool')).toContain('junction')
    expect(kinds(d, 'tool')).toEqual(expect.arrayContaining(['child', 'parent', 'tree']))
    expect(kinds(d, 'vendor')).toContain('lookup')
    expect(kinds(d, 'note')).toEqual(expect.arrayContaining(['nokey', 'alone']))
  })

  it('writes answers into the linked document rows, with or without a fill first', async () => {
    let d = await designOf(SQL)
    const id = T(d, 'tool').id
    d = setTableAnswer(d, id, 'meaning', 'One cutter in the library')
    d = setTableAnswer(d, id, 'reason', 'Programs pick tools from it')
    let doc = docDataOf(d)
    expect(doc.glossary).toEqual([{ term: 'tool', meaning: 'One cutter in the library', aka: '', link: { t: id } }])
    expect(doc.candidates[0]).toMatchObject({ candidate: 'tool', decision: 'Entity', reason: 'Programs pick tools from it' })
    expect(walkTables(d).find(x => x.table.id === id).done).toBe(true)
    // A later fill doesn't add a second row for it.
    d = fillFromDesign(d).design
    doc = docDataOf(d)
    expect(doc.glossary.filter(r => r.link?.t === id)).toHaveLength(1)
    // Answering after the fill writes to the filled row.
    const kt = T(d, 'kit_tool').id
    d = setTableAnswer(d, kt, 'reason', 'A kit holds many tools; a tool is in many kits')
    expect(docDataOf(d).candidates.filter(r => r.link?.t === kt)).toEqual([expect.objectContaining({ decision: 'Entity (junction)', reason: 'A kit holds many tools; a tool is in many kits' })])
  })

  it('keeps the answers when the table is renamed', async () => {
    let d = await designOf(SQL)
    const id = T(d, 'tool').id
    d = setTableAnswer(d, id, 'meaning', 'One cutter')
    d = syncDesign(d, renameTable(d, id, 'cutter'))
    const row = walkTables(d).find(x => x.table.id === id)
    expect(row.table.name).toBe('cutter')
    expect(row.meaning).toBe('One cutter')
    expect(docDataOf(d).glossary[0].term).toBe('cutter')
  })

  it('leaves out tables left out of the document', async () => {
    let d = await designOf(SQL)
    d = { ...d, docData: { ...docDataOf(d), excludeTables: ['note'] } }
    expect(walkTables(d).map(x => x.table.name)).not.toContain('note')
  })
})
