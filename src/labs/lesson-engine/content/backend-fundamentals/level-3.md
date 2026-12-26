---
series: backend-fundamentals
level: 3
title: Authentication — Passwords and Tokens
lang: javascript
---

# Authentication — Passwords and Tokens

The server forgets everybody after each answer. So how does it know that the request for `/orders` comes from Ada?

Two different problems hide in that question:

1. **At sign-in**, Ada proves who she is with a password. You have to check it without keeping it.
2. **After that**, each request carries something that says "still Ada", and that nobody else could have made.

You will build both, first by hand, so that you know what is inside, and then with the package that people use. In real projects you should use well-known packages for this. Knowing the inside is what lets you use them correctly.

## Never store the password

Databases get stolen. If yours holds passwords, every account is lost at once, and so are the same people's accounts elsewhere, because many use one password for everything.

So you store a **hash**: the result of a function that can't be run backwards. To check a password, you hash what was typed and compare. The first idea is a fast hash like SHA-256. Look at what goes wrong:

```javascript
const crypto = require('node:crypto')
const sha256 = (text) => crypto.createHash('sha256').update(text).digest('hex')

const stolen = { ada: sha256('sunflower'), bo: sha256('dragon'), cy: sha256('sunflower') }
console.log(stolen.ada.slice(0, 16), stolen.cy.slice(0, 16))

// The thief hashes a list of common passwords once, and looks everybody up.
const table = new Map(['123456', 'password', 'dragon', 'sunflower'].map((guess) => [sha256(guess), guess]))
for (const [user, hash] of Object.entries(stolen)) console.log(user, '->', table.get(hash))
```

```output
8f398886c326b5f8 8f398886c326b5f8
ada -> sunflower
bo -> dragon
cy -> sunflower
```

There are two weaknesses. **Equal passwords have equal hashes**, so one list breaks everybody at once. And SHA-256 is made to be **fast**: a graphics card tries billions a second.

The cures:

- **Salt**: a random value for each user, hashed together with the password and stored beside it. Now the thief has to start over for every single user.
- **A slow hash**, made for passwords: `argon2id`, `bcrypt` or `scrypt`. They take a fraction of a second on purpose, and scrypt and argon2id also need a lot of memory. You don't notice it at sign-in. Somebody who has to try a billion does.

`scrypt` is built into Node:

```javascript
const crypto = require('node:crypto')

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 32).toString('hex')
  return `${salt}:${hash}`
}
function isRight(password, stored) {
  const [salt, hash] = stored.split(':')
  const typed = crypto.scryptSync(password, salt, 32)
  return typed.toString('hex') === hash
}

const ada = hashPassword('sunflower')
const cy = hashPassword('sunflower')
console.log('same password, same text stored?', ada === cy)
console.log(isRight('sunflower', ada), isRight('sunflower ', ada))
```

```output
same password, same text stored? false
true false
```

The salt isn't a secret. It stands in the database next to the hash, because you need it to check. Its job is only to be different for everybody.

(A server would call `crypto.scrypt` without `Sync`, so that the slow work doesn't block everybody else. You know why from level 0.)

```check
A user asks for their old password by mail. What does it tell you if a site can send it?
- [ ] That the site decrypts it on demand, which is safe enough :: What the site can decrypt, a thief with the site's key can decrypt too.
- [x] That the site stores passwords in a form it can read :: With a proper hash nobody can, the site included. It could only let you set a new one.
- [ ] Nothing, because mail is encrypted :: The question isn't how it travelled but how it was stored.
```

## A token nobody can forge

After sign-in, the server gives Ada something to show with each request. If it were just `{"user":"ada"}`, anybody could write that. So the server **signs** it.

A signature here is an **HMAC**: a hash of the text together with a secret that only the server has. Change one letter, and the signature no longer fits. Without the secret, nobody can work out the right one.

```javascript
const crypto = require('node:crypto')
const SECRET = 'only-the-server-knows-this'

const encode = (data) => btoa(JSON.stringify(data)).replace(/=+$/, '')
const signatureOf = (text) => crypto.createHmac('sha256', SECRET).update(text).digest('hex').slice(0, 12)

function makeToken(data) {
  const text = encode(data)
  return `${text}.${signatureOf(text)}`
}
function readToken(token) {
  const [text, signature] = token.split('.')
  if (signatureOf(text) !== signature) return null
  return JSON.parse(atob(text))
}

const token = makeToken({ user: 'ada', role: 'member' })
console.log(token)
console.log('real:  ', JSON.stringify(readToken(token)))

const forged = `${encode({ user: 'ada', role: 'admin' })}.${token.split('.')[1]}`
console.log('forged:', readToken(forged))
console.log('anybody can read it:', atob(token.split('.')[0]))
```

```output
eyJ1c2VyIjoiYWRhIiwicm9sZSI6Im1lbWJlciJ9.a08c779502f7
real:   {"user":"ada","role":"member"}
forged: null
anybody can read it: {"user":"ada","role":"member"}
```

The last line is the part that people get wrong. The token is **signed, not encrypted**. Base64 is only a way of writing. Everybody who holds the token can read what's in it, so never put a secret there.

The standard form of this idea is the **JWT**, JSON Web Token. It has three parts, `header.payload.signature`, and the package `jsonwebtoken` makes and checks them:

```javascript
const jwt = require('jsonwebtoken')

const token = jwt.sign({ sub: 7, role: 'member' }, 'server-secret', { expiresIn: '15m' })
const claims = jwt.verify(token, 'server-secret')
console.log(claims.sub, claims.role, 'valid for', claims.exp - claims.iat, 'seconds')

const expired = jwt.sign({ sub: 7 }, 'server-secret', { expiresIn: -1 })
for (const [name, text, secret] of [['wrong secret', token, 'guess'], ['expired', expired, 'server-secret'], ['not a token', 'abc', 'server-secret']]) {
  try {
    jwt.verify(text, secret)
  } catch (error) {
    console.log(`${name}: ${error.name}: ${error.message}`)
  }
}
```

```output
7 member valid for 900 seconds
wrong secret: JsonWebTokenError: invalid signature
expired: TokenExpiredError: jwt expired
not a token: JsonWebTokenError: jwt malformed
```

`sub` is the usual name for "who this is about", `iat` for "issued at" and `exp` for "expires", both in **seconds**. `verify` checks the signature and the time, and throws when something is wrong. There is also `jwt.decode`, which reads **without checking**. Never decide anything on its result.

## Signing in, and being recognised

Put together, it looks like this. The token travels in the header `Authorization: Bearer <token>`:

```javascript
const express = require('express')
const request = require('supertest')
const jwt = require('jsonwebtoken')
const SECRET = 'server-secret'

const app = express()
app.use(express.json())

app.post('/login', (req, res) => {
  // Stands in for a lookup and a password check.
  if (req.body.email !== 'ada@x.org' || req.body.password !== 'sunflower') {
    return res.status(401).json({ error: 'Wrong email or password' })
  }
  res.json({ token: jwt.sign({ sub: 7 }, SECRET, { expiresIn: '15m' }) })
})

function requireUser(req, res, next) {
  const [kind, token] = (req.get('Authorization') ?? '').split(' ')
  if (kind !== 'Bearer' || !token) return res.status(401).json({ error: 'Sign in first' })
  try {
    req.userId = jwt.verify(token, SECRET).sub
  } catch {
    return res.status(401).json({ error: 'Sign in again' })
  }
  next()
}
app.get('/me', requireUser, (req, res) => res.json({ id: req.userId }))

const login = await request(app).post('/login').send({ email: 'ada@x.org', password: 'sunflower' })
const show = async (header) => {
  const answer = await (header ? request(app).get('/me').set('Authorization', header) : request(app).get('/me'))
  console.log(answer.status, answer.text)
}
await show()
await show(`Bearer ${login.body.token}`)
await show(`Bearer ${login.body.token}x`)
```

```output
401 {"error":"Sign in first"}
200 {"id":7}
401 {"error":"Sign in again"}
```

Three decisions in there are worth noticing:

- **One message for both mistakes.** "No such user" would tell a stranger which addresses have accounts.
- **`next()` stands outside the `try`.** Inside it, an error of a later function could be mistaken for a bad token.
- **A short life.** A signed token can't be taken back. Whoever steals it can use it until it expires. Level 9 shows sessions, which can be ended at any time.

**Authentication** is "who are you", and a failure is 401. **Authorization** is "may you do this", and a failure is 403. The token answers the first question. For the second, look at the data: is this order Ada's?

```check
`GET /orders/17` checks the token and then returns order 17. Ada is signed in, and order 17 is Bo's. What does she see?
- [ ] A 401, since the token isn't Bo's :: Her token is valid, and it is hers. Nothing here compares it with the order.
- [x] Bo's order :: The route knows who is asking and never uses it. This is one of the most common holes in real APIs. Compare `order.userId` with `req.userId`.
- [ ] A 403, because the ids are different :: Somebody would have to write that check.
```

**Common mistakes:**

- **The secret in the code.** Whoever reads the repository can sign tokens for any user. Level 5 shows where it belongs.
- **Believing the body.** `{"role":"admin"}` in a sign-up request must not make anybody an admin.
- **`jwt.decode` instead of `jwt.verify`.**
- **A password in a log line**, often through `console.log(req.body)`.

**Debug tip:** when a token is refused, print the error's name first. `TokenExpiredError` means time. `invalid signature` means that two different secrets are in use, often because one server has an old setting.

## Challenge: jwt_decode

Read a token without any package. This is for looking, not for trusting. Write `decodeJwtPayload(token)`:

- Returns the object in the middle part of `header.payload.signature`.
- The parts are written in **base64url**: like base64, but with `-` for `+`, `_` for `/`, and no `=` at the end. `atob` understands only base64.
- Names like `Zoë` have to come out right. `atob` gives one character per *byte*, and `ë` is two bytes in UTF-8.
- If the token doesn't have three parts, or the middle one isn't JSON, returns `null`.

**▶ Run Tests** decodes tokens with special characters.

```hint
Change the characters first: `part.replaceAll('-', '+').replaceAll('_', '/')`. `atob` doesn't need the `=` at the end.
---
From bytes to text: `const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0))`, then `new TextDecoder().decode(bytes)`.
---
Put the decoding and `JSON.parse` in one `try`, and return `null` in `catch`. Check `parts.length !== 3` before.
```

```challenge
function decodeJwtPayload(token) {
  const parts = token.split('.')
  return JSON.parse(atob(parts[1]))
}
```

```test
const make = (data) => 'eyJhbGciOiJIUzI1NiJ9.' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(data)))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') + '.sig'
const first = decodeJwtPayload('eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjQyLCJyb2xlIjoiYWRtaW4ifQ.sig')
assert first.userId === 42 && first.role === 'admin'
assert decodeJwtPayload(make({ name: 'Zoë', city: '東京' })).name === 'Zoë' && decodeJwtPayload(make({ name: 'Zoë', city: '東京' })).city === '東京'
const odd = make({ q: '???>>>~~~', r: 'ÿÿÿ' })
assert /[-_]/.test(odd) && decodeJwtPayload(odd).q === '???>>>~~~' && decodeJwtPayload(odd).r === 'ÿÿÿ'
assert [1, 2, 3, 4].every((n) => decodeJwtPayload(make({ s: 'x'.repeat(n) })).s.length === n)
assert decodeJwtPayload('abc') === null && decodeJwtPayload('a.eyJhIjoxfQ') === null && decodeJwtPayload('a.eyJhIjoxfQ.b.c') === null && decodeJwtPayload('a.!!!.c') === null && decodeJwtPayload('a.eyJ1c2Vy.c') === null && decodeJwtPayload('') === null
```

```solution
function decodeJwtPayload(token) {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const base64 = parts[1].replaceAll('-', '+').replaceAll('_', '/')
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}
```

## Challenge: password_store

Computers get faster, so the cost of a hash has to grow over the years. That only works if each stored hash says how it was made. Write three functions:

- `hashPassword(password, cost = 16384)`: returns the text `scrypt$<cost>$<salt>$<hash>`. The salt is 16 random bytes, the hash 32 bytes, both as hex. The cost is scrypt's option `N`: `crypto.scryptSync(password, salt, 32, { N: cost })`. Use the salt's hex text as the salt.
- `verifyPassword(password, stored)`: `true` or `false`, always with the cost **from the stored text**. If the text isn't of this form, `false`. Compare with `crypto.timingSafeEqual(a, b)`, which takes the same time whether the first byte differs or the last. It needs two byte arrays of the same length, and throws otherwise.
- `needsRehash(stored, cost = 16384)`: `true` if the stored hash is of another form or was made with a lower cost. At the next sign-in, the server then hashes the password again.

(`Sync` keeps this exercise short. In a server, use `crypto.scrypt`.)

**▶ Run Tests** checks old and new hashes, and damaged ones.

```hint
Take the text apart with a pattern, and you have the check for its form as well: `stored.match(/^scrypt\$(\d+)\$([0-9a-f]{32})\$([0-9a-f]{64})$/)`.
---
Both arrays for `timingSafeEqual` can come from hashing: compare `crypto.scryptSync(password, salt, 32, { N })` with the bytes of the stored hex text. From hex to bytes: `Uint8Array.from(hex.match(/../g), (pair) => parseInt(pair, 16))`.
---
A cost that isn't a power of 2 makes `scryptSync` throw. For a damaged text the answer should be `false`, so put the hashing in `try`.
```

```challenge
const crypto = require('node:crypto')

function hashPassword(password, cost = 16384) {
  return crypto.createHash('sha256').update(password).digest('hex')
}

function verifyPassword(password, stored) {
  return hashPassword(password) === stored
}

function needsRehash(stored, cost = 16384) {
  return false
}
```

```test
const a = hashPassword('sunflower', 1024), b = hashPassword('sunflower', 1024)
assert /^scrypt\$1024\$[0-9a-f]{32}\$[0-9a-f]{64}$/.test(a) && a !== b && verifyPassword('sunflower', a) && verifyPassword('sunflower', b)
assert verifyPassword('Sunflower', a) === false && verifyPassword('', a) === false && verifyPassword('sunflower', a.replace('$1024$', '$2048$')) === false
const known = 'scrypt$16$000102030405060708090a0b0c0d0e0f$' + crypto.scryptSync('pâss', '000102030405060708090a0b0c0d0e0f', 32, { N: 16 }).toString('hex')
assert verifyPassword('pâss', known) === true && verifyPassword('pass', known) === false
assert [null, '', 'sunflower', '$2b$12$abc', 'scrypt$1024$zz$00', a.slice(0, -2), a + '00', a.replace('$1024$', '$1000$')].every((stored) => { try { return verifyPassword('sunflower', stored ?? '') === false } catch { return false } })
assert needsRehash(a) === true && needsRehash(a, 1024) === false && needsRehash(a, 2048) === true && needsRehash(a, 512) === false && needsRehash('5f4dcc3b5aa765d61d8327deb882cf99') === true
assert /^scrypt\$16384\$/.test(hashPassword('x')) && needsRehash('scrypt$32768$' + a.split('$').slice(2).join('$')) === false
```

```solution
const crypto = require('node:crypto')

const FORM = /^scrypt\$(\d+)\$([0-9a-f]{32})\$([0-9a-f]{64})$/
const toBytes = (hex) => Uint8Array.from(hex.match(/../g), (pair) => parseInt(pair, 16))

function hashPassword(password, cost = 16384) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 32, { N: cost }).toString('hex')
  return `scrypt$${cost}$${salt}$${hash}`
}

function verifyPassword(password, stored) {
  const parts = stored.match(FORM)
  if (!parts) return false
  const [, cost, salt, hash] = parts
  try {
    const typed = crypto.scryptSync(password, salt, 32, { N: Number(cost) })
    return crypto.timingSafeEqual(typed, toBytes(hash))
  } catch {
    return false
  }
}

function needsRehash(stored, cost = 16384) {
  const parts = stored.match(FORM)
  return !parts || Number(parts[1]) < cost
}
```

## Challenge: login_api

Write `createApp({ secret })`, an API with accounts. Users are kept in memory, one list for each app. `hash(password)` and `check(password, stored)` are given.

- `POST /register` with `{ email, password }`: 201 with `{ id, email }`. The address is stored trimmed and in small letters. Ids count from 1. The answer never contains the password or its hash.
  - 400 with `{ error: 'Email and a password of 8 characters or more, please' }` if the address isn't a string with an `@`, or the password isn't a string of 8 or more characters
  - 409 with `{ error: 'This email is taken' }`
- `POST /login`: 200 with `{ token }`, a JWT with `sub` (the id) and `role`, valid for 15 minutes. A wrong address and a wrong password both give 401 with `{ error: 'Wrong email or password' }`.
- `GET /me`: `{ id, email, role }` of the user whose token is in `Authorization: Bearer …`. Without a valid token, 401 with `{ error: 'Sign in first' }`.
- `GET /users`: for the role `'admin'`, a list of `{ id, email, role }`. For others, 403 with `{ error: 'Admins only' }`.

The first person to register gets the role `'admin'`, everybody else `'member'`. Whatever the body says about roles is ignored.

**▶ Run Tests** registers people, and forges a few tokens.

```hint
Write a function that picks what others may see: `const visible = ({ id, email, role }) => ({ id, email, role })`. If you never send the user object itself, the hash can't slip out.
---
`requireUser` reads the token, calls `jwt.verify` in a `try`, and then finds the user by `sub`. If there is no such user, that is a 401 too: a token of another app has a valid form.
---
At `POST /login` a body may be missing or hold numbers. Make text of it with `String(req.body?.email ?? '')`, and look the user up. `if (!user || !check(…))` gives both mistakes the same answer.
```

```challenge
const express = require('express')
const request = require('supertest')
const jwt = require('jsonwebtoken')
const crypto = require('node:crypto')

const hash = (password, salt = crypto.randomBytes(8).toString('hex')) => `${salt}:${crypto.scryptSync(password, salt, 32, { N: 256 }).toString('hex')}`
const check = (password, stored) => hash(password, stored.split(':')[0]) === stored

function createApp({ secret }) {
  const users = []
  const app = express()
  app.use(express.json())

  app.post('/register', (req, res) => {
    const user = { id: users.length + 1, ...req.body }
    users.push(user)
    res.status(201).json(user)
  })

  return app
}
```

```test
const app = createApp({ secret: 's3cret' }), post = (path, body) => request(app).post(path).send(body), get = (path, token) => (token === undefined ? request(app).get(path) : request(app).get(path).set('Authorization', `Bearer ${token}`))
const ada = await post('/register', { email: ' Ada@X.org ', password: 'sunflower' }), bo = await post('/register', { email: 'bo@x.org', password: 'dragonfly', role: 'admin', id: 99 })
assert ada.status === 201 && ada.text === '{"id":1,"email":"ada@x.org"}' && bo.text === '{"id":2,"email":"bo@x.org"}'
const bad = await Promise.all([{}, { email: 'x', password: 'longenough' }, { email: 'c@x.org', password: 'short' }, { email: 5, password: 'longenough' }, { email: 'c@x.org', password: 12345678 }].map((b) => post('/register', b)))
assert bad.every((r) => r.status === 400 && r.body.error === 'Email and a password of 8 characters or more, please') && (await post('/register', { email: 'ADA@x.org', password: 'another-one' })).status === 409
const login = await post('/login', { email: 'ADA@x.org', password: 'sunflower' }), claims = jwt.verify(login.body.token, 's3cret')
assert login.status === 200 && claims.sub === 1 && claims.role === 'admin' && claims.exp - claims.iat === 900 && Object.keys(claims).sort().join() === 'exp,iat,role,sub'
const misses = await Promise.all([{ email: 'ada@x.org', password: 'wrong-one' }, { email: 'no@x.org', password: 'sunflower' }, {}, { email: 'ada@x.org' }].map((b) => post('/login', b)))
assert misses.every((r) => r.status === 401 && r.text === '{"error":"Wrong email or password"}')
const boToken = (await post('/login', { email: 'bo@x.org', password: 'dragonfly' })).body.token
assert (await get('/me', boToken)).text === '{"id":2,"email":"bo@x.org","role":"member"}' && (await get('/users', login.body.token)).text === '[{"id":1,"email":"ada@x.org","role":"admin"},{"id":2,"email":"bo@x.org","role":"member"}]' && (await get('/users', boToken)).status === 403
const [head, , signature] = boToken.split('.'), forged = `${head}.${btoa('{"sub":1,"role":"admin"}').replace(/=/g, '')}.${signature}`
const refused = await Promise.all([get('/me'), get('/me', ''), get('/me', 'abc'), get('/me', forged), get('/me', jwt.sign({ sub: 1 }, 'guess')), get('/users', jwt.sign({ sub: 1, role: 'admin' }, 's3cret', { expiresIn: -5 })), get('/me', jwt.sign({ sub: 77 }, 's3cret')), request(app).get('/me').set('Authorization', login.body.token), request(app).get('/me').set('Authorization', `Basic ${login.body.token}`)])
assert refused.every((r) => r.status === 401 && r.body.error === 'Sign in first')
```

```solution
const express = require('express')
const request = require('supertest')
const jwt = require('jsonwebtoken')
const crypto = require('node:crypto')

const hash = (password, salt = crypto.randomBytes(8).toString('hex')) => `${salt}:${crypto.scryptSync(password, salt, 32, { N: 256 }).toString('hex')}`
const check = (password, stored) => hash(password, stored.split(':')[0]) === stored

function createApp({ secret }) {
  const users = []
  const visible = ({ id, email, role }) => ({ id, email, role })
  const clean = (email) => String(email ?? '').trim().toLowerCase()

  const app = express()
  app.use(express.json())

  app.post('/register', (req, res) => {
    const { email, password } = req.body ?? {}
    if (typeof email !== 'string' || !email.includes('@') || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Email and a password of 8 characters or more, please' })
    }
    if (users.some((user) => user.email === clean(email))) return res.status(409).json({ error: 'This email is taken' })

    const user = { id: users.length + 1, email: clean(email), role: users.length ? 'member' : 'admin', passwordHash: hash(password) }
    users.push(user)
    res.status(201).json({ id: user.id, email: user.email })
  })

  app.post('/login', (req, res) => {
    const user = users.find((one) => one.email === clean(req.body?.email))
    if (!user || !check(String(req.body.password ?? ''), user.passwordHash)) {
      return res.status(401).json({ error: 'Wrong email or password' })
    }
    res.json({ token: jwt.sign({ sub: user.id, role: user.role }, secret, { expiresIn: '15m' }) })
  })

  function requireUser(req, res, next) {
    const [kind, token] = (req.get('Authorization') ?? '').split(' ')
    try {
      if (kind === 'Bearer') req.user = users.find((user) => user.id === jwt.verify(token, secret).sub)
    } catch {
      // Whatever is wrong with the token, the answer is the same.
    }
    if (!req.user) return res.status(401).json({ error: 'Sign in first' })
    next()
  }

  app.get('/me', requireUser, (req, res) => res.json(visible(req.user)))
  app.get('/users', requireUser, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' })
    res.json(users.map(visible))
  })
  return app
}
```
