---
series: debugging-fundamentals
level: 1
title: Reading Error Messages
lang: javascript
---

# Reading Error Messages

Error messages are not obstacles. They are the most precise information available about what went wrong. A developer who skims error messages and guesses at the cause will spend hours debugging what a developer who reads them carefully will fix in minutes. The skill of reading error messages correctly — extracting the error type, the location, the stack trace, and the chain of causes — is the most cost-effective debugging skill to develop.

Most errors in JavaScript belong to one of five error types, each with a specific meaning. Each is thrown in specific circumstances. Recognising the type immediately narrows the search space: a `TypeError` in a particular context means something specific happened, and knowing what it means tells you where to look.

By the end of this lesson you will be able to identify all five JavaScript error types, read a stack trace to find the origin of an error, use the `cause` property to trace error chains, and distinguish between errors that are your fault and errors that are the environment's fault.

## The five JavaScript error types

```text
ReferenceError — you used a name that does not exist in this scope.
  Signals: a typo in a variable name, using a variable before it is declared,
           accessing a variable outside its scope.
  Example: ReferenceError: userId is not defined
  → You typed `userId` but the variable is named `user_id`, or it was never declared.

TypeError — you used a value in a way that does not match its type.
  Signals: calling something that is not a function, accessing a property of null/undefined,
           using an operator on the wrong type.
  Example: TypeError: Cannot read properties of undefined (reading 'email')
  → `user` is undefined. You called `user.email` before confirming `user` exists.
  Example: TypeError: user.getProfile is not a function
  → `user.getProfile` is undefined (method does not exist), not a function.

SyntaxError — the code cannot be parsed — it is not valid JavaScript.
  Signals: missing bracket, unclosed string, invalid keyword usage.
  Example: SyntaxError: Unexpected token '}'
  → There is an extra or misplaced } somewhere.
  Note: SyntaxErrors are caught at parse time — the program never runs.

RangeError — a value is outside an acceptable range.
  Signals: Array.from(-1), recursion exceeding the stack, invalid string length.
  Example: RangeError: Maximum call stack size exceeded
  → Unbounded recursion — a function is calling itself without reaching a base case.
  Example: RangeError: Invalid array length
  → new Array(-1) — array length must be a non-negative integer.

URIError / EvalError — rare. URIError from malformed decodeURIComponent inputs.
  Not commonly encountered in practice.
```

## Reading a stack trace

The stack trace is the chain of function calls that were active when the error was thrown. Reading it correctly tells you exactly where to look.

```javascript
// This code produces an error:
function formatEmail(user) {
  return user.email.toLowerCase()   // throws if user.email is undefined
}

function buildWelcomeMessage(userId, db) {
  const user = db.find(u => u.id === userId)   // may return undefined if not found
  const email = formatEmail(user)               // passes undefined to formatEmail
  return `Welcome, ${email}!`
}

buildWelcomeMessage('unknown-id', [{ id: '1', email: 'alice@example.com' }])
```

**What this shows:**

```text
Error output:
  TypeError: Cannot read properties of undefined (reading 'email')
      at formatEmail (app.js:2:15)
      at buildWelcomeMessage (app.js:7:17)
      at <anonymous> (app.js:10:1)

HOW TO READ A STACK TRACE (bottom-up is chronological; top is where it threw):

  BOTTOM:  <anonymous> (app.js:10:1)
           → This is where execution started. buildWelcomeMessage was called on line 10.

  MIDDLE:  buildWelcomeMessage (app.js:7:17)
           → buildWelcomeMessage called formatEmail. Line 7, column 17.

  TOP:     formatEmail (app.js:2:15)
           → The error THREW HERE. Line 2 of formatEmail, column 15.
           → That is: user.email.toLowerCase()

  READING THE ERROR TYPE: TypeError — we used undefined as an object.
  READING THE ERROR MESSAGE: "reading 'email'" — we accessed .email on undefined.
  CONCLUSION: user is undefined when formatEmail is called.
  CAUSE: db.find() returned undefined (no user with that id).
  FIX: check the result of db.find() before calling formatEmail.
```

```text
The three things to extract from any error:

  1. ERROR TYPE:    TypeErrors are type mismatches. ReferenceErrors are name problems.
                    This narrows the search immediately.

  2. ERROR MESSAGE: "reading 'email'" tells you which property. "is not a function" tells
                    you which method. "is not defined" tells you which variable.

  3. STACK TRACE LINE: The TOP frame is where it threw. That is where the symptom is.
                       Work DOWNWARD to find the cause (what called what with wrong values).
```

**CS lens:** A stack trace is a literal representation of the call stack at the moment the error was thrown. Each line in the trace corresponds to one stack frame. The top frame is the function that was executing when `throw` was called. The frames below it are the functions that called each other, in order. The bottom frame is the entry point. Reading a stack trace is reading the call stack — which is exactly the data structure from the CS Foundations series.

```check
`TypeError: Cannot read properties of undefined (reading 'name')`. What was undefined?
- [ ] `name` :: `name` is the property being read; the thing before the dot was undefined.
- [x] The value the code tried to read `.name` from :: In `x.name`, `x` was undefined. Find what `x` is and why.
- [ ] The function called `name` :: Nothing was called; a property was read.
```

```check
A stack trace lists `at getTopProduct (store.js:3:20)` first and `at main (store.js:20:3)` last. Where should you look first?
- [x] `store.js` line 3, column 20, inside `getTopProduct`: the top frame is where the error was thrown :: Then walk down the frames to see how the bad value got there.
- [ ] `main`, because everything starts there :: The bottom frame is the start of the chain, usually far from the problem.
- [ ] Neither: stack traces are mostly noise :: The top frames of your own code are the fastest route to the cause.
```

## Error chains: the `cause` property

When one error causes another — a network error causes a database error which causes an API error — the chain of causes can be preserved using the `cause` property.

```javascript
// Without cause: the original error is lost
async function fetchUser(id) {
  try {
    const response = await fetch(`/api/users/${id}`)
    return await response.json()
  } catch (networkError) {
    throw new Error(`Failed to fetch user ${id}`)   // networkError is DISCARDED
    // Whoever catches this sees only "Failed to fetch user X" — no information about WHY
  }
}

// With cause: the full chain is preserved
async function fetchUser(id) {
  try {
    const response = await fetch(`/api/users/${id}`)
    return await response.json()
  } catch (networkError) {
    throw new Error(`Failed to fetch user ${id}`, { cause: networkError })
    // Whoever catches this can access: err.cause.message for the original network error
  }
}
```

**What this shows:**

```text
Accessing the chain:
  try {
    await fetchUser('abc')
  } catch (err) {
    console.error('Top-level error:', err.message)
    // → "Failed to fetch user abc"
    console.error('Caused by:', err.cause?.message)
    // → "fetch failed: ECONNREFUSED 127.0.0.1:3000" (the original network error)
  }

Without cause: "Failed to fetch user abc" — you do not know if the server is down,
  the URL is wrong, or the network is unavailable.
With cause: "fetch failed: ECONNREFUSED 127.0.0.1:3000" — the server port is closed.
```

**SE lens:** The `cause` property (added in ES2022) enables building error chains that preserve the full context of what went wrong, at every layer of abstraction. A database error at the data layer should be wrapped into a service-level error ("User lookup failed") which is wrapped into an HTTP error ("500 Internal Server Error") — with each layer preserving the original via `cause`. Logging `err.cause` at the boundary (the HTTP handler) gives the full chain in one log entry. Without it, you get "500 Internal Server Error" with no trace to the database connection problem that caused it.

**Common mistakes:**
- Looking only at the error message and ignoring the type — "null" in a TypeError means you accessed a property of `null`; in a RangeError it means the range was violated. The type changes the meaning of the message.
- Reading the stack trace top-to-bottom (chronological order) instead of recognising that the error is at the TOP — the top frame is where the throw happened, not where the cause is. Follow the chain downward to find where the wrong value came from.
- Catching and rethrowing without `cause` — every error boundary that wraps and rethrows without `cause` is discarding diagnostic information. Future-you (debugging at 2am) will regret it.

**Debug tip:** When a TypeError says "Cannot read properties of undefined (reading 'X')", the fix is never to guard against undefined with `user?.email` — the fix is to find out why `user` is undefined and fix that. The optional chaining just moves the symptom (returns undefined instead of throwing) without fixing the cause (the lookup that should have found a user but didn't).

## Challenge: read_the_error

`getTopProduct([])` throws `TypeError: Cannot read properties of undefined (reading 'name')` at line 3. The top frame tells you where; the reason is that `sorted[0]` is `undefined` when the inventory is empty. There's a second bug too: `.sort()` sorts the caller's array in place, so the report reorders the inventory screen.

Fix both: return `null` for an empty inventory, and leave the caller's array in its original order. Return the top seller's name in capitals.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Guard before indexing: `if (inventory.length === 0) return null`.
---
`.sort()` changes the array it is called on. Sort a copy: `[...inventory].sort(...)`.
---
Keep the comparator `(a, b) => b.sales - a.sales` (most sales first).
```

```challenge javascript
function getTopProduct(inventory) {
  const sorted = inventory.sort((a, b) => b.sales - a.sales)
  return sorted[0].name.toUpperCase()
}
```

```test
assert getTopProduct([{ name: 'hat', sales: 3 }, { name: 'scarf', sales: 9 }, { name: 'sock', sales: 5 }]) === 'SCARF'
assert getTopProduct([]) === null
const shelf = [{ name: 'a', sales: 1 }, { name: 'b', sales: 7 }]; getTopProduct(shelf)
assert shelf[0].name === 'a' && shelf[1].name === 'b'
assert getTopProduct([{ name: 'solo', sales: 0 }]) === 'SOLO'
```

```solution
function getTopProduct(inventory) {
  if (inventory.length === 0) return null
  const sorted = [...inventory].sort((a, b) => b.sales - a.sales)
  return sorted[0].name.toUpperCase()
}
```

## Challenge: wrap_with_cause

A low-level error like `SyntaxError: Unexpected token } in JSON` says what failed but not what you were doing. Wrap it, keeping the original as the `cause`.

Write `loadConfig(text)`:

- parse `text` as JSON; if that fails, throw `new Error('config is not valid JSON', { cause })` with the original `SyntaxError` as `cause`;
- the config must have a `port` that is an integer from 1 to 65535; otherwise throw a `RangeError` whose message contains `port`;
- return the parsed config.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`try { config = JSON.parse(text) } catch (cause) { throw new Error('config is not valid JSON', { cause }) }`.
---
Keep the validation outside that `try`, so its `RangeError` isn't wrapped as a JSON problem.
---
`Number.isInteger(config.port) && config.port >= 1 && config.port <= 65535`.
```

```challenge javascript
function loadConfig(text) {
  return JSON.parse(text)
}
```

```test
assert loadConfig('{"port": 8080, "host": "x"}').host === 'x'
let bad = null; try { loadConfig('{"port": 80,}') } catch (e) { bad = e }
assert bad?.message === 'config is not valid JSON' && bad.cause instanceof SyntaxError
let range = null; try { loadConfig('{"port": 70000}') } catch (e) { range = e }
assert range instanceof RangeError && /port/.test(range.message)
let missing = null; try { loadConfig('{"host": "x"}') } catch (e) { missing = e }
assert missing instanceof RangeError && loadConfig('{"port": 1}').port === 1
```

```solution
function loadConfig(text) {
  let config
  try {
    config = JSON.parse(text)
  } catch (cause) {
    throw new Error('config is not valid JSON', { cause })
  }
  const { port } = config
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new RangeError(`port must be an integer from 1 to 65535, got ${port}`)
  }
  return config
}
```
