---
series: csharp-fundamentals
level: 23
title: Async & Await
lang: csharp
---

# Async & Await

Every method so far has run to completion before returning — the calling code waits, doing nothing else, for however long the method takes. A method reading a file, calling a web service, or waiting on any real-world delay doesn't need to block the entire program while it waits. `async`/`await` let a method pause at the exact point it's genuinely waiting on something, without blocking whatever called it.

## A Method That Awaits

```csharp
using System;
using System.Threading.Tasks;

class Program
{
    static async Task<int> FetchValueAsync()
    {
        await Task.Delay(100);
        return 42;
    }

    static void Main()
    {
        int result = FetchValueAsync().GetAwaiter().GetResult();
        Console.WriteLine(result);
    }
}
```

```output
42
```

`static async Task<int> FetchValueAsync()` — `async` marks the method as one that can `await` inside it. `Task<int>` — not a plain `int` — is the real return type: a `Task<int>` represents "an `int`, eventually, once the work finishes," not the number itself.

`await Task.Delay(100);` — pauses `FetchValueAsync` for `100` milliseconds, standing in for any real wait (a network call, a disk read). This is `Task.Delay`, not `Thread.Sleep` — the real, structural difference the next example makes visible.

`FetchValueAsync().GetAwaiter().GetResult();` — calls the async method and blocks until its `Task<int>` actually completes, extracting the real `int` result. This project's own `Main` cannot itself be `async` — `.GetAwaiter().GetResult()` is the real, correct way to call into async code from a method that isn't.

**CS lens:** `Task<T>` is the concrete meaning of "a value that doesn't exist yet." Code holding a `Task<int>` has a real, live handle to eventually-available work — genuinely different from holding an `int` directly, which always already has its value.

## await Doesn't Block the Thread It Runs On

```csharp
using System;
using System.Threading;
using System.Threading.Tasks;

class Program
{
    static async Task<int> SlowCalculationAsync()
    {
        await Task.Delay(50);
        return 7 * 6;
    }

    static void Main()
    {
        Console.WriteLine("Starting");
        var task = SlowCalculationAsync();
        Console.WriteLine("Calculation started, not finished yet");

        int result = task.GetAwaiter().GetResult();
        Console.WriteLine("Result: " + result);
    }
}
```

```output
Starting
Calculation started, not finished yet
Result: 42
```

`var task = SlowCalculationAsync();` — starts the async method running, but does **not** wait for it here. The very next line, `Console.WriteLine("Calculation started, not finished yet")`, runs immediately — proof that starting an async call and waiting for its result are two genuinely separate steps.

`task.GetAwaiter().GetResult();` — only *this* line actually waits for `SlowCalculationAsync` to finish, and only right here does the real result become available.

**SE lens:** This is the entire real point of `async`/`await`: a caller can start a slow operation, go do other real work in the meantime (in a genuine, real UI application: keep the window responsive, exactly the way Lesson 51 of the WPF curriculum proved with a real, measured `DispatcherTimer`), and only actually wait for the result at the exact point it's genuinely needed.

```check
An `async` method reaches `await Task.Delay(1000)`. What does the thread that called it do during that second?
- [x] It gets the unfinished task back straight away and carries on; the rest of the method runs when the delay ends :: That's the whole point: waiting without blocking.
- [ ] It sleeps for the second, like `Thread.Sleep(1000)` :: That's blocking, which `await` avoids.
- [ ] It runs the rest of the method immediately, skipping the delay :: The rest waits for the delay.
```

```check
You start three downloads that take 1, 2 and 3 seconds, then `await Task.WhenAll(...)`. About how long is the wait?
- [ ] 6 seconds :: That's awaiting them one after another.
- [x] About 3 seconds: they run at the same time, and `WhenAll` finishes when the slowest does :: Start all the tasks first, then await them together.
- [ ] 1 second :: That's `WhenAny`, which finishes with the first.
```

## Awaiting Multiple Tasks

```csharp
using System;
using System.Threading.Tasks;

class Program
{
    static async Task<int> ComputeAsync(int x)
    {
        await Task.Delay(20);
        return x * x;
    }

    static async Task<int> SumSquaresAsync(int a, int b)
    {
        int squareA = await ComputeAsync(a);
        int squareB = await ComputeAsync(b);
        return squareA + squareB;
    }

    static void Main()
    {
        int result = SumSquaresAsync(3, 4).GetAwaiter().GetResult();
        Console.WriteLine(result);
    }
}
```

```output
25
```

`int squareA = await ComputeAsync(a);` — inside an `async` method, `await` reads almost like ordinary, synchronous code: "run this, and give me the real result" — even though, underneath, `ComputeAsync` genuinely paused and resumed. This is the real value `async`/`await` adds over the raw `Task` machinery alone: code that *waits for* several async steps in sequence reads top-to-bottom, the same as any other method, instead of needing explicit callback-passing.

`SumSquaresAsync(3, 4)` — itself `async`, `await`s two separate calls to `ComputeAsync` in turn, then returns their sum once both are done: `3² + 4² = 9 + 16 = 25`.

## Challenge: async_max

Write two async methods (nothing brings `System.Threading.Tasks` into scope here, so the full names are used):

- `static async System.Threading.Tasks.Task<int> MaxAsync(int a, int b)`: waits 10 ms with `await System.Threading.Tasks.Task.Delay(10)`, then returns the larger number. It must really `await`: the task it returns should still be running when the caller gets it.
- `static async System.Threading.Tasks.Task<int> LargestAsync(IEnumerable<System.Threading.Tasks.Task<int>> tasks)`: waits for all the given tasks and returns the largest result. No tasks throws `InvalidOperationException`.

`Thread.Sleep(10)` or `Task.Delay(10).Wait()` would block the caller for the whole wait and hand back a task that's already finished.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`await System.Threading.Tasks.Task.Delay(10); return Math.Max(a, b);`. An `async` method's `return` gives a plain `int`; the compiler wraps it in the `Task<int>`.
---
`int[] results = await System.Threading.Tasks.Task.WhenAll(tasks);` waits for every task and gives back their results in order.
---
Then `if (results.Length == 0) throw new InvalidOperationException("no tasks"); return results.Max();`.
```

```challenge
static async System.Threading.Tasks.Task<int> MaxAsync(int a, int b)
{
    // TODO
    throw new NotImplementedException();
}

static async System.Threading.Tasks.Task<int> LargestAsync(IEnumerable<System.Threading.Tasks.Task<int>> tasks)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
int Wait(System.Threading.Tasks.Task<int> t) => t.GetAwaiter().GetResult();
bool NotBlocking() { var t = MaxAsync(1, 2); bool pending = !t.IsCompleted; return pending && Wait(t) == 2; }
assert Wait(MaxAsync(3, 7)) == 7 && Wait(MaxAsync(10, 2)) == 10 && Wait(MaxAsync(-1, -10)) == -1 && Wait(MaxAsync(5, 5)) == 5
assert Wait(LargestAsync(new[] { MaxAsync(1, 2), MaxAsync(9, 3), MaxAsync(-5, 4) })) == 9
assert Wait(LargestAsync(new[] { System.Threading.Tasks.Task.FromResult(-3), System.Threading.Tasks.Task.FromResult(-8) })) == -3
assert Throws<InvalidOperationException>(() => Wait(LargestAsync(new System.Threading.Tasks.Task<int>[0])))
assert NotBlocking()
```

```solution
static async System.Threading.Tasks.Task<int> MaxAsync(int a, int b)
{
    await System.Threading.Tasks.Task.Delay(10);
    return Math.Max(a, b);
}

static async System.Threading.Tasks.Task<int> LargestAsync(IEnumerable<System.Threading.Tasks.Task<int>> tasks)
{
    int[] results = await System.Threading.Tasks.Task.WhenAll(tasks);
    if (results.Length == 0) throw new InvalidOperationException("no tasks");
    return results.Max();
}
```

## Challenge: fetch_all

`FetchAsync(int delayMs)` is given: it pretends to download something by waiting `delayMs` milliseconds, then returns `delayMs`. Write `static async System.Threading.Tasks.Task<int[]> FetchAllAsync(int[] delays)` that fetches them all **at the same time** and returns the results in the same order as `delays`.

Awaiting inside the loop, `foreach (int d in delays) results.Add(await FetchAsync(d));`, works but runs them one after another: four 300 ms fetches take 1.2 seconds. Start every task first, then await them together, and the four take about 300 ms. The tests time it.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Calling an async method starts it and returns its task immediately. Collect the tasks without awaiting: `tasks.Add(FetchAsync(d));`.
---
Then `return await System.Threading.Tasks.Task.WhenAll(tasks);`. The array it produces is in the order the tasks were given, not the order they finished.
---
An empty `delays` gives an empty `tasks` list, and `WhenAll` of nothing finishes at once with an empty array.
```

```challenge
static async System.Threading.Tasks.Task<int> FetchAsync(int delayMs)
{
    await System.Threading.Tasks.Task.Delay(delayMs);
    return delayMs;
}

static async System.Threading.Tasks.Task<int[]> FetchAllAsync(int[] delays)
{
    // TODO: start every fetch, then await them together
    throw new NotImplementedException();
}
```

```test
int[] Wait(System.Threading.Tasks.Task<int[]> t) => t.GetAwaiter().GetResult();
long Ms(Action a) { var sw = System.Diagnostics.Stopwatch.StartNew(); a(); return sw.ElapsedMilliseconds; }
assert string.Join(",", Wait(FetchAllAsync(new[] { 30, 10, 20 }))) == "30,10,20"
assert Wait(FetchAllAsync(new int[0])).Length == 0
assert Ms(() => Wait(FetchAllAsync(new[] { 300, 300, 300, 300 }))) < 900
assert Ms(() => Wait(FetchAllAsync(new[] { 250, 50 }))) >= 240
```

```solution
static async System.Threading.Tasks.Task<int> FetchAsync(int delayMs)
{
    await System.Threading.Tasks.Task.Delay(delayMs);
    return delayMs;
}

static async System.Threading.Tasks.Task<int[]> FetchAllAsync(int[] delays)
{
    var tasks = new List<System.Threading.Tasks.Task<int>>();
    foreach (int d in delays)
    {
        tasks.Add(FetchAsync(d));
    }
    return await System.Threading.Tasks.Task.WhenAll(tasks);
}
```

## Challenge: timeout_and_fallback

Real calls fail and stall. Write two async helpers:

- `static async System.Threading.Tasks.Task<string> WithFallbackAsync(Func<System.Threading.Tasks.Task<string>> fetch, string fallback)`: returns what `fetch` produces, or `fallback` if it fails with `InvalidOperationException`. Other exceptions are bugs: let them through.
- `static async System.Threading.Tasks.Task<string> WithTimeoutAsync(System.Threading.Tasks.Task<string> work, int milliseconds)`: returns the work's result if it finishes within the time; otherwise throws `TimeoutException`. If the work itself fails in time, its exception comes through unchanged.

`await` inside a `try` catches an async failure just like a normal one. Reading `.Result` instead would block, and would wrap the error in an `AggregateException` that your `catch` doesn't match.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
`try { return await fetch(); } catch (InvalidOperationException) { return fallback; }`. A `fetch` that throws before it even returns a task is caught too, because the call is inside the `try`.
---
Race the work against a timer: `var timer = System.Threading.Tasks.Task.Delay(milliseconds); var first = await System.Threading.Tasks.Task.WhenAny(work, timer);`.
---
`if (first == timer) throw new TimeoutException(...);` otherwise `return await work;`. Awaiting the finished task gives its result, or rethrows its own exception.
```

```challenge
static async System.Threading.Tasks.Task<string> WithFallbackAsync(Func<System.Threading.Tasks.Task<string>> fetch, string fallback)
{
    // TODO
    throw new NotImplementedException();
}

static async System.Threading.Tasks.Task<string> WithTimeoutAsync(System.Threading.Tasks.Task<string> work, int milliseconds)
{
    // TODO
    throw new NotImplementedException();
}
```

```test
bool Throws<T>(Action action) where T : Exception { try { action(); return false; } catch (T) { return true; } }
string Wait(System.Threading.Tasks.Task<string> t) => t.GetAwaiter().GetResult();
async System.Threading.Tasks.Task<string> After(int ms, string value) { await System.Threading.Tasks.Task.Delay(ms); return value; }
async System.Threading.Tasks.Task<string> Fails(int ms) { await System.Threading.Tasks.Task.Delay(ms); throw new InvalidOperationException("down"); }
async System.Threading.Tasks.Task<string> Broken() { await System.Threading.Tasks.Task.Delay(1); throw new ArgumentException("bug"); }
assert Wait(WithFallbackAsync(() => After(10, "live"), "cached")) == "live" && Wait(WithFallbackAsync(() => Fails(10), "cached")) == "cached" && Wait(WithFallbackAsync(() => throw new InvalidOperationException("now"), "cached")) == "cached"
assert Throws<ArgumentException>(() => Wait(WithFallbackAsync(Broken, "cached")))
assert Wait(WithTimeoutAsync(After(10, "fast"), 1000)) == "fast"
assert Throws<TimeoutException>(() => Wait(WithTimeoutAsync(After(2000, "slow"), 50)))
assert Throws<InvalidOperationException>(() => Wait(WithTimeoutAsync(Fails(5), 1000)))
```

```solution
static async System.Threading.Tasks.Task<string> WithFallbackAsync(Func<System.Threading.Tasks.Task<string>> fetch, string fallback)
{
    try
    {
        return await fetch();
    }
    catch (InvalidOperationException)
    {
        return fallback;
    }
}

static async System.Threading.Tasks.Task<string> WithTimeoutAsync(System.Threading.Tasks.Task<string> work, int milliseconds)
{
    var timer = System.Threading.Tasks.Task.Delay(milliseconds);
    var first = await System.Threading.Tasks.Task.WhenAny(work, timer);
    if (first == timer) throw new TimeoutException($"No answer within {milliseconds} ms");
    return await work;
}
```
