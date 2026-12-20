// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createDatabase, introspectSchema, runSqlScript, splitSqlStatements } from '../db-shared/dbEngine.js'
import sprint1 from './curriculum/guided/sprint1.js'
import {
  SAMPLE_SQL_CONNECTIONS,
  loadSqlResultIntoWorkbook,
  sqlFromWorkbookSheet,
  workbookFromSprintSheet,
} from './sheetBridge.js'
import DatabaseDesignLab from './index.jsx'

describe('Database Design Lab — SQLite Engine', () => {
  it('splits SQL statements while preserving strings and comments', () => {
    const sql = `
      -- comment with ; semicolon
      CREATE TABLE t (id INTEGER PRIMARY KEY, note TEXT);
      INSERT INTO t VALUES (1, 'hello; world');
      /* block; comment */
      SELECT * FROM t;
    `
    const stmts = splitSqlStatements(sql)
    expect(stmts).toHaveLength(3)
    expect(stmts[1]).toContain("'hello; world'")
  })

  it('enforces foreign keys and introspects PKs, FKs, and row counts', async () => {
    const db = await createDatabase(`
      CREATE TABLE parents (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE);
      CREATE TABLE children (id INTEGER PRIMARY KEY, parent_id INTEGER NOT NULL REFERENCES parents(id));
      INSERT INTO parents VALUES (1, 'a@b.co');
      INSERT INTO children VALUES (10, 1);
    `)
    try {
      const schema = introspectSchema(db)
      expect(schema.tables.map((t) => t.name)).toEqual(['parents', 'children'])
      expect(schema.relationships).toHaveLength(1)
      expect(schema.relationships[0]).toMatchObject({
        fromTable: 'children',
        fromColumn: 'parent_id',
        toTable: 'parents',
        toColumn: 'id',
      })
      const bad = runSqlScript(db, 'INSERT INTO children VALUES (11, 999);')
      expect(bad.ok).toBe(false)
      expect(bad.error?.title).toMatch(/Referential Integrity/i)
    } finally {
      db.close()
    }
  })
})

// Every sprint's content is walked on the real engine in guided/guided.test.js.

describe('Database Design Lab — Spreadsheet Bridge & SQL Connection', () => {
  it('converts a sprint messy spreadsheet into a Workbook and imports it back into SQLite', async () => {
    const sheet = sprint1.stages[0].spreadsheet
    const wb = workbookFromSprintSheet(sheet)
    expect(wb.sheets.length).toBe(1)

    const stagingSql = sqlFromWorkbookSheet(wb, wb.sheets[0].id, 'staging_customers')
    const db = await createDatabase()
    try {
      const res = runSqlScript(db, stagingSql)
      expect(res.ok, res.error?.raw || '').toBe(true)
      const schema = introspectSchema(db)
      const stg = schema.tables.find((t) => t.name === 'staging_customers')
      expect(stg).toBeTruthy()
      expect(stg.rowCount).toBe(sheet.rows.length)
    } finally {
      db.close()
    }
  })

  it('runs all Spreadsheet Lab sample SQL connections and loads query results into a sheet', async () => {
    const wb = workbookFromSprintSheet(sprint1.stages[0].spreadsheet)
    for (const sample of SAMPLE_SQL_CONNECTIONS) {
      const db = await createDatabase(sample.seedSql)
      try {
        const res = runSqlScript(db, sample.defaultQuery)
        expect(res.ok, `${sample.id}: ${res.error?.raw || ''}`).toBe(true)
        const table = res.results.find((r) => !r.isCommand && r.columns.length > 0)
        expect(table.rowCount).toBeGreaterThan(0)
        const sheetId = loadSqlResultIntoWorkbook(wb, `SQL_${sample.id}`, table.columns, table.values)
        const loaded = wb.sheet(sheetId)
        expect(loaded).toBeTruthy()
        expect(wb.valueAt(loaded, 0, 0)).toBe(table.columns[0])
      } finally {
        db.close()
      }
    }
  })
})

describe('Database Design Lab — Component Render', () => {
  it('opens Sprint 1 as a guided walk that starts from the owner’s request, not from SQL', () => {
    render(<DatabaseDesignLab />)
    expect(screen.getByText('Database Design Lab')).toBeTruthy()
    expect(screen.getAllByText('The Messy Customer Sheet').length).toBeGreaterThan(0)
    expect(screen.getByText(/From what the owner says to a table that refuses bad data/i)).toBeTruthy()
    expect(screen.getByText(/Two customers called Alex Rivera/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Next: Sort it/i })).toBeTruthy()
    expect(screen.queryByText(/CREATE TABLE/)).toBeNull()
  })
})
