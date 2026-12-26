---
series: kotlin-fundamentals
level: 9
title: when Expressions
lang: kotlin
---

# when Expressions

Java's `switch` statement — even its modernized `switch` expression form — is built around matching a value against a fixed set of constants. Kotlin's `when` replaces `switch` entirely, but is considerably more powerful: its branches can be arbitrary conditions, ranges, type checks, or multiple values at once, and — following Level 1's `if`-as-expression pattern — `when` itself can produce a value directly.

## when as a Statement, Matching Exact Values

```kotlin
fun main() {
    val day = 3

    when (day) {
        1 -> println("Monday")
        2 -> println("Tuesday")
        3 -> println("Wednesday")
        4 -> println("Thursday")
        5 -> println("Friday")
        else -> println("Weekend")
    }
}
```

```text
Wednesday
```

**Walkthrough:** `when (day) { 1 -> ...; 2 -> ...; else -> ... }` compares `day` against each branch in order, running the first one that matches — no `break` statement anywhere, unlike Java's `switch`, where forgetting `break` lets execution silently "fall through" into the next case. Kotlin's `when` never falls through; each branch is independent. `else` catches every value not explicitly listed above it, exactly like Java's `default`.

## when as an Expression

```kotlin
fun main() {
    val day = 3

    val dayName = when (day) {
        1 -> "Monday"
        2 -> "Tuesday"
        3 -> "Wednesday"
        4 -> "Thursday"
        5 -> "Friday"
        else -> "Weekend"
    }

    println(dayName)
}
```

```text
Wednesday
```

**Walkthrough:** Exactly like `if` in Level 1, `when` can be assigned directly to a `val` — `dayName` becomes whichever branch's result actually ran. When `when` is used as an expression like this, the compiler requires the branches to be **exhaustive** — every possible input must be covered, usually by including an `else` branch, or the code simply won't compile. This is a real, compiler-enforced guarantee: a `when` expression can never silently produce nothing at all, the way a Java `switch` statement can fall through every `case` and hit no `default`.

**CS lens:** Exhaustiveness checking is the compiler proving, before the program ever runs, that every input to this branch has a defined output. Level 13 (Sealed Classes) returns to this exact guarantee at its strongest: a `when` over a `sealed class` hierarchy can be checked exhaustively *without needing an `else` branch at all*, because the compiler knows the complete, closed list of possible subtypes.

```check
`when (x) { 1 -> "one"; 1 -> "uno"; else -> "other" }`. What does it give for `x = 1`?
- [x] `"one"`: branches are tried top to bottom and the first match wins, with no fall-through :: The second `1` branch can never run. Kotlin warns about it, and it's always a bug.
- [ ] `"uno"` :: The first matching branch wins, not the last.
- [ ] Both :: `when` never runs more than one branch.
```

## Matching Multiple Values, Ranges, and Conditions

```kotlin
fun main() {
    val score = 85

    val grade = when (score) {
        in 90..100 -> "A"                          // range check
        in 80..89 -> "B"
        in 70..79 -> "C"
        else -> "F"
    }
    println(grade)

    val number = 7
    val description = when {                        // no subject at all — each branch is its own condition
        number < 0 -> "negative"
        number == 0 -> "zero"
        number % 2 == 0 -> "positive even"
        else -> "positive odd"
    }
    println(description)

    val x = 3
    when (x) {
        1, 2, 3 -> println("small")                  // comma matches ANY of these values
        4, 5, 6 -> println("medium")
        else -> println("large")
    }
}
```

```text
B
positive odd
small
```

**Walkthrough:** `in 90..100 -> "A"` reuses Level 1's range syntax directly inside a `when` branch — `score in 90..100` is checked as a whole condition, matching if `score` falls anywhere in that range. `when { ... }` with **no subject in parentheses** turns every branch into its own independent boolean condition, checked top to bottom exactly like an `if`/`else if` chain — this is the form used when there's no single value to compare against, only a series of unrelated conditions. `1, 2, 3 -> println("small")` matches if `x` equals *any* of the comma-separated values — Java's `switch` supports this too (`case 1: case 2: case 3:`), but only by relying on fall-through; Kotlin states it directly as one branch.

**SE lens:** The range-based grade calculator here does exactly what Level 1's `if`/`else if` challenge did, in a form that reads closer to a specification table than a chain of comparisons — each branch states its own condition and result on one line, rather than nesting deeper with every additional case.

```check
In a subject-less `when`, the branches are `score >= 50 -> "pass"` then `score >= 90 -> "distinction"`. What's wrong?
- [ ] Nothing :: Try a score of 95.
- [x] A 95 matches `score >= 50` first, so `"distinction"` can never come back; the most specific conditions have to come first :: The order of the branches is part of what the code means, just as it is in an `if`/`else if` chain.
- [ ] Subject-less `when` can't use `>=` :: Any `Boolean` condition is allowed.
```

## Recognition

```text
Today: when as an expression, range/multi-value/no-subject matching, exhaustiveness

Also recognized in: Rust's match (also exhaustive by compiler requirement,
also an expression), Swift's switch (also no fall-through by default — a
change Swift made specifically citing this exact C/Java footgun), Scala's
match, and Java's own switch expression (added in Java 14, years after
Kotlin, adopting the same no-fall-through, produces-a-value shape).
```

## Challenge: shipping_cost

Write `fun shippingCost(weightKg: Double, isExpress: Boolean): Double` using a subject-less `when` expression (`when { condition -> result; ... }`, not `if`/`else if`), with these tiers:

- up to and including `1.0` kg costs `5.0`;
- up to and including `5.0` kg costs `10.0`;
- anything heavier costs `20.0`, plus `1.5` for every whole kilogram over 20 kg (`23.9` kg is 3 whole kilograms over, so `24.5`).

Express doubles the cost. A weight of 0 or less throws `IllegalArgumentException`; make that the first branch of the `when`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A branch can throw: `weightKg <= 0 -> throw IllegalArgumentException("weight must be positive")`. `throw` is an expression, so it fits any branch.
---
`weightKg > 20 -> 20.0 + 1.5 * (weightKg - 20).toInt()`. `toInt()` drops the fraction, giving the whole kilograms.
---
`val base = when { ... }`, then `return if (isExpress) base * 2 else base`.
```

```challenge
fun shippingCost(weightKg: Double, isExpress: Boolean): Double {
    TODO("a subject-less when")
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert shippingCost(0.5, false) == 5.0 && shippingCost(1.0, false) == 5.0 && shippingCost(1.01, false) == 10.0
assert shippingCost(5.0, false) == 10.0 && shippingCost(7.0, false) == 20.0 && shippingCost(20.0, false) == 20.0
assert shippingCost(23.9, false) == 24.5 && shippingCost(21.0, true) == 43.0
assert shippingCost(0.5, true) == 10.0 && shippingCost(7.0, true) == 40.0
assert throws(IllegalArgumentException::class.java) { shippingCost(0.0, false) } && throws(IllegalArgumentException::class.java) { shippingCost(-2.0, true) }
```

```solution
fun shippingCost(weightKg: Double, isExpress: Boolean): Double {
    val base = when {
        weightKg <= 0 -> throw IllegalArgumentException("weight must be positive")
        weightKg <= 1.0 -> 5.0
        weightKg <= 5.0 -> 10.0
        weightKg <= 20.0 -> 20.0
        else -> 20.0 + 1.5 * (weightKg - 20).toInt()
    }
    return if (isExpress) base * 2 else base
}
```

## Challenge: describe_status

Write `fun describeStatus(code: Int): String` with one `when (code)` that uses single values, comma lists and ranges:

- `200`, `201`, `204` → `"success"`; any other `2xx` → `"ok"`
- `301`, `302` → `"moved"`; any other `3xx` → `"redirect"`
- `401`, `403` → `"not allowed"`; `404` → `"not found"`; any other `4xx` → `"client error"`
- `5xx` → `"server error"`; anything else → `"unknown"`

The specific codes have to come before the range that contains them.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A comma list: `200, 201, 204 -> "success"`. A range: `in 200..299 -> "ok"`.
---
Put each group of specific codes immediately above its range, because the first match wins.
---
End with `else -> "unknown"`. A `when` used as an expression has to cover every possible `Int`.
```

```challenge
fun describeStatus(code: Int): String {
    TODO("one when (code)")
}
```

```test
assert describeStatus(200) == "success" && describeStatus(204) == "success" && describeStatus(202) == "ok" && describeStatus(299) == "ok"
assert describeStatus(301) == "moved" && describeStatus(304) == "redirect"
assert describeStatus(401) == "not allowed" && describeStatus(403) == "not allowed" && describeStatus(404) == "not found" && describeStatus(418) == "client error"
assert describeStatus(500) == "server error" && describeStatus(599) == "server error"
assert describeStatus(600) == "unknown" && describeStatus(199) == "unknown" && describeStatus(-1) == "unknown"
```

```solution
fun describeStatus(code: Int): String = when (code) {
    200, 201, 204 -> "success"
    in 200..299 -> "ok"
    301, 302 -> "moved"
    in 300..399 -> "redirect"
    401, 403 -> "not allowed"
    404 -> "not found"
    in 400..499 -> "client error"
    in 500..599 -> "server error"
    else -> "unknown"
}
```

## Challenge: describe_value

A `when` branch can also check a value's **type** with `is`, and inside that branch Kotlin treats the value as that type (a **smart cast**), so no conversion is needed.

Write `fun describe(x: Any?): String`:

- `null` → `"nothing"`
- an `Int` → `"even number 4"` or `"odd number 7"`
- a `String` → `"empty text"` if it's empty, otherwise `"text of 5 characters"`
- a `List<*>` → `"list of 3 items"` (`List<*>` means a list of anything)
- a `Boolean` → `"yes"` or `"no"`
- anything else → `"something else"`

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`when (x) { null -> "nothing"; is Int -> ... }`. Inside the `is Int` branch, `x % 2` compiles because `x` is now known to be an `Int`.
---
A branch can hold an `if` expression: `is String -> if (x.isEmpty()) "empty text" else "text of ${x.length} characters"`.
---
`is List<*> -> "list of ${x.size} items"`, and finally `else -> "something else"`.
```

```challenge
fun describe(x: Any?): String {
    TODO("when with is")
}
```

```test
assert describe(null) == "nothing" && describe(4) == "even number 4" && describe(7) == "odd number 7" && describe(-3) == "odd number -3"
assert describe("") == "empty text" && describe("hello") == "text of 5 characters"
assert describe(listOf(1, "a", null)) == "list of 3 items" && describe(listOf<Int>()) == "list of 0 items"
assert describe(true) == "yes" && describe(false) == "no"
assert describe(2.5) == "something else" && describe('c') == "something else" && describe(0) == "even number 0"
```

```solution
fun describe(x: Any?): String = when (x) {
    null -> "nothing"
    is Int -> if (x % 2 == 0) "even number $x" else "odd number $x"
    is String -> if (x.isEmpty()) "empty text" else "text of ${x.length} characters"
    is List<*> -> "list of ${x.size} items"
    is Boolean -> if (x) "yes" else "no"
    else -> "something else"
}
```
