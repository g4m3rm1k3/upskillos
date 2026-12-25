---
series: csharp-fundamentals
level: 6
title: Access Modifiers & Namespaces
lang: csharp
---

# Access Modifiers & Namespaces

`using System;` has appeared at the top of every single example so far, and `public`/`private` have already been used on class members without ever being properly named. This lesson defines both directly: **access modifiers** control who can see a piece of code, and **namespaces** organize code so two unrelated pieces can share a name without colliding.

## public and private

```csharp
using System;

class Account
{
    public string Owner;
    private double _balance;

    public Account(string owner, double balance)
    {
        Owner = owner;
        _balance = balance;
    }

    public double GetBalance()
    {
        return _balance;
    }
}

class Program
{
    static void Main()
    {
        Account a = new Account("Alice", 100.0);
        Console.WriteLine(a.Owner);
        Console.WriteLine(a.GetBalance());
    }
}
```

```output
Alice
100
```

`public string Owner;` — reachable from any code, anywhere, including `Program`, a completely different class. `a.Owner` reads it directly.

`private double _balance;` — reachable only from inside `Account` itself. `Program` cannot write `a._balance` — that line would fail to compile. The only way `Program` can ever learn the balance is through `GetBalance()`, a `public` method `Account` itself chose to expose.

**SE lens:** This is the real, concrete meaning of **encapsulation**: `Account` decides exactly what the outside world can see and touch. Making `_balance` `private` and exposing it only through a method means `Account` could later add validation, logging, or a completely different internal representation to `GetBalance()` without breaking any code that calls it — the same guarantee properties (a later lesson) build on top of this exact mechanism.

## The Default Is private

```csharp
class Widget
{
    int _count;

    void Reset()
    {
        _count = 0;
    }
}
```

`int _count;` and `void Reset()` — no modifier written at all. Inside a `class`, no modifier defaults to `private`. This has been true in every example since Level 0 — `Main` itself has always been `static void Main()`, never explicitly `private`, and has always been unreachable from outside its own class as a direct consequence.

## protected — Visible to Derived Classes Too

```csharp
using System;

class Base
{
    protected int protectedValue = 10;
    private int privateValue = 20;
}

class Derived : Base
{
    public int ReadProtected()
    {
        return protectedValue;
    }
}

class Program
{
    static void Main()
    {
        Derived d = new Derived();
        Console.WriteLine(d.ReadProtected());
    }
}
```

```output
10
```

**Out of scope for now:** `class Derived : Base` — one class extending another — gets its own full lesson soon; it's used here only to show what `protected` actually unlocks.

`protected int protectedValue = 10;` — invisible from outside the class hierarchy, exactly like `private`, but *visible* to `Derived` — proven directly: `ReadProtected()`, defined on `Derived`, reads `protectedValue` successfully. `privateValue`, by contrast, would not compile if `Derived` tried to read it — `private` means "this class only," full stop, with no exception for anything that extends it.

```check
A class member is declared with no access modifier: `int count;`. Who can use it?
- [x] Only code inside the same class: members are `private` by default :: Write the modifier anyway, so readers don't have to remember the rule.
- [ ] Anyone in the same project :: That's `internal`, the default for top-level classes, not for members.
- [ ] Anyone :: `public` must be written out.
```

```check
Which code can use a `protected` member?
- [ ] Only the class itself :: That's `private`.
- [x] The class itself and classes derived from it :: Unrelated classes, even in the same project, can't.
- [ ] Anything in the same namespace :: Namespaces don't grant access.
```

## Namespaces — Organizing Code, Avoiding Collisions

```csharp
namespace Shapes
{
    class Circle
    {
        public double Radius;
    }
}

namespace Program
{
    using Shapes;
    using System;

    class Runner
    {
        static void Main()
        {
            Circle c = new Circle();
            c.Radius = 5.0;
            Console.WriteLine(c.Radius);
        }
    }
}
```

```output
5
```

`namespace Shapes { ... }` — groups everything inside it under the name `Shapes`. `Circle`'s real, full name is actually `Shapes.Circle`, not just `Circle`.

`using Shapes;` — imports everything inside the `Shapes` namespace, so `Circle` can be written directly instead of the fully-qualified `Shapes.Circle`. This is the exact same mechanism as `using System;`, present since Level 0 — `System` is itself just a namespace, and `Console` is really `System.Console`.

**CS lens:** Namespaces exist specifically so two unrelated libraries can each define a class named, say, `Timer`, without conflicting — `Shapes.Circle` and some other, unrelated `Physics.Circle` can coexist in the same program, distinguished by their full names, even though both are informally just "Circle" to a reader who already knows which `using` is in effect.

## Challenge: can_access

C# has six access levels. Write `static bool CanAccess(string modifier, bool isSameClass, bool isDerivedClass, bool isSameAssembly)`: can code in that position use a member with that modifier? (An assembly is one compiled project, such as a `.dll`.)

| modifier | accessible from |
|---|---|
| `public` | anywhere |
| `private` | the same class |
| `protected` | the same class, or a derived class |
| `internal` | the same class, or anywhere in the same assembly |
| `protected internal` | the same class, a derived class, **or** the same assembly |
| `private protected` | the same class, or a derived class that is **also** in the same assembly |

An unknown modifier throws `ArgumentException`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A `switch` on the modifier string, one `case` per row, each returning one boolean expression.
---
`protected internal` is the union (`||`) of protected and internal; `private protected` is the intersection (`&&`) for derived classes.
---
`default: throw new ArgumentException($"Unknown modifier: {modifier}");`.
```

```challenge
static bool CanAccess(string modifier, bool isSameClass, bool isDerivedClass, bool isSameAssembly)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert CanAccess("public", false, false, false) && CanAccess("private", true, false, false) && !CanAccess("private", false, true, true)
assert CanAccess("protected", false, true, false) && !CanAccess("protected", false, false, true)
assert CanAccess("internal", false, false, true) && !CanAccess("internal", false, true, false)
assert CanAccess("protected internal", false, true, false) && CanAccess("protected internal", false, false, true) && !CanAccess("protected internal", false, false, false)
assert CanAccess("private protected", false, true, true) && !CanAccess("private protected", false, true, false) && !CanAccess("private protected", false, false, true) && CanAccess("private protected", true, false, false)
assert Throws<ArgumentException>(() => CanAccess("friend", true, true, true)) && Throws<ArgumentException>(() => CanAccess("Public", true, true, true))
```

```solution
static bool CanAccess(string modifier, bool isSameClass, bool isDerivedClass, bool isSameAssembly)
{
    switch (modifier)
    {
        case "public": return true;
        case "private": return isSameClass;
        case "protected": return isSameClass || isDerivedClass;
        case "internal": return isSameClass || isSameAssembly;
        case "protected internal": return isSameClass || isDerivedClass || isSameAssembly;
        case "private protected": return isSameClass || (isDerivedClass && isSameAssembly);
        default: throw new ArgumentException($"Unknown modifier: {modifier}");
    }
}
```

## Challenge: thermostat

`private` exists so a class can keep a promise. Write `class Thermostat` whose promise is: **the target temperature is always between its minimum and maximum**.

- `Thermostat(double min, double max)`: throws `ArgumentException` unless `min < max`; the target starts at `min`.
- `bool SetTarget(double value)`: sets the target and returns `true` if the value is in range (ends included); otherwise changes nothing and returns `false`.
- `double GetTarget()`.

All three fields (`min`, `max`, `target`) are `private`. The tests check that with reflection: if `target` were a public field, any code could set it to 500 and break the promise.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Fields: `private double min; private double max; private double target;` (or `readonly` for the two that never change).
---
In the constructor, validate before assigning: `if (min >= max) throw new ArgumentException("min must be below max");`.
---
`SetTarget`: `if (value < min || value > max) return false; target = value; return true;`.
```

```challenge
class Thermostat
{
    public Thermostat(double min, double max) { }
    public bool SetTarget(double value) { throw new NotImplementedException(); }
    public double GetTarget() { throw new NotImplementedException(); }
    // TODO: private fields
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
var t = new Thermostat(10, 30);
assert t.GetTarget() == 10 && t.SetTarget(21.5) && t.GetTarget() == 21.5
assert !t.SetTarget(31) && !t.SetTarget(9.99) && t.GetTarget() == 21.5 && t.SetTarget(30) && t.SetTarget(10)
assert Throws<ArgumentException>(() => new Thermostat(5, 5)) && Throws<ArgumentException>(() => new Thermostat(20, 10))
assert typeof(Thermostat).GetFields(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance).Length == 0
assert typeof(Thermostat).GetFields(System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance).Length >= 3
```

```solution
class Thermostat
{
    private readonly double min;
    private readonly double max;
    private double target;

    public Thermostat(double min, double max)
    {
        if (min >= max) throw new ArgumentException("min must be below max");
        this.min = min;
        this.max = max;
        target = min;
    }

    public bool SetTarget(double value)
    {
        if (value < min || value > max) return false;
        target = value;
        return true;
    }

    public double GetTarget()
    {
        return target;
    }
}
```

## Challenge: namespaces

Two teams both want a class called `Tax`. Namespaces let both exist. Write two namespaces, each with a `public static class Tax`:

- `Shop.Billing`: `public static decimal Vat(decimal net)`, 20% of `net`, rounded to cents (halves away from zero).
- `Shop.Shipping`: `public static decimal Duty(decimal value)`, 5% of `value` rounded to cents, but only when `value` is over `150m`; otherwise 0.

Callers tell them apart by the full name: `Shop.Billing.Tax.Vat(...)` and `Shop.Shipping.Tax.Duty(...)`. A namespace written `Shop.Billing` is the namespace `Billing` nested inside `Shop`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`namespace Shop.Billing { public static class Tax { ... } }`, and a second block for `Shop.Shipping`.
---
`Math.Round(net * 0.20m, 2, MidpointRounding.AwayFromZero)`. `Math` is found because the file starts with `using System;`.
---
`Duty`: `value > 150m ? Math.Round(value * 0.05m, 2, MidpointRounding.AwayFromZero) : 0m`.
```

```challenge
namespace Shop.Billing
{
    public static class Tax
    {
        public static decimal Vat(decimal net) { throw new NotImplementedException(); }
    }
}

namespace Shop.Shipping
{
    // TODO: a Tax class here too, with Duty(decimal value)
    public static class Tax
    {
        public static decimal Duty(decimal value) { throw new NotImplementedException(); }
    }
}
```

```test
assert Shop.Billing.Tax.Vat(100m) == 20m && Shop.Billing.Tax.Vat(10.05m) == 2.01m && Shop.Billing.Tax.Vat(0.025m) == 0.01m
assert Shop.Shipping.Tax.Duty(200m) == 10m && Shop.Shipping.Tax.Duty(150m) == 0m && Shop.Shipping.Tax.Duty(150.10m) == 7.51m
assert typeof(Shop.Billing.Tax).Namespace == "Shop.Billing" && typeof(Shop.Shipping.Tax).Namespace == "Shop.Shipping"
assert typeof(Shop.Billing.Tax).IsAbstract && typeof(Shop.Billing.Tax).IsSealed && typeof(Shop.Shipping.Tax).IsAbstract && typeof(Shop.Shipping.Tax).IsSealed
```

```solution
namespace Shop.Billing
{
    public static class Tax
    {
        public static decimal Vat(decimal net)
        {
            return Math.Round(net * 0.20m, 2, MidpointRounding.AwayFromZero);
        }
    }
}

namespace Shop.Shipping
{
    public static class Tax
    {
        public static decimal Duty(decimal value)
        {
            return value > 150m ? Math.Round(value * 0.05m, 2, MidpointRounding.AwayFromZero) : 0m;
        }
    }
}
```
