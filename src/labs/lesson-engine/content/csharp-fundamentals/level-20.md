---
series: csharp-fundamentals
level: 20
title: Events
lang: csharp
---

# Events

`Func`/`Action`/`Predicate` (Level 14) hold methods as values — real, but a plain `Action` field on a class has a real problem: any outside code can wipe out every subscriber with a single `=`, or invoke it directly without permission. An **event** is a `Action`-shaped (or any delegate-shaped) member with real, enforced rules about who can do what to it — the standard C# mechanism for "notify anyone who's listening, when something happens."

## Declaring and Raising an Event

```csharp
using System;

class Button
{
    public event Action Clicked;

    public void Click()
    {
        if (Clicked != null) Clicked();
    }
}

class Program
{
    static void Main()
    {
        var button = new Button();
        button.Clicked += () => Console.WriteLine("Handler 1 ran");
        button.Clicked += () => Console.WriteLine("Handler 2 ran");

        button.Click();
    }
}
```

```output
Handler 1 ran
Handler 2 ran
```

`public event Action Clicked;` — `event` marks `Clicked` as an event: outside code (like `Program`) can subscribe with `+=` and unsubscribe with `-=`, but can never directly call `button.Clicked()` or overwrite it with `=` — only `Button` itself, from inside its own methods, can actually raise it.

`button.Clicked += () => ...` — subscribes a lambda (Level 14) as a handler. A second `+=` adds a second, independent handler — `Clicked` is multicast (Level 14's own delegate variables already were), so raising it once runs every subscribed handler, in the order they were added.

`if (Clicked != null) Clicked();` — raises the event, but only if at least one handler is actually subscribed; an event with zero subscribers is `null`, and calling `null()` would throw.

```check
Why declare `public event Action<double> Alarm;` rather than a plain public field `public Action<double> Alarm;`?
- [x] With `event`, outside code can only subscribe (`+=`) and unsubscribe (`-=`); only the class itself can raise it or wipe the list :: A public field would let anyone write `sensor.Alarm = null;` or fire the alarm themselves.
- [ ] Events are faster :: The difference is about who may do what.
- [ ] Fields can't hold delegates :: They can; that's why the field version compiles.
```

```check
Why raise an event with `Alarm?.Invoke(value)` instead of `Alarm(value)`?
- [ ] `?.` makes the call asynchronous :: It doesn't change how the call runs.
- [x] With no subscribers the event is null, and calling null throws `NullReferenceException` :: `?.` skips the call when nobody is listening.
- [ ] `Invoke` passes the value by reference :: Arguments are passed the same way either way.
```

## Events That Carry Data

```csharp
using System;

class Publisher
{
    public event Action<string> MessageReceived;

    public void Publish(string msg)
    {
        MessageReceived?.Invoke(msg);
    }
}

class Program
{
    static void Main()
    {
        var pub = new Publisher();
        pub.MessageReceived += msg => Console.WriteLine("Got: " + msg);
        pub.Publish("hello");

        var pub2 = new Publisher();
        pub2.Publish("nothing subscribed");
        Console.WriteLine("no crash");
    }
}
```

```output
Got: hello
no crash
```

`public event Action<string> MessageReceived;` — an event can be any delegate type, not just plain `Action` — `Action<string>` carries one `string` argument to every handler.

`MessageReceived?.Invoke(msg);` — the null-conditional operator (Level 13) applied to raising an event: `?.Invoke(msg)` only calls `Invoke` if `MessageReceived` isn't `null`, replacing the explicit `if (... != null)` check the first example wrote by hand. `pub2.Publish(...)`, with zero subscribers, safely does nothing at all instead of throwing.

**CS lens:** This is the real mechanism behind almost every UI framework's "something happened" notification — a button's `Clicked`, a text box's `TextChanged` — all built on exactly this `event`/`+=`/`?.Invoke` pattern, whether the framework is written in C#, Java, or JavaScript's own listener model.

## A Real Notification Use Case

```csharp
using System;

class Counter
{
    private int _count;
    public event Action<int> CountChanged;

    public void Increment()
    {
        _count++;
        CountChanged?.Invoke(_count);
    }
}

class Program
{
    static void Main()
    {
        var counter = new Counter();
        counter.CountChanged += n => Console.WriteLine("Count is now " + n);

        counter.Increment();
        counter.Increment();
        counter.Increment();
    }
}
```

```output
Count is now 1
Count is now 2
Count is now 3
```

`Counter` never needs to know *what* code cares about its count changing, or how many separate places care — it only needs to raise `CountChanged` every time `_count` actually changes, and let whoever subscribed react.

**SE lens:** This is the **Observer pattern**, named directly: a subject (`Counter`) that notifies any number of independent observers without knowing anything about them in advance, versus the subject having to call a specific, hard-coded method on a specific, hard-coded object every time something happens. Adding a second, third, or tenth observer later never requires changing `Counter` itself — only adding another `+=` at the call site.

## Challenge: temperature_alert

A sensor that shouted "too hot!" on every reading above the limit would bury the one alert that matters. Write a `TemperatureSensor` that alerts **once each time the temperature crosses above** its threshold:

- A constructor `TemperatureSensor(double threshold = 100.0)`.
- `public event Action<double> ThresholdExceeded;`
- `void ReportTemperature(double temp)`: raises `ThresholdExceeded` with `temp` when the reading is above the threshold **and the previous reading was not**. Readings 150, 160, 170 give one alert (at 150); 150, 90, 120 give two (150 and 120). Exactly at the threshold is not above it.

With no subscribers, reporting must not crash.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Remember one thing between calls: `private bool _above;`, whether the last reading was above the threshold.
---
`bool above = temp > _threshold; if (above && !_above) ThresholdExceeded?.Invoke(temp); _above = above;`
---
`?.Invoke` raises the event only if someone subscribed. Every subscriber is called, in the order they subscribed.
```

```challenge
class TemperatureSensor
{
    public TemperatureSensor(double threshold = 100.0)
    {
        // TODO
    }

    public event Action<double> ThresholdExceeded;

    public void ReportTemperature(double temp)
    {
        // TODO: raise ThresholdExceeded only when the temperature crosses above the threshold
    }
}
```

```test
List<double> Run(TemperatureSensor s, params double[] temps) { var alerts = new List<double>(); s.ThresholdExceeded += t => alerts.Add(t); foreach (var t in temps) s.ReportTemperature(t); return alerts; }
bool Quiet() { var s = new TemperatureSensor(); s.ReportTemperature(500); s.ReportTemperature(20); return true; }
bool Two() { var s = new TemperatureSensor(); int a = 0, b = 0; s.ThresholdExceeded += t => a++; s.ThresholdExceeded += t => b++; s.ReportTemperature(200); return a == 1 && b == 1; }
assert Run(new TemperatureSensor(), 50, 150).SequenceEqual(new[] { 150.0 }) && Run(new TemperatureSensor(), 100).Count == 0
assert Run(new TemperatureSensor(), 150, 160, 170).SequenceEqual(new[] { 150.0 })
assert Run(new TemperatureSensor(), 150, 90, 120, 100, 101).SequenceEqual(new[] { 150.0, 120.0, 101.0 })
assert Run(new TemperatureSensor(30), 25, 31, 29, 35).SequenceEqual(new[] { 31.0, 35.0 })
assert Quiet() && Two()
```

```solution
class TemperatureSensor
{
    private readonly double _threshold;
    private bool _above;

    public TemperatureSensor(double threshold = 100.0)
    {
        _threshold = threshold;
    }

    public event Action<double> ThresholdExceeded;

    public void ReportTemperature(double temp)
    {
        bool above = temp > _threshold;
        if (above && !_above) ThresholdExceeded?.Invoke(temp);
        _above = above;
    }
}
```

## Challenge: stock_ticker

.NET's standard shape for an event is `EventHandler<TArgs>`: handlers receive the **sender** (the object that raised it) and an **event-args** object carrying the details. Write:

- `class PriceChangedEventArgs : EventArgs` with a constructor `(decimal oldPrice, decimal newPrice)` and get-only `OldPrice` and `NewPrice`.
- `class Stock` with a constructor `Stock(string symbol, decimal price)`, a get-only `Symbol`, `public event EventHandler<PriceChangedEventArgs> PriceChanged;` and a `Price` property whose setter:
  - throws `ArgumentOutOfRangeException` for a negative price;
  - does **nothing** if the new price equals the current one (no event for a non-change);
  - otherwise stores the new price **first**, then raises `PriceChanged` with `this` as the sender, so a handler that reads `Price` sees the new value.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
The setter needs a backing field: `private decimal _price;`.
---
`if (value == _price) return; decimal old = _price; _price = value; PriceChanged?.Invoke(this, new PriceChangedEventArgs(old, value));`
---
The constructor sets `_price` directly: creating a stock is not a price *change*.
```

```challenge
class PriceChangedEventArgs : EventArgs
{
    public PriceChangedEventArgs(decimal oldPrice, decimal newPrice)
    {
        // TODO
    }

    public decimal OldPrice { get; }
    public decimal NewPrice { get; }
}

class Stock
{
    public Stock(string symbol, decimal price)
    {
        // TODO
    }

    public string Symbol { get; }

    public event EventHandler<PriceChangedEventArgs> PriceChanged;

    public decimal Price { get; set; } // TODO: raise PriceChanged when the price really changes
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
string Watch(Stock s, params decimal[] prices) { var log = new List<string>(); s.PriceChanged += (sender, e) => log.Add($"{((Stock)sender).Symbol} {e.OldPrice}->{e.NewPrice}"); foreach (var p in prices) s.Price = p; return string.Join(", ", log); }
bool PriceFirst() { var s = new Stock("Z", 1m); decimal seen = 0; s.PriceChanged += (o, e) => seen = ((Stock)o).Price; s.Price = 3m; return seen == 3m; }
bool NoSubscribers() { var s = new Stock("Q", 2m); s.Price = 4m; return s.Price == 4m; }
assert Watch(new Stock("ACME", 10m), 12m, 11m) == "ACME 10->12, ACME 12->11" && new Stock("ACME", 10m).Price == 10m
assert Watch(new Stock("ACME", 10m), 10m, 10m) == "" && Watch(new Stock("X", 5m), 5m, 6m, 6m) == "X 5->6"
assert PriceFirst() && NoSubscribers()
assert Throws<ArgumentOutOfRangeException>(() => new Stock("N", 1m).Price = -1m)
assert typeof(PriceChangedEventArgs).BaseType == typeof(EventArgs) && typeof(Stock).GetEvent("PriceChanged") != null
```

```solution
class PriceChangedEventArgs : EventArgs
{
    public PriceChangedEventArgs(decimal oldPrice, decimal newPrice)
    {
        OldPrice = oldPrice;
        NewPrice = newPrice;
    }

    public decimal OldPrice { get; }
    public decimal NewPrice { get; }
}

class Stock
{
    private decimal _price;

    public Stock(string symbol, decimal price)
    {
        Symbol = symbol;
        _price = price;
    }

    public string Symbol { get; }

    public event EventHandler<PriceChangedEventArgs> PriceChanged;

    public decimal Price
    {
        get => _price;
        set
        {
            if (value < 0) throw new ArgumentOutOfRangeException(nameof(value));
            if (value == _price) return;
            decimal old = _price;
            _price = value;
            PriceChanged?.Invoke(this, new PriceChangedEventArgs(old, value));
        }
    }
}
```

## Challenge: newsletter_subscribers

Write a `Newsletter` class:

- `public event Action<string> Published;`
- `public int SubscriberCount`: how many handlers are attached. A delegate keeps its handlers in an invocation list: `Published?.GetInvocationList().Length ?? 0`.
- `public int Publish(string issue)`: raises `Published` with the issue and returns how many handlers were told. A blank issue throws `ArgumentException`.

Two things about `-=` that the tests check: it removes **the same delegate** that was added, so keep the handler in a variable if you'll want to unsubscribe. Writing `-= s => calls++` creates a brand-new lambda and removes nothing. And a handler added twice is called twice.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Inside the class, `Published` is the delegate itself, so you can ask it things: `Published?.GetInvocationList().Length ?? 0`.
---
`Publish`: validate, then `Published?.Invoke(issue); return SubscriberCount;`.
---
Subscribing and unsubscribing happen outside, with `+=` and `-=`; the class doesn't need methods for them.
```

```challenge
class Newsletter
{
    public event Action<string> Published;

    public int SubscriberCount => 0; // TODO

    public int Publish(string issue)
    {
        // TODO
        throw new NotImplementedException();
    }
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
bool Unsub() { var n = new Newsletter(); var got = new List<string>(); Action<string> h = s => got.Add(s); n.Published += h; n.Publish("#1"); n.Published -= h; n.Publish("#2"); return got.Count == 1 && got[0] == "#1" && n.SubscriberCount == 0; }
bool LambdaUnsub() { var n = new Newsletter(); int calls = 0; n.Published += s => calls++; n.Published -= s => calls++; n.Publish("#1"); return calls == 1 && n.SubscriberCount == 1; }
bool Twice() { var n = new Newsletter(); int calls = 0; Action<string> h = s => calls++; n.Published += h; n.Published += h; int told = n.Publish("x"); return calls == 2 && told == 2; }
assert new Newsletter().SubscriberCount == 0 && new Newsletter().Publish("quiet") == 0
assert Unsub()
assert LambdaUnsub() && Twice()
assert Throws<ArgumentException>(() => new Newsletter().Publish(" ")) && Throws<ArgumentException>(() => new Newsletter().Publish(null))
```

```solution
class Newsletter
{
    public event Action<string> Published;

    public int SubscriberCount => Published?.GetInvocationList().Length ?? 0;

    public int Publish(string issue)
    {
        if (string.IsNullOrWhiteSpace(issue)) throw new ArgumentException("issue is required", nameof(issue));
        Published?.Invoke(issue);
        return SubscriberCount;
    }
}
```
