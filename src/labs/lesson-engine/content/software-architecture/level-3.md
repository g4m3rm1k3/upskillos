---
series: software-architecture
level: 3
title: API Design
lang: javascript
---

# API Design

An API is a contract between a producer and all its consumers. Once consumers exist, the contract is difficult to change — breaking it requires coordinating changes across every caller simultaneously. Joshua Bloch's 2006 talk "How to Design a Good API and Why It Matters" established the core principles that still hold: minimize, don't reveal, protect invariants, consider performance. By the end of this lesson you will understand the three API design principles that determine whether an API can evolve without breaking callers, the trade-offs between REST/GraphQL/gRPC, and how to detect breaking changes.

## Principle 1 — Minimal Surface Area

Every public function, field, and parameter is a promise to keep forever. Expose the minimum needed for the use cases.

```javascript
// Demonstrating the cost of a large surface area:
function demonstrateMinimalSurface() {
  // BAD: exposes internal configuration that callers shouldn't know about
  function createDatabaseConnectionBloated(host, port, username, password, database,
    maxConnections, connectionTimeout, idleTimeout, ssl, sslCert, sslKey,
    retryCount, retryDelay, queryTimeout) {
    return { type: 'db', host, port }  // 14 parameters — callers must know all internals
  }

  // GOOD: minimal surface — sane defaults for everything optional
  function createDatabaseConnection(url, options = {}) {
    const defaults = {
      maxConnections: 10,
      connectionTimeout: 5000,
      ssl: url.startsWith('postgres+ssl://'),
      retryCount: 3,
    }
    const config = { ...defaults, ...options }
    console.log(`  connecting to ${url}`)
    console.log(`  config: maxConns=${config.maxConnections}, timeout=${config.connectionTimeout}ms, ssl=${config.ssl}`)
    return { url, config }
  }

  console.log('Default connection (most common case):')
  createDatabaseConnection('postgres://localhost/myapp')

  console.log('\nCustom connection (advanced case):')
  createDatabaseConnection('postgres://prod-server/myapp', { maxConnections: 50, ssl: true })
}

demonstrateMinimalSurface()
```

```output
Default connection (most common case):
  connecting to postgres://localhost/myapp
  config: maxConns=10, timeout=5000ms, ssl=false

Custom connection (advanced case):
  connecting to postgres://prod-server/myapp
  config: maxConns=50, timeout=5000ms, ssl=true
```

**CS lens:** The principle behind minimal surface area is the **Principle of Least Privilege** applied to API design. Each exposed element is a dependency a caller can take on. Dependencies create coupling; coupling resists change. When the Go team says "when in doubt, leave it out," they are saying: unexposed things can be added later without breaking callers; exposed things cannot be removed without breaking callers.

## Principle 2 — Hard to Misuse

Good APIs make the correct usage the easy usage, and make incorrect usage obvious or impossible.

```javascript
// Demonstrating easy-to-misuse vs hard-to-misuse APIs:
function demonstrateMisuse() {
  // BAD: positional parameters are easy to swap
  function createUserBad(name, email, age, isAdmin, isVerified) {
    return { name, email, age, isAdmin, isVerified }
  }

  // BAD usage — swapped args, no compiler/runtime error:
  const badUser = createUserBad('alice@example.com', 'Alice', true, 25, false)
  //             name is email, email is name, age is true — silent bug

  // GOOD: named parameters (options object) — impossible to swap
  function createUserGood({ name, email, age, isAdmin = false, isVerified = false }) {
    if (!name || typeof name !== 'string') throw new Error('name is required string')
    if (!email || !email.includes('@'))    throw new Error('email must be valid')
    if (!Number.isInteger(age) || age < 0) throw new Error('age must be non-negative integer')
    return { name, email, age, isAdmin, isVerified }
  }

  console.log('Good API with correct usage:')
  console.log(createUserGood({ name: 'Alice', email: 'alice@example.com', age: 30 }))

  console.log('\nGood API catches misuse early:')
  try {
    createUserGood({ name: 'Alice', email: 'not-an-email', age: 30 })
  } catch (e) {
    console.log(`  Error caught: ${e.message}`)
  }

  try {
    createUserGood({ name: 'Alice', email: 'alice@example.com', age: -5 })
  } catch (e) {
    console.log(`  Error caught: ${e.message}`)
  }
}

demonstrateMisuse()
```

```output
Good API with correct usage:
{
  name: 'Alice',
  email: 'alice@example.com',
  age: 30,
  isAdmin: false,
  isVerified: false
}

Good API catches misuse early:
  Error caught: email must be valid
  Error caught: age must be non-negative integer
```

**SE lens:** Validation at the API boundary is not paranoia — it is the correct architectural decision. The API is a **trust boundary**: everything that enters should be validated; everything internal can be trusted. This prevents bad data from propagating deep into business logic where errors are harder to trace.

## REST vs GraphQL vs gRPC — Three API Styles

Each style is a different answer to "how should services communicate?" with different trade-offs:

```javascript
// Simulating three API styles for the same "get user with their orders" query:

// REST: multiple requests, fixed response shape
async function demonstrateRESTFetching() {
  // In REST, to get user + their orders, you make 2 requests:
  const user    = { id: 1, name: 'Alice', email: 'alice@example.com', role: 'admin' }  // GET /users/1
  const orders  = [{ id: 101, total: 29.99 }, { id: 102, total: 9.99 }]               // GET /users/1/orders

  // Problem: got user.role when we only needed user.name — overfetch
  // Problem: needed 2 HTTP requests — underfetch
  console.log('REST approach:')
  console.log('  Request 1: GET /users/1  → full user object (overfetch)')
  console.log('  Request 2: GET /users/1/orders  → all orders')
  console.log(`  Data needed: name="${user.name}", orderCount=${orders.length}`)
  console.log(`  Wasted: email, role, full order objects`)
}

// GraphQL: one request, client specifies exact fields
function demonstrateGraphQL() {
  // Client sends this query — gets exactly what it asked for:
  const query = `
    query {
      user(id: 1) {
        name             # only what we need
        orders { total } # only totals, not full order objects
      }
    }
  `
  // Server resolves exactly this shape:
  const response = {
    user: {
      name: 'Alice',
      orders: [{ total: 29.99 }, { total: 9.99 }]
    }
  }
  console.log('\nGraphQL approach:')
  console.log('  Single POST /graphql')
  console.log('  Client specifies: name + order totals only')
  console.log('  Response:', JSON.stringify(response))
}

// gRPC: binary protocol, generated clients, for internal services
function demonstrategRPC() {
  // Proto definition (what you write):
  const proto = `
    service UserService {
      rpc GetUser (UserRequest) returns (UserResponse);
    }
    message UserRequest { int32 id = 1; }
    message UserResponse { string name = 1; string email = 2; }
  `
  console.log('\ngRPC approach:')
  console.log('  Binary protocol (not JSON) — faster, smaller')
  console.log('  Generated type-safe clients for Go, Java, Python, etc.')
  console.log('  Proto contract:')
  proto.split('\n').forEach(line => line.trim() && console.log(`    ${line.trim()}`))
  console.log('  Best for: internal service-to-service calls where performance matters')
}

demonstrateRESTFetching()
demonstrateGraphQL()
demonstrategRPC()
```

```output
REST approach:
  Request 1: GET /users/1  → full user object (overfetch)
  Request 2: GET /users/1/orders  → all orders
  Data needed: name="Alice", orderCount=2
  Wasted: email, role, full order objects

GraphQL approach:
  Single POST /graphql
  Client specifies: name + order totals only
  Response: {"user":{"name":"Alice","orders":[{"total":29.99},{"total":9.99}]}}

gRPC approach:
  Binary protocol (not JSON) — faster, smaller
  Generated type-safe clients for Go, Java, Python, etc.
  Proto contract:
    service UserService {
    rpc GetUser (UserRequest) returns (UserResponse);
    }
    message UserRequest { int32 id = 1; }
    message UserResponse { string name = 1; string email = 2; }
  Best for: internal service-to-service calls where performance matters
```

**CS lens:** REST, GraphQL, and gRPC occupy different positions on the **server-client coupling** spectrum. REST couples clients to URL structure and response shape. GraphQL decouples clients from response shape but couples them to a schema. gRPC couples clients tightly to a proto definition, but the code generation makes that coupling explicit and type-checked. More coupling = less flexibility; less coupling = more complexity. Choose based on who your clients are and how they change.

```check
A response field `createdAt` is added to `GET /users`. Is that a breaking change?
- [x] No: well-behaved clients ignore fields they don't know, so adding is safe :: Removing or renaming a field is what breaks them.
- [ ] Yes, every change is breaking :: Then no API could ever evolve without a new version.
- [ ] Only for mobile clients :: The rule is the same for every client.
```

```check
A request field `phone` changes from optional to required. Why is that breaking?
- [ ] It isn't; the server just validates more :: Existing clients don't send it, so their working requests start failing.
- [x] Requests that worked yesterday (without `phone`) are rejected today :: Request rules can be relaxed safely, never tightened.
- [ ] Because the field name changed :: The name didn't change.
```

## API Versioning and Evolution

```javascript
// Demonstrating backwards-compatible vs breaking changes:
function demonstrateEvolution() {
  const v1Response = {
    id: 1,
    name: 'Alice',
    email: 'alice@example.com',
  }

  // v2: BACKWARDS COMPATIBLE — added optional field
  const v2Response = {
    id: 1,
    name: 'Alice',
    email: 'alice@example.com',
    createdAt: '2024-01-15T10:00:00Z',  // NEW — old clients ignore this
  }

  // v3: BREAKING — removed field, renamed field
  const v3Response = {
    id: 1,
    fullName: 'Alice Smith',  // RENAMED from 'name' — breaks callers using name
    // email removed — breaks callers using email
  }

  function checkCompatibility(old, next, label) {
    const oldKeys = new Set(Object.keys(old))
    const newKeys = new Set(Object.keys(next))

    const removed = [...oldKeys].filter(k => !newKeys.has(k))
    const added   = [...newKeys].filter(k => !oldKeys.has(k))

    const breaking = removed.length > 0
    console.log(`\n${label}: ${breaking ? 'BREAKING' : 'compatible'}`)
    if (removed.length) console.log(`  Removed fields: ${removed.join(', ')} ← callers using these will break`)
    if (added.length)   console.log(`  Added fields: ${added.join(', ')} ← callers ignore these safely`)
  }

  checkCompatibility(v1Response, v2Response, 'v1 → v2')
  checkCompatibility(v1Response, v3Response, 'v1 → v3')
}

demonstrateEvolution()
```

```output
v1 → v2: compatible
  Added fields: createdAt ← callers ignore these safely

v1 → v3: BREAKING
  Removed fields: name, email ← callers using these will break
  Added fields: fullName ← callers ignore these safely
```

**SE lens:** The rule for public APIs: **only additive changes are backwards compatible**. Add fields; never remove. Add endpoints; never remove. Add optional parameters; never make optional parameters required. When you must break an API, version it (`/v2/`) and maintain the old version long enough for all callers to migrate. At large companies, old API versions are maintained for years.

## Challenge: api_compatibility_checker

Compare two versions of an API description and decide whether old clients still work. `createApiCompatibilityChecker()` returns `{ check }`.

Each spec is `{ endpoints: [{ method, path, request, response }] }`, where `request` maps field names to `'required'` or `'optional'` (it may be missing: no fields) and `response` lists the fields returned. An endpoint's key is `'<METHOD> <path>'`, with the method upper-cased.

`check(oldSpec, newSpec)` returns `{ compatible, breakingChanges, addedFeatures, bump }`. Go through the **old** endpoints in order. For each one:

- Missing from the new spec: breaking, `'removed endpoint GET /users'`.
- Otherwise:
  - each old response field that's gone: breaking, `'GET /users: removed response field email'`;
  - each new response field: added, `'GET /users: added response field createdAt'`;
  - then, in the new request's field order:
    - a new required field: breaking, `'POST /users: added required request field phone'`;
    - a new optional one: added, `'POST /users: added optional request field nickname'`;
    - optional becoming required: breaking, `'POST /users: request field phone is now required'`.

Then each new endpoint, in the new spec's order: added, `'added endpoint DELETE /users/:id'`.

`compatible` is true when there are no breaking changes. `bump` is the semantic-version part to raise: `'major'` for breaking changes, else `'minor'` for additions, else `'patch'`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Index the new endpoints: `new Map(newSpec.endpoints.map((e) => [keyOf(e), e]))`, with `keyOf = (e) => `${e.method.toUpperCase()} ${e.path}``.
---
Use `old.request ?? {}` and `Object.hasOwn` when comparing request fields.
---
The response lists are arrays: `!next.response.includes(field)` finds removals, and the reverse finds additions.
```

```challenge javascript
function createApiCompatibilityChecker() {
  return {
    check(oldSpec, newSpec) {
      return { compatible: true, breakingChanges: [], addedFeatures: [], bump: 'patch' }
    },
  }
}
```

```test
const checker = createApiCompatibilityChecker()
const v1 = { endpoints: [{ method: 'GET', path: '/users', response: ['id', 'name', 'email'] }, { method: 'POST', path: '/users', request: { name: 'required', phone: 'optional' }, response: ['id'] }] }
const v2 = { endpoints: [{ method: 'get', path: '/users', response: ['id', 'name', 'email', 'createdAt'] }, { method: 'POST', path: '/users', request: { name: 'required', phone: 'optional', nickname: 'optional' }, response: ['id'] }, { method: 'DELETE', path: '/users/:id', response: [] }] }
const r1 = checker.check(v1, v2)
assert r1.compatible === true && r1.bump === 'minor' && r1.addedFeatures.join(' | ') === 'GET /users: added response field createdAt | POST /users: added optional request field nickname | added endpoint DELETE /users/:id'
const v3 = { endpoints: [{ method: 'GET', path: '/users', response: ['id', 'name'] }, { method: 'POST', path: '/users', request: { name: 'required', phone: 'required', referrer: 'required' }, response: ['id'] }] }
const r2 = checker.check(v1, v3)
assert r2.compatible === false && r2.bump === 'major' && r2.breakingChanges.join(' | ') === 'GET /users: removed response field email | POST /users: request field phone is now required | POST /users: added required request field referrer'
const r3 = checker.check(v1, { endpoints: [v1.endpoints[1]] })
assert r3.breakingChanges.join() === 'removed endpoint GET /users' && r3.addedFeatures.length === 0 && checker.check(v1, { endpoints: [{ method: 'GET', path: '/users', response: ['id', 'name', 'createdAt'] }, v1.endpoints[1]] }).bump === 'major'
const same = checker.check(v1, v1)
assert same.compatible === true && same.bump === 'patch' && same.breakingChanges.length === 0 && same.addedFeatures.length === 0
assert checker.check(v1, { endpoints: [v1.endpoints[0], { method: 'POST', path: '/users', request: { name: 'optional' }, response: ['id'] }] }).bump === 'patch'
```

```solution
function createApiCompatibilityChecker() {
  const keyOf = (endpoint) => `${endpoint.method.toUpperCase()} ${endpoint.path}`

  return {
    check(oldSpec, newSpec) {
      const breakingChanges = []
      const addedFeatures = []
      const newByKey = new Map(newSpec.endpoints.map((endpoint) => [keyOf(endpoint), endpoint]))
      const oldKeys = new Set(oldSpec.endpoints.map(keyOf))

      for (const old of oldSpec.endpoints) {
        const key = keyOf(old)
        const next = newByKey.get(key)
        if (!next) {
          breakingChanges.push(`removed endpoint ${key}`)
          continue
        }
        for (const field of old.response) {
          if (!next.response.includes(field)) breakingChanges.push(`${key}: removed response field ${field}`)
        }
        for (const field of next.response) {
          if (!old.response.includes(field)) addedFeatures.push(`${key}: added response field ${field}`)
        }
        const oldRequest = old.request ?? {}
        for (const [field, rule] of Object.entries(next.request ?? {})) {
          if (!Object.hasOwn(oldRequest, field)) {
            if (rule === 'required') breakingChanges.push(`${key}: added required request field ${field}`)
            else addedFeatures.push(`${key}: added optional request field ${field}`)
          } else if (oldRequest[field] === 'optional' && rule === 'required') {
            breakingChanges.push(`${key}: request field ${field} is now required`)
          }
        }
      }

      for (const endpoint of newSpec.endpoints) {
        if (!oldKeys.has(keyOf(endpoint))) addedFeatures.push(`added endpoint ${keyOf(endpoint)}`)
      }

      const bump = breakingChanges.length > 0 ? 'major' : addedFeatures.length > 0 ? 'minor' : 'patch'
      return { compatible: breakingChanges.length === 0, breakingChanges, addedFeatures, bump }
    },
  }
}
```

## Challenge: deprecation_policy

Retiring an endpoint politely: announce it with headers well before it disappears, then answer `410 Gone`. Write `deprecationResponse(deprecations, request, now)`:

- `deprecations` is a list of `{ method, path, deprecatedAt, sunsetAt, successor }` (dates as ISO strings; `successor` may be missing). `request` is `{ method, path }` (the method in any case). `now` is milliseconds.
- Not in the list, or `now` is before `deprecatedAt`: `{ status: null, headers: {} }`. `null` means "let the normal handler answer".
- Deprecated but before the sunset: `{ status: null, headers }`, the handler still answers but with these headers added:
  - `Deprecation`: `@` followed by the deprecation time in whole Unix seconds, e.g. `'@1767225600'` (RFC 9745);
  - `Sunset`: the sunset time as an HTTP date, which is what `Date.prototype.toUTCString()` produces (RFC 8594);
  - `Link`: `'<successor>; rel="successor-version"'`, only when there is a successor.
- At or after the sunset: `{ status: 410, headers, body: { error: { code: 'GONE', message } } }` with the same headers, and the message `'GET /v1/users was retired; use /v2/users'`, or just `'GET /v1/users was retired'` without a successor.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Find the entry with `request.method.toUpperCase()` and the path. `Date.parse` turns the ISO strings into milliseconds.
---
`Math.floor(Date.parse(entry.deprecatedAt) / 1000)` gives Unix seconds; `new Date(entry.sunsetAt).toUTCString()` gives the HTTP date.
---
Build the headers once, then decide between `null` and 410 by comparing `now` with the sunset.
```

```challenge javascript
function deprecationResponse(deprecations, request, now) {
  // { status: null | 410, headers, body? }
}
```

```test
const deprecations = [{ method: 'GET', path: '/v1/users', deprecatedAt: '2026-01-01T00:00:00Z', sunsetAt: '2026-07-01T00:00:00Z', successor: '/v2/users' }, { method: 'POST', path: '/v1/login', deprecatedAt: '2026-01-01T00:00:00Z', sunsetAt: '2026-03-01T00:00:00Z' }]
const during = deprecationResponse(deprecations, { method: 'get', path: '/v1/users' }, Date.parse('2026-02-01T00:00:00Z'))
assert during.status === null && during.headers.Deprecation === '@1767225600' && during.headers.Sunset === 'Wed, 01 Jul 2026 00:00:00 GMT' && during.headers.Link === '</v2/users>; rel="successor-version"'
const gone = deprecationResponse(deprecations, { method: 'GET', path: '/v1/users' }, Date.parse('2026-07-01T00:00:00Z'))
assert gone.status === 410 && gone.body.error.code === 'GONE' && gone.body.error.message === 'GET /v1/users was retired; use /v2/users' && gone.headers.Sunset === 'Wed, 01 Jul 2026 00:00:00 GMT'
const login = deprecationResponse(deprecations, { method: 'POST', path: '/v1/login' }, Date.parse('2026-05-01T00:00:00Z'))
assert login.status === 410 && login.body.error.message === 'POST /v1/login was retired' && !('Link' in login.headers)
assert deprecationResponse(deprecations, { method: 'GET', path: '/v2/users' }, Date.parse('2026-02-01T00:00:00Z')).status === null && Object.keys(deprecationResponse(deprecations, { method: 'GET', path: '/v2/users' }, Date.parse('2026-02-01T00:00:00Z')).headers).length === 0
const early = deprecationResponse(deprecations, { method: 'GET', path: '/v1/users' }, Date.parse('2025-12-31T23:59:59Z'))
assert early.status === null && Object.keys(early.headers).length === 0 && deprecationResponse(deprecations, { method: 'DELETE', path: '/v1/users' }, Date.parse('2026-08-01T00:00:00Z')).status === null
```

```solution
function deprecationResponse(deprecations, request, now) {
  const entry = deprecations.find((d) => d.method === request.method.toUpperCase() && d.path === request.path)
  if (!entry || now < Date.parse(entry.deprecatedAt)) return { status: null, headers: {} }

  const headers = {
    Deprecation: `@${Math.floor(Date.parse(entry.deprecatedAt) / 1000)}`,
    Sunset: new Date(entry.sunsetAt).toUTCString(),
  }
  if (entry.successor) headers.Link = `<${entry.successor}>; rel="successor-version"`

  if (now < Date.parse(entry.sunsetAt)) return { status: null, headers }
  const retired = `${entry.method} ${entry.path} was retired`
  const message = entry.successor ? `${retired}; use ${entry.successor}` : retired
  return { status: 410, headers, body: { error: { code: 'GONE', message } } }
}
```

## Challenge: select_fields

GraphQL's answer to over-fetching is letting the client name the fields it wants. Write that idea for any JSON: `selectFields(data, selection)`, where `selection` looks like `'id,name,orders{id,total},address{city}'`.

- Fields are names (letters, digits, `_`, not starting with a digit) separated by commas; a field may have a nested selection in `{ }`. Whitespace anywhere is ignored.
- A syntax error throws `Error('Unexpected character at <index>')`, the index in the selection with whitespace removed: `'id,,name'` fails at 3, `'orders{}'` at 7, `''` at 0.
- The result has only the selected fields, in the selection's order. A nested selection applies to an object, or to **each item** of an array. A `null` value stays `null`. A field without a nested selection is copied as it is.
- A field the data doesn't have (as its own property) throws `Error('Unknown field: <path>')`, with a dotted path: `'orders.price'`. Selecting inside a value that isn't an object counts as unknown too.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Parse first, into a tree like `{ id: true, orders: { id: true, total: true } }`. A recursive `parseList()` reads a name with a regex, then an optional `{ ... }` by calling itself, then a comma or the end.
---
Keep a shared index `i`. Before reading a name, try `/^[A-Za-z_][A-Za-z0-9_]*/.exec(text.slice(i))`; no match means a syntax error at `i`.
---
Apply the tree recursively: arrays map over their items; for objects check `Object.hasOwn(value, field)` and build the path as you go down.
```

```challenge javascript
function selectFields(data, selection) {
  // only the selected fields
}
```

```test
const errorOf = (fn) => { try { fn(); return 'no error' } catch (error) { return error.message } }
const user = { id: 7, name: 'Ada', email: 'ada@example.com', address: { city: 'London', street: '1 High St' }, orders: [{ id: 1, total: 30, items: 3 }, { id: 2, total: 12, items: 1 }], manager: null }
const out = selectFields(user, 'id, name, orders { id, total }, address{city}')
assert JSON.stringify(out) === '{"id":7,"name":"Ada","orders":[{"id":1,"total":30},{"id":2,"total":12}],"address":{"city":"London"}}'
assert selectFields(user, 'manager{name}').manager === null && selectFields(user, 'address').address.street === '1 High St' && selectFields([user, { ...user, id: 8 }], 'id').map((u) => u.id).join() === '7,8'
assert errorOf(() => selectFields(user, 'orders{price}')) === 'Unknown field: orders.price' && errorOf(() => selectFields(user, 'id{x}')) === 'Unknown field: id.x' && errorOf(() => selectFields(user, 'constructor')) === 'Unknown field: constructor'
assert errorOf(() => selectFields(user, 'id,,name')) === 'Unexpected character at 3' && errorOf(() => selectFields(user, 'orders{}')) === 'Unexpected character at 7' && errorOf(() => selectFields(user, '')) === 'Unexpected character at 0'
assert errorOf(() => selectFields(user, 'orders{id')) === 'Unexpected character at 9' && errorOf(() => selectFields(user, 'id}')) === 'Unexpected character at 2' && errorOf(() => selectFields(user, '9lives')) === 'Unexpected character at 0'
```

```solution
function parseSelection(raw) {
  const text = raw.replace(/\s+/g, '')
  let i = 0
  const fail = () => {
    throw new Error(`Unexpected character at ${i}`)
  }

  function parseList() {
    const fields = {}
    for (;;) {
      const name = /^[A-Za-z_][A-Za-z0-9_]*/.exec(text.slice(i))
      if (!name) fail()
      i += name[0].length
      let nested = true
      if (text[i] === '{') {
        i++
        nested = parseList()
        if (text[i] !== '}') fail()
        i++
      }
      fields[name[0]] = nested
      if (text[i] !== ',') return fields
      i++
    }
  }

  const tree = parseList()
  if (i !== text.length) fail()
  return tree
}

function applySelection(value, tree, path) {
  if (Array.isArray(value)) return value.map((item) => applySelection(item, tree, path))
  const result = {}
  for (const [field, nested] of Object.entries(tree)) {
    if (value === null || typeof value !== 'object' || !Object.hasOwn(value, field)) throw new Error(`Unknown field: ${path}${field}`)
    const inner = value[field]
    result[field] = nested === true || inner === null ? inner : applySelection(inner, nested, `${path}${field}.`)
  }
  return result
}

function selectFields(data, selection) {
  return applySelection(data, parseSelection(selection), '')
}
```
