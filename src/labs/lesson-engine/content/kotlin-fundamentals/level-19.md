---
series: kotlin-fundamentals
level: 19
title: Suspend Functions & Coroutines
lang: kotlin
---

# Suspend Functions & Coroutines

`java-fundamentals` Level 23 covered Java's `Thread` — real, heavyweight operating-system threads, expensive enough that a server handling thousands of concurrent requests can't just spawn one thread per request without exhausting memory. Kotlin's answer is **coroutines**: lightweight units of suspendable work that don't block a real thread while waiting, letting a single thread juggle thousands of them. This lesson covers the one piece of coroutines that's part of the Kotlin language itself — the `suspend` keyword — and is honest about the one piece that isn't: real concurrent coroutines need an external library this sandbox doesn't have loaded.

## suspend — A Function That Can Pause

```kotlin
suspend fun fetchUserName(userId: Int): String {
    // A suspend function CAN pause here to wait on something slow (a network
    // call, a database query) without blocking the real underlying thread —
    // this example has nothing slow to actually wait on, but the KEYWORD
    // is what matters: it marks this function as one that's allowed to.
    return "User#$userId"
}

suspend fun main() {
    val name = fetchUserName(42)
    println("Fetched: $name")
}
```

```text
Fetched: User#42
```

**Walkthrough:** `suspend fun fetchUserName(userId: Int): String` marks this function with the `suspend` modifier — a real part of Kotlin's own language grammar (not a library feature), meaning this function is allowed to pause its execution at certain points and resume later, without blocking whatever real thread called it. `suspend fun main()` is a genuine, directly-supported entry point since Kotlin 1.3 — the compiler wraps it appropriately so a suspend function can be the very first thing that runs. Calling `fetchUserName(42)` from inside `main` is legal specifically *because* `main` is itself `suspend` — a suspend function can only be called from another suspend function (or from a **coroutine builder**, covered next), never from an ordinary one.

**CS lens:** This calling restriction — suspend calls suspend — is enforced by the compiler at every call site, the same way Level 3's nullable types are enforced: you cannot accidentally call a suspend function from context that isn't prepared to handle a pause, because it simply won't compile. This is what makes Kotlin's concurrency **structured**: the compiler itself tracks which parts of your program are "suspend-aware," rather than trusting the programmer to remember.

```check
Can an ordinary (non-`suspend`) function call a `suspend` function directly?
- [ ] Yes, it just runs more slowly :: The compiler refuses the call.
- [x] No: only another `suspend` function, or a coroutine builder, can call it, and the compiler enforces this at every call site :: Because the compiler tracks where pausing is possible, a pause can't happen anywhere unprepared for it.
- [ ] Only on Android :: The rule is part of the language everywhere.
```

## What suspend Actually Unlocks — Honestly

```text
suspend fun downloadFile(url: String): ByteArray {
    // A real suspend function performing real async I/O would look
    // roughly like this, using kotlinx.coroutines — Kotlin's official
    // coroutines LIBRARY (not the language itself):

    return withContext(Dispatchers.IO) {
        // ... actual network code here ...
        ByteArray(0)
    }
}

fun main() = runBlocking {
    launch {
        val file = downloadFile("https://example.com/data")
        println("Downloaded ${file.size} bytes")
    }
    launch {
        println("This runs CONCURRENTLY with the download above")
    }
}
```

The `suspend` keyword above is real, plain Kotlin. `runBlocking`, `launch`, `withContext`, and `Dispatchers` are **not** — they come from `kotlinx.coroutines`, Kotlin's official coroutines library, which every real Kotlin project adds as a dependency, but which is a separate library, not the language core, and is not available in this lesson's sandboxed runner. This code is shown as reference only — it will not run here.

**SE lens:** This is the honest version of a claim worth making carefully: `suspend` is genuinely part of the Kotlin language, and everything in Levels 0–18 of this series is real, runnable Kotlin you've now actually executed and tested. Concurrency itself — actually running multiple coroutines *at the same time*, coordinated by a scheduler (`Dispatchers.IO` for I/O-bound work, `Dispatchers.Default` for CPU-bound work) — is a library's job, layered on top of the language's `suspend` support. Knowing exactly where that line sits is itself useful, professional knowledge: it's the same distinction as knowing that Java's `synchronized` keyword is language-level while `java.util.concurrent`'s `ExecutorService` is a library built using lower-level tools the language provides.

## Sequential Composition — What Actually Runs Here

```kotlin
suspend fun validateOrder(orderId: Int): Boolean {
    println("Validating order $orderId")
    return orderId > 0
}

suspend fun chargePayment(orderId: Int): Boolean {
    println("Charging payment for order $orderId")
    return true
}

suspend fun processOrder(orderId: Int): String {
    if (!validateOrder(orderId)) return "Invalid order"
    if (!chargePayment(orderId)) return "Payment failed"
    return "Order $orderId processed successfully"
}

suspend fun main() {
    println(processOrder(101))
    println(processOrder(-1))
}
```

```text
Validating order 101
Charging payment for order 101
Order 101 processed successfully
Validating order -1
Invalid order
```

**Walkthrough:** Every function here is `suspend`, so every call is legal — `processOrder` calls `validateOrder` and `chargePayment`, each in turn, each one completing before the next begins. Nothing here is actually concurrent — this runs top to bottom, sequentially, exactly like ordinary function calls would. That's a genuine, honest description of what plain `suspend` functions do *without* a coroutine builder like `launch` actually starting them on separate, concurrently-scheduled coroutines: `suspend` marks functions as *capable* of pausing without blocking a thread; it doesn't, by itself, make separate calls run at the same time as each other.

```check
The standard library's `sequence { ... yield(x) ... }` runs **without** kotlinx.coroutines. How?
- [x] `yield` is a suspend function: the block pauses at each `yield` and resumes only when the next element is asked for. It's the language's own suspension, without any threads :: That's why a sequence can be infinite. Only the elements you take are ever computed, as this level's challenges show.
- [ ] It builds the whole list first :: Then an infinite sequence would never finish.
- [ ] It starts a background thread :: There's no thread; it's one function pausing and resuming.
```

## Recognition

```text
Today: suspend — the language-level marker for pausable functions

Also recognized in: JavaScript's async/await (suspend fun is Kotlin's
closest direct analogue — both mark a function as pausable, both require
the caller to itself be async/suspend, both build on a lower-level
mechanism — Promises for JS, kotlinx.coroutines for Kotlin), Python's
async def, and C#'s async/await (Task-based, one of the earliest
mainstream implementations of this exact pattern, predating both).
```

## Challenge: retry_schedule

Retry-with-backoff waits longer after each failure, so a struggling service gets room to recover. Write `fun retryDelays(maxAttempts: Int, baseDelayMs: Long, maxDelayMs: Long = 60_000): List<Long>`, an ordinary function that only calculates the delays (no waiting):

- the first delay is `baseDelayMs`, and each one after that is double the one before;
- no delay goes above `maxDelayMs`: from there on, every delay is `maxDelayMs`;
- `maxAttempts` of 0 gives an empty list; a negative count, or a base delay of 0 or less, throws `IllegalArgumentException`.

The cap also protects against overflow: doubling 50 times would pass `Long.MAX_VALUE`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`require(maxAttempts >= 0)` and `require(baseDelayMs > 0)`.
---
Keep a running `var d = minOf(baseDelayMs, maxDelayMs)`, add it, then work out the next one: `d = if (d > maxDelayMs / 2) maxDelayMs else d * 2`.
---
Checking `d > maxDelayMs / 2` *before* doubling is what stops the overflow: you never compute `d * 2` when the result could pass the cap.
```

```challenge
fun retryDelays(maxAttempts: Int, baseDelayMs: Long, maxDelayMs: Long = 60_000): List<Long> = TODO()
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert retryDelays(3, 100) == listOf(100L, 200L, 400L) && retryDelays(1, 500) == listOf(500L) && retryDelays(0, 100).isEmpty()
assert retryDelays(4, 10) == listOf(10L, 20L, 40L, 80L)
assert retryDelays(6, 1000, maxDelayMs = 5000) == listOf(1000L, 2000L, 4000L, 5000L, 5000L, 5000L)
assert retryDelays(70, 1, Long.MAX_VALUE).last() == Long.MAX_VALUE && retryDelays(70, 1, Long.MAX_VALUE).all { it > 0 } && retryDelays(3, 9000, 5000) == listOf(5000L, 5000L, 5000L)
assert throws(IllegalArgumentException::class.java) { retryDelays(-1, 100) } && throws(IllegalArgumentException::class.java) { retryDelays(3, 0) }
```

```solution
fun retryDelays(maxAttempts: Int, baseDelayMs: Long, maxDelayMs: Long = 60_000): List<Long> {
    require(maxAttempts >= 0) { "attempts can't be negative" }
    require(baseDelayMs > 0) { "base delay must be positive" }
    val out = mutableListOf<Long>()
    var d = minOf(baseDelayMs, maxDelayMs)
    repeat(maxAttempts) {
        out.add(d)
        d = if (d > maxDelayMs / 2) maxDelayMs else d * 2
    }
    return out
}
```

## Challenge: lazy_sequences

`sequence { ... }` is plain Kotlin standard library, built on `suspend`: the block pauses at every `yield(value)` until someone asks for the next element. Write:

- `fun fibonacci(): Sequence<Long>`, the infinite sequence 0, 1, 1, 2, 3, 5, …;
- `fun ticketIds(prefix: String, log: MutableList<String>): Sequence<String>`, the infinite sequence `"A-1"`, `"A-2"`, … for prefix `"A"`. It adds `"made A-1"` to `log` just before yielding each id.

The log shows the laziness: `ticketIds("A", log).take(2).toList()` must log exactly two entries, because the third id is never made.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`sequence { var a = 0L; var b = 1L; while (true) { yield(a); val next = a + b; a = b; b = next } }`. An endless loop is fine: it only advances when an element is requested.
---
`ticketIds`: `sequence { var n = 1; while (true) { val id = "$prefix-$n"; log.add("made $id"); yield(id); n++ } }`.
---
Log *before* `yield`. Anything after a `yield` runs only when the next element is requested.
```

```challenge
fun fibonacci(): Sequence<Long> = TODO("sequence { ... yield(...) ... }")

fun ticketIds(prefix: String, log: MutableList<String>): Sequence<String> = TODO()
```

```test
assert fibonacci().take(10).toList() == listOf(0L, 1L, 1L, 2L, 3L, 5L, 8L, 13L, 21L, 34L)
assert fibonacci().drop(90).first() == 2880067194370816120L && fibonacci().first { it > 1000 } == 1597L
val log = mutableListOf<String>()
assert ticketIds("A", log).take(2).toList() == listOf("A-1", "A-2") && log == listOf("made A-1", "made A-2")
log.clear()
val ids = ticketIds("B", log)
assert log.isEmpty() && ids.first() == "B-1" && log == listOf("made B-1") && ids.elementAt(4) == "B-5"
```

```solution
fun fibonacci(): Sequence<Long> = sequence {
    var a = 0L
    var b = 1L
    while (true) {
        yield(a)
        val next = a + b
        a = b
        b = next
    }
}

fun ticketIds(prefix: String, log: MutableList<String>): Sequence<String> = sequence {
    var n = 1
    while (true) {
        val id = "$prefix-$n"
        log.add("made $id")
        yield(id)
        n++
    }
}
```

## Challenge: suspend_steps

Suspend functions compose like ordinary ones: called one after another, they run in order, and each can stop the process early. Write three `suspend` functions that record each step in a log:

- `suspend fun validateOrder(id: Int, log: MutableList<String>): Boolean`: logs `"validate ID"` and returns whether `id > 0`;
- `suspend fun chargePayment(id: Int, amount: Double, log: MutableList<String>): Boolean`: logs `"charge ID"` and succeeds only if `amount <= 500.0`;
- `suspend fun processOrder(id: Int, amount: Double, log: MutableList<String>): String`: validates, then charges, then returns `"CONFIRMED"`. It returns `"INVALID"` without charging when validation fails, and `"DECLINED"` when the charge fails.

The tests run them with a small helper built on the standard library's `startCoroutine` (the `import` line at the top of the starter is for that helper), because the test harness's own `main` isn't `suspend`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`suspend fun validateOrder(id: Int, log: MutableList<String>): Boolean { log.add("validate $id"); return id > 0 }`.
---
`processOrder`: `if (!validateOrder(id, log)) return "INVALID"`. A suspend function calls another suspend function exactly like an ordinary call.
---
`if (!chargePayment(id, amount, log)) return "DECLINED"`, then `return "CONFIRMED"`.
```

```challenge
import kotlin.coroutines.* // the tests' helper uses this to start a coroutine; keep it

suspend fun validateOrder(id: Int, log: MutableList<String>): Boolean = TODO()

suspend fun chargePayment(id: Int, amount: Double, log: MutableList<String>): Boolean = TODO()

suspend fun processOrder(id: Int, amount: Double, log: MutableList<String>): String = TODO()
```

```test
fun <T> runSuspend(block: suspend () -> T): T { var out: Result<T>? = null; block.startCoroutine(Continuation(EmptyCoroutineContext) { out = it }); return out!!.getOrThrow() }
val log = mutableListOf<String>()
assert runSuspend { processOrder(7, 120.0, log) } == "CONFIRMED" && log == listOf("validate 7", "charge 7")
log.clear()
assert runSuspend { processOrder(-1, 10.0, log) } == "INVALID" && log == listOf("validate -1")
log.clear()
assert runSuspend { processOrder(3, 900.0, log) } == "DECLINED" && log == listOf("validate 3", "charge 3")
assert runSuspend { chargePayment(1, 500.0, mutableListOf()) } && !runSuspend { validateOrder(0, mutableListOf()) }
```

```solution
import kotlin.coroutines.* // the tests' helper uses this to start a coroutine; keep it

suspend fun validateOrder(id: Int, log: MutableList<String>): Boolean {
    log.add("validate $id")
    return id > 0
}

suspend fun chargePayment(id: Int, amount: Double, log: MutableList<String>): Boolean {
    log.add("charge $id")
    return amount <= 500.0
}

suspend fun processOrder(id: Int, amount: Double, log: MutableList<String>): String {
    if (!validateOrder(id, log)) return "INVALID"
    if (!chargePayment(id, amount, log)) return "DECLINED"
    return "CONFIRMED"
}
```
