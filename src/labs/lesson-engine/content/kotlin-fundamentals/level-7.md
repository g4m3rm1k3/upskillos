---
series: kotlin-fundamentals
level: 7
title: Lambdas & Higher-Order Functions
lang: kotlin
---

# Lambdas & Higher-Order Functions

`java-fundamentals` Level 14 taught lambdas as a way to implement a **functional interface** — an interface with exactly one abstract method — because that's the only place Java allows a function-like value to exist at all. Kotlin has no such restriction: functions are values in their own right, storable in a `val`, passable as an argument, returnable from another function, with no interface required anywhere. This lesson builds that up from first principles.

## A Function Type, as a Real Type

```kotlin
fun main() {
    // (Int, Int) -> Int is a TYPE: "a function taking two Ints, returning an Int"
    val add: (Int, Int) -> Int = { a, b -> a + b }

    println(add(3, 4))
    println(add(10, -2))
}
```

```text
7
8
```

**Walkthrough:** `(Int, Int) -> Int` is a **function type** — read it as "a function that takes an `Int` and an `Int`, and returns an `Int`." `{ a, b -> a + b }` is a **lambda expression**: the part before `->` names the parameters, the part after is the function's body — `add`'s value is the lambda itself, not the result of calling it. `add(3, 4)` then calls it exactly like an ordinary function, because as far as the rest of the program is concerned, it is one — `add` is simply a `val` whose value happens to be executable.

**CS lens:** This is what "**functions are first-class values**" means concretely: a function can be assigned to a variable, passed around, and called later, with the same freedom as an `Int` or a `String`. Java's lambdas achieve something similar, but only by secretly implementing a functional interface behind the scenes (`Function<Integer, Integer>`, say) — the interface is still there, just hidden. Kotlin's function types are a real, first-class part of the type system, with no interface standing in for them.

## Passing a Function as an Argument

```kotlin
fun applyTwice(x: Int, operation: (Int) -> Int): Int {
    return operation(operation(x))
}

fun main() {
    val double: (Int) -> Int = { n -> n * 2 }
    println(applyTwice(3, double))

    val addTen: (Int) -> Int = { n -> n + 10 }
    println(applyTwice(3, addTen))
}
```

```text
12
23
```

**Walkthrough:** `applyTwice(x: Int, operation: (Int) -> Int): Int` takes a function as its second parameter — `operation`'s type is `(Int) -> Int`, meaning `applyTwice` doesn't know or care *what* the operation does, only its shape. `operation(operation(x))` calls whatever function was passed in, twice, feeding the first call's result into the second. `applyTwice(3, double)` runs `double(double(3))` = `double(6)` = `12`; `applyTwice(3, addTen)` runs `addTen(addTen(3))` = `addTen(13)` = `23`. `applyTwice` itself never changes between these two calls — only the function value passed to it does.

**SE lens:** A function that takes another function as a parameter, or returns one, is called a **higher-order function**. This is precisely the mechanism behind `java-architecture`'s Strategy pattern (Level 4 of that series) — `PaymentProcessor.process(strategy, amount)` took an interface implementation to select behavior at the call site. `applyTwice(x, operation)` accomplishes the identical goal — swap in different behavior without editing the function that uses it — with a plain function value instead of a whole interface and a family of implementing classes.

```check
What is the type of `{ s: String -> s.length }`?
- [x] `(String) -> Int`: a function from a `String` to an `Int` :: Function types read like signatures with the name taken off: parameter types in brackets, then `->`, then the result.
- [ ] `String` :: The lambda takes a `String`; it isn't one.
- [ ] `Int` :: It returns an `Int` when called; the lambda itself is a function value.
```

## Trailing Lambda Syntax

```kotlin
fun applyTwice(x: Int, operation: (Int) -> Int): Int {
    return operation(operation(x))
}

fun main() {
    // When a lambda is the LAST argument, it can move outside the parentheses:
    val result = applyTwice(5) { n -> n * n }
    println(result)

    // If a lambda takes exactly one parameter, "it" refers to that parameter implicitly:
    val result2 = applyTwice(5) { it * it }
    println(result2)
}
```

```text
625
625
```

**Walkthrough:** `applyTwice(5) { n -> n * n }` is exactly equivalent to `applyTwice(5, { n -> n * n })` — when a function's *last* parameter is itself a function, Kotlin lets the lambda move outside the parentheses entirely, reading almost like a built-in control-flow keyword with a block attached. `applyTwice(5) { it * it }` goes one step further: for a lambda with exactly one parameter, naming it explicitly (`n ->`) is optional — `it` refers to that single parameter automatically. This trailing-lambda convention is why Kotlin standard-library functions like `let` (Level 3), and every collection operation Level 8 covers next, read the way they do — `{ ... }` directly after a function call, no visible parentheses at all.

## Returning a Function from a Function

```kotlin
fun makeMultiplier(factor: Int): (Int) -> Int {
    return { n -> n * factor }
}

fun main() {
    val triple = makeMultiplier(3)
    val double = makeMultiplier(2)

    println(triple(7))
    println(double(7))
}
```

```text
21
14
```

**Walkthrough:** `makeMultiplier(factor: Int): (Int) -> Int` returns a function type, not a plain value — calling `makeMultiplier(3)` produces a new function that remembers `factor = 3` and multiplies whatever it's later called with by that number. `triple(7)` calls the function `makeMultiplier(3)` returned, computing `7 * 3 = 21`; `double`, built from `makeMultiplier(2)`, computes `7 * 2 = 14` from the same call shape. The returned lambda `{ n -> n * factor }` **captures** `factor` from the outer function's scope — this is a **closure**, the same concept `java-fundamentals` and `javascript-fundamentals` both cover: a function that remembers the variables that were in scope where it was created, even after that outer function has already returned.

```check
`fun makeCounter(): () -> Int { var n = 0; return { ++n } }`. You call `makeCounter()` twice to get counters `a` and `b`, then call `a()`, `a()`, `b()`. What does `b()` return?
- [ ] 3 :: The two counters don't share anything.
- [x] 1: each call of `makeCounter` creates a new `n`, and each returned lambda keeps hold of its own one :: A lambda that captures a local variable is a **closure**: the variable lives on as long as the lambda does.
- [ ] 0 :: `++n` increments before returning.
```

## Recognition

```text
Today: function types, lambdas, higher-order functions, closures

Also recognized in: JavaScript's functions-as-values (the language Kotlin's
approach most closely resembles — no interface wrapper needed there
either), Python's functions and lambda keyword, Swift's closures (near-
identical trailing-closure syntax to Kotlin's trailing lambda), and Java's
own java.util.function.Function<T,R> interface — the thing Kotlin's
function types replace, from Level 14 of java-fundamentals.
```

## Challenge: function_composer

Write `fun compose(f: (Int) -> Int, g: (Int) -> Int): (Int) -> Int`. It returns a new function computing `f(g(x))` for whatever `x` that function is later called with: apply `g` first, then `f`.

Then write `fun repeat(f: (Int) -> Int, times: Int): (Int) -> Int`, which returns a function that applies `f` `times` times in a row. Repeating 0 times gives a function that returns its input unchanged. A negative `times` throws `IllegalArgumentException` straight away, when `repeat` is called, not later when the result is used.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`return { x -> f(g(x)) }`. The lambda captures `f` and `g` and runs them only when it is called.
---
`repeat`: check first with `require(times >= 0)`, outside the lambda, so a bad count fails at once.
---
Then `return { x -> var r = x; for (i in 1..times) r = f(r); r }`. A lambda's last expression is its result, and `1..0` is empty.
```

```challenge
fun compose(f: (Int) -> Int, g: (Int) -> Int): (Int) -> Int {
    TODO()
}

fun repeat(f: (Int) -> Int, times: Int): (Int) -> Int {
    TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val double: (Int) -> Int = { it * 2 }
val addOne: (Int) -> Int = { it + 1 }
assert compose(addOne, double)(5) == 11 && compose(double, addOne)(5) == 12
assert compose({ it * it }, double)(3) == 36 && compose(double, { it * it })(4) == 32
assert repeat(double, 3)(1) == 8 && repeat(addOne, 10)(0) == 10 && repeat(double, 0)(7) == 7
assert compose(repeat(addOne, 2), repeat(double, 2))(1) == 6
assert throws(IllegalArgumentException::class.java) { repeat(double, -1) }
```

```solution
fun compose(f: (Int) -> Int, g: (Int) -> Int): (Int) -> Int {
    return { x -> f(g(x)) }
}

fun repeat(f: (Int) -> Int, times: Int): (Int) -> Int {
    require(times >= 0) { "times can't be negative" }
    return { x ->
        var r = x
        for (i in 1..times) r = f(r)
        r
    }
}
```

## Challenge: count_where

Write two higher-order functions, functions that take a function as an argument, with plain loops inside (Level 8 brings the ready-made versions):

- `fun countWhere(xs: List<Int>, predicate: (Int) -> Boolean): Int` returns how many elements the predicate accepts;
- `fun firstOr(xs: List<Int>, default: Int, predicate: (Int) -> Boolean): Int` returns the first accepted element, or `default` if none is.

Because the function comes last, callers can use trailing lambda syntax: `countWhere(nums) { it > 3 }`. `firstOr` must stop at the first match; the tests count how many times the predicate is called.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`var n = 0; for (x in xs) if (predicate(x)) n++; return n`.
---
`for (x in xs) if (predicate(x)) return x` returns as soon as one matches, so the rest are never examined.
---
After the loop, `return default`.
```

```challenge
fun countWhere(xs: List<Int>, predicate: (Int) -> Boolean): Int {
    TODO()
}

fun firstOr(xs: List<Int>, default: Int, predicate: (Int) -> Boolean): Int {
    TODO()
}
```

```test
val nums = listOf(4, 1, 7, 10, 3)
assert countWhere(nums) { it > 3 } == 3 && countWhere(nums) { it % 2 == 0 } == 2 && countWhere(listOf()) { true } == 0
assert firstOr(nums, -1) { it > 5 } == 7 && firstOr(nums, -1) { it > 50 } == -1 && firstOr(listOf(), 0) { true } == 0
var calls = 0
assert firstOr(nums, -1) { calls++; it == 1 } == 1 && calls == 2
val isOdd: (Int) -> Boolean = { it % 2 != 0 }
assert countWhere(nums, isOdd) == 3 && firstOr(nums, 0, isOdd) == 1
```

```solution
fun countWhere(xs: List<Int>, predicate: (Int) -> Boolean): Int {
    var n = 0
    for (x in xs) if (predicate(x)) n++
    return n
}

fun firstOr(xs: List<Int>, default: Int, predicate: (Int) -> Boolean): Int {
    for (x in xs) if (predicate(x)) return x
    return default
}
```

## Challenge: make_counter

A function can return a function that remembers things. Write:

- `fun makeCounter(start: Int = 0, step: Int = 1): () -> Int`: each call of the returned function gives the next value, so the first call returns `start`, then `start + step`, and so on. Counters made by separate calls are independent.
- `fun makeLimiter(maxCalls: Int, action: () -> String): () -> String`: the returned function runs `action` and returns its result for the first `maxCalls` calls. After that it returns `"limit reached"` without running `action` at all.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`var next = start; return { val v = next; next += step; v }`. `next` lives on inside the lambda after `makeCounter` returns: it's a closure.
---
`makeLimiter`: `var used = 0; return { if (used < maxCalls) { used++; action() } else "limit reached" }`.
---
Each call of `makeCounter` runs its body again and creates a fresh `next`. That's why two counters don't interfere.
```

```challenge
fun makeCounter(start: Int = 0, step: Int = 1): () -> Int {
    TODO()
}

fun makeLimiter(maxCalls: Int, action: () -> String): () -> String {
    TODO()
}
```

```test
val a = makeCounter(); val b = makeCounter(10, 5)
assert a() == 0 && a() == 1 && a() == 2
assert b() == 10 && b() == 15 && a() == 3
val down = makeCounter(step = -2)
assert down() == 0 && down() == -2
var runs = 0
val limited = makeLimiter(2) { runs++; "ran $runs" }
assert limited() == "ran 1" && limited() == "ran 2" && limited() == "limit reached" && limited() == "limit reached" && runs == 2
assert makeLimiter(0) { "never" }() == "limit reached"
```

```solution
fun makeCounter(start: Int = 0, step: Int = 1): () -> Int {
    var next = start
    return {
        val v = next
        next += step
        v
    }
}

fun makeLimiter(maxCalls: Int, action: () -> String): () -> String {
    var used = 0
    return {
        if (used < maxCalls) {
            used++
            action()
        } else "limit reached"
    }
}
```
