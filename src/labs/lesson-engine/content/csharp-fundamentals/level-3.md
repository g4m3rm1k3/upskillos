---
series: csharp-fundamentals
level: 3
title: Loops
lang: csharp
---

# Loops

`foreach` already visited every element of an array, one at a time, without saying how many times to repeat or when to stop — C# decided that automatically from the array's own length. A **loop** in the more general sense repeats a block of code based on a condition you control directly: while something is true, a fixed number of times, or until a specific point is reached. C# has four loop forms, each suited to a different shape of repetition.

## while — Repeat While a Condition Holds

```csharp
using System;

class Program
{
    static void Main()
    {
        int i = 0;
        while (i < 5)
        {
            Console.Write(i + " ");
            i++;
        }
        Console.WriteLine();
    }
}
```

```output
0 1 2 3 4 
```

`while (i < 5) { ... }` — checks `i < 5` **before** every iteration, including the first. The body runs, over and over, for as long as the condition stays `true`.

`i++` — increments `i` by `1`. Without this line, `i < 5` would never become `false`, and the loop would run forever — an **infinite loop**, a real and common mistake, not a hypothetical one.

**CS lens:** A `while` loop is the most general loop form — every other loop in this lesson could be rewritten as a `while` loop, but each of the other three exists because it makes one specific, common shape of repetition harder to get wrong.

## do-while — Guaranteed at Least Once

```csharp
using System;

class Program
{
    static void Main()
    {
        int i = 0;
        do
        {
            Console.Write(i + " ");
            i++;
        } while (i < 3);
        Console.WriteLine();

        int j = 10;
        do
        {
            Console.Write(j + " ");
            j++;
        } while (j < 3);
        Console.WriteLine();
    }
}
```

```output
0 1 2 
10 
```

`do { ... } while (condition);` — checks the condition **after** the body runs, not before. The body always executes at least once, even when the condition is already `false` the very first time it's checked — proven by the second loop: `j` starts at `10`, already failing `j < 3`, and the body still runs exactly once before the loop exits.

**SE lens:** `do-while` is the right choice specifically when "run this at least once, then decide whether to repeat" is the real shape of the problem — reading user input and validating it is the classic example: you must ask at least once before there is anything to validate.

## for — A Fixed, Counted Repetition

```csharp
using System;

class Program
{
    static void Main()
    {
        for (int i = 0; i < 5; i++)
        {
            Console.Write(i + " ");
        }
        Console.WriteLine();
    }
}
```

```output
0 1 2 3 4 
```

`for (int i = 0; i < 5; i++) { ... }` — three parts, separated by `;`, all in one place instead of scattered around a `while` loop:
- `int i = 0` — runs once, before the loop starts.
- `i < 5` — checked before every iteration, exactly like a `while` condition.
- `i++` — runs after every iteration's body finishes, before the condition is checked again.

`i` is scoped to the `for` loop itself — it does not exist before the `for` line and cannot be read after the closing `}`.

**SE lens:** A `for` loop puts a loop's entire lifecycle — start, stop condition, and step — in one line, at the top, where a reader sees all three at once. The equivalent `while` version (`int i = 0; while (i < 5) { ...; i++; }`) says the same thing with the initialization and increment separated by the whole loop body, an easy place to lose track of one of them.

## break and continue

```csharp
using System;

class Program
{
    static void Main()
    {
        for (int i = 0; i < 10; i++)
        {
            if (i == 5) break;
            if (i % 2 == 0) continue;
            Console.Write(i + " ");
        }
        Console.WriteLine();
    }
}
```

```output
1 3 
```

`break;` — exits the loop immediately, skipping every remaining iteration. Once `i == 5`, the loop stops entirely — `5`, `6`, `7`, `8`, `9` are never even checked.

`continue;` — skips the rest of *this* iteration's body and jumps straight to the next one, without exiting the loop. `i % 2 == 0` is `true` for `0`, `2`, `4` — each of those is skipped by `continue` before reaching the `Console.Write` line, so only the odd numbers below `5` (`1` and `3`) actually print.

**SE lens:** `break` and `continue` both interrupt a loop's normal, one-line-at-a-time flow — used sparingly, they make an early-exit condition instantly visible; overused, especially several `break`/`continue` statements scattered through one long loop body, they can make the actual order of execution hard to trace without running it.

```check
How many times does `for (int i = 10; i > 0; i -= 3)` run its body?
- [x] 4 times: `i` is 10, 7, 4, 1, then -2 fails the test :: Trace the values when the step isn't 1.
- [ ] 3 times :: 1 is still greater than 0.
- [ ] 10 times :: The step is 3, not 1.
```

```check
Which loop always runs its body at least once?
- [ ] `while` :: It tests first, so it can run zero times.
- [x] `do`-`while`: the condition is tested after each pass :: Useful for "ask until the answer is valid".
- [ ] `for` :: It tests before the first pass too.
```

## Nested Loops

```csharp
using System;

class Program
{
    static void Main()
    {
        for (int i = 0; i < 3; i++)
        {
            for (int j = 0; j < 3; j++)
            {
                Console.Write(i * 3 + j + " ");
            }
        }
        Console.WriteLine();
    }
}
```

```output
0 1 2 3 4 5 6 7 8 
```

A loop's body can contain another loop. The inner `for (int j = ...)` runs to completion — all three values of `j` — for every single value of the outer `i`. `i` and `j` are independent counters; `j` resets to `0` at the start of each new outer iteration, which is why the inner loop always produces exactly three values (`0`, `1`, `2`) regardless of what `i` currently is.

**CS lens:** Nesting loops multiplies their iteration counts — two loops each running `3` times produce `3 × 3 = 9` total inner-body executions, not `3 + 3 = 6`. This is the concrete origin of the O(n²) complexity class: an algorithm with one loop nested inside another, both scaling with the same input size `n`, does roughly `n²` units of work.

## Challenge: count_vowels

Write `static int CountVowels(string text)`: how many characters are vowels (`a`, `e`, `i`, `o`, `u`, in either case). `y` doesn't count. `null` throws `ArgumentNullException`.

Use a `for` loop over the indexes and test each character.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`char.ToLowerInvariant(text[i])` gives one case to compare against.
---
`"aeiou".IndexOf(ch) >= 0` checks membership in one call.
---
Check for `null` before reading `text.Length`.
```

```challenge
static int CountVowels(string text)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert CountVowels("hello") == 2 && CountVowels("HELLO") == 2 && CountVowels("AEIOU") == 5
assert CountVowels("xyz") == 0 && CountVowels("") == 0 && CountVowels("rhythm") == 0
assert CountVowels("Queueing") == 5 && CountVowels("programming") == 3
assert CountVowels("a e i!") == 3 && CountVowels("12345") == 0
assert Throws<ArgumentNullException>(() => CountVowels(null))
```

```solution
static int CountVowels(string text)
{
    if (text == null) throw new ArgumentNullException(nameof(text));
    int count = 0;
    for (int i = 0; i < text.Length; i++)
    {
        char ch = char.ToLowerInvariant(text[i]);
        if ("aeiou".IndexOf(ch) >= 0) count++;
    }
    return count;
}
```

## Challenge: digit_loops

Two `while` loops over the digits of a number. Write:

- `static int CountDigits(long n)`: how many digits; 0 has one, and the sign doesn't count. It must work for `long.MinValue` (19 digits). Careful: `Math.Abs(long.MinValue)` throws `OverflowException`, because the positive value doesn't fit in a `long`; dividing by 10 works for negative numbers too, so you don't need the absolute value.
- `static int DigitalRoot(long n)`: add up the digits, and repeat until one digit is left: 38 → 3 + 8 = 11 → 1 + 1 = 2. A negative `n` throws `ArgumentOutOfRangeException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`CountDigits`: start at 1 and keep dividing: `while (n / 10 != 0) { n /= 10; count++; }`. That gives 1 for 0 without a special case.
---
Digit sum: `while (n > 0) { sum += n % 10; n /= 10; }`.
---
`DigitalRoot`: an outer `while (n >= 10)` that replaces `n` with its digit sum.
```

```challenge
static int CountDigits(long n)
{
    // TODO
    throw new NotImplementedException();
}

static int DigitalRoot(long n)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert CountDigits(0) == 1 && CountDigits(7) == 1 && CountDigits(10) == 2 && CountDigits(99999) == 5
assert CountDigits(-123) == 3 && CountDigits(long.MaxValue) == 19 && CountDigits(long.MinValue) == 19
assert DigitalRoot(38) == 2 && DigitalRoot(0) == 0 && DigitalRoot(9) == 9 && DigitalRoot(10) == 1
assert DigitalRoot(999999999999) == 9 && DigitalRoot(123456789) == 9 && DigitalRoot(493193) == 2
assert Throws<ArgumentOutOfRangeException>(() => DigitalRoot(-5))
```

```solution
static int CountDigits(long n)
{
    int count = 1;
    while (n / 10 != 0)
    {
        n /= 10;
        count++;
    }
    return count;
}

static int DigitalRoot(long n)
{
    if (n < 0) throw new ArgumentOutOfRangeException(nameof(n));
    while (n >= 10)
    {
        long sum = 0;
        while (n > 0)
        {
            sum += n % 10;
            n /= 10;
        }
        n = sum;
    }
    return (int)n;
}
```

## Challenge: multiplication_table

Write `static string MultiplicationTable(int n)`: the `n` × `n` table as text, built with nested loops.

- Each row holds `row * 1` up to `row * n`, separated by single spaces; rows are joined with `"\n"` (no newline at the end).
- Every number is right-aligned to the width of the largest one, `n * n`, so the columns line up: for `n = 4`, the width is 2.
- `n` must be from 1 to 12, else throw `ArgumentOutOfRangeException`.

For `n = 3` the result is `"1 2 3\n2 4 6\n3 6 9"`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`int width = (n * n).ToString().Length;` and `value.ToString().PadLeft(width)` aligns a number.
---
Build each row in a loop, adding `" "` before every number except the first; add `"\n"` before every row except the first.
---
A `System.Text.StringBuilder` avoids creating a new string at each step: `sb.Append(...)`, then `sb.ToString()`.
```

```challenge
static string MultiplicationTable(int n)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert MultiplicationTable(1) == "1"
assert MultiplicationTable(3) == "1 2 3\n2 4 6\n3 6 9"
assert MultiplicationTable(4) == " 1  2  3  4\n 2  4  6  8\n 3  6  9 12\n 4  8 12 16"
assert MultiplicationTable(12).Split('\n').Length == 12 && MultiplicationTable(12).Split('\n')[11] == " 12  24  36  48  60  72  84  96 108 120 132 144"
assert Throws<ArgumentOutOfRangeException>(() => MultiplicationTable(0)) && Throws<ArgumentOutOfRangeException>(() => MultiplicationTable(13))
```

```solution
static string MultiplicationTable(int n)
{
    if (n < 1 || n > 12) throw new ArgumentOutOfRangeException(nameof(n));
    int width = (n * n).ToString().Length;
    var sb = new System.Text.StringBuilder();
    for (int row = 1; row <= n; row++)
    {
        if (row > 1) sb.Append('\n');
        for (int col = 1; col <= n; col++)
        {
            if (col > 1) sb.Append(' ');
            sb.Append((row * col).ToString().PadLeft(width));
        }
    }
    return sb.ToString();
}
```
