---
series: design-patterns
level: 1
title: Creational Patterns — Factory, Builder, Singleton
lang: javascript
---

# Creational Patterns — Factory, Builder, Singleton

What does this line create?

`new Request('/users', 'POST', null, true, 30000, false, undefined, 'json')`

You can't tell, and neither can the person who has to change it. Creational patterns take the making of an object out of the code that uses it. They answer three questions:

- Where do the defaults and the rules for a valid object live? In a **Factory**.
- How do you assemble something with many optional parts? With a **Builder**.
- What if there may be only one? That is a **Singleton**, and you will see why people avoid it.

## Factory: one place that knows how

A **factory** is a function that makes an object and returns it. The caller says what it wants, and the factory knows how that is put together.

```javascript
function createUser(email, options = {}) {
  const clean = email.trim().toLowerCase()
  if (!clean.includes('@')) throw new Error(`Not an email address: ${email}`)
  return {
    email: clean,
    role: options.role ?? 'member',
    preferences: { theme: 'light', newsletter: false, ...options.preferences },
  }
}

const ada = createUser('  Ada@Example.com ')
const bo = createUser('bo@example.com', { role: 'admin', preferences: { theme: 'dark' } })
console.log(JSON.stringify(ada))
console.log(JSON.stringify(bo))
```

```output
{"email":"ada@example.com","role":"member","preferences":{"theme":"light","newsletter":false}}
{"email":"bo@example.com","role":"admin","preferences":{"theme":"dark","newsletter":false}}
```

Three things now happen in one place: cleaning, checking and filling in defaults. No user in the program can be missing a role, because this is the only way to make one.

Look at how `bo` still has `newsletter: false`. The defaults come first, and the caller's preferences are spread over them. The next version was written to avoid making the defaults again each time. What will `ada`'s theme be?

```javascript
const DEFAULTS = { theme: 'light', newsletter: false }
const createUser = (email) => ({ email, preferences: DEFAULTS })

const ada = createUser('ada@example.com')
const bo = createUser('bo@example.com')

bo.preferences.theme = 'dark'
console.log(ada.preferences.theme)
```

```output
dark
```

Both users point at the same `DEFAULTS` object. A factory has to make a **fresh** object each time, including the objects inside it.

A factory can also choose *which kind* of thing to make. The rest of the program then never mentions the kinds:

```javascript
const formats = {
  json: () => ({ extension: '.json', write: (rows) => JSON.stringify(rows) }),
  csv: () => ({ extension: '.csv', write: (rows) => rows.map((row) => Object.values(row).join(',')).join('\n') }),
}

function createExporter(format) {
  if (!Object.hasOwn(formats, format)) throw new Error(`Unknown format: ${format}`)
  return formats[format]()
}

const rows = [{ name: 'Ada', age: 36 }, { name: 'Bo', age: 25 }]
for (const format of ['json', 'csv']) {
  const exporter = createExporter(format)
  console.log(`report${exporter.extension}`)
  console.log(exporter.write(rows))
}
```

```output
report.json
[{"name":"Ada","age":36},{"name":"Bo","age":25}]
report.csv
Ada,36
Bo,25
```

The loop works with anything that has an `extension` and a `write`. You could add PDF without touching it.

```check
`createUser` is a plain function. When is it worth making a `UserFactory` class?
- [ ] Always, because Factory is a class pattern :: In JavaScript a function that returns an object is already a factory.
- [x] When the factory itself has to remember something, or you need to swap one whole set of making functions for another :: For example a running number for ids, or a set of fakes for tests. A closure would do as well.
- [ ] When there are more than two options :: Options belong in an object parameter. They say nothing about classes.
```

## Builder: assembling step by step

An options object is good for a handful of options. A **builder** helps when the parts are added one by one, perhaps in different places, and the result can only be checked when it is complete.

```javascript
function queryBuilder(table) {
  const conditions = []
  let order = '', max = null

  const builder = {
    where(condition) { conditions.push(condition); return builder },
    orderBy(column) { order = column; return builder },
    limit(count) { max = count; return builder },
    build() {
      if (max !== null && !order) throw new Error('limit needs orderBy, or the rows are arbitrary')
      let text = `SELECT * FROM ${table}`
      if (conditions.length) text += ` WHERE ${conditions.join(' AND ')}`
      if (order) text += ` ORDER BY ${order}`
      if (max !== null) text += ` LIMIT ${max}`
      return text
    },
  }
  return builder
}

const onlyAdults = true
const query = queryBuilder('users').where('active = 1')
if (onlyAdults) query.where('age >= 18')
console.log(query.orderBy('name').limit(10).build())

try {
  queryBuilder('users').limit(5).build()
} catch (error) {
  console.log(error.message)
}
```

```output
SELECT * FROM users WHERE active = 1 AND age >= 18 ORDER BY name LIMIT 10
limit needs orderBy, or the rows are arbitrary
```

- Each step returns the builder, so calls can be chained. Chaining is a comfort, not the point.
- The conditions were added in two places, one of them inside an `if`. That is awkward with an options object.
- `build()` sees everything at once, so it can check rules about *combinations*. A single step can't do that.

(To keep the example short, the conditions are plain text. With values that come from a user you would pass parameters, or you have an SQL injection.)

The builder changes; what it builds should not. If `build()` hands out its own inner array, a later step will change a result that somebody already has. You will meet this in the first challenge.

```check
A function takes `{ email, role }`. A colleague wants `new UserBuilder().email(…).role(…).build()` instead. What do you say?
- [ ] Yes, builders are always easier to read :: Two named options already read well, and the builder adds a class to maintain.
- [x] No, the options object already names the parts, and nothing is assembled step by step :: Use a builder when there are many optional parts, steps in different places, or rules about combinations.
- [ ] Yes, because builders are faster :: They make an extra object and extra calls. Speed is no reason either way.
```

## Singleton: one, and its price

A **Singleton** makes sure there is one instance of something, and gives everybody access to it. In JavaScript you get this without any class: a module runs once, so an object it exports is shared by every file that imports it.

The price shows up in tests. Predict the second line:

```javascript
// Imagine this pair at the top of a file that every test imports.
const settings = { currency: 'EUR' }
const format = (amount) => `${amount} ${settings.currency}`

function testDollars() {
  settings.currency = 'USD'
  return format(5) === '5 USD'
}
function testDefault() {
  return format(5) === '5 EUR'
}

console.log('dollars first:', testDollars(), testDefault())
```

```output
dollars first: true false
```

`testDefault` is correct and fails, because of a test that ran before it. Run alone, it passes. Nothing in the call `format(5)` tells you that it depends on `settings`. That is a **hidden dependency**.

The way out is to hand the shared thing in:

```javascript
const createFormatter = (settings) => (amount) => `${amount} ${settings.currency}`

const dollars = createFormatter({ currency: 'USD' })
const euros = createFormatter({ currency: 'EUR' })
console.log(dollars(5), '|', euros(5))
```

```output
5 USD | 5 EUR
```

There can still be exactly one settings object in the running program: you make it once, in the file that starts everything, and pass it to whoever needs it. This is called **dependency injection**. "There is only one" then becomes a decision made in one place, and not something every function takes for granted.

One part of Singleton is worth keeping: making something expensive **only when it is first needed**, and then keeping it.

```javascript
function lazy(create) {
  let made = false, value
  return () => {
    if (!made) { value = create(); made = true }
    return value
  }
}

const getConnection = lazy(() => { console.log('connecting...'); return { id: 42 } })
console.log('program started')
console.log(getConnection().id)
console.log(getConnection().id)
```

```output
program started
connecting...
42
42
```

```check
Why does `lazy` use a separate `made` flag instead of testing `if (value === undefined)`?
- [ ] Because `undefined` can't be compared :: It can. The question is what `undefined` would mean here.
- [x] Because `create` may return `undefined`, and would then run again on every call :: "Not made yet" and "made, and it is undefined" are different states, so they need different marks.
- [ ] Because flags are faster :: Both are a single comparison.
```

**Common mistakes:**

- **Shared defaults.** The factory returns the same inner object every time, and a change to one result shows up in all of them.
- **A builder that leaks.** `build()` returns the builder's own array or object, and later steps change a finished result.
- **A singleton for convenience.** "I need it in many places" is a reason to pass it in, not to make it global.

**Debug tip:** when a test passes alone and fails with the others, look for something that outlives a test: a variable at the top of a module, a static field, a cache. Run the tests in the opposite order. If a different test fails now, you have found shared state.

## Challenge: createHttpRequestBuilder

Write `createHttpRequestBuilder(url)`. It returns a builder whose steps return the builder:

- `method(verb)`: the default is `'GET'`; store it in capitals
- `header(name, value)`: may be called many times. Header names don't depend on capitals, so store them in small letters: `'Accept'` and `'accept'` are the same header, and the last value wins
- `body(data)`: stored as `JSON.stringify(data)`; also sets the header `content-type` to `application/json`, unless the caller has set or later sets that header
- `timeout(ms)`: the default is 30000

`build()` returns `{ url, method, headers, body, timeout }`. `body` is `null` when none was given. A `GET` with a body throws `new Error('GET cannot have a body')`.

A finished request must not change when the builder is used again.

**▶ Run Tests** builds several requests, and keeps using a builder after `build()`.

```hint
Keep the parts in variables inside the function, and make one object `builder` with the steps. Each step ends with `return builder`.
---
Decide about the content type in `build()`, not in `body()`. Only there do you know whether the caller set it: `const all = { ...headers }; if (text !== null && !('content-type' in all)) all['content-type'] = 'application/json'`.
---
The copy `{ ...headers }` in `build()` is also what keeps finished requests from changing. Check the `GET` rule in `build()` too, because `method` may be called after `body`.
```

```challenge
function createHttpRequestBuilder(url) {
  const builder = {
    method(verb) { return builder },
    header(name, value) { return builder },
    body(data) { return builder },
    timeout(ms) { return builder },
    build() { return { url } },
  }
  return builder
}
```

```test
const plain = createHttpRequestBuilder('/users').build()
assert plain.url === '/users' && plain.method === 'GET' && plain.body === null && plain.timeout === 30000 && Object.keys(plain.headers).length === 0
const post = createHttpRequestBuilder('/users').body({ name: 'Ada' }).method('post').header('Accept', 'text/html').header('accept', 'application/json').timeout(500).build()
assert post.method === 'POST' && post.body === '{"name":"Ada"}' && post.timeout === 500 && JSON.stringify(Object.keys(post.headers).sort()) === '["accept","content-type"]' && post.headers.accept === 'application/json' && post.headers['content-type'] === 'application/json'
const custom = createHttpRequestBuilder('/x').method('PUT').header('Content-Type', 'text/plain').body('hi').build()
assert custom.headers['content-type'] === 'text/plain' && Object.keys(custom.headers).length === 1 && custom.body === '"hi"'
const builder = createHttpRequestBuilder('/y').method('DELETE').header('A', '1')
const first = builder.build(); builder.header('B', '2').method('PATCH')
assert first.headers.b === undefined && first.method === 'DELETE' && builder.build().headers.b === '2'
let message = ''
try { createHttpRequestBuilder('/z').body(null).build() } catch (error) { message = error.message }
assert message === 'GET cannot have a body' && createHttpRequestBuilder('/z').body(null).method('POST').build().body === 'null'
```

```solution
function createHttpRequestBuilder(url) {
  let method = 'GET', text = null, timeout = 30000
  const headers = {}

  const builder = {
    method(verb) { method = verb.toUpperCase(); return builder },
    header(name, value) { headers[name.toLowerCase()] = value; return builder },
    body(data) { text = JSON.stringify(data); return builder },
    timeout(ms) { timeout = ms; return builder },
    build() {
      if (method === 'GET' && text !== null) throw new Error('GET cannot have a body')
      const all = { ...headers }
      if (text !== null && !('content-type' in all)) all['content-type'] = 'application/json'
      return { url, method, headers: all, body: text, timeout }
    },
  }
  return builder
}
```

## Challenge: test_data_factory

Tests need example objects by the dozen, each valid and each a little different. Libraries for this are factories that make factories. Write one.

`defineFactory(defaults)` returns a function `make(overrides)`:

- It returns an object with every field of `defaults`, with the fields in `overrides` put over them.
- A default that is a **function** is called with the number of the object being made (1, 2, 3, … for each factory) and its result is used. A function in `overrides` is used as it is, without calling it.
- Defaults that are arrays or plain objects must be fresh in every object, at every depth.
- `make.many(count, overrides)` returns an array of `count` objects.

Fields given in `overrides` replace the default completely; they aren't merged.

**▶ Run Tests** makes users and orders, then changes one of them and looks at the others.

```hint
Keep a counter in `defineFactory`, outside `make`, and add one at the start of every `make`.
---
For each `[key, value]` of `Object.entries(defaults)`: if `typeof value === 'function'` use `value(number)`, otherwise use `structuredClone(value)`, which copies at every depth. Then return `{ ...made, ...overrides }`.
---
Functions are objects, so you can add a property to one: `make.many = (count, overrides) => Array.from({ length: count }, () => make(overrides))`.
```

```challenge
function defineFactory(defaults) {
  const make = (overrides) => ({ ...defaults, ...overrides })
  make.many = (count, overrides) => []
  return make
}
```

```test
const makeUser = defineFactory({ id: (n) => n, email: (n) => `user${n}@example.com`, role: 'member', tags: ['new'], address: { city: { name: 'Oslo' } } })
const one = makeUser(), two = makeUser({ role: 'admin', tags: ['x', 'y'] })
assert one.id === 1 && one.email === 'user1@example.com' && one.role === 'member' && two.id === 2 && two.role === 'admin' && two.tags.join() === 'x,y' && two.email === 'user2@example.com'
one.tags.push('changed'); one.address.city.name = 'Rome'
const three = makeUser()
assert three.tags.join() === 'new' && three.address.city.name === 'Oslo' && two.address.city.name === 'Oslo'
const makeOrder = defineFactory({ id: (n) => `order-${n}`, total: 0 })
const orders = makeOrder.many(3, { total: 5 })
assert orders.map((o) => o.id).join() === 'order-1,order-2,order-3' && orders.every((o) => o.total === 5) && makeOrder().id === 'order-4'
const callback = () => 'kept'
assert makeOrder({ total: callback }).total === callback && makeUser({ address: null }).address === null
assert makeUser.many(0).length === 0 && makeUser().id === 5
```

```solution
function defineFactory(defaults) {
  let number = 0
  const make = (overrides = {}) => {
    number += 1
    const made = {}
    for (const [key, value] of Object.entries(defaults)) {
      made[key] = typeof value === 'function' ? value(number) : structuredClone(value)
    }
    return { ...made, ...overrides }
  }
  make.many = (count, overrides) => Array.from({ length: count }, () => make(overrides))
  return make
}
```

## Challenge: lazy_resource

`lazy` in the lesson works for something made at once. Connecting to a database takes time and can fail, and that gives it two bugs:

- Two parts of the program ask before the first connection is ready, and two connections are opened.
- The first attempt fails, and the failure is kept for ever.

Write `lazyResource(open)`. `open` is an async function. The result is an object with:

- `get()`: returns a promise for the resource. `open` runs on the first `get()`, and everybody who asks while it is still opening shares that attempt. Later calls get the same resource.
- If `open` fails, everybody who was waiting gets that error, and the **next** `get()` tries again.
- `isOpen()`: `true` only once the resource is there.

**▶ Run Tests** asks many times at once, and lets the first attempt fail.

```hint
Keep the **promise**, not the value. The second caller can then receive the promise that the first one started.
---
`get()` begins with `if (!promise) promise = open()…` and returns `promise`. Set it before anything is awaited, or a second caller gets in between.
---
Forget a failed attempt: `promise = open().then((value) => { ready = true; return value }, (error) => { promise = null; throw error })`. Rethrowing passes the error on to everybody who is waiting.
```

```challenge
function lazyResource(open) {
  let value
  return {
    async get() {
      if (!value) value = await open()
      return value
    },
    isOpen: () => value !== undefined,
  }
}
```

```test
let opened = 0
const pause = () => new Promise((resolve) => setTimeout(resolve, 5))
const database = lazyResource(async () => { opened++; await pause(); return { id: opened } })
const before = opened + ':' + database.isOpen()
const waiting = [database.get(), database.get(), database.get()]
const during = database.isOpen()
const all = await Promise.all(waiting)
assert before === '0:false' && during === false && opened === 1 && database.isOpen() === true
assert all[0].id === 1 && all[0] === all[1] && all[1] === all[2] && (await database.get()) === all[0] && opened === 1
let attempts = 0
const flaky = lazyResource(async () => { attempts++; await pause(); if (attempts === 1) throw new Error('no network'); return 'ready' })
const results = await Promise.allSettled([flaky.get(), flaky.get()])
assert results.every((r) => r.status === 'rejected' && r.reason.message === 'no network') && attempts === 1 && flaky.isOpen() === false
assert (await flaky.get()) === 'ready' && attempts === 2 && flaky.isOpen() === true
let calls = 0
const empty = lazyResource(async () => { calls++ }); await empty.get(); await empty.get()
assert calls === 1 && empty.isOpen() === true
```

```solution
function lazyResource(open) {
  let promise = null, ready = false
  return {
    get() {
      if (!promise) {
        promise = open().then(
          (value) => { ready = true; return value },
          (error) => { promise = null; throw error },
        )
      }
      return promise
    },
    isOpen: () => ready,
  }
}
```
