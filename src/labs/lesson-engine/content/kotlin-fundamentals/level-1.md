---
series: kotlin-fundamentals
level: 1
title: Control Flow
lang: kotlin
---

# Control Flow

Kotlin's control flow looks familiar coming from almost any C-family language — `if`, `for`, `while` are all here — but one change runs through all of it: in Kotlin, `if` is an **expression**, not just a statement. This lesson covers branching and looping, and the one difference that reshapes how idiomatic Kotlin code is actually written.

## if as a Statement — the Familiar Part

```kotlin
fun main() {
    val temperature = 15

    if (temperature > 25) {
        println("It's hot")
    } else if (temperature > 10) {
        println("It's mild")
    } else {
        println("It's cold")
    }
}
```

```text
It's mild
```

**Walkthrough:** This reads exactly like Java or C: `if (condition) { ... } else if (condition) { ... } else { ... }`, evaluated top to bottom, running the first branch whose condition is `true`. Nothing new here yet.

## if as an Expression — the Kotlin Part

```kotlin
fun main() {
    val temperature = 15

    // if PRODUCES a value here — assigned directly to a val.
    val description = if (temperature > 25) {
        "hot"
    } else if (temperature > 10) {
        "mild"
    } else {
        "cold"
    }

    println("It's $description")
}
```

```text
It's mild
```

**Walkthrough:** `val description = if (...) { "hot" } else if (...) { "mild" } else { "cold" }` assigns the *result* of the entire `if`/`else if`/`else` chain directly to `description` — the last expression evaluated inside whichever branch actually ran becomes the value of the whole `if`. Java has no equivalent to this; the closest Java gets is the ternary operator `condition ? a : b`, which only handles exactly two branches and cannot hold multiple statements.

**CS lens:** A **statement** performs an action and produces no value of its own (`if (x) { print(y) }` — this executes, but the `if` itself isn't "worth" anything). An **expression** evaluates to a value that can be used elsewhere (`5 + 3` is worth `8`). By making `if` an expression, Kotlin lets you replace the common pattern "declare a variable, then conditionally assign it in every branch" — a pattern Java requires because Java's `if` is only ever a statement — with a single declaration whose value the `if` itself computes. Level 8 (`when` expressions) is Kotlin's other major use of this same idea, at a larger scale.

```check
`val label = if (n > 0) "positive" else if (n < 0) "negative"`. Why doesn't this compile?
- [x] Used as an expression, `if` must have an `else`, so every path produces a value :: With no final `else`, there is no value for `n == 0`, and `label` would have nothing to hold.
- [ ] `if` can't be nested :: `else if` chains are fine.
- [ ] Strings can't come from an `if` :: Any type can; both branches just need to produce one.
```

## Ranges and the for Loop

```kotlin
fun main() {
    for (i in 1..5) {
        print("$i ")
    }
    println()

    for (i in 1 until 5) {
        print("$i ")
    }
    println()

    for (i in 10 downTo 1 step 3) {
        print("$i ")
    }
    println()
}
```

```text
1 2 3 4 5 
1 2 3 4 
10 7 4 1
```

**Walkthrough:** `1..5` is a **range** — a real value (of type `IntRange`) representing every integer from `1` to `5`, inclusive of both ends. `for (i in 1..5)` iterates that range, binding `i` to each value in turn. `1 until 5` is the same idea but excludes the upper bound (`1, 2, 3, 4` — useful for zero-based indices, replacing Java's `for (int i = 0; i < n; i++)`). `10 downTo 1 step 3` counts backward from `10` to `1`, moving `3` at a time (`10, 7, 4, 1`). Kotlin's `for` loop only ever iterates something iterable — a range, a collection (Level 6), a string's characters — there is no C-style `for (int i = 0; i < n; i++)` form in Kotlin at all, because ranges cover the same need more safely: an off-by-one error in a hand-written loop condition (`i <= n` vs `i < n`) simply cannot happen when the range itself states its own bounds.

## while and do-while

```kotlin
fun main() {
    var count = 3
    while (count > 0) {
        println("Countdown: $count")
        count--
    }

    var attempts = 0
    do {
        attempts++
        println("Attempt $attempts")
    } while (attempts < 2)
}
```

```text
Countdown: 3
Countdown: 2
Countdown: 1
Attempt 1
Attempt 2
```

**Walkthrough:** `while (condition) { ... }` checks the condition before every iteration, including the first — if `count` had started at `0`, the loop body would never run at all. `do { ... } while (condition)` checks the condition *after* the body runs, guaranteeing the body executes at least once regardless of the condition's initial value — visible here in `attempts` starting at `0` and the loop still running (twice, since the condition is re-checked after each pass and `attempts < 2` is still true after the first).

## Breaking Out and Skipping Ahead

```kotlin
fun main() {
    for (i in 1..10) {
        if (i == 4) continue   // skip this iteration, move to the next
        if (i == 7) break      // exit the loop entirely
        print("$i ")
    }
    println()
}
```

```text
1 2 3 5 6
```

**Walkthrough:** The loop prints `1 2 3`, then hits `i == 4` and `continue` skips printing `4` but keeps looping — `5 6` print normally — then hits `i == 7` and `break` exits the loop immediately, so `7 8 9 10` never run at all. Both keywords work exactly as they do in Java and C; nothing Kotlin-specific here, included for completeness before ranges and `when` take over most of the branching logic in idiomatic Kotlin code.

```check
What does `for (i in 0 until list.size)` visit, for a list of 3 items?
- [ ] 0, 1, 2, 3 :: That's `0..list.size`, which runs one past the end.
- [x] 0, 1, 2: `until` leaves out the upper end, which is exactly the valid indices :: That's why `until` replaces the C-style `i < n` loop. (`list.indices` says the same thing even more directly.)
- [ ] 1, 2, 3 :: Indices start at 0.
```

## Recognition

```text
Today: if as an expression — branches that produce a value directly

Also recognized in: Rust's if/else (also an expression, same reasoning),
Ruby's if/unless (both expressions), Scala's if/else, and even C's much
narrower ternary a ? b : c — Kotlin's if-as-expression is really the
ternary operator generalized to handle any number of branches and any
number of statements per branch, instead of being a special, separate
piece of syntax.
```

## Challenge: grade_calculator

Write `fun letterGrade(score: Int): String` using `if` as an expression: one `if`/`else if`/`else` chain whose result is returned directly, not several separate `return` statements.

- `90` and above is `"A"`, `80`–`89` is `"B"`, `70`–`79` is `"C"`, below `70` is `"F"`.
- A score outside `0..100` is a mistake by the caller, not an F: throw `IllegalArgumentException`.

`require(condition) { "message" }` throws `IllegalArgumentException` with that message when the condition is false.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check first: `require(score in 0..100) { "score must be 0 to 100, was $score" }`. `in` tests whether a value lies in a range.
---
Then `return if (score >= 90) "A" else if (score >= 80) "B" else if (score >= 70) "C" else "F"`.
---
Ordering the tests from the top down means each branch only needs a lower bound.
```

```challenge
fun letterGrade(score: Int): String {
    TODO("validate, then one if-expression")
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert letterGrade(95) == "A" && letterGrade(90) == "A" && letterGrade(100) == "A"
assert letterGrade(89) == "B" && letterGrade(80) == "B"
assert letterGrade(79) == "C" && letterGrade(70) == "C"
assert letterGrade(69) == "F" && letterGrade(0) == "F"
assert throws(IllegalArgumentException::class.java) { letterGrade(101) } && throws(IllegalArgumentException::class.java) { letterGrade(-1) }
```

```solution
fun letterGrade(score: Int): String {
    require(score in 0..100) { "score must be 0 to 100, was $score" }
    return if (score >= 90) "A" else if (score >= 80) "B" else if (score >= 70) "C" else "F"
}
```

## Challenge: countdown

Write `fun countdown(from: Int, step: Int): String` that counts down from `from` towards 1 in jumps of `step`, as numbers separated by single spaces: `countdown(10, 3)` is `"10 7 4 1"`, and `countdown(5, 2)` is `"5 3 1"`.

- A `from` below 1 gives `""`.
- A `step` of 0 or less would never finish, so throw `IllegalArgumentException`.

Use a `for` loop over a `downTo ... step ...` range. No trailing space.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`for (i in from downTo 1 step step)` visits exactly the numbers you need. An empty range (from 0 down to 1) runs zero times.
---
Build the text in a `var result = ""`. Add a space before each number except the first: `if (result.isNotEmpty()) result += " "`.
---
`step` with a value of 0 or less already makes the range throw `IllegalArgumentException`, with Kotlin's message "Step must be positive". Checking it yourself first with `require(step > 0) { ... }` lets the message speak in your function's terms.
```

```challenge
fun countdown(from: Int, step: Int): String {
    TODO("downTo ... step")
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert countdown(10, 3) == "10 7 4 1"
assert countdown(5, 2) == "5 3 1" && countdown(6, 2) == "6 4 2"
assert countdown(1, 5) == "1" && countdown(0, 1) == "" && countdown(-4, 1) == ""
assert countdown(4, 1) == "4 3 2 1"
assert throws(IllegalArgumentException::class.java) { countdown(10, 0) } && throws(IllegalArgumentException::class.java) { countdown(10, -2) }
```

```solution
fun countdown(from: Int, step: Int): String {
    require(step > 0) { "step must be positive" }
    var result = ""
    for (i in from downTo 1 step step) {
        if (result.isNotEmpty()) result += " "
        result += i
    }
    return result
}
```

## Challenge: collatz_steps

Here's a loop whose length you can't know in advance, the job `while` is for. Start from a positive number `n`. If it's even, halve it; if it's odd, make it `3 * n + 1`. Repeat until you reach 1.

Write `fun collatzSteps(n: Int): Int` that returns how many steps that takes: `collatzSteps(6)` is `8` (6, 3, 10, 5, 16, 8, 4, 2, 1), and `collatzSteps(1)` is `0`. A value below 1 throws `IllegalArgumentException`.

Some starting values climb well past `Int.MAX_VALUE` on the way, so keep the running value in a `Long`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`var x = n.toLong(); var steps = 0; while (x != 1L) { ...; steps++ }`.
---
Inside: `x = if (x % 2 == 0L) x / 2 else 3 * x + 1`. `if` is an expression here too.
---
`113383` overflows an `Int` partway through; with a `Long` it finishes in 247 steps.
```

```challenge
fun collatzSteps(n: Int): Int {
    TODO("a while loop")
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert collatzSteps(1) == 0 && collatzSteps(2) == 1
assert collatzSteps(6) == 8 && collatzSteps(7) == 16
assert collatzSteps(27) == 111
assert collatzSteps(113383) == 247
assert throws(IllegalArgumentException::class.java) { collatzSteps(0) } && throws(IllegalArgumentException::class.java) { collatzSteps(-5) }
```

```solution
fun collatzSteps(n: Int): Int {
    require(n >= 1) { "n must be positive" }
    var x = n.toLong()
    var steps = 0
    while (x != 1L) {
        x = if (x % 2 == 0L) x / 2 else 3 * x + 1
        steps++
    }
    return steps
}
```
