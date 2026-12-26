---
series: backend-fundamentals
level: 1
title: Express.js and Routing
lang: javascript
---

# Express.js and Routing

The notes server from the last level had four routes, and half of its lines were about paths, JSON and status codes. With forty routes you'd have written a framework by accident.

**Express** is that framework, and a small one. It adds two ideas to Node's server:

- **Routing**: a table from method and path to a function.
- **Middleware**: functions that every request passes through on its way.

The lessons use Express 5. By the end of this one you will have built a small API with both ideas, and you'll know what happens to a request at every step.

## The same server, as a table

```javascript
const express = require('express')
const request = require('supertest')

const app = express()

app.get('/courses', (req, res) => {
  res.json([{ id: 1, title: 'SQL' }, { id: 2, title: 'CSS' }])
})
app.post('/courses', (req, res) => {
  res.status(201).json({ id: 3 })
})

for (const [method, path] of [['get', '/courses'], ['post', '/courses'], ['delete', '/courses'], ['get', '/nowhere']]) {
  const answer = await request(app)[method](path)
  console.log(method, path, '->', answer.status, answer.type)
}
```

```output
get /courses -> 200 application/json
post /courses -> 201 application/json
delete /courses -> 404 text/html
get /nowhere -> 404 text/html
```

`res.json(data)` turns the data into text, sets the content type, and sends it. `res.status(201)` returns `res`, so the two can be chained.

You didn't write anything for the last two requests. When nothing in the table fits, Express answers 404 with a small HTML page. An API's clients expect JSON, so you'll replace that page soon.

On your computer you'd end the file with `app.listen(3000)`.

## Three places for data

```javascript
const express = require('express')
const request = require('supertest')

const app = express()
app.use(express.json())

app.get('/courses/:id', (req, res) => {
  res.json({ params: { ...req.params }, query: { ...req.query } })
})
app.post('/courses', (req, res) => {
  res.status(201).json({ body: req.body })
})

console.log((await request(app).get('/courses/42?lang=en&tag=a&tag=b')).text)
console.log((await request(app).post('/courses').send({ title: 'SQL' })).text)
```

```output
{"params":{"id":"42"},"query":{"lang":"en","tag":["a","b"]}}
{"body":{"title":"SQL"}}
```

| Where | For what | Example |
|---|---|---|
| `req.params` | **which** thing | `/courses/42` |
| `req.query` | **how** to show a list: filter, sort, page | `?lang=en` |
| `req.body` | the data to store | `{"title":"SQL"}` |

Look closely at the types. `'42'` is a string, because everything in an address is text. So `req.params.id === 42` is never true. And `tag` was given twice and became an array, so a query value isn't always a string either.

`express.json()` reads the body for you. Without that line, `req.body` is `undefined`. It only acts if the request says `Content-Type: application/json`, and it answers broken JSON with 400 by itself.

```check
`app.get('/courses/:id', …)` looks for `courses.find((c) => c.id === req.params.id)` and always answers 404. Why?
- [ ] The route comes too late in the file :: Then the function wouldn't run at all, and you'd get Express's own 404.
- [x] `req.params.id` is the string `'42'`, and the ids are numbers :: Convert it once at the top: `const id = Number(req.params.id)`. For `'abc'` that gives `NaN`, which matches nothing.
- [ ] `find` doesn't work on an array of objects :: It does. The comparison is what fails.
```

## Order decides

Express goes through its table **from top to bottom** and takes the first fit. What does the second request get?

```javascript
const express = require('express')
const request = require('supertest')

const app = express()
app.get('/courses/:id', (req, res) => res.send(`course ${req.params.id}`))
app.get('/courses/new', (req, res) => res.send('form for a new course'))

console.log((await request(app).get('/courses/7')).text)
console.log((await request(app).get('/courses/new')).text)
```

```output
course 7
course new
```

`:id` fits any text, `new` included. So put exact paths **above** paths with parameters.

## Middleware: the stations on the way

A **middleware** is a function with three parameters. It can look at the request, add something to it, answer it, or pass it on by calling `next()`:

```javascript
const express = require('express')
const request = require('supertest')

const app = express()

app.use((req, res, next) => {
  console.log(`1 log ${req.method} ${req.path}`)
  next()
})

function requireKey(req, res, next) {
  if (req.get('X-Api-Key') !== 'open-sesame') {
    console.log('2 refused')
    return res.status(401).json({ error: 'Send your key in X-Api-Key' })
  }
  req.customer = 'Ada'
  console.log('2 accepted')
  next()
}

app.get('/public', (req, res) => { console.log('3 public'); res.send('hi') })
app.get('/orders', requireKey, (req, res) => { console.log(`3 orders of ${req.customer}`); res.send('…') })

await request(app).get('/public')
await request(app).get('/orders')
await request(app).get('/orders').set('X-Api-Key', 'open-sesame')
```

```output
1 log GET /public
3 public
1 log GET /orders
2 refused
1 log GET /orders
2 accepted
3 orders of Ada
```

- `app.use(fn)` runs for every request that comes to that point of the table.
- `requireKey` stands in one route, so only that route has it.
- It hands a result on by putting it on `req`. That is the usual way for one station to tell the next something.
- When it refuses, it answers and **returns without `next()`**. The route behind it never runs.

Every request needs exactly one of two things from each function: an answer, or `next()`. Do neither, and the client waits forever. Do both, and the route behind sends a second answer, which gives the error `Cannot set headers after they are sent to the client`.

```check
A colleague moved `app.use(express.json())` to the bottom of the file, "with the other settings". What happens to `POST /courses`?
- [ ] Nothing, because Express collects all middleware first :: There is no such step. The table is used in the order it was written.
- [x] The route runs first and finds `req.body` undefined :: The body would only be read further down, and the request never gets there.
- [ ] Express answers 400 :: That is what `express.json()` does with broken JSON, and here it doesn't run at all.
```

## Routers: a table inside a table

A file with forty routes is hard to find your way around. A **router** is a small app that you hang into the big one at a path:

```javascript
const express = require('express')
const request = require('supertest')

const courses = express.Router()
courses.get('/', (req, res) => res.send(`list, at ${req.baseUrl}`))
courses.get('/:id', (req, res) => res.send(`course ${req.params.id}, at ${req.baseUrl}`))

const app = express()
app.use('/api/courses', courses)
app.use((req, res) => res.status(404).json({ error: 'Not found' }))

for (const path of ['/api/courses', '/api/courses/7', '/courses/7']) {
  const answer = await request(app).get(path)
  console.log(answer.status, answer.text)
}
```

```output
200 list, at /api/courses
200 course 7, at /api/courses
404 {"error":"Not found"}
```

Inside the router, paths start where it was hung in. It doesn't know about `/api/courses`, so you can move it or put it in its own file.

The last line of the table is the JSON answer for "not found". It needs no special feature: a middleware at the very end is only reached when nothing above it answered.

**Common mistakes:**

- **`next()` after an answer.** Write `return res.status(401).json(…)`, so that nothing below it can run.
- **Numbers from the address without `Number(…)`.**
- **`app.use(handler)` without calling the maker.** `express.json` is a function that *makes* middleware, so you need `express.json()`.
- **A 404 handler above the routes.** It then answers everything.

**Debug tip:** when a request gets the wrong answer, put `console.log('here', req.method, req.originalUrl)` as the first line of the middlewares and routes you suspect. The last one that prints is where the request ended.

## Challenge: express_routing

Build a products API with `createApp()`. Every app keeps its own products and starts with `{ id: 1, name: 'lamp', price: 40 }` and `{ id: 2, name: 'desk', price: 250 }`.

- `GET /products`: the list. With `?maxPrice=100`, only products that cost at most that much.
- `GET /products/:id`: one product
- `POST /products` with `{ name, price }`: status 201, the new product with the next free id, and the header `Location: /products/<id>`. Other fields in the body are ignored.
- `PATCH /products/:id`: changes `name`, `price` or both, and returns the product. Other fields in the body, `id` included, are ignored.
- `DELETE /products/:id`: status 204 without a body. Ids are never used again.

An unknown product gives 404 with `{ error: 'Product not found' }`, and any other unknown address gives 404 with `{ error: 'Not found' }`.

**▶ Run Tests** uses your API as a shop would.

```hint
Don't forget `app.use(express.json())` before the routes, and the "Not found" middleware after them.
---
Three routes start by finding a product. Put that in one middleware: `function findProduct(req, res, next)` that sets `req.product` or answers 404. Use it as `app.get('/products/:id', findProduct, …)`.
---
For never repeating an id, keep `let nextId = 3` and count up. For `PATCH`, copy only what you allow: `for (const key of ['name', 'price']) if (key in req.body) req.product[key] = req.body[key]`.
```

```challenge
const express = require('express')
const request = require('supertest')

function createApp() {
  const products = [{ id: 1, name: 'lamp', price: 40 }, { id: 2, name: 'desk', price: 250 }]
  const app = express()

  app.get('/products', (req, res) => res.json(products))

  return app
}
```

```test
const app = createApp(), names = async (path) => (await request(app).get(path)).body.map((p) => p.name).join()
assert (await names('/products')) === 'lamp,desk' && (await names('/products?maxPrice=100')) === 'lamp' && (await names('/products?maxPrice=250')) === 'lamp,desk' && (await names('/products?maxPrice=1')) === ''
const one = await request(app).get('/products/2'), none = await request(app).get('/products/99')
assert one.body.name === 'desk' && none.status === 404 && none.body.error === 'Product not found' && (await request(app).get('/products/abc')).status === 404
const made = await request(app).post('/products').send({ name: 'chair', price: 90 })
assert made.status === 201 && made.headers.location === '/products/3' && JSON.stringify(made.body) === '{"id":3,"name":"chair","price":90}'
const changed = await request(app).patch('/products/3').send({ price: 0, id: 77, color: 'red' })
assert JSON.stringify(changed.body) === '{"id":3,"name":"chair","price":0}' && (await request(app).get('/products/3')).body.price === 0 && (await request(app).patch('/products/9').send({ price: 1 })).status === 404
const gone = await request(app).delete('/products/3'), next = await request(app).post('/products').send({ name: 'sofa', price: 900, id: 1, color: 'red' })
assert gone.status === 204 && gone.text === '' && JSON.stringify(next.body) === '{"id":4,"name":"sofa","price":900}' && (await request(app).delete('/products/3')).status === 404
const lost = await request(app).get('/customers')
assert lost.status === 404 && lost.body.error === 'Not found' && (await request(createApp()).get('/products')).body.length === 2
```

```solution
const express = require('express')
const request = require('supertest')

function createApp() {
  let products = [{ id: 1, name: 'lamp', price: 40 }, { id: 2, name: 'desk', price: 250 }]
  let nextId = 3
  const app = express()
  app.use(express.json())

  function findProduct(req, res, next) {
    req.product = products.find((product) => product.id === Number(req.params.id))
    if (!req.product) return res.status(404).json({ error: 'Product not found' })
    next()
  }

  app.get('/products', (req, res) => {
    const max = req.query.maxPrice === undefined ? Infinity : Number(req.query.maxPrice)
    res.json(products.filter((product) => product.price <= max))
  })
  app.get('/products/:id', findProduct, (req, res) => res.json(req.product))
  app.post('/products', (req, res) => {
    const product = { id: nextId++, name: req.body.name, price: req.body.price }
    products.push(product)
    res.status(201).location(`/products/${product.id}`).json(product)
  })
  app.patch('/products/:id', findProduct, (req, res) => {
    for (const key of ['name', 'price']) if (key in req.body) req.product[key] = req.body[key]
    res.json(req.product)
  })
  app.delete('/products/:id', findProduct, (req, res) => {
    products = products.filter((product) => product !== req.product)
    res.status(204).end()
  })

  app.use((req, res) => res.status(404).json({ error: 'Not found' }))
  return app
}
```

## Challenge: request_log

Every real server writes one line for each request. Write `requestLog({ write, now })`, which returns a middleware:

- When the answer **has been sent**, it calls `write` once with a line such as `GET /orders?page=2 200 12ms`: method, the full address as the client sent it, status, and duration. `now()` returns the time in milliseconds.
- Each request gets an id, so that lines of one request can be found again. If the request has a header `X-Request-Id`, use that; otherwise count up `req-1`, `req-2`, and so on. Put it on `req.id`, and send it back in the header `X-Request-Id`.
- The line ends with the id: `GET /orders?page=2 200 12ms req-1`

It must also work for routes inside a router, for refused requests, and for requests that are being answered at the same time.

**▶ Run Tests** uses it in an app with a router and a slow route.

```hint
You can't write the line at once, because the status isn't known yet. `res.on('finish', () => { … })` runs when the answer has been sent.
---
Take the start time in the middleware itself, `const start = now()`. Each request has its own `start`, so requests at the same time don't disturb each other.
---
Inside a router, `req.url` is shortened. `req.originalUrl` stays as the client sent it.
```

```challenge
const express = require('express')
const request = require('supertest')

function requestLog({ write, now }) {
  return (req, res, next) => {
    write(`${req.method} ${req.url} ${res.statusCode}`)
    next()
  }
}
```

```test
const lines = []; let time = 0
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), app = express()
app.use(requestLog({ write: (line) => lines.push(line), now: () => time }))
const orders = express.Router(); orders.get('/:id', (req, res) => { time += 12; res.json({ id: req.id }) }); app.use('/orders', orders)
app.get('/slow', async (req, res) => { await pause(20); time += 5; res.status(202).send('ok') }); app.get('/no', (req, res) => res.status(403).end())
const first = await request(app).get('/orders/7?full=1'); await pause(5)
assert lines.join('|') === 'GET /orders/7?full=1 200 12ms req-1' && first.body.id === 'req-1' && first.headers['x-request-id'] === 'req-1'
const own = await request(app).get('/no').set('X-Request-Id', 'abc'); await pause(5)
assert own.headers['x-request-id'] === 'abc' && lines[1] === 'GET /no 403 0ms abc'
await request(app).post('/missing'); await pause(5)
assert lines[2] === 'POST /missing 404 0ms req-2'
await Promise.all([request(app).get('/slow'), request(app).get('/orders/8')]); await pause(5)
assert lines.length === 5 && lines[3] === 'GET /orders/8 200 12ms req-4' && lines[4] === 'GET /slow 202 17ms req-3'
```

```solution
const express = require('express')
const request = require('supertest')

function requestLog({ write, now }) {
  let count = 0
  return (req, res, next) => {
    const start = now()
    req.id = req.get('X-Request-Id') ?? `req-${++count}`
    res.set('X-Request-Id', req.id)
    res.on('finish', () => {
      write(`${req.method} ${req.originalUrl} ${res.statusCode} ${now() - start}ms ${req.id}`)
    })
    next()
  }
}
```

## Challenge: admin_router

A team app has public pages, pages for members, and pages for admins. Who somebody is comes from the header `X-User`, which `findUser(name)` turns into `{ name, role }` or `undefined`. (A header like this proves nothing. Level 3 replaces it.)

Write `createApp({ findUser, projects })`. `projects` is an array of `{ id, name, owner }`.

- `GET /`: 200 with `{ hello: 'stranger' }`, or the name of a known user
- everything under `/api` needs a known user, otherwise 401 with `{ error: 'Sign in first' }`
- `GET /api/projects`: the user's own projects, and for an admin all of them
- everything under `/api/admin` needs the role `'admin'`, otherwise 403 with `{ error: 'Admins only' }`
- `GET /api/admin/stats`: `{ projects: <how many>, owners: <how many different owners> }`
- `DELETE /api/admin/projects/:id`: removes it from the array and answers 204, or 404 with `{ error: 'Not found' }`
- unknown addresses: 404 with `{ error: 'Not found' }`, but under `/api` the 401 and 403 rules come first

**▶ Run Tests** visits as a stranger, a member and an admin.

```hint
Three tables: the app, `const api = express.Router()` and `const admin = express.Router()`. Hang `admin` into `api` with `api.use('/admin', admin)`, and `api` into the app with `app.use('/api', api)`.
---
The first middleware of the app sets `req.user = findUser(req.get('X-User'))` for everybody. Then `api.use((req, res, next) => …)` as the first line of the `api` table guards everything in it, and `admin` gets a guard of its own.
---
Different owners: `new Set(projects.map((p) => p.owner)).size`. To remove from the array itself: find the index, then `projects.splice(index, 1)`.
```

```challenge
const express = require('express')
const request = require('supertest')

function createApp({ findUser, projects }) {
  const app = express()

  app.get('/', (req, res) => res.json({ hello: 'stranger' }))
  app.get('/api/projects', (req, res) => res.json(projects))

  return app
}
```

```test
const users = { ada: { name: 'ada', role: 'admin' }, bo: { name: 'bo', role: 'member' } }
const projects = [{ id: 1, name: 'site', owner: 'bo' }, { id: 2, name: 'app', owner: 'ada' }, { id: 3, name: 'logo', owner: 'bo' }]
const app = createApp({ findUser: (name) => users[name], projects }), visit = (method, path, user) => { const r = request(app)[method](path); return user ? r.set('X-User', user) : r }
assert (await visit('get', '/')).body.hello === 'stranger' && (await visit('get', '/', 'bo')).body.hello === 'bo' && (await visit('get', '/', 'nobody')).body.hello === 'stranger'
const stranger = await visit('get', '/api/projects')
assert stranger.status === 401 && stranger.body.error === 'Sign in first' && (await visit('get', '/api/projects', 'nobody')).status === 401 && (await visit('get', '/api/admin/stats')).status === 401 && (await visit('get', '/api/what')).status === 401
assert (await visit('get', '/api/projects', 'bo')).body.map((p) => p.id).join() === '1,3' && (await visit('get', '/api/projects', 'ada')).body.length === 3
const refused = await visit('delete', '/api/admin/projects/1', 'bo')
assert refused.status === 403 && refused.body.error === 'Admins only' && projects.length === 3 && (await visit('get', '/api/admin/what', 'bo')).status === 403
assert JSON.stringify((await visit('get', '/api/admin/stats', 'ada')).body) === '{"projects":3,"owners":2}' && (await visit('delete', '/api/admin/projects/1', 'ada')).status === 204 && projects.map((p) => p.id).join() === '2,3'
const unknown = await visit('delete', '/api/admin/projects/1', 'ada'), lost = await visit('get', '/shop')
assert unknown.status === 404 && unknown.body.error === 'Not found' && lost.status === 404 && lost.body.error === 'Not found' && (await visit('get', '/api/what', 'bo')).body.error === 'Not found'
```

```solution
const express = require('express')
const request = require('supertest')

function createApp({ findUser, projects }) {
  const app = express()
  app.use((req, res, next) => {
    req.user = findUser(req.get('X-User'))
    next()
  })
  app.get('/', (req, res) => res.json({ hello: req.user?.name ?? 'stranger' }))

  const admin = express.Router()
  admin.use((req, res, next) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' })
    next()
  })
  admin.get('/stats', (req, res) => {
    res.json({ projects: projects.length, owners: new Set(projects.map((project) => project.owner)).size })
  })
  admin.delete('/projects/:id', (req, res) => {
    const index = projects.findIndex((project) => project.id === Number(req.params.id))
    if (index === -1) return res.status(404).json({ error: 'Not found' })
    projects.splice(index, 1)
    res.status(204).end()
  })

  const api = express.Router()
  api.use((req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Sign in first' })
    next()
  })
  api.get('/projects', (req, res) => {
    res.json(req.user.role === 'admin' ? projects : projects.filter((project) => project.owner === req.user.name))
  })
  api.use('/admin', admin)

  app.use('/api', api)
  app.use((req, res) => res.status(404).json({ error: 'Not found' }))
  return app
}
```
