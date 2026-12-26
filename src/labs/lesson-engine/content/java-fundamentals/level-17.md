---
series: java-fundamentals
level: 17
title: Streams Deep Dive
lang: java
---

# Streams Deep Dive

Level 16 covered `filter`, `map`, `sorted`, and the basic `collect(Collectors.toList())`. Real stream pipelines lean on several more operations — grouping, joining, folding a whole stream down to one value, and sorting by something other than natural order.

## Grouping and Joining

```java
import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        List<String> words = Arrays.asList("apple", "banana", "avocado", "blueberry", "cherry");

        Map<Character, List<String>> byFirstLetter = words.stream()
            .collect(Collectors.groupingBy(w -> w.charAt(0)));

        System.out.println(byFirstLetter.get('a'));
        System.out.println(byFirstLetter.get('b'));

        String joined = words.stream().collect(Collectors.joining(", "));
        System.out.println(joined);
    }
}
```

```text
[apple, avocado]
[banana, blueberry]
apple, banana, avocado, blueberry, cherry
```

`Collectors.groupingBy(w -> w.charAt(0))` — a different kind of terminal collector than Level 16's `toList()`: instead of one list, it produces a `Map<Character, List<String>>`, bucketing every element by whatever key the lambda computes (each word's first character). Every `"apple"`/`"avocado"` pair sharing key `'a'` ends up together in one list, without a hand-written loop and `HashMap.computeIfAbsent` (Level 16's own `getOrDefault` pattern, generalized).

`Collectors.joining(", ")` — concatenates every element into one `String`, with `", "` inserted between each — the stream equivalent of `String.join` (Level 4), reachable from inside a pipeline instead of needing an already-built array.

## reduce — Folding a Stream Down to One Value

```java
import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> nums = Arrays.asList(1, 2, 3, 4, 5);
        int sum = nums.stream().reduce(0, (a, b) -> a + b);
        System.out.println(sum);

        Optional<Integer> max = nums.stream().reduce((a, b) -> a > b ? a : b);
        System.out.println(max.get());
    }
}
```

```text
15
5
```

`nums.stream().reduce(0, (a, b) -> a + b)` — **reduce** combines every element into a single result by repeatedly applying a lambda: start with `0` (the **identity** — the starting accumulator value, and also the correct answer for an empty stream), then `0 + 1 = 1`, `1 + 2 = 3`, `3 + 3 = 6`, `6 + 4 = 10`, `10 + 5 = 15`. `a` is the running accumulated value; `b` is the next element.

`nums.stream().reduce((a, b) -> a > b ? a : b)` — the single-argument overload, with no identity supplied — because there's no safe universal "starting max" the way `0` safely starts a sum. Since a stream might genuinely be empty (with no element to return at all), this overload returns `Optional<Integer>` (Level 13) instead of a bare `Integer` — `.get()` unwraps it here since `nums` is known non-empty.

**CS lens:** `reduce` is the general form every specific stream terminal operation (`sum`, `average`, `count`, even `collect` itself) is really built from — "combine a sequence of values into one, using some combining rule" is the same fold/reduce pattern found in nearly every language with functional-style collection processing (Python's `functools.reduce`, JavaScript's `Array.prototype.reduce`, and this exact idea again if this course's own C# curriculum's LINQ `Aggregate` has been covered).

## Sorting With a Comparator

```java
import java.util.*;
import java.util.stream.*;

public class Main {
    record Person(String name, int age) {}

    public static void main(String[] args) {
        List<Person> people = Arrays.asList(
            new Person("Alice", 30),
            new Person("Bob", 25),
            new Person("Charlie", 35)
        );

        List<Person> sorted = people.stream()
            .sorted(Comparator.comparing(Person::age))
            .collect(Collectors.toList());

        for (Person p : sorted) System.out.println(p.name() + " " + p.age());

        List<Person> sortedDesc = people.stream()
            .sorted(Comparator.comparing(Person::age).reversed())
            .collect(Collectors.toList());
        System.out.println(sortedDesc.get(0).name());
    }
}
```

```text
Bob 25
Alice 30
Charlie 35
Charlie
```

`Comparator.comparing(Person::age)` — `Person` (Level 15's own `record`) has no natural ordering of its own the way `String` or `Integer` do, so `sorted()` alone (Level 16's version, with no arguments) wouldn't know how to order `Person` objects. `Comparator.comparing(...)` builds one on the fly, from the method reference `Person::age` (Level 14) — "sort by whatever `age()` returns."

`.reversed()` — flips any `Comparator`'s own order; chained directly onto `Comparator.comparing(Person::age)`, it produces "sort by age, highest first" without writing a second, separate comparison from scratch.

```check
What is `Stream.of(1, 2, 3).reduce(10, Integer::sum)`?
- [ ] `6` :: The first argument, the identity, is the starting value, and the elements are added to it.
- [x] `16`: `reduce` starts from 10 and adds each element :: The identity should leave values unchanged (0 for a sum, 1 for a product); 10 here is a bug that skews every total.
- [ ] `Optional[16]` :: Only the one-argument `reduce` returns an `Optional`; with an identity there is always a value.
```

```check
What does `Stream.of("a", "bb", "cc").collect(Collectors.groupingBy(String::length))` produce?
- [x] `{1=[a], 2=[bb, cc]}`: a `Map<Integer, List<String>>` from each length to the words that have it :: Add a second collector to change the lists: `groupingBy(String::length, Collectors.counting())` gives `{1=1, 2=2}`.
- [ ] `{a=1, bb=2, cc=2}` :: The function's result (the length) becomes the key, not the value.
- [ ] `{1=1, 2=2}` :: That needs `Collectors.counting()` as the second argument.
```

```check
What is `Stream.of(1, 2, 3).reduce(10, Integer::sum)`?
- [ ] `6` :: The first argument, the identity, is the starting value, and the elements are added to it.
- [x] `16`: `reduce` starts from 10 and adds each element :: The identity should leave values unchanged (0 for a sum, 1 for a product); 10 here is a bug that skews every total.
- [ ] `Optional[16]` :: Only the one-argument `reduce` returns an `Optional`; with an identity there is always a value.
```

```check
What does `Stream.of("a", "bb", "cc").collect(Collectors.groupingBy(String::length))` produce?
- [x] `{1=[a], 2=[bb, cc]}`: a `Map<Integer, List<String>>` from each length to the words that have it :: Add a second collector to change the lists: `groupingBy(String::length, Collectors.counting())` gives `{1=1, 2=2}`.
- [ ] `{a=1, bb=2, cc=2}` :: The function's result (the length) becomes the key, not the value.
- [ ] `{1=1, 2=2}` :: That needs `Collectors.counting()` as the second argument.
```

## flatMap — Flattening Nested Streams

```java
import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        List<List<Integer>> nested = Arrays.asList(
            Arrays.asList(1, 2, 3),
            Arrays.asList(4, 5),
            Arrays.asList(6)
        );

        List<Integer> flat = nested.stream()
            .flatMap(list -> list.stream())
            .collect(Collectors.toList());

        System.out.println(flat);
    }
}
```

```text
[1, 2, 3, 4, 5, 6]
```

`nested.stream()` — a `Stream<List<Integer>>`: each element is itself a whole list, not a single number. Plain `.map(list -> list.stream())` would produce a `Stream<Stream<Integer>>` — a stream of streams, one level too deep to `collect` into a flat `List<Integer>` directly.

`.flatMap(list -> list.stream())` — maps each element to its own stream, *then* merges all of those streams together into one single, flat stream — exactly the difference from `.map(...)`: one level of nesting is removed as part of the operation itself, not left for a second pass to clean up.

**SE lens:** Every operation in this lesson — `groupingBy`, `reduce`, `Comparator.comparing`, `flatMap` — replaces a hand-written loop that would otherwise need its own local accumulator variable, its own explicit iteration, and its own bug surface (an off-by-one, a forgotten edge case). The tradeoff is real, not one-sided: a deeply chained stream pipeline can be genuinely harder to read and step through in a debugger than the equivalent loop, especially for someone unfamiliar with the specific collectors involved. Reach for a stream pipeline when the transformation really is a clear, linear sequence of filter/map/collect steps; reach for a plain loop when the logic has real branching, early returns, or side effects that don't fit that shape naturally.

## Challenge: group_and_count

Write two grouping methods with `Collectors.groupingBy`:

- `static Map<Integer, Long> groupAndCount(List<String> words)`: each word length → how many words have it.
- `static Map<Character, List<String>> byFirstLetter(List<String> words)`: each first letter, in lower case → the words starting with it, in alphabetical order. Skip empty strings. Return a `TreeMap`, so the letters come out in order: `groupingBy(key, TreeMap::new, downstream)`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`groupAndCount`: `words.stream().collect(Collectors.groupingBy(String::length, Collectors.counting()))`.
---
For `byFirstLetter`, filter out empty words, sort the stream with `.sorted()`, then group by `w -> Character.toLowerCase(w.charAt(0))`. The words in each group keep the stream's order.
---
`Collectors.groupingBy(w -> Character.toLowerCase(w.charAt(0)), TreeMap::new, Collectors.toList())`.
```

```challenge
static Map<Integer, Long> groupAndCount(List<String> words) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static Map<Character, List<String>> byFirstLetter(List<String> words) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
List<String> words = List.of("cat", "dog", "bird", "ox", "of");
assert groupAndCount(words).get(3) == 2L && groupAndCount(words).get(4) == 1L && groupAndCount(words).get(2) == 2L
assert groupAndCount(words).size() == 3 && groupAndCount(List.of()).isEmpty()
assert byFirstLetter(List.of("pear", "Apple", "plum", "avocado", "")).toString().equals("{a=[Apple, avocado], p=[pear, plum]}")
assert byFirstLetter(List.of("b", "a", "c")).keySet().toString().equals("[a, b, c]") && byFirstLetter(List.of("zeta", "Zed")).get('z').equals(List.of("Zed", "zeta"))
assert byFirstLetter(List.of()).isEmpty() && byFirstLetter(List.of("x")) instanceof TreeMap
```

```solution
static Map<Integer, Long> groupAndCount(List<String> words) {
    return words.stream().collect(Collectors.groupingBy(String::length, Collectors.counting()));
}

static Map<Character, List<String>> byFirstLetter(List<String> words) {
    return words.stream()
        .filter(w -> !w.isEmpty())
        .sorted()
        .collect(Collectors.groupingBy(w -> Character.toLowerCase(w.charAt(0)), TreeMap::new, Collectors.toList()));
}
```

## Challenge: top_students

Using `record Student(String name, int score)`, write with streams:

- `static List<String> topN(List<Student> students, int n)`: the names of the `n` best students, highest score first. Equal scores go in alphabetical order of name.
- `static double average(List<Student> students)`: the mean score, or `0` for an empty list. `mapToInt(...).average()` returns an `OptionalDouble`, because an empty list has no average.
- `static int total(List<Student> students)`: the sum of scores, with `reduce`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Comparator.comparingInt(Student::score).reversed().thenComparing(Student::name)` puts the highest scores first and breaks ties by name.
---
`.sorted(byRank).limit(n).map(Student::name).collect(Collectors.toList())`. `limit` copes with `n` being bigger than the list.
---
`average`: `students.stream().mapToInt(Student::score).average().orElse(0)`. `total`: `students.stream().map(Student::score).reduce(0, Integer::sum)`.
```

```challenge
record Student(String name, int score) {}

static List<String> topN(List<Student> students, int n) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static double average(List<Student> students) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static int total(List<Student> students) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
List<Student> cls = List.of(new Student("Cy", 88), new Student("Ada", 95), new Student("Bo", 88), new Student("Di", 70));
assert topN(cls, 2).equals(List.of("Ada", "Bo")) && topN(cls, 3).equals(List.of("Ada", "Bo", "Cy"))
assert topN(cls, 10).equals(List.of("Ada", "Bo", "Cy", "Di")) && topN(cls, 0).isEmpty() && topN(List.of(), 3).isEmpty()
assert average(cls) == 85.25 && average(List.of()) == 0 && average(List.of(new Student("X", 7))) == 7
assert total(cls) == 341 && total(List.of()) == 0
assert cls.get(0).name().equals("Cy")
```

```solution
record Student(String name, int score) {}

static List<String> topN(List<Student> students, int n) {
    Comparator<Student> byRank = Comparator.comparingInt(Student::score).reversed().thenComparing(Student::name);
    return students.stream().sorted(byRank).limit(n).map(Student::name).collect(Collectors.toList());
}

static double average(List<Student> students) {
    return students.stream().mapToInt(Student::score).average().orElse(0);
}

static int total(List<Student> students) {
    return students.stream().map(Student::score).reduce(0, Integer::sum);
}
```

## Challenge: all_tags

Each post has a list of tags, so all the posts together are a `List<List<String>>`. Write with `flatMap`:

- `static List<String> allTags(List<List<String>> posts)`: every tag used anywhere, in lower case, with surrounding spaces trimmed, without repeats, sorted alphabetically.
- `static Map<String, Long> tagCounts(List<List<String>> posts)`: how many times each (lower-case, trimmed) tag was used across all posts.

`map` would give a stream of lists; `flatMap(List::stream)` gives one stream of all the tags.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`posts.stream().flatMap(List::stream)` turns the posts into one stream of tags.
---
Then `.map(t -> t.trim().toLowerCase(Locale.ROOT)).distinct().sorted().collect(Collectors.toList())`.
---
`tagCounts` uses the same first two steps, then `.collect(Collectors.groupingBy(t -> t, Collectors.counting()))`. `Function.identity()` works for the key too.
```

```challenge
static List<String> allTags(List<List<String>> posts) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static Map<String, Long> tagCounts(List<List<String>> posts) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
List<List<String>> posts = List.of(List.of("Java", "streams"), List.of(), List.of(" java", "Records", "streams"), List.of("JAVA ", "java"));
assert allTags(posts).equals(List.of("java", "records", "streams"))
assert allTags(List.of()).isEmpty() && allTags(List.of(List.of(), List.of())).isEmpty()
assert tagCounts(posts).get("java") == 4L && tagCounts(posts).get("streams") == 2L && tagCounts(posts).get("records") == 1L
assert tagCounts(posts).size() == 3 && tagCounts(List.of()).isEmpty()
assert allTags(List.of(List.of("b", "a"), List.of("c", "a"))).equals(List.of("a", "b", "c"))
```

```solution
static List<String> allTags(List<List<String>> posts) {
    return posts.stream()
        .flatMap(List::stream)
        .map(t -> t.trim().toLowerCase(Locale.ROOT))
        .distinct()
        .sorted()
        .collect(Collectors.toList());
}

static Map<String, Long> tagCounts(List<List<String>> posts) {
    return posts.stream()
        .flatMap(List::stream)
        .map(t -> t.trim().toLowerCase(Locale.ROOT))
        .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
}
```
