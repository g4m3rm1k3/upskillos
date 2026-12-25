---
series: csharp-fundamentals
level: 0
title: Types, Variables & Methods
lang: csharp
---

# Types, Variables & Methods

C# is a statically-typed, compiled language that runs on the .NET runtime. Every variable has a declared type, checked at compile time. C# is designed for building large applications — the type system, IDE tooling, and class structure work together to make big codebases manageable.

## Every C# Program Needs a Class

```csharp
using System;

class Program
{
    static void Main()
    {
        Console.WriteLine("Hello, C#");
    }
}
```

```output
Hello, C#
```

`using System;` — imports the `System` namespace, which contains `Console`. Without it, you would write `System.Console.WriteLine(...)`.

`class Program { }` — all C# code lives inside a class. `Program` is the conventional name for the entry-point class.

`static void Main()` — the method the .NET runtime calls to start the program. `static` means it belongs to the class, not an instance. `void` means it returns nothing.

`Console.WriteLine(...)` — prints a line to the console (equivalent to Python's `print()` or C++'s `cout`).

**CS lens:** C# compiles to CIL (Common Intermediate Language) bytecode, which the .NET Just-In-Time (JIT) compiler converts to native machine code at runtime. This is different from C++ (compiled directly to native code) and Python (interpreted). The JIT approach gives C# near-native performance while still being portable across operating systems.

## Fundamental Types

```csharp
using System;

class Program
{
    static void Main()
    {
        int age = 28;
        double temperature = 36.6;
        bool isActive = true;
        string name = "Alice";
        char grade = 'A';

        Console.WriteLine(age);
        Console.WriteLine(temperature);
        Console.WriteLine(isActive);
        Console.WriteLine(name);
        Console.WriteLine(grade);
    }
}
```

```output
28
36.6
True
Alice
A
```

`int` — 32-bit signed integer.
`double` — 64-bit floating-point.
`bool` — `true` or `false`. Prints as `True` or `False` (note the capital).
`string` — a sequence of characters. In C#, `string` is an alias for `System.String`, which is a full class.
`char` — a single Unicode character.

`string` is a reference type (lives on the heap), while `int`, `double`, `bool`, and `char` are value types (live on the stack). For now: value types copy on assignment; reference types share the underlying object.

## var — Type Inference

```csharp
using System;

class Program
{
    static void Main()
    {
        var count = 10;
        var message = "Hello";
        var price = 9.99;

        Console.WriteLine(count.GetType().Name);
        Console.WriteLine(message.GetType().Name);
        Console.WriteLine(price.GetType().Name);
    }
}
```

```output
Int32
String
Double
```

`var` lets the compiler infer the type from the initialiser. The type is still fixed at compile time — `count` is permanently an `Int32`. This is not dynamic typing; it is type inference. `var` is useful when the type is obvious from the right-hand side.

```check
`var count = 5;` then `count = "five";`. What happens?
- [x] A compile error: `var` made `count` an `int`, and an `int` can't hold a string :: `var` asks the compiler to work out the type; the type is still fixed.
- [ ] `count` becomes a string :: That's how JavaScript behaves, not C#.
- [ ] It compiles, then throws when run :: The compiler catches it first.
```

```check
What is `7 / 2` in C#, and `7 / 2.0`?
- [ ] `3.5` and `3.5` :: The first is integer division.
- [x] `3` and `3.5`: two `int`s divide as integers; one `double` makes it a floating-point division :: The same rule as Java and C++.
- [ ] `4` and `3.5` :: Integer division truncates; it never rounds up.
```

## Writing Methods

```csharp
using System;

class Program
{
    static int Add(int a, int b)
    {
        return a + b;
    }

    static string Greet(string name)
    {
        return $"Hello, {name}!";
    }

    static void Main()
    {
        Console.WriteLine(Add(3, 4));
        Console.WriteLine(Greet("Alice"));
        Console.WriteLine(Greet("Bob"));
    }
}
```

```output
7
Hello, Alice!
Hello, Bob!
```

`static int Add(int a, int b)` — a method that takes two `int` parameters and returns an `int`. In C#, the return type comes before the method name (like C++).

`$"Hello, {name}!"` — a **string interpolation** expression. The `$` prefix enables `{expression}` inside the string literal (similar to Python f-strings).

## Challenge: fahrenheit_to_celsius

Write two methods:

- `static double FahrenheitToCelsius(double f)`: `(f - 32) * 5 / 9`.
- `static double CelsiusToFahrenheit(double c)`: `c * 9 / 5 + 32`.

Nothing can be colder than absolute zero: -459.67 °F, which is -273.15 °C. Below that, throw `ArgumentOutOfRangeException`. (Exactly absolute zero is allowed.)

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check the input first: `if (f < -459.67) throw new ArgumentOutOfRangeException(nameof(f));`.
---
The parameters are `double`, so `(f - 32) * 5 / 9` is floating-point division; with `int` parameters, `5 / 9` would be 0.
---
`CelsiusToFahrenheit` is the same shape with `-273.15` and `c * 9 / 5 + 32`.
```

```challenge
static double FahrenheitToCelsius(double f)
{
    // TODO
    throw new NotImplementedException();
}

static double CelsiusToFahrenheit(double c)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert Math.Abs(FahrenheitToCelsius(32)) < 1e-9 && Math.Abs(FahrenheitToCelsius(212) - 100) < 1e-9 && Math.Abs(FahrenheitToCelsius(-40) + 40) < 1e-9
assert Math.Abs(FahrenheitToCelsius(98.6) - 37) < 1e-9 && Math.Abs(FahrenheitToCelsius(50.5) - 10.277777777777779) < 1e-9
assert Math.Abs(CelsiusToFahrenheit(100) - 212) < 1e-9 && Math.Abs(CelsiusToFahrenheit(37.5) - 99.5) < 1e-9 && Math.Abs(CelsiusToFahrenheit(FahrenheitToCelsius(71.3)) - 71.3) < 1e-9
assert Throws<ArgumentOutOfRangeException>(() => FahrenheitToCelsius(-460)) && Throws<ArgumentOutOfRangeException>(() => CelsiusToFahrenheit(-273.2))
assert Math.Abs(FahrenheitToCelsius(-459.67) + 273.15) < 1e-9 && Math.Abs(CelsiusToFahrenheit(-273.15) + 459.67) < 1e-9
```

```solution
static double FahrenheitToCelsius(double f)
{
    if (f < -459.67) throw new ArgumentOutOfRangeException(nameof(f), "below absolute zero");
    return (f - 32) * 5 / 9;
}

static double CelsiusToFahrenheit(double c)
{
    if (c < -273.15) throw new ArgumentOutOfRangeException(nameof(c), "below absolute zero");
    return c * 9 / 5 + 32;
}
```

## Challenge: time_math

Integer division and remainder are the tools for splitting units; `long` is the tool when an `int` is too small. Write:

- `static string FormatDuration(int totalSeconds)`: hours, minutes and seconds as `"h:mm:ss"`. Minutes and seconds always have two digits, hours as many as needed: 3723 → `"1:02:03"`, 59 → `"0:00:59"`, 90000 → `"25:00:00"`. A negative number throws `ArgumentOutOfRangeException`.
- `static long SecondsInYears(int years)`: `years * 365 * 24 * 60 * 60`. A hundred years is 3,153,600,000 seconds, more than an `int` can hold (2,147,483,647), and `int * int` overflows silently before you ever store the result. A negative number of years throws too.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`totalSeconds / 3600` gives the hours; `totalSeconds % 3600 / 60` the minutes; `totalSeconds % 60` the seconds.
---
Format with an interpolated string: `$"{hours}:{minutes:D2}:{seconds:D2}"`. `D2` pads with a zero.
---
Make the first operand a `long` so the whole multiplication happens in 64 bits: `(long)years * 365 * 24 * 60 * 60`.
```

```challenge
static string FormatDuration(int totalSeconds)
{
    // TODO
    throw new NotImplementedException();
}

static long SecondsInYears(int years)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert FormatDuration(3723) == "1:02:03" && FormatDuration(59) == "0:00:59" && FormatDuration(0) == "0:00:00"
assert FormatDuration(90000) == "25:00:00" && FormatDuration(3599) == "0:59:59" && FormatDuration(3600) == "1:00:00"
assert Throws<ArgumentOutOfRangeException>(() => FormatDuration(-1))
assert SecondsInYears(1) == 31536000 && SecondsInYears(0) == 0
assert SecondsInYears(100) == 3153600000L && SecondsInYears(1000) == 31536000000L && Throws<ArgumentOutOfRangeException>(() => SecondsInYears(-2))
```

```solution
static string FormatDuration(int totalSeconds)
{
    if (totalSeconds < 0) throw new ArgumentOutOfRangeException(nameof(totalSeconds));
    int hours = totalSeconds / 3600;
    int minutes = totalSeconds % 3600 / 60;
    int seconds = totalSeconds % 60;
    return $"{hours}:{minutes:D2}:{seconds:D2}";
}

static long SecondsInYears(int years)
{
    if (years < 0) throw new ArgumentOutOfRangeException(nameof(years));
    return (long)years * 365 * 24 * 60 * 60;
}
```

## Challenge: money_rounding

Money is `decimal` in C#, never `double`: `0.1 + 0.2` is `0.30000000000000004` as a double, but exactly `0.3m` as a decimal. Write `static decimal ApplyDiscount(decimal price, int percent)`:

- Throw `ArgumentOutOfRangeException` if `price` is negative or `percent` is outside 0 to 100.
- Return the discounted price, rounded to whole cents with halves rounded **away from zero**: 0.025 becomes 0.03.

That last rule matters: `Math.Round` by default uses "banker's rounding", which rounds halves to the nearest even digit, so `Math.Round(0.025m, 2)` is `0.02`. Ask for `MidpointRounding.AwayFromZero` explicitly.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Keep everything in `decimal`: `price * (100 - percent) / 100m`.
---
`Math.Round(value, 2, MidpointRounding.AwayFromZero)` rounds to cents the way shops do.
---
Validate both arguments first: `if (price < 0 || percent < 0 || percent > 100) throw new ArgumentOutOfRangeException();`.
```

```challenge
static decimal ApplyDiscount(decimal price, int percent)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert ApplyDiscount(19.99m, 10) == 17.99m && ApplyDiscount(100m, 25) == 75m
assert ApplyDiscount(0.05m, 50) == 0.03m && ApplyDiscount(2.50m, 1) == 2.48m
assert ApplyDiscount(100m, 0) == 100m && ApplyDiscount(100m, 100) == 0m && ApplyDiscount(0m, 30) == 0m
assert Throws<ArgumentOutOfRangeException>(() => ApplyDiscount(10m, 101)) && Throws<ArgumentOutOfRangeException>(() => ApplyDiscount(10m, -5)) && Throws<ArgumentOutOfRangeException>(() => ApplyDiscount(-1m, 10))
assert ApplyDiscount(0.30m, 0) == 0.1m + 0.2m && ApplyDiscount(33.33m, 33) == 22.33m
```

```solution
static decimal ApplyDiscount(decimal price, int percent)
{
    if (price < 0 || percent < 0 || percent > 100) throw new ArgumentOutOfRangeException();
    decimal discounted = price * (100 - percent) / 100m;
    return Math.Round(discounted, 2, MidpointRounding.AwayFromZero);
}
```
