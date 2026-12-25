---
series: csharp-fundamentals
level: 11
title: Inheritance & Polymorphism
lang: csharp
---

# Inheritance & Polymorphism

Every class so far has stood alone. Real programs often have genuine "is a more specific kind of" relationships — a `Dog` really is a kind of `Animal`, sharing real behavior with every other animal while adding its own. **Inheritance** lets one class extend another, gaining everything the base class already has. **Polymorphism** — this lesson's second half — lets code written against the general `Animal` type automatically run the correct, specific behavior for whatever real animal it's actually holding.

## A Class Extending Another

```csharp
using System;

class Animal
{
    public string Name;

    public Animal(string name)
    {
        Name = name;
    }

    public void Describe()
    {
        Console.WriteLine(Name + " is an animal");
    }
}

class Dog : Animal
{
    public Dog(string name) : base(name) { }

    public void Bark()
    {
        Console.WriteLine(Name + " says Woof");
    }
}

class Program
{
    static void Main()
    {
        Dog d = new Dog("Rex");
        d.Describe();
        d.Bark();
    }
}
```

```output
Rex is an animal
Rex says Woof
```

`class Dog : Animal` — `Dog` **inherits** from `Animal`. Every `public` (or `protected`) member `Animal` has, `Dog` automatically has too — `d.Describe()` works even though `Dog` never wrote a `Describe` method itself.

`public Dog(string name) : base(name) { }` — `Dog`'s own constructor, forwarding `name` straight to `Animal`'s constructor via `: base(name)`. `Animal`'s constructor runs first, setting `Name`, before `Dog`'s own (empty) constructor body runs.

`Name`, used inside `Bark()` — `Dog` never declared its own `Name` field. It's using the one it inherited from `Animal` directly.

**CS lens:** `Animal` is called the **base class**; `Dog` is the **derived class**. Inheritance is a one-way relationship — `Dog` knows everything about `Animal`, but `Animal` has no idea `Dog` exists, and a plain `Animal` object could never call `Bark()`.

## virtual and override — Changing Inherited Behavior

```csharp
using System;

class Animal
{
    public virtual string Speak()
    {
        return "...";
    }
}

class Dog : Animal
{
    public override string Speak()
    {
        return "Woof";
    }
}

class Cat : Animal
{
    public override string Speak()
    {
        return "Meow";
    }
}

class Program
{
    static void Main()
    {
        Animal[] animals = { new Dog(), new Cat(), new Animal() };
        foreach (Animal a in animals)
        {
            Console.WriteLine(a.Speak());
        }
    }
}
```

```output
Woof
Meow
...
```

`public virtual string Speak()` — marks `Speak` as explicitly replaceable by a derived class.
`public override string Speak()` — `Dog` and `Cat` each provide their own real implementation.

`Animal[] animals = { new Dog(), new Cat(), new Animal() }` — an array of the *base* type, `Animal`, holding three genuinely different real objects.

`a.Speak()` inside the loop — `a`'s declared type is always `Animal`, for every single iteration, and yet three different real strings print. C# looks at what `a` **actually is** at runtime, not what type the variable is declared as, and calls that specific object's own `Speak()` — `Dog`'s, then `Cat`'s, then plain `Animal`'s own default.

**CS lens:** This is **polymorphism** — literally "many forms": one line of code, `a.Speak()`, produces different real behavior depending on the real object behind `a`. Without `virtual`/`override`, `Speak()` would resolve the same way for every element — whatever `Animal.Speak()` itself does — regardless of whether `a` really held a `Dog` or a `Cat`.

```check
`class Animal { public virtual string Sound() => "..."; }` and `class Dog : Animal { public override string Sound() => "Woof"; }`. What does `Animal a = new Dog(); a.Sound()` return?
- [x] `"Woof"`: a virtual call goes to the method of the object's real type :: That is polymorphism.
- [ ] `"..."`, because the variable's type is `Animal` :: That's what happens with `new` instead of `override`.
- [ ] It doesn't compile :: A `Dog` is an `Animal`, so the assignment is fine.
```

```check
If `Dog` declared `public new string Sound() => "Woof";` instead, what would `Animal a = new Dog(); a.Sound()` return?
- [ ] `"Woof"` :: `new` hides the method rather than overriding it.
- [x] `"..."`: `new` makes a separate method that's only used when the variable's type is `Dog` :: Hiding breaks polymorphism, which is why the compiler warns when you hide without saying `new`.
- [ ] It throws at runtime :: It runs fine, just not the way you'd expect.
```

## base — Calling the Parent's Own Implementation

```csharp
using System;

class Animal
{
    public virtual string Speak()
    {
        return "...";
    }
}

class Dog : Animal
{
    public override string Speak()
    {
        return base.Speak() + " then Woof";
    }
}

class Program
{
    static void Main()
    {
        Dog d = new Dog();
        Console.WriteLine(d.Speak());
    }
}
```

```output
... then Woof
```

`base.Speak()` — calls `Animal`'s own original `Speak()`, even from inside `Dog`'s `override`. An `override` doesn't have to fully replace the base behavior — it can extend it, running the base version first (or last) and adding to it.

## abstract Classes — a Base That Can Never Stand Alone

```csharp
using System;

abstract class Shape
{
    public abstract double Area();

    public void PrintArea()
    {
        Console.WriteLine("Area: " + Area());
    }
}

class Square : Shape
{
    private double _side;

    public Square(double side)
    {
        _side = side;
    }

    public override double Area()
    {
        return _side * _side;
    }
}

class Program
{
    static void Main()
    {
        Shape s = new Square(4);
        s.PrintArea();
    }
}
```

```output
Area: 16
```

`abstract class Shape` — cannot be instantiated with `new Shape()` directly — attempting it is a real compile error. `abstract` marks a class as existing only to be inherited from.

`public abstract double Area();` — no body at all, just a signature ending in `;`. Every non-abstract class that inherits from `Shape` **must** provide a real `Area()`, enforced by the compiler — `Square` supplies one; a class that forgot to would fail to compile.

`public void PrintArea() { ... Area() ... }` — an ordinary, fully-implemented method, calling the `abstract` one. `Shape` provides real, shared behavior (`PrintArea`) alongside a required, enforced gap (`Area`) every derived class must fill in — the mix is exactly what makes `abstract` different from an interface, which can never provide a default implementation for anything.

**SE lens:** `abstract` is the right choice specifically when a base type genuinely shouldn't exist on its own — "a shape, with no specific kind of shape" has no real `Area()` to compute, so `Shape` forbids ever creating one directly, while still sharing real code (`PrintArea`) across every concrete shape that does exist.

## Challenge: employee_pay

A payroll should treat every kind of employee the same way, while each kind works out its own pay. Write:

- `abstract class Employee` with a `protected` constructor `Employee(string name)` (blank throws `ArgumentException`), a get-only `Name`, and `public abstract decimal CalculatePay()`.
- `SalariedEmployee(string name, decimal annualSalary)`: pay is one month's share, `annualSalary / 12`, rounded to cents (`Math.Round(x, 2, MidpointRounding.AwayFromZero)`).
- `HourlyEmployee(string name, decimal hourlyRate, decimal hoursWorked)`: the first 40 hours at the normal rate; hours over 40 at 1.5 times the rate. 45 hours at 20 is 800 + 150 = 950.
- Both refuse a negative salary, rate or number of hours with `ArgumentOutOfRangeException`.
- `static class Payroll` with `public static decimal Total(List<Employee> staff)`, the sum of everyone's pay. It must not care which kind each employee is.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each derived constructor passes the name up: `public SalariedEmployee(string name, decimal annualSalary) : base(name) { ... }`. The base constructor checks the name, once, for every kind.
---
Overtime: `decimal regular = Math.Min(hoursWorked, 40); decimal overtime = hoursWorked - regular;` then `regular * rate + overtime * rate * 1.5m`.
---
`Total` is a plain loop calling `e.CalculatePay()`. The virtual call picks the right formula; no `if (e is HourlyEmployee)` needed.
```

```challenge
abstract class Employee
{
    protected Employee(string name)
    {
        // TODO: refuse a blank name
        Name = name;
    }

    public string Name { get; }

    public abstract decimal CalculatePay();
}

class SalariedEmployee : Employee
{
    public SalariedEmployee(string name, decimal annualSalary) : base(name)
    {
        // TODO
    }

    public override decimal CalculatePay()
    {
        throw new NotImplementedException();
    }
}

class HourlyEmployee : Employee
{
    public HourlyEmployee(string name, decimal hourlyRate, decimal hoursWorked) : base(name)
    {
        // TODO
    }

    public override decimal CalculatePay()
    {
        throw new NotImplementedException();
    }
}

static class Payroll
{
    public static decimal Total(List<Employee> staff)
    {
        throw new NotImplementedException();
    }
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert new SalariedEmployee("Ana", 60000m).CalculatePay() == 5000m && new SalariedEmployee("Bo", 50000m).CalculatePay() == 4166.67m
assert new HourlyEmployee("Cy", 20m, 30m).CalculatePay() == 600m && new HourlyEmployee("Di", 20m, 40m).CalculatePay() == 800m && new HourlyEmployee("Ed", 20m, 45m).CalculatePay() == 950m
assert Payroll.Total(new List<Employee> { new SalariedEmployee("Ana", 60000m), new HourlyEmployee("Cy", 20m, 45m) }) == 5950m && Payroll.Total(new List<Employee>()) == 0m
assert new HourlyEmployee("Fay", 10m, 0m).Name == "Fay" && Throws<ArgumentException>(() => new SalariedEmployee(" ", 1m)) && Throws<ArgumentOutOfRangeException>(() => new HourlyEmployee("G", 10m, -1m))
assert Throws<ArgumentOutOfRangeException>(() => new SalariedEmployee("H", -1m)) && typeof(Employee).IsAbstract && typeof(Employee).GetMethod("CalculatePay").IsAbstract
```

```solution
abstract class Employee
{
    protected Employee(string name)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("name is required", nameof(name));
        Name = name;
    }

    public string Name { get; }

    public abstract decimal CalculatePay();
}

class SalariedEmployee : Employee
{
    private readonly decimal _annualSalary;

    public SalariedEmployee(string name, decimal annualSalary) : base(name)
    {
        if (annualSalary < 0) throw new ArgumentOutOfRangeException(nameof(annualSalary));
        _annualSalary = annualSalary;
    }

    public override decimal CalculatePay()
    {
        return Math.Round(_annualSalary / 12, 2, MidpointRounding.AwayFromZero);
    }
}

class HourlyEmployee : Employee
{
    private readonly decimal _rate;
    private readonly decimal _hours;

    public HourlyEmployee(string name, decimal hourlyRate, decimal hoursWorked) : base(name)
    {
        if (hourlyRate < 0 || hoursWorked < 0) throw new ArgumentOutOfRangeException();
        _rate = hourlyRate;
        _hours = hoursWorked;
    }

    public override decimal CalculatePay()
    {
        decimal regular = Math.Min(_hours, 40);
        decimal overtime = _hours - regular;
        return regular * _rate + overtime * _rate * 1.5m;
    }
}

static class Payroll
{
    public static decimal Total(List<Employee> staff)
    {
        decimal total = 0;
        foreach (Employee e in staff) total += e.CalculatePay();
        return total;
    }
}
```

## Challenge: shape_hierarchy

Build a small family of shapes in which a `Square` **is a** `Rectangle`:

- `abstract class Shape` with `public abstract double Area()`, `public virtual string Name => "shape";`, and an override of `ToString()` that gives `"<name> with area <area>"`, the area to two decimals: `"circle with area 3.14"`.
- `Circle(double radius)`, named `"circle"`.
- `Rectangle(double width, double height)`, named `"rectangle"`.
- `Square(double side)`, which derives from `Rectangle` (pass `side, side` to its constructor), inherits its `Area`, and is named `"square"`.

`ToString` is written once, in `Shape`, and every shape gets it. Format the number with `ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)` so it prints a dot on every computer.

Use `override` for `Name` in every class. With `new` instead, a square held in a `Shape` variable would call itself a rectangle.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`class Square : Rectangle { public Square(double side) : base(side, side) { } }`: no `Area` of its own needed.
---
Each class overrides the virtual property: `public override string Name => "circle";`.
---
In `Shape`: `public override string ToString() => $"{Name} with area {Area().ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)}";`. `Name` and `Area()` are both virtual, so they resolve to the real shape.
```

```challenge
abstract class Shape
{
    public abstract double Area();

    public virtual string Name => "shape";

    // TODO: override ToString to give "<name> with area <area to 2 decimals>"
}

class Circle : Shape
{
    public Circle(double radius) { }
    public override double Area() => throw new NotImplementedException();
}

class Rectangle : Shape
{
    public Rectangle(double width, double height) { }
    public override double Area() => throw new NotImplementedException();
}

class Square : Shape // TODO: a square is a rectangle
{
    public Square(double side) { }
    public override double Area() => throw new NotImplementedException();
}
```

```test
assert Math.Abs(new Circle(1).Area() - Math.PI) < 1e-9 && new Rectangle(2, 3).Area() == 6 && new Square(3).Area() == 9
assert new Circle(1).ToString() == "circle with area 3.14" && new Rectangle(2, 3.5).ToString() == "rectangle with area 7.00"
assert ((Shape)new Square(2)).Name == "square" && ((Shape)new Square(2)).ToString() == "square with area 4.00" && ((Shape)new Rectangle(1, 1)).Name == "rectangle"
assert typeof(Square).BaseType == typeof(Rectangle) && typeof(Shape).IsAbstract
assert Math.Abs(new List<Shape> { new Circle(2), new Square(2), new Rectangle(1, 2) }.Sum(s => s.Area()) - (4 * Math.PI + 6)) < 1e-9
```

```solution
abstract class Shape
{
    public abstract double Area();

    public virtual string Name => "shape";

    public override string ToString()
    {
        return $"{Name} with area {Area().ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)}";
    }
}

class Circle : Shape
{
    private readonly double _radius;

    public Circle(double radius) { _radius = radius; }

    public override double Area() => Math.PI * _radius * _radius;

    public override string Name => "circle";
}

class Rectangle : Shape
{
    private readonly double _width;
    private readonly double _height;

    public Rectangle(double width, double height)
    {
        _width = width;
        _height = height;
    }

    public override double Area() => _width * _height;

    public override string Name => "rectangle";
}

class Square : Rectangle
{
    public Square(double side) : base(side, side) { }

    public override string Name => "square";
}
```

## Challenge: notifier_chain

`base.Method()` lets an override **add to** what the parent does instead of replacing it. Write three classes, each sending everything its parent sends and then one more message:

- `Notifier` with `public virtual List<string> Send(string message)`: a blank or null message throws `ArgumentException`; otherwise returns `["email: <message>"]`.
- `SmsNotifier : Notifier`: the parent's list, then `"sms: <message>"`.
- `UrgentNotifier : SmsNotifier`: its parent's list, then `"call: <MESSAGE>"` in capitals.

So an `UrgentNotifier` sending `"fire"` returns `email: fire`, `sms: fire`, `call: FIRE`, in that order, and the blank-message check runs once, in `Notifier`, for all three. Copying the email line into each class instead of calling `base.Send` would skip that check.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
In `SmsNotifier`: `public override List<string> Send(string message) { List<string> sent = base.Send(message); sent.Add("sms: " + message); return sent; }`.
---
`UrgentNotifier`'s `base.Send` is `SmsNotifier`'s, which calls `Notifier`'s, so the chain builds all three lines and runs the check.
---
Use `override`, not `new`: the tests send through a `Notifier` variable, and only an override is found that way. Use `ToUpperInvariant()` for the capitals.
```

```challenge
class Notifier
{
    public virtual List<string> Send(string message)
    {
        // TODO: refuse a blank message
        return new List<string> { "email: " + message };
    }
}

class SmsNotifier : Notifier
{
    // TODO: override Send: everything Notifier sends, then "sms: <message>"
}

class UrgentNotifier : SmsNotifier
{
    // TODO: override Send: everything SmsNotifier sends, then "call: <MESSAGE>"
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
string Sent(Notifier n, string m) => string.Join(" | ", n.Send(m));
assert Sent(new Notifier(), "hi") == "email: hi" && Sent(new Notifier(), "Hello there") == "email: Hello there"
assert Sent(new SmsNotifier(), "hi") == "email: hi | sms: hi"
assert Sent(new UrgentNotifier(), "fire") == "email: fire | sms: fire | call: FIRE"
assert Throws<ArgumentException>(() => new UrgentNotifier().Send("  ")) && Throws<ArgumentException>(() => new SmsNotifier().Send(null)) && Throws<ArgumentException>(() => new Notifier().Send(""))
assert typeof(UrgentNotifier).BaseType == typeof(SmsNotifier) && typeof(SmsNotifier).GetMethod("Send").DeclaringType == typeof(SmsNotifier)
```

```solution
class Notifier
{
    public virtual List<string> Send(string message)
    {
        if (string.IsNullOrWhiteSpace(message)) throw new ArgumentException("message is required", nameof(message));
        return new List<string> { "email: " + message };
    }
}

class SmsNotifier : Notifier
{
    public override List<string> Send(string message)
    {
        List<string> sent = base.Send(message);
        sent.Add("sms: " + message);
        return sent;
    }
}

class UrgentNotifier : SmsNotifier
{
    public override List<string> Send(string message)
    {
        List<string> sent = base.Send(message);
        sent.Add("call: " + message.ToUpperInvariant());
        return sent;
    }
}
```
