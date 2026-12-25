---
series: oop-design
level: 2
title: SOLID Principles
lang: javascript
---

# SOLID Principles

SOLID is an acronym for five design principles that, applied together, produce object-oriented code that is easier to understand, modify, and extend. Each principle addresses a specific category of design problem. They are not rules to follow rigidly but heuristics: signals that a design is becoming harder to change.

The principles are: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion. You will recognise some of these from earlier in the curriculum — they are not new ideas, but formalisations of intuitions you have already seen. By the end of this lesson you will be able to identify violations of each principle and describe the refactoring that fixes them.

## S — Single Responsibility Principle

A class (or module) should have one reason to change. That means it has one responsibility, one job.

```javascript
// VIOLATION: UserService has three reasons to change
//   1. Authentication logic changes → update UserService
//   2. Email template changes → update UserService
//   3. Database schema changes → update UserService
class UserService {
  async register(email, password) {
    const hash = await bcrypt.hash(password, 10)
    const user = await db.users.insert({ email, passwordHash: hash })
    await transporter.sendMail({
      to: email,
      subject: 'Welcome!',
      html: `<h1>Hi ${email}</h1><p>Thanks for registering.</p>`
    })
    return user
  }
}
```

```javascript
// FIXED: each class has one responsibility
class UserRepository {
  async insert(email, passwordHash) {
    return db.users.insert({ email, passwordHash })
  }
}

class PasswordService {
  async hash(password) {
    return bcrypt.hash(password, 10)
  }
}

class WelcomeEmailService {
  async send(email) {
    return transporter.sendMail({
      to: email,
      subject: 'Welcome!',
      html: `<h1>Hi ${email}</h1><p>Thanks for registering.</p>`
    })
  }
}

class UserRegistrationService {
  constructor(userRepo, passwordService, emailService) {
    this.userRepo = userRepo
    this.passwordService = passwordService
    this.emailService = emailService
  }

  async register(email, password) {
    const hash = await this.passwordService.hash(password)
    const user = await this.userRepo.insert(email, hash)
    await this.emailService.send(email)
    return user
  }
}
```

## O — Open/Closed Principle

Classes (and functions) should be open for extension but closed for modification. You should be able to add new behaviour without changing existing code.

```javascript
// VIOLATION: every new discount type requires modifying applyDiscount
function applyDiscount(order, discountType) {
  if (discountType === 'percentage') {
    return order.total * (1 - order.discountValue)
  } else if (discountType === 'flat') {
    return order.total - order.discountValue
  } else if (discountType === 'buy-two-get-one') {
    // ... new case requires opening the function
  }
}

// FIXED: new discount types extend the system without modifying applyDiscount
const DISCOUNT_STRATEGIES = {
  percentage: (total, value) => total * (1 - value),
  flat:       (total, value) => Math.max(0, total - value),
}

function applyDiscount(order) {
  const strategy = DISCOUNT_STRATEGIES[order.discountType]
  if (!strategy) throw new Error(`Unknown discount type: ${order.discountType}`)
  return strategy(order.total, order.discountValue)
}

// Adding a new discount type: add one entry to DISCOUNT_STRATEGIES. Touch nothing else.
DISCOUNT_STRATEGIES['buy-two-get-one'] = (total, value, items) =>
  total - Math.floor(items.length / 3) * value
```

**CS lens:** The open/closed principle is a consequence of the **extension vs. modification tradeoff**. When behaviour is data (a lookup table, a registry, a plugin), adding new behaviour is additive — you add a row to the table. When behaviour is code (a switch or if-else chain), adding new behaviour requires modifying the existing code — which risks breaking existing cases. The registry/strategy pattern converts "behaviour as code" into "behaviour as data," enabling extension without modification.

## L — Liskov Substitution Principle

If `S` is a subclass of `T`, then objects of type `S` must be substitutable for objects of type `T` without breaking the program. A subclass should fulfil all the contracts of its parent.

```javascript
// VIOLATION: ReadOnlyList extends Array but breaks the array contract
class ReadOnlyList extends Array {
  push() { throw new Error('This list is read-only!') }   // breaks array's push() contract
  pop()  { throw new Error('This list is read-only!') }
}

// This will throw when passed to code that expects an Array and calls push():
function addItem(list, item) {
  list.push(item)   // WORKS for Array, THROWS for ReadOnlyList — LSP violated
}
```

```javascript
// FIXED: don't extend Array — create a new type with only the operations it supports
class ReadOnlyList {
  #items

  constructor(items) {
    this.#items = [...items]
  }

  get(index) { return this.#items[index] }
  get length() { return this.#items.length }
  [Symbol.iterator]() { return this.#items[Symbol.iterator]() }
  // No push(), pop(), splice() — ReadOnlyList doesn't pretend to be mutable
}
```

**What this shows:**

```text
LSP VIOLATION SIGNALS:
  → Subclass overrides a method to throw "not supported" or "not implemented"
  → Callers check `instanceof` before calling a method (means types are not substitutable)
  → Subclass requires callers to call methods in a specific order the parent doesn't require
  → Subclass demands more of its callers (a stronger precondition) or promises less (a weaker postcondition)

LSP COMPLIANCE SIGNALS:
  → Any code that works with the parent class works with the subclass unchanged
  → The subclass can be used wherever the parent is used, with no surprises
```

## I — Interface Segregation Principle

No client should depend on methods it does not use. Large interfaces should be split into smaller, more specific ones.

```javascript
// VIOLATION: one fat interface forces implementors to implement everything
// (In JS, this is usually expressed as a comment or type, not enforced syntax)
//
// interface Storage {
//   read(key), write(key, value), delete(key),
//   list(), clear(), count(),
//   backup(), restore(), export(), import()
// }
//
// A caching storage only needs read/write/delete — it is forced to implement
// backup(), restore(), export(), import() even though it doesn't need them.

// FIXED: smaller, focused interfaces
// interface ReadableStorage { read(key) }
// interface WritableStorage { read(key), write(key, value), delete(key) }
// interface ManagedStorage extends WritableStorage { list(), clear(), count() }
// interface BackupStorage extends ManagedStorage { backup(), restore() }
//
// CacheStorage implements WritableStorage — no backup methods required.
// ArchiveStorage implements BackupStorage — full interface needed.
```

**SE lens:** Interface Segregation forces you to think about what each CALLER needs. A caching layer needs read/write. An analytics service needs only read. An admin tool needs list/clear/count. Segregating by caller need means each caller depends only on what it uses — so changing backup logic doesn't break the cache, and changing the cache doesn't break the admin tool. This is a specific application of the dependency rule: depend on what you need, not on what happens to be nearby.

```check
`UserManager` handles login, profile updates, emails, audit logs, billing and sessions: 800 lines. Which principle does it break?
- [x] Single Responsibility: it has many reasons to change, owned by different people :: Split it by responsibility; each part changes for one reason.
- [ ] Liskov Substitution :: Nothing is being substituted.
- [ ] Interface Segregation :: That's about clients depending on methods they don't use; the core problem here is one class doing everything.
```

```check
`class PermanentList extends MutableList { remove() { throw new Error('not supported') } }`. Code written for `MutableList` crashes when given one. Which principle?
- [ ] Open/Closed :: The class was extended, not modified.
- [x] Liskov Substitution: a subclass must work everywhere its parent does :: A read-only list shouldn't be a kind of mutable list; make mutable extend read-only instead.
- [ ] Dependency Inversion :: No dependency is being created.
```

## D — Dependency Inversion Principle

High-level modules should not depend on low-level modules. Both should depend on abstractions. Abstractions should not depend on details.

```javascript
// VIOLATION: OrderService depends directly on the concrete EmailService
class CoupledOrderService {
  async completeOrder(order) {
    order.status = 'completed'
    await db.orders.save(order)

    // Direct dependency on the specific EmailService implementation
    const emailService = new EmailService()   // hardcoded
    await emailService.sendOrderConfirmation(order)
  }
}

// FIXED: OrderService depends on an abstraction (the interface), not the implementation
class OrderService {
  constructor(orderRepository, notificationService) {
    // Dependencies are injected — the service doesn't know which implementations
    this.orderRepository = orderRepository
    this.notificationService = notificationService
  }

  async completeOrder(order) {
    order.status = 'completed'
    await this.orderRepository.save(order)
    await this.notificationService.sendConfirmation(order)   // calls the abstraction
  }
}

// In tests: inject a fake notifier
const fakeNotifier = { sendConfirmation: async () => {} }
const testService = new OrderService(fakeRepository, fakeNotifier)

// In production: inject the real email service
const emailNotifier = new EmailNotificationService(config.emailApiKey)
const productionService = new OrderService(realRepository, emailNotifier)
```

**What this shows:**

```text
DEPENDENCY INVERSION ACHIEVES:
  → OrderService can be tested without sending real emails
  → Swapping email provider: replace one injected argument, touch nothing else
  → High-level policy (complete the order) is separate from low-level mechanism (send email)
```

**Common mistakes:**
- Treating SOLID as rules to follow perfectly rather than heuristics — a 50-line utility script does not need SOLID. These principles pay off at the module and class level in larger codebases where change is frequent.
- Over-applying Single Responsibility until everything is tiny — a class with 3 methods that all relate to the same concept does not need to be split. "One reason to change" means one domain concern, not one method per class.
- Confusing Dependency Inversion with dependency injection — DI is the mechanism (injecting via constructor), DIP is the principle (depend on abstractions). You can have injection without inversion (inject a concrete class) and inversion without injection (use a factory that returns abstract types).

**Debug tip:** When a test requires setting up many things that aren't the thing being tested — mocking the database, mocking the email service, seeding test users — the class under test is violating Single Responsibility or Dependency Inversion. The test's pain is the design's feedback. Redesign the class to depend on injected abstractions; the test setup shrinks to the one thing you are testing.

## Challenge: solid_principles

Refactor toward Single Responsibility and Dependency Inversion: a report service that gets its collaborators instead of creating them.

`new ReportService({ orders, formatter, now })`:

- `orders.findByMonth(month)` returns `[{ id, total }]`;
- `formatter.format(report)` turns a report object into text;
- `now()` returns the current `Date`.

`monthlyReport(month)` builds `{ month, count, revenue, generatedAt }` (revenue rounded to cents, `generatedAt` as an ISO string from `now()`) and returns `formatter.format(...)` of it.

Also write two formatters: `jsonFormatter` (`JSON.stringify`) and `csvFormatter`, which gives `'month,count,revenue\n2024-03,2,30.30'` (revenue with two decimals).

The tests pass fakes and a formatter of their own, and read `ReportService`'s source: it creates nothing (`new SomeClass`) and reads no clock (`Date.now`, `new Date`) itself.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The constructor just stores what it's given: `this.orders = orders`, and so on.
---
`const revenue = Math.round(rows.reduce((sum, order) => sum + order.total, 0) * 100) / 100`.
---
Formatters are plain objects with a `format(report)` method; the service doesn't know which one it has.
```

```challenge javascript
class ReportService {
  // constructor({ orders, formatter, now }), monthlyReport(month)
}

const jsonFormatter = {}

const csvFormatter = {}
```

```test
const orders = { findByMonth: (month) => (month === '2024-03' ? [{ id: 1, total: 10.1 }, { id: 2, total: 20.2 }] : []) }
const fixedNow = () => new Date('2024-04-01T09:00:00Z')
const report = JSON.parse(new ReportService({ orders, formatter: jsonFormatter, now: fixedNow }).monthlyReport('2024-03'))
assert report.revenue === 30.3 && report.count === 2 && report.generatedAt === '2024-04-01T09:00:00.000Z' && report.month === '2024-03'
assert new ReportService({ orders, formatter: csvFormatter, now: fixedNow }).monthlyReport('2024-03') === 'month,count,revenue\n2024-03,2,30.30'
assert new ReportService({ orders, formatter: csvFormatter, now: fixedNow }).monthlyReport('2024-01') === 'month,count,revenue\n2024-01,0,0.00'
const seen = []
const custom = { format: (r) => { seen.push(r); return 'custom' } }
assert new ReportService({ orders, formatter: custom, now: fixedNow }).monthlyReport('2024-03') === 'custom' && seen[0].count === 2
assert !/new [A-Z]|Date\.now|new Date/.test(ReportService.toString())
```

```solution
class ReportService {
  constructor({ orders, formatter, now }) {
    this.orders = orders
    this.formatter = formatter
    this.now = now
  }

  monthlyReport(month) {
    const rows = this.orders.findByMonth(month)
    const revenue = Math.round(rows.reduce((sum, order) => sum + order.total, 0) * 100) / 100
    return this.formatter.format({
      month,
      count: rows.length,
      revenue,
      generatedAt: this.now().toISOString(),
    })
  }
}

const jsonFormatter = {
  format: (report) => JSON.stringify(report),
}

const csvFormatter = {
  format: (report) => `month,count,revenue\n${report.month},${report.count},${report.revenue.toFixed(2)}`,
}
```

## Challenge: liskov_contract

Liskov Substitution is about **behaviour**: a subclass must keep its parent's promises, not just its method names. The practical tool is a contract test that every implementation must pass.

Write `checkListContract(makeList)`. `makeList()` returns a fresh list with `add(item)`, `remove(item)`, a `size` property and `toArray()`. Check these rules, each on its **own fresh list**, and return the names of the ones broken, in this order:

1. `'add grows size by one'` (even when the item is already in the list)
2. `'add appends to the end'`
3. `'remove returns true and shrinks for a present item'`
4. `'remove returns false and changes nothing for a missing item'`
5. `'toArray returns a copy'`

A method that throws breaks the rule it was being checked for. The tests hand you lists that dedupe, sort, refuse to remove, never remove, and leak their insides: your probes must be designed to catch each.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Write each rule as a function `(makeList) => boolean` in an object keyed by its name, then `Object.entries(rules).filter(...)` for the broken ones. Run each inside `try`; a throw counts as broken.
---
Design the probes: add the **same** item twice for rule 1, add `'b'` then `'a'` for rule 2 (a sorting list puts `'a'` last only if it doesn't sort).
---
For rule 5: push onto the returned array, then check `size` and a second `toArray()` are unchanged.
```

```challenge javascript
function checkListContract(makeList) {
  // return the names of the broken rules, in order
}
```

```test
const makeList = (overrides) => () => { const items = []; const list = { add: (item) => { items.push(item) }, remove: (item) => { const i = items.findIndex((x) => x === item); if (i === -1) return false; items.splice(i, 1); return true }, get size() { return items.length }, toArray: () => [...items] }; return Object.assign(list, overrides(items)) }
const good = makeList(() => ({}))
assert checkListContract(good).length === 0
assert checkListContract(makeList(() => ({ remove: () => { throw new Error('permanent') } }))).join('|') === 'remove returns true and shrinks for a present item|remove returns false and changes nothing for a missing item'
assert checkListContract(makeList((items) => ({ add: (item) => { items.push(item); items.sort() } }))).join('|') === 'add appends to the end'
assert checkListContract(makeList((items) => ({ add: (item) => { if (!items.some((x) => x === item)) items.push(item) } }))).join('|') === 'add grows size by one'
assert checkListContract(makeList((items) => ({ toArray: () => items }))).join('|') === 'toArray returns a copy' && checkListContract(makeList(() => ({ remove: () => false }))).join('|') === 'remove returns true and shrinks for a present item'
let made = 0
checkListContract(() => { made++; return good() })
assert made === 5
```

```solution
const LIST_RULES = {
  'add grows size by one': (makeList) => {
    const list = makeList()
    list.add('x')
    list.add('x')
    return list.size === 2
  },
  'add appends to the end': (makeList) => {
    const list = makeList()
    list.add('b')
    list.add('a')
    const items = list.toArray()
    return items[items.length - 1] === 'a'
  },
  'remove returns true and shrinks for a present item': (makeList) => {
    const list = makeList()
    list.add('a')
    list.add('b')
    return list.remove('a') === true && list.size === 1 && list.toArray().join() === 'b'
  },
  'remove returns false and changes nothing for a missing item': (makeList) => {
    const list = makeList()
    list.add('a')
    return list.remove('missing') === false && list.size === 1
  },
  'toArray returns a copy': (makeList) => {
    const list = makeList()
    list.add('a')
    list.toArray().push('sneaky')
    return list.size === 1 && list.toArray().length === 1
  },
}

function holds(rule, makeList) {
  try {
    return rule(makeList)
  } catch {
    return false
  }
}

function checkListContract(makeList) {
  return Object.entries(LIST_RULES)
    .filter(([, rule]) => !holds(rule, makeList))
    .map(([name]) => name)
}
```
