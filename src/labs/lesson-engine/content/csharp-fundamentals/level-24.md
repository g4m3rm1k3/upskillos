---
series: csharp-fundamentals
level: 24
title: Unit Testing Basics
lang: csharp
---

# Unit Testing Basics

Every challenge in this entire course has been checked by a real `assert` — a line stating exactly what a correct answer looks like, run automatically, reporting pass or fail. That is, in miniature, exactly what a professional **unit test** does. This lesson names the pattern directly and builds a small, real test structure by hand — the same shape real frameworks like xUnit, NUnit, and MSTest use, dressed in their own attributes and syntax.

## Arrange, Act, Assert

```csharp
using System;

static class Assert
{
    static int passCount = 0;
    static int failCount = 0;

    public static void AreEqual(object expected, object actual, string testName)
    {
        if (Equals(expected, actual))
        {
            passCount++;
            Console.WriteLine("PASS: " + testName);
        }
        else
        {
            failCount++;
            Console.WriteLine("FAIL: " + testName + " (expected " + expected + ", got " + actual + ")");
        }
    }

    public static void Summary()
    {
        Console.WriteLine(passCount + " passed, " + failCount + " failed");
    }
}

class Calculator
{
    public static int Add(int a, int b) { return a + b; }
}

class Program
{
    static void Main()
    {
        Assert.AreEqual(5, Calculator.Add(2, 3), "Add positive numbers");
        Assert.AreEqual(0, Calculator.Add(-5, 5), "Add resulting in zero");
        Assert.AreEqual(-2, Calculator.Add(-1, -1), "Add negative numbers");
        Assert.Summary();
    }
}
```

```output
PASS: Add positive numbers
PASS: Add resulting in zero
PASS: Add negative numbers
3 passed, 0 failed
```

Every one of these three checks follows the same, standard three-part shape:
- **Arrange** — set up the inputs (`2, 3`, or `-5, 5`, or `-1, -1`).
- **Act** — call the real code being tested (`Calculator.Add(...)`).
- **Assert** — state what the correct result should be, and let a real comparison decide pass or fail, rather than eyeballing printed output.

`Assert.AreEqual(expected, actual, testName)` — a small, hand-built version of exactly what a real test framework's own `Assert.AreEqual` (or `Assert.Equal`, in xUnit specifically) does: compare two values, report which test this was, and keep a running tally.

**SE lens:** This is the exact same discipline the `` ```test `` fence under every challenge in this entire course already runs, automatically, every time — a real, professional test is nothing more than an assertion, given a name, run without a person needing to read the output and judge for themselves whether it looks right.

## A Test That Deliberately Fails

```csharp
using System;

static class Assert
{
    public static void AreEqual(object expected, object actual, string testName)
    {
        if (Equals(expected, actual))
        {
            Console.WriteLine("PASS: " + testName);
        }
        else
        {
            Console.WriteLine("FAIL: " + testName + " (expected " + expected + ", got " + actual + ")");
        }
    }
}

class Calculator
{
    public static int Add(int a, int b) { return a + a; }
}

class Program
{
    static void Main()
    {
        Assert.AreEqual(5, Calculator.Add(2, 3), "Add two different numbers");
    }
}
```

```output
FAIL: Add two different numbers (expected 5, got 4)
```

`Calculator.Add(int a, int b) { return a + a; }` — a real, deliberate bug: adding `a` to itself instead of adding `b`. `Calculator.Add(2, 3)` now returns `4` (`2 + 2`) instead of the real `5`.

`Assert.AreEqual` catches this immediately and precisely — not just "something is wrong," but exactly what was expected (`5`) versus what actually happened (`4`), the same real, structured failure message a genuine test framework produces, and the same shape this course's own challenges have shown after every deliberately-broken example.

```check
A test checks only that `Add(2, 2)` returns 4. Which broken `Add` would still pass it?
- [x] `return a * b;`, because 2 × 2 is also 4 :: One example can't tell apart the functions that agree on it. Pick cases that would expose likely mistakes.
- [ ] `return a + b + 1;` :: That gives 5, which the test catches.
- [ ] `return a - b;` :: That gives 0.
```

```check
What's the point of watching a new test **fail** before writing the code that makes it pass?
- [ ] It makes the test run faster later :: Speed has nothing to do with it.
- [x] It proves the test can fail at all; a test that passes no matter what checks nothing :: That's the red step of red, green, refactor.
- [ ] Test frameworks refuse tests that have never failed :: They don't track that.
```

## Testing That an Exception Is Thrown Correctly

```csharp
using System;

class Calculator
{
    public static int Divide(int a, int b)
    {
        if (b == 0) throw new DivideByZeroException();
        return a / b;
    }
}

class Program
{
    static void Main()
    {
        try
        {
            Calculator.Divide(10, 0);
            Console.WriteLine("FAIL: DivideByZero should have thrown");
        }
        catch (DivideByZeroException)
        {
            Console.WriteLine("PASS: DivideByZero throws correctly");
        }
    }
}
```

```output
PASS: DivideByZero throws correctly
```

Testing "this should fail" needs its own shape: call the code inside a `try`, and treat *reaching the line after the call* as the real failure — if `Divide(10, 0)` didn't actually throw, `Console.WriteLine("FAIL: ...")` would run. The `catch` block, by contrast, is where success is reported — the exception was correctly raised, exactly as the real contract promised.

**CS lens:** A genuine unit test suite runs every test in complete isolation from every other — one test's failure never stops the rest from running, exactly the way this course's own challenge tests report every single `assert` line's real result, not just the first failure. This is why `Assert.AreEqual` here logs and continues, rather than stopping the whole program the instant one comparison fails.

## What Makes a Good Test

A real, useful test — professional practice, not just a mechanical rule — covers: the ordinary case (`Add(2, 3)`), a boundary or zero case (`Add(-5, 5)` producing exactly `0`), and a case that should fail predictably (`Divide` by `0` throwing). A test suite that only ever checks the easy, obvious case gives real, false confidence — exactly the reasoning behind every "boundary or edge case" assertion this course's own challenges have required since Level 0's very first one.

## Challenge: test_is_positive

Build the smallest possible test helper and use it:

- `static bool IsPositive(int n)`: true when `n` is strictly greater than 0.
- `static string CheckEqual(object expected, object actual, string testName)`: `"PASS: <name>"` when the two are equal, otherwise `"FAIL: <name> (expected <expected>, got <actual>)"`, writing `null` for a missing value.
- `static List<string> RunTests()`: at least three real checks of `IsPositive` (a positive number, a negative number, and zero) through `CheckEqual`, returning their results. They should all pass.

The trap is in `CheckEqual`. Its parameters are `object`, so `expected == actual` compares **references**: two separately boxed 4s are different objects, and the test would fail with "expected 4, got 4". Use `object.Equals(expected, actual)`, which compares values and copes with null.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Equals(expected, actual)` (the static `object.Equals`) returns true for two nulls, false for one null, and otherwise calls `expected.Equals(actual)`.
---
`expected ?? "null"` inside the interpolated string shows a missing value as `null`.
---
`RunTests` can return a list built with a collection initializer: `new List<string> { CheckEqual(true, IsPositive(5), "positive number"), ... }`.
```

```challenge
static bool IsPositive(int n)
{
    // TODO
    throw new NotImplementedException();
}

static string CheckEqual(object expected, object actual, string testName)
{
    // TODO
    throw new NotImplementedException();
}

static List<string> RunTests()
{
    // TODO: at least three checks of IsPositive
    return new List<string>();
}
```

```test
assert IsPositive(5) && !IsPositive(-3) && !IsPositive(0) && IsPositive(1) && !IsPositive(int.MinValue)
assert CheckEqual(4, 2 + 2, "sum") == "PASS: sum" && CheckEqual("ab", "a" + "b".ToString(), "concat") == "PASS: concat"
assert CheckEqual(5, 4, "off") == "FAIL: off (expected 5, got 4)" && CheckEqual(null, null, "nulls") == "PASS: nulls" && CheckEqual(1, null, "one") == "FAIL: one (expected 1, got null)"
assert RunTests().Count >= 3 && RunTests().All(r => r.StartsWith("PASS: ")) && RunTests().Distinct().Count() == RunTests().Count
assert CheckEqual(5, 5L, "int vs long").StartsWith("FAIL")
```

```solution
static bool IsPositive(int n)
{
    return n > 0;
}

static string CheckEqual(object expected, object actual, string testName)
{
    return Equals(expected, actual)
        ? "PASS: " + testName
        : $"FAIL: {testName} (expected {expected ?? "null"}, got {actual ?? "null"})";
}

static List<string> RunTests()
{
    return new List<string>
    {
        CheckEqual(true, IsPositive(5), "positive number"),
        CheckEqual(false, IsPositive(-3), "negative number"),
        CheckEqual(false, IsPositive(0), "zero is not positive"),
        CheckEqual(true, IsPositive(int.MaxValue), "largest int"),
    };
}
```

## Challenge: check_throws

Testing the error path matters as much as the happy path. Write `static string CheckThrows<T>(Action action, string testName) where T : Exception` that runs `action` and reports:

- `"PASS: <name>"` if it throws a `T` (or anything derived from `T`, as `catch (T)` allows);
- `"FAIL: <name> (no exception)"` if it finishes normally;
- `"FAIL: <name> (threw <ExceptionTypeName>)"` if it throws something else.

So expecting `ArgumentException` and getting `ArgumentNullException` passes (it *is* an `ArgumentException`), but the reverse fails.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Two catches, most specific first: `catch (T) { return "PASS: " + testName; } catch (Exception e) { return $"FAIL: {testName} (threw {e.GetType().Name})"; }`.
---
If neither catch ran, the action finished normally: put `return $"FAIL: {testName} (no exception)";` after the whole `try` statement.
---
Don't put the "no exception" return inside the `try` right after `action()` and then catch everything: that works, but returning *after* the `try` makes the three outcomes easier to see.
```

```challenge
static string CheckThrows<T>(Action action, string testName) where T : Exception
{
    // TODO
    throw new NotImplementedException();
}
```

```test
assert CheckThrows<DivideByZeroException>(() => { int z = 0; int x = 1 / z; }, "div") == "PASS: div" && CheckThrows<FormatException>(() => int.Parse("x"), "parse") == "PASS: parse"
assert CheckThrows<ArgumentException>(() => { }, "quiet") == "FAIL: quiet (no exception)"
assert CheckThrows<ArgumentException>(() => throw new InvalidOperationException(), "wrong") == "FAIL: wrong (threw InvalidOperationException)"
assert CheckThrows<ArgumentException>(() => throw new ArgumentNullException("x"), "derived") == "PASS: derived"
assert CheckThrows<ArgumentNullException>(() => throw new ArgumentException("x"), "base") == "FAIL: base (threw ArgumentException)"
```

```solution
static string CheckThrows<T>(Action action, string testName) where T : Exception
{
    try
    {
        action();
    }
    catch (T)
    {
        return "PASS: " + testName;
    }
    catch (Exception e)
    {
        return $"FAIL: {testName} (threw {e.GetType().Name})";
    }
    return $"FAIL: {testName} (no exception)";
}
```

## Challenge: catch_the_bugs

This time **you write the tests**, and the grader checks whether they're any good. A clamp function keeps a value within a range: `clamp(value, low, high)` gives `low` below the range, `high` above it, and the value itself inside it.

Write `static bool ClampTestsPass(Func<int, int, int, int> clamp)`: run your own test cases against the `clamp` it's given and return `true` only if it gets every one right.

The hidden tests give your method one correct clamp, which must pass, and seven **broken** ones, each of which your cases must catch. The bugs are the kind people really write: one end of the range ignored, an off-by-one at an edge, a value sitting exactly on an edge, the ends swapped, a special case that misbehaves for one ordinary value. Pick cases that would expose each kind. Use only ranges where `low <= high`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep your cases as data: `var cases = new (int Value, int Low, int High, int Expected)[] { (5, 1, 10, 5), ... };` and loop: `if (clamp(c.Value, c.Low, c.High) != c.Expected) return false;`.
---
Cover each region: below the range, inside it, above it. Then the edges themselves: value exactly `low`, exactly `high`.
---
Add a range that includes negative numbers and zero, such as -5 to 5, and check 0 and -7 in it. Ordinary-looking values hide bugs too.
```

```challenge
static bool ClampTestsPass(Func<int, int, int, int> clamp)
{
    // TODO: return true only if clamp gives the right answer for every case you check
    return true;
}
```

```test
assert ClampTestsPass((v, lo, hi) => Math.Clamp(v, lo, hi)) && ClampTestsPass((v, lo, hi) => v < lo ? lo : (v > hi ? hi : v))
assert !ClampTestsPass((v, lo, hi) => Math.Min(v, hi)) && !ClampTestsPass((v, lo, hi) => Math.Max(v, lo))
assert !ClampTestsPass((v, lo, hi) => v < lo ? lo : (v > hi ? hi - 1 : v)) && !ClampTestsPass((v, lo, hi) => v <= lo ? lo + 1 : (v > hi ? hi : v))
assert !ClampTestsPass((v, lo, hi) => v < lo ? hi : (v > hi ? lo : v)) && !ClampTestsPass((v, lo, hi) => v < lo ? lo : ((v > hi ? hi : v) + (v == 0 ? 1 : 0)))
assert !ClampTestsPass((v, lo, hi) => v) && !ClampTestsPass((v, lo, hi) => v > lo && v < hi ? v : (v < lo ? lo : (v > hi ? hi : 0)))
```

```solution
static bool ClampTestsPass(Func<int, int, int, int> clamp)
{
    var cases = new (int Value, int Low, int High, int Expected)[]
    {
        (5, 1, 10, 5),
        (0, 1, 10, 1),
        (11, 1, 10, 10),
        (1, 1, 10, 1),
        (10, 1, 10, 10),
        (0, -5, 5, 0),
        (-7, -5, 5, -5),
        (3, 3, 3, 3),
    };
    foreach (var c in cases)
    {
        if (clamp(c.Value, c.Low, c.High) != c.Expected) return false;
    }
    return true;
}
```
