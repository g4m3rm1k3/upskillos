---
series: rest-apis
level: 2
title: Request and Response Design
lang: javascript
---

# Request and Response Design

A REST API's usability is determined by the design of its request and response bodies, not just its URLs and status codes. Good request design makes the API easy to call correctly. Good response design makes it easy to consume. Inconsistencies — different date formats across endpoints, missing pagination metadata, surprise field names — make an API painful to use and expensive to integrate with.

This lesson covers the conventions that professional REST APIs follow for JSON bodies, pagination, filtering, versioning, and content negotiation.

## JSON conventions

```text
FIELD NAMING: choose one convention and use it everywhere
  camelCase (recommended for JavaScript APIs):
    { "userId": 42, "firstName": "Alice", "createdAt": "..." }
  snake_case (common in Python/Ruby APIs):
    { "user_id": 42, "first_name": "Alice", "created_at": "..." }
  
  NEVER mix: { "userId": 42, "first_name": "Alice" } — inconsistent

DATE/TIME FORMAT: always ISO 8601 UTC
  ✓ "2026-07-12T14:30:00Z"     — date and time in UTC
  ✓ "2026-07-12"               — date only
  ✗ "12/07/2026"               — ambiguous (UK or US?)
  ✗ 1720789800                 — Unix timestamp (not human-readable)
  ✗ "July 12, 2026"            — locale-specific, not sortable
  
  Why ISO 8601: it sorts lexicographically, it's unambiguous,
  it includes timezone information, every language has a parser for it.

IDs: always strings in JSON (even if integers in the database)
  ✓ { "id": "42" }
  ✗ { "id": 42 }
  
  Why: JavaScript's Number type loses precision for integers > 2^53.
  Twitter's original API returned IDs as numbers and broke JavaScript clients
  for tweets with IDs > 2^53. Now they return both: { "id": 12345, "id_str": "12345" }.
  Use strings from the start.

BOOLEANS: use native JSON booleans
  ✓ { "isActive": true }
  ✗ { "isActive": "true" }    — string, requires parsing
  ✗ { "is_active": 1 }        — integer, requires interpretation

NULL vs omitted fields:
  null:    the field exists but has no value (the user's middle name is known to be absent)
  omitted: the field doesn't apply (the user object doesn't have a middleName field at all)
  Be consistent: don't sometimes omit optional fields and sometimes null them.
```

## Pagination

Never return all records in a single response. A collection with 1 million records in a 500MB JSON response will time out, run out of memory, and crash clients.

```text
// CURSOR-BASED PAGINATION (recommended for production):
// Returns a stable page of results + a cursor for the next page
// Cursor: an opaque string encoding the position in the result set
// (often base64-encoded: { id: lastId, createdAt: lastCreatedAt })

// GET /users?cursor=eyJpZCI6MTAwfQ&limit=20
// Returns:
{
  "data": [
    { "id": "101", "name": "Alice" },
    { "id": "102", "name": "Bob" }
    // ... 20 items
  ],
  "pagination": {
    "hasNextPage": true,
    "cursor": "eyJpZCI6MTIwfQ",   // opaque cursor for the next page
    "limit": 20
  }
}

// GET /users?cursor=eyJpZCI6MTIwfQ&limit=20  (next page)
// Returns the next 20 users, and so on until hasNextPage is false
```

```text
// OFFSET-BASED PAGINATION (simpler, but has issues):
// GET /users?page=3&per_page=20
{
  "data": [ ... ],
  "pagination": {
    "page": 3,
    "per_page": 20,
    "total": 1547,       // total record count — expensive to compute
    "total_pages": 78,   // total_pages = ceil(total / per_page)
    "has_prev": true,
    "has_next": true
  }
}
```

```text
CURSOR vs OFFSET:

  OFFSET PROBLEMS:
    → Requires counting all records (SELECT COUNT(*)) — expensive on large tables
    → Page drift: if a new record is inserted, page 3 shows a different record
      than it did when page 2 was fetched. Items can skip or appear twice.
    → Performance: OFFSET 10000 in SQL scans and discards 10000 rows before reading 20

  CURSOR ADVANTAGES:
    → No COUNT(*) needed
    → Stable: new records don't affect already-returned pages
    → Performance: WHERE id > cursor_id uses the index directly
    
  USE OFFSET WHEN:
    → Total count is genuinely needed (admin dashboards, search result counts)
    → The dataset is small and doesn't change
    → The client needs to jump to an arbitrary page ("go to page 50")
    
  USE CURSOR WHEN:
    → Infinite scroll or "load more" UX
    → The dataset is large or changes frequently (social feeds, activity streams)
```

## Filtering and sorting

```javascript
// FILTERING: via query parameters
// GET /users?role=admin&status=active
// GET /orders?created_after=2026-01-01&created_before=2026-06-30
// GET /products?min_price=10&max_price=100&category=electronics

// SORTING: consistent naming
// GET /users?sort=name&order=asc      (sort by name ascending)
// GET /users?sort=created_at&order=desc  (newest first)
// GET /products?sort=price             (ascending by default)

// FIELD SELECTION (sparse fieldsets): return only requested fields
// GET /users?fields=id,name,email    (omit createdAt, role, etc.)
// Useful when the client doesn't need all fields — reduces response size

// SEARCH: a filter, not a separate resource
// GET /users?search=alice            (full-text search in name and email)
// GET /products?q=laptop             (search term as 'q' — common convention)
```

```javascript
// SERVER IMPLEMENTATION: building a query from filter params
async function getUsers(queryParams) {
  let sql = 'SELECT id, name, email, role FROM users WHERE 1=1'
  const params = []

  if (queryParams.role) {
    sql += ' AND role = ?'
    params.push(queryParams.role)
  }

  if (queryParams.status) {
    sql += ' AND status = ?'
    params.push(queryParams.status)
  }

  const allowedSortFields = ['name', 'email', 'created_at']  // whitelist!
  const sortField = allowedSortFields.includes(queryParams.sort)
    ? queryParams.sort
    : 'created_at'   // default sort

  const sortOrder = queryParams.order === 'asc' ? 'ASC' : 'DESC'
  sql += ` ORDER BY ${sortField} ${sortOrder}`   // sortField is whitelisted — safe

  const limit = Math.min(parseInt(queryParams.limit) || 20, 100)  // max 100
  sql += ' LIMIT ?'
  params.push(limit)

  return db.query(sql, params)
}
```

**CS lens:** The sort field whitelist is a **trust boundary** check (from the web-security series): `sortField` comes from the client and cannot be parameterised in SQL (column names can't be `?` parameters). By whitelisting allowed sort fields, we prevent SQL injection via the `ORDER BY` clause. An attacker sending `sort=(SELECT password FROM users LIMIT 1)` gets `ORDER BY created_at` instead. This is the same principle as the table name whitelist in the injection lesson: parameterisation is for values; whitelisting is for structural SQL elements.

```check
Why do large APIs prefer cursor pagination over `?page=3`?
- [x] Offsets shift when rows are added or deleted, so items get skipped or repeated; a cursor says "after this item", and the database can seek straight to it :: Offset also gets slower as the page number grows.
- [ ] Cursors are shorter to type :: They're usually longer.
- [ ] Page numbers aren't allowed in REST :: They're allowed; they just behave worse on changing data.
```

```check
`GET /products?sort=price;DROP TABLE products` arrives. What protects you?
- [ ] URL-encoding the sort value :: Encoding doesn't stop it being pasted into SQL.
- [x] An allowlist: the sort field must be one of the names you chose, and it's never pasted into SQL otherwise :: Column names can't be query parameters, so they have to come from your list.
- [ ] Using POST instead of GET :: The method doesn't change what you do with the value.
```

## API versioning

APIs evolve. A field you add today may need to change name next year. Versioning lets old clients continue working while new features are introduced.

```text
VERSIONING STRATEGIES:

  URL VERSIONING (most common, most visible):
    /api/v1/users
    /api/v2/users
    
    ✓ Easy to see which version is in use
    ✓ Can run v1 and v2 simultaneously for gradual migration
    ✓ Easy to route: proxy sends /v1/* to old service, /v2/* to new service
    ✗ Pollutes URLs with infrastructure concerns

  HEADER VERSIONING:
    GET /api/users
    API-Version: 2
    
    ✓ Clean URLs
    ✗ Hard to use in a browser or with simple tools (curl needs -H flag)
    ✗ Less discoverable

  CONTENT NEGOTIATION (Accept header):
    GET /api/users
    Accept: application/vnd.myapi.v2+json
    
    ✓ Technically correct (REST purists prefer this)
    ✗ Verbose and hard to use
    ✗ Rarely used in practice

VERSIONING STRATEGY:
  → Start with URL versioning (/api/v1/)
  → Never remove v1 while clients still use it — give deprecation notice + timeline
  → Version the whole API, not individual endpoints (consistency matters)
  → MAJOR version bumps (v1 → v2) for breaking changes only
    Breaking: removing a field, renaming a field, changing a field's type
    Non-breaking: adding a new field (clients ignore unknown fields)
```

**SE lens:** API versioning is an application of the **open/closed principle** at the API level: a REST API should be open for extension (adding new fields, new endpoints) and closed for modification (existing endpoints don't break). Adding a field to a response is safe (clients that don't know about it ignore it). Removing or renaming a field is a breaking change that requires a version bump and a migration period. This is why good API design is additive: only add, never remove.

**Common mistakes:**
- No envelope for collections — returning a bare array `[{...}, {...}]` instead of `{ "data": [...], "pagination": {...} }`. Once you've returned a bare array, you can never add pagination metadata without a breaking change.
- Different field names for the same concept — `user_id` in one endpoint, `userId` in another, `authorId` in a third, all referring to the same thing. Establish a naming convention on day one.
- Pagination without a total count for offset pagination — returning `{ "data": [...] }` without telling the client how many pages there are forces extra requests to detect the last page.

**Debug tip:** To test pagination, request a small page size and page through manually: `curl "https://api.example.com/users?limit=3"`, then use the returned cursor in the next request. Verify that all records appear exactly once across pages, and that `hasNextPage: false` on the last page. If records are duplicated or skipped, the cursor implementation has a bug.

## Challenge: buildPaginatedResponse

Build cursor pagination that survives rows being deleted between pages. Write `buildPaginatedResponse(allItems, limit, cursor)`:

- `allItems`: `{ id, name }` objects with numeric ids in ascending order. `limit`: an integer from 1 to 100, else throw `Error('limit must be an integer from 1 to 100')`.
- `cursor`: `null` for the first page, or the **base64url** encoding (`+` → `-`, `/` → `_`, no `=` padding) of the JSON `{"lastId":N}`.
- A cursor that doesn't decode, isn't JSON, or has no numeric `lastId`: throw `Error('Invalid cursor')`. Never trust a cursor: it's client input.
- `data`: up to `limit` items with `id > lastId`. Use the **id**, not a position, so a deleted item doesn't shift the next page.
- `pagination`: `{ hasNextPage, cursor, limit }`, where `cursor` encodes the last returned item's id, or is `null` when there is no next page.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Encode: `btoa(JSON.stringify({ lastId })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')`.
---
Decode inside `try`/`catch`: reverse the replacements, pad with `=` to a multiple of 4, `atob`, `JSON.parse`; then check `typeof lastId === 'number'`.
---
Take `limit + 1` items: if you got more than `limit`, there's a next page.
```

```challenge javascript
function buildPaginatedResponse(allItems, limit, cursor) {
  // { data, pagination: { hasNextPage, cursor, limit } }
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const items = [1, 2, 3, 4, 5].map((id) => ({ id, name: `Item ${id}` }))
const page1 = buildPaginatedResponse(items, 2, null)
assert page1.data.map((item) => item.id).join() === '1,2' && page1.pagination.hasNextPage === true && /^[A-Za-z0-9_-]+$/.test(page1.pagination.cursor) && page1.pagination.limit === 2
const page2 = buildPaginatedResponse(items, 2, page1.pagination.cursor)
const page3 = buildPaginatedResponse(items, 2, page2.pagination.cursor)
assert page2.data.map((item) => item.id).join() === '3,4' && page3.data.map((item) => item.id).join() === '5' && page3.pagination.hasNextPage === false && page3.pagination.cursor === null
const afterDelete = buildPaginatedResponse(items.filter((item) => item.id !== 2), 2, page1.pagination.cursor)
assert afterDelete.data.map((item) => item.id).join() === '3,4' && /^[A-Za-z0-9_-]+$/.test(buildPaginatedResponse([{ id: 10 }, { id: 20 }], 1, null).pagination.cursor) && buildPaginatedResponse(items, 5, null).pagination.hasNextPage === false
assert errorOf(() => buildPaginatedResponse(items, 2, 'not-a-cursor!')) === 'Invalid cursor' && errorOf(() => buildPaginatedResponse(items, 2, btoa('{"lastId":"3"}'))) === 'Invalid cursor' && errorOf(() => buildPaginatedResponse(items, 2, btoa('nope'))) === 'Invalid cursor'
assert errorOf(() => buildPaginatedResponse(items, 0, null)) === 'limit must be an integer from 1 to 100' && errorOf(() => buildPaginatedResponse(items, '2', null)) === 'limit must be an integer from 1 to 100' && buildPaginatedResponse(items, 100, null).data.length === 5
```

```solution
const encodeCursor = (lastId) => btoa(JSON.stringify({ lastId })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

function decodeCursor(cursor) {
  try {
    const base64 = cursor.replace(/-/g, '+').replace(/_/g, '/')
    const { lastId } = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')))
    if (typeof lastId !== 'number') throw new Error('no lastId')
    return lastId
  } catch {
    throw new Error('Invalid cursor')
  }
}

function buildPaginatedResponse(allItems, limit, cursor) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('limit must be an integer from 1 to 100')
  const lastId = cursor === null ? -Infinity : decodeCursor(cursor)
  const page = allItems.filter((item) => item.id > lastId).slice(0, limit + 1)
  const hasNextPage = page.length > limit
  const data = page.slice(0, limit)
  return {
    data,
    pagination: { hasNextPage, cursor: hasNextPage ? encodeCursor(data[data.length - 1].id) : null, limit },
  }
}
```

## Challenge: parse_list_query

Turn a list endpoint's query string into a validated description of what to fetch. Write `parseListQuery(query, spec)`:

- `query` is the raw query string, with or without the leading `?`: `'status=active,pending&sort=-created_at,name'`. Parse it with `URLSearchParams`, which handles `%20` and `+`.
- `spec.filters` maps each filterable field to its allowed values, or to `null` for any value. Values are comma-separated and trimmed, empty ones dropped, and a repeated parameter (`status=a&status=b`) adds to the list.
- `sort` is a comma-separated list of fields, each optionally prefixed with `-` for descending. Fields must be in `spec.sortable`. Without `sort`, use `spec.defaultSort`, written the same way.
- Return `{ ok: true, filters, sort }` with `filters` like `{ status: ['active', 'pending'] }` and `sort` like `[{ field: 'created_at', direction: 'desc' }, { field: 'name', direction: 'asc' }]`.
- Or `{ ok: false, errors }`, collecting **every** problem, in the order the parameters appear: `'Unknown parameter: x'`, `'Invalid value for status: x'`, `'Cannot sort by: x'`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`for (const [name, raw] of new URLSearchParams(query))` visits every pair in order, repeats included.
---
Look up filters with `Object.hasOwn(spec.filters, name)` so `toString` isn't a filter.
---
Parse sort with a helper you can call for both the parameter and `spec.defaultSort`: `field.startsWith('-') ? { field: field.slice(1), direction: 'desc' } : { field, direction: 'asc' }`.
```

```challenge javascript
function parseListQuery(query, spec) {
  // { ok: true, filters, sort } or { ok: false, errors }
}
```

```test
const spec = { filters: { status: ['active', 'pending', 'closed'], category: null }, sortable: ['created_at', 'name', 'price'], defaultSort: '-created_at' }
const ok = parseListQuery('?status=active, pending&sort=-price,name&category=home%20office', spec)
assert ok.ok === true && ok.filters.status.join() === 'active,pending' && ok.filters.category.join() === 'home office' && ok.sort.map((s) => `${s.field}:${s.direction}`).join() === 'price:desc,name:asc'
const plain = parseListQuery('', spec)
assert plain.ok === true && Object.keys(plain.filters).length === 0 && plain.sort.length === 1 && plain.sort[0].field === 'created_at' && plain.sort[0].direction === 'desc'
assert parseListQuery('status=active&status=closed,', spec).filters.status.join() === 'active,closed'
const bad = parseListQuery('colour=red&status=active,deleted&sort=password,-name&toString=1', spec)
assert bad.ok === false && bad.errors.join(' | ') === 'Unknown parameter: colour | Invalid value for status: deleted | Cannot sort by: password | Unknown parameter: toString'
assert parseListQuery('sort=-', spec).ok === false && parseListQuery('category=a+b', spec).filters.category.join() === 'a b'
```

```solution
const parseSortField = (text) => (text.startsWith('-') ? { field: text.slice(1), direction: 'desc' } : { field: text, direction: 'asc' })
const splitList = (raw) => raw.split(',').map((part) => part.trim()).filter((part) => part !== '')

function parseListQuery(query, spec) {
  const filters = {}
  let sort = splitList(spec.defaultSort).map(parseSortField)
  const errors = []

  for (const [name, raw] of new URLSearchParams(query)) {
    if (name === 'sort') {
      sort = splitList(raw).map(parseSortField)
      for (const { field } of sort) {
        if (!spec.sortable.includes(field)) errors.push(`Cannot sort by: ${field}`)
      }
    } else if (Object.hasOwn(spec.filters, name)) {
      const allowed = spec.filters[name]
      for (const value of splitList(raw)) {
        if (allowed !== null && !allowed.includes(value)) errors.push(`Invalid value for ${name}: ${value}`)
        else (filters[name] ??= []).push(value)
      }
    } else {
      errors.push(`Unknown parameter: ${name}`)
    }
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, filters, sort }
}
```

## Challenge: to_api_json

Database rows use `snake_case`, JavaScript APIs use `camelCase`, and some values don't survive `JSON.stringify` the way you'd hope. Write `toApiJson(value)`, returning a converted copy (the input is untouched):

- Object keys: `snake_case` → `camelCase` (`created_at` → `createdAt`, `id_v2` → `idV2`), at every depth, inside arrays too.
- Keys starting with `_` are private: leave them out. Properties whose value is `undefined` are left out.
- `Date` → its ISO string. `bigint` → a string (`JSON.stringify` throws on a bigint; and ids past 2^53 lose digits as numbers).
- `null`, strings, numbers and booleans are kept as they are.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Recurse: arrays `map(toApiJson)`; `instanceof Date` first, since a Date is also an object; `typeof value === 'bigint'`.
---
Keys: `key.replace(/_([a-z0-9])/g, (_, ch) => ch.toUpperCase())`.
---
For objects, loop over `Object.entries(value)`, `continue` for `_` keys and `undefined` values, and build a new object.
```

```challenge javascript
function toApiJson(value) {
  // deep camelCase copy, safe for JSON
}
```

```test
const row = { order_id: 12345678901234567890n, created_at: new Date('2026-03-01T10:00:00Z'), _internal_note: 'refund risk', line_items: [{ product_id: 7, unit_price: 9.5, gift_wrap: undefined }], shipping_address: { post_code: 'AB1 2CD', id_v2: null, address_line_2: 'Flat 4' }, is_paid: false }
const out = toApiJson(row)
assert out.orderId === '12345678901234567890' && out.createdAt === '2026-03-01T10:00:00.000Z' && out.isPaid === false
assert !('_internalNote' in out) && !('internalNote' in out) && !('_internal_note' in out) && !/refund/.test(JSON.stringify(out))
assert out.lineItems[0].productId === 7 && out.lineItems[0].unitPrice === 9.5 && !('giftWrap' in out.lineItems[0]) && Object.keys(out.lineItems[0]).join() === 'productId,unitPrice'
assert out.shippingAddress.postCode === 'AB1 2CD' && out.shippingAddress.idV2 === null && out.shippingAddress.addressLine2 === 'Flat 4' && row.created_at instanceof Date && 'order_id' in row
assert toApiJson([1, 'a_b', null]).join() === '1,a_b,' && toApiJson(null) === null && typeof JSON.stringify(out) === 'string'
```

```solution
const toCamel = (key) => key.replace(/_([a-z0-9])/g, (_, ch) => ch.toUpperCase())

function toApiJson(value) {
  if (Array.isArray(value)) return value.map(toApiJson)
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'bigint') return value.toString()
  if (value === null || typeof value !== 'object') return value

  const result = {}
  for (const [key, inner] of Object.entries(value)) {
    if (key.startsWith('_') || inner === undefined) continue
    result[toCamel(key)] = toApiJson(inner)
  }
  return result
}
```
