---
series: backend-fundamentals
level: 4
title: Database Integration
lang: javascript
---

# Database Integration

So far, everything was gone when the server restarted. From here on the data lives in a **database**: a program that keeps it on disk, finds it quickly, and refuses data that breaks the rules you gave it.

This lesson uses SQLite through Node's built-in module `node:sqlite`. It is a real database, and it runs right here in the page. With PostgreSQL the package is another one and every call needs an `await`, but the ideas and nearly all of the SQL are the same. (If `SELECT … WHERE` is new to you, do the first levels of SQL Fundamentals first.)

You'll learn to talk to a database safely, to keep SQL out of your routes, to change tables that already hold data, and to make several changes succeed or fail as one.

## Tables with rules

```javascript
const { DatabaseSync } = require('node:sqlite')

const db = new DatabaseSync(':memory:')   // a file name would keep it on disk
db.exec(`
  CREATE TABLE courses (
    id    INTEGER PRIMARY KEY,
    title TEXT NOT NULL UNIQUE,
    seats INTEGER NOT NULL CHECK (seats >= 0)
  )
`)

const insert = db.prepare('INSERT INTO courses (title, seats) VALUES (?, ?)')
console.log(insert.run('SQL', 10).lastInsertRowid)
console.log(insert.run('CSS', 2).lastInsertRowid)

console.log(JSON.stringify(db.prepare('SELECT * FROM courses WHERE seats < ?').all(5)))
console.log(db.prepare('SELECT title FROM courses WHERE id = ?').get(99))

for (const [title, seats] of [['SQL', 3], [null, 3], ['Git', -1]]) {
  try {
    insert.run(title, seats)
  } catch (error) {
    console.log(error.message)
  }
}
```

```output
1
2
[{"id":2,"title":"CSS","seats":2}]
undefined
UNIQUE constraint failed: courses.title
NOT NULL constraint failed: courses.title
CHECK constraint failed: seats >= 0
```

`prepare` gets a statement ready, and then `run` changes things, `get` returns the first row or `undefined`, and `all` returns every row as an array.

The three refusals at the end are the point. `UNIQUE`, `NOT NULL` and `CHECK` hold for **every** program that touches this table, and for two requests at the same moment. A check in your JavaScript doesn't: between "is this title free?" and "insert it", somebody else may have inserted it.

## Never glue values into SQL

The `?` is not decoration. Here is a search the tempting way and the right way:

```javascript
const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(':memory:')
db.exec(`
  CREATE TABLE users (name TEXT, secret TEXT);
  INSERT INTO users VALUES ('ada', 'likes tea'), ('bo', 'fears geese');
`)

const glued = (name) => db.prepare(`SELECT secret FROM users WHERE name = '${name}'`).all()
const safe = (name) => db.prepare('SELECT secret FROM users WHERE name = ?').all(name)

const typed = "x' OR '1'='1"
console.log('normal:', JSON.stringify(glued('ada')))
console.log('glued: ', JSON.stringify(glued(typed)))
console.log('safe:  ', JSON.stringify(safe(typed)))
```

```output
normal: [{"secret":"likes tea"}]
glued:  [{"secret":"likes tea"},{"secret":"fears geese"}]
safe:   []
```

In the glued version, the quote that the visitor typed ended your text, and the rest became part of your SQL. The condition was then true for everybody. This is **SQL injection**, and it has emptied a great many databases.

With `?`, the statement and the values travel separately. The database has understood the statement before it sees the value, so a value can never become a command. There is no need to "clean" the text, and somebody called O'Brien can sign up.

A `?` can stand only for a **value**. If the visitor chooses the column to sort by, pick it from a list of your own: `{ title: 'title', new: 'created_at DESC' }[req.query.sort]`.

```check
Is this safe? ``db.prepare(`SELECT * FROM users WHERE id = ${Number(req.params.id)}`)``
- [ ] No, that is an injection too :: `Number(…)` can only give a number or `NaN`, so no command fits through.
- [x] It can't be exploited, but `?` is still the better habit :: The next person copies the line for a name, leaves out `Number`, and the hole is there. A habit without exceptions is easier to check.
- [ ] Yes, because `prepare` protects it :: `prepare` protects only what comes in through `?`. Here the value is already inside the text.
```

## A repository: one place for the SQL

If routes contain SQL, you can't test the rules without HTTP, and a renamed column means searching forty files. So put everything that knows about a table into one object. This is the **repository** pattern:

```javascript
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createCourses(db) {
  const toCourse = (row) => row && { id: row.id, title: row.title, isOpen: row.is_open === 1 }
  const statements = {
    byId: db.prepare('SELECT * FROM courses WHERE id = ?'),
    open: db.prepare('SELECT * FROM courses WHERE is_open = 1 ORDER BY title'),
  }
  return {
    find: (id) => toCourse(statements.byId.get(id)) ?? null,
    listOpen: () => statements.open.all().map(toCourse),
  }
}

const db = new DatabaseSync(':memory:')
db.exec(`
  CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT, is_open INTEGER);
  INSERT INTO courses (title, is_open) VALUES ('SQL', 1), ('Cobol', 0), ('CSS', 1);
`)
const courses = createCourses(db)

const app = express()
app.get('/courses', (req, res) => res.json(courses.listOpen()))
app.get('/courses/:id', (req, res) => {
  const course = courses.find(Number(req.params.id))
  if (!course) return res.status(404).json({ error: 'Course not found' })
  res.json(course)
})
console.log((await request(app).get('/courses')).text)
console.log((await request(app).get('/courses/2')).text)
```

```output
[{"id":3,"title":"CSS","isOpen":true},{"id":1,"title":"SQL","isOpen":true}]
{"id":2,"title":"Cobol","isOpen":false}
```

`toCourse` translates between two worlds. SQLite has no booleans and writes `is_open`; your program wants `isOpen` and `true`. The translation happens once, and nobody else has to know.

## Several changes, all or none

Ada takes the last seat: one seat fewer, one enrolment more. What if the server stops between the two? The seat is gone, and nobody has it. A **transaction** makes several statements one step:

```javascript
const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(':memory:')
db.exec(`
  CREATE TABLE courses (id INTEGER PRIMARY KEY, seats INTEGER CHECK (seats >= 0));
  CREATE TABLE enrolments (course_id INTEGER, user TEXT, UNIQUE (course_id, user));
  INSERT INTO courses VALUES (1, 2);
`)

function transaction(work) {
  db.exec('BEGIN')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

const enrol = (user) => transaction(() => {
  db.prepare('UPDATE courses SET seats = seats - 1 WHERE id = 1').run()
  db.prepare('INSERT INTO enrolments VALUES (1, ?)').run(user)
})

for (const user of ['ada', 'ada', 'bo', 'cy']) {
  try {
    enrol(user)
    console.log(user, 'is in')
  } catch (error) {
    console.log(user, 'refused:', error.message)
  }
  console.log('  seats left:', db.prepare('SELECT seats FROM courses').get().seats)
}
```

```output
ada is in
  seats left: 1
ada refused: UNIQUE constraint failed: enrolments.course_id, enrolments.user
  seats left: 1
bo is in
  seats left: 0
cy refused: CHECK constraint failed: seats >= 0
  seats left: 0
```

Look at Ada's second try. The seat had already been taken away when the second statement failed, and `ROLLBACK` gave it back. Without the transaction, that seat would be lost, although nobody got it.

Also note `seats = seats - 1`. The database reads and writes in one step. Code that reads the number, subtracts in JavaScript and writes it back loses a change when two requests do so at the same time.

```check
Inside a transaction you also send Ada a welcome mail. Then the `COMMIT` fails. What has happened?
- [ ] Nothing, because everything is rolled back :: The database takes back its own changes. It has no power over a mail that is already on its way.
- [x] Ada has a mail about an enrolment that doesn't exist :: Do the database work first, commit, and send the mail afterwards. Level 10 shows how to make sure that it really goes out.
- [ ] The mail waits for the commit :: The mail server knows nothing about your transaction.
```

## Changing tables that hold data

Next month `courses` needs a column `level`. On your own computer you'd delete the file and start again. In production there are 40,000 rows.

A **migration** is a small step from one form to the next. They are numbered, they run in order, and the database remembers which have run:

```javascript
const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(':memory:')

const migrations = [
  { id: '001_courses', sql: 'CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL)' },
  { id: '002_level', sql: "ALTER TABLE courses ADD COLUMN level TEXT NOT NULL DEFAULT 'beginner'" },
]

function migrate(db, migrations) {
  db.exec('CREATE TABLE IF NOT EXISTS migrations (id TEXT PRIMARY KEY)')
  const done = new Set(db.prepare('SELECT id FROM migrations').all().map((row) => row.id))
  const waiting = migrations.filter((step) => !done.has(step.id))
  for (const step of waiting) {
    db.exec(step.sql)
    db.prepare('INSERT INTO migrations VALUES (?)').run(step.id)
  }
  return waiting.map((step) => step.id)
}

console.log('first start: ', migrate(db, migrations.slice(0, 1)))
db.exec("INSERT INTO courses (title) VALUES ('SQL')")
console.log('new version: ', migrate(db, migrations))
console.log('next restart:', migrate(db, migrations))
console.log(JSON.stringify(db.prepare('SELECT * FROM courses').all()))
```

```output
first start:  [ '001_courses' ]
new version:  [ '002_level' ]
next restart: []
[{"id":1,"title":"SQL","level":"beginner"}]
```

The old row got the new column with its default. The files go into Git with the code that needs them, so every computer reaches the same form in the same way.

One rule follows: **never edit a migration that has run anywhere**. Databases that already have it would skip your change. Write the next one instead.

**Common mistakes:**

- **One query per row.** Loading 50 orders and then asking for the customer of each makes 51 queries. Use one `JOIN`, or `WHERE id IN (…)`.
- **`SELECT *` straight into the answer.** The day somebody adds `password_hash`, you send it out.
- **Checking first, then inserting.** Let a `UNIQUE` rule decide, and turn its error into a 409.
- **An `UPDATE` or `DELETE` without `WHERE`.** It takes every row.

**Debug tip:** when a query returns the wrong rows, print the SQL and the values, and run exactly that by itself. If it's right there, the problem is in the values: `'42'` is not `42`, and a comparison with `NULL` is never true.

## Challenge: repository

Write `createCourseRepo(db)` for this table, which already exists:

`courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL UNIQUE, lang TEXT NOT NULL, is_open INTEGER NOT NULL DEFAULT 1)`

A course in your program looks like `{ id, title, lang, isOpen }`, with `isOpen` as `true` or `false`. The methods:

- `find(id)`: the course or `null`
- `list({ lang, search })`: courses by title. `lang` keeps only that language. `search` keeps titles that contain the text, whatever its case. Both may be missing. `%` and `_` in the search are ordinary characters: `100%` finds only titles with `100%`.
- `create({ title, lang })`: returns the new course. If the title is taken, it throws an error with the message `'Title is taken'` and `status` 409. Other errors are passed on as they are.
- `update(id, changes)`: changes any of `title`, `lang` and `isOpen`, and returns the course, or `null` if there is none. Other fields are ignored, and an empty change is allowed.
- `remove(id)`: `true` if there was one, otherwise `false`

**▶ Run Tests** uses a real database, with some nasty titles.

```hint
Write `toCourse(row)` first, which turns `is_open` into a boolean, and send every row through it.
---
For `list`, collect conditions and values side by side: `if (lang) { where.push('lang = ?'); values.push(lang) }`. Then join them with `' AND '`. For the search, SQLite has `instr(lower(title), lower(?)) > 0`, which knows no special characters.
---
In `update`, go through a fixed list of columns: `const columns = { title: 'title', lang: 'lang', isOpen: 'is_open' }`. Only names from that list reach the SQL. A `UNIQUE` failure can be told from others by its message: `/UNIQUE/.test(error.message)`.
```

```challenge
const { DatabaseSync } = require('node:sqlite')

function createCourseRepo(db) {
  return {
    find(id) {
      return db.prepare(`SELECT * FROM courses WHERE id = ${id}`).get()
    },
    list({ lang, search } = {}) {
      return []
    },
    create({ title, lang }) {},
    update(id, changes) {},
    remove(id) {},
  }
}
```

```test
const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL UNIQUE, lang TEXT NOT NULL, is_open INTEGER NOT NULL DEFAULT 1)')
const repo = createCourseRepo(db), caught = (fn) => { try { fn(); return {} } catch (error) { return error } }
const sql = repo.create({ title: 'SQL basics', lang: 'sql' }); repo.create({ title: "O'Brien's 100% Python", lang: 'python' }); repo.create({ title: 'advanced_sql', lang: 'sql' }); repo.create({ title: '100 Python tricks', lang: 'python' })
assert JSON.stringify(sql) === '{"id":1,"title":"SQL basics","lang":"sql","isOpen":true}' && repo.find(2).title === "O'Brien's 100% Python" && repo.find(99) === null && repo.find('1 OR 1=1') === null
const titles = (filter) => repo.list(filter).map((c) => c.title).join('|')
assert titles() === "100 Python tricks|O'Brien's 100% Python|SQL basics|advanced_sql" && titles({ lang: 'sql' }) === 'SQL basics|advanced_sql' && titles({ search: 'SQL' }) === 'SQL basics|advanced_sql' && titles({ lang: 'python', search: 'TRICKS' }) === '100 Python tricks'
assert titles({ search: '100%' }) === "O'Brien's 100% Python" && titles({ search: 'd_s' }) === 'advanced_sql' && titles({ search: "' OR 1=1 --" }) === '' && titles({ lang: "x' OR '1'='1" }) === '' && repo.list()[0].isOpen === true
const taken = caught(() => repo.create({ title: 'SQL basics', lang: 'x' })), empty = caught(() => repo.create({ title: null, lang: 'x' }))
assert taken.message === 'Title is taken' && taken.status === 409 && /NOT NULL/.test(empty.message) && empty.status === undefined
const closed = repo.update(1, { isOpen: false, id: 50, 'title = "x" --': 1 })
assert JSON.stringify(closed) === '{"id":1,"title":"SQL basics","lang":"sql","isOpen":false}' && repo.update(3, { title: 'SQL two', lang: 'pg' }).lang === 'pg' && repo.find(3).title === 'SQL two' && repo.update(2, {}).id === 2 && repo.update(77, { title: 'x' }) === null && repo.update(77, {}) === null
assert repo.remove(1) === true && repo.remove(1) === false && repo.list().length === 3
```

```solution
const { DatabaseSync } = require('node:sqlite')

function createCourseRepo(db) {
  const COLUMNS = { title: 'title', lang: 'lang', isOpen: 'is_open' }
  const toCourse = (row) => ({ id: row.id, title: row.title, lang: row.lang, isOpen: row.is_open === 1 })

  function find(id) {
    const row = db.prepare('SELECT * FROM courses WHERE id = ?').get(id)
    return row ? toCourse(row) : null
  }

  return {
    find,
    list({ lang, search } = {}) {
      const where = []
      const values = []
      if (lang) { where.push('lang = ?'); values.push(lang) }
      if (search) { where.push('instr(lower(title), lower(?)) > 0'); values.push(search) }
      const condition = where.length ? `WHERE ${where.join(' AND ')}` : ''
      return db.prepare(`SELECT * FROM courses ${condition} ORDER BY title`).all(...values).map(toCourse)
    },
    create({ title, lang }) {
      try {
        const { lastInsertRowid } = db.prepare('INSERT INTO courses (title, lang) VALUES (?, ?)').run(title, lang)
        return find(lastInsertRowid)
      } catch (error) {
        if (/UNIQUE/.test(error.message)) throw Object.assign(new Error('Title is taken'), { status: 409 })
        throw error
      }
    },
    update(id, changes) {
      const keys = Object.keys(COLUMNS).filter((key) => key in changes)
      if (keys.length) {
        const values = keys.map((key) => (key === 'isOpen' ? Number(changes[key]) : changes[key]))
        db.prepare(`UPDATE courses SET ${keys.map((key) => `${COLUMNS[key]} = ?`).join(', ')} WHERE id = ?`).run(...values, id)
      }
      return find(id)
    },
    remove: (id) => db.prepare('DELETE FROM courses WHERE id = ?').run(id).changes > 0,
  }
}
```

## Challenge: run_migrations

The `migrate` in the lesson has a weakness: if a step fails in the middle, half of it stays, and it isn't recorded. The next start tries it again and fails at another place.

Write `migrate(db, migrations)`. `migrations` is an array of `{ id, sql }`, and `sql` may hold several statements.

- Runs the steps that haven't run yet, in the order of the array, and returns their ids. It remembers them in a table `migrations (id TEXT PRIMARY KEY, sql TEXT NOT NULL)`.
- Each step runs in a transaction of its own, together with the note that it ran. If a step fails, nothing of it stays, the steps before it do, and an error is thrown: `Migration <id> failed: <message>`.
- If a step that has already run has a different `sql` now, somebody edited it. Throw `Migration <id> was changed after it ran` before running anything.
- If the database knows a step that isn't in the array, it is newer than the program. Throw `Unknown migration in the database: <id>` before running anything.

**▶ Run Tests** upgrades a database step by step, with some accidents.

```hint
Read what has run into a map first: `new Map(rows.map((row) => [row.id, row.sql]))`. Do both checks on it before the first `BEGIN`.
---
For each waiting step: `BEGIN`, `db.exec(step.sql)`, insert the note, `COMMIT`. In `catch`: `ROLLBACK`, then throw the new error.
---
SQLite can roll back `CREATE TABLE` and `ALTER TABLE` too. (PostgreSQL can as well. MySQL can't.)
```

```challenge
const { DatabaseSync } = require('node:sqlite')

function migrate(db, migrations) {
  for (const step of migrations) db.exec(step.sql)
  return migrations.map((step) => step.id)
}
```

```test
const db = new DatabaseSync(':memory:'), messageOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const tables = () => db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name <> 'migrations' ORDER BY name").all().map((t) => t.name).join()
const one = { id: '001', sql: "CREATE TABLE users (name TEXT); INSERT INTO users VALUES ('ada')" }, two = { id: '002', sql: 'ALTER TABLE users ADD COLUMN age INTEGER' }
assert migrate(db, [one]).join() === '001' && migrate(db, [one, two]).join() === '001,002'.slice(4) && migrate(db, [one, two]).length === 0 && db.prepare('SELECT * FROM users').all().length === 1
const three = { id: '003', sql: 'CREATE TABLE posts (id INTEGER)' }, broken = { id: '004', sql: "CREATE TABLE half (id INTEGER); INSERT INTO nowhere VALUES (1)" }, five = { id: '005', sql: 'CREATE TABLE never (id INTEGER)' }
assert messageOf(() => migrate(db, [one, two, three, broken, five])) === 'Migration 004 failed: no such table: nowhere' && tables() === 'posts,users'
const fixed = { id: '004', sql: 'CREATE TABLE half (id INTEGER)' }
assert migrate(db, [one, two, three, fixed, five]).join() === '004,005' && tables() === 'half,never,posts,users'
const six = { id: '006', sql: 'CREATE TABLE six (id INTEGER)' }
assert messageOf(() => migrate(db, [one, { ...two, sql: 'ALTER TABLE users ADD COLUMN years INTEGER' }, three, fixed, five, six])) === 'Migration 002 was changed after it ran' && tables() === 'half,never,posts,users'
assert messageOf(() => migrate(db, [one, two, three, fixed, six])) === 'Unknown migration in the database: 005' && tables() === 'half,never,posts,users' && migrate(db, [one, two, three, fixed, five, six]).join() === '006'
```

```solution
const { DatabaseSync } = require('node:sqlite')

function migrate(db, migrations) {
  db.exec('CREATE TABLE IF NOT EXISTS migrations (id TEXT PRIMARY KEY, sql TEXT NOT NULL)')
  const done = new Map(db.prepare('SELECT id, sql FROM migrations ORDER BY id').all().map((row) => [row.id, row.sql]))

  const known = new Set(migrations.map((step) => step.id))
  for (const id of done.keys()) {
    if (!known.has(id)) throw new Error(`Unknown migration in the database: ${id}`)
  }
  for (const step of migrations) {
    if (done.has(step.id) && done.get(step.id) !== step.sql) throw new Error(`Migration ${step.id} was changed after it ran`)
  }

  const waiting = migrations.filter((step) => !done.has(step.id))
  for (const step of waiting) {
    db.exec('BEGIN')
    try {
      db.exec(step.sql)
      db.prepare('INSERT INTO migrations (id, sql) VALUES (?, ?)').run(step.id, step.sql)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw new Error(`Migration ${step.id} failed: ${error.message}`)
    }
  }
  return waiting.map((step) => step.id)
}
```

## Challenge: transfer_api

Write `createApp(db)`, an API that moves money between accounts. The tables exist:

- `accounts (id INTEGER PRIMARY KEY, owner TEXT NOT NULL, cents INTEGER NOT NULL CHECK (cents >= 0))`
- `transfers (id INTEGER PRIMARY KEY, from_id INTEGER NOT NULL REFERENCES accounts(id), to_id INTEGER NOT NULL REFERENCES accounts(id), cents INTEGER NOT NULL)`

`POST /transfers` with `{ from, to, cents }`:

- 201 with `{ id, balance }`, where `balance` is what the sender has left. Both accounts change, and a row in `transfers` records it.
- 400 with `{ error: 'cents must be a positive whole number' }`
- 400 with `{ error: 'Choose two different accounts' }`
- 404 with `{ error: 'Account not found' }` if one of the two doesn't exist
- 409 with `{ error: 'Not enough money' }`

`GET /accounts/:id`: `{ id, owner, cents, transfers }`. `transfers` is a list of `{ id, with, cents }`, newest first: `with` is the **name** of the other person, and `cents` is negative for money that went out. Use one query for all transfers. An unknown account gives 404 as above.

Anything unexpected gives 500 with `{ error: 'Something went wrong' }`. After any failure, no money may have moved and no row may have been added.

**▶ Run Tests** moves money, and adds up the accounts after every accident.

```hint
Let the database decide whether there is enough: `UPDATE accounts SET cents = cents - ? WHERE id = ? AND cents >= ?`. Its `changes` is 0 if there wasn't.
---
Put the checks of the accounts, both updates and the insert into one transaction, and throw errors that carry a `status`. An error handler at the end of the app turns them into answers.
---
For the list, join the other account: `SELECT t.id, a.owner, … FROM transfers t JOIN accounts a ON a.id = CASE WHEN t.from_id = ? THEN t.to_id ELSE t.from_id END WHERE t.from_id = ? OR t.to_id = ? ORDER BY t.id DESC`.
```

```challenge
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp(db) {
  const app = express()
  app.use(express.json())

  app.post('/transfers', (req, res) => {
    const { from, to, cents } = req.body
    db.prepare('UPDATE accounts SET cents = cents - ? WHERE id = ?').run(cents, from)
    db.prepare('UPDATE accounts SET cents = cents + ? WHERE id = ?').run(cents, to)
    res.status(201).json({})
  })

  return app
}
```

```test
const db = new DatabaseSync(':memory:'); db.exec("CREATE TABLE accounts (id INTEGER PRIMARY KEY, owner TEXT NOT NULL, cents INTEGER NOT NULL CHECK (cents >= 0)); CREATE TABLE transfers (id INTEGER PRIMARY KEY, from_id INTEGER NOT NULL REFERENCES accounts(id), to_id INTEGER NOT NULL REFERENCES accounts(id), cents INTEGER NOT NULL); INSERT INTO accounts VALUES (1, 'Ada', 1000), (2, 'Bo', 0), (3, 'Cy', 50)")
const app = createApp(db), send = (from, to, cents) => request(app).post('/transfers').send({ from, to, cents }), state = () => `${db.prepare('SELECT group_concat(cents) AS all_cents FROM accounts').get().all_cents}/${db.prepare('SELECT count(*) AS n FROM transfers').get().n}`
const first = await send(1, 2, 300)
assert first.status === 201 && first.text === '{"id":1,"balance":700}' && state() === '700,300,50/1'
const amounts = await Promise.all([0, -5, 1.5, '100', undefined, null].map((cents) => send(1, 2, cents)))
assert amounts.every((r) => r.status === 400 && r.body.error === 'cents must be a positive whole number') && (await send(1, 1, 5)).body.error === 'Choose two different accounts' && state() === '700,300,50/1'
const nobody = await send(1, 9, 100), ghost = await send(9, 1, 100), poor = await send(3, 1, 51)
assert nobody.status === 404 && nobody.body.error === 'Account not found' && ghost.status === 404 && poor.status === 409 && poor.body.error === 'Not enough money' && state() === '700,300,50/1'
assert (await send(3, 1, 50)).body.balance === 0 && (await send(2, 1, 100)).status === 201 && state() === '850,200,0/3'
const ada = await request(app).get('/accounts/1'), lost = await request(app).get('/accounts/9')
assert ada.text === '{"id":1,"owner":"Ada","cents":850,"transfers":[{"id":3,"with":"Bo","cents":100},{"id":2,"with":"Cy","cents":50},{"id":1,"with":"Bo","cents":-300}]}' && lost.status === 404 && lost.body.error === 'Account not found' && (await request(app).get('/accounts/3')).body.transfers.length === 1
db.exec("CREATE TRIGGER no_more BEFORE INSERT ON transfers BEGIN SELECT RAISE(ABORT, 'disk full'); END"); const failed = await send(1, 2, 10)
assert failed.status === 500 && failed.text === '{"error":"Something went wrong"}' && state() === '850,200,0/3'
```

```solution
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp(db) {
  const problem = (status, message) => Object.assign(new Error(message), { status })
  const account = (id) => {
    const row = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id)
    if (!row) throw problem(404, 'Account not found')
    return row
  }

  function transfer(from, to, cents) {
    db.exec('BEGIN')
    try {
      account(from)
      account(to)
      const taken = db.prepare('UPDATE accounts SET cents = cents - ? WHERE id = ? AND cents >= ?').run(cents, from, cents)
      if (taken.changes === 0) throw problem(409, 'Not enough money')
      db.prepare('UPDATE accounts SET cents = cents + ? WHERE id = ?').run(cents, to)
      const { lastInsertRowid } = db.prepare('INSERT INTO transfers (from_id, to_id, cents) VALUES (?, ?, ?)').run(from, to, cents)
      const result = { id: lastInsertRowid, balance: account(from).cents }
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  const app = express()
  app.use(express.json())

  app.post('/transfers', (req, res) => {
    const { from, to, cents } = req.body
    if (!Number.isInteger(cents) || cents < 1) throw problem(400, 'cents must be a positive whole number')
    if (from === to) throw problem(400, 'Choose two different accounts')
    res.status(201).json(transfer(from, to, cents))
  })

  app.get('/accounts/:id', (req, res) => {
    const { id, owner, cents } = account(Number(req.params.id))
    const transfers = db.prepare(`
      SELECT t.id, a.owner AS "with", CASE WHEN t.from_id = :id THEN -t.cents ELSE t.cents END AS cents
      FROM transfers t
      JOIN accounts a ON a.id = CASE WHEN t.from_id = :id THEN t.to_id ELSE t.from_id END
      WHERE t.from_id = :id OR t.to_id = :id
      ORDER BY t.id DESC
    `).all({ id })
    res.json({ id, owner, cents, transfers })
  })

  app.use((error, req, res, next) => {
    res.status(error.status ?? 500).json({ error: error.status ? error.message : 'Something went wrong' })
  })
  return app
}
```
