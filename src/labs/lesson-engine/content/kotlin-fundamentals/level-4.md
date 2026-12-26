---
series: kotlin-fundamentals
level: 4
title: Classes & Properties
lang: kotlin
---

# Classes & Properties

Java splits an object's data into two things you write separately: private fields, and public getter/setter methods that expose them (`getName()`, `setName(String name)`). Kotlin merges them into one concept — a **property** — declared once, with the getter and setter generated automatically unless you need to customize them. This lesson covers class declaration, constructors, and properties the Kotlin way.

## The Old Way, in Java, for Comparison

```text
// Java — a typical class with two fields needs this much code just for access:
class Person {
    private String name;
    private int age;

    public Person(String name, int age) {
        this.name = name;
        this.age = age;
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public int getAge() { return age; }
    public void setAge(int age) { this.age = age; }
}
```

That is fourteen lines to expose two fields with ordinary get/set access. Kotlin's equivalent is next.

## The Primary Constructor

```kotlin
class Person(val name: String, var age: Int)

fun main() {
    val alice = Person("Alice", 30)
    println("${alice.name} is ${alice.age}")

    alice.age = 31   // var property — reassignable
    println("${alice.name} is now ${alice.age}")
}
```

```text
Alice is 30
Alice is now 31
```

**Walkthrough:** `class Person(val name: String, var age: Int)` declares an entire class — including its constructor and both its properties — on one line. `val name: String` inside the parentheses is a **primary constructor parameter that is also a property**: writing `val` or `var` right there, in the parameter list, tells Kotlin "store this as a real property on every `Person`, readable as `alice.name`, not just a constructor argument that disappears once the object is built." `name` uses `val` (never reassignable after construction, matching Level 0's rule) while `age` uses `var` (reassignable, as `alice.age = 31` shows). `alice.name` and `alice.age` read like direct field access, but they are actually calling generated getter methods behind the scenes — Kotlin just never makes you write `getName()` or see that it's happening.

**CS lens:** This is exactly the same **encapsulation** idea from `java-architecture`'s `OrderRepository` (Level 2 of that series: hide the representation, expose it only through methods) — Kotlin just generates the getter/setter methods for you by default, instead of requiring you to hand-write `private String name; public String getName() { return name; }` every time. The encapsulation is still real and still there; the boilerplate to get it is gone.

```check
`class Person(val name: String, age: Int)`. Which of these can code outside the class read?
- [x] `name` only: `val` in the primary constructor makes a property, while a bare `age` is only a constructor parameter :: A plain parameter can be used in `init` blocks and property initialisers, but it isn't stored as a property.
- [ ] Both :: Without `val` or `var`, `age` isn't a property at all.
- [ ] Neither :: `val name` is a public read-only property.
```

## Custom Getters and Setters

```kotlin
class Rectangle(val width: Double, val height: Double) {
    val area: Double
        get() = width * height   // computed every time area is read — not stored

    val isSquare: Boolean
        get() = width == height
}

fun main() {
    val rect = Rectangle(4.0, 5.0)
    println("Area: ${rect.area}, square: ${rect.isSquare}")

    val square = Rectangle(3.0, 3.0)
    println("Area: ${square.area}, square: ${square.isSquare}")
}
```

```text
Area: 20.0, square: false
Area: 9.0, square: true
```

**Walkthrough:** `val area: Double` with `get() = width * height` on the next line is a property with a **custom getter** — there is no backing field storing `area` anywhere; every time code reads `rect.area`, the getter recomputes `width * height` fresh, from the current values of `width` and `height`. This looks like a stored field from the outside (`rect.area`, no parentheses, no method-call syntax) but behaves like a method that recalculates on every access — the caller can't tell the difference, and doesn't need to.

**SE lens:** This is the same principle Level 0's `OrderService.calculateTotal` in `java-architecture` embodied with an ordinary method — deriving a value from other data rather than storing and risking it going stale — except Kotlin's property syntax lets that derived value be *read* exactly like stored data (`rect.area`, not `rect.calculateArea()`), which keeps call sites clean while still guaranteeing `area` can never drift out of sync with `width` and `height`, because it's never actually stored at all.

## Secondary Constructors and init Blocks

```kotlin
class Order(val customerEmail: String, val total: Double) {
    val isLargeOrder: Boolean

    // init runs immediately after the primary constructor's parameters are set —
    // for validation, or computing a property that depends on more than one parameter.
    init {
        require(total > 0) { "Order total must be positive" }
        isLargeOrder = total > 100.0
        println("Created order for $customerEmail")
    }
}

fun main() {
    val order = Order("alice@example.com", 150.0)
    println("Large order: ${order.isLargeOrder}")

    try {
        Order("bob@example.com", -10.0)
    } catch (e: IllegalArgumentException) {
        println("Rejected: ${e.message}")
    }
}
```

```text
Created order for alice@example.com
Large order: true
Rejected: Order total must be positive
```

**Walkthrough:** `init { ... }` is an **initializer block** — code that runs as part of constructing the object, right where it appears relative to any property declarations before or after it. `require(total > 0) { "..." }` is a standard-library function: if its condition is `false`, it throws `IllegalArgumentException` with the given message — this is Kotlin's idiomatic replacement for Java's `if (total <= 0) throw new IllegalArgumentException(...)` guard clause from `java-architecture` Level 0, expressed as one line instead of two. `isLargeOrder` is declared without an initial value on its own line, then assigned inside `init` — legal because Kotlin only requires every `val` be assigned exactly once before the constructor finishes, not necessarily at the point of declaration.

```check
`val area: Double get() = width * height`, compared with `val area = width * height`. What's the difference?
- [ ] None :: They differ in when the multiplication runs.
- [x] The getter recalculates on every read, so it stays right if `width` changes; the initialiser calculates once, when the object is built :: For a value worked out from mutable state, use a getter so it can never go stale.
- [ ] The getter version can be reassigned :: Both are `val`s; neither can be assigned from outside.
```

## Recognition

```text
Today: properties (val/var with generated accessors), custom getters, init blocks

Also recognized in: C#'s auto-implemented properties (public string Name
{ get; set; } — the same fused field+accessor idea, Kotlin's clear
ancestor here), Swift's computed properties (var area: Double { return
width * height } — nearly identical syntax), and Python's @property
decorator, which retrofits the same "looks like a field, runs like a
method" behavior onto a language that didn't have it from the start.
```

## Challenge: bank_account

Write `class BankAccount(val owner: String, initialBalance: Double)` with:

- a property `balance` that anyone can read but only the class can change: `var balance: Double = 0.0` followed by `private set` on the next line. An `init` block sets it from `initialBalance` and throws `IllegalArgumentException` if that is negative;
- a computed property `isEmpty: Boolean` that is `true` when the balance is `0.0`;
- `fun deposit(amount: Double)`, which throws `IllegalArgumentException` when `amount` is 0 or less;
- `fun withdraw(amount: Double)`, which throws `IllegalArgumentException` for an amount of 0 or less, and `IllegalStateException` when the balance can't cover it. In both cases the balance doesn't change.

`require(...)` throws `IllegalArgumentException`; `check(...)` throws `IllegalStateException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`init { require(initialBalance >= 0) { "opening balance can't be negative" }; balance = initialBalance }`.
---
`val isEmpty: Boolean get() = balance == 0.0` recalculates on every read.
---
`withdraw`: `require(amount > 0)`, then `check(amount <= balance) { "insufficient funds" }`, then `balance -= amount`. Checking before changing anything keeps the balance untouched on failure.
```

```challenge
class BankAccount(val owner: String, initialBalance: Double) {
    var balance: Double = 0.0
        private set

    init {
        // TODO
    }

    val isEmpty: Boolean
        get() = TODO()

    fun deposit(amount: Double) {
        TODO()
    }

    fun withdraw(amount: Double) {
        TODO()
    }
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val account = BankAccount("Alice", 100.0)
assert account.balance == 100.0 && !account.isEmpty && account.owner == "Alice"
account.deposit(50.0); account.withdraw(30.0)
assert account.balance == 120.0
assert throws(IllegalStateException::class.java) { account.withdraw(500.0) } && account.balance == 120.0
assert throws(IllegalArgumentException::class.java) { account.deposit(0.0) } && throws(IllegalArgumentException::class.java) { account.withdraw(-5.0) } && account.balance == 120.0
assert throws(IllegalArgumentException::class.java) { BankAccount("Bob", -10.0) } && BankAccount("Cy", 0.0).isEmpty
account.withdraw(120.0)
assert account.isEmpty && account.balance == 0.0
```

```solution
class BankAccount(val owner: String, initialBalance: Double) {
    var balance: Double = 0.0
        private set

    init {
        require(initialBalance >= 0) { "opening balance can't be negative" }
        balance = initialBalance
    }

    val isEmpty: Boolean
        get() = balance == 0.0

    fun deposit(amount: Double) {
        require(amount > 0) { "deposit must be positive" }
        balance += amount
    }

    fun withdraw(amount: Double) {
        require(amount > 0) { "withdrawal must be positive" }
        check(amount <= balance) { "insufficient funds" }
        balance -= amount
    }
}
```

## Challenge: temperature

A custom setter can guard a property, and a computed property can have a setter too. Write `class Temperature(celsius: Double)`:

- `var celsius: Double`, whose setter throws `IllegalArgumentException` for anything below absolute zero, `-273.15`. The constructor's value goes through the same setter, so a bad starting value is refused too;
- `var fahrenheit: Double`, computed, with no stored value of its own: reading it gives `celsius * 9 / 5 + 32`, and assigning it sets `celsius` from the converted value, so the same rule applies.

Inside a setter, the stored value is called `field`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`var celsius: Double = 0.0` then on the next lines `set(value) { require(value >= -273.15) { "below absolute zero" }; field = value }`.
---
To make the constructor's value go through the setter, assign it in `init { this.celsius = celsius }`. An initialiser such as `= celsius` would skip the setter.
---
`var fahrenheit: Double get() = celsius * 9 / 5 + 32 set(value) { celsius = (value - 32) * 5 / 9 }`. Assigning `celsius` here runs its guarded setter.
```

```challenge
class Temperature(celsius: Double) {
    var celsius: Double = 0.0
        // TODO: a setter that refuses values below -273.15

    init {
        // TODO
    }

    var fahrenheit: Double
        get() = TODO()
        set(value) { TODO() }
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
fun near(a: Double, b: Double) = kotlin.math.abs(a - b) < 1e-9
val t = Temperature(100.0)
assert near(t.fahrenheit, 212.0) && near(Temperature(-40.0).fahrenheit, -40.0)
t.fahrenheit = 32.0
assert near(t.celsius, 0.0)
assert throws(IllegalArgumentException::class.java) { t.celsius = -300.0 } && near(t.celsius, 0.0)
assert throws(IllegalArgumentException::class.java) { t.fahrenheit = -500.0 } && near(t.celsius, 0.0)
assert throws(IllegalArgumentException::class.java) { Temperature(-273.16) } && near(Temperature(-273.15).celsius, -273.15)
```

```solution
class Temperature(celsius: Double) {
    var celsius: Double = 0.0
        set(value) {
            require(value >= -273.15) { "below absolute zero: $value" }
            field = value
        }

    init {
        this.celsius = celsius
    }

    var fahrenheit: Double
        get() = celsius * 9 / 5 + 32
        set(value) {
            celsius = (value - 32) * 5 / 9
        }
}
```

## Challenge: rectangle

Write `class Rectangle(val width: Double, val height: Double)`:

- an `init` block that throws `IllegalArgumentException` unless both sides are greater than 0;
- a secondary constructor `constructor(side: Double)` for squares, which hands over to the primary constructor (so the same check runs);
- computed properties `area`, `perimeter` and `isSquare`;
- `fun scaled(factor: Double): Rectangle`, which returns a new rectangle and leaves this one unchanged.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A secondary constructor must call the primary one: `constructor(side: Double) : this(side, side)`.
---
`init { require(width > 0 && height > 0) { "sides must be positive" } }` runs for both constructors.
---
`val area: Double get() = width * height`, and `fun scaled(factor: Double) = Rectangle(width * factor, height * factor)`. A factor of 0 or less is then refused by `init`.
```

```challenge
class Rectangle(val width: Double, val height: Double) {
    init {
        // TODO: both sides must be positive
    }

    constructor(side: Double) : this(0.0, 0.0) // TODO: pass the side on as both width and height

    val area: Double
        get() = TODO()

    val perimeter: Double
        get() = TODO()

    val isSquare: Boolean
        get() = TODO()

    fun scaled(factor: Double): Rectangle = TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val r = Rectangle(3.0, 4.0)
assert r.area == 12.0 && r.perimeter == 14.0 && !r.isSquare
val sq = Rectangle(5.0)
assert sq.width == 5.0 && sq.height == 5.0 && sq.isSquare && sq.area == 25.0
val big = r.scaled(2.0)
assert big.width == 6.0 && big.area == 48.0 && r.width == 3.0
assert throws(IllegalArgumentException::class.java) { Rectangle(0.0, 2.0) } && throws(IllegalArgumentException::class.java) { Rectangle(-1.0) } && throws(IllegalArgumentException::class.java) { r.scaled(0.0) }
```

```solution
class Rectangle(val width: Double, val height: Double) {
    init {
        require(width > 0 && height > 0) { "sides must be positive" }
    }

    constructor(side: Double) : this(side, side)

    val area: Double
        get() = width * height

    val perimeter: Double
        get() = 2 * (width + height)

    val isSquare: Boolean
        get() = width == height

    fun scaled(factor: Double): Rectangle = Rectangle(width * factor, height * factor)
}
```
