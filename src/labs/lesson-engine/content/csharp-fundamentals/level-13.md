---
series: csharp-fundamentals
level: 13
title: Nullable Types
lang: csharp
---

# Nullable Types

Level 5 established that value types like `int` always hold a real value — never "nothing." That's usually correct, but sometimes "no value at all" is a genuinely real, valid state — an `Age` that was never entered, a `MiddleName` nobody has. C# provides `?` to let a value type hold `null` on purpose, plus two operators for working with the result safely.

## int? — A Nullable Value Type

```csharp
using System;

class Program
{
    static void Main()
    {
        int? age = null;
        Console.WriteLine(age.HasValue);

        age = 30;
        Console.WriteLine(age.HasValue);
        Console.WriteLine(age.Value);
    }
}
```

```output
False
True
30
```

`int? age = null;` — `int?` means "an `int`, or `null`." Plain `int` (Level 0) can never be `null` — this is real, new capability the `?` adds.

`age.HasValue` — `true` if `age` currently holds a real number, `false` if it's `null`.

`age.Value` — the actual number, only safe to read when `HasValue` is `true`.

## Reading .Value on null Throws

```csharp
using System;

class Program
{
    static void Main()
    {
        int? x = null;
        try
        {
            Console.WriteLine(x.Value);
        }
        catch (InvalidOperationException ex)
        {
            Console.WriteLine("Caught: " + ex.GetType().Name);
        }
    }
}
```

```output
Caught: InvalidOperationException
```

`x.Value` when `x` is `null` — throws a real `InvalidOperationException` rather than returning some meaningless default number. `.Value` is only ever safe after checking `.HasValue` is `true` first — reading it unconditionally is a real, common bug.

```check
`int? a = null;` What is `a > 5`, and what is `a <= 5`?
- [ ] `false` and `true` :: If that were so, one of the two would always be true.
- [x] Both `false`: a comparison with null is always false :: So `!(a > 5)` is not the same as `a <= 5` when `a` can be null.
- [ ] It throws `InvalidOperationException` :: Comparisons are "lifted" and never throw; only `.Value` does.
```

```check
`int? total = null + 5;`. What is `total`?
- [x] `null`: arithmetic with a null operand gives null :: The missing value spreads through the calculation.
- [ ] `5`: null counts as 0 :: C# never silently treats null as zero.
- [ ] A compile error :: It compiles; the result type is `int?`.
```

## ?? — The Null-Coalescing Operator

```csharp
using System;

class Program
{
    static void Main()
    {
        int? age = null;
        Console.WriteLine(age ?? -1);

        age = 25;
        Console.WriteLine(age ?? -1);
    }
}
```

```output
-1
25
```

`age ?? -1` — reads as "`age`, or `-1` if `age` is `null`." A safe, one-line alternative to checking `.HasValue` and choosing a fallback by hand — never throws, regardless of whether `age` is `null`.

## ?. — The Null-Conditional Operator

```csharp
using System;

class Person
{
    public string Name;
}

class Program
{
    static void Main()
    {
        Person p = null;
        Console.WriteLine(p?.Name ?? "no person");

        p = new Person { Name = "Alice" };
        Console.WriteLine(p?.Name ?? "no person");
    }
}
```

```output
no person
Alice
```

`new Person { Name = "Alice" }` — an **object initializer**: creates a `Person` and sets `Name` in one expression, without writing a separate constructor for it.

`p?.Name` — reads as "`p`'s `Name`, or `null`, if `p` itself is `null`." Ordinary `p.Name` on a `null` reference would throw a `NullReferenceException` immediately; `?.` checks for `null` first and short-circuits to `null` instead of throwing, exactly the way `&&`'s short-circuiting (Level 1) skips its right-hand side.

`p?.Name ?? "no person"` — the two operators combined: "get `p`'s `Name` safely, or fall back to `\"no person\"` if either `p` itself, or `p`'s `Name`, turns out to be `null`."

## Nullable Arithmetic Propagates null

```csharp
using System;

class Program
{
    static void Main()
    {
        int? a = 5;
        int? b = null;
        int? sum = a + b;
        Console.WriteLine(sum.HasValue);

        int? c = 5;
        int? d = 10;
        int? sum2 = c + d;
        Console.WriteLine(sum2);
    }
}
```

```output
False
15
```

`a + b` where `b` is `null` — the result is `null` too, not an exception and not a wrong number. Any arithmetic involving a `null` nullable operand automatically produces `null` — C#'s way of saying "the answer is genuinely unknown, since one of the inputs was."

**SE lens:** Nullable value types exist specifically to distinguish "the value is genuinely zero" from "the value was never provided." An `int Age = 0` cannot tell those two states apart; `int? Age = null` can — a real, meaningful difference for anything backed by a database or a form a user might leave blank.

## Challenge: describe_score

Write two methods for scores that may be missing:

- `static string DescribeScore(int? score)`: null gives `"Not attempted"`; 50 or more gives `"Pass: <score>"`; below 50 gives `"Fail: <score>"`. A score outside 0 to 100 throws `ArgumentOutOfRangeException`.
- `static int? Best(int? a, int? b)`: the larger of the two, ignoring a missing one. `Best(3, null)` is 3; `Best(null, null)` is null.

The trap is in `Best`: `a > b ? a : b` looks right, but a comparison with null is always false, so `Best(3, null)` would return `b`, which is null.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
In `DescribeScore`, deal with null first: `if (score == null) return "Not attempted";`. After that, comparisons like `score >= 50` behave normally.
---
In `Best`, handle the missing cases before comparing: `if (a == null) return b; if (b == null) return a;`.
---
Then both have values: `return a.Value > b.Value ? a : b;`.
```

```challenge
static string DescribeScore(int? score)
{
    // TODO
    throw new NotImplementedException();
}

static int? Best(int? a, int? b)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert DescribeScore(null) == "Not attempted" && DescribeScore(50) == "Pass: 50" && DescribeScore(49) == "Fail: 49"
assert DescribeScore(100) == "Pass: 100" && DescribeScore(0) == "Fail: 0"
assert Throws<ArgumentOutOfRangeException>(() => DescribeScore(101)) && Throws<ArgumentOutOfRangeException>(() => DescribeScore(-1))
assert Best(4, 9) == 9 && Best(9, 4) == 9 && Best(3, null) == 3 && Best(null, 3) == 3
assert Best(null, null) == null && Best(-2, null) == -2 && Best(-2, -7) == -2
```

```solution
static string DescribeScore(int? score)
{
    if (score == null) return "Not attempted";
    if (score < 0 || score > 100) throw new ArgumentOutOfRangeException(nameof(score));
    return score >= 50 ? $"Pass: {score}" : $"Fail: {score}";
}

static int? Best(int? a, int? b)
{
    if (a == null) return b;
    if (b == null) return a;
    return a.Value > b.Value ? a : b;
}
```

## Challenge: average_present

A gradebook has gaps: a student who missed a test has `null`, not 0. Counting a gap as 0 would unfairly drag the average down. Write:

- `static double? AverageOrNull(int?[] scores)`: the average of the scores that are present, ignoring nulls. If none are present (or the array is empty), return `null`: there *is* no average, and 0 would be a lie.
- `static int CountMissing(int?[] scores)`: how many are null.

Both throw `ArgumentNullException` when the array itself is null.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Loop and keep two totals: `if (s.HasValue) { total += s.Value; count++; }`.
---
`total / count` with two `int`s is integer division: 1 and 2 would average to 1. Make one side a `double`: `(double)total / count`.
---
Return null when `count == 0`. Because the two sides of `?:` must have one type, write `count == 0 ? (double?)null : (double)total / count`.
```

```challenge
static double? AverageOrNull(int?[] scores)
{
    // TODO
    throw new NotImplementedException();
}

static int CountMissing(int?[] scores)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert AverageOrNull(new int?[] { 80, null, 90 }) == 85 && AverageOrNull(new int?[] { 1, 2 }) == 1.5
assert AverageOrNull(new int?[] { null, null }) == null && AverageOrNull(new int?[0]) == null
assert AverageOrNull(new int?[] { 0, null }) == 0 && AverageOrNull(new int?[] { -4, null, 4, null }) == 0 && AverageOrNull(new int?[] { 1, null, 2, null, 4 }) == 7.0 / 3
assert CountMissing(new int?[] { 80, null, 90, null }) == 2 && CountMissing(new int?[0]) == 0 && CountMissing(new int?[] { null }) == 1
assert Throws<ArgumentNullException>(() => AverageOrNull(null)) && Throws<ArgumentNullException>(() => CountMissing(null))
```

```solution
static double? AverageOrNull(int?[] scores)
{
    if (scores == null) throw new ArgumentNullException(nameof(scores));
    int total = 0;
    int count = 0;
    foreach (int? s in scores)
    {
        if (s.HasValue)
        {
            total += s.Value;
            count++;
        }
    }
    return count == 0 ? (double?)null : (double)total / count;
}

static int CountMissing(int?[] scores)
{
    if (scores == null) throw new ArgumentNullException(nameof(scores));
    int missing = 0;
    foreach (int? s in scores)
    {
        if (s == null) missing++;
    }
    return missing;
}
```

## Challenge: customer_city

A customer may have no address, and an address may have no city. These classes are given:

```text
class Address  { public string City; }
class Customer { public string Name; public Address Address; }
```

Write `static class Lookup` with:

- `public static string CityOf(Customer customer)`: the customer's city, trimmed. If the customer, their address, or the city is missing, or the city is blank, return `"unknown"`.
- `public static int NameLength(Customer customer)`: the length of the name, or 0 if the customer or the name is missing.

Without `?.`, that's a ladder of `if (customer != null && customer.Address != null && ...)`. With it, the whole chain stops at the first null and gives null.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`string city = customer?.Address?.City;` is null if any link is missing, and never throws.
---
`string.IsNullOrWhiteSpace(city)` catches null, `""` and `"   "` in one test.
---
`NameLength` is one expression: `customer?.Name?.Length ?? 0`. `?.Length` gives an `int?`, and `?? 0` turns null into 0.
```

```challenge
class Address
{
    public string City;
}

class Customer
{
    public string Name;
    public Address Address;
}

static class Lookup
{
    public static string CityOf(Customer customer)
    {
        // TODO
        throw new NotImplementedException();
    }

    public static int NameLength(Customer customer)
    {
        // TODO
        throw new NotImplementedException();
    }
}
```

```test
assert Lookup.CityOf(new Customer { Name = "Ana", Address = new Address { City = "Oslo" } }) == "Oslo" && Lookup.CityOf(new Customer { Address = new Address { City = "  Lima " } }) == "Lima"
assert Lookup.CityOf(null) == "unknown" && Lookup.CityOf(new Customer()) == "unknown" && Lookup.CityOf(new Customer { Address = new Address() }) == "unknown"
assert Lookup.CityOf(new Customer { Address = new Address { City = "   " } }) == "unknown"
assert Lookup.NameLength(new Customer { Name = "Ana" }) == 3 && Lookup.NameLength(new Customer()) == 0 && Lookup.NameLength(null) == 0 && Lookup.NameLength(new Customer { Name = "" }) == 0
```

```solution
class Address
{
    public string City;
}

class Customer
{
    public string Name;
    public Address Address;
}

static class Lookup
{
    public static string CityOf(Customer customer)
    {
        string city = customer?.Address?.City;
        return string.IsNullOrWhiteSpace(city) ? "unknown" : city.Trim();
    }

    public static int NameLength(Customer customer)
    {
        return customer?.Name?.Length ?? 0;
    }
}
```
