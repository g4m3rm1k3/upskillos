// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRequire } from 'node:module'
import { getSqlJs } from './sqlite.js'
import { createSqliteModule } from './miniSqlite.js'

const real = createRequire(import.meta.url)('node:sqlite')
const mini = createSqliteModule(await getSqlJs())

// The same calls on Node's module and on the page's; the results and error messages must agree.
function script({ DatabaseSync }) {
  const log = []
  const note = (fn) => { try { log.push(JSON.parse(JSON.stringify(fn() ?? null))) } catch (e) { log.push(`${e.name} ${e.code}: ${e.message}`) } }
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, age INTEGER); CREATE TABLE posts (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), title TEXT)')
  const insert = db.prepare('INSERT INTO users (email, age) VALUES (?, ?)')
  note(() => insert.run('ada@x.org', 36))
  note(() => insert.run('bo@x.org', null))
  note(() => insert.run('ada@x.org', 1))
  note(() => insert.run(null, 1))
  note(() => insert.run(undefined, 1))
  note(() => insert.run(true, 1))
  note(() => insert.run('only@x.org'))
  note(() => insert.run('a', 1, 2))
  note(() => db.prepare('SELECT * FROM users ORDER BY id').all())
  note(() => db.prepare('SELECT * FROM users WHERE id = ?').get(1))
  note(() => db.prepare('SELECT * FROM users WHERE id = ?').get(99))
  note(() => db.prepare('SELECT * FROM users WHERE email = :email').get({ email: 'bo@x.org' }))
  note(() => db.prepare('SELECT * FROM users WHERE email = $email').get({ $email: 'bo@x.org' }))
  note(() => db.prepare('SELECT * FROM users WHERE email = :email').get({ mail: 'bo@x.org' }))
  note(() => db.prepare('INSERT INTO posts (user_id, title) VALUES (?, ?)').run(99, 'no such user'))
  note(() => db.prepare('SELECT * FROM nowhere'))
  note(() => db.prepare('SELEC 1'))
  note(() => db.exec('SELEC 1'))
  note(() => db.prepare('UPDATE users SET age = age + 1 WHERE age IS NOT NULL').run())
  note(() => db.prepare('DELETE FROM users WHERE id = 1234').run())
  note(() => db.prepare("INSERT INTO users (email) VALUES ('z') RETURNING id, email").get())
  db.exec('BEGIN')
  note(() => db.isTransaction)
  db.prepare('DELETE FROM users').run()
  db.exec('ROLLBACK')
  note(() => [db.isTransaction, db.prepare('SELECT count(*) AS n FROM users').get()])
  note(() => [...db.prepare('SELECT id FROM users').iterate()])
  db.close()
  note(() => db.exec('SELECT 1'))
  return log
}

describe('miniSqlite', () => {
  it('answers like node:sqlite', () => { expect(script(mini)).toEqual(script(real)) })
  it('frees databases that were left open', () => {
    const db = new mini.DatabaseSync(':memory:')
    mini.closeAll()
    expect(db.isOpen).toBe(false)
  })
})
