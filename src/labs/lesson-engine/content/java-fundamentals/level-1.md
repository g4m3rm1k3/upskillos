---
series: java-fundamentals
level: 1
title: Control Flow
lang: java
---

# Control Flow

Every program so far has run every line, top to bottom, exactly once. Real programs need to make decisions — run this branch, not that one, depending on what's actually true right now. Java's comparison and logical operators build the conditions; `if`/`else` and `switch` decide what runs based on them.

## Comparison and Logical Operators

```java
public class Main {
    public static void main(String[] args) {
        int score = 85;
        System.out.println(score > 90);
        System.out.println(score >= 80 && score < 90);
        System.out.println(score < 60 || score > 100);
        System.out.println(!(score > 90));
    }
}
```

```text
false
true
false
true
```

`>`, `>=`, `<`, `<=`, `==`, `!=` — comparison operators; each produces a `boolean`, never an `int`, unlike C's historical `0`/`1` convention.

`&&` — logical AND: `true` only when both sides are `true`. `score >= 80 && score < 90` — `85 >= 80` is `true`, `85 < 90` is `true`, so the whole expression is `true`.

`||` — logical OR: `true` when at least one side is `true`. `score < 60 || score > 100` — both sides are `false` here, so the result is `false`.

`!` — logical NOT: flips a `boolean`. `!(score > 90)` — `score > 90` is `false`, so `!false` is `true`.

**CS lens:** `&&` and `||` **short-circuit** — the right side is only evaluated if the left side didn't already determine the answer. `a() || b()` never calls `b()` if `a()` returned `true`; `a() && b()` never calls `b()` if `a()` returned `false`. This matters beyond performance — code like `list != null && list.size() > 0` relies on it: if `list` really is `null`, `list.size()` never runs, and the `NullPointerException` it would have thrown never happens.

## if / else if / else

```java
public class Main {
    static String grade(int score) {
        if (score >= 90) {
            return "A";
        } else if (score >= 80) {
            return "B";
        } else if (score >= 70) {
            return "C";
        } else {
            return "F";
        }
    }

    public static void main(String[] args) {
        System.out.println(grade(95));
        System.out.println(grade(82));
        System.out.println(grade(71));
        System.out.println(grade(50));
    }
}
```

```text
A
B
C
F
```

`if (score >= 90) { ... }` — runs the block only when the condition is `true`. `else if` chains additional conditions, checked in order, only if every earlier one was `false`. `else` catches everything left over.

Each branch here `return`s immediately — the method exits the instant one branch runs; the rest of the chain never gets checked. `grade(95)`: `95 >= 90` is `true` on the very first check, so `"A"` returns immediately, without ever checking `>= 80`.

```check
`String s = null;` Which condition is safe to evaluate?
- [x] `s != null && s.length() > 0`: `&&` stops at the first `false`, so `s.length()` never runs on null :: That "short-circuit" is what makes null checks written this way safe.
- [ ] `s.length() > 0 && s != null` :: `s.length()` runs first and throws `NullPointerException`.
- [ ] `s != null & s.length() > 0` :: A single `&` evaluates both sides, so it throws too.
```

```check
In an old-style `switch` statement, a `case` has no `break`. What happens when it matches?
- [ ] Only that case runs :: That's the arrow form, `case 1 -> ...`.
- [x] Execution falls through into the next case's code too, until a `break` or the end of the switch :: Forgetting `break` is a classic bug; the arrow form has no fall-through at all.
- [ ] It doesn't compile :: Fall-through is legal, which is why it's dangerous.
```

## The switch Statement

```java
public class Main {
    public static void main(String[] args) {
        int day = 3;
        switch (day) {
            case 1:
                System.out.println("Monday");
                break;
            case 2:
                System.out.println("Tuesday");
                break;
            case 3:
                System.out.println("Wednesday");
                break;
            default:
                System.out.println("Other day");
        }
    }
}
```

```text
Wednesday
```

`switch (day) { case 1: ... }` — compares `day` against each `case` value in turn. `case 3:` matches, so execution jumps directly there.

`break;` — stops the `switch` from **falling through** into the next `case`'s code. Without it, execution after a matching case keeps running every statement below, across every subsequent `case` label, regardless of whether their own values match — a real, historical source of bugs in C-family languages, Java included.

`default:` — runs when no `case` matched; needs no `break` since it's already the last thing in the block.

## The switch Expression

```java
public class Main {
    public static void main(String[] args) {
        int day = 6;
        String type = switch (day) {
            case 1, 2, 3, 4, 5 -> "Weekday";
            case 6, 7 -> "Weekend";
            default -> "Invalid";
        };
        System.out.println(type);
    }
}
```

```text
Weekend
```

`String type = switch (day) { ... };` — a **switch expression**: unlike the `switch` statement above, this one directly *produces a value*, assigned straight into `type`. No `break` is needed or even legal here — `->` (not `:`) means exactly one branch runs and its value becomes the whole expression's result; there is no fall-through to protect against.

`case 6, 7 ->` — multiple values can share one branch, comma-separated, without repeating the arrow or the body — something the older `switch` statement needed a separate, empty `case 6:` / `case 7:` pair (falling through on purpose) to achieve.

**SE lens:** The switch expression exists specifically to remove fall-through as a possibility, not just as a shorter syntax. The older `switch` statement's fall-through behavior is occasionally useful (grouping cases, as `1, 2, 3, 4, 5` shows above) but far more often an accidental bug — a missing `break` that silently runs the wrong branch. Prefer the expression form (`->`) whenever a `switch` is really just computing one value, and reserve the statement form for when several distinct actions genuinely need to run in sequence.

## Challenge: grade_letter

Write two methods:

- `static String gradeLetter(int score)`: `"A"` for 90 and above, `"B"` for 80–89, `"C"` for 70–79, `"D"` for 60–69, `"F"` below 60. A score outside 0–100 throws `IllegalArgumentException`.
- `static double gradePoints(String letter)`: 4.0 for `"A"`, 3.0 for `"B"`, 2.0 for `"C"`, 1.0 for `"D"`, 0.0 for `"F"`. Use a **switch expression**; anything else (including a lower-case `"a"`) throws `IllegalArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Validate first, then test from the top down with `>=`: `if (score >= 90) return "A";`, then `>= 80`, and so on.
---
A switch expression produces a value: `return switch (letter) { case "A" -> 4.0; ... default -> throw new IllegalArgumentException("unknown grade: " + letter); };`.
---
A switch on a `String` compares with `equals`, so `"a"` is not `"A"`.
```

```challenge
static String gradeLetter(int score) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static double gradePoints(String letter) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert gradeLetter(95).equals("A") && gradeLetter(90).equals("A") && gradeLetter(89).equals("B") && gradeLetter(80).equals("B")
assert gradeLetter(74).equals("C") && gradeLetter(60).equals("D") && gradeLetter(59).equals("F") && gradeLetter(0).equals("F") && gradeLetter(100).equals("A")
assert Check.throwsA(IllegalArgumentException.class, () -> gradeLetter(101)) && Check.throwsA(IllegalArgumentException.class, () -> gradeLetter(-1))
assert gradePoints("A") == 4.0 && gradePoints("C") == 2.0 && gradePoints("F") == 0.0 && gradePoints(gradeLetter(85)) == 3.0
assert Check.throwsA(IllegalArgumentException.class, () -> gradePoints("E")) && Check.throwsA(IllegalArgumentException.class, () -> gradePoints("a"))
```

```solution
static String gradeLetter(int score) {
    if (score < 0 || score > 100) throw new IllegalArgumentException("score must be 0 to 100");
    if (score >= 90) return "A";
    if (score >= 80) return "B";
    if (score >= 70) return "C";
    if (score >= 60) return "D";
    return "F";
}

static double gradePoints(String letter) {
    return switch (letter) {
        case "A" -> 4.0;
        case "B" -> 3.0;
        case "C" -> 2.0;
        case "D" -> 1.0;
        case "F" -> 0.0;
        default -> throw new IllegalArgumentException("unknown grade: " + letter);
    };
}
```

## Challenge: days_in_month

Write two methods:

- `static boolean isLeapYear(int year)`: divisible by 4, except century years, which are leap years only when divisible by 400. So 2024 and 2000 are leap years; 1900 and 2023 are not.
- `static int daysInMonth(int month, int year)`: 31, 30, or for February 28 or 29. A month outside 1–12 throws `IllegalArgumentException`.

A switch expression can list several labels in one case: `case 4, 6, 9, 11 -> 30;`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The leap-year rule in one expression: `year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)`.
---
`return switch (month) { case 1, 3, 5, 7, 8, 10, 12 -> 31; case 4, 6, 9, 11 -> 30; case 2 -> isLeapYear(year) ? 29 : 28; default -> throw ...; };`
---
"Divisible by 4" alone gets 1900 wrong; it was not a leap year.
```

```challenge
static boolean isLeapYear(int year) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static int daysInMonth(int month, int year) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert isLeapYear(2024) && isLeapYear(2000) && !isLeapYear(1900) && !isLeapYear(2023) && !isLeapYear(2100)
assert daysInMonth(1, 2023) == 31 && daysInMonth(4, 2023) == 30 && daysInMonth(12, 2023) == 31 && daysInMonth(9, 2023) == 30
assert daysInMonth(2, 2024) == 29 && daysInMonth(2, 2023) == 28 && daysInMonth(2, 1900) == 28 && daysInMonth(2, 2000) == 29
assert Check.throwsA(IllegalArgumentException.class, () -> daysInMonth(13, 2023)) && Check.throwsA(IllegalArgumentException.class, () -> daysInMonth(0, 2023))
```

```solution
static boolean isLeapYear(int year) {
    return year % 4 == 0 && (year % 100 != 0 || year % 400 == 0);
}

static int daysInMonth(int month, int year) {
    return switch (month) {
        case 1, 3, 5, 7, 8, 10, 12 -> 31;
        case 4, 6, 9, 11 -> 30;
        case 2 -> isLeapYear(year) ? 29 : 28;
        default -> throw new IllegalArgumentException("month must be 1 to 12");
    };
}
```

## Challenge: http_status

Every HTTP response carries a three-digit status code, and the first digit says what kind of answer it is. Write:

- `static String statusClass(int code)`: `"informational"` (1xx), `"success"` (2xx), `"redirection"` (3xx), `"client error"` (4xx) or `"server error"` (5xx). A code outside 100–599 throws `IllegalArgumentException`.
- `static boolean shouldRetry(int code)`: whether a client should try the request again: yes for 429 (too many requests) and for any 5xx **except** 501 (not implemented, which will never start working by itself); no for everything else.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Integer division picks out the first digit: `code / 100` is 4 for 404.
---
`return switch (code / 100) { case 1 -> "informational"; ... default -> "server error"; };` after the range check.
---
`shouldRetry`: `code == 429 || (code >= 500 && code <= 599 && code != 501)`.
```

```challenge
static String statusClass(int code) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}

static boolean shouldRetry(int code) {
    // TODO
    throw new UnsupportedOperationException("TODO");
}
```

```test
class Check { static boolean throwsA(Class<? extends Throwable> kind, Runnable action) { try { action.run(); return false; } catch (Throwable e) { return kind.isInstance(e); } } }
assert statusClass(200).equals("success") && statusClass(404).equals("client error") && statusClass(503).equals("server error") && statusClass(301).equals("redirection")
assert statusClass(100).equals("informational") && statusClass(599).equals("server error") && statusClass(499).equals("client error")
assert Check.throwsA(IllegalArgumentException.class, () -> statusClass(99)) && Check.throwsA(IllegalArgumentException.class, () -> statusClass(600))
assert shouldRetry(429) && shouldRetry(500) && shouldRetry(503) && shouldRetry(599) && !shouldRetry(501)
assert !shouldRetry(404) && !shouldRetry(200) && !shouldRetry(428) && !shouldRetry(600)
```

```solution
static String statusClass(int code) {
    if (code < 100 || code > 599) throw new IllegalArgumentException("not an HTTP status: " + code);
    return switch (code / 100) {
        case 1 -> "informational";
        case 2 -> "success";
        case 3 -> "redirection";
        case 4 -> "client error";
        default -> "server error";
    };
}

static boolean shouldRetry(int code) {
    return code == 429 || (code >= 500 && code <= 599 && code != 501);
}
```
