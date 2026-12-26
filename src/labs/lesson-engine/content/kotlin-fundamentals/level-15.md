---
series: kotlin-fundamentals
level: 15
title: Generics
lang: kotlin
---

# Generics

`java-fundamentals` Level 19 covered Java generics in depth, including one of Java's genuinely confusing corners: wildcards, and the PECS mnemonic ("Producer Extends, Consumer Super") for remembering when to use `? extends T` versus `? super T`. Kotlin has the same underlying capability — but states it at the *class declaration*, once, instead of scattered across every call site that uses the type. This lesson covers Kotlin generics, ending with that specific, cleaner alternative to wildcards.

## Generic Functions and Classes

```kotlin
fun <T> firstOrNull(list: List<T>): T? {
    return if (list.isEmpty()) null else list[0]
}

class Box<T>(val contents: T) {
    fun describe(): String = "Box containing: $contents"
}

fun main() {
    println(firstOrNull(listOf(1, 2, 3)))
    println(firstOrNull(listOf<String>()))

    val intBox = Box(42)
    val stringBox = Box("hello")
    println(intBox.describe())
    println(stringBox.describe())
}
```

```text
1
null
Box containing: 42
Box containing: hello
```

**Walkthrough:** `fun <T> firstOrNull(list: List<T>): T?` declares `T` as a **type parameter** — a placeholder standing in for whatever real type is used at each call site. `firstOrNull(listOf(1, 2, 3))` infers `T = Int` from the argument; `firstOrNull(listOf<String>())` infers `T = String`. The return type `T?` (nullable) is deliberate — an empty list has no first element, and Level 3's null-safety rules mean that possibility has to be represented in the type, exactly like Level 6's `Map` lookups. `class Box<T>(val contents: T)` is a generic class — `Box<Int>` and `Box<String>` are different, fully type-checked instantiations of the same one class definition, exactly like Java's own `ArrayList<Int>` versus `ArrayList<String>`.

## Bounded Type Parameters

```kotlin
fun <T : Comparable<T>> maxOf(a: T, b: T): T {
    return if (a > b) a else b
}

fun main() {
    println(maxOf(10, 20))
    println(maxOf("apple", "banana"))
}
```

```text
20
banana
```

**Walkthrough:** `<T : Comparable<T>>` is a **bounded type parameter** — it restricts `T` to only types that implement `Comparable<T>`, which is what makes `a > b` legal inside the function body (`>` on a generic `T` would otherwise be meaningless — the compiler has no idea whether an arbitrary type supports ordering at all). `Int` and `String` both implement `Comparable` in Kotlin's standard library, so both calls compile; a hypothetical type with no natural ordering would be rejected by the compiler at the call site, not at runtime.

```check
`fun <T : Comparable<T>> biggest(a: T, b: T): T`. What does the bound `: Comparable<T>` allow?
- [x] Calling `a.compareTo(b)` inside, and it stops callers passing a type that can't be compared :: Without the bound, `T` could be anything, and the compiler would refuse `a > b`.
- [ ] Only `Int` and `String` can be passed :: Any type that implements `Comparable` of itself works.
- [ ] Nothing; bounds are documentation :: The compiler enforces them at every call.
```

## Variance: out and in, Declared Once

```kotlin
// A read-only producer: it only ever RETURNS T, never accepts one as a parameter.
interface Producer<out T> {
    fun produce(): T
}

class AnimalShelter : Producer<Animal> {
    override fun produce(): Animal = Animal("Generic Animal")
}

class DogShelter : Producer<Dog> {
    override fun produce(): Dog = Dog("Rex")
}

open class Animal(val name: String)
class Dog(name: String) : Animal(name)

fun printProduced(producer: Producer<Animal>) {
    println(producer.produce().name)
}

fun main() {
    // A Producer<Dog> can be used wherever a Producer<Animal> is expected —
    // legal ONLY because Producer declared <out T> once, up front.
    printProduced(DogShelter())
    printProduced(AnimalShelter())
}
```

```text
Rex
Generic Animal
```

**Walkthrough:** `interface Producer<out T>` marks `T` as **covariant** using the `out` keyword — declared exactly once, on the interface itself. This states, permanently, "every use of `T` in this interface only ever appears as a return type (a producer position), never as a parameter type," which is precisely what makes `Producer<Dog>` safely usable anywhere a `Producer<Animal>` is expected: every `Dog` genuinely *is* an `Animal` (Level 11's inheritance), so anything that only ever *hands you* a `T` can safely hand you a more specific one instead.

**SE lens:** This is Kotlin's alternative to Java's `? extends T` wildcard from `java-fundamentals` Level 19's PECS mnemonic — "Producer Extends." Java requires writing `List<? extends Animal>` at *every single call site* that needs this flexibility, and a caller has to correctly remember which direction (`extends` or `super`) applies each time. Kotlin's `out T`, declared once on `Producer` itself, means every caller everywhere automatically gets the correct, safe variance — there's no wildcard to get backwards, because the choice was made once, by the type's own author, not re-decided at every use.

```check
Why may a `List<String>` be passed where a `List<Any>` is expected, but a `MutableList<String>` may not be passed as a `MutableList<Any>`?
- [x] `List<out E>` only hands elements out, so treating strings as `Any` is safe; a `MutableList<Any>` would let someone `add(42)` into a list of strings :: That's variance: `out` marks types that are only produced, which makes the substitution safe.
- [ ] `MutableList` is a Java type :: It's about reading versus writing, not where the type comes from.
- [ ] Both are allowed :: Only the read-only one is.
```

## Recognition

```text
Today: generic functions/classes, bounded type parameters, declaration-site variance

Also recognized in: Java's own generics and PECS wildcards (Level 19 of
java-fundamentals — what Kotlin's out/in replaces), C#'s out/in variance
keywords (nearly identical syntax and meaning to Kotlin's, both stated at
declaration site), and Scala's +T/-T variance annotations, which directly
inspired Kotlin's own out/in choice.
```

## Challenge: generic_stack

Write `class Stack<T>`, storing its items in a private `MutableList<T>`:

- `fun push(item: T)` adds to the top;
- `fun pop(): T?` removes and returns the top item, or `null` if the stack is empty;
- `fun peek(): T?` returns the top item without removing it;
- `val size: Int` and `fun isEmpty(): Boolean`;
- `fun toList(): List<T>`: a copy, top item first.

One class works for any type: `Stack<Int>`, `Stack<String>`, even `Stack<Int?>`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep the top at the end of the list: `push` is `items.add(item)`, and `peek` is `items.lastOrNull()`.
---
`pop`: `if (items.isEmpty()) null else items.removeAt(items.size - 1)`.
---
`toList()` is `items.reversed()`, which is a new list, so callers can't change the stack through it.
```

```challenge
class Stack<T> {
    private val items = mutableListOf<T>()

    fun push(item: T) {
        TODO()
    }

    fun pop(): T? = TODO()

    fun peek(): T? = TODO()

    val size: Int
        get() = TODO()

    fun isEmpty(): Boolean = TODO()

    fun toList(): List<T> = TODO()
}
```

```test
val stack = Stack<Int>()
assert stack.isEmpty() && stack.pop() == null && stack.peek() == null && stack.size == 0
stack.push(1); stack.push(2); stack.push(3)
assert !stack.isEmpty() && stack.peek() == 3 && stack.size == 3 && stack.toList() == listOf(3, 2, 1)
assert stack.pop() == 3 && stack.peek() == 2 && stack.size == 2
val words = Stack<String>(); words.push("a"); words.push("b")
assert words.pop() == "b" && !words.isEmpty() && words.pop() == "a" && words.pop() == null && words.isEmpty()
val copy = stack.toList()
assert (copy as? MutableList<Int>)?.let { runCatching { it.clear() } } != null && stack.size == 2
```

```solution
class Stack<T> {
    private val items = mutableListOf<T>()

    fun push(item: T) {
        items.add(item)
    }

    fun pop(): T? = if (items.isEmpty()) null else items.removeAt(items.size - 1)

    fun peek(): T? = items.lastOrNull()

    val size: Int
        get() = items.size

    fun isEmpty(): Boolean = items.isEmpty()

    fun toList(): List<T> = items.reversed()
}
```

## Challenge: bounded_helpers

Write three generic functions, each bounded by `T : Comparable<T>` so values can be compared with `<`, `>` and `compareTo`:

- `fun <T : Comparable<T>> maxOf3(a: T, b: T, c: T): T`;
- `fun <T : Comparable<T>> List<T>.isSorted(): Boolean`: true when every element is at most the next (an empty or one-element list is sorted);
- `fun <T : Comparable<T>> T.clampTo(low: T, high: T): T`, which throws `IllegalArgumentException` when `low > high`.

They work for `Int`, `String`, `Double`, and any class of your own that implements `Comparable`. The tests use one.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`var m = a; if (b > m) m = b; if (c > m) m = c; return m`. `>` on a `Comparable` calls `compareTo`.
---
`isSorted`: `(0 until size - 1).all { this[it] <= this[it + 1] }`. For an empty list, `0 until -1` is empty, and `all` of nothing is `true`.
---
`clampTo`: `require(low <= high)`, then `if (this < low) low else if (this > high) high else this`.
```

```challenge
fun <T : Comparable<T>> maxOf3(a: T, b: T, c: T): T = TODO()

fun <T : Comparable<T>> List<T>.isSorted(): Boolean = TODO()

fun <T : Comparable<T>> T.clampTo(low: T, high: T): T = TODO()
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
assert maxOf3(3, 9, 4) == 9 && maxOf3("pear", "apple", "zoo") == "zoo" && maxOf3(1.5, 1.5, -2.0) == 1.5
assert listOf(1, 2, 2, 5).isSorted() && !listOf(1, 3, 2).isSorted() && listOf<Int>().isSorted() && listOf("a").isSorted() && listOf("a", "b", "c").isSorted()
assert 15.clampTo(0, 10) == 10 && (-3).clampTo(0, 10) == 0 && "m".clampTo("a", "f") == "f" && 5.clampTo(5, 5) == 5
data class Version(val n: Int) : Comparable<Version> { override fun compareTo(other: Version) = n.compareTo(other.n) }
assert maxOf3(Version(2), Version(7), Version(3)) == Version(7) && listOf(Version(1), Version(4)).isSorted() && Version(9).clampTo(Version(1), Version(5)) == Version(5)
assert throws(IllegalArgumentException::class.java) { 1.clampTo(10, 0) } && !listOf(2, 1).isSorted()
```

```solution
fun <T : Comparable<T>> maxOf3(a: T, b: T, c: T): T {
    var m = a
    if (b > m) m = b
    if (c > m) m = c
    return m
}

fun <T : Comparable<T>> List<T>.isSorted(): Boolean = (0 until size - 1).all { this[it] <= this[it + 1] }

fun <T : Comparable<T>> T.clampTo(low: T, high: T): T {
    require(low <= high) { "low must not exceed high" }
    return if (this < low) low else if (this > high) high else this
}
```

## Challenge: lru_cache

A generic class can take two type parameters. Write `class LruCache<K, V>(private val capacity: Int)`, a small cache that forgets the item used least recently:

- the constructor throws `IllegalArgumentException` if `capacity` is less than 1;
- `fun put(key: K, value: V)` stores or replaces a value. If that makes the cache too big, the least recently used entry is removed;
- `fun get(key: K): V?` returns the value or `null`. A successful `get` counts as using that key;
- `val size: Int` and `fun keys(): List<K>`, from least to most recently used.

A `LinkedHashMap` keeps its keys in insertion order. Removing a key and putting it back moves it to the end, the "most recently used" end.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`private val map = LinkedHashMap<K, V>()`. Use `init { require(capacity >= 1) }`.
---
`get`: `val v = map.remove(key) ?: return null; map[key] = v; return v`. Removing and re-adding moves the key to the end. (This simple version treats a stored `null` value as missing; that's fine here.)
---
`put`: `map.remove(key); map[key] = value; if (map.size > capacity) map.remove(map.keys.first())`. The first key is the least recently used.
```

```challenge
class LruCache<K, V>(private val capacity: Int) {
    // TODO

    fun put(key: K, value: V) {
        TODO()
    }

    fun get(key: K): V? = TODO()

    val size: Int
        get() = TODO()

    fun keys(): List<K> = TODO()
}
```

```test
fun throws(kind: Class<out Throwable>, action: () -> Unit): Boolean = try { action(); false } catch (e: Throwable) { kind.isInstance(e) }
val c = LruCache<String, Int>(2)
c.put("a", 1); c.put("b", 2)
assert c.get("a") == 1 && c.keys() == listOf("b", "a")
c.put("c", 3)
assert c.get("b") == null && c.keys() == listOf("a", "c") && c.size == 2
c.put("a", 10)
assert c.keys() == listOf("c", "a") && c.get("a") == 10 && c.size == 2 && c.get("zzz") == null
val nums = LruCache<Int, String>(1); nums.put(1, "one"); nums.put(2, "two")
assert nums.get(1) == null && nums.get(2) == "two" && nums.size == 1
assert throws(IllegalArgumentException::class.java) { LruCache<String, String>(0) }
```

```solution
class LruCache<K, V>(private val capacity: Int) {
    private val map = LinkedHashMap<K, V>()

    init {
        require(capacity >= 1) { "capacity must be at least 1" }
    }

    fun put(key: K, value: V) {
        map.remove(key)
        map[key] = value
        if (map.size > capacity) map.remove(map.keys.first())
    }

    fun get(key: K): V? {
        val v = map.remove(key) ?: return null
        map[key] = v
        return v
    }

    val size: Int
        get() = map.size

    fun keys(): List<K> = map.keys.toList()
}
```
