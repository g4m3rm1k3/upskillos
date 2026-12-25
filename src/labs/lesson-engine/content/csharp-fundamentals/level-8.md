---
series: csharp-fundamentals
level: 8
title: Static Members, const & readonly
lang: csharp
---

# Static Members, const & readonly

`static void Main()` has been in every single example since Level 0, with `static` explained just enough to move on: "belongs to the class, not an instance." This lesson makes that precise, extends it to fields and other methods, and introduces two ways to make a value permanently unchangeable after it's set.

## static Fields Are Shared Across Every Instance

```csharp
using System;

class Counter
{
    public static int InstanceCount = 0;
    public int Id;

    public Counter()
    {
        InstanceCount++;
        Id = InstanceCount;
    }
}

class Program
{
    static void Main()
    {
        var c1 = new Counter();
        var c2 = new Counter();
        var c3 = new Counter();

        Console.WriteLine(c1.Id);
        Console.WriteLine(c2.Id);
        Console.WriteLine(c3.Id);
        Console.WriteLine(Counter.InstanceCount);
    }
}
```

```output
1
2
3
3
```

`public static int InstanceCount = 0;` — exactly **one** copy of `InstanceCount` exists, shared by every `Counter` object ever created — not one copy per instance, the way `Id` (an ordinary, non-`static` field) works.

`InstanceCount++;`, run inside the constructor — increments the one, shared value every time any `Counter` is built. `c1`, `c2`, `c3` are three separate objects, but all three constructor calls incremented the exact same `InstanceCount`.

`Counter.InstanceCount` — accessed through the **class name**, not through any one instance, because it doesn't belong to any single instance. Reading `c1.InstanceCount` would also work (C# permits it) but is misleading — it suggests `c1` has its own copy, which it does not.

**CS lens:** `static` fields live in one fixed location in memory for the entire lifetime of the program, allocated once when the class is first used — never per-object. This is the direct, mechanical reason `InstanceCount` genuinely is one shared counter and not three independent ones.

## static Methods

```csharp
using System;

class MathHelper
{
    public static int Square(int x)
    {
        return x * x;
    }
}

class Program
{
    static void Main()
    {
        Console.WriteLine(MathHelper.Square(5));
    }
}
```

```output
25
```

`public static int Square(int x)` — callable through the class name alone, `MathHelper.Square(5)`, with no `new MathHelper()` ever created. A `static` method has no access to any instance's fields, because it does not run "on" any particular instance — it only ever sees its own parameters and other `static` members.

**SE lens:** `Main` itself has been `static` since Level 0 for exactly this reason: the .NET runtime calls it before any object in your program exists yet — there is no instance for a non-`static` `Main` to run "on."

```check
`class Player { public static int Count; public Player() { Count++; } }`. After `new Player(); new Player(); new Player();`, what is `Player.Count`?
- [x] 3: there is one `Count` for the whole class, and every constructor call adds to it :: `static` means shared by every instance.
- [ ] 1: each player has its own count :: That would be an instance field, without `static`.
- [ ] 0: static fields can't be changed :: Static fields can change; `const` and `readonly` are what fix a value.
```

```check
Inside a `static` method, which of these can you use without an object?
- [ ] Instance fields of the same class :: There is no `this` in a static method, so there's no object to read them from.
- [x] Other static members, and the method's own parameters :: A static method belongs to the class, not to any one instance.
- [ ] Anything, as long as it's in the same class :: Instance members need an instance.
```

## const — A Compile-Time Constant

```csharp
using System;

class Config
{
    public const double Pi = 3.14159;
}

class Program
{
    static void Main()
    {
        Console.WriteLine(Config.Pi);
        double area = Config.Pi * 2 * 2;
        Console.WriteLine(area);
    }
}
```

```output
3.14159
12.56636
```

`public const double Pi = 3.14159;` — a value fixed at **compile time**. `const` is implicitly `static` — there is only ever one `Pi`, reached the same way as any other `static` member, through the class name.

A `const` must be assigned a literal value right where it's declared, and can never be reassigned anywhere, ever — not even inside a constructor.

## readonly — Fixed Once, at Construction Time

```csharp
using System;

class Account
{
    public readonly string AccountNumber;

    public Account(string number)
    {
        AccountNumber = number;
    }
}

class Program
{
    static void Main()
    {
        var a = new Account("ACC-001");
        Console.WriteLine(a.AccountNumber);
    }
}
```

```output
ACC-001
```

`public readonly string AccountNumber;` — unlike `const`, a `readonly` field is **not** shared — each `Account` object gets its own `AccountNumber`, set once, inside the constructor, and never changeable again after that.

**SE lens:** `const` and `readonly` solve related but different problems. `const Pi` is a value baked into the compiled program itself, identical for every single run — perfect for a true mathematical or configuration constant. `readonly AccountNumber` is set once *per object*, at the moment that specific object is constructed, from a value that isn't known until runtime (a different account number for every different `Account`) — `const` could never express this, since `const` requires the value to be known before the program even runs.

## Comparing the Three

A plain field (Level 7) can be read and written freely by any code with access to it, for the object's entire lifetime. A `readonly` field can be written only inside its own constructor, then never again. A `const` can never be written outside its own declaration, has exactly one shared value for the whole program, and that value must be knowable before the program ever runs.

## Challenge: format_currency

Write `static string FormatCurrency(decimal amount)` that formats money with a `const` symbol. Declare `private const string Symbol = "$";` beside the method and use it.

- Two decimal places and a comma between thousands: `1234.5m` → `"$1,234.50"`, `1234567.891m` → `"$1,234,567.89"`.
- A negative amount puts the minus sign before the symbol: `-1234.5m` → `"-$1,234.50"`, not `"$-1,234.50"`.

Format with the **invariant culture**: `ToString("N2")` alone uses the computer's own settings, so in Germany it gives `1.234,50`. Pass `System.Globalization.CultureInfo.InvariantCulture` to get the same result everywhere.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`Math.Abs(amount).ToString("N2", System.Globalization.CultureInfo.InvariantCulture)` gives the digits without a sign: `"1,234.50"`.
---
Then put the pieces together yourself: `amount < 0 ? "-" + Symbol + digits : Symbol + digits`.
---
`N2` means "number, 2 decimals, with group separators". `F2` would leave the commas out.
```

```challenge
private const string Symbol = "$";

static string FormatCurrency(decimal amount)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
assert FormatCurrency(1234.5m) == "$1,234.50" && FormatCurrency(0m) == "$0.00" && FormatCurrency(7m) == "$7.00"
assert FormatCurrency(1234567.891m) == "$1,234,567.89" && FormatCurrency(999.999m) == "$1,000.00"
assert FormatCurrency(-5m) == "-$5.00" && FormatCurrency(-1234.5m) == "-$1,234.50"
assert Symbol == "$" && typeof(Program).GetField("Symbol", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static).IsLiteral
```

```solution
private const string Symbol = "$";

static string FormatCurrency(decimal amount)
{
    string digits = Math.Abs(amount).ToString("N2", System.Globalization.CultureInfo.InvariantCulture);
    return amount < 0 ? "-" + Symbol + digits : Symbol + digits;
}
```

## Challenge: ticket_ids

Every ticket needs a unique number: 1, 2, 3, ... no matter which code creates it. That's a job for one counter shared by the whole class. Write a `Ticket` class:

- A private **static** counter of tickets issued so far.
- `public readonly int Id` and `public readonly string Holder`: set once in the constructor, never again.
- A constructor `Ticket(string holder)`. A null or blank holder throws `ArgumentException`; otherwise the ticket takes the next number.
- `public static int Issued`: how many tickets have been issued.

A refused ticket must not use up a number: check the holder **before** you advance the counter.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`private static int _issued;` is one integer for the whole class. Without `static` every ticket would get its own counter and every Id would be 1.
---
In the constructor: validate first, then `_issued++; Id = _issued;`. A `readonly` field can be assigned only in a constructor (or its initializer).
---
`public static int Issued => _issued;` exposes the count without letting anyone outside change it.
```

```challenge
class Ticket
{
    // TODO: a private static counter shared by every ticket

    public int Id;        // TODO: readonly, set once in the constructor
    public string Holder; // TODO: readonly

    public Ticket(string holder)
    {
        // TODO: refuse a blank holder, then take the next number
    }

    public static int Issued => 0; // TODO
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Consecutive() { var a = new Ticket("Ana"); var b = new Ticket("Bo"); return a.Id == 1 && b.Id == 2 && Ticket.Issued == 2 && a.Holder == "Ana"; }
bool Shared() { int before = Ticket.Issued; new Ticket("E"); new Ticket("F"); new Ticket("G"); return Ticket.Issued == before + 3; }
bool NoGapOnError() { var a = new Ticket("Cy"); Throws<ArgumentException>(() => new Ticket(" ")); var b = new Ticket("Di"); return b.Id == a.Id + 1; }
assert Consecutive()
assert Shared() && new Ticket("H").Id == Ticket.Issued
assert NoGapOnError() && Throws<ArgumentException>(() => new Ticket(null))
assert typeof(Ticket).GetField("Id").IsInitOnly && typeof(Ticket).GetField("Holder").IsInitOnly
```

```solution
class Ticket
{
    private static int _issued;

    public readonly int Id;
    public readonly string Holder;

    public Ticket(string holder)
    {
        if (string.IsNullOrWhiteSpace(holder)) throw new ArgumentException("holder is required", nameof(holder));
        _issued++;
        Id = _issued;
        Holder = holder;
    }

    public static int Issued => _issued;
}
```

## Challenge: circle_factory

`const` only works for values the compiler can write into the program: numbers, strings, booleans. A shared object, such as a ready-made circle of radius 1, has to be `static readonly`: created once, when the class is first used, and never replaced. Write a `Circle` class:

- `public readonly double Radius`, set by a constructor `Circle(double radius)`. Zero or negative throws `ArgumentOutOfRangeException`.
- `public double Area`: a computed property, `Math.PI * Radius * Radius`.
- Two **static factory methods**, which build a circle from other measurements: `Circle.FromDiameter(double diameter)` and `Circle.FromArea(double area)`.
- `public static readonly Circle Unit`: one shared circle of radius 1.

The factories should call the constructor, so its check covers them too.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`public static readonly Circle Unit = new Circle(1);` runs once. Every use of `Circle.Unit` is the same object.
---
`FromDiameter` is `return new Circle(diameter / 2);`. `FromArea` solves `area = π r²` for r: `new Circle(Math.Sqrt(area / Math.PI))`.
---
Because both go through `new Circle(...)`, `Circle.FromDiameter(-4)` throws without any extra code.
```

```challenge
class Circle
{
    public static Circle Unit => null; // TODO: a static readonly field holding one circle of radius 1

    public double Radius; // TODO: readonly

    public Circle(double radius)
    {
        // TODO: refuse zero or negative
    }

    public static Circle FromDiameter(double diameter)
    {
        throw new NotImplementedException();
    }

    public static Circle FromArea(double area)
    {
        throw new NotImplementedException();
    }

    public double Area => throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Near(double a, double b) => Math.Abs(a - b) < 1e-9;
assert new Circle(2).Radius == 2 && Near(new Circle(2).Area, 4 * Math.PI)
assert Circle.FromDiameter(10).Radius == 5 && Near(Circle.FromArea(Math.PI * 9).Radius, 3)
assert Circle.Unit.Radius == 1 && ReferenceEquals(Circle.Unit, Circle.Unit)
assert Throws<ArgumentOutOfRangeException>(() => new Circle(0)) && Throws<ArgumentOutOfRangeException>(() => Circle.FromDiameter(-4))
assert typeof(Circle).GetField("Radius").IsInitOnly && typeof(Circle).GetField("Unit").IsInitOnly && typeof(Circle).GetField("Unit").IsStatic
```

```solution
class Circle
{
    public static readonly Circle Unit = new Circle(1);

    public readonly double Radius;

    public Circle(double radius)
    {
        if (radius <= 0) throw new ArgumentOutOfRangeException(nameof(radius));
        Radius = radius;
    }

    public static Circle FromDiameter(double diameter)
    {
        return new Circle(diameter / 2);
    }

    public static Circle FromArea(double area)
    {
        return new Circle(Math.Sqrt(area / Math.PI));
    }

    public double Area => Math.PI * Radius * Radius;
}
```
