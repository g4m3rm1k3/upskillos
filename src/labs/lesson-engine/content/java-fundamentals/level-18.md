---
series: java-fundamentals
level: 18
title: equals(), hashCode() & toString()
lang: java
---

# equals(), hashCode() & toString()

Level 15's records generated `equals()`, `hashCode()`, and `toString()` automatically. Every ordinary class this course has written since Level 7 — `Rectangle`, `BankAccount`, `Employee` — has three real methods it never wrote, silently inherited from `Object` itself, and those defaults are almost never what a real class actually wants.

## The Default Behavior, Before Overriding Anything

```java
class Point {
    int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }
}

public class Main {
    public static void main(String[] args) {
        Point p1 = new Point(3, 4);
        Point p2 = new Point(3, 4);
        System.out.println(p1.equals(p2));
    }
}
```

```text
false
```

`p1.equals(p2)` — `false`, even though `p1` and `p2` hold identical `x`/`y` values. `Point` never wrote its own `equals()`, so it inherits `Object`'s own default: pure identity comparison, functionally the same as `==` (Level 4's `String ==` trap, generalized to every object type that doesn't override this). Two separately-constructed `Point`s, however identical their contents, are never `equals()` under this default — a real, common surprise for anyone assuming "same values" is what `equals` checks by default.

## Overriding equals() and hashCode() Together

```java
import java.util.Objects;

class Point {
    int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) return true;
        if (!(obj instanceof Point)) return false;
        Point other = (Point) obj;
        return x == other.x && y == other.y;
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y);
    }

    @Override
    public String toString() {
        return "Point(" + x + ", " + y + ")";
    }
}

public class Main {
    public static void main(String[] args) {
        Point p1 = new Point(3, 4);
        Point p2 = new Point(3, 4);
        Point p3 = new Point(5, 6);

        System.out.println(p1.equals(p2));
        System.out.println(p1.equals(p3));
        System.out.println(p1 == p2);
        System.out.println(p1);
        System.out.println(p1.hashCode() == p2.hashCode());
    }
}
```

```text
true
false
false
Point(3, 4)
true
```

`if (this == obj) return true;` — a real optimization, not just a correctness check: if `obj` is literally the same object as `this`, it's trivially equal, no field comparison needed. `if (!(obj instanceof Point)) return false;` — `equals` must safely handle being handed *anything*, including `null` or a completely unrelated type (`instanceof` — Level 15 — is `false` for `null`, so this line alone also protects against a `null` argument). `Point other = (Point) obj;` — only cast after confirming `obj` really is a `Point`. `x == other.x && y == other.y` — the actual, real content comparison this class needed all along.

`Objects.hash(x, y)` — computes a hash code by combining `x` and `y`; the specific numeric result doesn't matter, but the guarantee does: **equal objects must always produce equal hash codes** — `p1.equals(p2)` being `true` requires `p1.hashCode() == p2.hashCode()`, checked directly in the last line's output.

`@Override public String toString() { ... }` — replaces `Object`'s own default `toString()` (which would print something like `Point@1b6d3586`, a class name plus a memory-address-flavored hash — genuinely useless for debugging) with real, readable output. `System.out.println(p1)` calls `p1.toString()` internally to decide what to print, exactly the way Level 15's records got this for free.

**CS lens:** `equals()` and `hashCode()` **must** be overridden together, never just one — this is a real, documented contract in `Object`'s own specification, not a style preference. Any `HashMap` or `HashSet` (Level 16) relies on `hashCode()` to pick which bucket an object goes into, and then relies on `equals()` to check for a real match *within* that bucket. Override `equals()` alone, leaving the old identity-based `hashCode()` in place, and two objects that are `equals()` can end up hashed into completely different buckets — a `HashSet` would then insert both, treating them as distinct, silently violating the very equality just defined.

```check
A class overrides `equals` but not `hashCode`. Two equal objects are added to a `HashSet`. What size is the set, most likely?
- [ ] 1, because the objects are equal :: A `HashSet` looks at the hash code first, and only compares with `equals` within the same bucket.
- [x] 2: the default `hashCode` comes from object identity, so the two equal objects usually land in different buckets and are never compared :: Override both, from the same fields: equal objects must have equal hash codes.
- [ ] It doesn't compile :: Java can't check the contract; the bug shows up only as wrong results.
```

```check
`Money` doesn't override `equals`. What is `new Money(5).equals(new Money(5))`?
- [ ] `true`: the fields are the same :: The `equals` inherited from `Object` doesn't look at fields.
- [x] `false`: `Object.equals` is the same as `==`, true only for the very same object :: That is why value classes override `equals`, or are written as records.
- [ ] It throws :: `Object.equals` is always there; it just compares identity.
```

```check
A class overrides `equals` but not `hashCode`. Two equal objects are added to a `HashSet`. What size is the set, most likely?
- [ ] 1, because the objects are equal :: A `HashSet` looks at the hash code first, and only compares with `equals` within the same bucket.
- [x] 2: the default `hashCode` comes from object identity, so the two equal objects usually land in different buckets and are never compared :: Override both, from the same fields: equal objects must have equal hash codes.
- [ ] It doesn't compile :: Java can't check the contract; the bug shows up only as wrong results.
```

```check
`Money` doesn't override `equals`. What is `new Money(5).equals(new Money(5))`?
- [ ] `true`: the fields are the same :: The `equals` inherited from `Object` doesn't look at fields.
- [x] `false`: `Object.equals` is the same as `==`, true only for the very same object :: That is why value classes override `equals`, or are written as records.
- [ ] It throws :: `Object.equals` is always there; it just compares identity.
```

## Why the Contract Matters in Practice

```java
import java.util.*;

class Point {
    int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) return true;
        if (!(obj instanceof Point)) return false;
        Point other = (Point) obj;
        return x == other.x && y == other.y;
    }

    @Override
    public int hashCode() { return Objects.hash(x, y); }
}

public class Main {
    public static void main(String[] args) {
        HashSet<Point> points = new HashSet<>();
        points.add(new Point(1, 1));
        points.add(new Point(1, 1));
        points.add(new Point(2, 2));
        System.out.println(points.size());
    }
}
```

```text
2
```

Two separate `new Point(1, 1)` calls, added to a `HashSet` — `size()` is `2`, not `3`: the second `Point(1, 1)` is correctly recognized as a duplicate of the first and never actually added, because `hashCode()` routes both into the same bucket and `equals()` then confirms they really do match once there. Remove either override — keep only `equals()`, or only `hashCode()` — and this exact example would silently produce `3` instead, the bug the shared contract exists to prevent.

**SE lens:** `Objects.hash(x, y)` and the `instanceof`/cast pattern above are the real, standard shape almost every hand-written `equals`/`hashCode` pair follows — most IDEs generate close to this exact code automatically. Knowing the pattern by hand still matters: it's what a record (Level 15) is quietly doing on the developer's behalf, and it's the version still required the moment a class needs *mutable* fields or extra behavior beyond what a record's fixed, immutable shape allows.

## Challenge: money_equals

Write a `final class Money`, a value object for an amount in cents:

- `Money(long cents)`, `long cents()`, and `Money plus(Money other)`, which returns a new `Money`.
- `equals(Object o)`: equal when the other object is a `Money` with the same cents. It must return `false` for `null` and for other types, never throw.
- `hashCode()`: built from the same field, with `Long.hashCode(cents)` or `Objects.hash(cents)`.
- `toString()`: `"$1.50"`, `"$0.05"`, `"-$2.00"`. Build it from whole numbers (`cents / 100` and `cents % 100`), not by dividing by `100.0`: the old version printed `"$1.5"`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`public boolean equals(Object o) { return o instanceof Money m && m.cents == cents; }`. `instanceof` is false for `null`, so `null` needs no separate check.
---
`final` on the class matters here: a subclass that adds a field couldn't keep `equals` symmetric.
---
`toString`: take `long abs = Math.abs(cents);`, then `String.format("%s$%d.%02d", cents < 0 ? "-" : "", abs / 100, abs % 100)`.
```

```challenge
final class Money {
    // TODO
}
```

```test
Money m1 = new Money(150);
Money m2 = new Money(150);
Money m3 = new Money(200);
assert m1.equals(m2) && !m1.equals(m3) && m1.hashCode() == m2.hashCode()
assert !m1.equals(null) && !m1.equals("150") && !m1.equals(150L) && m1.equals(m1)
assert new HashSet<>(List.of(m1, m2, m3)).size() == 2 && new HashMap<>(Map.of(m1, "a")).get(new Money(150)).equals("a")
assert m1.toString().equals("$1.50") && new Money(5).toString().equals("$0.05") && new Money(-200).toString().equals("-$2.00") && new Money(0).toString().equals("$0.00")
assert m1.plus(m3).equals(new Money(350)) && m1.cents() == 150 && new Money(-7).toString().equals("-$0.07")
```

```solution
final class Money {
    private final long cents;

    Money(long cents) {
        this.cents = cents;
    }

    long cents() { return cents; }

    Money plus(Money other) {
        return new Money(cents + other.cents);
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Money m && m.cents == cents;
    }

    @Override
    public int hashCode() {
        return Long.hashCode(cents);
    }

    @Override
    public String toString() {
        long abs = Math.abs(cents);
        return String.format("%s$%d.%02d", cents < 0 ? "-" : "", abs / 100, abs % 100);
    }
}
```

## Challenge: email_key

Email addresses are usually treated as equal regardless of case: `Ada@Example.com` and `ada@example.COM` are the same inbox. Write a `final class Email` that can be a map key on that basis:

- `Email(String address)`: trims it; a `null` or an address without exactly one `@` throws `IllegalArgumentException`.
- `equals` and `hashCode` ignore case.
- `toString()` returns the address as it was given (trimmed), not in lower case: the user typed it that way.

The trap: if `equals` ignores case but `hashCode` doesn't, a `HashMap` looks in the wrong bucket and doesn't find the key. Keep a lower-case copy of the address and build both methods from it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Store two fields: `private final String address;` (as typed, trimmed) and `private final String key;` (`address.toLowerCase(Locale.ROOT)`).
---
`equals`: `o instanceof Email e && e.key.equals(key)`. `hashCode`: `key.hashCode()`. Both use `key`, so they always agree.
---
Exactly one `@`: `int at = trimmed.indexOf('@');` must find one (`at >= 0`), and it must also be the last one (`at == trimmed.lastIndexOf('@')`).
```

```challenge
final class Email {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
Map<Email, String> owners = new HashMap<>();
owners.put(new Email("Ada@Example.com"), "Ada");
assert owners.get(new Email("ada@example.COM")).equals("Ada") && owners.containsKey(new Email("  ADA@EXAMPLE.COM "))
assert new Email("Ada@Example.com").equals(new Email("ada@example.com")) && new Email("Ada@Example.com").hashCode() == new Email("ADA@example.com").hashCode()
assert !new Email("a@x.com").equals(new Email("b@x.com")) && !new Email("a@x.com").equals("a@x.com") && !new Email("a@x.com").equals(null)
assert new Email("  Ada@Example.com ").toString().equals("Ada@Example.com") && new HashSet<>(List.of(new Email("A@b.c"), new Email("a@B.C"), new Email("x@b.c"))).size() == 2
assert Check.throwsA(IllegalArgumentException.class, () -> new Email("no-at-sign")) && Check.throwsA(IllegalArgumentException.class, () -> new Email("a@b@c")) && Check.throwsA(IllegalArgumentException.class, () -> new Email(null))
```

```solution
final class Email {
    private final String address;
    private final String key;

    Email(String address) {
        if (address == null) throw new IllegalArgumentException("address is required");
        String trimmed = address.trim();
        int at = trimmed.indexOf('@');
        if (at < 0 || at != trimmed.lastIndexOf('@')) throw new IllegalArgumentException("not an email: " + address);
        this.address = trimmed;
        this.key = trimmed.toLowerCase(Locale.ROOT);
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Email e && e.key.equals(key);
    }

    @Override
    public int hashCode() {
        return key.hashCode();
    }

    @Override
    public String toString() {
        return address;
    }
}
```

## Challenge: symmetric_equals

`equals` must be **symmetric**: if `a.equals(b)` then `b.equals(a)`. Inheritance makes this easy to break. Write:

- `class Point` with `int x, y`, a constructor, `equals` and `hashCode`.
- `class ColorPoint extends Point`, which adds a `String color` and its own `equals` and `hashCode`.

A `Point` and a `ColorPoint` are **never** equal, even at the same coordinates. Two `ColorPoint`s are equal when x, y and color all match. If `Point.equals` used `instanceof Point`, then `point.equals(colorPoint)` would be true while `colorPoint.equals(point)` was false. Compare classes with `getClass() != o.getClass()` instead.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Point.equals`: `if (o == null || getClass() != o.getClass()) return false; Point p = (Point) o; return x == p.x && y == p.y;`.
---
`ColorPoint.equals` can reuse the parent's check: `return super.equals(o) && color.equals(((ColorPoint) o).color);`. `super.equals` has already confirmed that `o` is a `ColorPoint`.
---
`hashCode`: `Objects.hash(x, y)` in `Point` and `Objects.hash(x, y, color)` in `ColorPoint`. Give `Point` protected or package-level fields so the subclass can read them.
```

```challenge
class Point {
    // TODO
}

class ColorPoint extends Point {
    // TODO
}
```

```test
Point p = new Point(1, 2);
ColorPoint red = new ColorPoint(1, 2, "red");
assert p.equals(new Point(1, 2)) && !p.equals(new Point(2, 1)) && !p.equals(new Point(1, 3)) && p.hashCode() == new Point(1, 2).hashCode()
assert !p.equals(red) && !red.equals(p)
assert red.equals(new ColorPoint(1, 2, "red")) && !red.equals(new ColorPoint(1, 2, "blue")) && red.hashCode() == new ColorPoint(1, 2, "red").hashCode()
assert new HashSet<Point>(List.of(p, red, new Point(1, 2), new ColorPoint(1, 2, "red"))).size() == 2
assert !p.equals(null) && !red.equals(null) && !red.equals("red")
```

```solution
class Point {
    final int x;
    final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Point p = (Point) o;
        return x == p.x && y == p.y;
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y);
    }
}

class ColorPoint extends Point {
    final String color;

    ColorPoint(int x, int y, String color) {
        super(x, y);
        this.color = color;
    }

    @Override
    public boolean equals(Object o) {
        return super.equals(o) && color.equals(((ColorPoint) o).color);
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y, color);
    }
}
```
