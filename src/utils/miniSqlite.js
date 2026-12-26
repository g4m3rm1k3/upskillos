// Node's built-in `node:sqlite` module on top of sql.js, so a lesson's code can use a real database in
// the page: `new DatabaseSync(':memory:')`, `exec`, `prepare(sql).run/get/all`. Every database lives in
// memory, whatever path it is given. miniSqlite.test.js runs the same calls on Node's own module.

const isBindable = (value) => value === null || ['number', 'bigint', 'string'].includes(typeof value) || value instanceof Uint8Array
const sqliteError = (error) => Object.assign(new Error(error.message ?? String(error)), { code: 'ERR_SQLITE_ERROR' })

/** Makes the module from a loaded sql.js. `closeAll()` frees every database that was opened. */
export function createSqliteModule(SQL) {
  const open = new Set()

  class StatementSync {
    #db; #sql; #sqlite
    constructor(db, sql, sqlite) {
      this.#db = db
      this.#sql = sql
      this.#sqlite = sqlite
      try { sqlite.prepare(sql).free() } catch (e) { throw sqliteError(e) }
    }
    get sourceSQL() { return this.#sql }

    // Node takes values one by one, or an object for :name, $name and @name (with or without the sign).
    #bindings(args) {
      const [first] = args
      const isNamed = first !== null && typeof first === 'object' && !(first instanceof Uint8Array)
      const values = isNamed ? {} : [...args]
      if (isNamed) {
        for (const [key, value] of Object.entries(first)) {
          const bare = key.replace(/^[:$@]/, '')
          const full = this.#sql.match(new RegExp(`[:$@]${bare.replace(/\$/g, '\\$&')}\\b`))?.[0]
          if (!full) throw Object.assign(new Error(`Unknown named parameter '${key}'`), { code: 'ERR_INVALID_STATE' })
          values[full] = value
        }
      }
      Object.entries(values).forEach(([name, value], i) => {
        if (typeof value === 'boolean') { values[name] = Number(value); return }
        if (!isBindable(value)) throw Object.assign(new TypeError(`Provided value cannot be bound to SQLite parameter ${isNamed ? i + 1 : Number(name) + 1}.`), { code: 'ERR_INVALID_ARG_TYPE' })
      })
      return values
    }
    #rows(args, onlyFirst) {
      this.#db.check()
      const values = this.#bindings(args)
      const statement = this.#sqlite.prepare(this.#sql)
      try {
        statement.bind(values)
        const rows = []
        const names = statement.getColumnNames()
        while (statement.step()) {
          const row = Object.create(null)
          statement.get().forEach((value, i) => { row[names[i]] = value })
          rows.push(row)
          if (onlyFirst) break
        }
        return rows
      } catch (e) { throw sqliteError(e) } finally { statement.free() }
    }
    all(...args) { return this.#rows(args, false) }
    get(...args) { return this.#rows(args, true)[0] }
    * iterate(...args) { yield* this.#rows(args, false) }
    run(...args) {
      const before = this.#total()
      this.#rows(args, false)
      return {
        lastInsertRowid: this.#sqlite.exec('SELECT last_insert_rowid()')[0].values[0][0],
        changes: this.#total() === before ? 0 : this.#sqlite.exec('SELECT changes()')[0].values[0][0],
      }
    }
    #total() { return this.#sqlite.exec('SELECT total_changes()')[0].values[0][0] }
  }

  class DatabaseSync {
    #sqlite = new SQL.Database()
    #isOpen = true
    constructor() {
      open.add(this)
      this.#sqlite.run('PRAGMA foreign_keys = ON') // Node's default, unlike SQLite's own.
    }
    get isOpen() { return this.#isOpen }
    get isTransaction() { return this.#inTransaction }
    #inTransaction = false
    check() { if (!this.#isOpen) throw Object.assign(new Error('database is not open'), { code: 'ERR_INVALID_STATE' }) }
    exec(sql) {
      this.check()
      try { this.#sqlite.exec(sql) } catch (e) { throw sqliteError(e) }
      // SQLite has no SQL to ask this, so it is read from the statements themselves.
      for (const [word] of sql.matchAll(/^\s*(BEGIN|COMMIT|END|ROLLBACK(?!\s+TO))\b/gim)) this.#inTransaction = /BEGIN/i.test(word)
    }
    prepare(sql) {
      this.check()
      return new StatementSync(this, sql, this.#sqlite)
    }
    close() {
      this.check()
      this.#sqlite.close()
      this.#isOpen = false
      open.delete(this)
    }
  }

  return { DatabaseSync, StatementSync, closeAll: () => { for (const db of [...open]) db.close() } }
}
