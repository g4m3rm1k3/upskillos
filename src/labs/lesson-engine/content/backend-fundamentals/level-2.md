---
series: backend-fundamentals
level: 2
title: Async Handlers and Error Handling
lang: javascript
---

# Async Handlers and Error Handling

Up to now the data was in an array, and an array never fails. A database can be slow, busy or gone. So can every other service you call.

This lesson is about the unhappy paths. They are most of the work in a backend, and they decide whether a small failure stays small. You'll learn how errors travel through Express, how to turn them into good answers in **one** place, and what to do when only a part of the answer can be had.

## Waiting for data

A database call returns a **promise**: "you'll get it later". `await` pauses this one request, and the server goes on with others.

```javascript
const express = require('express')
const request = require('supertest')

// Stands in for a database: it needs a moment, and knows two courses.
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function findCourse(id) {
  await pause(5)
  return { 1: { id: 1, title: 'SQL' }, 2: { id: 2, title: 'CSS' } }[id] ?? null
}

const app = express()
app.get('/courses/:id', async (req, res) => {
  const course = await findCourse(req.params.id)
  if (!course) return res.status(404).json({ error: 'Course not found' })
  res.json(course)
})
app.get('/forgot/:id', async (req, res) => {
  const course = findCourse(req.params.id)
  if (!course) return res.status(404).json({ error: 'Course not found' })
  res.json(course)
})

console.log((await request(app).get('/courses/2')).text)
console.log((await request(app).get('/courses/9')).text)
console.log((await request(app).get('/forgot/9')).text)
```

```output
{"id":2,"title":"CSS"}
{"error":"Course not found"}
{}
```

The last route forgot one word. Without `await`, `course` is the promise itself. A promise is an object, so `!course` is false, and JSON of a promise is `{}`. There was no error and no warning, only a wrong answer with status 200. When you see `{}` where data should be, look for a missing `await`.

`return` before `res.status(404)` matters too: without it, the function would go on and send a second answer.

## Where errors go

A handler can fail in three ways, and Express 5 treats them all alike:

```javascript
const express = require('express')
const request = require('supertest')

const app = express()
app.get('/throws', () => { throw new Error('a bug') })
app.get('/rejects', async () => { await null; throw new Error('database is down') })
app.get('/passes-on', (req, res, next) => next(new Error('handed over')))

app.use((error, req, res, next) => {
  console.log(`log: ${req.originalUrl}: ${error.message}`)
  res.status(500).json({ error: 'Something went wrong' })
})

for (const path of ['/throws', '/rejects', '/passes-on']) {
  const answer = await request(app).get(path)
  console.log(answer.status, answer.text)
}
```

```output
log: /throws: a bug
500 {"error":"Something went wrong"}
log: /rejects: database is down
500 {"error":"Something went wrong"}
log: /passes-on: handed over
500 {"error":"Something went wrong"}
```

A function with **four** parameters is an **error handler**. Express skips over everything else and goes to the next one of these. It has to have all four, even if you don't use `next`, because Express recognises it by their number.

It stands **after** the routes, since an error only travels downwards.

If you write no error handler, Express has one of its own. It answers 500 with a small HTML page, and during development that page shows where in your code the error happened. Set `NODE_ENV=production` on the real server, and it shows only "Internal Server Error".

(In Express 4, which many projects still use, a rejected promise was *not* passed on. There you need `try { … } catch (error) { next(error) }` in every async handler, or the request hangs.)

```check
Why does the client get "Something went wrong" and not `error.message`?
- [ ] Because JSON can't hold error messages :: It can hold any text.
- [x] Because messages from deep inside can give away table names, file paths or addresses :: Write the details in your log, where you can read them. Tell the client only what it can use.
- [ ] Because the message is always empty in production :: It isn't. That's the problem.
```

## Errors you expect

"Course not found" isn't a bug. It's a normal outcome with its own status. The code that notices it is often several functions away from `res`, though. The solution is an error that carries its status:

```javascript
const express = require('express')
const request = require('supertest')

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// Knows nothing about Express. It can be called from a test, a script or a job.
async function enrol(user, courseId) {
  const course = { 1: { title: 'SQL', free: 0 }, 2: { title: 'CSS', free: 3 } }[courseId]
  if (!course) throw new HttpError(404, 'Course not found')
  if (course.free === 0) throw new HttpError(409, `${course.title} is full`)
  if (user === 'eve') throw new TypeError("Cannot read properties of undefined (reading 'plan')")
  return { user, course: course.title }
}

const app = express()
app.post('/courses/:id/enrol/:user', async (req, res) => {
  res.status(201).json(await enrol(req.params.user, req.params.id))
})
app.use((error, req, res, next) => {
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message })
  console.log(`BUG ${error.name}: ${error.message}`)
  res.status(500).json({ error: 'Something went wrong' })
})

for (const path of ['/courses/2/enrol/ada', '/courses/9/enrol/ada', '/courses/1/enrol/ada', '/courses/2/enrol/eve']) {
  const answer = await request(app).post(path)
  console.log(answer.status, answer.text)
}
```

```output
201 {"user":"ada","course":"CSS"}
404 {"error":"Course not found"}
409 {"error":"SQL is full"}
BUG TypeError: Cannot read properties of undefined (reading 'plan')
500 {"error":"Something went wrong"}
```

The route has become one line. All decisions about error answers are in one function, so they can't differ from route to route.

And there is now a clean split:

- **Expected** (`HttpError`): the client gets the message. Nobody needs to be woken up.
- **Unexpected** (everything else): it's a bug or a failure. The client gets 500 and nothing more, and *you* get the whole story in the log.

## Several things at once

A page needs a user, their courses and some advice. Asking for one after another adds the times up. Asking at the same time takes as long as the slowest:

```javascript
const service = (name, ms, fails) => async () => {
  await new Promise((resolve) => setTimeout(resolve, ms))
  if (fails) throw new Error(`${name} is down`)
  return `${name} data`
}
const user = service('user', 30), courses = service('courses', 30), advice = service('advice', 5, true)

const start = Date.now()
await user(); await courses()
const oneByOne = Date.now() - start
const again = Date.now()
await Promise.all([user(), courses()])
const together = Date.now() - again
console.log('together is faster:', together < oneByOne)

try {
  await Promise.all([user(), courses(), advice()])
} catch (error) {
  console.log('all:', error.message)
}

const results = await Promise.allSettled([user(), courses(), advice()])
console.log(results.map((r) => (r.status === 'fulfilled' ? r.value : `(${r.reason.message})`)).join(' | '))
```

```output
together is faster: true
all: advice is down
user data | courses data | (advice is down)
```

`Promise.all` fails as soon as one of them fails. That's right when you need all of them. `Promise.allSettled` never fails, and tells you how each one went.

So decide for every part: **can the page live without it?** Without the user, no. Without the advice, yes: show the page and leave a gap. A shop whose "customers also bought" box is broken should still sell.

```check
You call a service that normally answers in 50 ms. Today it accepts the call and then never answers. What do your users see?
- [ ] An error, since `await` gives up after a while :: `await` has no limit of its own. It waits as long as the promise is open.
- [x] A page that never loads, and more and more open requests on your server :: That's how one broken service takes the others with it. Put a time limit on every call that leaves your process.
- [ ] The page without that part :: Only if you programmed it, with a time limit and a gap.
```

**Common mistakes:**

- **A swallowed error.** `catch (error) {}` makes the problem invisible. Handle it, or let it travel.
- **A missing `await`**: `{}` in the answer, or an error that nobody catches.
- **500 for a client's mistake.** Then your alarms go off for somebody's typing error, and soon nobody looks at them.
- **An error handler with three parameters.** Express takes it for ordinary middleware, and the error passes it by.

**Debug tip:** when a request hangs, some path neither answered nor passed on. Follow the function with your finger and look at every `if` and every `catch`: does each way out end in `res…`, `next(…)` or `throw`?

## Challenge: async_handler

Write `createApp({ findCourse })`. `findCourse(id)` takes a **number** and returns a promise for a course or `null`. It may also reject.

- `GET /courses/:id`: 200 with the course, or 404 with `{ error: 'Course not found' }`
- If the id isn't a whole number of 1 or more, such as `abc`, `0` or `1.5`: 400 with `{ error: 'id must be a positive whole number' }`, and `findCourse` isn't called
- `GET /courses?ids=1,2,9`: 200 with an array in the order asked, and `null` for each course that doesn't exist. All of them are looked up at the same time. If one id is wrong, answer 400 as above.
- If `findCourse` rejects: 503 with `{ error: 'Try again later' }`

**▶ Run Tests** uses a `findCourse` that counts its calls and can break down.

```hint
Write one function that turns text into an id, or throws: `const id = Number(text); if (!Number.isInteger(id) || id < 1) throw …`.
---
Which error gets which status? Give your own errors a `status`. In the error handler, an error with a status is one of yours, and everything else came from `findCourse`.
---
`const ids = String(req.query.ids).split(',').map(toId)` checks all of them first. Then `await Promise.all(ids.map((id) => findCourse(id)))` keeps the order.
```

```challenge
const express = require('express')
const request = require('supertest')

function createApp({ findCourse }) {
  const app = express()

  app.get('/courses/:id', async (req, res) => {
    res.json(await findCourse(req.params.id))
  })

  return app
}
```

```test
const calls = []; let down = false, running = 0, most = 0
const findCourse = async (id) => { calls.push(id); running++; most = Math.max(most, running); await new Promise((r) => setTimeout(r, 5 * (4 - Math.min(id, 3)))); running--; if (down) throw new Error('connect ECONNREFUSED 10.0.0.5'); return id < 4 ? { id, title: `Course ${id}` } : null }
const app = createApp({ findCourse }), get = (path) => request(app).get(path)
const two = await get('/courses/2'), nine = await get('/courses/9')
assert two.status === 200 && two.body.title === 'Course 2' && nine.status === 404 && nine.body.error === 'Course not found' && calls.join() === '2,9' && calls.every((id) => typeof id === 'number')
calls.length = 0
const wrong = await Promise.all(['/courses/abc', '/courses/0', '/courses/1.5', '/courses/-3', '/courses?ids=1,x', '/courses?ids='].map(get))
assert wrong.every((r) => r.status === 400 && r.body.error === 'id must be a positive whole number') && calls.length === 0
most = 0
const several = await get('/courses?ids=3,9,1')
assert several.status === 200 && JSON.stringify(several.body.map((c) => c && c.id)) === '[3,null,1]' && most === 3
down = true
const broken = await get('/courses/1'), brokenList = await get('/courses?ids=1,2')
assert broken.status === 503 && broken.text === '{"error":"Try again later"}' && brokenList.status === 503 && brokenList.text === broken.text
down = false
assert (await get('/courses/1')).status === 200
```

```solution
const express = require('express')
const request = require('supertest')

function createApp({ findCourse }) {
  const app = express()

  function toId(text) {
    const id = Number(text)
    if (!Number.isInteger(id) || id < 1) {
      throw Object.assign(new Error('id must be a positive whole number'), { status: 400 })
    }
    return id
  }

  app.get('/courses', async (req, res) => {
    const ids = String(req.query.ids).split(',').map(toId)
    res.json(await Promise.all(ids.map((id) => findCourse(id))))
  })
  app.get('/courses/:id', async (req, res) => {
    const course = await findCourse(toId(req.params.id))
    if (!course) return res.status(404).json({ error: 'Course not found' })
    res.json(course)
  })

  app.use((error, req, res, next) => {
    if (error.status) return res.status(error.status).json({ error: error.message })
    res.status(503).json({ error: 'Try again later' })
  })
  return app
}
```

## Challenge: error_handler

Write the one place where all errors of an app become answers: `errorHandler({ log })`, which returns an error handler for Express, and the class `HttpError`, made with `new HttpError(status, code, message, details)`.

Every error answer has the same shape: `{ error: { code, message } }`, plus `details` if the error has any.

- An `HttpError` is answered with its own status, code, message and details. Statuses under 500 aren't logged.
- Errors from `express.json()` have a property `type`. `'entity.parse.failed'` becomes 400 with the code `'bad_json'` and the message `'Body is not valid JSON'`. `'entity.too.large'` becomes 413, `'too_large'`, `'Body is too large'`.
- Everything else becomes 500, `'internal'`, `'Something went wrong'`, with nothing about the cause.
- Every answer of 500 or above is logged with `log({ id, method, path, message })`: `id` is `req.id`, `path` is the full path the client asked for without its query, and `message` is the error's own message. Somebody may throw something that isn't an `Error`, such as a string; the message is then its text.
- If the answer has already begun (`res.headersSent`), hand the error on with `next(error)`.

**▶ Run Tests** breaks an app in seven ways.

```hint
First bring every error into one form, `{ status, code, message, details }`. Then there is one place that logs and one that answers.
---
A thrown string has no `.message`: use `error instanceof Error ? error.message : String(error)`. `throw undefined` is possible too, so look at `error?.type`.
---
Inside a router `req.path` is shortened. Take `req.originalUrl.split('?')[0]`. JSON leaves out fields that are `undefined`, so `details: undefined` simply disappears.
```

```challenge
const express = require('express')
const request = require('supertest')

class HttpError extends Error {
}

function errorHandler({ log }) {
  return (error, req, res, next) => {
    res.status(500).json({ error: error.message })
  }
}
```

```test
const logged = [], app = express(), router = express.Router()
app.use((req, res, next) => { req.id = 'r1'; next() }); app.use(express.json({ limit: 100 }))
router.get('/full', () => { throw new HttpError(409, 'course_full', 'SQL is full') }); router.get('/fields', async () => { throw new HttpError(400, 'invalid', 'Check your input', { title: 'required' }) })
router.get('/bug', async () => { null.plan }); router.get('/text', () => { throw 'plain text' }); router.get('/upstream', () => { throw new HttpError(502, 'payments_down', 'Payments are down') })
router.get('/begun', (req, res) => { res.write('half'); throw new Error('too late') }); router.post('/', (req, res) => res.json(req.body))
app.use('/api', router); app.use(errorHandler({ log: (entry) => logged.push(entry) })); const passedOn = []; app.use((error, req, res, next) => { passedOn.push(error.message); res.end() })
const full = await request(app).get('/api/full'), fields = await request(app).get('/api/fields')
assert full.status === 409 && full.text === '{"error":{"code":"course_full","message":"SQL is full"}}' && fields.body.error.details.title === 'required' && logged.length === 0
const bug = await request(app).get('/api/bug?token=secret')
assert bug.status === 500 && bug.text === '{"error":{"code":"internal","message":"Something went wrong"}}' && logged.length === 1 && logged[0].id === 'r1' && logged[0].method === 'GET' && logged[0].path === '/api/bug' && /null/.test(logged[0].message)
const json = await request(app).post('/api').set('Content-Type', 'application/json').send('{oops'), large = await request(app).post('/api').send({ text: 'x'.repeat(200) })
assert json.status === 400 && json.text === '{"error":{"code":"bad_json","message":"Body is not valid JSON"}}' && large.status === 413 && large.body.error.code === 'too_large' && large.body.error.message === 'Body is too large' && logged.length === 1
const text = await request(app).get('/api/text'), upstream = await request(app).get('/api/upstream')
assert text.status === 500 && text.body.error.code === 'internal' && logged[1].message === 'plain text' && upstream.status === 502 && upstream.body.error.code === 'payments_down' && logged[2].message === 'Payments are down'
const begun = await request(app).get('/api/begun')
assert begun.text === 'half' && passedOn.join() === 'too late' && new HttpError(404, 'x', 'gone') instanceof Error && new HttpError(404, 'x', 'gone').message === 'gone'
```

```solution
const express = require('express')
const request = require('supertest')

class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const BODY_ERRORS = {
  'entity.parse.failed': { status: 400, code: 'bad_json', message: 'Body is not valid JSON' },
  'entity.too.large': { status: 413, code: 'too_large', message: 'Body is too large' },
}

function errorHandler({ log }) {
  function toAnswer(error) {
    if (error instanceof HttpError) return error
    return BODY_ERRORS[error?.type] ?? { status: 500, code: 'internal', message: 'Something went wrong' }
  }

  return (error, req, res, next) => {
    if (res.headersSent) return next(error)

    const { status, code, message, details } = toAnswer(error)
    if (status >= 500) {
      log({
        id: req.id,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        message: error instanceof Error ? error.message : String(error),
      })
    }
    res.status(status).json({ error: { code, message, details } })
  }
}
```

## Challenge: partial_dashboard

A dashboard gathers its data from several services. Write `createApp({ parts, timeoutMs })`. `parts` is an object such as `{ user: { load, required: true }, advice: { load } }`. Each `load(req)` returns a promise.

`GET /dashboard` starts all of them at the same time and answers:

- 200 with `{ data: { user: …, advice: … }, missing: [] }` when all is well
- If a part that isn't `required` fails, its value is `null` and its name is in `missing`, in the order of `parts`. The status stays 200.
- If a `required` part fails, 503 with `{ error: 'user is not available' }`, naming the first one in the order of `parts`
- A part that takes longer than `timeoutMs` counts as failed. The answer doesn't wait for it any longer.
- `load` may also throw at once instead of returning a promise. That counts as failed too.

**▶ Run Tests** uses quick, slow and broken parts.

```hint
Write a helper `within(promise, ms)`: `Promise.race` between the promise and another one that rejects after `ms`.
---
Making each load an async function catches the ones that throw at once: `within((async () => part.load(req))(), timeoutMs)`.
---
`const results = await Promise.allSettled(entries.map(…))`, where `entries = Object.entries(parts)`. Then go through `entries` and `results` together. Clear the timer when the part is finished, with `finally`.
```

```challenge
const express = require('express')
const request = require('supertest')

function createApp({ parts, timeoutMs }) {
  const app = express()
  app.get('/dashboard', async (req, res) => {
    const data = {}
    for (const [name, part] of Object.entries(parts)) data[name] = await part.load(req)
    res.json({ data, missing: [] })
  })
  return app
}
```

```test
const after = (ms, value) => () => new Promise((resolve, reject) => setTimeout(() => (value instanceof Error ? reject(value) : resolve(value)), ms))
const show = async (parts, timeoutMs = 60) => request(createApp({ parts, timeoutMs })).get('/dashboard').set('X-User', 'ada')
const good = await show({ user: { load: async (req) => req.get('X-User'), required: true }, courses: { load: after(5, ['SQL']) } })
assert good.status === 200 && JSON.stringify(good.body) === '{"data":{"user":"ada","courses":["SQL"]},"missing":[]}'
const start = Date.now(), together = await show({ a: { load: after(40, 1) }, b: { load: after(40, 2) }, c: { load: after(40, 3) } }, 200)
assert together.body.data.c === 3 && Date.now() - start < 100
const gaps = await show({ z: { load: after(20, new Error('x')) }, user: { load: after(1, 'ada'), required: true }, advice: { load: after(1, new Error('down')) }, ads: { load: () => { throw new Error('at once') } } })
assert gaps.status === 200 && JSON.stringify(gaps.body) === '{"data":{"z":null,"user":"ada","advice":null,"ads":null},"missing":["z","advice","ads"]}'
const begin = Date.now(), slow = await show({ user: { load: after(1, 'ada'), required: true }, news: { load: after(400, 'late') } }, 30)
assert slow.status === 200 && slow.body.missing.join() === 'news' && Date.now() - begin < 300
const failed = await show({ ads: { load: after(1, new Error('x')) }, user: { load: after(20, new Error('x')), required: true }, plan: { load: after(1, new Error('x')), required: true } })
assert failed.status === 503 && failed.text === '{"error":"user is not available"}' && (await show({ user: { load: after(400, 1), required: true } }, 20)).status === 503
```

```solution
const express = require('express')
const request = require('supertest')

function within(promise, ms) {
  let timer
  const limit = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('took too long')), ms)
  })
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer))
}

function createApp({ parts, timeoutMs }) {
  const app = express()
  app.get('/dashboard', async (req, res) => {
    const entries = Object.entries(parts)
    const results = await Promise.allSettled(
      entries.map(([, part]) => within((async () => part.load(req))(), timeoutMs)),
    )

    const data = {}
    const missing = []
    for (const [i, [name, part]] of entries.entries()) {
      const failed = results[i].status === 'rejected'
      if (failed && part.required) return res.status(503).json({ error: `${name} is not available` })
      if (failed) missing.push(name)
      data[name] = failed ? null : results[i].value
    }
    res.json({ data, missing })
  })
  return app
}
```
