---
series: kotlin-fundamentals
level: 6
title: Collections
lang: kotlin
---

# Collections

Java's collections are mutable by default — an `ArrayList<String>` handed to any method can be silently emptied, appended to, or reordered by that method, and the caller has no way to know from the type alone whether that happened. Kotlin makes the read-only versus mutable distinction part of the type itself: `List<T>` genuinely cannot be modified through that reference, while `MutableList<T>` can. This lesson covers Kotlin's core collection types built around that split.

## List — Read-Only by Default

```kotlin
fun main() {
    val fruits = listOf("apple", "banana", "cherry")

    println(fruits)
    println(fruits[0])
    println(fruits.size)

    // fruits.add("date")  // COMPILE ERROR — List has no add() method at all
}
```

```text
[apple, banana, cherry]
apple
3
```

**Walkthrough:** `listOf("apple", "banana", "cherry")` creates a `List<String>` — Kotlin's read-only list type. `fruits[0]` reads the first element using index syntax (this is shorthand for `fruits.get(0)`, exactly like Java's `.get(0)`, just without writing `.get(...)`). The crucial detail is the commented-out line: `List<String>` simply has no `add` method in its type at all — this isn't a runtime check that throws an exception if you try to mutate it (like Java's `Collections.unmodifiableList`, which still compiles a call to `.add()` and only fails when you actually run it); it's a compile error, caught before the program ever runs.

**CS lens:** This is the exact same **type-system-enforced safety** idea from Level 3's nullable types, applied to mutability instead of nullability: rather than trusting every caller to remember "don't modify this," Kotlin makes the type itself refuse to compile the mistake.

## MutableList — When You Actually Need to Change It

```kotlin
fun main() {
    val fruits = mutableListOf("apple", "banana")

    fruits.add("cherry")
    fruits.removeAt(0)
    fruits[0] = "blueberry"

    println(fruits)
}
```

```text
[blueberry, cherry]
```

**Walkthrough:** `mutableListOf(...)` creates a `MutableList<String>` — the type that actually has `add`, `removeAt`, and index-assignment (`fruits[0] = "blueberry"`, sugar for `fruits.set(0, "blueberry")`). Note that `fruits` itself is still declared with `val` — the *variable* `fruits` can never be reassigned to point at a different list, but the *list object* it points to can still be mutated in place. This is the exact distinction Level 0 flagged as a preview: `val` guarantees the binding never changes, never that the object behind it is frozen.

**SE lens:** The idiomatic Kotlin default is `List`, reaching for `MutableList` only where mutation is genuinely needed and intentional — mirroring `java-architecture`'s repeated lesson that the safest state is state that cannot silently change out from under you. A function parameter typed `List<String>` is a promise, enforced by the compiler, that the function will not modify what you pass it — a promise Java can only make in a comment.

```check
A function returns `List<String>`, built internally with `mutableListOf`. Can the caller add to it?
- [ ] No: the list is immutable :: `List` is a read-only **view**, not an immutable object. The list underneath is still a `MutableList`.
- [x] Not through the `List` type, which has no `add`. But the caller holds the same list the function does, so if the function changes it later, the caller sees the change :: Return a copy (`toList()`) when the caller should get a snapshot. The playlist challenge below turns on this.
- [ ] Yes, `List` has `add` :: Only `MutableList` has `add`.
```

## Set — No Duplicates, Fast Membership Checks

```kotlin
fun main() {
    val uniqueNames = setOf("Alice", "Bob", "Alice", "Carol")
    println(uniqueNames)
    println(uniqueNames.size)
    println("Bob" in uniqueNames)
    println("Dave" in uniqueNames)
}
```

```text
[Alice, Bob, Carol]
3
true
false
```

**Walkthrough:** `setOf("Alice", "Bob", "Alice", "Carol")` builds a `Set<String>` — duplicate `"Alice"` collapses automatically, leaving three elements, not four. `"Bob" in uniqueNames` uses Kotlin's `in` operator to check membership — readable directly as English ("is Bob in uniqueNames"), and backed by the same hash-based `O(1)` average-case lookup `java-fundamentals`' Collections lesson covered for Java's own `HashSet`. There's also a `mutableSetOf(...)` for a `Set` that supports `add`/`remove`, following the same read-only-by-default split as `List`.

## Map — Key-Value Pairs

```kotlin
fun main() {
    val ages = mapOf("Alice" to 30, "Bob" to 25)

    println(ages)
    println(ages["Alice"])       // returns Int?, not Int — the key might not exist
    println(ages["Dave"])        // key not present -> null, not an exception

    val mutableAges = mutableMapOf("Alice" to 30)
    mutableAges["Bob"] = 25
    mutableAges["Alice"] = 31
    println(mutableAges)
}
```

```text
{Alice=30, Bob=25}
30
null
{Alice=31, Bob=25}
```

**Walkthrough:** `"Alice" to 30` builds a `Pair`, and `mapOf(...)` collects a series of pairs into a `Map<String, Int>` — read-only, same split as `List`. `ages["Alice"]` looks up a key and returns `Int?` — nullable, because Level 3 already established that "the key might genuinely not be present" has to be representable in the type, not just hoped never to happen; `ages["Dave"]` proves it, returning `null` rather than throwing (unlike Java's `HashMap.get`, which also returns `null` for a missing key, but without Kotlin's type system forcing every caller to actually handle that case before using the result). `mutableMapOf(...)` supports `mutableAges["Bob"] = 25` — index-assignment sugar for `.put("Bob", 25)` — and reassigning an existing key (`"Alice"` from `30` to `31`) simply overwrites it, same as Java's `HashMap`.

## Iterating Collections

```kotlin
fun main() {
    val scores = mapOf("Alice" to 90, "Bob" to 85)

    for (name in listOf("Alice", "Bob")) {
        println(name)
    }

    for ((name, score) in scores) {   // destructuring, from Level 5, applied to Map entries
        println("$name scored $score")
    }
}
```

```text
Alice
Bob
Alice scored 90
Bob scored 85
```

**Walkthrough:** Iterating a `List` with `for (name in list)` binds each element in turn, same as any range from Level 1. Iterating a `Map` with `for ((name, score) in scores)` uses Level 5's destructuring syntax directly against each key-value entry — `Map.Entry` is itself effectively a two-property data holder (`component1()` for the key, `component2()` for the value), so the same `(a, b)` unpacking syntax that worked on `Point` in Level 5 works here too, without Kotlin treating `Map` iteration as a special case requiring its own syntax.

```check
What order does `mutableMapOf()` keep its keys in?
- [x] Insertion order: it's a `LinkedHashMap` underneath, so keys come back in the order they were first added :: Kotlin chose a predictable order on purpose. A Java `HashMap` would give an order that looks random.
- [ ] Alphabetical :: That needs `sortedMapOf` or `toSortedMap()`.
- [ ] No guaranteed order :: Kotlin's default map does guarantee insertion order.
```

## Recognition

```text
Today: List vs MutableList — read-only/mutable as distinct, compiler-checked types

Also recognized in: Rust's separate immutable and &mut references over the
same collection (a related but stricter compile-time guarantee), Java's
List.of() (added in Java 9, genuinely immutable — unlike the older,
runtime-checked Collections.unmodifiableList), and Swift's let vs var
applied directly to arrays and dictionaries, mirroring Kotlin's val/var
split at the collection level, not just the variable level.
```

## Challenge: word_frequency

Write `fun wordFrequency(words: List<String>): Map<String, Int>` that returns a map from each distinct word to how many times it appears. Build it in a `mutableMapOf<String, Int>()` and return that: the declared `Map` type hides the mutability from the caller.

Real text is messy, so count words without regard to case or surrounding spaces (`"Cat"`, `" cat "` and `"cat"` are the same word, stored as `"cat"`), and skip blank entries. Keys stay in the order each word first appeared.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop with `for (raw in words)`. Make the key with `val w = raw.trim().lowercase()`, and `if (w.isEmpty()) continue`.
---
`counts[w] = (counts[w] ?: 0) + 1`. A missing key reads as `null`, so the elvis supplies the starting 0.
---
`mutableMapOf` keeps insertion order, so first appearances come first without any extra work.
```

```challenge
fun wordFrequency(words: List<String>): Map<String, Int> {
    TODO("count into a mutableMapOf")
}
```

```test
val result = wordFrequency(listOf("cat", "dog", "Cat", "bird", " dog ", "CAT"))
assert result["cat"] == 3 && result["dog"] == 2 && result["bird"] == 1 && result.size == 3
assert result.keys.toList() == listOf("cat", "dog", "bird")
assert wordFrequency(listOf()).isEmpty() && wordFrequency(listOf("", "  ")).isEmpty()
assert wordFrequency(listOf("only"))["only"] == 1 && wordFrequency(listOf("only"))["missing"] == null
assert wordFrequency(listOf("b", "a", "b", "", "a", "a")) == mapOf("b" to 2, "a" to 3)
```

```solution
fun wordFrequency(words: List<String>): Map<String, Int> {
    val counts = mutableMapOf<String, Int>()
    for (raw in words) {
        val w = raw.trim().lowercase()
        if (w.isEmpty()) continue
        counts[w] = (counts[w] ?: 0) + 1
    }
    return counts
}
```

## Challenge: tag_sets

Sets answer "is it in there?" and "what do these share?" directly. Write two functions on lists of tags. Tags compare without regard to case and are stored in lower case:

- `fun mergeTags(a: List<String>, b: List<String>): Set<String>`: every tag from either list, once, in first-appearance order (`a` first, then `b`);
- `fun commonTags(a: List<String>, b: List<String>): Set<String>`: only the tags that appear in both, in the order they appear in `a`.

`mutableSetOf()` keeps insertion order the way `mutableMapOf()` does, and `add` on a value that's already there does nothing.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`val out = mutableSetOf<String>(); for (t in a) out.add(t.lowercase()); for (t in b) out.add(t.lowercase())`.
---
For `commonTags`, first make a set of `b`'s lowered tags for quick membership checks: `val inB = mutableSetOf<String>()`, filled in a loop.
---
Then walk `a`: `if (t.lowercase() in inB) out.add(t.lowercase())`. `in` on a set is a fast lookup.
```

```challenge
fun mergeTags(a: List<String>, b: List<String>): Set<String> {
    TODO()
}

fun commonTags(a: List<String>, b: List<String>): Set<String> {
    TODO()
}
```

```test
assert mergeTags(listOf("kotlin", "JVM"), listOf("jvm", "Android")).toList() == listOf("kotlin", "jvm", "android")
assert mergeTags(listOf("a", "A", "a"), listOf()).toList() == listOf("a") && mergeTags(listOf(), listOf()).isEmpty()
assert commonTags(listOf("Kotlin", "jvm", "web"), listOf("WEB", "kotlin")).toList() == listOf("kotlin", "web")
assert commonTags(listOf("x", "X"), listOf("x")).toList() == listOf("x") && commonTags(listOf("a"), listOf("b")).isEmpty()
assert "android" in mergeTags(listOf("Android"), listOf()) && "Android" !in mergeTags(listOf("Android"), listOf())
```

```solution
fun mergeTags(a: List<String>, b: List<String>): Set<String> {
    val out = mutableSetOf<String>()
    for (t in a) out.add(t.lowercase())
    for (t in b) out.add(t.lowercase())
    return out
}

fun commonTags(a: List<String>, b: List<String>): Set<String> {
    val inB = mutableSetOf<String>()
    for (t in b) inB.add(t.lowercase())
    val out = mutableSetOf<String>()
    for (t in a) if (t.lowercase() in inB) out.add(t.lowercase())
    return out
}
```

## Challenge: playlist

Write `class Playlist` that owns its songs and never lets anyone change them behind its back:

- `fun add(song: String): Boolean` adds a song and returns `true`, or returns `false` and changes nothing if that song is already there;
- `fun remove(song: String): Boolean` returns whether it removed anything;
- `val songs: List<String>`, a computed property that returns a **snapshot**: a list taken at that moment, which later adds and removes don't change;
- `val size: Int`.

Keep the real list in a `private val`. Handing out the private `MutableList` itself, even typed as `List`, would let callers watch it change, or cast it back and change it themselves.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`private val items = mutableListOf<String>()`.
---
`fun add(song: String): Boolean { if (song in items) return false; items.add(song); return true }`. `MutableList.remove(element)` already returns whether it removed anything.
---
`val songs: List<String> get() = items.toList()`. `toList()` copies, so each read gives a fresh snapshot.
```

```challenge
class Playlist {
    // TODO: a private list that holds the songs

    fun add(song: String): Boolean = TODO()

    fun remove(song: String): Boolean = TODO()

    val songs: List<String>
        get() = TODO("a snapshot")

    val size: Int
        get() = TODO()
}
```

```test
val p = Playlist()
assert p.add("Intro") && p.add("Song A") && !p.add("Intro") && p.size == 2
val before = p.songs
p.add("Song B"); p.remove("Intro")
assert before == listOf("Intro", "Song A") && p.songs == listOf("Song A", "Song B")
assert !p.remove("Missing") && p.remove("Song A") && p.size == 1
val view = p.songs
assert (view as? MutableList<String>)?.let { runCatching { it.add("hack") } } != null && p.songs == listOf("Song B")
assert Playlist().songs.isEmpty() && Playlist().size == 0
```

```solution
class Playlist {
    private val items = mutableListOf<String>()

    fun add(song: String): Boolean {
        if (song in items) return false
        items.add(song)
        return true
    }

    fun remove(song: String): Boolean = items.remove(song)

    val songs: List<String>
        get() = items.toList()

    val size: Int
        get() = items.size
}
```
