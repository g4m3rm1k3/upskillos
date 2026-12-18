import { beforeAll, describe, expect, it } from 'vitest'
import { getSqlJs } from '../../utils/sqlite.js'
import { checkChallenge, hasOpenTransaction, openDatabase, readSchema, runSql } from './sqlCells.js'

const cells = [{
  id: 'setup', setup: true, label: 'Pets',
  sql: "CREATE TABLE pets (id INTEGER PRIMARY KEY, name TEXT NOT NULL, age INTEGER); INSERT INTO pets VALUES (1, 'Rex', 4), (2, 'Tom', NULL), (3, 'Ada', 9);",
}]
let SQL
let db
beforeAll(async () => {
  SQL = await getSqlJs()
  db = openDatabase(SQL, cells)
})

describe('runSql', () => {
  it('shows a table that has no rows, and how many rows a statement changed', () => {
    expect(runSql(db, "SELECT name FROM pets WHERE age = NULL; -- none\nUPDATE pets SET age = 5 WHERE id = 1")).toEqual({
      results: [{ columns: ['name'], rows: [] }, { changed: 1 }],
      error: null,
    })
  })

  it('keeps what ran before an error', () => {
    const { results, error } = runSql(db, 'SELECT 1 AS one; INSERT INTO pets (id) VALUES (9); SELECT 2')
    expect(results).toEqual([{ columns: ['one'], rows: [[1]] }])
    expect(error).toContain('NOT NULL constraint failed: pets.name')
  })
})

it('knows when a transaction is open', () => {
  expect(hasOpenTransaction(db)).toBe(false)
  runSql(db, 'BEGIN; UPDATE pets SET age = 1')
  expect(hasOpenTransaction(db)).toBe(true)
  runSql(db, 'ROLLBACK')
  expect(hasOpenTransaction(db)).toBe(false)
})

it('lists the tables and their columns', () => {
  expect(readSchema(db)).toEqual([{
    name: 'pets',
    isView: false,
    columns: [
      { name: 'id', type: 'INTEGER', isKey: true },
      { name: 'name', type: 'TEXT', isKey: false },
      { name: 'age', type: 'INTEGER', isKey: false },
    ],
  }])
})

it('names the setup cell that fails', () => {
  expect(() => openDatabase(SQL, [{ setup: true, label: 'Broken', sql: 'CREATE' }])).toThrow('"Broken" failed')
})

describe('checkChallenge', () => {
  const challenge = { solution: 'SELECT name, age FROM pets WHERE age > 3 ORDER BY age DESC' }
  const check = (sql, cell = challenge) => checkChallenge(SQL, cells, cell, sql)

  it.each([
    'SELECT name, age FROM pets WHERE age > 3 ORDER BY age DESC',
    'WITH old AS (SELECT * FROM pets WHERE age >= 4) SELECT name, age FROM old ORDER BY -age;',
  ])('accepts any query with the right rows: %s', (sql) => {
    expect(check(sql)).toEqual({ pass: true, message: null })
  })

  it.each([
    ['-- nothing yet', 'Write your SQL first'],
    ['SELEC name', 'SQLite stopped with an error'],
    ['UPDATE pets SET age = 1', 'shows no table'],
    ['SELECT name FROM pets WHERE age > 3', 'The answer has 2 columns; yours has 1.'],
    ['SELECT name, age FROM pets', 'The answer has 2 rows; yours has 3.'],
    ['SELECT name, age FROM pets WHERE age > 3 ORDER BY age', 'right rows, in the wrong order'],
    ['SELECT name, id FROM pets WHERE age > 3', 'not in the answer: Rex, 1'],
  ])('says what is wrong with %s', (sql, message) => {
    expect(check(sql)).toMatchObject({ pass: false, message: expect.stringContaining(message) })
  })

  it('reads the database afterwards when the challenge changes it', () => {
    const change = { solution: 'DELETE FROM pets WHERE age IS NULL', verify: 'SELECT id FROM pets' }
    expect(check("DELETE FROM pets WHERE name = 'Tom'", change).pass).toBe(true)
    expect(check('DELETE FROM pets', change).message).toContain('The answer has 2 rows; yours has 0.')
  })
})
