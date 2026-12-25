---
series: async-programming
level: 4
title: Async Programming — Putting It Together
lang: javascript
---

# Async Programming — Putting It Together

The four concepts you have learned — the event loop model, Promises, async/await patterns, and production patterns (retry, semaphore, cancellation, work queue) — are the complete toolkit for writing reliable async JavaScript. This capstone lesson integrates them into a realistic scenario: a resilient API client that handles parallelism, retries, rate limiting, and cancellation.

## The design: a resilient API client

```text
REQUIREMENTS:
  1. Fetches data from a paginated API
  2. Fetches pages in parallel (up to 3 concurrent)
  3. Retries failed fetches up to 2 times (exponential backoff)
  4. Can be cancelled mid-fetch via an AbortSignal
  5. Collects all results, reports partial success on failure
  6. Provides progress callbacks
```

## The implementation

```javascript
async function fetchAllPages(baseUrl, options = {}) {
  const {
    maxPages       = Infinity,
    concurrency    = 3,
    maxRetries     = 2,
    retryBaseMs    = 100,
    signal         = null,
    onProgress     = () => {},
  } = options

  // Step 1: discover total pages from the first page
  const firstPage = await fetchPageWithRetry(baseUrl, 1, { maxRetries, retryBaseMs, signal })
  const totalPages = Math.min(firstPage.totalPages, maxPages)

  onProgress({ loaded: 1, total: totalPages, page: 1 })

  if (totalPages === 1) {
    return { items: firstPage.items, errors: [] }
  }

  // Step 2: fetch remaining pages with concurrency limit
  const semaphore = createSemaphore(concurrency)
  const results = []
  const errors = []

  const remainingPages = Array.from({ length: totalPages - 1 }, (_, i) => i + 2)

  await Promise.allSettled(
    remainingPages.map(pageNum =>
      semaphore.run(async () => {
        if (signal?.aborted) return   // honour cancellation

        try {
          const page = await fetchPageWithRetry(baseUrl, pageNum, { maxRetries, retryBaseMs, signal })
          results.push({ pageNum, items: page.items })
          onProgress({ loaded: results.length + 1, total: totalPages, page: pageNum })
        } catch (err) {
          if (err.name !== 'AbortError') {
            errors.push({ pageNum, error: err.message })
          }
        }
      })
    )
  )

  // Sort results by page number (pages complete out of order)
  results.sort((a, b) => a.pageNum - b.pageNum)
  const allItems = [
    ...firstPage.items,
    ...results.flatMap(r => r.items),
  ]

  return { items: allItems, errors }
}

async function fetchPageWithRetry(baseUrl, pageNum, { maxRetries, retryBaseMs, signal }) {
  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

    try {
      const url = `${baseUrl}?page=${pageNum}`
      const response = await fetch(url, { signal })
      if (!response.ok) throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status })
      return await response.json()
    } catch (err) {
      if (err.name === 'AbortError') throw err   // don't retry aborts
      if (attempt > maxRetries) throw err        // exhausted retries

      const delay = retryBaseMs * Math.pow(2, attempt - 1)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
}

function createSemaphore(max) {
  let running = 0
  const queue = []

  return {
    async run(fn) {
      await new Promise(resolve => {
        if (running < max) { running++; resolve() }
        else queue.push(resolve)
      })
      try {
        return await fn()
      } finally {
        running--
        if (queue.length > 0) {
          const next = queue.shift()
          running++
          next()
        }
      }
    }
  }
}
```

```check
In a resilient client, which errors should be retried?
- [x] Temporary ones: timeouts, network failures, 503 and 429 responses :: Retrying a 400 or 404 just repeats the same wrong request.
- [ ] Every error, as many times as possible :: Permanent errors never succeed and retries add load.
- [ ] None: retries hide bugs :: Without retries, every brief network blip becomes a user-facing failure.
```

```check
Why combine a concurrency limit with retries, instead of `Promise.all` over every page?
- [ ] `Promise.all` can't handle more than 10 promises :: It handles any number; the server is the limit.
- [x] Firing every request at once can overload the server or hit its rate limit, causing the very errors you then retry :: A limit keeps the load steady.
- [ ] Limits make each request faster :: Each request takes as long; the total load is what changes.
```

## Trace: what happens during a 5-page fetch

```text
EXECUTION TRACE for fetchAllPages('/api/items', { maxPages: 5, concurrency: 2 }):

  t=0ms:
    Fetch page 1 (discover total pages)
    
  t=200ms (page 1 returns):
    totalPages = 5
    onProgress({ loaded: 1, total: 5, page: 1 })
    Start semaphore with max=2
    Start page 2 (slot 1)
    Start page 3 (slot 2)
    Pages 4, 5 queue behind semaphore

  t=350ms (page 3 returns first):
    results.push({ pageNum: 3, items: [...] })
    onProgress({ loaded: 2, total: 5, page: 3 })
    semaphore releases slot → page 4 starts

  t=380ms (page 2 returns):
    results.push({ pageNum: 2, items: [...] })
    onProgress({ loaded: 3, total: 5, page: 2 })
    semaphore releases slot → page 5 starts

  t=500ms (pages 4 and 5 return):
    results.push({ pageNum: 4 }), onProgress(...)
    results.push({ pageNum: 5 }), onProgress(...)

  Final:
    results.sort((a,b) => a.pageNum - b.pageNum)
    → [page2, page3, page4, page5] correctly ordered
    allItems = [...page1.items, ...page2.items, ...page3.items, ...]
    return { items: allItems, errors: [] }
```

**CS lens:** The fetch-all-pages pattern is a classic **parallel map with bounded concurrency** — a fundamental concurrent programming construct. The semaphore bounds the fan-out; `Promise.allSettled` collects all results (including failures); the sort restores order after out-of-order completion. This pattern appears in database query batching, file processing pipelines, and any system where you want to process N items faster than N-sequential but safer than N-parallel.

## When async goes wrong: debugging checklist

```text
SYMPTOM: Async function returns undefined
  CAUSE: Missing 'await' — function returns a Promise, caller reads it as a value
  FIX: Add 'await' before the async call; check that the async function 'return's a value

SYMPTOM: Sequential execution where parallel was expected
  CAUSE: 'await' inside .map() without Promise.all, or multiple top-level awaits
  FIX: Collect Promises into an array, then Promise.all([...promises])

SYMPTOM: UnhandledPromiseRejection
  CAUSE: A floating Promise (no await, no .catch()) rejected
  FIX: Add 'await' or chain .catch() to every Promise that might reject

SYMPTOM: Memory leak in long-running process
  CAUSE: EventEmitter listeners never removed, AbortController signals never resolved,
         Promises holding closures never settled
  FIX: Remove listeners in cleanup; ensure every Promise settles

SYMPTOM: Operations run too slowly despite parallelism
  CAUSE: Semaphore limit too low, or operations are sequential due to missed await
  FIX: Profile with timestamps; increase semaphore limit if safe; check for sequential awaits

SYMPTOM: Race condition (non-deterministic results)
  CAUSE: Shared mutable state updated by concurrent operations
  FIX: Use a work queue to serialise access, or use immutable state
```

## Challenge: resilient_fetch_all

Fetch a list of URLs with bounded concurrency and retries. `fetchAll(urls, fetcher, { concurrency = 2, maxRetries = 1 })`:

- never more than `concurrency` calls to `fetcher` running at once;
- a failed URL is tried again, up to `maxRetries` more times (so `maxRetries + 1` attempts in all);
- resolves with `{ results, errors }`: `results[i]` is the data for `urls[i]`, or `null` if it failed every attempt; `errors` lists `{ url, error }` (the last error's message) for each failed URL, in URL order.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep the semaphore idea: start `concurrency` workers that each take the next index from a shared counter until none are left.
---
Each worker fetches its URL in a retry loop: `for (let attempt = 0; attempt <= maxRetries; attempt++)`.
---
Write into `results[i]` (pre-filled with `null`) so the order matches `urls`; collect failures into an array indexed by URL position, then filter out the gaps.
```

```challenge javascript
async function fetchAll(urls, fetcher, { concurrency = 2, maxRetries = 1 } = {}) {
  const results = []
  const errors = []
  for (const url of urls) {
    try {
      results.push(await fetcher(url))
    } catch (error) {
      errors.push({ url, error: error.message })
    }
  }
  return { results, errors }
}
```

```test
let running = 0; let peak = 0; const starts = {}
const fetcher = async (url) => { starts[url] = (starts[url] ?? 0) + 1; running++; peak = Math.max(peak, running); await new Promise((r) => setTimeout(r, 10)); running--; if (url.startsWith('fail') || (url === 'flaky' && starts[url] === 1)) throw new Error('fetch failed: ' + url); return { url } }
const { results, errors } = await fetchAll(['a', 'fail1', 'b', 'flaky', 'c', 'fail2'], fetcher, { concurrency: 2, maxRetries: 1 })
assert results.length === 6 && results[0].url === 'a' && results[1] === null && results[3].url === 'flaky' && results[5] === null
assert errors.length === 2 && errors[0].url === 'fail1' && errors[1].url === 'fail2' && errors[0].error === 'fetch failed: fail1'
assert peak === 2 && starts.fail1 === 2 && starts.flaky === 2 && starts.a === 1
peak = 0; const three = await fetchAll(['x', 'y', 'z', 'w'], fetcher, { concurrency: 3, maxRetries: 0 })
assert peak === 3 && three.errors.length === 0 && three.results.map((r) => r.url).join() === 'x,y,z,w'
```

```solution
async function fetchAll(urls, fetcher, { concurrency = 2, maxRetries = 1 } = {}) {
  const results = urls.map(() => null)
  const failures = []
  let nextIndex = 0

  async function fetchWithRetries(url) {
    let lastError
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return { ok: true, data: await fetcher(url) }
      } catch (error) {
        lastError = error
      }
    }
    return { ok: false, error: lastError }
  }

  async function worker() {
    while (nextIndex < urls.length) {
      const i = nextIndex++
      const outcome = await fetchWithRetries(urls[i])
      if (outcome.ok) results[i] = outcome.data
      else failures[i] = { url: urls[i], error: outcome.error.message }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, urls.length) }, worker)
  await Promise.all(workers)
  return { results, errors: failures.filter(Boolean) }
}
```

## Challenge: follow_the_cursor

Many APIs return a page at a time: `{ items, next }`, where `next` is the cursor for the following page or `null` on the last one. Write `fetchAllPages(fetchPage, { maxPages = 100 })`:

- call `fetchPage(null)` for the first page, then `fetchPage(next)` with each page's cursor, **one after another** (each request needs the previous answer);
- resolve with all the items, in order;
- if there would be more than `maxPages` pages, reject with an `Error` whose message contains `maxPages`, so a server bug that never sends `next: null` can't loop forever.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`let cursor = null`, then a loop that calls `await fetchPage(cursor)` and pushes the page's items.
---
Stop when `page.next === null`; otherwise `cursor = page.next`.
---
Count the pages; when the count reaches `maxPages` and `next` is still not `null`, throw.
```

```challenge javascript
async function fetchAllPages(fetchPage, { maxPages = 100 } = {}) {
  const page = await fetchPage(null)
  return page.items
}
```

```test
const pages = { start: { items: [1, 2], next: 'p2' }, p2: { items: [3], next: 'p3' }, p3: { items: [4, 5], next: null } }; const asked = []
const fetchPage = async (cursor) => { asked.push(cursor); return pages[cursor ?? 'start'] }
assert (await fetchAllPages(fetchPage)).join() === '1,2,3,4,5' && asked.join() === ',p2,p3'
assert (await fetchAllPages(async () => ({ items: [], next: null }))).length === 0
let loop = null; try { await fetchAllPages(async (c) => ({ items: [1], next: (c ?? 0) + 1 }), { maxPages: 5 }) } catch (e) { loop = e }
assert /maxPages/.test(loop?.message)
assert (await fetchAllPages(async (c) => ({ items: [c ?? 0], next: c === 4 ? null : (c ?? 0) + 1 }), { maxPages: 5 })).join() === '0,1,2,3,4'
```

```solution
async function fetchAllPages(fetchPage, { maxPages = 100 } = {}) {
  const items = []
  let cursor = null
  for (let count = 1; ; count++) {
    const page = await fetchPage(cursor)
    items.push(...page.items)
    if (page.next === null) return items
    if (count >= maxPages) throw new Error(`more than maxPages (${maxPages}) pages`)
    cursor = page.next
  }
}
```
