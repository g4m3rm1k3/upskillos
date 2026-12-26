---
series: java-fundamentals
level: 20
title: Varargs, Overloading & Static Imports
lang: java
---

# Varargs, Overloading & Static Imports

`System.out.printf` (Level 0) has always accepted a variable number of trailing arguments without this course explaining how. This lesson covers **varargs** — methods that accept any number of arguments of one type — **method overloading**, and **static imports**, the mechanism behind Level 0's own unqualified `System.out.println` companion, a fully bare `sqrt(...)`.

## Varargs — Any Number of Arguments

```java
public class Main {
    static int sum(int... nums) {
        int total = 0;
        for (int n : nums) total += n;
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sum());
        System.out.println(sum(5));
        System.out.println(sum(1, 2, 3));
        System.out.println(sum(1, 2, 3, 4, 5));
    }
}
```

```text
0
5
6
15
```

`int... nums` — the `...` marks `nums` as a **varargs** parameter: the caller can pass zero, one, or any number of `int` arguments, and Java collects them into a real `int[]` (`nums` behaves exactly like the arrays from Level 2 inside the method body — `nums.length`, `nums[0]`, the enhanced `for` loop all work identically).

`sum()` — zero arguments produce an empty array, `total` stays `0`. `sum(1, 2, 3, 4, 5)` — five arguments collected into a `5`-element array. A varargs parameter must be the *last* parameter in a method's signature — `int... nums` followed by anything else would be ambiguous about where the variable-length part ends.

## Method Overloading

```java
public class Main {
    static void print(int n) { System.out.println("int: " + n); }
    static void print(double d) { System.out.println("double: " + d); }
    static void print(String s) { System.out.println("String: " + s); }
    static void print(int a, int b) { System.out.println("two ints: " + a + ", " + b); }

    public static void main(String[] args) {
        print(5);
        print(5.0);
        print("hello");
        print(1, 2);
    }
}
```

```text
int: 5
double: 5.0
String: hello
two ints: 1, 2
```

Four separate methods, all named `print` — **overloading**: the same name, genuinely different parameter lists (different types, or a different count). The compiler picks which one to actually run based on the arguments at each call site — `print(5)` matches `print(int n)` specifically because `5` is an `int` literal, `print(5.0)` matches the `double` version because of the decimal point.

This is real, compile-time resolution, not a runtime decision — unlike Level 11's dynamic dispatch (which version of an *overridden* method runs, decided by the object's real type at runtime), overload resolution for `print(...)` is settled the moment the code compiles, based purely on the argument types visible at that call site.

**SE lens:** Overloading is the right tool when several operations are conceptually "the same action," just on different input shapes — `print` really does mean the same thing here regardless of what's being printed. It stops being the right tool the moment the different versions do genuinely unrelated things under a shared name — that's not overloading serving readability anymore, it's the same name hiding several different behaviors, which makes call sites harder to reason about, not easier.

```check
`static int sum(int... nums)` is called as `sum()`. What is `nums` inside the method?
- [x] An empty array, `nums.length == 0` :: So a loop over `nums` simply runs zero times, and the sum is 0 with no special case.
- [ ] `null` :: Java builds an array from the arguments, even when there are none; you get `null` only by passing `(int[]) null` on purpose.
- [ ] It doesn't compile without at least one argument :: Varargs accept zero arguments. To require one, declare it separately: `sum(int first, int... rest)`.
```

```check
A class declares `int parse(String s)` and `long parse(String s)`. What happens?
- [ ] Java picks one by the variable you assign the result to :: Overloads are told apart only by their parameter lists.
- [x] It doesn't compile: two methods with the same name and parameters clash, whatever they return :: Give them different names (`parseInt`, `parseLong`) or different parameters.
- [ ] The second one replaces the first :: Java reports a duplicate method instead.
```

```check
`static int sum(int... nums)` is called as `sum()`. What is `nums` inside the method?
- [x] An empty array, `nums.length == 0` :: So a loop over `nums` simply runs zero times, and the sum is 0 with no special case.
- [ ] `null` :: Java builds an array from the arguments, even when there are none; you get `null` only by passing `(int[]) null` on purpose.
- [ ] It doesn't compile without at least one argument :: Varargs accept zero arguments. To require one, declare it separately: `sum(int first, int... rest)`.
```

```check
A class declares `int parse(String s)` and `long parse(String s)`. What happens?
- [ ] Java picks one by the variable you assign the result to :: Overloads are told apart only by their parameter lists.
- [x] It doesn't compile: two methods with the same name and parameters clash, whatever they return :: Give them different names (`parseInt`, `parseLong`) or different parameters.
- [ ] The second one replaces the first :: Java reports a duplicate method instead.
```

## Static Imports

```java
import static java.lang.Math.*;

public class Main {
    public static void main(String[] args) {
        System.out.println(sqrt(16));
        System.out.println(max(3, 7));
        System.out.println(PI > 3);
    }
}
```

```text
4.0
7
true
```

`import static java.lang.Math.*;` — Level 0 always wrote `Math.sqrt(...)`, `Math.PI`, with the class name spelled out every time. A **static import** brings a class's own `static` members directly into scope, unqualified — `sqrt(16)` instead of `Math.sqrt(16)`, `PI` instead of `Math.PI`.

`import static java.lang.Math.*;` — the `*` imports every static member of `Math` at once; a more targeted `import static java.lang.Math.sqrt;` would bring in only `sqrt` by itself, leaving `PI` and `max` still requiring their `Math.` prefix.

**SE lens:** A regular `import` (Level 6) shortens a *class* name; a static import shortens a *member* name — a real, further step that trades explicitness for brevity. It reads best for a small set of extremely well-known utility methods used constantly in one file (`Math`'s own members are the textbook case) — used broadly across many different classes' static members in the same file, it starts to genuinely hurt readability: `max(3, 7)` alone gives no hint which class `max` actually came from, something `Math.max(3, 7)` never left in doubt.

## Challenge: sum

Write three methods:

- `static int sum(int... nums)`: the total, with `sum()` giving 0. If the total doesn't fit in an `int`, throw `ArithmeticException` instead of wrapping around to a negative number: add with `Math.addExact`.
- An overload, `static String sum(String a, String b)`: joins the two strings, treating `null` as `""`.
- `static double average(double first, double... rest)`: the mean of all its arguments. Making `first` a separate parameter means `average()` doesn't compile, so no caller can ask for the average of nothing.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Inside the method, `nums` is an `int[]`: `int total = 0; for (int n : nums) total = Math.addExact(total, n); return total;`.
---
`sum(String a, String b)`: `(a == null ? "" : a) + (b == null ? "" : b)`. Concatenating `null` directly would give the text `"null"`.
---
`average`: start with `first`, add every value of `rest`, then divide by `rest.length + 1`.
```

```challenge
static int sum(int... nums) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static String sum(String a, String b) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static double average(double first, double... rest) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert sum() == 0 && sum(5) == 5 && sum(1, 2, 3) == 6 && sum(new int[]{4, 5}) == 9 && sum(-3, 3) == 0
assert Check.throwsA(ArithmeticException.class, () -> sum(Integer.MAX_VALUE, 1)) && sum(Integer.MAX_VALUE, -1, 1) == Integer.MAX_VALUE
assert sum("a", "b").equals("ab") && sum(null, "b").equals("b") && sum("a", null).equals("a")
assert average(4) == 4 && average(1, 2, 3, 4) == 2.5 && average(-1, 1) == 0
assert average(2.5, new double[]{3.5}) == 3
```

```solution
static int sum(int... nums) {
    int total = 0;
    for (int n : nums) total = Math.addExact(total, n);
    return total;
}

static String sum(String a, String b) {
    return (a == null ? "" : a) + (b == null ? "" : b);
}

static double average(double first, double... rest) {
    double total = first;
    for (double x : rest) total += x;
    return total / (rest.length + 1);
}
```

## Challenge: area_overloads

Write three overloads of `static double area(...)`. Java picks one by the number of arguments:

- `area(double radius)`: a circle, `Math.PI * r * r`.
- `area(double width, double height)`: a rectangle.
- `area(double a, double b, double c)`: a triangle from its three sides, by Heron's formula: with `s = (a + b + c) / 2`, the area is `Math.sqrt(s * (s - a) * (s - b) * (s - c))`.

Every overload throws `IllegalArgumentException` for a negative length. The triangle version also throws when the sides can't form a triangle: each side must be shorter than the other two added together.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each overload is its own method with its own body: `static double area(double radius) { ... }`, `static double area(double width, double height) { ... }`, and so on.
---
The triangle rule: `if (a + b <= c || a + c <= b || b + c <= a) throw new IllegalArgumentException("not a triangle");`.
---
`area(2)` passes an `int`, and Java widens it to `double` to match `area(double)`. You don't need `int` versions.
```

```challenge
static double area(double radius) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

// TODO: area(double width, double height) and area(double a, double b, double c)
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert Math.abs(area(1) - Math.PI) < 1e-9 && Math.abs(area(3) - 28.274333882308138) < 1e-9 && area(0) == 0
assert area(3, 4) == 12 && area(2.5, 2) == 5
assert Math.abs(area(3, 4, 5) - 6) < 1e-9 && Math.abs(area(2, 2, 2) - Math.sqrt(3)) < 1e-9
assert Check.throwsA(IllegalArgumentException.class, () -> area(1, 2, 3)) && Check.throwsA(IllegalArgumentException.class, () -> area(1, 10, 2))
assert Check.throwsA(IllegalArgumentException.class, () -> area(-1)) && Check.throwsA(IllegalArgumentException.class, () -> area(3, -4)) && Check.throwsA(IllegalArgumentException.class, () -> area(-3, 4, 5))
```

```solution
static double area(double radius) {
    if (radius < 0) throw new IllegalArgumentException("negative radius");
    return Math.PI * radius * radius;
}

static double area(double width, double height) {
    if (width < 0 || height < 0) throw new IllegalArgumentException("negative side");
    return width * height;
}

static double area(double a, double b, double c) {
    if (a < 0 || b < 0 || c < 0) throw new IllegalArgumentException("negative side");
    if (a + b <= c || a + c <= b || b + c <= a) throw new IllegalArgumentException("not a triangle");
    double s = (a + b + c) / 2;
    return Math.sqrt(s * (s - a) * (s - b) * (s - c));
}
```

## Challenge: join_parts

Write `static String joinNonBlank(String separator, String... parts)`. It joins the parts with the separator, trims each one, and skips any that are `null` or blank. It is useful for building an address from fields some people leave empty:

- `joinNonBlank(", ", "10 High St", "", null, " Leeds ")` → `"10 High St, Leeds"`
- A caller can pass an array instead of separate values. If they pass `(String[]) null`, return `""`.
- A `null` separator throws `NullPointerException` with the message `"separator"`: `Objects.requireNonNull(separator, "separator")`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check the separator first. Then `if (parts == null) return "";`. A varargs parameter is a normal array, so it can be `null`.
---
Collect the kept parts in a `List<String>`: `if (p != null && !p.isBlank()) kept.add(p.trim());`.
---
`String.join(separator, kept)` adds the separator only between items, never at either end.
```

```challenge
static String joinNonBlank(String separator, String... parts) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
class Run { static String npe() { try { joinNonBlank(null, "a"); return ""; } catch (NullPointerException e) { return String.valueOf(e.getMessage()); } } }
assert joinNonBlank(", ", "10 High St", "", null, " Leeds ").equals("10 High St, Leeds")
assert joinNonBlank("-").equals("") && joinNonBlank("-", "  ", null).equals("") && joinNonBlank("-", "a").equals("a")
assert joinNonBlank(" / ", new String[]{"x", "y", "z"}).equals("x / y / z") && joinNonBlank(",", (String[]) null).equals("")
assert Run.npe().equals("separator") && Check.throwsA(NullPointerException.class, () -> joinNonBlank(null))
assert joinNonBlank("", "a", "b").equals("ab") && joinNonBlank("+", null, "b", null).equals("b") && joinNonBlank("-", "a", "  ", "b").equals("a-b")
```

```solution
static String joinNonBlank(String separator, String... parts) {
    Objects.requireNonNull(separator, "separator");
    if (parts == null) return "";
    List<String> kept = new ArrayList<>();
    for (String p : parts) {
        if (p != null && !p.isBlank()) kept.add(p.trim());
    }
    return String.join(separator, kept);
}
```
