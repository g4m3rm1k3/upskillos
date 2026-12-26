---
series: backend-fundamentals
level: 5
title: Environment Variables and Configuration
lang: javascript
---

# Environment Variables and Configuration

The same code runs on your laptop, on a test server and in production. The address of the database differs, and so do the secrets. Where do these differences live?

Not in the code. A secret in a repository is known to everybody who ever gets a copy, and it stays in the history after you delete the line. Programs look for such secrets in public repositories all day long, and find a new one within minutes.

This lesson shows where settings belong and how to find a wrong one when the server **starts** and not at three in the morning. Then it explains the setting that costs newcomers the most time: CORS.

## The environment

Every program gets a list of names and texts from the system that starts it, the **environment variables**. In Node they are in `process.env`:

```text
# .env, on your laptop. It is listed in .gitignore and is never committed.
DATABASE_URL=postgres://localhost:5432/dev
SESSION_SECRET=anything-will-do-here
PORT=3000

# Start with it (Node 20 and later):   node --env-file=.env server.js
# In production, the hosting service has a page or a command for these values.
```

Commit a file `.env.example` with the names and no values, so that the next person knows what's needed.

There is one trap: **everything is text**.

```javascript
// Stands in for process.env.
const env = { PORT: '3000', DEBUG: 'false', MAX_UPLOADS: '', RETRIES: '3x' }

console.log(typeof env.PORT, env.PORT + 1)
console.log('debug on?', Boolean(env.DEBUG))
console.log('uploads:', Number(env.MAX_UPLOADS), 'retries:', Number(env.RETRIES), parseInt(env.RETRIES))
console.log('missing:', env.TIMEOUT)
```

```output
string 30001
debug on? true
uploads: 0 retries: NaN 3
missing: undefined
```

Every line there is a bug that has happened to somebody. The text `'false'` counts as true. An empty text becomes the number 0, so nobody may upload anything. `parseInt` stops at the `x` and hides the typing mistake. And a missing value is `undefined`, which nobody notices until it is used.

## One module reads it, once

So read the environment in **one** place, turn the texts into proper values, and refuse to start if something is wrong:

```javascript
function readConfig(env) {
  const problems = []
  const need = (name) => {
    if (!env[name]) problems.push(`${name} is missing`)
    return env[name]
  }
  const number = (name, fallback) => {
    const value = env[name] === undefined ? fallback : Number(env[name])
    if (!Number.isInteger(value)) problems.push(`${name} must be a whole number, not "${env[name]}"`)
    return value
  }

  const config = {
    port: number('PORT', 3000),
    databaseUrl: need('DATABASE_URL'),
    sessionSecret: need('SESSION_SECRET'),
  }
  if (problems.length) throw new Error(`Bad configuration:\n- ${problems.join('\n- ')}`)
  return Object.freeze(config)
}

console.log(readConfig({ DATABASE_URL: 'postgres://db', SESSION_SECRET: 'x' }).port)
try {
  readConfig({ PORT: '80a', SESSION_SECRET: 'x' })
} catch (error) {
  console.log(error.message)
}
```

```output
3000
Bad configuration:
- PORT must be a whole number, not "80a"
- DATABASE_URL is missing
```

- It reports **all** problems together. Otherwise you fix one, deploy again, and find the next.
- The message names the variables and never prints a secret.
- Everything else gets `config` handed in. A test can pass its own, and no other file mentions `process.env`.

A server that refuses to start is good news. The old version keeps running, and you read the reason at once. A server that starts with a missing secret fails later, for some of your users.

```check
Which of these belongs in the environment?
- [ ] The number of items on a page :: It is the same everywhere. Keep it in the code, where a change is reviewed.
- [x] The key for the payment service :: It is a secret, and the test system needs a different one from production.
- [ ] The list of countries you ship to :: That's data. If people in the office should be able to change it, it belongs in the database.
```

## When a secret gets out

If a key was committed, deleting it in the next commit doesn't help, because the old commit still has it. **Replace the key** at the service it belongs to, and then clean up. Assume that somebody has it already.

A little help against printing secrets by accident:

```javascript
const secret = (value) => ({ reveal: () => value, toString: () => '[secret]', toJSON: () => '[secret]' })

const config = { port: 3000, paymentKey: secret('sk_live_123') }
console.log(JSON.stringify(config))
console.log(`key: ${config.paymentKey}`)
console.log('used on purpose:', config.paymentKey.reveal().length, 'characters')
```

```output
{"port":3000,"paymentKey":"[secret]"}
key: [secret]
used on purpose: 11 characters
```

## CORS: a setting for browsers

You start your page at `http://localhost:5173` and your API at `http://localhost:3000`. The page calls the API, and the browser's console says:

```text
Access to fetch at 'http://localhost:3000/me' from origin 'http://localhost:5173'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present
```

An **origin** is scheme, host and port together, so these are two different origins. Browsers don't let a page read answers from another origin unless **that server says it may**.

Why? Your browser holds your cookies for your bank. Without this rule, any page you visit could ask the bank for your balance, with your cookies, and read the answer.

So the server names the origins it trusts, in a header:

```javascript
const express = require('express')
const request = require('supertest')

const allowed = new Set(['https://shop.example'])
const app = express()
app.use((req, res, next) => {
  const origin = req.get('Origin')
  res.vary('Origin')
  if (allowed.has(origin)) res.set('Access-Control-Allow-Origin', origin)
  next()
})
app.get('/prices', (req, res) => { console.log('  (the server did the work)'); res.json([40]) })

for (const origin of ['https://shop.example', 'https://evil.example']) {
  const answer = await request(app).get('/prices').set('Origin', origin)
  console.log(origin, answer.status, 'allow:', answer.headers['access-control-allow-origin'])
}
```

```output
  (the server did the work)
https://shop.example 200 allow: https://shop.example
  (the server did the work)
https://evil.example 200 allow: undefined
```

Look at the second visit: the server did the work and sent the answer with status 200. It's the **browser** that then keeps it from the page. That tells you three things:

- CORS isn't a lock on your API. `curl` and other servers don't care about it. You still need sign-in.
- The fix is always on the server that is being called.
- "It works in curl, but not on the page" is typical of CORS.

`Vary: Origin` tells caches that the answer depends on who asks. Otherwise a cache could give one site's answer to another.

For a request that a simple form couldn't make, such as a `DELETE`, or one with JSON or an `Authorization` header, the browser asks first. That is the **preflight**: an `OPTIONS` request, which the server answers with what it accepts:

```text
OPTIONS /orders/17                           Access-Control-Allow-Origin: https://shop.example
Origin: https://shop.example           ->    Access-Control-Allow-Methods: GET, POST, DELETE
Access-Control-Request-Method: DELETE        Access-Control-Allow-Headers: Content-Type, Authorization
                                             Access-Control-Max-Age: 600
```

Only then does it send the real `DELETE`. If your page sends **cookies** across origins, the server must also say `Access-Control-Allow-Credentials: true`, and then `*` isn't accepted as the origin. It has to be the exact one.

In a project you'd use the package `cors`. In the second challenge you write it yourself, and afterwards its options will make sense.

```check
To get rid of the error, a colleague sends back whatever origin asks, with `Access-Control-Allow-Credentials: true`. What have they done?
- [ ] Solved the problem properly, since the header must be the exact origin :: The form is right. The meaning is: every site on the internet.
- [x] Allowed every website to act with the cookies of your signed-in users and read the answers :: This is worse than `*`, which browsers refuse to combine with cookies. Compare with a list.
- [ ] Nothing, because cookies are never sent to other origins :: With credentials allowed on both sides, they can be.
```

**Common mistakes:**

- **`.env` committed**, or copied into an image that others can download.
- **A fallback for a secret**: `env.SESSION_SECRET ?? 'dev'`. Production then runs with `'dev'`, and nobody finds out.
- **`if (env.DEBUG)`**, which is true for the text `'false'`.
- **CORS headers missing on errors.** Then the page sees a CORS error and never your 401. Put the CORS middleware first.

**Debug tip:** for a CORS error, look at the browser's network tab. Is there an `OPTIONS` request that failed? Then your server refuses the preflight, often because the sign-in check comes before CORS, and preflights never carry a token.

## Challenge: env_config

Write `buildConfig(env)`, which returns:

- `port`: from `PORT`, a whole number from 1 to 65535. Default 3000.
- `jwtSecret`: from `JWT_SECRET`. Required.
- `isProd`: `true` if `NODE_ENV` is `'production'`
- `corsOrigins`: from `CORS_ORIGINS`, a list separated by commas, such as `https://a.com, https://b.com`. An array without spaces and empty entries. Default `['http://localhost:5173']`; in production it is required.
- `debug`: from `DEBUG`. `'true'` and `'1'` mean `true`, `'false'`, `'0'` and a missing value mean `false`, and anything else is a mistake.

A variable that is set to an empty text counts as missing. In production, `JWT_SECRET` must have at least 32 characters.

If anything is wrong, throw one `Error` with all problems joined by `'; '`, in this order and wording:

`PORT must be a whole number from 1 to 65535`, `JWT_SECRET is required`, `JWT_SECRET must have at least 32 characters`, `CORS_ORIGINS is required`, `DEBUG must be true or false`

The result can't be changed: `Object.isFrozen` is true for it and for the array.

**▶ Run Tests** starts your program in good and bad environments.

```hint
Start with a small reader that treats empty as missing: `const read = (name) => env[name] || undefined`.
---
Collect the problems in an array, and check it once at the end. `Number('80a')` is `NaN` and `Number('3000.5')` isn't whole, so `Number.isInteger` catches both.
---
The list: `text.split(',').map((part) => part.trim()).filter(Boolean)`. What if it is only `','`? Then it's empty, and counts as missing.
```

```challenge
function buildConfig(env) {
  return {
    port: parseInt(env.PORT ?? '3000'),
    jwtSecret: env.JWT_SECRET,
    isProd: env.NODE_ENV === 'production',
    corsOrigins: [env.CORS_ORIGINS],
    debug: Boolean(env.DEBUG),
  }
}
```

```test
const long = 'x'.repeat(32), problemOf = (env) => { try { buildConfig(env); return 'fine' } catch (error) { return error.message } }
const prod = buildConfig({ PORT: '4000', JWT_SECRET: long, NODE_ENV: 'production', CORS_ORIGINS: ' https://a.com, https://b.com ,', DEBUG: 'false' })
assert JSON.stringify(prod) === JSON.stringify({ port: 4000, jwtSecret: long, isProd: true, corsOrigins: ['https://a.com', 'https://b.com'], debug: false })
const dev = buildConfig({ JWT_SECRET: 'short', PORT: '', CORS_ORIGINS: '' })
assert dev.port === 3000 && dev.isProd === false && dev.corsOrigins.join() === 'http://localhost:5173' && dev.debug === false && Object.isFrozen(dev) && Object.isFrozen(dev.corsOrigins)
assert buildConfig({ JWT_SECRET: 'x', DEBUG: 'true' }).debug === true && buildConfig({ JWT_SECRET: 'x', DEBUG: '1' }).debug === true && buildConfig({ JWT_SECRET: 'x', DEBUG: '0' }).debug === false && problemOf({ JWT_SECRET: 'x', DEBUG: 'yes' }) === 'DEBUG must be true or false'
assert ['80a', '0', '65536', '3000.5', '-1'].every((PORT) => problemOf({ JWT_SECRET: 'x', PORT }) === 'PORT must be a whole number from 1 to 65535') && buildConfig({ JWT_SECRET: 'x', PORT: '65535' }).port === 65535
assert problemOf({ PORT: 'x', NODE_ENV: 'production', DEBUG: 'maybe', CORS_ORIGINS: ',' }) === 'PORT must be a whole number from 1 to 65535; JWT_SECRET is required; CORS_ORIGINS is required; DEBUG must be true or false' && problemOf({ JWT_SECRET: '' }) === 'JWT_SECRET is required'
assert problemOf({ JWT_SECRET: 'x'.repeat(31), NODE_ENV: 'production', CORS_ORIGINS: 'https://a.com' }) === 'JWT_SECRET must have at least 32 characters'
```

```solution
function buildConfig(env) {
  const problems = []
  const read = (name) => env[name] || undefined
  const isProd = env.NODE_ENV === 'production'

  const port = Number(read('PORT') ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) problems.push('PORT must be a whole number from 1 to 65535')

  const jwtSecret = read('JWT_SECRET')
  if (!jwtSecret) problems.push('JWT_SECRET is required')
  else if (isProd && jwtSecret.length < 32) problems.push('JWT_SECRET must have at least 32 characters')

  let corsOrigins = (read('CORS_ORIGINS') ?? '').split(',').map((part) => part.trim()).filter(Boolean)
  if (corsOrigins.length === 0) {
    if (isProd) problems.push('CORS_ORIGINS is required')
    corsOrigins = ['http://localhost:5173']
  }

  const debug = { true: true, 1: true, false: false, 0: false }[read('DEBUG') ?? 'false']
  if (debug === undefined) problems.push('DEBUG must be true or false')

  if (problems.length) throw new Error(problems.join('; '))
  return Object.freeze({ port, jwtSecret, isProd, corsOrigins: Object.freeze(corsOrigins), debug })
}
```

## Challenge: cors_middleware

Write `cors({ origins, methods, headers, credentials, maxAge })`, which returns a middleware. `origins`, `methods` and `headers` are arrays, `credentials` is `true` or `false`, `maxAge` a number of seconds.

- Every answer gets `Vary: Origin`.
- If the request's `Origin` is in the list, the answer gets `Access-Control-Allow-Origin` with that origin, and `Access-Control-Allow-Credentials: true` if `credentials` is `true`. Errors and 404s get them as well.
- A **preflight** is an `OPTIONS` request that has the header `Access-Control-Request-Method`. Answer it yourself with 204 and don't pass it on. If the origin is in the list, also send `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers` (both joined with `', '`) and `Access-Control-Max-Age`.
- Any other `OPTIONS` request is passed on like every other.
- An origin that isn't in the list gets none of the `Access-Control-…` headers. The request is still passed on, because the browser does the rest. A request without `Origin` works as usual.

**▶ Run Tests** puts it in front of an app with a sign-in check.

```hint
Compare the whole text: `origins.includes(origin)`. A test with `startsWith` or `endsWith` would let `https://shop.example.evil.com` in.
---
Set the headers for everybody first. Then decide whether it is a preflight: `req.method === 'OPTIONS' && req.get('Access-Control-Request-Method')`.
---
The headers are set before `next()`, so they're still there when a later handler answers 401. Express's own error page drops all headers, which is one more reason to have an error handler of your own.
```

```challenge
const express = require('express')
const request = require('supertest')

function cors({ origins, methods, headers, credentials, maxAge }) {
  return (req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*')
    next()
  }
}
```

```test
const app = express(), reached = []
app.use(cors({ origins: ['https://shop.example', 'http://localhost:5173'], methods: ['GET', 'DELETE'], headers: ['Content-Type', 'Authorization'], credentials: true, maxAge: 600 }))
app.use((req, res, next) => { reached.push(req.method); if (!req.get('Authorization')) return res.status(401).json({ error: 'Sign in first' }); next() }); app.delete('/orders/1', (req, res) => res.json({ ok: true }))
const allow = (r) => ['origin', 'credentials', 'methods', 'headers', 'max-age'].map((n) => r.headers[`access-control-${n === 'max-age' ? n : 'allow-' + n}`]), ask = (method, origin) => { const r = request(app)[method]('/orders/1'); return origin ? r.set('Origin', origin) : r }
const good = await ask('delete', 'https://shop.example').set('Authorization', 'x')
assert good.body.ok === true && allow(good)[0] === 'https://shop.example' && allow(good)[1] === 'true' && allow(good)[2] === undefined && good.headers.vary === 'Origin'
const refused = await ask('delete', 'http://localhost:5173'), lost = await request(app).get('/nothing').set('Origin', 'http://localhost:5173').set('Authorization', 'x')
assert refused.status === 401 && allow(refused)[0] === 'http://localhost:5173' && lost.status === 404 && allow(await ask('get', 'http://localhost:5173'))[0] === 'http://localhost:5173'
const strangers = await Promise.all(['https://evil.example', 'https://shop.example.evil.com', 'http://shop.example', 'https://shop.example:8443', 'null'].map((origin) => ask('delete', origin).set('Authorization', 'x')))
assert strangers.every((r) => r.status === 200 && allow(r).every((value) => value === undefined) && r.headers.vary === 'Origin') && allow(await ask('delete').set('Authorization', 'x'))[0] === undefined
reached.length = 0
const preflight = await ask('options', 'https://shop.example').set('Access-Control-Request-Method', 'DELETE'), evil = await ask('options', 'https://evil.example').set('Access-Control-Request-Method', 'DELETE')
assert preflight.status === 204 && allow(preflight).join('|') === 'https://shop.example|true|GET, DELETE|Content-Type, Authorization|600' && evil.status === 204 && allow(evil).every((value) => value === undefined) && reached.length === 0
const open = express().use(cors({ origins: ['https://a.com'], methods: ['GET'], headers: [], credentials: false, maxAge: 5 })).get('/', (req, res) => res.send('hi')), plain = await request(open).get('/').set('Origin', 'https://a.com')
assert (await ask('options', 'https://shop.example')).status === 401 && reached.join() === 'OPTIONS' && allow(plain)[0] === 'https://a.com' && allow(plain)[1] === undefined
```

```solution
const express = require('express')
const request = require('supertest')

function cors({ origins, methods, headers, credentials, maxAge }) {
  return (req, res, next) => {
    const origin = req.get('Origin')
    const isAllowed = origins.includes(origin)
    const isPreflight = req.method === 'OPTIONS' && req.get('Access-Control-Request-Method')

    res.vary('Origin')
    if (isAllowed) {
      res.set('Access-Control-Allow-Origin', origin)
      if (credentials) res.set('Access-Control-Allow-Credentials', 'true')
    }
    if (!isPreflight) return next()

    if (isAllowed) {
      res.set({
        'Access-Control-Allow-Methods': methods.join(', '),
        'Access-Control-Allow-Headers': headers.join(', '),
        'Access-Control-Max-Age': String(maxAge),
      })
    }
    res.status(204).end()
  }
}
```

## Challenge: redact_logs

Settings and requests end up in logs, and secrets with them. Write `redact(value)`, which returns a copy that is safe to log:

- Works on objects and arrays, however deep. Other values are returned as they are.
- The value of every field whose name contains `password`, `secret`, `token`, `authorization`, `cookie` or `apikey` becomes `'[redacted]'`, whatever it was, an object included. Case, `-` and `_` in the name don't matter: `X-Api-Key` and `api_key` count too. Fields that are `null` or `undefined` stay as they are, so that you can see that something is missing.
- In every other text, the password inside an address such as `postgres://app:hunter2@db.example/shop` becomes `postgres://app:[redacted]@db.example/shop`
- The original isn't changed.
- Something that contains itself doesn't lead to an endless loop: at the second meeting, on the way down, write `'[circular]'`. The same object in two places that don't contain each other is shown both times.

**▶ Run Tests** feeds it a request, some settings and an object that contains itself.

```hint
Bring the names into one form: `name.toLowerCase().replace(/[-_]/g, '')`, and then ask whether one of the words is in it.
---
The address: `text.replace(/(\w+:\/\/[^:/@\s]*:)[^@/\s]+@/g, '$1[redacted]@')`. The part in brackets is kept.
---
For circles, hand the way down along: `redact(value, path = [])`. If `path.includes(value)`, it's a circle. Otherwise go on with `[...path, value]`.
```

```challenge
function redact(value) {
  return { ...value, password: '[redacted]' }
}
```

```test
const req = { method: 'POST', headers: { Authorization: 'Bearer abc', 'X-Api-Key': 'k1', accept: 'json', cookie: 'sid=1' }, body: { email: 'a@x.org', newPassword: 'p', reset_token: 5, tags: ['a', { clientSecret: 'z' }] } }
const before = JSON.stringify(req), safe = redact(req)
assert JSON.stringify(safe) === '{"method":"POST","headers":{"Authorization":"[redacted]","X-Api-Key":"[redacted]","accept":"json","cookie":"[redacted]"},"body":{"email":"a@x.org","newPassword":"[redacted]","reset_token":"[redacted]","tags":["a",{"clientSecret":"[redacted]"}]}}'
assert JSON.stringify(req) === before && Array.isArray(safe.body.tags) && redact('plain') === 'plain' && redact(null) === null && redact(7) === 7
const config = redact({ url: 'postgres://app:hunter2@db.example/shop', site: 'https://a.com:8080/x@y', list: ['redis://:pw@r:1'], note: 'see postgres://u:p1@h and postgres://v:p2@h' })
assert config.url === 'postgres://app:[redacted]@db.example/shop' && config.site === 'https://a.com:8080/x@y' && config.list[0] === 'redis://:[redacted]@r:1' && config.note === 'see postgres://u:[redacted]@h and postgres://v:[redacted]@h'
const gaps = redact({ token: null, secret: undefined, password: '', cookies: { a: 1 }, API_KEY: 0 })
assert gaps.token === null && gaps.secret === undefined && 'secret' in gaps && gaps.password === '[redacted]' && gaps.cookies === '[redacted]' && gaps.API_KEY === '[redacted]'
const user = { name: 'ada' }; user.self = user; user.friends = [user]; const shared = { x: 1 }
assert JSON.stringify(redact(user)) === '{"name":"ada","self":"[circular]","friends":["[circular]"]}' && JSON.stringify(redact({ a: shared, b: shared })) === '{"a":{"x":1},"b":{"x":1}}'
```

```solution
const PRIVATE = ['password', 'secret', 'token', 'authorization', 'cookie', 'apikey']

function isPrivate(name) {
  const plain = name.toLowerCase().replace(/[-_]/g, '')
  return PRIVATE.some((word) => plain.includes(word))
}

function redact(value, path = []) {
  if (typeof value === 'string') return value.replace(/(\w+:\/\/[^:/@\s]*:)[^@/\s]+@/g, '$1[redacted]@')
  if (value === null || typeof value !== 'object') return value
  if (path.includes(value)) return '[circular]'

  const way = [...path, value]
  if (Array.isArray(value)) return value.map((item) => redact(item, way))

  const copy = {}
  for (const [name, item] of Object.entries(value)) {
    const hide = isPrivate(name) && item !== null && item !== undefined
    copy[name] = hide ? '[redacted]' : redact(item, way)
  }
  return copy
}
```
