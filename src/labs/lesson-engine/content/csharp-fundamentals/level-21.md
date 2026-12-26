---
series: csharp-fundamentals
level: 21
title: Operator Overloading
lang: csharp
---

# Operator Overloading

`+` has meant "add two numbers" and "concatenate two strings" throughout this entire course, silently working differently depending on the types involved. C# lets ordinary classes join that list: **operator overloading** defines what `+`, `==`, and other operators mean for a type you write yourself.

## Overloading +

```csharp
using System;

class Vector2
{
    public double X, Y;

    public Vector2(double x, double y)
    {
        X = x;
        Y = y;
    }

    public static Vector2 operator +(Vector2 a, Vector2 b)
    {
        return new Vector2(a.X + b.X, a.Y + b.Y);
    }

    public override string ToString()
    {
        return "(" + X + ", " + Y + ")";
    }
}

class Program
{
    static void Main()
    {
        var v1 = new Vector2(1, 2);
        var v2 = new Vector2(3, 4);
        var v3 = v1 + v2;

        Console.WriteLine(v3);
    }
}
```

```text
(4, 6)
```

`public static Vector2 operator +(Vector2 a, Vector2 b)` — defines what `+` means between two `Vector2`s. Always `static`, always takes the operands as parameters, always named `operator` followed by the symbol itself.

`v1 + v2` — with the overload in place, this reads exactly like adding two numbers, and really does call the method above, returning a genuinely new `Vector2(4, 6)`.

`public override string ToString()` — **overrides** a method every class already has, inherited from `object` (every class in C# ultimately inherits from `object`, whether written explicitly or not). `Console.WriteLine(v3)` calls `v3.ToString()` internally to decide what to print — overriding it is what turns the default, unhelpful printout into `"(4, 6)"`.

**CS lens:** Operator overloading doesn't add new operators to C# — it only lets a type define what an *existing* operator means for its own instances. `Vector2 + Vector2` is legal only because `Vector2` itself defined it; `Vector2 + string` would still be a compile error, since no `operator +` matching that combination exists.

```check
You overload `operator ==` for a class. What else does the compiler insist on?
- [x] `operator !=` as well; and you should override `Equals` and `GetHashCode` to agree with it :: Otherwise `==`, `Equals`, dictionaries and hash sets each give a different answer.
- [ ] Nothing: `==` stands alone :: The compiler refuses `==` without `!=`.
- [ ] `operator <` and `operator >` :: Those come in a pair too, but `==` doesn't require them.
```

```check
Two objects are equal by your `Equals`, but their `GetHashCode` values differ. What goes wrong?
- [ ] Nothing, as long as `Equals` is right :: Hash-based collections look at the hash first.
- [x] A `HashSet` or `Dictionary` can hold both as separate entries, or fail to find one using the other :: Equal objects must have equal hash codes.
- [ ] `Equals` starts returning false :: `Equals` is unaffected; the collections are what break.
```

## Overloading == Correctly

```csharp
using System;

class Money
{
    public int Cents;

    public Money(int cents) { Cents = cents; }

    public static bool operator ==(Money a, Money b)
    {
        return a.Cents == b.Cents;
    }

    public static bool operator !=(Money a, Money b)
    {
        return !(a == b);
    }

    public override bool Equals(object obj)
    {
        if (obj is Money m) return this.Cents == m.Cents;
        return false;
    }

    public override int GetHashCode()
    {
        return Cents.GetHashCode();
    }
}

class Program
{
    static void Main()
    {
        var m1 = new Money(150);
        var m2 = new Money(150);
        var m3 = new Money(200);

        Console.WriteLine(m1 == m2);
        Console.WriteLine(m1 == m3);
        Console.WriteLine(m1 != m3);
    }
}
```

```output
True
False
True
```

`public static bool operator ==(Money a, Money b)` — without this, `Money` is a `class` (Level 5's own reference type rules), and `==` would compare *identity* — whether `a` and `b` are literally the same object — not whether their `Cents` match. Overloading `==` here makes `m1 == m2` compare contents instead, the same way `string`'s own `==` already does (Level 4).

`public static bool operator !=(Money a, Money b)` — C# requires `==` and `!=` to be overloaded **together**, as a real, enforced pair; defining one without the other is a compile error.

`public override bool Equals(object obj)` / `public override int GetHashCode()` — real .NET conventions expect any type overloading `==` to also override these two, kept consistent with it — `Dictionary<Money, ...>` and LINQ's own equality-based operators (like `Distinct()`) use `Equals`/`GetHashCode`, not `==`, internally.

**SE lens:** Operator overloading is genuinely useful for types that represent a real value — a vector, a currency amount, a complex number — where `+`/`==` have an obvious, unambiguous mathematical meaning. Overloading `+` on a type where "adding two of them" isn't actually obvious is a real, common misuse — the operator should read naturally, not require a comment explaining what it secretly does.

## Challenge: fraction_add

Write an immutable `Fraction` class that always keeps itself in lowest terms:

- A constructor `Fraction(int numerator, int denominator)`. A zero denominator throws `DivideByZeroException`. The sign always moves to the top (`3/-6` is stored as `-1/2`) and the fraction is reduced by the greatest common divisor (`6/8` becomes `3/4`; `0/5` becomes `0/1`).
- Get-only `Numerator` and `Denominator`.
- Operators `+`, `-` and `*`, each returning a new `Fraction`.
- `ToString()`: `"3/4"`, or just `"2"` when the denominator is 1.

Because the constructor normalises, every operator can build its result with `new Fraction(...)` and get reduction for free: 1/2 + 1/4 is 6/8, which the constructor turns into 3/4.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Fix the sign first: `if (denominator < 0) { numerator = -numerator; denominator = -denominator; }`.
---
Euclid's algorithm: `while (b != 0) (a, b) = (b, a % b); return a;`. Use it on `Math.Abs(numerator)` and `denominator`, then divide both by the result. For a numerator of 0 it returns the denominator, giving 0/1.
---
`a/b + c/d = (a·d + c·b) / (b·d)`; `a/b − c/d = (a·d − c·b) / (b·d)`; `a/b × c/d = (a·c) / (b·d)`.
```

```challenge
class Fraction
{
    public Fraction(int numerator, int denominator)
    {
        // TODO: refuse 0, move the sign to the top, reduce
        Numerator = numerator;
        Denominator = denominator;
    }

    public int Numerator { get; }
    public int Denominator { get; }

    public static Fraction operator +(Fraction a, Fraction b) => throw new NotImplementedException();
    public static Fraction operator -(Fraction a, Fraction b) => throw new NotImplementedException();
    public static Fraction operator *(Fraction a, Fraction b) => throw new NotImplementedException();

    // TODO: override ToString: "3/4", or just "2" when the denominator is 1
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert (new Fraction(1, 2) + new Fraction(1, 4)).ToString() == "3/4" && (new Fraction(1, 3) + new Fraction(2, 3)).ToString() == "1"
assert new Fraction(6, 8).Numerator == 3 && new Fraction(6, 8).Denominator == 4 && new Fraction(3, -6).ToString() == "-1/2" && new Fraction(0, 5).ToString() == "0"
assert (new Fraction(1, 2) - new Fraction(3, 4)).ToString() == "-1/4" && (new Fraction(2, 3) * new Fraction(9, 4)).ToString() == "3/2"
assert new Fraction(-1, -2).ToString() == "1/2" && (new Fraction(1, 2) * new Fraction(0, 1)).ToString() == "0" && new Fraction(0, -3).Denominator == 1
assert Throws<DivideByZeroException>(() => new Fraction(1, 0))
```

```solution
class Fraction
{
    public Fraction(int numerator, int denominator)
    {
        if (denominator == 0) throw new DivideByZeroException("denominator is zero");
        if (denominator < 0)
        {
            numerator = -numerator;
            denominator = -denominator;
        }
        int g = Gcd(Math.Abs(numerator), denominator);
        Numerator = numerator / g;
        Denominator = denominator / g;
    }

    public int Numerator { get; }
    public int Denominator { get; }

    private static int Gcd(int a, int b)
    {
        while (b != 0)
        {
            (a, b) = (b, a % b);
        }
        return a;
    }

    public static Fraction operator +(Fraction a, Fraction b) =>
        new Fraction(a.Numerator * b.Denominator + b.Numerator * a.Denominator, a.Denominator * b.Denominator);

    public static Fraction operator -(Fraction a, Fraction b) =>
        new Fraction(a.Numerator * b.Denominator - b.Numerator * a.Denominator, a.Denominator * b.Denominator);

    public static Fraction operator *(Fraction a, Fraction b) =>
        new Fraction(a.Numerator * b.Numerator, a.Denominator * b.Denominator);

    public override string ToString() => Denominator == 1 ? Numerator.ToString() : $"{Numerator}/{Denominator}";
}
```

## Challenge: money_equality

For a class, `==` normally asks "is this the very same object?". For money you want "is it the same amount in the same currency?". Write a `Money` class where every kind of equality agrees:

- A constructor `Money(decimal amount, string currency)`. A blank currency throws `ArgumentException`; store the currency in capitals (`"usd"` → `"USD"`). Get-only `Amount` and `Currency`.
- `operator ==` and `operator !=`: equal when amount and currency match. They must cope with null on either side: two nulls are equal; null and a real `Money` are not.
- `Equals(object)` and `GetHashCode()` overridden to agree with `==`, so a `HashSet<Money>` treats two equal amounts as one.
- `operator +`: adds two amounts of the same currency; different currencies throw `InvalidOperationException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
In `==`, deal with null before touching any property: `if (ReferenceEquals(a, b)) return true; if (a is null || b is null) return false;`. Writing `a == null` inside your own `operator ==` would call itself forever.
---
`public static bool operator !=(Money a, Money b) => !(a == b);` and `public override bool Equals(object obj) => obj is Money other && this == other;`.
---
`public override int GetHashCode() => HashCode.Combine(Amount, Currency);`. It combines the same fields `==` compares.
```

```challenge
class Money
{
    public Money(decimal amount, string currency)
    {
        // TODO: refuse a blank currency; store it in capitals
    }

    public decimal Amount { get; }
    public string Currency { get; }

    public static Money operator +(Money a, Money b) => throw new NotImplementedException();

    // TODO: operator ==, operator !=, Equals and GetHashCode
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
Money Usd(decimal a) => new Money(a, "USD");
bool Nulls() { Money a = null; Money b = null; return a == null && b == a && Usd(1m) != null && null != Usd(1m) && !(Usd(1m) == null); }
assert Usd(5m) == Usd(5m) && Usd(5m) == new Money(5m, "usd") && Usd(5m) != Usd(6m) && Usd(5m) != new Money(5m, "EUR")
assert Usd(5m).Equals(Usd(5m)) && !Usd(5m).Equals("5 USD") && !Usd(5m).Equals(null)
assert new HashSet<Money> { Usd(1m), Usd(1m), Usd(2m) }.Count == 2
assert (Usd(2m) + Usd(3m)) == Usd(5m) && Throws<InvalidOperationException>(() => { var x = Usd(1m) + new Money(1m, "EUR"); }) && Throws<ArgumentException>(() => new Money(1m, " "))
assert Nulls()
```

```solution
class Money
{
    public Money(decimal amount, string currency)
    {
        if (string.IsNullOrWhiteSpace(currency)) throw new ArgumentException("currency is required", nameof(currency));
        Amount = amount;
        Currency = currency.ToUpperInvariant();
    }

    public decimal Amount { get; }
    public string Currency { get; }

    public static Money operator +(Money a, Money b)
    {
        if (a.Currency != b.Currency) throw new InvalidOperationException($"Cannot add {a.Currency} to {b.Currency}");
        return new Money(a.Amount + b.Amount, a.Currency);
    }

    public static bool operator ==(Money a, Money b)
    {
        if (ReferenceEquals(a, b)) return true;
        if (a is null || b is null) return false;
        return a.Amount == b.Amount && a.Currency == b.Currency;
    }

    public static bool operator !=(Money a, Money b) => !(a == b);

    public override bool Equals(object obj) => obj is Money other && this == other;

    public override int GetHashCode() => HashCode.Combine(Amount, Currency);
}
```

## Challenge: vector_operators

Operators make maths types read like maths. Write a `struct Vector2` (a value type, like `int`):

- A constructor `Vector2(double x, double y)`, get-only `X` and `Y`, and `Length` (`√(x² + y²)`).
- `a + b` and `a - b`, component by component.
- Unary minus, `-v`, which flips both components.
- Scaling **both ways round**: `v * 3` and `3 * v`. An operator's parameter order is fixed, so these are two separate operators.
- `static double Dot(Vector2 a, Vector2 b)`: `a.X·b.X + a.Y·b.Y`.

Because it's a struct, `var b = a;` copies the value; changing `b` later leaves `a` alone.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`public static Vector2 operator +(Vector2 a, Vector2 b) => new Vector2(a.X + b.X, a.Y + b.Y);`
---
Unary minus takes one parameter: `public static Vector2 operator -(Vector2 v) => new Vector2(-v.X, -v.Y);`.
---
Write `operator *(Vector2 v, double k)`, then make the other order reuse it: `public static Vector2 operator *(double k, Vector2 v) => v * k;`.
```

```challenge
struct Vector2
{
    public Vector2(double x, double y)
    {
        X = x;
        Y = y;
    }

    public double X { get; }
    public double Y { get; }

    public double Length => throw new NotImplementedException();

    public static Vector2 operator +(Vector2 a, Vector2 b) => throw new NotImplementedException();
    public static Vector2 operator -(Vector2 a, Vector2 b) => throw new NotImplementedException();
    public static Vector2 operator -(Vector2 v) => throw new NotImplementedException();
    public static Vector2 operator *(Vector2 v, double k) => throw new NotImplementedException();
    public static Vector2 operator *(double k, Vector2 v) => throw new NotImplementedException();

    public static double Dot(Vector2 a, Vector2 b) => throw new NotImplementedException();
}
```

```test
bool Is(Vector2 v, double x, double y) => Math.Abs(v.X - x) < 1e-9 && Math.Abs(v.Y - y) < 1e-9;
bool Value() { var a = new Vector2(1, 1); var b = a; b = b + new Vector2(1, 0); return Is(a, 1, 1) && Is(b, 2, 1); }
assert Is(new Vector2(1, 2) + new Vector2(3, 4), 4, 6) && Is(new Vector2(1, 2) - new Vector2(3, 5), -2, -3)
assert Is(new Vector2(1, -2) * 3, 3, -6) && Is(3 * new Vector2(1, -2), 3, -6) && Is(-new Vector2(1, -2), -1, 2)
assert new Vector2(3, 4).Length == 5 && new Vector2(0, 0).Length == 0 && Math.Abs(new Vector2(1, 1).Length - Math.Sqrt(2)) < 1e-12
assert Vector2.Dot(new Vector2(1, 2), new Vector2(3, 4)) == 11 && Vector2.Dot(new Vector2(1, 0), new Vector2(0, 1)) == 0
assert Value()
```

```solution
struct Vector2
{
    public Vector2(double x, double y)
    {
        X = x;
        Y = y;
    }

    public double X { get; }
    public double Y { get; }

    public double Length => Math.Sqrt(X * X + Y * Y);

    public static Vector2 operator +(Vector2 a, Vector2 b) => new Vector2(a.X + b.X, a.Y + b.Y);
    public static Vector2 operator -(Vector2 a, Vector2 b) => new Vector2(a.X - b.X, a.Y - b.Y);
    public static Vector2 operator -(Vector2 v) => new Vector2(-v.X, -v.Y);
    public static Vector2 operator *(Vector2 v, double k) => new Vector2(v.X * k, v.Y * k);
    public static Vector2 operator *(double k, Vector2 v) => v * k;

    public static double Dot(Vector2 a, Vector2 b) => a.X * b.X + a.Y * b.Y;
}
```
