---
series: csharp-fundamentals
level: 1
title: Control Flow
lang: csharp
---

# Control Flow

Every program so far has run every line, in order, exactly once. Real programs need to make decisions — run this block only if a condition holds, choose between several branches, skip everything if nothing matches. C# offers two ways to express a decision: `if`/`else` for open-ended conditions, and `switch` for choosing among a fixed set of known values.

## Comparison and Logical Operators

Before a decision can be made, a condition needs to evaluate to `true` or `false`.

```csharp
using System;

class Program
{
    static void Main()
    {
        int age = 20;
        int minAge = 18;

        Console.WriteLine(age == minAge);
        Console.WriteLine(age != minAge);
        Console.WriteLine(age > minAge);
        Console.WriteLine(age >= minAge);
        Console.WriteLine(age < minAge);

        bool hasLicense = true;
        Console.WriteLine(age >= minAge && hasLicense);
        Console.WriteLine(age < minAge || hasLicense);
        Console.WriteLine(!hasLicense);
    }
}
```

```output
False
True
True
True
False
True
True
False
```

`==` — equality comparison. Not to be confused with `=`, which is assignment. `age == minAge` asks a question; `age = minAge` gives an order.
`!=` — not-equal.
`>`, `>=`, `<`, `<=` — ordering comparisons, same meaning as in mathematics.

Every comparison operator produces a `bool` — `true` or `false` — never anything else.

`&&` — logical AND. `a && b` is `true` only when both `a` and `b` are `true`.
`||` — logical OR. `a || b` is `true` when at least one of `a` or `b` is `true`.
`!` — logical NOT. Flips `true` to `false` and back.

**CS lens:** `&&` and `||` **short-circuit** — the right-hand side is only evaluated if the left-hand side doesn't already determine the answer. `age >= minAge && hasLicense` never even looks at `hasLicense` if `age >= minAge` is already `false`, because the whole expression can't be `true` either way. This matters when the right-hand side has a side effect, or could fail — `array.Length > 0 && array[0] == target` never touches `array[0]` on an empty array, because the length check already failed.

## if / else

```csharp
using System;

class Program
{
    static void Main()
    {
        int score = 72;

        if (score >= 90)
        {
            Console.WriteLine("A");
        }
        else if (score >= 80)
        {
            Console.WriteLine("B");
        }
        else if (score >= 70)
        {
            Console.WriteLine("C");
        }
        else
        {
            Console.WriteLine("F");
        }
    }
}
```

```output
C
```

`if (condition) { ... }` — the block runs only when `condition` is `true`. The parentheses around the condition are required; the braces are optional for a single statement but conventionally always written.

`else if (condition) { ... }` — checked only if every condition above it was `false`. C# evaluates top to bottom and stops at the first branch whose condition is `true` — `score >= 70` is `true` for `score = 72`, but `score >= 90` and `score >= 80` were checked and rejected first.

`else { ... }` — runs only if every condition above was `false`. Optional — an `if` needs no `else` at all.

**SE lens:** Order matters when ranges overlap. Writing `score >= 70` before `score >= 90` would be a real bug — a score of `95` would match the first (`>= 70`) branch and print `C`, never reaching the correct `A` branch. Broadest-last, narrowest-first is not a style preference here; it's the only order that produces correct results.

## switch — Choosing Among Known Values

```csharp
using System;

class Program
{
    static void Main()
    {
        int dayNumber = 3;
        string dayName;

        switch (dayNumber)
        {
            case 1:
                dayName = "Monday";
                break;
            case 2:
                dayName = "Tuesday";
                break;
            case 3:
                dayName = "Wednesday";
                break;
            default:
                dayName = "Unknown";
                break;
        }

        Console.WriteLine(dayName);
    }
}
```

```output
Wednesday
```

`switch (dayNumber)` — evaluates `dayNumber` once, then compares it against each `case` value in turn.
`case 3:` — matches when `dayNumber == 3`. Runs the statements below it.
`break;` — exits the `switch` immediately. **Required** at the end of every `case` in this classic form — without it, C# raises a compile error rather than silently falling through to the next case (a real, deliberate difference from C and C++, which fall through by default).
`default:` — runs when no `case` matched. Like `else` for `if`, always optional but conventionally present.

```check
`if (name != null && name.Length > 0)`. Why doesn't this crash when `name` is `null`?
- [x] `&&` short-circuits: when the left side is false, the right side is never evaluated :: Order the checks so the safe one comes first.
- [ ] `name.Length` returns 0 for null :: It would throw a NullReferenceException if it ran.
- [ ] C# skips null checks automatically :: It doesn't.
```

```check
In a C# `switch`, a `case` with statements must end in `break` (or `return`, `throw`). What happens if you leave it out?
- [ ] Execution falls through to the next case, as in C :: C# forbids that silent fall-through.
- [x] A compile error: C# makes accidental fall-through impossible; stack empty case labels to share a body instead :: `case 4: case 6: return 30;` shares one body.
- [ ] The switch ends there anyway :: The compiler requires you to say so.
```

## Sharing One Body Across Several Cases

Two or more `case` labels can share a single body by stacking the labels — useful when several distinct values should be treated identically:

```csharp
using System;

class Program
{
    static void Main()
    {
        int dayNumber = 6;
        string kind;

        switch (dayNumber)
        {
            case 1:
            case 2:
            case 3:
            case 4:
            case 5:
                kind = "Weekday";
                break;
            case 6:
            case 7:
                kind = "Weekend";
                break;
            default:
                kind = "Invalid";
                break;
        }

        Console.WriteLine(kind);
    }
}
```

```output
Weekend
```

`case 1: case 2: case 3: case 4: case 5:` — five labels stacked with no body between them. C# matches `dayNumber` against every label in the stack; whichever one matches, execution falls into the single shared body written after the last label. This is not the same as C's fallthrough — an empty `case` label falling into the next is always allowed and never needs its own `break`; a `case` with a real body still requires one, exactly as before.

**SE lens:** Stacking labels is the honest way to express "these values mean the same thing" — five separate `case 1: kind = "Weekday"; break;` blocks would repeat the same line five times, and a future edit to the weekday logic would have to be made in five places instead of one.

## Challenge: grade_letter

Write `static string GradeLetter(int score)`:

- `90` to `100` → `"A"`, `80` to `89` → `"B"`, `70` to `79` → `"C"`, `0` to `69` → `"F"`.
- A score below 0 or above 100 is a bug in the caller: throw `ArgumentOutOfRangeException` instead of quietly giving it a grade.

Check from the highest threshold down, so each `if` only has to test one boundary.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Validate first: `if (score < 0 || score > 100) throw new ArgumentOutOfRangeException(nameof(score));`.
---
Then `if (score >= 90) return "A"; if (score >= 80) return "B"; ...`: each test only needs the lower bound, because higher scores have already returned.
---
Watch the boundaries: 90 is an A, 89 a B, 70 a C, 69 an F.
```

```challenge
static string GradeLetter(int score)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert GradeLetter(95) == "A" && GradeLetter(90) == "A" && GradeLetter(100) == "A"
assert GradeLetter(89) == "B" && GradeLetter(80) == "B"
assert GradeLetter(79) == "C" && GradeLetter(70) == "C" && GradeLetter(69) == "F" && GradeLetter(0) == "F"
assert Throws<ArgumentOutOfRangeException>(() => GradeLetter(101)) && Throws<ArgumentOutOfRangeException>(() => GradeLetter(-1))
```

```solution
static string GradeLetter(int score)
{
    if (score < 0 || score > 100) throw new ArgumentOutOfRangeException(nameof(score));
    if (score >= 90) return "A";
    if (score >= 80) return "B";
    if (score >= 70) return "C";
    return "F";
}
```

## Challenge: days_in_month

Write two methods:

- `static bool IsLeapYear(int year)`: divisible by 4, except century years, which are leap years only when divisible by 400. So 2024 and 2000 are leap years; 1900 and 2023 are not.
- `static int DaysInMonth(int month, int year)`: with a `switch` whose stacked `case` labels share one body: 31 days for months 1, 3, 5, 7, 8, 10 and 12; 30 for 4, 6, 9 and 11; February has 29 in a leap year and 28 otherwise. Any other month throws `ArgumentOutOfRangeException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
One boolean expression: `year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)`. The parentheses matter: `&&` binds tighter than `||`.
---
Stack labels: `case 4: case 6: case 9: case 11: return 30;`.
---
`case 2: return IsLeapYear(year) ? 29 : 28;` and `default: throw new ArgumentOutOfRangeException(nameof(month));`.
```

```challenge
static bool IsLeapYear(int year)
{
    // TODO
    throw new NotImplementedException();
}

static int DaysInMonth(int month, int year)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert IsLeapYear(2024) && IsLeapYear(2000) && IsLeapYear(1600)
assert !IsLeapYear(1900) && !IsLeapYear(2023) && !IsLeapYear(2100)
assert DaysInMonth(1, 2023) == 31 && DaysInMonth(4, 2023) == 30 && DaysInMonth(12, 2023) == 31 && DaysInMonth(9, 2023) == 30
assert DaysInMonth(2, 2024) == 29 && DaysInMonth(2, 2023) == 28 && DaysInMonth(2, 1900) == 28 && DaysInMonth(2, 2000) == 29
int total = 0;
for (int m = 1; m <= 12; m++) total += DaysInMonth(m, 2023);
assert total == 365 && Throws<ArgumentOutOfRangeException>(() => DaysInMonth(13, 2023)) && Throws<ArgumentOutOfRangeException>(() => DaysInMonth(0, 2023))
```

```solution
static bool IsLeapYear(int year)
{
    return year % 4 == 0 && (year % 100 != 0 || year % 400 == 0);
}

static int DaysInMonth(int month, int year)
{
    switch (month)
    {
        case 1: case 3: case 5: case 7: case 8: case 10: case 12:
            return 31;
        case 4: case 6: case 9: case 11:
            return 30;
        case 2:
            return IsLeapYear(year) ? 29 : 28;
        default:
            throw new ArgumentOutOfRangeException(nameof(month));
    }
}
```

## Challenge: ticket_price

Combine conditions in the right order. Write `static decimal TicketPrice(int age, bool isMember, string day)`:

1. A negative age throws `ArgumentOutOfRangeException`.
2. Under 3: free (0), whatever the day or membership.
3. Otherwise the base price is `6m` for under-12s and for 65 and over, `12m` for everyone else.
4. On `"Saturday"` or `"Sunday"` (any letter case), add `2m`.
5. Members pay 75% of that, rounded to cents (halves away from zero).

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Return early for the first two rules, so later rules never see those ages.
---
`string.Equals(day, "Saturday", StringComparison.OrdinalIgnoreCase)` compares without caring about case.
---
`price = Math.Round(price * 0.75m, 2, MidpointRounding.AwayFromZero);` when `isMember`.
```

```challenge
static decimal TicketPrice(int age, bool isMember, string day)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert TicketPrice(30, false, "Monday") == 12m && TicketPrice(30, false, "saturday") == 14m && TicketPrice(30, true, "SUNDAY") == 10.50m
assert TicketPrice(70, true, "Tuesday") == 4.50m && TicketPrice(65, false, "Friday") == 6m && TicketPrice(64, false, "Friday") == 12m
assert TicketPrice(11, false, "Sunday") == 8m && TicketPrice(12, false, "Friday") == 12m
assert TicketPrice(2, true, "Saturday") == 0m && TicketPrice(0, false, "Monday") == 0m && TicketPrice(3, false, "Monday") == 6m
assert Throws<ArgumentOutOfRangeException>(() => TicketPrice(-1, false, "Monday")) && TicketPrice(5, true, "Saturday") == 6m
```

```solution
static decimal TicketPrice(int age, bool isMember, string day)
{
    if (age < 0) throw new ArgumentOutOfRangeException(nameof(age));
    if (age < 3) return 0m;

    decimal price = (age < 12 || age >= 65) ? 6m : 12m;
    bool weekend = string.Equals(day, "Saturday", StringComparison.OrdinalIgnoreCase)
                || string.Equals(day, "Sunday", StringComparison.OrdinalIgnoreCase);
    if (weekend) price += 2m;
    if (isMember) price = Math.Round(price * 0.75m, 2, MidpointRounding.AwayFromZero);
    return price;
}
```
