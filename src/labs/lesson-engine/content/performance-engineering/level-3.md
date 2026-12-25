---
series: performance-engineering
level: 3
title: Performance Engineering — Putting It Together
lang: javascript
---

# Performance Engineering — Putting It Together

The three tools you have learned — measurement and diagnosis, caching, and database query optimisation — address the most common categories of performance problems in web applications. This capstone lesson integrates them into a complete performance improvement workflow: profile, identify the bottleneck, apply the right fix, measure the improvement.

## The complete performance workflow

```text
STEP 1: ESTABLISH A BASELINE
  Before changing anything, measure the current performance.
  Record: p50, p95, p99 latency; throughput (RPS); error rate.
  This is your before state. Without it, you cannot measure improvement.

STEP 2: REPRODUCE THE PROBLEM
  Find a specific scenario that demonstrates the slowness.
  A reproducible test case (load test, specific request) is essential.
  Symptoms like "the dashboard page is slow" must become:
    "GET /api/dashboard?userId=123 takes 4.2 seconds at 50 concurrent users"

STEP 3: PROFILE
  Run the specific scenario with profiling enabled.
  Find the function or operation that dominates execution time.
  Do not trust your intuition — always look at the profile.

STEP 4: IDENTIFY THE BOTTLENECK
  Where is the time spent?
    → Database queries (EXPLAIN, query logging)
    → Memory allocation (heap profiler, GC events)
    → Synchronous computation (CPU profiler)
    → Network I/O (external API calls, latency measurement)

STEP 5: APPLY THE FIX
  Algorithm: reduce complexity (O(n²) → O(n))
  Cache: cache expensive results (database, computation, external API)
  Batch: eliminate N+1 queries
  Parallelise: run independent operations concurrently (Promise.all)
  Index: add database index for frequent query patterns

STEP 6: MEASURE AGAIN
  Re-run the scenario with profiling.
  Compare before and after measurements.
  Did the fix actually help? By how much?
  Is there a new bottleneck now?

STEP 7: ITERATE
  Fix the next bottleneck. Repeat until the performance goal is met.
  Stop when the goal is met — further optimisation has diminishing returns.
```

## Case study: slow dashboard API

```javascript
// BEFORE: slow implementation of a dashboard API endpoint

app.get('/api/dashboard/:userId', async (req, res) => {
  const { userId } = req.params

  // Sequential queries (N+1 pattern):
  const user = await db.query('SELECT * FROM users WHERE id = ?', [userId])
  // Takes 15ms

  const orders = await db.query('SELECT * FROM orders WHERE user_id = ?', [userId])
  // Takes 20ms — sequential, not parallel

  const products = []
  for (const order of orders) {
    // N+1: one query per order!
    const orderProducts = await db.query(
      'SELECT * FROM products WHERE id IN (?)',
      [order.product_ids]
    )
    products.push(...orderProducts)
  }
  // If 50 orders: 50 queries × 5ms = 250ms

  // Recomputed on every request (no cache):
  const stats = {
    totalOrders: orders.length,
    totalSpent: orders.reduce((sum, o) => sum + o.total, 0),
    averageOrderValue: orders.reduce((sum, o) => sum + o.total, 0) / orders.length,
  }
  // totalSpent is computed twice — unnecessary work

  res.json({ user, orders, stats, products: [...new Set(products)] })
})

// PROFILE RESULTS:
//   Total: 320ms
//   user query: 15ms (5% of time)
//   orders query: 20ms (6% of time)
//   N+1 product queries: 250ms (78% of time) ← BOTTLENECK
//   stats computation: 2ms (negligible)
```

```javascript
// AFTER: optimised implementation

// Cache for user data (changes rarely):
const userCache = createCache({ ttlMs: 5 * 60 * 1000 })   // 5 min TTL

app.get('/api/dashboard/:userId', async (req, res) => {
  const { userId } = req.params

  // 1. Cache user lookup:
  let user = userCache.get(`user:${userId}`)
  if (!user) {
    user = await db.query('SELECT * FROM users WHERE id = ?', [userId])
    userCache.set(`user:${userId}`, user)
  }

  // 2. Parallel queries (user and orders are independent):
  const [_, orders] = await Promise.all([
    Promise.resolve(user),   // already loaded above
    db.query('SELECT * FROM orders WHERE user_id = ?', [userId]),
  ])

  // 3. Batch product query (eliminate N+1):
  const allProductIds = [...new Set(orders.flatMap(o => o.product_ids))]
  const products = allProductIds.length > 0
    ? await db.query('SELECT * FROM products WHERE id IN (?)', [allProductIds])
    : []

  // 4. Single-pass stats computation:
  let totalSpent = 0
  for (const order of orders) totalSpent += order.total
  const stats = {
    totalOrders: orders.length,
    totalSpent,
    averageOrderValue: orders.length > 0 ? totalSpent / orders.length : 0,
  }

  res.json({ user, orders, stats, products })
})

// AFTER PROFILE:
//   Total: 25ms (cache hit for user: 0ms, orders: 20ms, batch products: 5ms)
//   Speedup: 320ms → 25ms = 12.8× faster
//   p99 improvement: similar — the bottleneck was the N+1, which is now fixed
```

**CS lens:** The optimisation applied three separate transformations: (1) memoisation (user cache), (2) parallelisation (simultaneous queries), and (3) batch processing (N+1 → 1 query). Each addresses a different aspect of the performance model. Together they reduce the execution time from 320ms to 25ms — a 12.8× speedup. This is Amdahl's Law in action: the bottleneck (N+1 at 78% of time) was eliminated first, producing most of the speedup. The remaining 22% (user and order queries) was further reduced by caching and parallelisation.

```check
Average response time is 80 ms, but users complain the app is slow. What should you look at?
- [x] The tail: p95 and p99. A few very slow requests barely move the average but are what users notice :: A user making 20 requests per page hits the p95 on most page loads.
- [ ] Nothing; 80 ms is fast :: The average hides the slow requests.
- [ ] The fastest requests :: They're not the ones causing complaints.
```

```check
What is the right order for a performance fix?
- [ ] Optimise everything that looks slow, then measure :: Most of that work won't matter.
- [x] Measure, find the biggest bottleneck, fix only that, measure again :: The next bottleneck is often somewhere else entirely.
- [ ] Rewrite in a faster language :: The bottleneck is usually I/O or an algorithm, which a rewrite keeps.
```

## Performance anti-patterns

```text
ANTI-PATTERN: PREMATURE OPTIMISATION
  Optimising before measuring, optimising code that is not the bottleneck,
  adding caching to avoid work that is already fast.
  Result: complex code with no performance benefit.
  
  Fix: measure first. Only optimise code that is measured to be slow.

ANTI-PATTERN: CACHE EVERYTHING
  Adding a cache to every function that accesses the database.
  Result: complex invalidation logic, stale data bugs, memory exhaustion.
  
  Fix: cache only data that is expensive AND read significantly more often than it changes.

ANTI-PATTERN: OVER-INDEXING
  Creating an index on every database column.
  Result: slow inserts, high disk usage, no query benefit for unqueried columns.
  
  Fix: add indexes only where EXPLAIN shows a table scan on a frequently-run query.

ANTI-PATTERN: DENORMALISATION WITHOUT MEASUREMENT
  Duplicating data to avoid joins, before checking whether joins are actually slow.
  Result: data consistency problems, complex update logic, no performance benefit.
  
  Fix: check EXPLAIN for join performance first. Most joins on indexed columns are fast.

ANTI-PATTERN: INFINITE CACHE TTL
  Caching data forever without expiry, or with a TTL longer than data freshness allows.
  Result: users see stale data; cache invalidation logic is wrong or missing.
  
  Fix: set TTL based on how stale the data is acceptable to be.
```

**SE lens:** Every performance optimisation is a tradeoff: caching trades freshness for speed; indexing trades write speed for read speed; denormalisation trades consistency for query simplicity. These tradeoffs are not inherently good or bad — they depend on the specific access patterns, data freshness requirements, and team capacity to manage the complexity. Performance engineering is about choosing the right tradeoffs, not blindly applying every available technique. The right performance improvement is the one that achieves the performance goal with the minimum increase in complexity.

## Challenge: optimise_user_stats

Write `getUserStats(userIds, db, cache)`, returning `{ [userId]: { name, email, orderCount, totalSpent, averageOrderValue } }`.

- Check the cache first (`cache.get('stats:' + id)`); only ids that miss go to the database.
- Load the missing users with **one** `db.queryUsers(ids)` and their orders with **one** `db.queryOrdersByUser(ids)` (orders carry `user_id`), started **at the same time**.
- A user with no orders has `orderCount: 0`, `totalSpent: 0` and `averageOrderValue: 0`, not `NaN`.
- Cache each computed result under `'stats:' + id`. An id the database doesn't know is left out of the result and not cached.
- If every id was cached, make no database calls at all.

Each database call takes 30 ms in the tests.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Split the ids into cached results and a `missing` list first. If `missing` is empty, return.
---
`Promise.all([db.queryUsers(missing), db.queryOrdersByUser(missing)])` runs both at once. Group the orders by `user_id` in one pass with a `Map`.
---
`averageOrderValue: orders.length ? totalSpent / orders.length : 0`.
```

```challenge javascript
async function getUserStats(userIds, db, cache) {
  // cache first, then two parallel queries for the rest
}
```

```test
const calls = { users: [], orders: [] }
const delay = () => new Promise((resolve) => setTimeout(resolve, 30))
const db = { queryUsers: async (ids) => { calls.users.push(ids); await delay(); return ids.filter((id) => id !== '9').map((id) => ({ id, name: 'User' + id, email: id + '@test.com' })) }, queryOrdersByUser: async (ids) => { calls.orders.push(ids); await delay(); return [{ id: 'o1', user_id: '1', total: 100 }, { id: 'o2', user_id: '1', total: 50 }, { id: 'o3', user_id: '2', total: 200 }].filter((o) => ids.some((id) => id === o.user_id)) } }
const store = new Map()
const cache = { get: (k) => store.get(k), set: (k, v) => store.set(k, v) }
const started = Date.now()
const stats = await getUserStats(['1', '2', '3'], db, cache)
const elapsed = Date.now() - started
assert stats['1'].orderCount === 2 && stats['1'].totalSpent === 150 && stats['1'].averageOrderValue === 75 && stats['1'].name === 'User1'
assert stats['3'].orderCount === 0 && stats['3'].totalSpent === 0 && stats['3'].averageOrderValue === 0
assert calls.users.length === 1 && calls.orders.length === 1 && elapsed < 55
assert store.has('stats:1') && store.get('stats:2').totalSpent === 200
calls.users.length = 0; calls.orders.length = 0
const again = await getUserStats(['1', '4', '9'], db, cache)
assert calls.users[0].join() === '4,9' && calls.orders[0].join() === '4,9' && again['1'].totalSpent === 150 && again['4'].orderCount === 0 && !('9' in again) && !store.has('stats:9')
calls.users.length = 0; calls.orders.length = 0
await getUserStats(['1', '2'], db, cache)
assert calls.users.length === 0 && calls.orders.length === 0
```

```solution
async function getUserStats(userIds, db, cache) {
  const result = {}
  const missing = []
  for (const id of userIds) {
    const cached = cache.get(`stats:${id}`)
    if (cached) result[id] = cached
    else missing.push(id)
  }
  if (missing.length === 0) return result

  const [users, orders] = await Promise.all([db.queryUsers(missing), db.queryOrdersByUser(missing)])
  const ordersByUser = new Map(missing.map((id) => [id, []]))
  for (const order of orders) ordersByUser.get(order.user_id)?.push(order)

  for (const user of users) {
    const own = ordersByUser.get(user.id) ?? []
    const totalSpent = own.reduce((sum, order) => sum + order.total, 0)
    const stats = {
      name: user.name,
      email: user.email,
      orderCount: own.length,
      totalSpent,
      averageOrderValue: own.length ? totalSpent / own.length : 0,
    }
    cache.set(`stats:${user.id}`, stats)
    result[user.id] = stats
  }
  return result
}
```

## Challenge: latency_percentiles

Write `percentiles(values, ps)`, the numbers a performance dashboard shows. It returns an object like `{ p50, p95, p99 }` for the percentiles in `ps` (default `[50, 95, 99]`).

Use the **nearest-rank** method: sort the values numerically; the p-th percentile is the value at rank `ceil(p / 100 * n)` (ranks count from 1), and `p0` is the smallest value.

- Don't change the array you were given.
- An empty array throws `Error('no values')`.

In the first test, 95 requests take 20 ms and 5 are slow. The p95 is still 20 ms and the p99 is 1200 ms: five slow requests in a hundred, invisible in the median.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const sorted = [...values].sort((a, b) => a - b)`: copy, then sort numerically (the default sort puts 100 before 9).
---
Rank: `Math.max(1, Math.ceil((p / 100) * sorted.length))`, then `sorted[rank - 1]`.
---
`Object.fromEntries(ps.map((p) => [`p${p}`, ...]))` builds the result.
```

```challenge javascript
function percentiles(values, ps = [50, 95, 99]) {
  // nearest-rank percentiles, e.g. { p50, p95, p99 }
}
```

```test
const latencies = [...Array.from({ length: 95 }, () => 20), 30, 40, 900, 1200, 3000]
const result = percentiles(latencies)
assert result.p50 === 20 && result.p95 === 20 && result.p99 === 1200
const small = percentiles([5, 1, 4, 2, 3], [0, 20, 50, 100])
assert small.p0 === 1 && small.p20 === 1 && small.p50 === 3 && small.p100 === 5
const input = [3, 1, 2]
percentiles(input)
assert input.join() === '3,1,2' && percentiles([10, 9, 100], [50]).p50 === 10
let threw = ''
try { percentiles([]) } catch (error) { threw = error.message }
assert threw === 'no values' && Object.keys(percentiles([1])).join() === 'p50,p95,p99'
```

```solution
function percentiles(values, ps = [50, 95, 99]) {
  if (values.length === 0) throw new Error('no values')
  const sorted = [...values].sort((a, b) => a - b)
  const at = (p) => sorted[Math.max(1, Math.ceil((p / 100) * sorted.length)) - 1]
  return Object.fromEntries(ps.map((p) => [`p${p}`, at(p)]))
}
```

## Challenge: profile_summary

A sampling profiler records the call stack every few milliseconds; a flame graph is drawn from those samples. Write the summary behind it: `summarizeProfile(samples, intervalMs = 1)`.

Each sample is a stack from outermost to innermost, like `['main', 'handleRequest', 'parseJson']`. For each function:

- `self`: time spent **in** it, the samples where it's the innermost frame, times `intervalMs`;
- `total`: time spent in it **or anything it called**, the samples that contain it anywhere. A recursive function appearing three times in one sample counts once.

Return `[{ name, self, total }]` sorted by `self` (largest first), then `total` (largest first), then name. Skip empty samples. Self time is where to optimise; a function with a large total and no self time is just on the path.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep a `Map` from name to `{ name, self, total }`.
---
For each sample: add `intervalMs` to `total` for each name in `new Set(stack)` (the `Set` removes recursion's repeats), and to `self` for `stack[stack.length - 1]`.
---
Sort with `(a, b) => b.self - a.self || b.total - a.total || a.name.localeCompare(b.name)`.
```

```challenge javascript
function summarizeProfile(samples, intervalMs = 1) {
  // [{ name, self, total }], sorted
}
```

```test
const samples = [['main', 'handleRequest', 'parseJson'], ['main', 'handleRequest', 'parseJson'], ['main', 'handleRequest', 'render', 'formatDate'], ['main', 'handleRequest', 'render'], ['main', 'gc'], ['main', 'fib', 'fib', 'fib']]
const profile = summarizeProfile(samples, 10)
const byName = Object.fromEntries(profile.map((f) => [f.name, f]))
assert profile[0].name === 'parseJson' && profile[0].self === 20 && profile[0].total === 20
assert byName.main.self === 0 && byName.main.total === 60 && byName.handleRequest.total === 40 && byName.handleRequest.self === 0
assert byName.render.self === 10 && byName.render.total === 20 && byName.fib.total === 10 && byName.fib.self === 10
assert profile.map((f) => f.name).join() === 'parseJson,render,fib,formatDate,gc,main,handleRequest'
assert summarizeProfile([[]]).length === 0 && summarizeProfile([['a']]).map((f) => f.self).join() === '1'
```

```solution
function summarizeProfile(samples, intervalMs = 1) {
  const stats = new Map()
  const entryFor = (name) => {
    if (!stats.has(name)) stats.set(name, { name, self: 0, total: 0 })
    return stats.get(name)
  }

  for (const stack of samples) {
    if (stack.length === 0) continue
    for (const name of new Set(stack)) entryFor(name).total += intervalMs
    entryFor(stack[stack.length - 1]).self += intervalMs
  }

  return [...stats.values()].sort((a, b) => b.self - a.self || b.total - a.total || a.name.localeCompare(b.name))
}
```
