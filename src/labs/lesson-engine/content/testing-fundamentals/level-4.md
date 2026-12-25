---
series: testing-fundamentals
level: 4
title: Testing Fundamentals — Putting It Together
lang: javascript
---

# Testing Fundamentals — Putting It Together

The four skills you have learned — understanding what tests provide, writing unit tests with the AAA pattern, using test doubles effectively, and testing async and integration code — form a complete testing practice. This capstone lesson integrates them into a realistic scenario: building a test suite for a service that has real dependencies, async behaviour, and needs to be testable without those dependencies.

The scenario: a `PaymentService` that processes payments, applies discount codes, records transactions, and sends confirmation emails. You will write unit tests for the core logic, use test doubles for the database and email service, and verify the async behaviour.

## The system under test

```javascript
// payment-service.js — the code we need to test

const DISCOUNT_CODES = {
  SAVE10: { type: 'percentage', value: 0.10 },
  FLAT20: { type: 'flat',       value: 20   },
}

class PaymentService {
  constructor(transactionRepository, emailService, { now = Date.now } = {}) {
    this.transactionRepository = transactionRepository
    this.emailService = emailService
    this.now = now   // injected clock for testability
  }

  async processPayment(order, discountCode = null) {
    // 1. Validate
    if (!order || order.amount <= 0) {
      throw new Error('Invalid order: amount must be positive')
    }

    // 2. Apply discount
    const discount = this.#applyDiscount(order.amount, discountCode)
    const chargedAmount = order.amount - discount

    // 3. Record transaction
    const transaction = await this.transactionRepository.insert({
      orderId:      order.id,
      originalAmount: order.amount,
      discount,
      chargedAmount,
      status:       'completed',
      processedAt:  new Date(this.now()).toISOString(),
    })

    // 4. Send confirmation
    await this.emailService.sendConfirmation({
      to:      order.customerEmail,
      orderId: order.id,
      amount:  chargedAmount,
    })

    return transaction
  }

  #applyDiscount(amount, discountCode) {
    if (!discountCode) return 0
    const config = DISCOUNT_CODES[discountCode]
    if (!config) throw new Error(`Unknown discount code: ${discountCode}`)
    if (config.type === 'percentage') return Math.round(amount * config.value * 100) / 100
    if (config.type === 'flat') return Math.min(config.value, amount)
    return 0
  }
}
```

## Unit tests: core logic

```javascript
// Test the private discount logic through the public interface
// (No database, no email — pure logic tests)

const FIXED_TIME = 1700000000000
const fixedClock = () => FIXED_TIME

function makeOrder(overrides = {}) {
  return {
    id: 'order-1',
    amount: 100,
    customerEmail: 'alice@example.com',
    ...overrides,
  }
}

function makeTestService(transactionRepoOverrides = {}, emailServiceOverrides = {}) {
  const fakeTransactionRepo = {
    insert: async (data) => ({ id: 'txn-1', ...data }),
    ...transactionRepoOverrides,
  }
  const fakeEmailService = {
    sendConfirmation: async () => {},
    ...emailServiceOverrides,
  }
  return new PaymentService(fakeTransactionRepo, fakeEmailService, { now: fixedClock })
}

// Test: no discount
async function test_processPayment_noDiscount_chargesFullAmount() {
  const service = makeTestService()
  const txn = await service.processPayment(makeOrder({ amount: 150 }))
  assert(txn.chargedAmount === 150)
  assert(txn.discount === 0)
}

// Test: percentage discount
async function test_processPayment_percentageDiscount_appliesCorrectly() {
  const service = makeTestService()
  const txn = await service.processPayment(makeOrder({ amount: 200 }), 'SAVE10')
  assert(txn.chargedAmount === 180)   // 200 - (200 * 0.10)
  assert(txn.discount === 20)
}

// Test: flat discount larger than amount
async function test_processPayment_flatDiscountLargerThanAmount_doesNotGoNegative() {
  const service = makeTestService()
  const txn = await service.processPayment(makeOrder({ amount: 10 }), 'FLAT20')
  assert(txn.chargedAmount === 0)   // 10 - min(20, 10) = 0
  assert(txn.discount === 10)
}

// Test: invalid order throws
async function test_processPayment_invalidAmount_throwsError() {
  const service = makeTestService()
  let threw = false
  try {
    await service.processPayment(makeOrder({ amount: 0 }))
  } catch (e) {
    threw = true
    assert(e.message === 'Invalid order: amount must be positive')
  }
  assert(threw)
}

// Test: unknown discount code throws
async function test_processPayment_unknownDiscountCode_throwsError() {
  const service = makeTestService()
  let threw = false
  try {
    await service.processPayment(makeOrder(), 'INVALID_CODE')
  } catch (e) {
    threw = true
    assert(e.message.includes('Unknown discount code'))
  }
  assert(threw)
}
```

```check
Why does the payment service take `now` as an option instead of calling `Date.now()` directly?
- [x] A test can pass a fixed time and check `processedAt` exactly :: Anything that varies between runs (time, randomness, the network) should be injectable.
- [ ] `Date.now()` is slow :: It's fast; the problem is that it changes.
- [ ] To support other time zones :: Time zones are a formatting concern, not why `now` is injected.
```

```check
A payment test checks the returned transaction but not that the confirmation email was sent. What can slip through?
- [ ] Nothing: the transaction proves the payment worked :: The email is a separate side effect.
- [x] A change that stops sending the email: every test still passes :: Each side effect needs its own assertion, here a spy on `sendConfirmation`.
- [ ] Only formatting bugs in the email :: Its complete absence slips through too.
```

## Integration tests: verifying side effects

```javascript
// Test that the email service is called with the correct arguments
async function test_processPayment_sendsConfirmationEmail() {
  const emailCalls = []
  const fakeEmail = {
    sendConfirmation: async (data) => emailCalls.push(data),
  }
  const service = makeTestService({}, fakeEmail)

  await service.processPayment(makeOrder({ amount: 100, customerEmail: 'bob@example.com' }))

  assert(emailCalls.length === 1)
  assert(emailCalls[0].to === 'bob@example.com')
  assert(emailCalls[0].amount === 100)
}

// Test that the transaction is recorded with the correct timestamp
async function test_processPayment_recordsTransactionWithFixedTime() {
  const insertCalls = []
  const fakeRepo = {
    insert: async (data) => { insertCalls.push(data); return { id: 'txn-1', ...data } },
  }
  const service = makeTestService(fakeRepo)

  await service.processPayment(makeOrder())

  assert(insertCalls.length === 1)
  assert(insertCalls[0].processedAt === new Date(FIXED_TIME).toISOString())
  assert(insertCalls[0].status === 'completed')
}

// Test: if email fails, the error propagates
async function test_processPayment_emailFailure_propagatesError() {
  const failingEmail = {
    sendConfirmation: async () => { throw new Error('Email service unavailable') },
  }
  const service = makeTestService({}, failingEmail)

  let threw = false
  try {
    await service.processPayment(makeOrder())
  } catch (e) {
    threw = true
    assert(e.message === 'Email service unavailable')
  }
  assert(threw)
}
```

## What this test suite proves

```text
WHAT THESE TESTS VERIFY:
  ✓ Discount logic: percentage, flat, no discount, flat > amount
  ✓ Validation: amount <= 0 throws, unknown code throws
  ✓ Transaction recording: correct fields, correct timestamp
  ✓ Email: called once with correct arguments
  ✓ Error propagation: email failure reaches the caller

WHAT THESE TESTS DO NOT VERIFY:
  ✗ Real database persistence (need a real database integration test for that)
  ✗ Real email delivery (need an end-to-end test for that)
  ✗ Concurrent payment handling (need a separate concurrency test for that)
  ✗ All possible discount code combinations (need property-based testing for exhaustive checking)

TESTING CONFIDENCE LEVEL:
  This suite gives HIGH confidence in the business logic and LOW confidence
  in the infrastructure (database schema, email provider configuration).
  A complete test suite pairs these unit tests with a smaller number of
  integration tests that use a real test database and a stubbed email API.
```

**CS lens:** The test suite demonstrates the **substitution property** of good design: because `transactionRepository`, `emailService`, and `now` are injected, they can be replaced with any object that satisfies the same interface. The tests exploit this by injecting objects that record calls and return controlled values. The production code and the test code use the same interface but different implementations — this is polymorphism applied to testing.

**SE lens:** The factory function `makeTestService()` demonstrates a practical solution to the "test setup tax": it provides a default valid service with overridable parts. Each test only specifies what is different from the default. This keeps tests focused: `test_processPayment_emailFailure_propagatesError` only sets up the failing email — everything else uses the default. The intent of each test is immediately visible from its setup.

## Challenge: payment_service_tests

Implement the PaymentService and verify it passes a comprehensive test suite.

```hint
Validate first: `if (!(order.amount > 0)) throw new Error(...)`, before anything is recorded.
---
Look the code up in `discountCodes`; an unknown code throws. Percentage: `amount * value`; flat: `Math.min(value, amount)`.
---
`processedAt: new Date(now()).toISOString()`; insert, then send the confirmation, then return what `insert` returned.
```

```challenge
function createPaymentService(transactionRepo, emailService, options = {}) {
  // options.now: function that returns current timestamp (defaults to Date.now)
  // options.discountCodes: object mapping code → { type, value } (defaults to SAVE10/FLAT20)
  //
  // Returns an object with:
  //   processPayment(order, discountCode = null):
  //     Validates order.amount > 0 (throws Error if not)
  //     Applies discount if code is provided (throws if code unknown)
  //     Calls transactionRepo.insert({ orderId, originalAmount, discount, chargedAmount, status, processedAt })
  //     Calls emailService.sendConfirmation({ to, orderId, amount })
  //     Returns the result of transactionRepo.insert()

  const discountCodes = options.discountCodes ?? {
    SAVE10: { type: 'percentage', value: 0.10 },
    FLAT20: { type: 'flat',       value: 20   },
  }
  const now = options.now ?? Date.now
}
```

```test
const FIXED_TIME = 1000000000000
const calls = { insert: [], email: [] }

const repo  = { insert: async d => { calls.insert.push(d); return { id: 't1', ...d } } }
const email = { sendConfirmation: async d => calls.email.push(d) }

const svc = createPaymentService(repo, email, { now: () => FIXED_TIME })

// Basic payment
const order = { id: 'o1', amount: 100, customerEmail: 'c@test.com' }
const txn = await svc.processPayment(order)
assert txn.chargedAmount === 100 && txn.discount === 0 && txn.status === 'completed'
assert txn.processedAt === new Date(FIXED_TIME).toISOString()
assert calls.email.length === 1 && calls.email[0].to === 'c@test.com'

// Discount
const txn2 = await svc.processPayment({ id: 'o2', amount: 200, customerEmail: 'c@test.com' }, 'SAVE10')
assert txn2.discount === 20 && txn2.chargedAmount === 180

// Invalid amount
let threw = false
try { await svc.processPayment({ id: 'o3', amount: -5, customerEmail: 'c@test.com' }) } catch(e) { threw = true }
assert threw

// Unknown code
threw = false
try { await svc.processPayment(order, 'NOPE') } catch(e) { threw = true }
assert threw
```

```solution
function createPaymentService(transactionRepo, emailService, options = {}) {
  const discountCodes = options.discountCodes ?? {
    SAVE10: { type: 'percentage', value: 0.10 },
    FLAT20: { type: 'flat',       value: 20   },
  }
  const now = options.now ?? Date.now

  return {
    async processPayment(order, discountCode = null) {
      if (!(order.amount > 0)) throw new Error(`invalid amount: ${order.amount}`)
      let discount = 0
      if (discountCode !== null) {
        const rule = discountCodes[discountCode]
        if (!rule) throw new Error(`unknown discount code: ${discountCode}`)
        discount = rule.type === 'percentage' ? order.amount * rule.value : Math.min(rule.value, order.amount)
      }
      const transaction = await transactionRepo.insert({
        orderId: order.id,
        originalAmount: order.amount,
        discount,
        chargedAmount: order.amount - discount,
        status: 'completed',
        processedAt: new Date(now()).toISOString(),
      })
      await emailService.sendConfirmation({ to: order.customerEmail, orderId: order.id, amount: order.amount - discount })
      return transaction
    },
  }
}
```


## Challenge: test_the_service

Write an **integration-style** suite for the payment service from the previous challenge. Your suite receives the factory `createPaymentService(transactionRepo, emailService, options)` and builds the service itself, with fakes you write: a repository whose `insert` records what it was given and returns it with an id, and an email service that records each confirmation.

`async function suite(createPaymentService, check)` must check, with at least five checks: the charged amount with no code, with `SAVE10` (10% off) and with `FLAT20` (20 off); that a confirmation is sent to `order.customerEmail`; that `processedAt` comes from the `now` option; and that an order with `amount <= 0` throws **without** recording a transaction.

**▶ Run Tests** runs your suite twice over: against the correct function, where every check must pass, and against broken versions of it you can't see, where at least one check must fail. A suite that lets a broken version through has a gap.

```hint
Build fresh fakes for each scenario: `const inserted = []; const repo = { insert: async (t) => { inserted.push(t); return { id: 't' + inserted.length, ...t } } }`.
---
Pass `{ now: () => 1000000000000 }` and compare `processedAt` with `new Date(1000000000000).toISOString()`.
---
For the invalid order, wrap the call in `try/catch` and then check both that it threw and that `inserted.length` is still 0.
```

```challenge javascript
async function suite(createPaymentService, check) {
  const inserted = []
  const sent = []
  const repo = { insert: async (t) => { inserted.push(t); return { id: 't' + inserted.length, ...t } } }
  const email = { sendConfirmation: async (m) => { sent.push(m) } }
  const service = createPaymentService(repo, email, { now: () => 1000000000000 })

  const txn = await service.processPayment({ id: 'o1', amount: 100, customerEmail: 'c@test.com' })
  check(txn.chargedAmount === 100, 'no code: charged in full')
}
```

```test
const makeService = (bug) => (repo, email, options = {}) => { const codes = { SAVE10: { type: 'percentage', value: 0.1 }, FLAT20: { type: 'flat', value: 20 } }; const now = bug === 'realClock' ? Date.now : options.now ?? Date.now; return { async processPayment(order, code = null) { if (bug !== 'insertBeforeValidate' && !(order.amount > 0)) throw new Error('invalid amount'); let discount = 0; if (code !== null) { const rule = codes[code]; if (!rule) throw new Error('unknown code'); discount = rule.type === 'percentage' ? order.amount * rule.value : bug === 'flatIgnored' ? 0 : Math.min(rule.value, order.amount) } const charged = bug === 'chargesFull' ? order.amount : order.amount - discount; const txn = await repo.insert({ orderId: order.id, originalAmount: order.amount, discount, chargedAmount: charged, status: 'completed', processedAt: new Date(now()).toISOString() }); if (bug === 'insertBeforeValidate' && !(order.amount > 0)) throw new Error('invalid amount'); if (bug !== 'noEmail') await email.sendConfirmation({ to: order.customerEmail, orderId: order.id, amount: charged }); return txn } } }
const runAsync = async (factory) => { const fails = []; let checks = 0; try { await suite(factory, (ok, name) => { checks++; if (!ok) fails.push(name) }) } catch (e) { fails.push('suite threw: ' + e.message) } return { checks, fails } }
const good = await runAsync(makeService(null))
assert good.fails.length === 0 && good.checks >= 5
assert (await runAsync(makeService('noEmail'))).fails.length > 0 && (await runAsync(makeService('realClock'))).fails.length > 0
assert (await runAsync(makeService('insertBeforeValidate'))).fails.length > 0
assert (await runAsync(makeService('flatIgnored'))).fails.length > 0
assert (await runAsync(makeService('chargesFull'))).fails.length > 0
```

```solution
async function suite(createPaymentService, check) {
  const NOW = 1000000000000
  const setup = () => {
    const inserted = []
    const sent = []
    const repo = { insert: async (t) => { inserted.push(t); return { id: 't' + inserted.length, ...t } } }
    const email = { sendConfirmation: async (m) => { sent.push(m) } }
    return { inserted, sent, service: createPaymentService(repo, email, { now: () => NOW }) }
  }

  const plain = setup()
  const txn = await plain.service.processPayment({ id: 'o1', amount: 100, customerEmail: 'c@test.com' })
  check(txn.chargedAmount === 100 && txn.discount === 0, 'no code: charged in full')
  check(plain.sent.length === 1 && plain.sent[0].to === 'c@test.com', 'confirmation sent to the customer')
  check(txn.processedAt === new Date(NOW).toISOString(), 'processedAt comes from the injected clock')

  const save = setup()
  const saved = await save.service.processPayment({ id: 'o2', amount: 200, customerEmail: 'c@test.com' }, 'SAVE10')
  check(saved.chargedAmount === 180, 'SAVE10 takes 10% off')

  const flat = setup()
  const flatTxn = await flat.service.processPayment({ id: 'o3', amount: 50, customerEmail: 'c@test.com' }, 'FLAT20')
  check(flatTxn.chargedAmount === 30, 'FLAT20 takes 20 off')

  const bad = setup()
  let threw = false
  try {
    await bad.service.processPayment({ id: 'o4', amount: 0, customerEmail: 'c@test.com' })
  } catch {
    threw = true
  }
  check(threw && bad.inserted.length === 0, 'an invalid amount throws before anything is recorded')
}
```
