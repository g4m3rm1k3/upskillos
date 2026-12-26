---
series: kotlin-fundamentals
level: 18
title: Operator Overloading
lang: kotlin
---

# Operator Overloading

`java-fundamentals` Level 0 mentioned, in passing, that Java hard-codes `+` for string concatenation as a special case the language itself controls — ordinary Java classes cannot define what `+` means for their own instances at all. Kotlin opens that door, in a controlled, explicit way: a small set of specifically-named functions, marked with the `operator` keyword, let your own types respond to `+`, `-`, `*`, `==`, `[]`, and more.

## Defining + for a Custom Type

```kotlin
data class Point(val x: Int, val y: Int) {
    operator fun plus(other: Point): Point {
        return Point(x + other.x, y + other.y)
    }
}

fun main() {
    val a = Point(1, 2)
    val b = Point(3, 4)

    val c = a + b
    println(c)
}
```

```text
Point(x=4, y=6)
```

**Walkthrough:** `operator fun plus(other: Point): Point` defines what `+` means between two `Point`s — the `operator` keyword is required; without it, this would just be an ordinary method named `plus`, callable only as `a.plus(b)`, not through `+` at all. `a + b` is exactly equivalent to `a.plus(b)` — the compiler translates the operator syntax into that method call directly, at compile time, with zero runtime overhead beyond an ordinary function call.

**CS lens:** This is **operator overloading**: giving an existing operator symbol new meaning for a specific type, decided by that type's own author. Kotlin restricts this to a small, fixed set of operator names (`plus`, `minus`, `times`, `div`, `compareTo`, `equals`, `get`, `set`, and a handful more) — you cannot invent an entirely new operator symbol, only redefine what the existing ones mean for your own types. This is deliberately more conservative than C++'s operator overloading (which allows overloading nearly any operator, including ones like `->` and `()`, and has a long history of being used to write genuinely confusing code) — Kotlin's smaller, fixed vocabulary keeps `+` recognizable as "combine these two things" no matter which type defines it.

```check
What does `a + b` compile to when `a` is a `Vector2D`?
- [x] A call to `a.plus(b)`. The `operator` modifier on `plus` is what allows the `+` spelling :: Each operator symbol maps to one fixed function name: `minus`, `times`, `div`, `get`, `contains`, `compareTo` and so on.
- [ ] Field-by-field addition, done automatically :: Nothing is automatic; you write `plus`.
- [ ] A compile error, since `+` is only for numbers :: Any type can define `plus`.
```

## A Small Vocabulary of Operators

```kotlin
data class Money(val cents: Int) {
    operator fun plus(other: Money) = Money(cents + other.cents)
    operator fun minus(other: Money) = Money(cents - other.cents)
    operator fun times(factor: Int) = Money(cents * factor)
    operator fun compareTo(other: Money) = cents.compareTo(other.cents)

    override fun toString() = "$${cents / 100}.${(cents % 100).toString().padStart(2, '0')}"
}

fun main() {
    val price = Money(1999)      // $19.99
    val tax = Money(160)          // $1.60
    val total = price + tax

    println(total)
    println(price * 3)
    println(price > tax)
}
```

```text
$21.59
$59.97
true
```

**Walkthrough:** `operator fun compareTo(other: Money): Int` — returning negative/zero/positive, exactly like Java's own `Comparable.compareTo` — is what makes `price > tax` legal: Kotlin translates every comparison operator (`<`, `>`, `<=`, `>=`) into a call to `compareTo`, checking the sign of the result. `price * 3` calls the `times` operator, computing `1999 * 3 = 5997` cents, formatted as `$59.97`. `total`'s `1999 + 160 = 2159` cents formats as `$21.59` — `padStart(2, '0')` is what correctly keeps a remainder like `5` cents printing as `.05` rather than `.5`, which would silently misrepresent the amount.

**SE lens:** The `Money` class shows operator overloading's real value: `price + tax` reads immediately as "add these two amounts," while `price.plus(tax)` — though functionally identical — reads like an API call rather than the arithmetic it actually represents. This readability gain is exactly why operator overloading exists as a controlled feature rather than being banned outright (as some languages, including Go, choose to do): used for types that genuinely behave like numbers or collections, it makes code read the way the domain itself is naturally described.

## Indexed Access with get and set

```kotlin
class Grid(private val width: Int, private val height: Int) {
    private val cells = IntArray(width * height)

    operator fun get(x: Int, y: Int): Int = cells[y * width + x]
    operator fun set(x: Int, y: Int, value: Int) {
        cells[y * width + x] = value
    }
}

fun main() {
    val grid = Grid(3, 3)
    grid[1, 1] = 5     // calls set(1, 1, 5)
    grid[0, 0] = 9

    println(grid[1, 1])   // calls get(1, 1)
    println(grid[0, 0])
    println(grid[2, 2])
}
```

```text
5
9
0
```

**Walkthrough:** `operator fun get(x: Int, y: Int): Int` and `operator fun set(x: Int, y: Int, value: Int)` let `Grid` support `[ ]` indexing with **two** arguments, not just one — `grid[1, 1] = 5` calls `set(1, 1, 5)`; `grid[1, 1]` (read, not assigned) calls `get(1, 1)`. This is the exact same mechanism that makes `list[0]` work on Kotlin's own `List` and `map["key"]` work on `Map` (both from Level 6) — those aren't special-cased by the compiler at all; `List` and `Map` are ordinary classes (well, interfaces) that simply define `get` (and, for mutable variants, `set`) themselves, using precisely this feature.

```check
`2.0 * v`, where `v` is a `Vector2D` with `operator fun times(scalar: Double)`. Does it compile?
- [ ] Yes: multiplication works in either order :: Kotlin looks for `times` on the left operand, a `Double`.
- [x] Only if there is also `operator fun Double.times(v: Vector2D)`, an extension on `Double` :: Operator functions belong to the left-hand side, so scalar-first needs its own extension. One of this level's challenges adds it.
- [ ] No, and it can't be made to :: An extension operator on `Double` makes it work.
```

## Recognition

```text
Today: operator overloading — plus, minus, times, compareTo, get, set

Also recognized in: C++'s operator+ and friends (Kotlin's most direct,
if more restrained, ancestor), Python's __add__/__eq__/__getitem__ dunder
methods (the same idea, different naming convention), Swift's static func
+ (Type, Type) -> Type, and C#'s public static operator + — all
languages that let user-defined types participate in the same operator
syntax built-in numeric types already enjoy.
```

## Challenge: vector2d

Write `data class Vector2D(val x: Double, val y: Double)` with operators:

- `plus` and `minus` with another vector, and `times` with a `Double` (`v * 2.0`);
- `unaryMinus` (`-v`, the vector pointing the opposite way);
- `fun magnitude(): Double`, the length `sqrt(x*x + y*y)`.

Outside the class, add `operator fun Double.times(v: Vector2D): Vector2D`, so `2.0 * v` works too.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`operator fun plus(other: Vector2D) = Vector2D(x + other.x, y + other.y)`.
---
`operator fun unaryMinus() = Vector2D(-x, -y)`. `kotlin.math.sqrt(x * x + y * y)` gives the length.
---
`operator fun Double.times(v: Vector2D) = v * this`. It reuses the member `times`, so there's only one formula.
```

```challenge
import kotlin.math.sqrt

data class Vector2D(val x: Double, val y: Double) {
    operator fun plus(other: Vector2D): Vector2D = TODO()
    operator fun minus(other: Vector2D): Vector2D = TODO()
    operator fun times(scalar: Double): Vector2D = TODO()
    operator fun unaryMinus(): Vector2D = TODO()
    fun magnitude(): Double = TODO()
}

operator fun Double.times(v: Vector2D): Vector2D = TODO()
```

```test
val a = Vector2D(1.0, 2.0); val b = Vector2D(3.0, 4.0)
assert a + b == Vector2D(4.0, 6.0) && b - a == Vector2D(2.0, 2.0) && a - b == Vector2D(-2.0, -2.0)
assert a * 2.0 == Vector2D(2.0, 4.0) && 3.0 * a == Vector2D(3.0, 6.0) && -a == Vector2D(-1.0, -2.0)
assert b.magnitude() == 5.0 && Vector2D(0.0, 0.0).magnitude() == 0.0 && (-b).magnitude() == 5.0
var p = Vector2D(0.0, 0.0); p += a; p += a
assert p == Vector2D(2.0, 4.0) && a == Vector2D(1.0, 2.0)
```

```solution
import kotlin.math.sqrt

data class Vector2D(val x: Double, val y: Double) {
    operator fun plus(other: Vector2D): Vector2D = Vector2D(x + other.x, y + other.y)
    operator fun minus(other: Vector2D): Vector2D = Vector2D(x - other.x, y - other.y)
    operator fun times(scalar: Double): Vector2D = Vector2D(x * scalar, y * scalar)
    operator fun unaryMinus(): Vector2D = Vector2D(-x, -y)
    fun magnitude(): Double = sqrt(x * x + y * y)
}

operator fun Double.times(v: Vector2D): Vector2D = v * this
```

## Challenge: grid

`get` and `set` operators give your own class square-bracket access, even with two indices. Write `class Grid(val rows: Int, val cols: Int)` holding `Int`s, all 0 at the start:

- `operator fun get(r: Int, c: Int): Int` and `operator fun set(r: Int, c: Int, value: Int)`, so `grid[1, 2] = 5` works. An index outside the grid throws `IndexOutOfBoundsException` with a message such as `"(3, 0) is outside a 3x4 grid"`;
- `operator fun contains(value: Int): Boolean`, so `5 in grid` works;
- `fun rowSums(): List<Int>`.

The constructor throws `IllegalArgumentException` unless both sizes are at least 1.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Store the cells in one flat array: `private val cells = IntArray(rows * cols)`. Cell `(r, c)` is at index `r * cols + c`.
---
A private `fun index(r: Int, c: Int): Int` checks `r in 0 until rows && c in 0 until cols` and throws otherwise. Both `get` and `set` use it. A flat array would accept `(0, 5)` in a 3x4 grid without complaint, landing in the next row, so the check matters.
---
`contains` is `value in cells`, and `rowSums` is `(0 until rows).map { r -> (0 until cols).sumOf { c -> this[r, c] } }`.
```

```challenge
class Grid(val rows: Int, val cols: Int) {
    // TODO

    operator fun get(r: Int, c: Int): Int = TODO()

    operator fun set(r: Int, c: Int, value: Int) {
        TODO()
    }

    operator fun contains(value: Int): Boolean = TODO()

    fun rowSums(): List<Int> = TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
fun msg(a: () -> Unit) = try { a(); "" } catch (e: IndexOutOfBoundsException) { e.message ?: "" }
val g = Grid(3, 4)
g[1, 2] = 5; g[2, 3] = 7; g[0, 0] = 1
assert g[1, 2] == 5 && g[2, 3] == 7 && g[0, 1] == 0 && 5 in g && 9 !in g
assert g.rowSums() == listOf(1, 5, 7)
assert msg { g[3, 0] } == "(3, 0) is outside a 3x4 grid" && msg { g[0, 4] = 1 } == "(0, 4) is outside a 3x4 grid" && msg { g[-1, 0] } != ""
assert throws(IllegalArgumentException::class.java) { Grid(0, 3) } && Grid(1, 1)[0, 0] == 0
```

```solution
class Grid(val rows: Int, val cols: Int) {
    init {
        require(rows >= 1 && cols >= 1) { "a grid needs at least one row and column" }
    }

    private val cells = IntArray(rows * cols)

    private fun index(r: Int, c: Int): Int {
        if (r !in 0 until rows || c !in 0 until cols) throw IndexOutOfBoundsException("($r, $c) is outside a ${rows}x$cols grid")
        return r * cols + c
    }

    operator fun get(r: Int, c: Int): Int = cells[index(r, c)]

    operator fun set(r: Int, c: Int, value: Int) {
        cells[index(r, c)] = value
    }

    operator fun contains(value: Int): Boolean = value in cells

    fun rowSums(): List<Int> = (0 until rows).map { r -> (0 until cols).sumOf { c -> this[r, c] } }
}
```

## Challenge: money_operators

Write `data class Money(val cents: Long) : Comparable<Money>` with:

- `plus` and `minus` with another `Money`, and `times` with an `Int`;
- `compareTo`, so `<`, `>`, `maxOf` and sorting work on money;
- `operator fun div(parts: Int): List<Money>`, which splits an amount **fairly**: the parts add up to exactly the original amount, and any leftover cents go one each to the first parts. `Money(100) / 3` is `[34, 33, 33]`. Fewer than 1 part throws `IllegalArgumentException`;
- `toString()` giving `"$1.05"` (amounts are 0 or more here).

Splitting money with `Double` division would give `33.333…` three times and lose a cent.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`override fun compareTo(other: Money) = cents.compareTo(other.cents)`.
---
`div`: `val base = cents / parts; val extra = (cents % parts).toInt(); return List(parts) { i -> Money(base + if (i < extra) 1 else 0) }`.
---
`toString`: `"$" + (cents / 100) + "." + (cents % 100).toString().padStart(2, '0')`.
```

```challenge
data class Money(val cents: Long) : Comparable<Money> {
    operator fun plus(other: Money): Money = TODO()
    operator fun minus(other: Money): Money = TODO()
    operator fun times(n: Int): Money = TODO()
    override fun compareTo(other: Money): Int = TODO()
    operator fun div(parts: Int): List<Money> = TODO()
    override fun toString(): String = TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert Money(150) + Money(75) == Money(225) && Money(150) - Money(50) == Money(100) && Money(125) * 4 == Money(500)
assert Money(100) / 3 == listOf(Money(34), Money(33), Money(33)) && Money(101) / 2 == listOf(Money(51), Money(50)) && Money(5) / 5 == List(5) { Money(1) }
assert (Money(1000) / 7).sumOf { it.cents } == 1000L && Money(2) / 3 == listOf(Money(1), Money(1), Money(0))
assert Money(5) < Money(7) && maxOf(Money(3), Money(9)) == Money(9) && listOf(Money(30), Money(10)).sorted() == listOf(Money(10), Money(30))
assert Money(105).toString() == "$1.05" && "${Money(7)}" == "$0.07" && throws(IllegalArgumentException::class.java) { Money(10) / 0 }
```

```solution
data class Money(val cents: Long) : Comparable<Money> {
    operator fun plus(other: Money): Money = Money(cents + other.cents)
    operator fun minus(other: Money): Money = Money(cents - other.cents)
    operator fun times(n: Int): Money = Money(cents * n)
    override fun compareTo(other: Money): Int = cents.compareTo(other.cents)

    operator fun div(parts: Int): List<Money> {
        require(parts >= 1) { "split into at least one part" }
        val base = cents / parts
        val extra = (cents % parts).toInt()
        return List(parts) { i -> Money(base + if (i < extra) 1 else 0) }
    }

    override fun toString(): String = "$" + (cents / 100) + "." + (cents % 100).toString().padStart(2, '0')
}
```
