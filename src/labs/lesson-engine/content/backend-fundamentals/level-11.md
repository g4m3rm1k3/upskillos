---
series: backend-fundamentals
level: 11
title: Final Project — A Lending Library
lang: javascript
---

# Final Project — A Lending Library

You have all the parts. Now you put them together into one API that you could really run: a library where members borrow books, and wait in line when a book is out.

You build it in four pieces, and each has its own tests: the **database**, the **rules**, the **HTTP layer**, and the **reminders** that go out by themselves. The last challenge joins them. Take your time, and write your own solution before you look at mine.

## Plan before you type

Start with the questions that a customer wouldn't think of. In a library, that means:

- Two members borrow the last copy at the same moment. Who gets it?
- A member whose request was lost in the tunnel taps "Borrow" again. Do they now have two?
- A book comes back. Does the next person in the line get it, or whoever is quickest?
- What must **never** be true, whatever happens?

The last one is the most useful. Such a sentence is called an **invariant**. A good one can be made a rule of the database, so that no bug in your code can break it. Compare the two:

```javascript
const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(':memory:')
db.exec(`
  CREATE TABLE loans (
    id INTEGER PRIMARY KEY,
    copy_id INTEGER NOT NULL,
    member_id INTEGER NOT NULL,
    returned_at INTEGER
  );
  -- At most one open loan for each copy. Returned ones don't count.
  CREATE UNIQUE INDEX one_open_loan ON loans (copy_id) WHERE returned_at IS NULL;
`)
const lend = (copy, member) => {
  try {
    db.prepare('INSERT INTO loans (copy_id, member_id) VALUES (?, ?)').run(copy, member)
    return 'lent'
  } catch (error) { return error.message }
}
console.log(lend(1, 7))
console.log(lend(1, 8))
db.exec('UPDATE loans SET returned_at = 1000 WHERE copy_id = 1')
console.log(lend(1, 8))
```

```output
lent
UNIQUE constraint failed: loans.copy_id
lent
```

An index with a `WHERE` is a **partial index**. This one says "a copy is with one person at a time" in a single line, for this program, for the next one, and for the person who types SQL by hand at midnight.

## The layers

```text
   HTTP layer      reads the request, checks its shape, chooses the status
       |
     rules         "at most 3 loans", "the first in line comes first"
       |
    database       tables, and the invariants that must never break
```

Each layer talks only to the one below. The rules know nothing about status codes. They throw errors with a **code**, such as `NO_COPY`, and the HTTP layer has a table that turns codes into statuses. So you can test the rules without HTTP, and use them from the reminder job, which has no request at all.

```check
Where does the rule "a member may have at most 3 books" belong?
- [ ] In the route, next to the check of the body :: Then the next route, and the import script, and the admin page can each forget it.
- [x] In the rules, inside the same transaction as the loan :: Counting and lending have to be one step. Otherwise two requests both count 2 and both lend.
- [ ] In the web page: hide the button after 3 books :: That's a help for the user. It isn't a rule.
```

```check
Two members want the last copy at the same moment. The rules look for a free copy and then insert the loan, and the partial index is there too. What does the index add?
- [ ] Nothing, the transaction is enough :: With one connection it is. As soon as there are two servers, or a stronger or weaker kind of transaction, that depends on settings you may not know.
- [x] If the check above is ever wrong, the second loan fails with an error, and the copy isn't lent twice :: The code is there to give a friendly answer. The database is there to make sure.
- [ ] It makes the search for free copies faster :: It may do that too, but it isn't why you want it here.
```

## Before you start

Some advice for a piece of work of this size:

- **Read all the rules once, then do one at a time.** Run the tests after each one. The names of the failing tests tell you what's next.
- **Write SQL that answers the question.** "A free copy of this book" is one query. If you find yourself loading all copies and looping, stop and think again.
- **One transaction for each action.** Write a small helper that begins, commits, and rolls back when something throws.
- **Time comes from outside**, as `now()` in milliseconds. You learned why in level 6.

**Common mistakes:**

- **A stored fact that can also be worked out.** A column `is_available` next to the loans will be wrong one day. Ask the loans.
- **Answering before the transaction is over.** Commit first, then answer.
- **Sending raw rows.** A column that you add for yourself is suddenly public.

**Debug tip:** when a big test fails, play it by hand at the bottom of your code: create the database, take the same steps, and `console.log` the tables after each. `db.prepare('SELECT * FROM loans').all()` shows more than ten minutes of staring.

## Challenge: library_schema

Write `createDatabase()`, which returns a new `DatabaseSync(':memory:')` with foreign keys switched on (`PRAGMA foreign_keys = ON`) and these tables. The invariants are the point here: the **database** has to refuse whatever would break them.

- `members`: `id`, `name` (not empty), `email` (unique, no matter whether the letters are large or small)
- `books`: `id`, `title` (not empty)
- `copies`: `id`, `book_id`. A copy belongs to a book that exists.
- `loans`: `id`, `copy_id`, `member_id`, `lent_at`, `due_at`, `returned_at` (`NULL` while it's out). `due_at` is after `lent_at`, `returned_at` isn't before `lent_at`, and a copy has at most one open loan.
- `holds` (the waiting line): `id`, `book_id`, `member_id`, `created_at`. A member can wait for a book only once at a time.

All columns except `returned_at` are required. A member who has loans can't be deleted. If a member is deleted, their holds go too.

**▶ Run Tests** tries to put nonsense into your tables.

```hint
Rules for one row go into a `CHECK`: `name TEXT NOT NULL CHECK (trim(name) <> '')`, or `CHECK (due_at > lent_at)` at the end of the table.
---
`email TEXT NOT NULL UNIQUE COLLATE NOCASE` ignores the size of letters. "At most one open loan" is the partial index from the lesson.
---
`REFERENCES members (id)` refuses to delete a member who is still used. `REFERENCES members (id) ON DELETE CASCADE` deletes the rows that belong to them. Use the first for loans and the second for holds.
```

```challenge
const { DatabaseSync } = require('node:sqlite')

function createDatabase() {
  const db = new DatabaseSync(':memory:')
  db.exec(`
    CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT, email TEXT);
    CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT);
    CREATE TABLE copies (id INTEGER PRIMARY KEY, book_id INTEGER);
    CREATE TABLE loans (id INTEGER PRIMARY KEY, copy_id INTEGER, member_id INTEGER, lent_at INTEGER, due_at INTEGER, returned_at INTEGER);
    CREATE TABLE holds (id INTEGER PRIMARY KEY, book_id INTEGER, member_id INTEGER, created_at INTEGER);
  `)
  return db
}
```

```test
const db = createDatabase(), ok = (sql) => { try { db.exec(sql); return true } catch { return false } }
const good = ["INSERT INTO members (id, name, email) VALUES (1, 'Ada', 'ada@x.org'), (2, 'Bo', 'bo@x.org'), (3, 'Cy', 'cy@x.org')", "INSERT INTO books (id, title) VALUES (1, 'SQL'), (2, 'CSS')", 'INSERT INTO copies (id, book_id) VALUES (1, 1), (2, 1), (3, 2)', 'INSERT INTO loans (copy_id, member_id, lent_at, due_at) VALUES (1, 1, 100, 200)', 'INSERT INTO holds (book_id, member_id, created_at) VALUES (1, 2, 100), (2, 2, 100), (1, 3, 100)'].map(ok)
assert good.every(Boolean)
assert !ok("INSERT INTO members (name, email) VALUES ('Eve', 'ADA@x.org')") && !ok("INSERT INTO members (name, email) VALUES ('  ', 'e@x.org')") && !ok("INSERT INTO members (name) VALUES ('Eve')") && !ok("INSERT INTO books (title) VALUES ('')") && !ok('INSERT INTO books (title) VALUES (NULL)')
assert !ok('INSERT INTO copies (book_id) VALUES (99)') && !ok('INSERT INTO loans (copy_id, member_id, lent_at, due_at) VALUES (99, 1, 1, 2)') && !ok('INSERT INTO loans (copy_id, member_id, lent_at, due_at) VALUES (2, 99, 1, 2)') && !ok('INSERT INTO holds (book_id, member_id, created_at) VALUES (99, 1, 1)') && !ok('INSERT INTO copies (book_id) VALUES (NULL)')
assert !ok('INSERT INTO loans (copy_id, member_id, lent_at, due_at) VALUES (1, 2, 150, 250)') && ok('UPDATE loans SET returned_at = 100 WHERE copy_id = 1') && ok('INSERT INTO loans (copy_id, member_id, lent_at, due_at) VALUES (1, 2, 150, 250)') && ok('INSERT INTO loans (copy_id, member_id, lent_at, due_at, returned_at) VALUES (1, 1, 10, 20, 15)')
assert !ok('INSERT INTO loans (copy_id, member_id, lent_at, due_at) VALUES (2, 1, 100, 100)') && !ok('INSERT INTO loans (copy_id, member_id, lent_at, due_at, returned_at) VALUES (2, 1, 100, 200, 99)') && !ok('INSERT INTO loans (copy_id, member_id, lent_at) VALUES (2, 1, 100)') && !ok('INSERT INTO holds (book_id, member_id, created_at) VALUES (1, 2, 300)') && !ok('INSERT INTO holds (book_id, member_id) VALUES (2, 1)')
assert !ok('DELETE FROM members WHERE id = 1') && ok('DELETE FROM members WHERE id = 3') && db.prepare('SELECT count(*) AS n FROM holds').get().n === 2 && createDatabase().prepare('SELECT count(*) AS n FROM members').get().n === 0
```

```solution
const { DatabaseSync } = require('node:sqlite')

function createDatabase() {
  const db = new DatabaseSync(':memory:')
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE members (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL CHECK (trim(name) <> ''),
      email TEXT NOT NULL UNIQUE COLLATE NOCASE
    );
    CREATE TABLE books (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL CHECK (trim(title) <> '')
    );
    CREATE TABLE copies (
      id INTEGER PRIMARY KEY,
      book_id INTEGER NOT NULL REFERENCES books (id)
    );
    CREATE TABLE loans (
      id INTEGER PRIMARY KEY,
      copy_id INTEGER NOT NULL REFERENCES copies (id),
      member_id INTEGER NOT NULL REFERENCES members (id),
      lent_at INTEGER NOT NULL,
      due_at INTEGER NOT NULL,
      returned_at INTEGER,
      CHECK (due_at > lent_at),
      CHECK (returned_at >= lent_at)
    );
    CREATE UNIQUE INDEX one_open_loan ON loans (copy_id) WHERE returned_at IS NULL;

    CREATE TABLE holds (
      id INTEGER PRIMARY KEY,
      book_id INTEGER NOT NULL REFERENCES books (id),
      member_id INTEGER NOT NULL REFERENCES members (id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      UNIQUE (book_id, member_id)
    );
  `)
  return db
}
```

## Challenge: library_rules

Write `createLibrary({ db, now })`. The tables are there already, in the starting code. A rule that is broken throws an `Error` whose `code` is one of those in capitals.

- `borrow(memberId, bookId)` lends a free copy (the one with the smallest id) for 14 days, and returns `{ loanId, dueAt }`. The checks, in this order:
  - `NO_BOOK`: there is no such book.
  - `ALREADY_BORROWED`: the member has a copy of this book out.
  - `OVERDUE`: the member has any loan with `due_at < now()` that isn't returned.
  - `TOO_MANY`: the member has 3 open loans.
  - `NO_COPY`: no copy for this member. Free copies are kept for the line: with 2 free copies, only the first 2 in the line can borrow. Somebody who isn't in the line needs more free copies than there are people waiting.
  - Borrowing takes the member out of the line for this book.
- `hold(memberId, bookId)` puts the member at the end of the line, and returns their position, counted from 1. `NO_BOOK` and `ALREADY_BORROWED` as above. If they wait already, it returns the position that they have.
- `giveBack(memberId, loanId)` ends a loan. Returns `{ late }`, the number of days that it's late, begun days counting as whole ones, or 0. `NO_LOAN`: this member has no such open loan.

The line is ordered by `id`. Each action either happens completely or not at all.

**▶ Run Tests** opens the library for a few weeks.

```hint
Free copies of a book: `SELECT id FROM copies WHERE book_id = ? AND id NOT IN (SELECT copy_id FROM loans WHERE returned_at IS NULL) ORDER BY id`.
---
The number of people **in front of** a member: all of the holds for the book with a smaller `id` than the member's own hold, or all of them if they aren't waiting. They can borrow if `free.length > inFront`.
---
`const fail = (code) => { throw Object.assign(new Error(code), { code }) }`. Days late: `Math.max(0, Math.ceil((now() - loan.due_at) / DAY))`.
```

```challenge
const { DatabaseSync } = require('node:sqlite')

function createDatabase() {
  const db = new DatabaseSync(':memory:')
  db.exec(`
    CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
    CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
    CREATE TABLE copies (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id));
    CREATE TABLE loans (id INTEGER PRIMARY KEY, copy_id INTEGER NOT NULL, member_id INTEGER NOT NULL,
      lent_at INTEGER NOT NULL, due_at INTEGER NOT NULL, returned_at INTEGER);
    CREATE UNIQUE INDEX one_open_loan ON loans (copy_id) WHERE returned_at IS NULL;
    CREATE TABLE holds (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL, member_id INTEGER NOT NULL,
      created_at INTEGER NOT NULL, UNIQUE (book_id, member_id));
    INSERT INTO members VALUES (1, 'Ada'), (2, 'Bo'), (3, 'Cy'), (4, 'Di');
    INSERT INTO books VALUES (1, 'SQL'), (2, 'CSS'), (3, 'Git'), (4, 'HTTP'), (5, 'Lost');
    INSERT INTO copies VALUES (10, 1), (11, 1), (20, 2), (30, 3), (40, 4);
  `)
  return db
}

function createLibrary({ db, now }) {
  return {
    borrow(memberId, bookId) {
      const copy = db.prepare('SELECT * FROM copies WHERE book_id = ?').get(bookId)
      const { lastInsertRowid } = db.prepare('INSERT INTO loans (copy_id, member_id, lent_at, due_at) VALUES (?, ?, ?, ?)')
        .run(copy.id, memberId, now(), now() + 1)
      return { loanId: lastInsertRowid }
    },
    hold(memberId, bookId) {},
    giveBack(memberId, loanId) {},
  }
}
```

```test
const D = 86400000, setup = () => { const w = { time: 0, db: createDatabase() }; const lib = createLibrary({ db: w.db, now: () => w.time }); w.t = (name, ...args) => { try { return lib[name](...args) } catch (error) { return error.code ?? error.message } }; w.count = (sql) => w.db.prepare(`SELECT count(*) AS n FROM ${sql}`).get().n; return w }
const a = setup(), first = a.t('borrow', 1, 1), second = a.t('borrow', 2, 1)
assert first.dueAt === 14 * D && a.db.prepare('SELECT group_concat(copy_id) AS c FROM loans').get().c === '10,11' && a.t('borrow', 3, 1) === 'NO_COPY' && a.t('borrow', 1, 1) === 'ALREADY_BORROWED' && a.t('borrow', 1, 99) === 'NO_BOOK' && a.t('borrow', 1, 5) === 'NO_COPY'
const places = [a.t('hold', 3, 1), a.t('hold', 4, 1), a.t('hold', 3, 1), a.t('hold', 4, 1), a.t('hold', 1, 1), a.t('hold', 1, 99), a.t('hold', 1, 2)]
assert places.join() === '1,2,1,2,ALREADY_BORROWED,NO_BOOK,1'
const back = a.t('giveBack', 1, first.loanId), quick = [a.t('borrow', 1, 1), a.t('borrow', 4, 1)], inLine = a.t('borrow', 3, 1)
assert back.late === 0 && quick.join() === 'NO_COPY,NO_COPY' && inLine.loanId > 0 && a.count('holds WHERE book_id = 1') === 1 && a.t('hold', 1, 1) === 2
const b = setup(); b.t('hold', 1, 1); const spare = b.t('borrow', 3, 1), none = b.t('borrow', 4, 1), kept = b.t('borrow', 1, 1)
assert spare.loanId > 0 && none === 'NO_COPY' && kept.loanId > 0 && b.count('holds') === 0
const c = setup(), loan = c.t('borrow', 1, 2); c.t('borrow', 1, 3); c.t('borrow', 1, 4); const fourth = c.t('borrow', 1, 1); c.time = 14 * D; const onTime = c.t('borrow', 1, 1); c.time += 1; const overdue = c.t('borrow', 1, 1), stranger = c.t('giveBack', 2, loan.loanId), late = c.t('giveBack', 1, loan.loanId)
assert fourth === 'TOO_MANY' && onTime === 'TOO_MANY' && overdue === 'OVERDUE' && stranger === 'NO_LOAN' && late.late === 1 && c.t('giveBack', 1, loan.loanId) === 'NO_LOAN' && c.t('giveBack', 1, 99) === 'NO_LOAN' && c.t('borrow', 1, 1) === 'OVERDUE' && c.t('borrow', 2, 2).dueAt === 28 * D + 1
const d = setup(); d.t('hold', 1, 2); d.db.exec("CREATE TRIGGER broken BEFORE DELETE ON holds BEGIN SELECT raise(ABORT, 'disk full'); END"); const crash = d.t('borrow', 1, 2); d.db.exec('DROP TRIGGER broken')
assert typeof crash === 'string' && d.count('loans') === 0 && d.t('borrow', 1, 2).loanId > 0 && d.count('holds') === 0
```

```solution
const { DatabaseSync } = require('node:sqlite')

function createDatabase() {
  const db = new DatabaseSync(':memory:')
  db.exec(`
    CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
    CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
    CREATE TABLE copies (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books (id));
    CREATE TABLE loans (id INTEGER PRIMARY KEY, copy_id INTEGER NOT NULL, member_id INTEGER NOT NULL,
      lent_at INTEGER NOT NULL, due_at INTEGER NOT NULL, returned_at INTEGER);
    CREATE UNIQUE INDEX one_open_loan ON loans (copy_id) WHERE returned_at IS NULL;
    CREATE TABLE holds (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL, member_id INTEGER NOT NULL,
      created_at INTEGER NOT NULL, UNIQUE (book_id, member_id));
    INSERT INTO members VALUES (1, 'Ada'), (2, 'Bo'), (3, 'Cy'), (4, 'Di');
    INSERT INTO books VALUES (1, 'SQL'), (2, 'CSS'), (3, 'Git'), (4, 'HTTP'), (5, 'Lost');
    INSERT INTO copies VALUES (10, 1), (11, 1), (20, 2), (30, 3), (40, 4);
  `)
  return db
}

function createLibrary({ db, now }) {
  const DAY = 24 * 60 * 60 * 1000
  const LOAN_DAYS = 14
  const MOST_LOANS = 3
  const fail = (code) => { throw Object.assign(new Error(code), { code }) }

  function transaction(action) {
    db.exec('BEGIN')
    try {
      const result = action()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  const openLoans = (memberId) => db.prepare(`
    SELECT loans.*, copies.book_id FROM loans JOIN copies ON copies.id = loans.copy_id
    WHERE member_id = ? AND returned_at IS NULL
  `).all(memberId)
  const freeCopies = (bookId) => db.prepare(`
    SELECT id FROM copies
    WHERE book_id = ? AND id NOT IN (SELECT copy_id FROM loans WHERE returned_at IS NULL)
    ORDER BY id
  `).all(bookId)
  const waiting = (bookId) => db.prepare('SELECT member_id FROM holds WHERE book_id = ? ORDER BY id').all(bookId).map((hold) => hold.member_id)

  function checkBook(memberId, bookId) {
    if (!db.prepare('SELECT id FROM books WHERE id = ?').get(bookId)) fail('NO_BOOK')
    const loans = openLoans(memberId)
    if (loans.some((loan) => loan.book_id === bookId)) fail('ALREADY_BORROWED')
    return loans
  }

  return {
    borrow: (memberId, bookId) => transaction(() => {
      const loans = checkBook(memberId, bookId)
      if (loans.some((loan) => loan.due_at < now())) fail('OVERDUE')
      if (loans.length >= MOST_LOANS) fail('TOO_MANY')

      const line = waiting(bookId)
      const inFront = line.includes(memberId) ? line.indexOf(memberId) : line.length
      const free = freeCopies(bookId)
      if (free.length <= inFront) fail('NO_COPY')

      const dueAt = now() + LOAN_DAYS * DAY
      const { lastInsertRowid: loanId } = db.prepare('INSERT INTO loans (copy_id, member_id, lent_at, due_at) VALUES (?, ?, ?, ?)')
        .run(free[0].id, memberId, now(), dueAt)
      db.prepare('DELETE FROM holds WHERE book_id = ? AND member_id = ?').run(bookId, memberId)
      return { loanId, dueAt }
    }),

    hold: (memberId, bookId) => transaction(() => {
      checkBook(memberId, bookId)
      db.prepare('INSERT INTO holds (book_id, member_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').run(bookId, memberId, now())
      return waiting(bookId).indexOf(memberId) + 1
    }),

    giveBack: (memberId, loanId) => transaction(() => {
      const loan = openLoans(memberId).find((one) => one.id === loanId)
      if (!loan) fail('NO_LOAN')
      db.prepare('UPDATE loans SET returned_at = ? WHERE id = ?').run(now(), loanId)
      return { late: Math.max(0, Math.ceil((now() - loan.due_at) / DAY)) }
    }),
  }
}
```

## Challenge: library_api

Now the HTTP layer. Write `createApp({ library, findMember, log })`. `library` has the three functions from the last challenge, and each may throw errors with a `code`. `findMember(token)` returns `{ id, name }` or `null`.

- Every request except `GET /healthz` (200, `{ ok: true }`) needs the header `Authorization: Bearer <token>`. Otherwise 401 with `{ error: 'Sign in first' }`.
- `POST /loans` with `{ bookId }`: 201, `{ id, dueAt }`, and `Location: /loans/<id>`. `dueAt` is an ISO text, such as `2027-03-01T00:00:00.000Z`.
- `POST /holds` with `{ bookId }`: 200 with `{ position }`
- `POST /loans/:id/return`: 200 with `{ late }`
- `bookId` and `:id` have to be whole numbers of 1 or more. In the body only a real number counts, and `"5"` doesn't. Otherwise 400 with `{ error: 'bookId must be a whole number of 1 or more' }` (or `id must be …`).
- Codes: `NO_BOOK` and `NO_LOAN` give 404, and `ALREADY_BORROWED`, `OVERDUE`, `TOO_MANY` and `NO_COPY` give 409. The answer is `{ error: <a sentence for people>, code }`. Choose the sentences yourself.
- Broken JSON: 400 with `{ error: 'The body is not valid JSON' }`. Unknown addresses: 404 with `{ error: 'Not found' }`.
- Any other error: `log(error)` is called, and the answer is 500 with `{ error: 'Something went wrong' }`. Nothing of the real message gets out.

**▶ Run Tests** uses a pretend library, so only this layer is tested.

```hint
Put the codes into an object: `{ NO_BOOK: [404, 'We do not have this book'], … }`, and look them up in one error handler at the end. Use `Object.hasOwn`, so that a code like `constructor` isn't found.
---
Order: `express.json()`, `/healthz`, the check of the token, the three routes, the 404, the error handler. An error of broken JSON has `error.type === 'entity.parse.failed'`.
---
`function wholeNumber(value, name)` returns the value or throws an error with `status: 400`. For `:id`, check the text first with `/^\d+$/`, and then turn it into a number.
```

```challenge
const express = require('express')
const request = require('supertest')

function createApp({ library, findMember, log }) {
  const app = express()
  app.use(express.json())
  app.post('/loans', (req, res) => {
    res.json(library.borrow(1, req.body.bookId))
  })
  return app
}
```

```test
const calls = [], logged = []; let trouble = null; const act = (name, result) => (...args) => { calls.push(`${name}(${args.map((a) => JSON.stringify(a)).join()})`); if (trouble) throw trouble; return result }
const app = createApp({ library: { borrow: act('borrow', { loanId: 5, dueAt: Date.UTC(2027, 2, 1) }), hold: act('hold', 2), giveBack: act('giveBack', { late: 0 }) }, findMember: (token) => (token === 'ada-token' ? { id: 7, name: 'Ada' } : null), log: (error) => logged.push(error.message) })
const post = (path, body, token = 'ada-token') => request(app).post(path).set('Authorization', `Bearer ${token}`).send(body), withCode = async (code) => { trouble = Object.assign(new Error('internal detail'), { code }); const r = await post('/loans', { bookId: 1 }); trouble = null; return r }
const loan = await post('/loans', { bookId: 3, memberId: 99 }), line = await post('/holds', { bookId: 3 }), back = await post('/loans/12/return')
assert loan.status === 201 && loan.text === '{"id":5,"dueAt":"2027-03-01T00:00:00.000Z"}' && loan.headers.location === '/loans/5' && line.status === 200 && line.text === '{"position":2}' && back.status === 200 && back.text === '{"late":0}' && calls.join(' ') === 'borrow(7,3) hold(7,3) giveBack(7,12)'
const health = await request(app).get('/healthz'), outside = await Promise.all([request(app).post('/loans').send({ bookId: 1 }), post('/loans', { bookId: 1 }, 'wrong'), request(app).get('/nowhere')])
assert health.text === '{"ok":true}' && outside.every((r) => r.status === 401 && r.body.error === 'Sign in first') && calls.length === 3
const bad = await Promise.all([{}, { bookId: '5' }, { bookId: 0 }, { bookId: 1.5 }, { bookId: null }].flatMap((body) => [post('/loans', body), post('/holds', body)])), badIds = await Promise.all(['abc', '0', '1.5', '-1'].map((id) => post(`/loans/${id}/return`)))
assert bad.every((r) => r.status === 400 && r.body.error === 'bookId must be a whole number of 1 or more') && badIds.every((r) => r.status === 400 && r.body.error === 'id must be a whole number of 1 or more') && calls.length === 3
const codes = ['NO_BOOK', 'NO_LOAN', 'ALREADY_BORROWED', 'OVERDUE', 'TOO_MANY', 'NO_COPY'], refused = []; for (const code of codes) refused.push(await withCode(code))
assert refused.map((r) => r.status).join() === '404,404,409,409,409,409' && refused.every((r, i) => r.body.code === codes[i] && r.body.error.length > 5 && r.body.error !== codes[i] && !/internal/.test(r.text)) && new Set(refused.map((r) => r.body.error)).size === 6 && logged.length === 0
const crash = await withCode('SQLITE_FULL'), odd = await withCode('constructor'), broken = await request(app).post('/loans').set('Authorization', 'Bearer ada-token').set('Content-Type', 'application/json').send('{"bookId":'), lost = await request(app).get('/nowhere').set('Authorization', 'Bearer ada-token')
assert [crash, odd].every((r) => r.status === 500 && r.text === '{"error":"Something went wrong"}') && logged.join() === 'internal detail,internal detail' && broken.status === 400 && broken.body.error === 'The body is not valid JSON' && lost.status === 404 && lost.body.error === 'Not found'
```

```solution
const express = require('express')
const request = require('supertest')

function createApp({ library, findMember, log }) {
  const REFUSALS = {
    NO_BOOK: [404, 'We do not have this book'],
    NO_LOAN: [404, 'You have no such loan'],
    ALREADY_BORROWED: [409, 'You already have this book'],
    OVERDUE: [409, 'Please bring back your overdue books first'],
    TOO_MANY: [409, 'You can borrow 3 books at a time'],
    NO_COPY: [409, 'All copies are out or kept for somebody'],
  }
  const problem = (status, message) => Object.assign(new Error(message), { status })
  function wholeNumber(value, name) {
    if (!Number.isInteger(value) || value < 1) throw problem(400, `${name} must be a whole number of 1 or more`)
    return value
  }

  const app = express()
  app.use(express.json())
  app.get('/healthz', (req, res) => res.json({ ok: true }))

  app.use((req, res, next) => {
    const token = /^Bearer (.+)$/.exec(req.get('Authorization') ?? '')?.[1]
    req.member = token ? findMember(token) : null
    if (!req.member) throw problem(401, 'Sign in first')
    next()
  })

  app.post('/loans', (req, res) => {
    const { loanId, dueAt } = library.borrow(req.member.id, wholeNumber(req.body?.bookId, 'bookId'))
    res.status(201).location(`/loans/${loanId}`).json({ id: loanId, dueAt: new Date(dueAt).toISOString() })
  })
  app.post('/holds', (req, res) => {
    res.json({ position: library.hold(req.member.id, wholeNumber(req.body?.bookId, 'bookId')) })
  })
  app.post('/loans/:id/return', (req, res) => {
    const id = /^\d+$/.test(req.params.id) ? Number(req.params.id) : NaN
    res.json(library.giveBack(req.member.id, wholeNumber(id, 'id')))
  })

  app.use((req, res) => { throw problem(404, 'Not found') })
  app.use((error, req, res, next) => {
    if (Object.hasOwn(REFUSALS, error.code ?? '')) {
      const [status, message] = REFUSALS[error.code]
      return res.status(status).json({ error: message, code: error.code })
    }
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'The body is not valid JSON' })
    if (error.status) return res.status(error.status).json({ error: error.message })
    log(error)
    res.status(500).json({ error: 'Something went wrong' })
  })
  return app
}
```

## Challenge: library_reminders

The last piece runs without anybody asking. Write `createReminders({ db, now, mailer })` with an async function `run()` that is called every few minutes, sometimes on two servers at once.

The tables `members`, `books`, `copies` and `loans` are as before, and there is one more: `reminders (loan_id INTEGER, kind TEXT, state TEXT, PRIMARY KEY (loan_id, kind))`.

- A loan that isn't returned and is due within the next 2 days gets one mail of the kind `'soon'`. (Exactly 2 days counts, and so does due right now.)
- One that is overdue (`due_at < now()`) gets one mail of the kind `'late'`. It then gets no `'soon'` any more.
- `await mailer.send({ to, subject })`, with the subject `Due soon: <title>` or `Overdue: <title>`, in the order of `due_at`, then loan id
- Each kind is sent once for each loan, even when `run()` runs twice at the same time.
- If a mail fails, the others still go out, and the next `run()` tries the failed one again.
- `run()` resolves to `{ sent, failed }`.

**▶ Run Tests** lets the days pass, with two servers and a mail service that has bad days.

```hint
Find what is due with one query that joins the four tables, `WHERE returned_at IS NULL AND due_at <= ?`. The kind is `due_at < now() ? 'late' : 'soon'`.
---
Claim before you send: `INSERT INTO reminders VALUES (?, ?, 'sending') ON CONFLICT DO NOTHING`. If `changes` is 0, somebody else has it, or it was sent long ago.
---
After sending, set `state` to `'sent'`. If sending fails, delete your claim, so that the next run can take it. Put the `try` inside the loop.
```

```challenge
const { DatabaseSync } = require('node:sqlite')

function createReminders({ db, now, mailer }) {
  return {
    async run() {
      const loans = db.prepare('SELECT * FROM loans').all()
      for (const loan of loans) await mailer.send({ to: loan.member_id, subject: 'Your book' })
      return { sent: loans.length, failed: 0 }
    },
  }
}
```

```test
const D = 86400000, setup = (loans) => { const w = { time: 0, mails: [], bad: null, db: new DatabaseSync(':memory:') }; w.db.exec("CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT, email TEXT); CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT); CREATE TABLE copies (id INTEGER PRIMARY KEY, book_id INTEGER); CREATE TABLE loans (id INTEGER PRIMARY KEY, copy_id INTEGER, member_id INTEGER, lent_at INTEGER, due_at INTEGER, returned_at INTEGER); CREATE TABLE reminders (loan_id INTEGER, kind TEXT, state TEXT, PRIMARY KEY (loan_id, kind)); INSERT INTO members VALUES (1, 'Ada', 'ada@x.org'), (2, 'Bo', 'bo@x.org'); INSERT INTO books VALUES (1, 'SQL'), (2, 'CSS'); INSERT INTO copies VALUES (10, 1), (20, 2), (21, 2)"); loans.forEach((l) => w.db.prepare('INSERT INTO loans VALUES (?, ?, ?, -1, ?, ?)').run(...l)); const mailer = { async send({ to, subject }) { await new Promise((resolve) => setTimeout(resolve, 1)); if (w.bad === to) throw new Error('mailbox full'); w.mails.push(`${to} ${subject}`) } }; w.make = () => createReminders({ db: w.db, now: () => w.time, mailer }); w.run = async (r = w.make()) => { w.mails = []; const { sent, failed } = await r.run(); return `${sent}/${failed} ${w.mails.join('; ')}` }; return w }
const a = setup([[1, 10, 1, 14 * D, null], [2, 20, 2, 13 * D, null], [3, 21, 1, 3 * D, 2 * D]]), quiet = await a.run(); a.time = 11 * D - 1; const before = await a.run(); a.time = 11 * D; const bo = await a.run(), once = await a.run(); a.time = 12 * D; const ada = await a.run()
assert quiet === '0/0 ' && before === '0/0 ' && bo === '1/0 bo@x.org Due soon: CSS' && once === '0/0 ' && ada === '1/0 ada@x.org Due soon: SQL'
a.time = 13 * D; const exact = await a.run(); a.time += 1; const late = await a.run(); a.db.exec('UPDATE loans SET returned_at = 1 WHERE id = 1'); a.time = 30 * D; const returned = await a.run()
assert exact === '0/0 ' && late === '1/0 bo@x.org Overdue: CSS' && returned === '0/0 '
const b = setup([[1, 10, 1, 5 * D, null], [2, 20, 2, 4 * D, null], [3, 21, 1, 4 * D, null]]); b.time = 4 * D; const order = await b.run()
assert order === '3/0 bo@x.org Due soon: CSS; ada@x.org Due soon: CSS; ada@x.org Due soon: SQL'
const c = setup([[1, 10, 1, 5 * D, null], [2, 20, 2, 4 * D, null]]); c.time = 9 * D; const both = await Promise.all([c.make().run(), c.make().run()]); const twice = c.mails.slice().sort().join(); const nothing = await c.run()
assert both[0].sent + both[1].sent === 2 && both[0].failed + both[1].failed === 0 && twice === 'ada@x.org Overdue: SQL,bo@x.org Overdue: CSS' && nothing === '0/0 '
const d = setup([[1, 10, 1, 5 * D, null], [2, 20, 2, 4 * D, null]]); d.time = 4 * D; d.bad = 'bo@x.org'; const half = await d.run(), stillBad = await d.run(); d.bad = null; const healed = await d.run()
assert half === '1/1 ada@x.org Due soon: SQL' && stillBad === '0/1 ' && healed === '1/0 bo@x.org Due soon: CSS' && (await d.run()) === '0/0 '
```

```solution
const { DatabaseSync } = require('node:sqlite')

function createReminders({ db, now, mailer }) {
  const DAY = 24 * 60 * 60 * 1000
  const claim = (id, kind) => db.prepare("INSERT INTO reminders (loan_id, kind, state) VALUES (?, ?, 'sending') ON CONFLICT DO NOTHING").run(id, kind).changes === 1
  const markSent = (id, kind) => db.prepare("UPDATE reminders SET state = 'sent' WHERE loan_id = ? AND kind = ?").run(id, kind)
  const release = (id, kind) => db.prepare('DELETE FROM reminders WHERE loan_id = ? AND kind = ?').run(id, kind)

  return {
    async run() {
      const due = db.prepare(`
        SELECT loans.id, loans.due_at, members.email, books.title
        FROM loans
        JOIN members ON members.id = loans.member_id
        JOIN copies ON copies.id = loans.copy_id
        JOIN books ON books.id = copies.book_id
        WHERE loans.returned_at IS NULL AND loans.due_at <= ?
        ORDER BY loans.due_at, loans.id
      `).all(now() + 2 * DAY)

      const result = { sent: 0, failed: 0 }
      for (const loan of due) {
        const kind = loan.due_at < now() ? 'late' : 'soon'
        if (!claim(loan.id, kind)) continue
        try {
          await mailer.send({ to: loan.email, subject: `${kind === 'late' ? 'Overdue' : 'Due soon'}: ${loan.title}` })
          markSent(loan.id, kind)
          result.sent += 1
        } catch {
          release(loan.id, kind)
          result.failed += 1
        }
      }
      return result
    },
  }
}
```

## What you can do now

You have written, and tested, an API with everything that a first version for real users needs: rules that the database guarantees, sign-in, clear errors, work in the background, and no data of one member shown to another.

One weak spot is left in the reminders, and you can name it now: if the server dies after the claim and before the mail, the row says `'sending'` forever. Level 10 has the cure. Add a column with the time, and take back claims that are too old.

To put it on the internet, three things change. `node:sqlite` opens a file, or you move to PostgreSQL, where nearly all of this SQL works as it is. `server.js` reads the settings, listens on a port, and shuts down gracefully, as in level 7. And you put HTTPS in front, which most hosts do for you.

Then build one of your own. Pick something with a limited number of things and more people than things: courts, rooms, tools, tickets. You know which questions to ask.
