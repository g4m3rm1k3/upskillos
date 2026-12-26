---
series: java-fundamentals
level: 16
title: Collections & Streams
lang: java
---

# Collections & Streams

Level 2's plain arrays have a fixed size, decided the moment they're created. `java.util` provides the **Java Collections Framework** — `ArrayList`, `HashMap`, `HashSet`, and more — all generic (Level 12's `<T>`, applied throughout the standard library itself), resizable, and type-safe. Java 8 added the **Streams API** on top, letting data transformations (filter, map, sort, collect) be expressed as a declarative pipeline of lambdas (Level 14) rather than a manually written loop.

## ArrayList&lt;E&gt;

```java
import java.util.ArrayList;
import java.util.Collections;

public class Main {
    public static void main(String[] args) {
        ArrayList<String> names = new ArrayList<>();
        names.add("Alice");
        names.add("Bob");
        names.add("Charlie");
        names.add("Dave");

        System.out.println("Size: " + names.size());
        System.out.println("First: " + names.get(0));

        names.remove("Bob");
        Collections.sort(names);

        for (String name : names) {
            System.out.println(name);
        }
    }
}
```

```text
Size: 4
First: Alice
Alice
Charlie
Dave
```

`ArrayList<String>` — a resizable array, `Box<T>`'s own idea (Level 12) applied to a real, standard-library collection: `<String>` fixes the element type for this specific list, checked at compile time. `new ArrayList<>()` — the diamond operator (Level 12) again, inferring `<String>` from the variable's own declared type.

`names.get(0)` — O(1) random access. Unlike a plain array (Level 2), there is no `names[0]` syntax — every access goes through a real method call instead. `names.remove("Bob")` — O(n) linear scan to find and remove the first matching element. `Collections.sort(names)` — sorts alphabetically, using `String`'s own `compareTo` (Level 4) internally.

`for (String name : names)` — the enhanced `for` loop, first seen back in Level 2's array iteration, works identically here — it accepts any `Iterable<T>`, which `ArrayList<T>` is.

## HashMap&lt;K, V&gt;

```java
import java.util.HashMap;

public class Main {
    public static void main(String[] args) {
        HashMap<String, Integer> scores = new HashMap<>();
        scores.put("Alice", 92);
        scores.put("Bob", 78);
        scores.put("Charlie", 85);

        System.out.println(scores.get("Alice"));
        System.out.println(scores.containsKey("Dave"));
        scores.put("Bob", 80);

        for (var entry : scores.entrySet()) {
            System.out.println(entry.getKey() + ": " + entry.getValue());
        }
    }
}
```

```text
92
false
Bob: 80
Alice: 92
Charlie: 85
```

`scores.put(key, value)` — inserts or overwrites; calling `put("Bob", 80)` a second time replaces the earlier `78`, rather than adding a second entry. `scores.get(key)` — O(1) average lookup; returns `null` if the key doesn't exist (a real case where `Optional`, from Level 13, would be a genuine improvement over `HashMap`'s own historical `null`-returning `get`). `scores.containsKey(key)` — O(1) existence check, the safe way to test for a key without risking a `null` result.

`scores.entrySet()` — returns a `Set<Map.Entry<K,V>>`; each entry exposes `.getKey()` and `.getValue()`. `var entry` — Java infers `entry`'s real type (`Map.Entry<String, Integer>`) from the loop's own source, the same inference the diamond operator already relied on.

**CS lens:** `HashMap` is a real hash table: each key is hashed to a bucket index, and its value is stored in that bucket. Average O(1) `put`/`get`; worst case O(n) if many keys collide into the same bucket. Iteration order is not guaranteed — in the output above `Bob` prints before `Alice`, although `Alice` went in first. The order entries print in isn't the order they were inserted, and isn't required to stay consistent across runs. `LinkedHashMap` preserves insertion order; `TreeMap` keeps entries sorted by key — both real, standard alternatives when order actually matters.

```check
`Map<String, Integer> stock` doesn't contain `"pear"`. What does `int n = stock.get("pear");` do?
- [ ] Sets `n` to 0 :: `get` returns `null` for a missing key, and `null` can't become an `int`.
- [x] Throws `NullPointerException`: `get` returns `null`, and unboxing `null` into an `int` fails :: Use `stock.getOrDefault("pear", 0)`, or check `containsKey` first.
- [ ] Doesn't compile :: The compiler allows the unboxing; it fails only when the program runs.
```

```check
`List<Integer> list = new ArrayList<>(List.of(5, 9, 1));` What is `list` after `list.remove(1);`?
- [x] `[5, 1]`: with an `int` argument, `remove` removes by **index**, and index 1 holds 9 :: To remove the value 1, pass an object: `list.remove(Integer.valueOf(1))`.
- [ ] `[5, 9]` :: That would remove the value 1; an `int` argument picks the index version of `remove`.
- [ ] `[9, 1]` :: Indexes start at 0, so index 1 is the second element.
```

```check
`Map<String, Integer> stock` doesn't contain `"pear"`. What does `int n = stock.get("pear");` do?
- [ ] Sets `n` to 0 :: `get` returns `null` for a missing key, and `null` can't become an `int`.
- [x] Throws `NullPointerException`: `get` returns `null`, and unboxing `null` into an `int` fails :: Use `stock.getOrDefault("pear", 0)`, or check `containsKey` first.
- [ ] Doesn't compile :: The compiler allows the unboxing; it fails only when the program runs.
```

```check
`List<Integer> list = new ArrayList<>(List.of(5, 9, 1));` What is `list` after `list.remove(1);`?
- [x] `[5, 1]`: with an `int` argument, `remove` removes by **index**, and index 1 holds 9 :: To remove the value 1, pass an object: `list.remove(Integer.valueOf(1))`.
- [ ] `[5, 9]` :: That would remove the value 1; an `int` argument picks the index version of `remove`.
- [ ] `[9, 1]` :: Indexes start at 0, so index 1 is the second element.
```

## The Streams API

```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<Integer> scores = Arrays.asList(88, 92, 75, 95, 83, 62, 91);

        List<Integer> passing = scores.stream()
            .filter(s -> s >= 70)
            .sorted()
            .collect(Collectors.toList());

        double avg = scores.stream()
            .mapToInt(Integer::intValue)
            .average()
            .orElse(0);

        List<String> labels = scores.stream()
            .map(s -> s >= 70 ? "pass" : "fail")
            .collect(Collectors.toList());

        System.out.println(passing);
        System.out.printf("Average: %.1f%n", avg);
        System.out.println(labels);
    }
}
```

```text
[75, 83, 88, 91, 92, 95]
Average: 83.7
[pass, pass, pass, pass, pass, fail, pass]
```

`scores.stream()` — creates a `Stream<Integer>` from the list. Streams are **lazy** — nothing is actually computed yet, just described.

`.filter(s -> s >= 70)` — the lambda from Level 14, now used as a `Predicate` (also Level 14): keeps only elements where it returns `true`. `.sorted()` — sorts in natural order. `.collect(Collectors.toList())` — the **terminal operation** that finally materializes the whole pipeline into a real `List`; nothing before this line actually ran until `collect` demanded a result.

`.mapToInt(Integer::intValue)` — converts `Stream<Integer>` to an `IntStream` for numeric-specific operations; `Integer::intValue` is the method reference syntax from Level 14. `.average()` — returns an `OptionalDouble` (Level 13's own `Optional` idea, specialized for primitives — an empty stream genuinely has no average to report). `.orElse(0)` — unwraps it, falling back to `0` if the stream had been empty.

`.map(s -> s >= 70 ? "pass" : "fail")` — transforms each `Integer` into a `String`, returning `Stream<String>` — Level 7's ternary operator, now used inside a lambda.

**SE lens:** The Streams API follows the same lazy-pipeline model as C#'s LINQ or Python's generators, if you've encountered either. Building the pipeline (`.filter(...).sorted()...`) is cheap and does no real work; computation happens only at the terminal operation (`collect`, `average`, `forEach`). This laziness lets the JVM fuse operations together — a `filter` immediately followed by a `map` immediately followed by `collect` can run in a single pass over the data, rather than building a full intermediate list after every single step the way a naive, eager implementation would.

## Challenge: word_frequency

Write two methods:

- `static Map<String, Integer> wordFrequency(List<String> words)`: how often each word appears. Count `"The"` and `"the"` as the same word: use the lower-case form as the key. Skip blank entries. Use a loop with `getOrDefault` (or `merge`).
- `static List<String> mostCommon(Map<String, Integer> counts, int n)`: the `n` most frequent words, most frequent first. Words with the same count go in alphabetical order, so the answer is always the same. If `n` is more than the number of words, return them all.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`String key = w.toLowerCase(Locale.ROOT); counts.put(key, counts.getOrDefault(key, 0) + 1);` `counts.merge(key, 1, Integer::sum)` does the same in one call.
---
Sort the entries: `new ArrayList<>(counts.entrySet())`, then sort with a comparator that compares counts in reverse, and names when the counts are equal.
---
`Map.Entry.<String, Integer>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey())`. Then take the first `Math.min(n, size)` keys.
```

```challenge
static Map<String, Integer> wordFrequency(List<String> words) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static List<String> mostCommon(Map<String, Integer> counts, int n) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
Map<String, Integer> freq = wordFrequency(List.of("The", "quick", "brown", "fox", "the", "QUICK", "the", " "));
assert freq.get("the") == 3 && freq.get("quick") == 2 && freq.get("fox") == 1
assert freq.size() == 4 && !freq.containsKey("The") && freq.getOrDefault(" ", 0) == 0
assert mostCommon(freq, 2).equals(List.of("the", "quick")) && mostCommon(freq, 3).equals(List.of("the", "quick", "brown"))
assert mostCommon(freq, 10).equals(List.of("the", "quick", "brown", "fox")) && mostCommon(Map.of(), 3).isEmpty()
assert mostCommon(Map.of("b", 1, "a", 1, "c", 2), 3).equals(List.of("c", "a", "b")) && wordFrequency(List.of()).isEmpty()
```

```solution
static Map<String, Integer> wordFrequency(List<String> words) {
    Map<String, Integer> counts = new HashMap<>();
    for (String w : words) {
        if (w.isBlank()) continue;
        String key = w.toLowerCase(Locale.ROOT);
        counts.put(key, counts.getOrDefault(key, 0) + 1);
    }
    return counts;
}

static List<String> mostCommon(Map<String, Integer> counts, int n) {
    List<Map.Entry<String, Integer>> entries = new ArrayList<>(counts.entrySet());
    entries.sort(Map.Entry.<String, Integer>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()));
    List<String> result = new ArrayList<>();
    for (int i = 0; i < Math.min(n, entries.size()); i++) result.add(entries.get(i).getKey());
    return result;
}
```

## Challenge: inventory

A shop keeps stock as a `Map<String, Integer>` from item name to quantity. Write:

- `static Map<String, Integer> restock(Map<String, Integer> stock, Map<String, Integer> delivery)`: a **new** map with the delivery added. Items in both are summed, and new items are added. Neither input changes.
- `static List<String> lowStock(Map<String, Integer> stock, int limit)`: the names of items with fewer than `limit` left, in alphabetical order. The order of a `HashMap` is not something you can rely on, so sort before returning.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Copy first: `Map<String, Integer> result = new HashMap<>(stock);`. Then `result.merge(item, qty, Integer::sum)` for each delivery entry.
---
Loop over a map with `for (Map.Entry<String, Integer> e : delivery.entrySet())`, then use `e.getKey()` and `e.getValue()`.
---
`lowStock`: collect the keys whose value is `< limit`, then `Collections.sort(names)`.
```

```challenge
static Map<String, Integer> restock(Map<String, Integer> stock, Map<String, Integer> delivery) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static List<String> lowStock(Map<String, Integer> stock, int limit) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
Map<String, Integer> stock = new HashMap<>(Map.of("pen", 10, "ink", 2, "pad", 0, "cap", 5));
Map<String, Integer> after = restock(stock, Map.of("ink", 8, "tape", 3));
assert after.get("ink") == 10 && after.get("tape") == 3 && after.get("pen") == 10 && after.size() == 5
assert stock.get("ink") == 2 && !stock.containsKey("tape") && after != stock
assert lowStock(stock, 5).equals(List.of("ink", "pad")) && lowStock(stock, 6).equals(List.of("cap", "ink", "pad"))
assert lowStock(after, 5).equals(List.of("pad", "tape")) && lowStock(stock, 0).isEmpty()
assert restock(Map.of(), Map.of("x", 1)).equals(Map.of("x", 1)) && restock(Map.of("y", 2), Map.of()).equals(Map.of("y", 2))
```

```solution
static Map<String, Integer> restock(Map<String, Integer> stock, Map<String, Integer> delivery) {
    Map<String, Integer> result = new HashMap<>(stock);
    for (Map.Entry<String, Integer> e : delivery.entrySet()) {
        result.merge(e.getKey(), e.getValue(), Integer::sum);
    }
    return result;
}

static List<String> lowStock(Map<String, Integer> stock, int limit) {
    List<String> names = new ArrayList<>();
    for (Map.Entry<String, Integer> e : stock.entrySet()) {
        if (e.getValue() < limit) names.add(e.getKey());
    }
    Collections.sort(names);
    return names;
}
```

## Challenge: remove_and_dedupe

Two everyday list jobs that are easy to get wrong:

- `static void removeShort(List<String> words, int minLength)`: removes, **from the list itself**, every word shorter than `minLength`. Calling `words.remove(w)` inside a for-each loop throws `ConcurrentModificationException`: the loop notices that the list changed under it. Use `words.removeIf(...)`, or an `Iterator` and its own `remove()`.
- `static List<Integer> dedupe(List<Integer> items)`: a new list without repeats, keeping each value's **first** position. `[3, 1, 3, 2, 1]` → `[3, 1, 2]`. A `HashSet` forgets the order; a `LinkedHashSet` keeps it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`removeShort` is one line: `words.removeIf(w -> w.length() < minLength);`.
---
`new LinkedHashSet<>(items)` drops the repeats and keeps the first-seen order. Wrap it: `return new ArrayList<>(new LinkedHashSet<>(items));`.
---
`removeShort` returns `void`: the caller sees the change because it passed in the list object itself, not a copy.
```

```challenge
static void removeShort(List<String> words, int minLength) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static List<Integer> dedupe(List<Integer> items) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Run { static List<String> after(int min, String... ws) { List<String> list = new ArrayList<>(List.of(ws)); removeShort(list, min); return list; } }
assert Run.after(3, "a", "tree", "is", "big", "ox").equals(List.of("tree", "big"))
assert Run.after(3, "to", "be", "or").isEmpty() && Run.after(1, "a", "b").equals(List.of("a", "b")) && Run.after(5, "short", "tiny", "longer").equals(List.of("short", "longer"))
assert dedupe(List.of(3, 1, 3, 2, 1)).equals(List.of(3, 1, 2)) && dedupe(List.of()).isEmpty()
assert dedupe(List.of(9, 8, 7, 9, 8, 7, 1)).equals(List.of(9, 8, 7, 1)) && dedupe(List.of(5, 5, 5)).equals(List.of(5))
class Keep { static boolean inputKept() { List<Integer> in = new ArrayList<>(List.of(2, 2, 1)); List<Integer> out = dedupe(in); return in.equals(List.of(2, 2, 1)) && out.equals(List.of(2, 1)); } }
assert Keep.inputKept()
```

```solution
static void removeShort(List<String> words, int minLength) {
    words.removeIf(w -> w.length() < minLength);
}

static List<Integer> dedupe(List<Integer> items) {
    return new ArrayList<>(new LinkedHashSet<>(items));
}
```
