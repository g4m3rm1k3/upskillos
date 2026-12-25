---
series: web-security
level: 3
title: Web Security — Putting It Together
lang: javascript
---

# Web Security — Putting It Together

You have covered the security mindset and trust boundaries, injection attacks (SQL injection, XSS, command injection), and authentication/session security. This capstone lesson integrates all three into a realistic scenario: building a secure user management API.

## The scenario

A user management API has the following endpoints:

```text
POST /api/register         { email, password, name }
POST /api/login            { email, password }
GET  /api/users            (authenticated: own data, or admin: all users)
GET  /api/users/:id        (authenticated: own data, or admin: any user)
PUT  /api/users/:id/name   (authenticated: own data only)
```

We will trace every piece of data from the client through each layer and identify what must be done at each boundary.
```

## The full security trace

```text
REQUEST: POST /api/register { email: "  Alice@EXAMPLE.COM  ", password: "p@ss" }

LAYER 1 — TRUST BOUNDARY (incoming request):
  Trust level: zero-trust
  The client controls: email, password, name
  Everything else in the request (headers, IP, cookies) is also untrusted

  → VALIDATE:
    email:    must be a string, trim whitespace, normalise to lowercase, validate format
    password: must be a string, minimum length 8, maximum 72 (bcrypt truncates at 72)
    name:     must be a string, trim, max 100 chars
  → REJECT immediately if validation fails (HTTP 400 with clear message)
  → Normalise: email.trim().toLowerCase()

LAYER 2 — BUSINESS LOGIC:
  → Check if email already exists (SELECT with parameterised query)
  → Hash the password with bcrypt (SALT_ROUNDS=12)
  → Generate email verification token (crypto.randomBytes(32))
  → INSERT user (parameterised query — never concatenate)

LAYER 3 — RESPONSE (outbound trust boundary):
  → Return: { id, email, name } — NOT the password hash
  → Never return the password_hash, even as '***' — just omit the field
  → Set status 201 Created
```

```javascript
// SECURE REGISTRATION HANDLER
async function handleRegister(req, res) {
  // LAYER 1: Validate and normalise at the trust boundary
  const { email: rawEmail, password, name: rawName } = req.body

  if (typeof rawEmail !== 'string' || typeof password !== 'string' || typeof rawName !== 'string') {
    return res.status(400).json({ error: 'email, password, and name are required' })
  }

  const email = rawEmail.trim().toLowerCase()
  const name  = rawName.trim().slice(0, 100)

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' })
  }
  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: 'Password must be 8–72 characters' })
  }
  if (!name) {
    return res.status(400).json({ error: 'Name is required' })
  }

  // LAYER 2: Business logic (parameterised queries throughout)
  const existing = await db.query('SELECT id FROM users WHERE email = ?', [email])
  if (existing) {
    // Return 409 Conflict — but don't reveal that the email IS registered
    // (prevents email enumeration if that's a concern)
    return res.status(409).json({ error: 'Registration failed' })
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
  const result = await db.query(
    'INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)',
    [email, name, passwordHash]
  )

  // LAYER 3: Response — return only what the client needs
  res.status(201).json({ id: result.insertId, email, name })
}
```

```check
A request arrives with no session cookie at all. A second request has a valid session, but asks for another user's invoices. Which status codes fit?
- [x] 401 for the first (we don't know who you are), 403 for the second (we know, and the answer is no) :: 401 means "authenticate"; 403 means "authenticated, but not allowed".
- [ ] 403 for both :: The first request never said who it was, so there is nothing to forbid yet.
- [ ] 400 for both, since both are bad requests :: 400 is for malformed input; these are well-formed requests with an identity problem.
```

## Layered access control

```javascript
// AUTHENTICATION MIDDLEWARE: verifies the session, attaches user to request
async function requireAuth(req, res, next) {
  const sessionId = req.cookies.session
  if (!sessionId) return res.status(401).json({ error: 'Unauthorized' })

  const session = await db.query(
    'SELECT * FROM sessions WHERE id = ? AND expires_at > NOW()',
    [sessionId]
  )
  if (!session) {
    res.clearCookie('session')
    return res.status(401).json({ error: 'Session expired' })
  }

  req.user = { id: session.user_id, role: session.role }
  next()
}

// AUTHORISATION MIDDLEWARE: checks what the authenticated user can do
function requireOwnerOrAdmin(paramName) {
  return (req, res, next) => {
    const raw = req.params[paramName]
    // parseInt('5abc') is 5: accept only all-digit ids
    if (!/^\d+$/.test(raw)) return res.status(400).json({ error: 'Invalid id' })
    const targetId = Number(raw)
    if (req.user.id === targetId || req.user.role === 'admin') {
      next()
    } else {
      // 403 Forbidden (not 404 — the resource exists, access is just denied)
      res.status(403).json({ error: 'Forbidden' })
    }
  }
}
```

**What this shows:**

```text
AUTHENTICATION vs AUTHORISATION:
  Authentication: "Who are you?" — verifying identity (the session/JWT check)
  Authorisation:  "What can you do?" — checking permissions (the role check)
  
  These are always separate steps. A user can be authenticated (logged in)
  but not authorised (not allowed to access a specific resource).
  
  Common mistake: checking auth once at login and never checking permissions per endpoint.
  Result: a normal user can access /api/admin/users just by changing the URL.

  Correct pattern (middleware chain):
    requireAuth        → verifies session, rejects if expired/missing
    requireOwnerOrAdmin → checks permission for THIS resource
    handler            → only reached if both checks pass
```

```javascript
// ROUTES: authentication + authorisation layered together
app.get('/api/users/:id',
  requireAuth,                        // must be logged in
  requireOwnerOrAdmin('id'),          // must be this user or admin
  async (req, res) => {
    const user = await db.query(
      'SELECT id, email, name, created_at FROM users WHERE id = ?',  // no password_hash
      [parseInt(req.params.id, 10)]
    )
    if (!user) return res.status(404).json({ error: 'Not found' })
    res.json(user)
  }
)

app.put('/api/users/:id/name',
  requireAuth,
  requireOwnerOrAdmin('id'),
  loginLimiter,                       // rate limit writes too
  async (req, res) => {
    const name = typeof req.body.name === 'string'
      ? req.body.name.trim().slice(0, 100)
      : null
    if (!name) return res.status(400).json({ error: 'Name is required' })

    await db.query(
      'UPDATE users SET name = ? WHERE id = ?',   // parameterised
      [name, parseInt(req.params.id, 10)]
    )
    res.json({ id: parseInt(req.params.id, 10), name })
  }
)
```

```check
`GET /api/users/42/invoices` returns invoices for whatever id is in the URL, as long as someone is logged in. What's the vulnerability?
- [ ] SQL injection :: The id may be safely parameterised and still be the wrong user's.
- [x] Broken access control (IDOR): the server must check the logged-in user may see user 42's data :: Authentication says who you are; authorisation says what you may touch.
- [ ] Missing HTTPS :: Encryption doesn't decide who can read what.
```

## Security headers

```javascript
// Response headers that reduce attack surface
app.use((req, res, next) => {
  // Prevent browsers from inferring MIME types (MIME-sniffing attack)
  res.setHeader('X-Content-Type-Options', 'nosniff')

  // Block clickjacking (loading your page in an iframe to trick clicks)
  res.setHeader('X-Frame-Options', 'DENY')

  // Content Security Policy: allow scripts only from same origin
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self'"
  )

  // Force HTTPS (HSTS): for 1 year, including subdomains
  res.setHeader('Strict-Transport-Security',
    'max-age=31536000; includeSubDomains'
  )

  // Don't send the Referrer header to external sites
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')

  next()
})
```

**What this shows:**

```text
COMPLETE SECURITY CHECKLIST FOR THIS API:

  INPUT VALIDATION (trust boundary):
    ✓ Validate type, format, and length of every input field
    ✓ Normalise email to lowercase + trimmed
    ✓ Reject requests that fail validation with HTTP 400

  INJECTION PREVENTION:
    ✓ All SQL queries are parameterised (no string concatenation)
    ✓ All output is encoded when inserted into HTML responses

  AUTHENTICATION:
    ✓ Passwords hashed with bcrypt (SALT_ROUNDS=12)
    ✓ Session IDs are cryptographically random (crypto.randomBytes)
    ✓ Sessions stored in DB with expiry; invalidated on logout
    ✓ Session cookie: HttpOnly; Secure; SameSite=Strict

  AUTHORISATION:
    ✓ Every endpoint checks authentication first
    ✓ Every endpoint that accesses a specific user checks ownership/role
    ✓ 401 for unauthenticated, 403 for unauthorised, 404 for not found

  RATE LIMITING:
    ✓ Login endpoint: 10 attempts per 15 min per IP
    ✓ Register endpoint: rate limited to prevent account enumeration

  SECURITY HEADERS:
    ✓ X-Content-Type-Options, X-Frame-Options, CSP, HSTS, Referrer-Policy

  SECRETS:
    ✓ No secrets in code — all from environment variables
    ✓ .env in .gitignore — never committed

  LOGGING:
    ✓ Log failed login attempts (for incident detection)
    ✓ Never log passwords or tokens
    ✓ Log auth events with timestamp, IP, and email (for audit)
```

**CS lens:** The layered security model mirrors the **principle of defence in depth**: each layer assumes the previous one may fail. Input validation at the trust boundary catches bad data before it reaches the database. Parameterised queries ensure that even if validation is bypassed, SQL injection cannot execute. Authorisation checks ensure that even if a session is stolen, the attacker can only see the victim's own data (not all users' data). Logging ensures that even if an attack succeeds, you can detect and respond to it. No single layer is sufficient; all layers together provide resilience.

**SE lens:** Security is an operational concern as much as a code concern. The code you write is one layer; the deployment configuration is another. HTTPS termination, security headers, and rate limiting can often be applied at the reverse proxy (nginx, Cloudflare) rather than in application code. Separating these concerns — code handles validation and authorisation; infrastructure handles TLS and DDoS protection — means each layer can be updated independently. A WAF (Web Application Firewall) at the infrastructure layer catches generic attacks; your application code handles application-specific business logic security.

**Common mistakes:**
- Putting all security in a single `isAuthenticated` check — this protects routes from anonymous access but does nothing to prevent a logged-in user from accessing another user's data. Every endpoint that accesses a specific resource must check: "Is this user allowed to access THIS specific resource?"
- Returning error details that reveal system internals — `{ error: "SQL error: column 'password_hash' not found" }` tells an attacker your schema. Return generic error messages to the client; log the full error on the server.
- Trusting the `userId` from the request body — `PUT /api/users/profile { userId: 1, name: "..." }` where the userId comes from the client is a privilege escalation vulnerability. The userId must come from the verified session, not from the request.

**Debug tip:** To audit your API's security posture: (1) Try each endpoint without a session cookie — it should return 401. (2) Log in as User A, then try to access User B's data by changing the ID in the URL — it should return 403. (3) Try submitting `' OR '1'='1` as an email in the register/login form — it should return a validation error (not a database error or unexpected data). (4) Use the OWASP ZAP or Burp Suite scanner against your local development server to catch any remaining injection vectors.

```check
Validation, parameterised queries, output encoding **and** a Content-Security-Policy: why all of them?
- [x] Defence in depth: when one layer has a bug, the next still stops the attack :: An XSS that slips past encoding can still be blocked by CSP.
- [ ] Each one only works for one browser :: They're standard everywhere.
- [ ] Auditors require exactly four :: The reason is resilience, not a checklist.
```

## Challenge: secure_api_utils

Three small functions that guard the user API.

`validateRegistration(body)` returns `{ valid: true, email, name }` or `{ valid: false, error }`, checking in this order:

- the body is a plain object, else `'body must be a JSON object'`;
- `email` is a string that, trimmed and lower-cased, is at most 254 characters and looks like `a@b.c`, else `'email is invalid'`;
- `password` is a string of 8 to 72 **bytes** in UTF-8, else `'password must be 8 to 72 bytes'`. bcrypt ignores everything past 72 bytes, and `'é'` is two bytes: count with `new TextEncoder().encode(password).length`;
- `name` is a string, non-empty after trimming, at most 100 characters, else `'name is required (at most 100 characters)'`.

The result carries only `email` and `name` (trimmed), never the password or extra fields like `role`.

`checkOwnerOrAdmin(sessionUser, targetId)`: `targetId` comes from the URL as a string. It must be all digits (`'5abc'` and `'../1'` are not ids), else false. True for an admin, or when it equals the user's own `id`. No user: false.

`sanitiseUserResponse(row)`: only `{ id, email, name, createdAt }` (from `created_at`), built by listing those fields.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Count bytes, not characters: `new TextEncoder().encode(password).length`.
---
`/^\d+$/.test(targetId)` before `Number(targetId)`. `parseInt('5abc')` is 5, which is exactly the bug.
---
Build the response by naming the four fields. Copying the row and deleting the secrets breaks the day someone adds a new secret column.
```

```challenge javascript
function validateRegistration(body) {
  // { valid: true, email, name } or { valid: false, error }
}

function checkOwnerOrAdmin(sessionUser, targetId) {
  // targetId is a string from the URL
}

function sanitiseUserResponse(row) {
  // only id, email, name, createdAt
}
```

```test
const v1 = validateRegistration({ email: '  Alice@EXAMPLE.COM  ', password: 'securepass1', name: '  Alice ', role: 'admin' })
assert v1.valid === true && v1.email === 'alice@example.com' && v1.name === 'Alice' && !('role' in v1) && !('password' in v1)
assert validateRegistration({ email: 'notanemail', password: 'securepass1', name: 'Dave' }).error === 'email is invalid' && validateRegistration({ email: ['a@b.co'], password: 'securepass1', name: 'Dave' }).error === 'email is invalid'
assert validateRegistration({ email: 'd@example.com', password: 'é'.repeat(37), name: 'Dave' }).error === 'password must be 8 to 72 bytes' && validateRegistration({ email: 'd@example.com', password: 'é'.repeat(36), name: 'Dave' }).valid === true
assert validateRegistration({ email: 'd@example.com', password: 'securepass1', name: '   ' }).error === 'name is required (at most 100 characters)' && validateRegistration(null).error === 'body must be a JSON object' && validateRegistration({ email: 'd@example.com', password: 'short', name: 'D' }).error === 'password must be 8 to 72 bytes'
assert checkOwnerOrAdmin({ id: 5, role: 'user' }, '5') === true && checkOwnerOrAdmin({ id: 5, role: 'user' }, '99') === false && checkOwnerOrAdmin({ id: 1, role: 'admin' }, '99') === true && checkOwnerOrAdmin({ id: 5, role: 'user' }, '5abc') === false && checkOwnerOrAdmin(null, '5') === false && checkOwnerOrAdmin({ id: 1, role: 'admin' }, '../1') === false
const safe = sanitiseUserResponse({ id: 42, email: 'frank@example.com', name: 'Frank', password_hash: '$2b$12$abc', reset_token: 'secret', created_at: '2026-01-01T00:00:00Z', is_admin: true })
assert Object.keys(safe).join() === 'id,email,name,createdAt' && safe.createdAt === '2026-01-01T00:00:00Z' && !/secret|\$2b/.test(JSON.stringify(safe))
```

```solution
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateRegistration(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, error: 'body must be a JSON object' }
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) return { valid: false, error: 'email is invalid' }

  const bytes = typeof body.password === 'string' ? new TextEncoder().encode(body.password).length : 0
  if (bytes < 8 || bytes > 72) return { valid: false, error: 'password must be 8 to 72 bytes' }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (name === '' || name.length > 100) return { valid: false, error: 'name is required (at most 100 characters)' }

  return { valid: true, email, name }
}

function checkOwnerOrAdmin(sessionUser, targetId) {
  if (!sessionUser || typeof targetId !== 'string' || !/^\d+$/.test(targetId)) return false
  return sessionUser.role === 'admin' || sessionUser.id === Number(targetId)
}

function sanitiseUserResponse(row) {
  return { id: row.id, email: row.email, name: row.name, createdAt: row.created_at }
}
```

## Challenge: csp_check

A Content-Security-Policy tells the browser which scripts it may run, so an injected `<script src="https://evil.com/x.js">` is refused even when XSS gets through. Write the browser's decision for scripts: `allowsScript(csp, pageOrigin, source)`, where `source` is a script URL (absolute or relative to the page) or `'inline'`.

- Directives are separated by `;`; each is a name and space-separated sources. Scripts follow `script-src`, or `default-src` if there's no `script-src`, or are unrestricted if there's neither.
- `'inline'` is allowed only with `'unsafe-inline'`.
- `'self'`: the page's exact origin (scheme, host and port). `'none'`: nothing.
- A scheme like `https:`: any URL with that scheme.
- A host like `https://cdn.example.com`: that scheme and host. A host without a scheme (`cdn.example.com`) uses the page's scheme. `*.trusted.io` matches subdomains, but not `trusted.io` itself, and certainly not `trusted.io.evil.com`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Parse into a `Map`: split on `;`, trim, split each on whitespace into a name and its sources.
---
Resolve the script with `new URL(source, pageOrigin)`, then test it against each source with a small `matches(value, url)` function.
---
For hosts: compare `url.protocol` with the scheme (or the page's), then for `*.x` use `url.hostname.endsWith('.x')`, otherwise `url.host === host` (which includes any port).
```

```challenge javascript
function allowsScript(csp, pageOrigin, source) {
  // may the page run this script?
}
```

```test
const csp = "default-src 'self'; script-src 'self' https://cdn.example.com *.trusted.io; object-src 'none'"
const page = 'https://shop.example.com'
assert allowsScript(csp, page, '/app.js') && allowsScript(csp, page, 'https://shop.example.com/x.js') && allowsScript(csp, page, 'https://cdn.example.com/lib.js')
assert !allowsScript(csp, page, 'https://evil.com/x.js') && !allowsScript(csp, page, 'http://cdn.example.com/lib.js') && !allowsScript(csp, page, 'inline')
assert allowsScript(csp, page, 'https://static.trusted.io/a.js') && !allowsScript(csp, page, 'https://trusted.io/a.js') && !allowsScript(csp, page, 'https://trusted.io.evil.com/a.js')
assert allowsScript("default-src 'self'", page, '/a.js') && !allowsScript("default-src 'self'", page, 'https://cdn.example.com/a.js') && allowsScript('img-src *', page, 'https://anything.com/a.js')
assert !allowsScript("script-src 'none'", page, '/a.js') && allowsScript("script-src 'unsafe-inline'", page, 'inline') && allowsScript('script-src https:', page, 'https://x.org/a.js') && !allowsScript('script-src https:', page, 'http://x.org/a.js')
assert !allowsScript("script-src 'self'", page, 'https://shop.example.com:8443/a.js') && allowsScript('script-src cdn.example.com', page, 'https://cdn.example.com/a.js') && !allowsScript('script-src cdn.example.com', page, 'http://cdn.example.com/a.js')
```

```solution
function parseCsp(csp) {
  const directives = new Map()
  for (const part of csp.split(';')) {
    const [name, ...sources] = part.trim().split(/\s+/)
    if (name) directives.set(name.toLowerCase(), sources)
  }
  return directives
}

function matches(value, url, page) {
  if (value === "'self'") return url.origin === page.origin
  if (value.startsWith("'")) return false
  if (/^[a-z][a-z0-9+.-]*:$/i.test(value)) return url.protocol === value.toLowerCase()

  const withScheme = /^([a-z][a-z0-9+.-]*):\/\/(.+)$/i.exec(value)
  const scheme = withScheme ? `${withScheme[1].toLowerCase()}:` : page.protocol
  const host = (withScheme ? withScheme[2] : value).split('/')[0].toLowerCase()
  if (url.protocol !== scheme) return false
  if (host.startsWith('*.')) return url.hostname.endsWith(host.slice(1))
  return url.host === host
}

function allowsScript(csp, pageOrigin, source) {
  const directives = parseCsp(csp)
  const sources = directives.get('script-src') ?? directives.get('default-src')
  if (!sources) return true
  if (source === 'inline') return sources.includes("'unsafe-inline'")
  const page = new URL(pageOrigin)
  const url = new URL(source, page)
  return sources.some((value) => matches(value, url, page))
}
```

## Challenge: csrf_guard

A logged-in user visits `evil.example`, which quietly submits a form to `bank.example/transfer`. The browser attaches the bank's cookie, so the request looks legitimate: cross-site request forgery. Write the server-side guard: `verifyCsrf(request, session, allowedOrigin)`, where `request` is `{ method, headers }` (header names lower-case). It returns `{ ok: true }` or `{ ok: false, reason }`.

- `GET`, `HEAD` and `OPTIONS` change nothing, so they pass. Methods are case-insensitive.
- For everything else, the request's origin is the `origin` header, or failing that the origin of the `referer` URL. If there's neither (or the referer isn't a URL): `'missing origin'`. If it isn't exactly `allowedOrigin`: `'cross-origin request'`.
- Then the `x-csrf-token` header must equal `session.csrfToken`, both non-empty, compared in constant time: else `'bad csrf token'`. A page on another site can't read the token, so it can't send it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Normalise first: `const method = request.method.toUpperCase()`, and return early for the safe methods.
---
For the referer: `try { origin = new URL(referer).origin } catch { origin = null }`. Comparing origins exactly is what stops `https://bank.example.evil.io`.
---
Constant time: check both are non-empty strings of the same length, then OR together the XOR of every character pair.
```

```challenge javascript
function verifyCsrf(request, session, allowedOrigin) {
  // { ok: true } or { ok: false, reason }
}
```

```test
const session = { csrfToken: 'a1b2c3d4e5f6' }
const origin = 'https://bank.example'
const post = (headers) => verifyCsrf({ method: 'POST', headers }, session, origin)
assert verifyCsrf({ method: 'GET', headers: {} }, session, origin).ok === true && verifyCsrf({ method: 'options', headers: {} }, session, origin).ok === true
assert post({ origin, 'x-csrf-token': 'a1b2c3d4e5f6' }).ok === true && post({ referer: 'https://bank.example/transfer?x=1', 'x-csrf-token': 'a1b2c3d4e5f6' }).ok === true
assert post({ origin: 'https://evil.example', 'x-csrf-token': 'a1b2c3d4e5f6' }).reason === 'cross-origin request' && post({ referer: 'https://bank.example.evil.io/', 'x-csrf-token': 'a1b2c3d4e5f6' }).reason === 'cross-origin request'
assert post({ 'x-csrf-token': 'a1b2c3d4e5f6' }).reason === 'missing origin' && post({ origin }).reason === 'bad csrf token' && post({ origin, 'x-csrf-token': 'a1b2c3d4e5f7' }).reason === 'bad csrf token'
assert verifyCsrf({ method: 'delete', headers: { origin } }, session, origin).ok === false && verifyCsrf({ method: 'POST', headers: { origin, 'x-csrf-token': '' } }, { csrfToken: '' }, origin).reason === 'bad csrf token'
assert post({ referer: 'not a url', 'x-csrf-token': 'a1b2c3d4e5f6' }).reason === 'missing origin'
```

```solution
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS']

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0 || a.length !== b.length) return false
  let difference = 0
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return difference === 0
}

function requestOrigin(headers) {
  if (headers.origin) return headers.origin
  if (!headers.referer) return null
  try {
    return new URL(headers.referer).origin
  } catch {
    return null
  }
}

function verifyCsrf(request, session, allowedOrigin) {
  if (SAFE_METHODS.includes(request.method.toUpperCase())) return { ok: true }

  const origin = requestOrigin(request.headers)
  if (!origin) return { ok: false, reason: 'missing origin' }
  if (origin !== allowedOrigin) return { ok: false, reason: 'cross-origin request' }

  if (!timingSafeEqual(request.headers['x-csrf-token'], session.csrfToken)) return { ok: false, reason: 'bad csrf token' }
  return { ok: true }
}
```
