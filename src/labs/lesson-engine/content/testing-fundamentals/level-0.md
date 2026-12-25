---
series: testing-fundamentals
level: 0
title: Why We Test
lang: javascript
---

# Why We Test

Most developers know they should write tests. Fewer understand why tests are worth the time they cost, or why tests that exist are often insufficient to prevent the bugs that actually reach production. Testing is not a box to check — it is a practice with specific techniques that provide specific benefits.

By the end of this lesson you will understand what tests actually guarantee (and what they don't), how tests change the way code is designed, and why the feedback loop tests provide is more valuable than the bug prevention alone. By the end of this series you will be able to write unit tests, integration tests, and know when each is appropriate.

## What tests actually do

```text
WHAT A PASSING TEST GUARANTEES:
  → The code behaves as specified in the test, for the inputs provided in the test.
  → That is it. No more.

WHAT A PASSING TEST DOES NOT GUARANTEE:
  → The code is correct for ALL possible inputs.
  → The code is correct in all environments.
  → The code handles edge cases you did not test.
  → The code will remain correct after future changes.

FAMOUS INSIGHT (Dijkstra):
  "Testing can show the presence of bugs, but not their absence."

WHY TESTS ARE STILL WORTH WRITING:
  → Regression prevention: once a bug is fixed, a test ensures it never comes back.
  → Specification: tests are executable documentation of what the code is supposed to do.
  → Refactoring safety: a test suite lets you change implementation without fear.
  → Fast feedback: "npm test" tells you in 2 seconds if something broke — before the user does.
  → Design pressure: code that is hard to test is hard to understand and hard to change.
    Testing pressure is design pressure.
```

## The testing pyramid

Different types of tests make different tradeoffs between speed, reliability, and coverage:

```text
THE TESTING PYRAMID:

                  ▲
                 /  \
                / E2E \     ← End-to-end: test the full app as a user
               /  (few) \      Slow, brittle, expensive to write
              /──────────\
             / Integration\  ← Integration: test components working together
            / (moderate)   \    Medium speed, tests real interactions
           /────────────────\
          /   Unit Tests      \ ← Unit: test one function/class in isolation
         /    (many)           \   Fast, reliable, cheap to write and run
        /──────────────────────\

UNIT TESTS:
  → Test one function, one class, one module in isolation
  → Dependencies are replaced with fakes/mocks
  → Run in milliseconds — entire suite in seconds
  → High volume: test every case, every edge, every error path

INTEGRATION TESTS:
  → Test multiple components working together (e.g., service + real database)
  → Dependencies are real or use a test double for external services only
  → Run in seconds to minutes
  → Medium volume: test the main paths, not every edge case

END-TO-END TESTS:
  → Test the full system from user action to database change
  → Everything is real — browser, server, database
  → Slow, fragile (UI changes break them), expensive
  → Low volume: test the critical user journeys only
```

```check
A function has 20 tests and all pass. What do you know?
- [ ] It has no bugs :: Tests check the cases they contain, nothing more.
- [x] It behaves correctly for those 20 cases :: Every other input is unchecked. Good tests choose cases where bugs are likely: edges, boundaries, errors.
- [ ] It's ready for production :: Passing tests are evidence, not proof.
```

```check
Why should most tests be unit tests, at the bottom of the pyramid?
- [x] They're fast and point straight at the broken function, so you can run thousands on every change :: End-to-end tests are slow and fail far from the cause; you want a few, not thousands.
- [ ] Unit tests find every kind of bug :: They miss wiring and integration problems; that's what the upper layers are for.
- [ ] End-to-end tests are not real tests :: They are; they're just expensive.
```

## Testing as design pressure

The hardest-to-test code is usually the worst-designed code. This is not a coincidence.

```javascript
// HARD TO TEST: tightly coupled to the database and email service
async function registerUser(email, password) {
  const user = await db.users.insert({ email, password: hash(password) })
  await emailService.sendWelcomeEmail(user.email)
  return user
}
// To test this: need a real database AND a real email service
// OR: complex mocking setup for each test

// EASY TO TEST: dependencies are injected
async function registerUser(email, password, { userRepository, emailService }) {
  const user = await userRepository.insert({ email, password: hash(password) })
  await emailService.sendWelcomeEmail(user.email)
  return user
}
// To test: create tiny fakes for userRepository and emailService
// const fakeRepo = { insert: async (data) => ({ id: 1, ...data }) }
// const fakeEmail = { sendWelcomeEmail: async () => {} }
// const user = await registerUser('alice@example.com', 'password', { userRepository: fakeRepo, emailService: fakeEmail })
```

**What this shows:**

```text
THE DESIGN PRESSURE CYCLE:
  Hard to test → must inject dependencies → naturally low coupling
  Hard to test → must separate concerns → naturally single responsibility
  Hard to test → must use pure functions where possible → naturally testable

  Following testing pressure naturally produces SOLID designs.
  Tests are not just verification — they are a design tool.
```

**CS lens:** A test is a **specification expressed as code**. It states: "given these inputs, the function should produce this output." This is the same as a mathematical function definition: f(x) = y. For pure functions, this specification is complete — every input maps to exactly one output, and the test captures the mapping. For functions with side effects, the specification must also capture the effects: "after calling this function, the database should contain this record." Tests are formal specifications that happen to be executable.

**SE lens:** The most practical argument for testing is not "catch bugs before production" — it is **refactoring safety**. Without tests, changing the implementation of a function requires manually verifying that all callers still work. With tests, you change the implementation and run the suite: if it passes, the observable behaviour (as measured by the tests) has not changed. This safety is what makes codebases improvable over time rather than accumulating technical debt that becomes too risky to touch.

**Common mistakes:**
- Writing tests after the code is "working" — testing is most valuable during development, not after. Writing the test first (or alongside) forces you to think about the interface before the implementation.
- Testing implementation instead of behaviour — `assert(db.users.insert.calledOnce)` tests that a specific function was called, not that the user was saved. If the implementation changes (using a different ORM), the test breaks even though the behaviour is the same. Test observable behaviour, not internal mechanics.
- Not testing failure paths — most test suites have good coverage of the happy path and almost no coverage of error cases. But production failures almost always happen in error paths. Test every `throw`, every `null` check, every `else` branch.

**Debug tip:** When you fix a bug, write a test that reproduces the bug first, watch it fail, then fix the code and watch it pass. This is called regression testing. The test now ensures that the bug never silently comes back in the future. It also documents exactly what went wrong, which is useful months later when someone asks "why is this test here?"

## Challenge: test_reasoning

The bug report says "orders are taxed wrongly in some states". Before anyone fixes it, write the tests that would have caught it.

`taxFor(total, state)` should:

- charge 7.25% in `'CA'` and 8% in `'NY'`, and nothing in any other state;
- round the tax to the nearest cent (`Math.round(x * 100) / 100`);
- throw a `RangeError` for a negative total.

Write `suite(taxFor, check)`: call `taxFor` with inputs you choose and report each expectation with `check(condition, 'what it checks')`. Use at least five checks.

**▶ Run Tests** runs your suite twice over: against the correct function, where every check must pass, and against broken versions of it you can't see, where at least one check must fail. A suite that lets a broken version through has a gap.

```hint
One check per rule: a CA total, an NY total, a state with no tax.
---
Rounding bugs only show on inputs whose tax isn't a whole number of cents. Pick a total where rounding **up** and rounding **down** give different answers (try 10.99 in CA: 0.796775).
---
For the error: `let threw = false; try { taxFor(-1, 'CA') } catch (e) { threw = e instanceof RangeError }`, then `check(threw, ...)`.
```

```challenge javascript
function taxFor(total, state) {
  if (total < 0) throw new RangeError('negative total')
  const rates = { CA: 0.0725, NY: 0.08 }
  const rate = rates[state] ?? 0
  return Math.round(total * rate * 100) / 100
}

function suite(taxFor, check) {
  check(taxFor(100, 'CA') === 7.25, 'CA is 7.25%')
}
```

```test
const makeTax = (bug) => (total, state) => { if (total < 0 && bug !== 'allowsNegative') throw new RangeError('negative total'); const rates = { CA: 0.0725, NY: bug === 'nyUsesCaRate' ? 0.0725 : 0.08 }; const rate = rates[state] ?? (bug === 'unknownStateTaxed' ? 0.05 : 0); const raw = total * rate * 100; return bug === 'notRounded' ? Number((total * rate).toFixed(6)) : (bug === 'roundsDown' ? Math.floor(raw + 1e-9) : Math.round(raw)) / 100 }
const run = (fn) => { const fails = []; let checks = 0; try { suite(fn, (ok, name) => { checks++; if (!ok) fails.push(name) }) } catch (e) { fails.push('suite threw: ' + e.message) } return { checks, fails } }
const good = run(makeTax(null))
assert good.fails.length === 0 && good.checks >= 5
assert run(makeTax('nyUsesCaRate')).fails.length > 0 && run(makeTax('unknownStateTaxed')).fails.length > 0
assert run(makeTax('notRounded')).fails.length > 0
assert run(makeTax('roundsDown')).fails.length > 0
assert run(makeTax('allowsNegative')).fails.length > 0
```

```solution
function taxFor(total, state) {
  if (total < 0) throw new RangeError('negative total')
  const rates = { CA: 0.0725, NY: 0.08 }
  const rate = rates[state] ?? 0
  return Math.round(total * rate * 100) / 100
}

function suite(taxFor, check) {
  check(taxFor(100, 'CA') === 7.25, 'CA is 7.25%')
  check(taxFor(100, 'NY') === 8, 'NY is 8%')
  check(taxFor(100, 'TX') === 0, 'other states pay nothing')
  check(taxFor(10.99, 'CA') === 0.8, 'rounds to the nearest cent, up as well as down')
  check(taxFor(0, 'NY') === 0, 'a zero total has zero tax')
  let threw = false
  try {
    taxFor(-1, 'CA')
  } catch (e) {
    threw = e instanceof RangeError
  }
  check(threw, 'a negative total throws RangeError')
}
```

## Challenge: design_for_tests

`greeting()` is hard to test: it reads the real clock, so its answer depends on when the test runs. Testing pressure says: pass in what varies.

Rewrite it as `greeting(hour)`, where `hour` is 0–23: `'Good morning'` from 5 to 11, `'Good afternoon'` from 12 to 17, `'Good evening'` otherwise. Then write `greetingNow(clock = () => new Date())` that calls `greeting` with the hour of `clock()`, so a test can pass a fake clock.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Move `new Date().getHours()` out of `greeting`: the hour becomes its parameter.
---
Check the boundaries: 5 and 11 are morning, 12 and 17 afternoon, 18 and 4 evening.
---
`greetingNow(clock = () => new Date())` is `greeting(clock().getHours())`.
```

```challenge javascript
function greeting() {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 18) return 'Good afternoon'
  return 'Good evening'
}
```

```test
assert greeting(5) === 'Good morning' && greeting(11) === 'Good morning'
assert greeting(12) === 'Good afternoon' && greeting(17) === 'Good afternoon'
assert greeting(18) === 'Good evening' && greeting(4) === 'Good evening' && greeting(0) === 'Good evening'
assert greetingNow(() => new Date(2024, 0, 1, 9, 30)) === 'Good morning' && greetingNow(() => new Date(2024, 0, 1, 21)) === 'Good evening'
```

```solution
function greeting(hour) {
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function greetingNow(clock = () => new Date()) {
  return greeting(clock().getHours())
}
```
