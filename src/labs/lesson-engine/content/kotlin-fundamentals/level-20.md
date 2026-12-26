---
series: kotlin-fundamentals
level: 20
title: Unit Testing Basics
lang: kotlin
---

# Unit Testing Basics

Every challenge in this entire series has been checked by a real `assert` line — a statement of exactly what a correct answer looks like, run automatically, reporting pass or fail. That is, in miniature, exactly what a professional **unit test** does. This lesson names the pattern directly and builds a small, real test structure by hand — the same shape real frameworks like JUnit and Kotlin's own `kotlin.test` library use, dressed in their own annotations and assertion functions.

## Arrange, Act, Assert

```kotlin
var passCount = 0
var failCount = 0

fun checkEqual(expected: Any?, actual: Any?, testName: String) {
    if (expected == actual) {
        passCount++
        println("PASS: $testName")
    } else {
        failCount++
        println("FAIL: $testName (expected $expected, got $actual)")
    }
}

fun add(a: Int, b: Int): Int = a + b

fun main() {
    checkEqual(5, add(2, 3), "add positive numbers")
    checkEqual(0, add(-5, 5), "add resulting in zero")
    checkEqual(-2, add(-1, -1), "add negative numbers")
    println("$passCount passed, $failCount failed")
}
```

```text
PASS: add positive numbers
PASS: add resulting in zero
PASS: add negative numbers
3 passed, 0 failed
```

Every one of these three checks follows the same, standard three-part shape:
- **Arrange** — set up the inputs (`2, 3`, or `-5, 5`, or `-1, -1`).
- **Act** — call the real code being tested (`add(...)`).
- **Assert** — state what the correct result should be, and let a real comparison decide pass or fail, rather than eyeballing printed output.

`checkEqual(expected, actual, testName)` is a small, hand-built version of exactly what a real test library's own `assertEquals` does: compare two values, report which test this was, keep a running tally. `expected == actual` works correctly here for any type — Level 5 established that `data class` equality (and, for ordinary values like `Int`, built-in structural equality) is exactly what `==` checks in Kotlin, unlike Java, where `==` on objects checks reference identity and `.equals()` is required for content comparison instead.

**SE lens:** This is the exact same discipline every `` ```test `` fence under every challenge in this series already runs, automatically, every time you submit one — a real, professional test is nothing more than a named assertion, run without a person needing to read raw output and judge for themselves whether it looks right.

```check
A test is written as `checkEqual(add(2, 3), 5, ...)` instead of `checkEqual(5, add(2, 3), ...)`. Does it matter?
- [x] It still passes and fails correctly, but a failure would print "expected 4, got 5", backwards, sending whoever reads it the wrong way :: Keep one order everywhere (expected first is the convention) so a failure message can be trusted.
- [ ] It no longer detects bugs :: `==` is symmetric, so detection is the same; only the message is wrong.
- [ ] It doesn't compile :: Both arguments are `Any?`.
```

## A Test That Deliberately Fails

```kotlin
var passCount = 0
var failCount = 0

fun checkEqual(expected: Any?, actual: Any?, testName: String) {
    if (expected == actual) {
        passCount++
        println("PASS: $testName")
    } else {
        failCount++
        println("FAIL: $testName (expected $expected, got $actual)")
    }
}

fun add(a: Int, b: Int): Int = a + a   // BUG: should be a + b

fun main() {
    checkEqual(5, add(2, 3), "add positive numbers")
    println("$passCount passed, $failCount failed")
}
```

```text
FAIL: add positive numbers (expected 5, got 4)
0 passed, 1 failed
```

**Walkthrough:** `add(a: Int, b: Int): Int = a + a` has a real, deliberately-planted bug — it ignores `b` entirely and doubles `a` instead. `checkEqual(5, add(2, 3), ...)` calls the buggy `add(2, 3)`, which returns `2 + 2 = 4`, not the expected `5` — the test correctly reports `FAIL`, with both the expected and actual values printed, exactly enough information to locate the bug without re-running anything in a debugger.

**CS lens:** This is the entire value proposition of automated testing stated as concretely as possible: the bug in `add` produces a wrong number that *looks* like a perfectly normal integer — nothing crashes, nothing throws, the program runs to completion successfully. Only a test that states the *expected* value in advance, and compares against it automatically, catches this. Reading the output of `add(2, 3)` in isolation gives no reason to suspect `4` is wrong; only checking it against a known-correct expectation does.

## Grouping Related Checks

```kotlin
class TestResults {
    private var passCount = 0
    private var failCount = 0

    fun checkEqual(expected: Any?, actual: Any?, testName: String) {
        if (expected == actual) {
            passCount++
            println("PASS: $testName")
        } else {
            failCount++
            println("FAIL: $testName (expected $expected, got $actual)")
        }
    }

    fun summary(): String = "$passCount passed, $failCount failed"
}

fun isPalindrome(text: String): Boolean {
    val cleaned = text.lowercase().filter { it.isLetter() }
    return cleaned == cleaned.reversed()
}

fun main() {
    val results = TestResults()

    results.checkEqual(true, isPalindrome("racecar"), "simple palindrome")
    results.checkEqual(false, isPalindrome("hello"), "non-palindrome")
    results.checkEqual(true, isPalindrome("A man a plan a canal Panama"), "palindrome with spaces and case")
    results.checkEqual(true, isPalindrome(""), "empty string is trivially a palindrome")

    println(results.summary())
}
```

```text
PASS: simple palindrome
PASS: non-palindrome
PASS: palindrome with spaces and case
PASS: empty string is trivially a palindrome
4 passed, 0 failed
```

**Walkthrough:** `class TestResults` gathers the same pass/fail tallying from before into a real object (Level 4's classes and properties, applied here), so that different groups of related tests — one `TestResults` per function under test, say — don't share a single pair of global counters. `isPalindrome` is the actual function under test: `text.lowercase().filter { it.isLetter() }` (Level 8's `filter`) strips out spaces and punctuation and normalizes case, then compares the cleaned string against its own `.reversed()`. Four separate test cases each check one specific, meaningfully different scenario — a plain palindrome, a non-palindrome, one with spaces and mixed case, and the edge case of an empty string — rather than one single check standing in for "does this function work."

**SE lens:** The final summary line, `4 passed, 0 failed`, is computed entirely from `passCount` and `failCount` — nobody read the four `PASS` lines above it and tallied them by eye. That's the actual point of `summary()` existing as real code: a hundred test cases summarize exactly as reliably as four, because the counting was never a manual step to begin with.

```check
`isPalindrome` has four tests: a palindrome, a non-palindrome, mixed case with spaces, and the empty string. Why not just one?
- [ ] More tests make the code faster :: Tests don't change the code under test.
- [x] Each one checks a different way the function could be wrong; one example can be passed by a broken function, as when `{ true }` passes the first test :: A good set of tests covers each distinct behaviour and edge case, so only a correct function passes them all.
- [ ] The framework needs at least four :: There's no minimum.
```

## Recognition

```text
Today: Arrange-Act-Assert, hand-built test tallying, deliberately-planted bugs

Also recognized in: JUnit's @Test and assertEquals (Java's dominant testing
framework, and Level 22 of java-fundamentals' own subject), Kotlin's own
kotlin.test library (a thin, Kotlin-idiomatic wrapper providing the same
assertEquals/assertTrue functions), pytest's assert statements in Python,
and Jest's expect(...).toBe(...) in JavaScript — every one of these is the
same Arrange-Act-Assert shape, in a different language's own syntax.
```

## Challenge: test_runner

Write `class TestRunner` that records results rather than printing them:

- `fun check(expected: Any?, actual: Any?, testName: String)` compares with `==` and records a pass or a failure;
- `fun checkThrows(kind: Class<out Throwable>, testName: String, action: () -> Unit)` passes only when `action` throws that kind of exception (or a subclass). Not throwing is a failure; so is throwing something else;
- `fun passed(): Int`, `fun failed(): Int`, and `fun failures(): List<String>`, with each failure described as `"NAME: expected E, got A"` (for `checkThrows`: `"NAME: expected KIND"`, using the class's `simpleName`).

A runner that crashes on the first failing test can't report the others, so `checkThrows` must never let the exception escape.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep `private var passCount = 0` and `private val failureList = mutableListOf<String>()`. `failed()` is `failureList.size`.
---
`check`: `if (expected == actual) passCount++ else failureList.add("$testName: expected $expected, got $actual")`.
---
`checkThrows`: `val ok = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }`, then record a pass or `"$testName: expected ${kind.simpleName}"`.
```

```challenge
class TestRunner {
    fun check(expected: Any?, actual: Any?, testName: String) {
        TODO()
    }

    fun checkThrows(kind: Class<out Throwable>, testName: String, action: () -> Unit) {
        TODO()
    }

    fun passed(): Int = TODO()

    fun failed(): Int = TODO()

    fun failures(): List<String> = TODO()
}
```

```test
val runner = TestRunner()
runner.check(4, 2 + 2, "addition"); runner.check(9, 3 * 3, "multiplication"); runner.check(10, 2 + 2, "wrong expectation"); runner.check("hello", "hello", "strings")
assert runner.passed() == 3 && runner.failed() == 1 && runner.failures() == listOf("wrong expectation: expected 10, got 4")
runner.checkThrows(ArithmeticException::class.java, "divide by zero") { 1 / 0 }; runner.checkThrows(RuntimeException::class.java, "subclass counts") { error("x") }
assert runner.passed() == 5 && runner.failed() == 1
runner.checkThrows(IllegalArgumentException::class.java, "nothing thrown") { }; runner.checkThrows(IllegalArgumentException::class.java, "wrong kind") { 1 / 0 }
assert runner.failed() == 3 && runner.failures().drop(1) == listOf("nothing thrown: expected IllegalArgumentException", "wrong kind: expected IllegalArgumentException")
val fresh = TestRunner(); fresh.check(null, null, "nulls")
assert fresh.passed() == 1 && fresh.failures().isEmpty()
```

```solution
class TestRunner {
    private var passCount = 0
    private val failureList = mutableListOf<String>()

    fun check(expected: Any?, actual: Any?, testName: String) {
        if (expected == actual) passCount++ else failureList.add("$testName: expected $expected, got $actual")
    }

    fun checkThrows(kind: Class<out Throwable>, testName: String, action: () -> Unit) {
        val ok = try {
            action()
            false
        } catch (e: Throwable) {
            kind.isInstance(e)
        }
        if (ok) passCount++ else failureList.add("$testName: expected ${kind.simpleName}")
    }

    fun passed(): Int = passCount

    fun failed(): Int = failureList.size

    fun failures(): List<String> = failureList.toList()
}
```

## Challenge: catch_the_bugs

This time you write the tests. Write `fun leapTestsPass(isLeap: (Int) -> Boolean): Boolean`, which returns `true` only if `isLeap` is a correct leap-year rule:

- a year divisible by 4 is a leap year,
- except one divisible by 100, which isn't,
- except one divisible by 400, which is.

The tests hand your function the correct rule and six broken ones: one that only checks `% 4`, one that forgets the 400 exception, one that gets 100 backwards, one that says `true` for everything, one that is wrong only for years before 1900, and one that is wrong only for 2100. Your checks must accept the first and catch all six.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Pick years that each test one part of the rule: 2024 (yes), 2023 (no), 1900 (no: divisible by 100), 2000 (yes: divisible by 400).
---
Then think about the edges a broken rule might get wrong: a year far in the past (1600, 1700), and more than one century year (2100, 2400).
---
`return listOf(2024 to true, 2023 to false, 1900 to false, 2000 to true, ...).all { (year, want) -> isLeap(year) == want }`.
```

```challenge
fun leapTestsPass(isLeap: (Int) -> Boolean): Boolean {
    // TODO: return true only for a correct leap-year rule
    return true
}
```

```test
val correct: (Int) -> Boolean = { y -> (y % 4 == 0 && y % 100 != 0) || y % 400 == 0 }
assert leapTestsPass(correct)
assert !leapTestsPass { it % 4 == 0 } && !leapTestsPass { it % 4 == 0 && it % 100 != 0 }
assert !leapTestsPass { (it % 4 == 0 && it % 100 == 0) || it % 400 == 0 } && !leapTestsPass { true }
assert !leapTestsPass { y -> if (y < 1900) y % 4 == 0 else correct(y) }
assert !leapTestsPass { y -> if (y == 2100) true else correct(y) }
```

```solution
fun leapTestsPass(isLeap: (Int) -> Boolean): Boolean {
    val cases = listOf(
        2024 to true, 2023 to false, 1900 to false, 2000 to true,
        1600 to true, 1700 to false, 1996 to true, 2100 to false, 2400 to true,
    )
    return cases.all { (year, want) -> isLeap(year) == want }
}
```

## Challenge: rate_limiter

Code that depends on the clock can only be tested with a clock the test controls. The starter gives `interface Clock { fun nowMs(): Long }`. Write:

- `class FakeClock(var nowMs: Long = 0) : Clock`, plus `fun advance(ms: Long)`;
- `class RateLimiter(private val clock: Clock, private val maxPerMinute: Int)` with `fun tryAcquire(): Boolean`. It allows at most `maxPerMinute` calls in any 60,000 ms window: it remembers when recent calls were allowed, forgets those 60,000 ms old or older, and refuses when the rest already fill the limit. A refused call doesn't count.

With `FakeClock` the test can "wait a minute" instantly, and get the same result on every run.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`class FakeClock(var nowMs: Long = 0) : Clock { override fun nowMs() = nowMs; fun advance(ms: Long) { nowMs += ms } }`. A property and a function can share a name.
---
Keep `private val stamps = ArrayDeque<Long>()`. In `tryAcquire`, first drop old ones: `while (stamps.isNotEmpty() && now - stamps.first() >= 60_000) stamps.removeFirst()`.
---
`if (stamps.size >= maxPerMinute) return false; stamps.addLast(now); return true`.
```

```challenge
interface Clock {
    fun nowMs(): Long
}

class FakeClock(var nowMs: Long = 0) : Clock {
    override fun nowMs(): Long = TODO()
    fun advance(ms: Long) {
        TODO()
    }
}

class RateLimiter(private val clock: Clock, private val maxPerMinute: Int) {
    fun tryAcquire(): Boolean = TODO()
}
```

```test
val clock = FakeClock(); val limiter = RateLimiter(clock, 3)
assert limiter.tryAcquire() && limiter.tryAcquire() && limiter.tryAcquire() && !limiter.tryAcquire()
clock.advance(59_999)
assert !limiter.tryAcquire()
clock.advance(1)
assert limiter.tryAcquire() && limiter.tryAcquire() && limiter.tryAcquire() && !limiter.tryAcquire()
val c2 = FakeClock(1000); val l2 = RateLimiter(c2, 2)
assert l2.tryAcquire() && c2.nowMs() == 1000L
c2.advance(30_000)
assert l2.tryAcquire() && !l2.tryAcquire()
c2.advance(30_000)
assert l2.tryAcquire() && !l2.tryAcquire()
```

```solution
interface Clock {
    fun nowMs(): Long
}

class FakeClock(var nowMs: Long = 0) : Clock {
    override fun nowMs(): Long = nowMs
    fun advance(ms: Long) {
        nowMs += ms
    }
}

class RateLimiter(private val clock: Clock, private val maxPerMinute: Int) {
    private val stamps = ArrayDeque<Long>()

    fun tryAcquire(): Boolean {
        val now = clock.nowMs()
        while (stamps.isNotEmpty() && now - stamps.first() >= 60_000) stamps.removeFirst()
        if (stamps.size >= maxPerMinute) return false
        stamps.addLast(now)
        return true
    }
}
```
