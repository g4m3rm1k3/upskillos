---
series: kotlin-fundamentals
level: 13
title: Sealed Classes
lang: kotlin
---

# Sealed Classes

`java-architecture` Level 5 built a real finite state machine for an order's lifecycle — `PlacedState`, `PaidState`, `ShippedState`, `CancelledState` — each implementing a shared `OrderState` interface, in Java. That design had one gap Java's type system couldn't close: nothing stopped a fifth, unrelated class from implementing `OrderState` somewhere else in the codebase, and nothing let a `when` (or Java's `switch`) over `OrderState` be checked as complete. Kotlin's **sealed class** closes exactly that gap.

## The Problem: An Open-Ended Hierarchy

```kotlin
interface Shape {
    fun area(): Double
}

class Circle(val radius: Double) : Shape {
    override fun area() = Math.PI * radius * radius
}

class Square(val side: Double) : Shape {
    override fun area() = side * side
}

fun describe(shape: Shape): String = when (shape) {
    is Circle -> "Circle with area ${shape.area()}"
    is Square -> "Square with area ${shape.area()}"
    else -> "Unknown shape"   // REQUIRED — the compiler can't prove Circle/Square are the only options
}

fun main() {
    println(describe(Circle(2.0)))
    println(describe(Square(3.0)))
}
```

```text
Circle with area 12.566370614359172
Square with area 9.0
```

**Walkthrough:** `when (shape) { is Circle -> ...; is Square -> ...; else -> ... }` branches on `shape`'s actual runtime type using `is` — the same **type-checking pattern matching** style `java-fundamentals` Level 15 covered for Java's own `instanceof` pattern matching. The `else` branch here is not optional — `interface Shape` places no limit on how many classes might implement it, anywhere in the codebase, including code written after this file, so the compiler cannot prove these two branches are exhaustive. That `else` branch is dead code today, but it's a real liability: if someone adds `class Triangle : Shape` next month, this `when` compiles unchanged and silently routes every triangle into `"Unknown shape"` — a real bug the compiler had every opportunity to catch and didn't.

## sealed class — A Hierarchy the Compiler Can See Completely

```kotlin
sealed class Shape

class Circle(val radius: Double) : Shape() {
    fun area() = Math.PI * radius * radius
}

class Square(val side: Double) : Shape() {
    fun area() = side * side
}

// NO else branch — and this still compiles, because sealed guarantees
// Circle and Square are the ONLY possible subtypes, forever, in this file.
fun describe(shape: Shape): String = when (shape) {
    is Circle -> "Circle with area ${shape.area()}"
    is Square -> "Square with area ${shape.area()}"
}

fun main() {
    println(describe(Circle(2.0)))
    println(describe(Square(3.0)))
}
```

```text
Circle with area 12.566370614359172
Square with area 9.0
```

**Walkthrough:** `sealed class Shape` declares that every direct subclass of `Shape` must be defined in the same file (as of modern Kotlin, the same compilation module) — no class anywhere else in the entire codebase can ever add a third subtype. Because of that closed, fully-known set, the `when` in `describe` needs no `else` branch at all: the compiler checks, at compile time, that `is Circle` and `is Square` together cover every possible `Shape`, and would refuse to compile if a third subtype existed without its own branch.

**CS lens:** This is exhaustiveness checking (first introduced in Level 9) at its strongest possible form. The interface version's `else` branch was a promise a human made and the compiler had to trust. The sealed-class version's missing `else` branch is a guarantee the *compiler* makes and enforces — add `class Triangle : Shape()` to this file, and every `when` over `Shape` anywhere in the codebase that lacks a `Triangle` branch stops compiling immediately, at the exact moment the gap is introduced, not sometime later when a triangle actually reaches that code at runtime.

```check
Why can a `when` over a sealed class leave out `else`?
- [x] All the subclasses have to be declared in the same package and module, so the compiler knows the complete list and can check that every one is handled :: Add a new subclass and every `when` that misses it stops compiling, which shows you every place to update.
- [ ] Sealed classes can't be subclassed at all :: They can, but only in that one place.
- [ ] `when` never needs `else` :: As an expression over an open type it does.
```

## Sealed Classes for Real State Machines

```kotlin
sealed class OrderState {
    object Placed : OrderState()
    object Paid : OrderState()
    object Shipped : OrderState()
    data class Cancelled(val reason: String) : OrderState()
}

fun describeState(state: OrderState): String = when (state) {
    is OrderState.Placed -> "Order placed, awaiting payment"
    is OrderState.Paid -> "Payment received, preparing to ship"
    is OrderState.Shipped -> "On its way!"
    is OrderState.Cancelled -> "Cancelled: ${state.reason}"
}

fun main() {
    println(describeState(OrderState.Placed))
    println(describeState(OrderState.Shipped))
    println(describeState(OrderState.Cancelled("Out of stock")))
}
```

```text
Order placed, awaiting payment
On its way!
Cancelled: Out of stock
```

**Walkthrough:** This is `java-architecture` Level 5's `OrderState` hierarchy, rebuilt in Kotlin: `object Placed`, `object Paid`, and `object Shipped` are singletons (Level 12) — states with no data of their own beyond which one they are — while `data class Cancelled(val reason: String)` carries extra information a plain object can't. The `when` in `describeState` can access `state.reason` directly inside the `is OrderState.Cancelled ->` branch, because Kotlin **smart-casts** `state` to the specific subtype that branch matched — inside that one branch, `state` genuinely has type `OrderState.Cancelled`, not the general `OrderState`, so its `reason` property is visible without any manual cast.

**SE lens:** This is a strictly stronger version of the exact pattern `java-architecture` built by hand with a plain `interface OrderState` and four separate top-level classes. That design was correct, but nothing in Java's type system stopped a fifth class from silently implementing `OrderState` elsewhere, or caught a `switch` that forgot to handle one of the four real states. `sealed class` closes both gaps at compile time, for free.

```check
A sealed subtype with no data, like `Success`, is usually written as an `object`. Why?
- [ ] Objects are faster to compare :: Speed isn't the reason.
- [x] With no data, every `Success` would be identical, so one shared instance is enough, and `when` can match it by identity :: Subtypes that carry data are `data class`es, one instance per value.
- [ ] A `data class` needs at least one property, so there's no other choice :: A `class` with no properties would work. An `object` just says "there is exactly one".
```

## Recognition

```text
Today: sealed class — a closed, compiler-verified hierarchy

Also recognized in: Rust's enum with data-carrying variants (arguably
sealed classes' closest relative — Rust's match is exhaustive over
exactly this shape), Swift's enum with associated values, Scala's sealed
trait (Kotlin's direct ancestor for this feature), and TypeScript's
discriminated unions, which recreate the same guarantee through a shared
"kind" field checked exhaustively, without true language-level sealing.
```

## Challenge: payment_result

The starter declares `sealed class PaymentResult` with three subtypes: `object Success`, `data class Declined(val reason: String)` and `data class NetworkError(val errorCode: Int)`. Write two functions, each a `when` with **no `else` branch**:

- `fun describeResult(result: PaymentResult): String` returns `"Payment succeeded"`, `"Payment declined: REASON"` or `"Network error (code CODE)"`;
- `fun shouldRetry(result: PaymentResult): Boolean`: only a network error with a code from 500 to 599 is worth retrying. A decline never is, and nor is a success.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`is PaymentResult.Declined -> "Payment declined: ${result.reason}"`: after `is`, `result` is smart-cast, so `reason` is available.
---
`PaymentResult.Success -> ...` with no `is`: an object is matched by itself.
---
`shouldRetry`: `is PaymentResult.NetworkError -> result.errorCode in 500..599`, and the other two branches are `false`.
```

```challenge
sealed class PaymentResult {
    object Success : PaymentResult()
    data class Declined(val reason: String) : PaymentResult()
    data class NetworkError(val errorCode: Int) : PaymentResult()
}

fun describeResult(result: PaymentResult): String = TODO("a when with no else")

fun shouldRetry(result: PaymentResult): Boolean = TODO()
```

```test
assert describeResult(PaymentResult.Success) == "Payment succeeded"
assert describeResult(PaymentResult.Declined("Insufficient funds")) == "Payment declined: Insufficient funds" && describeResult(PaymentResult.NetworkError(503)) == "Network error (code 503)"
assert shouldRetry(PaymentResult.NetworkError(503)) && shouldRetry(PaymentResult.NetworkError(500)) && shouldRetry(PaymentResult.NetworkError(599))
assert !shouldRetry(PaymentResult.NetworkError(404)) && !shouldRetry(PaymentResult.NetworkError(600)) && !shouldRetry(PaymentResult.Declined("x")) && !shouldRetry(PaymentResult.Success)
assert PaymentResult.Declined("x") == PaymentResult.Declined("x") && listOf(PaymentResult.Success, PaymentResult.NetworkError(1)).map { describeResult(it) } == listOf("Payment succeeded", "Network error (code 1)")
```

```solution
sealed class PaymentResult {
    object Success : PaymentResult()
    data class Declined(val reason: String) : PaymentResult()
    data class NetworkError(val errorCode: Int) : PaymentResult()
}

fun describeResult(result: PaymentResult): String = when (result) {
    PaymentResult.Success -> "Payment succeeded"
    is PaymentResult.Declined -> "Payment declined: ${result.reason}"
    is PaymentResult.NetworkError -> "Network error (code ${result.errorCode})"
}

fun shouldRetry(result: PaymentResult): Boolean = when (result) {
    PaymentResult.Success -> false
    is PaymentResult.Declined -> false
    is PaymentResult.NetworkError -> result.errorCode in 500..599
}
```

## Challenge: order_transitions

A state machine with sealed states and sealed events. The starter declares them:

- `OrderState`: `Placed`, `Paid(amount)`, `Shipped(tracking)`, `Cancelled`;
- `Event`: `Pay(amount)`, `Ship(tracking)`, `Cancel`.

Write `fun transition(state: OrderState, event: Event): OrderState`:

- `Placed` + `Pay` → `Paid` (an amount of 0 or less throws `IllegalArgumentException`); `Placed` + `Cancel` → `Cancelled`;
- `Paid` + `Ship` → `Shipped`; `Paid` + `Cancel` → `Cancelled`;
- every other combination throws `IllegalStateException`, with a message naming both, such as `"can't Ship when Placed"`.

States carry their own data, so a `Shipped` order's tracking number can't exist before it ships.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Nest the `when`s: `when (state) { OrderState.Placed -> when (event) { is Event.Pay -> ...; Event.Cancel -> ...; else -> refuse(state, event) } ... }`.
---
A small helper keeps the message in one place: `fun refuse(s: OrderState, e: Event): Nothing = throw IllegalStateException("can't ${name(e)} when ${name(s)}")`. Return type `Nothing` tells Kotlin it never returns.
---
`s::class.simpleName` gives `"Placed"` or `"Paid"`, without the data: a short name for the message.
```

```challenge
sealed class OrderState {
    object Placed : OrderState()
    data class Paid(val amount: Double) : OrderState()
    data class Shipped(val tracking: String) : OrderState()
    object Cancelled : OrderState()
}

sealed class Event {
    data class Pay(val amount: Double) : Event()
    data class Ship(val tracking: String) : Event()
    object Cancel : Event()
}

fun transition(state: OrderState, event: Event): OrderState = TODO()
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
fun msg(a: () -> Unit) = try { a(); "" } catch (e: IllegalStateException) { e.message ?: "" }
val paid = transition(OrderState.Placed, Event.Pay(12.5))
assert paid == OrderState.Paid(12.5) && transition(paid, Event.Ship("TRK1")) == OrderState.Shipped("TRK1")
assert transition(OrderState.Placed, Event.Cancel) == OrderState.Cancelled && transition(paid, Event.Cancel) == OrderState.Cancelled
assert msg { transition(OrderState.Placed, Event.Ship("X")) } == "can't Ship when Placed" && msg { transition(OrderState.Shipped("T"), Event.Cancel) } == "can't Cancel when Shipped"
assert throws(IllegalStateException::class.java) { transition(OrderState.Cancelled, Event.Pay(1.0)) } && throws(IllegalStateException::class.java) { transition(paid, Event.Pay(1.0)) }
assert throws(IllegalArgumentException::class.java) { transition(OrderState.Placed, Event.Pay(0.0)) }
```

```solution
sealed class OrderState {
    object Placed : OrderState()
    data class Paid(val amount: Double) : OrderState()
    data class Shipped(val tracking: String) : OrderState()
    object Cancelled : OrderState()
}

sealed class Event {
    data class Pay(val amount: Double) : Event()
    data class Ship(val tracking: String) : Event()
    object Cancel : Event()
}

fun refuse(s: OrderState, e: Event): Nothing =
    throw IllegalStateException("can't ${e::class.simpleName} when ${s::class.simpleName}")

fun transition(state: OrderState, event: Event): OrderState = when (state) {
    OrderState.Placed -> when (event) {
        is Event.Pay -> {
            require(event.amount > 0) { "amount must be positive" }
            OrderState.Paid(event.amount)
        }
        Event.Cancel -> OrderState.Cancelled
        else -> refuse(state, event)
    }
    is OrderState.Paid -> when (event) {
        is Event.Ship -> OrderState.Shipped(event.tracking)
        Event.Cancel -> OrderState.Cancelled
        else -> refuse(state, event)
    }
    is OrderState.Shipped, OrderState.Cancelled -> refuse(state, event)
}
```

## Challenge: parse_result

A sealed result type can replace exceptions for failures you expect. The starter declares `sealed class Parsed` with `data class Ok(val value: Int)` and `data class Error(val message: String, val position: Int)`. Write:

- `fun parseNumber(text: String): Parsed`: blank text is `Error("empty", 0)`; a character that isn't a digit is `Error("not a digit", i)`, where `i` is its position in the text; otherwise `Ok(value)`. Only plain digits count (no signs or spaces);
- `fun sumAll(texts: List<String>): Parsed`: `Ok(total)` when every text parses, otherwise the **first** error, returned without parsing the rest.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`for ((i, c) in text.withIndex()) if (!c.isDigit()) return Parsed.Error("not a digit", i)`.
---
After the loop, `return Parsed.Ok(text.toInt())`. Every character is a digit by then. (Very long numbers would overflow; leave that for later.)
---
`sumAll`: `var total = 0; for (t in texts) when (val r = parseNumber(t)) { is Parsed.Error -> return r; is Parsed.Ok -> total += r.value }; return Parsed.Ok(total)`.
```

```challenge
sealed class Parsed {
    data class Ok(val value: Int) : Parsed()
    data class Error(val message: String, val position: Int) : Parsed()
}

fun parseNumber(text: String): Parsed = TODO()

fun sumAll(texts: List<String>): Parsed = TODO()
```

```test
assert parseNumber("42") == Parsed.Ok(42) && parseNumber("007") == Parsed.Ok(7)
assert parseNumber("") == Parsed.Error("empty", 0) && parseNumber("  ") == Parsed.Error("empty", 0)
assert parseNumber("12a4") == Parsed.Error("not a digit", 2) && parseNumber("-5") == Parsed.Error("not a digit", 0) && parseNumber("1 ") == Parsed.Error("not a digit", 1)
assert sumAll(listOf("1", "2", "39")) == Parsed.Ok(42) && sumAll(listOf()) == Parsed.Ok(0)
assert sumAll(listOf("1", "x2", "", "3")) == Parsed.Error("not a digit", 0) && sumAll(listOf("5", "")) == Parsed.Error("empty", 0)
```

```solution
sealed class Parsed {
    data class Ok(val value: Int) : Parsed()
    data class Error(val message: String, val position: Int) : Parsed()
}

fun parseNumber(text: String): Parsed {
    if (text.isBlank()) return Parsed.Error("empty", 0)
    for ((i, c) in text.withIndex()) if (!c.isDigit()) return Parsed.Error("not a digit", i)
    return Parsed.Ok(text.toInt())
}

fun sumAll(texts: List<String>): Parsed {
    var total = 0
    for (t in texts) {
        when (val r = parseNumber(t)) {
            is Parsed.Error -> return r
            is Parsed.Ok -> total += r.value
        }
    }
    return Parsed.Ok(total)
}
```
