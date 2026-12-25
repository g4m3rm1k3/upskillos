---
series: csharp-fundamentals
level: 10
title: Exceptions
lang: csharp
---

# Exceptions

Level 2 already caught a real `IndexOutOfRangeException` without ever explaining the mechanism behind it. This lesson names it directly: an **exception** is a real object, thrown when something goes wrong, that unwinds the normal flow of execution until something catches it — or the program crashes if nothing does.

## try / catch

```csharp
using System;

class Program
{
    static void Main()
    {
        try
        {
            int[] nums = { 1, 2, 3 };
            Console.WriteLine(nums[10]);
        }
        catch (IndexOutOfRangeException ex)
        {
            Console.WriteLine("Caught: " + ex.Message);
        }
        Console.WriteLine("Program continues");
    }
}
```

```output
Caught: Index was outside the bounds of the array.
Program continues
```

`try { ... }` — code that might throw an exception. The moment `nums[10]` fails, execution inside the `try` block stops immediately — the `Console.WriteLine` call never even starts running.

`catch (IndexOutOfRangeException ex) { ... }` — runs only if an exception of this exact type (or a type derived from it) was thrown inside the `try` block. `ex` is the real, actual exception object — `ex.Message` is a real, human-readable description of what went wrong, built into every exception.

`Console.WriteLine("Program continues");`, after the whole `try`/`catch` — runs normally. Catching an exception genuinely stops the crash; the program's flow resumes right after the `catch` block, not at the point that failed.

## finally — Always Runs

```csharp
using System;

class Program
{
    static void Main()
    {
        try
        {
            throw new InvalidOperationException("Something went wrong");
        }
        catch (InvalidOperationException ex)
        {
            Console.WriteLine("Caught: " + ex.Message);
        }
        finally
        {
            Console.WriteLine("Finally always runs");
        }
    }
}
```

```output
Caught: Something went wrong
Finally always runs
```

`throw new InvalidOperationException("...")` — creates a real exception object and throws it immediately, on purpose — the same thing that happened silently inside the array's own indexing code in the previous example, now written out explicitly.

`finally { ... }` — runs after the `try`/`catch` is completely finished, whether an exception was thrown or not, whether it was caught or not. `finally` exists specifically for cleanup that absolutely must happen either way — closing a file, releasing a lock — regardless of whether the code above it succeeded.

```check
A `try` block returns a value, and its `finally` block writes a log line. When does the log line run?
- [x] After the `try` block's work, just before the method actually returns :: `finally` runs on the way out, whether the block returned, threw, or finished normally.
- [ ] Never: `return` leaves the method immediately :: `finally` still runs.
- [ ] Only when an exception was thrown :: That's `catch`; `finally` runs either way.
```

```check
A method catches `Exception` and does nothing in the `catch`. What's the risk?
- [ ] None: the program keeps running, which is the goal :: It keeps running with no idea what went wrong.
- [x] Every failure, including bugs like a null reference, disappears silently :: Catch only the exceptions you know how to handle, and let the rest reach someone who can.
- [ ] It doesn't compile without a variable name :: `catch (Exception)` is legal.
```

## Throwing Your Own Exceptions

```csharp
using System;

class Program
{
    static int Divide(int a, int b)
    {
        if (b == 0) throw new DivideByZeroException("Cannot divide by zero");
        return a / b;
    }

    static void Main()
    {
        try
        {
            Console.WriteLine(Divide(10, 2));
            Console.WriteLine(Divide(10, 0));
        }
        catch (DivideByZeroException ex)
        {
            Console.WriteLine("Error: " + ex.Message);
        }
    }
}
```

```output
5
Error: Cannot divide by zero
```

`if (b == 0) throw new DivideByZeroException("...")` — a method can refuse to do its job and throw instead, the moment it detects bad input, rather than returning a meaningless or wrong value. `Divide(10, 0)` never reaches `return a / b;` at all — the `throw` line ends the method immediately, exactly the way `return` does, except by raising an error instead of producing a value.

`Divide(10, 2)` still prints `5` — the `throw` inside `Divide(10, 0)` on the *next* line doesn't retroactively affect the call that already succeeded.

## Custom Exception Types

```csharp
using System;

class NegativeAgeException : Exception
{
    public NegativeAgeException(string message) : base(message) { }
}

class Program
{
    static void SetAge(int age)
    {
        if (age < 0) throw new NegativeAgeException("Age cannot be negative: " + age);
        Console.WriteLine("Age set to " + age);
    }

    static void Main()
    {
        try
        {
            SetAge(25);
            SetAge(-5);
        }
        catch (NegativeAgeException ex)
        {
            Console.WriteLine("Caught custom exception: " + ex.Message);
        }
    }
}
```

```output
Age set to 25
Caught custom exception: Age cannot be negative: -5
```

`class NegativeAgeException : Exception` — a real, brand-new exception type, distinguishable from `IndexOutOfRangeException`, `DivideByZeroException`, or any other exception by its own type name — a `catch (NegativeAgeException ex)` will never accidentally catch an unrelated error.

`: base(message)` — forwards `message` to `Exception`'s own constructor, a call to the parent class's constructor, which Level 11 covers properly — so `ex.Message` still works normally on the custom type.

**SE lens:** A custom exception type exists to make a `catch` block precise. `catch (Exception ex)` would catch *any* problem at all — a real bug in unrelated code, a null reference, anything — and a caller reacting to `NegativeAgeException` specifically has no way to know its handler just silently swallowed something completely different. Naming the exact exception type, both when throwing and when catching, keeps error handling honest about exactly which failure it's actually prepared for.

## Challenge: safe_divide

Write `static int SafeDivide(int a, int b, int fallback)` that returns `a / b`, or `fallback` when the division can't be done.

Integer division can fail in **two** ways:

- Dividing by zero throws `DivideByZeroException`.
- `int.MinValue / -1` should be 2,147,483,648, one more than an `int` can hold, so it throws `OverflowException`.

Both are kinds of `ArithmeticException`. Use `try`/`catch` and catch exactly those, nothing broader.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Put the division inside `try { return a / b; }`.
---
Checking `if (b == 0)` covers only one of the two failures. `int.MinValue / -1` has a non-zero divisor and still throws.
---
`catch (ArithmeticException) { return fallback; }` catches both, because `DivideByZeroException` and `OverflowException` both derive from it. Two separate `catch` blocks work too.
```

```challenge
static int SafeDivide(int a, int b, int fallback)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
assert SafeDivide(10, 3, -1) == 3 && SafeDivide(-7, 2, 0) == -3 && SafeDivide(0, 5, 99) == 0
assert SafeDivide(5, 0, -1) == -1 && SafeDivide(0, 0, 42) == 42
assert SafeDivide(int.MinValue, -1, 7) == 7 && SafeDivide(int.MinValue, 1, 0) == int.MinValue
assert SafeDivide(int.MaxValue, -1, 0) == -int.MaxValue && SafeDivide(int.MinValue, 2, 0) == -1073741824
```

```solution
static int SafeDivide(int a, int b, int fallback)
{
    try
    {
        return a / b;
    }
    catch (ArithmeticException)
    {
        return fallback;
    }
}
```

## Challenge: parse_age

A low-level error like `FormatException: The input string was not in a correct format` tells the caller nothing about *which* input or *why it mattered*. Wrap it in an exception of your own, and keep the original inside it.

- `class InvalidAgeException : Exception` with a constructor `(string input, string message, Exception inner = null)` that passes `message` and `inner` to `base`, and a get-only `Input` property.
- `static class AgeParser` with `public static int Parse(string text)`:
  - null throws `ArgumentNullException` (that's the caller's bug, not bad data);
  - not a number (`"abc"`) or too big for an `int` (`"99999999999"`): throw `InvalidAgeException` with the original `FormatException` or `OverflowException` as its `InnerException`;
  - outside 0 to 150: throw `InvalidAgeException` with no inner exception;
  - spaces around the number are fine.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`: base(message, inner)` after the constructor's parameter list hands those two to `Exception`'s own constructor, which sets `Message` and `InnerException`.
---
Wrap only the parsing: `try { age = int.Parse(text.Trim(), System.Globalization.CultureInfo.InvariantCulture); } catch (FormatException e) { throw new InvalidAgeException(text, "...", e); }`, and the same for `OverflowException`.
---
Do the null check before the `try`, and the range check after it, so neither gets wrapped.
```

```challenge
class InvalidAgeException : Exception
{
    public InvalidAgeException(string input, string message, Exception inner = null)
        : base(message, inner)
    {
        // TODO: keep the input
    }

    public string Input { get; }
}

static class AgeParser
{
    public static int Parse(string text)
    {
        // TODO
        throw new NotImplementedException();
    }
}
```

```test
Exception Catch(Action action) { try { action(); return null; } catch (Exception e) { return e; } }
assert AgeParser.Parse("42") == 42 && AgeParser.Parse(" 7 ") == 7 && AgeParser.Parse("0") == 0 && AgeParser.Parse("150") == 150
assert Catch(() => AgeParser.Parse("abc")) is InvalidAgeException e1 && e1.Input == "abc" && e1.InnerException is FormatException
assert Catch(() => AgeParser.Parse("99999999999")) is InvalidAgeException e2 && e2.InnerException is OverflowException && e2.Input == "99999999999"
assert Catch(() => AgeParser.Parse("151")) is InvalidAgeException e3 && e3.InnerException == null && Catch(() => AgeParser.Parse("-1")) is InvalidAgeException
assert Catch(() => AgeParser.Parse(null)) is ArgumentNullException && typeof(InvalidAgeException).BaseType == typeof(Exception)
```

```solution
class InvalidAgeException : Exception
{
    public InvalidAgeException(string input, string message, Exception inner = null)
        : base(message, inner)
    {
        Input = input;
    }

    public string Input { get; }
}

static class AgeParser
{
    public static int Parse(string text)
    {
        if (text == null) throw new ArgumentNullException(nameof(text));
        int age;
        try
        {
            age = int.Parse(text.Trim(), System.Globalization.CultureInfo.InvariantCulture);
        }
        catch (FormatException e)
        {
            throw new InvalidAgeException(text, $"'{text}' is not a number", e);
        }
        catch (OverflowException e)
        {
            throw new InvalidAgeException(text, $"'{text}' is far too large", e);
        }
        if (age < 0 || age > 150) throw new InvalidAgeException(text, $"{age} is not a realistic age");
        return age;
    }
}
```

## Challenge: always_close

Files, connections and locks must be released however a job ends. Write `static string Process(Func<int> work, List<string> log)`:

1. Add `"open"` to the log.
2. Run `work()`. On success, add `"result <value>"` and return `"ok"`.
3. If it throws `InvalidOperationException`, add `"failed: <message>"` and return `"failed"`.
4. Any other exception is not yours to handle: let it escape.
5. **Whatever happened**, add `"closed"` as the last thing the method does.

So a job that throws `ArgumentException` leaves the log as `open`, `closed`, and the exception reaches the caller.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The shape is `try { ... } catch (InvalidOperationException e) { ... } finally { log.Add("closed"); }`.
---
`finally` runs after a `return` inside `try` or `catch`, and also when an exception escapes. Writing `log.Add("closed")` after the whole `try` statement would miss the escaping case.
---
Don't catch `Exception`: then an `ArgumentException` would be logged as "failed" and swallowed.
```

```challenge
static string Process(Func<int> work, List<string> log)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
string Trail(Func<int> work) { var log = new List<string>(); try { Process(work, log); } catch (Exception e) { log.Add("escaped " + e.GetType().Name); } return string.Join("|", log); }
assert Process(() => 7, new List<string>()) == "ok" && Trail(() => 7) == "open|result 7|closed"
assert Process(() => throw new InvalidOperationException("disk full"), new List<string>()) == "failed" && Trail(() => throw new InvalidOperationException("disk full")) == "open|failed: disk full|closed"
assert Trail(() => throw new ArgumentException("bad")) == "open|closed|escaped ArgumentException"
assert Trail(() => int.Parse("x")) == "open|closed|escaped FormatException" && Trail(() => 0) == "open|result 0|closed"
```

```solution
static string Process(Func<int> work, List<string> log)
{
    log.Add("open");
    try
    {
        int value = work();
        log.Add($"result {value}");
        return "ok";
    }
    catch (InvalidOperationException e)
    {
        log.Add($"failed: {e.Message}");
        return "failed";
    }
    finally
    {
        log.Add("closed");
    }
}
```
