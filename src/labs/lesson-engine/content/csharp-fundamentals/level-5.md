---
series: csharp-fundamentals
level: 5
title: Value Types vs Reference Types
lang: csharp
---

# Value Types vs Reference Types

Level 0 mentioned, in passing, that `int`/`double`/`bool`/`char` are **value types** and `string` is a **reference type** — stated, not proven. This lesson proves it directly, with real, contrasting behavior, because the difference determines what happens every single time a value is assigned, copied, or passed into a method for the rest of this course.

## Assigning a Value Type Copies It

```csharp
using System;

class Program
{
    static void Main()
    {
        int x = 5;
        int y = x;
        y = 10;

        Console.WriteLine(x);
        Console.WriteLine(y);
    }
}
```

```output
5
10
```

`int y = x;` — copies the value `5` into `y`. From this line on, `x` and `y` are two completely independent `int`s that just happen to currently hold the same number.
`y = 10;` — changes only `y`. `x` was never connected to `y` in any way beyond that one initial copy — proven directly: `x` still reads `5`.

Every type built into C# so far except `string` — `int`, `double`, `bool`, `char` — behaves exactly this way.

## A struct Is Also a Value Type

```csharp
using System;

struct Point
{
    public int X;
    public int Y;
}

class Program
{
    static void Main()
    {
        Point p1 = new Point();
        p1.X = 1;
        p1.Y = 2;

        Point p2 = p1;
        p2.X = 99;

        Console.WriteLine(p1.X);
        Console.WriteLine(p2.X);
    }
}
```

```output
1
99
```

`struct Point { ... }` — declared exactly like a `class` (Level 7 covers classes properly; a `struct` uses identical field syntax), but `struct` instead of `class` changes something fundamental: `Point` is a value type.

`Point p2 = p1;` — copies **every field** of `p1` into a brand-new, independent `Point`. `p2` is not "another name for the same `Point`" — it is a genuinely separate copy, down to each individual field.

`p2.X = 99;` — changes only `p2`'s copy. `p1.X` is completely unaffected, still `1` — the direct, structural reason a `struct` behaves like `int` and not like the reference types below.

## A class Is a Reference Type

```csharp
using System;

class Box
{
    public int Value;
}

class Program
{
    static void Main()
    {
        Box b1 = new Box();
        b1.Value = 1;

        Box b2 = b1;
        b2.Value = 99;

        Console.WriteLine(b1.Value);
        Console.WriteLine(b2.Value);
    }
}
```

```output
99
99
```

`Box b2 = b1;` — this time, `b2` does **not** get its own independent copy. It gets a copy of the **reference** — the "which object is this" address — pointing at the exact same `Box` object `b1` already points at. `b1` and `b2` are two different variable names for one single, shared object.

`b2.Value = 99;` — changes the one, shared `Box` object. Reading `b1.Value` afterward reads `99` too, because `b1` and `b2` were never two separate objects to begin with — proven directly: both lines print `99`.

**CS lens:** This distinction is called **value semantics vs. reference semantics** — a value type's variable directly holds its data; a reference type's variable holds a pointer to data that lives somewhere else (the managed heap), and assignment only ever copies the pointer, never the data it points to.

## The Same Rule Applies to Method Parameters

```csharp
using System;

struct Point
{
    public int X;
    public int Y;
}

class Program
{
    static void ModifyStruct(Point p)
    {
        p.X = 999;
    }

    static void Main()
    {
        Point p1 = new Point();
        p1.X = 1;

        ModifyStruct(p1);
        Console.WriteLine(p1.X);
    }
}
```

```output
1
```

`ModifyStruct(p1)` — passes `p1` into the method. Because `Point` is a value type, `p` inside `ModifyStruct` is a completely independent copy of `p1` — the same copying behavior as a plain assignment. `p.X = 999;` changes only that local copy; `p1.X`, back in `Main`, is untouched.

```csharp
using System;

class Box
{
    public int Value;
}

class Program
{
    static void ModifyClass(Box b)
    {
        b.Value = 999;
    }

    static void Main()
    {
        Box b1 = new Box();
        b1.Value = 1;

        ModifyClass(b1);
        Console.WriteLine(b1.Value);
    }
}
```

```output
999
```

`ModifyClass(b1)` — passes `b1` into the method. Because `Box` is a reference type, `b` inside `ModifyClass` is a copy of the *reference*, still pointing at the exact same object `b1` points at. `b.Value = 999;` changes the one, shared object — `b1.Value`, back in `Main`, reads `999` too.

**SE lens:** This is a real, common source of confusion, worth stating precisely: C# always passes arguments *by value* — but for a reference type, the value being copied is the reference itself, not the object. This is different from languages with a real, separate "pass by reference" mechanism (C#'s own `ref` keyword is that separate mechanism, letting a method modify the caller's actual variable — out of scope here, but worth knowing the name exists).

```check
`struct P { public int X; }` then `P a = new P(); P b = a; b.X = 5;`. What is `a.X`?
- [x] 0: assigning a struct copies it, so `b` is a separate value :: Change `struct` to `class` and the answer becomes 5.
- [ ] 5 :: That's what a class (a reference type) would do.
- [ ] It doesn't compile :: Struct assignment is allowed.
```

```check
A method receives a `Wallet` (a class) and does `wallet = new Wallet();`. What does the caller see?
- [ ] The caller's variable now points to the new wallet :: The method only changed its own copy of the reference.
- [x] Nothing changes for the caller: the parameter is a copy of the reference, and pointing it somewhere else doesn't move the caller's :: Changing a field (`wallet.Balance = 0`) would be visible, because both references reach the same object.
- [ ] A compile error :: Parameters can be reassigned.
```

## Where This Matters

`int`, `double`, `bool`, `char`, and any `struct` — copied on assignment and on every method call. `string`, arrays, and any `class` — a reference is copied; the underlying object is shared. Knowing which one a type is, without needing to test it, is exactly what distinguishes a *value type* from a *reference type* as vocabulary: every `struct` (including every built-in numeric type, which are all secretly structs under the hood) is a value type; every `class` is a reference type.

## Challenge: describe_type

See the difference between value and reference types by using both. The starter defines `struct Money` (a value type) and `class Wallet` (a reference type). Fill in the methods of `static class Bank`:

- `Deposit(Wallet wallet, decimal amount)`: add to the caller's wallet. Because `Wallet` is a class, changing a field through the parameter changes the caller's object.
- `WithTax(Money money, decimal rate)`: return a **new** `Money` with the amount multiplied by `1 + rate`, rounded to cents. Changing the `money` parameter alone would change only the method's copy, so it has to be returned.
- `Reset(Wallet wallet)`: set the caller's balance to 0. Assigning `wallet = new Wallet()` would only re-point the method's own copy of the reference.
- `Copy(Wallet wallet)`: a new, independent `Wallet` with the same balance.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`wallet.Balance += amount;` changes the shared object.
---
For the struct, change the parameter and return it: `money.Amount = Math.Round(money.Amount * (1 + rate), 2, MidpointRounding.AwayFromZero); return money;`.
---
`Copy` creates the object: `return new Wallet { Balance = wallet.Balance };`.
```

```challenge
struct Money
{
    public decimal Amount;
}

class Wallet
{
    public decimal Balance;
}

static class Bank
{
    public static void Deposit(Wallet wallet, decimal amount) { throw new NotImplementedException(); }
    public static Money WithTax(Money money, decimal rate) { throw new NotImplementedException(); }
    public static void Reset(Wallet wallet) { throw new NotImplementedException(); }
    public static Wallet Copy(Wallet wallet) { throw new NotImplementedException(); }
}
```

```test
var wallet = new Wallet { Balance = 10m };
Bank.Deposit(wallet, 5.5m);
assert wallet.Balance == 15.5m
var price = new Money { Amount = 100m };
var taxed = Bank.WithTax(price, 0.2m);
assert taxed.Amount == 120m && price.Amount == 100m && Bank.WithTax(new Money { Amount = 9.99m }, 0.075m).Amount == 10.74m
var twin = Bank.Copy(wallet);
twin.Balance = 1m;
assert wallet.Balance == 15.5m && !ReferenceEquals(twin, wallet)
var alias = wallet;
Bank.Reset(wallet);
assert wallet.Balance == 0m && alias.Balance == 0m && twin.Balance == 1m
```

```solution
struct Money
{
    public decimal Amount;
}

class Wallet
{
    public decimal Balance;
}

static class Bank
{
    public static void Deposit(Wallet wallet, decimal amount)
    {
        wallet.Balance += amount;
    }

    public static Money WithTax(Money money, decimal rate)
    {
        money.Amount = Math.Round(money.Amount * (1 + rate), 2, MidpointRounding.AwayFromZero);
        return money;
    }

    public static void Reset(Wallet wallet)
    {
        wallet.Balance = 0m;
    }

    public static Wallet Copy(Wallet wallet)
    {
        return new Wallet { Balance = wallet.Balance };
    }
}
```

## Challenge: ref_and_out

`ref` and `out` let a method change the caller's variable itself, even for value types. Write:

- `static void Swap(ref int a, ref int b)`: exchange the two variables.
- `static bool TryParseCelsius(string text, out double celsius)`: read a temperature like `"21.5C"` or `"70F"` (spaces around it allowed, the unit in either case, a decimal point as the separator whatever the computer's language settings) and give it in Celsius. Fahrenheit converts with `(f - 32) * 5 / 9`. Anything else returns `false` with `celsius` set to 0. An `out` parameter must be assigned on every path.

That's the same shape as `int.TryParse`: no exceptions for input that is merely wrong.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Swap` uses a temporary, with `ref` on both parameters; the caller writes `Swap(ref x, ref y)`.
---
Trim, check the text isn't empty, then look at the last character: `char unit = char.ToUpperInvariant(text[text.Length - 1]);`.
---
Parse the rest with `double.TryParse(number, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out double value)`.
```

```challenge
static void Swap(ref int a, ref int b)
{
    // TODO
}

static bool TryParseCelsius(string text, out double celsius)
{
    // TODO
    celsius = 0;
    return false;
}
```

```test
int x = 1, y = 2;
Swap(ref x, ref y);
assert x == 2 && y == 1
assert TryParseCelsius("21.5C", out double a) && a == 21.5
assert TryParseCelsius(" 70f ", out double b) && Math.Abs(b - 21.111111111111111) < 1e-9 && TryParseCelsius("-40F", out double c) && c == -40
assert !TryParseCelsius("hot", out double d) && d == 0 && !TryParseCelsius("", out double e) && !TryParseCelsius("21.5K", out double f2) && !TryParseCelsius("C", out double g)
assert TryParseCelsius("0c", out double h) && h == 0 && !TryParseCelsius(null, out double i) && i == 0
```

```solution
static void Swap(ref int a, ref int b)
{
    int t = a;
    a = b;
    b = t;
}

static bool TryParseCelsius(string text, out double celsius)
{
    celsius = 0;
    if (text == null) return false;
    string trimmed = text.Trim();
    if (trimmed.Length < 2) return false;

    char unit = char.ToUpperInvariant(trimmed[trimmed.Length - 1]);
    string number = trimmed.Substring(0, trimmed.Length - 1);
    if (unit != 'C' && unit != 'F') return false;
    if (!double.TryParse(number, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out double value)) return false;

    celsius = unit == 'C' ? value : (value - 32) * 5 / 9;
    return true;
}
```

## Challenge: copy_on_purpose

Arrays are reference types, so passing one to a method shares it. Sometimes that's what you want, sometimes not; write one of each:

- `static void DoubleInPlace(int[] values)`: double every element of the caller's array.
- `static int[] Doubled(int[] values)`: return a **new** array of doubled values, leaving the original alone.
- `static int[][] DeepCopy(int[][] rows)`: copy a jagged array so that changing the copy's inner arrays doesn't change the original. Copying only the outer array (a "shallow copy", like `rows.Clone()`) leaves both sharing the same inner arrays.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`DoubleInPlace` writes back by index: `values[i] *= 2;` (a `foreach` variable is a copy you can't assign to).
---
`Doubled`: `var result = new int[values.Length];` and fill it.
---
`DeepCopy`: a new outer array, and for each row a new inner array: `copy[r] = (int[])rows[r].Clone();`.
```

```challenge
static void DoubleInPlace(int[] values)
{
    // TODO
}

static int[] Doubled(int[] values)
{
    // TODO
    throw new NotImplementedException();
}

static int[][] DeepCopy(int[][] rows)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
int[] shared = { 1, 2, 3 };
DoubleInPlace(shared);
assert shared.SequenceEqual(new[] { 2, 4, 6 })
int[] original = { 5, -1 };
int[] doubled = Doubled(original);
assert doubled.SequenceEqual(new[] { 10, -2 }) && original.SequenceEqual(new[] { 5, -1 }) && !ReferenceEquals(doubled, original)
int[][] rows = { new[] { 1, 2 }, new[] { 3 } };
int[][] copy = DeepCopy(rows);
copy[0][0] = 99;
copy[1] = new[] { 7 };
assert rows[0][0] == 1 && rows[1][0] == 3 && copy[0][1] == 2 && copy.Length == 2
assert Doubled(new int[0]).Length == 0 && DeepCopy(new int[0][]).Length == 0
```

```solution
static void DoubleInPlace(int[] values)
{
    for (int i = 0; i < values.Length; i++) values[i] *= 2;
}

static int[] Doubled(int[] values)
{
    var result = new int[values.Length];
    for (int i = 0; i < values.Length; i++) result[i] = values[i] * 2;
    return result;
}

static int[][] DeepCopy(int[][] rows)
{
    var copy = new int[rows.Length][];
    for (int r = 0; r < rows.Length; r++) copy[r] = (int[])rows[r].Clone();
    return copy;
}
```
