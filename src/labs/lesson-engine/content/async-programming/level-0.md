---
series: async-programming
level: 0
title: Concurrency Without Threads — The Event Loop Model
lang: javascript
---

# Concurrency Without Threads — The Event Loop Model

Most programming languages handle concurrent tasks with threads: run this code in parallel with that code, each in its own thread. JavaScript takes a different approach. It has a single main thread and a cooperative concurrency model called the event loop. Understanding this model is the prerequisite for writing correct async JavaScript — including avoiding the subtle bugs that arise from getting the model wrong.

You saw the event loop briefly in the debugging series. This lesson goes deeper: how the call stack, task queue, and microtask queue interact, what "non-blocking" means, and why JavaScript can handle thousands of concurrent requests without parallelism. By the end of this lesson you will have an accurate mental model of JavaScript's concurrency that you can reason from when debugging async bugs.

## Why single-threaded concurrency exists

```text
THE THREADING PROBLEM:
  Traditional multi-threaded servers allocate one thread per connection.
  A thread requires: ~1 MB of stack memory + OS scheduling overhead.
  A server with 10,000 simultaneous connections = ~10 GB just for thread stacks.
  PLUS: threads share memory → race conditions, deadlocks, locks, synchronisation.

  For I/O-bound work (waiting for database, network, disk), threads spend most
  of their time waiting — they are idle but still consuming resources.

THE EVENT LOOP ALTERNATIVE:
  One thread. Never blocks. When waiting for I/O, register a callback and move on.
  When the I/O completes, run the callback.
  10,000 simultaneous connections = 10,000 registered callbacks waiting for I/O.
  Memory: proportional to the number of active callbacks, not number of threads.

  This model was pioneered by Node.js and Nginx.
  Node.js can handle 100,000+ concurrent connections on a laptop.
```

## The three-queue model

JavaScript has three runtime components that coordinate execution:

```text
THE EVENT LOOP MODEL:

  ┌───────────────────────────┐
  │       CALL STACK          │  ← JavaScript currently executing
  │   (one frame at a time)   │
  └──────────────┬────────────┘
                 │  when empty:
     ┌───────────▼───────────┐
     │   MICROTASK QUEUE     │  ← Promise callbacks, queueMicrotask()
     │   (drain completely)  │     ALL microtasks run before returning to task queue
     └───────────┬───────────┘
                 │  when empty:
     ┌───────────▼───────────┐
     │    TASK QUEUE         │  ← setTimeout, setInterval, I/O callbacks
     │  (one task at a time) │     Only ONE task is taken per event loop turn
     └───────────────────────┘

EVENT LOOP ALGORITHM (simplified):
  1. Run the current synchronous code until the call stack is empty.
  2. Drain the microtask queue: run ALL queued microtasks until it is empty.
     (New microtasks added during this step are also run immediately.)
  3. Take ONE task from the task queue. Run it (which may add new microtasks).
  4. Drain the microtask queue again.
  5. Repeat.
```

## Execution order trace

```javascript
console.log('1: start')

setTimeout(() => console.log('4: timeout'), 0)

Promise.resolve()
  .then(() => console.log('2: microtask 1'))
  .then(() => console.log('3: microtask 2'))

console.log('1b: still synchronous')
```

**What this shows:**

```text
EXECUTION TRACE:

  Synchronous (call stack):
    console.log('1: start')          → prints "1: start"
    setTimeout(fn, 0)                → fn added to TASK QUEUE (not executed yet)
    Promise.resolve().then(fn1)      → fn1 added to MICROTASK QUEUE
    .then(fn2)                       → fn2 will be added after fn1 resolves
    console.log('1b: still sync')    → prints "1b: still synchronous"
    
  Call stack is now empty. Check microtask queue:
    fn1 runs → prints "2: microtask 1"
    fn1's .then(fn2) adds fn2 to MICROTASK QUEUE
    fn2 runs → prints "3: microtask 2"
    Microtask queue is empty.

  Take one task from task queue:
    timeout callback runs → prints "4: timeout"

OUTPUT ORDER:
  1: start
  1b: still synchronous
  2: microtask 1
  3: microtask 2
  4: timeout
```

**CS lens:** The event loop is an implementation of the **reactor pattern** — a design for handling concurrent I/O in a single thread. The reactor (the event loop) multiplexes events (I/O completion, timers, messages) onto a single execution context. When a selector detects that an I/O operation is complete (the OS signals readiness), the reactor dispatches the associated callback. This is fundamentally different from the **proactor pattern** (used in threading models), where work is dispatched proactively to threads that block until I/O completes. The reactor model handles I/O completion; the proactor model handles I/O initiation.

```check
`console.log(1); setTimeout(() => console.log(2), 0); Promise.resolve().then(() => console.log(3)); console.log(4)`. What prints?
- [x] 1 4 3 2 :: Synchronous code first, then every microtask, then the timer.
- [ ] 1 2 3 4 :: That would be the order if nothing were asynchronous.
- [ ] 1 4 2 3 :: The timer was scheduled first, but the microtask queue is drained before any timer runs.
```

```check
A `.then` callback queues another `.then`. When does the second one run?
- [ ] After the next timer :: Microtasks queued by microtasks run in the same drain.
- [x] Before any timer: the microtask queue is drained completely, including microtasks added while draining :: That's why an endless chain of microtasks can starve timers and rendering.
- [ ] Immediately, inside the first callback :: It is queued, not called; the first callback finishes first.
```

## What "non-blocking" means

```javascript
// BLOCKING (hypothetical — not real Node.js):
// The call stack is occupied for the entire 1 second.
// No other code can run during this second.
const result = db.querySync('SELECT * FROM users')   // blocks for 1 second

// NON-BLOCKING (real Node.js):
// The call stack is freed immediately.
// The event loop can run other tasks while the database query executes.
db.query('SELECT * FROM users', (err, result) => {
  // This runs when the database has responded — could be 1 second later.
  // The event loop ran other callbacks during that second.
  console.log(result)
})
console.log('This runs BEFORE the query completes!')
```

**What this shows:**

```text
THE NON-BLOCKING GUARANTEE:
  A Node.js function that initiates I/O (fetch, fs.readFile, db.query) does not wait
  for the I/O to complete before returning. It:
    1. Tells the OS to perform the I/O
    2. Registers a callback to run when it's done
    3. Returns immediately

  The OS performs the I/O in a separate thread (or using async I/O syscalls).
  When it completes, it signals the event loop.
  The event loop adds the callback to the task queue.
  The callback runs when the call stack is empty.

  RESULT: JavaScript can "do" 1,000 I/O operations simultaneously
  even though it has only one thread — it's just waiting for all of them,
  and running callbacks as each completes.
```

## The main thread starvation problem

The event loop's single thread means that long-running synchronous code blocks everything:

```javascript
// This blocks the event loop for ~5 seconds:
function expensiveComputation() {
  let sum = 0
  for (let i = 0; i < 5_000_000_000; i++) {
    sum += i
  }
  return sum
}

app.get('/total', (req, res) => {
  const result = expensiveComputation()   // BLOCKS: no requests served for 5 seconds
  res.json({ result })
})
```

**What this shows:**

```text
MAIN THREAD STARVATION CONSEQUENCES:
  → While expensiveComputation runs, the event loop is blocked
  → No other requests are processed
  → No timers fire
  → No Promises resolve
  → The server is effectively down for all users

SOLUTIONS:
  → Web Workers (browser): run the computation in a background thread
    const worker = new Worker('./compute.js')
  → Worker threads (Node.js): same idea
    const { Worker } = require('worker_threads')
  → Break the computation into chunks with setTimeout between chunks
    (yields back to the event loop between chunks)
  → Offload to a dedicated compute service or job queue
```

**SE lens:** The practical implication for web APIs: a Node.js server can handle thousands of concurrent database queries (all async, all non-blocking) but will choke on a single synchronous CPU-intensive task. This is why CPU-intensive work (image processing, PDF generation, machine learning inference, cryptographic key generation) must be moved off the main thread. The architecture decision: Node.js is an excellent choice for I/O-bound workloads (APIs, proxies, real-time servers) and a poor choice for CPU-bound workloads (use Go, C++, or a worker thread pool for those).

**Common mistakes:**
- Assuming `setTimeout(fn, 0)` means "run immediately" — it means "add to the task queue." Pending microtasks run first. If there are 1,000 pending microtask callbacks, they all run before the timeout callback.
- Doing synchronous heavy work in async-looking code — `async function processAll(items) { for (const item of items) { processSync(item) } }` — the `async` keyword does not make the loop asynchronous. The synchronous processing still blocks the event loop.
- Forgetting that `await` suspends the function — when you `await` a Promise, the current function is suspended. The event loop can run other code. When the Promise resolves, the function resumes. This suspension is what allows cooperative concurrency.

**Debug tip:** If a Node.js server becomes unresponsive without crashing, it is usually event loop blocking: a synchronous operation (CPU-intensive computation, synchronous file read, blocking crypto) is occupying the main thread. Profile with `--prof` or use the `clinic` tool to identify blocking operations. The symptom: all requests timeout simultaneously, server recovers when the blocking operation completes.

## Challenge: event_loop_trace

Build the event loop's rules as a simulator. `createLoop()` returns an object with:

- `sync(fn)`: code in the current script; all of it runs first, in order;
- `microtask(fn)`: like a `.then` callback;
- `timeout(fn, ms)`: like `setTimeout`, due `ms` after the moment it was scheduled;
- `run()`: runs everything and returns `log`, an array the callbacks push into.

The rules: run all sync code; then drain the microtask queue completely (microtasks added while draining run too); then take the timer that is due first (ties: the one scheduled first), move the clock to its time, run it, and drain microtasks again; repeat until no timers are left.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep three arrays: sync code, microtasks and timers (`{ fn, at, order }`), plus a clock `now`.
---
"Drain" is `while (microtasks.length > 0) microtasks.shift()()`: `shift` takes from the front, and the loop sees items added meanwhile.
---
For timers, sort by `at`, then by `order` (a counter you increase on every `timeout`); set `now = timer.at` before running it, so timers it schedules are due relative to that time.
```

```challenge javascript
function createLoop() {
  const log = []
  const tasks = []
  return {
    log,
    sync(fn) { tasks.push(fn) },
    microtask(fn) { tasks.push(fn) },
    timeout(fn, ms) { tasks.push(fn) },
    run() {
      for (const task of tasks) task()
      return log
    },
  }
}
```

```test
const a = createLoop(); a.sync(() => a.log.push('A')); a.timeout(() => a.log.push('B'), 0); a.microtask(() => a.log.push('C')); a.sync(() => a.log.push('D'))
assert a.run().join() === 'A,D,C,B'
const b = createLoop(); b.microtask(() => { b.log.push('m1'); b.microtask(() => b.log.push('m2')) }); b.timeout(() => b.log.push('t'), 0)
assert b.run().join() === 'm1,m2,t'
const c = createLoop(); c.timeout(() => c.log.push('slow'), 50); c.timeout(() => c.log.push('fast'), 10); c.timeout(() => c.log.push('fast2'), 10)
assert c.run().join() === 'fast,fast2,slow'
const d = createLoop(); d.timeout(() => { d.log.push('t1'); d.microtask(() => d.log.push('m')); d.timeout(() => d.log.push('t3'), 0) }, 10); d.timeout(() => d.log.push('t2'), 10)
assert d.run().join() === 't1,m,t2,t3'
const e = createLoop(); e.timeout(() => { e.log.push('x'); e.timeout(() => e.log.push('y'), 5) }, 10); e.timeout(() => e.log.push('z'), 12)
assert e.run().join() === 'x,z,y'
```

```solution
function createLoop() {
  const log = []
  const syncQueue = []
  const microtasks = []
  const timers = []
  let now = 0
  let order = 0
  const drainMicrotasks = () => {
    while (microtasks.length > 0) microtasks.shift()()
  }
  const loop = {
    log,
    sync(fn) { syncQueue.push(fn) },
    microtask(fn) { microtasks.push(fn) },
    timeout(fn, ms) { timers.push({ fn, at: now + ms, order: order++ }) },
    run() {
      while (syncQueue.length > 0) syncQueue.shift()()
      drainMicrotasks()
      while (timers.length > 0) {
        timers.sort((a, b) => a.at - b.at || a.order - b.order)
        const timer = timers.shift()
        now = timer.at
        timer.fn()
        drainMicrotasks()
      }
      return log
    },
  }
  return loop
}
```

## Challenge: yield_to_the_loop

A loop over 100,000 items blocks the main thread: no clicks, no timers, no rendering until it ends. The fix is to work in **chunks** and give the event loop a turn between them.

Write `processInChunks(items, fn, chunkSize)`: it calls `fn(item)` for every item, `chunkSize` at a time, and between chunks waits for `new Promise((resolve) => setTimeout(resolve, 0))` so other tasks can run. It resolves with the array of results, in order. The tests schedule a timer at the start and check it ran **before** the processing finished.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A plain `for` loop over the items, collecting `fn(item)` into `results`.
---
After every `chunkSize` items (`(i + 1) % chunkSize === 0`) and if there are items left, `await` the zero-delay timeout.
---
The function must be `async` for the `await` to work, and returns `results` at the end.
```

```challenge javascript
async function processInChunks(items, fn, chunkSize) {
  return items.map(fn)
}
```

```test
const events = []; setTimeout(() => events.push('timer'), 0)
const doubled = await processInChunks(Array.from({ length: 10 }, (_, i) => i), (n) => { events.push('work'); return n * 2 }, 3)
assert doubled.join() === '0,2,4,6,8,10,12,14,16,18'
const timerAt = events.findIndex((e) => e === 'timer')
assert timerAt > 0 && timerAt < events.length - 1
assert events.slice(0, timerAt).length === 3
assert (await processInChunks([], (x) => x, 5)).length === 0 && (await processInChunks(['a'], (s) => s.toUpperCase(), 1)).join() === 'A'
```

```solution
async function processInChunks(items, fn, chunkSize) {
  const results = []
  for (let i = 0; i < items.length; i++) {
    results.push(fn(items[i]))
    const endOfChunk = (i + 1) % chunkSize === 0
    if (endOfChunk && i < items.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  }
  return results
}
```
