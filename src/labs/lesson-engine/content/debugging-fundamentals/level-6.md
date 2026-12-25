---
series: debugging-fundamentals
level: 6
title: Debugging Async Code
lang: javascript
---

# Debugging Async Code

Synchronous code executes one statement after the next in a predictable order. When something goes wrong, the stack trace tells you exactly where. Asynchronous code does not work this way: operations start, yield control, and resume later — possibly in a different order than they were initiated. Error traces span multiple turns of the event loop. Unhandled promise rejections disappear silently. Race conditions appear only under load.

Async bugs are not more complex than sync bugs in principle — the same five-step debugging process applies. But they require additional techniques: understanding the JavaScript event loop, catching errors from promises, and reading async stack traces. By the end of this lesson you will be able to debug async/await code, handle promise errors correctly, and reason about event loop ordering.

## The event loop: why async code behaves this way

To debug async code, you must understand why async code can run out of order.

```text
THE EVENT LOOP — a continuous loop with three components:

  CALL STACK:      Where synchronous code executes. One frame at a time.
                   While the call stack is not empty, nothing else runs.

  TASK QUEUE:      Also called the macrotask queue. Holds callbacks from:
                   setTimeout, setInterval, I/O completion (network, file read).
                   The event loop picks ONE task from here when the call stack is empty.

  MICROTASK QUEUE: Holds resolved promise callbacks (.then, async/await continuations).
                   ALWAYS drains completely before the event loop picks the next task.
                   This makes promises run before the next setTimeout.
```

```javascript
console.log('1 — synchronous')

setTimeout(() => console.log('2 — setTimeout callback'), 0)

Promise.resolve().then(() => console.log('3 — promise .then'))

console.log('4 — synchronous')
```

**What this shows:**

```text
Execution order:

  Call stack runs:
    console.log('1 — synchronous')         → output: "1"
    setTimeout schedules callback in task queue
    Promise.resolve().then schedules callback in MICROTASK queue
    console.log('4 — synchronous')         → output: "4"
    Call stack is now empty.

  Microtask queue drains (before any task):
    promise .then callback runs             → output: "3"

  Task queue (next macrotask):
    setTimeout callback runs               → output: "2"

ACTUAL OUTPUT ORDER: 1, 4, 3, 2

The promise .then runs before the setTimeout even though setTimeout was scheduled first.
Microtasks always run before the next macrotask.
```

**CS lens:** The event loop is the JavaScript runtime's implementation of **cooperative multitasking**: code voluntarily yields control (via await, .then, setTimeout) instead of being preemptively interrupted by the OS scheduler. Unlike threads (which are preemptively scheduled by the OS and can be suspended at any instruction), JavaScript yields control only at explicit `await` points. This means JavaScript code is safe from data races within a single await-to-await block — but between await points, other code can run.

## Async stack traces and their limitations

A synchronous stack trace shows the complete call chain. An async one is harder: after an `await`, the rest of the function runs in a later turn of the event loop, when its callers' frames are no longer on the stack.

```javascript
async function fetchData(url) {
  const response = await fetch(url)   // yields here
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
  return response.json()
}

async function loadUser(id) {
  const data = await fetchData(`/api/users/${id}`)   // yields here
  return data.user
}

async function main() {
  const user = await loadUser('abc')
  console.log(user.name)
}
```

**What this shows:**

```text
When fetchData throws, its callers are not on the call stack: each of them is suspended
at an await, waiting. A plain stack trace would show only:

  Error: HTTP 404 for /api/users/abc
      at fetchData (app.js:3)

Modern V8 (Chrome, and Node.js since version 12) records the chain of awaits for you,
with no flag, and adds it to the trace:

  Error: HTTP 404 for /api/users/abc
      at fetchData (app.js:3)
      at async loadUser (app.js:8)
      at async main (app.js:13)

Two limits remain:
  — The chain only follows await. A callback, .then() or setTimeout breaks it.
  — A trace shows where an error was THROWN, not where the bad value came from.
    If loadUser returned null and main read user.name, the trace would show only main:
    loadUser had already finished. Find the source by checking values, not frames.

Structured logging with a requestId (previous lesson) follows a request across all of these.
```

```check
What does `console.log` print here? `setTimeout(() => console.log('A'), 0); Promise.resolve().then(() => console.log('B')); console.log('C')`
- [ ] A B C :: A timer with 0 ms still waits for the current code and all microtasks.
- [x] C B A :: Synchronous code first, then microtasks (promise callbacks), then the timer.
- [ ] C A B :: Promise callbacks run before timers.
```

```check
`const data = response.json()` without `await`. What is `data.total`?
- [x] `undefined`: `data` is a Promise, and a Promise has no `total` property :: No error is thrown, which is why a missing `await` is so easy to miss.
- [ ] The total, a moment later :: The property read happens immediately, on the Promise.
- [ ] A TypeError :: Reading a missing property gives `undefined`, not an error.
```

## Handling promise errors: the two patterns

Promise errors that are not caught are **unhandled rejections** — they are either silently ignored or cause the process to crash, depending on the runtime version.

```javascript
// WRONG: error from fetch is not caught
async function loadConfig() {
  const response = await fetch('/config')   // if fetch throws, where does the error go?
  return response.json()
}

loadConfig()   // no .catch, no try/catch — error is an unhandled rejection

// In Node.js: "UnhandledPromiseRejectionWarning" (older), then process crash (newer).
// In browser: silent (console warning only, if DevTools is open).
```

```javascript
// CORRECT pattern 1: try/catch inside async functions
async function loadConfig() {
  try {
    const response = await fetch('/config')
    if (!response.ok) throw new Error(`Config load failed: HTTP ${response.status}`)
    return await response.json()
  } catch (err) {
    throw new Error('Failed to load configuration', { cause: err })
  }
}

// CORRECT pattern 2: .catch() at the call site
loadConfig()
  .then(config => startApp(config))
  .catch(err => {
    console.error('Startup failed:', err)
    process.exit(1)
  })
```

**What this shows:**

```text
The rule: every async function that can fail must have BOTH:
  1. Internal error handling (try/catch) to add context and wrap errors.
  2. External handling (.catch or try/catch at the call site) to decide what to do.

Catching inside an async function:
  Converts the async error into a structured error with context.
  Re-throws so the caller can handle it.

Catching at the call site:
  Decides the user-visible outcome: retry, fallback, error message, process exit.
  This is the appropriate level for that decision.
```

## Debugging timing-dependent async bugs

Async bugs often appear only under specific timing conditions — a race between two operations that resolve in different orders depending on network latency, load, or scheduling.

```javascript
// Race condition: two concurrent fetches write to shared state
let cachedUser = null

async function getUser(id) {
  if (cachedUser && cachedUser.id === id) return cachedUser
  const user = await fetchUserFromDB(id)   // async — another call can start here
  cachedUser = user                         // both calls write here — last one wins
  return user
}

// Two simultaneous calls: getUser('a') and getUser('b')
// Both read cachedUser = null → both fetch → both write → one result lost
```

**What this shows:**

```text
TECHNIQUES FOR TIMING-DEPENDENT BUGS:

  1. ADD ARTIFICIAL DELAYS at suspected race points:
     const user = await fetchUserFromDB(id)
     await new Promise(r => setTimeout(r, Math.random() * 50))   // introduce jitter
     cachedUser = user
     If this makes the bug appear more often, it confirms a race condition.

  2. LOG WITH TIMESTAMPS at every operation:
     console.log({ ts: Date.now(), op: 'fetch start',   id })
     console.log({ ts: Date.now(), op: 'fetch complete', id })
     console.log({ ts: Date.now(), op: 'write cache',    id })
     Interleaved timestamps reveal concurrent operations.

  3. SEQUENCE NUMBERS: add a counter to each operation and include it in every log.
     The counter reveals out-of-order completion.
```

**SE lens:** Async error handling is the most commonly neglected aspect of JavaScript codebases. Developers add `try/catch` for synchronous code but forget that `async/await` requires it too. The consequence is silent failures in production: a fetch that fails returns undefined, the code accesses `.data` on undefined, and the user sees a blank page with no error in the logs. The pattern to enforce: every `await` that could fail is inside a `try/catch`, and every async function call at the top level has a `.catch`. Linting rules (`no-floating-promises`) can enforce this automatically.

**Common mistakes:**
- Catching the error but not awaiting the async function — `async function foo() { ... } foo()` without `await` or `.catch` creates an unhandled rejection even if foo() has internal try/catch. The outer `catch` cannot catch what it is not awaiting.
- Using `Promise.all` without understanding that if ONE rejects, ALL results are lost — use `Promise.allSettled` when you need all results even if some fail.
- Assuming sequential execution across two awaits — code between two `await`s is synchronous, but between the `await` yielding and the continuation running, other code CAN run.

**Debug tip:** When an async function seems to silently do nothing, add a `console.error` in every `catch` block before you do anything else. Silent failures are always catch blocks that swallow the error. Find the catch that is not logging, add the log, and the bug becomes visible.

## Challenge: fix_async_error_handling

`fetchOrderSummary(orderId, api)` has three error-handling problems. `api` gives it `fetch(url)` and `fetchOrderItems(orderId)`, so the tests can pass in fakes.

Fix all three:

1. `response.json()` returns a Promise and isn't awaited, so `data.status` is always `undefined`.
2. A failed HTTP response (`response.ok` is `false`) is treated as success. Throw an `Error` whose message contains the order id and `response.status`.
3. If `fetchOrderItems` fails, rethrow as `new Error(`could not load items for ${orderId}`, { cause })`, so the log says which order.

A cancelled order still returns `null`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const data = await response.json()`.
---
Check `if (!response.ok)` before reading the body.
---
`try { items = await api.fetchOrderItems(orderId) } catch (cause) { throw new Error(..., { cause }) }`.
```

```challenge javascript
async function fetchOrderSummary(orderId, api) {
  const response = await api.fetch(`/api/orders/${orderId}`)
  const data = response.json()
  if (data.status === 'cancelled') return null
  const items = await api.fetchOrderItems(orderId)
  return { id: orderId, total: data.total, itemCount: items.length }
}
```

```test
const fakeApi = (body, ok = true, itemsFail = false) => ({ fetch: async () => ({ ok, status: ok ? 200 : 503, json: async () => body }), fetchOrderItems: async () => { if (itemsFail) throw new Error('db down'); return [{ id: 1 }, { id: 2 }] } })
const summary = await fetchOrderSummary('o-9', fakeApi({ status: 'active', total: 49.99 }))
assert summary.id === 'o-9' && summary.total === 49.99 && summary.itemCount === 2
assert (await fetchOrderSummary('o-3', fakeApi({ status: 'cancelled', total: 5 }))) === null
let httpError = null; try { await fetchOrderSummary('o-5', fakeApi({}, false)) } catch (e) { httpError = e }
assert /o-5/.test(httpError?.message) && /503/.test(httpError.message)
let itemsError = null; try { await fetchOrderSummary('o-7', fakeApi({ status: 'active', total: 1 }, true, true)) } catch (e) { itemsError = e }
assert itemsError?.message === 'could not load items for o-7' && itemsError.cause?.message === 'db down'
```

```solution
async function fetchOrderSummary(orderId, api) {
  const response = await api.fetch(`/api/orders/${orderId}`)
  if (!response.ok) throw new Error(`order ${orderId}: HTTP ${response.status}`)
  const data = await response.json()
  if (data.status === 'cancelled') return null
  let items
  try {
    items = await api.fetchOrderItems(orderId)
  } catch (cause) {
    throw new Error(`could not load items for ${orderId}`, { cause })
  }
  return { id: orderId, total: data.total, itemCount: items.length }
}
```

## Challenge: stale_response_race

A search box sends a request on every keystroke. Bug report: "sometimes the results are for what I typed earlier". The requests for `'a'` and `'ab'` race, and when `'a'` is slower its old results arrive last and overwrite the new ones.

Write `latestOnly(fetcher)`: it returns a function that takes the same arguments as `fetcher`, calls it, and resolves with its result only if no newer call has been made since; a superseded call resolves with `null` instead.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep a counter in the closure; each call takes `const id = ++latest`.
---
After `await fetcher(...args)`, compare: if `id !== latest`, a newer call exists.
---
`return id === latest ? result : null`.
```

```challenge javascript
function latestOnly(fetcher) {
  return (...args) => fetcher(...args)
}
```

```test
const slowFetch = (q, ms) => new Promise((resolve) => setTimeout(() => resolve(`results for ${q}`), ms))
const search = latestOnly(slowFetch); const first = search('a', 40); const second = search('ab', 5)
assert (await second) === 'results for ab' && (await first) === null
assert (await search('abc', 1)) === 'results for abc'
const s2 = latestOnly(slowFetch); const x = s2('x', 5); const y = s2('y', 20); const z = s2('z', 10)
assert (await x) === null && (await y) === null && (await z) === 'results for z'
const add = latestOnly(async (a, b) => a + b)
assert (await add(2, 3)) === 5
```

```solution
function latestOnly(fetcher) {
  let latest = 0
  return async (...args) => {
    const id = ++latest
    const result = await fetcher(...args)
    return id === latest ? result : null
  }
}
```
