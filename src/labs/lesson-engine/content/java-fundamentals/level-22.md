---
series: java-fundamentals
level: 22
title: Unit Testing Basics
lang: java
---

# Unit Testing Basics

Every challenge in this entire course has been checked by a real `assert` — a line stating exactly what a correct answer looks like, run automatically, reporting pass or fail. That is, in miniature, exactly what a professional **unit test** does. This lesson names the pattern directly and builds a small, real test structure by hand — the same shape real frameworks like JUnit and TestNG use, dressed in their own annotations and assertion classes.

## Arrange, Act, Assert

```java
public class Main {
    static int passCount = 0;
    static int failCount = 0;

    static void checkEqual(Object expected, Object actual, String testName) {
        if (java.util.Objects.equals(expected, actual)) {
            passCount++;
            System.out.println("PASS: " + testName);
        } else {
            failCount++;
            System.out.println("FAIL: " + testName + " (expected " + expected + ", got " + actual + ")");
        }
    }

    static int add(int a, int b) { return a + b; }

    public static void main(String[] args) {
        checkEqual(5, add(2, 3), "add positive numbers");
        checkEqual(0, add(-5, 5), "add resulting in zero");
        checkEqual(-2, add(-1, -1), "add negative numbers");
        System.out.println(passCount + " passed, " + failCount + " failed");
    }
}
```

```text
PASS: add positive numbers
PASS: add resulting in zero
PASS: add negative numbers
3 passed, 0 failed
```

Every one of these three checks follows the same, standard three-part shape:
- **Arrange** — set up the inputs (`2, 3`, or `-5, 5`, or `-1, -1`).
- **Act** — call the real code being tested (`add(...)`).
- **Assert** — state what the correct result should be, and let a real comparison decide pass or fail, rather than eyeballing printed output.

`checkEqual(expected, actual, testName)` — a small, hand-built version of exactly what a real test framework's own `assertEquals` (JUnit's actual method name) does: compare two values, report which test this was, and keep a running tally.

`java.util.Objects.equals(expected, actual)` — Level 18 covered why `.equals()`, not `==`, is the correct comparison for object content; `Objects.equals` additionally handles the case where `expected` or `actual` might be `null` safely, without throwing.

**SE lens:** This is the exact same discipline the `` ```test `` fence under every challenge in this course already runs, automatically, every time — a real, professional test is nothing more than an assertion, given a name, run without a person needing to read the output and judge for themselves whether it looks right.

## A Test That Deliberately Fails

```java
public class Main {
    static void checkEqual(Object expected, Object actual, String testName) {
        if (java.util.Objects.equals(expected, actual)) {
            System.out.println("PASS: " + testName);
        } else {
            System.out.println("FAIL: " + testName + " (expected " + expected + ", got " + actual + ")");
        }
    }

    static int add(int a, int b) { return a + a; }

    public static void main(String[] args) {
        checkEqual(5, add(2, 3), "add two different numbers");
    }
}
```

```text
FAIL: add two different numbers (expected 5, got 4)
```

`static int add(int a, int b) { return a + a; }` — a real, deliberate bug: adding `a` to itself instead of adding `b`. `add(2, 3)` now returns `4` (`2 + 2`) instead of the real `5`.

`checkEqual` catches this immediately and precisely — not just "something is wrong," but exactly what was expected (`5`) versus what actually happened (`4`), the same real, structured failure message a genuine test framework produces, and the same shape this course's own challenges have shown after every deliberately-broken example.

## Testing That an Exception Is Thrown Correctly

```java
public class Main {
    static int divide(int a, int b) {
        if (b == 0) throw new ArithmeticException("divide by zero");
        return a / b;
    }

    public static void main(String[] args) {
        try {
            divide(10, 0);
            System.out.println("FAIL: should have thrown");
        } catch (ArithmeticException e) {
            System.out.println("PASS: divide by zero throws correctly");
        }
    }
}
```

```text
PASS: divide by zero throws correctly
```

Testing "this should fail" needs its own shape: call the code inside a `try`, and treat *reaching the line after the call* as the real failure — if `divide(10, 0)` didn't actually throw, `System.out.println("FAIL: ...")` would run. The `catch` block, by contrast, is where success is reported — the exception was correctly raised, exactly as the real contract promised.

**CS lens:** A genuine unit test suite runs every test in complete isolation from every other — one test's failure never stops the rest from running, exactly the way this course's own challenge tests report every single `assert` line's real result, not just the first failure. This is why `checkEqual` here logs and continues, rather than stopping the whole program the instant one comparison fails.

```check
A test runs `divide(10, 0);` inside a `try`, prints PASS in the `catch`, and has nothing after the call. `divide` has a bug and returns 0 instead of throwing. What does the test report?
- [ ] FAIL :: Nothing prints FAIL: the line after the call is where that report belongs, and it is missing.
- [x] Nothing at all: the call returns normally, the `catch` never runs, and the bug slips through silently :: Put `System.out.println("FAIL: should have thrown");` right after the call, inside the `try`.
- [ ] PASS :: PASS is only printed in the `catch`, which never runs.
```

```check
`checkEqual(Object expected, Object actual, ...)` compares with `expected == actual`. Why does `checkEqual(1000, 500 + 500, "sum")` report FAIL?
- [x] The two `int`s are boxed into two different `Integer` objects, and `==` compares references :: `Objects.equals(expected, actual)` compares values, and also copes with `null`.
- [ ] `500 + 500` overflows :: 1000 fits easily in an `int`; the problem is the comparison.
- [ ] It reports PASS :: Java reuses boxes only for -128 to 127; 1000 gets two separate objects.
```

```check
A test runs `divide(10, 0);` inside a `try`, prints PASS in the `catch`, and has nothing after the call. `divide` has a bug and returns 0 instead of throwing. What does the test report?
- [ ] FAIL :: Nothing prints FAIL: the line after the call is where that report belongs, and it is missing.
- [x] Nothing at all: the call returns normally, the `catch` never runs, and the bug slips through silently :: Put `System.out.println("FAIL: should have thrown");` right after the call, inside the `try`.
- [ ] PASS :: PASS is only printed in the `catch`, which never runs.
```

```check
`checkEqual(Object expected, Object actual, ...)` compares with `expected == actual`. Why does `checkEqual(1000, 500 + 500, "sum")` report FAIL?
- [x] The two `int`s are boxed into two different `Integer` objects, and `==` compares references :: `Objects.equals(expected, actual)` compares values, and also copes with `null`.
- [ ] `500 + 500` overflows :: 1000 fits easily in an `int`; the problem is the comparison.
- [ ] It reports PASS :: Java reuses boxes only for -128 to 127; 1000 gets two separate objects.
```

## What Makes a Good Test

A real, useful test — professional practice, not just a mechanical rule — covers: the ordinary case (`add(2, 3)`), a boundary or zero case (`add(-5, 5)` producing exactly `0`), and a case that should fail predictably (`divide` by `0` throwing). A test suite that only ever checks the easy, obvious case gives real, false confidence — exactly the reasoning behind every "boundary or edge case" assertion this course's own challenges have required since Level 1's very first one.

## Challenge: test_is_positive

Write a small test helper, with test results returned as data so a program (or this page) can check them:

- `static boolean isPositive(int n)`: strictly greater than 0.
- `static String checkEqual(Object expected, Object actual, String testName)`: returns `"PASS: name"` when the values are equal, or `"FAIL: name (expected 5, got 6)"` when they aren't. Compare with `Objects.equals`, not `==`: `==` fails for two boxed `1000`s and throws nothing useful for `null`.
- `static List<String> runTests()`: at least three `checkEqual` results for `isPositive`, covering a positive number, a negative number and zero, the boundary. All of them should pass.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`return Objects.equals(expected, actual) ? "PASS: " + testName : "FAIL: " + testName + " (expected " + expected + ", got " + actual + ")";`
---
`runTests` returns `List.of(checkEqual(true, isPositive(5), "positive"), checkEqual(false, isPositive(-3), "negative"), checkEqual(false, isPositive(0), "zero"))`.
---
Zero is the case most likely to catch a bug: `n >= 0` passes the other two tests and fails only this one.
```

```challenge
static boolean isPositive(int n) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static String checkEqual(Object expected, Object actual, String testName) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static List<String> runTests() {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert isPositive(5) && !isPositive(-3) && !isPositive(0) && isPositive(1) && !isPositive(Integer.MIN_VALUE)
assert checkEqual(5, 5, "same").equals("PASS: same") && checkEqual(5, 6, "differ").equals("FAIL: differ (expected 5, got 6)")
assert checkEqual(1000, 500 + 500, "boxed").equals("PASS: boxed") && checkEqual(null, null, "nulls").equals("PASS: nulls") && checkEqual(null, 0, "null vs 0").equals("FAIL: null vs 0 (expected null, got 0)")
assert checkEqual("a", "a", "text").equals("PASS: text") && checkEqual(List.of(1), List.of(1), "lists").startsWith("PASS")
assert runTests().size() >= 3 && runTests().stream().allMatch(r -> r.startsWith("PASS: "))
```

```solution
static boolean isPositive(int n) {
    return n > 0;
}

static String checkEqual(Object expected, Object actual, String testName) {
    if (Objects.equals(expected, actual)) return "PASS: " + testName;
    return "FAIL: " + testName + " (expected " + expected + ", got " + actual + ")";
}

static List<String> runTests() {
    return List.of(
        checkEqual(true, isPositive(5), "positive number"),
        checkEqual(false, isPositive(-3), "negative number"),
        checkEqual(false, isPositive(0), "zero is not positive"));
}
```

## Challenge: check_throws

Testing that code throws is common enough to deserve a helper. Write `static boolean throwsException(Runnable action, Class<? extends Throwable> expected)`:

- `true` when `action.run()` throws `expected` or a subclass of it. `NumberFormatException` counts as an `IllegalArgumentException`.
- `false` when it finishes without throwing. This is the case hand-written tests most often forget.
- `false` when it throws something of a different kind. A test expecting `IllegalArgumentException` mustn't pass because of a `NullPointerException` from a different bug.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`try { action.run(); } catch (Throwable e) { return expected.isInstance(e); } return false;`
---
`expected.isInstance(e)` is `instanceof` for a class you hold in a variable. It is true for subclasses too.
---
The `return false;` after the `try` is the "didn't throw" case. Without it, a missing exception would look like success.
```

```challenge
static boolean throwsException(Runnable action, Class<? extends Throwable> expected) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
assert throwsException(() -> Integer.parseInt("x"), NumberFormatException.class) && throwsException(() -> Integer.parseInt("x"), IllegalArgumentException.class)
assert !throwsException(() -> Integer.parseInt("5"), NumberFormatException.class) && !throwsException(() -> {}, RuntimeException.class)
assert !throwsException(() -> { Object o = null; o.toString(); }, IllegalArgumentException.class) && throwsException(() -> { Object o = null; o.toString(); }, NullPointerException.class)
assert throwsException(() -> { throw new IllegalStateException(); }, RuntimeException.class) && !throwsException(() -> { throw new IllegalStateException(); }, IllegalArgumentException.class)
assert throwsException(() -> List.of().get(0), IndexOutOfBoundsException.class) && throwsException(() -> { throw new AssertionError(); }, Error.class)
```

```solution
static boolean throwsException(Runnable action, Class<? extends Throwable> expected) {
    try {
        action.run();
    } catch (Throwable e) {
        return expected.isInstance(e);
    }
    return false;
}
```

## Challenge: catch_the_bugs

Here you write the tests. A clamp keeps a value inside a range: `clamp(15, 0, 10)` is 10, `clamp(-3, 0, 10)` is 0, `clamp(7, 0, 10)` is 7. Using the interface `interface Clamp { int apply(int value, int low, int high); }`, write `static boolean clampIsCorrect(Clamp c)`. It returns `true` for a correct clamp, and `false` for every buggy one the tests try.

There are seven buggy versions. Some get the ordinary cases wrong, some only the values exactly on the edges, and some return a bound when they should return the value. A suite that checks only `clamp(5, 0, 10)` catches almost none of them. Think about which inputs separate right from wrong: below, above and inside the range, both edges, and negative ranges.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Write each case as one comparison, and require all of them: `return c.apply(15, 0, 10) == 10 && c.apply(-3, 0, 10) == 0 && ...;`.
---
Include both edges, `c.apply(0, 0, 10) == 0` and `c.apply(10, 0, 10) == 10`, and a value just inside each edge, such as 1 and 9.
---
Add a range entirely below zero, such as `c.apply(-50, -20, -10) == -20` and `c.apply(-15, -20, -10) == -15`, and a range of one value, `c.apply(3, 3, 3) == 3`.
```

```challenge
interface Clamp { int apply(int value, int low, int high); }

static boolean clampIsCorrect(Clamp c) {
    // TODO: return true only if c behaves like a correct clamp on every case you try
    return true;
}
```

```test
assert clampIsCorrect((v, lo, hi) -> Math.max(lo, Math.min(hi, v)))
assert clampIsCorrect((v, lo, hi) -> v < lo ? lo : (v > hi ? hi : v))
assert !clampIsCorrect((v, lo, hi) -> Math.min(lo, Math.max(hi, v))) && !clampIsCorrect((v, lo, hi) -> v)
assert !clampIsCorrect((v, lo, hi) -> v <= lo ? lo + 1 : (v > hi ? hi : v)) && !clampIsCorrect((v, lo, hi) -> v < lo ? lo : (v >= hi ? hi - 1 : v))
assert !clampIsCorrect((v, lo, hi) -> v < lo ? 0 : (v > hi ? hi : v)) && !clampIsCorrect((v, lo, hi) -> v < lo ? lo : (v > hi ? hi : Math.abs(v)))
assert !clampIsCorrect((v, lo, hi) -> v > lo && v < hi ? v : (v < lo ? lo : (v > hi ? hi : 0)))
```

```solution
interface Clamp { int apply(int value, int low, int high); }

static boolean clampIsCorrect(Clamp c) {
    return c.apply(15, 0, 10) == 10
        && c.apply(-3, 0, 10) == 0
        && c.apply(7, 0, 10) == 7
        && c.apply(0, 0, 10) == 0
        && c.apply(10, 0, 10) == 10
        && c.apply(1, 0, 10) == 1
        && c.apply(9, 0, 10) == 9
        && c.apply(-50, -20, -10) == -20
        && c.apply(-15, -20, -10) == -15
        && c.apply(3, 3, 3) == 3;
}
```
