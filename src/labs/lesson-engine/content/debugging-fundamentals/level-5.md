---
series: debugging-fundamentals
level: 5
title: Categories of Bugs
lang: javascript
---

# Categories of Bugs

Every bug is unique, but every bug belongs to a small number of categories. Recognising the category from the symptom immediately suggests the right investigative technique. A "works on my machine" bug is an environment bug — check environment differences, not logic. An off-by-one error is a boundary bug — check loop conditions and array indexing. A race condition is a concurrency bug — check what happens when timing changes.

Learning to categorise bugs is learning to apply the right diagnostic tool immediately rather than thrashing through possibilities randomly. By the end of this lesson you will be able to identify logic bugs, boundary bugs, reference bugs, concurrency bugs, and environment bugs from their symptoms, and know the specific investigation strategy for each.

## Logic bugs: the algorithm is wrong

A logic bug produces incorrect output for valid input when the algorithm itself has a flaw. There is no error thrown — the code runs to completion and returns a wrong answer.

```text
SIGNALS:
  — Correct output for most inputs, wrong output for specific inputs.
  — No exception, no crash — just a wrong value.
  — The bug is predictable: the same input always produces the same wrong output.

INVESTIGATION:
  1. Find an input where the output is wrong.
  2. Trace through the algorithm manually with that input.
  3. Find the step where the manually computed value diverges from the code's value.
```

```javascript
// Logic bug: discount should apply only to orders over $100, but it applies to all
function calculateTotal(items, hasDiscount) {
  const subtotal = items.reduce((sum, item) => sum + item.price, 0)
  if (hasDiscount) {
    return subtotal * 0.9   // BUG: should check subtotal > 100 before applying discount
  }
  return subtotal
}

// calculateTotal([{price: 50}], true) → 45   (wrong: 10% off a $50 order — should not apply)
// calculateTotal([{price: 150}], true) → 135  (correct: 10% off a $150 order)
```

**What this shows:**

```text
Manual trace with [{price: 50}], true:
  subtotal = 50
  hasDiscount is true → applies discount
  returns 50 * 0.9 = 45

Expected behaviour: discount only applies when subtotal > 100.
  50 > 100 is false → should return 50, not 45.

Bug location: the if condition is missing `&& subtotal > 100`.
Fix: if (hasDiscount && subtotal > 100) { ... }
```

## Boundary bugs: off-by-one and edge cases

Boundary bugs occur at the edges of ranges: the first element, the last element, zero, empty collections, the exact boundary of a condition.

```text
SIGNALS:
  — Correct for most values; wrong for the smallest or largest valid input.
  — Wrong for empty arrays or zero-length strings.
  — An extra item included or a missing item at the end.
  — Results are off by one (too many or too few iterations).

INVESTIGATION:
  Test with: empty input, single-element input, two-element input, the exact boundary value.
  Check loop conditions: < vs <=, > vs >=, 0 vs 1 as starting index.
```

```javascript
// Off-by-one: function is supposed to return all items up to AND INCLUDING maxPrice,
// but uses < instead of <=
function filterByMaxPrice(items, maxPrice) {
  return items.filter(item => item.price < maxPrice)   // BUG: should be <=
}

// filterByMaxPrice([{price: 50}, {price: 100}], 100)
// → [{price: 50}]    (wrong: the $100 item should be included)
// → Should be [{price: 50}, {price: 100}]
```

**What this shows:**

```text
Testing at the boundary:
  maxPrice = 100, item.price = 100: 100 < 100 is false → filtered out (wrong)
  maxPrice = 100, item.price = 99:  99  < 100 is true  → included    (correct)
  maxPrice = 100, item.price = 101: 101 < 100 is false → filtered out (correct)

The bug is exactly at the boundary (price === maxPrice).
The fix: change < to <=.

Boundary test rule: always test the EXACT boundary value, one below, and one above.
```

**CS lens:** Off-by-one errors are sometimes called "fencepost errors" after this problem: if you have 100 fence sections, how many fence posts do you need? The naive answer is 100, but the correct answer is 101 (you need a post at each end). The error generalises to any situation where you must count either the elements or the gaps between them. Inclusive vs exclusive range conventions (`<` vs `<=`, 0-indexed vs 1-indexed) are the most common source of fencepost errors in code.

## Reference bugs: wrong value from shared state

A reference bug occurs when two pieces of code share a reference to the same object, one modifies it, and the other sees the unexpected change.

```text
SIGNALS:
  — A variable's value changes without that code changing it.
  — A function produces different results on the second call with the same input.
  — An object passed to a function is modified (its fields change) after the function returns.
  — A cache or accumulated state contains unexpected entries.

INVESTIGATION:
  Find everywhere the object is referenced.
  Add a log before and after every function that receives it.
  Identify which function modified it when it should not have.
```

```javascript
// Reference bug: addItem() mutates the array it receives, affecting the caller
function addItem(cart, item) {
  cart.push(item)   // BUG: mutates the parameter (the caller's array)
  return cart
}

const originalCart = ['hat', 'shirt']
const newCart = addItem(originalCart, 'shoes')

// Expected: originalCart is unchanged, newCart has the new item
// Actual:   BOTH are ['hat', 'shirt', 'shoes'] — originalCart was mutated
```

**What this shows:**

```text
What happened:
  `cart` inside addItem is the same array as `originalCart` in the caller.
  They are the same heap address — not a copy.
  cart.push(item) mutates the array at that address.
  The caller's `originalCart` variable still points to the same (now-modified) array.

Fix: create a new array instead of mutating:
  function addItem(cart, item) {
    return [...cart, item]   // creates a new array — originalCart is unaffected
  }
```

```check
`for (let i = 0; i <= arr.length; i++)` reads one element too many. Which category?
- [x] Boundary: the loop is right except at its edge :: Off-by-one errors live at the first and last values.
- [ ] Logic: the algorithm is wrong :: The algorithm is right; only the stopping condition is off.
- [ ] Environment :: It fails the same way on every machine.
```

```check
`addItem(cart)` pushes to `cart.items`, and the "saved" copy of the cart changes too. Which category, and the usual fix?
- [ ] Concurrency: add a lock :: There's only one thread of execution here.
- [x] Reference: both variables point to the same array; copy it (`[...cart.items]`) or return a new cart :: Shared mutable state is the cause.
- [ ] Boundary: check the length :: Nothing here depends on a size limit.
```

## Concurrency bugs: timing-dependent failures

Concurrency bugs occur when two operations that should not interleave do interleave, producing incorrect results that depend on execution timing.

```javascript
// Concurrency bug: two async operations updating the same counter
let requestCount = 0

async function handleRequest() {
  const current = requestCount    // reads the count
  await processRequest()          // async work — other code can run here
  requestCount = current + 1      // writes back — may overwrite another handler's increment
}

// Two simultaneous requests:
//   Handler A reads: current = 0
//   Handler B reads: current = 0 (before A writes back)
//   Handler A writes: requestCount = 1
//   Handler B writes: requestCount = 1  (overwrites A — lost increment)
// Expected: requestCount = 2. Actual: requestCount = 1.
```

**What this shows:**

```text
SIGNALS of concurrency bugs:
  — Works correctly when requests are sent one at a time; fails under load.
  — Intermittent failures that cannot be reproduced consistently.
  — Counters, totals, or aggregates are wrong by unpredictable amounts.
  — Tests pass locally (sequential) but fail in CI (parallel test runner).

INVESTIGATION:
  Add timestamps and handler IDs to each log entry to see interleaving.
  Run the suspect code with artificial delays (await delay(Math.random() * 10))
  to increase the chance of hitting the race condition.

FIX: eliminate shared mutable state between async handlers.
  — Use atomic operations (database transactions, atomic counters).
  — Read-modify-write must be atomic or guarded.
  — Prefer message passing over shared state.
```

## Environment bugs: works on my machine

An environment bug produces different behaviour in different environments — different OS, different Node.js version, different environment variables, different file paths.

```text
SIGNALS:
  — Works locally, fails in CI.
  — Works in development, fails in staging or production.
  — Works on one developer's machine, fails on another's.
  — Started failing after an update to Node.js, a dependency, or OS.

INVESTIGATION CHECKLIST:
  □ Are the Node.js versions the same? (node -v)
  □ Are the package versions the same? (package-lock.json committed?)
  □ Are environment variables the same? (compare .env files)
  □ Are file paths the same? (case-sensitive on Linux, case-insensitive on macOS)
  □ Are timezone settings the same? (Date behavior differs)
  □ Are external services reachable from both environments?
  □ Are there hardcoded absolute paths? (C:\Users\ vs /home/)
```

```text
Common environment bug: case-sensitive file paths

  On macOS (case-insensitive): require('./Utils') and require('./utils') both work.
  On Linux (case-sensitive):   require('./Utils') works, require('./utils') fails if the
                                file is named Utils.js.

  The code works on the developer's Mac, fails in the Linux CI container.
  Fix: always use the exact case that matches the filename.
```

**SE lens:** Environment bugs are prevented by **environment parity**: making every environment (dev, staging, production) as identical as possible. Containers (Docker) achieve this by packaging the code, runtime, and dependencies into an image that runs identically everywhere. The moment a developer says "it works on my machine," they are describing an environment parity failure. The long-term fix is not "check the environment differences" — it is eliminating the differences by containerising.

**Common mistakes:**
- Assuming a bug is a logic bug when it is actually an environment bug — the investigation techniques are completely different. Check environment parity before diving into the algorithm.
- Testing edge cases only after a boundary bug appears — test boundary values from the start. `empty`, `single element`, `minimum boundary value`, `maximum boundary value` should be in every test suite.
- Treating a concurrency bug as a logic bug — if adding `await asyncOperation()` at a random point changes when the bug appears, it is a concurrency bug, not a logic bug.

**Debug tip:** For concurrency bugs, the most revealing tool is a log that includes timestamps to the millisecond and a handler ID: `logger.info('handler update', { handlerId, before: current, after: current+1, ts: Date.now() })`. If two handlers log the same `before` value, they are racing on the same read-modify-write cycle. That log entry immediately proves the race condition.

## Challenge: classify_the_bug

Four small functions, four bug categories. Each has one bug; fix all four:

- `sum(numbers)` throws on an empty array (it should return 0);
- `sortedCopy(list)` returns the list sorted, but also reorders the caller's list;
- `discount(price)`: orders of **$100 or more** get 10 off, and the code gets the edge wrong;
- `lastN(list, n)` returns the last `n` items, but returns one too few.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`reduce` without a starting value throws on an empty array: give it `0`.
---
`[...list].sort(...)` sorts a copy.
---
"$100 or more" is `>= 100`; and `list.slice(-n)` gives the last `n` (with `n === 0` returning `[]`).
```

```challenge javascript
function sum(numbers) {
  return numbers.reduce((a, b) => a + b)
}

function sortedCopy(list) {
  return list.sort((a, b) => a - b)
}

function discount(price) {
  return price > 100 ? 10 : 0
}

function lastN(list, n) {
  return list.slice(list.length - n + 1)
}
```

```test
assert sum([1, 2, 3]) === 6 && sum([]) === 0
const original = [3, 1, 2]; const sorted = sortedCopy(original)
assert sorted.join() === '1,2,3' && original.join() === '3,1,2'
assert discount(100) === 10 && discount(99.99) === 0 && discount(250) === 10
assert lastN([1, 2, 3, 4], 2).join() === '3,4' && lastN([1, 2, 3], 3).join() === '1,2,3' && lastN([1, 2, 3], 0).length === 0
```

```solution
function sum(numbers) {
  return numbers.reduce((a, b) => a + b, 0)
}

function sortedCopy(list) {
  return [...list].sort((a, b) => a - b)
}

function discount(price) {
  return price >= 100 ? 10 : 0
}

function lastN(list, n) {
  return n === 0 ? [] : list.slice(-n)
}
```

## Challenge: shared_state_bug

Bug report: "adding an item to one customer's cart adds it to every new cart". The cause is a reference bug: every cart gets the **same** default array.

Fix `createCart(owner)` so each cart has its own items, and make `withItem(cart, item)` return a new cart with the item added instead of changing the one it was given (the undo history keeps old carts and expects them not to change).

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`const EMPTY = []` is one array on the heap; every cart that uses it shares it.
---
Create the array inside `createCart`: `items: []` runs once per call.
---
`withItem`: `return { ...cart, items: [...cart.items, item] }`.
```

```challenge javascript
const EMPTY = []

function createCart(owner) {
  return { owner, items: EMPTY }
}

function withItem(cart, item) {
  cart.items.push(item)
  return cart
}
```

```test
const a = createCart('ada'); const b = createCart('bo')
assert a.items !== b.items && a.owner === 'ada'
const a2 = withItem(a, 'hat')
assert a2.items.join() === 'hat' && a.items.length === 0 && b.items.length === 0
assert withItem(withItem(b, 'pen'), 'cup').items.join() === 'pen,cup' && b.items.length === 0
assert createCart('cy').items.length === 0 && a2.owner === 'ada'
```

```solution
function createCart(owner) {
  return { owner, items: [] }
}

function withItem(cart, item) {
  return { ...cart, items: [...cart.items, item] }
}
```
