---
series: kotlin-fundamentals
level: 10
title: Extension Functions
lang: kotlin
---

# Extension Functions

In Java, if you want a new method on `String` — say, checking whether it's a valid email — you have exactly two choices: write a static utility method (`StringUtils.isValidEmail(str)`, called awkwardly from outside) or extend the class (which you can't, because `String` is `final`). Kotlin adds a third option that reads like neither: an **extension function**, which adds a genuinely new method to an existing type — including types you don't own and can't modify — called with ordinary dot syntax, as if it had always been there.

## Adding a Method to a Type You Don't Own

```kotlin
// This adds a real .isValidEmail() method to String — a type Kotlin itself defines.
fun String.isValidEmail(): Boolean {
    return this.contains("@") && this.contains(".")
}

fun main() {
    val email = "alice@example.com"
    val notAnEmail = "not an email"

    println(email.isValidEmail())
    println(notAnEmail.isValidEmail())
}
```

```text
true
false
```

**Walkthrough:** `fun String.isValidEmail(): Boolean` declares an extension function — `String` before the dot is the **receiver type**, the type being extended. Inside the function body, `this` refers to the actual `String` the method was called on (`"alice@example.com"` when called as `email.isValidEmail()`), exactly like `this` inside an ordinary method of a class you wrote yourself. `email.isValidEmail()` reads and calls exactly like a real, built-in method — there is nothing about the call site that reveals `isValidEmail` isn't part of `String`'s own original definition.

**CS lens:** This is **not** actually modifying `String`'s own class definition — the JVM class file for `String` is completely unchanged, and no existing Java code that already uses `String` is affected in any way. An extension function compiles down to an ordinary static method (`StringExtensionsKt.isValidEmail(email)`, roughly) that takes the receiver as its hidden first argument — `email.isValidEmail()` is genuinely syntactic sugar for exactly that static call. The "extension" is purely at the level of what you're *allowed to write and call*, not a runtime change to the type itself.

```check
`fun String.shout() = uppercase() + "!"`. Inside the body, what does `uppercase()` act on?
- [x] The string `shout` was called on, the **receiver**, available as `this` (which can be left out) :: `"hi".shout()` gives `"HI!"`. The body reads like a method of `String`.
- [ ] A new empty string :: The receiver is the actual string at the call site.
- [ ] Nothing; it doesn't compile :: Extension bodies can call the receiver's public members directly.
```

## Extension Functions on Your Own Types

```kotlin
data class ShoppingCart(val items: List<Double>)

// Extending a type from earlier in THIS series, not just a built-in type.
fun ShoppingCart.total(): Double {
    return this.items.sum()
}

fun ShoppingCart.isEmpty(): Boolean {
    return this.items.isEmpty()
}

fun main() {
    val cart = ShoppingCart(listOf(20.0, 5.5, 12.0))
    println(cart.total())
    println(cart.isEmpty())

    val empty = ShoppingCart(emptyList())
    println(empty.isEmpty())
}
```

```text
37.5
false
true
```

**Walkthrough:** `fun ShoppingCart.total(): Double` extends `ShoppingCart` — a `data class` defined two lines earlier in this same file — exactly the way `String.isValidEmail` extended a built-in type. `this.items.sum()` uses `sum()`, a standard-library extension function on `List<Double>` (the exact same mechanism, already at work in the standard library itself) that adds every element together. This raises a real design question: why isn't `total()` just a method defined *inside* `ShoppingCart` directly, the ordinary way `java-architecture`'s classes defined their own methods?

**SE lens:** The choice is about **where behavior should live relative to core data**. A method inside `ShoppingCart` itself is part of its essential, permanent contract — every consumer of `ShoppingCart` has to think about it. An extension function like `total()` is a *derived convenience*, defined separately, that can live in whichever file actually needs it — a checkout module might define `ShoppingCart.total()`, while a completely unrelated analytics module could define its own `ShoppingCart.averageItemPrice()`, without either module needing to touch `ShoppingCart`'s own original file at all. This is a direct, lighter-weight relative of the **Open/Closed Principle** `java-architecture` built entire patterns around (Strategy in Level 4, Repository in Level 2): `ShoppingCart` stays closed to modification, while new, unrelated behavior stays open to addition, in as many separate files as needed.

## Extension Functions Can't Access Private State

```kotlin
class BankAccount(private val balance: Double) {
    fun publicBalance(): Double = balance   // fine — inside the class, private is visible
}

// fun BankAccount.doubleBalance(): Double = balance * 2  // WOULD NOT COMPILE:
// extension functions can only see a type's PUBLIC members, never its private ones.

fun BankAccount.doubleBalance(): Double = publicBalance() * 2   // must go through a public method

fun main() {
    val account = BankAccount(100.0)
    println(account.doubleBalance())
}
```

```text
200.0
```

**Walkthrough:** The commented-out line would fail to compile, because `balance` is `private` — visible only to code physically inside `BankAccount`'s own class body, and an extension function, despite reading like a method call, is really just a specially-formatted external function (per the CS lens above), with no more access to `BankAccount`'s private internals than any other outside code has. `doubleBalance()` works only because it goes through `publicBalance()` — a real, public method `BankAccount` itself chose to expose.

**SE lens:** This is not a limitation to work around — it's encapsulation (Level 4's core idea) staying intact. If extension functions *could* reach private state, any file anywhere in a codebase could reach into any class's private internals just by declaring the right extension function, which would make `private` meaningless as a guarantee. Extension functions add convenience on top of a class's public surface; they can never widen that surface from the outside.

```check
A class `Box` has a member `fun label() = "member"`, and someone adds an extension `fun Box.label() = "extension"`. What does `Box().label()` return?
- [x] `"member"`: when a member and an extension have the same signature, the member always wins :: Extensions can add behaviour but never replace it. The compiler warns that the extension is shadowed.
- [ ] `"extension"` :: Extensions don't override members.
- [ ] It doesn't compile :: It compiles, with a warning.
```

## Recognition

```text
Today: extension functions — adding methods to types without modifying them

Also recognized in: C#'s extension methods (this string s syntax — Kotlin's
closest and most direct ancestor for this exact feature), Swift's
extension Type { } blocks, and Ruby's open classes (which take this idea
much further, allowing genuine runtime modification of a class's real
definition — Kotlin deliberately stops short of that, for the encapsulation
reasons above).
```

## Challenge: list_extensions

Write three extension functions on `List<Int>`:

- `fun List<Int>.secondLargest(): Int?`: the second-largest **distinct** value, or `null` if there are fewer than two distinct values;
- `fun List<Int>.average2(): Double`: the mean as a `Double`, or `0.0` for an empty list, worked out from the sum and the size (not the standard library's `average()`). Use a `Long` sum so big values can't overflow;
- `fun List<Int>.median(): Double?`: the middle value of the sorted list, or the mean of the two middle values when the size is even; `null` for an empty list.

Inside an extension, `this` is the list, so `size`, `sorted()` and the rest work directly.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`val d = distinct().sortedDescending(); return if (d.size < 2) null else d[1]`.
---
`if (isEmpty()) 0.0 else sumOf { it.toLong() }.toDouble() / size`.
---
`median`: `val s = sorted(); val mid = size / 2; if (size % 2 == 1) s[mid].toDouble() else (s[mid - 1].toLong() + s[mid]) / 2.0`.
```

```challenge
fun List<Int>.secondLargest(): Int? {
    TODO()
}

fun List<Int>.average2(): Double {
    TODO()
}

fun List<Int>.median(): Double? {
    TODO()
}
```

```test
assert listOf(5, 3, 9, 1).secondLargest() == 5 && listOf(9, 9, 4).secondLargest() == 4
assert listOf(5, 5, 5).secondLargest() == null && listOf<Int>().secondLargest() == null && listOf(-1, -2).secondLargest() == -2
assert listOf(1, 2, 3, 4).average2() == 2.5 && listOf<Int>().average2() == 0.0 && listOf(Int.MAX_VALUE, Int.MAX_VALUE).average2() == 2147483647.0
assert listOf(3, 1, 2).median() == 2.0 && listOf(4, 1, 3, 2).median() == 2.5 && listOf<Int>().median() == null
assert listOf(7).median() == 7.0 && listOf(Int.MAX_VALUE, Int.MAX_VALUE).median() == 2147483647.0
```

```solution
fun List<Int>.secondLargest(): Int? {
    val d = distinct().sortedDescending()
    return if (d.size < 2) null else d[1]
}

fun List<Int>.average2(): Double =
    if (isEmpty()) 0.0 else sumOf { it.toLong() }.toDouble() / size

fun List<Int>.median(): Double? {
    if (isEmpty()) return null
    val s = sorted()
    val mid = size / 2
    return if (size % 2 == 1) s[mid].toDouble() else (s[mid - 1].toLong() + s[mid]) / 2.0
}
```

## Challenge: string_extensions

Write three extensions:

- `fun String.toSlug(): String`, the kind of text used in web addresses: lower case, every run of characters that aren't letters or digits becomes a single `-`, with no `-` at either end. `"Hello, World!"` → `"hello-world"`.
- `fun String.initials(): String`: the first letter of each word, in capitals: `"ada king lovelace"` → `"AKL"`. Extra spaces don't matter.
- `fun String?.orDash(): String`, an extension on a **nullable** receiver, so it can be called on `null`: it returns `"-"` for `null` or blank, and the trimmed text otherwise.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`lowercase().replace(Regex("[^a-z0-9]+"), "-").trim('-')`. `trim('-')` removes dashes from both ends.
---
`trim().split(Regex("\\s+")).filter { it.isNotEmpty() }.joinToString("") { it.first().uppercase() }`.
---
Inside `String?.orDash()`, `this` might be null: `if (this.isNullOrBlank()) "-" else this.trim()`. After the check, Kotlin smart-casts `this` to `String`.
```

```challenge
fun String.toSlug(): String {
    TODO()
}

fun String.initials(): String {
    TODO()
}

fun String?.orDash(): String {
    TODO()
}
```

```test
assert "Hello, World!".toSlug() == "hello-world" && "  Kotlin 2.0 -- Released!  ".toSlug() == "kotlin-2-0-released" && "---".toSlug() == ""
assert "ada king lovelace".initials() == "AKL" && "  grace   hopper ".initials() == "GH" && "".initials() == ""
val missing: String? = null
assert missing.orDash() == "-" && "  ".orDash() == "-" && " x ".orDash() == "x"
assert "Über Café".toSlug() == "ber-caf" && "A".initials() == "A"
```

```solution
fun String.toSlug(): String =
    lowercase().replace(Regex("[^a-z0-9]+"), "-").trim('-')

fun String.initials(): String =
    trim().split(Regex("\\s+")).filter { it.isNotEmpty() }.joinToString("") { it.first().uppercase() }

fun String?.orDash(): String =
    if (this.isNullOrBlank()) "-" else this.trim()
```

## Challenge: money_extensions

Extensions work on your own types too, and on built-in types to give them words from your domain. Write `data class Money(val cents: Long)` and these extensions:

- `fun Int.dollars(): Money` and `fun Int.cents(): Money`, so `5.dollars()` is `Money(500)`;
- `fun Money.format(): String`: `"$12.05"`, and `"-$0.50"` for a negative amount;
- `fun List<Money>.total(): Money`, the sum (`Money(0)` for an empty list).

Use whole cents throughout: `0.1 + 0.2` isn't `0.3` in `Double`, but 10 cents plus 20 cents is always 30 cents.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`fun Int.dollars() = Money(this * 100L)`. Multiplying by `100L` makes the arithmetic `Long`, so large amounts don't overflow an `Int`.
---
`format`: `val a = kotlin.math.abs(cents); val sign = if (cents < 0) "-" else ""; return "$sign$" + (a / 100) + "." + (a % 100).toString().padStart(2, '0')`.
---
`fun List<Money>.total() = Money(sumOf { it.cents })`.
```

```challenge
data class Money(val cents: Long)

fun Int.dollars(): Money = TODO()

fun Int.cents(): Money = TODO()

fun Money.format(): String = TODO()

fun List<Money>.total(): Money = TODO()
```

```test
assert 5.dollars() == Money(500) && 7.cents() == Money(7) && 30_000_000.dollars() == Money(3_000_000_000)
assert Money(1205).format() == "$12.05" && Money(-50).format() == "-$0.50" && Money(0).format() == "$0.00" && Money(100).format() == "$1.00"
assert listOf(10.cents(), 20.cents()).total() == 30.cents() && listOf<Money>().total() == Money(0)
assert listOf(2.dollars(), 99.cents(), (-1).dollars()).total().format() == "$1.99"
assert Money(-1).format() == "-$0.01" && Money(123456).format() == "$1234.56"
```

```solution
data class Money(val cents: Long)

fun Int.dollars(): Money = Money(this * 100L)

fun Int.cents(): Money = Money(this.toLong())

fun Money.format(): String {
    val a = kotlin.math.abs(cents)
    val sign = if (cents < 0) "-" else ""
    return "$sign$" + (a / 100) + "." + (a % 100).toString().padStart(2, '0')
}

fun List<Money>.total(): Money = Money(sumOf { it.cents })
```
