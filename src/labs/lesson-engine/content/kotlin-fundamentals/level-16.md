---
series: kotlin-fundamentals
level: 16
title: Exceptions
lang: kotlin
---

# Exceptions

Java's exceptions come in two flavors: **checked** (must be declared with `throws` or caught, enforced at compile time — `IOException`, most famously) and **unchecked** (`RuntimeException` and its subtypes, no compiler enforcement at all). Kotlin has exactly one flavor: every exception in Kotlin behaves like Java's unchecked exceptions. This lesson covers why, and how `try` becomes another expression, following the same pattern `if` and `when` already established.

## try/catch — Familiar Structure

```kotlin
fun divide(a: Int, b: Int): Int {
    return a / b
}

fun main() {
    try {
        val result = divide(10, 0)
        println(result)
    } catch (e: ArithmeticException) {
        println("Caught: ${e.message}")
    }
}
```

```text
Caught: / by zero
```

**Walkthrough:** This reads almost identically to Java: `try { ... } catch (e: ArithmeticException) { ... }` runs the `try` block, and if an `ArithmeticException` is thrown anywhere inside it, control jumps to the matching `catch` block, binding the thrown exception to `e`. `e.message` reads the exception's descriptive text, exactly like Java's `e.getMessage()` — but as a property, not a method call, following Level 4's pattern of exposing data through properties rather than explicit getter methods.

## No Checked Exceptions

```kotlin
import java.io.File

// No "throws IOException" required anywhere — Kotlin doesn't have that concept.
fun readFirstLine(path: String): String {
    return File(path).readLines().first()
}

fun main() {
    try {
        val line = readFirstLine("/does/not/exist.txt")
        println(line)
    } catch (e: Exception) {
        println("Caught: ${e.javaClass.simpleName}")
    }
}
```

```text
Caught: FileNotFoundException
```

**Walkthrough:** `readFirstLine` calls `File(path).readLines()`, which — on the JVM, underneath — can throw `IOException`, a **checked** exception in Java's own rules. In Java, a method calling this would be *required* to either catch `IOException` or declare `throws IOException` in its own signature, or the code simply wouldn't compile. Kotlin has no such requirement: `readFirstLine`'s signature declares nothing about what it might throw, and it still compiles and runs correctly — the exception, when it happens, propagates up exactly like any other exception, and is caught here with a plain `catch (e: Exception)`.

**SE lens:** JetBrains's own stated reasoning: checked exceptions, in practice, led to two common anti-patterns in real Java code — catching an exception and doing nothing with it (`catch (IOException e) {}`, silently swallowing a real error just to satisfy the compiler), or declaring `throws Exception` on every method up the call chain, which defeats the entire purpose of checking anything specific. Kotlin's designers concluded the compile-time enforcement wasn't actually preventing bugs in practice, just adding ceremony — so they removed it, while keeping exceptions themselves, unchanged, as the mechanism for signaling real failure.

```check
Kotlin has no checked exceptions. What does that change?
- [x] The compiler never forces you to catch or declare an exception, so it's up to you to know what a call can throw and to handle it where it makes sense :: Document what a function throws, with KDoc's `@throws` for example, because the compiler won't remind anyone.
- [ ] Kotlin functions can't throw :: They throw exactly as Java's do.
- [ ] Every exception is caught automatically :: Nothing is caught unless you write a `catch`.
```

## try as an Expression

```kotlin
fun parseIntOrDefault(text: String, default: Int): Int {
    return try {
        text.toInt()
    } catch (e: NumberFormatException) {
        default
    }
}

fun main() {
    println(parseIntOrDefault("42", 0))
    println(parseIntOrDefault("not a number", -1))
}
```

```text
42
-1
```

**Walkthrough:** Exactly like `if` (Level 1) and `when` (Level 9), `try` can be used as an expression whose value is whatever the last-evaluated line inside the successful branch (or the matching `catch`) produces. `try { text.toInt() } catch (e: NumberFormatException) { default }` evaluates to `text.toInt()`'s result if no exception is thrown, or to `default` if a `NumberFormatException` is caught — `return`ed directly, with no intermediate `var` needed to hold the result across the `try`/`catch`.

## Custom Exceptions

```kotlin
class InsufficientFundsException(message: String) : Exception(message)

class BankAccount(private var balance: Double) {
    fun withdraw(amount: Double) {
        if (amount > balance) {
            throw InsufficientFundsException("Cannot withdraw $amount from balance of $balance")
        }
        balance -= amount
    }
}

fun main() {
    val account = BankAccount(100.0)
    try {
        account.withdraw(150.0)
    } catch (e: InsufficientFundsException) {
        println("Rejected: ${e.message}")
    }
}
```

```text
Rejected: Cannot withdraw 150.0 from balance of 100.0
```

**Walkthrough:** `class InsufficientFundsException(message: String) : Exception(message)` defines a custom exception type in one line — extending `Exception` (Kotlin, like Java, has a real exception class hierarchy: `Throwable` at the root, `Exception` beneath it, `RuntimeException` beneath that) and passing `message` straight through to `Exception`'s own constructor. `throw InsufficientFundsException(...)` raises it exactly like any built-in exception; `catch (e: InsufficientFundsException)` catches specifically that type, distinguishing it from any other kind of failure that might occur in the same `try` block.

**SE lens:** A custom, specifically-named exception type — instead of throwing a generic `Exception("insufficient funds")` — lets calling code catch precisely the failure it knows how to handle (`InsufficientFundsException`) while letting every other, genuinely unexpected exception propagate unhandled, exactly the same design discipline `java-architecture`'s guard-clause and custom-exception lessons taught in Java.

```check
`val n = try { text.toInt() } catch (e: NumberFormatException) { 0 }`. What is `n` for `"abc"`?
- [x] `0`: `try` is an expression, and its value is either the `try` block's last expression or the matching `catch` block's :: The `finally` block, if there is one, runs but doesn't change the value.
- [ ] The program crashes :: The `catch` handles exactly this exception.
- [ ] `null` :: The `catch` block supplies `0`.
```

## Recognition

```text
Today: unchecked-only exceptions, try as an expression, custom exception types

Also recognized in: C#'s exceptions (also entirely unchecked, for nearly
identical reasons Kotlin cites), Python's exceptions (also unchecked,
predating both languages), and Java's own checked-exceptions debate,
still ongoing decades after Java's release — Kotlin's design is a direct,
explicit answer to one side of that long-running argument.
```

## Challenge: safe_divider

Write a custom exception and two functions:

- `class DivisionByZeroException(val dividend: Int) : Exception("Cannot divide $dividend by zero")`. The exception carries the number that couldn't be divided, as well as its message;
- `fun safeDivide(a: Int, b: Int): Int`, which throws `DivisionByZeroException(a)` when `b` is 0 and otherwise returns `a / b`. Use `Math.floorDiv` so the result always rounds down: `-7 / 2` is `-4`, not `-3`;
- `fun safeDivideOrDefault(a: Int, b: Int, default: Int): Int`, using `try` as an expression to return `safeDivide(a, b)` or, when a `DivisionByZeroException` is caught, `default`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A custom exception is an ordinary class that extends `Exception`, and it can have properties: `class DivisionByZeroException(val dividend: Int) : Exception("Cannot divide $dividend by zero")`.
---
`if (b == 0) throw DivisionByZeroException(a); return Math.floorDiv(a, b)`.
---
`return try { safeDivide(a, b) } catch (e: DivisionByZeroException) { default }`. Catch only the exception you expect, so other bugs still surface.
```

```challenge
class DivisionByZeroException(val dividend: Int) : Exception("Cannot divide $dividend by zero")

fun safeDivide(a: Int, b: Int): Int = TODO()

fun safeDivideOrDefault(a: Int, b: Int, default: Int): Int = TODO("try as an expression")
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
fun caught(a: () -> Unit): DivisionByZeroException? = try { a(); null } catch (e: DivisionByZeroException) { e }
assert safeDivide(10, 2) == 5 && safeDivide(-7, 2) == -4 && safeDivide(7, -2) == -4 && safeDivide(9, 3) == 3
assert safeDivideOrDefault(10, 2, -1) == 5 && safeDivideOrDefault(10, 0, -1) == -1 && safeDivideOrDefault(0, 0, 99) == 99
val e = caught { safeDivide(5, 0) }
assert e != null && e.message == "Cannot divide 5 by zero" && e.dividend == 5
assert throws(Exception::class.java) { safeDivide(1, 0) } && !throws(Exception::class.java) { safeDivide(0, 1) }
```

```solution
class DivisionByZeroException(val dividend: Int) : Exception("Cannot divide $dividend by zero")

fun safeDivide(a: Int, b: Int): Int {
    if (b == 0) throw DivisionByZeroException(a)
    return Math.floorDiv(a, b)
}

fun safeDivideOrDefault(a: Int, b: Int, default: Int): Int =
    try { safeDivide(a, b) } catch (e: DivisionByZeroException) { default }
```

## Challenge: parse_port

When a low-level error crosses into your code's terms, wrap it rather than lose it. Write `class ConfigException(message: String, cause: Throwable? = null) : Exception(message, cause)` and `fun parsePort(text: String): Int`:

- surrounding spaces are ignored;
- text that isn't a whole number throws `ConfigException("port must be a number: TEXT")`, with the original `NumberFormatException` as its `cause`, so the details survive for whoever debugs it;
- a number outside `1..65535` throws `ConfigException("port out of range: N")`, with no cause.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`val n = try { text.trim().toInt() } catch (e: NumberFormatException) { throw ConfigException("port must be a number: $text", e) }`.
---
`throw` is an expression, so it can be the value of a `catch` block. After this line `n` is an `Int`.
---
`if (n !in 1..65535) throw ConfigException("port out of range: $n")`.
```

```challenge
class ConfigException(message: String, cause: Throwable? = null) : Exception(message, cause)

fun parsePort(text: String): Int = TODO()
```

```test
fun err(a: () -> Unit): ConfigException? = try { a(); null } catch (e: ConfigException) { e }
assert parsePort("8080") == 8080 && parsePort(" 443 ") == 443 && parsePort("1") == 1 && parsePort("65535") == 65535
val bad = err { parsePort("http") }
assert bad != null && bad.message == "port must be a number: http" && bad.cause is NumberFormatException
val big = err { parsePort("70000") }
assert big != null && big.message == "port out of range: 70000" && big.cause == null
assert err { parsePort("0") }?.message == "port out of range: 0" && err { parsePort("") }?.cause is NumberFormatException && err { parsePort("-1") } != null
```

```solution
class ConfigException(message: String, cause: Throwable? = null) : Exception(message, cause)

fun parsePort(text: String): Int {
    val n = try {
        text.trim().toInt()
    } catch (e: NumberFormatException) {
        throw ConfigException("port must be a number: $text", e)
    }
    if (n !in 1..65535) throw ConfigException("port out of range: $n")
    return n
}
```

## Challenge: always_close

Something opened must be closed even when the work in between fails. The starter gives `class Resource(val log: MutableList<String>)` with `open()` and `close()`, which record what happened. Write `fun <T> useResource(r: Resource, block: () -> T): T`:

- open the resource, run `block`, and return its result;
- close the resource on **every** path, whether `block` returns or throws;
- if `block` throws, the same exception reaches the caller, after the close;
- if `open()` itself throws, there is nothing to close.

`finally` runs whether the `try` block finishes or throws.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`r.open()` goes before the `try`. If opening fails, the `finally` never runs, which is right: nothing was opened.
---
`try { return block() } finally { r.close() }`.
---
Don't catch the exception: `finally` without `catch` lets it carry on to the caller once the close has happened.
```

```challenge
class Resource(val log: MutableList<String>, private val failOpen: Boolean = false) {
    fun open() {
        if (failOpen) throw IllegalStateException("can't open")
        log.add("open")
    }

    fun close() {
        log.add("close")
    }
}

fun <T> useResource(r: Resource, block: () -> T): T = TODO()
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val log = mutableListOf<String>()
assert useResource(Resource(log)) { log.add("work"); 42 } == 42 && log == listOf("open", "work", "close")
log.clear()
assert throws(ArithmeticException::class.java) { useResource(Resource(log)) { log.add("work"); 1 / 0 } } && log == listOf("open", "work", "close")
log.clear()
assert throws(IllegalStateException::class.java) { useResource(Resource(log, failOpen = true)) { log.add("work"); 1 } } && log.isEmpty()
assert useResource(Resource(mutableListOf())) { "text" } == "text"
```

```solution
class Resource(val log: MutableList<String>, private val failOpen: Boolean = false) {
    fun open() {
        if (failOpen) throw IllegalStateException("can't open")
        log.add("open")
    }

    fun close() {
        log.add("close")
    }
}

fun <T> useResource(r: Resource, block: () -> T): T {
    r.open()
    try {
        return block()
    } finally {
        r.close()
    }
}
```
