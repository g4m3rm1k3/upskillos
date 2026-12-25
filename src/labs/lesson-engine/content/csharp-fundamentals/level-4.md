---
series: csharp-fundamentals
level: 4
title: Strings Deep Dive
lang: csharp
---

# Strings Deep Dive

`string` has already appeared in every lesson so far — as a type, printed, interpolated, and compared. This lesson looks directly at what a `string` actually is: an object with real methods, a genuinely surprising rule about how it behaves when changed, and a purpose-built alternative for the one case where that rule becomes expensive.

## Common String Methods

```csharp
using System;

class Program
{
    static void Main()
    {
        string s = "Hello, World!";

        Console.WriteLine(s.Length);
        Console.WriteLine(s.ToUpper());
        Console.WriteLine(s.ToLower());
        Console.WriteLine(s.Substring(7));
        Console.WriteLine(s.Substring(7, 5));
        Console.WriteLine(s.Replace("World", "C#"));
        Console.WriteLine(s.Contains("World"));
        Console.WriteLine(s.IndexOf("World"));
    }
}
```

```output
13
HELLO, WORLD!
hello, world!
World!
World
Hello, C#!
True
7
```

`s.Length` — the character count (a property, no parentheses — same shape as `array.Length`).
`s.ToUpper()` / `s.ToLower()` — return a new string in the given case; `s` itself is never changed by calling either one.
`s.Substring(7)` — everything from index `7` to the end.
`s.Substring(7, 5)` — `5` characters starting at index `7`.
`s.Replace(old, new)` — returns a new string with every occurrence of `old` swapped for `new`.
`s.Contains(value)` — `true` if `value` appears anywhere inside `s`.
`s.IndexOf(value)` — the index of the first occurrence, or `-1` if `value` never appears.

## Strings Are Immutable

```csharp
using System;

class Program
{
    static void Main()
    {
        string a = "hello";
        string b = a;
        a += " world";

        Console.WriteLine(a);
        Console.WriteLine(b);
    }
}
```

```output
hello world
hello
```

`string b = a;` — `b` and `a` both reference the same underlying string object at this point.
`a += " world";` — this does **not** modify the string `a` was pointing at. It creates a brand-new string, `"hello world"`, and reassigns `a` to point at it. The original `"hello"` object is untouched — which is exactly why `b`, still pointing at that original object, still reads `"hello"`.

**CS lens:** Every `string` method that looks like it modifies a string — `ToUpper`, `Replace`, `Substring`, `+=` — actually allocates a brand-new string object and returns it. `string` in C# is **immutable**: once created, its contents can never change. `s.ToUpper();` on its own line, with the result never assigned to anything, is a real, silent bug — a genuinely new, upper-cased string was created and immediately discarded.

## StringBuilder — Efficient Repeated Concatenation

```csharp
using System;
using System.Text;

class Program
{
    static void Main()
    {
        var sb = new StringBuilder();
        for (int i = 0; i < 5; i++)
        {
            sb.Append(i);
            sb.Append(",");
        }
        Console.WriteLine(sb.ToString());
        Console.WriteLine(sb.Length);
    }
}
```

```output
0,1,2,3,4,
10
```

`new StringBuilder()` — a mutable buffer, specifically built to be changed repeatedly without allocating a new object every time.
`sb.Append(value)` — adds `value` onto the end, **in place** — no new object, unlike `string`'s own `+=`.
`sb.ToString()` — converts the accumulated contents into a real, final, immutable `string`, only once, at the point it's actually needed.

**SE lens:** Building a string inside a loop with plain `+=`, ten thousand times, allocates ten thousand separate throwaway string objects — one per iteration, each immediately discarded except the last. `StringBuilder` allocates a resizable internal buffer once (growing it only occasionally, not every append) and does all ten thousand appends into that same buffer — a real, measurable difference at any real loop size, which is exactly why `StringBuilder` exists as a separate type instead of C# just making `string` mutable.

## Splitting and Joining

```csharp
using System;

class Program
{
    static void Main()
    {
        string[] parts = "a,b,c,d".Split(',');
        Console.WriteLine(parts.Length);
        foreach (var p in parts) Console.Write(p + "-");
        Console.WriteLine();

        Console.WriteLine(string.Join("|", parts));
    }
}
```

```output
4
a-b-c-d-
a|b|c|d
```

`"a,b,c,d".Split(',')` — splits a string into an array of strings wherever the given character appears; the separator itself is discarded from the result.
`string.Join(separator, collection)` — the reverse operation: combines every element of an array (or any collection) into one string, with `separator` placed between each pair.

```check
`string s = "hello"; s.ToUpper();` What is `s` afterwards?
- [x] Still `"hello"`: strings are immutable, so `ToUpper` returns a new string, which was thrown away here :: Write `s = s.ToUpper();` to keep it.
- [ ] `"HELLO"` :: No string method changes the string it's called on.
- [ ] `null` :: Nothing assigns to `s`.
```

```check
In C#, what does `a == b` compare when both are `string`s?
- [ ] Whether they're the same object in memory :: That's Java's `==` on strings.
- [x] Their contents, character by character (an exact, case-sensitive comparison) :: Use `string.Equals(a, b, StringComparison.OrdinalIgnoreCase)` to ignore case.
- [ ] Their lengths only :: It compares every character.
```

## Comparing Strings

```csharp
using System;

class Program
{
    static void Main()
    {
        Console.WriteLine("hello" == "hello");
        Console.WriteLine("Hello".Equals("hello", StringComparison.OrdinalIgnoreCase));
        Console.WriteLine(string.IsNullOrEmpty(""));
        Console.WriteLine(string.IsNullOrEmpty("x"));
        Console.WriteLine(string.IsNullOrWhiteSpace("   "));
    }
}
```

```output
True
True
True
False
True
```

`"hello" == "hello"` — unlike most reference types, `string`'s `==` compares **contents**, not identity — two separately-created strings with the same characters are `==`, even though `string` is a reference type (Level 5 covers what that means for other reference types, where `==` compares identity by default).

`.Equals(other, StringComparison.OrdinalIgnoreCase)` — an explicit, case-insensitive comparison. `"Hello"` and `"hello"` differ in case but are considered equal here.

`string.IsNullOrEmpty(s)` — `true` if `s` is `null` or `""`. A real, common check — reading `s.Length` on a `null` string would throw, so this check exists specifically to test both failure shapes in one call.
`string.IsNullOrWhiteSpace(s)` — the same check, extended to also treat a string made entirely of spaces/tabs as effectively empty.

## Challenge: reverse_words

Write `static string ReverseWords(string sentence)`: the words in reverse order, joined by single spaces, without reversing the letters inside each word.

Real input is messy: leading, trailing and repeated spaces must not produce empty "words". `"  hello   world "` becomes `"world hello"`, and a string with no words becomes `""`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`sentence.Split(' ', StringSplitOptions.RemoveEmptyEntries)` drops the empty pieces that repeated spaces create.
---
`Array.Reverse(words);` reverses the array in place.
---
`string.Join(" ", words)` puts them back together.
```

```challenge
static string ReverseWords(string sentence)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
assert ReverseWords("hello world") == "world hello" && ReverseWords("single") == "single"
assert ReverseWords("the quick brown fox") == "fox brown quick the"
assert ReverseWords("  hello   world ") == "world hello"
assert ReverseWords("") == "" && ReverseWords("     ") == ""
assert ReverseWords("a b c") == "c b a" && ReverseWords("Keep, punctuation!") == "punctuation! Keep,"
```

```solution
static string ReverseWords(string sentence)
{
    string[] words = sentence.Split(' ', StringSplitOptions.RemoveEmptyEntries);
    Array.Reverse(words);
    return string.Join(" ", words);
}
```

## Challenge: run_length

Write `static string Compress(string text)` with run-length encoding: each run of the same character becomes the character followed by its count. `"aaaaabbb"` becomes `"a5b3"`, and twelve `x`s become `"x12"`.

- Return the compressed form only if it's **shorter** than the original; otherwise return the original. (`"aaabcc"` would become `"a3b1c2"`, the same length, so it stays `"aaabcc"`.)
- Upper and lower case are different characters. An empty string stays empty.

Build the result with `System.Text.StringBuilder`: adding to a string in a loop creates a new string every time.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Walk the string with an index; count how far the current character repeats, then append the character and the count.
---
`var sb = new System.Text.StringBuilder(); sb.Append(ch).Append(count);`.
---
At the end: `string packed = sb.ToString(); return packed.Length < text.Length ? packed : text;`.
```

```challenge
static string Compress(string text)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
assert Compress("aaaaabbb") == "a5b3" && Compress(new string('x', 12)) == "x12"
assert Compress("aaabcc") == "aaabcc" && Compress("abc") == "abc" && Compress("") == ""
assert Compress("aAAAAA") == "a1A5" && Compress("aAA") == "aAA"
assert Compress(new string('z', 106)) == "z106"
assert Compress("aabbbbbbccccc") == "a2b6c5" && Compress("  ") == "  "
```

```solution
static string Compress(string text)
{
    var sb = new System.Text.StringBuilder();
    int i = 0;
    while (i < text.Length)
    {
        char ch = text[i];
        int count = 0;
        while (i < text.Length && text[i] == ch)
        {
            count++;
            i++;
        }
        sb.Append(ch).Append(count);
    }
    string packed = sb.ToString();
    return packed.Length < text.Length ? packed : text;
}
```

## Challenge: is_anagram

Write `static bool IsAnagram(string a, string b)`: true when the two use exactly the same letters, the same number of times, ignoring letter case and spaces. `"Dormitory"` and `"Dirty room"` are anagrams; `"aab"` and `"abb"` are not, although they use the same set of letters.

Two empty (or all-space) strings are anagrams of each other.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Normalise both: remove spaces with `Replace(" ", "")` and lower-case with `ToLowerInvariant()`.
---
Sort the characters: `char[] chars = s.ToCharArray(); Array.Sort(chars); return new string(chars);`.
---
Then compare the two sorted strings with `==`.
```

```challenge
static bool IsAnagram(string a, string b)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
assert IsAnagram("Dormitory", "Dirty room") && IsAnagram("listen", "silent") && IsAnagram("Astronomer", "Moon starer")
assert !IsAnagram("aab", "abb") && !IsAnagram("abc", "abd") && !IsAnagram("abc", "abcc")
assert IsAnagram("", "") && IsAnagram("   ", "")
assert IsAnagram("ABC", "cab") && !IsAnagram("ab", "a b c")
```

```solution
static bool IsAnagram(string a, string b)
{
    return SortedLetters(a) == SortedLetters(b);
}

static string SortedLetters(string text)
{
    char[] chars = text.Replace(" ", "").ToLowerInvariant().ToCharArray();
    Array.Sort(chars);
    return new string(chars);
}
```
