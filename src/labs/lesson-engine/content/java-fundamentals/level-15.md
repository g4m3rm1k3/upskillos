---
series: java-fundamentals
level: 15
title: Records & Pattern Matching
lang: java
---

# Records & Pattern Matching

Level 7's `Rectangle` needed a constructor, private fields, and getters written by hand, just to hold two plain values. Most of that is boilerplate the compiler could generate itself for a class whose entire job is "hold some fixed data." A **record** does exactly that. This lesson also covers **pattern matching** — a shorter, safer way to ask "is this value shaped like X?" than a manual cast ever was.

## Declaring a Record

```java
public class Main {
    record Point(int x, int y) {}

    public static void main(String[] args) {
        Point p1 = new Point(3, 4);
        Point p2 = new Point(3, 4);
        System.out.println(p1);
        System.out.println(p1.x() + ", " + p1.y());
        System.out.println(p1.equals(p2));
        System.out.println(p1 == p2);
    }
}
```

```text
Point[x=3, y=4]
3, 4
true
false
```

`record Point(int x, int y) {}` — one line replaces everything Level 7's `Rectangle` needed by hand: a constructor taking `x` and `y`, two `private final` fields, and accessor methods — all generated automatically by the compiler from this single declaration.

`p1.x()` / `p1.y()` — the generated accessors; note no `get` prefix, unlike Level 7's own `getBalance()` convention — record accessors are just the field name followed by `()`.

`System.out.println(p1)` — prints `Point[x=3, y=4]`, a real, readable `toString()`, generated automatically — unlike Level 2's plain arrays, which needed `Arrays.toString()` to avoid an unreadable default.

`p1.equals(p2)` — `true`, even though `p1` and `p2` are two separate objects — records generate a real, content-based `equals()` automatically too (Level 18 covers what writing this by hand for an ordinary class actually involves, and why it matters). `p1 == p2` — still `false`, exactly as Level 4's `String` `==` trap predicted: `==` checks identity, never content, no matter the type — `equals()` remains the only correct way to compare two objects' actual data.

**CS lens:** A record's fields are implicitly `private` and `final` (Level 8) — once constructed, a `Point`'s `x` and `y` can never change. This is deliberate: a record models **immutable data**, the same category `String` (Level 4) belongs to. Reach for a record specifically when a type's whole purpose is holding a fixed bundle of values with no independent identity of its own — two `Point(3, 4)`s really are interchangeable, the same value twice, unlike two `BankAccount`s that happen to share a balance but remain genuinely distinct accounts.

## A Compact Constructor for Validation

```java
public class Main {
    record Range(int min, int max) {
        Range {
            if (min > max) throw new IllegalArgumentException("min must be <= max");
        }

        int span() { return max - min; }
    }

    public static void main(String[] args) {
        Range r = new Range(2, 10);
        System.out.println(r.span());

        try {
            Range bad = new Range(10, 2);
        } catch (IllegalArgumentException e) {
            System.out.println("Caught: " + e.getMessage());
        }
    }
}
```

```text
8
Caught: min must be <= max
```

`Range { if (min > max) throw ... }` — a **compact constructor**: no parameter list of its own (it reuses `Range`'s own record header, `(int min, int max)`), just a body that runs before the fields are actually assigned. This is where a record enforces its own invariants — Level 7's `BankAccount` did the same job with a full, ordinary constructor; a record's compact form exists because most records need only validation, not a full field-by-field assignment written out by hand (the compiler still does that part automatically, right after the compact constructor's own code finishes).

`int span() { return max - min; }` — a record can add its own real methods too, exactly like an ordinary class, alongside the fields it auto-generates accessors for.

```check
`record Point(int x, int y) {}` and `Point p = new Point(1, 2);`. What does `p.x = 5;` do?
- [ ] Changes `x` to 5 :: A record's fields are `private final`; they are fixed when the record is built.
- [x] It doesn't compile: the field is private and final, and you read it through the accessor `p.x()` :: To get a changed copy, build a new record: `new Point(5, p.y())`.
- [ ] Throws at run time :: The compiler stops it before the program runs.
```

```check
Is `new Point(1, 2).equals(new Point(1, 2))` true for a record `Point`?
- [x] Yes: a record gets `equals`, `hashCode` and `toString` built from its components :: That is why records work as map keys and set members with no extra code.
- [ ] No: `equals` compares references unless you override it :: That is true of an ordinary class, but not of a record.
- [ ] Only if you write a compact constructor :: The compact constructor validates; it has nothing to do with equality.
```

```check
`record Point(int x, int y) {}` and `Point p = new Point(1, 2);`. What does `p.x = 5;` do?
- [ ] Changes `x` to 5 :: A record's fields are `private final`; they are fixed when the record is built.
- [x] It doesn't compile: the field is private and final, and you read it through the accessor `p.x()` :: To get a changed copy, build a new record: `new Point(5, p.y())`.
- [ ] Throws at run time :: The compiler stops it before the program runs.
```

```check
Is `new Point(1, 2).equals(new Point(1, 2))` true for a record `Point`?
- [x] Yes: a record gets `equals`, `hashCode` and `toString` built from its components :: That is why records work as map keys and set members with no extra code.
- [ ] No: `equals` compares references unless you override it :: That is true of an ordinary class, but not of a record.
- [ ] Only if you write a compact constructor :: The compact constructor validates; it has nothing to do with equality.
```

## instanceof Pattern Matching

```java
public class Main {
    static String describe(Object obj) {
        if (obj instanceof Integer i) {
            return "int: " + i;
        } else if (obj instanceof String s) {
            return "string of length " + s.length();
        }
        return "unknown";
    }

    public static void main(String[] args) {
        System.out.println(describe(42));
        System.out.println(describe("hello"));
        System.out.println(describe(3.14));
    }
}
```

```text
int: 42
string of length 5
unknown
```

`obj instanceof Integer i` — checks whether `obj` really is an `Integer` *and*, if so, immediately binds it to a new variable `i`, already correctly typed — in one expression. The older style needed two separate steps: `if (obj instanceof Integer) { Integer i = (Integer) obj; ... }` — a manual cast, written out by hand, every single time. `instanceof Integer i` does both at once, and `i` only exists (and is only usable) inside the branch where the check actually passed.

`describe(42)` — Java automatically boxes the primitive `42` into an `Integer` object here, since `describe` takes `Object` (Level 5's primitive/object split, meeting Level 12's polymorphism: only object types, never raw primitives, can be passed where `Object` is expected). `describe(3.14)` — a `Double`, matching neither `instanceof Integer` nor `instanceof String`, falls through to `"unknown"`.

**SE lens:** Pattern matching and records solve related but different problems: records remove boilerplate from *declaring* a fixed shape of data; `instanceof` pattern matching removes boilerplate from *checking* what shape a value already has, at the exact place that check happens. Together, they make code working with several different, fixed "kinds of thing" (a `Circle` vs. a `Square`, as the challenge below asks for) read close to how the logic is actually described in plain language, instead of being buried under manual casts.

## Challenge: classify_value

Write three records, each validated in a **compact constructor** so a broken shape can't exist:

- `record Circle(double radius)` and `record Square(double side)`: a negative size throws `IllegalArgumentException`.
- `record Rectangle(double width, double height)`: the same rule for both sides.

Then write `static String classifyValue(Object shape)` using `instanceof` patterns. It returns `"circle with area 12.57"`, `"square with area 9.00"` or `"rectangle with area 6.00"`, with the area to two decimals (use `Locale.ROOT`). For anything else, `null` included, it returns `"unknown shape"`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A compact constructor has no parameter list, and the fields are assigned after it runs: `record Circle(double radius) { Circle { if (radius < 0) throw new IllegalArgumentException("negative radius"); } }`.
---
`if (shape instanceof Circle c) return String.format(Locale.ROOT, "circle with area %.2f", Math.PI * c.radius() * c.radius());`. The pattern names the cast value `c` for you.
---
`null instanceof Circle` is `false`, so `null` falls through to `"unknown shape"` with no extra check.
```

```challenge
record Circle(double radius) {}
record Square(double side) {}
record Rectangle(double width, double height) {}

static String classifyValue(Object shape) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert classifyValue(new Circle(2)).equals("circle with area 12.57") && classifyValue(new Circle(3)).equals("circle with area 28.27") && classifyValue(new Circle(0)).equals("circle with area 0.00")
assert classifyValue(new Square(3)).equals("square with area 9.00") && classifyValue(new Square(1.5)).equals("square with area 2.25") && classifyValue(new Rectangle(2, 3)).equals("rectangle with area 6.00")
assert classifyValue("not a shape").equals("unknown shape") && classifyValue(null).equals("unknown shape") && classifyValue(42).equals("unknown shape")
assert Check.throwsA(IllegalArgumentException.class, () -> new Circle(-1)) && Check.throwsA(IllegalArgumentException.class, () -> new Square(-0.5))
assert Check.throwsA(IllegalArgumentException.class, () -> new Rectangle(2, -3)) && Check.throwsA(IllegalArgumentException.class, () -> new Rectangle(-2, 3)) && new Rectangle(0, 0).width() == 0
```

```solution
record Circle(double radius) {
    Circle {
        if (radius < 0) throw new IllegalArgumentException("negative radius");
    }
}

record Square(double side) {
    Square {
        if (side < 0) throw new IllegalArgumentException("negative side");
    }
}

record Rectangle(double width, double height) {
    Rectangle {
        if (width < 0 || height < 0) throw new IllegalArgumentException("negative side");
    }
}

static String classifyValue(Object shape) {
    if (shape instanceof Circle c) return String.format(Locale.ROOT, "circle with area %.2f", Math.PI * c.radius() * c.radius());
    if (shape instanceof Square s) return String.format(Locale.ROOT, "square with area %.2f", s.side() * s.side());
    if (shape instanceof Rectangle r) return String.format(Locale.ROOT, "rectangle with area %.2f", r.width() * r.height());
    return "unknown shape";
}
```

## Challenge: range_record

Write `record Range(int low, int high)`, an inclusive range of whole numbers such as 1–5:

- The compact constructor throws `IllegalArgumentException` when `low > high`. `new Range(3, 3)` is fine: it holds one number.
- `int size()`: how many numbers it holds. `new Range(1, 5).size()` is 5.
- `boolean contains(int n)`.
- `boolean overlaps(Range other)`: whether the two share at least one number. Ranges that touch, like 1–5 and 5–9, overlap.
- `Range merge(Range other)`: the smallest range covering both. If they don't overlap, throw `IllegalArgumentException`.

The record gives you `equals` and `toString` (`"Range[low=1, high=5]"`) for free.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Methods go inside the record's braces, like in a class. Use `low` and `high` directly; they are the record's fields.
---
Two inclusive ranges overlap when each one starts no later than the other ends: `low <= other.high && other.low <= high`.
---
`merge`: check `overlaps` first, then `return new Range(Math.min(low, other.low), Math.max(high, other.high));`.
```

```challenge
record Range(int low, int high) {
    // TODO
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert new Range(1, 5).size() == 5 && new Range(3, 3).size() == 1 && new Range(-2, 2).size() == 5
assert new Range(1, 5).contains(1) && new Range(1, 5).contains(5) && !new Range(1, 5).contains(6) && !new Range(1, 5).contains(0)
assert new Range(1, 5).overlaps(new Range(5, 9)) && !new Range(1, 5).overlaps(new Range(6, 9)) && new Range(2, 3).overlaps(new Range(0, 10)) && new Range(0, 10).overlaps(new Range(2, 3))
assert new Range(1, 5).merge(new Range(4, 9)).equals(new Range(1, 9)) && new Range(0, 10).merge(new Range(2, 3)).equals(new Range(0, 10)) && new Range(1, 5).toString().equals("Range[low=1, high=5]")
assert Check.throwsA(IllegalArgumentException.class, () -> new Range(5, 1)) && Check.throwsA(IllegalArgumentException.class, () -> new Range(1, 2).merge(new Range(4, 5)))
```

```solution
record Range(int low, int high) {
    Range {
        if (low > high) throw new IllegalArgumentException("low " + low + " is above high " + high);
    }

    int size() { return high - low + 1; }

    boolean contains(int n) { return n >= low && n <= high; }

    boolean overlaps(Range other) {
        return low <= other.high && other.low <= high;
    }

    Range merge(Range other) {
        if (!overlaps(other)) throw new IllegalArgumentException(this + " and " + other + " do not overlap");
        return new Range(Math.min(low, other.low), Math.max(high, other.high));
    }
}
```

## Challenge: describe_object

Code that receives an `Object` (from JSON, from a list of mixed things) has to find out what it holds. Write `static String describe(Object o)` with `instanceof` patterns and `record Point(int x, int y)`:

- `null` → `"nothing"`
- a `String` → `"text of length 5"`; but an empty or blank string → `"blank text"`
- an `Integer` → `"even number 4"` or `"odd number -3"`
- a `Point` → `"point at (2, 3)"`, or `"the origin"` for (0, 0)
- a `List` → `"list of 3 items"` (test it with `instanceof List<?> l`)
- anything else → `"something else"`

The order of your checks matters where one case is a special version of another.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Put `null` first: `if (o == null) return "nothing";`. Every `instanceof` test is false for `null`, so it would otherwise reach `"something else"`.
---
A pattern variable can be used in the same condition: `if (o instanceof String s && s.isBlank()) return "blank text";`, checked before the general `String` case.
---
`-3 % 2` is `-1` in Java, not `1`. Test evenness with `n % 2 == 0`.
```

```challenge
record Point(int x, int y) {}

static String describe(Object o) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert describe(null).equals("nothing") && describe(3.5).equals("something else") && describe('c').equals("something else")
assert describe("hello").equals("text of length 5") && describe("").equals("blank text") && describe("   ").equals("blank text")
assert describe(4).equals("even number 4") && describe(-3).equals("odd number -3") && describe(0).equals("even number 0")
assert describe(new Point(2, 3)).equals("point at (2, 3)") && describe(new Point(0, 0)).equals("the origin") && describe(new Point(0, -1)).equals("point at (0, -1)")
assert describe(List.of(1, 2, 3)).equals("list of 3 items") && describe(new ArrayList<String>()).equals("list of 0 items")
```

```solution
record Point(int x, int y) {}

static String describe(Object o) {
    if (o == null) return "nothing";
    if (o instanceof String s && s.isBlank()) return "blank text";
    if (o instanceof String s) return "text of length " + s.length();
    if (o instanceof Integer n) return (n % 2 == 0 ? "even number " : "odd number ") + n;
    if (o instanceof Point p && p.x() == 0 && p.y() == 0) return "the origin";
    if (o instanceof Point p) return "point at (" + p.x() + ", " + p.y() + ")";
    if (o instanceof List<?> l) return "list of " + l.size() + " items";
    return "something else";
}
```
