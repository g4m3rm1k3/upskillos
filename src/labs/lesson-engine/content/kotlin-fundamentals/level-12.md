---
series: kotlin-fundamentals
level: 12
title: Object Declarations & Companion Objects
lang: kotlin
---

# Object Declarations & Companion Objects

Java has no dedicated syntax for the Singleton pattern — `java-architecture`'s Level 7 spent real effort constructing one by hand (a private constructor, a static instance field, careful initialization). Java also has no true equivalent of `static` members living *on* a specific class in a way that's a real, referenceable object. Kotlin has direct syntax for both, and this lesson covers them together, since they share the same underlying mechanism: the `object` keyword.

## object — A Class With Exactly One Instance

```kotlin
object AppConfig {
    val appName = "OpenCalc"
    var maxRetries = 3

    fun describe(): String = "$appName (max retries: $maxRetries)"
}

fun main() {
    println(AppConfig.describe())

    AppConfig.maxRetries = 5
    println(AppConfig.describe())

    // There is no "new AppConfig()" anywhere — it isn't a class you instantiate,
    // it's already the one and only instance, by construction.
}
```

```text
OpenCalc (max retries: 3)
OpenCalc (max retries: 5)
```

**Walkthrough:** `object AppConfig { ... }` declares a **singleton** directly — `AppConfig` is simultaneously the name of the type and the name of its one and only instance. `AppConfig.describe()` calls a method on it exactly like a static method call in Java, but `describe()` is a real instance method (it could use `this`, override an interface, and so on) — it just happens to belong to an object that Kotlin guarantees is created exactly once, lazily, the first time it's actually referenced.

**SE lens:** This is `java-architecture`'s hand-built Singleton pattern (Level 7 of that series, in spirit — a private constructor, a static field holding the one instance, a public accessor), reduced to one keyword. Every hazard that pattern has to guard against by hand in Java — a second constructor call slipping through, unsafe lazy initialization under concurrent access — is guaranteed correct by the Kotlin compiler and the JVM's own class-loading mechanism, with no code written to enforce it.

```check
When is an `object` declaration's instance created?
- [x] Lazily, the first time the program uses it, and only once :: The JVM's class loading makes this thread-safe for free. That is the hand-written singleton boilerplate Java needed, gone.
- [ ] Every time it's mentioned :: There's exactly one instance; that's the point.
- [ ] When the program starts, before `main` :: It waits until first use.
```

## companion object — Members That Belong to the Type, Not an Instance

```kotlin
class User private constructor(val name: String, val id: Int) {

    companion object {
        private var nextId = 1

        // A FACTORY FUNCTION (Level 7 of java-architecture, recognized again here) —
        // the ONLY way to build a User, since the constructor itself is private.
        fun create(name: String): User {
            val user = User(name, nextId)
            nextId++
            return user
        }
    }
}

fun main() {
    val alice = User.create("Alice")
    val bob = User.create("Bob")

    println("${alice.name} has id ${alice.id}")
    println("${bob.name} has id ${bob.id}")
}
```

```text
Alice has id 1
Bob has id 2
```

**Walkthrough:** `companion object { ... }` inside `class User` declares members that belong to `User` the *type* itself, not to any individual `User` instance — called as `User.create(...)`, not `someUser.create(...)`. `private constructor(val name: String, val id: Int)` makes `User`'s own primary constructor inaccessible from outside the class entirely — the only way to build a `User` anywhere in the program is through `User.create(name)`, which assigns a real, auto-incrementing `id` that a caller could never supply correctly by hand. This is the exact **Factory Method** pattern `java-architecture` Level 7 built with a separate `OrderFactory` class — Kotlin's `companion object` lets the factory logic live directly inside the type it constructs, rather than in an external class.

**CS lens:** A `companion object` is not merely syntax sugar for Java's `static` — it's a real, singleton object (usable, if needed, as a value implementing an interface, or passed around like any other object), that Kotlin happens to let you call through the enclosing class's name for convenience (`User.create(...)` instead of the more verbose `User.Companion.create(...)`, which also still works). Every class gets **at most one** companion object, and it must be declared with the exact word `companion` for that special calling convenience to apply.

## Named Companion Objects and Constants

```kotlin
class MathHelper {
    companion object Constants {
        const val PI_APPROX = 3.14159
        const val E_APPROX = 2.71828
    }
}

fun main() {
    println(MathHelper.PI_APPROX)
    println(MathHelper.Constants.PI_APPROX)   // the explicit name still works too
}
```

```text
3.14159
3.14159
```

**Walkthrough:** `const val PI_APPROX = 3.14159` inside a companion object declares a genuine **compile-time constant** — `const` (only legal for `val`, only for primitive types and `String`, and only directly inside an `object` or at file top level) tells the compiler to inline the literal value everywhere it's used, exactly like Java's `static final` constants. `MathHelper.PI_APPROX` accesses it through the enclosing class's name directly; naming the companion object `Constants` explicitly (instead of leaving it anonymous) additionally allows the more verbose `MathHelper.Constants.PI_APPROX` form — rarely needed, but occasionally useful when a companion object itself needs to implement an interface under a specific, referenceable name.

```check
A singleton `object` holds a mutable counter. What's the catch when testing code that uses it?
- [ ] There is none :: State that lives for the whole program is the catch.
- [x] Every test shares the same instance, so one test's leftover state leaks into the next unless something resets it :: Global mutable state is why singletons are often passed in as an interface instead. This level's pool challenge needs a `reset()` for exactly this reason.
- [ ] Objects can't be used in tests :: They can; their state just persists.
```

## Recognition

```text
Today: object (singleton) and companion object (type-level members, factories)

Also recognized in: Scala's object keyword (Kotlin's most direct ancestor
for this exact syntax), Java's own static fields/methods and the
hand-written Singleton pattern from Level 7 of java-architecture (what
companion object and object both replace), and Swift's static members
combined with its own private init pattern for the same
factory-method-only-construction idea shown above.
```

## Challenge: connection_pool

Write `object ConnectionPool`, one pool for the whole program:

- `const val MAX = 5`;
- a private `var active = 0`;
- `fun acquire(): Int` increments `active` and returns the new count. When `active` is already `MAX` it throws `IllegalStateException` and the count stays at `MAX`;
- `fun release()` decrements `active`, but never below 0;
- `fun current(): Int`, and `fun reset()`, which sets the count back to 0 (for tests, which all share the one instance).

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`check(active < MAX) { "pool exhausted ($MAX connections)" }` throws `IllegalStateException` before anything changes.
---
`fun release() { if (active > 0) active-- }`.
---
`const val` must be a primitive or a `String` known at compile time, and it may only be declared at the top level or inside an `object` or companion.
```

```challenge
object ConnectionPool {
    const val MAX = 5
    private var active = 0

    fun acquire(): Int = TODO()

    fun release() {
        TODO()
    }

    fun current(): Int = active

    fun reset() {
        TODO()
    }
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert ConnectionPool.current() == 0 && ConnectionPool.MAX == 5
assert ConnectionPool.acquire() == 1 && ConnectionPool.acquire() == 2 && ConnectionPool.current() == 2
ConnectionPool.release(); repeat(4) { ConnectionPool.acquire() }
assert ConnectionPool.current() == 5 && throws(IllegalStateException::class.java) { ConnectionPool.acquire() } && ConnectionPool.current() == 5
ConnectionPool.reset(); ConnectionPool.release(); ConnectionPool.release()
assert ConnectionPool.current() == 0 && ConnectionPool.acquire() == 1
```

```solution
object ConnectionPool {
    const val MAX = 5
    private var active = 0

    fun acquire(): Int {
        check(active < MAX) { "pool exhausted ($MAX connections)" }
        active++
        return active
    }

    fun release() {
        if (active > 0) active--
    }

    fun current(): Int = active

    fun reset() {
        active = 0
    }
}
```

## Challenge: ticket_factory

A **factory function** in a companion object can do what a constructor can't: refuse, count, or choose. Write `class Ticket private constructor(val id: Int, val title: String)` with a `companion object` holding:

- a private `var nextId = 1`;
- `fun create(title: String): Ticket`, which trims the title, throws `IllegalArgumentException` if it's blank, and gives each new ticket the next id (1, 2, 3, …). A refused ticket uses no id;
- `fun issued(): Int`, how many tickets have been created.

The constructor is `private`, so `create` is the only way in: `Ticket.create("Bug")`, called on the class itself.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Inside the companion: `fun create(title: String): Ticket { val t = title.trim(); require(t.isNotEmpty()) { "title is required" }; return Ticket(nextId++, t) }`.
---
The companion is inside the class, so it can call the private constructor.
---
`fun issued() = nextId - 1`: no second counter to keep in step.
```

```challenge
class Ticket private constructor(val id: Int, val title: String) {
    companion object {
        // TODO
        fun create(title: String): Ticket = TODO()
        fun issued(): Int = TODO()
    }
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val a = Ticket.create("  Login bug "); val b = Ticket.create("Typo")
assert a.id == 1 && a.title == "Login bug" && b.id == 2 && Ticket.issued() == 2
assert throws(IllegalArgumentException::class.java) { Ticket.create("   ") } && Ticket.issued() == 2
assert Ticket.create("Crash").id == 3 && Ticket.issued() == 3
assert Ticket::class.java.declaredConstructors.all { java.lang.reflect.Modifier.isPrivate(it.modifiers) || it.isSynthetic }
```

```solution
class Ticket private constructor(val id: Int, val title: String) {
    companion object {
        private var nextId = 1

        fun create(title: String): Ticket {
            val t = title.trim()
            require(t.isNotEmpty()) { "title is required" }
            return Ticket(nextId++, t)
        }

        fun issued(): Int = nextId - 1
    }
}
```

## Challenge: temperature_factory

When the same type can be built from different units, named factory functions say which one you mean better than overloaded constructors can. Write `class Temperature private constructor(val kelvin: Double)` with:

- a companion object named `Factory`, containing `const val ABSOLUTE_ZERO_C = -273.15`, `fun fromCelsius(c: Double): Temperature` and `fun fromFahrenheit(f: Double): Temperature`. Either one throws `IllegalArgumentException` for a temperature below absolute zero;
- computed properties `celsius` and `fahrenheit`.

Inside, store kelvin only (`K = °C + 273.15`), so the three scales can never disagree.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`companion object Factory { ... }`. A named companion's members are still reached through the class: `Temperature.fromCelsius(...)`. `Temperature.Factory.fromCelsius(...)` also works.
---
`fun fromCelsius(c: Double): Temperature { require(c >= ABSOLUTE_ZERO_C) { "below absolute zero" }; return Temperature(c + 273.15) }`. `fromFahrenheit` converts to Celsius and calls `fromCelsius`.
---
`val celsius get() = kelvin - 273.15`, and `val fahrenheit get() = celsius * 9 / 5 + 32`.
```

```challenge
class Temperature private constructor(val kelvin: Double) {
    companion object Factory {
        const val ABSOLUTE_ZERO_C = -273.15

        fun fromCelsius(c: Double): Temperature = TODO()

        fun fromFahrenheit(f: Double): Temperature = TODO()
    }

    val celsius: Double
        get() = TODO()

    val fahrenheit: Double
        get() = TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
fun near(a: Double, b: Double) = kotlin.math.abs(a - b) < 1e-9
assert near(Temperature.fromCelsius(0.0).kelvin, 273.15) && near(Temperature.fromCelsius(100.0).fahrenheit, 212.0)
assert near(Temperature.Factory.fromFahrenheit(32.0).celsius, 0.0) && near(Temperature.fromFahrenheit(-40.0).celsius, -40.0)
assert Temperature.ABSOLUTE_ZERO_C == -273.15 && near(Temperature.fromCelsius(-273.15).kelvin, 0.0)
assert throws(IllegalArgumentException::class.java) { Temperature.fromCelsius(-274.0) } && throws(IllegalArgumentException::class.java) { Temperature.fromFahrenheit(-460.0) }
```

```solution
class Temperature private constructor(val kelvin: Double) {
    companion object Factory {
        const val ABSOLUTE_ZERO_C = -273.15

        fun fromCelsius(c: Double): Temperature {
            require(c >= ABSOLUTE_ZERO_C) { "below absolute zero: $c" }
            return Temperature(c + 273.15)
        }

        fun fromFahrenheit(f: Double): Temperature = fromCelsius((f - 32) * 5 / 9)
    }

    val celsius: Double
        get() = kelvin - 273.15

    val fahrenheit: Double
        get() = celsius * 9 / 5 + 32
}
```
