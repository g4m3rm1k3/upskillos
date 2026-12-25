---
series: csharp-fundamentals
level: 16
title: LINQ & Collections
lang: csharp
---

# LINQ & Collections

`System.Collections.Generic` provides strongly-typed collection classes — `List<T>`, `Dictionary<TKey, TValue>`, `HashSet<T>` — that replace the need for raw arrays in most situations. **LINQ** (Language Integrated Query) adds query operators directly to the language, letting you filter, transform, group, and sort any collection with concise, readable syntax — built entirely on the lambda expressions and delegate types from the previous two lessons.

## List&lt;T&gt; — The Workhorse Collection

```csharp
using System;
using System.Collections.Generic;

class Program
{
    static void Main()
    {
        var scores = new List<int> { 88, 92, 75, 95, 83, 91 };

        scores.Add(77);
        scores.Remove(75);

        Console.WriteLine($"Count: {scores.Count}");
        Console.WriteLine($"First: {scores[0]}");

        foreach (int score in scores)
        {
            Console.Write(score + " ");
        }
        Console.WriteLine();
    }
}
```

```output
Count: 6
First: 88
88 92 95 83 91 77 
```

`new List<int> { 88, 92, ... }` — creates a `List<int>` with an **initialiser list**. Unlike an array (Level 2), a `List<T>` has no fixed size — it grows automatically.

`scores.Add(value)` — appends to the end. Amortized O(1).
`scores.Remove(value)` — removes the first occurrence of `value`. O(n) — scans from the front.
`scores.Count` — the number of elements (property, not a method).
`scores[0]` — O(1) random access, same as an array.

`foreach (int score in scores)` — iterates over all elements. C#'s `foreach` works with any type that implements `IEnumerable<T>`.

## Dictionary&lt;TKey, TValue&gt;

```csharp
using System;
using System.Collections.Generic;

class Program
{
    static void Main()
    {
        var wordCount = new Dictionary<string, int>();
        string[] words = { "the", "quick", "brown", "fox", "the", "quick", "the" };

        foreach (string word in words)
        {
            if (wordCount.ContainsKey(word))
                wordCount[word]++;
            else
                wordCount[word] = 1;
        }

        foreach (var pair in wordCount)
        {
            Console.WriteLine($"{pair.Key}: {pair.Value}");
        }
    }
}
```

```output
the: 3
quick: 2
brown: 1
fox: 1
```

`wordCount[word]++` — indexer access on `Dictionary`. Reads or writes the value for `word`. If the key does not exist, reading throws a `KeyNotFoundException`.

`wordCount.ContainsKey(word)` — O(1) lookup (hash map under the hood). Returns `true` if the key exists.

`var pair in wordCount` — iterating a dictionary yields `KeyValuePair<TKey, TValue>` objects with `.Key` and `.Value`.

**CS lens:** `Dictionary<TKey, TValue>` is C#'s hash map. Under the hood it uses open addressing with chaining. Average O(1) insert/lookup; worst-case O(n) on pathological hash collisions.

```check
`var d = new Dictionary<string, int>(); d["pen"]++;` What happens?
- [x] `KeyNotFoundException`: reading `d["pen"]` for a missing key throws, and `++` reads before it writes :: Use `TryGetValue`, or check `ContainsKey` first.
- [ ] `d["pen"]` becomes 1 :: That's how a Python `defaultdict` behaves, not a C# dictionary.
- [ ] A compile error :: It compiles; it fails when run.
```

```check
Why pick a `Dictionary` over a `List` of pairs for looking things up by name?
- [ ] A dictionary keeps items in the order you add them :: Order is not what a dictionary promises.
- [x] Looking up a key takes about the same time however many entries there are; searching a list gets slower as it grows :: Hashing jumps straight to the right place.
- [ ] A list can't hold pairs :: It can, as tuples.
```

## LINQ — Querying Collections

LINQ provides extension methods on any `IEnumerable<T>`. Import `System.Linq`:

```csharp
using System;
using System.Collections.Generic;
using System.Linq;

class Program
{
    static void Main()
    {
        var scores = new List<int> { 88, 92, 75, 95, 83, 62, 91 };

        var passing = scores.Where(s => s >= 70).ToList();
        var sorted  = scores.OrderByDescending(s => s).ToList();
        double avg  = scores.Average();
        int max     = scores.Max();

        Console.WriteLine($"Passing: {string.Join(", ", passing)}");
        Console.WriteLine($"Sorted:  {string.Join(", ", sorted)}");
        Console.WriteLine($"Average: {avg:F1}");
        Console.WriteLine($"Max:     {max}");

        var doubled = scores.Select(s => s * 2).ToList();
        Console.WriteLine($"Doubled: {string.Join(", ", doubled)}");
    }
}
```

```output
Passing: 88, 92, 75, 95, 83, 91
Sorted:  95, 92, 91, 88, 83, 75, 62
Average: 83.7
Max:     95
Doubled: 176, 184, 150, 190, 166, 124, 182
```

`Where(predicate)` — filters: keeps only elements where the lambda returns `true`. Returns `IEnumerable<T>`. `s => s >= 70` is exactly the lambda syntax from two lessons ago, now passed straight to a real, built-in method instead of stored in a `Func<T, bool>` variable first.
`OrderByDescending(keySelector)` — sorts descending by the key the lambda returns.
`Average()`, `Max()`, `Min()`, `Sum()` — aggregate methods. Return a single value.
`Select(transform)` — maps: applies the lambda to every element. Returns `IEnumerable<T>` of the results.
`ToList()` — materialises the lazy query into a `List<T>`. LINQ queries are **lazy** — they execute only when iterated or converted.
`string.Join(separator, collection)` — joins collection elements into a single string with the separator between them.

**SE lens:** LINQ uses the same deferred-execution model as Python generators. `scores.Where(s => s >= 70)` returns an iterator that hasn't executed yet. Chaining `Where(...).Select(...)` builds a pipeline; calling `ToList()` pulls all elements through at once. This is why you can chain many LINQ operators without creating intermediate lists.

## Challenge: top_students

Given students as named tuples `(string Name, int Score)`, write `static List<string> TopStudents(List<(string Name, int Score)> students, int threshold)` that returns the **names** of everyone scoring at or above `threshold`:

- highest score first;
- equal scores in alphabetical order (`StringComparer.Ordinal`, so the result is the same on every computer);
- the input list is not changed.

Use LINQ: `Where`, `OrderByDescending`, `ThenBy`, `Select`, `ToList`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each LINQ step returns a new sequence; nothing is sorted in place, so the input is safe.
---
`OrderByDescending(s => s.Score)` sorts by score; `.ThenBy(s => s.Name, StringComparer.Ordinal)` breaks ties without undoing the first sort.
---
A second `OrderBy` instead of `ThenBy` would sort again by name alone and throw away the score order.
```

```challenge
static List<string> TopStudents(List<(string Name, int Score)> students, int threshold)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
List<(string Name, int Score)> Class() => new List<(string Name, int Score)> { ("Alice", 92), ("Bob", 65), ("Carol", 88), ("Dave", 72), ("Eve", 95), ("Frank", 58), ("Ann", 88) };
bool Untouched() { var c = Class(); TopStudents(c, 70); return c[0].Name == "Alice" && c[6].Name == "Ann"; }
assert string.Join(",", TopStudents(Class(), 70)) == "Eve,Alice,Ann,Carol,Dave"
assert string.Join(",", TopStudents(Class(), 88)) == "Eve,Alice,Ann,Carol" && TopStudents(Class(), 100).Count == 0
assert TopStudents(Class(), 0).Count == 7 && TopStudents(new List<(string Name, int Score)>(), 50).Count == 0
assert Untouched() && Throws<ArgumentNullException>(() => TopStudents(null, 50))
```

```solution
static List<string> TopStudents(List<(string Name, int Score)> students, int threshold)
{
    if (students == null) throw new ArgumentNullException(nameof(students));
    return students
        .Where(s => s.Score >= threshold)
        .OrderByDescending(s => s.Score)
        .ThenBy(s => s.Name, StringComparer.Ordinal)
        .Select(s => s.Name)
        .ToList();
}
```

## Challenge: word_frequency

Write two methods for counting words:

- `static Dictionary<string, int> WordFrequency(string text)`: how many times each word appears. Ignore case (store words in lower case) and treat spaces, commas, full stops, `!` and `?` as separators: `"Go, go. GO!"` gives `{ "go": 3 }`.
- `static string MostCommon(string text)`: the most frequent word; on a tie, the one that comes first alphabetically; `null` if there are no words.

`counts[word]++` throws the first time a word appears. Read the current count safely before you add one.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Split on several characters at once and drop the empty pieces: `text.ToLowerInvariant().Split(new[] { ' ', ',', '.', '!', '?' }, StringSplitOptions.RemoveEmptyEntries)`.
---
`counts.TryGetValue(word, out int count); counts[word] = count + 1;`. `TryGetValue` leaves `count` at 0 when the word is new, and assigning through the indexer adds the key.
---
For `MostCommon`, loop over the dictionary, keeping the best so far. Replace it when the count is higher, or equal with a smaller word: `string.CompareOrdinal(pair.Key, best) < 0`.
```

```challenge
static Dictionary<string, int> WordFrequency(string text)
{
    // TODO
    throw new NotImplementedException();
}

static string MostCommon(string text)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
assert WordFrequency("the cat and the hat")["the"] == 2 && WordFrequency("the cat and the hat")["cat"] == 1 && WordFrequency("the cat and the hat").Count == 4
assert WordFrequency("Go, go. GO!")["go"] == 3 && WordFrequency("Go, go. GO!").Count == 1 && !WordFrequency("a b").ContainsKey("A")
assert WordFrequency("").Count == 0 && WordFrequency("  ,, ").Count == 0
assert MostCommon("b a b a c") == "a" && MostCommon("Dog cat dog") == "dog" && MostCommon("") == null && MostCommon("one") == "one"
```

```solution
static Dictionary<string, int> WordFrequency(string text)
{
    var counts = new Dictionary<string, int>();
    string[] words = text.ToLowerInvariant().Split(new[] { ' ', ',', '.', '!', '?' }, StringSplitOptions.RemoveEmptyEntries);
    foreach (string word in words)
    {
        counts.TryGetValue(word, out int count);
        counts[word] = count + 1;
    }
    return counts;
}

static string MostCommon(string text)
{
    string best = null;
    int bestCount = 0;
    foreach (var pair in WordFrequency(text))
    {
        if (pair.Value > bestCount || (pair.Value == bestCount && string.CompareOrdinal(pair.Key, best) < 0))
        {
            best = pair.Key;
            bestCount = pair.Value;
        }
    }
    return best;
}
```

## Challenge: inventory

A shop's stock is a `Dictionary<string, int>` from item name to quantity. Write three methods:

- `static void AddStock(Dictionary<string, int> stock, string item, int quantity)`: adds to the item's quantity, creating the entry if it's new.
- `static bool TakeStock(Dictionary<string, int> stock, string item, int quantity)`: if there is enough, subtracts and returns `true`; an item that reaches 0 is **removed** from the dictionary. If the item is missing or there isn't enough, returns `false` and changes nothing.
- `static List<string> LowStock(Dictionary<string, int> stock, int limit)`: the names of items with fewer than `limit`, in alphabetical (ordinal) order.

A zero or negative `quantity` throws `ArgumentOutOfRangeException` in both `AddStock` and `TakeStock`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`stock[item] = stock.TryGetValue(item, out int current) ? current + quantity : quantity;` handles new and existing items in one line.
---
In `TakeStock`, decide first: `if (!stock.TryGetValue(item, out int current) || current < quantity) return false;`. Then either `stock.Remove(item)` (exactly used up) or store `current - quantity`.
---
`LowStock` is LINQ over the key-value pairs: `stock.Where(p => p.Value < limit).Select(p => p.Key).OrderBy(k => k, StringComparer.Ordinal).ToList()`.
```

```challenge
static void AddStock(Dictionary<string, int> stock, string item, int quantity)
{
    // TODO
    throw new NotImplementedException();
}

static bool TakeStock(Dictionary<string, int> stock, string item, int quantity)
{
    // TODO
    throw new NotImplementedException();
}

static List<string> LowStock(Dictionary<string, int> stock, int limit)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
Dictionary<string, int> Shop() { var s = new Dictionary<string, int>(); AddStock(s, "pen", 5); AddStock(s, "ink", 2); AddStock(s, "pen", 3); return s; }
bool Take() { var s = Shop(); return TakeStock(s, "pen", 3) && s["pen"] == 5 && !TakeStock(s, "ink", 3) && s["ink"] == 2 && !TakeStock(s, "glue", 1); }
bool Empties() { var s = Shop(); return TakeStock(s, "ink", 2) && !s.ContainsKey("ink") && s.Count == 1; }
assert Shop()["pen"] == 8 && Shop()["ink"] == 2 && Shop().Count == 2
assert Take() && Empties()
assert string.Join(",", LowStock(Shop(), 5)) == "ink" && string.Join(",", LowStock(Shop(), 100)) == "ink,pen" && LowStock(Shop(), 1).Count == 0 && string.Join(",", LowStock(Shop(), 8)) == "ink" && LowStock(Shop(), 2).Count == 0
assert Throws<ArgumentOutOfRangeException>(() => AddStock(new Dictionary<string, int>(), "x", 0)) && Throws<ArgumentOutOfRangeException>(() => TakeStock(Shop(), "pen", -1))
```

```solution
static void AddStock(Dictionary<string, int> stock, string item, int quantity)
{
    if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity));
    stock[item] = stock.TryGetValue(item, out int current) ? current + quantity : quantity;
}

static bool TakeStock(Dictionary<string, int> stock, string item, int quantity)
{
    if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity));
    if (!stock.TryGetValue(item, out int current) || current < quantity) return false;
    if (current == quantity) stock.Remove(item);
    else stock[item] = current - quantity;
    return true;
}

static List<string> LowStock(Dictionary<string, int> stock, int limit)
{
    return stock.Where(p => p.Value < limit).Select(p => p.Key).OrderBy(k => k, StringComparer.Ordinal).ToList();
}
```
