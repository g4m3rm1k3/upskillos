---
series: csharp-fundamentals
level: 7
title: Classes & Properties
lang: csharp
---

# Classes & Properties

A class in C# bundles data and behaviour together and controls access through the **access modifiers** from the previous lesson. C# adds **properties** — a cleaner alternative to manual getters and setters that look like fields but execute code on access. This lesson covers class creation, constructors, fields, properties, and the `new` keyword.

## Defining a Class

```csharp
using System;

class Rectangle
{
    public double Width;
    public double Height;

    public double Area()
    {
        return Width * Height;
    }

    public double Perimeter()
    {
        return 2 * (Width + Height);
    }
}

class Program
{
    static void Main()
    {
        Rectangle r = new Rectangle();
        r.Width = 5.0;
        r.Height = 3.0;

        Console.WriteLine(r.Area());
        Console.WriteLine(r.Perimeter());
    }
}
```

```output
15
16
```

`class Rectangle { ... }` — `public` here is the same access modifier from the previous lesson, now applied to a class's own fields and methods instead of the class declaration itself: `Width`/`Height`/`Area`/`Perimeter` are all reachable from `Program`, a completely different class.

`new Rectangle()` — creates a new instance of `Rectangle` on the heap and calls its constructor. The `new` keyword always allocates on the managed heap (C# handles memory with a garbage collector — you do not free objects manually).

`r.Area()` — calls the `Area` method on the `r` instance. Inside the method, `Width` and `Height` refer to `r.Width` and `r.Height`.

## Constructors

A constructor initialises an object when it is created with `new`:

```csharp
using System;

class Rectangle
{
    public double Width;
    public double Height;

    public Rectangle(double width, double height)
    {
        Width = width;
        Height = height;
    }

    public double Area() => Width * Height;
}

class Program
{
    static void Main()
    {
        Rectangle r = new Rectangle(5.0, 3.0);
        Console.WriteLine(r.Area());

        var unit = new Rectangle(1.0, 1.0);
        Console.WriteLine(unit.Area());
    }
}
```

```output
15
1
```

`public Rectangle(double width, double height)` — a constructor. Same name as the class, no return type.

`public double Area() => Width * Height;` — an **expression-bodied method**: shorthand for a method with a single `return` statement. `=>` replaces `{ return ...; }`.

`var unit = new Rectangle(1.0, 1.0)` — `var` infers the type as `Rectangle`. Equivalent to `Rectangle unit = new Rectangle(1.0, 1.0)`.

```check
A class has `public int Age;` and later the team needs to reject negative ages. Why would a property have been the better start?
- [x] Code that reads and writes `person.Age` keeps compiling when the property gains a check; turning a field into a property is a breaking change for compiled callers :: The calling syntax is the same, so the rule can be added later in one place.
- [ ] Fields can't hold negative numbers :: They can; nothing stops `Age = -5`.
- [ ] Properties are faster than fields :: A simple property is about as fast, but speed is not the reason.
```

```check
`public string Name { get; }` with no `set`. Where can `Name` be given a value?
- [ ] Nowhere: it is always null :: It can be set, just not everywhere.
- [x] Only in the constructor (or an initializer): after that it never changes :: A get-only auto-property is read-only once the object is built.
- [ ] Anywhere inside the class :: Ordinary methods can't assign a get-only property.
```

## Properties — Smarter Fields

Properties expose data with optional logic on read and write:

```csharp
using System;

class BankAccount
{
    private double _balance;

    public double Balance
    {
        get { return _balance; }
        private set
        {
            if (value < 0)
            {
                _balance = 0;
            }
            else
            {
                _balance = value;
            }
        }
    }

    public BankAccount(double initialBalance)
    {
        Balance = initialBalance;
    }

    public void Deposit(double amount)
    {
        if (amount > 0) Balance += amount;
    }

    public bool Withdraw(double amount)
    {
        if (amount <= 0 || amount > Balance) return false;
        Balance -= amount;
        return true;
    }
}

class Program
{
    static void Main()
    {
        var account = new BankAccount(100.0);
        account.Deposit(50.0);
        Console.WriteLine(account.Balance);
        Console.WriteLine(account.Withdraw(30.0));
        Console.WriteLine(account.Balance);
    }
}
```

```output
150
True
120
```

`private double _balance` — the backing field. By convention, private fields in C# use a leading underscore.

`public double Balance { get { ... } private set { ... } }` — a property. The `get` accessor runs when you read `account.Balance`. The `private set` accessor runs when code inside the class writes `Balance = value`.

`value` inside `set` — a special keyword that holds whatever was assigned to the property.

`private set` — the property can be read from anywhere (`public`) but only written from within the class (`private set`) — the same public/private vocabulary from the previous lesson, now controlling one accessor independently of the other.

**Out of scope for now:** a real `BankAccount` would reject a negative balance outright rather than silently clamping it to `0` — raising a real error on bad input is covered fully once exceptions have their own lesson.

## Auto-Properties

When no logic is needed in get/set, C# provides **auto-properties**:

```csharp
class Person
{
    public string Name { get; set; }
    public int Age { get; private set; }

    public Person(string name, int age)
    {
        Name = name;
        Age = age;
    }
}
```

`public string Name { get; set; }` — the compiler generates a hidden backing field. No logic, just store and retrieve.

`public int Age { get; private set; }` — can be read publicly but only set inside the class.

**SE lens:** Properties are preferred over public fields in C# because they maintain encapsulation: you can later add validation or computed logic to a property without changing any code that reads it, because the calling syntax does not change.

## Challenge: temperature_converter

Write a `Temperature` class that keeps one number, degrees Celsius, and shows it three ways:

- A constructor `Temperature(double celsius)`.
- `Celsius` (get and set). Setting anything below -273.15 (absolute zero) throws `ArgumentOutOfRangeException`.
- `Fahrenheit` (get and set): reading gives `Celsius * 9 / 5 + 32`; setting converts back and stores Celsius, so the same absolute-zero rule applies.
- `Kelvin` (get only): `Celsius + 273.15`.

Only one value is stored: `_celsius`. The other two are worked out each time they're read, so they can never disagree with it. And the constructor should go through the `Celsius` property, so a new temperature is checked just like a changed one.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The `Celsius` setter is where the rule lives: `if (value < -273.15) throw new ArgumentOutOfRangeException(nameof(value));` then `_celsius = value;`.
---
In the constructor write `Celsius = celsius;`, not `_celsius = celsius;`. Assigning the field directly skips the check, and `new Temperature(-300)` would be allowed.
---
`Fahrenheit`'s setter is `Celsius = (value - 32) * 5 / 9;`. Again through the property, so -500 °F is refused too. `Kelvin` is just `public double Kelvin => _celsius + 273.15;`.
```

```challenge
class Temperature
{
    private double _celsius;

    public Temperature(double celsius)
    {
        // TODO: store it through the Celsius property, so the check runs here too
    }

    public double Celsius
    {
        get { return _celsius; }
        set { _celsius = value; } // TODO: refuse anything below -273.15
    }

    public double Fahrenheit
    {
        get { throw new NotImplementedException(); }
        set { throw new NotImplementedException(); }
    }

    public double Kelvin => throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Near(double a, double b) => Math.Abs(a - b) < 1e-9;
bool SetF() { var t = new Temperature(0); t.Fahrenheit = 212; return Near(t.Celsius, 100) && Near(t.Fahrenheit, 212); }
assert Near(new Temperature(100).Celsius, 100) && Near(new Temperature(100).Fahrenheit, 212) && Near(new Temperature(-40).Fahrenheit, -40)
assert Near(new Temperature(0).Kelvin, 273.15) && Near(new Temperature(-273.15).Kelvin, 0) && Near(new Temperature(37).Fahrenheit, 98.6)
assert SetF()
assert Throws<ArgumentOutOfRangeException>(() => new Temperature(-300)) && Throws<ArgumentOutOfRangeException>(() => new Temperature(0).Celsius = -274)
assert Throws<ArgumentOutOfRangeException>(() => new Temperature(0).Fahrenheit = -500)
```

```solution
class Temperature
{
    private double _celsius;

    public Temperature(double celsius)
    {
        Celsius = celsius;
    }

    public double Celsius
    {
        get { return _celsius; }
        set
        {
            if (value < -273.15) throw new ArgumentOutOfRangeException(nameof(value), "below absolute zero");
            _celsius = value;
        }
    }

    public double Fahrenheit
    {
        get { return _celsius * 9 / 5 + 32; }
        set { Celsius = (value - 32) * 5 / 9; }
    }

    public double Kelvin => _celsius + 273.15;
}
```

## Challenge: bank_account

A balance that any code can overwrite is a bug waiting to happen: `account.Balance = 1000000m;`. Write a `BankAccount` class where only the class itself can change the money:

- A constructor `BankAccount(string owner)`. A null or blank owner throws `ArgumentException`; otherwise store it trimmed (`"  Ana "` becomes `"Ana"`).
- `Owner`: readable by anyone, never changed after construction.
- `Balance` (`decimal`, starts at 0): readable by anyone, settable only inside the class (`private set`).
- `void Deposit(decimal amount)`: adds it. Zero or negative throws `ArgumentOutOfRangeException`.
- `bool Withdraw(decimal amount)`: zero or negative throws `ArgumentOutOfRangeException`. More than the balance returns `false` and changes nothing; otherwise subtracts and returns `true`.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`public string Owner { get; }` can only be set in the constructor. `public decimal Balance { get; private set; }` can be read everywhere but set only in here.
---
Check the owner with `string.IsNullOrWhiteSpace(owner)`; it covers null, `""` and `"   "` in one call.
---
In `Withdraw`, decide before you touch the balance: `if (amount > Balance) return false;`, then `Balance -= amount; return true;`. Withdrawing exactly the whole balance is allowed.
```

```challenge
class BankAccount
{
    public BankAccount(string owner)
    {
        // TODO: refuse a blank owner; store it trimmed
    }

    public string Owner { get; set; }      // TODO: never changes after construction
    public decimal Balance { get; set; }   // TODO: only this class may change it

    public void Deposit(decimal amount)
    {
        // TODO
    }

    public bool Withdraw(decimal amount)
    {
        // TODO
        return false;
    }
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Flow() { var a = new BankAccount("  Ana "); a.Deposit(100m); a.Deposit(0.10m); bool ok = a.Withdraw(30m); return ok && a.Balance == 70.10m && a.Owner == "Ana"; }
bool Overdraw() { var a = new BankAccount("Bo"); a.Deposit(20m); return !a.Withdraw(20.01m) && a.Balance == 20m && a.Withdraw(20m) && a.Balance == 0m; }
assert Flow() && new BankAccount("Cy").Balance == 0m
assert Overdraw()
assert Throws<ArgumentException>(() => new BankAccount("   ")) && Throws<ArgumentException>(() => new BankAccount(null))
assert Throws<ArgumentOutOfRangeException>(() => new BankAccount("Cy").Deposit(0m)) && Throws<ArgumentOutOfRangeException>(() => new BankAccount("Cy").Withdraw(-5m))
assert typeof(BankAccount).GetProperty("Balance").SetMethod?.IsPublic != true && typeof(BankAccount).GetProperty("Owner").SetMethod?.IsPublic != true
```

```solution
class BankAccount
{
    public BankAccount(string owner)
    {
        if (string.IsNullOrWhiteSpace(owner)) throw new ArgumentException("owner is required", nameof(owner));
        Owner = owner.Trim();
    }

    public string Owner { get; }
    public decimal Balance { get; private set; }

    public void Deposit(decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        Balance += amount;
    }

    public bool Withdraw(decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount));
        if (amount > Balance) return false;
        Balance -= amount;
        return true;
    }
}
```

## Challenge: rectangle_properties

Write a `Rectangle` class whose size can change and whose measurements always keep up:

- A constructor `Rectangle(double width, double height)`.
- `Width` and `Height` (get and set). Zero or negative throws `ArgumentOutOfRangeException`, from the constructor too.
- `Area`, `Perimeter` and `IsSquare`: read-only, **computed** properties (no setter).

The trap: working out the area once in the constructor and storing it. Then `r.Width = 5;` leaves a stale area behind. A computed property (`public double Area => _width * _height;`) is recalculated every time it's read, so it can't go stale.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Give each of `Width` and `Height` a private backing field and a setter that checks `value <= 0` before storing.
---
Have the constructor assign `Width = width; Height = height;` so the setters' checks run.
---
`public double Perimeter => 2 * (_width + _height);` and `public bool IsSquare => _width == _height;`. An expression-bodied property has a getter and no setter.
```

```challenge
class Rectangle
{
    public Rectangle(double width, double height)
    {
        // TODO
    }

    public double Width { get; set; }   // TODO: refuse zero or negative
    public double Height { get; set; }  // TODO: refuse zero or negative

    public double Area => throw new NotImplementedException();
    public double Perimeter => throw new NotImplementedException();
    public bool IsSquare => throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Grows() { var r = new Rectangle(2, 3); r.Width = 5; return r.Area == 15 && r.Perimeter == 16; }
bool Squares() { var r = new Rectangle(4, 5); bool before = r.IsSquare; r.Height = 4; return !before && r.IsSquare; }
assert new Rectangle(2, 3).Area == 6 && new Rectangle(2, 3).Perimeter == 10 && new Rectangle(1.5, 2).Area == 3
assert Grows() && Squares()
assert Throws<ArgumentOutOfRangeException>(() => new Rectangle(0, 3)) && Throws<ArgumentOutOfRangeException>(() => new Rectangle(3, -1))
assert Throws<ArgumentOutOfRangeException>(() => new Rectangle(3, 3).Width = -2) && Throws<ArgumentOutOfRangeException>(() => new Rectangle(3, 3).Height = 0)
assert typeof(Rectangle).GetProperty("Area").SetMethod == null && typeof(Rectangle).GetProperty("IsSquare").SetMethod == null
```

```solution
class Rectangle
{
    private double _width;
    private double _height;

    public Rectangle(double width, double height)
    {
        Width = width;
        Height = height;
    }

    public double Width
    {
        get => _width;
        set
        {
            if (value <= 0) throw new ArgumentOutOfRangeException(nameof(value), "width must be positive");
            _width = value;
        }
    }

    public double Height
    {
        get => _height;
        set
        {
            if (value <= 0) throw new ArgumentOutOfRangeException(nameof(value), "height must be positive");
            _height = value;
        }
    }

    public double Area => _width * _height;
    public double Perimeter => 2 * (_width + _height);
    public bool IsSquare => _width == _height;
}
```
