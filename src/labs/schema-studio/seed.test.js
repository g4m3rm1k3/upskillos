import { describe, expect, it } from 'vitest'
import { createDatabase, runSqlScript } from '../db-shared/dbEngine.js'
import { exampleDesign } from './examples.js'
import { applySplit, designSql } from './model.js'
import { generateSeed } from './seed.js'

async function seeded(design, n) {
  const db = await createDatabase()
  const a = runSqlScript(db, designSql(design, { withRows: true }))
  const b = runSqlScript(db, generateSeed(design, n))
  return { db, errors: [a.error, b.error].filter(Boolean) }
}

describe('generated seed data', () => {
  it('fills every table of the normalized example, keeping every foreign key valid', async () => {
    const d0 = exampleDesign()
    const design = applySplit(d0, d0.tables[0].id)
    const { db, errors } = await seeded(design, 12)
    expect(errors).toEqual([])
    for (const t of design.tables) {
      const n = db.exec(`SELECT COUNT(*) FROM ${t.name}`)[0].values[0][0]
      expect(n, t.name).toBeGreaterThan(t.rows.length + 5)
    }
    expect(db.exec('PRAGMA foreign_key_check')).toEqual([])
    // CHECKs it can read are respected: nothing was skipped for quantity > 0.
    expect(db.exec('SELECT MIN(quantity) FROM stock_order')[0].values[0][0]).toBeGreaterThan(0)
  })

  it('reads IN-list checks', async () => {
    const d = exampleDesign()
    d.tables[3].columns.push({ ...d.tables[3].columns[2], id: 'x', name: 'channel', type: 'TEXT', check: "channel IN ('phone', 'web')", notNull: true })
    d.tables[3].rows = d.tables[3].rows.map(r => [...r, 'web'])
    const { db, errors } = await seeded(d, 6)
    expect(errors).toEqual([])
    expect(db.exec('SELECT DISTINCT channel FROM stock_order WHERE channel IS NOT NULL ORDER BY 1')[0].values.flat()).toEqual(['phone', 'web'])
  })
})

describe('seed scripts kept with the design', async () => {
  const { seedScripts, enabledSeedSql, withSeeds, newSeedName } = await import('./seed.js')
  it('reads an old single script as seed.sql, and runs only the ticked ones in order', () => {
    const old = { tables: [], seedSql: 'INSERT INTO a VALUES (1);' }
    expect(seedScripts(old)).toEqual([{ id: 'seed-1', name: 'seed.sql', sql: 'INSERT INTO a VALUES (1);', on: true }])
    const d = withSeeds(old, [{ id: 'x', name: 'one.sql', sql: 'A;', on: true }, { id: 'y', name: 'two.sql', sql: 'B;', on: false }, { id: 'z', name: 'three.sql', sql: 'C;', on: true }])
    expect(d.seedSql).toBeUndefined()
    expect(enabledSeedSql(d)).toBe('-- one.sql\nA;\n\n-- three.sql\nC;')
    expect(newSeedName(d.seeds, 'one.sql')).toBe('one_2.sql')
  })
})

