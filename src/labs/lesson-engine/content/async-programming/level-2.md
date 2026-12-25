---
series: async-programming
level: 2
title: Async/Await Patterns and Pitfalls
lang: javascript
---

# Async/Await Patterns and Pitfalls

`async/await` is syntactic sugar over Promises. It makes async code look synchronous, which makes it easier to read and reason about. But the underlying behaviour is still Promise-based, and several subtle bugs arise from misunderstanding what `await` does and when to use it.

By the end of this lesson you will understand the correct patterns for sequential and parallel execution, how error handling works with `async/await`, the most common pitfalls (including the notorious sequential-when-parallel bug), and how to use `async/await` in loops and with iterators.

## What `async/await` actually does

```javascript
// This async function:
async function fetchUser(id) {
  const response = await fetch(`/api/users/${id}`)
  const data = await response.json()
  return data
}

// Is exactly equivalent to this Promise chain:
function fetchUser(id) {
  return fetch(`/api/users/${id}`)
    .then(response => response.json())
    .then(data => data)
}
```

**What this shows:**

```text
async/await MECHANICS:
  'async' keyword: makes the function return a Promise.
    Even if you 'return 42', the caller gets Promise.resolve(42).

  'await' keyword: suspends the current function and resumes when the Promise settles.
    The call stack is freed while suspended.
    When the Promise fulfills, execution resumes with the resolved value.
    When the Promise rejects, an exception is thrown at the await point.

  ERROR HANDLING: rejected Promises become thrown exceptions.
    try { const data = await fetchUser(id) } catch (err) { /* handle err */ }
    is equivalent to:
    fetchUser(id).catch(err => { /* handle err */ })
```

## Error handling patterns

```javascript
// Pattern 1: try/catch wrapping the whole sequence
async function loadUserPage(userId) {
  try {
    const user = await fetchUser(userId)
    const orders = await fetchOrders(userId)
    return renderPage(user, orders)
  } catch (err) {
    // ALL errors from ALL awaits land here
    // Problem: you don't know which fetch failed
    return renderErrorPage(err)
  }
}

// Pattern 2: per-operation catch for different handling
async function loadUserPage(userId) {
  let user
  try {
    user = await fetchUser(userId)
  } catch (err) {
    throw new Error(`User not found: ${userId}`, { cause: err })
  }

  let orders
  try {
    orders = await fetchOrders(userId)
  } catch (err) {
    orders = []   // orders are optional — fall back to empty
  }

  return renderPage(user, orders)
}

// Pattern 3: async helper that returns [error, value] tuple (Go-style)
async function tryAsync(promise) {
  try {
    return [null, await promise]
  } catch (err) {
    return [err, null]
  }
}

const [userErr, user] = await tryAsync(fetchUser(userId))
if (userErr) return { error: 'User load failed' }

const [ordersErr, orders] = await tryAsync(fetchOrders(userId))
const safeOrders = ordersErr ? [] : orders
```

```check
What does an `async` function return when you call it?
- [x] A Promise, always, even if its body returns a plain value :: `return 5` inside it means "the promise fulfils with 5".
- [ ] The value of its `return` statement :: The caller gets a promise; `await` unwraps it.
- [ ] `undefined` until it finishes :: The promise is returned immediately.
```

```check
`try { await fetchUser() } catch (e) { ... }`: does the `catch` see a rejection from `fetchUser`?
- [ ] No, `try/catch` only catches synchronous errors :: With `await`, a rejection is thrown at that line.
- [x] Yes: `await` turns the rejection into a thrown error at that line :: That's why async/await lets you use ordinary try/catch.
- [ ] Only if `fetchUser` is also `async` :: Any rejected promise works.
```

## The sequential-when-parallel bug

The most common async/await mistake: accidentally running things sequentially that could run in parallel.

```javascript
// BUG: sequential execution — each await waits for the previous to complete
// Total time: fetchUser + fetchOrders + fetchInventory (e.g., 3 × 300ms = 900ms)
async function loadDashboardSlow(userId) {
  const user      = await fetchUser(userId)       // wait 300ms
  const orders    = await fetchOrders(userId)     // wait 300ms AFTER user
  const inventory = await fetchInventory(userId)  // wait 300ms AFTER orders
  return { user, orders, inventory }
}

// FIXED: parallel execution — all start simultaneously
// Total time: max(fetchUser, fetchOrders, fetchInventory) (e.g., 300ms)
async function loadDashboardFast(userId) {
  const [user, orders, inventory] = await Promise.all([
    fetchUser(userId),
    fetchOrders(userId),
    fetchInventory(userId),
  ])
  return { user, orders, inventory }
}
```

**What this shows:**

```text
WHEN TO AWAIT SEQUENTIALLY:
  → When the second operation depends on the first result:
      const user = await fetchUser(userId)
      const orders = await fetchOrders(user.accountId)   // needs user.accountId first

  → When the second operation must not start until the first completes:
      await lockDatabase()
      await runMigration()   // only start after lock acquired
      await unlockDatabase()

WHEN TO AWAIT IN PARALLEL (use Promise.all):
  → When the operations are independent (neither needs the other's result)
  → When all results are needed before proceeding
  → When performance matters

KEY DIAGNOSTIC: "Could these two awaits happen at the same time?"
  If yes: use Promise.all. If no: sequential await is correct.
```

**CS lens:** The sequential-vs-parallel distinction is the core of concurrent program analysis. Sequential operations have a **happens-before** relationship (A must complete before B starts). Parallel operations have no happens-before constraint between them (A and B can interleave freely). `await` enforces happens-before. `Promise.all` removes the happens-before constraint and allows interleaving. Identifying which pairs of operations have a required happens-before relationship — and which do not — is the fundamental skill of async programming.

## Async in loops

```javascript
// MISTAKE: await inside .map() doesn't wait for all iterations
async function processOrders(orderIds) {
  const results = orderIds.map(async (id) => {
    return await processOrder(id)   // async map returns Promise[], not results
  })
  // results is an array of Promises, not an array of results!
  return results   // WRONG: caller gets unresolved Promises
}

// CORRECT: Promise.all over the mapped Promises
async function processOrders(orderIds) {
  const promises = orderIds.map(id => processOrder(id))   // start all immediately
  return await Promise.all(promises)   // wait for all to complete
}

// SEQUENTIAL iteration with for...of (when order matters or one depends on previous)
async function processOrdersInSequence(orderIds) {
  const results = []
  for (const id of orderIds) {
    const result = await processOrder(id)   // await each one
    results.push(result)
  }
  return results
}
```

```javascript
// CONTROLLED CONCURRENCY, in batches: at most N at once, but each batch waits for its
// slowest item. The semaphore in the next level keeps N running at all times.
async function processWithConcurrencyLimit(items, processItem, limit = 5) {
  const results = []
  for (let i = 0; i < items.length; i += limit) {
    const chunk = items.slice(i, i + limit)
    const chunkResults = await Promise.all(chunk.map(processItem))
    results.push(...chunkResults)
  }
  return results
}

// Usage: process up to 5 orders at a time (avoid overwhelming the database)
const results = await processWithConcurrencyLimit(thousandOrders, processOrder, 5)
```

## Async iterators and generators

```javascript
// Async generator: produces values asynchronously, consumed with for await...of
async function* fetchPages(baseUrl) {
  let page = 1
  while (true) {
    const response = await fetch(`${baseUrl}?page=${page}`)
    const { items, hasNextPage } = await response.json()
    yield items        // produces a value (resumes the caller)
    if (!hasNextPage) break
    page++
  }
}

// Consumer: for await...of works with async generators
async function collectAllItems(url) {
  const allItems = []
  for await (const page of fetchPages(url)) {
    allItems.push(...page)
    if (allItems.length > 10000) break   // can stop early
  }
  return allItems
}
```

**SE lens:** Async generators are the JavaScript implementation of **lazy sequences over asynchronous data sources**. Each `yield` is a checkpoint: the generator pauses, the consumer processes the yielded value, and then the generator resumes and fetches the next batch. This is the correct model for paginated APIs, database cursors, and streaming data — fetch only what is needed, when it is needed, without loading the entire dataset into memory. The consumer controls the pace via the `for await...of` loop.

**Common mistakes:**
- Forgetting `await` before a Promise — `const user = fetchUser(id)` — `user` is a Promise, not the user object. Accessing `user.name` returns `undefined`. The function does not throw; it silently produces wrong results. Modern TypeScript and ESLint can catch this.
- `await` in a class constructor — constructors cannot be async. Use a static factory: `static async create() { const instance = new MyClass(); await instance.init(); return instance; }`.
- Unhandled rejection from floating Promises — `processInBackground(item)` without `await` — if it rejects, the rejection is unhandled. Either `await` it, or attach `.catch(handleError)` to the floating Promise.

**Debug tip:** When sequential code that "should be parallel" is slow: check every `await` and ask "is this result needed before the next line?" If not, extract it and use `Promise.all`. To measure: `console.time('parallel')` before and `console.timeEnd('parallel')` after your Promise.all. Compare with the sequential version — the speedup should be proportional to the number of operations minus the slowest one.

## Challenge: parallel_data_loader

Load an order page with as much in parallel as the data allows:

- `order`: `fetcher('/orders/' + orderId)`, no dependencies;
- `shipping`: `fetcher('/shipping/' + orderId)`, no dependencies;
- `catalog`: `fetcher('/catalog')`, no dependencies;
- `user`: `fetcher('/users/' + order.userId)`, needs the order first.

Return `{ order, user, shipping, catalog }`; a failure in any load rejects. The tests' fetcher records when each call starts and ends. Shipping is slow (60 ms, the others 20 ms): the three independent loads must all **start before any of them finishes**, and the user must be requested as soon as the order arrives, without waiting for shipping.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Start the three independent loads without awaiting each one: `const orderP = fetcher(...)`, and so on.
---
You only need the order before the user: `const order = await orderP`, then start the user fetch.
---
Wait for the rest together at the end: `const [user, shipping, catalog] = await Promise.all([fetcher('/users/' + order.userId), shippingP, catalogP])`.
```

```challenge javascript
async function loadOrderPage(orderId, fetcher) {
  const order = await fetcher('/orders/' + orderId)
  const user = await fetcher('/users/' + order.userId)
  const shipping = await fetcher('/shipping/' + orderId)
  const catalog = await fetcher('/catalog')
  return { order, user, shipping, catalog }
}
```

```test
const events = []; const replies = { '/orders/o1': { id: 'o1', userId: 'u1' }, '/users/u1': { name: 'Alice' }, '/shipping/o1': { status: 'shipped' }, '/catalog': { items: [] }, '/shipping/o2': { status: 'packed' } }
const fetcher = async (url) => { events.push('start ' + url); await new Promise((r) => setTimeout(r, url.startsWith('/shipping') ? 60 : 20)); events.push('end ' + url); if (!(url in replies)) throw new Error('unknown ' + url); return replies[url] }
const data = await loadOrderPage('o1', fetcher)
const at = (name) => events.findIndex((e) => e === name)
assert data.order.id === 'o1' && data.user.name === 'Alice' && data.shipping.status === 'shipped' && data.catalog.items.length === 0
const firstEnd = events.findIndex((e) => e.startsWith('end'))
assert firstEnd === 3 && events.slice(0, 3).every((e) => e.startsWith('start')) && at('start /users/u1') > 2
assert at('start /users/u1') > at('end /orders/o1') && at('start /users/u1') < at('end /shipping/o1')
let failed = null; try { await loadOrderPage('o2', fetcher) } catch (e) { failed = e }
assert failed instanceof Error
```

```solution
async function loadOrderPage(orderId, fetcher) {
  const orderP = fetcher('/orders/' + orderId)
  const shippingP = fetcher('/shipping/' + orderId)
  const catalogP = fetcher('/catalog')
  const order = await orderP
  const [user, shipping, catalog] = await Promise.all([
    fetcher('/users/' + order.userId),
    shippingP,
    catalogP,
  ])
  return { order, user, shipping, catalog }
}
```

## Challenge: async_in_loops

`items.forEach(async (item) => { await save(item) })` is a classic bug: `forEach` doesn't wait for the async callbacks, so the function moves on (and returns) before any save has finished.

Write the two loops you actually want:

- `inSequence(items, fn)`: calls `fn(item)` for one item at a time, waiting for each to finish before starting the next; resolves with the results in order.
- `allAtOnce(items, fn)`: starts every call immediately and resolves with the results in order once all are done.

The tests' `fn` takes 10 ms and counts how many calls are running at once.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`inSequence`: a `for...of` loop with `results.push(await fn(item))`; `for...of` (unlike `forEach`) waits at each `await`.
---
`allAtOnce`: `items.map(fn)` starts every call and gives an array of promises.
---
`Promise.all(...)` of that array keeps the input order, whatever order they finish in.
```

```challenge javascript
async function inSequence(items, fn) {
  const results = []
  items.forEach(async (item) => {
    results.push(await fn(item))
  })
  return results
}

async function allAtOnce(items, fn) {
  const results = []
  for (const item of items) results.push(await fn(item))
  return results
}
```

```test
let running = 0; let peak = 0
const work = async (n) => { running++; peak = Math.max(peak, running); await new Promise((r) => setTimeout(r, 10 + (n % 3))); running--; return n * 10 }
const sequential = await inSequence([1, 2, 3, 4], work)
assert sequential.join() === '10,20,30,40'
assert peak === 1
peak = 0; const parallel = await allAtOnce([5, 4, 3, 2, 1], work)
assert parallel.join() === '50,40,30,20,10' && peak === 5
assert (await inSequence([], work)).length === 0 && (await allAtOnce([], work)).length === 0
```

```solution
async function inSequence(items, fn) {
  const results = []
  for (const item of items) results.push(await fn(item))
  return results
}

async function allAtOnce(items, fn) {
  return Promise.all(items.map(fn))
}
```
