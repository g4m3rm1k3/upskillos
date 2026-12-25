---
series: performance-engineering
level: 1
title: Caching — The Fastest Operation Is No Operation
lang: javascript
---

# Caching — The Fastest Operation Is No Operation

The fastest way to perform an operation is to not perform it at all. Caching stores the result of an expensive operation and returns the stored result on subsequent requests. When caching is applied correctly, a database query that takes 50ms becomes a memory lookup that takes microseconds.

Caching is one of the highest-leverage performance techniques, but it introduces complexity: stale data, cache invalidation, memory limits, and cold starts. The art of caching is knowing what to cache, for how long, at which layer, and when to invalidate. By the end of this lesson you will be able to implement in-memory caching, TTL-based expiry, LRU eviction, and know when caching is the right tool.

## Why caching works: the memory hierarchy

```text
MEMORY HIERARCHY (latency to access):
  CPU registers:        ~0.3 ns
  L1 cache:             ~1 ns
  L2 cache:             ~5 ns
  L3 cache:             ~20 ns
  RAM:                  ~100 ns
  SSD:                  ~100,000 ns  (0.1ms)
  HDD:                  ~10,000,000 ns (10ms)
  Network (same city):  ~1,000,000 ns  (1ms)
  Database query:       ~5,000,000 ns to ~100,000,000 ns (5ms–100ms)

CACHING PRINCIPLE:
  Move data from slow storage to fast storage when it is likely to be needed again.
  Trade space (in fast storage) for time (avoiding slow storage).
  
  If a database query takes 50ms and is called 1,000 times/second,
  and the result is valid for 60 seconds:
    WITHOUT CACHE: 50ms × 1,000 calls/s = 50,000ms of database wait per second
    WITH CACHE:    50ms × 1 call per 60s = ~0.8ms of database wait per second
    SPEEDUP:       ~60,000×
```

## Implementing a simple in-memory cache

```javascript
function createCache(options = {}) {
  const { ttlMs = 60_000, maxSize = 1000 } = options
  const store = new Map()   // key → { value, expiresAt }

  function get(key) {
    const entry = store.get(key)
    if (!entry) return undefined
    if (Date.now() > entry.expiresAt) {
      store.delete(key)
      return undefined   // expired
    }
    return entry.value
  }

  function set(key, value, ttl = ttlMs) {
    if (store.size >= maxSize) {
      // Simple eviction: delete the oldest entry (first in insertion order)
      const firstKey = store.keys().next().value
      store.delete(firstKey)
    }
    store.set(key, { value, expiresAt: Date.now() + ttl })
  }

  function del(key) {
    store.delete(key)
  }

  function clear() {
    store.clear()
  }

  function size() {
    return store.size
  }

  return { get, set, del, clear, size }
}
```

## The cache-aside pattern

The most common caching pattern: check the cache first; if miss, load from the source and populate the cache.

```javascript
const userCache = createCache({ ttlMs: 5 * 60 * 1000 })   // 5 minute TTL

async function getUser(id) {
  // 1. Check cache
  const cached = userCache.get(`user:${id}`)
  if (cached !== undefined) {
    return cached   // cache HIT: return immediately
  }

  // 2. Cache MISS: load from database
  const user = await db.users.findById(id)

  // 3. Populate cache for next time
  userCache.set(`user:${id}`, user)

  return user
}

// Cache invalidation: when data changes, delete the cache entry
async function updateUser(id, changes) {
  const user = await db.users.update(id, changes)
  userCache.del(`user:${id}`)   // invalidate so next read gets fresh data
  return user
}
```

**What this shows:**

```text
CACHE-ASIDE vs WRITE-THROUGH:
  Cache-aside (lazy population):
    → Cache is populated on first miss
    → First read after startup is slow (cold cache)
    → Easy to implement
    → Data in cache is at most TTL seconds stale

  Write-through (eager population):
    → Cache is populated when data is written
    → Reads of data written since startup hit the cache
    → More complex: writes must update both cache AND database
    → Little staleness: every write through the application updates the cache
      (writes that bypass it, such as a manual SQL fix, still leave stale entries)

  Write-behind (async):
    → Writes go to cache first, database later (in the background)
    → Fastest writes
    → Risk: data loss if cache crashes before database is updated
    → Only for non-critical data
```

**CS lens:** The cache-aside pattern is an implementation of **memoisation** at the service layer. In functional programming, memoisation stores the result of a pure function call keyed by its inputs. In the service layer, the "function" is a database query and the "input" is the query key (user ID, query string). The TTL adds the concept of **temporal validity** — the cached value is valid for a finite time, after which the system pretends it was never computed. This models the idea that data can change and caches become stale.

```check
Why does caching work at all?
- [x] Access is uneven: a small set of keys gets most of the requests, and recently used data tends to be used again :: Locality makes a small cache catch most requests.
- [ ] Memory is always faster than computing :: Not always; caching pays when recomputing or refetching is expensive.
- [ ] Caches never go stale :: Staleness is the main cost of caching.
```

```check
In the cache-aside pattern, what happens on a miss?
- [ ] The cache fetches from the database by itself :: That's read-through; in cache-aside the application does it.
- [x] The application reads the database, stores the result in the cache, and returns it :: The application owns both the cache and the source of truth.
- [ ] The request fails until the cache is warmed :: A miss is just slower.
```

## LRU cache: eviction based on recency

The Least Recently Used (LRU) cache evicts the least recently accessed item when full. This is better than evicting the oldest insert (FIFO) because recently-used items are more likely to be needed again.

```javascript
class LRUCache {
  #capacity
  #cache    // Map preserves insertion order; we move accessed items to end
            // → end = most recently used; beginning = least recently used

  constructor(capacity) {
    this.#capacity = capacity
    this.#cache = new Map()
  }

  get(key) {
    if (!this.#cache.has(key)) return undefined
    // Move to end (mark as recently used):
    const value = this.#cache.get(key)
    this.#cache.delete(key)
    this.#cache.set(key, value)
    return value
  }

  set(key, value) {
    if (this.#cache.has(key)) {
      this.#cache.delete(key)     // will re-insert at end
    } else if (this.#cache.size >= this.#capacity) {
      // Evict least recently used (first entry in Map)
      const lruKey = this.#cache.keys().next().value
      this.#cache.delete(lruKey)
    }
    this.#cache.set(key, value)
  }

  get size() { return this.#cache.size }
}
```

**What this shows:**

```text
LRU CACHE: HOW IT WORKS
  Capacity: 3 items
  Sequence: get A, get B, get C, get A, get D

  After [A, B, C]:  cache = [A, B, C]   (all fit)
  get A:            cache = [B, C, A]   (A moved to end — recently used)
  get D (evict LRU): B is least recently used → cache = [C, A, D]

WHY LRU IS BETTER THAN FIFO:
  In practice, recently used items are more likely to be used again
  ("temporal locality of reference").
  LRU exploits this by keeping recently used items and evicting old ones.
  How much better depends on the access pattern: measure the hit rate on real traffic.
```

## Caching layers in a real system

```text
THE CACHING HIERARCHY:

  CLIENT (browser):
    → HTTP cache (Cache-Control headers): resources cached in the browser
    → Service Worker cache: explicit control over cached requests/responses
    → In-memory (JS variables): values computed once, reused in the session

  CDN (Content Delivery Network):
    → Caches static assets (images, JS, CSS) and API responses
    → Serves from a location near the user (< 50ms vs 200ms for distant servers)
    → Cache-Control: public, max-age=86400 → cache for 1 day in the CDN

  APPLICATION SERVER:
    → In-memory cache (LRU, TTL-based): cache computed values, DB results
    → Shared cache (Redis): cache shared across multiple server instances
      (in-process cache is per-instance — 3 servers = 3 separate caches)

  DATABASE:
    → Query result cache: DB engine caches results of frequent queries
    → Buffer pool: DB caches disk pages in RAM
    → Indexes: pre-computed lookup structures (a form of caching)
```

**SE lens:** The correct caching layer depends on the access pattern. Static assets (images, JS) belong in the CDN — close to users, long TTL, no server involvement after first request. User-specific data belongs in the application server cache (keyed by user ID), with short TTL. Shared computed results (daily report, global config) belong in Redis — all server instances see the same cached value. Choosing the wrong layer causes either cache misses (data is cached too far away) or stale data problems (data cached too far from the source).

**Common mistakes:**
- No cache invalidation strategy — caching without a plan for when to expire or delete entries leads to permanently stale data. Define TTL upfront; invalidate on write.
- Caching mutable shared state — caching data that changes frequently makes the cache more harmful than helpful (stale reads) and adds complexity (invalidation on every write). Only cache data that changes infrequently relative to how often it is read.
- Over-caching — caching data that is cheap to compute, unique per request, or changes on every write. Cache only data that is expensive to produce AND is requested more often than it changes.

**Debug tip:** Cache hit rate is the key metric for cache effectiveness: `hit rate = cache hits / (cache hits + cache misses)`. A cache with 50% hit rate is barely helpful — half the time it's a miss anyway. A cache with 95%+ hit rate is very effective. Measure hit rate before claiming the cache is working. Also measure memory usage: a cache that consumes 8 GB is not free — that memory is not available for the application's actual data.

## Challenge: memoise

Write `memoize(fn, options)`, a general cache wrapper:

- The cache key is `keyFn(...args)`, by default `JSON.stringify(args)` of **all** the arguments, so `add(1, 2)` and `add(1, 3)` don't collide.
- An entry lives for `ttlMs` milliseconds (default forever), measured with `now()` (default `Date.now`); at exactly `ttlMs` it's expired.
- For an async `fn`, cache the **promise**, so two calls at the same time share one request. If the promise rejects, remove the entry so the next call tries again.
- The returned function has `.cache` (a `Map` of key to `{ value, expiresAt }`), `.invalidate(key)` and `.clear()`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const key = keyFn(...args)`; a hit is `entry && now() < entry.expiresAt`.
---
Store `{ value, expiresAt: now() + ttlMs }`. With `ttlMs = Infinity` that's `Infinity`, which never expires.
---
For a promise (`typeof value.then === 'function'`), attach `value.then(undefined, () => cache.delete(key))`, but only delete if the entry still holds that same promise.
```

```challenge javascript
function memoize(fn, options = {}) {
  // cache by key, with ttl, promises shared, failures not cached
}
```

```test
let calls = 0
const add = memoize((a, b) => { calls++; return a + b })
assert add(1, 2) === 3 && add(1, 2) === 3 && add(1, 3) === 4 && calls === 2
let clock = 0
const doubled = memoize((x) => { calls++; return x * 2 }, { ttlMs: 50, now: () => clock })
calls = 0; doubled(7); clock = 49; doubled(7); clock = 50; doubled(7)
assert calls === 2 && doubled.cache.get('[7]').value === 14 && doubled.cache.get('[7]').expiresAt === 100
let fetches = 0
const fetchUser = memoize(async (id) => { fetches++; await new Promise((resolve) => setTimeout(resolve, 5)); if (id === 'bad') throw new Error('404'); return { id } })
const [first, second] = await Promise.all([fetchUser('a'), fetchUser('a')])
assert fetches === 1 && first === second && first.id === 'a'
let failed = 0
try { await fetchUser('bad') } catch { failed++ }
try { await fetchUser('bad') } catch { failed++ }
assert failed === 2 && fetches === 3 && !fetchUser.cache.has('["bad"]')
const shout = memoize((user) => { calls++; return user.name.toUpperCase() }, { keyFn: (user) => user.id })
calls = 0; shout({ id: 1, name: 'ada' }); shout({ id: 1, name: 'ignored' }); shout.invalidate(1); shout({ id: 1, name: 'ada' })
assert calls === 2 && shout.cache.size === 1
shout.clear()
assert shout.cache.size === 0
```

```solution
function memoize(fn, { ttlMs = Infinity, keyFn = (...args) => JSON.stringify(args), now = () => Date.now() } = {}) {
  const cache = new Map()

  function memoized(...args) {
    const key = keyFn(...args)
    const entry = cache.get(key)
    if (entry && now() < entry.expiresAt) return entry.value

    const value = fn(...args)
    cache.set(key, { value, expiresAt: now() + ttlMs })
    if (value && typeof value.then === 'function') {
      value.then(undefined, () => {
        if (cache.get(key)?.value === value) cache.delete(key)
      })
    }
    return value
  }

  memoized.cache = cache
  memoized.invalidate = (key) => cache.delete(key)
  memoized.clear = () => cache.clear()
  return memoized
}
```

## Challenge: lru_cache

A cache without a limit is a memory leak. Write `class LRUCache`, which keeps at most `capacity` entries and evicts the **least recently used** one when full.

- `new LRUCache(capacity, onEvict)`: `capacity` must be a positive integer, else `RangeError('capacity must be a positive integer')`. `onEvict(key, value)` is called for each eviction (optional).
- `get(key)`: the value or `undefined`; a hit makes the key the most recently used.
- `set(key, value)`: adds or updates (an update also makes it most recent), evicts if over capacity, returns the cache for chaining.
- `has(key)` (doesn't count as a use), `size`, and `keys()` from least to most recently used.

Every operation must take constant time. The tests do 100,000 operations on a cache of 5,000: a version that searches an array on every access is far too slow. A `Map` remembers insertion order: deleting a key and setting it again moves it to the end.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Store entries in one `Map`. The first key in `map.keys()` is always the least recently used.
---
`get`: if present, `delete` it and `set` it again to move it to the end. Careful: a stored value can be `0` or `''`, so test with `has`, not truthiness.
---
`set`: delete, set, then if `size > capacity`, take `map.keys().next().value`, delete it and call `onEvict`.
```

```challenge javascript
class LRUCache {
  // capacity, get, set, has, size, keys(), eviction
}
```

```test
const evicted = []
const cache = new LRUCache(2, (key, value) => evicted.push(`${key}=${value}`))
cache.set('a', 1).set('b', 2)
cache.get('a'); cache.set('c', 3)
assert evicted.join() === 'b=2' && cache.keys().join() === 'a,c' && cache.size === 2
cache.set('a', 10); cache.set('d', 4)
assert cache.get('a') === 10 && evicted.join() === 'b=2,c=3' && cache.keys().join() === 'd,a'
assert cache.has('d') && cache.keys().join() === 'd,a' && cache.get('missing') === undefined
const single = new LRUCache(1)
single.set('x', 0)
let threw = ''
try { new LRUCache(0) } catch (error) { threw = error.message }
assert single.get('x') === 0 && single.has('x') && threw === 'capacity must be a positive integer'
const big = new LRUCache(5000)
const started = Date.now()
for (let i = 0; i < 100000; i++) { big.set(i % 7000, i); big.get((i * 7) % 7000) }
assert Date.now() - started < 400 && big.size === 5000
```

```solution
class LRUCache {
  #capacity
  #entries = new Map()
  #onEvict

  constructor(capacity, onEvict = () => {}) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('capacity must be a positive integer')
    this.#capacity = capacity
    this.#onEvict = onEvict
  }

  get size() {
    return this.#entries.size
  }

  has(key) {
    return this.#entries.has(key)
  }

  get(key) {
    if (!this.#entries.has(key)) return undefined
    const value = this.#entries.get(key)
    this.#entries.delete(key)
    this.#entries.set(key, value)
    return value
  }

  set(key, value) {
    this.#entries.delete(key)
    this.#entries.set(key, value)
    if (this.#entries.size > this.#capacity) {
      const oldestKey = this.#entries.keys().next().value
      const oldestValue = this.#entries.get(oldestKey)
      this.#entries.delete(oldestKey)
      this.#onEvict(oldestKey, oldestValue)
    }
    return this
  }

  keys() {
    return [...this.#entries.keys()]
  }
}
```
