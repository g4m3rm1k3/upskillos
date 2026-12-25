---
series: performance-engineering
level: 2
title: Database Query Performance
lang: javascript
---

# Database Query Performance

The database is the bottleneck in most web applications. A single inefficient query in a loop can turn a 50ms API response into a 5-second timeout under load. Understanding how databases execute queries, what makes them slow, and how to fix them is one of the highest-leverage skills in web development.

By the end of this lesson you will understand the N+1 query problem, how indexes make queries fast, how to use `EXPLAIN` to see what the database is doing, and how to batch queries to eliminate unnecessary round trips.

## The N+1 problem

The N+1 problem occurs when loading a list of N items, then making 1 additional query per item. N items → N+1 queries total.

```javascript
// N+1 QUERY (bad):
async function loadUsersWithOrders(userIds) {
  const users = await db.query(
    'SELECT * FROM users WHERE id IN (?)', [userIds]
  )   // Query 1: fetch N users

  for (const user of users) {
    user.orders = await db.query(
      'SELECT * FROM orders WHERE user_id = ?', [user.id]
    )   // Queries 2 through N+1: one per user!
  }

  return users
}

// For 100 users: 101 queries.
// If each query takes 5ms: 505ms total.
// Under load: database connection pool exhaustion, cascading slowness.
```

```javascript
// FIXED with a single JOIN query:
async function loadUsersWithOrders(userIds) {
  const rows = await db.query(`
    SELECT u.*, o.id as order_id, o.total, o.status
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    WHERE u.id IN (?)
  `, [userIds])

  // Group rows by user (JOIN produces one row per order)
  const usersMap = new Map()
  for (const row of rows) {
    if (!usersMap.has(row.id)) {
      usersMap.set(row.id, { ...row, orders: [] })
    }
    if (row.order_id) {
      usersMap.get(row.id).orders.push({
        id: row.order_id, total: row.total, status: row.status
      })
    }
  }
  return Array.from(usersMap.values())
}

// 1 query for any number of users. 5ms instead of 505ms.
```

```javascript
// ALTERNATIVE: batch query instead of JOIN (better for complex data)
async function loadUsersWithOrders(userIds) {
  const [users, allOrders] = await Promise.all([
    db.query('SELECT * FROM users WHERE id IN (?)', [userIds]),
    db.query('SELECT * FROM orders WHERE user_id IN (?)', [userIds]),
  ])

  // Group orders by user_id in JavaScript
  const ordersByUser = {}
  for (const order of allOrders) {
    if (!ordersByUser[order.user_id]) ordersByUser[order.user_id] = []
    ordersByUser[order.user_id].push(order)
  }

  return users.map(user => ({ ...user, orders: ordersByUser[user.id] ?? [] }))
}

// 2 queries in parallel → total time = max(query1, query2) ≈ 5ms
```

**CS lens:** The N+1 problem is a consequence of **impedance mismatch** between object graphs (in-memory trees of related objects) and relational data (flat tables with foreign keys). The natural way to load an object graph in code (load users, then load their orders) maps to N+1 queries. The relational model's natural operation (JOIN) does it in 1 query. Bridging this gap — recognising when object-graph thinking is creating N+1 queries and restructuring to use relational operations — is the core database performance skill.

## Using EXPLAIN to understand query execution

```sql
-- EXPLAIN shows the query plan: how the database will execute the query
EXPLAIN SELECT * FROM orders WHERE user_id = 1;

-- Output (SQLite example):
-- QUERY PLAN
-- `--SCAN orders
--   (no index used → scans ALL rows to find user_id = 1)

-- After adding index:
CREATE INDEX idx_orders_user_id ON orders(user_id);
EXPLAIN SELECT * FROM orders WHERE user_id = 1;

-- Output:
-- QUERY PLAN
-- `--SEARCH orders USING INDEX idx_orders_user_id (user_id=?)
--   (uses index → jumps directly to matching rows)
```

```text
EXPLAIN KEY TERMS:
  SCAN / FULL SCAN: reads every row in the table.
    → O(n) — slow for large tables.
    → Acceptable for small tables or when filtering most rows.
    → Sign of a missing index when the WHERE clause filters few rows.

  INDEX SCAN / SEEK: uses an index to find rows matching the condition.
    → O(log n) for finding the first match, then O(k) for k matching rows.
    → Fast. This is what you want.

  NESTED LOOP JOIN: for each row in table A, scan table B.
    → O(n × m) without an index on B.
    → O(n × log m) with an index on B.
    → Watch for when table B is large.

  HASH JOIN / MERGE JOIN: more efficient for large tables.
    → Usually the database chooses this automatically when beneficial.
```

```check
A page lists 50 posts and their authors, loading each author with its own query. How many queries run?
- [ ] 1 :: That's what a join or a batched load would do.
- [ ] 2 :: That's the batched version: posts, then all authors in one query.
- [x] 51 :: One for the posts plus one per post: the N+1 problem. Each query is fast; the round trips add up.
```

```check
`EXPLAIN` shows `Seq Scan on orders` for `WHERE user_id = 42` on a large table. What does it mean?
- [x] The database reads every row to find the matching ones; an index on `user_id` would let it jump to them :: Cost grows with the table size instead of with the number of matches.
- [ ] The query is cached :: A plan says how rows are found, not whether results are cached.
- [ ] The table is sorted by `user_id` :: A sequential scan says nothing about order.
```

## Index design

```sql
-- Single-column index: speeds up equality and range on one column
CREATE INDEX idx_products_category ON products(category);
SELECT * FROM products WHERE category = 'electronics';   -- uses index

-- Composite index: speeds up queries that filter on multiple columns
CREATE INDEX idx_orders_user_status ON orders(user_id, status);
SELECT * FROM orders WHERE user_id = 1 AND status = 'pending';   -- uses index

-- Composite index: LEFTMOST PREFIX RULE
-- An index on (user_id, status) helps:
--   WHERE user_id = 1 AND status = 'pending'  ← full index
--   WHERE user_id = 1                         ← uses first column only
-- Does NOT help:
--   WHERE status = 'pending'                  ← can't use index without leftmost column
```

```javascript
// Identifying missing indexes: look for N+1 or full scans
// Then add an index on the column(s) in the WHERE clause

// Example: common query pattern
const orders = await db.query(
  'SELECT * FROM orders WHERE user_id = ? AND created_at > ?',
  [userId, thirtyDaysAgo]
)
// This needs an index on (user_id, created_at) to avoid a full scan:
// CREATE INDEX idx_orders_user_date ON orders(user_id, created_at);
```

**SE lens:** Index design is a form of **read/write tradeoff**. An index makes reads faster (O(log n) instead of O(n)) but makes writes slower (the index must be updated on every INSERT, UPDATE, DELETE). For read-heavy tables (product catalog, user profiles), indexes are almost always worth it. For write-heavy tables (log tables, audit trails, append-only event stores), too many indexes hurt write performance. The rule: add indexes where they eliminate full table scans on frequently executed queries; remove indexes on columns that are rarely queried.

## Batching and DataLoader pattern

The DataLoader pattern deduplicates and batches database requests made within the same "tick" of the event loop:

```javascript
function createDataLoader(batchFn) {
  let pendingKeys = []
  let pendingResolvers = []
  let scheduled = false

  function schedule() {
    if (scheduled) return
    scheduled = true
    // Wait until end of current tick, then batch all accumulated keys
    queueMicrotask(() => {
      const keys = pendingKeys
      const resolvers = pendingResolvers
      pendingKeys = []
      pendingResolvers = []
      scheduled = false

      batchFn(keys).then(values => {
        resolvers.forEach((resolve, i) => resolve(values[i]))
      }).catch(err => {
        resolvers.forEach(({ reject }) => reject(err))
      })
    })
  }

  return function load(key) {
    return new Promise((resolve, reject) => {
      pendingKeys.push(key)
      pendingResolvers.push({ resolve, reject })
      schedule()
    })
  }
}

// Usage: all loadUser() calls within one async tick become ONE batch query
const loadUser = createDataLoader(async (ids) => {
  const users = await db.query('SELECT * FROM users WHERE id IN (?)', [ids])
  // Return in same order as requested ids:
  return ids.map(id => users.find(u => u.id === id) ?? null)
})

// These three calls within one async tick → one batch query
const [user1, user2, user3] = await Promise.all([
  loadUser(1),
  loadUser(2),
  loadUser(3),
])
// Single query: SELECT * FROM users WHERE id IN (1, 2, 3)
```

**Common mistakes:**
- Not checking for N+1 in loops — any `await` inside a `for` loop that is fetching data from a database is a potential N+1. Always check whether the query could be batched.
- Over-indexing — creating an index on every column. Indexes take space and slow down writes. Create indexes selectively: only where queries are slow AND EXPLAIN shows a full scan.
- Ignoring query complexity — a JOIN across 5 tables with 4 subqueries may be technically a single query but execute slowly. Denormalization (duplicating some data) or restructuring the query may be needed.

**Debug tip:** To find N+1 problems in a running application: enable query logging (`SET GLOBAL general_log = 'ON'` in MySQL, or the equivalent in your database). Then run a typical user workflow. Count the queries — if you see 51 queries when loading a page with 50 items, you have N+1. The pattern in the log: one distinct query followed by N identical queries with different parameters.

## Challenge: batch_loader

Write `createBatchLoader(batchFn, { maxBatchSize })`, the DataLoader pattern. It returns `load(key)`, which returns a promise.

- Every `load` call made in the same tick is collected, and `batchFn(keys)` runs once after the current code finishes, with each key **once**.
- `batchFn` resolves to values in the same order as the keys. A value that's an `Error` rejects only that key's promise.
- `load` remembers keys it has loaded: loading the same key again returns the same promise, with no new batch. A key that failed is forgotten, so loading it again retries.
- If `batchFn` rejects, or returns the wrong number of values, every promise in that batch rejects; the wrong-count error is `Error('batchFn returned 1 values for 2 keys')`.
- Batches hold at most `maxBatchSize` keys (default: no limit).

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep a queue of `{ key, resolve, reject }`. When the first item joins an empty queue, schedule the flush with `queueMicrotask(flush)`: it runs right after the current synchronous code.
---
A `Map` from key to promise does both the deduplication and the remembering. Delete the key from it when its promise rejects.
---
`flush` takes the whole queue, splits it into slices of `maxBatchSize`, and for each slice awaits `batchFn(keys)` and settles each item, or rejects them all in the `catch`.
```

```challenge javascript
function createBatchLoader(batchFn, { maxBatchSize = Infinity } = {}) {
  // return load(key)
}
```

```test
const batches = []
const loader = createBatchLoader(async (keys) => { batches.push([...keys]); return keys.map((k) => (k === 'missing' ? new Error(`no item ${k}`) : { id: k })) }, { maxBatchSize: 3 })
const items = await Promise.all(['1', '2', '1', '3'].map((k) => loader(k)))
assert batches.length === 1 && batches[0].join() === '1,2,3' && items[0] === items[2] && items[3].id === '3'
await loader('1')
assert batches.length === 1
batches.length = 0
await Promise.all(['a', 'b', 'c', 'd', 'e'].map((k) => loader(k)))
assert batches.map((b) => b.join('')).join('|') === 'abc|de'
batches.length = 0
const outcome = await Promise.allSettled([loader('missing'), loader('ok')])
await loader('missing').catch(() => {})
assert outcome[0].status === 'rejected' && outcome[0].reason.message === 'no item missing' && outcome[1].value.id === 'ok' && batches.length === 2
const broken = createBatchLoader(async (keys) => keys.slice(1))
const brokenResults = await Promise.allSettled([broken('x'), broken('y')])
assert brokenResults.every((r) => r.status === 'rejected') && brokenResults[0].reason.message === 'batchFn returned 1 values for 2 keys'
const failing = createBatchLoader(async () => { throw new Error('db down') })
const failed = await Promise.allSettled([failing('p'), failing('q')])
assert failed.every((r) => r.status === 'rejected' && r.reason.message === 'db down')
```

```solution
function createBatchLoader(batchFn, { maxBatchSize = Infinity } = {}) {
  const loaded = new Map()
  let queue = []

  async function dispatch(batch) {
    const keys = batch.map((item) => item.key)
    try {
      const values = await batchFn(keys)
      if (!Array.isArray(values) || values.length !== keys.length) {
        throw new Error(`batchFn returned ${values?.length} values for ${keys.length} keys`)
      }
      batch.forEach((item, i) => (values[i] instanceof Error ? item.reject(values[i]) : item.resolve(values[i])))
    } catch (error) {
      batch.forEach((item) => item.reject(error))
    }
  }

  function flush() {
    const pending = queue
    queue = []
    for (let i = 0; i < pending.length; i += maxBatchSize) dispatch(pending.slice(i, i + maxBatchSize))
  }

  return function load(key) {
    if (loaded.has(key)) return loaded.get(key)
    const promise = new Promise((resolve, reject) => {
      queue.push({
        key,
        resolve,
        reject: (error) => {
          loaded.delete(key)
          reject(error)
        },
      })
      if (queue.length === 1) queueMicrotask(flush)
    })
    loaded.set(key, promise)
    return promise
  }
}
```

## Challenge: fix_n_plus_one

This runs one query per user:

```text
const users = await db.users.findMany(userIds)
for (const user of users) user.orders = await db.orders.findByUser(user.id)
```

Write `loadUsersWithOrders(userIds, db)` with **two** queries, started at the same time: `db.users.findMany(ids)` and `db.orders.findByUserIds(ids)` (all orders for those users, each with a `userId`). Then join them in memory.

- Return the users in the order of `userIds` (the database returns them in any order), each with an `orders` array (empty if none).
- Ids with no user in the database are left out.

The tests count the queries and time them: each takes 30 ms.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const [users, orders] = await Promise.all([db.users.findMany(userIds), db.orders.findByUserIds(userIds)])`.
---
Group the orders once: a `Map` from user id to an array, filled in one pass over the orders. Filtering all orders for each user would be a nested loop again.
---
Build a `Map` of users by id, then `userIds.filter((id) => usersById.has(id)).map((id) => ({ ...usersById.get(id), orders: ordersByUser.get(id) }))`.
```

```challenge javascript
async function loadUsersWithOrders(userIds, db) {
  // two queries in parallel, joined in memory
}
```

```test
const queries = []
const delay = () => new Promise((resolve) => setTimeout(resolve, 30))
const db = { users: { findMany: async (ids) => { queries.push('users'); await delay(); return ids.filter((id) => id !== 'ghost').reverse().map((id) => ({ id, name: `User ${id}` })) } }, orders: { findByUserIds: async () => { queries.push('orders'); await delay(); return [{ id: 'o1', userId: 'u2', total: 5 }, { id: 'o2', userId: 'u1', total: 7 }, { id: 'o3', userId: 'u2', total: 9 }] } } }
const started = Date.now()
const result = await loadUsersWithOrders(['u1', 'u2', 'u3', 'ghost'], db)
const elapsed = Date.now() - started
assert queries.length === 2 && elapsed < 55
assert result.map((user) => user.id).join() === 'u1,u2,u3'
assert result[1].orders.map((order) => order.id).join() === 'o1,o3' && result[0].orders.length === 1 && result[2].orders.length === 0
assert result[0].name === 'User u1' && Array.isArray(result[2].orders)
```

```solution
async function loadUsersWithOrders(userIds, db) {
  const [users, orders] = await Promise.all([
    db.users.findMany(userIds),
    db.orders.findByUserIds(userIds),
  ])

  const ordersByUser = new Map(userIds.map((id) => [id, []]))
  for (const order of orders) ordersByUser.get(order.userId)?.push(order)

  const usersById = new Map(users.map((user) => [user.id, user]))
  return userIds
    .filter((id) => usersById.has(id))
    .map((id) => ({ ...usersById.get(id), orders: ordersByUser.get(id) }))
}
```

## Challenge: index_choice

A composite index on `(user_id, status, created_at)` is sorted by `user_id`, then `status`, then `created_at`, like a phone book sorted by surname then first name. It only helps a query from its **leftmost** column onward. Write the planner's choice: `bestIndex(query, indexes)`.

`query` is `{ equals: [...columns], orderBy }` (`orderBy` optional); each index is an array of column names. For one index:

- `columnsUsed`: how many of its leading columns the query filters with `equals`, counting from the first and stopping at the first one it doesn't filter.
- `sortsForFree`: the column right after those is the query's `orderBy`, so rows come out already sorted.

Return `{ index, columnsUsed, sortsForFree }` for the best index: most `columnsUsed`, then `sortsForFree`, then the earliest in the list. An index with no used columns that doesn't sort for free can't help. If none can, return `null`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Count the prefix: `let used = 0; while (used < index.length && query.equals.includes(index[used])) used++`.
---
`sortsForFree` is `query.orderBy !== undefined && index[used] === query.orderBy`.
---
Keep the best candidate; replace it only when the new one has more columns, or the same number and sorts for free when the best doesn't.
```

```challenge javascript
function bestIndex(query, indexes) {
  // { index, columnsUsed, sortsForFree } or null
}
```

```test
const indexes = [['status'], ['user_id', 'created_at'], ['user_id', 'status', 'created_at'], ['created_at']]
const best = bestIndex({ equals: ['user_id', 'status'], orderBy: 'created_at' }, indexes)
assert best.index === indexes[2] && best.columnsUsed === 2 && best.sortsForFree === true
assert bestIndex({ equals: ['status'] }, [['user_id', 'status']]) === null
const byUser = bestIndex({ equals: ['user_id'], orderBy: 'created_at' }, indexes)
assert byUser.index === indexes[1] && byUser.columnsUsed === 1 && byUser.sortsForFree === true
const sortOnly = bestIndex({ equals: ['email'], orderBy: 'created_at' }, indexes)
assert sortOnly.index === indexes[3] && sortOnly.columnsUsed === 0 && sortOnly.sortsForFree === true
assert bestIndex({ equals: ['status', 'user_id'] }, [['user_id', 'created_at', 'status']]).columnsUsed === 1 && bestIndex({ equals: ['status'] }, indexes).index === indexes[0] && bestIndex({ equals: ['user_id'], orderBy: 'created_at' }, [['user_id', 'status'], ['user_id', 'created_at']]).index[1] === 'created_at'
```

```solution
function evaluateIndex(index, query) {
  let used = 0
  while (used < index.length && query.equals.includes(index[used])) used++
  const sortsForFree = query.orderBy !== undefined && index[used] === query.orderBy
  return { index, columnsUsed: used, sortsForFree }
}

function isBetter(candidate, best) {
  if (!best) return true
  if (candidate.columnsUsed !== best.columnsUsed) return candidate.columnsUsed > best.columnsUsed
  return candidate.sortsForFree && !best.sortsForFree
}

function bestIndex(query, indexes) {
  let best = null
  for (const index of indexes) {
    const candidate = evaluateIndex(index, query)
    if (candidate.columnsUsed === 0 && !candidate.sortsForFree) continue
    if (isBetter(candidate, best)) best = candidate
  }
  return best
}
```
