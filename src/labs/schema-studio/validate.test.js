import { describe, expect, it } from 'vitest'
import { createDatabase, runSqlScript } from '../db-shared/dbEngine.js'
import { exampleDesign } from './examples.js'
import { applySplit, designSql, newColumn, newTable } from './model.js'
import { validateDesign } from './validate.js'
import { parseType } from './TypePicker.jsx'

const errors = d => validateDesign(d).filter(p => p.level === 'error').map(p => p.text)

describe('design checker', () => {
  it('finds no errors in the example, before or after the split', () => {
    const d = exampleDesign()
    expect(errors(d)).toEqual([])
    expect(errors(applySplit(d, d.tables[0].id))).toEqual([])
  })

  it('catches an FK to a non-unique column, the same mistake SQLite refuses', async () => {
    const d = exampleDesign()
    const item = d.tables[2]
    item.columns.find(c => c.name === 'supplier_id').fk = { table: 'supplier', column: 'name' }
    expect(errors(d).some(t => /isn’t that table’s whole primary key or UNIQUE/.test(t))).toBe(true)
    // …and SQLite agrees.
    const db = await createDatabase()
    expect(runSqlScript(db, designSql(d)).error?.raw).toMatch(/foreign key mismatch/)
  })

  it('catches a missing key, duplicate names, type mismatches and unlinked *_id columns', () => {
    const t = newTable('orders')
    t.columns = [newColumn('order_id'), newColumn('order_id'), newColumn('supplier_id', { type: 'TEXT', fk: { table: 'supplier', column: 'supplier_id' } }), newColumn('item_id')]
    const d = exampleDesign()
    d.tables.push(t)
    const texts = validateDesign(d).filter(p => p.tableId === t.id).map(p => p.text)
    expect(texts).toContain('No primary key: nothing identifies a row.')
    expect(texts).toContain('Two columns are named order_id.')
    expect(texts.some(x => /doesn’t match supplier.supplier_id/.test(x))).toBe(true)
    expect(texts).toContain('Looks like a foreign key, but it isn’t one.')
  })

  it('reads types into the picker', () => {
    expect(parseType('VARCHAR(255)')).toMatchObject({ base: { name: 'VARCHAR' }, size: '255' })
    expect(parseType('decimal(10, 2)').base.name).toBe('DECIMAL')
    expect(parseType('GEOMETRY')).toBe(null)
  })
})
