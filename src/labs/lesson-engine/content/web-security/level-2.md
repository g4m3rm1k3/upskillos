---
series: web-security
level: 2
title: Authentication and Session Security
lang: javascript
---

# Authentication and Session Security

Authentication answers the question: "Who is this user?" Session security answers: "How do we keep track of that identity across multiple requests?" Both are in the OWASP Top 10 because errors here are catastrophic — they allow attackers to impersonate users, take over accounts, or bypass access controls entirely.

By the end of this lesson you will understand how to hash passwords correctly, how sessions and JWTs work and when to use each, and the common patterns that make authentication systems fail.

## Password hashing

Passwords must never be stored in plaintext or with reversible encryption. If your database is breached, plaintext passwords expose every user — and because users reuse passwords, they expose those users on other sites too.

```javascript
// WRONG: plaintext storage
async function registerUser(email, password) {
  await db.query(
    'INSERT INTO users (email, password) VALUES (?, ?)',
    [email, password]   // stored as-is — one breach exposes everything
  )
}

// WRONG: reversible encryption or MD5/SHA1
const hashed = crypto.createHash('md5').update(password).digest('hex')
// MD5 is fast and rainbow-table attackable — a GPU can test billions per second
```

```javascript
// CORRECT: bcrypt (or Argon2, scrypt)
const bcrypt = require('bcrypt')

const SALT_ROUNDS = 12   // cost factor — higher = slower = harder to brute-force

async function registerUser(email, password) {
  const hash = await bcrypt.hash(password, SALT_ROUNDS)
  await db.query(
    'INSERT INTO users (email, password_hash) VALUES (?, ?)',
    [email, hash]
  )
}

async function loginUser(email, plaintext) {
  const row = await db.query('SELECT * FROM users WHERE email = ?', [email])
  if (!row) return null

  const match = await bcrypt.compare(plaintext, row.password_hash)
  return match ? row : null
}
```

**What this shows:**

```text
WHY BCRYPT:
  SALT: bcrypt automatically generates and stores a unique random salt per password.
    A salt ensures that two users with the same password produce different hashes.
    This defeats rainbow table attacks (precomputed hash lookup tables).

  COST FACTOR: bcrypt is deliberately slow. At SALT_ROUNDS=12, it takes ~250ms per hash.
    An attacker who steals your database cannot test passwords faster than this.
    A GPU that tests tens of billions of MD5 hashes a second manages only a few thousand
    bcrypt hashes a second at cost 12: millions of times slower for the attacker.
    
  SECURE COMPARISON: bcrypt.compare() uses constant-time comparison.
    Prevents timing attacks: an attacker who can measure response times cannot
    determine if they got the hash "partially right."

  SALT_ROUNDS GUIDE:
    10: ~100ms (minimum acceptable)
    12: ~250ms (recommended for most applications)
    14: ~1s (for high-security contexts — login delays are acceptable)
    Increase as hardware gets faster. Check with: console.time('bcrypt'); await bcrypt.hash('test', N); console.timeEnd('bcrypt')
```

**CS lens:** bcrypt is a **key derivation function** (KDF) — it derives a fixed-length output from a variable-length input while being deliberately computationally expensive. This is the inverse of what we usually want from a hash function. For checksums and lookup we want speed; for passwords we want slowness, because the attacker's brute-force attack has the same cost as our legitimate verification. The cost factor means that as hardware improves, you can increase the cost factor to keep the brute-force cost constant in wall-clock time.

## Sessions vs JWTs

After authentication, the server needs to know who the user is on subsequent requests. There are two main approaches: server-side sessions and stateless JWTs.

```text
SERVER-SIDE SESSIONS:
  1. User logs in → server creates a session record in the database
     { sessionId: 'abc123', userId: 42, createdAt: ..., expiresAt: ... }
  2. Server sends a cookie: Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Strict
  3. On every request: browser sends the cookie automatically
  4. Server looks up the session ID in the database → finds the userId
  5. On logout: server deletes the session record → cookie is now invalid

  ADVANTAGES:
    ✓ Sessions can be invalidated immediately (logout, password change, suspicious activity)
    ✓ Session data (permissions, preferences) lives in the database — up to date
    ✓ Session ID in the cookie is a random, opaque token — contains no user data
  
  DISADVANTAGES:
    → Requires database lookup per request (can be mitigated with Redis/cache)
    → Stateful: each server needs access to the session store
```

```javascript
// JWT (JSON Web Token): stateless authentication
const jwt = require('jsonwebtoken')

const JWT_SECRET = process.env.JWT_SECRET   // must be a long random string

async function loginAndIssueToken(email, password) {
  const user = await loginUser(email, password)
  if (!user) throw new Error('Invalid credentials')

  const token = jwt.sign(
    { userId: user.id, role: user.role },  // payload — included in the token
    JWT_SECRET,
    { expiresIn: '1h' }                    // token expires in 1 hour
  )
  return token
}

function requireAuth(req, res, next) {
  const token = req.cookies.token   // or: req.headers.authorization?.split(' ')[1]
  try {
    // throws if invalid or expired; pinning the algorithm blocks alg-switching attacks
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })
    req.user = payload
    next()
  } catch (err) {
    res.status(401).json({ error: 'Unauthorized' })
  }
}
```

**What this shows:**

```text
HOW JWT WORKS:
  A JWT is three base64-encoded parts, joined by dots: header.payload.signature
  
  header:  { "alg": "HS256", "typ": "JWT" }
  payload: { "userId": 42, "role": "admin", "iat": 1720000000, "exp": 1720003600 }
  signature: HMAC-SHA256(base64(header) + '.' + base64(payload), JWT_SECRET)

  The signature is the key: anyone with the secret can create and verify tokens.
  Without the secret, you cannot forge a valid signature.
  The server verifies the signature on every request — no database lookup needed.

  ADVANTAGES:
    ✓ Stateless: no database lookup per request
    ✓ Works across multiple servers without a shared session store
    ✓ Portable: can be verified by any service that knows the secret

  DISADVANTAGES:
    → Cannot be invalidated before expiry (a compromised token stays valid until exp)
    → Payload is readable by anyone (base64-decode it) — never put secrets in the payload
    → Secret rotation invalidates ALL tokens — all users must re-login

WHICH TO USE:
  Sessions: for web apps with standard user login flows where instant invalidation matters
  JWTs: for stateless APIs, microservices, mobile clients, short-lived tokens (< 1h)
  Hybrid: JWT for stateless access tokens + session (or refresh token) for long-lived auth
```

**SE lens:** The session vs JWT choice is a trade-off between **consistency** and **availability** in the CAP theorem sense. Sessions give you strong consistency: a logout is effective immediately everywhere. JWTs give you availability: every server can verify independently without a central store, but at the cost of eventual consistency (a revoked token remains valid until expiry). In practice: use sessions for admin dashboards and banking; use short-lived JWTs (< 15 min) with refresh tokens for mobile and API clients.

```check
Why hash passwords with bcrypt, scrypt or PBKDF2 instead of SHA-256?
- [x] They are deliberately slow and salted, so trying billions of guesses against a stolen database takes years instead of hours :: SHA-256 is built to be fast, which helps the attacker.
- [ ] SHA-256 can be reversed :: It can't be reversed; it can be guessed very quickly.
- [ ] bcrypt output is shorter :: Length isn't the point.
```

```check
What is the main drawback of a stateless JWT compared with a server-side session?
- [ ] JWTs can't hold a user id :: They can hold any claims.
- [x] It stays valid until it expires: logging out or banning a user can't revoke it without extra server-side state :: Keep JWT lifetimes short, or keep a revocation list.
- [ ] JWTs are always sent in plain text :: Over HTTPS they're encrypted in transit like anything else.
```

## Common authentication vulnerabilities

```javascript
// VULNERABILITY 1: Timing attack on authentication
// WRONG: short-circuit on user not found
async function loginWrong(email, password) {
  const user = await db.query('SELECT * FROM users WHERE email = ?', [email])
  if (!user) return null                         // returns fast — email not found
  const match = await bcrypt.compare(password, user.hash)  // slow — hash check
  return match ? user : null
}
// Attacker measures response time: fast response = email doesn't exist (user enumeration)
// They can enumerate which emails are registered without trying a single password.

// CORRECT: always do the hash check (constant time for both branches)
const DUMMY_HASH = await bcrypt.hash('dummy', 12)   // computed once at startup

async function loginCorrect(email, password) {
  const user = await db.query('SELECT * FROM users WHERE email = ?', [email])
  // Always run bcrypt.compare — even if user is null, to keep response time constant
  const hash = user?.password_hash ?? DUMMY_HASH
  const match = await bcrypt.compare(password, hash)
  return (match && user) ? user : null
}
```

```javascript
// VULNERABILITY 2: Missing rate limiting — brute-force attacks
// WRONG: unlimited login attempts
app.post('/login', async (req, res) => {
  const user = await loginUser(req.body.email, req.body.password)
  // ...
})

// CORRECT: rate limiting per IP or per account
const rateLimit = require('express-rate-limit')

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 minutes
  max: 10,                     // 10 attempts per window per IP
  message: 'Too many login attempts — try again in 15 minutes',
  standardHeaders: true,
  legacyHeaders: false,
})

app.post('/login', loginLimiter, async (req, res) => {
  // ...
})
```

```javascript
// VULNERABILITY 3: Insecure password reset
// WRONG: using a predictable or guessable token
async function initiatePasswordReset(email) {
  const token = Date.now().toString()  // predictable — attacker can guess timestamps
  await db.query('UPDATE users SET reset_token = ? WHERE email = ?', [token, email])
  await sendEmail(email, `Reset: /reset?token=${token}`)
}

// CORRECT: cryptographically random token with expiry
const crypto = require('crypto')

async function initiatePasswordResetCorrect(email) {
  const token = crypto.randomBytes(32).toString('hex')  // 256 bits of randomness
  // (in production, store a hash of the token, as with passwords, so a leaked table
  //  doesn't hand out working reset links)
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000)  // 1 hour

  await db.query(
    'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE email = ?',
    [token, expiresAt, email]
  )
  // Always send success response — even if email doesn't exist (prevent enumeration)
  await sendEmail(email, `Reset: /reset?token=${token}`)
}
```

**What this shows:**

```text
CSRF (CROSS-SITE REQUEST FORGERY):
  Attack: Attacker tricks a logged-in user into visiting attacker's site.
  Attacker's site makes a request to YOUR site using the user's session cookie.
  Cookie is sent automatically — the request appears legitimate.
  
  Example: User is logged into bank.com.
  Attacker sends them to: attacker.com which contains:
    <form action="https://bank.com/transfer" method="POST">
      <input name="to" value="attacker-account">
      <input name="amount" value="10000">
    </form>
    <script>document.forms[0].submit()</script>
  
  DEFENCES:
  → SameSite=Strict cookie attribute: browser won't send the cookie on cross-site requests
    Set-Cookie: session=abc; SameSite=Strict; HttpOnly; Secure
  → CSRF token: include a random token in every form, verify it on the server
  → Check Origin/Referer headers
  
  SameSite=Lax or Strict stops most CSRF on its own, but SameSite treats sibling
  subdomains (evil.bank.com) as the same site. For requests that change data,
  check the Origin header or a CSRF token as well.
```

**Common mistakes:**
- Storing JWTs in localStorage — localStorage is accessible to any JavaScript running on the page, including injected XSS scripts. Use `HttpOnly; Secure; SameSite=Strict` cookies instead. The cookie is sent automatically and cannot be read by JavaScript.
- Using weak secrets for JWT signing — `jwt.sign(payload, 'secret')` with the string `'secret'` is trivially brute-forceable. Use `crypto.randomBytes(64).toString('hex')` to generate a 512-bit secret.
- Not hashing the password reset token — the reset token stored in the database should itself be hashed (with SHA-256, not bcrypt — speed is fine here). If the database is breached, attackers cannot use stored reset tokens to take over accounts.

**Debug tip:** To inspect your cookies' security flags, open DevTools → Application → Cookies. Verify that session and auth cookies have `HttpOnly`, `Secure`, and `SameSite=Strict` set. To test for CSRF vulnerabilities: try making a cross-origin POST request to your API from a different origin — if it succeeds without a CSRF token, the endpoint is vulnerable. To check JWT security: paste any JWT into jwt.io — it decodes immediately, proving that the payload is not encrypted. Never put sensitive data in a JWT payload.

## Challenge: auth_utils

Write real password and session utilities with the **Web Crypto API** (`crypto.subtle` and `crypto.getRandomValues`), available in browsers and Node. `Math.random` is not acceptable for anything security-related: its output can be predicted.

- `hashPassword(password)` (async): a random 16-byte salt, PBKDF2 with SHA-256 and 100,000 iterations, 256 bits of output. Return one string, `'pbkdf2$100000$<salt hex>$<hash hex>'`, so the settings travel with the hash.
- `verifyPassword(password, stored)` (async): parse the string, recompute with **its** salt and iteration count, compare in constant time (look at every character even after a mismatch). A malformed string returns `false`; it never throws.
- `generateSessionId()`: 32 random bytes as 64 hex characters.
- `parseAuthHeader(header)`: `'Bearer <token>'` → the token. The scheme is case-insensitive; the token is one or more of `A-Z a-z 0-9 - . _ ~ + /` optionally followed by `=`. Anything else, including a missing header, gives `null`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Import the password as a key: `crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])`, then `crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)`.
---
Hex: `[...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')`; and back with `hex.match(/../g).map((pair) => parseInt(pair, 16))`.
---
Constant-time compare: if lengths differ return false; otherwise OR together `a.charCodeAt(i) ^ b.charCodeAt(i)` over every position and check the total is 0.
```

```challenge javascript
async function hashPassword(password) {
  // 'pbkdf2$100000$<salt hex>$<hash hex>'
}

async function verifyPassword(password, stored) {
  // recompute and compare in constant time
}

function generateSessionId() {
  // 64 hex characters from crypto.getRandomValues
}

function parseAuthHeader(header) {
  // 'Bearer <token>' -> token, else null
}
```

```test
const stored = await hashPassword('correct horse battery staple')
const parts = stored.split('$')
assert parts.length === 4 && parts[0] === 'pbkdf2' && Number(parts[1]) >= 100000 && /^[0-9a-f]{32}$/.test(parts[2]) && /^[0-9a-f]{64}$/.test(parts[3])
assert await verifyPassword('correct horse battery staple', stored) === true && await verifyPassword('correct horse battery stapler', stored) === false
const again = await hashPassword('correct horse battery staple')
assert again !== stored && again.split('$')[2] !== parts[2]
assert await verifyPassword('x', 'garbage') === false && await verifyPassword('x', 'pbkdf2$abc$zz$yy') === false && await verifyPassword('x', 'pbkdf2$1000$$') === false
const sid = generateSessionId()
assert /^[0-9a-f]{64}$/.test(sid) && sid !== generateSessionId() && !/Math\.random/.test(generateSessionId.toString() + hashPassword.toString())
assert parseAuthHeader('Bearer abc.DEF-123_x') === 'abc.DEF-123_x' && parseAuthHeader('bearer tok') === 'tok' && parseAuthHeader('Bearer ') === null && parseAuthHeader('Basic dXNlcg==') === null && parseAuthHeader(undefined) === null && parseAuthHeader('Bearer a b') === null
```

```solution
const ITERATIONS = 100000
const toHex = (buffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((pair) => parseInt(pair, 16)))

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(password, salt, ITERATIONS)
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(hash)}`
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false
  let difference = 0
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return difference === 0
}

async function verifyPassword(password, stored) {
  const parts = typeof stored === 'string' ? stored.split('$') : []
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false
  const iterations = Number(parts[1])
  if (!Number.isInteger(iterations) || iterations < 1) return false
  if (!/^[0-9a-f]{32}$/.test(parts[2]) || !/^[0-9a-f]{64}$/.test(parts[3])) return false
  const actual = toHex(await derive(password, fromHex(parts[2]), iterations))
  return timingSafeEqual(actual, parts[3])
}

function generateSessionId() {
  return toHex(crypto.getRandomValues(new Uint8Array(32)))
}

function parseAuthHeader(header) {
  if (typeof header !== 'string') return null
  const match = /^Bearer ([A-Za-z0-9\-._~+/]+=*)$/i.exec(header)
  return match ? match[1] : null
}
```

## Challenge: login_rate_limit

Without a limit, an attacker can try thousands of passwords per minute against one account. Write `createLoginLimiter({ maxAttempts, windowMs, lockMs, now })`, returning:

- `check(key)`: `{ allowed: true, retryAfterMs: 0 }`, or while the key is locked `{ allowed: false, retryAfterMs }` with the time left.
- `recordFailure(key)`: records a failed attempt. When `maxAttempts` failures fall within the last `windowMs` (a failure exactly `windowMs` old no longer counts), lock the key for `lockMs` and start counting afresh.
- `recordSuccess(key)`: forgets the key's failures.

Keys are independent (in practice an account plus an IP address). `now` defaults to `Date.now`; the tests use a fake clock.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep a `Map` from key to `{ failures: [timestamps], lockedUntil }`.
---
In `recordFailure`, drop timestamps with `now() - at >= windowMs`, push the new one, and if the count reaches `maxAttempts`, set `lockedUntil = now() + lockMs` and empty the list.
---
`check`: locked while `lockedUntil > now()`; `retryAfterMs` is `lockedUntil - now()`.
```

```challenge javascript
function createLoginLimiter({ maxAttempts = 5, windowMs = 15 * 60 * 1000, lockMs = 15 * 60 * 1000, now = () => Date.now() } = {}) {
  // return { check, recordFailure, recordSuccess }
}
```

```test
let clock = 0
const limiter = createLoginLimiter({ maxAttempts: 3, windowMs: 1000, lockMs: 5000, now: () => clock })
limiter.recordFailure('ada'); limiter.recordFailure('ada')
assert limiter.check('ada').allowed === true && limiter.check('bo').allowed === true && limiter.check('ada').retryAfterMs === 0
limiter.recordFailure('ada')
assert limiter.check('ada').allowed === false && limiter.check('ada').retryAfterMs === 5000 && limiter.check('bo').allowed === true
clock = 4999
assert limiter.check('ada').allowed === false && limiter.check('ada').retryAfterMs === 1
clock = 5000; limiter.recordFailure('ada')
clock = 6000; limiter.recordFailure('cy'); clock = 6600; limiter.recordFailure('cy'); clock = 7000; limiter.recordFailure('cy')
assert limiter.check('ada').allowed === true && limiter.check('cy').allowed === true
limiter.recordSuccess('cy'); limiter.recordFailure('cy'); limiter.recordFailure('cy')
const cyAfterSuccess = limiter.check('cy').allowed
const quick = createLoginLimiter({ maxAttempts: 2, windowMs: 10000, lockMs: 100, now: () => clock })
clock = 20000; quick.recordFailure('di'); quick.recordFailure('di'); clock = 20200; quick.recordFailure('di')
assert cyAfterSuccess === true && quick.check('di').allowed === true
```

```solution
function createLoginLimiter({ maxAttempts = 5, windowMs = 15 * 60 * 1000, lockMs = 15 * 60 * 1000, now = () => Date.now() } = {}) {
  const records = new Map()

  return {
    check(key) {
      const record = records.get(key)
      const time = now()
      if (record && record.lockedUntil > time) return { allowed: false, retryAfterMs: record.lockedUntil - time }
      return { allowed: true, retryAfterMs: 0 }
    },
    recordFailure(key) {
      const time = now()
      const record = records.get(key) ?? { failures: [], lockedUntil: 0 }
      record.failures = record.failures.filter((at) => time - at < windowMs)
      record.failures.push(time)
      if (record.failures.length >= maxAttempts) {
        record.lockedUntil = time + lockMs
        record.failures = []
      }
      records.set(key, record)
    },
    recordSuccess(key) {
      records.delete(key)
    },
  }
}
```

## Challenge: verify_jwt

Write `verifyJwt(token, secret, now)` for HS256 tokens (`header.payload.signature`, each part base64url-encoded), returning `{ valid: true, payload }` or `{ valid: false, reason }`:

1. Not three parts, or a header or payload that isn't base64url JSON: `'malformed'`.
2. A header `alg` other than `'HS256'`: `'unsupported algorithm'`. This blocks the classic `alg: 'none'` attack, where a library trusted the token's own claim that it needs no signature.
3. The HMAC-SHA-256 of `header.payload` (the two encoded parts, joined by a dot) doesn't match the signature: `'bad signature'`. Verify with `crypto.subtle.verify`, which compares in constant time.
4. A numeric `exp` (seconds) with `now` (milliseconds, default `Date.now()`) at or past `exp * 1000`: `'expired'`.

The tests sign their own tokens, forge one by swapping the payload, and send one with `alg: 'none'`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
base64url to bytes: replace `-` with `+` and `_` with `/`, pad with `=` to a multiple of 4, `atob`, then `Uint8Array.from(binary, (c) => c.charCodeAt(0))`.
---
Parse inside `try`/`catch` for the `'malformed'` case. Check `alg` before doing any crypto.
---
`const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])`, then `crypto.subtle.verify('HMAC', key, signatureBytes, new TextEncoder().encode(`${header}.${payload}`))`.
```

```challenge javascript
async function verifyJwt(token, secret, now = Date.now()) {
  // { valid: true, payload } or { valid: false, reason }
}
```

```test
const enc = (obj) => btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const sign = async (header, payload, secret) => { const body = `${enc(header)}.${enc(payload)}`; const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body))); return `${body}.${btoa(String.fromCharCode(...sig)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}` }
const now = 1700000000000
const good = await sign({ alg: 'HS256', typ: 'JWT' }, { sub: 'ada', exp: 1700000060 }, 's3cret')
const result = await verifyJwt(good, 's3cret', now)
assert result.valid === true && result.payload.sub === 'ada'
assert (await verifyJwt(good, 'wrong', now)).reason === 'bad signature'
const [h, , s] = good.split('.')
assert (await verifyJwt(`${h}.${enc({ sub: 'admin', exp: 1700000060 })}.${s}`, 's3cret', now)).reason === 'bad signature'
assert (await verifyJwt(`${enc({ alg: 'none' })}.${enc({ sub: 'admin' })}.`, 's3cret', now)).reason === 'unsupported algorithm'
assert (await verifyJwt(good, 's3cret', 1700000060000)).reason === 'expired' && (await verifyJwt(good, 's3cret', 1700000059999)).valid === true
assert (await verifyJwt('not.a.jwt', 's3cret', now)).reason === 'malformed' && (await verifyJwt('abc', 's3cret', now)).reason === 'malformed'
```

```solution
function base64UrlToBytes(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=')
  return Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0))
}

const decodeJson = (part) => JSON.parse(new TextDecoder().decode(base64UrlToBytes(part)))

async function verifyJwt(token, secret, now = Date.now()) {
  const parts = typeof token === 'string' ? token.split('.') : []
  if (parts.length !== 3) return { valid: false, reason: 'malformed' }

  let header
  let payload
  let signature
  try {
    header = decodeJson(parts[0])
    payload = decodeJson(parts[1])
    signature = base64UrlToBytes(parts[2])
  } catch {
    return { valid: false, reason: 'malformed' }
  }

  if (header.alg !== 'HS256') return { valid: false, reason: 'unsupported algorithm' }

  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
  const signedPart = new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  if (!(await crypto.subtle.verify('HMAC', key, signature, signedPart))) return { valid: false, reason: 'bad signature' }

  if (typeof payload.exp === 'number' && now >= payload.exp * 1000) return { valid: false, reason: 'expired' }
  return { valid: true, payload }
}
```
