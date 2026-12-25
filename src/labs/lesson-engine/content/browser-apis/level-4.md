---
series: browser-apis
level: 4
title: Browser APIs — Putting It Together
lang: javascript
---

# Browser APIs — Putting It Together

The browser APIs you have learned — the environment model, events, Fetch, and storage — are most powerful when used together. A real browser application combines all of them: event listeners respond to user input, Fetch communicates with a server, storage persists state between sessions, and the event loop coordinates all of it asynchronously.

This capstone lesson integrates these APIs into a realistic pattern: a data-loading component that fetches from an API, stores a cache in localStorage, updates the DOM in response to events, handles loading and error states, and cleans up correctly when the component is removed.

## The complete browser API integration pattern

```javascript
// A self-contained "feature module" that integrates events, fetch, and storage:

function createProductSearch(containerEl) {
  // State:
  let currentQuery = ''
  const controller = new AbortController()   // to cancel in-flight requests on cleanup

  // Cache: persist recent results in localStorage to avoid redundant fetches
  function getCached(query) {
    try {
      const raw = localStorage.getItem(`search:${query}`)
      if (!raw) return null
      const { data, ts } = JSON.parse(raw)
      if (Date.now() - ts > 5 * 60 * 1000) return null   // 5-minute TTL
      return data
    } catch { return null }   // JSON parse failure or storage error — treat as miss
  }

  function setCache(query, data) {
    try {
      localStorage.setItem(`search:${query}`, JSON.stringify({ data, ts: Date.now() }))
    } catch {}   // QuotaExceededError — ignore, cache is best-effort
  }

  // Rendering:
  function render(state) {
    if (state.loading) {
      containerEl.innerHTML = '<p>Loading...</p>'
      return
    }
    if (state.error) {
      containerEl.innerHTML = `<p class="error">${state.error}</p>`
      return
    }
    if (!state.results) {
      containerEl.innerHTML = '<p>Type to search...</p>'
      return
    }
    // Product names are server data: textContent, never innerHTML.
    containerEl.replaceChildren(...state.results.map((p) => {
      const item = document.createElement('div')
      item.className = 'product'
      item.dataset.id = p.id
      item.textContent = `${p.name} — $${p.price}`
      return item
    }))
  }

  // Search:
  async function search(query) {
    if (!query) { render({ results: null }); return }
    if (query === currentQuery) return   // this query is already showing or on its way

    currentQuery = query

    // Check cache first:
    const cached = getCached(query)
    if (cached) { render({ results: cached }); return }

    render({ loading: true })

    try {
      const response = await fetch(`/api/products?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = await response.json()
      setCache(query, data.products)
      if (query !== currentQuery) return   // a newer search started meanwhile: don't show stale results
      render({ results: data.products })
    } catch (err) {
      if (err.name === 'AbortError') return   // component was cleaned up — do nothing
      currentQuery = ''   // let the user retry the same query
      render({ error: 'Search failed. Please try again.' })
    }
  }

  // Event delegation on the container for product clicks:
  containerEl.addEventListener('click', (event) => {
    const product = event.target.closest('[data-id]')
    if (!product) return
    console.log('Product selected:', product.dataset.id)
  })

  // Return public API:
  return {
    search,
    destroy() {
      controller.abort()   // cancel any in-flight fetch
      containerEl.innerHTML = ''
    }
  }
}
```

**What this shows:**

```text
What each API is doing in this pattern:

  EVENTS:   addEventListener on containerEl for product clicks (delegation).
            No individual listeners per product — they work for dynamically rendered products.

  FETCH:    GET /api/products?q=... with the AbortController signal.
            AbortError is caught and ignored (the component was destroyed).
            HTTP errors are caught and rendered as user-facing error messages.

  RENDER:   results are built with createElement and textContent, so a product
            whose name contains HTML shows as text instead of running.
            A late response for an older query is dropped (query !== currentQuery).

  STORAGE:  localStorage as a cache with a 5-minute TTL.
            Errors are silently ignored (QuotaExceededError is not fatal).
            Cache key includes the query: search:laptop is separate from search:phone.

  ABORT:    One AbortController for the component's lifetime.
            controller.abort() in destroy() cancels any in-flight fetch.
            Without this, a fetch could resolve after destroy() and try to update a
            removed DOM element.

  EVENT LOOP: All fetch operations are async — the UI remains responsive during loading.
              render() is called synchronously from within the async chain.
```

**CS lens:** This pattern is an implementation of the **observer pattern** applied to browser APIs. The component observes: user events (via addEventListener), network responses (via Fetch/async/await), and time (via the TTL in the cache). Each observation may trigger a state change, which triggers a render. The state — loading, error, results, currentQuery — is the single source of truth. This is the same pattern React's useState, Vue's reactive data, and Svelte's stores implement at a higher level of abstraction.

## Performance considerations for browser APIs

```text
WHAT COSTS WHAT (approximate, varies by browser and hardware):

  DOM read (offsetHeight, scrollTop):  ~microseconds (cheap)
  DOM write (innerHTML, appendChild):  ~microseconds but triggers layout (expensive if forced)
  Forced layout (read after write):    ~1–10 ms (triggers full layout recalculation)
  localStorage read:                   ~microseconds for small data
  localStorage write:                  ~microseconds for small data (disk flush is async in most browsers)
  fetch() network round-trip:          ~50–500 ms (dominant cost — always cache if possible)

PERFORMANCE RULES:
  → Batch DOM updates: do not alternate reads and writes in a loop.
    Reads after writes force the browser to recalculate layout synchronously.
    const heights = elements.map(el => el.offsetHeight)   ← all reads first
    elements.forEach((el, i) => el.style.height = heights[i] + 'px')  ← then all writes

  → Cache API responses: a fetch costs 50–500ms; a localStorage read costs microseconds.
    Cache aggressively, with a reasonable TTL for the data's volatility.

  → Debounce high-frequency events: 'resize', 'scroll', 'mousemove', 'keyup' fire
    dozens of times per second. Processing immediately on each event is expensive.
    Debounce: wait until the event stops firing for N ms before processing.
```

```javascript
// Debounce: delays execution until N ms after the last call
function debounce(fn, delayMs) {
  let timeoutId = null
  return function(...args) {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn.apply(this, args), delayMs)
  }
}

const input = document.querySelector('#search-input')
const searchComponent = createProductSearch(document.querySelector('#results'))

// Without debounce: fires on every keystroke (may be 100ms or less between keystrokes)
// With debounce: fires 300ms after the user stops typing
input.addEventListener('input', debounce((event) => {
  searchComponent.search(event.target.value)
}, 300))
```

```check
A loop sets each element's height, then reads the next element's `offsetHeight`, alternating. Why is it slow?
- [x] Each read after a write forces the browser to recalculate layout immediately, once per element :: Do all the reads first, then all the writes, and layout runs once.
- [ ] Reading `offsetHeight` is a network call :: It's local, but it needs an up-to-date layout.
- [ ] Setting a style is slow on its own :: A write is cheap until something reads layout before the next frame.
```

```check
A search box should fetch results as the user types. Debounce or throttle?
- [x] Debounce: wait until typing pauses, then fetch once for the final text :: Intermediate queries are wasted work.
- [ ] Throttle: fetch at most every 300 ms while typing :: Throttling suits scroll and resize, where intermediate values matter.
- [ ] Neither: fetch on every keystroke :: Six letters, six requests, five wasted.
```

**SE lens:** The debounce pattern is the most impactful single performance improvement for event-driven browser code. A search input without debounce fires a fetch request for every keystroke. For "laptop", that is 6 requests — but only the last matters. The first 5 are wasted. With 300ms debounce, only one request fires (when the user pauses). Debounce is a standard utility in every production browser codebase. Its cousin, throttle (allow at most one call per N ms), is used for scroll and resize handlers where some intermediate events should be processed.

**Common mistakes:**
- Forgetting to call `destroy()` or equivalent cleanup when a component is removed — the AbortController is not aborted, the fetch resolves after the component is gone, the code tries to update innerHTML on a detached DOM node. In frameworks, this is the "setState on an unmounted component" warning.
- Not encoding query parameters in URLs — `fetch('/api?q=' + query)` breaks if query contains `&`, `=`, `+`, or spaces. Always use `encodeURIComponent(query)`.
- Not checking cache before fetching — even a 30-second cache dramatically reduces API traffic for repeated queries. Cache aggressively, invalidate specifically.

**Debug tip:** To monitor all fetch requests from a page: DevTools Network tab, filter by "Fetch/XHR". This shows every request URL, method, status, time, and response size. When a request fires too many times (debounce missing), or takes too long (no cache), or returns wrong data (wrong URL), the Network tab reveals it without modifying source code.

## Challenge: debounced_fetcher

Write `createDebouncedFetcher(fetchFn, delayMs)`. It returns `search(query)`, which returns a promise.

- Each call restarts the wait. Only when `delayMs` passes with no new call does it call `fetchFn(query, signal)` with the latest query.
- A call that a newer call **supersedes** resolves with `null`, whether it was still waiting or its fetch was already in flight.
- When a newer call arrives while a fetch is in flight, abort that fetch's `signal`, so the old request stops using the network.
- The newest call resolves with what `fetchFn` returns.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep one function, `supersede`, that cancels whatever call is pending. Each new call runs it first, then replaces it with its own.
---
Inside `new Promise((resolve, reject) => ...)`, create an `AbortController` and set `supersede = () => { controller.abort(); resolve(null) }`.
---
The timer then calls `fetchFn(query, controller.signal).then(resolve, reject)`. A promise settles only once, so if `resolve(null)` came first, the late result is ignored.
```

```challenge javascript
function createDebouncedFetcher(fetchFn, delayMs) {
  // return search(query): debounced, superseded calls resolve with null
}
```

```test
const calls = []
const fakeFetch = (query, signal) => new Promise((resolve) => { calls.push({ query, signal }); setTimeout(() => resolve({ result: query.toUpperCase() }), query === 'slow' ? 80 : 5) })
const settle = (promise) => Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve('still pending'), 400))])
const search = createDebouncedFetcher(fakeFetch, 30)
const results = await Promise.all([search('a'), search('ab'), search('abc')].map(settle))
assert calls.length === 1 && calls[0].query === 'abc'
assert results[0] === null && results[1] === null && results[2].result === 'ABC'
const slow = search('slow')
await new Promise((resolve) => setTimeout(resolve, 50))
const fresh = search('fresh')
assert await settle(slow) === null && calls[1].signal.aborted === true
assert (await settle(fresh)).result === 'FRESH' && calls.length === 3 && calls[2].signal.aborted === false
const one = await search('one'); const two = await search('two')
assert one.result === 'ONE' && two.result === 'TWO' && calls.length === 5
```

```solution
function createDebouncedFetcher(fetchFn, delayMs) {
  let timer = null
  let supersede = () => {}

  return function search(query) {
    clearTimeout(timer)
    supersede()

    return new Promise((resolve, reject) => {
      const controller = new AbortController()
      supersede = () => {
        controller.abort()
        resolve(null)
      }
      timer = setTimeout(() => {
        fetchFn(query, controller.signal).then(resolve, reject)
      }, delayMs)
    })
  }
}
```

## Challenge: cached_fetcher

A fetch costs tens to hundreds of milliseconds; a cache hit costs nothing. Write `createCachedFetcher(fetchFn, ttlMs, now)`, which returns `get(url)`:

- A successful result is reused for `ttlMs` milliseconds, measured with `now()` (pass a fake clock in tests; it defaults to `Date.now`). At exactly `ttlMs` it's stale.
- Two calls for the same URL at the same time share **one** request: cache the promise, not the result.
- A failure is not cached: the caller gets the rejection, and the next call tries again.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Store `{ promise, storedAt: now() }` in a `Map` the moment you start the request; that's what makes concurrent calls share it.
---
Fresh means `now() - entry.storedAt < ttlMs`.
---
`promise.catch(() => cache.delete(url))` removes a failed request; still return the original promise, so the caller sees the rejection.
```

```challenge javascript
function createCachedFetcher(fetchFn, ttlMs, now = () => Date.now()) {
  // return get(url): cached for ttlMs, concurrent calls share one request
}
```

```test
let clock = 0
const calls = []
const fakeFetch = async (url) => { calls.push(url); if (/fail/.test(url) && calls.filter((u) => u === url).length === 1) throw new Error('503'); return { url, n: calls.length } }
const get = createCachedFetcher(fakeFetch, 1000, () => clock)
const [a, b] = await Promise.all([get('/a'), get('/a')])
assert calls.length === 1 && a === b
clock = 999
assert (await get('/a')).n === 1 && calls.length === 1
clock = 1000
assert (await get('/a')).n === 2 && calls.length === 2
let failed = ''
try { await get('/fail') } catch (error) { failed = error.message }
assert failed === '503' && (await get('/fail')).url === '/fail' && calls.length === 4
assert (await get('/b')).url === '/b' && calls.length === 5
```

```solution
function createCachedFetcher(fetchFn, ttlMs, now = () => Date.now()) {
  const cache = new Map()

  return function get(url) {
    const entry = cache.get(url)
    if (entry && now() - entry.storedAt < ttlMs) return entry.promise

    const promise = fetchFn(url)
    cache.set(url, { promise, storedAt: now() })
    promise.catch(() => {
      if (cache.get(url)?.promise === promise) cache.delete(url)
    })
    return promise
  }
}
```
