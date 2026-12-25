---
series: performance-engineering
level: 0
title: What Performance Engineering Is
lang: javascript
---

# What Performance Engineering Is

Performance is not about making code fast. It is about making the right code fast, at the right time, for the right reason. Most code does not need to be faster. Premature optimisation — making code faster before you know it is too slow — is one of the most common sources of unnecessary complexity in software.

Performance engineering is the discipline of measuring, understanding, and improving performance where it matters. It has three steps: measure first (form a hypothesis, then verify), find the bottleneck (80% of time is usually in 20% of code), and apply the right optimisation (algorithmic, data structure, caching, concurrency, or hardware). By the end of this series you will be able to identify performance problems, measure them correctly, and apply the appropriate optimisation.

## The performance engineering mindset

```text
THE THREE RULES OF PERFORMANCE:
  1. MEASURE FIRST
     Never guess. The bottleneck is almost never where you think it is.
     Profile before changing code. Measure after changing code.
     An optimisation that you haven't measured is a change, not an improvement.

  2. OPTIMISE THE BOTTLENECK
     A system's performance is determined by its slowest part (Amdahl's Law).
     Making the fast part 10× faster does not help if the slow part runs 90% of the time.
     Find the bottleneck. Fix the bottleneck. Then find the next bottleneck.

  3. SET A PERFORMANCE GOAL
     "Make it faster" is not a goal. "Reduce p99 latency from 3s to under 500ms" is a goal.
     Without a specific goal, you don't know when to stop optimising.
     Performance has diminishing returns and real costs (complexity, development time).
```

## Types of performance

```text
LATENCY:
  How long does one operation take?
  Units: milliseconds (ms), microseconds (μs)
  Example: a web request takes 250ms from request to response
  
  Percentiles matter more than averages:
    p50 (median): half of requests are faster, half are slower
    p95: 95% of requests are faster than this
    p99: 99% of requests are faster than this
    p99.9 (tail latency): what the 1-in-1000 unlucky user experiences
    Average can mask terrible tail latency.

THROUGHPUT:
  How many operations can the system handle per unit time?
  Units: requests/second (RPS), transactions/second (TPS), MB/s
  Example: the server handles 500 requests/second

CAPACITY:
  What is the maximum the system can handle before it degrades?
  Related: saturation point (where adding more load causes quality to drop)

RELATIONSHIP:
  Latency and throughput are connected but independent:
  → High throughput, high latency: batch processing (throughput is good, but each batch takes time)
  → Low throughput, low latency: single-threaded real-time (fast responses, but can't handle many)
  → High throughput AND low latency: the goal, but requires concurrency and optimised code
```

**CS lens:** Amdahl's Law states: if a fraction `f` of a program is parallelisable (or optimisable), the maximum speedup is `1 / (1 - f)`. If 90% of time is in one bottleneck, fixing it gives at most 10× speedup. If only 50% is in the bottleneck, the max speedup is 2×. The implication: optimisations to non-bottleneck code are bounded by the remaining bottleneck. This is why "find and fix the bottleneck" is the core performance engineering cycle — you must fix the right 20% of code to get 80% of the improvement.

## Why code is slow

```text
CATEGORY 1: ALGORITHM COMPLEXITY
  O(n²) where O(n log n) is possible. Nested loops where a hash map would do.
  Example: checking if every item in list A exists in list B:
    O(n²): for each item in A, scan all of B
    O(n):  put all of B in a Set, then check membership in O(1)

CATEGORY 2: DATA STRUCTURE CHOICE
  Array linear search instead of hash map. Repeated array copying instead of streaming.
  Example: building a string with += in a loop:
    O(n²): each += copies the whole string
    O(n):  push to array, join at the end

CATEGORY 3: UNNECESSARY WORK
  Recomputing the same thing repeatedly. Loading data that is not used.
  Example: calling JSON.parse() on every request instead of caching the result.

CATEGORY 4: I/O BOTTLENECK
  Too many database queries (N+1 problem). Waiting for network serially.
  Example: loading 100 user profiles one at a time instead of a batch query.

CATEGORY 5: MEMORY PRESSURE
  Creating too many objects, triggering frequent garbage collection.
  Storing too much in memory, causing thrashing.

CATEGORY 6: BLOCKING THE EVENT LOOP (JavaScript-specific)
  CPU-intensive synchronous work holding up all async operations.
```

```check
Why measure before optimising?
- [x] Intuition about where time goes is usually wrong; a profile shows the one place that matters :: Speeding up code that takes 1% of the time saves at most 1%.
- [ ] Measuring makes the code faster :: It only tells you where to look.
- [ ] Optimisation is only allowed with a ticket :: The reason is technical, not procedural.
```

```check
An API serves 2,000 requests per second, each taking 300 ms. Which statement is right?
- [ ] Latency is 2,000 and throughput is 300 ms :: Swapped.
- [x] Throughput is 2,000 requests per second; latency is 300 ms per request. One can improve while the other gets worse :: Batching raises throughput and can raise latency.
- [ ] They are the same measurement in different units :: Latency is time per request; throughput is requests per time.
```

## The measurement toolkit

```javascript
// 1. console.time / console.timeEnd: the simplest timing tool
console.time('data-load')
const data = await loadData()
console.timeEnd('data-load')   // prints "data-load: 342.47ms"

// 2. performance.now(): high-resolution timestamps (browser and Node.js)
const start = performance.now()
processData(data)
const elapsed = performance.now() - start
console.log(`processData: ${elapsed.toFixed(2)}ms`)

// 3. Writing a simple benchmark
function benchmark(name, fn, iterations = 1000) {
  const start = performance.now()
  for (let i = 0; i < iterations; i++) {
    fn()
  }
  const elapsed = performance.now() - start
  const perOp = elapsed / iterations
  console.log(`${name}: ${perOp.toFixed(4)}ms per operation (${iterations} iterations)`)
  return perOp
}

// 4. Comparing two implementations
const testData = generateTestData(1000)

const slowTime = benchmark('linear search', () => linearSearch(testData, 'target'))
const fastTime = benchmark('binary search', () => binarySearch(testData, 'target'))
console.log(`Speedup: ${(slowTime / fastTime).toFixed(1)}×`)
```

**What this shows:**

```text
MEASUREMENT PITFALLS:
  → Single measurement is not representative — outliers exist (GC pause, OS interruption)
    Run many iterations and report the median: one outlier pulls the average.
  → "Warm" vs "cold" — first run may be slower (JIT compilation, cache misses)
    Discard the first few measurements.
  → Measuring the wrong thing — measuring total time when only one part changed
    Isolate the section being optimised.
  → Test data that doesn't match production — benchmarking with 10 items
    when production has 100,000 items
    Benchmark at realistic scale.
```

**SE lens:** Measurement is not just for optimisation — it is for understanding. When you do not know what your system's performance looks like in production, you are flying blind. Every production system should have performance monitoring: latency percentiles per endpoint, error rates, throughput over time. Without this data, you cannot know when performance degrades, cannot verify that an optimisation worked, and cannot set realistic goals. The tools: Application Performance Monitoring (APM) systems (Datadog, New Relic, Sentry Performance).

**Common mistakes:**
- Optimising without measuring — "this loop must be slow" without checking. It is often wrong and leads to complexity with no benefit.
- Micro-optimising while ignoring architecture — replacing `===` with `==` (irrelevant) while loading data with N+1 queries (very relevant). Fix the big things first.
- Not measuring in production conditions — a benchmark that runs in 1ms on a developer laptop may run in 100ms on a production server with concurrent load, cold caches, and real data sizes.

**Debug tip:** To find where time is being spent, use a profiler — not print statements. Browser DevTools: Performance tab → record while reproducing the problem. Node.js: `node --prof server.js` to generate a V8 profile, then `node --prof-process` to read it. The profiler shows a call tree: how much time was spent in each function. The function at the top of the "hot path" is where to focus optimisation effort.

## Challenge: performance_diagnosis

Two functions that are correct and far too slow when written the obvious way, with nested loops:

- `hasDuplicates(items)`: true if any value appears twice (compare with `===`, so `1` and `'1'` differ).
- `findCommon(a, b)`: the values that are in both arrays, in the order of `a`, each once.

Make both **linear**: one pass over each array, with a `Set` doing each membership check in constant time. The tests time them on 50,000 items, where nested loops make over a billion comparisons.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`hasDuplicates`: walk the array with a `Set`; if the item is already in it, return true; otherwise add it.
---
`findCommon`: build `new Set(b)` once, then walk `a` and keep items that are in that set and not yet in the result.
---
`array.includes` inside a loop is a hidden nested loop: it scans the whole array every time.
```

```challenge javascript
function hasDuplicates(items) {
  // true if any value appears twice
}

function findCommon(a, b) {
  // values in both, in a's order, each once
}
```

```test
const big = Array.from({ length: 50000 }, (_, i) => i)
let started = Date.now()
const noDuplicates = hasDuplicates(big)
const elapsedDuplicates = Date.now() - started
assert noDuplicates === false && hasDuplicates([...big, 49999]) === true && hasDuplicates([]) === false
assert hasDuplicates(['a', 'b', 'a']) === true && hasDuplicates([1, '1']) === false
started = Date.now()
const common = findCommon(big, big.map((n) => n * 2))
const elapsedCommon = Date.now() - started
assert common.length === 25000 && common[0] === 0 && common[1] === 2 && common[24999] === 49998
assert findCommon(['b', 'a', 'b', 'c'], ['c', 'b']).join() === 'b,c' && findCommon([1, 2], []).length === 0
assert elapsedDuplicates < 60 && elapsedCommon < 60
```

```solution
function hasDuplicates(items) {
  const seen = new Set()
  for (const item of items) {
    if (seen.has(item)) return true
    seen.add(item)
  }
  return false
}

function findCommon(a, b) {
  const inB = new Set(b)
  const result = new Set()
  for (const item of a) {
    if (inB.has(item)) result.add(item)
  }
  return [...result]
}
```

## Challenge: benchmark_harness

A single timing tells you little: the first runs are slow while the engine compiles the code, and one garbage-collection pause can triple a run. Write `benchmark(fn, { runs, warmup, now })`:

- Call `fn` `warmup` times without timing it.
- Then call it `runs` times, timing each call with `now()` (milliseconds) before and after.
- Return `{ runs, median, min, max, mean }`. For an even number of runs the median is the average of the two middle times.

`now` defaults to `() => performance.now()`, `runs` to 10, `warmup` to 2. The tests pass a fake clock so the numbers are exact. Notice in them how one 300 ms outlier wrecks the mean and leaves the median alone: that's why benchmarks report the median.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Collect the durations in an array: `const start = now(); fn(); times.push(now() - start)`.
---
Sort a **copy** numerically: `[...times].sort((a, b) => a - b)`. The default sort compares as text.
---
Median: with `middle = Math.floor(n / 2)`, odd `n` gives `sorted[middle]`, even gives `(sorted[middle - 1] + sorted[middle]) / 2`.
```

```challenge javascript
function benchmark(fn, { runs = 10, warmup = 2, now = () => performance.now() } = {}) {
  // warm up, then time each run; return { runs, median, min, max, mean }
}
```

```test
const makeClock = (durations) => { let time = 0; let calls = 0; return { now: () => time, fn: () => { calls++; time += durations.shift() ?? 0 }, calls: () => calls } }
const clock = makeClock([500, 400, 10, 12, 11, 300, 13])
const result = benchmark(clock.fn, { runs: 5, warmup: 2, now: clock.now })
assert result.median === 12 && result.min === 10 && result.max === 300
assert result.mean === 69.2 && clock.calls() === 7 && result.runs === 5
const even = makeClock([5, 1, 20, 3, 4])
assert benchmark(even.fn, { runs: 4, warmup: 1, now: even.now }).median === 3.5
const defaults = benchmark(() => {})
assert defaults.runs === 10 && defaults.min >= 0 && defaults.median >= defaults.min
```

```solution
function benchmark(fn, { runs = 10, warmup = 2, now = () => performance.now() } = {}) {
  for (let i = 0; i < warmup; i++) fn()

  const times = []
  for (let i = 0; i < runs; i++) {
    const start = now()
    fn()
    times.push(now() - start)
  }

  const sorted = [...times].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const median = sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
  const mean = times.reduce((sum, time) => sum + time, 0) / runs
  return { runs, median, min: sorted[0], max: sorted[sorted.length - 1], mean }
}
```

## Challenge: config_reload

A request handler that reads and parses `config.json` on every request does the same work thousands of times a second. Write `createConfigLoader(fileSystem, path)`, which returns `load()`:

- `fileSystem.stat(path)` returns `{ mtimeMs }`, cheap; `fileSystem.read(path)` returns the text, expensive.
- `load()` reads and parses the file only when its `mtimeMs` has changed since the last successful load, and otherwise returns the **same** parsed object.
- If a changed file isn't valid JSON (someone is halfway through editing it), keep serving the previous config and try again on the next call. With no previous config, throw.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep `lastMtime` and `config` in the closure; compare `fileSystem.stat(path).mtimeMs` with `lastMtime` on each call.
---
Only update `lastMtime` after `JSON.parse` succeeds; that's what makes the next call retry a broken file.
---
`catch (error) { if (!hasConfig) throw error }`: rethrow only when there is nothing to fall back on.
```

```challenge javascript
function createConfigLoader(fileSystem, path) {
  // return load(): parse only when the file changed
}
```

```test
const files = { 'config.json': { mtimeMs: 1, text: '{"port":3000}' } }
let reads = 0
const fileSystem = { stat: (p) => ({ mtimeMs: files[p].mtimeMs }), read: (p) => { reads++; return files[p].text } }
const load = createConfigLoader(fileSystem, 'config.json')
assert load().port === 3000 && load().port === 3000 && reads === 1
files['config.json'] = { mtimeMs: 2, text: '{"port":4000}' }
assert load().port === 4000 && reads === 2 && load() === load()
files['config.json'] = { mtimeMs: 3, text: '{"port":' }
assert load().port === 4000 && load().port === 4000 && reads === 4
files['config.json'] = { mtimeMs: 4, text: '{"port":5000}' }
assert load().port === 5000 && reads === 5
let threw = false
try { createConfigLoader({ stat: () => ({ mtimeMs: 1 }), read: () => 'nope' }, 'x')() } catch { threw = true }
assert threw
```

```solution
function createConfigLoader(fileSystem, path) {
  let lastMtime = null
  let config
  let hasConfig = false

  return function load() {
    const { mtimeMs } = fileSystem.stat(path)
    if (mtimeMs !== lastMtime) {
      try {
        config = JSON.parse(fileSystem.read(path))
        lastMtime = mtimeMs
        hasConfig = true
      } catch (error) {
        if (!hasConfig) throw error
      }
    }
    return config
  }
}
```
