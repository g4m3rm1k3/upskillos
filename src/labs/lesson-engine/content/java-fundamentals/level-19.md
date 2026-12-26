---
series: java-fundamentals
level: 19
title: Generics Deep Dive
lang: java
---

# Generics Deep Dive

Level 12's `Box<T>` let `T` be absolutely anything — `Box<String>`, `Box<Integer>`, even `Box<Object>`. That freedom has a real cost: inside `Box<T>` itself, nothing is known about `T` at all, not even whether two `T`s can be compared. This lesson adds **bounds** — real, compiler-checked constraints on what `T` is allowed to be — and **wildcards**, for accepting a range of related generic types at a method boundary.

## A Bounded Type Parameter

```java
public class Main {
    static <T extends Comparable<T>> T max(T a, T b) {
        return a.compareTo(b) >= 0 ? a : b;
    }

    public static void main(String[] args) {
        System.out.println(max(3, 7));
        System.out.println(max("apple", "banana"));
        System.out.println(max(2.5, 1.5));
    }
}
```

```text
7
banana
2.5
```

`<T extends Comparable<T>>` — restricts `T` to only types that implement `Comparable<T>` (Level 17's `Comparator.comparing` built an external comparison; `Comparable` is a type's own, built-in way of comparing itself to another instance). `Integer`, `String`, and `Double` all implement `Comparable<T>` against themselves in the standard library, which is exactly why `max(3, 7)`, `max("apple", "banana")`, and `max(2.5, 1.5)` all compile and work with the same one method.

`a.compareTo(b)` — only legal inside `max` *because* of the bound; without `extends Comparable<T>`, the compiler would have no way to know `T` has a `compareTo` method at all:

```text
Main.java:4: error: cannot find symbol
        return a.compareTo(b) >= 0 ? a : b;
                ^
  symbol:   method compareTo(T)
  location: variable a of type T
  where T is a type-variable:
    T extends Object declared in method <T>max(T,T)
```

That's the real compile error `<T> T max(T a, T b)` — no bound at all — produces the instant it tries to call `compareTo`. An unbounded `T` is only ever known to be some `Object`, and `Object` itself has no `compareTo` method.

## A Bounded Generic Class

```java
class NumberBox<T extends Number> {
    private T value;
    NumberBox(T value) { this.value = value; }
    double doubled() { return value.doubleValue() * 2; }
}

public class Main {
    public static void main(String[] args) {
        NumberBox<Integer> ib = new NumberBox<>(5);
        NumberBox<Double> db = new NumberBox<>(2.5);
        System.out.println(ib.doubled());
        System.out.println(db.doubled());
    }
}
```

```text
10.0
5.0
```

`class NumberBox<T extends Number>` — the bound applies at the class level this time: `NumberBox<String>` would be a compile error, since `String` doesn't extend `Number`. `value.doubleValue()` — `doubleValue()` is a real method every `Number` subclass (`Integer`, `Double`, and others) provides, reachable here for the same reason `compareTo` was reachable above: the bound is a real, compiler-enforced promise about what `T` can do.

```check
A method `static <T> T larger(T a, T b)` tries `a.compareTo(b)`. What happens?
- [ ] It works for any type :: The compiler only knows what every possible `T` has, which is just `Object`'s methods.
- [x] It doesn't compile: without a bound, `T` might be a type with no `compareTo` :: `<T extends Comparable<T>>` promises that every `T` has `compareTo`, so the call is allowed.
- [ ] It compiles, and fails for types that can't be compared :: Generics are checked by the compiler; the call is rejected up front.
```

```check
`class Box<T extends Number>`. What does `new Box<String>()` do?
- [x] It doesn't compile: `String` isn't a `Number`, so it breaks the bound :: The bound is what lets `Box` call `doubleValue()` on its contents.
- [ ] It builds a `Box` that fails when used :: The compiler checks type arguments against the bound before anything runs.
- [ ] It works, because generics are erased at run time :: Erasure happens after the compiler has already checked the bound.
```

```check
A method `static <T> T larger(T a, T b)` tries `a.compareTo(b)`. What happens?
- [ ] It works for any type :: The compiler only knows what every possible `T` has, which is just `Object`'s methods.
- [x] It doesn't compile: without a bound, `T` might be a type with no `compareTo` :: `<T extends Comparable<T>>` promises that every `T` has `compareTo`, so the call is allowed.
- [ ] It compiles, and fails for types that can't be compared :: Generics are checked by the compiler; the call is rejected up front.
```

```check
`class Box<T extends Number>`. What does `new Box<String>()` do?
- [x] It doesn't compile: `String` isn't a `Number`, so it breaks the bound :: The bound is what lets `Box` call `doubleValue()` on its contents.
- [ ] It builds a `Box` that fails when used :: The compiler checks type arguments against the bound before anything runs.
- [ ] It works, because generics are erased at run time :: Erasure happens after the compiler has already checked the bound.
```

## Wildcards — Accepting a Range of Generic Types

```java
import java.util.*;

public class Main {
    static double sumList(List<? extends Number> list) {
        double total = 0;
        for (Number n : list) total += n.doubleValue();
        return total;
    }

    public static void main(String[] args) {
        List<Integer> ints = Arrays.asList(1, 2, 3);
        List<Double> doubles = Arrays.asList(1.5, 2.5);
        System.out.println(sumList(ints));
        System.out.println(sumList(doubles));
    }
}
```

```text
6.0
4.0
```

`List<? extends Number>` — a **wildcard**: unlike `NumberBox<T extends Number>`'s `T`, which names a specific, fixed type for the lifetime of one `NumberBox`, `?` here means "a `List` of some specific type, whatever it turns out to be, as long as that type extends `Number`." `sumList` never needs to know or care whether it was actually handed a `List<Integer>` or a `List<Double>` — both are accepted by the exact same method, because `List<Integer>` is not itself a `List<Number>` (a real, deliberate restriction in Java's generics, protecting against inserting a `Double` into what's really an `Integer` list), but it *is* a `List<? extends Number>`.

**CS lens:** This is the real, practical reason wildcards exist at all: Java generics are **invariant** — `List<Integer>` and `List<Number>` are treated as two completely unrelated types, even though `Integer` itself is a `Number`. Without `? extends Number`, a method wanting to accept "any list of numbers, whatever specific number type" would need a separate overload for every single one. `? extends` opts into read-only flexibility across that hierarchy — `sumList` can read every element out as a `Number`, but (not shown here) could never safely add a new element to `list`, since the compiler genuinely doesn't know whether it's holding a `List<Integer>`, a `List<Double>`, or anything else that merely extends `Number`.

**SE lens:** Reach for a bound (`<T extends X>`) the moment a generic class or method needs to actually *call* a method belonging to `X` on its own type parameter — `compareTo`, `doubleValue`, anything beyond simply storing and returning the value the way Level 12's original `Box<T>` did. Reach for a wildcard (`? extends X`) specifically at a method *parameter* boundary, when the method only needs to read values of some unknown-but-bounded type, never insert new ones — exactly `sumList`'s situation here.

## Challenge: middle_value

Write two generic methods with the bound `<T extends Comparable<T>>`:

- `static <T extends Comparable<T>> T middleValue(T a, T b, T c)`: the median of the three, the one that would be in the middle if they were sorted. Values may repeat: `middleValue(5, 5, 1)` is 5.
- `static <T extends Comparable<T>> T clamp(T value, T low, T high)`: `low` if `value` is below it, `high` if it is above, otherwise `value`. If `low` is greater than `high`, throw `IllegalArgumentException`.

Compare only with `compareTo`. Don't use `<` or `>`: those don't work on `String` or on other types that know how to compare themselves.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The middle value is the one that is neither the smallest nor the largest. One way: `if ((a.compareTo(b) <= 0 && b.compareTo(c) <= 0) || (c.compareTo(b) <= 0 && b.compareTo(a) <= 0)) return b;`, then the same test for `a`, and otherwise `c`.
---
The shortest way: `List<T> three = new ArrayList<>(List.of(a, b, c)); Collections.sort(three); return three.get(1);`.
---
`clamp`: check `low.compareTo(high) > 0` first. Then `if (value.compareTo(low) < 0) return low; if (value.compareTo(high) > 0) return high; return value;`.
```

```challenge
static <T extends Comparable<T>> T middleValue(T a, T b, T c) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static <T extends Comparable<T>> T clamp(T value, T low, T high) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert middleValue(3, 7, 5) == 5 && middleValue(10, 2, 6) == 6 && middleValue(1, 2, 3) == 2 && middleValue(9, 1, 4) == 4
assert middleValue("apple", "cherry", "banana").equals("banana") && middleValue(5, 5, 1) == 5 && middleValue(1, 5, 1) == 1 && middleValue(2, 2, 2) == 2
assert clamp(15, 0, 10) == 10 && clamp(-3, 0, 10) == 0 && clamp(7, 0, 10) == 7 && clamp(10, 0, 10) == 10
assert clamp("m", "c", "k").equals("k") && clamp(2.5, 1.0, 3.0) == 2.5 && clamp(4, 4, 4) == 4
assert Check.throwsA(IllegalArgumentException.class, () -> clamp(5, 10, 0))
```

```solution
static <T extends Comparable<T>> T middleValue(T a, T b, T c) {
    List<T> three = new ArrayList<>(List.of(a, b, c));
    Collections.sort(three);
    return three.get(1);
}

static <T extends Comparable<T>> T clamp(T value, T low, T high) {
    if (low.compareTo(high) > 0) throw new IllegalArgumentException("low is above high");
    if (value.compareTo(low) < 0) return low;
    if (value.compareTo(high) > 0) return high;
    return value;
}
```

## Challenge: wildcard_sum

`List<Integer>` is **not** a `List<Number>`, even though every `Integer` is a `Number`. If it were, you could add a `Double` to a list of integers through the `List<Number>` name. Wildcards say exactly what a method needs:

- `static double sum(List<? extends Number> nums)`: reads numbers from a list of `Integer`s, `Double`s or any other `Number`. A method that only **reads** uses `extends`.
- `static void fillCounting(List<? super Integer> target, int n)`: appends 1, 2, …, n to a `List<Integer>`, a `List<Number>` or a `List<Object>`. A method that only **writes** uses `super`. A negative `n` throws `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`for (Number x : nums) total += x.doubleValue();`. Every element is at least a `Number`, so `doubleValue()` is always there.
---
With `List<? super Integer>` you may `add` an `Integer`: whatever the real element type is, it can hold one.
---
"Producer extends, consumer super": a list that gives you values uses `extends`, and a list that takes values uses `super`.
```

```challenge
static double sum(List<? extends Number> nums) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static void fillCounting(List<? super Integer> target, int n) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert sum(List.of(1, 2, 3)) == 6 && sum(List.of(1.5, 2.5)) == 4 && sum(List.of()) == 0
assert sum(List.<Number>of(1, 2.5, 3L)) == 6.5 && sum(List.of(-4, 4)) == 0
class Run { static boolean objects() { List<Object> out = new ArrayList<>(List.of("start")); fillCounting(out, 3); return out.equals(List.of("start", 1, 2, 3)); } static boolean numbers() { List<Number> out = new ArrayList<>(); fillCounting(out, 2); fillCounting(out, 1); return out.equals(List.of(1, 2, 1)); } static boolean none() { List<Integer> out = new ArrayList<>(); fillCounting(out, 0); return out.isEmpty(); } }
assert Run.objects() && Run.numbers()
assert Run.none() && Check.throwsA(IllegalArgumentException.class, () -> fillCounting(new ArrayList<Integer>(), -1))
```

```solution
static double sum(List<? extends Number> nums) {
    double total = 0;
    for (Number x : nums) total += x.doubleValue();
    return total;
}

static void fillCounting(List<? super Integer> target, int n) {
    if (n < 0) throw new IllegalArgumentException("n must not be negative");
    for (int i = 1; i <= n; i++) target.add(i);
}
```

## Challenge: number_stats

A bound can list two requirements, joined with `&`: `<T extends Number & Comparable<T>>` means "a number that can also be compared". Write a generic class with that bound, `class Stats<T extends Number & Comparable<T>>`:

- `void add(T value)`
- `int count()`
- `double mean()`: from `doubleValue()`. With nothing added, it throws `IllegalStateException`.
- `T max()`: the largest value, with its own type. `Stats<Integer>` returns an `Integer`. With nothing added, it throws `IllegalStateException`.

`Number` alone gives you `doubleValue()` but no way to compare; `Comparable` alone gives `compareTo` but no arithmetic. The class needs both.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep the values in a `private final List<T> values = new ArrayList<>();`.
---
`mean`: add up `v.doubleValue()` for each value and divide by `values.size()`, after checking that the list isn't empty.
---
`max`: start from `values.get(0)` and keep the larger with `compareTo`, or use `Collections.max(values)`. It works because `T` is `Comparable`.
```

```challenge
class Stats<T extends Number & Comparable<T>> {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
Stats<Integer> s = new Stats<>();
s.add(4); s.add(9); s.add(2);
assert s.count() == 3 && s.mean() == 5 && s.max() == 9
Stats<Double> d = new Stats<>();
d.add(-1.5); d.add(-0.5);
assert d.mean() == -1 && d.max() == -0.5 && d.count() == 2
assert Check.throwsA(IllegalStateException.class, () -> new Stats<Integer>().mean()) && Check.throwsA(IllegalStateException.class, () -> new Stats<Long>().max())
class Run { static boolean single() { Stats<Long> l = new Stats<>(); l.add(7L); Long m = l.max(); return m == 7L && l.mean() == 7 && l.count() == 1; } }
assert Run.single() && new Stats<Integer>().count() == 0
```

```solution
class Stats<T extends Number & Comparable<T>> {
    private final List<T> values = new ArrayList<>();

    void add(T value) {
        values.add(value);
    }

    int count() { return values.size(); }

    double mean() {
        if (values.isEmpty()) throw new IllegalStateException("no values");
        double total = 0;
        for (T v : values) total += v.doubleValue();
        return total / values.size();
    }

    T max() {
        if (values.isEmpty()) throw new IllegalStateException("no values");
        T best = values.get(0);
        for (T v : values) {
            if (v.compareTo(best) > 0) best = v;
        }
        return best;
    }
}
```
