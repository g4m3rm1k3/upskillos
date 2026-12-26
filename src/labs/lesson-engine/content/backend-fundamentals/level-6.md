---
series: backend-fundamentals
level: 6
title: Testing APIs
lang: javascript
---

# Testing APIs

You change how discounts are worked out, and the sign-in breaks. You find out from a customer.

Tests are programs that use your program and complain when it does the wrong thing. They let you change code without fear, and that is worth more than the bugs they find.

You've been on the receiving end for five levels now: every **▶ Run Tests** sent requests to your server. In this lesson you change sides. You'll learn what to test, how to keep tests quick and independent of each other, and how to find out whether your tests are any good.

## Two sizes of test

A **unit test** calls one function. An **integration test** sends a request through everything: routes, rules and database. Here are both, with a tiny test runner to show that there's no magic in it:

```javascript
const assert = require('node:assert')
const express = require('express')
const request = require('supertest')

async function test(name, fn) {
  try { await fn(); console.log(`ok   ${name}`) }
  catch (error) { console.log(`FAIL ${name}: ${error.message}`) }
}

const progress = (done, total) => (total === 0 ? 0 : Math.round((done / total) * 100))
const app = express()
app.get('/progress/:done/:total', (req, res) => res.json({ percent: progress(req.params.done, req.params.total) }))

await test('half done is 50%', () => assert.equal(progress(18, 36), 50))
await test('an empty course is 0%, not NaN', () => assert.equal(progress(0, 0), 0))
await test('the API tells the percentage', async () => {
  await request(app).get('/progress/18/36').expect(200).expect({ percent: 50 })
})
await test('an empty course, through the API', async () => {
  await request(app).get('/progress/0/0').expect({ percent: 0 })
})
```

```output
ok   half done is 50%
ok   an empty course is 0%, not NaN
ok   the API tells the percentage
FAIL an empty course, through the API: expected { percent: 0 } response body, got { percent: null }
```

Look at the last one. The function is right and has its test, and the API is still wrong: the address delivers `'0'` as text, and `'0' === 0` is false. The unit test couldn't see that, because the mistake sits **between** the parts.

So use both. Many quick unit tests go to the rules with lots of cases, and a few integration tests go to every route, to see that the parts fit together.

(In a project, `test` comes from Node itself, `const { test } = require('node:test')`, or from Vitest or Jest. `assert.equal` throws when the two differ, and a test that throws has failed.)

## What to test

For every route, ask these questions. Most bugs live after the first:

| Question | Example |
|---|---|
| Does it work? | 201 and the new course |
| **Did it really happen?** | a `GET` afterwards shows it |
| What if the input is wrong? | 400, and **nothing was stored** |
| What at the edges? | 0, 1, the limit, one more than the limit, an empty list |
| Who may do this? | nobody signed in: 401; somebody else's: 403 or 404 |
| What isn't there? | an unknown id: 404 |
| What if a part fails? | the mail service is down: the order is still saved |

And test **what** it does, not **how**. "The answer contains the new title" stays true when you rewrite the inside. "`db.insert` was called once" fails with every improvement, and then people stop believing the tests.

```check
A test checks that `POST /courses` answers 201. The handler has a bug: it never saves the course. What does the test say?
- [ ] It fails, because there is no course :: It never asked for one. It looked only at the status.
- [x] It passes :: A test finds only what it looks at. Send a `GET` afterwards and check that the course is there.
- [ ] It depends on the database :: The handler answers 201 in any case.
```

## Take away what you can't control

A test that depends on the clock, on chance or on another company's server sometimes fails without a reason. People then say "just run it again", and one day that hides a real failure.

The cure is one you know: **hand it in**. The program gets the real clock and the test gets a clock of its own:

```javascript
function createCoupons({ now, random }) {
  const coupons = new Map()
  return {
    issue() {
      const code = random().toString(36).slice(2, 8).toUpperCase()
      coupons.set(code, now() + 7 * 24 * 3600 * 1000)
      return code
    },
    isValid: (code) => coupons.has(code) && now() < coupons.get(code),
  }
}

let time = Date.parse('2027-03-01')
const coupons = createCoupons({ now: () => time, random: () => 0.123456789 })

const code = coupons.issue()
console.log(code, coupons.isValid(code))
time += 7 * 24 * 3600 * 1000 - 1
console.log('one millisecond before the end:', coupons.isValid(code))
time += 1
console.log('at the end:', coupons.isValid(code))
```

```output
4FZZZX true
one millisecond before the end: true
at the end: false
```

A week passed in no time, and the edge is tested to the millisecond.

A stand-in for something real is a **fake**. A good one behaves like the original, and also lets the test see what happened and make it fail:

```javascript
function createFakeMailer() {
  const mailer = {
    sent: [],
    isDown: false,
    async send(to, subject) {
      if (mailer.isDown) throw new Error('mail server is down')
      mailer.sent.push({ to, subject })
    },
  }
  return mailer
}

const mailer = createFakeMailer()
await mailer.send('ada@x.org', 'Welcome')
console.log(mailer.sent.length, mailer.sent[0].to)
mailer.isDown = true
console.log(await mailer.send('bo@x.org', 'Welcome').catch((error) => error.message))
```

```output
1 ada@x.org
mail server is down
```

Fake what is slow, costs money, or belongs to others: mail, payments, the clock. Don't fake your own database. A test database in memory is quick, and it's the only thing that finds a mistake in your SQL.

## Each test starts fresh

```javascript
const express = require('express')
const request = require('supertest')

function createApp() {
  const courses = []
  const app = express()
  app.use(express.json())
  app.post('/courses', (req, res) => { courses.push(req.body); res.status(201).end() })
  app.get('/courses', (req, res) => res.json(courses))
  return app
}

const shared = createApp()
const testAdd = async (app) => { await request(app).post('/courses').send({ title: 'SQL' }); return (await request(app).get('/courses')).body.length === 1 }
const testEmpty = async (app) => (await request(app).get('/courses')).body.length === 0

console.log('shared app:   ', await testAdd(shared), await testEmpty(shared))
console.log('an app each:  ', await testAdd(createApp()), await testEmpty(createApp()))
```

```output
shared app:    true false
an app each:   true true
```

With one shared app, the second test fails because of the first. Run alone, it passes. Such failures cost hours. So write a function that **makes** the app, as every challenge in this course does, and call it in every test.

This is also why the file that builds the app doesn't call `listen`. A second, very short file does that.

```check
Two tests pass alone and fail together, and only sometimes. Where do you look first?
- [ ] In the test runner's settings :: Running one at a time would hide the cause, and the tests would still depend on each other.
- [x] For something both of them use and change: a database, a variable at the top of a file, a port, the clock :: "Only sometimes" means that the order or the timing decides.
- [ ] In the network, because it is unreliable :: Tests through Supertest don't leave your computer.
```

## Are the tests any good?

**Coverage** tells you which lines ran during the tests. A line that never ran is surely not tested. But a line that ran may still be unchecked: a test without a single `assert` can reach 100%.

There is a better question: **if I break the code, does a test fail?** Try it. Change `<` to `<=`, take out a line, turn a condition round. A break that no test notices is called a **mutant that survived**, and it shows you exactly which test is missing. You'll do this in the second challenge.

**Common mistakes:**

- **A forgotten `await`** before a check. The test is over before the check has run, and it always passes.
- **Never seeing the test fail.** Break the code once on purpose. A test that can't fail tells you nothing.
- **One huge test** for everything. When it fails at the third step, you learn nothing about steps four to nine.

**Debug tip:** when a bug is reported, write the test that shows it **before** you repair it. It proves that you found the right bug, and afterwards that it's gone. And it keeps it from coming back.

## Challenge: pure_business_logic

Rules are easiest to test when they are **pure functions**: the result depends only on what goes in, and nothing else is touched. Pull the rules out of this route description, and write them as three pure functions.

*"A course shows its progress in whole percent. It shows 100% only when everything is done, and 0% only when nothing is. The title is shown without extra spaces. A learner gets a reminder if the course isn't finished, they have been away for 7 days or more, and the last reminder was at least 7 days ago or there never was one."*

- `calculateProgress(completed, total)`: a whole number. If `total` is 0, returns 0. Rounds normally, but 199 of 200 is 99 and not 100, and 1 of 1000 is 1 and not 0.
- `formatCourseTitle(title)`: trims it and makes one space out of every run of spaces, tabs and line breaks
- `needsReminder({ completed, total, lastVisit, lastReminder }, now)`: all times are in milliseconds, and `lastReminder` may be `null`. A course with a `total` of 0 needs no reminder.

**▶ Run Tests** looks closely at the edges.

```hint
Start with the two exact cases: `if (completed === 0) return 0` and `if (completed === total) return 100`. Everything else must land between 1 and 99.
---
`Math.min(99, Math.max(1, Math.round(…)))` keeps a number between 1 and 99.
---
`const WEEK = 7 * 24 * 60 * 60 * 1000`. "7 days or more" is `now - lastVisit >= WEEK`. Compare `lastReminder` with `null`, because 0 is a time too.
```

```challenge
function calculateProgress(completed, total) {
  return Math.round((completed / total) * 100)
}

function formatCourseTitle(title) {
  return title.trim()
}

function needsReminder({ completed, total, lastVisit, lastReminder }, now) {
  return false
}
```

```test
assert calculateProgress(0, 0) === 0 && calculateProgress(0, 10) === 0 && calculateProgress(18, 36) === 50 && calculateProgress(36, 36) === 100 && calculateProgress(1, 3) === 33 && calculateProgress(2, 3) === 67
assert calculateProgress(199, 200) === 99 && calculateProgress(1, 1000) === 1 && calculateProgress(999, 1000) === 99
assert formatCourseTitle('  Python  ') === 'Python' && formatCourseTitle('Python \t  Fundamentals\n2') === 'Python Fundamentals 2' && formatCourseTitle('   ') === ''
const weekMs = 604800000, nowMs = 50 * weekMs, base = { completed: 1, total: 5, lastVisit: nowMs - weekMs, lastReminder: null }
assert needsReminder(base, nowMs) === true && needsReminder({ ...base, lastVisit: nowMs - weekMs + 1 }, nowMs) === false && needsReminder({ ...base, completed: 5 }, nowMs) === false && needsReminder({ ...base, completed: 0, total: 0 }, nowMs) === false && needsReminder({ ...base, completed: 0 }, nowMs) === true
assert needsReminder({ ...base, lastReminder: nowMs - weekMs }, nowMs) === true && needsReminder({ ...base, lastReminder: nowMs - weekMs + 1 }, nowMs) === false && needsReminder({ ...base, lastVisit: 0, lastReminder: 0 }, weekMs - 1) === false && needsReminder({ ...base, lastVisit: 0, lastReminder: 0 }, weekMs) === true
```

```solution
const WEEK = 7 * 24 * 60 * 60 * 1000

function calculateProgress(completed, total) {
  if (completed === 0 || total === 0) return 0
  if (completed === total) return 100
  return Math.min(99, Math.max(1, Math.round((completed / total) * 100)))
}

function formatCourseTitle(title) {
  return title.trim().replace(/\s+/g, ' ')
}

function needsReminder({ completed, total, lastVisit, lastReminder }, now) {
  const isFinished = completed >= total
  const wasAway = now - lastVisit >= WEEK
  const remindedLately = lastReminder !== null && now - lastReminder < WEEK
  return !isFinished && wasAway && !remindedLately
}
```

## Challenge: catch_the_mutants

Now you write the tests, and **▶ Run Tests** tests *them*. It runs your tests against a correct API, where they all have to pass, and against eight broken copies. For each broken copy, at least one of your tests has to fail.

The API keeps a waiting list with a limit:

- `POST /signups` with `{ email }`: 201 with `{ id, email }`. The email is stored trimmed and in small letters. Ids count from 1.
- an email that isn't a string with an `@`: 400, and nothing is stored
- an email that is already on the list, in whatever case: 409
- when `limit` people are on the list: 410
- `GET /signups`: 200 with all of them, oldest first
- `DELETE /signups/:id`: 204, and the place is free again. An unknown id gives 404.

Write `defineTests(test, createApp)`. Call `test(name, async () => { … })` once for each test, and make a new app in each with `createApp({ limit: 3 })`. Inside, use `request(app)` with `.expect(…)`, or `assert.equal(got, wanted)`. You need at least five tests.

```hint
Go through the list of rules and write one test for each. A little helper saves typing: `const add = (app, email) => request(app).post('/signups').send({ email })`.
---
The broken copies are mistakes people make: off by one at the limit, an error answer that stores something anyway, an address that is compared without regard to case at one place and not at the other. After every refusal, `GET` the list and look at its length.
---
Don't forget the order of the list, a second `DELETE` of the same id, whether the place is really free after a `DELETE`, and that a new person never gets an id that somebody else still has.
```

```challenge
const assert = require('node:assert')
const express = require('express')
const request = require('supertest')

function defineTests(test, createApp) {
  test('signs somebody up', async () => {
    const app = createApp({ limit: 3 })
    await request(app).post('/signups').send({ email: 'ada@x.org' }).expect(201)
  })
}
```

```test
const build = (bug) => ({ limit }) => { let list = []; let last = 0; const app = express(); app.use(express.json()); app.post('/signups', (req, res) => { const raw = req.body?.email; if (typeof raw !== 'string' || !/@/.test(raw)) { if (bug === 'stores bad') list.push({ id: ++last, email: raw }); return res.status(400).json({ error: 'email' }) } const email = bug === 'case kept' ? raw.trim() : raw.trim().toLowerCase(); if (bug !== 'no duplicates check' && list.some((s) => (bug === 'case kept' ? s.email.toLowerCase() === email.toLowerCase() : s.email === email))) return res.status(409).json({ error: 'taken' }); if (bug === 'limit off by one' ? list.length > limit : list.length >= limit) return res.status(410).json({ error: 'full' }); const row = { id: bug === 'reused ids' ? list.length + 1 : ++last, email }; if (bug === 'newest first') list.unshift(row); else if (bug !== 'never stored') list.push(row); res.status(201).json(row) }); app.get('/signups', (req, res) => res.json(list)); app.delete('/signups/:id', (req, res) => { const id = Number(req.params.id); if (bug !== 'delete says yes' && !list.some((s) => s.id === id)) return res.status(404).json({ error: 'unknown' }); list = list.filter((s) => s.id !== id); res.status(204).end() }); return app }
const runAgainst = async (bug) => { const tests = [], failed = []; defineTests((name, fn) => tests.push([name, fn]), build(bug)); for (const [name, fn] of tests) { try { await fn() } catch { failed.push(name) } } return { count: tests.length, failed } }
const correct = await runAgainst(null), survived = []
for (const bug of ['stores bad', 'case kept', 'no duplicates check', 'limit off by one', 'reused ids', 'newest first', 'never stored', 'delete says yes']) if ((await runAgainst(bug)).failed.length === 0) survived.push(bug)
assert correct.count >= 5
assert correct.failed.join() === ''
assert survived.filter((bug) => ['never stored', 'no duplicates check', 'delete says yes'].includes(bug)).join() === ''
assert survived.filter((bug) => ['stores bad', 'newest first', 'limit off by one'].includes(bug)).join() === ''
assert survived.join() === ''
```

```solution
const assert = require('node:assert')
const express = require('express')
const request = require('supertest')

function defineTests(test, createApp) {
  const add = (app, email) => request(app).post('/signups').send({ email })
  const emails = async (app) => (await request(app).get('/signups').expect(200)).body.map((one) => one.email).join()

  test('signs people up, and lists them oldest first', async () => {
    const app = createApp({ limit: 3 })
    await add(app, 'ada@x.org').expect(201).expect({ id: 1, email: 'ada@x.org' })
    await add(app, 'bo@x.org').expect(201).expect({ id: 2, email: 'bo@x.org' })
    assert.equal(await emails(app), 'ada@x.org,bo@x.org')
  })

  test('stores the email trimmed and in small letters', async () => {
    const app = createApp({ limit: 3 })
    await add(app, '  Ada@X.org ').expect(201)
    assert.equal(await emails(app), 'ada@x.org')
  })

  test('refuses what is not an email, and stores nothing', async () => {
    const app = createApp({ limit: 3 })
    for (const wrong of ['ada', '', 5, undefined]) await add(app, wrong).expect(400)
    assert.equal(await emails(app), '')
  })

  test('refuses an email twice, whatever its case', async () => {
    const app = createApp({ limit: 3 })
    await add(app, 'ada@x.org').expect(201)
    await add(app, 'ADA@x.org').expect(409)
    assert.equal(await emails(app), 'ada@x.org')
  })

  test('takes exactly as many as the limit', async () => {
    const app = createApp({ limit: 3 })
    for (const name of ['a', 'b', 'c']) await add(app, `${name}@x.org`).expect(201)
    await add(app, 'd@x.org').expect(410)
  })

  test('a deleted place is free, and ids stay unique', async () => {
    const app = createApp({ limit: 3 })
    for (const name of ['a', 'b', 'c']) await add(app, `${name}@x.org`)
    await request(app).delete('/signups/1').expect(204)
    await add(app, 'd@x.org').expect(201)
    const { body } = await request(app).get('/signups')
    assert.equal(new Set(body.map((one) => one.id)).size, 3)
  })

  test('deleting somebody unknown is a 404', async () => {
    const app = createApp({ limit: 3 })
    await add(app, 'ada@x.org')
    await request(app).delete('/signups/9').expect(404)
    await request(app).delete('/signups/1').expect(204)
    await request(app).delete('/signups/1').expect(404)
  })
}
```

## Challenge: make_it_testable

This code works in production and can't be tested: it reads the real clock, rolls real dice, and sends real text messages.

```text
const codes = {}
app.post('/codes', async (req, res) => {
  const code = String(Math.floor(Math.random() * 1000000))
  codes[req.body.phone] = { code, expires: Date.now() + 5 * 60 * 1000 }
  await sendSms(req.body.phone, `Your code is ${code}`)
  res.status(202).end()
})
```

Write `createApp({ now, randomInt, sms })`, where `randomInt(max)` gives a whole number from 0 up to, but not including, `max`, and `sms.send(phone, text)` returns a promise.

- `POST /codes` with `{ phone }`: sends `Your code is 004217`, always with six digits, and answers 202. If the text message can't be sent, 502 with `{ error: 'Could not send the code' }`, and no code is stored: an older code for this phone is still good.
- Within 30 seconds after a code was sent to a phone, a new one is refused with 429 and the header `Retry-After` with the whole seconds that are left, rounded up.
- `POST /codes/check` with `{ phone, code }`: 200 with `{ ok: true }` if the code is right and less than 5 minutes old. It works **once**. Otherwise 401 with `{ error: 'Wrong or expired code' }`.
- After 3 wrong tries, a code is dead, even if the right one follows. A new code starts with 3 tries again.

**▶ Run Tests** lets minutes pass in an instant.

```hint
Six digits with zeros in front: `String(randomInt(1000000)).padStart(6, '0')`.
---
Send first, and store the code only when `await sms.send(…)` has succeeded. Keep `{ code, sentAt, wrong: 0 }` for each phone in a `Map`.
---
The seconds left: `Math.ceil((sentAt + 30000 - now()) / 1000)`. If that is above 0, refuse. A used or dead code can be marked `isDead: true`. If you delete the whole entry, the 30 seconds are forgotten too.
```

```challenge
const express = require('express')
const request = require('supertest')

function createApp({ now, randomInt, sms }) {
  const codes = new Map()
  const app = express()
  app.use(express.json())

  app.post('/codes', async (req, res) => {
    const code = String(randomInt(1000000))
    codes.set(req.body.phone, { code, sentAt: now() })
    await sms.send(req.body.phone, `Your code is ${code}`)
    res.status(202).end()
  })

  return app
}
```

```test
const setup = () => { const w = { time: 1000, next: 4217, texts: [], down: false }; w.app = createApp({ now: () => w.time, randomInt: (max) => (max === 1000000 ? w.next : -1), sms: { async send(phone, text) { await null; if (w.down) throw new Error('no signal'); w.texts.push(`${phone}: ${text}`) } } }); w.ask = (phone) => request(w.app).post('/codes').send({ phone }); w.check = async (phone, code) => (await request(w.app).post('/codes/check').send({ phone, code })).status; return w }
const a = setup(), asked = await a.ask('+47 1')
assert asked.status === 202 && a.texts.join() === '+47 1: Your code is 004217' && (await a.check('+47 2', '004217')) === 401 && (await a.check('+47 1', '004217')) === 200 && (await a.check('+47 1', '004217')) === 401
const b = setup(); await b.ask('1'); b.time += 5 * 60000 - 1; const inTime = await b.check('1', '004217'); await b.ask('1'); b.time += 5 * 60000; const tooLate = await b.check('1', '004217')
assert inTime === 200 && tooLate === 401
const c = setup(); await c.ask('1'); c.time += 500; const soon = await c.ask('1'); c.time += 29499; const almost = await c.ask('1'); const other = await c.ask('2'); c.time += 1; c.next = 999999; const later = await c.ask('1')
assert soon.status === 429 && soon.headers['retry-after'] === '30' && almost.headers['retry-after'] === '1' && other.status === 202 && later.status === 202 && c.texts.length === 3 && (await c.check('1', '004217')) === 401 && (await c.check('1', '999999')) === 200 && (await c.ask('1')).status === 429
const d = setup(); await d.ask('1'); await d.check('1', '1'); await d.check('1', '2'); const third = await d.check('1', '004217'); d.time += 30000; await d.ask('1'); for (const guess of ['1', '2', '3']) await d.check('1', guess)
const f = setup(); await f.ask('1'); await f.check('1', '1'); await f.check('1', '2'); f.time += 30000; await f.ask('1'); await f.check('1', '3')
assert third === 200 && (await d.check('1', '004217')) === 401 && (await f.check('1', '004217')) === 200
const e = setup(); await e.ask('1'); e.time += 30000; e.down = true; e.next = 5; const failed = await e.ask('1'); e.down = false
assert failed.status === 502 && failed.body.error === 'Could not send the code' && (await e.check('1', '000005')) === 401 && (await e.check('1', '004217')) === 200
```

```solution
const express = require('express')
const request = require('supertest')

function createApp({ now, randomInt, sms }) {
  const LIFE = 5 * 60 * 1000
  const PAUSE = 30 * 1000
  const MAX_WRONG = 3
  const codes = new Map()

  const app = express()
  app.use(express.json())

  app.post('/codes', async (req, res) => {
    const { phone } = req.body
    const last = codes.get(phone)
    const secondsLeft = last ? Math.ceil((last.sentAt + PAUSE - now()) / 1000) : 0
    if (secondsLeft > 0) return res.status(429).set('Retry-After', secondsLeft).json({ error: 'Wait a little' })

    const code = String(randomInt(1000000)).padStart(6, '0')
    try {
      await sms.send(phone, `Your code is ${code}`)
    } catch {
      return res.status(502).json({ error: 'Could not send the code' })
    }
    codes.set(phone, { code, sentAt: now(), wrong: 0, isDead: false })
    res.status(202).end()
  })

  app.post('/codes/check', (req, res) => {
    const entry = codes.get(req.body.phone)
    const isAlive = entry && !entry.isDead && now() < entry.sentAt + LIFE
    if (isAlive && entry.code === req.body.code) {
      entry.isDead = true
      return res.json({ ok: true })
    }
    if (isAlive) {
      entry.wrong += 1
      if (entry.wrong >= MAX_WRONG) entry.isDead = true
    }
    res.status(401).json({ error: 'Wrong or expired code' })
  })
  return app
}
```
