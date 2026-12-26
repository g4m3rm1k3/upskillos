---
series: backend-fundamentals
level: 10
title: Retries, Background Jobs and Webhooks
lang: javascript
---

# Retries, Background Jobs and Webhooks

Ada presses Pay. The payment goes through, and at that moment her train enters a tunnel. The answer never arrives. Her phone does what phones do: it sends the request again.

Has she paid twice?

Between two computers there is always this third outcome besides "worked" and "failed": **"I don't know."** This lesson is about building systems that stay right anyway. It has three parts: requests that can be repeated safely, work that must happen even if the server falls over, and messages from other companies' servers.

## The same request twice

```javascript
const express = require('express')
const request = require('supertest')

const payments = []
const app = express()
app.use(express.json())
app.post('/payments', (req, res) => {
  payments.push(req.body.amount)
  res.status(201).json({ id: payments.length })
})

async function payWithBadConnection() {
  await request(app).post('/payments').send({ amount: 40 })   // the answer is lost in the tunnel
  return request(app).post('/payments').send({ amount: 40 })  // so the phone tries again
}
await payWithBadConnection()
console.log(payments)
```

```output
[ 40, 40 ]
```

The server can't tell "again" from "once more, please". Ada may really want to buy two identical lamps. Only the client knows, so the client has to say it. It makes up a random key for each **intention** and sends the same key with every attempt:

```text
POST /payments
Idempotency-Key: 5f0c3b0e-7a4e-4d1f-9a57-1f6a4a6f2c11
```

The server remembers the key together with its answer. If the key comes again, it does nothing and sends the same answer as before.

There are details that decide whether it works:

- **Where the key is kept.** In the same database as the payment, written in the **same transaction**. Otherwise a crash between the two leaves a payment without a key.
- **Two at the same moment.** The second one arrives while the first is still being worked on. A `UNIQUE` rule on the key lets only one through.
- **The same key with a different body** is a bug in the client. Say so, and don't send an answer that belongs to something else.

```check
Why does the client make the key, and not the server?
- [ ] Because servers can't make random numbers :: They can, and you did it in the last level.
- [x] Because the client knows whether it is repeating itself, and it needs the key before it has any answer :: A key from the server would come with an answer, and lost answers are the problem.
- [ ] To save work on the server :: The server has more work with it: it has to store the keys and look them up.
```

## Work that must not get lost

After an order, a mail has to go out. Where do you send it? Compare the options:

| Way | What can go wrong |
|---|---|
| send, then answer | the mail server is slow, and so is your shop. It's down, and nobody can order. |
| answer, then send | your server is restarted in between. The mail is never sent, and nobody notices. |
| write down that it has to be sent | nothing, as long as somebody reads the list |

The third is a **job queue**. The nice trick is to write the job into the **same database, in the same transaction** as the order. Then there's never an order without its job, and never a job without its order. This is called the **outbox** pattern.

```javascript
const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(':memory:')
db.exec(`
  CREATE TABLE orders (id INTEGER PRIMARY KEY, email TEXT);
  CREATE TABLE jobs (id INTEGER PRIMARY KEY, kind TEXT, data TEXT, done INTEGER DEFAULT 0);
`)

function placeOrder(email) {
  db.exec('BEGIN')
  try {
    const { lastInsertRowid: id } = db.prepare('INSERT INTO orders (email) VALUES (?)').run(email)
    db.prepare('INSERT INTO jobs (kind, data) VALUES (?, ?)').run('mail', JSON.stringify({ to: email, order: id }))
    if (email === 'crash@x.org') throw new Error('something failed')
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    console.log(error.message)
  }
}

// Runs again and again, in this process or in another one.
async function workOff() {
  for (const job of db.prepare('SELECT * FROM jobs WHERE done = 0 ORDER BY id').all()) {
    console.log('sending', job.data)
    db.prepare('UPDATE jobs SET done = 1 WHERE id = ?').run(job.id)
  }
}

placeOrder('ada@x.org')
placeOrder('crash@x.org')
placeOrder('bo@x.org')
await workOff()
await workOff()
```

```output
something failed
sending {"to":"ada@x.org","order":1}
sending {"to":"bo@x.org","order":2}
```

No mail for the order that failed, and nothing is sent twice.

Or is it? If the worker dies **between** sending and `done = 1`, the mail goes out again after the restart. The other order, first `done` and then sending, could lose it instead. You can choose between "at least once" and "at most once". "Exactly once" doesn't exist between two systems. So nearly everybody takes **at least once**, and makes the work repeatable, with a key as above.

## When a job fails

A mail server that is down now may be up in a minute. Trying again at once, a thousand times a second, won't help it. So wait, and wait longer each time. This is **exponential backoff**:

```javascript
const delayAfter = (attempt, random) => {
  const longest = Math.min(60 * 60, 5 * 2 ** (attempt - 1))
  return Math.round(longest / 2 + (longest / 2) * random)
}
const attempts = [1, 2, 3, 4, 5, 8, 12]
console.log('attempt ', attempts.join('\t'))
console.log('shortest', attempts.map((n) => delayAfter(n, 0)).join('\t'))
console.log('longest ', attempts.map((n) => delayAfter(n, 1)).join('\t'))
```

```output
attempt  1	2	3	4	5	8	12
shortest 3	5	10	20	40	320	1800
longest  5	10	20	40	80	640	3600
```

The random part is called **jitter**. When a server comes back, a thousand clients that failed at the same moment would otherwise all return at the same moment, and knock it over again.

And there has to be an end. After, say, eight attempts the job is set aside for a person to look at, with its last error. Not every failure is worth repeating either: "no such address" won't get better.

```check
A job charges a card and then writes `done`. The worker crashes between the two, and the job runs again. How do you avoid charging twice?
- [ ] Write `done` before charging :: Then a crash in between means that the card is never charged, and nobody knows.
- [x] Send the job's id to the payment service as the idempotency key :: The second call with the same key does nothing and returns the first result. Each side does its part.
- [ ] Use a transaction around both :: Your database can't roll back what happened at another company.
```

## Webhooks: when others call you

A payment may take minutes. The payment service then calls **you**: it sends a `POST` to an address that you gave it. That's a **webhook**. It is an ordinary route, with three traps:

1. **Anybody can send it.** So the service signs the body with a secret that you share, as in level 3, and you check the signature. Sign the **raw text**, since `JSON.parse` and `stringify` can change spaces and the order.
2. **Old ones can be sent again.** The signature covers a time, and you refuse anything older than a few minutes.
3. **They come more than once, and not in order.** The service repeats everything that you haven't confirmed with a 2xx quickly. Remember the ids of events you've seen.

So the route should check, write down, and answer at once. The work itself is a job.

**Common mistakes:**

- **Retrying what can't be repeated.** First make it repeatable, then retry.
- **A mail inside a transaction.** The transaction can be rolled back, and the mail can't.
- **Endless attempts, or none at all**, and nobody who looks at what failed for good.
- **Working in the webhook's route.** It takes too long, the service thinks you didn't get it, and sends it again.

**Debug tip:** give every order, job and event an id and write it in every log line. When a customer says "I got it twice", you search for one id and see each attempt with its time.

## Challenge: idempotency_key

Write `createApp({ db, charge })`. `charge(amount)` returns a promise for a receipt number, and may reject. The table is `requests (key TEXT PRIMARY KEY, body TEXT NOT NULL, status INTEGER, answer TEXT)`.

`POST /payments` with `{ amount }`:

- Without the header `Idempotency-Key`: 400 with `{ error: 'Idempotency-Key is missing' }`
- A new key: calls `charge`, and answers 201 with `{ receipt }`
- A key that has been answered already: the same status and the same body as the first time, plus the header `Idempotent-Replayed: true`. `charge` isn't called.
- A key whose first request is still being worked on: 409 with `{ error: 'Still working on it' }`
- A known key with another body: 422 with `{ error: 'This key was used for something else' }`. This comes before the two rules above.
- If `charge` rejects: 502 with `{ error: 'Payment failed' }`. The key is free again, so the client can retry with it.

It has to work with two copies of the server, so everything it remembers is in the database.

**▶ Run Tests** sends the same payment again and again, to two copies at once.

```hint
Try to insert the key first: `INSERT INTO requests (key, body) VALUES (?, ?) ON CONFLICT DO NOTHING`. If `changes` is 1, the key was new and the work is yours. If it's 0, somebody was here before.
---
An entry whose `status` is `NULL` is still being worked on. After `charge`, write `status` and `answer` into it.
---
Compare the bodies as texts: `JSON.stringify(req.body)`. After a failure, `DELETE` the entry.
```

```challenge
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp({ db, charge }) {
  const app = express()
  app.use(express.json())
  app.post('/payments', async (req, res) => {
    const receipt = await charge(req.body.amount)
    res.status(201).json({ receipt })
  })
  return app
}
```

```test
const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE requests (key TEXT PRIMARY KEY, body TEXT NOT NULL, status INTEGER, answer TEXT)')
const charged = []; let broken = false; const charge = async (amount) => { charged.push(amount); const receipt = `R${charged.length}`; await new Promise((resolve) => setTimeout(resolve, 20)); if (broken) throw new Error('card network down'); return receipt }
const one = createApp({ db, charge }), two = createApp({ db, charge }), pay = (app, key, amount = 40) => { const r = request(app).post('/payments'); return (key ? r.set('Idempotency-Key', key) : r).send({ amount }) }
const none = await pay(one, null)
assert none.status === 400 && none.body.error === 'Idempotency-Key is missing' && charged.length === 0
const first = await pay(one, 'k1'), again = await pay(two, 'k1')
assert first.status === 201 && first.text === '{"receipt":"R1"}' && first.headers['idempotent-replayed'] === undefined && again.status === 201 && again.text === first.text && again.headers['idempotent-replayed'] === 'true' && charged.length === 1
const other = await pay(one, 'k2'), changed = await pay(one, 'k1', 99)
assert other.body.receipt === 'R2' && changed.status === 422 && changed.body.error === 'This key was used for something else' && charged.join() === '40,40'
const together = await Promise.all([pay(one, 'k3'), pay(two, 'k3'), pay(one, 'k3', 5)])
assert together.map((r) => r.status).sort().join() === '201,409,422' && together.find((r) => r.status === 409).body.error === 'Still working on it' && charged.length === 3 && (await pay(two, 'k3')).body.receipt === 'R3'
broken = true; const failed = await pay(one, 'k4'); broken = false; const retried = await pay(two, 'k4')
assert failed.status === 502 && failed.body.error === 'Payment failed' && retried.status === 201 && retried.headers['idempotent-replayed'] === undefined && charged.length === 5
```

```solution
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp({ db, charge }) {
  const app = express()
  app.use(express.json())

  app.post('/payments', async (req, res) => {
    const key = req.get('Idempotency-Key')
    if (!key) return res.status(400).json({ error: 'Idempotency-Key is missing' })

    const body = JSON.stringify(req.body)
    const { changes } = db.prepare('INSERT INTO requests (key, body) VALUES (?, ?) ON CONFLICT DO NOTHING').run(key, body)
    if (changes === 0) {
      const known = db.prepare('SELECT * FROM requests WHERE key = ?').get(key)
      if (known.body !== body) return res.status(422).json({ error: 'This key was used for something else' })
      if (known.status === null) return res.status(409).json({ error: 'Still working on it' })
      return res.status(known.status).set('Idempotent-Replayed', 'true').json(JSON.parse(known.answer))
    }

    let receipt
    try {
      receipt = await charge(req.body.amount)
    } catch {
      db.prepare('DELETE FROM requests WHERE key = ?').run(key)
      return res.status(502).json({ error: 'Payment failed' })
    }
    const answer = { receipt }
    db.prepare('UPDATE requests SET status = 201, answer = ? WHERE key = ?').run(JSON.stringify(answer), key)
    res.status(201).json(answer)
  })
  return app
}
```

## Challenge: job_queue

Write `createQueue({ db, now, handlers, maxAttempts })`. `handlers` is an object from kind to an async function `(data, { id, attempt })`. The table is:

`jobs (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, data TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'waiting', attempts INTEGER NOT NULL DEFAULT 0, run_at INTEGER NOT NULL, error TEXT)`

- `add(kind, data, { delayMs = 0 } = {})`: writes a job down and returns its id. An unknown kind throws `new Error('No handler for <kind>')`.
- `runNext()`: takes the waiting job that is due (`run_at <= now()`) with the smallest `run_at`, and among equals the smallest id. Resolves to the job's id, or to `null` if nothing is due. A handler's error never makes it reject.
  - While it runs, the state is `'running'`, so that no other worker takes it.
  - Success: `'done'`
  - Failure: the state is `'waiting'` again, `error` holds the message, and `run_at` is 1000 ms from now after the first attempt, then 2000, 4000, and so on, doubling
  - After `maxAttempts` attempts, or at once if the error has `permanent: true`: `'failed'`
- `recover(olderThanMs)`: a worker that crashed leaves its job `'running'`. Set jobs that have been running for longer than that back to `'waiting'`, due now, and return how many there were. When a job is taken, set its `run_at` to the current time, so that you know since when.
- `stats()`: an object from state to number, only for the states that occur

**▶ Run Tests** runs two workers side by side and crashes one.

```hint
Take a job in **one** statement, so that two workers can't get the same one: `UPDATE jobs SET state = 'running', attempts = attempts + 1, run_at = :now WHERE id = (SELECT id FROM jobs WHERE state = 'waiting' AND run_at <= :now ORDER BY run_at, id LIMIT 1) RETURNING *`.
---
The delay after attempt number n is `1000 * 2 ** (n - 1)`. Take `now()` again when the attempt has failed, because it may have taken a while.
---
"Longer than": `run_at < now() - olderThanMs`. For `stats`: `SELECT state, count(*) AS n FROM jobs GROUP BY state`, and then `Object.fromEntries`.
```

```challenge
const { DatabaseSync } = require('node:sqlite')

function createQueue({ db, now, handlers, maxAttempts }) {
  return {
    add(kind, data) {
      return db.prepare('INSERT INTO jobs (kind, data, run_at) VALUES (?, ?, ?)').run(kind, JSON.stringify(data), now()).lastInsertRowid
    },
    async runNext() {
      const job = db.prepare('SELECT * FROM jobs').get()
      await handlers[job.kind](JSON.parse(job.data))
      return job.id
    },
    recover(olderThanMs) { return 0 },
    stats() { return {} },
  }
}
```

```test
const setup = (handlers, maxAttempts = 3) => { const w = { time: 0, db: new DatabaseSync(':memory:'), log: [] }; w.db.exec("CREATE TABLE jobs (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, data TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'waiting', attempts INTEGER NOT NULL DEFAULT 0, run_at INTEGER NOT NULL, error TEXT)"); w.make = () => createQueue({ db: w.db, now: () => w.time, handlers: handlers(w), maxAttempts }); w.q = w.make(); w.job = (id) => w.db.prepare('SELECT * FROM jobs WHERE id = ?').get(id); return w }
const a = setup((w) => ({ mail: async (data, info) => { await null; w.log.push(`${data.to} ${info.id}/${info.attempt}`) } }))
a.q.add('mail', { to: 'late' }, { delayMs: 500 }); a.q.add('mail', { to: 'ada' }); a.q.add('mail', { to: 'bo' }); const ids = [await a.q.runNext(), await a.q.runNext(), await a.q.runNext()]; a.time = 500; ids.push(await a.q.runNext())
a.q.add('mail', { to: 'later' }); a.time = 400; a.q.add('mail', { to: 'sooner' }); a.time = 500; const inOrder = [await a.q.runNext(), await a.q.runNext()]
assert inOrder.join() === '5,4' && ids.join() === '2,3,,1' && ids[2] === null && a.log.join() === 'ada 2/1,bo 3/1,late 1/1,sooner 5/1,later 4/1' && JSON.stringify(a.q.stats()) === '{"done":5}'
let message = ''; try { a.q.add('fax', {}) } catch (error) { message = error.message }
assert message === 'No handler for fax' && a.q.stats().waiting === undefined
const b = setup((w) => ({ mail: async () => { w.time += 10; throw new Error(`down ${w.log.push('x')}`) }, bad: async () => { throw Object.assign(new Error('no such address'), { permanent: true }) } }), 4); b.q.add('mail', {}); await b.q.runNext(); const afterOne = b.job(1); b.time = 1009; const early = await b.q.runNext(); b.time = 1010; await b.q.runNext(); const afterTwo = b.job(1); b.time = 3020; await b.q.runNext(); const afterThree = b.job(1); b.time = 7030; await b.q.runNext()
assert afterOne.state === 'waiting' && afterOne.run_at === 1010 && afterOne.error === 'down 1' && early === null && afterTwo.run_at === 3020 && b.job(1).state === 'failed' && afterThree.run_at === 7030 && b.job(1).attempts === 4 && b.job(1).error === 'down 4'
b.q.add('bad', {}); await b.q.runNext()
assert b.job(2).state === 'failed' && b.job(2).attempts === 1 && JSON.stringify(b.q.stats()) === '{"failed":2}' && (await b.q.runNext()) === null
const c = setup((w) => ({ slow: async (data) => { w.log.push(data.n); await new Promise((resolve) => setTimeout(resolve, 10)) } })); const other = c.make(); for (const n of [1, 2, 3]) c.q.add('slow', { n }); const working = Promise.all([c.q.runNext(), other.runNext(), c.q.runNext(), other.runNext()]); const during = c.q.stats().running
assert during === 3 && (await working).filter(Boolean).sort().join() === '1,2,3' && c.log.sort().join() === '1,2,3'
c.q.add('slow', { n: 9 }); c.time = 1000; c.q.runNext(); c.time = 6000; const tooSoon = c.q.recover(5000); c.time = 6001; const found = c.q.recover(5000), back = c.job(4)
assert tooSoon === 0 && found === 1 && back.state === 'waiting' && back.run_at === 6001 && back.attempts === 1
```

```solution
const { DatabaseSync } = require('node:sqlite')

function createQueue({ db, now, handlers, maxAttempts }) {
  function take() {
    return db.prepare(`
      UPDATE jobs SET state = 'running', attempts = attempts + 1, run_at = :now
      WHERE id = (
        SELECT id FROM jobs WHERE state = 'waiting' AND run_at <= :now ORDER BY run_at, id LIMIT 1
      )
      RETURNING *
    `).get({ now: now() })
  }
  const finish = (id, state, error, runAt) => {
    db.prepare('UPDATE jobs SET state = ?, error = ?, run_at = ? WHERE id = ?').run(state, error, runAt, id)
  }

  return {
    add(kind, data, { delayMs = 0 } = {}) {
      if (!Object.hasOwn(handlers, kind)) throw new Error(`No handler for ${kind}`)
      return db.prepare('INSERT INTO jobs (kind, data, run_at) VALUES (?, ?, ?)')
        .run(kind, JSON.stringify(data), now() + delayMs).lastInsertRowid
    },

    async runNext() {
      const job = take()
      if (!job) return null
      try {
        await handlers[job.kind](JSON.parse(job.data), { id: job.id, attempt: job.attempts })
        finish(job.id, 'done', null, now())
      } catch (error) {
        const isOver = error.permanent || job.attempts >= maxAttempts
        const delay = 1000 * 2 ** (job.attempts - 1)
        finish(job.id, isOver ? 'failed' : 'waiting', error.message, now() + (isOver ? 0 : delay))
      }
      return job.id
    },

    recover(olderThanMs) {
      return db.prepare("UPDATE jobs SET state = 'waiting', run_at = ? WHERE state = 'running' AND run_at < ?")
        .run(now(), now() - olderThanMs).changes
    },

    stats() {
      const rows = db.prepare('SELECT state, count(*) AS n FROM jobs GROUP BY state').all()
      return Object.fromEntries(rows.map(({ state, n }) => [state, n]))
    },
  }
}
```

## Challenge: receive_webhook

A payment service calls `POST /webhooks/payments`. Its header `X-Signature` looks like `t=1700000000,v1=5257a8…`. `t` is the time in **seconds**, and `v1` is the HMAC-SHA256, as hex, of the text `<t>.<raw body>` with the shared secret.

Write `createApp({ db, secret, now })`, with `now()` in milliseconds. The table is `events (id TEXT PRIMARY KEY, type TEXT NOT NULL, data TEXT NOT NULL)`.

- A header that is missing or malformed, or a signature that doesn't fit: 400 with `{ error: 'Bad signature' }`
- A signature that fits, but whose time is more than 300 seconds away from now, in either direction: 400 with `{ error: 'Too old' }`
- The body has the form `{ id, type, data }`. A new event is stored, with `data` as JSON, and the answer is 200 with `{ received: true }`. An event whose id is known already gives the same answer and isn't stored again.
- During a change of secrets there are two valid ones for a while: `secret` may be an array, and any of them counts. The header can contain several `v1=` parts too, and one of them has to fit.
- Compare signatures with `crypto.timingSafeEqual`.
- If storing fails, answer 500, so that the service tries again.

**▶ Run Tests** sends real, forged, old and repeated events.

```hint
You need the text exactly as it came. In front of this route, use `express.text({ type: 'application/json' })`, which gives you `req.body` as a string, and not `express.json()`.
---
Take the header apart: `header.split(',').map((part) => part.split('='))`. Find `t`, and collect every `v1`.
---
`timingSafeEqual` needs arrays of the same length. Turn both hex texts into bytes with `new TextEncoder().encode(text)`, and compare the lengths first. For a repeated event: `INSERT … ON CONFLICT DO NOTHING`.
```

```challenge
const crypto = require('node:crypto')
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp({ db, secret, now }) {
  const app = express()
  app.use(express.json())
  app.post('/webhooks/payments', (req, res) => {
    const { id, type, data } = req.body
    db.prepare('INSERT INTO events VALUES (?, ?, ?)').run(id, type, JSON.stringify(data))
    res.json({ received: true })
  })
  return app
}
```

```test
const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE events (id TEXT PRIMARY KEY, type TEXT NOT NULL, data TEXT NOT NULL)')
const T = 1700000000, app = createApp({ db, secret: ['new-secret', 'old-secret'], now: () => T * 1000 }), count = () => db.prepare('SELECT count(*) AS n FROM events').get().n
const sign = (body, secret = 'new-secret', t = T) => crypto.createHmac('sha256', secret).update(`${t}.${body}`).digest('hex'), send = (body, header) => { const r = request(app).post('/webhooks/payments').set('Content-Type', 'application/json'); return (header === undefined ? r : r.set('X-Signature', header)).send(body) }
const body = '{ "type":"paid",  "id":"e1", "data":{"amount":40,"name":"Zoë"} }', good = await send(body, `t=${T},v1=${sign(body)}`)
assert good.status === 200 && good.text === '{"received":true}' && JSON.stringify(db.prepare('SELECT * FROM events').get()) === '{"id":"e1","type":"paid","data":"{\\"amount\\":40,\\"name\\":\\"Zoë\\"}"}'
const repeat = await send(body, `t=${T},v1=${sign(body)}`)
assert repeat.status === 200 && repeat.text === '{"received":true}' && count() === 1
const e2 = '{"id":"e2","type":"paid","data":{}}', forged = await Promise.all([undefined, '', 'nonsense', `t=${T}`, `v1=${sign(e2)}`, `t=${T},v1=${sign(e2, 'guess')}`, `t=${T + 1},v1=${sign(e2)}`, `t=${T},v1=${sign(e2).slice(0, 10)}`, `t=${T},v1=${sign(body)}`, `t=${T},v0=${sign(e2)}`].map((header) => send(e2, header)))
assert forged.every((r) => r.status === 400 && r.body.error === 'Bad signature') && count() === 1
const old = await send(e2, `t=${T - 301},v1=${sign(e2, 'new-secret', T - 301)}`), future = await send(e2, `t=${T + 301},v1=${sign(e2, 'new-secret', T + 301)}`), oldForged = await send(e2, `t=${T - 301},v1=${sign(e2)}`)
assert old.status === 400 && old.body.error === 'Too old' && future.body.error === 'Too old' && oldForged.body.error === 'Bad signature' && count() === 1 && (await send(e2, `t=${T - 300},v1=${sign(e2, 'new-secret', T - 300)}`)).status === 200
const e3 = '{"id":"e3","type":"paid","data":null}', rotated = await send(e3, `t=${T},v1=${sign(e3, 'gone')},v1=${sign(e3, 'old-secret')}`), single = createApp({ db, secret: 'only', now: () => T * 1000 }), e4 = '{"id":"e4","type":"paid","data":1}'
assert rotated.status === 200 && count() === 3 && (await request(single).post('/webhooks/payments').set('Content-Type', 'application/json').set('X-Signature', `t=${T},v1=${sign(e4, 'only')}`).send(e4)).status === 200 && count() === 4
db.exec('DROP TABLE events'); const e5 = '{"id":"e5","type":"paid","data":1}'
assert (await send(e5, `t=${T},v1=${sign(e5)}`)).status === 500
```

```solution
const crypto = require('node:crypto')
const { DatabaseSync } = require('node:sqlite')
const express = require('express')
const request = require('supertest')

function createApp({ db, secret, now }) {
  const secrets = [].concat(secret)
  const toBytes = (text) => new TextEncoder().encode(text)
  const isSame = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b)

  function readSignature(header = '') {
    const parts = header.split(',').map((part) => part.split('='))
    return {
      time: parts.find(([name]) => name === 't')?.[1],
      signatures: parts.filter(([name, value]) => name === 'v1' && value).map(([, value]) => value),
    }
  }

  function check(req, res, next) {
    const { time, signatures } = readSignature(req.get('X-Signature'))
    const wanted = secrets.map((one) => crypto.createHmac('sha256', one).update(`${time}.${req.body}`).digest('hex'))
    const fits = wanted.some((good) => signatures.some((given) => isSame(toBytes(good), toBytes(given))))
    if (!time || !fits) return res.status(400).json({ error: 'Bad signature' })
    if (Math.abs(now() / 1000 - Number(time)) > 300) return res.status(400).json({ error: 'Too old' })
    next()
  }

  const app = express()
  app.post('/webhooks/payments', express.text({ type: 'application/json' }), check, (req, res) => {
    const { id, type, data } = JSON.parse(req.body)
    db.prepare('INSERT INTO events (id, type, data) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').run(id, type, JSON.stringify(data))
    res.json({ received: true })
  })
  app.use((error, req, res, next) => res.status(500).json({ error: 'Something went wrong' }))
  return app
}
```
