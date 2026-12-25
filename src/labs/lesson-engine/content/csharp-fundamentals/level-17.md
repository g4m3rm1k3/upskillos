---
series: csharp-fundamentals
level: 17
title: LINQ Deep Dive
lang: csharp
---

# LINQ Deep Dive

`Where`, `Select`, `OrderBy` — the previous lesson's four operators — cover filtering, transforming, and sorting. Real data questions often need more: grouping items by a shared property, combining two related collections, or asking a single yes/no question about an entire sequence without ever materializing a result list. This lesson covers the LINQ operators that answer those.

## GroupBy — Partitioning by a Shared Key

```csharp
using System;
using System.Linq;
using System.Collections.Generic;

class Program
{
    static void Main()
    {
        var items = new List<(string Category, string Name)>
        {
            ("Tools", "Hammer"), ("Tools", "Wrench"), ("Electronics", "Cable")
        };

        var groups = items.GroupBy(i => i.Category);
        foreach (var g in groups)
        {
            Console.WriteLine(g.Key + ": " + g.Count());
        }
    }
}
```

```output
Tools: 2
Electronics: 1
```

`items.GroupBy(i => i.Category)` — partitions `items` into groups sharing the same `Category`, without ever writing the manual `Dictionary<string, List<...>>` bookkeeping this project's own LINQ lesson built by hand.

`g.Key` — each group's shared value — `"Tools"`, then `"Electronics"`. `g.Count()` — how many items landed in that particular group. `g` itself is a real, iterable sequence of just that group's items — `foreach (var item in g)` would work too, visiting only that group's members.

## Join — Combining Two Related Collections

```csharp
using System;
using System.Linq;
using System.Collections.Generic;

class Program
{
    static void Main()
    {
        var customers = new List<(int Id, string Name)> { (1, "Alice"), (2, "Bob") };
        var orders = new List<(int CustomerId, string Item)> { (1, "Book"), (1, "Pen"), (2, "Laptop") };

        var joined = customers.Join(
            orders,
            c => c.Id,
            o => o.CustomerId,
            (c, o) => c.Name + " ordered " + o.Item
        );

        foreach (var line in joined) Console.WriteLine(line);
    }
}
```

```output
Alice ordered Book
Alice ordered Pen
Bob ordered Laptop
```

`customers.Join(orders, c => c.Id, o => o.CustomerId, (c, o) => ...)` — four arguments: the second sequence to join against (`orders`), a lambda picking the matching key from each `customer`, a lambda picking the matching key from each `order`, and a lambda describing what to produce for every matched pair. Every `order` whose `CustomerId` equals some `customer.Id` produces one real result — Alice matches two orders, so she appears twice.

**CS lens:** This is the exact same relational idea as SQL's `INNER JOIN` — matching rows from two separate collections by a shared key — expressed as a real, in-memory C# operation instead of a database query.

```check
`words.GroupBy(w => w.Length)` produces what?
- [x] A sequence of groups; each has a `Key` (one length) and contains the words of that length :: Each group is itself a sequence, so `g.Count()` and `g.First()` work on it.
- [ ] A dictionary from length to word :: Use `ToDictionary` on the groups if you want one.
- [ ] The words sorted by length :: Grouping doesn't sort.
```

```check
Customers are joined to orders with `Join`. What happens to a customer who has no orders?
- [ ] They appear once with a null order :: That's a left join, which `Join` isn't.
- [x] They disappear from the result: `Join` keeps only pairs that match :: `GroupJoin` keeps every customer, each with a (possibly empty) group of orders.
- [ ] `Join` throws :: Unmatched items are simply left out.
```

## Any, All, First — Asking Questions Without Materializing a List

```csharp
using System;
using System.Linq;
using System.Collections.Generic;

class Program
{
    static void Main()
    {
        var nums = new List<int> { 1, 2, 3, 4, 5 };

        Console.WriteLine(nums.Any(n => n > 3));
        Console.WriteLine(nums.All(n => n > 0));
        Console.WriteLine(nums.First(n => n > 2));
        Console.WriteLine(nums.FirstOrDefault(n => n > 100));
        Console.WriteLine(nums.Count(n => n % 2 == 0));
    }
}
```

```output
True
True
3
0
2
```

`nums.Any(n => n > 3)` — `true` if *at least one* element satisfies the condition. Stops checking the moment it finds the first match — doesn't scan the rest.
`nums.All(n => n > 0)` — `true` only if *every* element satisfies the condition. Stops the moment it finds the first element that fails.
`nums.First(n => n > 2)` — returns the first matching element itself, `3`, not a `bool`. Throws a real exception if nothing matches at all.
`nums.FirstOrDefault(n => n > 100)` — the safer version: returns `default(int)` (`0`) instead of throwing, when nothing matches.
`nums.Count(n => n % 2 == 0)` — counts how many elements match, without building a filtered list first.

**SE lens:** `Any`/`All`/`First` all use the same short-circuiting instinct as `&&`/`||` (Level 1) — checking `nums.Any(n => n > 3)` never has to look past `4`, the first element that actually satisfies the condition, no matter how many more elements come after it in a much longer real list.

## Take and Skip — Paging Through a Sequence

```csharp
using System;
using System.Linq;
using System.Collections.Generic;

class Program
{
    static void Main()
    {
        var nums = new List<int> { 5, 3, 8, 1, 9, 2 };

        var top3 = nums.OrderByDescending(n => n).Take(3).ToList();
        Console.WriteLine(string.Join(",", top3));

        var skip2 = nums.OrderBy(n => n).Skip(2).ToList();
        Console.WriteLine(string.Join(",", skip2));
    }
}
```

```output
9,8,5
3,5,8,9
```

`.Take(3)` — keeps only the first `3` elements of whatever sequence comes before it — here, the top `3` after sorting descending.
`.Skip(2)` — discards the first `2` elements, keeping everything after — here, everything except the two smallest, after sorting ascending.

## Challenge: group_and_count

Write two methods over a list of words:

- `static Dictionary<int, int> GroupAndCount(List<string> words)`: maps each word length to how many words have that length. Use `GroupBy` on `word.Length`, then `ToDictionary`.
- `static List<string> LongestWords(List<string> words)`: **every** word of the greatest length, each once, in the order they first appear. An empty list gives an empty list.

`words.Max(w => w.Length)` throws on an empty list, so check for that first.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`words.GroupBy(w => w.Length).ToDictionary(g => g.Key, g => g.Count())`.
---
For `LongestWords`, find the longest length first, then keep the words of that length: `words.Where(w => w.Length == longest)`.
---
`.Distinct()` drops repeats and keeps the first occurrence's position.
```

```challenge
static Dictionary<int, int> GroupAndCount(List<string> words)
{
    // TODO
    throw new NotImplementedException();
}

static List<string> LongestWords(List<string> words)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
List<string> Words() => new List<string> { "cat", "dog", "bird", "ox", "of" };
assert GroupAndCount(Words())[3] == 2 && GroupAndCount(Words())[2] == 2 && GroupAndCount(Words())[4] == 1
assert GroupAndCount(Words()).Count == 3 && GroupAndCount(new List<string>()).Count == 0 && GroupAndCount(new List<string> { "a", "a" })[1] == 2
assert string.Join(",", LongestWords(new List<string> { "pear", "fig", "plum", "kiwi", "pear" })) == "pear,plum,kiwi"
assert LongestWords(new List<string>()).Count == 0 && string.Join(",", LongestWords(new List<string> { "a", "abc", "ab" })) == "abc"
```

```solution
static Dictionary<int, int> GroupAndCount(List<string> words)
{
    return words.GroupBy(w => w.Length).ToDictionary(g => g.Key, g => g.Count());
}

static List<string> LongestWords(List<string> words)
{
    if (words.Count == 0) return new List<string>();
    int longest = words.Max(w => w.Length);
    return words.Where(w => w.Length == longest).Distinct().ToList();
}
```

## Challenge: customer_totals

Customers are `(int Id, string Name)` and orders are `(int CustomerId, decimal Total)`. Write `static List<string> CustomerTotals(List<(int Id, string Name)> customers, List<(int CustomerId, decimal Total)> orders)`, returning one line per customer, `"<name>: <total spent>"` with two decimals:

- **every** customer appears, including those with no orders (`"Di: 0.00"`);
- orders for unknown customers are ignored;
- biggest spender first; equal totals in alphabetical (ordinal) order.

Format the money with `ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)`.

`Join` would lose the customers without orders. `GroupJoin` gives each customer the group of their orders, which may be empty, and the sum of an empty group is 0.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`customers.GroupJoin(orders, c => c.Id, o => o.CustomerId, (c, theirs) => (c.Name, Total: theirs.Sum(o => o.Total)))`.
---
Then sort: `.OrderByDescending(x => x.Total).ThenBy(x => x.Name, StringComparer.Ordinal)`.
---
Finish with `.Select(x => $"{x.Name}: {x.Total.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)}").ToList()`.
```

```challenge
static List<string> CustomerTotals(List<(int Id, string Name)> customers, List<(int CustomerId, decimal Total)> orders)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
List<(int Id, string Name)> People() => new List<(int Id, string Name)> { (1, "Ana"), (2, "Bo"), (3, "Cy"), (4, "Di") };
List<(int CustomerId, decimal Total)> Orders() => new List<(int CustomerId, decimal Total)> { (2, 30m), (1, 12.5m), (2, 5m), (3, 12.5m), (9, 100m) };
assert string.Join(" | ", CustomerTotals(People(), Orders())) == "Bo: 35.00 | Ana: 12.50 | Cy: 12.50 | Di: 0.00"
assert CustomerTotals(People(), new List<(int CustomerId, decimal Total)>()).Count == 4 && CustomerTotals(People(), new List<(int CustomerId, decimal Total)>())[0] == "Ana: 0.00"
assert CustomerTotals(new List<(int Id, string Name)>(), Orders()).Count == 0
assert CustomerTotals(new List<(int Id, string Name)> { (9, "Zed") }, Orders())[0] == "Zed: 100.00"
```

```solution
static List<string> CustomerTotals(List<(int Id, string Name)> customers, List<(int CustomerId, decimal Total)> orders)
{
    return customers
        .GroupJoin(orders, c => c.Id, o => o.CustomerId, (c, theirs) => (c.Name, Total: theirs.Sum(o => o.Total)))
        .OrderByDescending(x => x.Total)
        .ThenBy(x => x.Name, StringComparer.Ordinal)
        .Select(x => $"{x.Name}: {x.Total.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)}")
        .ToList();
}
```

## Challenge: paging

Search results come a page at a time. Write:

- `static List<T> Page<T>(IEnumerable<T> items, int pageNumber, int pageSize)`: the items on that page. Pages are numbered **from 1**; a page past the end is empty. A `pageNumber` or `pageSize` below 1 throws `ArgumentOutOfRangeException`.
- `static int PageCount(int itemCount, int pageSize)`: how many pages are needed: 10 items, 3 per page, is 4 pages. A negative count or a `pageSize` below 1 throws `ArgumentOutOfRangeException`.

Page 1 starts at item 0, so page *n* skips `(n - 1) * pageSize` items. Skipping `n * pageSize` loses the whole first page.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`items.Skip((pageNumber - 1) * pageSize).Take(pageSize).ToList()`. `Take` stops early when it runs out, so the last page can be short.
---
Rounding up with integers: `(itemCount + pageSize - 1) / pageSize`. No `Math.Ceiling` or `double` needed.
---
Check the arguments before building the query, so the exception comes from `Page` itself.
```

```challenge
static List<T> Page<T>(IEnumerable<T> items, int pageNumber, int pageSize)
{
    // TODO
    throw new NotImplementedException();
}

static int PageCount(int itemCount, int pageSize)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert string.Join(",", Page(Enumerable.Range(1, 10), 1, 3)) == "1,2,3" && string.Join(",", Page(Enumerable.Range(1, 10), 2, 3)) == "4,5,6" && string.Join(",", Page(Enumerable.Range(1, 10), 4, 3)) == "10"
assert Page(Enumerable.Range(1, 10), 5, 3).Count == 0 && string.Join(",", Page(new[] { "a", "b", "c" }, 1, 10)) == "a,b,c"
assert PageCount(10, 3) == 4 && PageCount(9, 3) == 3 && PageCount(0, 5) == 0 && PageCount(1, 5) == 1
assert Throws<ArgumentOutOfRangeException>(() => Page(new[] { 1 }, 0, 3)) && Throws<ArgumentOutOfRangeException>(() => Page(new[] { 1 }, 1, 0)) && Throws<ArgumentOutOfRangeException>(() => PageCount(5, 0)) && Throws<ArgumentOutOfRangeException>(() => PageCount(-1, 5))
```

```solution
static List<T> Page<T>(IEnumerable<T> items, int pageNumber, int pageSize)
{
    if (pageNumber < 1) throw new ArgumentOutOfRangeException(nameof(pageNumber));
    if (pageSize < 1) throw new ArgumentOutOfRangeException(nameof(pageSize));
    return items.Skip((pageNumber - 1) * pageSize).Take(pageSize).ToList();
}

static int PageCount(int itemCount, int pageSize)
{
    if (itemCount < 0) throw new ArgumentOutOfRangeException(nameof(itemCount));
    if (pageSize < 1) throw new ArgumentOutOfRangeException(nameof(pageSize));
    return (itemCount + pageSize - 1) / pageSize;
}
```
