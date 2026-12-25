---
series: clean-code
level: 5
title: Clean Code — Putting It Together
lang: javascript
---

# Clean Code — Putting It Together

The four skills you have practised — naming, function design, comments, and structure — are not independent techniques. They reinforce each other. Good names make functions obvious, which makes comments unnecessary. Good structure makes nesting shallow, which makes logic readable. Good functions do one thing, which makes them testable. Together, they form a practice of writing code as communication.

This capstone lesson integrates all four into a realistic refactoring exercise: a working but messy function that you will improve without changing its behaviour.

## The before: a realistic messy function

```javascript
// This function is messy. It works, but it is hard to read and hard to change.
// It processes a list of product records for reporting.

function proc(prods, d, fl) {
  let res = []
  for (let i = 0; i < prods.length; i++) {
    let p = prods[i]
    if (p.cat !== null && p.cat !== undefined) {
      if (p.pr > 0) {
        if (p.st === 'active' || p.st === 'featured') {
          if (fl === true) {
            if (p.pr >= 100) {
              let discPr = p.pr * 0.85
              res.push({ id: p.id, nm: p.nm, pr: discPr, cat: p.cat, disc: true })
            } else {
              res.push({ id: p.id, nm: p.nm, pr: p.pr, cat: p.cat, disc: false })
            }
          } else {
            res.push({ id: p.id, nm: p.nm, pr: p.pr, cat: p.cat, disc: false })
          }
        }
      }
    }
  }
  // sort by price
  res.sort((a, b) => a.pr - b.pr)
  // remove dupes based on id
  let seen = {}
  let uniq = []
  for (let j = 0; j < res.length; j++) {
    if (!seen[res[j].id]) {
      seen[res[j].id] = true
      uniq.push(res[j])
    }
  }
  return uniq
}
```

## The analysis: identifying the problems

```text
NAMING PROBLEMS:
  proc         → name tells us nothing; should be: buildProductReport or getReportableProducts
  prods        → abbreviated; should be: products
  d            → never used! dead parameter
  fl           → boolean flag with no name; should be: applyLoyaltyDiscount
  res, uniq    → generic accumulator names; should be: eligibleProducts, uniqueProducts
  p            → single-letter loop variable; should be: product
  i, j         → loop counters; fine for indexes, but outer contexts should clarify
  discPr       → abbreviated; should be: discountedPrice
  nm, pr, st, cat → abbreviated field names; should be real names in the object literal

FUNCTION PROBLEMS:
  → Doing too many things: filter, transform, sort, deduplicate
  → Deep nesting (4 levels): hard to follow the logic
  → Boolean flag parameter (fl): should be two functions or a strategy
  → Magic number (0.85, 100): should be named constants

STRUCTURE PROBLEMS:
  → No guard clauses — all logic is nested inside conditions
  → Inline comments ("// sort by price") signal that sections should be functions
  → Dead parameter (d) not used — misleads the reader
```

```check
Before refactoring messy code, what do you need?
- [x] Tests that pin down its current behaviour, so you know the refactor changed nothing :: Refactoring means changing structure, not behaviour; tests prove which one you did.
- [ ] A rewrite from scratch :: That throws away the behaviour you were meant to keep.
- [ ] Permission to change the behaviour too :: Mixing a refactor with behaviour changes makes both hard to review.
```

```check
Which refactor step is usually safest to do first?
- [ ] Changing the algorithm :: That's the riskiest change.
- [x] Renaming and extracting well-named helpers :: Small, mechanical steps that tests can confirm one at a time.
- [ ] Merging everything into one function :: That's the opposite of the goal.
```

## The after: the refactored version

```javascript
const LOYALTY_DISCOUNT_RATE = 0.15       // 15% off
const LOYALTY_DISCOUNT_THRESHOLD = 100  // minimum price to qualify

const ACTIVE_STATUSES = new Set(['active', 'featured'])

function isEligibleForReport(product) {
  return product.category != null
    && product.price > 0
    && ACTIVE_STATUSES.has(product.status)
}

function applyLoyaltyDiscount(product) {
  if (product.price < LOYALTY_DISCOUNT_THRESHOLD) {
    return { ...product, discounted: false }
  }
  return {
    ...product,
    price: product.price * (1 - LOYALTY_DISCOUNT_RATE),
    discounted: true,
  }
}

function toReportRecord(product) {
  return {
    id: product.id,
    name: product.name,
    price: product.price,
    category: product.category,
    discounted: product.discounted ?? false,
  }
}

function deduplicateById(products) {
  const seen = new Set()
  return products.filter(p => {
    if (seen.has(p.id)) return false
    seen.add(p.id)
    return true
  })
}

function buildProductReport(products, { applyLoyaltyDiscount: withDiscount = false } = {}) {
  const eligible = products.filter(isEligibleForReport)
  const withPricing = withDiscount
    ? eligible.map(applyLoyaltyDiscount)
    : eligible
  const records = withPricing.map(toReportRecord)
  const sorted = [...records].sort((a, b) => a.price - b.price)
  return deduplicateById(sorted)
}
```

**What this shows:**

```text
WHAT CHANGED:

  proc → buildProductReport            Clear name describing what the module produces
  fl   → options object {applyLoyaltyDiscount: true}
         Boolean flag became a named option — callers know what they are turning on
  d    → REMOVED                       Dead code deleted
  
  Deep nesting → one named predicate, isEligibleForReport, + a pipeline in buildProductReport
  
  Magic numbers → LOYALTY_DISCOUNT_RATE, LOYALTY_DISCOUNT_THRESHOLD
  
  Inline sections → each became a well-named helper:
    filter → isEligibleForReport()      "does this product belong in the report?"
    transform → applyLoyaltyDiscount()  "apply the discount pricing rule"
    shape → toReportRecord()            "produce the output shape"
    sort → .sort() inline (simple enough)
    dedup → deduplicateById()           "eliminate duplicates"
```

**CS lens:** The refactored version is a **data pipeline**: products flow through a series of pure transformations (filter → map → map → sort → filter). Each transformation takes an array and returns an array. This pipeline structure is verifiable at each step — you can test `isEligibleForReport`, `applyLoyaltyDiscount`, `toReportRecord`, and `deduplicateById` independently. The original code's nested conditionals made it impossible to test any of these steps without executing all of them. Decomposition into pure functions enables composition AND testability simultaneously.

## The principle behind all four skills

```text
ALL FOUR CLEAN CODE SKILLS SERVE ONE GOAL:
  Minimise the distance between the code and the reader's understanding.

  Names:     compress domain meaning into identifiers
  Functions: encapsulate one responsibility, hidden behind a name
  Comments:  surface WHY (the only information the code cannot carry)
  Structure: organise code so the reader's eye follows the logic flow

  When all four are applied well:
    A new reader can understand the system in hours, not days.
    A bug fix takes minutes, not hours — the cause is localised.
    A feature addition is additive — it slots into the existing structure.
    A code review takes 15 minutes, not an hour — the code explains itself.

  Clean code is not about perfection.
  It is about respecting the time of every future reader, including yourself.
```

## Challenge: refactor_report

Implement the refactored product report function correctly.

```hint
Name the rules first: the loyalty threshold and rate, the listed statuses.
---
Small helpers: `isListable(product)`, `uniqueById(products)` (a `Set` of seen ids), `withLoyaltyPrice(product, apply)`.
---
Then the report is a pipeline: filter, dedupe, map, sort by price.
```

```challenge
function buildProductReport(products, options = {}) {
  // products: array of { id, name, price, category, status }
  //   status: 'active' | 'featured' | 'inactive' | 'draft'
  //   category: string or null
  //
  // options.applyLoyaltyDiscount: boolean (default false)
  //   If true: products with price >= 100 get 15% discount; discounted: true
  //   If false: all products have discounted: false
  //
  // Returns: array of { id, name, price, category, discounted }
  //   Only products with category != null, price > 0, and status in ['active', 'featured']
  //   Sorted by price ascending
  //   Deduplicated by id (first occurrence wins)
  //   Price rounded to 2 decimal places
}
```

```test
const products = [
  { id: 1, name: 'Widget',  price: 50,  category: 'Tools',   status: 'active'   },
  { id: 2, name: 'Gadget',  price: 150, category: 'Tech',    status: 'featured' },
  { id: 3, name: 'Doohick', price: 0,   category: 'Tools',   status: 'active'   },   // price 0 excluded
  { id: 4, name: 'Thingam', price: 80,  category: null,      status: 'active'   },   // null cat excluded
  { id: 5, name: 'Whatsit', price: 200, category: 'Tech',    status: 'inactive' },   // wrong status
  { id: 1, name: 'Widget',  price: 50,  category: 'Tools',   status: 'active'   },   // duplicate
]

const report = buildProductReport(products)
assert report.length === 2 && report[0].id === 1 && report[1].id === 2
assert report.every(p => p.discounted === false)

const discounted = buildProductReport(products, { applyLoyaltyDiscount: true })
assert discounted[0].discounted === false
assert discounted[1].discounted === true && Math.abs(discounted[1].price - 127.50) < 0.01
```

```solution
const LOYALTY_THRESHOLD = 100
const LOYALTY_RATE = 0.15
const LISTED_STATUSES = ['active', 'featured']

const round2 = (n) => Math.round(n * 100) / 100

function isListable(product) {
  return product.category != null && product.price > 0 && LISTED_STATUSES.includes(product.status)
}

function uniqueById(products) {
  const seen = new Set()
  return products.filter((p) => !seen.has(p.id) && seen.add(p.id))
}

function withLoyaltyPrice(product, applyLoyaltyDiscount) {
  const discounted = applyLoyaltyDiscount && product.price >= LOYALTY_THRESHOLD
  const price = discounted ? product.price * (1 - LOYALTY_RATE) : product.price
  return { id: product.id, name: product.name, price: round2(price), category: product.category, discounted }
}

function buildProductReport(products, options = {}) {
  const applyLoyaltyDiscount = options.applyLoyaltyDiscount ?? false
  return uniqueById(products.filter(isListable))
    .map((p) => withLoyaltyPrice(p, applyLoyaltyDiscount))
    .sort((a, b) => a.price - b.price)
}
```


## Challenge: pipeline_refactor

`invoiceTotals(lines)` works and is hard to follow: nested loops, an index variable, a manual total. Rewrite it as a short pipeline with the same results. It takes invoice lines `{ invoice, amount, voided }` and returns an object mapping each invoice id to the total of its lines that aren't voided, rounded to cents, leaving out invoices whose total is 0.

The tests check the results and that your version has no `for` loop and no more than 12 lines.

```text
function invoiceTotals(lines) {
  var ids = []
  for (var i = 0; i < lines.length; i++) { if (ids.indexOf(lines[i].invoice) === -1) ids.push(lines[i].invoice) }
  var out = {}
  for (var j = 0; j < ids.length; j++) {
    var t = 0
    for (var k = 0; k < lines.length; k++) { if (lines[k].invoice === ids[j] && !lines[k].voided) t = t + lines[k].amount }
    if (t !== 0) out[ids[j]] = Math.round(t * 100) / 100
  }
  return out
}
```

The tests check what your code does, and read its source (`fn.toString()`) for the structure this lesson is about.

```hint
`filter` the voided lines out first.
---
`reduce` the rest into an object: `totals[line.invoice] = (totals[line.invoice] ?? 0) + line.amount`.
---
Finish with `Object.entries(totals).filter(([, total]) => total !== 0)`, rounding each, and `Object.fromEntries` to turn it back into an object.
```

```challenge javascript
function invoiceTotals(lines) {
  var ids = []
  for (var i = 0; i < lines.length; i++) { if (ids.indexOf(lines[i].invoice) === -1) ids.push(lines[i].invoice) }
  var out = {}
  for (var j = 0; j < ids.length; j++) {
    var t = 0
    for (var k = 0; k < lines.length; k++) { if (lines[k].invoice === ids[j] && !lines[k].voided) t = t + lines[k].amount }
    if (t !== 0) out[ids[j]] = Math.round(t * 100) / 100
  }
  return out
}
```

```test
const lines = [{ invoice: 'A', amount: 10.1, voided: false }, { invoice: 'B', amount: 5, voided: true }, { invoice: 'A', amount: 0.2, voided: false }, { invoice: 'C', amount: 3, voided: false }, { invoice: 'C', amount: -3, voided: false }]
const totals = invoiceTotals(lines)
assert totals.A === 10.3 && !('B' in totals) && !('C' in totals) && Object.keys(totals).length === 1
assert Object.keys(invoiceTotals([])).length === 0 && invoiceTotals([{ invoice: 'Z', amount: 1.005, voided: false }, { invoice: 'Z', amount: 2, voided: false }]).Z === 3.01
assert !/for\s*\(/.test(invoiceTotals.toString()) && invoiceTotals.toString().split('\n').length <= 12
assert !/\bvar\b/.test(invoiceTotals.toString())
```

```solution
function invoiceTotals(lines) {
  const totals = lines
    .filter((line) => !line.voided)
    .reduce((acc, line) => ({ ...acc, [line.invoice]: (acc[line.invoice] ?? 0) + line.amount }), {})
  return Object.fromEntries(
    Object.entries(totals)
      .filter(([, total]) => total !== 0)
      .map(([invoice, total]) => [invoice, Math.round(total * 100) / 100]),
  )
}
```
