---
series: web-security
level: 0
title: The Web Security Mindset
lang: javascript
---

# The Web Security Mindset

Security is not a feature you add after the application works. It is a property of the application — present in every design decision, every data validation, every authentication check. A single missed validation or a single leaked secret can compromise all the data your application holds.

Web security is not about memorising a list of vulnerabilities. It is about adopting an adversarial mindset: assume that every user input is malicious, assume that every dependency can be compromised, assume that attackers are patient and creative. By the end of this series you will understand the most common web vulnerabilities, why they exist, and how to eliminate them by design.

## The attacker's perspective

```text
WHAT AN ATTACKER WANTS:
  → Data: user emails, passwords, payment data, personal information
  → Access: admin accounts, internal tools, production systems
  → Compute: your servers for cryptocurrency mining, spam sending, bot attacks
  → Disruption: bring down your service, damage your reputation

HOW ATTACKERS WORK:
  → Automated scanning: tools scan millions of sites per day for known vulnerabilities
    A new site with a known vulnerability is found within minutes of going live.
  → Targeted attacks: for valuable targets, attackers invest significant time
  → Supply chain: compromise a dependency used by many applications
  → Social engineering: trick developers or users into revealing credentials
  → Credential stuffing: use leaked password databases to try on your login page

ATTACKER ASSUMPTIONS (what the attacker controls):
  → Any URL they send to your server
  → Any request body, query parameter, or header
  → Any content they upload or post
  → Any cookie or local storage value (if they can inject code)
  → The timing and volume of requests
  
  Corollary: NEVER trust input from the client.
  Validate, sanitise, and constrain every piece of data that comes from outside your system.
```

**CS lens:** The security mindset is an application of **adversarial thinking** from game theory — modelling the behaviour of an opponent who is trying to find weaknesses. In security, the "game" is asymmetric: the attacker needs to find one vulnerability; the defender must eliminate all of them. This is why defense-in-depth (multiple independent security layers) is the standard approach: even if one layer fails, others remain.

## The OWASP Top 10

The Open Web Application Security Project (OWASP) maintains a list of the most critical web security risks:

```text
OWASP TOP 10 (2021):
  1. Broken Access Control     — users can access data or actions they shouldn't
  2. Cryptographic Failures    — secrets in plaintext, weak encryption
  3. Injection                 — SQL injection, command injection, LDAP injection
  4. Insecure Design           — missing security controls in the architecture
  5. Security Misconfiguration — default credentials, unnecessary features enabled
  6. Vulnerable Components     — outdated libraries with known vulnerabilities
  7. Identity/Auth Failures    — broken authentication, session management
  8. Software Integrity        — untrusted code updates, insecure deserialization
  9. Logging/Monitoring Failures — attackers work undetected
  10. SSRF                     — server-side request forgery
  
  This series covers: #3 (Injection), #7 (Auth), and introduces the mindset for the rest.
```

## Trust boundaries

The core concept in security design is the **trust boundary** — the line between what you control and what you don't.

```text
TRUST BOUNDARIES:

  TRUST NOTHING from the client (zero trust at the boundary):
    → URL parameters, query strings, path segments
    → Request bodies (JSON, form data, file uploads)
    → HTTP headers (User-Agent, Content-Type, Cookie, Authorization)
    → Cookies (even your own — they can be tampered with if not signed)
    → localStorage, sessionStorage

  TRUST YOUR OWN SYSTEM:
    → Data retrieved from YOUR database after validation at insert
      (still encode it when you output it: stored XSS lives in your own database)
    → Environment variables
    → Computed values within your server process
    → Signed/verified tokens (JWT after verification)

  PARTIAL TRUST (verify before use):
    → Third-party API responses (may be compromised or wrong format)
    → Data from other internal services (validate schema)
    → Database data that was inserted with weaker validation (legacy data)

  AT THE TRUST BOUNDARY:
    → Validate input (reject anything that doesn't match the expected format)
    → Sanitise input (make potentially dangerous input safe to use)
    → Parameterise queries (never concatenate user input into SQL or shell commands)
    → Encode output (make dangerous characters safe for the context they appear in)
```

**SE lens:** Trust boundary thinking maps directly to system architecture. Each service in a microservices architecture has a trust boundary with every other service — even internal ones. A compromised service in the same internal network is still a threat. The practical implication: validate inputs at every service boundary, not just at the public API. Authenticate service-to-service calls. This is the "zero trust architecture" model used by modern cloud-native applications.

```check
The signup form checks the email format in the browser. Does the server still need to check it?
- [x] Yes: anyone can send any request straight to the API, skipping the form entirely :: Browser checks are for the user's convenience; server checks are the security.
- [ ] No, the form already did it :: The attacker doesn't use your form.
- [ ] Only if the site uses HTTP instead of HTTPS :: HTTPS protects the connection, not what's sent over it.
```

```check
A checkout form sends the item's `price` in a hidden field, and the server charges that amount. What's the flaw?
- [ ] Hidden fields are visible in the page source :: Being visible isn't the problem; being trusted is.
- [x] The price comes from the client, so an attacker can change it; the server must look prices up itself :: Everything on the client side of the trust boundary is attacker-controlled.
- [ ] It should use a cookie instead :: Cookies are client-controlled too.
```

## The principle of least privilege

Every piece of code, every user, and every service should have access only to what it needs — nothing more.

```javascript
// VIOLATION: API uses a database user with full access
const rootDb = createConnection({
  user: 'root',           // can do anything: DROP TABLE, CREATE USER, etc.
  password: 'password',  // and a password in the source code
  database: 'myapp',
})

// BETTER: API uses a restricted database user
const apiDb = createConnection({
  user: 'myapp_api',     // can only SELECT/INSERT/UPDATE/DELETE on specific tables
  password: process.env.DB_PASSWORD,
  database: 'myapp',
})
// If the API is compromised: attacker cannot DROP tables or access other databases

// Application-level least privilege:
// A regular user endpoint should not use admin database functions
// An admin endpoint should verify the user is an admin (not just authenticated)
// A read-only endpoint should use read-only database credentials
```

**What this shows:**

```text
LEAST PRIVILEGE APPLIED:
  → Database: separate users per service, each with minimum required permissions
  → File system: application runs as non-root user (from DevOps series: USER node)
  → API endpoints: check permissions per endpoint, not just at login
  → Secrets: each environment variable only exists in the service that needs it
  → Cloud permissions: each Lambda/container has an IAM role with minimum required permissions
```

**Common mistakes:**
- Treating security as a final step — "we'll add security later." Security bugs are architectural; they are very hard to add after the fact. Security decisions must be made when the data model and API are designed.
- Security through obscurity — "attackers won't know about this endpoint." Attackers scan everything. Never rely on a URL being secret or an endpoint being hard to find.
- Storing secrets in code — API keys, database passwords, signing secrets committed to Git. Even in a private repository, every developer and CI/CD system now has the secret. Rotate immediately; use environment variables.

**Debug tip:** To audit what your application is sending and receiving from external services: use a proxy (mitmproxy, Charles, or Wireshark). This shows exactly what data crosses trust boundaries. You may discover that an external dependency is receiving more data than you expected (PII leakage), or that a dependency is returning data in an unexpected format that your validation is missing.

## Challenge: trust_boundary_audit

Everything that arrives from a browser is untrusted: not just the values, but their **types** and **shape**. Write `validateLoginRequest(body)` for the parsed JSON body of `POST /api/login`.

- The body must be a plain object (not `null`, not an array, not a string), else `{ ok: false, errors: ['body must be a JSON object'] }`.
- `email`: a string that, trimmed, is at most 254 characters and looks like `a@b.c`; else `'email must be a valid address'`.
- `password`: a string of 8 to 1024 characters; else `'password must be 8 to 1024 characters'`. The upper limit matters: hashing a 10 MB "password" is a cheap way to tie up a server.
- Collect the errors in that order: `{ ok: false, errors }`.
- On success, `{ ok: true, value: { email, password } }` with the email trimmed and lower-cased, and **only** those two fields: an `isAdmin: true` someone added is dropped.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check the shape first: `body !== null && typeof body === 'object' && !Array.isArray(body)`.
---
Check types before anything else: `typeof body.email === 'string'`. An array like `['a@b.co']` would otherwise pass some string checks after conversion.
---
Build `value` from scratch with just the two fields instead of copying `body`.
```

```challenge javascript
function validateLoginRequest(body) {
  // { ok: true, value: { email, password } } or { ok: false, errors }
}
```

```test
const ok = validateLoginRequest({ email: '  Ada@Example.COM ', password: 'correct horse', isAdmin: true })
assert ok.ok === true && ok.value.email === 'ada@example.com' && ok.value.password === 'correct horse' && Object.keys(ok.value).join() === 'email,password'
assert validateLoginRequest(null).errors.join() === 'body must be a JSON object' && validateLoginRequest([1]).errors.join() === 'body must be a JSON object' && validateLoginRequest('x').ok === false
const typed = validateLoginRequest({ email: ['ada@example.com'], password: { length: 10 } })
assert typed.ok === false && typed.errors.join(' | ') === 'email must be a valid address | password must be 8 to 1024 characters'
assert validateLoginRequest({ email: 'ada@example.com', password: 'x'.repeat(1025) }).ok === false && validateLoginRequest({ email: 'ada@example.com', password: 'x'.repeat(1024) }).ok === true
assert validateLoginRequest({ email: 'a'.repeat(250) + '@b.co', password: 'longenough' }).ok === false && validateLoginRequest({ email: 'ada@example', password: 'longenough' }).ok === false
assert validateLoginRequest({ password: 'longenough' }).errors.join() === 'email must be a valid address'
```

```solution
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateLoginRequest(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errors: ['body must be a JSON object'] }
  }

  const errors = []
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : null
  if (email === null || email.length > 254 || !EMAIL_PATTERN.test(email)) errors.push('email must be a valid address')

  const password = body.password
  if (typeof password !== 'string' || password.length < 8 || password.length > 1024) {
    errors.push('password must be 8 to 1024 characters')
  }

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, value: { email, password } }
}
```

## Challenge: least_privilege

Give each role only the permissions it needs, and deny everything else by default. Write a table `ROLE_PERMISSIONS` and `can(user, action, resource)`:

- `viewer`: `post:read`
- `author`: `post:read`, `post:create`, `post:update:own`, `post:delete:own`
- `editor`: `post:read`, `post:create`, `post:update:any`, `post:delete:any`
- `admin`: `*` (everything)

`can` is true when the role has the action itself, `<action>:any`, or `*`, or has `<action>:own` and `resource.authorId === user.id` (compared with `===`). Everything else is false: no user, no role, an unknown role (including `'toString'`), an `:own` permission with no resource.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Deny first: `if (!user || !Object.hasOwn(ROLE_PERMISSIONS, user.role)) return false`.
---
`const granted = ROLE_PERMISSIONS[user.role]`; then check `'*'`, `action` and `` `${action}:any` `` with `includes`.
---
Last, the ownership rule: `granted.includes(`${action}:own`) && resource !== undefined && resource.authorId === user.id`.
```

```challenge javascript
const ROLE_PERMISSIONS = {
  // viewer, author, editor, admin
}

function can(user, action, resource) {
  // deny by default
}
```

```test
const ada = { id: 1, role: 'author' }
const post = { id: 10, authorId: 1 }
const other = { id: 11, authorId: 2 }
assert can(ada, 'post:read') && can(ada, 'post:update', post) && !can(ada, 'post:update', other) && !can(ada, 'post:update')
assert can({ id: 3, role: 'editor' }, 'post:delete', other) && !can({ id: 3, role: 'editor' }, 'user:ban') && can({ id: 4, role: 'admin' }, 'user:ban')
assert !can({ id: 5, role: 'viewer' }, 'post:create') && !can(null, 'post:read') && !can({ id: 6 }, 'post:read') && !can({ id: 7, role: 'superuser' }, 'post:read')
assert !can({ id: 8, role: 'toString' }, 'post:read') && !can({ id: 9, role: 'author' }, 'post:update', { authorId: '9' }) && can({ id: 9, role: 'author' }, 'post:delete', { authorId: 9 })
```

```solution
const ROLE_PERMISSIONS = {
  viewer: ['post:read'],
  author: ['post:read', 'post:create', 'post:update:own', 'post:delete:own'],
  editor: ['post:read', 'post:create', 'post:update:any', 'post:delete:any'],
  admin: ['*'],
}

function can(user, action, resource) {
  if (!user || !Object.hasOwn(ROLE_PERMISSIONS, user.role)) return false
  const granted = ROLE_PERMISSIONS[user.role]
  if (granted.includes('*') || granted.includes(action) || granted.includes(`${action}:any`)) return true
  return granted.includes(`${action}:own`) && resource !== undefined && resource.authorId === user.id
}
```

## Challenge: safe_merge

A JavaScript-specific attack: **prototype pollution**. A "deep merge" of user-supplied JSON that copies the key `__proto__` writes into `Object.prototype`, and suddenly **every** object in the app has `isAdmin: true`.

Write `safeMerge(target, source)`:

- Returns a **new** object: `target`'s properties, with `source`'s merged in. Plain objects on both sides merge recursively; anything else (arrays, strings, numbers) from `source` replaces the old value. Neither argument is changed.
- Skip the keys `__proto__`, `constructor` and `prototype` at **every** depth, including inside objects that are copied over whole.

The tests parse attack JSON (`JSON.parse` creates `__proto__` as an ordinary key, which is exactly how this reaches servers) and then check that a brand-new `{}` is still clean.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop over `Object.keys(source)` and `continue` for the three dangerous keys.
---
For a plain-object value, always recurse: `safeMerge(isPlainObject(result[key]) ? result[key] : {}, value)`. Assigning the object directly would carry a nested `__proto__` key along.
---
`isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)`.
```

```challenge javascript
function safeMerge(target, source) {
  // deep merge that never touches __proto__, constructor or prototype
}
```

```test
const defaults = { theme: 'light', layout: { sidebar: true, width: 200 }, tags: ['a'] }
const merged = safeMerge(defaults, JSON.parse('{"layout":{"width":300},"tags":["b"],"name":"Ada"}'))
assert merged.layout.sidebar === true && merged.layout.width === 300 && merged.tags.join() === 'b' && merged.name === 'Ada' && defaults.layout.width === 200
const result = safeMerge({}, JSON.parse('{"__proto__":{"isAdmin":true},"layout":{"__proto__":{"polluted":true}},"constructor":{"prototype":{"hacked":true}}}'))
assert ({}).isAdmin === undefined && ({}).polluted === undefined && ({}).hacked === undefined
assert result.isAdmin === undefined && Object.getPrototypeOf(result) === Object.prototype && !Object.hasOwn(result, 'constructor')
const nested = safeMerge({}, JSON.parse('{"a":{"b":{"__proto__":{"deep":true}}}}'))
assert !Object.hasOwn(nested.a.b, '__proto__') && ({}).deep === undefined && nested.a.b.deep === undefined
assert safeMerge({ a: { x: 1 } }, { a: 5 }).a === 5 && safeMerge({ a: 5 }, { a: { x: 1 } }).a.x === 1
```

```solution
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

function safeMerge(target, source) {
  const result = {}
  for (const key of Object.keys(target)) {
    if (!BLOCKED_KEYS.has(key)) result[key] = target[key]
  }
  for (const key of Object.keys(source)) {
    if (BLOCKED_KEYS.has(key)) continue
    const value = source[key]
    result[key] = isPlainObject(value) ? safeMerge(isPlainObject(result[key]) ? result[key] : {}, value) : value
  }
  return result
}
```
