---
series: java-fundamentals
level: 5
title: Primitives vs Objects
lang: java
---

# Primitives vs Objects

Every type used so far falls into one of two genuinely different categories: **primitives** (`int`, `double`, `boolean`, `char`) and **objects** (`String`, arrays, and every class this course writes from Level 7 onward). They behave differently the instant they're copied, passed to a method, or assigned to a second variable — a distinction that causes real, confusing bugs when assumed rather than understood.

## Primitives Are Copied on Assignment

```java
public class Main {
    static void modify(int n) {
        n = 999;
    }

    public static void main(String[] args) {
        int x = 5;
        modify(x);
        System.out.println(x);

        int a = 10;
        int b = a;
        b = 20;
        System.out.println(a);
        System.out.println(b);
    }
}
```

```text
5
10
20
```

`modify(x)` — `x` is `5`. Inside `modify`, the parameter `n` starts as a **copy** of `5`; setting `n = 999` only changes that local copy. `x` back in `main` prints `5`, completely unaffected — proof the method never had any way to reach the real `x` at all.

`int b = a;` — copies `a`'s value (`10`) into a brand-new, independent variable `b`. `b = 20;` changes only `b`; `a` still prints `10` afterward. Two `int` variables holding the "same" value are two entirely separate values in memory — changing one can never affect the other.

```check
`int a = 5; int b = a; b = 7;` What is `a`?
- [x] `5`: assigning a primitive copies the value; `b` is a separate box :: Changing one copy never touches the other.
- [ ] `7` :: That's how two references to one object behave, not two `int`s.
- [ ] `12` :: Assignment replaces; it doesn't add.
```

```check
`static void reset(int[] arr) { arr = new int[3]; }` is called as `reset(scores)`. What happens to `scores`?
- [ ] It becomes a new array of three zeros :: The method only changed its own parameter.
- [x] Nothing: Java passes a copy of the reference, so pointing `arr` at a new array doesn't change what `scores` points at :: Writing `arr[0] = 0` instead *would* change the caller's array, because both point at the same one.
- [ ] It doesn't compile :: It compiles.
```

## Arrays and Objects Are Shared by Reference

```java
public class Main {
    static void modifyArray(int[] arr) {
        arr[0] = 999;
    }

    static void reassignArray(int[] arr) {
        arr = new int[]{1, 2, 3};
    }

    public static void main(String[] args) {
        int[] a = {1, 2, 3};
        int[] b = a;
        b[0] = 100;
        System.out.println(a[0]);

        modifyArray(a);
        System.out.println(a[0]);

        reassignArray(a);
        System.out.println(a[0]);
    }
}
```

```text
100
999
999
```

`int[] b = a;` — unlike `int b = a`'s value-copy above, this copies a **reference** — a pointer to the same array in memory. `a` and `b` are two different variable names for the exact same underlying array. `b[0] = 100;` changes the array itself, so `a[0]` also reads `100` — there was only ever one array.

`modifyArray(a)` — `arr` inside the method is a *copy of the reference*, not a copy of the array — it still points at the same real array `a` does. `arr[0] = 999;` reaches through that shared reference and really does change the array `a` refers to, which is why `a[0]` prints `999` afterward, unlike `modify(x)`'s primitive case above.

`reassignArray(a)` — `arr = new int[]{1, 2, 3};` makes the *local copy of the reference*, `arr`, point at a brand-new array instead. It does **not** change what `a` itself points to back in `main` — `a[0]` still prints `999`, the value `modifyArray` left behind, completely unaffected by `reassignArray`'s reassignment. The reference itself was copied by value into the parameter — exactly like `modify(x)`'s `int` was — even though what that reference *points to* is shared.

## The Same Rule Applies to Every Object

```java
public class Main {
    static class Point {
        int x, y;
        Point(int x, int y) { this.x = x; this.y = y; }
    }

    static void move(Point p) {
        p.x += 10;
    }

    public static void main(String[] args) {
        Point p1 = new Point(1, 1);
        Point p2 = p1;
        p2.x = 99;
        System.out.println(p1.x);

        move(p1);
        System.out.println(p1.x);
    }
}
```

```text
99
109
```

`Point p2 = p1;` — same rule as the array above: `p2` is a second reference to the exact same `Point` object `p1` already points to, not a new, independent `Point`. `p2.x = 99;` changes the one shared object, so `p1.x` reads `99` too.

`move(p1)` — `p` inside `move` is a reference-copy pointing at that same object; `p.x += 10;` reaches through it and really does change `p1`'s own `x`, exactly the way `modifyArray` changed `a`'s contents. `109` — `99` plus the `10` `move` added.

**CS lens:** This is the exact same value-vs-reference split most languages make somewhere — Python's `int` vs `list`, JavaScript's `number` vs `object`, C#'s `struct` vs `class` (Level 5 of the earlier C# curriculum in this course, if you've taken it). Java simplifies the question to exactly two categories: the handful of primitive types are always copied by value; every single object type — `String`, arrays, every class ever written — is always accessed through a shared reference. There's no third option and no way to opt out of either behavior for a given type.

**SE lens:** This is why methods that need to hand back a "modified" primitive must `return` a new value (as Level 1's `grade` did), while methods that mutate an object's fields directly (`move`, `modifyArray`) don't need to return anything at all — the caller's own object already changed, because there was only ever one object to begin with. Confusing the two is a real, common bug: expecting `modify(x)` to change `x` the way `move(p1)` changes `p1` is exactly the mistake this lesson's first example was built to make visible.

## Challenge: describe_type

Java has exactly eight **primitive** types, which hold their value directly and are copied on assignment: `byte`, `short`, `int`, `long`, `float`, `double`, `char` and `boolean`. Everything else, arrays and every class including `String` and `Integer`, is a **reference type**: a variable holds a reference, and assignment copies the reference, so both names share one object.

Write `static String describeType(String typeName)` that returns `"copied on assignment"` for the eight primitive names and `"shared by reference on assignment"` for any other type name. A null or blank name throws `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A switch expression with one case listing all eight: `case "byte", "short", "int", "long", "float", "double", "char", "boolean" -> "copied on assignment";`.
---
`default -> "shared by reference on assignment";` covers every other name, including `"Integer"` (the boxed form of `int` is an object) and `"int[]"` (every array is an object).
---
Check for null or blank first: `typeName == null || typeName.isBlank()`.
```

```challenge
static String describeType(String typeName) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert describeType("int").equals("copied on assignment") && describeType("boolean").equals("copied on assignment") && describeType("double").equals("copied on assignment")
assert describeType("byte").equals("copied on assignment") && describeType("short").equals("copied on assignment") && describeType("long").equals("copied on assignment") && describeType("float").equals("copied on assignment") && describeType("char").equals("copied on assignment")
assert describeType("Integer").equals("shared by reference on assignment") && describeType("String").equals("shared by reference on assignment") && describeType("int[]").equals("shared by reference on assignment")
assert Check.throwsA(IllegalArgumentException.class, () -> describeType(" ")) && Check.throwsA(IllegalArgumentException.class, () -> describeType(null))
```

```solution
static String describeType(String typeName) {
    if (typeName == null || typeName.isBlank()) throw new IllegalArgumentException("type name is required");
    return switch (typeName) {
        case "byte", "short", "int", "long", "float", "double", "char", "boolean" -> "copied on assignment";
        default -> "shared by reference on assignment";
    };
}
```

## Challenge: copy_on_purpose

When a method receives an array, it can change the caller's array, because both point at the same one. Sometimes that's the point; sometimes it's a bug. Write three methods and make each one's behaviour deliberate:

- `static void doubleInPlace(int[] values)`: doubles every element **of the caller's array**.
- `static int[] doubled(int[] values)`: returns a **new** array of doubled values and leaves the original alone.
- `static int[][] deepCopy(int[][] grid)`: a copy whose rows are copies too, so changing the copy never changes the original.

`grid.clone()` copies only the outer array: the copy's rows are the very same row arrays. That's a **shallow** copy.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`doubleInPlace` writes through the reference it was given: `values[i] *= 2;`. No `return` needed.
---
`doubled` makes its own array first: `int[] result = new int[values.length];`.
---
For `deepCopy`, make a new outer array and clone each row into it: `copy[r] = grid[r].clone();`.
```

```challenge
static void doubleInPlace(int[] values) {
    // TODO
}

static int[] doubled(int[] values) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static int[][] deepCopy(int[][] grid) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Run { static boolean inPlace() { int[] a = {1, 2, 3}; doubleInPlace(a); return Arrays.equals(a, new int[]{2, 4, 6}); } static boolean fresh() { int[] a = {1, 2, 3}; int[] b = doubled(a); return Arrays.equals(a, new int[]{1, 2, 3}) && Arrays.equals(b, new int[]{2, 4, 6}); } static boolean deep() { int[][] g = {{1, 2}, {3}}; int[][] c = deepCopy(g); c[0][0] = 99; return g[0][0] == 1 && c[0][0] == 99 && Arrays.deepEquals(deepCopy(g), g) && c[1] != g[1]; } }
assert Run.inPlace()
assert Run.fresh() && doubled(new int[]{}).length == 0
assert Run.deep()
assert deepCopy(new int[0][]).length == 0
```

```solution
static void doubleInPlace(int[] values) {
    for (int i = 0; i < values.length; i++) {
        values[i] *= 2;
    }
}

static int[] doubled(int[] values) {
    int[] result = new int[values.length];
    for (int i = 0; i < values.length; i++) {
        result[i] = values[i] * 2;
    }
    return result;
}

static int[][] deepCopy(int[][] grid) {
    int[][] copy = new int[grid.length][];
    for (int r = 0; r < grid.length; r++) {
        copy[r] = grid[r].clone();
    }
    return copy;
}
```

## Challenge: boxed_numbers

Collections hold objects, so an `int` put in a `List` is **boxed** into an `Integer`. That has two traps:

- `==` on two `Integer`s compares objects. Java caches the small ones (-128 to 127), so `==` *seems* to work in quick tests, then fails for 1000.
- An `Integer` can be `null`, and unboxing a null to an `int` throws `NullPointerException`.

Write:

- `static boolean sameValue(Integer a, Integer b)`: whether the two hold the same number, where either may be null (two nulls are the same).
- `static int sumPresent(List<Integer> values)`: the sum of the numbers in the list, skipping any nulls.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Objects.equals(a, b)` is null-safe and compares values with `equals`.
---
In `sumPresent`, loop over `Integer`, not `int`: `for (Integer v : values)`. Writing `for (int v : values)` unboxes each element and throws on the first null.
---
`if (v != null) total += v;`. The `+=` unboxes `v`, which is safe once you know it isn't null.
```

```challenge
static boolean sameValue(Integer a, Integer b) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static int sumPresent(List<Integer> values) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert sameValue(100, 100) && sameValue(1000, 1000) && sameValue(-500, -500) && !sameValue(1000, 1001)
assert sameValue(null, null) && !sameValue(null, 0) && !sameValue(0, null)
assert sumPresent(Arrays.asList(1, null, 3)) == 4 && sumPresent(List.of()) == 0 && sumPresent(Arrays.asList((Integer) null)) == 0
assert sumPresent(Arrays.asList(1000, 2000, null, -500)) == 2500
```

```solution
static boolean sameValue(Integer a, Integer b) {
    return Objects.equals(a, b);
}

static int sumPresent(List<Integer> values) {
    int total = 0;
    for (Integer v : values) {
        if (v != null) total += v;
    }
    return total;
}
```
