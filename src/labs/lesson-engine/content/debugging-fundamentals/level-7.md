---
series: debugging-fundamentals
level: 7
title: Debugging Fundamentals — Putting It Together
lang: javascript
---

# Debugging Fundamentals — Putting It Together

Debugging is a skill built from overlapping techniques, not a single method. Each technique in this series is a tool for a specific situation: the five-step process for any bug, error type recognition for immediate narrowing, the debugger for watching execution, logging for production visibility, binary search for localisation, category classification for directing the investigation, and event loop understanding for async bugs.

A complete debugger applies all of these in sequence and knows when to switch between them. This capstone lesson integrates them by presenting a realistic multi-function bug that requires the full toolkit — tracing through errors, localising with binary search, recognising the category, and reasoning about async behaviour.

## The complete debugging toolkit

```text
WHEN YOU SEE:                       USE:

Error message / crash               → Read the error type and stack trace (Level 1)
                                      TypeError → null/undefined access
                                      ReferenceError → name does not exist
                                      RangeError → exceeded range (stack overflow)
                                      SyntaxError → code cannot parse

"Works for most inputs, not all"    → Binary search the execution path (Level 4)
                                      Add checkpoints at midpoints
                                      Narrow to the step that produces wrong data

Wrong output, no error              → Binary search + manual trace (Level 4 + Level 0)
                                      Reduce to an MRE
                                      Trace manually to find where expected diverges from actual

Intermittent failures               → Concurrency bug (Level 5)
                                      Add timestamps to logs
                                      Add artificial delays to make the race consistent

Works locally, not in CI/staging    → Environment bug (Level 5)
                                      Compare Node.js version, env vars, file case, paths

Production failure, no reproduction → Structured logs + correlation ID (Level 3)
                                      Find the requestId in the error
                                      Filter all log entries for that ID

Complex async bug                   → Event loop reasoning + async traces (Level 6)
                                      Add await before all async calls
                                      Catch at every await boundary
```

## A real debugging session: the order total is wrong

Read through this debugging session as a model of the complete process applied to a realistic bug.

```javascript
// Bug report: "the order confirmation email shows the wrong total.
// Customer ordered 3 items for $15 each = $45 total, but email shows $30."

// The relevant code path:
async function sendOrderConfirmation(orderId) {
  const order = await getOrder(orderId)
  const total = calculateTotal(order.items)
  await emailService.send({
    to: order.customer.email,
    subject: 'Order confirmed',
    body: `Your total: $${total}`,
  })
}

function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0)
}
```

**What this shows:**

```text
STEP 1 — REPRODUCE:
  getOrder('bad-order-id') returns: { items: [{ price: 15 }, { price: 15 }], customer: {...} }
  Wait — only 2 items, not 3. The order has 2 items, not 3. Total is correct: $30.
  
  Is the bug in the total calculation, or in what getOrder() returns?

STEP 2 — LOCATE (binary search):
  Midpoint: what does getOrder() return?
  Add: const order = await getOrder(orderId); console.log('order:', JSON.stringify(order))
  
  Output: {"items":[{"price":15},{"price":15}],"customer":{...}}
  → Only 2 items. calculateTotal([{price:15},{price:15}]) = 30 is CORRECT.
  → Bug is in getOrder(), not in calculateTotal().

STEP 3 — HYPOTHESISE:
  "I believe getOrder() returns only 2 of the 3 items, possibly because the query
   filters items by some condition, or the data model stores items separately."

STEP 4 — VERIFY:
  Look at getOrder():
    async function getOrder(id) {
      const order = await db.orders.findById(id)
      const items = await db.items.find({ orderId: id, status: 'confirmed' })
      return { ...order, items }
    }
  
  Key finding: items are filtered by status: 'confirmed'.
  Check the database: 3 items for this order, but one has status: 'pending'.
  → The pending item is excluded from the total because the filter excludes it.
  
  IS THIS THE BUG? It depends on the specification.
  Spec check: "total should include all items placed, regardless of fulfilment status."
  → YES, this is the bug. The filter is wrong — it should include all items.

STEP 5 — FIX AND CONFIRM:
  Fix: remove the status filter from the items query.
  Confirm: rerun with the order that had 3 items → total is now $45.
  Write test: getOrder(idWithPendingItem) returns all items including pending ones.
```

**CS lens:** This debugging session demonstrates the **hypothesis-test cycle** of the scientific method applied to software. The initial symptom ("wrong total") is a high-entropy observation — it could have hundreds of causes. Each step reduces entropy: the binary search midpoint observation eliminates half the code. The hypothesis is a specific prediction (items are filtered by status). The verification either confirms or refutes it. The session takes 5 steps instead of 50 because entropy was reduced at each step rather than through random exploration.

```check
You've found and fixed a bug. What should you do before closing the ticket?
- [x] Write a test that fails on the old code and passes on the fix :: Then the bug can't come back silently.
- [ ] Nothing: the fix works :: Without a test, the next refactor can bring it back.
- [ ] Add a comment saying "fixed" :: Comments don't run; a test does.
```

```check
A function returns 200 when you expected 300. What is the most useful first move?
- [ ] Rewrite the function :: You don't yet know what is wrong; a rewrite may keep the bug.
- [x] Check the intermediate values (log or breakpoint after each step) to find the first one that is wrong :: The bug lives between the last right value and the first wrong one.
- [ ] Add `+ 100` to the result :: That hides the symptom for one input.
```

## Building permanent debugging habits

```text
HABITS THAT PREVENT BUGS:
  → Write the test that would catch this bug BEFORE fixing it.
    If you fix without a test, the bug can return undetected.
  → When a bug is found, ask "why wasn't this caught by existing tests?"
    That question leads to a category of missing tests.
  → When fixing a bug, check if the same class of bug exists elsewhere.
    A boundary bug in calculateTotal may mean calculateDiscount has the same bug.

HABITS THAT MAKE BUGS FINDABLE:
  → Add a correlation ID to every request at entry. Propagate it through all logs.
  → Validate inputs at the boundary (first function to touch external data).
    Invalid data caught at the boundary is 5 stack frames fewer to trace.
  → Log the "before state" at every mutation.
    If a value changes unexpectedly, the before-state log tells you the last known good state.
  → Add assertInvariant() calls at boundaries:
    After every data transformation, assert that the result has the shape you expect.
    These catch bugs immediately after they are introduced, not 10 steps later.
```

**SE lens:** The ultimate measure of a debugging practice is Mean Time to Resolution (MTTR): how long from "bug reported" to "bug fixed and deployed." MTTR is determined by: (1) time to reproduce (MREs shorten this), (2) time to locate (binary search shortens this), (3) time to understand the cause (reading error messages correctly shortens this), (4) time to verify the fix (tests shorten this). Each technique in this series directly reduces one of these four components. A team that applies all of them consistently can achieve MTTR of minutes for bugs that take hours in teams that do not.

**Common mistakes (series summary):**
- Not making bugs reproducible before investigating — if you cannot reproduce it, you cannot verify a fix.
- Fixing symptoms instead of root causes — the bug returns, in a different form, after every symptom fix.
- Not writing a test after fixing — the next developer (or you in six months) will reintroduce it.
- Skipping the hypothesis step — "I'll just add logs and see what happens" is not a hypothesis. It is expensive exploration. Form a hypothesis first, then design the minimal observation to test it.

## Challenge: full_debug_session

Bug report: `processOrders` "gives weird totals". The orders come from a CSV import, so amounts arrive as **strings** (`'100'`), some are blank (`''`) and an import can be empty. Run it on `[{ id: 'a', amount: '100' }, { id: 'b', amount: '200' }]` and you get `{ total: '100200' }`: string concatenation.

Fix the pipeline so `processOrders(orders)` returns `{ total, count }`: `total` is the sum of the amounts as numbers, ignoring blank or non-numeric amounts; `count` is the number of orders that had a valid amount. An empty import gives `{ total: 0, count: 0 }`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Debug it step by step: log the output of `parseAmounts`, then `filterValid`, then `sumAmounts`.
---
`parseAmounts` should turn each amount into a number (`Number(o.amount)`); a blank string becomes 0, so treat `''` as missing.
---
`filterValid` keeps `Number.isFinite(n)`; `sumAmounts` needs a start value of 0; `count` is `valid.length`.
```

```challenge javascript
function parseAmounts(orders) {
  return orders.map((o) => o.amount)
}

function filterValid(amounts) {
  return amounts.filter((n) => n !== null && n !== undefined)
}

function sumAmounts(amounts) {
  return amounts.reduce((acc, n) => acc + n)
}

function processOrders(orders) {
  const amounts = parseAmounts(orders)
  const valid = filterValid(amounts)
  const total = sumAmounts(valid)
  return { total, count: orders.length }
}
```

```test
assert processOrders([{ id: 'a', amount: '100' }, { id: 'b', amount: '200' }]).total === 300
assert processOrders([{ id: 'a', amount: '100' }, { id: 'b', amount: '' }, { id: 'c', amount: 'n/a' }, { id: 'd', amount: '12abc' }]).count === 1
assert processOrders([]).total === 0 && processOrders([]).count === 0
assert processOrders([{ id: 'a', amount: '19.5' }, { id: 'b', amount: '0' }, { id: 'c', amount: '0.5' }]).total === 20 && processOrders([{ id: 'a', amount: '0' }]).count === 1
```

```solution
function parseAmounts(orders) {
  return orders.map((o) => (o.amount === '' ? NaN : Number(o.amount)))
}

function filterValid(amounts) {
  return amounts.filter((n) => Number.isFinite(n))
}

function sumAmounts(amounts) {
  return amounts.reduce((acc, n) => acc + n, 0)
}

function processOrders(orders) {
  const amounts = parseAmounts(orders)
  const valid = filterValid(amounts)
  const total = sumAmounts(valid)
  return { total, count: valid.length }
}
```

## Challenge: regression_suite

After a fix, a test keeps the bug from coming back. Write the checker that runs such tests.

`findRegressions(fn, cases)`: each case is `{ input, expected }`, where `input` is an array of arguments. Call `fn(...input)` for each and return the cases that fail, as `{ input, expected, actual }`. A case fails when the result isn't deeply equal to `expected` (compare with `JSON.stringify`), or when `fn` throws, in which case `actual` is the string `'threw: '` followed by the error message.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop over the cases with a `try/catch` around each call, so one crash doesn't stop the others.
---
`JSON.stringify(actual) !== JSON.stringify(expected)` compares arrays and objects by content.
---
In the `catch`: `actual = `threw: ${error.message}``, and it always counts as a failure.
```

```challenge javascript
function findRegressions(fn, cases) {
  return []
}
```

```test
const brokenSum = (list) => list.reduce((a, b) => a + b)
const fails = findRegressions(brokenSum, [{ input: [[1, 2]], expected: 3 }, { input: [[]], expected: 0 }])
assert fails.length === 1 && fails[0].expected === 0 && /^threw: /.test(fails[0].actual)
const pairs = findRegressions((a, b) => [b, a], [{ input: [1, 2], expected: [2, 1] }, { input: [3, 4], expected: [3, 4] }])
assert pairs.length === 1 && pairs[0].actual.join() === '4,3' && pairs[0].input.join() === '3,4'
assert findRegressions((x) => x * 2, [{ input: [2], expected: 4 }]).length === 0 && findRegressions((x) => x, []).length === 0
assert findRegressions(() => { throw new Error('boom') }, [{ input: [], expected: 1 }])[0].actual === 'threw: boom'
```

```solution
function findRegressions(fn, cases) {
  const failures = []
  for (const { input, expected } of cases) {
    let actual
    let failed
    try {
      actual = fn(...input)
      failed = JSON.stringify(actual) !== JSON.stringify(expected)
    } catch (error) {
      actual = `threw: ${error.message}`
      failed = true
    }
    if (failed) failures.push({ input, expected, actual })
  }
  return failures
}
```
