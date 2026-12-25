---
series: csharp-fundamentals
level: 12
title: Interfaces & Generics
lang: csharp
---

# Interfaces & Generics

An interface in C# is a contract: a list of method and property signatures that a class promises to implement — a second, distinct way to achieve the polymorphism the previous lesson introduced through `virtual`/`override`. Any class that implements an interface can be used wherever that interface type is expected — regardless of what other methods the class has, and regardless of what base class (if any) it inherits from. Generics let you write one class or method that works for any type, with type safety checked at compile time.

## Interfaces

```csharp
using System;

interface IShape
{
    double Area();
    double Perimeter();
    string Describe();
}

class Circle : IShape
{
    private double _radius;

    public Circle(double radius) { _radius = radius; }

    public double Area() => Math.PI * _radius * _radius;
    public double Perimeter() => 2 * Math.PI * _radius;
    public string Describe() => $"Circle with radius {_radius}";
}

class Rectangle : IShape
{
    private double _width, _height;

    public Rectangle(double width, double height)
    {
        _width = width;
        _height = height;
    }

    public double Area() => _width * _height;
    public double Perimeter() => 2 * (_width + _height);
    public string Describe() => $"Rectangle {_width}x{_height}";
}

class Program
{
    static void PrintShape(IShape shape)
    {
        Console.WriteLine(shape.Describe());
        Console.WriteLine($"  Area: {shape.Area():F2}");
        Console.WriteLine($"  Perimeter: {shape.Perimeter():F2}");
    }

    static void Main()
    {
        IShape circle = new Circle(5.0);
        IShape rect   = new Rectangle(4.0, 6.0);

        PrintShape(circle);
        PrintShape(rect);
    }
}
```

```output
Circle with radius 5
  Area: 78.54
  Perimeter: 31.42
Rectangle 4x6
  Area: 24.00
  Perimeter: 20.00
```

`interface IShape { ... }` — declares an interface. By convention, interface names start with `I`. All members are implicitly `public` and have no body — unlike an `abstract` class (previous lesson), an interface can never provide a default implementation for any member here, and can never hold its own fields either.

`class Circle : IShape` — `Circle` implements the `IShape` interface. The compiler enforces that `Circle` provides all three methods. A class can implement multiple interfaces: `class Foo : IShape, IComparable<Foo>` — a real capability `class Foo : Base1, Base2` does not have, since a class may only ever have one base class.

`static void PrintShape(IShape shape)` — accepts any object that implements `IShape`. The specific type (`Circle`, `Rectangle`) does not matter at the call site — `Circle` and `Rectangle` share no base class here at all, only the `IShape` contract.

`{shape.Area():F2}` — format specifier inside string interpolation. `:F2` means "fixed-point, 2 decimal places."

**CS lens:** This is **polymorphism** through interfaces — the same method call (`PrintShape`) behaves differently depending on the runtime type of the argument, the identical mechanism the previous lesson's `virtual`/`override` already proved, dispatched the same way (an O(1) v-table lookup, not a search) — an interface method call and a `virtual` method call resolve through the same underlying runtime machinery.

**SE lens:** Choosing between an `abstract` class and an interface is a real, common design decision: reach for an `abstract` class when derived types genuinely share code and state (a real "is-a" hierarchy); reach for an interface when unrelated types just need to promise the same capability, the way `Circle` and `Rectangle` share no code at all but both promise to be describable and measurable.

## Generics — One Definition for Any Type

```csharp
using System;

class Stack<T>
{
    private T[] _items;
    private int _count;

    public Stack(int capacity)
    {
        _items = new T[capacity];
        _count = 0;
    }

    public void Push(T item)
    {
        _items[_count++] = item;
    }

    public T Pop()
    {
        return _items[--_count];
    }

    public T Peek() => _items[_count - 1];
    public int Count => _count;
}

class Program
{
    static void Main()
    {
        var intStack = new Stack<int>(10);
        intStack.Push(1);
        intStack.Push(2);
        intStack.Push(3);
        Console.WriteLine(intStack.Pop());
        Console.WriteLine(intStack.Count);

        var strStack = new Stack<string>(10);
        strStack.Push("hello");
        strStack.Push("world");
        Console.WriteLine(strStack.Pop());
    }
}
```

```output
3
2
world
```

`class Stack<T>` — `T` is a **type parameter**. When you write `new Stack<int>(10)`, `T` becomes `int` everywhere in the class. When you write `new Stack<string>(10)`, `T` becomes `string`.

`T[] _items` — an array of type `T` (arrays themselves already familiar). The .NET runtime creates a specialised version of the class for each concrete type — `Stack<int>` and `Stack<string>` are separate compiled types, each fully type-safe.

`new T[capacity]` — allocates a managed array of `capacity` elements of type `T`.

**SE lens:** Generics eliminate code duplication while maintaining type safety. Without generics, you would write `IntStack`, `StringStack`, etc. — or use `object` as the element type and lose all type checking. Generic collections from `System.Collections.Generic` (`List<T>`, `Dictionary<K,V>`, `Queue<T>`) use exactly this mechanism.

## Generic Methods

A method can be generic independently of its class:

```csharp
using System;

class Utility
{
    public static T Max<T>(T a, T b) where T : IComparable<T>
    {
        return a.CompareTo(b) >= 0 ? a : b;
    }
}

class Program
{
    static void Main()
    {
        Console.WriteLine(Utility.Max(3, 7));
        Console.WriteLine(Utility.Max("apple", "banana"));
        Console.WriteLine(Utility.Max(2.5, 1.8));
    }
}
```

```output
7
banana
2.5
```

`where T : IComparable<T>` — a **generic constraint**: `T` must implement `IComparable<T>`, which provides a `CompareTo` method. Without the constraint, the compiler does not know that `T` has `CompareTo` — the same "promise a capability through an interface" idea this lesson's first section already established, now used to narrow what a generic type parameter is allowed to be.

`a.CompareTo(b) >= 0` — returns `true` if `a >= b`.

## Challenge: generic_pair

Write a generic class `Pair<T, U>` that holds two values of possibly different types:
- Fields `First` and `Second` (auto-properties with private set)
- A constructor `Pair(T first, U second)`
- A method `string Describe()` that returns `"(first, second)"` using string interpolation

```challenge
class Pair<T, U>
{
    // TODO
}
```

```test
var p1 = new Pair<string, int>("Alice", 30);
assert p1.First == "Alice"
assert p1.Second == 30
assert p1.Describe() == "(Alice, 30)"
var p2 = new Pair<double, bool>(3.14, true);
assert p2.Describe() == "(3.14, True)"
```
