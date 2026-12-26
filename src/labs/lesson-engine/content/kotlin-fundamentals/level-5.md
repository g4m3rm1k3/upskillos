---
series: kotlin-fundamentals
level: 5
title: Data Classes
lang: kotlin
---

# Data Classes

`java-fundamentals` Level 18 spent a full lesson on `equals()`, `hashCode()`, and `toString()` — three methods every Java class needs for correct behavior in collections and debugging, and three methods Java makes you override by hand, correctly, every single time. Kotlin's **data class** generates all three automatically from a class's constructor properties, plus one more method Java has no equivalent for at all: `copy()`.

## The Problem, Restated in Kotlin

```kotlin
class Point(val x: Int, val y: Int)

fun main() {
    val p1 = Point(3, 4)
    val p2 = Point(3, 4)

    println(p1 == p2)                       // false! == calls equals(), and ordinary classes don't override it
    println(p1.toString().contains("Point@"))    // true — the default toString() is just the class name plus a hash code, such as Point@1b6d3586
}
```

```text
false
true
```

**Walkthrough:** `p1 == p2` prints `false` even though `p1` and `p2` hold identical `x` and `y` values, because Kotlin's `==` calls `equals()` — same as Java's `.equals()` — and an ordinary `class` with no overridden `equals()` inherits the default: two objects are equal only if they are the exact same object in memory (**reference equality**), not merely holding the same data (**structural equality**). `p1.toString()` similarly inherits an unhelpful default — a string that looks like `Point@1b6d3586`, the class name followed by an `@` and a memory-address-derived hash — the second `println` here just checks that it *contains* `"Point@"` rather than printing the address itself, since that hash is different on every single run and isn't something a lesson can show as fixed, predictable output.

## data class — All Three, Generated

```kotlin
data class Point(val x: Int, val y: Int)

fun main() {
    val p1 = Point(3, 4)
    val p2 = Point(3, 4)

    println(p1 == p2)   // true — structural equality, generated automatically
    println(p1)          // Point(x=3, y=4) — a real, readable toString()
}
```

```text
true
Point(x=3, y=4)
```

**Walkthrough:** Adding the single word `data` before `class` changes everything: `p1 == p2` is now `true`, because the compiler generated a real `equals()` that compares every constructor property (`x` and `y`) for equality. `println(p1)` now prints `Point(x=3, y=4)` — a real, generated `toString()` listing every property by name. Nothing else about the class changed; `data class Point(val x: Int, val y: Int)` is still exactly one line.

**CS lens:** This is **structural equality versus reference equality**, made the *default* for data classes specifically because most real data-holding objects — a coordinate, a user record, an order line — should be compared by their content, not their identity. `java-fundamentals` Level 18 taught you to write this by hand: a correct `equals()` compares every field with matching types and handles `null` safely; a correct `hashCode()` combines the same fields consistently (so that equal objects always hash identically, which every `HashMap` and `HashSet` depends on internally). `data class` generates both from the constructor's properties automatically, and generates them *correctly* — no risk of the classic Java bug where `equals()` is overridden but `hashCode()` is accidentally left as the default, silently breaking every `HashMap` that ever stores the object.

```check
`data class User(val name: String) { var loginCount = 0 }`. Two users are both named "Ada", but have different `loginCount`s. Are they `==`?
- [x] Yes: only the properties in the primary constructor take part in `equals`, `hashCode`, `toString` and `copy` :: Anything declared in the class body is left out. Put a property in the constructor if it's part of the value.
- [ ] No: every property is compared :: The generated methods use only the primary constructor's properties.
- [ ] It doesn't compile :: A data class may have extra body properties.
```

## copy() — Immutable Updates Without Mutation

```kotlin
data class Order(val customerEmail: String, val total: Double, val status: String)

fun main() {
    val order = Order("alice@example.com", 79.99, "PLACED")

    // copy() builds a NEW object, changing only the properties you name.
    val shipped = order.copy(status = "SHIPPED")

    println(order)
    println(shipped)
}
```

```text
Order(customerEmail=alice@example.com, total=79.99, status=PLACED)
Order(customerEmail=alice@example.com, total=79.99, status=SHIPPED)
```

**Walkthrough:** `order.copy(status = "SHIPPED")` builds an entirely new `Order` object, copying every property from `order` except `status`, which is set to `"SHIPPED"` instead. `order` itself is completely unaffected — it still prints `status=PLACED` after the copy, because `copy()` never mutates the original. This is exactly the same pattern `java-architecture` Level 5's `TaskManager.completeTask` challenge used by hand — "completing" a task by building a new immutable `Task` record rather than mutating the old one — except `copy()` means you don't have to write out every unchanged field yourself; you name only the ones actually changing.

**SE lens:** `copy()` is what makes `val`-only, fully immutable data classes practical to use throughout a real codebase instead of just in isolated examples. Without it, "update one field on an otherwise-immutable object" would require manually reconstructing the whole object every time, naming every unchanged property — exactly the kind of repetitive, error-prone code Kotlin exists to eliminate. Immutable data plus cheap, targeted copies is the same design Level 5's `State` pattern in `java-architecture` relied on implicitly; `copy()` is Kotlin's language-level support for that style.

## Destructuring Declarations

```kotlin
data class Point(val x: Int, val y: Int)

fun main() {
    val point = Point(10, 20)

    // Destructuring: unpack a data class's properties into separate variables at once.
    val (x, y) = point
    println("x=$x, y=$y")

    // Also works directly in a for loop over a list of data class instances:
    val points = listOf(Point(1, 1), Point(2, 4), Point(3, 9))
    for ((px, py) in points) {
        println("point at $px,$py")
    }
}
```

```text
x=10, y=20
point at 1,1
point at 2,4
point at 3,9
```

**Walkthrough:** `val (x, y) = point` is a **destructuring declaration** — it unpacks `point`'s properties into two separate new variables, `x` and `y`, in one line, in the order the data class declared them (`x` first, then `y`, matching `Point(val x: Int, val y: Int)`). This works because a `data class` automatically generates `component1()`, `component2()`, and so on — one per constructor property — and destructuring syntax is just sugar for calling those in order. The `for ((px, py) in points)` loop shows the same mechanism working over every element of a list at once.

```check
`val (a, b) = Pair(1, 2)`. What makes destructuring work on a data class?
- [ ] Reflection over the property names :: It's ordinary method calls, decided at compile time.
- [x] The generated `component1()`, `component2()`, … functions, one per constructor property, in order :: So destructuring goes by position, not by name. Swapping two properties of the same type in the class silently swaps the variables.
- [ ] Only `Pair` and `Triple` support it :: Every data class gets the component functions.
```

## Recognition

```text
Today: data class — generated equals/hashCode/toString/copy/componentN

Also recognized in: Java 17's own record keyword (added years after
Kotlin, doing almost exactly this — Java caught up specifically because
this pattern proved this valuable), Python's @dataclass decorator and
namedtuple, Scala's case class (Kotlin's most direct ancestor for this
feature), and C#'s record type, added in C# 9 for the same reason.
```

## Challenge: inventory_item

Write `data class InventoryItem(val sku: String, val name: String, val quantity: Int, val unitPrice: Double)` with:

- a computed property in the class body, `val totalValue: Double get() = quantity * unitPrice`;
- an `init` block that throws `IllegalArgumentException` for a negative quantity or price.

Then write `fun restock(item: InventoryItem, additionalUnits: Int): InventoryItem`, which returns a new item with the quantity increased, using `copy()`. It throws `IllegalArgumentException` when `additionalUnits` is 0 or less. The original item never changes.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`copy(quantity = item.quantity + additionalUnits)` changes one property and keeps every other one.
---
`copy` calls the constructor, so `init` checks the copied values too.
---
A body property such as `totalValue` isn't part of `equals` or `toString`. That's fine here, because it is worked out from properties that are.
```

```challenge
data class InventoryItem(val sku: String, val name: String, val quantity: Int, val unitPrice: Double) {
    init {
        // TODO: no negative quantity or price
    }

    val totalValue: Double
        get() = TODO()
}

fun restock(item: InventoryItem, additionalUnits: Int): InventoryItem {
    TODO("use copy()")
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val item = InventoryItem("SKU-1", "Widget", 10, 2.5)
val restocked = restock(item, 5)
assert restocked.quantity == 15 && restocked.sku == "SKU-1" && restocked.name == "Widget" && item.quantity == 10
assert restocked == InventoryItem("SKU-1", "Widget", 15, 2.5) && item != restocked && restocked.hashCode() == InventoryItem("SKU-1", "Widget", 15, 2.5).hashCode()
assert item.totalValue == 25.0 && restocked.totalValue == 37.5
assert restocked.toString() == "InventoryItem(sku=SKU-1, name=Widget, quantity=15, unitPrice=2.5)"
assert throws(IllegalArgumentException::class.java) { restock(item, 0) } && throws(IllegalArgumentException::class.java) { InventoryItem("S", "N", -1, 1.0) } && throws(IllegalArgumentException::class.java) { item.copy(unitPrice = -0.01) }
```

```solution
data class InventoryItem(val sku: String, val name: String, val quantity: Int, val unitPrice: Double) {
    init {
        require(quantity >= 0) { "quantity can't be negative" }
        require(unitPrice >= 0) { "price can't be negative" }
    }

    val totalValue: Double
        get() = quantity * unitPrice
}

fun restock(item: InventoryItem, additionalUnits: Int): InventoryItem {
    require(additionalUnits > 0) { "restock by at least one unit" }
    return item.copy(quantity = item.quantity + additionalUnits)
}
```

## Challenge: split_name

Write `data class NameParts(val first: String, val last: String)` and `fun splitName(full: String): NameParts`:

- the last word is the last name, and everything before it is the first name: `"Ada King Lovelace"` gives `NameParts("Ada King", "Lovelace")`;
- a single word is a first name with an empty last name;
- surrounding spaces are ignored, and a blank name throws `IllegalArgumentException`.

Because `NameParts` is a data class, callers can destructure the result: `val (first, last) = splitName("Grace Hopper")`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`val clean = full.trim()`, then `require(clean.isNotEmpty())`.
---
`val i = clean.lastIndexOf(' ')`. When it's `-1` there's no space, so the whole thing is the first name.
---
Otherwise `NameParts(clean.substring(0, i).trim(), clean.substring(i + 1))`. The `trim()` absorbs extra spaces between words.
```

```challenge
data class NameParts(val first: String, val last: String)

fun splitName(full: String): NameParts {
    TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val (first, last) = splitName("Grace Hopper")
assert first == "Grace" && last == "Hopper"
assert splitName("Ada King Lovelace") == NameParts("Ada King", "Lovelace")
assert splitName("  Cher ") == NameParts("Cher", "") && splitName("Jean  Luc") == NameParts("Jean", "Luc")
assert splitName("A B").component2() == "B" && splitName("x").toString() == "NameParts(first=x, last=)"
assert throws(IllegalArgumentException::class.java) { splitName("   ") } && throws(IllegalArgumentException::class.java) { splitName("") }
```

```solution
data class NameParts(val first: String, val last: String)

fun splitName(full: String): NameParts {
    val clean = full.trim()
    require(clean.isNotEmpty()) { "name is blank" }
    val i = clean.lastIndexOf(' ')
    if (i == -1) return NameParts(clean, "")
    return NameParts(clean.substring(0, i).trim(), clean.substring(i + 1))
}
```

## Challenge: version_bump

Write `data class Version(val major: Int, val minor: Int, val patch: Int)`:

- `toString()` overridden to give `"1.4.2"`. A data class lets you replace any generated method you don't want;
- `fun bump(part: String): Version`, which returns a new version: `"major"` raises the major number and resets minor and patch to 0, `"minor"` raises minor and resets patch, and `"patch"` raises patch. Any other part throws `IllegalArgumentException`.

Use `copy()` for every bump. `equals` stays generated: `Version(1, 2, 3) == Version(1, 2, 3)`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`override fun toString() = "$major.$minor.$patch"`.
---
`"minor" -> copy(minor = minor + 1, patch = 0)`. Name only what changes; `major` is kept.
---
Until Level 9's `when`, an `if`/`else if` chain works: `if (part == "major") ... else if ... else throw IllegalArgumentException("unknown part: $part")`. `throw` is an expression, so it can be the last branch.
```

```challenge
data class Version(val major: Int, val minor: Int, val patch: Int) {
    // TODO: override toString

    fun bump(part: String): Version = TODO("use copy()")
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val v = Version(1, 4, 2)
assert v.toString() == "1.4.2" && "$v" == "1.4.2"
assert v.bump("patch") == Version(1, 4, 3) && v.bump("minor") == Version(1, 5, 0) && v.bump("major") == Version(2, 0, 0)
assert v == Version(1, 4, 2) && v.bump("minor").bump("patch").toString() == "1.5.1"
assert throws(IllegalArgumentException::class.java) { v.bump("build") } && throws(IllegalArgumentException::class.java) { v.bump("Major") }
```

```solution
data class Version(val major: Int, val minor: Int, val patch: Int) {
    override fun toString() = "$major.$minor.$patch"

    fun bump(part: String): Version =
        if (part == "major") copy(major = major + 1, minor = 0, patch = 0)
        else if (part == "minor") copy(minor = minor + 1, patch = 0)
        else if (part == "patch") copy(patch = patch + 1)
        else throw IllegalArgumentException("unknown part: $part")
}
```
