---
series: csharp-fundamentals
level: 14
title: Delegates & Lambdas
lang: csharp
---

# Delegates & Lambdas

Every variable so far has held data — a number, a string, an object. A **delegate** is a type whose values are *methods* — a variable that holds a method, callable through that variable, and reassignable to a completely different method later. This lesson builds one from scratch, then introduces the shorthand — **lambda expressions** — that make delegates practical to use everywhere, including the LINQ syntax the next lesson relies on directly.

## Declaring and Using a Delegate

```csharp
using System;

delegate int Operation(int a, int b);

class Program
{
    static int Add(int a, int b) { return a + b; }
    static int Multiply(int a, int b) { return a * b; }

    static void Main()
    {
        Operation op = Add;
        Console.WriteLine(op(3, 4));

        op = Multiply;
        Console.WriteLine(op(3, 4));
    }
}
```

```output
7
12
```

`delegate int Operation(int a, int b);` — declares a new type, `Operation`, describing "any method taking two `int`s and returning an `int`." Not a specific method — a shape any matching method can fill.

`Operation op = Add;` — assigns the method `Add` itself to `op`, by name, with no parentheses (parentheses would *call* it immediately instead).

`op(3, 4)` — calling `op` like an ordinary method actually runs whatever method it currently holds.

`op = Multiply;` — reassigns `op` to a completely different method. The same variable, the same call syntax (`op(3, 4)`), now runs different code.

**CS lens:** A delegate is C#'s version of a **first-class function** — a method treated as a value, storable in a variable, passable as an argument, exactly like any `int` or `string`.

## Func, Action, and Predicate — Built-In Generic Delegates

Writing a new `delegate` type for every possible method shape would be tedious. .NET provides three generic ones covering almost every case:

```csharp
using System;

class Program
{
    static void Main()
    {
        Func<int, int, int> add = delegate(int a, int b) { return a + b; };
        Console.WriteLine(add(3, 4));

        Func<int, int> square = x => x * x;
        Console.WriteLine(square(5));

        Action<string> greet = name => Console.WriteLine("Hello, " + name);
        greet("Alice");

        Predicate<int> isEven = n => n % 2 == 0;
        Console.WriteLine(isEven(4));
        Console.WriteLine(isEven(5));
    }
}
```

```output
7
25
Hello, Alice
True
False
```

`Func<int, int, int>` — a delegate type taking two `int` parameters and returning an `int`. `Func`'s last type parameter is always the return type; every one before it is a parameter type.

`delegate(int a, int b) { return a + b; }` — an **anonymous method**: a method with no name, written directly where a delegate value is needed.

`x => x * x` — a **lambda expression**: the same idea as an anonymous method, in shorter syntax. `x` is the parameter (its type, `int`, is inferred from `Func<int, int>`); `x * x` is the expression the lambda evaluates to and returns — no `return` keyword needed for a single-expression lambda.

`Action<string>` — like `Func`, but for a delegate that returns nothing (`void`). Every type parameter is a parameter type; there is no separate return-type slot.

`Predicate<int>` — shorthand specifically for "takes one value, returns `bool`" — exactly the shape a filtering condition needs.

**SE lens:** `Func`/`Action`/`Predicate` cover the overwhelming majority of real delegate needs, which is why a hand-written `delegate` type (this lesson's first example) is comparatively rare in real code — reach for one specifically when the *name* itself documents something a generic `Func<int, int, int>` doesn't ("this is an `Operation`," not just "some function of two ints").

```check
`Func<int, int, bool>`: what does it describe?
- [x] A function taking two `int`s and returning a `bool`: the last type argument of `Func` is always the return type :: `Action<...>` is the same shape with no return value.
- [ ] A function returning two `int`s :: The return type is the last argument, and there is only one.
- [ ] A function taking an `int`, an `int` and a `bool` :: That would be `Action<int, int, bool>`.
```

```check
`Predicate<string>` is the same shape as which `Func`?
- [ ] `Func<bool, string>` :: That takes a `bool` and returns a `string`.
- [x] `Func<string, bool>`: one input, a yes-or-no answer :: `Predicate<T>` is an older name for exactly that.
- [ ] `Func<string>` :: That takes nothing and returns a string.
```

## Lambdas Can Capture Variables From Their Surroundings

```csharp
using System;

class Program
{
    static void Main()
    {
        int threshold = 10;
        Func<int, bool> isAboveThreshold = x => x > threshold;

        Console.WriteLine(isAboveThreshold(15));
        Console.WriteLine(isAboveThreshold(5));
    }
}
```

```output
True
False
```

`x => x > threshold` — `threshold` is not a parameter of the lambda; it's a variable from the enclosing method, read directly inside the lambda body. This is called a **closure**: the lambda "closes over" `threshold`, keeping access to it even though `threshold` was declared outside the lambda's own parameter list.

## Passing a Lambda as an Argument

```csharp
using System;

class Program
{
    static int ApplyTwice(Func<int, int> f, int x)
    {
        return f(f(x));
    }

    static void Main()
    {
        Console.WriteLine(ApplyTwice(n => n * 2, 3));
        Console.WriteLine(ApplyTwice(n => n + 10, 5));
    }
}
```

```output
12
25
```

`ApplyTwice(Func<int, int> f, int x)` — a method whose first parameter is itself a delegate — `ApplyTwice` doesn't know or care *what* `f` actually does, only that it's some `int → int` function, applied twice.

`ApplyTwice(n => n * 2, 3)` — passes a lambda directly as the argument, with no separate named method ever declared. `f(f(3))` becomes `double(double(3))` — `3 → 6 → 12`.

**CS lens:** A method that takes another method as a parameter — `ApplyTwice` here — is called a **higher-order function**. `Where`/`Select`, the next lesson's own subject, are exactly this: ordinary methods that happen to take a delegate (a lambda, almost always) telling them what to do with each element.

## Challenge: apply_to_all

A method that takes a **function** as an argument can do one job (go through a list) while the caller decides the detail (what to do to each item). Write two, with plain loops (LINQ comes later):

- `static List<int> ApplyToAll(List<int> numbers, Func<int, int> transform)`: a **new** list with `transform` applied to each number, in order. The original list is not changed.
- `static List<int> KeepWhere(List<int> numbers, Predicate<int> keep)`: a new list of the numbers for which `keep` returns true.

Both throw `ArgumentNullException` if either argument is null, even for an empty list, so a missing function is reported where the mistake was made.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Check the arguments first: `if (transform == null) throw new ArgumentNullException(nameof(transform));`. With an empty list the loop never calls `transform`, so without the check a null slips through silently.
---
Calling a delegate looks like calling a method: `result.Add(transform(numbers[i]));`.
---
`KeepWhere` is the same loop with an `if (keep(n))` around the `Add`.
```

```challenge
static List<int> ApplyToAll(List<int> numbers, Func<int, int> transform)
{
    // TODO
    throw new NotImplementedException();
}

static List<int> KeepWhere(List<int> numbers, Predicate<int> keep)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Untouched() { var src = new List<int> { 1, 2, 3 }; var r = ApplyToAll(src, n => n * 10); return src[0] == 1 && r[0] == 10 && !ReferenceEquals(src, r); }
assert string.Join(",", ApplyToAll(new List<int> { 1, 2, 3 }, n => n * 2)) == "2,4,6" && string.Join(",", ApplyToAll(new List<int> { 2, 3, 4 }, n => n * n)) == "4,9,16"
assert ApplyToAll(new List<int>(), n => n + 1).Count == 0 && Untouched()
assert string.Join(",", KeepWhere(new List<int> { 5, 8, 1, 12, 7 }, n => n > 6)) == "8,12,7" && KeepWhere(new List<int> { 1, 3 }, n => n % 2 == 0).Count == 0
assert Throws<ArgumentNullException>(() => ApplyToAll(null, n => n)) && Throws<ArgumentNullException>(() => ApplyToAll(new List<int>(), null)) && Throws<ArgumentNullException>(() => KeepWhere(new List<int>(), null))
```

```solution
static List<int> ApplyToAll(List<int> numbers, Func<int, int> transform)
{
    if (numbers == null) throw new ArgumentNullException(nameof(numbers));
    if (transform == null) throw new ArgumentNullException(nameof(transform));
    var result = new List<int>(numbers.Count);
    for (int i = 0; i < numbers.Count; i++)
    {
        result.Add(transform(numbers[i]));
    }
    return result;
}

static List<int> KeepWhere(List<int> numbers, Predicate<int> keep)
{
    if (numbers == null) throw new ArgumentNullException(nameof(numbers));
    if (keep == null) throw new ArgumentNullException(nameof(keep));
    var result = new List<int>();
    foreach (int n in numbers)
    {
        if (keep(n)) result.Add(n);
    }
    return result;
}
```

## Challenge: compose

A method can also **return** a function. Write two that build new functions out of old ones:

- `static Func<int, int> Compose(Func<int, int> first, Func<int, int> then)`: a function that runs `first`, then `then` on the result. `Compose(x => x + 1, x => x * 2)(5)` is `(5 + 1) * 2 = 12`.
- `static Func<int, int> Repeat(Func<int, int> f, int times)`: a function that applies `f` that many times. `Repeat(x => x * 2, 3)(1)` is 8; zero times gives back the input unchanged.

Neither calls the functions it's given straight away; that only happens when the returned function is called. But bad arguments (a null function, a negative `times`) should throw **immediately**, from `Compose` or `Repeat` itself.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`return x => then(first(x));`. The lambda remembers `first` and `then` and uses them later.
---
For `Repeat`, the lambda can have a body: `return x => { for (int i = 0; i < times; i++) x = f(x); return x; };`.
---
Do the argument checks before the `return`. A check written inside the lambda runs only when the function is called, maybe much later and far from the bug.
```

```challenge
static Func<int, int> Compose(Func<int, int> first, Func<int, int> then)
{
    // TODO
    throw new NotImplementedException();
}

static Func<int, int> Repeat(Func<int, int> f, int times)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Lazy() { int calls = 0; var f = Compose(x => { calls++; return x; }, x => x); bool none = calls == 0; f(1); f(2); return none && calls == 2; }
assert Compose(x => x + 1, x => x * 2)(5) == 12 && Compose(x => x * 2, x => x + 1)(5) == 11
assert Compose(x => x, x => x - 3)(10) == 7 && Compose(Compose(x => x + 1, x => x + 1), x => x * 10)(0) == 20 && Lazy()
assert Repeat(x => x * 2, 3)(1) == 8 && Repeat(x => x + 5, 0)(7) == 7 && Repeat(x => x - 1, 10)(10) == 0
assert Throws<ArgumentOutOfRangeException>(() => Repeat(x => x, -1)) && Throws<ArgumentNullException>(() => Compose(null, x => x)) && Throws<ArgumentNullException>(() => Repeat(null, 2))
```

```solution
static Func<int, int> Compose(Func<int, int> first, Func<int, int> then)
{
    if (first == null) throw new ArgumentNullException(nameof(first));
    if (then == null) throw new ArgumentNullException(nameof(then));
    return x => then(first(x));
}

static Func<int, int> Repeat(Func<int, int> f, int times)
{
    if (f == null) throw new ArgumentNullException(nameof(f));
    if (times < 0) throw new ArgumentOutOfRangeException(nameof(times));
    return x =>
    {
        for (int i = 0; i < times; i++) x = f(x);
        return x;
    };
}
```

## Challenge: counter_closure

A lambda captures **variables**, not their values at that moment. That gives you private state, and one famous trap. Write:

- `static Func<int> MakeCounter(int start, int step)`: each call of the returned function gives the next number: `start`, then `start + step`, and so on. Two counters never share their count.
- `static List<Func<int>> MakeMultipliers(int count)`: `count` functions, where function number `i` returns `i * 10`: 0, 10, 20, ...

The trap: `for (int i = 0; i < count; i++) list.Add(() => i * 10);` gives functions that **all** return `count * 10`. There is one `i` for the whole `for` loop; every lambda captured that same variable, and by the time they run the loop has finished. Give each lambda its own variable to capture.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
In `MakeCounter`, declare `int next = start;` outside the lambda. Each call of `MakeCounter` creates a new `next`, which is why two counters are independent.
---
Return the current value, then advance: `int value = next; next += step; return value;`.
---
In the loop, copy first: `int copy = i; result.Add(() => copy * 10);`. `copy` is declared inside the loop body, so each pass gets a new one.
```

```challenge
static Func<int> MakeCounter(int start, int step)
{
    // TODO
    throw new NotImplementedException();
}

static List<Func<int>> MakeMultipliers(int count)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Counts() { var c = MakeCounter(5, 2); return c() == 5 && c() == 7 && c() == 9; }
bool Independent() { var a = MakeCounter(0, 1); var b = MakeCounter(100, -10); a(); a(); return a() == 2 && b() == 100 && b() == 90 && a() == 3; }
assert Counts()
assert Independent()
assert MakeMultipliers(4).Count == 4 && string.Join(",", MakeMultipliers(4).Select(f => f())) == "0,10,20,30"
assert MakeMultipliers(0).Count == 0 && MakeMultipliers(1)[0]() == 0 && MakeMultipliers(3)[2]() == 20
```

```solution
static Func<int> MakeCounter(int start, int step)
{
    int next = start;
    return () =>
    {
        int value = next;
        next += step;
        return value;
    };
}

static List<Func<int>> MakeMultipliers(int count)
{
    var result = new List<Func<int>>();
    for (int i = 0; i < count; i++)
    {
        int copy = i;
        result.Add(() => copy * 10);
    }
    return result;
}
```
