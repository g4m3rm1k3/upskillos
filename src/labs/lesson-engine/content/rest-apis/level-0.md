---
series: rest-apis
level: 0
title: What REST Is
lang: javascript
---

# What REST Is

REST (Representational State Transfer) is an architectural style for building distributed systems over HTTP. It is not a standard or a protocol — it is a set of constraints that, when followed, produce APIs that are predictable, scalable, and easy to use.

REST was defined by Roy Fielding in his 2000 PhD dissertation. The constraints he described emerged from the design principles behind the web itself: the same reasons a web page is cacheable, addressable by URL, and stateless are the reasons a well-designed REST API behaves the same way. By the end of this lesson you will understand the six REST constraints, how HTTP maps onto them, and how to recognise a well-designed REST API.

## The six REST constraints

```text
REST CONSTRAINT         WHAT IT MEANS                          WHY IT MATTERS
──────────────────────────────────────────────────────────────────────────────
1. Client-Server        Client and server are separate.         Each can evolve independently.
                        Client handles UI; server handles data.  Browser talks to any server.

2. Stateless            Every request contains all the          Servers don't keep session memory.
                        information needed to complete it.       Any server can handle any request.
                        Server holds no session state.           Load balancers can route freely.

3. Cacheable            Responses must declare whether they     Clients and proxies can cache.
                        can be cached. GET /users is cacheable.  Reduces server load, improves speed.
                        POST /users is not.

4. Uniform Interface    All interactions use the same           API surface is predictable.
                        interface: URLs, HTTP methods,           Any client can use any REST API
                        status codes, headers.                   with the same mental model.

5. Layered System       The client cannot tell if it is         Intermediaries (load balancers,
                        talking to the real server or a          CDNs, API gateways) are invisible.
                        proxy/cache/load balancer.

6. Code on Demand       (Optional) Server can send executable   Used for: JS scripts delivered by
                        code to the client.                      a web server. Rarely used in APIs.
```

The most important constraints for API design are **Stateless** and **Uniform Interface**. These two together are what make REST APIs universally understandable and horizontally scalable.

**CS lens:** The stateless constraint is an example of **shared-nothing architecture** — each request is self-contained and carries its full context. This is the same principle behind functional programming (pure functions with no side effects on external state), DNS (each query is independent), and UDP (each packet is independent). Shared-nothing systems are easier to reason about, test, and scale horizontally because there are no hidden state dependencies between requests.

## HTTP as the transport

REST is most commonly implemented over HTTP. HTTP provides the building blocks that REST's uniform interface needs:

```text
HTTP ELEMENT        REST USAGE
──────────────────────────────────────────────────────────────
Methods (verbs)     GET, POST, PUT, PATCH, DELETE → the action
URLs (resources)    /users/42, /orders/99/items → what is being acted on
Status codes        200, 201, 404, 422 → the outcome
Headers             Content-Type, Authorization, Cache-Control → metadata
Body                JSON payload → the data (in POST, PUT, PATCH responses)
```

```text
HTTP METHODS — SAFE AND IDEMPOTENT:

  SAFE:       Does not change server state. Can be called freely.
    → GET, HEAD, OPTIONS

  IDEMPOTENT: Calling it N times produces the same result as calling it once.
    → GET, PUT, DELETE (also safe: GET)
    → POST is NOT idempotent: POST /orders creates a new order each time
    → PATCH is NOT guaranteed idempotent: depends on the operation

  WHY IDEMPOTENCE MATTERS:
    If a client sends a DELETE /users/42 and doesn't get a response (network timeout),
    it can safely retry. The second DELETE is a no-op — the user is already deleted.
    If a client sends POST /orders and doesn't get a response, retrying creates a
    duplicate order. POST requires deduplication logic (idempotency keys).
```

## Resources and URLs

In REST, everything is a **resource**. A resource is a noun — a thing that can be named and addressed. The URL is the resource's address.

```text
RESOURCE DESIGN RULES:

  NOUNS, not verbs:
    ✓ /users           (a collection)
    ✓ /users/42        (a specific user)
    ✓ /users/42/orders (the orders that belong to user 42)
    ✗ /getUser         (verb — not REST)
    ✗ /createOrder     (verb — not REST)
    ✗ /deleteUser?id=42 (verb in URL — not REST)

  PLURAL nouns for collections:
    ✓ /users, /orders, /products
    ✗ /user, /order, /product

  HIERARCHICAL for nested resources:
    ✓ /users/42/orders     (orders belonging to user 42)
    ✓ /orders/99/items     (items in order 99)
    ✗ /getUserOrders?userId=42  (not REST)

  FILTERS as query parameters:
    ✓ GET /users?role=admin&status=active
    ✓ GET /orders?from=2026-01-01&to=2026-06-30
    ✓ GET /products?category=electronics&sort=price&order=asc
```

```check
Which of these is a REST-style URL for "the comments on post 7"?
- [x] `GET /posts/7/comments` :: A noun path for the collection, nested under its parent; the method says what to do.
- [ ] `GET /getCommentsForPost?id=7` :: A verb in the path is RPC style; the HTTP method already is the verb.
- [ ] `POST /posts/7/comments/list` :: Reading is a GET, and `list` is a verb again.
```

```check
Statelessness means each request carries everything the server needs. Which design breaks it?
- [ ] Sending a bearer token with every request :: That's exactly how a stateless request identifies itself.
- [x] `POST /next-page` that returns the page after "whatever you asked for last", remembered by the server :: The server is keeping per-client conversation state; put the cursor in the request instead.
- [ ] Storing users in a database :: Resource state on the server is fine; statelessness is about the conversation.
```

## CRUD mapped to HTTP

The four basic data operations (Create, Read, Update, Delete) map directly to HTTP methods:

```text
OPERATION   METHOD   URL                BODY            RESPONSE
──────────────────────────────────────────────────────────────────────
Create      POST     /users             { name, email } 201 Created + { id, name, email }
Read all    GET      /users             —               200 OK + [{ id, name, email }, ...]
Read one    GET      /users/42          —               200 OK + { id, name, email }
Update full PUT      /users/42          { name, email } 200 OK + { id, name, email }
Update part PATCH    /users/42          { name }        200 OK + { id, name, email }
Delete      DELETE   /users/42          —               204 No Content

PUT vs PATCH:
  PUT:   Replace the entire resource. Requires the full representation.
         If you omit email in PUT /users/42, email is cleared.
  PATCH: Modify specific fields. Omitted fields are unchanged.
         PATCH /users/42 { name: 'Alice' } only changes the name.

  Use PUT when replacing the whole resource.
  Use PATCH when updating specific fields.
```

**SE lens:** The URL-to-resource mapping is an application of **uniform naming** — a single addressing scheme that applies everywhere. Just as a file system uses `/path/to/file` to address any file, REST uses `/resource/id/sub-resource` to address any data. This uniformity is what makes REST discoverable: a developer who has never seen your API before can guess that `/users/42/orders` returns the orders for user 42, because the pattern is consistent.

**Common mistakes:**
- Verbs in URLs — `/api/getUser`, `/api/createOrder`, `/api/deleteProduct?id=42`. These indicate the developer is thinking about functions, not resources. The HTTP method already carries the verb; the URL carries only the noun (the resource address).
- Inconsistent pluralisation — mixing `/user` and `/products`. Stick to plural nouns throughout.
- Using POST for everything — some APIs use POST for all operations to avoid dealing with the HTTP method. This loses idempotence, cacheability, and the semantic clarity that makes HTTP useful.

**Debug tip:** To inspect what HTTP method and URL an API call is making, open browser DevTools → Network tab → click the request → look at "Method" and "Request URL". For backend development, `curl -v https://api.example.com/users/42` shows the full HTTP conversation including method, headers, response headers, and body. The `-v` flag makes curl verbose.

## Challenge: restDesign

Generate the standard endpoint table for a resource. Write `designEndpoints(resource, options)`:

- `resource` is a singular camelCase name: `'user'`, `'orderItem'`, `'category'`.
- Its path segment is kebab-case and plural: `orderItem` → `order-items`. Plurals: a consonant + `y` becomes `ies` (`category` → `categories`, but `key` → `keys`); a name ending in `s`, `x`, `ch` or `sh` adds `es` (`address` → `addresses`); otherwise add `s`.
- `options.parent` nests the collection under one parent: `designEndpoints('orderItem', { parent: 'order' })` uses `/orders/:orderId/order-items`.
- Return six endpoints, in this order, each `{ action, method, path, status }`:
  `list` GET collection 200, `create` POST collection 201, `read` GET item 200, `replace` PUT item 200, `update` PATCH item 200, `delete` DELETE item 204. The item path is the collection path plus `/:id`.
- `options.readOnly: true` keeps only the two GET endpoints.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Write a helper `toPathSegment(name)`: first kebab-case with `name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()`, then pluralise.
---
Test the plural rules in order: `/[^aeiou]y$/` for `ies`, `/(s|x|ch|sh)$/` for `es`.
---
Build `base` (with the parent prefix if there is one) and `item = `${base}/:id``, then write the six objects out as an array and `filter` for `readOnly`.
```

```challenge javascript
function designEndpoints(resource, options = {}) {
  // six { action, method, path, status } objects
}
```

```test
const users = designEndpoints('user')
assert users.length === 6 && users.map((e) => e.action).join() === 'list,create,read,replace,update,delete' && users.map((e) => e.method).join() === 'GET,POST,GET,PUT,PATCH,DELETE'
assert users[0].path === '/users' && users[2].path === '/users/:id' && users.map((e) => e.status).join() === '200,201,200,200,200,204'
const items = designEndpoints('orderItem', { parent: 'order' })
assert items[0].path === '/orders/:orderId/order-items' && items[5].path === '/orders/:orderId/order-items/:id'
assert designEndpoints('category')[0].path === '/categories' && designEndpoints('key')[0].path === '/keys' && designEndpoints('address')[0].path === '/addresses' && designEndpoints('batch')[0].path === '/batches'
const reports = designEndpoints('salesReport', { readOnly: true, parent: 'company' })
assert reports.length === 2 && reports.every((e) => e.method === 'GET') && reports[1].path === '/companies/:companyId/sales-reports/:id'
```

```solution
function toPathSegment(name) {
  const kebab = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
  if (/[^aeiou]y$/.test(kebab)) return kebab.slice(0, -1) + 'ies'
  if (/(s|x|ch|sh)$/.test(kebab)) return kebab + 'es'
  return kebab + 's'
}

function designEndpoints(resource, options = {}) {
  const { parent = null, readOnly = false } = options
  const prefix = parent ? `/${toPathSegment(parent)}/:${parent}Id` : ''
  const base = `${prefix}/${toPathSegment(resource)}`
  const item = `${base}/:id`
  const endpoints = [
    { action: 'list', method: 'GET', path: base, status: 200 },
    { action: 'create', method: 'POST', path: base, status: 201 },
    { action: 'read', method: 'GET', path: item, status: 200 },
    { action: 'replace', method: 'PUT', path: item, status: 200 },
    { action: 'update', method: 'PATCH', path: item, status: 200 },
    { action: 'delete', method: 'DELETE', path: item, status: 204 },
  ]
  return readOnly ? endpoints.filter((endpoint) => endpoint.method === 'GET') : endpoints
}
```

## Challenge: route_matcher

Every REST framework starts with a router: given a method and a URL, find the handler and pull out the path parameters. Write `createRouter()`, returning `{ add, resolve }`:

- `add(method, pattern, name)` registers a route; patterns look like `/users/:id/orders/:orderId`.
- `resolve(method, url)` returns `{ status: 200, name, params }`. The query string is ignored, a trailing slash doesn't matter, methods are case-insensitive, and parameter values are URL-decoded (`a%20b` → `a b`).
- When several routes match, the one with more **literal** segments wins, whatever the order they were added: `/users/me` beats `/users/:id`.
- If the path matches some route but not with this method: `{ status: 405, allow }`, where `allow` lists the methods that do match, in the order added, without repeats, joined by `', '`. That's what the `Allow` header of a real 405 carries.
- A parameter that can't be decoded (`%E0`): `{ status: 400 }`. No route at all: `{ status: 404 }`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Split paths with `path.split('/').filter(Boolean)`, which also removes the trailing slash. Cut the query string first: `url.split('?')[0]`.
---
A helper `matchParts(patternParts, parts)` returns the params object or `null`. Compare lengths first; `:name` segments capture, others must be equal.
---
Loop over all routes: remember the best same-method match (count literal segments for its score) and collect the methods of other matches for the 405. Wrap `decodeURIComponent` in `try`/`catch` for the 400.
```

```challenge javascript
function createRouter() {
  // return { add(method, pattern, name), resolve(method, url) }
}
```

```test
const router = createRouter()
router.add('GET', '/users', 'listUsers'); router.add('POST', '/users', 'createUser'); router.add('GET', '/users/:id', 'getUser'); router.add('DELETE', '/users/:id', 'deleteUser'); router.add('GET', '/users/me', 'getMe'); router.add('GET', '/users/:userId/orders/:orderId', 'getOrder')
const hit = router.resolve('GET', '/users/42?expand=orders')
assert hit.status === 200 && hit.name === 'getUser' && hit.params.id === '42'
assert router.resolve('get', '/users/me').name === 'getMe' && router.resolve('GET', '/users/').name === 'listUsers' && router.resolve('GET', '/users/me').params.id === undefined
const nested = router.resolve('GET', '/users/7/orders/a%20b')
assert nested.name === 'getOrder' && nested.params.userId === '7' && nested.params.orderId === 'a b'
assert router.resolve('PUT', '/users/42').status === 405 && router.resolve('PUT', '/users/42').allow === 'GET, DELETE' && router.resolve('PATCH', '/users').allow === 'GET, POST' && router.resolve('PUT', '/users/me').allow === 'GET, DELETE'
assert router.resolve('GET', '/products').status === 404 && router.resolve('GET', '/users/1/2').status === 404 && router.resolve('GET', '/users/%E0').status === 400
```

```solution
const splitPath = (path) => path.split('/').filter(Boolean)

function matchParts(patternParts, parts) {
  if (patternParts.length !== parts.length) return null
  const params = {}
  for (let i = 0; i < parts.length; i++) {
    if (patternParts[i].startsWith(':')) params[patternParts[i].slice(1)] = decodeURIComponent(parts[i])
    else if (patternParts[i] !== parts[i]) return null
  }
  return params
}

function createRouter() {
  const routes = []

  return {
    add(method, pattern, name) {
      const parts = splitPath(pattern)
      routes.push({ method: method.toUpperCase(), parts, name, literals: parts.filter((part) => !part.startsWith(':')).length })
    },
    resolve(method, url) {
      const wanted = method.toUpperCase()
      const parts = splitPath(url.split('?')[0])
      let best = null
      const allowed = []
      try {
        for (const route of routes) {
          const params = matchParts(route.parts, parts)
          if (!params) continue
          if (route.method !== wanted) {
            if (!allowed.includes(route.method)) allowed.push(route.method)
          } else if (!best || route.literals > best.route.literals) {
            best = { route, params }
          }
        }
      } catch {
        return { status: 400 }
      }
      if (best) return { status: 200, name: best.route.name, params: best.params }
      if (allowed.length > 0) return { status: 405, allow: allowed.join(', ') }
      return { status: 404 }
    },
  }
}
```
