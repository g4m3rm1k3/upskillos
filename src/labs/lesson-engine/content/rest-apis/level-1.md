---
series: rest-apis
level: 1
title: HTTP Status Codes and Error Handling
lang: javascript
---

# HTTP Status Codes and Error Handling

Status codes are the language HTTP uses to describe the outcome of a request. A status code is a three-digit number in the response that tells the client whether the request succeeded, failed, was redirected, or produced some other outcome. The client can react to status codes without reading the body — a 404 means "not found" in any language, for any API.

Good REST API design uses status codes precisely: the right code for the right situation. Returning `200 OK` for an error (with `{ "success": false }` in the body) forces clients to parse the body just to know if the request succeeded — it breaks every HTTP client, cache, and monitoring system that understands status codes. By the end of this lesson you will know which status codes to use in which situations and how to structure error responses consistently.

## The five status code classes

```text
CLASS   RANGE     MEANING
──────────────────────────────────────────────────────────────
1xx     100–199   Informational: the request is being processed (rarely used)
2xx     200–299   Success: the request was received, understood, and accepted
3xx     300–399   Redirection: further action is needed to complete the request
4xx     400–499   Client error: the request was malformed or unauthorised
5xx     500–599   Server error: the server failed to fulfil a valid request

The key rule: 4xx is the CLIENT'S fault. 5xx is the SERVER'S fault.
This distinction matters for error logging, alerting, and retry logic.
  → 4xx: don't retry (the same request will fail again unless the client changes it)
  → 5xx: may retry (the server may recover; use exponential backoff)
```

## The most important status codes

```text
2xx SUCCESS:
  200 OK              — The standard success response. GET, PATCH, PUT responses.
  201 Created         — A new resource was created. POST responses. Include Location header.
  204 No Content      — Success with no response body. DELETE responses.
  
  201 must include a Location header pointing to the new resource:
    Location: /users/42
  
  201 should include the created resource in the body:
    { "id": 42, "email": "alice@example.com", "name": "Alice" }

3xx REDIRECTION:
  301 Moved Permanently  — Resource has a new permanent URL. Update your links.
  302 Found             — Temporary redirect. Use for short-lived URL changes.
  304 Not Modified      — Response is unchanged; client should use its cache.

4xx CLIENT ERRORS:
  400 Bad Request       — Malformed syntax, missing required field, invalid value.
                         "Your request is broken."
  401 Unauthorized      — Authentication required. No token, or token expired.
                         "I don't know who you are."
                         (Despite the name, this is about AUTHENTICATION, not authorisation.)
  403 Forbidden         — Authenticated but not permitted. Wrong role or permissions.
                         "I know who you are, but you can't do this."
  404 Not Found         — Resource doesn't exist at this URL.
  405 Method Not Allowed — Method (GET/POST/etc.) is not supported for this URL.
  409 Conflict          — Request conflicts with current state. Duplicate resource.
                         "This email is already registered."
  422 Unprocessable     — Syntactically valid but semantically invalid. Validation failed.
                         "Your JSON is valid but the data doesn't make sense."
  429 Too Many Requests — Rate limit exceeded. Include Retry-After header.

5xx SERVER ERRORS:
  500 Internal Server Error — Unexpected server-side failure. Generic catch-all.
  502 Bad Gateway           — Upstream server returned an invalid response.
  503 Service Unavailable   — Server is temporarily down or overloaded.
  504 Gateway Timeout       — Upstream server timed out.
```

```text
401 vs 403 — the most commonly confused:

  REQUEST: GET /admin/users
  
  No Authorization header at all:
    → 401 Unauthorized
    → "Send me credentials and I'll decide if you can access this."
    → Response should include: WWW-Authenticate: Bearer realm="API"
  
  Authorization: Bearer <valid-token-for-regular-user>
    → 403 Forbidden
    → "I know you're Alice. Alice isn't allowed to see admin users."
    → No point asking for credentials — credentials are fine, role is wrong.
  
  Authorization: Bearer <admin-token>
    → 200 OK (if the user is an admin)
    
  Using 401 when you mean 403 causes clients to re-authenticate when they
  don't need to — their credentials are fine; their permissions aren't.
```

**CS lens:** Status codes are a **discriminated union** (also called a tagged union or variant type) at the protocol level. The first digit tags the response with its class (success/redirect/client-error/server-error), and the remaining two digits specify the case within that class. Any code that processes HTTP responses can branch on the first digit before inspecting the full code: `if (status >= 400) { handle error }`. This is the same pattern as TypeScript's discriminated unions (`{ type: 'error', message: string } | { type: 'success', data: T }`) — the tag (type/first-digit) narrows the possible values.

```check
A client sends JSON with a missing required field. Which status fits?
- [x] 400 Bad Request (or 422), with details naming the field :: A client error the client can fix; say exactly what to fix.
- [ ] 500 Internal Server Error :: Nothing broke on the server; 5xx tells the client to retry, which won't help.
- [ ] 200 with `{ "success": false }` :: Caches, monitoring and client libraries all read the status code; a 200 hides the failure from them.
```

```check
Why should a 500 response never include the exception's message?
- [ ] It's too long for JSON :: Length isn't the issue.
- [x] Internal messages leak details (SQL, file paths, even secrets) to anyone who can trigger an error; log them server-side with a request id instead :: The client gets a generic message and an id to quote.
- [ ] Browsers refuse to display them :: They display whatever you send.
```

## Consistent error response format

Every error response should return a structured body in a consistent format so that clients can parse errors programmatically.

```text
// CONSISTENT ERROR FORMAT — the same structure for every error in your API
// This lets clients write a single error handler for all cases

// Pattern: { error: { code, message, details? } }
// code: a machine-readable string (not the HTTP status number)
// message: a human-readable explanation
// details: optional array of per-field errors for validation failures

// 400 Bad Request — missing required field
{
  "error": {
    "code": "MISSING_REQUIRED_FIELD",
    "message": "The 'email' field is required.",
    "details": [
      { "field": "email", "issue": "required" }
    ]
  }
}

// 401 Unauthorized — no token
{
  "error": {
    "code": "AUTHENTICATION_REQUIRED",
    "message": "Include a Bearer token in the Authorization header."
  }
}

// 404 Not Found
{
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "No user with id 42 exists."
  }
}

// 422 Validation error — multiple field errors
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "The request data failed validation.",
    "details": [
      { "field": "email",    "issue": "invalid_format", "value": "not-an-email" },
      { "field": "password", "issue": "too_short", "min": 8, "actual": 4 }
    ]
  }
}
```

```javascript
// EXPRESS IMPLEMENTATION: consistent error handler middleware
function createApiError(status, code, message, details = null) {
  const error = { error: { code, message } }
  if (details) error.error.details = details
  const err = new Error(message)
  err.status = status
  err.body = error
  return err
}

// Usage in route handlers:
app.get('/users/:id', async (req, res, next) => {
  // parseInt('42abc') is 42, so test the whole string instead
  if (!/^\d+$/.test(req.params.id)) {
    return next(createApiError(400, 'INVALID_ID', 'User ID must be a positive integer'))
  }
  const id = Number(req.params.id)

  const user = await db.query('SELECT * FROM users WHERE id = ?', [id])
  if (!user) {
    return next(createApiError(404, 'USER_NOT_FOUND', `No user with id ${id} exists.`))
  }

  res.json(user)
})

// Centralized error handler: one place for all error responses
app.use((err, req, res, next) => {
  const status = err.status ?? 500
  const body = err.body ?? {
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.'
      // Never expose internal error details (stack traces, SQL errors) to clients
    }
  }
  // Log the real error internally for debugging
  if (status >= 500) console.error(err)
  res.status(status).json(body)
})
```

**What this shows:**

```text
ERROR RESPONSE RULES:

  NEVER return 200 with an error body:
    ✗ { "status": 200, "success": false, "error": "User not found" }
    ✓ HTTP 404 + { "error": { "code": "USER_NOT_FOUND", "message": "..." } }

  NEVER expose internal details:
    ✗ { "error": "SQL error: column 'pasword_hash' not found in table 'users'" }
    ✓ { "error": { "code": "INTERNAL_SERVER_ERROR", "message": "An unexpected error occurred." } }
    Log the SQL error server-side. Return a generic message to the client.

  ALWAYS be consistent:
    If one endpoint returns { "error": { "code": "..." } },
    every endpoint must return the same format.
    Inconsistent errors force clients to handle multiple formats.

  VALIDATION ERRORS should list all failures at once:
    Don't return the first validation error and make the client fix it and retry.
    Return all validation errors in one response in the details array.
```

**SE lens:** The centralised error handler is an application of the **Don't Repeat Yourself (DRY) principle** to error formatting. Without a central handler, each route would need to call `res.status(404).json({ error: ... })` — and the format would drift as different developers write it slightly differently. The central handler guarantees consistency with one function. This is the same pattern as React's `ErrorBoundary`, Python's `except` at the framework level, and Java's `@ExceptionHandler` in Spring.

**Common mistakes:**
- Returning 500 for everything — use the most specific 4xx code for client errors. A bad request body is 400 or 422, not 500. A 500 for a client error tells the client "retry later" when they should "fix your request."
- Returning 200 for errors — this breaks HTTP clients, monitoring systems (which alert on 5xx rates), load balancers (which may route away from 5xx servers), and any tool that understands HTTP. Use the correct status code.
- Missing error details for validation — returning `{ "error": "invalid input" }` with no field information forces the client to guess which field is wrong. Always include field-level details for 400/422 responses.

**Debug tip:** To see exactly what status code an API returns: `curl -s -o /dev/null -w "%{http_code}" https://api.example.com/users/99`. The `-o /dev/null` discards the body, and `-w "%{http_code}"` prints only the status code. This is useful in scripts. In a browser, DevTools Network tab shows the status code next to each request as a number in a coloured badge (green for 2xx, red for 4xx/5xx).

## Challenge: statusCodeRouter

Your handlers return plain outcome objects; one function turns them into HTTP. Write `resolveRequest(outcome)`, returning `{ status, headers, body }` (`headers` is always an object, `{}` if empty). Error bodies are `{ error: { code, message } }` with a non-empty string `message`.

| `outcome.type` | status | details |
|---|---|---|
| `'found'` | 200 | body `{ data: outcome.data }` |
| `'created'` | 201 | body `{ data }`, header `Location: outcome.location` |
| `'deleted'` | 204 | body `null` |
| `'invalid'` | 400 | code `VALIDATION_FAILED`, plus `details: outcome.fields` in the error |
| `'unauthenticated'` | 401 | code `AUTHENTICATION_REQUIRED`, header `WWW-Authenticate: Bearer` |
| `'forbidden'` | 403 | code `FORBIDDEN` |
| `'not-found'` | 404 | code `<RESOURCE>_NOT_FOUND` from `outcome.resource` (`'order'` → `ORDER_NOT_FOUND`), message `'order 9 was not found'` from `outcome.id` |
| `'conflict'` | 409 | code `CONFLICT`, message `outcome.message` |
| `'rate-limited'` | 429 | code `RATE_LIMITED`, header `Retry-After` (a string) from `outcome.retryAfterSeconds` |
| anything else | 500 | code `INTERNAL_ERROR`, message `'Something went wrong'`; never the text of `outcome.error` |

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A `switch (outcome.type)` with one `case` per row and `default` for the 500.
---
A helper keeps the bodies uniform: `const failure = (code, message, extra = {}) => ({ error: { code, message, ...extra } })`.
---
Header values are strings: `String(outcome.retryAfterSeconds)`.
```

```challenge javascript
function resolveRequest(outcome) {
  // { status, headers, body }
}
```

```test
const found = resolveRequest({ type: 'found', data: { id: 42 } })
assert found.status === 200 && found.body.data.id === 42 && typeof found.headers === 'object'
const created = resolveRequest({ type: 'created', data: { id: 43 }, location: '/users/43' })
assert created.status === 201 && created.headers.Location === '/users/43' && resolveRequest({ type: 'deleted' }).status === 204 && resolveRequest({ type: 'deleted' }).body === null
const invalid = resolveRequest({ type: 'invalid', fields: [{ field: 'email', message: 'is required' }] })
assert invalid.status === 400 && invalid.body.error.code === 'VALIDATION_FAILED' && invalid.body.error.details[0].field === 'email' && invalid.body.error.message.length > 0
const anon = resolveRequest({ type: 'unauthenticated' })
const missing = resolveRequest({ type: 'not-found', resource: 'order', id: 9 })
assert anon.status === 401 && anon.headers['WWW-Authenticate'] === 'Bearer' && resolveRequest({ type: 'forbidden' }).status === 403 && missing.status === 404 && missing.body.error.code === 'ORDER_NOT_FOUND' && missing.body.error.message === 'order 9 was not found'
const limited = resolveRequest({ type: 'rate-limited', retryAfterSeconds: 30 })
assert limited.status === 429 && limited.headers['Retry-After'] === '30' && resolveRequest({ type: 'conflict', message: 'Email already registered' }).body.error.message === 'Email already registered' && resolveRequest({ type: 'conflict', message: 'x' }).status === 409
const crash = resolveRequest({ type: 'error', error: new Error('connect ECONNREFUSED db-password=hunter2') })
assert crash.status === 500 && crash.body.error.code === 'INTERNAL_ERROR' && !/hunter2|ECONNREFUSED/.test(JSON.stringify(crash)) && resolveRequest({ type: 'weird' }).status === 500
```

```solution
const failure = (code, message, extra = {}) => ({ error: { code, message, ...extra } })

function resolveRequest(outcome) {
  switch (outcome.type) {
    case 'found':
      return { status: 200, headers: {}, body: { data: outcome.data } }
    case 'created':
      return { status: 201, headers: { Location: outcome.location }, body: { data: outcome.data } }
    case 'deleted':
      return { status: 204, headers: {}, body: null }
    case 'invalid':
      return { status: 400, headers: {}, body: failure('VALIDATION_FAILED', 'Some fields are invalid', { details: outcome.fields }) }
    case 'unauthenticated':
      return { status: 401, headers: { 'WWW-Authenticate': 'Bearer' }, body: failure('AUTHENTICATION_REQUIRED', 'Sign in to continue') }
    case 'forbidden':
      return { status: 403, headers: {}, body: failure('FORBIDDEN', 'You do not have access to this resource') }
    case 'not-found':
      return {
        status: 404,
        headers: {},
        body: failure(`${outcome.resource.toUpperCase()}_NOT_FOUND`, `${outcome.resource} ${outcome.id} was not found`),
      }
    case 'conflict':
      return { status: 409, headers: {}, body: failure('CONFLICT', outcome.message) }
    case 'rate-limited':
      return { status: 429, headers: { 'Retry-After': String(outcome.retryAfterSeconds) }, body: failure('RATE_LIMITED', 'Too many requests') }
    default:
      return { status: 500, headers: {}, body: failure('INTERNAL_ERROR', 'Something went wrong') }
  }
}
```

## Challenge: conditional_requests

ETags let a client ask "has this changed?" (and get an empty 304 instead of the whole resource), and stop two people overwriting each other's edits. `hashOf(text)` is given. Write two functions; request header names are lower-case.

`conditionalGet(headers, resource)`:
- The ETag is `"<hashOf(JSON.stringify(resource))>"`, quotes included.
- If `if-none-match` is `*`, or is a comma-separated list containing this ETag (ignoring a `W/` prefix: for GET, weak tags match too): `{ status: 304, headers: { ETag }, body: null }`.
- Otherwise `{ status: 200, headers: { ETag, 'Cache-Control': 'no-cache' }, body: resource }`.

`conditionalPut(headers, current, changes)`, for an update that must not overwrite someone else's:
- No `if-match`: `{ status: 428, ... }` (Precondition Required).
- `if-match` isn't exactly the current ETag: 412 (Precondition Failed). The comparison is strong: a `W/` tag never matches.
- Otherwise save `{ ...current, ...changes }` and return `{ status: 200, headers: { ETag: <the new tag> }, body: <the saved resource> }`.

For 428 and 412, `headers` is `{}` and `body` is an error object.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Write `etagOf(resource)` first; both functions use it.
---
For `if-none-match`: `header.split(',').map((tag) => tag.trim().replace(/^W\//, ''))`, then `includes(etag)`.
---
`if-match` compares the whole header string to the ETag with `===`. A weak tag starts with `W/`, so it can't be equal.
```

```challenge javascript
function hashOf(text) {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16)
}

function conditionalGet(headers, resource) {
  // 304 when the client's copy is current, else 200 with an ETag
}

function conditionalPut(headers, current, changes) {
  // 428 without If-Match, 412 when stale, else save and return the new ETag
}
```

```test
const product = { id: 1, name: 'Lamp', price: 30 }
const first = conditionalGet({}, product)
const tag = first.headers.ETag
assert first.status === 200 && /^"[0-9a-f]+"$/.test(tag) && first.body.name === 'Lamp' && first.headers['Cache-Control'] === 'no-cache'
assert conditionalGet({ 'if-none-match': tag }, product).status === 304 && conditionalGet({ 'if-none-match': tag }, product).body === null && conditionalGet({ 'if-none-match': `"zzz", W/${tag}` }, product).status === 304 && conditionalGet({ 'if-none-match': '*' }, product).status === 304
assert conditionalGet({ 'if-none-match': tag }, { ...product, price: 35 }).status === 200 && conditionalGet({ 'if-none-match': '"zzz"' }, product).status === 200
assert conditionalPut({}, product, { price: 35 }).status === 428 && conditionalPut({ 'if-match': '"stale"' }, product, { price: 35 }).status === 412 && conditionalPut({ 'if-match': `W/${tag}` }, product, { price: 35 }).status === 412
const saved = conditionalPut({ 'if-match': tag }, product, { price: 35 })
assert saved.status === 200 && saved.body.price === 35 && saved.body.name === 'Lamp' && saved.headers.ETag !== tag && saved.headers.ETag === conditionalGet({}, saved.body).headers.ETag && product.price === 30
```

```solution
function hashOf(text) {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16)
}

const etagOf = (resource) => `"${hashOf(JSON.stringify(resource))}"`

function conditionalGet(headers, resource) {
  const etag = etagOf(resource)
  const header = headers['if-none-match']
  if (header !== undefined) {
    const tags = header.split(',').map((tag) => tag.trim().replace(/^W\//, ''))
    if (header.trim() === '*' || tags.includes(etag)) return { status: 304, headers: { ETag: etag }, body: null }
  }
  return { status: 200, headers: { ETag: etag, 'Cache-Control': 'no-cache' }, body: resource }
}

function conditionalPut(headers, current, changes) {
  const header = headers['if-match']
  if (header === undefined) return { status: 428, headers: {}, body: { error: { code: 'PRECONDITION_REQUIRED' } } }
  if (header !== etagOf(current)) return { status: 412, headers: {}, body: { error: { code: 'PRECONDITION_FAILED' } } }
  const saved = { ...current, ...changes }
  return { status: 200, headers: { ETag: etagOf(saved) }, body: saved }
}
```

## Challenge: retry_policy

A client library has to decide, after each failed attempt, whether to try again. Retrying the wrong request charges a card twice; never retrying turns every blip into an outage. Write `shouldRetry(request, response, attempt)`:

- `request` is `{ method, headers }`; `response` is `{ status, headers }`, or `null` when the network failed before any response; `attempt` is how many attempts have been made so far (1 after the first).
- Return `{ retry: false }`, or `{ retry: true, delayMs }`.
- At most 4 attempts in total.
- Only **safe to repeat** requests are retried: `GET`, `HEAD`, `PUT`, `DELETE`, `OPTIONS` (any letter case), or any method sent with an `idempotency-key` header.
- Only **retryable failures**: a network failure, or status 408, 429, 500, 502, 503 or 504. (A 400 or 404 will fail the same way every time.)
- The delay: a numeric `retry-after` response header in seconds, times 1000; otherwise exponential back-off, `100 * 2 ** (attempt - 1)`: 100, 200, then 400.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Three guards that return `{ retry: false }` early: too many attempts, not repeatable, not a retryable failure.
---
`const retryable = response === null || RETRYABLE_STATUSES.includes(response.status)`.
---
`const seconds = Number(response?.headers?.['retry-after'])`; use it when `Number.isFinite(seconds)` and the header was there.
```

```challenge javascript
function shouldRetry(request, response, attempt) {
  // { retry: false } or { retry: true, delayMs }
}
```

```test
const get = { method: 'GET', headers: {} }
const unavailable = { status: 503, headers: {} }
assert shouldRetry(get, unavailable, 1).retry === true && shouldRetry(get, unavailable, 1).delayMs === 100 && shouldRetry(get, unavailable, 2).delayMs === 200 && shouldRetry(get, unavailable, 3).delayMs === 400 && shouldRetry(get, unavailable, 4).retry === false
assert shouldRetry({ method: 'POST', headers: {} }, unavailable, 1).retry === false && shouldRetry({ method: 'post', headers: { 'idempotency-key': 'k1' } }, unavailable, 1).retry === true && shouldRetry({ method: 'delete', headers: {} }, null, 1).retry === true
assert shouldRetry(get, { status: 404, headers: {} }, 1).retry === false && shouldRetry(get, { status: 400, headers: {} }, 1).retry === false && shouldRetry(get, { status: 501, headers: {} }, 1).retry === false
assert shouldRetry(get, { status: 429, headers: { 'retry-after': '7' } }, 1).delayMs === 7000 && shouldRetry(get, { status: 408, headers: { 'retry-after': 'soon' } }, 2).delayMs === 200
assert shouldRetry({ method: 'PATCH', headers: {} }, null, 1).retry === false && shouldRetry(get, null, 1).delayMs === 100
assert shouldRetry(get, { status: 502, headers: {} }, 2).delayMs === 200 && shouldRetry({ method: 'OPTIONS', headers: {} }, { status: 504, headers: {} }, 1).retry === true && shouldRetry({ method: 'HEAD', headers: {} }, { status: 500, headers: {} }, 1).retry === true
```

```solution
const REPEATABLE_METHODS = ['GET', 'HEAD', 'PUT', 'DELETE', 'OPTIONS']
const RETRYABLE_STATUSES = [408, 429, 500, 502, 503, 504]
const MAX_ATTEMPTS = 4

function shouldRetry(request, response, attempt) {
  if (attempt >= MAX_ATTEMPTS) return { retry: false }
  const repeatable = REPEATABLE_METHODS.includes(request.method.toUpperCase()) || request.headers['idempotency-key'] !== undefined
  if (!repeatable) return { retry: false }
  const retryable = response === null || RETRYABLE_STATUSES.includes(response.status)
  if (!retryable) return { retry: false }

  const header = response?.headers?.['retry-after']
  const seconds = Number(header)
  if (header !== undefined && Number.isFinite(seconds)) return { retry: true, delayMs: seconds * 1000 }
  return { retry: true, delayMs: 100 * 2 ** (attempt - 1) }
}
```
