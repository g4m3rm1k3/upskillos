---
series: backend-fundamentals
level: 0
title: What Backend Is
lang: javascript
---

# What Backend Is

Open a web shop, change a price in the page with the browser's own tools, and press Buy. Do you get the lamp for 1 cent?

You don't, because the price in your browser is only a copy. The real one is on a computer that belongs to the shop, and that computer decides. It is the **server**. The program that runs there is the **backend**, and the program in your browser is the **frontend**.

The backend exists for the things a browser can't be trusted with or can't do:

- **Own the data.** Everybody has to see the same stock, and it has to be there tomorrow.
- **Enforce the rules.** Anybody can change what runs in their own browser. Nobody outside can change what runs on yours.
- **Keep secrets**, such as the password of the database or the key for the payment service.

By the end of this lesson you will have written a server that answers real requests, and you will know what every part of a request and an answer is for.

## One request, one answer

Browser and server talk in **HTTP**. A client sends a **request**, and the server sends one **response**. The server never starts the conversation.

```text
POST /orders HTTP/1.1                  <- method and path: do what, with what
Host: shop.example                     <- headers: facts about the request
Content-Type: application/json

{"item":"lamp","quantity":2}           <- body: the data

HTTP/1.1 201 Created                   <- status code: how did it go
Location: /orders/17                   <- headers: facts about the answer
Content-Type: application/json

{"id":17,"item":"lamp","quantity":2}   <- body
```

That is all HTTP is: text with a fixed shape. In **Node.js**, which runs JavaScript outside the browser, a server is a function that gets both objects:

```javascript
const http = require('node:http')
const request = require('supertest')

const server = http.createServer((req, res) => {
  console.log(`server: ${req.method} ${req.url}`)
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify({ message: `You asked for ${req.url}` }))
})

const answer = await request(server).get('/lamps')
console.log(`client: ${answer.status} ${answer.headers['content-type']}`)
console.log(answer.body.message)
```

```output
server: GET /lamps
client: 200 application/json
You asked for /lamps
```

- `req` is the request: `req.method`, `req.url`, and `req.headers`, whose names are always in small letters.
- `res` is the answer you are building. `res.end(text)` sends it. Forget that line and the client waits until it gives up.
- `request(server)` sends a request. It comes from **Supertest**, a package that is made for testing servers.

(On your own computer you'd write `server.listen(3000)` and open `http://localhost:3000/lamps`. This page has no network of its own, so the lessons send requests with Supertest. The server code is the same.)

```check
Your handler does its work, but never calls `res.end()`. What does the client see?
- [ ] An empty page with status 200 :: Nothing has been sent, not even a status.
- [x] Nothing: it keeps waiting until it gives up :: The server has no idea that you forgot. "It hangs" almost always means that some path through the code sends no answer.
- [ ] Status 500 :: That needs somebody to send it. No error happened here.
```

## Methods: what the client wants

| Method | Means | Sending it twice |
|---|---|---|
| `GET /orders` | give me the list | changes nothing at all |
| `POST /orders` | make a new one | makes **two** |
| `PUT /orders/17` | replace number 17 with this | same as once |
| `PATCH /orders/17` | change these fields | depends on the change |
| `DELETE /orders/17` | remove it | same as once |

The last column matters more than it seems. Networks lose answers. A client that got no answer doesn't know whether the server did the work. It can safely repeat a `GET`, `PUT` or `DELETE`, because they are **idempotent**: doing them twice leaves the same result as once. After a `POST` it has a problem, and level 10 solves it.

A `GET` must never change data. Search engines, link previews and browsers send `GET` requests on their own, so a link like `/orders/17/delete` will be followed by somebody who didn't mean it.

## Status codes: how it went

The first digit tells who has to act:

| Codes | Meaning | Common ones |
|---|---|---|
| 2xx | it worked | 200 OK, 201 Created, 204 No Content |
| 3xx | look elsewhere | 301 moved for good, 302 for now, 304 you already have it |
| 4xx | **the client** has to change something | 400 malformed, 401 who are you?, 403 not allowed, 404 not there, 409 conflict |
| 5xx | **the server** failed | 500 a bug, 503 not available right now |

Two pairs are easy to mix up. **401** means "I don't know who you are", so signing in may help. **403** means "I know you, and no". And 4xx against 5xx is about blame: retrying a 400 without changing it is pointless, while retrying a 503 a little later is right.

```check
A search for lamps finds nothing. Which answer is right?
- [ ] 404 with an error message :: The address `/lamps?color=green` exists. It leads to a list that happens to be empty.
- [x] 200 with an empty list :: The search worked, and that is its result. `/lamps/99` for a lamp that doesn't exist would be a 404.
- [ ] 200 with `{"error":"nothing found"}` :: Programs look at the status first. They would treat this as a success and try to show a list.
```

## The server forgets

HTTP is **stateless**: each request stands on its own. Whoever sent the last one, the server doesn't connect it with this one. Watch what goes wrong when code pretends otherwise:

```javascript
const http = require('node:http')
const request = require('supertest')

let currentUser = null
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/login/')) currentUser = req.url.slice('/login/'.length)
  res.end(`Hello ${currentUser}`)
})

const ada = request(server)
const bo = request(server)
await ada.get('/login/Ada')
await bo.get('/login/Bo')
console.log('Ada sees:', (await ada.get('/profile')).text)
```

```output
Ada sees: Hello Bo
```

There is one server and one variable, shared by everybody. This is a real kind of bug, and a bad one: one person sees another's account. What belongs to one user has to travel **with each request**, for example in a cookie or a token. Level 3 does this.

## The body arrives later

A request's headers come first, and the body may still be on its way. So reading it takes a loop with `await`:

```javascript
const http = require('node:http')
const request = require('supertest')

const server = http.createServer(async (req, res) => {
  let text = ''
  for await (const chunk of req) text += chunk
  console.log(typeof text, text)

  const order = JSON.parse(text)
  res.statusCode = 201
  res.end(`${order.quantity} x ${order.item}`)
})

const answer = await request(server).post('/orders').send({ item: 'lamp', quantity: 2 })
console.log(answer.status, answer.text)
```

```output
string {"item":"lamp","quantity":2}
201 2 x lamp
```

A large body comes in several pieces, hence the loop. What you get is always **text**, and `JSON.parse` makes data of it. It throws when the text isn't JSON, and a client can send whatever it likes.

## One thread for everybody

Node runs your code on a single thread. While it waits for a database or a file, it serves other people. While it *calculates*, it serves nobody:

```javascript
const http = require('node:http')
const request = require('supertest')

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const server = http.createServer(async (req, res) => {
  if (req.url === '/waiting') await pause(50)
  if (req.url === '/working') { const end = Date.now() + 50; while (Date.now() < end) {} }
  console.log(`answer ${req.url}`)
  res.end()
})

console.log('-- one request waits, one is quick')
await Promise.all([request(server).get('/waiting'), request(server).get('/quick')])
console.log('-- one request works, one is quick')
await Promise.all([request(server).get('/working'), request(server).get('/quick')])
```

```output
-- one request waits, one is quick
answer /quick
answer /waiting
-- one request works, one is quick
answer /working
answer /quick
```

In the first round the quick request overtook the waiting one. In the second it couldn't: the loop held the only thread. With 100 users, one such loop makes all 100 wait. That is why functions whose names end in `Sync`, such as `readFileSync`, don't belong in a request handler.

```check
A report takes 3 seconds of pure calculation. Does putting `async` before the function help the other users?
- [ ] Yes, async code runs in the background :: `async` only allows the function to wait. It doesn't move work anywhere.
- [x] No, because calculating isn't waiting: the thread stays busy :: Such work belongs in a worker thread or another process, or gets done ahead of time.
- [ ] Yes, but only for small reports :: A shorter calculation blocks for a shorter time, with or without `async`.
```

**Common mistakes:**

- **200 for an error.** The client's code checks the status and carries on as if it had worked.
- **A path through the code without an answer**, often an `if` without an `else`.
- **User data in a shared variable.** Two people at the same time, and one sees the other's data.
- **Trusting the browser's checks.** They are there to help honest users. Check everything again on the server.

**Debug tip:** `curl -v http://localhost:3000/lamps` shows the whole conversation: request line, headers, status, body. When the page misbehaves, this tells you at once which side is wrong.

## Challenge: http_server_basics

Write `handler(req, res)` for a plain Node server:

- `GET /`: status 200, `Content-Type: text/plain`, body `Welcome`
- `GET /health`: status 200, `Content-Type: application/json`, body `{"status":"ok"}`
- any other method on these two paths: status 405 with the header `Allow: GET`, and the JSON body `{"error":"Method not allowed"}`
- any other path: status 404 and the JSON body `{"error":"Not found"}`

A query such as `/health?full=1` is still the path `/health`.

**▶ Run Tests** sends requests to a server that uses your handler.

```hint
Take the path without the query first: `const path = req.url.split('?')[0]`.
---
Three answers are JSON, so write a small function: `const json = (status, data) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)) }`.
---
Check the path before the method: unknown path gives 404 whatever the method. Then `if (req.method !== 'GET')` set the `Allow` header and answer 405. Use `return` after each answer.
```

```challenge
const http = require('node:http')
const request = require('supertest')

function handler(req, res) {
  res.statusCode = 200
  res.end('Welcome')
}

const server = http.createServer(handler)
```

```test
const home = await request(server).get('/')
assert home.status === 200 && home.text === 'Welcome' && /^text\/plain/.test(home.headers['content-type'])
const health = await request(server).get('/health')
assert health.status === 200 && health.text === '{"status":"ok"}' && /^application\/json/.test(health.headers['content-type'])
assert (await request(server).get('/health?full=1')).status === 200
const wrong = await request(server).post('/health').send({ a: 1 })
assert wrong.status === 405 && wrong.headers.allow === 'GET' && wrong.body.error === 'Method not allowed' && (await request(server).delete('/')).status === 405
const missing = await request(server).get('/healthy'), posted = await request(server).post('/nowhere')
assert missing.status === 404 && missing.body.error === 'Not found' && posted.status === 404 && posted.headers.allow === undefined
```

```solution
const http = require('node:http')
const request = require('supertest')

function handler(req, res) {
  const path = req.url.split('?')[0]
  const json = (status, data) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(data))
  }

  if (path !== '/' && path !== '/health') return json(404, { error: 'Not found' })
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return json(405, { error: 'Method not allowed' })
  }
  if (path === '/health') return json(200, { status: 'ok' })

  res.statusCode = 200
  res.setHeader('Content-Type', 'text/plain')
  res.end('Welcome')
}

const server = http.createServer(handler)
```

## Challenge: status_for

Choosing the status is a decision with an order. Write `statusFor(facts)`, which returns the right number. `facts` describes one request to one thing, such as an order. Fields that don't apply are missing:

- `method`: `'GET'`, `'POST'`, `'PATCH'` or `'DELETE'`
- `signedIn`: whether we know who is asking
- `allowed`: whether this person may do this
- `exists`: whether the thing in the address exists (not used for `POST`)
- `valid`: whether the body makes sense (only for `POST` and `PATCH`)
- `conflict`: `true` if the change clashes with what is there, such as an email address that is taken

Check in this order: signed in, exists, allowed, valid, conflict. There is one twist: if a thing exists and the person isn't allowed to touch it, answer **404** for `GET`, so that nobody can find out which orders exist. For the other methods answer 403.

A success is 201 for `POST`, 204 for `DELETE`, and 200 for the rest.

**▶ Run Tests** tries many combinations.

```hint
Write one `if` with a `return` for each check, in the given order.
---
A missing field is `undefined`. For `exists`, only `POST` leaves it out, so ask `method !== 'POST' && !exists`. For `valid`, ask only when the method has a body.
---
`if (!facts.allowed) return facts.method === 'GET' ? 404 : 403`. After all the checks: `return { POST: 201, DELETE: 204 }[facts.method] ?? 200`.
```

```challenge
function statusFor(facts) {
  return 200
}
```

```test
const ok = { signedIn: true, allowed: true, exists: true, valid: true }
assert statusFor({ ...ok, method: 'GET' }) === 200 && statusFor({ ...ok, method: 'PATCH' }) === 200 && statusFor({ ...ok, method: 'DELETE' }) === 204 && statusFor({ signedIn: true, allowed: true, valid: true, method: 'POST' }) === 201
assert statusFor({ method: 'GET', signedIn: false, exists: false }) === 401 && statusFor({ ...ok, method: 'POST', signedIn: false, valid: false }) === 401
assert statusFor({ ...ok, method: 'DELETE', exists: false, allowed: false }) === 404 && statusFor({ ...ok, method: 'PATCH', exists: false, valid: false }) === 404
assert statusFor({ ...ok, method: 'GET', allowed: false }) === 404 && statusFor({ ...ok, method: 'PATCH', allowed: false, valid: false }) === 403 && statusFor({ ...ok, method: 'DELETE', allowed: false }) === 403 && statusFor({ method: 'POST', signedIn: true, allowed: false }) === 403
assert statusFor({ ...ok, method: 'PATCH', valid: false, conflict: true }) === 400 && statusFor({ signedIn: true, allowed: true, valid: false, method: 'POST' }) === 400
assert statusFor({ ...ok, method: 'POST', conflict: true }) === 409 && statusFor({ ...ok, method: 'DELETE', conflict: true }) === 409 && statusFor({ signedIn: true, allowed: true, exists: true, method: 'DELETE' }) === 204 && statusFor({ signedIn: true, allowed: true, exists: true, method: 'GET' }) === 200
```

```solution
function statusFor(facts) {
  const { method } = facts
  if (!facts.signedIn) return 401
  if (method !== 'POST' && !facts.exists) return 404
  if (!facts.allowed) return method === 'GET' ? 404 : 403
  if ((method === 'POST' || method === 'PATCH') && !facts.valid) return 400
  if (facts.conflict) return 409
  return { POST: 201, DELETE: 204 }[method] ?? 200
}
```

## Challenge: notes_server

Write `createNotesServer()`. It returns a plain Node server that keeps notes in memory. Every server has notes of its own.

- `GET /notes`: 200 and all notes as a JSON array, oldest first
- `GET /notes/2`: 200 and that note, or 404 with `{"error":"Not found"}`
- `POST /notes` with `{"text":"buy milk"}`: 201, the header `Location: /notes/<id>`, and the note `{"id":1,"text":"buy milk"}`. Ids count from 1.
- `POST /notes` with a body that isn't JSON: 400 with `{"error":"Body must be JSON"}`. If `text` is missing, isn't a string, or is empty after trimming: 400 with `{"error":"text is required"}`. The text is stored trimmed.
- everything else: 404 with `{"error":"Not found"}`

All answers have the type `application/json`. What follows a `?` in the address is ignored. The server must survive everything a client sends.

**▶ Run Tests** sends good and bad notes.

```hint
Start with `return http.createServer(async (req, res) => { … })`, and keep `const notes = []` just outside it, inside `createNotesServer`.
---
Find the id with a pattern: `const match = path.match(/^\/notes\/(\d+)$/)`. The id is text, so compare with `Number(match[1])`.
---
`JSON.parse('null')` succeeds and gives `null`, and `null.text` throws. Read the field with `data?.text`, and check `typeof text !== 'string' || !text.trim()`.
```

```challenge
const http = require('node:http')
const request = require('supertest')

function createNotesServer() {
  const notes = []
  return http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(notes))
  })
}
```

```test
const server = createNotesServer()
const post = (body) => request(server).post('/notes').set('Content-Type', 'application/json').send(body)
const made = await post('{"text":"  buy milk "}'); await post('{"text":"call Ada"}')
assert made.status === 201 && made.headers.location === '/notes/1' && JSON.stringify(made.body) === '{"id":1,"text":"buy milk"}' && /^application\/json/.test(made.headers['content-type'])
const list = await request(server).get('/notes')
assert list.status === 200 && list.body.map((n) => n.text).join() === 'buy milk,call Ada' && (await request(server).get('/notes/2?from=mail')).body.text === 'call Ada'
const missing = await request(server).get('/notes/9')
assert missing.status === 404 && missing.body.error === 'Not found' && (await request(server).get('/notes/x')).status === 404 && (await request(server).delete('/notes/1')).status === 404 && (await request(server).get('/')).status === 404
const broken = await post('{oops')
assert broken.status === 400 && broken.body.error === 'Body must be JSON' && (await post('')).body.error === 'Body must be JSON'
const problems = await Promise.all(['{}', 'null', '{"text":5}', '{"text":"   "}', '"text"'].map((body) => post(body)))
assert problems.every((r) => r.status === 400 && r.body.error === 'text is required') && (await request(server).get('/notes')).body.length === 2
assert (await request(createNotesServer()).get('/notes')).text === '[]' && (await post('{"text":"third"}')).body.id === 3
```

```solution
const http = require('node:http')
const request = require('supertest')

function createNotesServer() {
  const notes = []

  return http.createServer(async (req, res) => {
    const json = (status, data) => {
      res.statusCode = status
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(data))
    }
    const path = req.url.split('?')[0]
    const match = path.match(/^\/notes\/(\d+)$/)

    if (req.method === 'GET' && path === '/notes') return json(200, notes)
    if (req.method === 'GET' && match) {
      const note = notes.find((n) => n.id === Number(match[1]))
      return note ? json(200, note) : json(404, { error: 'Not found' })
    }
    if (req.method === 'POST' && path === '/notes') {
      let body = ''
      for await (const chunk of req) body += chunk
      let data
      try {
        data = JSON.parse(body)
      } catch {
        return json(400, { error: 'Body must be JSON' })
      }
      const text = data?.text
      if (typeof text !== 'string' || !text.trim()) return json(400, { error: 'text is required' })

      const note = { id: notes.length + 1, text: text.trim() }
      notes.push(note)
      res.setHeader('Location', `/notes/${note.id}`)
      return json(201, note)
    }
    json(404, { error: 'Not found' })
  })
}
```
