---
series: rest-apis
level: 3
title: Authentication, Rate Limiting, and API Design Patterns
lang: javascript
---

# Authentication, Rate Limiting, and API Design Patterns

A REST API that handles authentication, rate limiting, and consistent design patterns is production-ready. Without these, even a well-structured API becomes a security vulnerability, a performance bottleneck, or a maintenance burden.

This lesson covers how Bearer token authentication works in REST APIs, how rate limiting protects the API from abuse, and the design patterns that make APIs maintainable and consistent across many endpoints.

## Bearer token authentication in REST

REST APIs use the `Authorization` header to carry authentication credentials. The most common scheme for APIs is Bearer tokens — either session-based tokens or JWTs.

```text
AUTHENTICATION FLOW:
  
  1. Client authenticates:
     POST /api/auth/login
     Content-Type: application/json
     { "email": "alice@example.com", "password": "securepass" }
     
     Response 200 OK:
     { "token": "eyJhbGciOiJIUzI1NiJ9...", "expiresAt": "2026-07-12T15:00:00Z" }
  
  2. Client includes token on every subsequent request:
     GET /api/users/42
     Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
  
  3. Server validates the token and processes the request.
  
  4. When the token expires, the client gets 401 and must re-authenticate (or use a refresh token).

BEARER TOKEN RULES:
  → Web apps: prefer an HttpOnly cookie, which JavaScript can't read (the browser then
    sends the cookie instead of an Authorization header, so add CSRF protection).
    If page JavaScript must hold the token, keep it in memory, never in localStorage
    (any XSS can read localStorage). Mobile apps: the platform's secure storage.
  → Include the token on EVERY request to authenticated endpoints
  → The token is a secret — treat it like a password
  → Send over HTTPS only — a token over plain HTTP is immediately compromised
```

```javascript
// SERVER: middleware to validate Bearer tokens
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: {
        code: 'AUTHENTICATION_REQUIRED',
        message: 'Include a Bearer token in the Authorization header.'
      }
    })
  }

  const token = authHeader.slice(7)  // 'Bearer '.length === 7

  try {
    // pin the algorithm, so a token can't choose its own (alg: none)
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
    req.user = { id: payload.userId, role: payload.role }
    next()
  } catch (err) {
    // jwt.verify throws for expired, invalid signature, malformed token
    res.status(401).json({
      error: {
        code: 'INVALID_TOKEN',
        message: 'Token is invalid or expired. Please re-authenticate.'
      }
    })
  }
}

// Apply to all protected routes:
app.use('/api/users', requireAuth)
app.use('/api/orders', requireAuth)
```

## Rate limiting

Rate limiting prevents a single client from overwhelming the API with too many requests. Without rate limiting, one runaway script or one malicious client can exhaust server resources and take down the service for everyone.

```text
RATE LIMIT RESPONSE:
  HTTP 429 Too Many Requests
  Headers:
    X-RateLimit-Limit:     100        (max requests per window)
    X-RateLimit-Remaining: 0          (requests left in current window)
    X-RateLimit-Reset:     1720792800 (Unix timestamp when window resets)
    Retry-After:           37         (seconds until the client can retry)
  
  Body: { "error": { "code": "RATE_LIMIT_EXCEEDED", "message": "..." } }
```

```javascript
// SLIDING WINDOW RATE LIMITER: counts requests per IP in a time window
// Uses Redis for shared state across multiple server instances

class SlidingWindowRateLimiter {
  constructor(redis, { limit, windowMs }) {
    this._redis = redis
    this._limit = limit
    this._windowMs = windowMs
  }

  async check(identifier) {
    const now = Date.now()
    const windowStart = now - this._windowMs
    const key = `rate:${identifier}`

    // Redis sorted set: each request is a member with its timestamp as score
    // ZREMRANGEBYSCORE: remove requests older than the window
    await this._redis.zremrangebyscore(key, 0, windowStart)

    // ZCARD: count requests in the current window
    // (check-then-add isn't atomic across servers; production code runs these steps
    //  in one MULTI transaction or Lua script)
    const count = await this._redis.zcard(key)

    if (count >= this._limit) {
      // Find when the oldest request in the window will expire
      const oldest = await this._redis.zrange(key, 0, 0, 'WITHSCORES')
      const resetAt = parseInt(oldest[1]) + this._windowMs
      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfter: Math.ceil((resetAt - now) / 1000)
      }
    }

    // Add this request to the window
    // a unique member: two requests in the same millisecond must count twice
    await this._redis.zadd(key, now, `${now}-${crypto.randomUUID()}`)
    await this._redis.pexpire(key, this._windowMs)   // auto-expire the key

    return {
      allowed: true,
      remaining: this._limit - count - 1,
      resetAt: now + this._windowMs,
      retryAfter: null
    }
  }
}

// MIDDLEWARE using the rate limiter
function createRateLimitMiddleware(limiter) {
  return async (req, res, next) => {
    const identifier = req.ip   // or req.user?.id for per-user limits
    const result = await limiter.check(identifier)

    // Always set rate limit headers (even on allowed requests)
    res.setHeader('X-RateLimit-Limit', limiter._limit)
    res.setHeader('X-RateLimit-Remaining', result.remaining)
    res.setHeader('X-RateLimit-Reset', Math.floor(result.resetAt / 1000))

    if (!result.allowed) {
      res.setHeader('Retry-After', result.retryAfter)
      return res.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Too many requests. Retry after ${result.retryAfter} seconds.`
        }
      })
    }

    next()
  }
}
```

**What this shows:**

```text
RATE LIMIT DESIGN:
  WHAT TO RATE LIMIT:
    → Public endpoints: by IP address
    → Authenticated endpoints: by user ID (per-user limit, not per-IP)
    → Login/registration: by IP (stricter — prevents brute force)
    
  TYPICAL LIMITS:
    Public APIs:        100–1000 requests per 15 minutes per IP
    Authenticated APIs: 1000–10000 requests per hour per user
    Login endpoint:     10 attempts per 15 minutes per IP
    
  TIERED LIMITS: different limits for different API key tiers
    Free tier:      100 req/hour
    Pro tier:       10,000 req/hour
    Enterprise:     unlimited (with SLA)
```

**CS lens:** The sliding window rate limiter is an implementation of the **sorted set** data structure. Redis sorted sets store elements with associated scores. By using timestamps as scores, `ZREMRANGEBYSCORE` efficiently removes expired elements (those with score < window start) and `ZCARD` counts remaining elements — both O(log N). This is more accurate than a fixed window (which can allow 2× the limit at window boundaries) and more space-efficient than storing individual timestamps in a list.

```check
A client times out on `POST /payments` and retries. How does an idempotency key prevent a double charge?
- [x] The server stores the first response under the key; a retry with the same key gets that stored response instead of running the payment again :: The client generates the key once per intended payment.
- [ ] The key makes POST requests faster, so they don't time out :: It doesn't change speed.
- [ ] The server rejects all retries :: A retry must still get the answer, or the client never learns the payment succeeded.
```

```check
A token bucket has capacity 10 and refills 1 token per second. What does it allow?
- [ ] Exactly 1 request every second, never more :: That's a fixed-rate queue.
- [x] Bursts of up to 10 requests at once, then an average of 1 per second :: Capacity sets the burst size, refill sets the long-run rate.
- [ ] 10 requests per second :: Only for the first second, until the bucket is empty.
```

## API design patterns

Professional REST APIs use consistent patterns across all endpoints to reduce cognitive load for developers using the API.

```text
// PATTERN 1: CONSISTENT RESPONSE ENVELOPE
// All responses use the same wrapper structure
// Success responses:
{
  "data": { ... },           // or [] for collections
  "meta": { ... }            // optional: pagination, request info, etc.
}
// Error responses:
{
  "error": { "code": "...", "message": "..." }
}

// NEVER mix: some endpoints returning bare objects, others with envelope
// If you choose an envelope, use it everywhere or nowhere
```

```javascript
// PATTERN 2: IDEMPOTENCY KEYS for non-idempotent operations
// Clients include a unique key with POST/PATCH requests
// Server detects duplicate requests and returns the cached result

// POST /api/payments
// Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
// { "amount": 100, "to": "alice@example.com" }

// Server stores: key → { result, expiresAt }
// If the same key is received again within the expiry window:
//   → Return the cached result (don't process again)
//   → Same status and body as the first time: a replayed 201 is still a 201

async function processWithIdempotency(idempotencyKey, handler) {
  const cached = await cache.get(`idempotency:${idempotencyKey}`)
  if (cached) return { ...cached, replayed: true }

  const result = { status: 201, body: await handler() }
  await cache.set(`idempotency:${idempotencyKey}`, result, 'EX', 86400)  // 24h TTL
  return { ...result, replayed: false }
}
// Two requests arriving together can both miss the cache. Real systems claim the key
// first (Redis SET NX) or share the in-flight work, as the idempotency challenge does.
```

**What this shows:**

```text
// PATTERN 3: HATEOAS — Hypermedia as the Engine of Application State
// (Optional but powerful: responses include links to related actions)
// Common in mature APIs (GitHub API, Stripe API, Shopify API)

{
  "data": {
    "id": "42",
    "status": "pending",
    "total": 150.00
  },
  "links": {
    "self":    "/orders/42",
    "items":   "/orders/42/items",
    "confirm": "/orders/42/confirm",   // action — only included if allowed
    "cancel":  "/orders/42/cancel"    // action — only included if allowed
  }
}

// HATEOAS benefit: clients discover what they can do next from the response.
// A client that sees "confirm" in the links knows it can confirm this order.
// A client that doesn't see "confirm" knows it cannot (e.g., already confirmed).
// Clients don't need to hard-code business rules ("can I confirm a pending order?").
```

**SE lens:** Idempotency keys are a **reliability pattern** for distributed systems. In a distributed environment, any request may time out — the client can't tell if the server processed it or not. Without idempotency keys, the safe response is "don't retry POST requests" (and risk losing the operation) or "retry and accept duplicates." Idempotency keys allow safe retry: the server deduplicates, the client retries freely. Stripe uses idempotency keys for all payment operations; AWS uses them for resource creation. The pattern is especially critical for financial operations where duplicate charges are a serious problem.

**Common mistakes:**
- Rate limiting by IP only for authenticated APIs — a malicious user can rotate IPs to bypass IP-based rate limiting. Authenticated endpoints should rate-limit by user ID. IP-based limits are a defence against unauthenticated abuse only.
- Short idempotency key TTL — if the TTL is too short (1 minute), a client that retries after a slow server won't get the cached result and will create a duplicate. Use 24 hours as the minimum TTL for idempotency keys.
- No rate limit headers on successful responses — clients that don't know their remaining quota can't implement adaptive throttling. Always send `X-RateLimit-Remaining` even when the request succeeds.

**Debug tip:** To test rate limiting: write a loop that sends N+1 requests (where N is your limit) and verify the (N+1)th returns 429 with the correct headers. `for i in $(seq 1 11); do curl -s -o /dev/null -w "%{http_code}\n" https://api.example.com/users; done` — the 11th request (with a limit of 10) should print `429`. Test that the `Retry-After` header is correct by waiting that many seconds and verifying the next request succeeds.

## Challenge: apiMiddlewarePipeline

Express, Koa and most API frameworks are a **pipeline** of middleware. Each one can act before and after the rest, or stop the request. Write:

`compose(middlewares)` returns `run(ctx)`, a function returning a promise. Each middleware is `(ctx, next)`, where `next()` runs the rest of the chain and returns a promise. So `a` before, `b` before, the handler, `b` after, `a` after: the "onion". A middleware that doesn't call `next` stops the chain. Calling `next()` twice in one middleware rejects with `Error('next() called multiple times')`. A middleware that throws (even synchronously) rejects the promise, so an outer middleware can catch it.

Then two middlewares for an API whose `ctx` is `{ request: { path, headers }, state: {}, status, body }`:

- `errorHandler`: runs the rest; if it throws, sets `ctx.status` to the error's `status` (default 500) and `ctx.body` to `{ error: { code, message } }`. For a 500 the code is `INTERNAL_ERROR` and the message `'Something went wrong'`; otherwise the error's `code` and `message`.
- `requireBearer`: with `authorization: 'Bearer <token>'`, sets `ctx.state.token` and continues; otherwise sets status 401 and body `{ error: { code: 'AUTHENTICATION_REQUIRED', message: 'Bearer token required' } }`, and stops.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Inside `run`, keep `let index = -1` and a `dispatch(i)` function: if `i <= index`, `next` was called twice; set `index = i`, then call `middlewares[i](ctx, () => dispatch(i + 1))`.
---
Wrap the call: `try { return Promise.resolve(fn(ctx, next)) } catch (error) { return Promise.reject(error) }`. Past the end of the list, return `Promise.resolve()`.
---
`errorHandler` is `try { await next() } catch (error) { ... }`. Use `/^Bearer (\S+)$/` for the header.
```

```challenge javascript
function compose(middlewares) {
  // return run(ctx)
}

async function errorHandler(ctx, next) {
}

async function requireBearer(ctx, next) {
}
```

```test
const log = []
const run = compose([async (ctx, next) => { log.push('a1'); await next(); log.push('a2') }, async (ctx, next) => { log.push('b1'); await next(); log.push('b2') }, (ctx) => { log.push('h'); ctx.body = 'ok' }])
const ctx = {}
await run(ctx)
assert log.join() === 'a1,b1,h,b2,a2' && ctx.body === 'ok'
const twice = compose([async (ctx, next) => { await next(); await next() }])
const stopped = []
await compose([(ctx, next) => { stopped.push('gate') }, () => stopped.push('handler')])({})
assert (await twice({}).then(() => 'no error', (e) => e.message)) === 'next() called multiple times' && stopped.join() === 'gate'
const api = compose([errorHandler, requireBearer, (ctx) => { if (ctx.request.path === '/boom') throw new Error('db password=hunter2'); if (ctx.request.path === '/missing') { const e = new Error('Order 9 not found'); e.status = 404; e.code = 'ORDER_NOT_FOUND'; throw e } ctx.status = 200; ctx.body = { token: ctx.state.token } }])
const call = async (path, headers = {}) => { const c = { request: { path, headers }, state: {} }; await api(c); return c }
const syncRun = compose([() => { throw new Error('sync') }])
let pending
try { pending = syncRun({}) } catch { pending = 'threw' }
assert pending instanceof Promise && (await pending.then(() => '', (e) => e.message)) === 'sync'
const okCall = await call('/x', { authorization: 'Bearer abc' })
const anon = await call('/x')
assert okCall.status === 200 && okCall.body.token === 'abc' && anon.status === 401 && anon.body.error.code === 'AUTHENTICATION_REQUIRED' && (await call('/x', { authorization: 'Basic abc' })).status === 401
const boom = await call('/boom', { authorization: 'Bearer abc' })
const missing = await call('/missing', { authorization: 'Bearer abc' })
assert boom.status === 500 && boom.body.error.code === 'INTERNAL_ERROR' && !/hunter2/.test(JSON.stringify(boom.body)) && missing.status === 404 && missing.body.error.code === 'ORDER_NOT_FOUND' && missing.body.error.message === 'Order 9 not found'
```

```solution
function compose(middlewares) {
  return function run(ctx) {
    let index = -1
    function dispatch(i) {
      if (i <= index) return Promise.reject(new Error('next() called multiple times'))
      index = i
      const middleware = middlewares[i]
      if (!middleware) return Promise.resolve()
      try {
        return Promise.resolve(middleware(ctx, () => dispatch(i + 1)))
      } catch (error) {
        return Promise.reject(error)
      }
    }
    return dispatch(0)
  }
}

async function errorHandler(ctx, next) {
  try {
    await next()
  } catch (error) {
    const status = error.status ?? 500
    ctx.status = status
    ctx.body = status === 500
      ? { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } }
      : { error: { code: error.code, message: error.message } }
  }
}

async function requireBearer(ctx, next) {
  const match = /^Bearer (\S+)$/.exec(ctx.request.headers.authorization ?? '')
  if (!match) {
    ctx.status = 401
    ctx.body = { error: { code: 'AUTHENTICATION_REQUIRED', message: 'Bearer token required' } }
    return
  }
  ctx.state.token = match[1]
  await next()
}
```

## Challenge: token_bucket

Write a token-bucket rate limiter: `createRateLimiter({ capacity, refillPerSecond, now })`, returning `take(key)`.

- Each key has its own bucket, starting full (`capacity` tokens). Tokens refill continuously at `refillPerSecond`, never above `capacity`.
- `take(key)` spends one token if there's at least one: `{ allowed: true, remaining, retryAfterSeconds: 0, headers }`. Otherwise `{ allowed: false, remaining: 0, retryAfterSeconds, headers }`, where `retryAfterSeconds` is the whole number of seconds (rounded up) until a full token is back.
- `remaining` is the whole tokens left (rounded down).
- `headers` always has `RateLimit-Limit` and `RateLimit-Remaining` (strings); a refusal adds `Retry-After`.

`now` returns milliseconds (default `Date.now`); the tests use a fake clock.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Store `{ tokens, updatedAt }` per key in a `Map`. On each `take`, first add `(time - updatedAt) / 1000 * refillPerSecond` tokens, capped with `Math.min(capacity, ...)`, and set `updatedAt = time`.
---
Keep `tokens` as a fraction; only round when you report: `Math.floor(tokens)` for remaining, `Math.ceil((1 - tokens) / refillPerSecond)` for the wait.
---
Build the headers object last so it reflects the final count.
```

```challenge javascript
function createRateLimiter({ capacity, refillPerSecond, now = () => Date.now() }) {
  // return take(key)
}
```

```test
let clock = 0
const take = createRateLimiter({ capacity: 3, refillPerSecond: 1, now: () => clock })
const results = [take('ada'), take('ada'), take('ada'), take('ada')]
assert results.map((r) => r.allowed).join() === 'true,true,true,false' && results.map((r) => r.remaining).join() === '2,1,0,0'
assert results[3].retryAfterSeconds === 1 && results[3].headers['Retry-After'] === '1' && results[0].headers['RateLimit-Limit'] === '3' && results[1].headers['RateLimit-Remaining'] === '1' && !('Retry-After' in results[0].headers)
clock = 500
const half = take('ada')
assert half.allowed === false && half.retryAfterSeconds === 1 && take('bo').allowed === true
clock = 1000
const back = take('ada')
clock = 60000
const full = take('ada')
assert back.allowed === true && back.remaining === 0 && full.remaining === 2
const slow = createRateLimiter({ capacity: 1, refillPerSecond: 0.5, now: () => clock })
slow('x')
assert slow('x').retryAfterSeconds === 2
```

```solution
function createRateLimiter({ capacity, refillPerSecond, now = () => Date.now() }) {
  const buckets = new Map()

  return function take(key) {
    const time = now()
    const bucket = buckets.get(key) ?? { tokens: capacity, updatedAt: time }
    bucket.tokens = Math.min(capacity, bucket.tokens + ((time - bucket.updatedAt) / 1000) * refillPerSecond)
    bucket.updatedAt = time
    buckets.set(key, bucket)

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1
      const remaining = Math.floor(bucket.tokens)
      return { allowed: true, remaining, retryAfterSeconds: 0, headers: { 'RateLimit-Limit': String(capacity), 'RateLimit-Remaining': String(remaining) } }
    }

    const retryAfterSeconds = Math.ceil((1 - bucket.tokens) / refillPerSecond)
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
      headers: { 'RateLimit-Limit': String(capacity), 'RateLimit-Remaining': '0', 'Retry-After': String(retryAfterSeconds) },
    }
  }
}
```

## Challenge: idempotency_keys

Make `POST /payments` safe to retry. Write `createIdempotentHandler(handler)`, returning `async handle(key, body)`. `handler(body)` is async and returns `{ status, headers, body }`.

- No key (`undefined`): just call the handler.
- A new key: call the handler and remember the response under the key, along with the request body (compare bodies with `JSON.stringify`).
- The same key and the same body again: return the remembered response **without** calling the handler, with the header `Idempotent-Replayed: 'true'` added to a copy.
- The same key with a different body: `{ status: 422, headers: {}, body: { error: { code: 'IDEMPOTENCY_KEY_REUSED' } } }`. The client has a bug; don't guess which request it meant.
- Two requests with the same key **at the same time**: the handler still runs once; both get its response.
- If the handler throws, or returns a status of 500 or more, forget the key, so a retry really runs again. Rethrow the error.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Store the **promise** of the response, not the response: `entries.set(key, { fingerprint, promise })` before you `await`, so a concurrent second call finds it.
---
Start the handler with `Promise.resolve().then(() => handler(body))`, which turns a synchronous throw into a rejection too.
---
In the first caller: `try { const response = await promise; if (response.status >= 500) entries.delete(key); return response } catch (error) { entries.delete(key); throw error }`.
```

```challenge javascript
function createIdempotentHandler(handler) {
  // return async handle(key, body)
}
```

```test
let calls = 0
const charge = createIdempotentHandler(async (body) => { calls++; return { status: 201, headers: { Location: `/payments/${calls}` }, body: { id: calls, amount: body.amount } } })
const a = await charge('k1', { amount: 50 })
const b = await charge('k1', { amount: 50 })
assert a.status === 201 && b.body.id === a.body.id && calls === 1 && b.headers['Idempotent-Replayed'] === 'true' && a.headers['Idempotent-Replayed'] === undefined && b.headers.Location === '/payments/1'
const reused = await charge('k1', { amount: 99 })
assert reused.status === 422 && reused.body.error.code === 'IDEMPOTENCY_KEY_REUSED' && calls === 1
const [c1, c2] = await Promise.all([charge('k2', { amount: 5 }), charge('k2', { amount: 5 })])
assert calls === 2 && c1.body.id === c2.body.id
await charge(undefined, { amount: 1 }); await charge(undefined, { amount: 1 })
assert calls === 4
let attempts = 0
const flaky = createIdempotentHandler(async () => { attempts++; if (attempts === 1) throw new Error('timeout'); if (attempts === 2) return { status: 503, headers: {}, body: null }; return { status: 200, headers: {}, body: 'done' } })
const firstTry = await flaky('k', {}).then(() => 'ok', (e) => e.message)
const secondTry = await flaky('k', {})
assert firstTry === 'timeout' && secondTry.status === 503 && (await flaky('k', {})).body === 'done' && attempts === 3
```

```solution
function createIdempotentHandler(handler) {
  const entries = new Map()

  return async function handle(key, body) {
    if (key === undefined) return handler(body)
    const fingerprint = JSON.stringify(body)
    const existing = entries.get(key)

    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        return { status: 422, headers: {}, body: { error: { code: 'IDEMPOTENCY_KEY_REUSED' } } }
      }
      const response = await existing.promise
      return { ...response, headers: { ...response.headers, 'Idempotent-Replayed': 'true' } }
    }

    const promise = Promise.resolve().then(() => handler(body))
    entries.set(key, { fingerprint, promise })
    try {
      const response = await promise
      if (response.status >= 500) entries.delete(key)
      return response
    } catch (error) {
      entries.delete(key)
      throw error
    }
  }
}
```
