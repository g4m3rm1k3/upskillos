// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createDatabase, introspectSchema, runSqlScript, splitSqlStatements } from './dbEngine.js'
import { SPRINTS } from './curriculum/sprints.js'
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

describe('Database Design Lab — All 7 Sprints Curriculum Verification', () => {
  for (const sprint of SPRINTS) {
    it(`${sprint.id} (${sprint.title}): rescueSql passes all business consequence checks`, async () => {
      const db = await createDatabase(sprint.seedSql || '')
      try {
        const res = runSqlScript(db, sprint.rescueSql)
        expect(res.ok, res.error?.raw || '').toBe(true)

        const highQIds = (sprint.stakeholder?.questions || [])
          .filter((q) => q.quality === 'high')
          .map((q) => q.id)
        const checks = await sprint.checks(db, {
          askedIds: highQIds,
          simFlags: { acidPassed: true, sqliPassed: true, rbacPassed: true },
        })
        expect(checks.length).toBeGreaterThan(0)
        for (const c of checks) {
          expect(c.pass, `${sprint.id} check failed: ${c.label} — ${c.businessImpact}`).toBe(true)
        }
      } finally {
        db.close()
      }
    })
  }
})

describe('Database Design Lab — Component Render', () => {
  it('renders the main workspace and sprint sidebar', () => {
    render(<DatabaseDesignLab />)
    expect(screen.getByText('Database Design Lab')).toBeTruthy()
    expect(screen.getAllByText('The Messy Customer Sheet').length).toBeGreaterThan(0)
    expect(screen.getByText(/Test Against Business Rules/i)).toBeTruthy()
  })
})
