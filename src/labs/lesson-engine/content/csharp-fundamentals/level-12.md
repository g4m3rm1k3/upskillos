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

```check
Why use `List<int>` rather than the old non-generic `ArrayList`, which holds any object?
- [x] The compiler knows every item is an `int`: adding a string is a compile error, and reading an item needs no cast :: Generics move type mistakes from run time to compile time.
- [ ] `ArrayList` can't hold numbers :: It can, boxed as objects; that's part of the problem.
- [ ] `List<int>` can hold any type too :: Only `int`s.
```

```check
A class implements an interface but leaves out one of its methods. What happens?
- [ ] The missing method returns a default value :: There's no default for an interface method you didn't write (unless the interface supplies a default body).
- [x] A compile error: implementing an interface is a promise to provide every member :: That promise is what lets other code rely on the interface.
- [ ] It throws when someone calls the missing method :: The compiler stops it long before that.
```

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

- A constructor `Pair(T first, U second)`.
- `First` and `Second`: auto-properties with a `private set`.
- `string Describe()`: `"(first, second)"`, writing `null` for a missing value: `new Pair<string, int>(null, 0).Describe()` is `"(null, 0)"`.
- `Pair<U, T> Swap()`: a new pair with the values the other way round. Note that the *types* swap too.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`T` and `U` are placeholders: `new Pair<int, string>(1, "one")` makes a class where `T` is `int` and `U` is `string`.
---
An interpolated `null` prints as nothing, so check for it yourself: `First == null ? "null" : First.ToString()`. Comparing a `T` with `null` is allowed even when `T` might be a value type; for an `int` it's simply never true.
---
`Swap` is one line: `return new Pair<U, T>(Second, First);`.
```

```challenge
class Pair<T, U>
{
    public Pair(T first, U second)
    {
        // TODO
    }

    public T First { get; set; }   // TODO: private set
    public U Second { get; set; }  // TODO: private set

    public string Describe()
    {
        throw new NotImplementedException();
    }

    public Pair<U, T> Swap()
    {
        throw new NotImplementedException();
    }
}
```

```test
assert new Pair<int, string>(1, "one").First == 1 && new Pair<int, string>(1, "one").Second == "one"
assert new Pair<int, string>(1, "one").Describe() == "(1, one)" && new Pair<string, bool>("x", true).Describe() == "(x, True)"
assert new Pair<string, int>(null, 0).Describe() == "(null, 0)" && new Pair<int, string>(5, null).Describe() == "(5, null)"
assert new Pair<int, string>(1, "one").Swap().First == "one" && new Pair<int, string>(1, "one").Swap().Describe() == "(one, 1)"
assert typeof(Pair<int, int>).GetProperty("First").SetMethod?.IsPublic != true && typeof(Pair<int, int>).GetProperty("Second").SetMethod?.IsPublic != true
```

```solution
class Pair<T, U>
{
    public Pair(T first, U second)
    {
        First = first;
        Second = second;
    }

    public T First { get; private set; }
    public U Second { get; private set; }

    public string Describe()
    {
        string first = First == null ? "null" : First.ToString();
        string second = Second == null ? "null" : Second.ToString();
        return $"({first}, {second})";
    }

    public Pair<U, T> Swap()
    {
        return new Pair<U, T>(Second, First);
    }
}
```

## Challenge: comparable_version

Sort version strings as text and you get `1.10.0` before `1.9.0`, because the character `1` comes before `9`. Write a `SemVer` class that compares versions properly by implementing `IComparable<SemVer>`:

- A constructor `SemVer(int major, int minor, int patch)`; a negative part throws `ArgumentOutOfRangeException`. Get-only `Major`, `Minor`, `Patch`.
- `public static SemVer Parse(string text)`: `"1.10.0"`. Anything that isn't three dot-separated whole numbers throws `FormatException`.
- `public int CompareTo(SemVer other)`: compare `Major` first, then `Minor`, then `Patch`. Negative means "this comes first", 0 means equal, positive means "this comes later". By convention, every object comes after `null`.
- `ToString()` gives `"major.minor.patch"`.

Once the class implements the interface, `List<SemVer>.Sort()` uses your `CompareTo` with no other code.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Declare the promise: `class SemVer : IComparable<SemVer>`.
---
`Parse`: `string[] parts = text.Split('.');` must have exactly 3 parts, then `int.Parse` each one. `int.Parse("x")` already throws `FormatException`.
---
`CompareTo`: `if (Major != other.Major) return Major.CompareTo(other.Major);` and the same for `Minor`, then `return Patch.CompareTo(other.Patch);`. Start with `if (other == null) return 1;`.
```

```challenge
class SemVer // TODO: implement IComparable<SemVer>
{
    public SemVer(int major, int minor, int patch)
    {
        // TODO
    }

    public int Major { get; }
    public int Minor { get; }
    public int Patch { get; }

    public static SemVer Parse(string text)
    {
        throw new NotImplementedException();
    }

    public int CompareTo(SemVer other)
    {
        throw new NotImplementedException();
    }

    // TODO: override ToString to give "major.minor.patch"
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
string Sorted(params string[] vs) { var list = vs.Select(SemVer.Parse).ToList(); list.Sort(); return string.Join(" ", list); }
assert SemVer.Parse("1.10.0").CompareTo(SemVer.Parse("1.9.0")) > 0 && SemVer.Parse("2.0.0").CompareTo(SemVer.Parse("1.99.99")) > 0 && SemVer.Parse("1.2.3").CompareTo(SemVer.Parse("1.3.0")) < 0
assert SemVer.Parse("1.2.3").CompareTo(SemVer.Parse("1.2.3")) == 0 && SemVer.Parse("0.0.1").CompareTo(SemVer.Parse("0.0.2")) < 0 && SemVer.Parse("1.0.0").CompareTo(null) > 0
assert Sorted("1.10.0", "1.2.0", "1.9.5", "0.9.9", "1.2.0") == "0.9.9 1.2.0 1.2.0 1.9.5 1.10.0"
assert SemVer.Parse("3.4.5").ToString() == "3.4.5" && SemVer.Parse("3.4.5").Minor == 4 && Throws<ArgumentOutOfRangeException>(() => new SemVer(1, -1, 0))
assert Throws<FormatException>(() => SemVer.Parse("1.2")) && Throws<FormatException>(() => SemVer.Parse("1.x.3")) && typeof(IComparable<SemVer>).IsAssignableFrom(typeof(SemVer))
```

```solution
class SemVer : IComparable<SemVer>
{
    public SemVer(int major, int minor, int patch)
    {
        if (major < 0 || minor < 0 || patch < 0) throw new ArgumentOutOfRangeException();
        Major = major;
        Minor = minor;
        Patch = patch;
    }

    public int Major { get; }
    public int Minor { get; }
    public int Patch { get; }

    public static SemVer Parse(string text)
    {
        string[] parts = text.Split('.');
        if (parts.Length != 3) throw new FormatException($"Expected major.minor.patch: {text}");
        return new SemVer(int.Parse(parts[0]), int.Parse(parts[1]), int.Parse(parts[2]));
    }

    public int CompareTo(SemVer other)
    {
        if (other == null) return 1;
        if (Major != other.Major) return Major.CompareTo(other.Major);
        if (Minor != other.Minor) return Minor.CompareTo(other.Minor);
        return Patch.CompareTo(other.Patch);
    }

    public override string ToString() => $"{Major}.{Minor}.{Patch}";
}
```

## Challenge: generic_max

Write two generic methods that work for any suitable type:

- `static T Largest<T>(IEnumerable<T> items) where T : IComparable<T>`: the largest item. Null throws `ArgumentNullException`; no items throws `InvalidOperationException`.
- `static int CountWhere<T>(IEnumerable<T> items, Func<T, bool> test)`: how many items pass the test.

`a > b` doesn't compile for an unknown `T`; the constraint `where T : IComparable<T>` is what lets you call `a.CompareTo(b)`.

Starting with `T best = default;` and keeping anything bigger fails for `{ -5, -2, -9 }`: `default(int)` is 0, which beats every item. Start from the first item instead.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Track whether you've seen anything: `bool any = false;` and, in the loop, `if (!any || item.CompareTo(best) > 0) { best = item; any = true; }`.
---
After the loop, `if (!any) throw new InvalidOperationException("no items");`.
---
`CountWhere` calls the function it was given: `if (test(item)) count++;`.
```

```challenge
static T Largest<T>(IEnumerable<T> items) where T : IComparable<T>
{
    // TODO
    throw new NotImplementedException();
}

static int CountWhere<T>(IEnumerable<T> items, Func<T, bool> test)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert Largest(new[] { 3, 9, 2 }) == 9 && Largest(new[] { -5, -2, -9 }) == -2 && Largest(new List<int> { 7 }) == 7
assert Largest(new[] { "pear", "apple", "zucchini", "fig" }) == "zucchini" && Largest(new[] { 1.5, 0.25 }) == 1.5 && Largest(new[] { 'q', 'z', 'a' }) == 'z'
assert Throws<InvalidOperationException>(() => Largest(new int[0])) && Throws<ArgumentNullException>(() => Largest<int>(null))
assert CountWhere(new[] { 1, 2, 3, 4, 5, 6 }, n => n % 2 == 0) == 3 && CountWhere(new[] { "a", "bb", "ccc" }, s => s.Length > 1) == 2 && CountWhere(new string[0], s => true) == 0
assert Largest(new[] { 2, 8, 8, 1 }) == 8 && Largest(new[] { -1.5, -0.5 }) == -0.5
```

```solution
static T Largest<T>(IEnumerable<T> items) where T : IComparable<T>
{
    if (items == null) throw new ArgumentNullException(nameof(items));
    bool any = false;
    T best = default;
    foreach (T item in items)
    {
        if (!any || item.CompareTo(best) > 0)
        {
            best = item;
            any = true;
        }
    }
    if (!any) throw new InvalidOperationException("no items");
    return best;
}

static int CountWhere<T>(IEnumerable<T> items, Func<T, bool> test)
{
    int count = 0;
    foreach (T item in items)
    {
        if (test(item)) count++;
    }
    return count;
}
```
