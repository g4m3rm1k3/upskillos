import { describe, expect, it } from 'vitest'
import { createDatabase, introspectSchema, runSqlScript } from '../db-shared/dbEngine.js'
import { exampleDesign } from './examples.js'
import {
  addColumn, analyzeTable, applySplit, dependencyGroups, designFromSchema, designSql, newColumn, newTable, normalizationSteps,
  keysInOrder, linkColumns, mergeFromSql, relationships, removeColumn, renameTable, suggestFds, updateColumn,
} from './model.js'

const col = (name, extra) => newColumn(name, extra)
const sheet = () => exampleDesign().tables[0]
const names = t => t.columns.map(c => c.name)

describe('normal form', () => {
  it('finds 2NF and 3NF breaks from the FD field', () => {
    const a = analyzeTable(sheet())
    expect(a.form).toBe('1NF')
    expect(Object.fromEntries(a.issues.map(i => [i.column, i.verdict]))).toEqual({
      visit_date: 'part', pet_id: 'part', vet_id: 'part', treatment_name: 'part', unit_price: 'part',
      pet_name: 'nonkey', species: 'nonkey', owner_id: 'nonkey', owner_name: 'nonkey', owner_phone: 'nonkey', vet_name: 'nonkey',
    })
  })

  it('treats a column decided by a UNIQUE NOT NULL column as fine (that column is a key)', () => {
    const t = newTable('person')
    t.columns = [col('id', { pk: true, notNull: true }), col('email', { unique: true, notNull: true }), col('name', { dependsOn: ['email'] })]
    expect(analyzeTable(t).form).toBe('3NF')
  })

  it('says a table with no key is not in 1NF', () => {
    const t = newTable('x')
    t.columns = [col('a')]
    expect(analyzeTable(t).form).toBe('none')
  })

  it('splits to 3NF tables, each in 3NF, with foreign keys and de-duplicated rows', () => {
    const design = exampleDesign()
    const split = applySplit(design, design.tables[0].id)
    const byName = Object.fromEntries(split.tables.map(t => [t.name, t]))
    expect(Object.keys(byName).sort()).toEqual(['owner', 'pet', 'stock_item', 'stock_order', 'supplier', 'treatment', 'vet', 'visit', 'visit_sheet'])
    for (const t of split.tables) expect(analyzeTable(t).form).toBe('3NF')
    expect(names(byName.visit_sheet)).toEqual(['visit_id', 'treatment_code', 'quantity'])
    expect(names(byName.visit)).toEqual(['visit_id', 'visit_date', 'pet_id', 'vet_id'])
    expect(names(byName.pet)).toEqual(['pet_id', 'pet_name', 'species', 'owner_id'])
    expect(byName.pet.columns.find(c => c.name === 'owner_id').fk).toEqual({ table: 'owner', column: 'owner_id' })
    expect(byName.owner.rows).toEqual([['3', 'R. Osei', '555-0142'], ['4', 'L. Haddad', '555-0188']])
  })
})

describe('edits keep references whole', () => {
  it('renames FD and FK references with a column, and drops them when it is removed', () => {
    let d = exampleDesign()
    const [t, supplier] = d.tables
    d = updateColumn(d, supplier.id, supplier.columns[0].id, { name: 'sid' })
    expect(d.tables[2].columns.find(c => c.name === 'supplier_id').fk.column).toBe('sid')
    const owner = t.columns.find(c => c.name === 'owner_id')
    d = updateColumn(d, t.id, owner.id, { name: 'oid' })
    expect(d.tables[0].columns.find(c => c.name === 'owner_name').dependsOn).toEqual(['oid'])
    d = removeColumn(d, t.id, owner.id)
    expect(d.tables[0].columns.find(c => c.name === 'owner_name').dependsOn).toEqual([])
    expect(d.tables[0].rows[0]).toHaveLength(13)
    d = renameTable(d, supplier.id, 'vendor')
    expect(d.tables[2].columns.find(c => c.name === 'supplier_id').fk.table).toBe('vendor')
    d = addColumn(d, t.id, col('x'))
    expect(d.tables[0].rows[0]).toHaveLength(14)
  })
})

describe('SQL', () => {
  it('writes a script real SQLite runs, and reads it back to the same design', async () => {
    const d0 = exampleDesign()
    const split = applySplit(d0, d0.tables[0].id)
    const orderFk = split.tables.find(t => t.name === 'stock_order').columns.find(c => c.name === 'item_id')
    orderFk.fk = { ...orderFk.fk, onDelete: 'CASCADE', onUpdate: 'RESTRICT' }
    const db = await createDatabase()
    const res = runSqlScript(db, designSql(split))
    expect(res.error ?? null).toBe(null)
    const back = designFromSchema(introspectSchema(db))
    expect(back.tables).toHaveLength(9)
    const line = back.tables.find(t => t.name === 'visit_sheet')
    expect(line.columns.filter(c => c.pk).map(c => c.name)).toEqual(['visit_id', 'treatment_code'])
    expect(line.columns.find(c => c.name === 'quantity')).toMatchObject({ check: 'quantity > 0', default: '1' })
    expect(line.rows).toHaveLength(5)
    expect(relationships(back).length).toBe(relationships(split).length)
    expect(back.tables.find(t => t.name === 'stock_order').columns.find(c => c.name === 'item_id').fk)
      .toEqual({ table: 'stock_item', column: 'item_id', onDelete: 'CASCADE', onUpdate: 'RESTRICT' })
  })
})

describe('suggestions from sample rows', () => {
  it('suggests FDs the rows support', () => {
    const t = sheet()
    t.columns = t.columns.map(c => ({ ...c, dependsOn: [] }))
    const s = suggestFds(t)
    expect(s).toContainEqual({ from: 'pet_id', to: 'pet_name' })
    expect(s).toContainEqual({ from: 'owner_id', to: 'owner_phone' })
  })
})

describe('normalization sequence', () => {
  it('goes 1NF → 2NF (partial dependencies out) → 3NF (transitive out)', () => {
    const { twoNF, threeNF } = normalizationSteps(sheet())
    expect(twoNF.map(t => t.name).sort()).toEqual(['treatment', 'visit', 'visit_sheet'])
    // 2NF keeps the transitive chain inside visit.
    expect(names(twoNF.find(t => t.name === 'visit'))).toEqual(['visit_id', 'visit_date', 'pet_id', 'pet_name', 'species', 'owner_id', 'owner_name', 'owner_phone', 'vet_id', 'vet_name'])
    expect(threeNF.map(t => t.name).sort()).toEqual(['owner', 'pet', 'treatment', 'vet', 'visit', 'visit_sheet'])
    for (const t of twoNF) expect(analyzeTable(t).issues.filter(i => i.verdict === 'part')).toEqual([])
    for (const t of threeNF) expect(analyzeTable(t).form).toBe('3NF')
  })

  it('groups dependencies by kind for the dependency diagram', () => {
    const g = dependencyGroups(sheet())
    const find = (kind, from) => g.find(x => x.kind === kind && x.from.join() === from)?.to
    expect(find('full', 'visit_id,treatment_code')).toEqual(['quantity'])
    expect(find('partial', 'treatment_code')).toEqual(['treatment_name', 'unit_price'])
    expect(find('transitive', 'owner_id')).toEqual(['owner_name', 'owner_phone'])
  })
})

describe('editing the SQL', () => {
  it('rebuilds from SQL but keeps positions, FDs and rows where names match', async () => {
    const d = exampleDesign()
    d.tables[0].x = 777
    const edited = designSql(d, { withRows: false }).replace('pet_name VARCHAR(40)', 'pet_name VARCHAR(40),\n  microchip TEXT')
    const db = await createDatabase()
    expect(runSqlScript(db, edited).error ?? null).toBe(null)
    const merged = mergeFromSql(d, designFromSchema(introspectSchema(db)))
    const t = merged.tables.find(x => x.name === 'visit_sheet')
    expect(t.x).toBe(777)
    expect(t.id).toBe(d.tables[0].id)
    expect(t.columns.find(c => c.name === 'owner_name').dependsOn).toEqual(['owner_id'])
    expect(names(t)).toContain('microchip')
    expect(t.rows).toHaveLength(5)
    expect(t.rows[0][names(t).indexOf('pet_name')]).toBe('Biscuit')
    expect(analyzeTable(t).form).toBe('1NF')
  })
})

describe('drag to connect', () => {
  const setup = () => {
    const d = exampleDesign()
    const [, supplier, item, order] = d.tables
    const col = (t, n) => t.columns.find(c => c.name === n)
    return { d, supplier, item, order, col }
  }

  it('a column dropped on a key column references it, taking its type', () => {
    const { d, supplier, order, col } = setup()
    order.columns.push(newColumn('vendor', { type: 'TEXT' }))
    const r = linkColumns(d, order.id, col(order, 'vendor').id, supplier.id, col(supplier, 'supplier_id').id)
    const v = r.design.tables[3].columns.find(c => c.name === 'vendor')
    expect(v.fk).toMatchObject({ table: 'supplier', column: 'supplier_id' })
    expect(v.type).toBe('INTEGER')
  })

  it('a key dropped on a table adds the FK column there', () => {
    const { d, supplier, order, col } = setup()
    const r = linkColumns(d, supplier.id, col(supplier, 'supplier_id').id, order.id)
    expect(r.message).toBe('Added stock_order.supplier_id, referencing supplier.supplier_id.')
    expect(r.design.tables[3].columns.at(-1)).toMatchObject({ name: 'supplier_id', notNull: true, fk: { table: 'supplier', column: 'supplier_id' } })
  })

  it('a key dropped on a plain column makes that column the FK; two plain columns are refused', () => {
    const { d, supplier, order, col } = setup()
    const r = linkColumns(d, supplier.id, col(supplier, 'supplier_id').id, order.id, col(order, 'quantity').id)
    expect(r.design.tables[3].columns.find(c => c.name === 'quantity').fk).toMatchObject({ table: 'supplier' })
    expect(linkColumns(d, order.id, col(order, 'quantity').id, supplier.id, col(supplier, 'name').id).error).toMatch(/Neither/)
  })

  it('a plain column dropped on a table references its primary key', () => {
    const { d, item, order, col } = setup()
    const r = linkColumns(d, order.id, col(order, 'quantity').id, item.id)
    expect(r.message).toBe('stock_order.quantity now references stock_item.item_id.')
  })
})

describe('denormalized on purpose', () => {
  it('keeps the form, marks it intended, and the checker lists it as a note', async () => {
    const { validateDesign } = await import('./validate.js')
    const t = sheet()
    expect(analyzeTable(t).intended).toBeFalsy()
    const kept = { ...t, keepForm: true }
    const a = analyzeTable(kept)
    expect(a.form).toBe('1NF')
    expect(a.intended).toBe(true)
    expect(a.label).toBe('1NF ✓')
    expect(a.issues.length).toBeGreaterThan(0)
    const problems = validateDesign({ tables: [kept] })
    expect(problems.some(p => p.level === 'warning' && /breaks [23]NF/.test(p.text))).toBe(false)
    expect(problems.some(p => p.level === 'info' && /on purpose/.test(p.text))).toBe(true)
  })

  it('ignores keepForm once the table is in 3NF, and handles a cycle between two columns', () => {
    const t = { ...newTable('address', 0, 0), keepForm: true, columns: [
      col('address_id', { pk: true }), col('zip', { dependsOn: ['city'] }), col('city', { dependsOn: ['zip'] }), col('street'),
    ] }
    const a = analyzeTable(t)
    expect(a.form).toBe('2NF')
    expect(a.intended).toBe(true)
    expect(analyzeTable({ ...t, keepForm: false }).issues.map(i => i.column).sort()).toEqual(['city', 'zip'])
  })

  it('names a split-off table from a camelCase key', () => {
    const t = { ...newTable('assignment', 0, 0), columns: [
      col('AssignmentID', { pk: true }), col('DepartmentCode'), col('DepartmentName', { dependsOn: ['DepartmentCode'] }),
    ] }
    expect(applySplit({ tables: [t] }, t.id).tables.map(x => x.name)).toContain('Department')
  })
})


describe('keys in order', () => {
  const make = () => {
    const t = { id: 't1', name: 'customer', x: 0, y: 0, columns: [newColumn('first_name'), newColumn('customer_id', { pk: true }), newColumn('address_id', { fk: { table: 'address', column: 'address_id' } }), newColumn('phone')], rows: [['Sam', '1', '7', '555']] }
    return { tables: [t] }
  }
  it('puts primary keys first and foreign keys last, rows too, keeping the rest in order', () => {
    const d = keysInOrder(make())
    expect(d.tables[0].columns.map(c => c.name)).toEqual(['customer_id', 'first_name', 'phone', 'address_id'])
    expect(d.tables[0].rows).toEqual([['1', 'Sam', '555', '7']])
  })
  it('counts a column that is both as a primary key, and leaves an ordered design untouched', () => {
    const j = { tables: [{ id: 'j', name: 'visit_line', x: 0, y: 0, rows: [], columns: [newColumn('qty'), newColumn('visit_id', { pk: true, fk: { table: 'visit', column: 'visit_id' } })] }] }
    expect(keysInOrder(j).tables[0].columns.map(c => c.name)).toEqual(['visit_id', 'qty'])
    const ordered = keysInOrder(make())
    expect(keysInOrder(ordered)).toBe(ordered)
  })
})

describe('foreign key types', () => {
  it('follow the key they reference, now and when it changes', async () => {
    const { fkTypesMatch, tidyDesign } = await import('./model.js')
    const d = { tables: [
      { id: 'a', name: 'address', x: 0, y: 0, rows: [], columns: [newColumn('address_id', { pk: true, type: 'INTEGER' })] },
      { id: 'c', name: 'customer', x: 0, y: 0, rows: [], columns: [newColumn('address_id', { fk: { table: 'address', column: 'address_id' } }), newColumn('customer_id', { pk: true })] },
    ] }
    const t = tidyDesign(d)
    expect(t.tables[1].columns.map(c => [c.name, c.type])).toEqual([['customer_id', 'TEXT'], ['address_id', 'INTEGER']])
    const changed = updateColumn(t, 'a', t.tables[0].columns[0].id, { type: 'BIGINT' })
    expect(fkTypesMatch(changed).tables[1].columns[1].type).toBe('BIGINT')
    expect(fkTypesMatch(t)).toBe(t)
  })
})

describe('key helpers', () => {
  it('makes a new TEXT primary key INTEGER when its values are whole numbers or empty', async () => {
    const t = { id: 't', name: 'menu', x: 0, y: 0, columns: [newColumn('crust'), newColumn('menu_id')], rows: [['thin', '1'], ['deep', '']] }
    const d = updateColumn({ tables: [t] }, 't', t.columns[1].id, { pk: true })
    expect(d.tables[0].columns[1].type).toBe('INTEGER')
    const code = updateColumn({ tables: [t] }, 't', t.columns[0].id, { pk: true })
    expect(code.tables[0].columns[0].type).toBe('TEXT')
  })
  it('renames new_table_id with the table, and the foreign keys named for it', async () => {
    const { renameTable } = await import('./model.js')
    const nt = { id: 'n', name: 'new_table', x: 0, y: 0, rows: [], columns: [newColumn('new_table_id', { pk: true, type: 'INTEGER' })] }
    const o = { id: 'o', name: 'orders', x: 0, y: 0, rows: [], columns: [newColumn('new_table_id', { fk: { table: 'new_table', column: 'new_table_id' } })] }
    let d = renameTable({ tables: [nt, o] }, 'n', 'Store')
    expect(d.tables[0].columns[0].name).toBe('store_id')
    expect(d.tables[1].columns[0]).toMatchObject({ name: 'store_id', fk: { table: 'Store', column: 'store_id' } })
    // Typing a name letter by letter, through blank, still lands on the right name.
    for (const n of ['', 'c', 'cu', 'customer']) d = renameTable(d, 'n', n)
    expect(d.tables[0].columns[0].name).toBe('customer_id')
  })
  it('adds an ID key to a table with none', async () => {
    const { addIdKey } = await import('./model.js')
    const t = { id: 'o', name: 'Order', x: 0, y: 0, columns: [newColumn('status')], rows: [['new'], ['paid']] }
    const d = addIdKey({ tables: [t] }, 'o')
    expect(d.tables[0].columns.map(c => [c.name, c.type, c.pk])).toEqual([['order_id', 'INTEGER', true], ['status', 'TEXT', false]])
    expect(d.tables[0].rows).toEqual([['1', 'new'], ['2', 'paid']])
  })
})

describe('SQL keeps the rest of the project', () => {
  it('merging SQL changes the tables and keeps the document and Scratch', () => {
    const current = { tables: [], docData: { stakeholders: [{ name: 'Owner' }] }, scratch: { items: [{ id: 'i1', name: 'phone' }] } }
    const fromSql = { tables: [{ id: 'x', name: 'customer', x: 0, y: 0, columns: [newColumn('customer_id', { pk: true })], rows: [] }] }
    const d = mergeFromSql(current, fromSql)
    expect(d.tables.map(t => t.name)).toEqual(['customer'])
    expect(d.docData).toBe(current.docData)
    expect(d.scratch).toBe(current.scratch)
  })
})
