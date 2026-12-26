---
series: backend-fundamentals
level: 9
title: Sessions, Permissions and Abuse
lang: javascript
---

# Sessions, Permissions and Abuse

Ada's laptop is stolen. She changes her password at once. Is the thief out?

With the signed tokens from level 3: no. The token in the stolen browser is valid until it expires, and nothing on the server can take it back. This lesson builds sign-in that **can** be ended. Then it looks at the attacks that every public server sees in its first week, and at what helps against them.

## Sessions: the server remembers

A signed token carries the facts with it. A **session** is the other way round: the browser holds only a long random number, and the facts are on the server.

```javascript
const crypto = require('node:crypto')
const express = require('express')
const request = require('supertest')

const sessions = new Map()
const app = express()

app.post('/login/:name', (req, res) => {
  const id = crypto.randomBytes(32).toString('base64url')
  sessions.set(id, { user: req.params.name })
  res.cookie('sid', id, { httpOnly: true, sameSite: 'lax', maxAge: 14 * 24 * 3600 * 1000 })
  res.json({ ok: true })
})
app.use((req, res, next) => {
  const id = req.get('Cookie')?.match(/(?:^|; )sid=([^;]+)/)?.[1]
  req.session = sessions.get(id)
  next()
})
app.get('/me', (req, res) => (req.session ? res.json(req.session) : res.status(401).json({ error: 'Sign in first' })))

const browser = request.agent(app)
const login = await browser.post('/login/ada')
console.log(login.headers['set-cookie'][0].replace(/sid=[\w-]+/, 'sid=...').replace(/Expires=[^;]+/, 'Expires=...'))
console.log((await browser.get('/me')).text)

sessions.clear()
console.log((await browser.get('/me')).text)
```

```output
sid=...; Max-Age=1209600; Path=/; Expires=...; HttpOnly; SameSite=Lax
{"user":"ada"}
{"error":"Sign in first"}
```

(`request.agent` keeps cookies between requests, as a browser does.)

Deleting one entry ends one session, at once. "Sign out everywhere" deletes all entries of a user. The price is one lookup for each request. In a real app the sessions are in the database or in a store such as Redis, so that all copies of the server share them.

The options of the cookie are its locks:

| Option | What it stops |
|---|---|
| `httpOnly` | JavaScript in the page can't read it, so an injected script can't steal it |
| `secure` | it is sent only over HTTPS. Always set it in production. |
| `sameSite: 'lax'` | other sites' forms and scripts send requests **without** it |
| `maxAge` | how long the browser keeps it |

`sameSite` is there for an attack called **CSRF**: a page of somebody else contains a hidden form that posts to `yourbank.com/transfer`. Your browser used to add your cookie, and the bank thought it was you.

```check
Sessions or signed tokens for a web app with one server and one database?
- [ ] Tokens, because they are more modern :: They solve a problem of many independent services that can't ask one another. You don't have that problem.
- [x] Sessions in a cookie: you can end them, and the browser takes care of the rest :: One lookup for each request costs next to nothing here. Signed tokens suit calls between services and short-lived access.
- [ ] Tokens in `localStorage`, because cookies are unsafe :: Every script on the page can read `localStorage`. An `httpOnly` cookie can't be read by any.
```

## Whose is it?

Most holes in real APIs aren't clever. Somebody changes the number in the address:

```javascript
const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(':memory:')
db.exec("CREATE TABLE invoices (id INTEGER, user_id INTEGER, amount INTEGER); INSERT INTO invoices VALUES (1, 7, 40), (2, 8, 990)")

const careless = (id) => db.prepare('SELECT * FROM invoices WHERE id = ?').get(id)
const careful = (id, userId) => db.prepare('SELECT * FROM invoices WHERE id = ? AND user_id = ?').get(id, userId)

const signedInAs = 7
console.log(JSON.stringify(careless(2)))
console.log(careful(2, signedInAs))
console.log(JSON.stringify(careful(1, signedInAs)))
```

```output
{"id":2,"user_id":8,"amount":990}
undefined
{"id":1,"user_id":7,"amount":40}
```

The safest place for the check is **in the query itself**. "Get invoice 2 of user 7" finds nothing, and the answer is a normal 404. Nobody even learns that invoice 2 exists. When every function of the repository takes the `userId`, forgetting it is a visible mistake and not an invisible one.

## Slow down the guessing

There are 10,000 four-digit PINs. A program tries them all in a minute. So count, and refuse for a while when it's too much. That is a **rate limit**, and the status is 429:

```javascript
function createLimiter({ max, perMs, now }) {
  const buckets = new Map()
  return (key) => {
    const time = now()
    const bucket = buckets.get(key) ?? { tokens: max, at: time }
    bucket.tokens = Math.min(max, bucket.tokens + ((time - bucket.at) / perMs) * max)
    bucket.at = time
    buckets.set(key, bucket)
    if (bucket.tokens < 1) return false
    bucket.tokens -= 1
    return true
  }
}

let time = 0
const allow = createLimiter({ max: 3, perMs: 60000, now: () => time })
console.log('at once:     ', [1, 2, 3, 4].map(() => allow('ada')).join(' '))
time += 20000
console.log('20 s later:  ', [1, 2].map(() => allow('ada')).join(' '))
console.log('somebody else:', allow('bo'))
time += 3600000
console.log('an hour later:', [1, 2, 3, 4].map(() => allow('ada')).join(' '))
```

```output
at once:      true true true false
20 s later:   true false
somebody else: true
an hour later: true true true false
```

This is the **token bucket**. Everybody has a bucket with room for 3 tokens. Each request takes one, and one drips back every 20 seconds. Short bursts are fine, and a steady flood isn't. The nice thing is that nothing has to run in the background: the refill is worked out when somebody asks.

What do you count by? By address (IP) alone, a whole school shares one limit, and an attacker with a thousand machines isn't stopped. By account alone, anybody can lock Ada out by guessing wrongly on purpose. For sign-in, use both: a tight limit for account **and** address together, and a looser one for each by itself.

```check
A limiter counts wrong passwords by account only, and locks the account for a day after 10. What will somebody do with it?
- [ ] Guess more slowly :: That's what the limit is meant to force, and at 10 a day it's hopeless.
- [x] Lock out anybody they like, by guessing wrongly on purpose :: A protection that a stranger can turn against the user is an attack itself. Slow down instead of locking, and count by address as well.
- [ ] Nothing, a day is long enough :: Long enough for the attacker, and for Ada too, who can't get in.
```

## Forgotten passwords

"Forgot your password?" is a second door to every account, so it has to be as strong as the first. The usual way is a link by mail with a token in it. The rules:

- The token is **long and random**, from `crypto.randomBytes`, never from the time or from `Math.random`.
- The database holds only its **hash**. If the table is stolen, the links are useless. A fast hash is enough here, because nobody can guess 32 random bytes.
- It works **once**, and only for a short time.
- Using it ends all sessions. That finally throws out the thief from the beginning.
- The page says the same thing whether the address has an account or not.

**Common mistakes:**

- **`secure` missing in production**, or `httpOnly` missing at all.
- **The old session id after sign-in.** Make a new one each time somebody signs in. Otherwise an attacker can hand you an id that they already know, and wait.
- **Trusting `userId` from the body.** Take it from the session, always.
- **Hiding the button and forgetting the route.** People who aren't admins can still send the request.

**Debug tip:** when "sign-in doesn't stick", look at the browser's network tab. Was there a `Set-Cookie` in the answer? If so, did the next request send it back? If it didn't, it's one of the options: `secure` without HTTPS, `sameSite` across two sites, or a `path` that doesn't fit.

## Challenge: session_login

Write `createApp({ findUser, now })`. `findUser(name, password)` returns `{ id, name }` or `null`.

- `POST /login` with `{ name, password }`: 200 with `{ name }`, and the cookie `sid` with a random id from 32 bytes. Options: `httpOnly`, `sameSite: 'lax'`, `path: '/'`. (Leave `secure` out here, since the tests use plain HTTP.) Wrong: 401 with `{ error: 'Wrong name or password' }` and no cookie.
- Everything below needs a session, otherwise 401 with `{ error: 'Sign in first' }`.
- `GET /me`: `{ id, name }`
- `GET /sessions`: the user's own sessions, newest sign-in first, as a list of `{ createdAt, lastSeen, current }`. `current` is `true` for the one that is asking. The session id itself is **not** in there.
- `POST /logout`: 204. Ends this session and clears the cookie.
- `POST /logout-others`: 200 with `{ ended: <how many> }`. Ends all other sessions of this user.
- A session ends after 30 minutes without a request (exactly 30 minutes is too long), and in any case 12 hours after the sign-in. Each request with a valid session renews the 30 minutes.
- Signing in while there is a session ends the old one and makes a new id.

**▶ Run Tests** signs in from several browsers and lets hours pass.

```hint
Keep `sessions`, a `Map` from id to `{ user, createdAt, lastSeen }`. One function reads the cookie, looks it up, checks both times, deletes it if it's over, and otherwise returns it.
---
Reading the cookie: `req.get('Cookie')?.match(/(?:^|; )sid=([^;]+)/)?.[1]`.
---
`GET /sessions` counts as a request, so its own `lastSeen` is now. For the list: `[...sessions.values()].filter((s) => s.user.id === req.session.user.id)`, then newest first. If two have the same time, the one that was made later comes first: reverse the list before sorting.
```

```challenge
const crypto = require('node:crypto')
const express = require('express')
const request = require('supertest')

function createApp({ findUser, now }) {
  const sessions = new Map()
  const app = express()
  app.use(express.json())

  app.post('/login', (req, res) => {
    const user = findUser(req.body.name, req.body.password)
    if (!user) return res.status(401).json({ error: 'Wrong name or password' })
    res.cookie('sid', String(user.id))
    res.json({ name: user.name })
  })
  return app
}
```

```test
let time = 1000; const MIN = 60000, app = createApp({ now: () => time, findUser: (name, password) => (password === 'pw' ? { ada: { id: 7, name: 'ada', secret: 1 }, bo: { id: 8, name: 'bo' } }[name] ?? null : null) })
const enter = async (name) => { const b = request.agent(app); b.login = await b.post('/login').send({ name, password: 'pw' }); return b }, status = async (b) => (await b.get('/me')).status, sid = (r) => r.headers['set-cookie'][0].match(/sid=([^;]*)/)[1]
const ada = await enter('ada'), wrong = await request(app).post('/login').send({ name: 'ada', password: 'x' })
assert ada.login.text === '{"name":"ada"}' && sid(ada.login).length === 43 && /HttpOnly/.test(ada.login.headers['set-cookie'][0]) && /SameSite=Lax/.test(ada.login.headers['set-cookie'][0]) && (await ada.get('/me')).text === '{"id":7,"name":"ada"}'
assert wrong.status === 401 && wrong.body.error === 'Wrong name or password' && wrong.headers['set-cookie'] === undefined && (await request(app).get('/me')).body.error === 'Sign in first' && (await request(app).get('/me').set('Cookie', 'sid=7; other=1')).status === 401 && (await request(app).post('/logout')).status === 401
time += 1000; const phone = await enter('ada'), bo = await enter('bo'); time += 1000; const list = await ada.get('/sessions')
assert list.text === '[{"createdAt":2000,"lastSeen":2000,"current":false},{"createdAt":1000,"lastSeen":3000,"current":true}]'
const others = await ada.post('/logout-others')
assert others.text === '{"ended":1}' && (await status(phone)) === 401 && (await status(ada)) === 200 && (await status(bo)) === 200
const oldId = sid(ada.login), second = await ada.post('/login').send({ name: 'ada', password: 'pw' }), trick = await request(app).get('/me').set('Cookie', `notsid=${sid(second)}`), reuse = await request(app).get('/me').set('Cookie', `sid=${oldId}`), out = await ada.post('/logout')
assert sid(second) !== oldId && reuse.status === 401 && trick.status === 401 && out.status === 204 && (await status(ada)) === 401 && (await request(app).get('/me').set('Cookie', `a=1; sid=${sid(second)}`)).status === 401
const eve = await enter('ada'); time += 30 * MIN - 1; const inTime = await status(eve); time += 30 * MIN - 1; const renewed = await status(eve); time += 30 * MIN; const idle = await status(eve)
const long = await enter('bo'); const seen = []; for (let i = 0; i < 48; i++) { time += 15 * MIN; seen.push(await status(long)) }
assert inTime === 200 && renewed === 200 && idle === 401 && seen.slice(0, 47).every((s) => s === 200) && seen[47] === 401
```

```solution
const crypto = require('node:crypto')
const express = require('express')
const request = require('supertest')

function createApp({ findUser, now }) {
  const IDLE = 30 * 60 * 1000
  const LONGEST = 12 * 60 * 60 * 1000
  const COOKIE = { httpOnly: true, sameSite: 'lax', path: '/' }
  const sessions = new Map()

  const idOf = (req) => req.get('Cookie')?.match(/(?:^|; )sid=([^;]+)/)?.[1]
  function findSession(id) {
    const session = sessions.get(id)
    if (!session) return null
    if (now() - session.lastSeen >= IDLE || now() - session.createdAt >= LONGEST) {
      sessions.delete(id)
      return null
    }
    return session
  }

  const app = express()
  app.use(express.json())

  app.post('/login', (req, res) => {
    const user = findUser(req.body.name, req.body.password)
    if (!user) return res.status(401).json({ error: 'Wrong name or password' })

    sessions.delete(idOf(req))
    const id = crypto.randomBytes(32).toString('base64url')
    sessions.set(id, { user: { id: user.id, name: user.name }, createdAt: now(), lastSeen: now() })
    res.cookie('sid', id, COOKIE)
    res.json({ name: user.name })
  })

  app.use((req, res, next) => {
    req.sessionId = idOf(req)
    req.session = findSession(req.sessionId)
    if (!req.session) return res.status(401).json({ error: 'Sign in first' })
    req.session.lastSeen = now()
    next()
  })

  app.get('/me', (req, res) => res.json(req.session.user))
  app.get('/sessions', (req, res) => {
    const own = [...sessions.values()].filter((session) => session.user.id === req.session.user.id)
    res.json(own.reverse().sort((a, b) => b.createdAt - a.createdAt).map((session) => ({
      createdAt: session.createdAt,
      lastSeen: session.lastSeen,
      current: session === req.session,
    })))
  })
  app.post('/logout', (req, res) => {
    sessions.delete(req.sessionId)
    res.clearCookie('sid', COOKIE).status(204).end()
  })
  app.post('/logout-others', (req, res) => {
    let ended = 0
    for (const [id, session] of sessions) {
      if (session.user.id === req.session.user.id && id !== req.sessionId) { sessions.delete(id); ended += 1 }
    }
    res.json({ ended })
  })
  return app
}
```

## Challenge: rate_limit

Write `rateLimit({ max, perMs, now, keyOf })`, a middleware with a token bucket. `keyOf(req)` tells whose bucket a request uses. If it returns `null`, the request isn't limited.

- Each bucket starts full, with `max` tokens. A request takes one. Tokens come back evenly, `max` of them in `perMs`, and never more than `max` in all.
- Every limited request gets the headers `RateLimit-Limit: <max>` and `RateLimit-Remaining: <whole tokens left, rounded down>`.
- Without a whole token: 429 with `{ error: 'Too many requests' }` and `Retry-After`, the seconds until there is a whole token again, rounded up. A refused request takes nothing.
- `middleware.size()` tells how many buckets are in memory. Buckets that would be full again are thrown away, or a server that runs for months runs out of memory. Do this at most once every `perMs`, in the course of a normal request.

**▶ Run Tests** floods it and waits.

```hint
Refill when asked: `tokens = Math.min(max, tokens + ((time - at) * max) / perMs)`.
---
Numbers with fractions can come out as 0.9999999. Compare with a tiny margin: `tokens + 1e-9 >= 1`. Use the same margin when you round down for `RateLimit-Remaining`.
---
The wait: `((1 - tokens) * perMs) / max` milliseconds. A bucket is full again if its refilled value has reached `max`, so go through all of them when `time - lastCleaning >= perMs`.
```

```challenge
const express = require('express')
const request = require('supertest')

function rateLimit({ max, perMs, now, keyOf }) {
  const counts = new Map()
  const middleware = (req, res, next) => {
    const key = keyOf(req)
    counts.set(key, (counts.get(key) ?? 0) + 1)
    if (counts.get(key) > max) return res.status(429).json({ error: 'Too many requests' })
    next()
  }
  middleware.size = () => counts.size
  return middleware
}
```

```test
let time = 0; const limiter = rateLimit({ max: 3, perMs: 60000, now: () => time, keyOf: (req) => req.get('X-User') ?? null }), app = express().use(limiter).get('/', (req, res) => res.send('ok'))
const hit = (user) => { const r = request(app).get('/'); return user ? r.set('X-User', user) : r }, burst = async (user, n) => { const out = []; for (let i = 0; i < n; i++) out.push(await hit(user)); return out }
const first = await burst('ada', 5)
assert first.map((r) => r.status).join() === '200,200,200,429,429' && first.map((r) => r.headers['ratelimit-remaining']).join() === '2,1,0,0,0' && first[0].headers['ratelimit-limit'] === '3' && first[3].headers['retry-after'] === '20' && first[3].body.error === 'Too many requests' && first[0].headers['retry-after'] === undefined
time = 19500; const early = await hit('ada'); time = 20000; const back = await burst('ada', 2)
assert early.status === 429 && early.headers['retry-after'] === '1' && back.map((r) => r.status).join() === '200,429' && (await hit('bo')).headers['ratelimit-remaining'] === '2'
time = 50000; const half = await burst('ada', 2)
assert half.map((r) => r.status).join() === '200,429' && half[1].headers['retry-after'] === '10'
time = 10000000; const rested = await burst('ada', 4)
time += 5000; await hit('bo'); time += 54000; const topped = await burst('bo', 4)
assert rested.map((r) => r.status).join() === '200,200,200,429' && topped.map((r) => r.status).join() === '200,200,200,429'
const free = await burst(null, 6)
assert free.every((r) => r.status === 200 && r.headers['ratelimit-limit'] === undefined)
time = 20000000; await hit('last'); for (let i = 0; i < 20; i++) await hit(`user${i}`); const full = limiter.size(); time += 40000; await burst('ada', 3); time += 30000; await hit('new')
assert full === 21 && limiter.size() === 2 && (await hit('ada')).headers['ratelimit-remaining'] === '0'
```

```solution
const express = require('express')
const request = require('supertest')

function rateLimit({ max, perMs, now, keyOf }) {
  const TINY = 1e-9
  const buckets = new Map()
  let lastCleaning = now()

  const refilled = (bucket) => Math.min(max, bucket.tokens + ((now() - bucket.at) * max) / perMs)

  function clean() {
    if (now() - lastCleaning < perMs) return
    lastCleaning = now()
    for (const [key, bucket] of buckets) if (refilled(bucket) + TINY >= max) buckets.delete(key)
  }

  const middleware = (req, res, next) => {
    const key = keyOf(req)
    if (key === null) return next()
    clean()

    let tokens = buckets.has(key) ? refilled(buckets.get(key)) : max
    const isAllowed = tokens + TINY >= 1
    if (isAllowed) tokens -= 1
    buckets.set(key, { tokens, at: now() })

    res.set('RateLimit-Limit', max)
    res.set('RateLimit-Remaining', Math.max(0, Math.floor(tokens + TINY)))
    if (isAllowed) return next()

    const waitMs = ((1 - tokens) * perMs) / max
    res.set('Retry-After', Math.ceil(waitMs / 1000 - TINY))
    res.status(429).json({ error: 'Too many requests' })
  }
  middleware.size = () => buckets.size
  return middleware
}
```

## Challenge: password_reset

Write `createResets({ db, mailer, now, setPassword, endSessions })`, which returns `{ ask, use }`, two async functions.

The tables are `users (id INTEGER PRIMARY KEY, email TEXT UNIQUE)` and `resets (token_hash TEXT PRIMARY KEY, user_id INTEGER, expires_at INTEGER)`.

`ask(email)`

- If there is a user with that address (trimmed, small letters), makes a token of 32 random bytes as base64url and calls `await mailer.send(email, token)`.
- Stores only the SHA-256 of the token, as hex, with `expires_at` one hour from now.
- An older token of the same user stops working.
- Always resolves to `{ ok: true }`, with or without an account, and also when the mail can't be sent.

`use(token, password)`

- If the token is known and hasn't expired: calls `await setPassword(userId, password)`, then `await endSessions(userId)`, and resolves to `{ ok: true }`. At exactly one hour it has expired.
- It works once, also when two requests come at the same time. All of the user's tokens are deleted.
- A password with fewer than 8 characters: resolves to `{ ok: false, error: 'Password too short' }`, and the token stays good.
- Otherwise `{ ok: false, error: 'This link is no longer valid' }`

**▶ Run Tests** resets passwords, twice at once and too late.

```hint
`const hashOf = (token) => crypto.createHash('sha256').update(String(token)).digest('hex')`. Look it up by the hash.
---
For "once, even at the same time", don't read and then delete. `DELETE FROM resets WHERE token_hash = ? AND expires_at > ? RETURNING user_id` does both in one step, and `.get(…)` gives you the row or `undefined`.
---
In `ask`, put `mailer.send` in a `try` with an empty `catch`, with a comment on why. Check the password's length in `use` before you touch the token.
```

```challenge
const crypto = require('node:crypto')
const { DatabaseSync } = require('node:sqlite')

function createResets({ db, mailer, now, setPassword, endSessions }) {
  return {
    async ask(email) {
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
      const token = String(now())
      db.prepare('INSERT INTO resets VALUES (?, ?, ?)').run(token, user.id, now() + 3600000)
      await mailer.send(email, token)
      return { ok: true }
    },
    async use(token, password) {
      return { ok: false, error: 'This link is no longer valid' }
    },
  }
}
```

```test
const setup = () => { const w = { time: 5000, mails: [], log: [], down: false, db: new DatabaseSync(':memory:') }; w.db.exec("CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT UNIQUE); CREATE TABLE resets (token_hash TEXT PRIMARY KEY, user_id INTEGER, expires_at INTEGER); INSERT INTO users VALUES (7, 'ada@x.org'), (8, 'bo@x.org')"); Object.assign(w, createResets({ db: w.db, now: () => w.time, mailer: { async send(to, token) { await null; if (w.down) throw new Error('down'); w.mails.push({ to, token }) } }, setPassword: async (id, pw) => { await null; w.log.push(`set ${id} ${pw}`) }, endSessions: async (id) => { await null; w.log.push(`end ${id}`) } })); w.rows = () => w.db.prepare('SELECT * FROM resets').all(); return w }
const a = setup(), known = await a.ask(' Ada@X.org '), unknown = await a.ask('no@x.org'), token = a.mails[0]?.token
assert JSON.stringify(known) === '{"ok":true}' && JSON.stringify(unknown) === '{"ok":true}' && a.mails.length === 1 && a.mails[0].to === 'ada@x.org' && /^[\w-]{43}$/.test(token)
assert a.rows().length === 1 && a.rows()[0].token_hash === crypto.createHash('sha256').update(token).digest('hex') && a.rows()[0].expires_at === 3605000
const short = await a.use(token, '1234567'), wrong = await a.use(token + 'x', 'new-password'), byHash = await a.use(a.rows()[0].token_hash, 'new-password'), nothing = await a.use(undefined, 'new-password')
assert short.error === 'Password too short' && wrong.error === 'This link is no longer valid' && byHash.ok === false && nothing.ok === false && a.log.length === 0
const both = await Promise.all([a.use(token, 'new-password'), a.use(token, 'other-password')])
assert both.map((r) => r.ok).join() === 'true,false' && a.log.join() === 'set 7 new-password,end 7' && a.rows().length === 0 && (await a.use(token, 'new-password')).ok === false
const b = setup(); await b.ask('ada@x.org'); await b.ask('bo@x.org'); await b.ask('ada@x.org'); const [old, bo, fresh] = b.mails.map((m) => m.token)
assert (await b.use(old, 'new-password')).ok === false && (await b.use(fresh, 'new-password')).ok === true && b.rows().length === 1 && (await b.use(bo, 'new-password')).ok === true
const c = setup(); await c.ask('ada@x.org'); c.time += 3599999; await c.ask('bo@x.org'); const last = await c.use(c.mails[0].token, '8 enough'); c.time += 3600000; const late = await c.use(c.mails[1].token, 'new-password'); c.down = true
assert last.ok === true && late.error === 'This link is no longer valid' && (await c.ask('ada@x.org')).ok === true && c.log.length === 2
```

```solution
const crypto = require('node:crypto')
const { DatabaseSync } = require('node:sqlite')

function createResets({ db, mailer, now, setPassword, endSessions }) {
  const HOUR = 60 * 60 * 1000
  const hashOf = (token) => crypto.createHash('sha256').update(String(token)).digest('hex')
  const forget = (userId) => db.prepare('DELETE FROM resets WHERE user_id = ?').run(userId)

  return {
    async ask(email) {
      const user = db.prepare('SELECT id, email FROM users WHERE email = ?').get(String(email).trim().toLowerCase())
      if (!user) return { ok: true }

      const token = crypto.randomBytes(32).toString('base64url')
      forget(user.id)
      db.prepare('INSERT INTO resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(hashOf(token), user.id, now() + HOUR)
      try {
        await mailer.send(user.email, token)
      } catch {
        // A different answer would tell a stranger that this address has an account.
      }
      return { ok: true }
    },

    async use(token, password) {
      if (typeof password !== 'string' || password.length < 8) return { ok: false, error: 'Password too short' }

      const row = db.prepare('DELETE FROM resets WHERE token_hash = ? AND expires_at > ? RETURNING user_id').get(hashOf(token), now())
      if (!row) return { ok: false, error: 'This link is no longer valid' }

      forget(row.user_id)
      await setPassword(row.user_id, password)
      await endSessions(row.user_id)
      return { ok: true }
    },
  }
}
```
