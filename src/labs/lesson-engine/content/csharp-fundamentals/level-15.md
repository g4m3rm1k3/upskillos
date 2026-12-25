---
series: csharp-fundamentals
level: 15
title: Tuples & Deconstruction
lang: csharp
---

# Tuples & Deconstruction

A method returns exactly one value — every method in this course so far has. Sometimes a real result genuinely has more than one part: a minimum *and* a maximum, a name *and* an age. Writing a whole new `class` just to bundle two or three values together is often more ceremony than the problem needs. A **tuple** bundles several values into one, without declaring a class for it at all.

## Creating a Tuple

```csharp
using System;

class Program
{
    static void Main()
    {
        var person = ("Alice", 30);
        Console.WriteLine(person.Item1);
        Console.WriteLine(person.Item2);
    }
}
```

```output
Alice
30
```

`("Alice", 30)` — a tuple literal, bundling a `string` and an `int` into one value.
`var person = ...` — `person`'s real type is `(string, int)` — a tuple type, inferred by `var`.
`person.Item1` / `person.Item2` — the tuple's own default names for its elements, numbered from `1`.

## Named Tuple Elements

`Item1`/`Item2` work, but say nothing about what they actually mean. Naming the elements directly reads far better:

```csharp
using System;

class Program
{
    static void Main()
    {
        (string Name, int Age) person = ("Alice", 30);
        Console.WriteLine(person.Name);
        Console.WriteLine(person.Age);
    }
}
```

```output
Alice
30
```

`(string Name, int Age) person = ...` — the tuple's type now names each element: `Name` and `Age`, instead of `Item1`/`Item2`. `person.Name` reads directly, with no need to remember which position held which value.

```check
`var p = (Name: "Ada", Age: 36);` What is `p.Item1`?
- [x] `"Ada"`: named elements are still `Item1`, `Item2` underneath; the names are for you :: The names make code readable, but the positions are what really exist.
- [ ] A compile error: the element is called `Name` :: Both names work.
- [ ] `36` :: `Item1` is the first element.
```

```check
Why return a tuple instead of using `out` parameters?
- [ ] Tuples are faster :: Speed isn't the reason.
- [x] All the results come back as one value the caller can name, store or deconstruct, and the signature reads like what it returns :: `out` still has its place in the `TryParse` pattern.
- [ ] `out` parameters don't work with `int` :: They do.
```

## Returning a Tuple From a Method

```csharp
using System;

class Program
{
    static (int Min, int Max) FindMinMax(int[] nums)
    {
        int min = nums[0], max = nums[0];
        foreach (int n in nums)
        {
            if (n < min) min = n;
            if (n > max) max = n;
        }
        return (min, max);
    }

    static void Main()
    {
        var result = FindMinMax(new int[] { 5, 2, 8, 1, 9 });
        Console.WriteLine(result.Min);
        Console.WriteLine(result.Max);
    }
}
```

```output
1
9
```

`static (int Min, int Max) FindMinMax(int[] nums)` — the return type itself is a named tuple. `FindMinMax` genuinely has two real results, and the tuple return type says so directly, without a separate `MinMaxResult` class ever needing to exist.

`return (min, max);` — builds and returns the tuple in one line.

**SE lens:** A tuple is the right choice for a small, throwaway grouping of values used right where the method is called, and nowhere else. A real, named `class` (or the `Pair<T, U>` generic from two lessons ago) is still the better choice the moment the grouping has its own real behavior, gets passed around widely, or needs to mean something specific enough that `Item1`/`Item2` — or even `Min`/`Max` — would stop being self-explanatory.

## Deconstruction — Unpacking a Tuple Into Separate Variables

```csharp
using System;

class Program
{
    static void Main()
    {
        (string name, int age) = ("Bob", 25);
        Console.WriteLine(name);
        Console.WriteLine(age);
    }
}
```

```output
Bob
25
```

`(string name, int age) = ("Bob", 25);` — **deconstructs** the tuple directly into two independent variables, `name` and `age`, in one line — no `.Item1`/`.Item2` (or `.Name`/`.Age`) needed afterward; the values are already unpacked.

## Deconstructing Into Existing Variables

```csharp
using System;

class Program
{
    static (int, int) Swap(int a, int b)
    {
        return (b, a);
    }

    static void Main()
    {
        int x = 1, y = 2;
        (x, y) = Swap(x, y);

        Console.WriteLine(x);
        Console.WriteLine(y);
    }
}
```

```output
2
1
```

`(x, y) = Swap(x, y);` — deconstructs directly into `x` and `y`, which already exist — no `int` written before them this time, since they're being reassigned, not declared. `Swap` returns `(b, a)` — the two values in reversed order — so this single line swaps `x` and `y` without a manual temporary variable.

## Challenge: divmod

Write two methods that return a quotient and a remainder together, as a named tuple `(int Quotient, int Remainder)`:

- `DivMod(int dividend, int divisor)`: C#'s own `/` and `%`. C# rounds the quotient **toward zero**, so the remainder takes the sign of the dividend: `DivMod(-7, 2)` is `(-3, -1)`.
- `FloorDivMod(int dividend, int divisor)`: the quotient rounded **down** (as Python does), so the remainder takes the sign of the divisor: `FloorDivMod(-7, 2)` is `(-4, 1)`. This is the version you want for clocks and calendars: one minute before midnight is minute 59, not minute -1.

Both keep the promise `Quotient * divisor + Remainder == dividend`. Dividing by zero throws `DivideByZeroException` (which `/` already does for you).

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`DivMod` is one line: `return (dividend / divisor, dividend % divisor);`.
---
`FloorDivMod` starts from the same two numbers, and fixes them when the remainder is non-zero and has the wrong sign: `if (r != 0 && (r < 0) != (divisor < 0)) { q--; r += divisor; }`.
---
Check with the promise: -7 = (-4) × 2 + 1. Moving the quotient down one means adding one divisor to the remainder.
```

```challenge
static (int Quotient, int Remainder) DivMod(int dividend, int divisor)
{
    // TODO
    throw new NotImplementedException();
}

static (int Quotient, int Remainder) FloorDivMod(int dividend, int divisor)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert DivMod(17, 5) == (3, 2) && DivMod(10, 2) == (5, 0) && DivMod(7, 10) == (0, 7) && DivMod(17, 5).Remainder == 2
assert DivMod(-7, 2) == (-3, -1) && DivMod(7, -2) == (-3, 1)
assert FloorDivMod(-7, 2) == (-4, 1) && FloorDivMod(7, -2) == (-4, -1) && FloorDivMod(-6, 3) == (-2, 0) && FloorDivMod(17, 5) == (3, 2)
assert FloorDivMod(-7, -2) == (3, -1) && FloorDivMod(-1, 60) == (-1, 59)
assert Throws<DivideByZeroException>(() => DivMod(1, 0)) && Throws<DivideByZeroException>(() => FloorDivMod(1, 0))
```

```solution
static (int Quotient, int Remainder) DivMod(int dividend, int divisor)
{
    return (dividend / divisor, dividend % divisor);
}

static (int Quotient, int Remainder) FloorDivMod(int dividend, int divisor)
{
    int q = dividend / divisor;
    int r = dividend % divisor;
    if (r != 0 && (r < 0) != (divisor < 0))
    {
        q--;
        r += divisor;
    }
    return (q, r);
}
```

## Challenge: min_max_average

Write `static (int Min, int Max, double Average) Stats(int[] values)`, which goes through the array **once** and returns all three.

- Null throws `ArgumentNullException`; an empty array throws `InvalidOperationException` (there is no smallest of nothing).
- Start `Min` and `Max` from the first value. Starting them at 0 gives the wrong answer as soon as every value is negative (or every value is positive).
- Two `int.MaxValue`s average to `int.MaxValue`; adding them in an `int` overflows first. Add up in a `long`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`int min = values[0], max = values[0]; long sum = 0;` then one `foreach` that updates all three.
---
The average is `(double)sum / values.Length`. Without the cast it's integer division.
---
Return the three together: `return (min, max, (double)sum / values.Length);`. The names come from the return type.
```

```challenge
static (int Min, int Max, double Average) Stats(int[] values)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Deconstructs() { var (lo, hi, avg) = Stats(new[] { 2, 10 }); return lo == 2 && hi == 10 && avg == 6; }
assert Stats(new[] { 4, 1, 9, 6 }) == (1, 9, 5.0) && Stats(new[] { 7 }) == (7, 7, 7.0)
assert Stats(new[] { -3, -8, -1 }).Max == -1 && Stats(new[] { -3, -8, -1 }).Min == -8 && Stats(new[] { 3, 8 }).Min == 3 && Stats(new[] { 1, 2 }).Average == 1.5
assert Stats(new[] { int.MaxValue, int.MaxValue }).Average == int.MaxValue && Deconstructs()
assert Throws<InvalidOperationException>(() => Stats(new int[0])) && Throws<ArgumentNullException>(() => Stats(null))
```

```solution
static (int Min, int Max, double Average) Stats(int[] values)
{
    if (values == null) throw new ArgumentNullException(nameof(values));
    if (values.Length == 0) throw new InvalidOperationException("no values");
    int min = values[0], max = values[0];
    long sum = 0;
    foreach (int v in values)
    {
        if (v < min) min = v;
        if (v > max) max = v;
        sum += v;
    }
    return (min, max, (double)sum / values.Length);
}
```

## Challenge: split_name

Write two small methods that return tuples:

- `static (string First, string Last) SplitName(string fullName)`: the first word and the last word. `"Ada Lovelace"` → `("Ada", "Lovelace")`; `"  Grace Brewster Hopper "` → `("Grace", "Hopper")` (middle names are dropped; outer spaces ignored); a single word gives `("Plato", "")`. Null or blank throws `ArgumentException`.
- `static (int Low, int High) Ordered(int a, int b)`: the two numbers, smallest first.

For `Ordered`, deconstruction swaps two variables without a temporary: `(a, b) = (b, a);`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Trim first, then find the spaces: `IndexOf(' ')` for the end of the first name, `LastIndexOf(' ')` for the start of the last.
---
If there is no space (`IndexOf` returns -1), return `(trimmed, "")`.
---
`Ordered`: `if (a > b) (a, b) = (b, a); return (a, b);`. Both values on the right are read before either variable is assigned, which is what makes the swap safe.
```

```challenge
static (string First, string Last) SplitName(string fullName)
{
    // TODO
    throw new NotImplementedException();
}

static (int Low, int High) Ordered(int a, int b)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Unpack() { var (first, last) = SplitName("Alan Mathison Turing"); return first == "Alan" && last == "Turing"; }
assert SplitName("Ada Lovelace") == ("Ada", "Lovelace") && SplitName("  Grace Brewster Hopper ") == ("Grace", "Hopper")
assert SplitName("Plato") == ("Plato", "") && SplitName(" Plato ").First == "Plato" && Unpack()
assert Throws<ArgumentException>(() => SplitName("   ")) && Throws<ArgumentException>(() => SplitName(null))
assert Ordered(9, 2) == (2, 9) && Ordered(2, 9) == (2, 9) && Ordered(-1, -1) == (-1, -1) && Ordered(5, -5).Low == -5
```

```solution
static (string First, string Last) SplitName(string fullName)
{
    if (string.IsNullOrWhiteSpace(fullName)) throw new ArgumentException("name is required", nameof(fullName));
    string trimmed = fullName.Trim();
    int firstSpace = trimmed.IndexOf(' ');
    if (firstSpace < 0) return (trimmed, "");
    int lastSpace = trimmed.LastIndexOf(' ');
    return (trimmed.Substring(0, firstSpace), trimmed.Substring(lastSpace + 1));
}

static (int Low, int High) Ordered(int a, int b)
{
    if (a > b) (a, b) = (b, a);
    return (a, b);
}
```
