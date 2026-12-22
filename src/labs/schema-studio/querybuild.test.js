import { describe, expect, it } from 'vitest'
import { createDatabase, introspectSchema, runSqlScript } from '../db-shared/dbEngine.js'
import { designFromSchema, designSql, renameTable } from './model.js'
import { addCondition, addJoin, buildQuery, emptyQuery, joinOptions, queryRecipes, queryWarnings, removeNode, rowMeaning, rowsAsJson, stepCountSql } from './querybuild.js'

const SQL = `
CREATE TABLE vendor (vendor_id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE tool (tool_id INTEGER PRIMARY KEY, vendor_id INTEGER REFERENCES vendor(vendor_id), dia REAL, parent_id INTEGER REFERENCES tool(tool_id));
INSERT INTO vendor VALUES (1, 'Apex'), (2, 'Ridge'), (3, 'Unused');
INSERT INTO tool VALUES (10, 1, 0.5, NULL), (11, 1, 0.25, 10), (12, 2, 1.0, NULL), (13, NULL, 0.125, NULL);`
async function setup() {
  const db = await createDatabase(SQL)
  const d = designFromSchema(introspectSchema(db))
  return { db, d }
}
const T = (d, n) => d.tables.find(t => t.name === n)
const C = (d, t, c) => T(d, t).columns.find(x => x.name === c).id
const run = (db, sql) => { const r = runSqlScript(db, sql); expect(r.ok, JSON.stringify(r.error)).toBe(true); return r.results.at(-1).values }

describe('building a query', () => {
  it('starts as SELECT * from one table, explained line by line', async () => {
    const { d } = await setup()
    const { sql, lines } = buildQuery(d, emptyQuery(T(d, 'tool').id))
    expect(sql).toBe('SELECT *\nFROM tool\nLIMIT 100;')
    expect(lines.map(l => l.why)[1]).toBe('Start with the rows of tool.')
  })

  it('offers the joins the foreign keys allow, both ways, and the self-link both ways', async () => {
    const { d } = await setup()
    const q = emptyQuery(T(d, 'tool').id)
    const labels = joinOptions(d, q).map(o => o.label)
    expect(labels).toEqual(expect.arrayContaining(['tool → vendor', 'tool → tool', 'tool ← tool']))
    expect(joinOptions(d, emptyQuery(T(d, 'vendor').id)).map(o => o.label)).toEqual(['vendor ← tool'])
  })

  it('writes joins that run, INNER dropping and LEFT keeping rows with no match', async () => {
    const { db, d } = await setup()
    let q = emptyQuery(T(d, 'tool').id)
    const toVendor = joinOptions(d, q).find(o => o.label === 'tool → vendor')
    const inner = addJoin(d, q, toVendor)
    const n1 = inner.nodes[1].id
    q = { ...inner, fields: [{ node: 'n0', col: C(d, 'tool', 'tool_id') }, { node: n1, col: C(d, 'vendor', 'name') }], order: [{ node: 'n0', col: C(d, 'tool', 'tool_id') }] }
    const a = buildQuery(d, q)
    expect(a.sql).toContain('INNER JOIN vendor ON tool.vendor_id = vendor.vendor_id')
    expect(run(db, a.sql)).toEqual([[10, 'Apex'], [11, 'Apex'], [12, 'Ridge']])
    const left = { ...q, nodes: q.nodes.map(n => (n.join ? { ...n, join: { ...n.join, kind: 'LEFT' } } : n)) }
    expect(run(db, buildQuery(d, left).sql)).toEqual([[10, 'Apex'], [11, 'Apex'], [12, 'Ridge'], [13, null]])
    expect(buildQuery(d, left).lines[2].why).toContain('LEFT JOIN')
  })

  it('joins a table to itself with a second name, and explains the fan-out', async () => {
    const { db, d } = await setup()
    let q = emptyQuery(T(d, 'tool').id)
    q = addJoin(d, q, joinOptions(d, q).find(o => o.label === 'tool ← tool'))
    const { sql, lines } = buildQuery(d, q)
    expect(sql).toContain('INNER JOIN tool AS tool_2 ON tool_2.parent_id = tool.tool_id')
    expect(lines[2].why).toContain('once per tool_2 row')
    expect(run(db, sql)).toHaveLength(1)
  })

  it('filters, sorts, and quotes values by type', async () => {
    const { db, d } = await setup()
    let q = emptyQuery(T(d, 'tool').id)
    q = addCondition(q, 'n0', C(d, 'tool', 'dia'))
    q = { ...q, where: [{ ...q.where[0], op: '<', value: '0.6' }], order: [{ node: 'n0', col: C(d, 'tool', 'dia'), desc: true }], fields: [{ node: 'n0', col: C(d, 'tool', 'tool_id') }] }
    q = addCondition(q, 'n0', C(d, 'tool', 'vendor_id'))
    q = { ...q, where: [q.where[0], { ...q.where[1], op: 'IS NOT NULL' }] }
    const { sql } = buildQuery(d, q)
    expect(sql).toBe('SELECT tool_id\nFROM tool\nWHERE dia < 0.6\n  AND vendor_id IS NOT NULL\nORDER BY dia DESC\nLIMIT 100;')
    expect(run(db, sql)).toEqual([[10], [11]])
    // A condition with no value yet is left out rather than written half done.
    expect(buildQuery(d, addCondition(q, 'n0', C(d, 'tool', 'dia'))).sql).toBe(sql)
  })

  it('follows renames, and removing a table removes what hangs off it', async () => {
    const { d } = await setup()
    let q = emptyQuery(T(d, 'tool').id)
    q = addJoin(d, q, joinOptions(d, q).find(o => o.label === 'tool → vendor'))
    const n1 = q.nodes[1].id
    q = { ...q, fields: [{ node: n1, col: C(d, 'vendor', 'name') }] }
    const d2 = renameTable(d, T(d, 'vendor').id, 'maker')
    expect(buildQuery(d2, q).sql).toContain('INNER JOIN maker ON tool.maker_id = maker.maker_id')
    const q2 = removeNode(q, n1)
    expect(q2.nodes).toHaveLength(1)
    expect(q2.fields).toEqual([])
  })

  it('quotes names that need it', async () => {
    const db = await createDatabase('CREATE TABLE "Order" ("Update" INTEGER PRIMARY KEY);')
    const d = designFromSchema(introspectSchema(db))
    const q = { ...emptyQuery(d.tables[0].id), fields: [{ node: 'n0', col: d.tables[0].columns[0].id }] }
    const { sql } = buildQuery(d, q)
    expect(sql).toBe('SELECT "Update"\nFROM "Order"\nLIMIT 100;')
    expect(designSql(d)).toContain('"Order"')
    expect(runSqlScript(db, sql).ok).toBe(true)
  })
  it('says a 1 : 1 link (a subtype) repeats no rows', async () => {
    const db = await createDatabase('CREATE TABLE tool (tool_id INTEGER PRIMARY KEY); CREATE TABLE drill (tool_id INTEGER PRIMARY KEY REFERENCES tool(tool_id), angle REAL);')
    const d = designFromSchema(introspectSchema(db))
    let q = emptyQuery(d.tables.find(t => t.name === 'tool').id)
    q = addJoin(d, q, joinOptions(d, q).find(o => o.label === 'tool ← drill'))
    expect(buildQuery(d, q).lines[2].why).toContain('a 1 : 1 link, so no row repeats')
  })
})

describe('example queries', () => {
  const SHOP = `
CREATE TABLE maker (maker_id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE item (item_id INTEGER PRIMARY KEY, name TEXT, maker_id INTEGER REFERENCES maker(maker_id));
CREATE TABLE tool (item_id INTEGER PRIMARY KEY REFERENCES item(item_id), number INTEGER);
CREATE TABLE drill (item_id INTEGER PRIMARY KEY REFERENCES tool(item_id), point_angle REAL);
INSERT INTO maker VALUES (1, 'Apex'), (2, 'Ridge'), (3, 'Unused');
INSERT INTO item VALUES (1, 'Drill 6', 1), (2, 'Drill 8', NULL), (3, 'Mill 10', 2);
INSERT INTO tool VALUES (1, 11), (2, 12), (3, 13);
INSERT INTO drill VALUES (1, 118), (2, 135);`
  it('makes examples that run, from the keys of the table you start at', async () => {
    const db = await createDatabase(SHOP)
    const d = designFromSchema(introspectSchema(db))
    const id = n => d.tables.find(t => t.name === n).id
    const recipes = Object.fromEntries(queryRecipes(d, id('drill')).map(r => [r.id, r]))
    // A subtype put back together up its chain: drill → tool → item.
    const whole = buildQuery(d, recipes.whole.q).sql
    expect(whole).toContain('INNER JOIN tool ON drill.item_id = tool.item_id')
    expect(whole).toContain('INNER JOIN item ON tool.item_id = item.item_id')
    expect(run(db, whole)).toEqual([[1, 118, 11, 'Drill 6', 1], [2, 135, 12, 'Drill 8', null]])
    expect(recipes.whole.teaches).toContain('drill is a kind of tool, which is a kind of item')

    const m = Object.fromEntries(queryRecipes(d, id('maker')).map(r => [r.id, r]))
    expect(run(db, buildQuery(d, m.orphans.q).sql)).toEqual([[3, 'Unused']])
    expect(run(db, buildQuery(d, m.children.q).sql)).toHaveLength(2)
    expect(run(db, buildQuery(d, m.find.q).sql).map(r => r[1])).toEqual(['Apex'])

    const i = Object.fromEntries(queryRecipes(d, id('item')).map(r => [r.id, r]))
    expect(run(db, buildQuery(d, i.lookups.q).sql)).toEqual([[1, 'Drill 6', 'Apex'], [2, 'Drill 8', null], [3, 'Mill 10', 'Ridge']])
  })
})

describe('rows as JSON', () => {
  it('makes an object per row, keeps repeated names apart, writes BLOBs as hex', () => {
    const rows = rowsAsJson(['ID', 'Name', 'ID', 'Empty'], [[new Uint8Array([1, 255]), 'Apex', 7, null]], [0, 1, 2])
    expect(rows).toEqual([{ ID: "X'01ff'", Name: 'Apex', 'ID.2': 7 }])
  })
})

describe('seeing what a query does', () => {
  const SHOP = `
CREATE TABLE supplier (supplier_id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE item (item_id INTEGER PRIMARY KEY, supplier_id INTEGER REFERENCES supplier(supplier_id), name TEXT);
CREATE TABLE po (po_id INTEGER PRIMARY KEY, supplier_id INTEGER REFERENCES supplier(supplier_id));
INSERT INTO supplier VALUES (1, 'Apex'), (2, 'Ridge');
INSERT INTO item VALUES (1, 1, 'a'), (2, 1, 'b'), (3, 1, 'c'), (4, 2, 'd');
INSERT INTO po VALUES (1, 1), (2, 1);`
  const opt = (d, q, label) => joinOptions(d, q).find(o => o.label === label)
  it('counts the rows after each step, says what a row is, and warns about a join taken twice', async () => {
    const db = await createDatabase(SHOP)
    const d = designFromSchema(introspectSchema(db))
    let q = emptyQuery(d.tables.find(t => t.name === 'supplier').id)
    q = addJoin(d, q, opt(d, q, 'supplier ← item'))
    expect(queryWarnings(d, q)).toEqual([])
    // The menu no longer offers a link a table has taken; a query made another way can still have it.
    expect(opt(d, q, 'supplier ← item')).toBeUndefined()
    q = addJoin(d, q, { from: 'n0', relId: q.nodes[1].join.relId, dir: 'in' })
    expect(stepCountSql(d, q).map(s => run(db, s)[0][0])).toEqual([2, 4, 10])
    expect(rowMeaning(d, q)).toBe('One row of the result is one supplier, with one of its item rows and one of its item_2 rows.')
    expect(queryWarnings(d, q).map(w => w.kind)).toEqual(['twice'])
  })

  it('warns when two one-to-many branches multiply, but not along a chain', async () => {
    const db = await createDatabase(SHOP)
    const d = designFromSchema(introspectSchema(db))
    let q = emptyQuery(d.tables.find(t => t.name === 'supplier').id)
    q = addJoin(d, q, opt(d, q, 'supplier ← item'))
    q = addJoin(d, q, opt(d, q, 'supplier ← po'))
    expect(queryWarnings(d, q).map(w => w.kind)).toEqual(['fan'])
    expect(stepCountSql(d, q).map(s => run(db, s)[0][0])).toEqual([2, 4, 6])
  })

  it('warns when a WHERE undoes a LEFT JOIN', async () => {
    const db = await createDatabase(SHOP)
    const d = designFromSchema(introspectSchema(db))
    let q = emptyQuery(d.tables.find(t => t.name === 'item').id)
    q = addJoin(d, q, opt(d, q, 'item → supplier'), 'LEFT')
    const n1 = q.nodes[1].id
    const name = d.tables.find(t => t.name === 'supplier').columns.find(c => c.name === 'name').id
    expect(queryWarnings(d, { ...q, where: [{ id: 'w', node: n1, col: name, op: '=', value: 'Apex' }] }).map(w => w.kind)).toEqual(['leftwhere'])
    expect(queryWarnings(d, { ...q, where: [{ id: 'w', node: n1, col: name, op: 'IS NULL', value: '' }] })).toEqual([])
    expect(rowMeaning(d, q)).toBe('One row of the result is one item, with the supplier its item.supplier_id points at (or none).')
  })
})

describe('joins as a tree', () => {
  const SHOP = `
CREATE TABLE supplier (supplier_id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE item (item_id INTEGER PRIMARY KEY, supplier_id INTEGER REFERENCES supplier(supplier_id), name TEXT);
CREATE TABLE po (po_id INTEGER PRIMARY KEY, item_id INTEGER REFERENCES item(item_id));
CREATE TABLE contact (contact_id INTEGER PRIMARY KEY, supplier_id INTEGER REFERENCES supplier(supplier_id));`
  it('writes each join under the table it hangs off, whatever order they were added in', async () => {
    const db = await createDatabase(SHOP)
    const d = designFromSchema(introspectSchema(db))
    const o = (q, label) => joinOptions(d, q).find(x => x.label === label)
    let q = emptyQuery(d.tables.find(t => t.name === 'supplier').id)
    q = addJoin(d, q, o(q, 'supplier ← item'))
    q = addJoin(d, q, o(q, 'item ← po'))
    q = addJoin(d, q, o(q, 'supplier ← contact'))
    const joins = buildQuery(d, q).lines.filter(l => l.clause === 'join').map(l => l.sql.split(' ON ')[0])
    expect(joins).toEqual(['INNER JOIN item', 'INNER JOIN po', 'INNER JOIN contact'])
    // Adding a second join from supplier puts it before po? No: po hangs off item, so item's
    // subtree stays together and supplier's later joins come after it.
    expect(runSqlScript(db, buildQuery(d, q).sql).ok).toBe(true)
  })

  it('does not offer the link back to the table a table came from', async () => {
    const db = await createDatabase(SHOP)
    const d = designFromSchema(introspectSchema(db))
    let q = emptyQuery(d.tables.find(t => t.name === 'supplier').id)
    q = addJoin(d, q, joinOptions(d, q).find(x => x.label === 'supplier ← item'))
    const fromItem = joinOptions(d, q).filter(x => x.from === q.nodes[1].id).map(x => x.label)
    expect(fromItem).toEqual(['item ← po'])
  })
})
