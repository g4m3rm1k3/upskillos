---
series: functional-programming
level: 0
title: What Functional Programming Is
lang: javascript
---

# What Functional Programming Is

Functional programming is a style of building programs by composing pure functions — functions that always return the same output for the same input and have no side effects. It is not a language feature or a framework. It is a set of constraints that, when applied, produce code that is easier to test, reason about, and compose into larger programs.

You have already written some functional code without naming it: `array.map()`, `array.filter()`, `array.reduce()`. These are higher-order functions — functions that take other functions as arguments. They are functional programming's most visible face in JavaScript. But functional programming is a complete approach to structuring logic, not just a set of array methods.

By the end of this lesson you will understand what makes a function "pure," why purity matters for testability and predictability, what the functional constraints are (immutability, no side effects, function composition), and how they differ from the imperative style you are already familiar with.

## Imperative vs functional: two models of computation

The imperative model says: "do this, then do that, then do this other thing." The program is a sequence of commands that modify state. The functional model says: "compute this from that." The program is a chain of transformations.

```javascript
// IMPERATIVE: a sequence of state mutations
function doubleEvens(numbers) {
  const result = []
  for (let i = 0; i < numbers.length; i++) {
    if (numbers[i] % 2 === 0) {
      result.push(numbers[i] * 2)
    }
  }
  return result
}
```

```javascript
// FUNCTIONAL: a chain of named transformations
function doubleEvens(numbers) {
  return numbers
    .filter(n => n % 2 === 0)   // keep only even numbers
    .map(n => n * 2)            // double each
}
```

**What this shows:**

```text
doubleEvens([1, 2, 3, 4, 5, 6]):

Imperative trace:
  i=0: 1 is odd → skip
  i=1: 2 is even → push 4
  i=2: 3 is odd → skip
  i=3: 4 is even → push 8
  i=4: 5 is odd → skip
  i=5: 6 is even → push 12
  result: [4, 8, 12]

Functional trace:
  .filter([1,2,3,4,5,6]) → [2, 4, 6]   (keep even)
  .map([2, 4, 6])         → [4, 8, 12]  (double each)
  result: [4, 8, 12]

Same output. The functional version names the steps: "filter, then map."
The imperative version describes the mechanism: "loop, check, push."
```

**CS lens:** Imperative programming derives from the **von Neumann model** of computation: a processor executing instructions that modify memory state. Functional programming derives from **lambda calculus**, a mathematical model of computation defined by Alonzo Church in the 1930s. In lambda calculus, computation is the reduction of function applications — there is no state, only expressions and their values. Every functional language (Haskell, Erlang, Clojure) is, at its core, lambda calculus with practical additions. JavaScript's functional capabilities are lambda calculus features: first-class functions, closures, higher-order functions.

## Pure functions: the foundation

A pure function has exactly two properties:

```text
PROPERTY 1 — SAME INPUT, SAME OUTPUT (deterministic):
  For any set of inputs, a pure function always returns the same output.
  It does not matter when it is called, how many times, or in what order.

  PURE: function add(a, b) { return a + b }
    add(2, 3) always returns 5.

  NOT PURE: function addWithTime(a) { return a + Date.now() }
    The output changes with every call — depends on the current time.

PROPERTY 2 — NO SIDE EFFECTS:
  A pure function does not modify anything outside its own scope.
  It does not: write to a file, modify a global variable, update a database,
               mutate a parameter, log to the console, or send a network request.

  PURE: function doubleAll(arr) { return arr.map(n => n * 2) }
    Returns a new array. arr is unchanged.

  NOT PURE: function doubleAllInPlace(arr) { for (let i=0; i<arr.length; i++) arr[i]*=2 }
    Mutates arr. The mutation is a side effect — it changes something outside the function.
```

```javascript
// Testing pure vs impure functions:

// Pure function — completely predictable
function taxedPrice(price, taxRate) {
  return Math.round(price * (1 + taxRate) * 100) / 100
}
// Test: taxedPrice(100, 0.1) is always 110. No setup needed. Never fails for timing reasons.

// Impure function — hard to test
let taxRate = 0.1
function taxedPriceGlobal(price) {
  return Math.round(price * (1 + taxRate) * 100) / 100
}
// Test: must set taxRate before every test. Test order matters. Tests interfere with each other.
```

**SE lens:** Purity is the property that makes unit testing trivial. A pure function test is: arrange inputs → call function → assert output. No mocking, no state setup, no database, no environment. The test is deterministic: it passes or fails for the same reason every time. This is the "trivially testable code" ideal from the testing lesson — and the reason functional programming produces highly testable codebases. Pure functions are the mechanism; testability is the consequence.

```check
Which of these makes a function impure?
- [x] Reading `Date.now()` inside it :: The same arguments give a different result each time it's called.
- [ ] Calling another pure function :: Pure calling pure stays pure.
- [ ] Having more than one `return` :: Control flow doesn't affect purity.
```

```check
`function addTax(price) { return price * TAX_RATE }`, where `TAX_RATE` is a `let` at the top of the module. Is it pure?
- [ ] Yes: it only reads, never writes :: Reading changeable outside state is enough to break purity.
- [x] No: if `TAX_RATE` changes, the same `price` gives a different answer :: Pass the rate in as an argument and it becomes pure.
- [ ] Yes, if `TAX_RATE` is spelled in capitals :: A naming convention doesn't stop reassignment.
```

## Immutability: never modify, always copy

Immutability is the functional constraint that data, once created, is never changed. Instead of modifying data, pure functions create new data with the desired changes.

```javascript
// MUTABLE approach: modifying data in place
const user = { name: 'Alice', score: 100 }

function addPoints(user, points) {
  user.score += points   // MUTATES user — the original object is changed
  return user
}

addPoints(user, 50)
console.log(user.score)  // 150 — original was mutated

// IMMUTABLE approach: creating new data
function addPointsImmutable(user, points) {
  return { ...user, score: user.score + points }   // spread creates a copy, override score
}

const updated = addPointsImmutable(user, 50)
console.log(user.score)    // 100 — original unchanged
console.log(updated.score) // 150 — new object with the update
```

**What this shows:**

```text
Why immutability matters:
  PREDICTABLE: if addPoints() does not mutate user, every function receives
               the same user it was given. No function has to worry that another
               function changed user before it was called.

  SAFE TO SHARE: immutable data can be shared across functions, closures, and
                 threads without synchronisation — it cannot change out from under you.

  UNDO/HISTORY: keeping the old values means you can go back. React's state management
                and Redux work this way: every state is immutable; updates create new states.
                The old state is the "undo" step.

Spread operator for immutable updates:
  const original = { a: 1, b: 2, c: 3 }
  const updated  = { ...original, b: 99 }   // { a: 1, b: 99, c: 3 }
  original is unchanged. updated is a new object.

  const arr = [1, 2, 3]
  const withFour = [...arr, 4]              // [1, 2, 3, 4] — original unchanged
```

**Common mistakes:**
- Thinking `const` makes data immutable — `const` prevents reassigning the variable, not mutating the object. `const arr = [1, 2, 3]; arr.push(4)` works fine. Immutability in JavaScript is a discipline, not an enforcement (unless using Object.freeze() or TypeScript readonly).
- Creating unnecessary copies — immutability does not mean copying everything. Only copy the thing you are changing. `{ ...user, score: newScore }` copies only the changed field; the unchanged fields still reference the same values.
- Confusing immutability with inefficiency — copying a small object is microseconds. The cost of mutability bugs (shared mutable state, unexpected changes, hard-to-reproduce bugs) is hours or days.

**Debug tip:** When a variable's value changes unexpectedly, search for all places where the variable (or the object it references) is passed to a function. Add `console.log('before:', JSON.stringify(obj))` before each call and `console.log('after:', JSON.stringify(obj))` after. The function that changes the value between before and after is the culprit.

## Challenge: pure_or_not

Three impure functions, three ways to be impure. Make each one pure, changing its signature where needed:

- `addToCart(cart, item)` pushes into `cart.items`. Return a new cart instead; the given cart must not change.
- `priceWithTax(price)` reads the module's `taxRate`. Take the rate as a second argument: `priceWithTax(price, rate)`, rounded to cents.
- `stampOrder(order)` adds `createdAt: Date.now()`. Take the time as an argument: `stampOrder(order, now)`, returning a new object.

The tests call each function twice with the same arguments and expect the same result, and change `taxRate` to check nothing depends on it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
For each one, ask: what does it read that isn't an argument, and what does it change that isn't its return value?
---
`return { ...cart, items: [...cart.items, item] }`.
---
`Math.round(price * (1 + rate) * 100) / 100`, and `return { ...order, createdAt: now }`.
```

```challenge javascript
let taxRate = 0.2

function addToCart(cart, item) {
  cart.items.push(item)
  return cart
}

function priceWithTax(price) {
  return Math.round(price * (1 + taxRate) * 100) / 100
}

function stampOrder(order) {
  order.createdAt = Date.now()
  return order
}
```

```test
const cart = { owner: 'ada', items: ['hat'] }; const bigger = addToCart(cart, 'scarf')
assert bigger.items.join() === 'hat,scarf' && cart.items.join() === 'hat' && bigger.owner === 'ada'
assert priceWithTax(10, 0.2) === 12 && priceWithTax(19.99, 0.08) === 21.59
taxRate = 0.5
assert priceWithTax(10, 0.2) === 12 && priceWithTax(10, 0) === 10
const order = { id: 7 }; const stamped = stampOrder(order, 1700000000000)
assert stamped.createdAt === 1700000000000 && order.createdAt === undefined && stampOrder(order, 5).createdAt === 5 && stamped.id === 7
```

```solution
let taxRate = 0.2

function addToCart(cart, item) {
  return { ...cart, items: [...cart.items, item] }
}

function priceWithTax(price, rate) {
  return Math.round(price * (1 + rate) * 100) / 100
}

function stampOrder(order, now) {
  return { ...order, createdAt: now }
}
```

## Challenge: update_nested

Spreading one level is easy; real state is nested. Write `setIn(obj, path, value)`, which returns a copy of `obj` with the value at `path` (an array of keys) replaced, without changing `obj`.

Only the objects **along the path** are copied; every other branch is shared with the original (the same object, not a copy). That sharing is what makes immutable updates cheap, and what lets React tell what changed with `===`. Missing objects along the path are created.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Recursion: `setIn(obj, [key, ...rest], value)` is `{ ...obj, [key]: setIn(obj[key], rest, value) }`.
---
Base case: an empty path means "replace this whole value": return `value`.
---
If `obj[key]` is missing, recurse into `{}` instead (use `obj?.[key] ?? {}` when there's more path to go).
```

```challenge javascript
function setIn(obj, path, value) {
  return obj
}
```

```test
const state = { user: { name: 'Ada', address: { city: 'London' } }, cart: { items: [1] } }; const next = setIn(state, ['user', 'address', 'city'], 'Paris')
assert next.user.address.city === 'Paris' && state.user.address.city === 'London'
assert next !== state && next.user !== state.user && next.cart === state.cart
assert setIn(state, ['user', 'name'], 'Bo').user.address === state.user.address
assert setIn({}, ['a', 'b', 'c'], 1).a.b.c === 1 && setIn({ x: 1 }, [], 5) === 5
```

```solution
function setIn(obj, path, value) {
  if (path.length === 0) return value
  const [key, ...rest] = path
  return { ...obj, [key]: setIn(obj?.[key] ?? {}, rest, value) }
}
```
