---
series: backend-fundamentals
level: 8
title: Validation, Pagination and Changes at the Same Time
lang: javascript
---

# Validation, Pagination and Changes at the Same Time

An API is a promise to programs you have never seen. They send things you didn't expect, they ask for everything at once, and two of them change the same record in the same second.

This lesson is about the three places where young APIs break: what comes **in**, how much goes **out**, and what happens when two people save at the same moment.

## Check the shape at the door

Whatever arrives in `req.body` was written by somebody else. It may be a string where you want an object, a number where you want a text, or 5 MB of nonsense. What happens if you use it without looking?

```javascript
const express = require('express')
const request = require('supertest')

const app = express()
app.use(express.json())
const user = { id: 7, name: 'Ada', role: 'member' }
app.patch('/me', (req, res) => { Object.assign(user, req.body); res.json(user) })
app.post('/search', (req, res) => res.json({ words: req.body.text.split(' ').length }))
app.use((error, req, res, next) => res.status(500).json({ error: error.message }))

console.log((await request(app).patch('/me').send({ name: 'Ada L.', role: 'admin' })).text)
console.log((await request(app).post('/search').send({ text: 42 })).text)
```

```output
{"id":7,"name":"Ada L.","role":"admin"}
{"error":"req.body.text.split is not a function"}
```

The first request made Ada an admin, because the code copied every field that came. This hole has a name, **mass assignment**. The second one ended in a 500 for what is the client's mistake.

The cure is to turn what came in into something you **know**, at the door, once:

```javascript
function readCourse(body) {
  const errors = {}
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  if (!title) errors.title = 'is required'
  else if (title.length > 80) errors.title = 'must have at most 80 characters'

  const seats = body?.seats ?? 20
  if (!Number.isInteger(seats) || seats < 1) errors.seats = 'must be a whole number of 1 or more'

  if (Object.keys(errors).length) return { errors }
  return { value: { title, seats } }
}

for (const body of [{ title: ' SQL ', seats: 5, role: 'admin' }, { title: 'CSS' }, { seats: '5' }, null]) {
  console.log(JSON.stringify(readCourse(body)))
}
```

```output
{"value":{"title":"SQL","seats":5}}
{"value":{"title":"CSS","seats":20}}
{"errors":{"title":"is required","seats":"must be a whole number of 1 or more"}}
{"errors":{"title":"is required"}}
```

Three habits are in there:

- **Build a new object** from the fields you allow. `role` never gets in, because nobody copied it.
- **Report every mistake at once**, with the field's name, so that a form can show each message in its place.
- After this line, the rest of the program **trusts** the value. No other function asks whether `title` is a string.

In projects, people describe the shape and let a package such as Zod do the checking. You'll write a small one of those in the first challenge. The habits stay the same.

```check
The form in the browser already checks that `seats` is a whole number. Does the server have to check again?
- [ ] No, that's double work :: The form is only one of many ways to send a request. `curl` doesn't know about your form.
- [x] Yes. The form's check helps honest users, and the server's check protects the data :: They look alike and have different jobs. Only the second one can't be avoided.
- [ ] Only for users who aren't signed in :: Signed-in people have browsers with developer tools too, and programs with bugs.
```

## Never answer with everything

`GET /messages` works well with 50 messages. With 2 million, it takes down the server, and the browser too. So a list always has a limit, even if the client didn't ask for one. The obvious way to the next page is to skip some rows. What goes wrong here?

```javascript
const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(':memory:')
db.exec('CREATE TABLE messages (id INTEGER PRIMARY KEY, text TEXT)')
const add = (text) => db.prepare('INSERT INTO messages (text) VALUES (?)').run(text)
for (const text of ['a', 'b', 'c', 'd', 'e', 'f']) add(text)

const byPage = (page) => db.prepare('SELECT text FROM messages ORDER BY id DESC LIMIT 3 OFFSET ?').all((page - 1) * 3).map((m) => m.text).join(' ')
const before = (id) => db.prepare('SELECT id, text FROM messages WHERE id < ? ORDER BY id DESC LIMIT 3').all(id)

console.log('page 1:', byPage(1))
const first = before(Infinity)
add('NEW')
console.log('page 2:', byPage(2), ' <- after a new message came in')
console.log('after the last one seen:', before(first.at(-1).id).map((m) => m.text).join(' '))
```

```output
page 1: f e d
page 2: d c b  <- after a new message came in
after the last one seen: c b a
```

With pages, the new message pushed everything down by one, and `d` was shown twice. When something is deleted, one is never shown at all. Also, `OFFSET 1000000` makes the database walk past a million rows first.

The second way remembers **where you were**: "three more, older than number 4". This is called **cursor pagination**. The API hands out the position with each page:

```text
GET /messages?limit=3                  { "items": [f, e, d], "next": "4" }
GET /messages?limit=3&after=4          { "items": [c, b, a], "next": null }
```

`next: null` says that it's over. How do you know that? Ask for one row more than you need. If it comes, there is another page.

You can't jump to page 17 this way. For a feed, a chat or an export nobody wants to. For a table with page numbers and a few hundred rows, `OFFSET` is fine.

One more trap: the order has to be **unique**. If you sort by date only and three messages have the same date, "after this date" skips some or repeats some. So sort by date **and** id, and put both into the cursor.

```check
A list is sorted by price. The cursor is the last price on the page. What can go wrong?
- [ ] Nothing, as long as prices don't change :: Two products with the same price are enough.
- [x] Products with the same price as the last one on the page can be skipped :: `WHERE price > 20` leaves out the other products at 20. Compare price and id together.
- [ ] The database can't compare prices :: It can. It does exactly what was asked, and that isn't what was meant.
```

## Two people save at the same time

Ada and Bo open the same course. Ada corrects the title and saves. Bo, who still has the old title on the screen, changes the number of seats and saves:

```javascript
const course = { id: 1, title: 'SLQ', seats: 10 }
const ada = { ...course }
const bo = { ...course }

ada.title = 'SQL'
Object.assign(course, ada)
bo.seats = 20
Object.assign(course, bo)
console.log(JSON.stringify(course))
```

```output
{"id":1,"title":"SLQ","seats":20}
```

The wrong title is back, and nobody got a message. This is a **lost update**. Locking the course while somebody looks at it would be worse, because people go to lunch.

Better: let both work, and notice it when the second one saves. Every record has a **version**, and whoever saves says which version they had seen:

```javascript
const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(':memory:')
db.exec("CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT, version INTEGER); INSERT INTO courses VALUES (1, 'SLQ', 1)")

const save = (id, title, seenVersion) => db.prepare(
  'UPDATE courses SET title = ?, version = version + 1 WHERE id = ? AND version = ?',
).run(title, id, seenVersion).changes === 1

console.log('Ada saved?', save(1, 'SQL', 1))
console.log('Bo saved? ', save(1, 'SLQ for all', 1))
console.log(JSON.stringify(db.prepare('SELECT * FROM courses').get()))
```

```output
Ada saved? true
Bo saved?  false
{"id":1,"title":"SQL","version":2}
```

The question "is it still version 1?" and the change are **one** statement, so nothing can come between them. Bo's program now fetches the course again and shows him what has changed.

HTTP has headers for this. The answer to a `GET` carries the version as `ETag: "1"`. The client sends it back with the change as `If-Match: "1"`. If it no longer fits, the answer is **412 Precondition Failed**. If the client left it out, you can insist with **428 Precondition Required**.

This is called **optimistic locking**: assume that all goes well, and check at the end.

**Common mistakes:**

- **`Object.assign(record, req.body)`** or `{ ...record, ...req.body }`. The client decides which fields exist.
- **Checking a value and then using another.** You check `body.title.trim()` and store `body.title`.
- **A limit that the client can lift**: `?limit=1000000`. Cut it off at a maximum of your own.
- **Read, change, write back** without a version, wherever two people or two programs work.

**Debug tip:** "sometimes an entry is missing in the list" almost always means an order that isn't unique, or pages by `OFFSET` in a list that changes. Try it with three rows that have the same date.

## Challenge: validate_body

Write `validate(schema, body)`, a small version of what Zod does. A schema describes each field:

```text
{ title: { type: 'string', required: true, max: 80 },
  seats: { type: 'integer', min: 1, default: 20 },
  level: { type: 'string', oneOf: ['easy', 'hard'] },
  tags:  { type: 'list', max: 3 } }
```

Return `{ value }` with a new object, or `{ errors }` with an object from field name to message.

- Types: `'string'` (trimmed before anything else is checked), `'integer'`, `'boolean'`, and `'list'`, an array of strings. Messages: `must be a string`, `must be a whole number`, `must be true or false`, `must be a list of strings`.
- A field that is missing, `null`, or a string that is empty after trimming, counts as absent. If it's `required`: `is required`. Otherwise it gets its `default`, or isn't in the result at all.
- `min` and `max` mean the length for strings and lists, and the value for numbers. Messages: `must be at least 1`, `must be at most 80`, and for strings and lists `must have at least 2 characters` or `must have at most 3 items` (always in the plural).
- `oneOf`: `must be one of: easy, hard`
- Only the first problem of each field is reported, in the order type, min, max, oneOf.
- Fields that aren't in the schema are errors too: `is not allowed`.
- If `body` isn't an object, or is an array: `{ errors: { body: 'must be an object' } }`

**▶ Run Tests** sends good and bad bodies.

```hint
Work through it in two loops: first over the names in `body`, to find those that aren't in the schema, then over the schema's fields.
---
Write a function `problemWith(rule, value)` that returns a message or `null`. The type checks can stand in a table: `{ string: [(v) => typeof v === 'string', 'must be a string'], … }`.
---
Use `Object.hasOwn(schema, name)`, so that a field called `constructor` isn't found by accident. And a default such as an array should be a copy: `structuredClone(rule.default)`.
```

```challenge
function validate(schema, body) {
  const value = {}
  const errors = {}
  for (const name of Object.keys(schema)) {
    value[name] = body[name]
  }
  return { value }
}
```

```test
const schema = { title: { type: 'string', required: true, min: 2, max: 10 }, seats: { type: 'integer', min: 1, max: 99, default: 20 }, level: { type: 'string', oneOf: ['easy', 'hard'] }, tags: { type: 'list', max: 2, default: [] }, open: { type: 'boolean' }, hidden: { type: 'boolean', default: false } }
const good = (body) => JSON.stringify(validate(schema, body).value), bad = (body) => JSON.stringify(validate(schema, body).errors)
assert good({ title: '  SQL ', seats: 5, level: 'easy', tags: ['db'], open: false }) === '{"title":"SQL","seats":5,"level":"easy","tags":["db"],"open":false,"hidden":false}' && validate(schema, { title: 'SQL' }).errors === undefined
assert good({ title: 'SQL' }) === '{"title":"SQL","seats":20,"tags":[],"hidden":false}' && good({ title: 'SQL', seats: null, level: ' ', open: undefined }) === '{"title":"SQL","seats":20,"tags":[],"hidden":false}' && bad({}) === '{"title":"is required"}' && bad({ title: '   ' }) === '{"title":"is required"}' && validate(schema, {}).value === undefined
assert bad({ title: 5, seats: '5', level: 'odd', tags: ['a', 1], open: 'yes' }) === '{"title":"must be a string","seats":"must be a whole number","level":"must be one of: easy, hard","tags":"must be a list of strings","open":"must be true or false"}'
assert bad({ title: ' x ', seats: 0, tags: ['a', 'b', 'c'] }) === '{"title":"must have at least 2 characters","seats":"must be at least 1","tags":"must have at most 2 items"}' && bad({ title: 'x'.repeat(11), seats: 100 }) === '{"title":"must have at most 10 characters","seats":"must be at most 99"}' && good({ title: ' ' + 'x'.repeat(10) + ' ', seats: 99 }) !== undefined && good({ title: 'ab', seats: 1, tags: ['a', 'b'] }) !== undefined && bad({ title: 'SQL', seats: 1.5 }) === '{"seats":"must be a whole number"}'
const extra = validate(schema, { title: 'SQL', role: 'admin', constructor: 1 })
assert extra.errors.role === 'is not allowed' && extra.errors.constructor === 'is not allowed' && [null, 'text', 5, [], undefined].every((body) => bad(body) === '{"body":"must be an object"}')
validate(schema, { title: 'SQL' }).value.tags.push('oops'); const input = { title: ' SQL ' }; validate(schema, input)
assert validate(schema, { title: 'SQL' }).value.tags.length === 0 && input.title === ' SQL '
```

```solution
const TYPES = {
  string: [(v) => typeof v === 'string', 'must be a string'],
  integer: [(v) => Number.isInteger(v), 'must be a whole number'],
  boolean: [(v) => typeof v === 'boolean', 'must be true or false'],
  list: [(v) => Array.isArray(v) && v.every((item) => typeof item === 'string'), 'must be a list of strings'],
}

function problemWith(rule, value) {
  const [fits, message] = TYPES[rule.type]
  if (!fits(value)) return message

  const unit = { string: ' characters', list: ' items' }[rule.type] ?? ''
  const verb = unit ? 'must have' : 'must be'
  const size = unit ? value.length : value
  if (rule.min !== undefined && size < rule.min) return `${verb} at least ${rule.min}${unit}`
  if (rule.max !== undefined && size > rule.max) return `${verb} at most ${rule.max}${unit}`
  if (rule.oneOf && !rule.oneOf.includes(value)) return `must be one of: ${rule.oneOf.join(', ')}`
  return null
}

function validate(schema, body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return { errors: { body: 'must be an object' } }

  const value = {}
  const errors = {}
  for (const [name, rule] of Object.entries(schema)) {
    const raw = Object.hasOwn(body, name) ? body[name] : undefined
    const given = typeof raw === 'string' ? raw.trim() : raw
    if (given === undefined || given === null || given === '') {
      if (rule.required) errors[name] = 'is required'
      else if (rule.default !== undefined) value[name] = structuredClone(rule.default)
      continue
    }
    const problem = problemWith(rule, given)
    if (problem) errors[name] = problem
    else value[name] = given
  }
  for (const name of Object.keys(body)) {
    if (!Object.hasOwn(schema, name)) errors[name] = 'is not allowed'
  }
  return Object.keys(errors).length ? { errors } : { value }
}
```

## Challenge: cursor_pages

Write `createApp(db)` with `GET /posts` over the table `posts (id INTEGER PRIMARY KEY, day TEXT NOT NULL, title TEXT NOT NULL)`. Many posts have the same `day`.

- Newest day first, and within a day the highest id first
- The answer is `{ items, next }`. `items` holds `{ id, day, title }`, and `next` is a text to send back as `?after=…`, or `null` when there is nothing more.
- `?limit=` from 1 to 50, 10 if it's missing. More than 50 counts as 50. Anything that isn't a whole number of 1 or more: 400 with `{ error: 'limit must be a whole number of 1 or more' }`.
- `next` is opaque: base64url, so that nobody builds their own. An `after` that you can't read: 400 with `{ error: 'after is not valid' }`.
- Going through all pages shows each post exactly once, even when posts are added or deleted in between. Posts that are added later with a newer day simply don't show up.
- The database never delivers more than `limit + 1` rows for one request.

**▶ Run Tests** walks through 23 posts with different limits.

```hint
The condition for "after this one" has two parts: `WHERE day < ? OR (day = ? AND id < ?)`. SQLite also understands `WHERE (day, id) < (?, ?)`.
---
Ask for `limit + 1` rows. If you get that many, there is another page: drop the extra row, and make the cursor from the **last row that you show**.
---
The cursor: `btoa(JSON.stringify([day, id]))`, with `+`, `/` and `=` replaced as in level 3. When reading it, check in a `try` that you got a text and a whole number.
```

```challenge
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp(db) {
  const app = express()
  app.get('/posts', (req, res) => {
    const items = db.prepare('SELECT * FROM posts ORDER BY day DESC LIMIT 10').all()
    res.json({ items, next: null })
  })
  return app
}
```

```test
const make = (count) => { const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE posts (id INTEGER PRIMARY KEY, day TEXT NOT NULL, title TEXT NOT NULL)'); for (let i = 1; i <= count; i++) db.prepare('INSERT INTO posts (day, title) VALUES (?, ?)').run(`2027-01-0${(i * 7) % 3 + 1}`, `post ${i}`); return db }
const walk = async (app, limit, between = () => {}) => { const seen = []; let next = null, pages = 0; do { const r = await request(app).get('/posts').query(next ? { limit, after: next } : { limit }); seen.push(...r.body.items.map((p) => p.id)); next = r.body.next; pages++; between(pages) } while (next && pages < 40); return { seen, pages } }
const db = make(23), app = createApp(db), wanted = db.prepare('SELECT id FROM posts ORDER BY day DESC, id DESC').all().map((p) => p.id).join()
const walks = await Promise.all([1, 4, 5, 23, 50].map((limit) => walk(app, limit)))
assert walks.every((w) => w.seen.join() === wanted) && walks.map((w) => w.pages).join() === '23,6,5,1,1'
const plain = await request(app).get('/posts'), empty = await request(createApp(make(0))).get('/posts')
assert plain.body.items.length === 10 && Object.keys(plain.body.items[0]).join() === 'id,day,title' && /^[\w-]+$/.test(plain.body.next) && empty.text === '{"items":[],"next":null}'
const wrong = await Promise.all(['0', '-1', 'x', '2.5', ''].map((limit) => request(app).get('/posts').query({ limit }))), badCursors = await Promise.all(['zzz', '4', btoa('{"a":1}').replace(/=/g, ''), btoa('[1,2]').replace(/=/g, ''), btoa('["2027-01-01","x"]').replace(/=/g, '')].map((after) => request(app).get('/posts').query({ after })))
assert wrong.every((r) => r.status === 400 && r.body.error === 'limit must be a whole number of 1 or more') && badCursors.every((r) => r.status === 400 && r.body.error === 'after is not valid')
const live = make(12), moving = await walk(createApp(live), 4, (page) => { if (page === 1) { live.exec("INSERT INTO posts (day, title) VALUES ('2027-02-01', 'new')"); live.exec('DELETE FROM posts WHERE id = 12') } })
assert new Set(moving.seen).size === moving.seen.length && moving.seen.every((id) => id <= 12) && moving.seen.length >= 11
const many = make(60); let most = 0; const spy = { prepare: (sql) => { const s = many.prepare(sql); return { all: (...a) => { const rows = s.all(...a); most = Math.max(most, rows.length); return rows }, get: (...a) => s.get(...a), run: (...a) => s.run(...a) } }, exec: (sql) => many.exec(sql) }
const large = await request(createApp(spy)).get('/posts?limit=1000')
assert large.body.items.length === 50 && large.body.next !== null && most === 51
```

```solution
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp(db) {
  const problem = (message) => Object.assign(new Error(message), { status: 400 })

  const writeCursor = ({ day, id }) => btoa(JSON.stringify([day, id])).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  function readCursor(text) {
    try {
      const [day, id] = JSON.parse(atob(text.replaceAll('-', '+').replaceAll('_', '/')))
      if (typeof day === 'string' && Number.isInteger(id)) return { day, id }
    } catch {
      // Falls through to the same answer.
    }
    throw problem('after is not valid')
  }
  function readLimit(text = '10') {
    const limit = Number(text)
    if (!Number.isInteger(limit) || limit < 1) throw problem('limit must be a whole number of 1 or more')
    return Math.min(limit, 50)
  }

  const app = express()
  app.get('/posts', (req, res) => {
    const limit = readLimit(req.query.limit)
    const after = req.query.after === undefined ? null : readCursor(String(req.query.after))
    const rows = after
      ? db.prepare('SELECT id, day, title FROM posts WHERE (day, id) < (?, ?) ORDER BY day DESC, id DESC LIMIT ?').all(after.day, after.id, limit + 1)
      : db.prepare('SELECT id, day, title FROM posts ORDER BY day DESC, id DESC LIMIT ?').all(limit + 1)

    const items = rows.slice(0, limit)
    res.json({ items, next: rows.length > limit ? writeCursor(items.at(-1)) : null })
  })
  app.use((error, req, res, next) => res.status(error.status ?? 500).json({ error: error.message }))
  return app
}
```

## Challenge: save_with_version

Write `createApp(db)` for the table `docs (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, version INTEGER NOT NULL)`.

- `GET /docs/:id`: 200 with `{ id, title, body }` and the header `ETag: "3"`, with the version in double quotes. If the request has `If-None-Match` with the same ETag, answer 304 without a body: the client's copy is still good.
- `PATCH /docs/:id` changes `title`, `body` or both. Both have to be strings, otherwise 400 with `{ error: 'title and body must be strings' }`. Other fields are ignored.
  - Without `If-Match`: 428 with `{ error: 'Send If-Match with the ETag you have seen' }`
  - If the version no longer fits: 412 with `{ error: 'Somebody else changed this', current }`, where `current` is `{ id, title, body }` as it is now, and the current `ETag`
  - Otherwise 200 with the new state and the new `ETag`
- An unknown id gives 404 with `{ error: 'Not found' }`, before everything else.

Check the version and change the row in **one** SQL statement.

**▶ Run Tests** lets people save at the same time, and one of them sneaks in between your statements.

```hint
Write a function `send(res, status, row)` that sets the `ETag` and answers with the three fields, and use it in `GET` and `PATCH`.
---
`UPDATE docs SET title = coalesce(?, title), body = coalesce(?, body), version = version + 1 WHERE id = ? AND version = ?`. A `null` leaves the column as it is. `changes` tells you whether the version still fitted.
---
Read the row again after the `UPDATE`, for the 200 and for the 412. The version out of the header: `Number(ifMatch.replaceAll('"', ''))`. If it's nonsense, you get `NaN`; compare the texts first, or use 0 instead.
```

```challenge
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp(db) {
  const app = express()
  app.use(express.json())

  app.get('/docs/:id', (req, res) => {
    res.json(db.prepare('SELECT * FROM docs WHERE id = ?').get(Number(req.params.id)))
  })
  app.patch('/docs/:id', (req, res) => {
    db.prepare('UPDATE docs SET title = ? WHERE id = ?').run(req.body.title, Number(req.params.id))
    res.json(req.body)
  })
  return app
}
```

```test
const db = new DatabaseSync(':memory:'); db.exec("CREATE TABLE docs (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, version INTEGER NOT NULL); INSERT INTO docs VALUES (1, 'Plan', 'first', 3), (2, 'Other', 'x', 1)")
const app = createApp(db), get = () => request(app).get('/docs/1'), save = (data, tag, id = 1) => { const r = request(app).patch(`/docs/${id}`); return (tag ? r.set('If-Match', tag) : r).send(data) }
const seen = await get(), same = await get().set('If-None-Match', '"3"'), old = await get().set('If-None-Match', '"2"')
assert seen.text === '{"id":1,"title":"Plan","body":"first"}' && seen.headers.etag === '"3"' && same.status === 304 && same.text === '' && old.status === 200
const ada = await save({ title: 'Big plan' }, seen.headers.etag), bo = await save({ body: 'second' }, seen.headers.etag)
assert ada.status === 200 && ada.text === '{"id":1,"title":"Big plan","body":"first"}' && ada.headers.etag === '"4"' && bo.status === 412 && bo.body.error === 'Somebody else changed this' && JSON.stringify(bo.body.current) === '{"id":1,"title":"Big plan","body":"first"}' && bo.headers.etag === '"4"'
const again = await save({ body: 'second', id: 9, version: 50 }, bo.headers.etag)
assert again.text === '{"id":1,"title":"Big plan","body":"second"}' && again.headers.etag === '"5"' && JSON.stringify(db.prepare('SELECT * FROM docs WHERE id = 2').get()) === '{"id":2,"title":"Other","body":"x","version":1}'
const without = await save({ title: 'x' }), wrong = await save({ title: 5 }, '"5"'), nonsense = await save({ title: 'x' }, 'abc'), missing = await save({ title: 'x' }, null, 77)
assert without.status === 428 && without.body.error === 'Send If-Match with the ETag you have seen' && wrong.status === 400 && wrong.body.error === 'title and body must be strings' && nonsense.status === 412 && missing.status === 404 && (await request(app).get('/docs/77')).body.error === 'Not found' && (await get()).headers.etag === '"5"'
let sneak = true; const racing = { exec: (sql) => db.exec(sql), prepare: (sql) => { const s = db.prepare(sql); return { get: (...a) => s.get(...a), all: (...a) => s.all(...a), run: (...a) => { if (sneak) { sneak = false; db.exec("UPDATE docs SET title = 'Sneaked in', version = version + 1 WHERE id = 1") } return s.run(...a) } } } }
const late = await request(createApp(racing)).patch('/docs/1').set('If-Match', '"5"').send({ title: 'Mine' })
assert late.status === 412 && late.body.current.title === 'Sneaked in' && late.headers.etag === '"6"' && (await get()).body.title === 'Sneaked in'
```

```solution
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp(db) {
  const read = (id) => db.prepare('SELECT * FROM docs WHERE id = ?').get(Number(id))
  const visible = ({ id, title, body }) => ({ id, title, body })
  const etagOf = (doc) => `"${doc.version}"`

  const app = express()
  app.use(express.json())
  app.use('/docs/:id', (req, res, next) => {
    req.doc = read(req.params.id)
    if (!req.doc) return res.status(404).json({ error: 'Not found' })
    next()
  })

  app.get('/docs/:id', (req, res) => {
    res.set('ETag', etagOf(req.doc))
    if (req.get('If-None-Match') === etagOf(req.doc)) return res.status(304).end()
    res.json(visible(req.doc))
  })

  app.patch('/docs/:id', (req, res) => {
    const { title, body } = req.body
    if ([title, body].some((value) => value !== undefined && typeof value !== 'string')) {
      return res.status(400).json({ error: 'title and body must be strings' })
    }
    const seen = req.get('If-Match')
    if (!seen) return res.status(428).json({ error: 'Send If-Match with the ETag you have seen' })

    const version = Number(seen.replaceAll('"', '')) || 0
    const { changes } = db.prepare(`
      UPDATE docs SET title = coalesce(?, title), body = coalesce(?, body), version = version + 1
      WHERE id = ? AND version = ?
    `).run(title ?? null, body ?? null, req.doc.id, version)

    const now = read(req.doc.id)
    res.set('ETag', etagOf(now))
    if (changes === 0) return res.status(412).json({ error: 'Somebody else changed this', current: visible(now) })
    res.json(visible(now))
  })
  return app
}
```
