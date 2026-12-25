---
series: rest-apis
level: 4
title: REST APIs — Putting It Together
lang: javascript
---

# REST APIs — Putting It Together

You have covered REST's architectural constraints and HTTP mapping, status codes and error handling, request/response design (pagination, filtering, versioning), and authentication with rate limiting. This capstone lesson integrates all four into a complete, production-ready API design.

## The scenario

Design a product catalog API with these requirements:
- Products can be listed (paginated, filtered, sorted) and retrieved individually
- New products can be created by authenticated admin users
- Products can be updated (name, price, description) by admin users
- All endpoints respect rate limits
- Error responses are consistent throughout

## The complete API specification

```text
BASE URL:   /api/v1
AUTH:       Bearer token (JWT). Required for POST, PUT, PATCH, DELETE.
RATE LIMIT: 100 requests per 15 minutes per IP (unauthenticated)
            1000 requests per 15 minutes per authenticated user

ENDPOINTS:

GET  /api/v1/products
  Query params: category, min_price, max_price, sort (name|price|created_at), order (asc|desc),
                limit (1–100, default 20), cursor (pagination cursor)
  Auth: optional (public endpoint)
  Response 200:
    { "data": [...products], "pagination": { "hasNextPage", "cursor", "limit" } }

GET  /api/v1/products/:id
  Auth: optional
  Response 200: { "data": { product } }
  Response 404: { "error": { "code": "PRODUCT_NOT_FOUND", "message": "..." } }

POST /api/v1/products
  Auth: required (role: admin)
  Headers: Idempotency-Key: <uuid>
  Body: { "name": string, "price": number, "category": string, "description"?: string }
  Response 201: { "data": { product }, "links": { "self": "/api/v1/products/:id" } }
  Response 400: missing/invalid fields
  Response 401: no/invalid token
  Response 403: authenticated but not admin
  Response 409: idempotency key reuse with different body

PUT  /api/v1/products/:id
  Auth: required (role: admin)
  Body: { "name": string, "price": number, "category": string, "description"?: string }
  Response 200: { "data": { product } }
  Response 404: product not found

DELETE /api/v1/products/:id
  Auth: required (role: admin)
  Response 204: (no body)
  Response 404: product not found
```

## Implementation trace: GET /api/v1/products

```text
REQUEST: GET /api/v1/products?category=electronics&sort=price&order=asc&limit=10

LAYER 1 — RATE LIMIT CHECK:
  client IP: 203.0.113.45
  window: last 15 minutes
  count: 42 (of 100 allowed)
  → allowed. Set headers:
    X-RateLimit-Limit: 100
    X-RateLimit-Remaining: 57
    X-RateLimit-Reset: 1720793400

LAYER 2 — AUTH CHECK:
  No Authorization header — this is a public endpoint. Skip auth check.

LAYER 3 — INPUT VALIDATION:
  category: 'electronics' → valid string
  sort: 'price' → in whitelist ['name', 'price', 'created_at'] → valid
  order: 'asc' → in ['asc', 'desc'] → valid
  limit: 10 → parseInt(10) = 10, clamp to [1, 100] → valid
  cursor: null → first page

LAYER 4 — DATABASE QUERY:
  SELECT id, name, price, category, description, created_at
  FROM products
  WHERE category = 'electronics'      -- parameterised: category value
  ORDER BY price ASC                   -- sort: whitelisted; order: validated
  LIMIT 11                             -- limit+1 to detect if there is a next page

LAYER 5 — RESPONSE:
  Got 11 rows → hasNextPage: true
  Return first 10. Encode cursor from row 10: btoa(JSON.stringify({ lastId: row10.id }))
  
  {
    "data": [
      { "id": "3", "name": "USB-C Cable", "price": 9.99, "category": "electronics" },
      ... (10 items total)
    ],
    "pagination": {
      "hasNextPage": true,
      "cursor": "eyJsYXN0SWQiOiI0MiJ9",
      "limit": 10
    }
  }
```

## Implementation trace: POST /api/v1/products

```text
REQUEST: POST /api/v1/products
Authorization: Bearer eyJhbGci...
Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
Content-Type: application/json
Body: { "name": "Wireless Keyboard", "price": 79.99, "category": "electronics" }

LAYER 1 — RATE LIMIT:
  Authenticated user id: 7. Per-user limit: 1000/15min. Count: 3.
  → allowed.

LAYER 2 — AUTHENTICATION:
  Header: 'Bearer eyJhbGci...'
  jwt.verify() → { userId: 7, role: 'admin', exp: 1720796000 }
  Current time: 1720792400. Not expired.
  req.user = { id: 7, role: 'admin' }

LAYER 3 — AUTHORISATION:
  req.user.role === 'admin' → allowed.

LAYER 4 — IDEMPOTENCY CHECK:
  Key: '550e8400-e29b-41d4-a716-446655440000'
  cache.get('idempotency:550e8400-...') → null (first request)
  Proceed.

LAYER 5 — INPUT VALIDATION:
  name: 'Wireless Keyboard' → string, length 1–200 → valid
  price: 79.99 → number, > 0 → valid
  category: 'electronics' → string → valid
  description: undefined → optional, absent → OK

LAYER 6 — DATABASE INSERT:
  INSERT INTO products (name, price, category, description, created_at)
  VALUES (?, ?, ?, ?, NOW())
  params: ['Wireless Keyboard', 79.99, 'electronics', null]
  → id: 'p-99'

LAYER 7 — CACHE IDEMPOTENCY RESULT:
  cache.set('idempotency:550e8400-...', { id: 'p-99', name: '...', ... }, 86400)

LAYER 8 — RESPONSE:
  201 Created
  Location: /api/v1/products/p-99
  {
    "data": { "id": "p-99", "name": "Wireless Keyboard", "price": 79.99, ... },
    "links": { "self": "/api/v1/products/p-99" }
  }
```

## The middleware stack

```javascript
// THE FULL MIDDLEWARE STACK for the products router
// Each middleware is a decorator on the request/response pipeline (Decorator pattern)

const express = require('express')
const router = express.Router()

// Middleware applied to ALL routes in this router:
router.use(rateLimitMiddleware({ limit: 100, windowMs: 15 * 60 * 1000 }))

// PUBLIC routes (no auth required):
router.get('/',    listProducts)
router.get('/:id', getProduct)

// PROTECTED routes (auth + admin role required):
router.post('/',    requireAuth, requireRole('admin'), idempotencyMiddleware, createProduct)
router.put('/:id',  requireAuth, requireRole('admin'), updateProduct)
router.delete('/:id', requireAuth, requireRole('admin'), deleteProduct)

// Route handlers delegate to service functions — they don't contain business logic
async function listProducts(req, res, next) {
  try {
    const filters = extractFilters(req.query)   // validates + sanitises query params
    const result = await productService.list(filters)
    res.json(result)
  } catch (err) {
    next(err)   // passes to central error handler
  }
}

async function createProduct(req, res, next) {
  try {
    const data = validateProductBody(req.body)  // validates + throws 400 on failure
    const product = await productService.create(data)
    res.status(201)
      .setHeader('Location', `/api/v1/products/${product.id}`)
      .json({ data: product, links: { self: `/api/v1/products/${product.id}` } })
  } catch (err) {
    next(err)
  }
}
```

```check
`GET /api/v1/products?limit=10abc`. What should a careful API do?
- [x] Treat it as invalid: use the default (or return 400), because `parseInt('10abc')` silently returning 10 hides a client bug :: Strict parsing makes mistakes visible.
- [ ] Return 10 items: `parseInt` worked :: It worked by ignoring part of the input.
- [ ] Return 500 :: Bad client input is never a server error.
```

```check
Why does `POST /products` answer `201 Created` with a `Location` header?
- [ ] Browsers need it to show the page :: API clients aren't browsers.
- [x] It tells the client the new resource's URL (with its server-assigned id) without guessing or a second search :: The body usually carries the created resource too.
- [ ] 201 is required for any POST :: A POST that doesn't create anything returns 200 or 204.
```

## Validation helper

```javascript
function validateProductBody(body) {
  const errors = []

  if (!body.name || typeof body.name !== 'string' || body.name.trim().length === 0) {
    errors.push({ field: 'name', issue: 'required', message: 'Name is required' })
  }
  if (typeof body.name === 'string' && body.name.length > 200) {
    errors.push({ field: 'name', issue: 'too_long', max: 200, actual: body.name.length })
  }
  if (body.price === undefined || body.price === null) {
    errors.push({ field: 'price', issue: 'required', message: 'Price is required' })
  }
  if (typeof body.price !== 'number' || body.price <= 0 || !isFinite(body.price)) {
    errors.push({ field: 'price', issue: 'invalid', message: 'Price must be a positive number' })
  }
  if (!body.category || typeof body.category !== 'string') {
    errors.push({ field: 'category', issue: 'required', message: 'Category is required' })
  }

  if (errors.length > 0) {
    const err = new Error('Validation failed')
    err.status = 422
    err.body = { error: { code: 'VALIDATION_FAILED', message: 'Request data is invalid.', details: errors } }
    throw err
  }

  return {
    name: body.name.trim(),
    price: body.price,
    category: body.category.trim().toLowerCase(),
    description: body.description?.trim() ?? null,
  }
}
```

**CS lens:** The middleware stack is the **chain of responsibility** pattern — a request passes through a sequence of handlers (rate limiter → auth → role check → idempotency → handler), where each handler either processes the request or passes it to the next. This is functionally identical to Unix pipes: each middleware transforms the request/response and hands it on. The key property: each middleware knows only its own concern and delegates to `next()` for everything else. This makes each middleware independently testable and composable into different stacks for different route groups.

**SE lens:** The validation helper collects ALL validation errors before throwing — it doesn't return on the first failure. This is the **fail-fast vs fail-complete** trade-off applied to user experience: a client that gets one error, fixes it, re-submits, gets another error, fixes it, re-submits... is frustrated. A client that gets all errors in one response can fix everything at once. This is also why forms show all validation errors simultaneously, not one at a time.

**Common mistakes in REST API design:**
- Route handlers that contain business logic — a 100-line route handler is a service function that doesn't know it's a service. Route handlers should do three things: extract inputs from the request, call a service function, format the response. Business logic belongs in the service layer, which is independently testable.
- Missing CORS headers — when the API and the frontend are on different origins, the browser will block API responses unless the server includes `Access-Control-Allow-Origin` headers. This is a browser security feature; it doesn't affect `curl` or mobile apps. Every REST API that serves browser clients needs CORS configured.
- No request logging — without logging every request's method, URL, status code, and duration, production debugging is guesswork. `[2026-07-12 14:32:01] GET /api/v1/products 200 45ms ip=203.0.113.45` is invaluable when investigating a performance issue or attack.

## Challenge: productApiUtils

Two utilities for the product API, written strictly: every query value is untrusted text.

`extractFilters(query)`, where `query` values are strings or missing, returns `{ category, minPrice, maxPrice, sort, order, limit, cursor }`:

- `category`: the trimmed string if non-empty, else `null`.
- `min_price`, `max_price`: only plain decimals like `'5'` or `'5.99'` become numbers; anything else (`'5abc'`, `'-3'`, `''`) is `null`. `parseFloat('5abc')` is 5, which is exactly the bug. If both are set and min is more than max, swap them.
- `sort`: `'name'`, `'price'` or `'created_at'`, else `'created_at'`. `order`: `'asc'` or `'desc'`, else `'desc'`.
- `limit`: digits only, clamped to 1 to 100; anything else gives 20.
- `cursor`: a string of base64url characters (`A-Z a-z 0-9 - _`), else `null`.

`buildProductResponse(product)` builds `{ data: { id, name, price, category, description, createdAt }, links: { self } }`:

- `id` as a string. `price` as a number: Postgres sends `numeric` columns as strings like `'9.99'`. `description` is `null` when missing. `createdAt` is an ISO string, whether `created_at` is a `Date` or already a string.
- `self` is `/api/v1/products/<id>`, with the id URL-encoded.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Two patterns do most of the work: `/^\d+(\.\d+)?$/` for prices and `/^\d+$/` for the limit. Test them before converting.
---
For the allowlists, `['name', 'price', 'created_at'].includes(query.sort) ? query.sort : 'created_at'`.
---
`created_at instanceof Date ? created_at.toISOString() : created_at`, and `encodeURIComponent(String(product.id))`.
```

```challenge javascript
function extractFilters(query) {
  // strictly parsed filters with safe defaults
}

function buildProductResponse(product) {
  // { data, links }
}
```

```test
const f1 = extractFilters({})
assert f1.sort === 'created_at' && f1.order === 'desc' && f1.limit === 20 && f1.category === null && f1.minPrice === null && f1.cursor === null
const f2 = extractFilters({ sort: 'price', order: 'asc', limit: '10', category: ' electronics ', min_price: '5.99', cursor: 'eyJsYXN0SWQiOjN9' })
assert f2.sort === 'price' && f2.order === 'asc' && f2.limit === 10 && f2.category === 'electronics' && f2.minPrice === 5.99 && f2.cursor === 'eyJsYXN0SWQiOjN9'
const f3 = extractFilters({ sort: 'price; DROP TABLE', order: 'up', limit: '10abc', min_price: '5abc', max_price: '-3', cursor: '<script>' })
assert f3.sort === 'created_at' && f3.order === 'desc' && f3.limit === 20 && f3.minPrice === null && f3.maxPrice === null && f3.cursor === null
assert extractFilters({ limit: '500' }).limit === 100 && extractFilters({ limit: '0' }).limit === 1 && extractFilters({ min_price: '50', max_price: '10' }).minPrice === 10 && extractFilters({ min_price: '50', max_price: '10' }).maxPrice === 50 && extractFilters({ category: '   ' }).category === null
const resp = buildProductResponse({ id: 42, name: 'USB-C Cable', price: '9.99', category: 'electronics', created_at: new Date('2026-01-01T00:00:00Z') })
assert resp.data.id === '42' && resp.data.price === 9.99 && resp.data.description === null && resp.data.createdAt === '2026-01-01T00:00:00.000Z' && !('created_at' in resp.data) && resp.links.self === '/api/v1/products/42'
assert buildProductResponse({ id: 'a/b', name: 'x', price: 1, category: 'c', description: 'd', created_at: '2026-02-02T00:00:00Z' }).links.self === '/api/v1/products/a%2Fb' && buildProductResponse({ id: 1, name: 'x', price: 1, category: 'c', description: 'd', created_at: '2026-02-02T00:00:00Z' }).data.createdAt === '2026-02-02T00:00:00Z'
```

```solution
const PRICE = /^\d+(\.\d+)?$/
const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)
const price = (text) => (typeof text === 'string' && PRICE.test(text) ? Number(text) : null)

function extractFilters(query) {
  let minPrice = price(query.min_price)
  let maxPrice = price(query.max_price)
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice]

  const category = typeof query.category === 'string' && query.category.trim() !== '' ? query.category.trim() : null
  const limit = typeof query.limit === 'string' && /^\d+$/.test(query.limit) ? Math.min(100, Math.max(1, Number(query.limit))) : 20
  const cursor = typeof query.cursor === 'string' && /^[A-Za-z0-9_-]+$/.test(query.cursor) ? query.cursor : null

  return {
    category,
    minPrice,
    maxPrice,
    sort: pick(query.sort, ['name', 'price', 'created_at'], 'created_at'),
    order: pick(query.order, ['asc', 'desc'], 'desc'),
    limit,
    cursor,
  }
}

function buildProductResponse(product) {
  const createdAt = product.created_at instanceof Date ? product.created_at.toISOString() : product.created_at
  return {
    data: {
      id: String(product.id),
      name: product.name,
      price: Number(product.price),
      category: product.category,
      description: product.description ?? null,
      createdAt,
    },
    links: { self: `/api/v1/products/${encodeURIComponent(String(product.id))}` },
  }
}
```

## Challenge: validate_product

`POST` creates a product and needs every required field; `PATCH` changes some fields and needs at least one. One validator serves both. Write `validateProductInput(body, { partial })`, returning `{ ok: true, value }` or `{ ok: false, errors }`, where each error is `{ field, code }`.

- A body that isn't a plain object: `[{ field: 'body', code: 'NOT_AN_OBJECT' }]`.
- Known fields: `name`, `price`, `category`, `description`. Each other key is `{ field: <key>, code: 'UNKNOWN_FIELD' }`, reported first, in key order. (Silently ignoring them hides typos like `prise`.)
- `name`: a string, 1 to 200 characters after trimming. `price`: a finite number above 0, at most 1,000,000, with at most two decimal places (`19.99` yes, `1.005` no). `category`: one of `electronics`, `books`, `home`, `toys`. `description`: a string of at most 2000 characters, or `null`.
- A bad value is `code: 'INVALID'`. When `partial` is false, a missing `name`, `price` or `category` is `code: 'REQUIRED'`; `description` is optional.
- Errors after the unknown fields come in the order name, price, category, description.
- A partial update with no known fields: `[{ field: 'body', code: 'EMPTY_UPDATE' }]`.
- `value` holds only the fields that were sent, with `name` trimmed. For a full create, a missing `description` becomes `null`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Make a table of field rules: `{ name: (v) => typeof v === 'string' && v.trim().length >= 1 && v.trim().length <= 200, ... }`, then loop over it in order.
---
Two decimal places, safely with floats: `Math.abs(price * 100 - Math.round(price * 100)) < 1e-6`.
---
For each rule: if the key isn't in the body, push `REQUIRED` when the field is required and the update isn't partial; otherwise check the value, and copy it to `value` if it's valid.
```

```challenge javascript
function validateProductInput(body, { partial = false } = {}) {
  // { ok: true, value } or { ok: false, errors: [{ field, code }] }
}
```

```test
const full = validateProductInput({ name: '  Desk Lamp ', price: 19.99, category: 'home' })
assert full.ok === true && full.value.name === 'Desk Lamp' && full.value.price === 19.99 && full.value.description === null && Object.keys(full.value).length === 4
const missing = validateProductInput({ name: 'Lamp' })
assert missing.ok === false && missing.errors.map((e) => `${e.field}:${e.code}`).join() === 'price:REQUIRED,category:REQUIRED'
const bad = validateProductInput({ prise: 5, name: '', price: 1.005, category: 'weapons', description: 7, id: 99 })
assert bad.errors.map((e) => `${e.field}:${e.code}`).join() === 'prise:UNKNOWN_FIELD,id:UNKNOWN_FIELD,name:INVALID,price:INVALID,category:INVALID,description:INVALID'
assert validateProductInput({ price: 0 }, { partial: true }).errors[0].code === 'INVALID' && validateProductInput({ price: '9.99' }, { partial: true }).ok === false && validateProductInput({ price: Infinity }, { partial: true }).ok === false && validateProductInput({ price: 1000000 }, { partial: true }).ok === true
const patch = validateProductInput({ price: 25 }, { partial: true })
assert patch.ok === true && Object.keys(patch.value).join() === 'price' && validateProductInput({}, { partial: true }).errors[0].code === 'EMPTY_UPDATE' && validateProductInput({ description: null }, { partial: true }).value.description === null
assert validateProductInput([], {}).errors[0].code === 'NOT_AN_OBJECT' && validateProductInput(null).errors[0].field === 'body' && validateProductInput({ name: 'x'.repeat(201), price: 1, category: 'toys' }).errors[0].field === 'name'
```

```solution
const CATEGORIES = ['electronics', 'books', 'home', 'toys']

const RULES = {
  name: { required: true, valid: (v) => typeof v === 'string' && v.trim().length >= 1 && v.trim().length <= 200 },
  price: {
    required: true,
    valid: (v) => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1000000 && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6,
  },
  category: { required: true, valid: (v) => CATEGORIES.includes(v) },
  description: { required: false, valid: (v) => v === null || (typeof v === 'string' && v.length <= 2000) },
}

function validateProductInput(body, { partial = false } = {}) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errors: [{ field: 'body', code: 'NOT_AN_OBJECT' }] }
  }

  const errors = Object.keys(body).filter((key) => !Object.hasOwn(RULES, key)).map((key) => ({ field: key, code: 'UNKNOWN_FIELD' }))
  const value = {}

  for (const [field, rule] of Object.entries(RULES)) {
    if (!Object.hasOwn(body, field)) {
      if (rule.required && !partial) errors.push({ field, code: 'REQUIRED' })
      continue
    }
    if (!rule.valid(body[field])) errors.push({ field, code: 'INVALID' })
    else value[field] = field === 'name' ? body[field].trim() : body[field]
  }

  if (errors.length > 0) return { ok: false, errors }
  if (partial && Object.keys(value).length === 0) return { ok: false, errors: [{ field: 'body', code: 'EMPTY_UPDATE' }] }
  if (!partial && !Object.hasOwn(value, 'description')) value.description = null
  return { ok: true, value }
}
```

## Challenge: product_api

Put the pieces together: a small in-memory product API. Write `createProductApi(seed, now)`, returning `handle({ method, path, query, body })` → `{ status, headers, body }`. `seed` is an array of products `{ id, name, price, category, created_at }` with numeric ids; `now()` gives the creation time as an ISO string.

- `GET /api/v1/products`: 200, `{ data: [...] }`. `query.category` filters; `query.sort` (`name` or `price`, else by id) with `query.order` (`asc` default, or `desc`).
- `POST /api/v1/products`: a body with a non-empty string `name` and a positive number `price` (and an optional `category`). Invalid: 400 with `{ error: { code: 'VALIDATION_FAILED' } }`. Valid: 201, the new product (next id: one more than the largest so far, never reused) with `created_at: now()`, and `Location: /api/v1/products/<id>`.
- `GET`, `PATCH`, `DELETE /api/v1/products/<id>`: the id must be all digits and exist, else 404 with code `PRODUCT_NOT_FOUND`. GET: 200 and the product. PATCH: only `name` and `price` may change, each validated as above; an empty or invalid patch is 400. 200 and the updated product. DELETE: 204, body `null`.
- Another method on a valid path: 405 with an `Allow` header (`'GET, POST'` for the collection, `'GET, PATCH, DELETE'` for an item). Any other path: 404 with code `NOT_FOUND`.
- Never hand out the stored objects: callers changing a returned product mustn't change the API's data.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Route by matching the path against `/^\/api\/v1\/products\/?$/` and `/^\/api\/v1\/products\/([^/]+)$/` first, then switch on the method.
---
Keep products in a `Map` by id, and `nextId = Math.max(0, ...seed.map((p) => p.id)) + 1`. Copy on the way in and on the way out: `{ ...product }`.
---
Sort a copy: `[...list].sort((a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0))`, then `reverse()` for `desc`.
```

```challenge javascript
function createProductApi(seed, now = () => new Date().toISOString()) {
  // return handle({ method, path, query, body })
}
```

```test
const api = createProductApi([{ id: 1, name: 'Lamp', price: 30, category: 'home', created_at: '2026-01-01' }, { id: 2, name: 'Atlas', price: 45, category: 'books', created_at: '2026-01-02' }, { id: 5, name: 'Kite', price: 12, category: 'toys', created_at: '2026-01-03' }], () => '2026-06-01T00:00:00.000Z')
const list = api({ method: 'GET', path: '/api/v1/products', query: { sort: 'price', order: 'desc' } })
assert list.status === 200 && list.body.data.map((p) => p.id).join() === '2,1,5' && api({ method: 'GET', path: '/api/v1/products/', query: { category: 'toys' } }).body.data.map((p) => p.name).join() === 'Kite'
const created = api({ method: 'POST', path: '/api/v1/products', query: {}, body: { name: 'Mug', price: 8 } })
assert created.status === 201 && created.body.id === 6 && created.headers.Location === '/api/v1/products/6' && created.body.created_at === '2026-06-01T00:00:00.000Z' && api({ method: 'POST', path: '/api/v1/products', query: {}, body: { name: '', price: -1 } }).status === 400
const patched = api({ method: 'PATCH', path: '/api/v1/products/6', query: {}, body: { price: 9 } })
patched.body.price = 999
assert patched.status === 200 && api({ method: 'GET', path: '/api/v1/products/6', query: {} }).body.price === 9 && api({ method: 'PATCH', path: '/api/v1/products/6', query: {}, body: { id: 1 } }).status === 400 && api({ method: 'PATCH', path: '/api/v1/products/6', query: {}, body: {} }).status === 400
const removed = api({ method: 'DELETE', path: '/api/v1/products/6', query: {} })
assert removed.status === 204 && removed.body === null && api({ method: 'GET', path: '/api/v1/products/6', query: {} }).body.error.code === 'PRODUCT_NOT_FOUND' && api({ method: 'POST', path: '/api/v1/products', query: {}, body: { name: 'Pen', price: 2 } }).body.id === 7
assert api({ method: 'PUT', path: '/api/v1/products/1', query: {} }).status === 405 && api({ method: 'PUT', path: '/api/v1/products/1', query: {} }).headers.Allow === 'GET, PATCH, DELETE' && api({ method: 'DELETE', path: '/api/v1/products', query: {} }).headers.Allow === 'GET, POST' && api({ method: 'GET', path: '/api/v1/products/1abc', query: {} }).status === 404 && api({ method: 'GET', path: '/api/v1/users', query: {} }).body.error.code === 'NOT_FOUND'
```

```solution
const failure = (status, code, headers = {}) => ({ status, headers, body: { error: { code } } })
const validName = (v) => typeof v === 'string' && v.trim() !== ''
const validPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0

function createProductApi(seed, now = () => new Date().toISOString()) {
  const products = new Map(seed.map((product) => [product.id, { ...product }]))
  let nextId = Math.max(0, ...seed.map((product) => product.id)) + 1

  function list(query) {
    let items = [...products.values()]
    if (query.category) items = items.filter((product) => product.category === query.category)
    const field = ['name', 'price'].includes(query.sort) ? query.sort : 'id'
    items.sort((a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0))
    if (query.order === 'desc') items.reverse()
    return { status: 200, headers: {}, body: { data: items.map((product) => ({ ...product })) } }
  }

  function create(body) {
    if (!body || !validName(body.name) || !validPrice(body.price)) return failure(400, 'VALIDATION_FAILED')
    const product = { id: nextId++, name: body.name.trim(), price: body.price, category: body.category ?? null, created_at: now() }
    products.set(product.id, product)
    return { status: 201, headers: { Location: `/api/v1/products/${product.id}` }, body: { ...product } }
  }

  function update(product, body) {
    const keys = body ? Object.keys(body) : []
    if (keys.length === 0 || keys.some((key) => key !== 'name' && key !== 'price')) return failure(400, 'VALIDATION_FAILED')
    if ('name' in body && !validName(body.name)) return failure(400, 'VALIDATION_FAILED')
    if ('price' in body && !validPrice(body.price)) return failure(400, 'VALIDATION_FAILED')
    if ('name' in body) product.name = body.name.trim()
    if ('price' in body) product.price = body.price
    return { status: 200, headers: {}, body: { ...product } }
  }

  return function handle({ method, path, query = {}, body }) {
    if (/^\/api\/v1\/products\/?$/.test(path)) {
      if (method === 'GET') return list(query)
      if (method === 'POST') return create(body)
      return failure(405, 'METHOD_NOT_ALLOWED', { Allow: 'GET, POST' })
    }

    const match = /^\/api\/v1\/products\/([^/]+)$/.exec(path)
    if (!match) return failure(404, 'NOT_FOUND')
    if (!['GET', 'PATCH', 'DELETE'].includes(method)) return failure(405, 'METHOD_NOT_ALLOWED', { Allow: 'GET, PATCH, DELETE' })

    const product = /^\d+$/.test(match[1]) ? products.get(Number(match[1])) : undefined
    if (!product) return failure(404, 'PRODUCT_NOT_FOUND')
    if (method === 'GET') return { status: 200, headers: {}, body: { ...product } }
    if (method === 'PATCH') return update(product, body)
    products.delete(product.id)
    return { status: 204, headers: {}, body: null }
  }
}
```
