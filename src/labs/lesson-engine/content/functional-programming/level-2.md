---
series: functional-programming
level: 2
title: Function Composition
lang: javascript
---

# Function Composition

If pure functions are the atoms of functional programming, composition is the chemistry — combining simple functions into complex ones by chaining the output of one into the input of the next. Composition is not a trick or an optimisation. It is the primary mechanism by which functional programs are built from small, reusable pieces.

You have already used composition via method chaining (`.filter().map().reduce()`). Explicit function composition is the generalisation of that idea: a way to combine any two functions into one new function, without arrays, without chaining, and with the composed function as a first-class value you can reuse.

By the end of this lesson you will understand what function composition is mathematically, how to implement it in JavaScript, why it promotes reuse, and how to use point-free style to write clean pipelines.

## What composition is

Mathematically, composing two functions `f` and `g` means: apply `g` first, then apply `f` to the result. Written as `f ∘ g`: `(f ∘ g)(x) = f(g(x))`.

```javascript
// Two simple, reusable functions:
const trim       = s => s.trim()
const upperCase  = s => s.toUpperCase()
const exclaim    = s => s + '!'

// Composing manually (nested calls):
const result = exclaim(upperCase(trim('  hello  ')))
// → 'HELLO!'

// Read the manual composition RIGHT TO LEFT: trim runs first, then upperCase, then exclaim.
// Nested calls obscure this order — the first applied function (trim) is innermost.
```

```javascript
// A compose function: applies functions right-to-left (mathematical convention)
function compose(...fns) {
  return (x) => fns.reduceRight((acc, fn) => fn(acc), x)
}

// compose(exclaim, upperCase, trim) creates a NEW function:
const shout = compose(exclaim, upperCase, trim)

shout('  hello  ')  // → 'HELLO!'
shout('  world  ')  // → 'WORLD!'
```

**What this shows:**

```text
compose(exclaim, upperCase, trim)(' hello ') trace:

  reduceRight starts from the rightmost function (trim):
    acc = ' hello '
    fn = trim    → acc = 'hello'
    fn = upperCase → acc = 'HELLO'
    fn = exclaim   → acc = 'HELLO!'
  Returns 'HELLO!'

shout is now a reusable function. Call it with any string.
It is equivalent to: s => exclaim(upperCase(trim(s)))
But it is named, composable, and not hard-coded to these specific inputs.
```

## Pipe: left-to-right composition

`compose` applies functions right-to-left (innermost first). `pipe` applies them left-to-right (top-down order, like reading a pipeline):

```javascript
// A pipe function: applies functions left-to-right (data-flow convention)
function pipe(...fns) {
  return (x) => fns.reduce((acc, fn) => fn(acc), x)
}

// Read pipe left-to-right: trim runs first, then upperCase, then exclaim
const shout = pipe(trim, upperCase, exclaim)

shout('  hello  ')  // → 'HELLO!'
```

**What this shows:**

```text
Why pipe is often preferred over compose:
  pipe(trim, upperCase, exclaim) reads in execution order — left to right.
  compose(exclaim, upperCase, trim) reads backwards — innermost function last.

  For data pipelines that people will READ, pipe matches the reading direction.
  pipe is the choice for most JavaScript code.

Both produce identical results. They differ only in argument order.
```

**CS lens:** Function composition is the direct translation of mathematical function composition into code. In mathematics, `(f ∘ g)(x) = f(g(x))` is a standard operation. Category theory — a branch of mathematics that studies structure and composition — shows that any system where composition is associative and has an identity element forms a **category**. Functions under composition form a category. This is the mathematical foundation that makes functional programming provably correct in ways that imperative programming cannot be: composition laws guarantee that a composed function behaves exactly as its parts specify.

```check
`compose(f, g)(x)` and `pipe(f, g)(x)`: which runs `f` first?
- [ ] `compose` :: compose reads like maths, `f(g(x))`: `g` runs first.
- [x] `pipe` :: pipe runs left to right, `g(f(x))`, in reading order.
- [ ] Both run `f` first :: They are mirror images.
```

```check
Why do the steps of a pipeline each take exactly one argument?
- [x] Each step receives the previous step's single return value :: A function returns one value, so the next step gets one input; extra settings are baked in beforehand (currying, closures).
- [ ] JavaScript functions can only take one argument :: They can take many; pipelines need one.
- [ ] It makes them faster :: The reason is fitting the steps together.
```

## Point-free style: functions without their arguments

**Point-free** (also called **tacit**) style defines functions by composing other functions, without mentioning the data they operate on. The "point" is the argument.

```javascript
// Pointed: the transform is written around its argument n
const doubleAllPointed = numbers => numbers.map(n => n * 2)

// Point-free transform: pass the named function itself, not a wrapper around it
const double    = n => n * 2
const doubleAll = numbers => numbers.map(double)   // map is the HOF; double is the transform

// The steps of a pipeline, each still mentioning `numbers`:
const isEven = n => n % 2 === 0
const doubleEvens = pipe(
  numbers => numbers.filter(isEven),
  numbers => numbers.map(double)
)

// Fully point-free needs curried filter and map (next level defines them):
// const doubleEvens = pipe(filter(isEven), map(double))
```

**What this shows:**

```text
Point-free style reads like a description of the transformation, not its mechanics:
  "filter by even, then double" — that is what doubleEvens means.

Naming the steps makes the code document itself:
  const totalRevenue = pipe(
    filter(isCompleted),
    map(getAmount),
    reduce(sum, 0)
  )
  Read: "filter completed orders, get each amount, sum them."
  No variable names. No loop variables. No intermediate state. Just the transformation.
```

**SE lens:** Point-free style is most valuable when the composition is the whole function — when the function's body is entirely describable as a pipeline of named operations. The risk is over-application: point-free code can become unreadable when the pipeline is long or the composed functions have non-obvious interactions. The rule: use point-free when it makes the intent clearer; use explicit arguments when they add clarity. Point-free is a tool, not an ideology.

**Common mistakes:**
- Composing functions with incompatible types — if `f` returns a number but `g` expects a string, `compose(g, f)` will fail at runtime. In JavaScript this is a runtime error, not a compile error. TypeScript's type system catches this statically.
- Writing point-free for everything, including simple cases — `const double = pipe(x => x * 2)` is worse than `const double = x => x * 2`. Use composition where it adds clarity.
- Confusing compose and pipe argument order — `compose(f, g)(x)` applies g first; `pipe(f, g)(x)` applies f first. Mixing them up produces reversed pipelines with no error.

**Debug tip:** When a composed pipeline produces the wrong result, convert it to explicit steps:
```javascript
const debug = pipe(
  x => { const r = trim(x); console.log('after trim:', r); return r },
  x => { const r = upperCase(x); console.log('after upper:', r); return r },
  exclaim
)
```
Each step logs its output. The step where the log shows the wrong value is the bug location.

## Challenge: build_pipeline

Build a text-cleaning pipeline from small named steps, combined with `pipe`.

`cleanInputs(rawStrings)` takes raw user input (extra whitespace, mixed case, blanks, duplicates) and returns the cleaned list: trimmed, lower-cased, empty strings removed, duplicates removed keeping the **first** occurrence, in the original order. Write the four steps as separate functions and make `cleanInputs` a `pipe` of them.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each step takes the whole list and returns a new one: `const trimAll = (list) => list.map((s) => s.trim())`.
---
The other steps: lower-case all, drop empties (`filter((s) => s !== '')`), drop duplicates (`[...new Set(list)]` keeps first occurrences, in order).
---
`const cleanInputs = pipe(trimAll, lowerAll, dropEmpty, unique)`: trim before dropping empties, so `'  '` becomes `''` first.
```

```challenge javascript
function pipe(...fns) {
  return (x) => fns.reduce((acc, fn) => fn(acc), x)
}

function cleanInputs(rawStrings) {
  return rawStrings
}
```

```test
assert cleanInputs(['  Hello  ', 'world', 'HELLO', '', '  ', 'World', 'foo']).join('|') === 'hello|world|foo'
assert cleanInputs([]).length === 0 && cleanInputs(['   ']).length === 0
assert cleanInputs(['B', 'a', 'b ', ' A']).join('|') === 'b|a'
const raw = [' X ']; cleanInputs(raw)
assert raw[0] === ' X ' && cleanInputs(['Tab\t', 'tab']).join('|') === 'tab'
```

```solution
function pipe(...fns) {
  return (x) => fns.reduce((acc, fn) => fn(acc), x)
}

const trimAll = (list) => list.map((s) => s.trim())
const lowerAll = (list) => list.map((s) => s.toLowerCase())
const dropEmpty = (list) => list.filter((s) => s !== '')
const unique = (list) => [...new Set(list)]

const cleanInputs = pipe(trimAll, lowerAll, dropEmpty, unique)
```

## Challenge: compose_and_tap

Write the combinators themselves:

- `compose(...fns)` applies the functions **right to left**: `compose(f, g)(x)` is `f(g(x))`.
- `pipe(...fns)` applies them **left to right**.
- Both with no functions return the value unchanged.
- `tap(fn)` returns a step that calls `fn(x)` (for logging) and passes `x` through unchanged, whatever `fn` returns, so you can look inside a pipeline without breaking it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`pipe` is a `reduce` over the functions, starting from `x`.
---
`compose` is the same with `reduceRight`.
---
`const tap = (fn) => (x) => { fn(x); return x }`.
```

```challenge javascript
function compose(...fns) {
  return (x) => x
}

function pipe(...fns) {
  return (x) => x
}

function tap(fn) {
  return fn
}
```

```test
const inc = (n) => n + 1; const dbl = (n) => n * 2
assert compose(inc, dbl)(5) === 11 && pipe(inc, dbl)(5) === 12
assert compose()(7) === 7 && pipe()('x') === 'x' && compose(dbl)(4) === 8
const seen = []; const traced = pipe(inc, tap((v) => seen.push(v)), dbl)(1)
assert traced === 4 && seen.join() === '2'
assert pipe(tap(() => 'ignored'), inc)(1) === 2 && compose(String, inc, dbl)(3) === '7'
```

```solution
function compose(...fns) {
  return (x) => fns.reduceRight((acc, fn) => fn(acc), x)
}

function pipe(...fns) {
  return (x) => fns.reduce((acc, fn) => fn(acc), x)
}

function tap(fn) {
  return (x) => {
    fn(x)
    return x
  }
}
```
