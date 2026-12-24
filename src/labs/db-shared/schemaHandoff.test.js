// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { handSchemaToStudio, takeSchemaHandoff } from './schemaHandoff.js'
import { createDatabase, introspectSchema, runSqlScript } from './dbEngine.js'
import { designFromSchema } from '../schema-studio/model.js'

describe('Database Lab → Schema Studio handoff', () => {
  it('carries the built tables over once, and Schema Studio reads them as a design', async () => {
    const db = await createDatabase()
    runSqlScript(db, 'CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL); CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id));')
    const search = handSchemaToStudio(introspectSchema(db), { name: 'Sprint 1', sprint: 1, stage: 4 })
    expect(search).toBe('?from=database-lab&import=handoff&sprint=1&stage=4')
    const handoff = takeSchemaHandoff()
    expect(handoff.name).toBe('Sprint 1')
    expect(designFromSchema(handoff.schema).tables.map(t => t.name).sort()).toEqual(['customers', 'orders'])
    expect(takeSchemaHandoff()).toBeNull()
  })
})
