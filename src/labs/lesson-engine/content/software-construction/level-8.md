---
series: software-construction
level: 8
title: Coupling and Cohesion
lang: javascript
---

# Coupling and Cohesion

Two forces shape every software system: how much pieces depend on each other (coupling) and how well the pieces within each module belong together (cohesion). Every design decision either tightens or loosens coupling; every module boundary either increases or decreases cohesion. Understanding these forces is understanding why some codebases are easy to change and others are not.

The goal is not zero coupling — coupled code is how modules communicate. The goal is **low coupling and high cohesion**: each module knows as little as possible about other modules, and contains things that genuinely belong together. This is the most important structural property of maintainable software.

By the end of this lesson you will be able to identify coupling in your code and reduce it, recognise cohesive and incohesive modules, and understand why these properties determine the long-term cost of a codebase.

## Coupling — the cost of knowing

Coupling measures how much a change in one module requires a change in another. High coupling means changes ripple. Low coupling means changes are localised.

```javascript
// HIGH COUPLING: UserService knows the exact shape of the database layer

class UserService {
  async getUser(id) {
    // Directly accesses the database connection and knows its API
    const row = await db.query(
      'SELECT id, name, email, created_at FROM users WHERE id = $1',
      [id]
    )
    return row.rows[0]    // knows that pg returns .rows[0]
  }
}
```

```javascript
// LOW COUPLING: UserService depends on an interface, not an implementation

class UserService {
  constructor(userRepository) {
    this.userRepository = userRepository   // receives its dependency
  }

  async getUser(id) {
    return this.userRepository.findById(id)   // knows only: "find by id returns a user"
  }
}
```

**What this shows:**

```text
HIGH COUPLING consequences:
  Changing from PostgreSQL to MongoDB? Rewrite UserService.
  Testing UserService? Must run a real database.
  Moving UserService to a different project? Must bring the database layer with it.

LOW COUPLING consequences:
  Changing the database? Provide a different userRepository — UserService unchanged.
  Testing? Pass a fake repository that returns test data — no database needed.
  Moving? UserService goes anywhere, takes its interface with it.

Coupling is the number of things a module must know to do its job.
Reduce what it must know.
```

```check
Module A reads `globals.currentUser`, which module B sets. What kind of coupling is that, and why does it hurt?
- [x] Global (common) coupling: A depends on B having run first, and nothing in A's signature says so :: Pass the user in as a parameter and the dependency becomes visible.
- [ ] Data coupling, the mildest kind :: Data coupling is passing values as parameters; a shared global is far stronger.
- [ ] No coupling: they never call each other :: They are coupled through the shared variable.
```

```check
A `utils.js` file holds date formatting, password hashing and an HTTP retry helper. What is wrong?
- [ ] Nothing: helpers have to live somewhere :: They should live with what they belong to.
- [x] Low cohesion: three unrelated jobs share a file, so a change to one drags the others into every review and import :: Group code by what changes together: dates, security, networking.
- [ ] It is too short :: Size isn't the measure; relatedness is.
```

## Types of coupling (worst to best)

```text
CONTENT COUPLING (worst): one module modifies another module's internal state
  orderModule.cart.items = []   // reaching into another module's internals
  → Any change to how cart stores items breaks this line.

GLOBAL COUPLING: both modules depend on the same global variable
  function processOrder() { if (currentUser.isAdmin) ... }
  → Untestable without manipulating global state.

CONTROL COUPLING: one module tells another how to behave via a flag
  function formatDate(date, useISO) { if (useISO) ... else ... }
  → The flag is really two functions pretending to be one. Split them.

DATA COUPLING (acceptable): modules share only the data they need
  function formatDate(date) { ... }   // receives a Date, returns a string
  → Clean. formatDate knows nothing about the caller.

INTERFACE COUPLING (best): modules agree on an interface, not an implementation
  class UserService { constructor(repo) { this.repo = repo } }
  → UserService and the database agree on repo.findById() — nothing else.
```

## Cohesion — the quality of belonging together

Cohesion measures how well the things inside a module belong together. A highly cohesive module has one clear purpose and contains everything needed to fulfil it.

```javascript
// LOW COHESION: a "utils" file that is a dumping ground
// utils.js
export function formatCurrency(amount) { ... }
export function parseUserAgent(ua) { ... }
export function sendEmail(address, body) { ... }
export function generateSlug(text) { ... }
export function validateCreditCard(number) { ... }
// These have nothing to do with each other. "utils" is not a purpose.
// This module will grow forever as developers add "stuff with nowhere else to go."
```

```javascript
// HIGH COHESION: each module has a clear, single purpose
// currency.js        — everything about formatting and parsing monetary values
// email.js           — everything about sending and templating emails
// slug.js            — everything about URL-safe string generation
// payment-validation.js — everything about validating payment details

// Each module is cohesive: its contents belong together because they serve one purpose.
// When requirements change for email formatting, only email.js changes.
// When payment validation rules change, only payment-validation.js changes.
```

**What this shows:**

```text
Signs of LOW cohesion:
  → The module is named "utils", "helpers", "common", "misc"
  → You cannot describe what the module does in one sentence without "and"
  → Adding a feature requires adding to this module even though the feature
     has nothing to do with what was already there
  → The module grows indefinitely as the project grows

Signs of HIGH cohesion:
  → The module has a clear, single sentence description
  → Everything in it would be described as part of that same sentence
  → When a feature changes, only this module and its direct users change
```

**CS lens:** Coupling and cohesion are inversely related to each other in well-designed systems — but they are not the same thing measured in opposite directions. A module can have low coupling (knows nothing about other modules) and also low cohesion (its contents have nothing to do with each other). The combination to aim for is: **low coupling between modules** (each module depends on little about others) and **high cohesion within modules** (each module's contents belong together). This combination is what Robert Martin (and before him, Larry Constantine and Edward Yourdon) formalised as the principle of designing software around "reasons to change."

**SE lens:** The practical impact of coupling and cohesion becomes visible during refactoring. A low-coupling, high-cohesion codebase can be refactored one module at a time: you change a module's implementation, run its tests, and are confident that nothing else broke because the coupling was low. A high-coupling codebase requires understanding the whole system before changing any part: a change to the database schema forces changes to the ORM mapping, the service layer, the API serialisation, and the tests all at once. This is called "shotgun surgery" — one logical change, many physical locations.

**Common mistakes:**
- Accepting "utils" as a module name — it is a signal that no design decision was made about where this code belongs. Find the actual purpose and name it.
- Reducing coupling by making everything configurable — a function with ten parameters is not loosely coupled, it is just loosely coupled in a different direction. True low coupling means the module needs less information, not that the caller provides more.
- Confusing low coupling with no coupling — modules must communicate. The goal is that they communicate only through clean, minimal interfaces, not that they operate in complete isolation.

**Debug tip:** When a bug fix requires changes in three or more modules that seem unrelated, the coupling is too high. Map which modules changed: this is the coupling graph. Anywhere that "one logical change = N file changes" is a design smell worth addressing in the next refactoring pass.

## Challenge: identify_coupling

`processPayment` above is coupled to a global user, the database and Stripe. Rewrite it so it **receives** what it needs and knows nothing about where those come from:

`processPayment(orderId, amount, { user, orders, payments })`

1. if `user.hasPaymentMethod` is false, return `false` and touch nothing else;
2. `orders.find(orderId)` returns the order, or `null`: then throw an `Error` whose message contains the id;
3. charge `payments.charge(cents)`, where `cents` is `amount` in whole cents (`Math.round(amount * 100)`); it returns a charge id;
4. only after a successful charge, `orders.markPaid(orderId)`;
5. return the charge id.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each line of the old function becomes a call on one of the three parameters.
---
Order matters: check the user, find the order, charge, then mark paid. A charge that throws must stop before `markPaid`.
---
`if (!order) throw new Error('order ' + orderId + ' not found')`.
```

```challenge javascript
function processPayment(orderId, amount, { user, orders, payments }) {
}
```

```test
const calls = [], orders = { find: id => (id === 7 ? { id: 7 } : null), markPaid: id => calls.push('paid ' + id) }, payments = { charge: cents => { calls.push('charge ' + cents); return 'ch_7' } }
assert processPayment(7, 19.99, { user: { hasPaymentMethod: true }, orders, payments }) === 'ch_7' && JSON.stringify(calls) === '["charge 1999","paid 7"]'
calls.length = 0
assert processPayment(7, 5, { user: { hasPaymentMethod: false }, orders, payments }) === false && calls.length === 0
let message = ''; try { processPayment(8, 5, { user: { hasPaymentMethod: true }, orders, payments }) } catch (e) { message = e.message }
assert /\b8\b/.test(message) && calls.length === 0
let declined = false; try { processPayment(7, 5, { user: { hasPaymentMethod: true }, orders, payments: { charge: () => { throw new Error('declined') } } }) } catch (e) { declined = e.message === 'declined' }
assert declined && calls.length === 0
```

```solution
function processPayment(orderId, amount, { user, orders, payments }) {
  if (!user.hasPaymentMethod) return false
  const order = orders.find(orderId)
  if (!order) throw new Error('order ' + orderId + ' not found')
  const chargeId = payments.charge(Math.round(amount * 100))
  orders.markPaid(orderId)
  return chargeId
}
```

## Challenge: measure_coupling

Coupling can be measured. For each module, count:

- **fan-out**: how many other modules it imports;
- **fan-in**: how many other modules import it;
- **instability** = fan-out ÷ (fan-in + fan-out), from 0 (everything depends on it, it depends on nothing: hard to change) to 1 (nothing depends on it: easy to change). A module with no imports in or out has instability 0.

`couplingReport(imports)` gets an object `module → array of modules it imports` and returns one `{ module, fanIn, fanOut, instability }` per module named anywhere (as a key or as an import), instability rounded to 2 decimals, sorted from **most** stable (lowest) to least; equal instability in alphabetical order. Count each import once, even if listed twice.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Collect every name first: the keys and everything they import.
---
Use a `Set` per module for what it imports, so duplicates count once; fan-in is how many of those sets contain the module.
---
`Math.round(x * 100) / 100`; sort with `a.instability - b.instability || a.module.localeCompare(b.module)`.
```

```challenge javascript
function couplingReport(imports) {
  return []
}
```

```test
const report = couplingReport({ app: ['orders', 'users'], orders: ['db', 'users'], users: ['db'] })
assert JSON.stringify(report.map(r => r.module)) === '["db","users","orders","app"]'
assert JSON.stringify(report[1]) === '{"module":"users","fanIn":2,"fanOut":1,"instability":0.33}'
assert JSON.stringify(report[0]) === '{"module":"db","fanIn":2,"fanOut":0,"instability":0}' && report[3].instability === 1
assert JSON.stringify(couplingReport({ a: ['b', 'b'], c: [] })) === '[{"module":"b","fanIn":1,"fanOut":0,"instability":0},{"module":"c","fanIn":0,"fanOut":0,"instability":0},{"module":"a","fanIn":0,"fanOut":1,"instability":1}]'
assert JSON.stringify(couplingReport({})) === '[]'
```

```solution
function couplingReport(imports) {
  const uses = new Map()
  for (const [module, list] of Object.entries(imports)) {
    if (!uses.has(module)) uses.set(module, new Set())
    for (const other of list) {
      uses.get(module).add(other)
      if (!uses.has(other)) uses.set(other, new Set())
    }
  }
  const report = [...uses.keys()].map(module => {
    const fanOut = uses.get(module).size
    const fanIn = [...uses.values()].filter(set => set.has(module)).length
    const instability = fanIn + fanOut === 0 ? 0 : Math.round(fanOut / (fanIn + fanOut) * 100) / 100
    return { module, fanIn, fanOut, instability }
  })
  return report.sort((a, b) => a.instability - b.instability || a.module.localeCompare(b.module))
}
```
