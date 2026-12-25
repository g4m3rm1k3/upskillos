---
series: csharp-fundamentals
level: 18
title: Extension Methods
lang: csharp
---

# Extension Methods

Every LINQ operator this course has used — `Where`, `Select`, `GroupBy` — is called with `collection.Where(...)` syntax, as though `List<T>` itself had a `Where` method built in. It doesn't. `Where` is defined completely separately, in `System.Linq`, and made callable on `List<T>` (and every other collection) through a real, learnable C# feature: **extension methods**, a way to add a method to a type without ever touching that type's own source code.

## Writing Your Own Extension Method

```csharp
using System;

static class IntExtensions
{
    public static bool IsEven(this int n)
    {
        return n % 2 == 0;
    }
}

class Program
{
    static void Main()
    {
        int x = 4;
        Console.WriteLine(x.IsEven());
        Console.WriteLine(5.IsEven());
    }
}
```

```output
True
False
```

`static class IntExtensions` — extension methods must live inside a `static` class.

`public static bool IsEven(this int n)` — an ordinary `static` method, except for one detail: `this` before the first parameter. That single keyword is what turns `IsEven` into an extension method *of* `int`, rather than just a regular method that happens to take an `int`.

`x.IsEven()` — called with ordinary dot syntax, exactly as if `int` itself had an `IsEven` method. `5.IsEven()` — works even directly on a literal, not just a variable.

**CS lens:** `x.IsEven()` doesn't actually change what `int` is — the compiler rewrites it, behind the scenes, into `IntExtensions.IsEven(x)`, an ordinary static method call. `int` itself is completely unmodified; the method call just *looks* like it belongs to `int`.

## Extension Methods Work on Any Type, Including Generics

```csharp
using System;
using System.Collections.Generic;

static class ListExtensions
{
    public static int SumOfSquares(this List<int> list)
    {
        int sum = 0;
        foreach (int n in list) sum += n * n;
        return sum;
    }
}

class Program
{
    static void Main()
    {
        var nums = new List<int> { 1, 2, 3 };
        Console.WriteLine(nums.SumOfSquares());
    }
}
```

```output
14
```

`this List<int> list` — extends `List<int>` specifically. `nums.SumOfSquares()` reads exactly like a method `List<int>` was always supposed to have — `1² + 2² + 3² = 1 + 4 + 9 = 14`.

This is the exact mechanism `Where`/`Select`/`GroupBy` (the previous two lessons) use — each is a real `static` method, defined in `System.Linq`, with a `this IEnumerable<T> source` first parameter, making every one of them callable on any `List<T>`, array, or other collection with ordinary dot syntax.

```check
What makes `public static int WordCount(this string s)` an extension method?
- [x] `this` before the first parameter, in a static method of a non-nested static class :: Then `"a b".WordCount()` compiles to `StringExtensions.WordCount("a b")`.
- [ ] Being declared inside the `string` class :: You can't add code to `string`; that's the point.
- [ ] The word `extension` somewhere in the class name :: The name is just a convention.
```

```check
`string s = null; int n = s.WordCount();`, where `WordCount` is an extension method. What happens?
- [ ] `NullReferenceException`, as with any method call on null :: An extension method is a static method in disguise.
- [x] `WordCount(null)` runs, so the method decides what null means :: That's why a good extension method handles null itself.
- [ ] A compile error :: It compiles.
```

## A Real, Practical Extension Method

```csharp
using System;

static class StringExtensions
{
    public static bool IsPalindrome(this string s)
    {
        char[] chars = s.ToCharArray();
        Array.Reverse(chars);
        string reversed = new string(chars);
        return s == reversed;
    }
}

class Program
{
    static void Main()
    {
        Console.WriteLine("racecar".IsPalindrome());
        Console.WriteLine("hello".IsPalindrome());
    }
}
```

```output
True
False
```

`s.ToCharArray()` — converts the string into a real `char[]` (Level 2's own array type), since `Array.Reverse` (also Level 2) needs a mutable array to reverse in place — `string` itself is immutable (Level 4) and has no in-place reverse of its own.

`new string(chars)` — builds a brand-new `string` from the reversed character array.

`IsPalindrome`, called directly on a string literal — `"racecar".IsPalindrome()` — reads naturally: the subject of the check sits right where a person would say it out loud, not buried inside a parameter list like `IsPalindrome("racecar")` would.

**SE lens:** Extension methods exist specifically for types you can't or shouldn't modify directly — `string`, `int`, `List<T>`, or any type from a library you don't own the source of. Adding a genuinely new method to your *own* class is simpler as an ordinary instance method; reach for an extension method when the type being extended is closed to you, or when the method is a general-purpose utility that doesn't belong to any one class's core responsibility.

## Challenge: word_count_extension

Add two extension methods to `string`, inside `static class StringExtensions`:

- `public static int WordCount(this string s)`: words are separated by any run of whitespace (spaces, tabs, new lines). Leading and trailing spaces don't make extra words. An empty, blank or **null** string has 0 words.
- `public static string Truncate(this string s, int maxLength)`: `s` unchanged if it fits; otherwise its first `maxLength - 3` characters followed by `"..."`, so the result is exactly `maxLength` long. A `maxLength` below 3 throws `ArgumentOutOfRangeException`; a null string stays null.

Because an extension method is a static method, `((string)null).WordCount()` really calls it with `s == null`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`s.Split((char[])null, StringSplitOptions.RemoveEmptyEntries)` splits on every kind of whitespace and drops the empty pieces that runs of spaces would create.
---
Handle null and blank first: `if (string.IsNullOrWhiteSpace(s)) return 0;`.
---
`Truncate`: check `maxLength` first, then `if (s == null || s.Length <= maxLength) return s;`, then `s.Substring(0, maxLength - 3) + "..."`.
```

```challenge
static class StringExtensions
{
    public static int WordCount(this string s)
    {
        // TODO
        throw new NotImplementedException();
    }

    public static string Truncate(this string s, int maxLength)
    {
        // TODO
        throw new NotImplementedException();
    }
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert "hello world".WordCount() == 2 && "the quick brown fox".WordCount() == 4 && "single".WordCount() == 1
assert "".WordCount() == 0 && "   ".WordCount() == 0 && ((string)null).WordCount() == 0
assert "  two   spaces  ".WordCount() == 2 && "tab\tand\nnewline".WordCount() == 3
assert "Hello, world".Truncate(8) == "Hello..." && "short".Truncate(10) == "short" && "exact".Truncate(5) == "exact" && "abcdef".Truncate(5).Length == 5
assert Throws<ArgumentOutOfRangeException>(() => "abc".Truncate(2)) && ((string)null).Truncate(5) == null
```

```solution
static class StringExtensions
{
    public static int WordCount(this string s)
    {
        if (string.IsNullOrWhiteSpace(s)) return 0;
        return s.Split((char[])null, StringSplitOptions.RemoveEmptyEntries).Length;
    }

    public static string Truncate(this string s, int maxLength)
    {
        if (maxLength < 3) throw new ArgumentOutOfRangeException(nameof(maxLength));
        if (s == null || s.Length <= maxLength) return s;
        return s.Substring(0, maxLength - 3) + "...";
    }
}
```

## Challenge: batch_extension

Extension methods can be generic and extend an interface, so one method serves arrays, lists and any other sequence. In `static class EnumerableExtensions`, write:

- `public static List<List<T>> Batch<T>(this IEnumerable<T> source, int size)`: splits the items into lists of `size`, the last one possibly shorter: `{1,2,3,4,5}.Batch(2)` → `[[1,2],[3,4],[5]]`. A null source throws `ArgumentNullException`; a `size` below 1 throws `ArgumentOutOfRangeException`.
- `public static bool IsNullOrEmpty<T>(this IEnumerable<T> source)`: true for null or for a sequence with no items.

When a batch is full, start a **new** list for the next one. Calling `Clear()` on the same list would empty the batch you just stored, because the outer list holds a reference to it, not a copy.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep `var current = new List<T>();`, add each item, and when `current.Count == size`, add it to the result and set `current = new List<T>();`.
---
After the loop, a part-filled `current` is the last batch: `if (current.Count > 0) batches.Add(current);`.
---
`IsNullOrEmpty`: `return source == null || !source.Any();`. Works on null because it's an extension method.
```

```challenge
static class EnumerableExtensions
{
    public static List<List<T>> Batch<T>(this IEnumerable<T> source, int size)
    {
        // TODO
        throw new NotImplementedException();
    }

    public static bool IsNullOrEmpty<T>(this IEnumerable<T> source)
    {
        // TODO
        throw new NotImplementedException();
    }
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
string Show<T>(List<List<T>> b) => string.Join(" | ", b.Select(x => string.Join(",", x)));
assert Show(new[] { 1, 2, 3, 4, 5 }.Batch(2)) == "1,2 | 3,4 | 5" && Show(new[] { 1, 2, 3, 4 }.Batch(2)) == "1,2 | 3,4"
assert new int[0].Batch(3).Count == 0 && Show(new List<string> { "a", "b" }.Batch(5)) == "a,b" && Show(new[] { 7, 8, 9 }.Batch(1)) == "7 | 8 | 9"
assert Throws<ArgumentOutOfRangeException>(() => new[] { 1 }.Batch(0)) && Throws<ArgumentNullException>(() => ((int[])null).Batch(2))
assert ((List<int>)null).IsNullOrEmpty() && new List<int>().IsNullOrEmpty() && !new[] { 0 }.IsNullOrEmpty()
```

```solution
static class EnumerableExtensions
{
    public static List<List<T>> Batch<T>(this IEnumerable<T> source, int size)
    {
        if (source == null) throw new ArgumentNullException(nameof(source));
        if (size < 1) throw new ArgumentOutOfRangeException(nameof(size));
        var batches = new List<List<T>>();
        var current = new List<T>();
        foreach (T item in source)
        {
            current.Add(item);
            if (current.Count == size)
            {
                batches.Add(current);
                current = new List<T>();
            }
        }
        if (current.Count > 0) batches.Add(current);
        return batches;
    }

    public static bool IsNullOrEmpty<T>(this IEnumerable<T> source)
    {
        return source == null || !source.Any();
    }
}
```

## Challenge: ordinal_extension

In `static class IntExtensions`, write two extension methods on `int`:

- `public static bool IsBetween(this int n, int low, int high)`: true when `low <= n <= high` (both ends included). `low > high` throws `ArgumentException`.
- `public static string Ordinal(this int n)`: `1st`, `2nd`, `3rd`, `4th`, ..., `21st`, `22nd`, `101st`. The exceptions are numbers ending in 11, 12 or 13, which are always `th`: `11th`, `12th`, `113th`. `0.Ordinal()` is `"0th"`; a negative number throws `ArgumentOutOfRangeException`.

Look at the last **two** digits before the last one.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`int lastTwo = n % 100; if (lastTwo >= 11 && lastTwo <= 13) return n + "th";`.
---
Then switch on the last digit, `n % 10`: 1 → `"st"`, 2 → `"nd"`, 3 → `"rd"`, anything else → `"th"`.
---
Checking only the last digit gets 11, 12 and 13 wrong; checking only `n == 11` gets 111 wrong.
```

```challenge
static class IntExtensions
{
    public static bool IsBetween(this int n, int low, int high)
    {
        // TODO
        throw new NotImplementedException();
    }

    public static string Ordinal(this int n)
    {
        // TODO
        throw new NotImplementedException();
    }
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert 1.Ordinal() == "1st" && 2.Ordinal() == "2nd" && 3.Ordinal() == "3rd" && 4.Ordinal() == "4th" && 0.Ordinal() == "0th"
assert 11.Ordinal() == "11th" && 12.Ordinal() == "12th" && 13.Ordinal() == "13th" && 111.Ordinal() == "111th" && 113.Ordinal() == "113th"
assert 21.Ordinal() == "21st" && 22.Ordinal() == "22nd" && 101.Ordinal() == "101st" && 1003.Ordinal() == "1003rd"
assert 5.IsBetween(1, 10) && 1.IsBetween(1, 10) && 10.IsBetween(1, 10) && !11.IsBetween(1, 10) && 3.IsBetween(3, 3)
assert Throws<ArgumentException>(() => 5.IsBetween(10, 1)) && Throws<ArgumentOutOfRangeException>(() => (-1).Ordinal())
```

```solution
static class IntExtensions
{
    public static bool IsBetween(this int n, int low, int high)
    {
        if (low > high) throw new ArgumentException("low is greater than high");
        return n >= low && n <= high;
    }

    public static string Ordinal(this int n)
    {
        if (n < 0) throw new ArgumentOutOfRangeException(nameof(n));
        int lastTwo = n % 100;
        if (lastTwo >= 11 && lastTwo <= 13) return n + "th";
        switch (n % 10)
        {
            case 1: return n + "st";
            case 2: return n + "nd";
            case 3: return n + "rd";
            default: return n + "th";
        }
    }
}
```
