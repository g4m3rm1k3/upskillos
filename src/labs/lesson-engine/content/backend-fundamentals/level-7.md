---
series: backend-fundamentals
level: 7
title: Deployment
lang: javascript
---

# Deployment

On your laptop, you start the server, watch it, and restart it when it falls over. In production nobody is watching. The program is started, stopped, moved and copied by other programs, several times a day, while people are using it.

This lesson isn't about the buttons of one hosting service, since those change. It's about what **every** such service expects from your program, and what you need in order to find out what's going on once it's out of your sight.

## What the platform does, and what you do

You push your code. The platform builds it, starts it, gives it an address with HTTPS, and restarts it when it crashes. It needs a few things from you:

```text
package.json      "scripts": { "start": "node server.js" }     how to start it
                  "engines": { "node": ">=22" }                which Node

PORT              it tells you on which port to listen         app.listen(config.port)
the environment   it holds the settings and secrets            level 5
standard output   it collects what you print                   console.log(…)
GET /health       it asks whether you are well
SIGTERM           it tells you to stop
```

One more thing has a large effect: **there may be several copies of your program**, and any of them can vanish at any time. So nothing that matters may be only in memory or in a local file. A session in a variable works with one copy. With two, users are signed out at every second click. Such things belong in the database or in a store that all copies share.

```check
Users report that their uploaded pictures "disappear after a while". The app saves them in a folder `uploads/`. What is going on?
- [ ] The browser's cache has expired :: Then the browser would ask the server again and get them back.
- [x] The platform replaced the copy of the program, and its disk went with it :: Each new version starts from a clean image. Files belong in a storage service or in the database.
- [ ] The folder isn't in Git :: Putting users' pictures in Git wouldn't help. They come in while the program is running.
```

## "Are you well?" is two questions

A platform asks your program regularly how it's doing, and acts on the answer. There are two different questions, and mixing them up causes outages:

- **Is the process alive?** (*liveness*) If not, it gets **restarted**.
- **Can it take requests now?** (*readiness*) If not, requests go to other copies **for a while**.

```javascript
const express = require('express')
const request = require('supertest')

let databaseIsUp = true
const db = { async ping() { if (!databaseIsUp) throw new Error('no connection') } }

const app = express()
app.get('/health/live', (req, res) => res.json({ status: 'ok' }))
app.get('/health/ready', async (req, res) => {
  try {
    await db.ping()
    res.json({ status: 'ok' })
  } catch {
    res.status(503).json({ status: 'database is down' })
  }
})

const show = async () => {
  for (const path of ['/health/live', '/health/ready']) console.log(path, (await request(app).get(path)).status)
}
await show()
databaseIsUp = false
console.log('-- the database goes down')
await show()
```

```output
/health/live 200
/health/ready 200
-- the database goes down
/health/live 200
/health/ready 503
```

If `/health/live` asked the database too, then a short database failure would restart **every** copy of your program at the same moment. They would all start up and connect at once, just when the database is trying to recover.

## Stopping politely

When a new version is ready, the platform sends the old one the signal `SIGTERM`: "please finish". A few seconds later it pulls the plug. A program that ignores the signal cuts off whoever is waiting for an answer at that moment.

```javascript
const http = require('node:http')
const request = require('supertest')
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let open = 0
const server = http.createServer(async (req, res) => {
  open += 1
  res.on('close', () => { open -= 1 })
  await pause(30)
  console.log('sending the last answer')
  res.end('order saved')
})

async function shutdown() {
  console.log('SIGTERM: no new requests, still open:', open)
  while (open > 0) await pause(5)
  console.log('closing the database, then the end')
}
// In the real program: process.on('SIGTERM', shutdown)

const answer = request(server).get('/').then((res) => res.text)
await pause(5)
await shutdown()
console.log('the client got:', await answer)
```

```output
SIGTERM: no new requests, still open: 1
sending the last answer
closing the database, then the end
the client got: order saved
```

The order is what counts: take no new requests, finish the open ones, then close the database, then exit. On a real server `server.close(callback)` does the first two: it stops listening, and calls back when the last connection is done. Add a time limit of your own, so that a request that hangs can't hold everything up.

## Logs that answer questions

Something is wrong for one customer. All you have is what your program wrote. Compare:

```javascript
console.log('starting checkout')
console.log('user found!!')
console.log('error in payment', 'card_declined')

const log = (level, message, data) => console.log(JSON.stringify({ level, message, ...data }))
log('info', 'request', { id: 'r-81', method: 'POST', path: '/checkout', status: 402, ms: 212, userId: 7 })
log('error', 'payment failed', { id: 'r-81', reason: 'card_declined', attempt: 1 })
```

```output
starting checkout
user found!!
error in payment card_declined
{"level":"info","message":"request","id":"r-81","method":"POST","path":"/checkout","status":402,"ms":212,"userId":7}
{"level":"error","message":"payment failed","id":"r-81","reason":"card_declined","attempt":1}
```

The first three lines come from three requests at the same time, or from one. Nobody can tell. The others are **structured logs**: one JSON object for each line. A log service can search them ("all lines of `r-81`", "all answers above 1000 ms") and count them.

Good logs have an id for each request, a level you can filter by, and facts in fields of their own. They have no passwords, no tokens and as little about people as possible.

Logs tell you what happened to **one** request. To see how the **whole** is doing, you need numbers over time, called metrics. Four of them tell you most of it: how many requests, how many errors, how slow (not the average but the slowest 5%), and how full.

```check
Average answer time is 80 ms, yet users complain. The slowest 5% take over 4 seconds. Whom does that concern?
- [ ] Hardly anybody, since the average is good :: The average hides them. Whoever loads 20 things on a page has a good chance of getting a slow one each time.
- [x] Probably most users, now and then :: With 20 requests on a page, about 64% of page loads include at least one of the slowest 5%.
- [ ] Only users with a slow connection :: The time is measured on the server, so the connection isn't part of it.
```

## Changing a table without stopping

For a moment during each deployment, the old and the new version run **side by side**, on the same database. If your migration renames the column `name` to `full_name`, every request to the old version fails until it's gone.

So change in steps, each of which works with both neighbours:

```text
1  add the column full_name                      old code: doesn't notice
2  write both, read name                         old code: still finds name
3  fill in full_name for the old rows
4  read full_name                                one version back still works
5  stop writing name
6  drop the column name                          only now, when nobody uses it
```

This is called **expand and contract**. It also means that you can go back to the previous version at any time, which is the most valuable property a deployment can have.

**Common mistakes:**

- **`app.listen(3000)`** with a fixed number. The platform chooses the port.
- **Trying it out by hand and calling it tested.** Let a service run your tests at every push, and deploy only when they pass.
- **No way back.** Before you deploy, know how to return to the version before.
- **State in memory** that a second copy can't see.

**Debug tip:** "it works on my machine" has a short list of causes: another Node version, a missing environment variable, a package that is only in `devDependencies`, a file name whose capital letters differ (Linux cares, Windows and macOS don't), or a file that isn't in Git. Go through it in that order.

## Challenge: startup_checks

Write `validateDeployment(env)`, a check that runs before a deployment. It returns `{ ready, errors, warnings }`, and `ready` is `true` if there are no errors.

Errors, in this order:

- `NODE_ENV must be production`
- `PORT must be a number` if it is missing or isn't a whole number above 0
- `JWT_SECRET is missing`, or `JWT_SECRET is too short` with fewer than 32 characters, or `JWT_SECRET is a placeholder` if it contains `changeme`, `secret` or `example`, in whatever case. Only the first that applies.
- `DATABASE_URL is missing`, or `DATABASE_URL points to this computer` if its host is `localhost` or `127.0.0.1`

Warnings:

- `<NAME> has spaces around it` for each variable in `env` whose value starts or ends with white space, in the order of `env`. Such values come from copying. For the checks above, use the value without them.
- `DEBUG is on` if `DEBUG` is `true` or `1`

**▶ Run Tests** checks several environments.

```hint
Make a cleaned copy first: `Object.fromEntries(Object.entries(env).map(([name, value]) => [name, value.trim()]))`. Compare each value with its trimmed form for the warnings.
---
The host of an address: `new URL(text).hostname`. It throws if the text isn't an address. `postgres://…` works too. If you use it, think about what a broken address should give: here, no error is asked for.
---
For one secret there are three possible messages, but only the first counts: `if … else if … else if`.
```

```challenge
function validateDeployment(env) {
  const errors = []
  const warnings = []
  if (env.NODE_ENV !== 'production') errors.push('NODE_ENV must be production')
  return { ready: true, errors, warnings }
}
```

```test
const good = { NODE_ENV: 'production', PORT: '8080', JWT_SECRET: 'k9'.repeat(16), DATABASE_URL: 'postgres://app:pw@db.internal:5432/shop' }
assert JSON.stringify(validateDeployment(good)) === '{"ready":true,"errors":[],"warnings":[]}'
const none = validateDeployment({})
assert none.ready === false && none.errors.join('|') === 'NODE_ENV must be production|PORT must be a number|JWT_SECRET is missing|DATABASE_URL is missing' && none.warnings.length === 0
const errors = (change) => validateDeployment({ ...good, ...change }).errors.join('|')
assert errors({ JWT_SECRET: 'short' }) === 'JWT_SECRET is too short' && errors({ JWT_SECRET: 'secret' }) === 'JWT_SECRET is too short' && errors({ JWT_SECRET: 'My-SECRET-' + 'x'.repeat(30) }) === 'JWT_SECRET is a placeholder' && errors({ JWT_SECRET: 'x'.repeat(31) }) === 'JWT_SECRET is too short' && errors({ JWT_SECRET: 'x'.repeat(32) }) === '' && errors({ JWT_SECRET: 'ChangeMe'.repeat(5) }) === 'JWT_SECRET is a placeholder'
assert errors({ DATABASE_URL: 'postgres://localhost/shop' }) === 'DATABASE_URL points to this computer' && errors({ DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/x' }) === 'DATABASE_URL points to this computer' && errors({ DATABASE_URL: 'postgres://localhost.db.example/shop' }) === '' && errors({ DATABASE_URL: 'postgres://u:localhost@db.example/x' }) === ''
assert ['80a', '0', '', '3.5', '-1'].every((PORT) => errors({ PORT }) === 'PORT must be a number')
const copied = validateDeployment({ ...good, NODE_ENV: 'production ', DEBUG: 'true', JWT_SECRET: `\n${good.JWT_SECRET}`, NAME: 'my shop' })
assert copied.ready === true && copied.warnings.join('|') === 'NODE_ENV has spaces around it|JWT_SECRET has spaces around it|DEBUG is on' && validateDeployment({ ...good, DEBUG: 'false' }).warnings.length === 0 && validateDeployment({ ...good, DEBUG: '1' }).warnings.join() === 'DEBUG is on'
```

```solution
function validateDeployment(env) {
  const errors = []
  const warnings = []
  const clean = {}
  for (const [name, value] of Object.entries(env)) {
    clean[name] = value.trim()
    if (clean[name] !== value) warnings.push(`${name} has spaces around it`)
  }

  if (clean.NODE_ENV !== 'production') errors.push('NODE_ENV must be production')

  const port = Number(clean.PORT)
  if (!Number.isInteger(port) || port <= 0) errors.push('PORT must be a number')

  const secret = clean.JWT_SECRET
  if (!secret) errors.push('JWT_SECRET is missing')
  else if (secret.length < 32) errors.push('JWT_SECRET is too short')
  else if (/changeme|secret|example/i.test(secret)) errors.push('JWT_SECRET is a placeholder')

  if (!clean.DATABASE_URL) errors.push('DATABASE_URL is missing')
  else {
    let host = ''
    try {
      host = new URL(clean.DATABASE_URL).hostname
    } catch {
      // Not an address we can read; the database client will say so.
    }
    if (host === 'localhost' || host === '127.0.0.1') errors.push('DATABASE_URL points to this computer')
  }

  if (clean.DEBUG === 'true' || clean.DEBUG === '1') warnings.push('DEBUG is on')
  return { ready: errors.length === 0, errors, warnings }
}
```

## Challenge: health_checks

Write `createHealth({ checks, timeoutMs, now })`, which returns an Express router for the health questions. `checks` is an object such as `{ database: { check, critical: true }, mail: { check } }`. Each `check()` returns a promise that rejects if something is wrong.

- `GET /live`: always 200 with `{ status: 'ok' }`, without running any check
- `GET /ready`: runs all checks at the same time and answers `{ status, checks }`, where `checks` holds `'ok'` or the error's message for each one.
  - All fine: 200 and `status: 'ok'`
  - Only checks fail that aren't critical: 200 and `status: 'degraded'`
  - A critical one fails: 503 and `status: 'down'`
- A check that takes longer than `timeoutMs` has failed with the message `'timeout'`.
- The platform and others ask often. A result is used again for 5000 ms after it was found; `now()` gives the time. Questions that arrive while the checks are running wait for that same run.
- After `router.shutDown()` has been called, `/ready` answers 503 with `{ status: 'shutting down' }` at once, and `/live` stays at 200.

**▶ Run Tests** counts how often your checks run.

```hint
Keep `let current = null` with `{ promise, at }`. `at` is `Infinity` while the run is going on, and `now()` when it is finished. Use it again while `now() < at + 5000`.
---
One check with a limit: `Promise.race([check(), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs))])`. Clear the timer afterwards.
---
A router is a function, and functions can have properties: `router.shutDown = () => { isStopping = true }`.
```

```challenge
const express = require('express')
const request = require('supertest')

function createHealth({ checks, timeoutMs, now }) {
  const router = express.Router()
  router.get('/live', (req, res) => res.json({ status: 'ok' }))
  router.get('/ready', async (req, res) => {
    for (const { check } of Object.values(checks)) await check()
    res.json({ status: 'ok' })
  })
  return router
}
```

```test
let time = 0, runs = 0; const state = { database: null, mail: null, active: 0, most: 0 }, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const make = (name) => async () => { runs++; state.most = Math.max(state.most, ++state.active); await wait(15); state.active--; if (state[name] === 'slow') await wait(300); else if (state[name]) throw new Error(state[name]) }
const health = createHealth({ checks: { database: { check: make('database'), critical: true }, mail: { check: make('mail') } }, timeoutMs: 60, now: () => time }), app = express().use('/health', health)
const ask = (path) => request(app).get(`/health/${path}`), live = await ask('live')
assert live.text === '{"status":"ok"}' && runs === 0
const start = Date.now(), many = await Promise.all([ask('ready'), ask('ready'), ask('ready')])
assert many.every((r) => r.status === 200 && r.text === '{"status":"ok","checks":{"database":"ok","mail":"ok"}}') && runs === 2 && state.most === 2 && Date.now() - start < 120
state.mail = 'no answer'; time = 4999; const kept = await ask('ready'); time = 5000; const fresh = await ask('ready')
assert kept.body.status === 'ok' && fresh.status === 200 && fresh.text === '{"status":"degraded","checks":{"database":"ok","mail":"no answer"}}' && runs === 4
state.database = 'slow'; time = 20000; const down = await ask('ready')
assert down.status === 503 && down.text === '{"status":"down","checks":{"database":"timeout","mail":"no answer"}}'
state.database = null; state.mail = null; time = 40000; const well = await ask('ready'); health.shutDown(); const count = runs, stopping = await ask('ready')
assert well.body.status === 'ok' && stopping.status === 503 && stopping.text === '{"status":"shutting down"}' && runs === count && (await ask('live')).status === 200
```

```solution
const express = require('express')
const request = require('supertest')

function createHealth({ checks, timeoutMs, now }) {
  const KEEP_MS = 5000
  let current = null
  let isStopping = false

  async function runOne({ check }) {
    let timer
    const limit = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), timeoutMs)
    })
    try {
      await Promise.race([check(), limit])
      return 'ok'
    } catch (error) {
      return error.message
    } finally {
      clearTimeout(timer)
    }
  }

  async function runAll() {
    const names = Object.keys(checks)
    const results = await Promise.all(names.map((name) => runOne(checks[name])))
    const failed = names.filter((name, i) => results[i] !== 'ok')
    const status = failed.some((name) => checks[name].critical) ? 'down' : failed.length ? 'degraded' : 'ok'
    return { status, checks: Object.fromEntries(names.map((name, i) => [name, results[i]])) }
  }

  function latest() {
    if (current && now() < current.at + KEEP_MS) return current.promise
    const run = { at: Infinity }
    run.promise = runAll().finally(() => { run.at = now() })
    current = run
    return run.promise
  }

  const router = express.Router()
  router.get('/live', (req, res) => res.json({ status: 'ok' }))
  router.get('/ready', async (req, res) => {
    if (isStopping) return res.status(503).json({ status: 'shutting down' })
    const result = await latest()
    res.status(result.status === 'down' ? 503 : 200).json(result)
  })
  router.shutDown = () => { isStopping = true }
  return router
}
```

## Challenge: graceful_shutdown

Write `createLifecycle({ close, limitMs, log })`, which lets a server stop politely. `close` is an array of async functions, such as closing the database. It returns:

- `middleware`: counts the requests that are open. Once stopping has begun, new requests get 503 with the header `Connection: close` and `{ error: 'Restarting, try again' }`.
- `shutdown()`: returns a promise for an exit code.
  1. From now on, new requests are refused.
  2. Waits until the open requests have been answered, but not longer than `limitMs`. If the time runs out, it calls `log('gave up on 2 requests')`, with the right number and `1 request` for one.
  3. Calls the functions in `close` **one after another, last one first**, because what was opened last depends on what was opened before. If one of them rejects, it calls `log('close failed: <message>')` and goes on with the others.
  4. Resolves to 0 if everything went well, and to 1 if it gave up on requests or a close failed.

Calling `shutdown()` twice (people press Ctrl+C twice) returns the same promise and doesn't close anything twice. A request counts as finished when its answer has been sent.

**▶ Run Tests** stops a server while it's busy.

```hint
In the middleware: `open += 1` and `res.on('close', () => { open -= 1; … })`. The refused requests aren't counted.
---
To wait for zero, keep a list of functions to call when `open` reaches 0. `const idle = new Promise((resolve) => { if (open === 0) resolve(true); else whenIdle = () => resolve(true) })`, and race it with a timer that resolves to `false`.
---
The same promise for every call: `let stopping = null`, and `shutdown: () => (stopping ??= stop())`. The middleware can ask `if (stopping)`.
```

```challenge
const express = require('express')
const request = require('supertest')

function createLifecycle({ close, limitMs, log }) {
  return {
    middleware(req, res, next) { next() },
    async shutdown() {
      for (const fn of close) await fn()
      return 0
    },
  }
}
```

```test
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const setup = (limitMs, failing) => { const w = { steps: [], logs: [] }; w.life = createLifecycle({ limitMs, log: (line) => w.logs.push(line), close: ['database', 'queue', 'metrics'].map((name) => async () => { await wait(2); if (name === failing) throw new Error('stuck'); w.steps.push(name) }) }); w.app = express().use((req, res, next) => w.life.middleware(req, res, next)).get('/:ms', async (req, res) => { await wait(Number(req.params.ms)); w.steps.push('answered'); res.send('done') }); w.get = (ms) => request(w.app).get(`/${ms}`).then((r) => r); return w }
const a = setup(500), before = await a.get(0), busy = a.get(60); await wait(15); a.steps.length = 0; const stop = a.life.shutdown(); const again = a.life.shutdown(), late = await a.get(0)
assert before.text === 'done' && late.status === 503 && late.body.error === 'Restarting, try again' && late.headers.connection === 'close'
assert (await stop) === 0 && (await busy).text === 'done' && a.steps.join() === 'answered,metrics,queue,database' && a.logs.length === 0
assert (await again) === 0 && (await a.life.shutdown()) === 0 && a.steps.length === 4
const b = setup(40), slow = [b.get(200), b.get(200)]; await wait(15); const start = Date.now(), gaveUp = await b.life.shutdown()
assert gaveUp === 1 && b.logs.join() === 'gave up on 2 requests' && Date.now() - start < 150 && b.steps.join() === 'metrics,queue,database'
await Promise.all(slow); const c = setup(20), one = c.get(120); await wait(10); await c.life.shutdown(); await one
const d = setup(1000, 'queue'), idle = Date.now(), code = await d.life.shutdown(), quick = Date.now() - idle; const e = setup(1000), two = [e.get(10), e.get(80)]; await wait(5); await e.life.shutdown(); await Promise.all(two)
assert c.logs.join() === 'gave up on 1 request' && code === 1 && d.logs.join() === 'close failed: stuck' && d.steps.join() === 'metrics,database' && quick < 300 && e.steps.join() === 'answered,answered,metrics,queue,database'
```

```solution
const express = require('express')
const request = require('supertest')

function createLifecycle({ close, limitMs, log }) {
  let open = 0
  let whenIdle = null
  let stopping = null

  function waitForRequests() {
    if (open === 0) return true
    let timer
    const idle = new Promise((resolve) => { whenIdle = () => resolve(true) })
    const limit = new Promise((resolve) => { timer = setTimeout(() => resolve(false), limitMs) })
    return Promise.race([idle, limit]).finally(() => clearTimeout(timer))
  }

  async function stop() {
    let code = 0
    if (!(await waitForRequests())) {
      log(`gave up on ${open} request${open === 1 ? '' : 's'}`)
      code = 1
    }
    for (const fn of [...close].reverse()) {
      try {
        await fn()
      } catch (error) {
        log(`close failed: ${error.message}`)
        code = 1
      }
    }
    return code
  }

  return {
    middleware(req, res, next) {
      if (stopping) return res.status(503).set('Connection', 'close').json({ error: 'Restarting, try again' })
      open += 1
      res.on('close', () => {
        open -= 1
        if (open === 0) whenIdle?.()
      })
      next()
    },
    shutdown: () => (stopping ??= stop()),
  }
}
```
