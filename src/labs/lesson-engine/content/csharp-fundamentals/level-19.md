---
series: csharp-fundamentals
level: 19
title: Pattern Matching & Object Initializers
lang: csharp
---

# Pattern Matching & Object Initializers

Level 13's `p?.Name` already asked "is `p` non-`null`?" in passing. This lesson names the broader idea directly — **pattern matching**, asking "is this value shaped a certain way, and if so, give me a variable holding it" — and a second, unrelated shorthand this lesson's own examples have quietly been using since Level 13: initializing several properties in one expression.

## The is Pattern — Testing and Extracting in One Step

```csharp
using System;

class Program
{
    static void Main()
    {
        object[] items = { 42, "hello", 3.14, true };

        foreach (object item in items)
        {
            if (item is int n)
            {
                Console.WriteLine("int: " + n);
            }
            else if (item is string s)
            {
                Console.WriteLine("string: " + s);
            }
            else if (item is double d)
            {
                Console.WriteLine("double: " + d);
            }
            else
            {
                Console.WriteLine("other: " + item);
            }
        }
    }
}
```

```output
int: 42
string: hello
double: 3.14
other: True
```

`item is int n` — asks two things at once: "is `item` really an `int`?", and if so, "give me that value, already correctly typed, as a new variable `n`." Before this pattern existed, the same check needed two separate steps — a cast, checked separately for failure. `is int n` does both in one expression, and `n` is only usable (and only exists) inside the branch where the check actually passed.

`object[] items = { 42, "hello", 3.14, true }` — every element is stored as `object`, C#'s most general type; `is` is what recovers each one's real, specific type at runtime.

## is With Class Hierarchies

```csharp
using System;

class Animal { public string Name; }
class Dog : Animal { public string Breed; }

class Program
{
    static void Describe(Animal a)
    {
        if (a is Dog dog)
        {
            Console.WriteLine(dog.Name + " is a " + dog.Breed);
        }
        else
        {
            Console.WriteLine(a.Name + " is an animal");
        }
    }

    static void Main()
    {
        Describe(new Dog { Name = "Rex", Breed = "Labrador" });
        Describe(new Animal { Name = "Generic" });
    }
}
```

```output
Rex is a Labrador
Generic is an animal
```

`a is Dog dog` — `a`'s declared type is `Animal` (Level 11's own inheritance), but `is Dog` checks its real, runtime type. When `a` really is a `Dog`, `dog` gives access to `Breed` — a member `Animal` itself doesn't have.

`new Dog { Name = "Rex", Breed = "Labrador" }` — an **object initializer**: sets two properties in one expression, right where the object is created, without a constructor accepting either of them.

```check
`object o = null;` Is `o is string s` true?
- [ ] Yes: null can be any reference type :: A type pattern never matches null.
- [x] No: `is string s` matches only an actual string, so inside the `if`, `s` is never null :: Test for null separately, with `o is null` or a `case null:`.
- [ ] It throws `NullReferenceException` :: `is` never throws.
```

```check
`object o = 5L;` (a `long`). Does `o is int n` match?
- [x] No: the box holds a `long`, and `is int` asks for exactly an `int` :: Patterns check the real type; they don't convert numbers.
- [ ] Yes, because 5 fits in an `int` :: No conversion happens.
- [ ] Yes, `long` and `int` are both integers :: They're different types.
```

## Object Initializers, Named Directly

```csharp
using System;

class Point
{
    public int X { get; set; }
    public int Y { get; set; }
}

class Program
{
    static void Main()
    {
        Point p = new Point { X = 3, Y = 4 };
        Console.WriteLine(p.X + ", " + p.Y);
    }
}
```

```output
3, 4
```

`new Point { X = 3, Y = 4 }` — equivalent to calling `new Point()` and then, immediately, `p.X = 3; p.Y = 4;` — except as one single expression. Works with any auto-property or plain field that has an accessible setter; `Point` here never wrote a constructor accepting `X`/`Y` at all.

**SE lens:** Object initializers are the right choice when a type has several independent, optional properties that don't need a specific constructor order enforced — forcing every caller through `new Point(3, 4)` means remembering which positional argument is which; `new Point { X = 3, Y = 4 }` states each one by name, at the call site, impossible to mix up.

## Collection Initializers

```csharp
using System;
using System.Collections.Generic;

class Program
{
    static void Main()
    {
        var list = new List<int> { 1, 2, 3 };
        var dict = new Dictionary<string, int> { { "a", 1 }, { "b", 2 } };

        Console.WriteLine(list.Count);
        Console.WriteLine(dict["a"] + dict["b"]);
    }
}
```

```output
3
3
```

`new List<int> { 1, 2, 3 }` — already familiar since Level 2's array initializers and the previous LINQ lessons — the same `{ }` syntax, now confirmed to work on `List<T>` too.
`new Dictionary<string, int> { { "a", 1 }, { "b", 2 } }` — each inner `{ key, value }` pair becomes one call to `Add`, run automatically as part of construction.

## Challenge: classify_value

Write `static string ClassifyValue(object value)` with a `switch` on patterns:

- null → `"null"`
- an `int` above 0 → `"int: <value>"`; an `int` 0 or below → `"non-positive int: <value>"`
- a `string` → `"string of length <length>"`
- an `int[]` → `"array of <n> ints"`
- anything else → `"unknown: <type name>"`, using `value.GetType().Name`: `3.14` gives `"unknown: Double"`.

Cases are tried from the top, so the more specific `int` case (with a `when` condition) must come before the plain one.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`switch (value) { case null: ... case int n when n > 0: ... case int n: ... }`. Each `case` can declare its own `n`.
---
`case string s:` never matches null (that's why `case null:` exists), and `case int[] numbers:` gives you `numbers.Length`.
---
`5L` is a `long`, `'x'` is a `char`: neither is an `int`, so both fall to `default`.
```

```challenge
static string ClassifyValue(object value)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
assert ClassifyValue(5) == "int: 5" && ClassifyValue(-3) == "non-positive int: -3" && ClassifyValue(0) == "non-positive int: 0"
assert ClassifyValue("hello") == "string of length 5" && ClassifyValue("") == "string of length 0"
assert ClassifyValue(null) == "null" && ClassifyValue(new[] { 1, 2, 3 }) == "array of 3 ints" && ClassifyValue(new int[0]) == "array of 0 ints"
assert ClassifyValue(3.14) == "unknown: Double" && ClassifyValue(5L) == "unknown: Int64" && ClassifyValue('x') == "unknown: Char"
```

```solution
static string ClassifyValue(object value)
{
    switch (value)
    {
        case null:
            return "null";
        case int n when n > 0:
            return "int: " + n;
        case int n:
            return "non-positive int: " + n;
        case string s:
            return "string of length " + s.Length;
        case int[] numbers:
            return "array of " + numbers.Length + " ints";
        default:
            return "unknown: " + value.GetType().Name;
    }
}
```

## Challenge: shape_kind

These classes are given, with settable properties so they can be built with object initializers (`new Rect { Width = 2, Height = 3 }`):

```text
class Circle { public double Radius { get; set; } }
class Rect   { public double Width { get; set; } public double Height { get; set; } }
```

In `static class Geometry`, write two methods using **switch expressions**:

- `public static double Area(object shape)`: πr² for a circle, width × height for a rectangle. Null throws `ArgumentNullException`; anything else throws `ArgumentException`.
- `public static string Kind(object shape)`: `"point"` for a circle of radius 0, `"circle"` for other circles, `"square"` for a rectangle with equal sides, `"rectangle"` for other rectangles, `"nothing"` for null and `"unknown"` for anything else.

A **property pattern** looks inside an object: `Circle { Radius: 0 }` matches only circles of radius 0. Put it before the plain `Circle` arm; the compiler refuses an arm that an earlier arm already covers.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`return shape switch { Circle c => Math.PI * c.Radius * c.Radius, Rect r => r.Width * r.Height, null => throw new ArgumentNullException(nameof(shape)), _ => throw new ArgumentException("unknown shape") };`
---
For the square, capture both sides and compare them: `Rect { Width: var w, Height: var h } when w == h => "square",`.
---
Order the `Kind` arms from most specific to least: `Circle { Radius: 0 }`, `Circle`, the square, `Rect`, `null`, `_`.
```

```challenge
class Circle { public double Radius { get; set; } }
class Rect { public double Width { get; set; } public double Height { get; set; } }

static class Geometry
{
    public static double Area(object shape)
    {
        // TODO
        throw new NotImplementedException();
    }

    public static string Kind(object shape)
    {
        // TODO
        throw new NotImplementedException();
    }
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
assert Math.Abs(Geometry.Area(new Circle { Radius = 3 }) - 9 * Math.PI) < 1e-9 && Geometry.Area(new Rect { Width = 3, Height = 4 }) == 12
assert Throws<ArgumentException>(() => Geometry.Area("square")) && Throws<ArgumentNullException>(() => Geometry.Area(null))
assert Geometry.Kind(new Rect { Width = 2, Height = 2 }) == "square" && Geometry.Kind(new Rect { Width = 2, Height = 3 }) == "rectangle"
assert Geometry.Kind(new Circle { Radius = 0 }) == "point" && Geometry.Kind(new Circle { Radius = 1 }) == "circle"
assert Geometry.Kind(null) == "nothing" && Geometry.Kind(42) == "unknown"
```

```solution
class Circle { public double Radius { get; set; } }
class Rect { public double Width { get; set; } public double Height { get; set; } }

static class Geometry
{
    public static double Area(object shape)
    {
        return shape switch
        {
            Circle c => Math.PI * c.Radius * c.Radius,
            Rect r => r.Width * r.Height,
            null => throw new ArgumentNullException(nameof(shape)),
            _ => throw new ArgumentException($"Unknown shape: {shape.GetType().Name}", nameof(shape)),
        };
    }

    public static string Kind(object shape)
    {
        return shape switch
        {
            Circle { Radius: 0 } => "point",
            Circle => "circle",
            Rect { Width: var w, Height: var h } when w == h => "square",
            Rect => "rectangle",
            null => "nothing",
            _ => "unknown",
        };
    }
}
```

## Challenge: order_builder

Write an `Order` class designed for object and collection initializers:

- `public string Customer { get; set; }`, starting as `""` rather than null.
- `public List<string> Items { get; }` and `public Dictionary<string, int> Quantities { get; }`: **get-only**, each starting as a new, empty collection.

Get-only collection properties still work in an initializer: `new Order { Items = { "pen", "ink" } }` doesn't replace the list, it calls `Add` on the one that's already there. If `Items` started as null, that line would throw `NullReferenceException`.

Then, in `static class Orders`:

- `public static Order Sample()`: customer `"Ada"`, items `pen` and `ink`, quantities pen 2 and ink 1, built with one initializer.
- `public static int TotalQuantity(Order order)`: the sum of the quantities.
- `public static Order Copy(Order order)`: an independent copy; changing the copy's lists must not change the original's.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Give each property an initializer: `public List<string> Items { get; } = new List<string>();`.
---
A dictionary initializer uses indexers: `Quantities = { ["pen"] = 2, ["ink"] = 1 }`.
---
`Copy` can't assign `Items` (it's get-only), so fill the copy's own lists: `copy.Items.AddRange(order.Items);` and a loop setting `copy.Quantities[pair.Key] = pair.Value;`.
```

```challenge
class Order
{
    public string Customer { get; set; }                // TODO: start as "" rather than null
    public List<string> Items { get; }                  // TODO: start with an empty list
    public Dictionary<string, int> Quantities { get; }  // TODO: start with an empty dictionary
}

static class Orders
{
    public static Order Sample()
    {
        throw new NotImplementedException();
    }

    public static int TotalQuantity(Order order)
    {
        throw new NotImplementedException();
    }

    public static Order Copy(Order order)
    {
        throw new NotImplementedException();
    }
}
```

```test
bool Independent() { var a = Orders.Sample(); var b = Orders.Copy(a); b.Items.Add("glue"); b.Quantities["pen"] = 9; b.Customer = "Cy"; return a.Items.Count == 2 && a.Quantities["pen"] == 2 && a.Customer == "Ada" && b.Items.Count == 3 && b.Quantities["ink"] == 1; }
assert new Order().Items.Count == 0 && new Order().Quantities.Count == 0 && new Order().Customer == ""
assert new Order { Customer = "Bo", Items = { "a", "b" } }.Items.Count == 2 && new Order { Quantities = { ["x"] = 4 } }.Quantities["x"] == 4
assert Orders.Sample().Customer == "Ada" && string.Join(",", Orders.Sample().Items) == "pen,ink" && Orders.Sample().Quantities["pen"] == 2 && Orders.TotalQuantity(Orders.Sample()) == 3
assert Independent() && Orders.TotalQuantity(new Order()) == 0
assert typeof(Order).GetProperty("Items").SetMethod == null && typeof(Order).GetProperty("Quantities").SetMethod == null
```

```solution
class Order
{
    public string Customer { get; set; } = "";
    public List<string> Items { get; } = new List<string>();
    public Dictionary<string, int> Quantities { get; } = new Dictionary<string, int>();
}

static class Orders
{
    public static Order Sample()
    {
        return new Order
        {
            Customer = "Ada",
            Items = { "pen", "ink" },
            Quantities = { ["pen"] = 2, ["ink"] = 1 },
        };
    }

    public static int TotalQuantity(Order order)
    {
        return order.Quantities.Values.Sum();
    }

    public static Order Copy(Order order)
    {
        var copy = new Order { Customer = order.Customer };
        copy.Items.AddRange(order.Items);
        foreach (var pair in order.Quantities) copy.Quantities[pair.Key] = pair.Value;
        return copy;
    }
}
```
