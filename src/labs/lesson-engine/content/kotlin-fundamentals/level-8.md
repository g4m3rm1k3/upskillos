---
series: kotlin-fundamentals
level: 8
title: Collection Operations
lang: kotlin
---

# Collection Operations

`java-fundamentals` Level 16 introduced the Stream API — `.stream().filter(...).map(...).collect(...)` — as a way to process collections without hand-written loops. Kotlin's collections have the same functional operations built directly onto them, as ordinary methods, with no separate "stream" type or terminal `.collect()` step required. This lesson covers the small set of operations that cover most real collection processing.

## map — Transform Every Element

```kotlin
fun main() {
    val numbers = listOf(1, 2, 3, 4, 5)

    val doubled = numbers.map { it * 2 }
    val asStrings = numbers.map { "Number: $it" }

    println(doubled)
    println(asStrings)
}
```

```text
[2, 4, 6, 8, 10]
[Number: 1, Number: 2, Number: 3, Number: 4, Number: 5]
```

**Walkthrough:** `numbers.map { it * 2 }` runs the trailing lambda `{ it * 2 }` once per element of `numbers`, collecting the results into a brand-new `List` — `numbers` itself is completely unchanged (it's a read-only `List`, per Level 6, so it couldn't be modified even if `map` tried). `it` refers to the current element on each call, exactly as Level 7 introduced. `map` never removes or reorders elements — the output list always has exactly as many elements as the input, one output per input, in the same order.

**CS lens:** `map` is one of the oldest ideas in functional programming — apply a function to every element of a collection, producing a new collection of the results — present under this same name in Lisp, Haskell, Python, JavaScript, and Java's own `Stream.map`. Learning it once here transfers directly to every one of those languages.

## filter — Keep Only Matching Elements

```kotlin
fun main() {
    val numbers = listOf(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)

    val evens = numbers.filter { it % 2 == 0 }
    val bigOnes = numbers.filter { it > 7 }

    println(evens)
    println(bigOnes)
}
```

```text
[2, 4, 6, 8, 10]
[8, 9, 10]
```

**Walkthrough:** `numbers.filter { it % 2 == 0 }` runs the lambda once per element, keeping only the elements where it returns `true` — the lambda passed to `filter` must return `Boolean`, unlike `map`'s lambda, which can return anything. `%` is the **modulo operator**, giving the remainder of division — `it % 2 == 0` is `true` exactly when `it` is even. Like `map`, `filter` never mutates `numbers`; it returns an entirely new `List` containing only the matching elements, in their original relative order.

## Chaining map and filter Together

```kotlin
fun main() {
    val numbers = listOf(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)

    val result = numbers
        .filter { it % 2 == 0 }   // [2, 4, 6, 8, 10]
        .map { it * it }          // [4, 16, 36, 64, 100]

    println(result)
}
```

```text
[4, 16, 36, 64, 100]
```

**Walkthrough:** Because `filter` returns a `List` and `map` is a method *on* `List`, the two chain directly: `numbers.filter { ... }.map { ... }` first keeps only even numbers, then squares each of the survivors. Each step produces a fresh, complete intermediate list before the next step runs — `filter` builds `[2, 4, 6, 8, 10]` fully, then `map` runs over that. This differs from Java's `Stream` API, where `.filter().map()` is lazily evaluated element-by-element in a single pass — a real difference in *how* the work happens, though the end result is identical either way. For collections small enough to fit in memory (nearly everything a lesson or a typical application deals with), this distinction rarely matters in practice.

```check
`listOf(1, 2, 3, 4).filter { it % 2 == 0 }.map { it * 10 }`. What is the result?
- [x] `[20, 40]`: `filter` keeps 2 and 4, then `map` multiplies each one :: Each step returns a new list, and the original list is never changed.
- [ ] `[10, 20, 30, 40]` :: `filter` runs first and removes the odd numbers.
- [ ] `[2, 4]` :: The `map` step still runs on what's left.
```

## reduce and fold — Collapsing to One Value

```kotlin
fun main() {
    val numbers = listOf(1, 2, 3, 4, 5)

    val sum = numbers.reduce { acc, n -> acc + n }
    println(sum)

    // fold is like reduce, but with an explicit starting value —
    // works even on an empty list, which reduce cannot handle.
    val sumWithBonus = numbers.fold(100) { acc, n -> acc + n }
    println(sumWithBonus)

    val product = numbers.fold(1) { acc, n -> acc * n }
    println(product)
}
```

```text
15
115
120
```

**Walkthrough:** `numbers.reduce { acc, n -> acc + n }` combines every element into a single value: `acc` (short for "accumulator") starts as the list's first element (`1`), then on each subsequent element `n`, `acc` becomes `acc + n` — `1`, then `1+2=3`, then `3+3=6`, then `6+4=10`, then `10+5=15`. `fold(100) { acc, n -> acc + n }` works the same way but starts `acc` at `100` instead of the list's first element, giving `100+1+2+3+4+5=115`; `fold(1) { acc, n -> acc * n }` computes a factorial-like product, `1*1*2*3*4*5=120`. `fold` additionally handles an empty list gracefully (returning the starting value unchanged), while `reduce` on an empty list throws, since it has no first element to start from.

**SE lens:** `map`, `filter`, and `fold`/`reduce` together cover the large majority of what a hand-written `for` loop over a collection would otherwise do — transform, select, and summarize. Reaching for these instead of a loop states the *intent* directly in the code (`filter` says "I'm selecting," `fold` says "I'm summarizing") rather than making a reader trace through loop-and-accumulator mechanics to infer the same intent.

## sortedBy and groupBy

```kotlin
data class Person(val name: String, val age: Int)

fun main() {
    val people = listOf(Person("Carol", 35), Person("Alice", 30), Person("Bob", 25))

    val byAge = people.sortedBy { it.age }
    println(byAge.map { it.name })

    val grouped = people.groupBy { if (it.age >= 30) "senior" else "junior" }
    println(grouped)
}
```

```text
[Bob, Alice, Carol]
{senior=[Person(name=Carol, age=35), Person(name=Alice, age=30)], junior=[Person(name=Bob, age=25)]}
```

**Walkthrough:** `people.sortedBy { it.age }` returns a new list sorted in ascending order by whatever the lambda returns for each element — here, `age` — leaving `people` itself unchanged. `people.groupBy { ... }` partitions the list into a `Map` whose keys are whatever the lambda returns, and whose values are lists of every original element that produced that key — every person with `age >= 30` lands under the key `"senior"`, everyone else under `"junior"`.

```check
Why can `listOf<Int>().reduce { a, b -> a + b }` crash, when `fold(0) { a, b -> a + b }` returns 0?
- [ ] `reduce` is slower :: It's not about speed.
- [x] `reduce` starts from the first element, so an empty list has nothing to start from and throws; `fold` starts from the value you give it :: Use `fold` (or `sumOf`) whenever the list might be empty.
- [ ] `fold` skips the last element :: Both visit every element.
```

## Recognition

```text
Today: map, filter, reduce/fold, sortedBy, groupBy

Also recognized in: Java's Stream API (.map/.filter/.reduce/.collect —
the direct predecessor Kotlin's collection operations were designed to
simplify), Python's map()/filter()/functools.reduce and list
comprehensions, JavaScript's Array.prototype.map/filter/reduce, and SQL's
SELECT/WHERE/GROUP BY — the same three ideas (transform, select,
aggregate) recur as the core vocabulary of data processing in every
language and query system that has to describe "do something to every
row."
```

## Challenge: shopping_cart_total

Given `data class CartItem(val name: String, val price: Double, val quantity: Int, val isGift: Boolean)`, write:

- `fun cartTotal(items: List<CartItem>): Double`: the sum of `price * quantity` over the items that are **not** gifts, rounded to cents;
- `fun giftNames(items: List<CartItem>): List<String>`: the names of the gift items, in the order `sorted()` gives. That order compares character codes, so capitals come before lower case: `"Zed"` before `"apple"`.

Use `filter`, `sumOf` (or `fold`), `map` and `sorted`: no hand-written loops.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`items.filter { !it.isGift }.sumOf { it.price * it.quantity }` gives the total.
---
Round to cents with `Math.round(total * 100) / 100.0`. Without rounding, `0.1 * 3` gives `0.30000000000000004`.
---
`items.filter { it.isGift }.map { it.name }.sorted()`.
```

```challenge
data class CartItem(val name: String, val price: Double, val quantity: Int, val isGift: Boolean)

fun cartTotal(items: List<CartItem>): Double {
    TODO()
}

fun giftNames(items: List<CartItem>): List<String> {
    TODO()
}
```

```test
val items = listOf(CartItem("Book", 15.0, 2, false), CartItem("Pen", 2.0, 3, false), CartItem("Sticker", 1.0, 5, true), CartItem("Card", 3.0, 1, true))
assert cartTotal(items) == 36.0 && giftNames(items) == listOf("Card", "Sticker")
assert cartTotal(listOf(CartItem("Card", 5.0, 1, true))) == 0.0 && cartTotal(listOf()) == 0.0 && giftNames(listOf()).isEmpty()
assert cartTotal(listOf(CartItem("Gum", 0.1, 3, false))) == 0.3
assert cartTotal(listOf(CartItem("Mug", 10.0, 4, false), CartItem("Tea", 2.25, 2, false))) == 44.5
assert giftNames(listOf(CartItem("b", 1.0, 1, true), CartItem("A", 1.0, 1, true), CartItem("a", 1.0, 1, false))) == listOf("A", "b") && giftNames(listOf(CartItem("apple", 1.0, 1, true), CartItem("Zed", 1.0, 1, true))) == listOf("Zed", "apple")
```

```solution
data class CartItem(val name: String, val price: Double, val quantity: Int, val isGift: Boolean)

fun cartTotal(items: List<CartItem>): Double {
    val total = items.filter { !it.isGift }.sumOf { it.price * it.quantity }
    return Math.round(total * 100) / 100.0
}

fun giftNames(items: List<CartItem>): List<String> =
    items.filter { it.isGift }.map { it.name }.sorted()
```

## Challenge: honour_roll

Given `data class Student(val name: String, val score: Int)`, write:

- `fun honourRoll(students: List<Student>, minScore: Int = 85): List<String>`: the names of students scoring at least `minScore`, highest score first, with equal scores in alphabetical order;
- `fun averageScore(students: List<Student>): Double`: the mean score, or `0.0` for an empty list. Write it with `fold`, not `average()`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`sortedWith(compareByDescending<Student> { it.score }.thenBy { it.name })` sorts by score, highest first, then by name.
---
Filter first, then sort, then `map { it.name }`. Sorting fewer items is less work.
---
`if (students.isEmpty()) 0.0 else students.fold(0) { acc, s -> acc + s.score }.toDouble() / students.size`.
```

```challenge
data class Student(val name: String, val score: Int)

fun honourRoll(students: List<Student>, minScore: Int = 85): List<String> {
    TODO()
}

fun averageScore(students: List<Student>): Double {
    TODO()
}
```

```test
val cls = listOf(Student("Cy", 91), Student("Ada", 85), Student("Bo", 91), Student("Dee", 60), Student("Eve", 99))
assert honourRoll(cls) == listOf("Eve", "Bo", "Cy", "Ada")
assert honourRoll(cls, minScore = 95) == listOf("Eve") && honourRoll(cls, 100).isEmpty() && honourRoll(listOf()).isEmpty()
assert honourRoll(cls, 0).last() == "Dee" && honourRoll(cls, 0).size == 5 && honourRoll(listOf(Student("Fay", 84))).isEmpty() && honourRoll(listOf(Student("Gus", 85))) == listOf("Gus")
assert averageScore(cls) == 85.2 && averageScore(listOf()) == 0.0 && averageScore(listOf(Student("A", 1), Student("B", 2))) == 1.5
```

```solution
data class Student(val name: String, val score: Int)

fun honourRoll(students: List<Student>, minScore: Int = 85): List<String> =
    students.filter { it.score >= minScore }
        .sortedWith(compareByDescending<Student> { it.score }.thenBy { it.name })
        .map { it.name }

fun averageScore(students: List<Student>): Double =
    if (students.isEmpty()) 0.0
    else students.fold(0) { acc, s -> acc + s.score }.toDouble() / students.size
```

## Challenge: index_by_letter

Write `fun indexByLetter(words: List<String>): Map<Char, List<String>>` that builds a little index:

- each word is trimmed and lower-cased; blank entries are dropped;
- words are grouped by their first letter, keys in alphabetical order;
- within a group, each word appears once, in alphabetical order.

So `listOf("pear", "Apple", "plum", "apple", " avocado")` gives `{a=[apple, avocado], p=[pear, plum]}`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`words.map { it.trim().lowercase() }.filter { it.isNotEmpty() }.distinct()`.
---
`groupBy { it.first() }` makes the map from first letter to words.
---
`mapValues { it.value.sorted() }` sorts each group, and `.toSortedMap()` puts the keys in order.
```

```challenge
fun indexByLetter(words: List<String>): Map<Char, List<String>> {
    TODO()
}
```

```test
assert indexByLetter(listOf("pear", "Apple", "plum", "apple", " avocado")) == mapOf('a' to listOf("apple", "avocado"), 'p' to listOf("pear", "plum"))
assert indexByLetter(listOf("pear", "Apple", "plum", "apple", " avocado")).keys.toList() == listOf('a', 'p')
assert indexByLetter(listOf("zebra", "Yak", "yak", "", "  ")).keys.toList() == listOf('y', 'z') && indexByLetter(listOf("zebra", "Yak", "yak"))['y'] == listOf("yak")
assert indexByLetter(listOf()).isEmpty() && indexByLetter(listOf(" ")).isEmpty()
assert indexByLetter(listOf("cb", "ca", "cc"))['c'] == listOf("ca", "cb", "cc")
```

```solution
fun indexByLetter(words: List<String>): Map<Char, List<String>> =
    words.map { it.trim().lowercase() }
        .filter { it.isNotEmpty() }
        .distinct()
        .groupBy { it.first() }
        .mapValues { it.value.sorted() }
        .toSortedMap()
```
