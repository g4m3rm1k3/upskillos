---
series: async-programming
level: 3
title: Async Patterns — Queues, Retries, and Cancellation
lang: javascript
---

# Async Patterns — Queues, Retries, and Cancellation

Production async code goes beyond simple `await fetch()`. Real systems must handle: operations that might fail and should be retried, concurrent operations that must be limited so they don't overwhelm a downstream service, long-running operations that can be cancelled, and tasks that must execute in order even when produced concurrently.

These patterns appear in every real backend: the retry-with-backoff for flaky network calls, the semaphore for database connection limits, the cancellation token for user-initiated aborts, and the work queue for ordered processing. By the end of this lesson you will be able to implement and apply all four.

## Retry with exponential backoff

Transient failures (network hiccups, temporary rate limiting, brief database unavailability) should be retried. The backoff ensures that retries don't overwhelm a recovering service.

```javascript
async function withRetry(asyncFn, options = {}) {
  const {
    maxAttempts = 3,
    baseDelayMs = 200,
    maxDelayMs  = 5000,
    shouldRetry = (err) => true,   // by default, retry any error
  } = options

  let lastError
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await asyncFn(attempt)
    } catch (err) {
      lastError = err
      if (attempt === maxAttempts || !shouldRetry(err)) {
        throw err
      }

      // Exponential backoff with jitter: delay = base * 2^(attempt-1) ± jitter
      const expDelay = baseDelayMs * Math.pow(2, attempt - 1)
      const jitter   = Math.random() * baseDelayMs   // randomise to avoid thundering herd
      const delay    = Math.min(expDelay + jitter, maxDelayMs)

      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  throw lastError
}

// Usage:
const data = await withRetry(
  () => fetch('/api/data').then(r => r.json()),
  {
    maxAttempts: 4,
    baseDelayMs: 100,
    shouldRetry: (err) => err.status !== 400 && err.status !== 404,
    // Don't retry client errors (400, 404) — only server errors and network failures
  }
)
```

**What this shows:**

```text
EXPONENTIAL BACKOFF:
  Attempt 1: fails → wait ~200ms
  Attempt 2: fails → wait ~400ms
  Attempt 3: fails → wait ~800ms
  Attempt 4: fails → throw

JITTER:
  Without jitter: all clients retry at the same time → thundering herd
  With jitter: retries are spread out → recovering service is not re-overwhelmed

shouldRetry:
  Retry transient errors: 500, 503, network failure, timeout
  Don't retry: 400 (bad request), 401 (auth), 404 (not found) — retrying won't help
```

**CS lens:** Exponential backoff is an example of **adaptive rate control** — the client reduces its request rate in response to congestion or failure signals from the server. This is the same principle as TCP congestion control: when packet loss is detected, the sender halves its sending rate and grows exponentially again. The distributed systems insight: in a system where many clients are hammering a partially-failed server, the fastest recovery comes when each client backs off independently and at random intervals (jitter), rather than synchronising their retries.

## Semaphore: limiting concurrency

A semaphore limits how many async operations can run simultaneously.

```javascript
function createSemaphore(maxConcurrent) {
  let running = 0
  const queue = []

  function release() {
    running--
    if (queue.length > 0) {
      const { resolve } = queue.shift()
      running++
      resolve()
    }
  }

  async function acquire() {
    if (running < maxConcurrent) {
      running++
      return
    }
    // Wait for a slot to become available
    await new Promise(resolve => queue.push({ resolve }))
  }

  return {
    async run(asyncFn) {
      await acquire()
      try {
        return await asyncFn()
      } finally {
        release()
      }
    },
    get running() { return running },
    get queued() { return queue.length },
  }
}

// Usage: limit database queries to 5 concurrent
const dbSemaphore = createSemaphore(5)

async function queryUserBatch(userIds) {
  return Promise.all(
    userIds.map(id => dbSemaphore.run(() => db.users.findById(id)))
  )
}
// Even if userIds has 1,000 entries:
// Promise.all starts all 1,000 operations
// But the semaphore limits to 5 running at a time
// The rest wait in the queue
```

**What this shows:**

```text
SEMAPHORE USE CASES:
  → Database connection pools (don't exceed 10 concurrent connections)
  → Third-party API limits on requests in flight (at most 5 at a time). A semaphore caps
    how many run at once, not how many per minute: a rate limit needs a timer as well
  → File system operations (don't open too many files simultaneously)
  → Memory control (don't load too many large objects simultaneously)

WITHOUT A SEMAPHORE:
  Promise.all(1000 ids.map(fetchUser)) → 1,000 simultaneous database queries
  → Database overwhelmed, connections exhausted, everything slows down or fails

WITH SEMAPHORE(10):
  10 queries run, 990 wait
  As each of the 10 completes, one from the queue starts
  The database never sees more than 10 simultaneous queries
```

```check
Why does retry with backoff wait 100, 200, 400 ms instead of retrying immediately?
- [x] A struggling server needs time to recover; instant retries add load just when it's weakest :: Growing waits give it room; jitter stops every client retrying at the same moment.
- [ ] Timers are required by the Promise API :: Nothing requires a wait; it's a choice for the server's sake.
- [ ] Because the first error is always permanent :: Retries are for temporary errors.
```

```check
A semaphore of size 3 runs 10 tasks. At most how many run at the same moment?
- [ ] 10 :: That's `Promise.all` with no limit.
- [x] 3 :: The rest wait in a queue and start as running tasks finish.
- [ ] 1 :: That's a semaphore (or mutex) of size 1.
```

## Cancellation with AbortController

Long-running operations should be cancellable. The browser's `AbortController` pattern can be used in Node.js too, and is the standard approach.

```javascript
function fetchWithCancellation(url, signal) {
  return fetch(url, { signal })   // AbortController.signal passed to fetch
}

// Usage: cancel pending fetch when user navigates away
function createCancellableSearch(onResult, onError) {
  let currentController = null

  return {
    search(query) {
      // Cancel any previous in-flight search
      currentController?.abort()
      currentController = new AbortController()

      const { signal } = currentController

      fetchWithCancellation(`/api/search?q=${encodeURIComponent(query)}`, signal)
        .then(r => r.json())
        .then(data => {
          if (!signal.aborted) onResult(data)
        })
        .catch(err => {
          if (err.name === 'AbortError') return   // expected — user typed more
          onError(err)
        })
    },

    cancel() {
      currentController?.abort()
    },
  }
}
```

```javascript
// Propagating cancellation through a multi-step operation
async function longProcess(signal) {
  // Check cancellation at each step
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError')

  const step1 = await doStep1(signal)

  if (signal.aborted) throw new DOMException('Aborted', 'AbortError')

  const step2 = await doStep2(step1, signal)

  return step2
}

// Or: listen for the abort event to clean up
async function streamData(signal) {
  signal.addEventListener('abort', () => cleanupResources())
  // ... do work
}
```

**SE lens:** AbortController implements the **cooperative cancellation** pattern — the cancellation is requested by the controller, but honoured by the operation. This is different from **preemptive cancellation** (forcibly killing a thread), which is unsafe because it can leave shared resources in inconsistent states. Cooperative cancellation is safe: the operation checks the signal at safe checkpoints and stops cleanly. This is why `AbortError` is a first-class concept in the Fetch API and why the signal propagates through every layer.

## Work queue: ordered async processing

```javascript
// A work queue processes items in order, one at a time,
// but accepts items concurrently (from multiple producers)
function createWorkQueue(processor) {
  let tail = Promise.resolve()   // the end of the current queue

  return {
    enqueue(item) {
      // Chain the new item to the end of the queue
      tail = tail
        .then(() => processor(item))
        .catch(err => {
          console.error('Queue item failed:', err)
          // Continue processing the queue even after a failure
        })
      return tail
    },
    get pending() {
      // Returns a Promise that resolves when all current items are processed
      return tail
    }
  }
}

// Usage: process payments in order (can't process the same account concurrently)
const paymentQueue = createWorkQueue(async (payment) => {
  await db.begin()
  try {
    await processPayment(payment)
    await db.commit()
  } catch (err) {
    await db.rollback()
    throw err
  }
})

// Multiple producers can enqueue concurrently:
paymentQueue.enqueue(payment1)   // starts processing
paymentQueue.enqueue(payment2)   // waits for payment1
paymentQueue.enqueue(payment3)   // waits for payment2
// Processing order: payment1 → payment2 → payment3 (guaranteed)
```

**What this shows:**

```text
WORK QUEUE VS Promise.all:
  Promise.all:  all start simultaneously, complete in any order
  Work queue:   each starts after the previous completes, strictly ordered

WORK QUEUE USE CASES:
  → Processing events that affect the same resource (payments to the same account)
  → Ensuring database writes happen in order (audit log, event sourcing)
  → Rate-limited API calls that must happen in order
  → User actions that must be serialised (undo/redo stack)
```

**Common mistakes:**
- Retrying non-idempotent operations — retrying a POST that creates a resource may create duplicates. Only retry idempotent operations (GET, PUT) or implement idempotency keys (unique request IDs that the server uses to deduplicate).
- Not handling the AbortError — cancellation via AbortController throws an AbortError in the promise chain. If you have a `catch` that handles all errors the same way, it will treat cancellation as an error. Always check `err.name === 'AbortError'` and handle it separately (usually by doing nothing — the cancellation was intentional).
- Semaphore deadlock — if `asyncFn` inside `semaphore.run()` awaits another call to `semaphore.run()`, both will be waiting for the semaphore that neither holds. Deadlock. Never nest semaphore acquisitions for the same semaphore.

**Debug tip:** When debugging concurrency issues: add timestamps to each operation and log them. `console.log('[${Date.now()}] Operation X started/completed')` reveals whether operations overlap, whether they are truly parallel, and whether the order matches expectations. For race conditions: add `Math.random() * 100ms` artificial delays to exaggerate timing differences and make the race reliably reproducible.

## Challenge: retry_semaphore

Implement retry with exponential backoff and a semaphore for concurrency control.

```hint
`withRetry`: a `for` loop over attempts; `return await asyncFn()` inside `try` returns on the first success.
---
In `catch`, remember the error; if attempts remain, wait `baseDelayMs * 2 ** (attempt - 1)` ms. After the loop, throw the last error.
---
Semaphore: keep `active` and a queue of waiting starters. `run(fn)` returns a promise; start the task when `active < maxConcurrent`, otherwise queue it; when a task finishes, `active--` and start the next queued one.
```

```challenge
async function withRetry(asyncFn, { maxAttempts = 3, baseDelayMs = 50 } = {}) {
  // asyncFn: async function to call
  // Retries up to maxAttempts times on failure
  // Delay between attempts: baseDelayMs * 2^(attempt-1) (no jitter needed for this test)
  // If all attempts fail: throw the last error
}

function createSemaphore(maxConcurrent) {
  // Returns: { run(asyncFn): Promise } — limits concurrent executions to maxConcurrent
  // Tasks exceeding the limit wait for a slot to become available
}
```

```test
let attempts = 0; const t0 = Date.now()
const result = await withRetry(async () => { attempts++; if (attempts < 3) throw new Error('transient'); return 'success' }, { maxAttempts: 3, baseDelayMs: 20 })
assert result === 'success' && attempts === 3 && Date.now() - t0 >= 55
attempts = 0; let lastError = null; try { await withRetry(async () => { attempts++; throw new Error('always fails ' + attempts) }, { maxAttempts: 2, baseDelayMs: 5 }) } catch (e) { lastError = e }
assert lastError?.message === 'always fails 2' && attempts === 2
const sem = createSemaphore(2); let running = 0; let peak = 0
const tasks = Array.from({ length: 5 }, (_, i) => sem.run(async () => { running++; peak = Math.max(peak, running); await new Promise((r) => setTimeout(r, 15)); running--; return i * 2 }))
const values = await Promise.all(tasks)
assert peak === 2 && values.join() === '0,2,4,6,8'
const one = createSemaphore(1); let oneError = null; try { await one.run(async () => { throw new Error('task failed') }) } catch (e) { oneError = e }
assert oneError?.message === 'task failed' && (await Promise.race([one.run(async () => 'still works'), new Promise((r) => setTimeout(() => r('stuck: the failed task never gave its slot back'), 300))])) === 'still works'
```

```solution
async function withRetry(asyncFn, { maxAttempts = 3, baseDelayMs = 50 } = {}) {
  let lastError
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await asyncFn()
    } catch (error) {
      lastError = error
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, baseDelayMs * 2 ** (attempt - 1)))
      }
    }
  }
  throw lastError
}

function createSemaphore(maxConcurrent) {
  let active = 0
  const waiting = []
  const next = () => {
    if (active >= maxConcurrent || waiting.length === 0) return
    active++
    const { fn, resolve, reject } = waiting.shift()
    Promise.resolve()
      .then(fn)
      .then(resolve, reject)
      .finally(() => {
        active--
        next()
      })
  }
  return {
    run(fn) {
      return new Promise((resolve, reject) => {
        waiting.push({ fn, resolve, reject })
        next()
      })
    },
  }
}
```


## Challenge: abortable_sleep

Cancellation in JavaScript goes through an `AbortSignal`. Write `sleep(ms, signal)`:

- it resolves after `ms` milliseconds;
- if `signal` is already aborted, it rejects at once;
- if `signal` aborts while waiting, it rejects then and **clears its timer**;
- the rejection is an `Error` whose `name` is `'AbortError'`;
- `signal` is optional.

Remove your abort listener when the sleep finishes normally, so a long-lived signal doesn't collect listeners.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Inside `new Promise((resolve, reject) => { ... })`: check `signal?.aborted` first and reject straight away.
---
Otherwise `const timer = setTimeout(done, ms)` and `signal?.addEventListener('abort', onAbort)`.
---
`onAbort` clears the timer and rejects; `done` removes the listener and resolves. Build the error with `new Error('aborted')` and set `error.name = 'AbortError'`.
```

```challenge javascript
function sleep(ms, signal) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
```

```test
const t0 = Date.now(); await sleep(20)
assert Date.now() - t0 >= 15
const early = new AbortController(); early.abort(); let first = null; try { await sleep(1000, early.signal) } catch (e) { first = e }
assert first?.name === 'AbortError'
let cleared = 0; const realClear = globalThis.clearTimeout; const mid = new AbortController(); setTimeout(() => mid.abort(), 10); const t1 = Date.now(); let second = null; globalThis.clearTimeout = (id) => { cleared++; return realClear(id) }; try { await sleep(1000, mid.signal) } catch (e) { second = e } finally { globalThis.clearTimeout = realClear }
assert second?.name === 'AbortError'
assert Date.now() - t1 < 900
assert cleared === 1
const kept = new AbortController(); let removed = 0; const realRemove = kept.signal.removeEventListener.bind(kept.signal); kept.signal.removeEventListener = (...args) => { removed++; return realRemove(...args) }; await sleep(5, kept.signal)
assert removed === 1
```

```solution
function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const abortError = () => {
      const error = new Error('aborted')
      error.name = 'AbortError'
      return error
    }
    if (signal?.aborted) {
      reject(abortError())
      return
    }
    const onAbort = () => {
      clearTimeout(timer)
      reject(abortError())
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort)
  })
}
```
