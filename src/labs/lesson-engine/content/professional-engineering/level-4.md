---
series: professional-engineering
level: 4
title: Growing — Load, Limits and Failure
lang: javascript
---

# Growing — Load, Limits and Failure

The shop runs fine with 100 visitors. A newspaper writes about it, and 5,000 come at once. The pages get slow, people press reload, that makes it slower still, and in the end nothing works for anybody.

What would have helped? More servers? A cache? You can work out a surprising amount of that with a pencil, before you change a single line.

## One chain, one weakest link

A request passes through several stations. The one with the least capacity decides for all of them:

```javascript
const stations = [
  { name: 'web servers', copies: 4, perSecond: 250 },
  { name: 'payment service', copies: 1, perSecond: 80 },
  { name: 'database', copies: 1, perSecond: 600 },
]
const capacity = (s) => s.copies * s.perSecond
const narrowest = (list) => list.reduce((a, b) => (capacity(b) < capacity(a) ? b : a))

let limit = narrowest(stations)
console.log(`now: ${capacity(limit)} a second, because of the ${limit.name}`)
stations[0].copies = 8
limit = narrowest(stations)
console.log(`twice the web servers: ${capacity(limit)} a second`)
stations[1].perSecond = 2000
limit = narrowest(stations)
console.log(`faster payments: ${capacity(limit)} a second, now because of the ${limit.name}`)
```

```output
now: 80 a second, because of the payment service
twice the web servers: 80 a second
faster payments: 600 a second, now because of the database
```

Twice the web servers changed nothing. Removing the narrowest place helped a lot, and then another place became the narrowest. So first **measure where the time goes**, then change that place, then measure again.

The same idea has a famous form for work that is split among many processors. If a part can't be split, that part sets the limit:

```javascript
const speedup = (serial, workers) => 1 / (serial + (1 - serial) / workers)
for (const workers of [1, 4, 16, 1000]) {
  console.log(`${workers} workers: ${speedup(0.2, workers).toFixed(2)} times as fast`)
}
```

```output
1 workers: 1.00 times as fast
4 workers: 2.50 times as fast
16 workers: 4.00 times as fast
1000 workers: 4.98 times as fast
```

A fifth of the work has to be done one step after another, so even a thousand workers never make it five times as fast. This is **Amdahl's law**, from 1967.

```check
A report takes 10 minutes: 6 in one database query, and 4 in calculations. A colleague spreads the calculations over 8 processors. What is the best you can expect?
- [ ] A bit over a minute :: Only if everything could be spread.
- [x] About six and a half minutes :: 6 minutes stay as they are, and 4 minutes become half a minute. The query is where the time is.
- [ ] 5 minutes :: The query alone takes 6.
```

## How many are inside at once?

There is a law that is easy to remember and holds for shops, motorways and servers. **Little's law**: the number of customers inside = arrivals per second × the seconds each one stays.

If 200 requests come per second, and each takes 0.3 seconds, then 60 are being worked on at any moment. With servers that can handle 20 at once, you need three. And if the database gets slow, and each request takes 3 seconds? Then it's 600 at once, with the same number of visitors. **That's why slowness kills servers**: the waiting ones pile up.

And don't plan for full servers. Look at what happens to the waiting time as a server gets busier, if customers arrive at random moments:

```javascript
const workMs = 100
for (const busy of [0.5, 0.7, 0.8, 0.9, 0.95, 0.99]) {
  const total = workMs / (1 - busy)
  console.log(`${Math.round(busy * 100)} % busy: ${Math.round(total)} ms`)
}
```

```output
50 % busy: 200 ms
70 % busy: 333 ms
80 % busy: 500 ms
90 % busy: 1000 ms
95 % busy: 2000 ms
99 % busy: 10000 ms
```

From 50 % to 80 % is comfortable. From 90 % to 99 %, the same work takes ten times as long. (This is the simplest formula from queueing theory, for one server with random arrivals. Real systems have a similar curve.) So plan for 60 to 70 percent. The rest isn't waste. It's what keeps you quick when it gets busy.

## Not doing the work

The quickest request is one that you don't have to answer again. A **cache** remembers results. But it brings a new question: how old may an answer be? A share price, a second. A product's description, an hour. The balance on an account, not at all, when somebody is about to pay.

There's a trap that hits exactly when it hurts. A popular entry expires, and at that moment 500 requests notice that it's missing. All 500 ask the database:

```javascript
let queries = 0
const query = async () => { queries++; await new Promise((resolve) => setTimeout(resolve, 5)); return 'data' }

let cached
const simple = async () => (cached ??= await query())
await Promise.all(Array.from({ length: 500 }, simple))
console.log('simple cache:', queries, 'queries')

queries = 0
let running
const shared = () => (running ??= query())
await Promise.all(Array.from({ length: 500 }, shared))
console.log('remembering the promise:', queries, 'query')
```

```output
simple cache: 500 queries
remembering the promise: 1 query
```

The trick is to remember the **promise**, not only the result. The first one asks, and the others wait for the same answer.

## When a neighbour falls over

Your shop asks a service for recommendations. It hangs. Each of your requests now waits for 30 seconds, and with Little's law you know what follows: your own server fills up with waiting requests. A nice extra took down the whole shop.

Three things help, in this order:

1. **A time limit** for every call to somebody else. Always.
2. **An answer without them**: no recommendations today, but the product page works.
3. **A circuit breaker**: after several failures in a row, don't even ask for a while. Your users don't wait, and the service gets a chance to recover. After a pause, a single request is let through to try. Michael Nygard described it in *Release It!* in 2007.

```text
          too many failures                 after a pause
 closed ---------------------> open ---------------------> half-open
   ^                            ^                             |
   |                            +------- the try fails -------+
   +------------------------------------ the try works -------+
```

"Closed" is the good state here, as in an electric circuit: closed means that the current flows.

```check
Why does a half-open breaker let only one request through?
- [ ] To save money :: That isn't the point.
- [x] The service has just come back. If all waiting requests hit it at once, it falls over again :: One request is enough to find out, and if it fails, only one user noticed.
- [ ] Because JavaScript can only do one thing at a time :: Hundreds of requests can be under way at once in JavaScript.
```

**Common mistakes:**

- **More servers before measuring.** If the database is the limit, more web servers make it worse, since they all ask it.
- **Sessions or files on one server.** The next server doesn't have them. Put what must be shared into a shared place.
- **A cache to hide a slow query.** On the day the cache is empty, you find out what it was hiding.
- **Planning for a million users with a hundred.** One good server and one database carry most companies for years.

**Debug tip:** for "it's slow", don't look at the average, but at the slowest five percent. The average of nine quick answers and one that takes 10 seconds looks harmless, and one customer in ten has left.

## Challenge: circuit_breaker

Write `createCircuitBreaker({ threshold, resetMs, now })`. It returns an object with:

- `call(fn)`: an async function. While the breaker is closed, it calls `fn()` and passes on its result or its error.
  - After `threshold` failures **in a row**, the breaker opens. A success sets the count back to 0.
  - While it's open, `call` rejects with `new Error('circuit open')` at once, without calling `fn`.
  - From `resetMs` after it opened, it is half-open: **one** call is let through. Others that arrive while it runs get `'circuit open'`. If it succeeds, the breaker closes. If it fails, it opens again, and the time starts anew.
- `state()`: `'closed'`, `'open'` or `'half-open'`
- `failures()`: failures in a row

`fn` may also throw at once instead of rejecting. If the breaker opened in the meantime, a call that began before and ends well changes nothing.

**▶ Run Tests** lets a service fall over and get up again.

```hint
Keep `failed`, `openedAt` (`null` when closed) and `isTrying`. Work out the state from them: if `openedAt` is `null` it's closed, if `now() - openedAt >= resetMs` it's half-open, otherwise open.
---
In `call`: look at the state first. If it's `'open'`, or half-open while `isTrying`, throw. Remember in a constant whether this call is the trial.
---
On success: a trial closes the breaker, and a normal call sets `failed = 0` only if it's still closed. On failure: count, and open if it was the trial or the threshold is reached. Use `finally` to end `isTrying`.
```

```challenge
function createCircuitBreaker({ threshold, resetMs, now }) {
  let failed = 0
  return {
    async call(fn) {
      try {
        return await fn()
      } catch (error) {
        failed += 1
        throw error
      }
    },
    state() { return failed >= threshold ? 'open' : 'closed' },
    failures() { return failed },
  }
}
```

```test
let time = 0; const make = () => createCircuitBreaker({ threshold: 3, resetMs: 100, now: () => time }), down = async () => { throw new Error('down') }, sync = () => { throw new Error('sync') }, up = async () => 'ok', t = (cb, fn) => cb.call(fn).catch((error) => error.message)
const a = make(), first = [await t(a, down), await t(a, sync), await t(a, up), await t(a, down), await t(a, down)]
assert first.join() === 'down,sync,ok,down,down' && a.state() === 'closed' && a.failures() === 2
let asked = 0; const third = await t(a, down), blocked = await t(a, async () => { asked++; return 'ok' }); time = 99; const still = a.state()
assert third === 'down' && blocked === 'circuit open' && asked === 0 && still === 'open' && a.failures() === 3
time = 100; const half = a.state(), many = await Promise.all([1, 2, 3].map(() => t(a, async () => { asked++; await null; return 'back' })))
assert half === 'half-open' && many.join() === 'back,circuit open,circuit open' && asked === 1 && a.state() === 'closed' && a.failures() === 0
const b = make(); for (let i = 0; i < 3; i++) await t(b, down); time = 200; const retry = await t(b, down), after = b.state(); time = 299; const wait = await t(b, up); time = 300
assert retry === 'down' && after === 'open' && wait === 'circuit open' && (await t(b, up)) === 'ok' && b.state() === 'closed'
const c = make(); let finish; const slow = c.call(() => new Promise((resolve) => { finish = resolve })); for (let i = 0; i < 3; i++) await t(c, down); finish('late')
assert (await slow) === 'late' && c.state() === 'open' && (await t(c, up)) === 'circuit open'
```

```solution
function createCircuitBreaker({ threshold, resetMs, now }) {
  let failed = 0
  let openedAt = null
  let isTrying = false

  function state() {
    if (openedAt === null) return 'closed'
    return now() - openedAt >= resetMs ? 'half-open' : 'open'
  }

  return {
    state,
    failures: () => failed,

    async call(fn) {
      const isTrial = state() === 'half-open'
      if (state() === 'open' || (isTrial && isTrying)) throw new Error('circuit open')
      if (isTrial) isTrying = true

      try {
        const result = await fn()
        if (isTrial) openedAt = null
        if (openedAt === null) failed = 0
        return result
      } catch (error) {
        failed += 1
        if (isTrial || (openedAt === null && failed >= threshold)) openedAt = now()
        throw error
      } finally {
        if (isTrial) isTrying = false
      }
    },
  }
}
```

## Challenge: capacity_plan

Write `planCapacity(stations, { visitsPerSecond, targetUse, spare })`. A station looks like this:

```text
{ name: 'web', secondsPerCall: 0.3, callsPerVisit: 2, atOnce: 20, copies: 3, canGrow: true }
```

Each visit makes `callsPerVisit` calls to the station, and one copy can work on `atOnce` calls at the same time.

Return `{ stations, bottleneck, maxVisits }`:

- `stations`: for each one `{ name, inside, use, needed, problem }`
  - `inside`: calls being worked on at any moment (Little's law), rounded to one decimal
  - `use`: how busy the copies are now, in whole percent. It can be above 100.
  - `needed`: how many copies it takes so that they are at most `targetUse` busy (a number such as `0.7`), plus `spare` in reserve. At least 1 plus `spare`.
  - `problem`: `null` if `copies >= needed`. Otherwise `'add <n>'`, or, if `canGrow` is `false`, `'make it faster or call it less'`
- `maxVisits`: how many whole visits per second fit through everything, with all copies completely busy
- `bottleneck`: the name of the station that sets that limit, the first if there are several

**▶ Run Tests** plans a shop.

```hint
`inside = visitsPerSecond * callsPerVisit * secondsPerCall`, and `use = inside / (copies * atOnce)`.
---
`needed = Math.ceil(inside / (atOnce * targetUse)) + spare`. Computers can make 3.0000000000000004 out of 3, and `ceil` turns it into 4. Subtract a tiny amount first: `Math.ceil(x - 1e-9)`.
---
The largest number of visits for one station: `copies * atOnce / (callsPerVisit * secondsPerCall)`. Add the tiny amount before `Math.floor`.
```

```challenge
function planCapacity(stations, { visitsPerSecond, targetUse, spare }) {
  return {
    stations: stations.map(({ name }) => ({ name, inside: 0, use: 0, needed: 1, problem: null })),
    bottleneck: stations[0].name,
    maxVisits: 0,
  }
}
```

```test
const web = { name: 'web', secondsPerCall: 0.3, callsPerVisit: 1, atOnce: 20, copies: 3, canGrow: true }, db = { name: 'database', secondsPerCall: 0.01, callsPerVisit: 4, atOnce: 50, copies: 1, canGrow: false }, goal = { visitsPerSecond: 100, targetUse: 0.5, spare: 1 }
const plan = planCapacity([web, db], goal)
assert JSON.stringify(plan.stations[0]) === '{"name":"web","inside":30,"use":50,"needed":4,"problem":"add 1"}' && plan.stations[1].inside === 4 && plan.stations[1].use === 8
assert plan.stations[1].needed === 2 && plan.stations[1].problem === 'make it faster or call it less' && planCapacity([web], { ...goal, spare: 0 }).stations[0].problem === null
assert plan.bottleneck === 'web' && plan.maxVisits === 200 && planCapacity([{ ...web, copies: 30 }, db], goal).bottleneck === 'database' && planCapacity([{ ...web, copies: 30 }, db], goal).maxVisits === 1250
const busy = planCapacity([{ ...web, secondsPerCall: 3 }], { visitsPerSecond: 200, targetUse: 0.7, spare: 0 }).stations[0]
assert busy.inside === 600 && busy.use === 1000 && busy.needed === 43 && busy.problem === 'add 40'
const exact = planCapacity([{ name: 'x', secondsPerCall: 0.1, callsPerVisit: 3, atOnce: 1, copies: 3, canGrow: true }], { visitsPerSecond: 7, targetUse: 0.7, spare: 0 }), idle = planCapacity([web, { ...web, name: 'twin' }], { visitsPerSecond: 0, targetUse: 0.7, spare: 1 })
assert exact.stations[0].needed === 3 && exact.maxVisits === 10 && idle.stations[0].needed === 2 && idle.stations[0].use === 0 && idle.bottleneck === 'web'
```

```solution
function planCapacity(stations, { visitsPerSecond, targetUse, spare }) {
  const TINY = 1e-9
  const mostVisits = ({ copies, atOnce, callsPerVisit, secondsPerCall }) => (copies * atOnce) / (callsPerVisit * secondsPerCall)
  const narrowest = stations.reduce((a, b) => (mostVisits(b) < mostVisits(a) ? b : a))

  return {
    stations: stations.map((station) => {
      const { name, secondsPerCall, callsPerVisit, atOnce, copies, canGrow } = station
      const inside = visitsPerSecond * callsPerVisit * secondsPerCall
      const needed = Math.max(1, Math.ceil(inside / (atOnce * targetUse) - TINY)) + spare
      const missing = needed - copies
      return {
        name,
        inside: Math.round(inside * 10) / 10,
        use: Math.round((100 * inside) / (copies * atOnce)),
        needed,
        problem: missing <= 0 ? null : canGrow ? `add ${missing}` : 'make it faster or call it less',
      }
    }),
    bottleneck: narrowest.name,
    maxVisits: Math.floor(mostVisits(narrowest) + TINY),
  }
}
```

## Challenge: calm_cache

Write `createCache({ load, freshMs, staleMs, maxEntries, now })`. `load(key)` returns a promise. The function `get(key)` returns a promise for the value:

- An entry younger than `freshMs` is returned without calling `load`.
- An entry that is older, but younger than `freshMs + staleMs`, is **stale**: it is returned at once, and `load` runs in the background, once, to renew it. If that fails, the old entry stays, and the next `get` tries again.
- Otherwise `get` waits for `load`. If several ask for the same key at the same time, `load` runs once and all get the same result.
- If `load` fails, everyone who waits gets the error, and nothing is remembered. The next `get` tries again.
- At most `maxEntries` are kept. If there are more, the one that was **used** the longest time ago is dropped.
- The age counts from the moment the value arrived. `undefined` and `null` are values like any others.

`size()` returns the number of entries.

**▶ Run Tests** asks a slow database, often at the same time.

```hint
Two `Map`s: `entries` from key to `{ value, at }`, and `running` from key to the promise of a load that is under way.
---
`function refresh(key)`: if `running` has the key, return that promise. Otherwise start `load`, store the result when it comes, and delete the key from `running` in `finally`.
---
For "used the longest time ago": a `Map` keeps the order of adding. When you use an entry, delete it and set it again, so it moves to the end. The first key is then the one to drop. And a refresh in the background needs a `.catch(() => {})`.
```

```challenge
function createCache({ load, freshMs, staleMs, maxEntries, now }) {
  const entries = new Map()
  return {
    async get(key) {
      if (!entries.has(key)) entries.set(key, await load(key))
      return entries.get(key)
    },
    size: () => entries.size,
  }
}
```

```test
const setup = (more = {}) => { const w = { time: 0, loads: [], fail: false }; const cache = createCache({ load: async (key) => { w.loads.push(key); const n = w.loads.length; await new Promise((resolve) => setTimeout(resolve, 2)); if (w.fail) throw new Error('down'); return `${key}${n}` }, freshMs: 100, staleMs: 50, maxEntries: 2, now: () => w.time, ...more }); w.get = (key) => cache.get(key).catch((error) => error.message); w.size = cache.size; return w }, rest = () => new Promise((resolve) => setTimeout(resolve, 10))
const a = setup(), crowd = await Promise.all(['x', 'x', 'y', 'x'].map(a.get)); a.time = 99
assert crowd.join() === 'x1,x1,y2,x1' && (await a.get('x')) === 'x1' && a.loads.length === 2
a.time = 100; const stale = await Promise.all([a.get('x'), a.get('x')]); await rest()
assert stale.join() === 'x1,x1' && a.loads.join() === 'x,y,x' && (await a.get('x')) === 'x3' && a.loads.length === 3
a.time = 249; a.fail = true; const old = await a.get('x'); await rest(); a.fail = false; const kept = await a.get('x'); await rest(); a.time = 399; const gone = await a.get('x')
assert old === 'x3' && kept === 'x3' && (await a.get('x')) === gone && gone === 'x6'
const b = setup(); b.fail = true; const errors = await Promise.all([b.get('k'), b.get('k')]); b.fail = false; const healed = await b.get('k')
assert errors.join() === 'down,down' && healed === 'k2' && b.size() === 1
const c = setup(); await c.get('p'); await c.get('q'); await c.get('p'); await c.get('r'); const before = c.loads.length; await c.get('p')
assert c.size() === 2 && c.loads.length === before && (await c.get('q')) === 'q4'
let empties = 0; const e = createCache({ load: async (key) => { empties++; return key === 'u' ? undefined : null }, freshMs: 100, staleMs: 0, maxEntries: 5, now: () => 0 }); for (const key of ['u', 'u', 'n', 'n']) await e.get(key)
assert empties === 2
```

```solution
function createCache({ load, freshMs, staleMs, maxEntries, now }) {
  const entries = new Map()
  const running = new Map()

  function store(key, value) {
    entries.delete(key)
    entries.set(key, { value, at: now() })
    if (entries.size > maxEntries) entries.delete(entries.keys().next().value)
  }
  function markUsed(key, entry) {
    entries.delete(key)
    entries.set(key, entry)
  }
  function refresh(key) {
    if (!running.has(key)) {
      const loading = (async () => {
        try {
          const value = await load(key)
          store(key, value)
          return value
        } finally {
          running.delete(key)
        }
      })()
      running.set(key, loading)
    }
    return running.get(key)
  }

  return {
    async get(key) {
      const entry = entries.get(key)
      const age = entry ? now() - entry.at : Infinity
      if (age >= freshMs + staleMs) return refresh(key)

      markUsed(key, entry)
      // The old value is good enough for now, and stays if the new one doesn't come.
      if (age >= freshMs) refresh(key).catch(() => {})
      return entry.value
    },
    size: () => entries.size,
  }
}
```
