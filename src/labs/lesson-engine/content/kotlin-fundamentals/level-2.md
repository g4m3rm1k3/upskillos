---
series: kotlin-fundamentals
level: 2
title: Functions
lang: kotlin
---

# Functions

Functions in Kotlin carry the same reduction in ceremony that variables did in Level 0 — but they also add real capabilities Java's methods don't have at all: default parameter values and named arguments chief among them. This lesson covers how to declare, call, and design functions the idiomatic Kotlin way.

## Basic Function Syntax

```kotlin
fun greet(name: String): String {
    return "Hello, $name!"
}

fun main() {
    val message = greet("Kotlin")
    println(message)
}
```

```text
Hello, Kotlin!
```

**Walkthrough:** `fun greet(name: String): String { ... }` declares a function named `greet` taking one parameter `name` of type `String`, returning a `String`. Every parameter's type must be written explicitly (unlike `val`, Kotlin does not infer parameter types from how a function is called — there'd be nothing to infer *from* until every call site existed). The return type after the `)` is likewise required whenever the function's body is a `{ }` block, though the next example shows a case where even that becomes unnecessary.

## Single-Expression Functions

```kotlin
fun square(n: Int): Int {
    return n * n
}

// The exact same function, written as a single expression:
fun cube(n: Int) = n * n * n

fun main() {
    println(square(5))
    println(cube(3))
}
```

```text
25
27
```

**Walkthrough:** `fun cube(n: Int) = n * n * n` is a **single-expression function**: when a function's entire body is one expression, `= expression` replaces `{ return expression }` — no braces, no `return` keyword, no explicit return type at all (Kotlin infers `Int` here from `n * n * n`, since `n` is `Int` and multiplying `Int`s produces an `Int`). This isn't a different kind of function — `cube` and `square` compile to the identical thing — it's purely a shorter way to write a function whose whole job is "compute one value and return it," which describes a large fraction of the small functions in any real codebase.

**SE lens:** Single-expression syntax is a genuine readability signal, not just brevity for its own sake: seeing `fun cube(n: Int) = n * n * n` tells a reader, at a glance, "this function has no loops, no branches, no side effects — it's pure computation" before they've read a single character of the body. A function that *needs* the full `{ }` block form is announcing it does something more involved.

```check
`fun square(x: Int) = x * x`. What is its return type?
- [x] `Int`, inferred from the expression after `=` :: A single-expression function's return type is inferred the same way a `val`'s type is. Write it anyway on public functions, where it documents the contract.
- [ ] `Unit` :: A block body with no `return` gives `Unit`; an expression body returns the expression.
- [ ] It doesn't compile without `: Int` :: Expression bodies may leave the type out.
```

## Default Parameter Values

```kotlin
fun greet(name: String, greeting: String = "Hello"): String {
    return "$greeting, $name!"
}

fun main() {
    println(greet("Alice"))                    // uses the default greeting
    println(greet("Bob", "Welcome"))            // overrides the default
}
```

```text
Hello, Alice!
Welcome, Bob!
```

**Walkthrough:** `greeting: String = "Hello"` gives `greeting` a **default value** — if a call to `greet` omits that argument, `"Hello"` is used automatically. `greet("Alice")` supplies only `name`, so `greeting` falls back to its default; `greet("Bob", "Welcome")` supplies both, overriding it. Java has no equivalent — the closest Java gets is **method overloading**, writing `greet(String name)` *and* `greet(String name, String greeting)` as two entirely separate methods, one of which just calls the other with a hardcoded default. Kotlin's default parameters replace that whole family of overloads with one function.

## Named Arguments

```kotlin
fun createUser(name: String, age: Int, isAdmin: Boolean = false, isVerified: Boolean = false) {
    println("$name, age $age, admin=$isAdmin, verified=$isVerified")
}

fun main() {
    // Positional — must match declaration order exactly:
    createUser("Alice", 30)

    // Named — order doesn't matter, and intent is unambiguous at the call site:
    createUser(name = "Bob", age = 25, isVerified = true)
    createUser(age = 40, name = "Carol", isAdmin = true)
}
```

```text
Alice, age 30, admin=false, verified=false
Bob, age 25, admin=false, verified=true
Carol, age 40, admin=true, verified=false
```

**Walkthrough:** `createUser(name = "Bob", age = 25, isVerified = true)` calls `createUser` using **named arguments** — writing `parameterName = value` for each argument instead of relying on position. This does two things at once: it lets you skip `isAdmin` (using its default `false`) while still supplying `isVerified`, which positional-only calling could never do (you'd have to pass *something* for every parameter before the one you actually want to set); and it makes the call self-documenting — `createUser("Bob", 25, false, true)` forces a reader to go check the function signature to know what `false` and `true` mean, while `isVerified = true` needs no lookup at all. This directly answers Level 7's telescoping-constructor problem from `java-architecture`, without needing a separate `Builder` class to get there.

**SE lens:** Named arguments plus default parameters together mean Kotlin functions rarely need the overloaded-constructor or Builder-pattern workarounds Java relies on for the same problem — the language itself absorbs what used to require a whole extra class.

```check
`fun connect(host: String, port: Int = 80, secure: Boolean = false)`. You want the default port but `secure = true`. How?
- [ ] `connect("x", true)` :: Positional arguments fill parameters in order, so `true` would land on `port` and fail to compile.
- [x] `connect("x", secure = true)`: a named argument skips over the defaulted ones :: Named arguments also make call sites readable, because a bare `true` says nothing about what it switches on.
- [ ] You need an overload :: Default values and named arguments are what remove the need for overloads here.
```

## Recognition

```text
Today: default parameters and named arguments

Also recognized in: Python's def f(x, y=10) and f(y=5, x=1) (nearly
identical syntax and semantics), C#'s optional/named parameters (added in
C# 4.0 specifically to reduce the same Java-style overload explosion),
and Swift's default parameter values — all designed to solve the exact
telescoping-constructor problem Level 7 of java-architecture used a whole
Builder class to work around.
```

## Challenge: order_summary

Write `fun orderSummary(item: String, quantity: Int = 1, giftWrapped: Boolean = false): String` returning exactly `"QUANTITYx ITEM (gift wrapped)"` if `giftWrapped` is `true`, otherwise `"QUANTITYx ITEM"`. For example, `orderSummary("Widget", 3)` returns `"3x Widget"`, and `orderSummary("Widget", 2, true)` returns `"2x Widget (gift wrapped)"`.

A quantity below 1 makes no order at all: throw `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`require(quantity >= 1) { "quantity must be at least 1" }` first.
---
The suffix is an `if` expression: `val wrap = if (giftWrapped) " (gift wrapped)" else ""`.
---
`return "${quantity}x $item$wrap"`. The braces stop Kotlin reading `$quantityx` as a variable called `quantityx`.
```

```challenge
fun orderSummary(item: String, quantity: Int = 1, giftWrapped: Boolean = false): String {
    TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert orderSummary("Widget") == "1x Widget" && orderSummary("Widget", 3) == "3x Widget"
assert orderSummary("Widget", 2, true) == "2x Widget (gift wrapped)"
assert orderSummary(item = "Gadget", giftWrapped = true) == "1x Gadget (gift wrapped)"
assert orderSummary(quantity = 5, item = "Gizmo") == "5x Gizmo" && orderSummary(giftWrapped = false, item = "Pen", quantity = 12) == "12x Pen"
assert throws(IllegalArgumentException::class.java) { orderSummary("Widget", 0) } && throws(IllegalArgumentException::class.java) { orderSummary("Widget", -3, true) }
```

```solution
fun orderSummary(item: String, quantity: Int = 1, giftWrapped: Boolean = false): String {
    require(quantity >= 1) { "quantity must be at least 1" }
    val wrap = if (giftWrapped) " (gift wrapped)" else ""
    return "${quantity}x $item$wrap"
}
```

## Challenge: clamp

Write `fun clamp(value: Int, low: Int = 0, high: Int = 100): Int` that returns `value` held inside `low..high`: below `low` gives `low`, above `high` gives `high`, and anything in between is unchanged.

If `low` is greater than `high` there is no answer, so throw `IllegalArgumentException`. The defaults make the common case, a percentage, a one-argument call: `clamp(140)` is `100`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`require(low <= high) { "low ($low) must not exceed high ($high)" }`.
---
`if (value < low) low else if (value > high) high else value`.
---
Kotlin's standard library has the same thing as `value.coerceIn(low, high)`. Write it yourself here, then remember it exists.
```

```challenge
fun clamp(value: Int, low: Int = 0, high: Int = 100): Int {
    TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert clamp(50) == 50 && clamp(140) == 100 && clamp(-7) == 0
assert clamp(150, high = 120) == 120 && clamp(5, low = 10) == 10
assert clamp(7, 1, 5) == 5 && clamp(3, 1, 5) == 3 && clamp(1, 1, 5) == 1
assert clamp(4, 4, 4) == 4 && clamp(Int.MIN_VALUE) == 0
assert throws(IllegalArgumentException::class.java) { clamp(5, 10, 1) } && throws(IllegalArgumentException::class.java) { clamp(5, high = -1) }
```

```solution
fun clamp(value: Int, low: Int = 0, high: Int = 100): Int {
    require(low <= high) { "low ($low) must not exceed high ($high)" }
    return if (value < low) low else if (value > high) high else value
}
```

## Challenge: format_price

Write `fun formatPrice(amount: Double, symbol: String = "$", symbolAfter: Boolean = false): String`:

- the amount always has two decimals: `formatPrice(5.0)` is `"$5.00"`;
- `symbolAfter = true` puts the symbol after the number with a space: `formatPrice(5.5, "€", symbolAfter = true)` is `"5.50 €"`;
- a negative amount puts the minus sign first: `formatPrice(-3.0)` is `"-$3.00"`.

`String.format(java.util.Locale.ROOT, "%.2f", x)` gives two decimals with a full stop, whatever the computer's language setting.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Format the size of the number, without its sign: `val digits = String.format(java.util.Locale.ROOT, "%.2f", kotlin.math.abs(amount))`.
---
`val sign = if (amount < 0) "-" else ""`.
---
`return if (symbolAfter) "$sign$digits $symbol" else "$sign$symbol$digits"`.
```

```challenge
fun formatPrice(amount: Double, symbol: String = "$", symbolAfter: Boolean = false): String {
    TODO()
}
```

```test
assert formatPrice(5.0) == "$5.00" && formatPrice(19.999) == "$20.00"
assert formatPrice(5.5, "€", symbolAfter = true) == "5.50 €" && formatPrice(1234.5, "£") == "£1234.50"
assert formatPrice(-3.0) == "-$3.00" && formatPrice(-0.5, "€", true) == "-0.50 €"
assert formatPrice(0.0) == "$0.00" && formatPrice(amount = 7.25, symbolAfter = true) == "7.25 $"
assert formatPrice(symbol = "kr ", amount = 99.0) == "kr 99.00"
```

```solution
fun formatPrice(amount: Double, symbol: String = "$", symbolAfter: Boolean = false): String {
    val digits = String.format(java.util.Locale.ROOT, "%.2f", kotlin.math.abs(amount))
    val sign = if (amount < 0) "-" else ""
    return if (symbolAfter) "$sign$digits $symbol" else "$sign$symbol$digits"
}
```
