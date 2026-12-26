---
series: design-patterns
level: 2
title: Structural Patterns — Adapter, Decorator, Proxy, Facade
lang: javascript
---

# Structural Patterns — Adapter, Decorator, Proxy, Facade

These four patterns all put one object in front of another. If you only look at the code, they are easy to mix up. What separates them is **why** the object in front is there:

| Pattern | Interface it shows | Why it is there |
|---|---|---|
| Adapter | a different one | to make something fit |
| Decorator | the same | to add something |
| Proxy | the same | to control whether and when the call goes through |
| Facade | a smaller one, for several objects | to make something simple |

An **interface** here means the methods an object has, what they take and what they return.

## Adapter: make it fit

Your app logs with `logger.log(message, details)`. The company switches to a service whose client has one method, `write({ text, level })`. You could edit every call in the app. Or you translate in one place:

```javascript
// The new client. It isn't yours, so you can't change it.
const cloudClient = {
  write({ text, level }) { console.log(`[${level}] ${text}`) },
}

// The adapter has the interface the app already uses.
function toLogger(client) {
  return {
    log(message, details = {}) {
      const level = details.error ? 'ERROR' : 'INFO'
      const extra = Object.entries(details).map(([key, value]) => ` ${key}=${value}`).join('')
      client.write({ text: message + extra, level })
    },
  }
}

const logger = toLogger(cloudClient)
logger.log('user created', { id: 42 })
logger.log('payment failed', { error: 'card declined' })
```

```output
[INFO] user created id=42
[ERROR] payment failed error=card declined
```

The app didn't change and the client didn't change. When the company switches again, you write a new adapter, and nothing else.

An adapter translates everything that differs: names, the order of arguments, units, and how errors are reported. Forgetting the last one is common. If the old logger never threw and the new client does, the adapter has to deal with it.

## Decorator: add something

A **decorator** has the same interface as the thing it wraps. So callers don't notice it, and one decorator can wrap another. Before you run this, work out the order of the lines:

```javascript
const plainShop = { price: (item) => ({ lamp: 100, desk: 250 })[item] }

const withTax = (shop) => ({ price: (item) => shop.price(item) * 1.2 })
const withShipping = (shop) => ({ price: (item) => shop.price(item) + 10 })
const withLog = (shop) => ({
  price(item) {
    const price = shop.price(item)
    console.log(`price(${item}) = ${price}`)
    return price
  },
})

const a = withLog(withShipping(withTax(plainShop)))
const b = withLog(withTax(withShipping(plainShop)))
a.price('lamp')
b.price('lamp')
```

```output
price(lamp) = 130
price(lamp) = 132
```

The order changes the result. In `a`, tax is worked out on the lamp and then shipping is added. In `b`, shipping is taxed too. Read a stack of decorators from the inside out: the innermost one touches the real object first.

Three features and any combination of them, from three small functions. With inheritance you would need a class for every combination.

```check
You stack `withRetry` (tries again after an error) and `withLog` (writes one line per call). You want one line in the log for **every attempt**. Which stack is right?
- [ ] `withLog(withRetry(service))` :: The log is outside, so it sees one call and one final result.
- [x] `withRetry(withLog(service))` :: Each attempt by the retry goes through the log.
- [ ] It makes no difference :: Order always matters when both do something around the call.
```

## Proxy: control the call

A **proxy** also has the same interface. But it decides whether the call reaches the real object, or when. It may refuse, wait, or answer by itself.

JavaScript has this built in. `new Proxy(target, handler)` makes an object that sends every operation through functions you supply, called **traps**:

```javascript
function validated(target, rules) {
  return new Proxy(target, {
    set(object, key, value) {
      const problem = rules[key]?.(value)
      if (problem) throw new Error(`${key}: ${problem}`)
      object[key] = value
      return true
    },
  })
}

const user = validated({ name: 'Ada', age: 36 }, {
  age: (value) => (Number.isInteger(value) && value >= 0 ? null : 'must be a whole number, 0 or more'),
})

user.age = 37
console.log(user.age)
try {
  user.age = -5
} catch (error) {
  console.log(error.message)
}
console.log(user.age)
```

```output
37
age: must be a whole number, 0 or more
37
```

`user.age = -5` looks like a plain assignment, and it was refused. The `set` trap has to return `true` to say the assignment worked. If it returns nothing, strict-mode code throws a `TypeError`.

This is the idea behind Vue's reactivity: a `get` trap notes who reads a value, and a `set` trap tells them when it changes.

The strength of a proxy is also its price. A line that looks like reading a field can now run any code at all. Use it where that surprise pays for itself.

```check
A wrapper around a user repository answers `findById` from memory when it can, and calls the database when it can't. Which pattern is it?
- [x] It can fairly be called either: it adds caching (Decorator), and sometimes doesn't pass the call on (Proxy) :: The border is about intent. Say "caching wrapper" and everybody understands you.
- [ ] Adapter, because it sits in front of a database :: The interface is the same on both sides, so nothing is translated.
- [ ] Facade, because it hides the database :: A facade gives a simpler interface to several parts. This one has the same interface to one part.
```

## Facade: make it simple

To book a trip you need seats, a payment and a ticket, in the right order, with a clean-up when something fails. A **facade** is one front for all of it:

```javascript
const seats = { hold: (n) => { console.log(`hold ${n}`); return 'H1' }, release: (id) => console.log(`release ${id}`) }
const payments = { charge: (amount) => { if (amount > 500) throw new Error('card declined'); console.log(`charge ${amount}`) } }
const tickets = { issue: (hold) => `ticket for ${hold}` }

function bookTrip({ passengers, pricePerSeat }) {
  const hold = seats.hold(passengers)
  try {
    payments.charge(passengers * pricePerSeat)
    return { ok: true, ticket: tickets.issue(hold) }
  } catch (error) {
    seats.release(hold)
    return { ok: false, reason: error.message }
  }
}

console.log(JSON.stringify(bookTrip({ passengers: 2, pricePerSeat: 80 })))
console.log(JSON.stringify(bookTrip({ passengers: 9, pricePerSeat: 80 })))
```

```output
hold 2
charge 160
{"ok":true,"ticket":"ticket for H1"}
hold 9
release H1
{"ok":false,"reason":"card declined"}
```

Callers can't forget to release the seats, because they never hold them. The three parts still exist, and code with unusual needs can use them directly. A facade that locks everybody out of the parts will be asked to grow a parameter for each special case, until it is as complicated as what it hides.

**Common mistakes:**

- **A decorator that drops methods.** You wrap a repository, handle `findById`, and forget `save`. Callers get `save is not a function`. Pass on everything you don't change.
- **Lost `this`.** `const { find } = repo; find(1)` calls `find` without its object. When you forward a call, use `target[name](...args)` or `fn.apply(target, args)`.
- **Forgetting promises.** A wrapper that logs "done" straight after calling an async method logs before the work is finished. Failures reach the caller without passing your `catch`.

**Debug tip:** in a stack of wrappers, give each one a name and print it on the way in and on the way out. The printed lines nest like brackets. Where a bracket doesn't close, the call never came back.

## Challenge: createLoggingDecorator

Write `createLoggingDecorator(target, logger)`. It returns an object with the same methods as `target`. For every method call it uses `logger.log(entry)`:

- before the call: `{ method, args }`
- after it succeeds: `{ method, result }`
- after it fails: `{ method, error }` with the error's message, and the same error is thrown on

If the method returns a promise, log `result` or `error` **when the promise settles**, and log the value it resolved to, not the promise. The caller still gets a promise.

Methods must see the real object as `this`. Properties that aren't functions are passed through and not logged.

**▶ Run Tests** wraps an object that has state, a method that throws, and two async methods.

```hint
A `Proxy` with a `get` trap sees every method, including those on a class's prototype. If the value isn't a function, return it unchanged.
---
In the wrapper, call `value.apply(object, args)` inside `try`. `object` is the real target.
---
If the result has a `then` method, return `result.then((v) => { log the result; return v }, (e) => { log the error; throw e })`. Otherwise log the result right away and return it.
```

```challenge
function createLoggingDecorator(target, logger) {
  return target
}
```

```test
const entries = [], logger = { log: (entry) => entries.push(JSON.stringify(entry)) }
class Account { constructor() { this.balance = 10; this.currency = 'EUR' } add(n) { this.balance += n; return this.balance } take(n) { if (n > this.balance) throw new Error('not enough'); this.balance -= n; return this.balance } async fetchRate(code) { await null; if (code === 'XXX') throw new Error('no such currency'); return 1.5 } }
const real = new Account(), account = createLoggingDecorator(real, logger)
assert account.add(5) === 15 && real.balance === 15 && account.currency === 'EUR' && entries.join(' ') === '{"method":"add","args":[5]} {"method":"add","result":15}'
let caught = null
try { account.take(99) } catch (error) { caught = error }
assert caught?.message === 'not enough' && caught instanceof Error && entries[3] === '{"method":"take","error":"not enough"}' && entries.length === 4
const promise = account.fetchRate('USD')
const early = entries.length
assert typeof promise.then === 'function' && early === 5 && (await promise) === 1.5 && entries[5] === '{"method":"fetchRate","result":1.5}'
let rejected = ''
try { await account.fetchRate('XXX') } catch (error) { rejected = error.message }
assert rejected === 'no such currency' && entries[7] === '{"method":"fetchRate","error":"no such currency"}' && entries.length === 8
```

```solution
function createLoggingDecorator(target, logger) {
  return new Proxy(target, {
    get(object, name) {
      const value = object[name]
      if (typeof value !== 'function') return value

      return (...args) => {
        const succeeded = (result) => { logger.log({ method: name, result }); return result }
        const failed = (error) => { logger.log({ method: name, error: error.message }); throw error }

        logger.log({ method: name, args })
        let result
        try {
          result = value.apply(object, args)
        } catch (error) {
          return failed(error)
        }
        return typeof result?.then === 'function' ? result.then(succeeded, failed) : succeeded(result)
      }
    },
  })
}
```

## Challenge: storage_adapter

An old storage library reports its results through callbacks and stores only text:

- `old.read(key, callback)` calls `callback(error, text)`; `text` is `null` when the key doesn't exist
- `old.write(key, text, callback)` calls `callback(error)`
- `old.erase(key, callback)` calls `callback(error)`

Your app wants promises and real values. Write `toStore(old)`, which returns an object with:

- `get(key, fallback)`: a promise for the stored value, or for `fallback` when the key doesn't exist. A stored `null`, `0` or `false` is a value, not a missing key.
- `set(key, value)`: a promise that resolves to `value` when it has been written
- `delete(key)`: a promise that resolves to `true` if the key was there, and `false` if it wasn't

Values are stored as JSON. When the library reports an error, the promise rejects with that error. When the stored text isn't valid JSON, `get` rejects with `new Error('Damaged value for <key>')`.

**▶ Run Tests** connects your adapter to a small storage that can be told to fail.

```hint
Turn a callback into a promise: `new Promise((resolve, reject) => old.read(key, (error, text) => (error ? reject(error) : resolve(text))))`.
---
All three calls have that shape, so write it once: `const call = (method, ...args) => new Promise((resolve, reject) => old[method](...args, (error, result) => (error ? reject(error) : resolve(result))))`.
---
In `get`, only the text `null` means "missing". The value `null` was stored as the text `'null'`. Put `try`/`catch` around `JSON.parse` alone, so that a read error isn't reported as damage.
```

```challenge
function toStore(old) {
  return {
    async get(key, fallback) {},
    async set(key, value) {},
    async delete(key) {},
  }
}
```

```test
const data = new Map(); let failing = false
const later = (callback, ...results) => setTimeout(() => (failing ? callback(new Error('disk full')) : callback(null, ...results)), 1)
const old = { read(key, cb) { later(cb, data.has(key) ? data.get(key) : null) }, write(key, text, cb) { if (!failing) data.set(key, text); later(cb) }, erase(key, cb) { if (!failing) data.delete(key); later(cb) } }
const store = toStore(old)
const user = { name: 'Ada', tags: ['x'] }
assert (await store.set('user', user)) === user && data.get('user') === '{"name":"Ada","tags":["x"]}' && (await store.get('user')).tags[0] === 'x'
await store.set('zero', 0); await store.set('nothing', null); await store.set('no', false)
assert (await store.get('zero', 5)) === 0 && (await store.get('nothing', 5)) === null && (await store.get('no', 5)) === false && (await store.get('missing', 5)) === 5 && (await store.get('missing')) === undefined
assert (await store.delete('user')) === true && (await store.delete('user')) === false && !data.has('user')
data.set('bad', '{oops')
const reason = (promise) => promise.then(() => 'resolved', (error) => error.message)
assert (await reason(store.get('bad'))) === 'Damaged value for bad'
data.set('blank', '')
assert (await reason(store.get('blank', 5))) === 'Damaged value for blank'
failing = true
assert (await reason(store.get('zero'))) === 'disk full' && (await reason(store.set('zero', 1))) === 'disk full' && (await reason(store.delete('zero'))) === 'disk full'
```

```solution
function toStore(old) {
  const call = (method, ...args) =>
    new Promise((resolve, reject) => {
      old[method](...args, (error, result) => (error ? reject(error) : resolve(result)))
    })

  return {
    async get(key, fallback) {
      const text = await call('read', key)
      if (text === null) return fallback
      try {
        return JSON.parse(text)
      } catch {
        throw new Error(`Damaged value for ${key}`)
      }
    },
    async set(key, value) {
      await call('write', key, JSON.stringify(value))
      return value
    },
    async delete(key) {
      const existed = (await call('read', key)) !== null
      await call('erase', key)
      return existed
    },
  }
}
```

## Challenge: cached_repository

Write `withCache(repo, { ttl, now })`, a caching wrapper for a repository with async methods. `now()` returns the time in milliseconds, so tests can control it.

- `findById(id)`: the first call asks `repo`. Further calls with the same id get the remembered answer until `ttl` milliseconds have passed since it **arrived**. After exactly `ttl` milliseconds it is out of date.
- Calls that come while the same id is still being fetched share that one request.
- "Not found" (`null`) is remembered like any other answer. A failure is not remembered.
- `save(user)`: passes the call on and returns its result. If it succeeds, the next `findById(user.id)` asks `repo` again.
- Every other method of `repo` keeps working, with the right `this`.

**▶ Run Tests** counts how often the real repository is asked.

```hint
Keep a `Map` from id to an entry `{ promise, expires }`. Storing the promise is what makes simultaneous calls share a request.
---
While the request is running, let `expires` be `Infinity`. When the answer arrives, set `entry.expires = now() + ttl`. When it fails, delete the entry, then throw the error on.
---
To keep the other methods, return a `Proxy`: if the name is `findById` or `save`, return your version; if the value is a function, return it bound with `value.bind(object)`; otherwise return the value.
```

```challenge
function withCache(repo, { ttl, now }) {
  const cache = new Map()
  return {
    async findById(id) {
      if (!cache.has(id)) cache.set(id, await repo.findById(id))
      return cache.get(id)
    },
  }
}
```

```test
let time = 0, broken = false
class Repo { #open = true; constructor() { this.asked = []; this.users = new Map([[1, { id: 1, name: 'Ada' }]]) } async findById(id) { this.asked.push(id); await null; if (broken) throw new Error('offline'); return this.users.get(id) ?? null } async save(user) { await null; if (broken) throw new Error('offline'); this.users.set(user.id, user); return 'saved' } async count() { return this.#open ? this.users.size : -1 } }
const repo = new Repo(), cached = withCache(repo, { ttl: 100, now: () => time })
const [x, y] = await Promise.all([cached.findById(1), cached.findById(1)])
assert x.name === 'Ada' && x === y && repo.asked.length === 1
time = 99; await cached.findById(1); const at99 = repo.asked.length
time = 100; await cached.findById(1)
assert at99 === 1 && repo.asked.length === 2
await cached.findById(7); await cached.findById(7)
assert (await cached.findById(7)) === null && repo.asked.filter((id) => id === 7).length === 1
const saved = await cached.save({ id: 1, name: 'Bo' })
assert saved === 'saved' && (await cached.findById(1)).name === 'Bo' && repo.asked.length === 4 && (await cached.count()) === 1
broken = true
const reasons = await Promise.allSettled([cached.findById(9), cached.findById(9), cached.save({ id: 1, name: 'Cy' })])
const askedNine = repo.asked.filter((id) => id === 9).length
broken = false
assert reasons.every((r) => r.reason?.message === 'offline') && askedNine === 1 && (await cached.findById(9)) === null && (await cached.findById(1)).name === 'Bo' && repo.asked.length === 6
```

```solution
function withCache(repo, { ttl, now }) {
  const cache = new Map()

  function findById(id) {
    const known = cache.get(id)
    if (known && now() < known.expires) return known.promise

    const entry = { expires: Infinity }
    entry.promise = repo.findById(id).then(
      (user) => { entry.expires = now() + ttl; return user },
      (error) => { if (cache.get(id) === entry) cache.delete(id); throw error },
    )
    cache.set(id, entry)
    return entry.promise
  }

  async function save(user) {
    const result = await repo.save(user)
    cache.delete(user.id)
    return result
  }

  return new Proxy(repo, {
    get(object, name) {
      if (name === 'findById') return findById
      if (name === 'save') return save
      const value = object[name]
      return typeof value === 'function' ? value.bind(object) : value
    },
  })
}
```
