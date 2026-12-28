---
title: "Making and Wrapping"
runtime: dotnet
---

Someone says that your site feels slow. Which page? Framework can't tell you. Its log says when each request was answered, and not how long that took.

You already know what shape the repair will have, because you built two like it: `HeadAsGet` and `CatchErrors`. In 1994 four authors collected 23 such shapes, each of which programmers had been inventing again and again, and gave them names. They called them **design patterns**. The names are worth having: "put a decorator round it" is a whole design in five words. They're also widely misused, by people and by AI agents, who add the shape without having the problem.

So for every pattern in this lesson you'll ask four questions: which problem does it solve, what does it hide, what does it cost, and when should you leave it alone?

**By the end you can:**

- Write a decorator and an adapter, and say how they differ (A).
- Test code that measures time without waiting (A).
- Show with two tests what a singleton costs, and repair it (A).
- Recognize twelve patterns by the problem they solve, and turn one down when the problem isn't there (R).

**You need:** 03-03-01 (wrappers, `CatchErrors`, class diagrams) and 03-02-03 (injection, `TimeProvider`). Commands run inside `framework`.

## Which page is slow? {#which-page-is-slow}

Give the demo a page that takes its time. In `samples/Framework.Demo/Program.cs` there's one new `Map` line and one new class, `Slow`:

```csharp file=framework/samples/Framework.Demo/Program.cs
using Framework.Core;
using Framework.Hosting;
using Framework.Middleware;
using Framework.Routing;

// The one place that chooses the parts and joins them.
var router = new Router(new NotFoundHandler());
router.Map("GET", "/", new Hello());
router.Map("GET", "/slow", new Slow());
router.Map("GET", "/broken", new Broken());
var app = new HeadAsGet(new CatchErrors(router, Console.Error));
var host = new Host(app, TimeProvider.System, Console.Error);
host.Run(new LineTransport(Console.In, Console.Out));

class Hello : IHandler
{
    public Response Handle(Request request) => Response.Text("hello");
}

// A page that takes its time, to have something to measure.
class Slow : IHandler
{
    public Response Handle(Request request)
    {
        Thread.Sleep(400);
        return Response.Text("done at last");
    }
}

// A page with a fault in it, to see what happens to the others.
class Broken : IHandler
{
    public Response Handle(Request request) => throw new InvalidOperationException("the shelf is empty");
}
```

`Thread.Sleep(400)` does nothing for 400 milliseconds. Run it, and type `GET /` and then `GET /slow`:

```
dotnet run --project samples/Framework.Demo
```

```
2026-12-27 09:12:40Z GET / 200
200 hello
2026-12-27 09:12:44Z GET /slow 200
200 done at last
```

You can feel the wait. The log can't: both lines look the same.

```predict
question: The two times in the log are four seconds apart. Does that tell you that /slow took four seconds?
choice: Yes: one was answered four seconds after the other
choice: No: most of those seconds went by while you were typing
answer: No: most of those seconds went by while you were typing
explain: The log has one time for each request, taken at the end. A duration needs two times, one before and one after, round the same piece of work.
```

Stop the program (Ctrl+Z and Enter on Windows, Ctrl+D elsewhere).

```check
contains framework/samples/Framework.Demo/Program.cs "/slow" -- Add the page that takes its time.
run "cd framework; dotnet build" stdout="0 Error(s)" -- The solution should build.
```

## Two kinds of clock {#two-kinds-of-clock}

A duration is the time after, less the time before. Which clock do you read? The obvious one says what time of day it is, and that one has a habit you wouldn't expect:

```trace python A clock that's put right while you measure
class Computer:
    def __init__(self):
        self.time_of_day = 36000    # 10:00:00, in seconds
        self.counter = 500          # only ever counts up
    def wait(self, seconds):
        self.time_of_day += seconds
        self.counter += seconds
    def put_right(self, seconds):
        self.time_of_day += seconds

pc = Computer()
day, count = pc.time_of_day, pc.counter
pc.wait(3)
pc.put_right(-5)                    # it was five seconds fast
print("by the time of day:", pc.time_of_day - day)
print("by the counter:    ", pc.counter - count)
> Put the clock right by +5 instead. Is the answer easier or harder to recognize as wrong?
```

Computers do this all the time: they ask a server what time it is, and correct themselves. So the time of day can jump, and a page can seem to take minus two seconds. A counter that only counts up has no such trouble. It can't tell you what time it is, and for a duration nobody asks.

`TimeProvider`, the clock you've been handing to `Host`, has both:

| Call | Gives | Use it for |
|---|---|---|
| `clock.GetUtcNow()` | the time of day | "when did this happen?" |
| `clock.GetTimestamp()` | the counter, in ticks | "how long did this take?" |
| `clock.GetElapsedTime(start)` | the time since the tick `start` | the subtraction, done for you |

Here's the sum that the last one does. How many ticks go by in a second depends on the computer, and the clock knows it as `TimestampFrequency`:

| Ticks before | Ticks after | Ticks between | Ticks in a second | Time |
|---|---|---|---|---|
| 5,000 | 5,040 | 40 | 1,000 | 40 ÷ 1,000 = 0.04 s = 40 ms |
| 82,000,000 | 86,000,000 | 4,000,000 | 10,000,000 | 4,000,000 ÷ 10,000,000 = 0.4 s = 400 ms |

Why divide? Ticks divided by ticks-in-a-second leaves seconds, just as eggs divided by eggs-in-a-box leaves boxes.

```predict
question: A program takes the counter before and after, subtracts, and prints "4000000 ms" on your computer. What was forgotten?
choice: To take the first reading
choice: To divide by the ticks in a second
answer: To divide by the ticks in a second
explain: 4,000,000 is the number of ticks between, straight from the table. It's 0.4 seconds only once you know that this counter makes 10,000,000 ticks in one. GetElapsedTime does this for you, so you can't forget it.
```

## Where the measuring goes {#where-the-measuring-goes}

Which class should do it? It applies to every page, it mustn't change any answer, and some applications won't want it. That's the problem `CatchErrors` solved, so it gets the same shape: a handler that has a handler.

Create `src/Framework.Middleware/Timed.cs`. Everything is there but the measuring:

```csharp file=framework/src/Framework.Middleware/Timed.cs
using Framework.Core;

namespace Framework.Middleware;

/// <summary>
/// Writes to the log how long the inner handler took for each request, and
/// passes the request and its answer on as they are.
/// </summary>
public sealed class Timed(IHandler inner, TimeProvider clock, TextWriter log) : IHandler
{
    public Response Handle(Request request)
    {
        var took = TimeSpan.Zero;
        var answer = inner.Handle(request);
        log.WriteLine($"{request.Method} {request.Path} took {took.TotalMilliseconds:F0} ms");
        return answer;
    }
}
```

A `TimeSpan` is a length of time. `TotalMilliseconds` gives it in milliseconds, and `:F0` writes a number with no digits after the point.

Build: `0 Error(s)`, and a warning, `Parameter 'clock' is unread`. The compiler has seen what's missing: the class was given a clock and never looks at it.

```predict
question: Host has a clock and a log already. Why not measure there?
choice: Host would be too slow
choice: It would then be there for every application, and round the whole row only, never round one part of it
choice: Host doesn't see the answers
answer: It would then be there for every application, and round the whole row only, never round one part of it
explain: It's a fair alternative, and shorter. As a wrapper, though, it can be left out, and it can be put round a single page when you want to know about that one.
```

```check
contains framework/src/Framework.Middleware/Timed.cs "class Timed(IHandler inner, TimeProvider clock, TextWriter log) : IHandler" -- Timed should be a handler that is given a handler, a clock and a log.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Middleware should build with Timed.cs.
```

## A test that doesn't wait {#a-test-that-doesnt-wait}

Say what's right before you write it. A test with a real clock would have to sleep, and a sleep of 40 ms takes 41 one day and 55 the next. So the test brings a clock of its own, one that moves only when it's told to. Create `tests/Framework.Middleware.Tests/TimedTests.cs`:

```csharp file=framework/tests/Framework.Middleware.Tests/TimedTests.cs
using Framework.Core;

namespace Framework.Middleware.Tests;

// A clock that moves only when a test moves it: 1000 ticks to the second,
// so one tick is a millisecond.
public class MovingClock : TimeProvider
{
    private long ticks = 5000;
    public override long TimestampFrequency => 1000;
    public override long GetTimestamp() => ticks;
    public void Pass(int milliseconds) => ticks += milliseconds;
}

// A page that takes as long as you say, without anyone waiting.
public class Takes(int milliseconds, MovingClock clock) : IHandler
{
    public Response Handle(Request request)
    {
        clock.Pass(milliseconds);
        return Response.Text($"{request.Method} {request.Path}");
    }
}

public class TimedTests
{
    private readonly MovingClock clock = new();
    private readonly StringWriter log = new();

    [Fact]
    public void The_log_says_how_long_the_page_took()
    {
        new Timed(new Takes(40, clock), clock, log).Handle(new Request("GET", "/shelf"));
        Assert.Equal("GET /shelf took 40 ms", log.ToString().Trim());
    }

    [Fact]
    public void The_request_and_the_answer_pass_through_as_they_are()
    {
        var answer = new Timed(new Takes(40, clock), clock, log).Handle(new Request("POST", "/notes"));
        Assert.Equal(Response.Text("POST /notes"), answer);
    }
}
```

`MovingClock` inherits from `TimeProvider`, and 03-03-01 said when that's right: the class was made for it. The first row of the table with ticks is this clock. Run these two tests, and only these:

```
dotnet test tests/Framework.Middleware.Tests --filter TimedTests
```

```predict
question: What does the first test say?
choice: It passes
choice: Expected "GET /shelf took 40 ms", got "GET /shelf took 0 ms"
choice: Expected "GET /shelf took 40 ms", got "GET /shelf took 5040 ms"
answer: Expected "GET /shelf took 40 ms", got "GET /shelf took 0 ms"
explain: took is TimeSpan.Zero, whatever the page does. One test fails. The other passes already, because the stub does hand the request and the answer on.
```

```check
run "cd framework; dotnet test tests/Framework.Middleware.Tests --filter TimedTests" exit=1 stdout="Failed:     1, Passed:     1" -- One test should fail for now: the one that expects 40 ms.
```

## Your turn: how long did it take? {#write-timed}

`Timed.Handle` has to know how long `inner.Handle(request)` took. Do it by hand first, with the test's clock and its page that takes 40 ms:

| Moment | The counter says | What you'd write down |
|---|---|---|
| Just before the inner handler is called | 5000 | 5000, the start |
| Just after it has answered | 5040 | |
| When you ask how long it has been since the start | 5040 | 5040 − 5000 = 40 ticks, so 40 ms |

You have all the C# you need from the table of clock calls. Write the measuring in `Timed.cs`. You're done when both tests pass and the warning about `clock` is gone.

```hints
nudge: The table has three moments and your method has three things to do. Which of them comes before the call to the inner handler?
concept: You can only learn how long something took by noting where the counter was before it began. So one new line goes above the call. The line that makes took can't stay where it is, because at that point nothing has happened yet.
shape: Four lines of work, in this order: var start is the clock's timestamp. var answer is what the inner handler says. var took is the clock's elapsed time since start. Then the log line, as it was.
answer: The method in src/Framework.Middleware/Timed.cs:
~~~csharp
    public Response Handle(Request request)
    {
        var start = clock.GetTimestamp();
        var answer = inner.Handle(request);
        var took = clock.GetElapsedTime(start);
        log.WriteLine($"{request.Method} {request.Path} took {took.TotalMilliseconds:F0} ms");
        return answer;
    }
~~~
Two slips to look for. If you read the clock with GetElapsedTime above the call, nothing has been measured and you get 0 ms. And if you subtract two values of GetUtcNow(), you get 0 ms in the test as well, because MovingClock moves only the counter. That's the clock that can be put right while you measure.
```

```check
run "cd framework; dotnet test tests/Framework.Middleware.Tests --filter TimedTests" stdout="Passed:     2" without="Failed!" -- Both tests of Timed should pass: a page that takes 40 ms should be logged as 40 ms.
run "cd framework; dotnet build --no-incremental src/Framework.Middleware" stdout="0 Error(s)" without="CS9113" -- Timed should read the clock it's given.
```

## Its name is Decorator {#its-name-is-decorator}

Put it in the demo. In `Program.cs`, change the line that begins `var app`:

```csharp
var app = new Timed(new HeadAsGet(new CatchErrors(router, Console.Error)), TimeProvider.System, Console.Error);
```

Run it, and type `GET /`, `GET /slow` and `GET /broken`. Your numbers will differ a little:

```
GET / took 1 ms
GET /slow took 414 ms
GET /broken failed: the shelf is empty
GET /broken took 0 ms
```

There's your slow page. And the wrapper has a name now. A **Decorator** is an object that has the same interface as the one it holds, and adds something to it. Ask it the four questions:

| Question | Decorator |
|---|---|
| Problem | Add behaviour to an object without changing its class, in any combination |
| Hides | Whether the caller is talking to the thing itself or to a wrapper |
| Costs | Another object in the row, another line in every list of calls, and an order that matters |
| Leave it | When only one page needs it: write it in that page |

**Break it.** `Timed` is outermost. Put it inside `CatchErrors` and see what you lose:

```csharp
var app = new HeadAsGet(new CatchErrors(new Timed(router, TimeProvider.System, Console.Error), Console.Error));
```

```predict
question: You type GET /broken. What does Timed write now?
choice: The same as before
choice: 0 ms
choice: Nothing
answer: Nothing
explain: The exception leaves Timed.Handle in the middle, at the call to the inner handler, and the line that writes the log is never reached. Outside CatchErrors there's always an answer, so there's always a time. A page that fails after ten seconds is exactly the one you'd want to know about.
```

Put `Timed` back on the outside, and commit:

```
git add src tests samples
git commit -m "Log how long each request takes, with a decorator"
```

```check
run "cd kit; .venv/Scripts/python -c \"import re, subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='GET /' + chr(10) + 'GET /slow' + chr(10) + 'GET /broken' + chr(10), capture_output=True, text=True); t = dict(re.findall('GET (/[a-z]*) took ([0-9]+) ms', r.stderr)); print(sorted(t), int(t.get('/slow', 0)) >= 350)\"" stdout="['/', '/broken', '/slow'] True" -- The demo should log a time for all three pages, the failing one too, and about 400 ms for /slow.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('src/Framework.Middleware/Timed.cs' in files, 'tests/Framework.Middleware.Tests/TimedTests.cs' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True" -- Commit Timed and its tests, with nothing left over.
```

## A page that's only a function {#a-page-thats-only-a-function}

Look at the demo again. `Hello` is a class of four lines round one expression, and `Slow` and `Broken` aren't much better. A page is often just a function: a request goes in, a response comes out. C# can write that function in a few characters, `request => Response.Text("hello")`, called a **lambda**.

**Break it.** Try to use one. In `Program.cs`, change `new Hello()` to a lambda, and build:

```csharp
router.Map("GET", "/", request => Response.Text("hello"));
```

```
error CS1660: Cannot convert lambda expression to type 'IHandler' because it is not a delegate type
```

```predict
question: The function does exactly what a handler does. What's in the way?
choice: It returns the wrong type
choice: Map asks for an object with a Handle method, and a function hasn't got one
answer: Map asks for an object with a Handle method, and a function hasn't got one
explain: A delegate type is C#'s type for "a function", such as Func<Request, Response>. IHandler is an interface, and the two don't fit together. Nothing is wrong with either. They have different plugs.
```

You carry an adapter when you travel for the same reason. You could change `Map`, but then `CatchErrors`, `Under` and every other place that takes a handler would need changing too. Put `new Hello()` back, and make the adapter. Create `src/Framework.Core/FunctionHandler.cs`:

```csharp file=framework/src/Framework.Core/FunctionHandler.cs
namespace Framework.Core;

/// <summary>
/// Makes a handler out of a function, for a page too small to need a class.
/// </summary>
public sealed class FunctionHandler(Func<Request, Response> answer) : IHandler
{
    public Response Handle(Request request) => answer(request);
}
```

An **Adapter** gives something you have the interface that somebody else asks for. `LineTransport` is one too, from 03-02-03: it has a `TextReader` and a `TextWriter`, and makes an `ITransport` of them.

It's in Core because it knows nothing but Core's own types, like `NotFoundHandler`. Build: `0 Error(s)`.

```check
contains framework/src/Framework.Core/FunctionHandler.cs "class FunctionHandler(Func<Request, Response> answer) : IHandler" -- FunctionHandler should be a handler that is given a function.
contains framework/samples/Framework.Demo/Program.cs "new Hello()" -- Put new Hello() back for now.
run "cd framework; dotnet build" stdout="0 Error(s)" -- The solution should build with FunctionHandler.cs.
```

## The adapter, tested {#the-adapter-tested}

Create `tests/Framework.Core.Tests/FunctionHandlerTests.cs`:

```csharp file=framework/tests/Framework.Core.Tests/FunctionHandlerTests.cs
using Framework.Core;

namespace Framework.Core.Tests;

public class FunctionHandlerTests
{
    [Fact]
    public void The_function_gets_the_request_and_its_answer_comes_back()
    {
        IHandler page = new FunctionHandler(request => Response.Text($"you sent {request.Body}"));
        Assert.Equal(Response.Text("you sent milk"), page.Handle(new Request("POST", "/notes", body: "milk")));
    }
}
```

The adapter's whole job is to lose nothing on the way: not the request going in, and not the answer coming out. So the test sends a body, and looks for it in the answer.

```
dotnet test tests/Framework.Core.Tests
```

`Passed!`, with no failures.

```check
contains framework/tests/Framework.Core.Tests/FunctionHandlerTests.cs "new FunctionHandler(" -- Create the adapter's test.
run "cd framework; dotnet test tests/Framework.Core.Tests" stdout="Passed!" without="Failed!" -- Core's tests should pass, the new one too.
```

## Three classes fewer {#three-classes-fewer}

Now the three classes at the bottom of the demo can go. `Program.cs` becomes:

```csharp file=framework/samples/Framework.Demo/Program.cs
using Framework.Core;
using Framework.Hosting;
using Framework.Middleware;
using Framework.Routing;

// The one place that chooses the parts and joins them.
var router = new Router(new NotFoundHandler());
router.Map("GET", "/", new FunctionHandler(_ => Response.Text("hello")));
// A page that takes its time, and one with a fault in it.
router.Map("GET", "/slow", new FunctionHandler(_ => { Thread.Sleep(400); return Response.Text("done at last"); }));
router.Map("GET", "/broken", new FunctionHandler(_ => throw new InvalidOperationException("the shelf is empty")));
var app = new Timed(new HeadAsGet(new CatchErrors(router, Console.Error)), TimeProvider.System, Console.Error);
var host = new Host(app, TimeProvider.System, Console.Error);
host.Run(new LineTransport(Console.In, Console.Out));
```

The name `_` says "there's a parameter here, and I don't use it". Run `dotnet test`, then the demo: the same answers as before, from a file half as long.

```predict
question: Timed and FunctionHandler both hold something and pass the call on. How do you tell a decorator from an adapter?
choice: A decorator holds the same interface that it has. An adapter holds a different one
choice: An adapter is smaller
choice: A decorator comes from a library
answer: A decorator holds the same interface that it has. An adapter holds a different one
explain: Handler in, handler out: a decorator, and you can put ten of them round each other. Function in, handler out: an adapter, and a second one round the first makes no sense, because there's nothing left to convert.
```

An adapter costs one more name to learn. Leave it out when you own both sides and could give them the same interface to begin with. Commit:

```
git add src tests samples
git commit -m "Let a function be a page, with an adapter"
```

```check
run "cd framework; dotnet test" stdout="Passed!" without="Failed!" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='GET /' + chr(10) + 'GET /slow' + chr(10) + 'GET /broken' + chr(10), capture_output=True, text=True); print([l.strip() for l in r.stdout.splitlines()])\"" stdout="['200 hello', '200 done at last', '500 something went wrong here']" -- The demo should answer as it did with the three classes.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('src/Framework.Core/FunctionHandler.cs' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit the adapter, its test and the shorter demo, with nothing left over.
```

## One for everybody {#one-for-everybody}

Those were patterns for wrapping. The next few are about *making* objects, and the best known of them does the most harm. A **Singleton** is a class that has exactly one object, which anyone can reach from anywhere.

Suppose you're asked to count visits. There's one site, so there's one count, and passing a counter around is a nuisance. An agent will often write the following. Create `tests/Framework.Middleware.Tests/VisitsTests.cs` for an experiment; you'll delete it again:

```
using Framework.Core;
namespace Framework.Middleware.Tests;

public sealed class Visits
{
    public static Visits Instance { get; } = new();   // the only one
    private Visits() { }                              // nobody else can make one
    public int Count { get; private set; }
    public void Add() => Count++;
}

public class Counted(IHandler inner) : IHandler
{
    public Response Handle(Request request) { Visits.Instance.Add(); return inner.Handle(request); }
}

public class VisitsTests
{
    private readonly Request visit = new("GET", "/");

    [Fact]
    public void One_visit_counts_one()
    {
        new Counted(new Echo()).Handle(visit);
        Assert.Equal(1, Visits.Instance.Count);
    }

    [Fact]
    public void Two_visits_count_two()
    {
        var page = new Counted(new Echo());
        page.Handle(visit);
        page.Handle(visit);
        Assert.Equal(2, Visits.Instance.Count);
    }
}
```

Run each test by itself. Both times, `Passed: 1`:

```
dotnet test tests/Framework.Middleware.Tests --filter One_visit
dotnet test tests/Framework.Middleware.Tests --filter Two_visits
```

```predict
question: Now you run them together, with --filter VisitsTests. What happens?
choice: Both pass, as they did alone
choice: One of them fails, and it got 3
choice: Both fail
answer: One of them fails, and it got 3
explain: There's one counter for the whole run. Whichever test goes first is right. The second finds the first one's visits still there, and 1 + 2 is 3 in either order. So which test fails depends on which runs first, and neither test has a fault in it.
```

```
Expected: 1
Actual:   3
```

That's the cost: **every user of a singleton is connected to every other**, and nothing in their code says so. `Counted` asks for a handler, and quietly uses a counter as well. Leave the file as it is for the next step.

```check
run "cd framework; dotnet test tests/Framework.Middleware.Tests --filter VisitsTests" exit=1 stdout="Actual:   3" -- Run the two tests together: one should fail, with a count of 3.
```

## Hand it over instead {#hand-it-over-instead}

There really is one count for the site. The mistake is letting everyone *fetch* it. Make three changes in `VisitsTests.cs`:

1. In `Visits`, delete the lines with `Instance` and `private Visits()`.
2. Let `Counted` ask for the counter: `Counted(IHandler inner, Visits visits)`. It then calls `visits.Add()`.
3. In `VisitsTests`, add the field `private readonly Visits visits = new();`. Give it to both `Counted` objects, and let the asserts read `visits.Count`.

```predict
question: Both tests still share the field visits. Why don't they disturb each other now?
choice: They run at different times
choice: xUnit makes a new VisitsTests object for every test, so each has a new counter
answer: xUnit makes a new VisitsTests object for every test, so each has a new counter
explain: It's the same reason that log and clock could be fields in TimedTests. A new object starts from nothing. A static property belongs to the class and not to any object, so it lives as long as the program does.
```

Run them together again: `Passed: 2`. The application still has one counter. It makes one, in `Program.cs`, and hands it to those who need it. "There's only one" is a decision for the composition root, and not something a class should enforce.

Is it ever right? You've used one all along: `TimeProvider.System`. It's harmless for two reasons. It holds nothing that one user could change for another. And your classes don't fetch it: they're *given* a `TimeProvider`, so a test can hand them another. When either reason is missing, leave Singleton alone.

Nobody has asked for a visit counter, so it doesn't stay:

```
rm tests/Framework.Middleware.Tests/VisitsTests.cs
```

```check
missing framework/tests/Framework.Middleware.Tests/VisitsTests.cs -- Delete VisitsTests.cs when you've seen both versions run.
run "cd framework; dotnet test tests/Framework.Middleware.Tests" stdout="Passed!" without="Failed!" -- The other middleware tests should pass without it.
```

## Who decides which class? {#who-decides-which-class}

`new` ties you to a class by name. Usually that's fine. A **Factory** is a method that makes the object for you, and it earns its place when making is more than a call of `new`.

You have two: `Response.Text("hello")` and `Response.NotFound(path)`. They hide the status code and the content type, so that no page has to know them. They also have names, which constructors don't: `new Response(404, …)` makes you remember what 404 means.

An **Abstract Factory** makes several objects that must *match*. Say an application can speak plain text or JSON, and needs a reader and a writer for it:

```trace python Parts that belong together
import json

class TextParts:
    def reader(self): return str.split
    def writer(self): return " ".join

class JsonParts:
    def reader(self): return json.loads
    def writer(self): return json.dumps

def answer(line, parts):
    read = parts.reader()
    write = parts.writer()
    method, path = read(line)
    return write(["200", "hello from " + path])

print(answer("GET /notes", TextParts()))
print(answer('["GET", "/notes"]', JsonParts()))
> Give answer two parameters, read and write, in place of parts. Which mistake can a caller make now that it couldn't before?
```

`answer` never names a format, and it can't get a text reader with a JSON writer. That's all the pattern is for. With one kind of product, or one family, it's a class that does nothing.

```predict
question: An agent adds IResponseFactory, with one class ResponseFactory whose only method calls Response.Text. What problem does it solve?
choice: It makes responses replaceable
choice: None: nobody has a second way of making a response
answer: None: nobody has a second way of making a response
explain: Two new names, and every reader has to follow them to find out that nothing happens there. Ask which second case it's for. If the answer is "in case we need one", wait until you do. Adding it then is as easy as adding it now.
```

## A copy with one change {#a-copy-with-one-change}

`HeadAsGet` and `Under` both make a request that's *almost* the one they got. They copy it by hand, and in 03-03-01 you were warned about the slip:

```trace python Copying by hand, and copying the whole
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Request:
    method: str
    path: str
    headers: tuple = ()
    body: str = ""

sent = Request("POST", "/board/issues", ("Accept: text/plain",), "Paint the door")
by_hand = Request(sent.method, "/issues")
whole = replace(sent, path="/issues")
print("by hand:", by_hand)
print("whole:  ", whole)
> Give Request a fifth field, sender = "", and set it in sent. Which of the two copies has it, without being changed?
```

A **Prototype** is an object you make others from: copy it whole, then change what should differ. What you didn't mention comes along, even fields that didn't exist when you wrote the line. C# has it built in for records, as `original with { Path = "/issues" }`. Our `Request` isn't a record, and has only two places that copy it, so the hand-made copies can stay for now. A third would be a reason to change it.

Its price is a question you met in 01-04-03: how deep is the copy? When a part can be changed, a copy that shares it isn't really a copy.

```predict
question: Is it safe that sent and whole share the very same headers object?
choice: Yes, because it can't be changed
choice: No, they should each have their own
answer: Yes, because it can't be changed
explain: Sharing hurts only when somebody can change what's shared. A tuple can't change, so nobody can tell one from two. This is why values that never change make so many patterns cheap.
```

## Built up line by line {#built-up-line-by-line}

A `Request` can't be half finished: its constructor refuses. But over a real network a request arrives one line at a time. Something has to collect the pieces until they're all there:

```trace python Collect first, then make
class RequestBuilder:
    def __init__(self):
        self.first = None
        self.headers = {}
    def line(self, text):
        if self.first is None:
            self.first = text.split()
        else:
            name, value = text.split(": ")
            self.headers[name] = value
    def build(self):
        if self.first is None:
            raise ValueError("no method and path yet")
        method, path = self.first
        return (method, path, tuple(self.headers.items()))

builder = RequestBuilder()
for text in ["GET /notes", "Accept: text/plain", "Host: upskillos.io"]:
    builder.line(text)
print(builder.build())
> Call build() before any line has come. Why is it better that this fails here, and not in a page later on?
```

That's a **Builder**: an object that may be incomplete, which makes one that may not. The untidy part stays inside it, and what comes out is finished and checked. You'll need one when Framework meets a real network.

```predict
question: Which of these needs a builder?
choice: A Response, made from a status, a content type and a body
choice: A report put together over forty lines of code, with parts that are there only sometimes
answer: A report put together over forty lines of code, with parts that are there only sometimes
explain: When you have all the parts at once, a constructor takes them all at once, and the compiler tells you if one is missing. A builder can only tell you when the program runs, so it has to be worth that.
```

## A whole made of the same parts {#a-whole-made-of-the-same-parts}

Back to objects that hold objects. A `Router` holds many handlers and is a handler itself. So one router can sit inside another, as Board does under `/board`. How many pages does the whole site have?

```trace python A site inside a site
class Page:
    def count(self):
        return 1

class Site:
    def __init__(self, *parts):
        self.parts = parts
    def count(self):
        return sum([part.count() for part in self.parts])

board = Site(Page(), Page())
everything = Site(Page(), board, Site(Page(), board))
print(board.count(), everything.count())
> Put another Page() inside board. By how much does the whole site grow, and why not by one?
```

`Site.count` never asks whether a part is a page or a site. A **Composite** is a whole with the same interface as its parts, so a tree of any depth can be used like one thing. Folders are the classic case: a folder's size is the sum of what's in it, and some of that is folders. Leave it when your parts don't nest, since a list is simpler.

Now look at three handlers side by side, by their lines alone:

```figure
name: uml/ClassDiagram
caption: Three ways for a handler to hold something. Press a button to read a line as a sentence.
props: {"classes":[{"name":"IHandler","stereotype":"interface","operations":["+Handle(Request): Response"],"col":1,"row":0},{"name":"Timed","fields":["-inner","-clock","-log"],"operations":["+Handle(…)"],"col":0,"row":1},{"name":"Router","fields":["-routes","-otherwise"],"operations":["+Map(…)","+Handle(…)"],"col":1,"row":1},{"name":"FunctionHandler","fields":["-answer"],"operations":["+Handle(…)"],"col":2,"row":1},{"name":"Func","stereotype":"a function","fields":["Request → Response"],"col":2,"row":2}],"lines":[{"from":"Timed","to":"IHandler","kind":"implements","say":"A Timed can be used wherever an IHandler is asked for."},{"from":"Timed","to":"IHandler","kind":"keeps","say":"A Timed keeps one IHandler, the same interface that it has itself. That makes it a decorator."},{"from":"Router","to":"IHandler","kind":"implements","say":"A Router can be used wherever an IHandler is asked for."},{"from":"Router","to":"IHandler","kind":"keeps","many":"1..*","say":"A Router keeps many IHandlers, and any of them can be another Router. That makes it a composite. (Its Route records are left out here.)"},{"from":"FunctionHandler","to":"IHandler","kind":"implements","say":"A FunctionHandler can be used wherever an IHandler is asked for."},{"from":"FunctionHandler","to":"Func","kind":"keeps","say":"A FunctionHandler keeps a function, which is something other than an IHandler. That makes it an adapter."}]}
```

Holds one of its own kind: decorator. Holds many of its own kind: composite. Holds another kind: adapter. There's a fourth way, and in a picture it looks exactly like the first:

```predict
question: A class is an IHandler and holds one. It answers "403, not allowed" to some visitors, without ever calling the one it holds. Does it add something to the page?
choice: Yes, so it's a decorator like Timed
choice: Not really: it decides whether the page is reached at all
answer: Not really: it decides whether the page is reached at all
explain: That's a Proxy, a stand-in that controls access to the real thing. It might refuse, or remember an earlier answer, or make the real object only when it's needed. In a diagram it has the same two lines as a decorator. The difference is what it's for, and that's why its name matters.
```

## Three more by their problem {#three-more-by-their-problem}

**Flyweight** is about memory. A text of a million letters needs a million objects, or does it?

```trace python Eighteen letters, or seven
made = []

class Letter:
    def __init__(self, name):
        made.append(name)
        self.name = name

text = "to be or not to be"
each = [Letter(c) for c in text]
print("one each:", len(made))

made.clear()
kept = {}
for c in text:
    if c not in kept:
        kept[c] = Letter(c)
shared = [kept[c] for c in text]
print("shared:  ", len(made), "for", len(shared), "places")
> Give every Letter a colour, and paint shared[0] red. Which other places turned red?
```

The same object stands in many places, which is safe only while it never changes. What does differ, such as the place, has to be kept outside it. Leave it until you've measured that memory is the problem.

**Facade** gives a complicated part one simple door. In 03-01-01 you built one: `Books`, so that Ledger's commands needn't know about stores and reports. Its danger is that everybody wants one more method on the door, until the door is as complicated as the house.

**Bridge** keeps two things apart that both come in several kinds. `Host` runs any application over any transport:

| | Classes, if every pair is one | Classes, with a port between |
|---|---|---|
| 2 applications, 1 transport | 2 | 3 |
| 4 applications, 3 transports | 12 | 7 |
| 10 applications, 5 transports | 50 | 15 |

Why multiply in one column and add in the other? In the first, each application has to be written again for each transport. In the second, each thing is written once, and joined to the other when the program starts. The first row shows when to leave it: with one kind on either side, a bridge is only more to read.

```predict
question: You have 6 applications and 2 transports, and add a third transport. How many classes do you write with a port between them?
choice: 1
choice: 6
choice: 18
answer: 1
explain: The new transport, once. Without the port it would be six, one for each application.
```

## Your turn: a page made on first use {#a-page-made-on-first-use}

Some pages are expensive to *make*. Add one to the demo: this class at the very end of `Program.cs`, and a `Map` line below the others:

```csharp
// A page that has a lot to read before it can answer anything.
class Catalogue : IHandler
{
    public Catalogue() => Thread.Sleep(1500);
    public Response Handle(Request request) => Response.Text("three books");
}
```

```csharp
router.Map("GET", "/catalogue", new Catalogue());
```

Run it, and type `GET /` as soon as you can. Every start of the site now takes a second and a half longer, even if nobody ever opens the catalogue.

Write a public class `OnFirstUse` in `Framework.Middleware`. It stands in for a handler that doesn't exist yet. It isn't given the handler, it's given a function that makes it:

`new OnFirstUse(() => new Catalogue())`

- As long as no request has come, nothing is made.
- The first request makes the handler, and gets its answer.
- Every later request goes to that same handler. It's made once.
- Two `OnFirstUse` objects have nothing to do with each other.
- It has a test, the demo's `/catalogue` uses it, `docs/classes.mmd` shows `Timed`, `FunctionHandler` and `OnFirstUse`, and it's all committed.

Before you write it, follow three requests by hand:

| | Is there a handler yet? | Is the function called? | Who answers? |
|---|---|---|---|
| Before any request | no | no | |
| First request | no | yes | the new handler |
| Second request | yes | no | the same one |

```predict
question: Why must it be given a function? What would go wrong with new OnFirstUse(new Catalogue())?
choice: It wouldn't compile, because Catalogue has no parameters
choice: The catalogue would be made before OnFirstUse is even called
answer: The catalogue would be made before OnFirstUse is even called
explain: Arguments are worked out first, and then the call happens. By the time OnFirstUse could decide to wait, the second and a half is gone. Writing () => in front turns "this object" into "how to make this object". It's the smallest factory there is.
```

```hints
nudge: The middle column of the table changes from no to yes once, and never goes back. So the object has to remember something between two requests.
concept: Keep a field for the handler, and let it start as null, which means "not made yet". Each request first makes sure that there is one, and then delegates to it. The field belongs to the object, so it mustn't be static. For the test, let the function count how often it's called.
shape: public sealed class OnFirstUse(Func<IHandler> make) : IHandler, with a field private IHandler? made. In Handle: if made is null, set it to make(). Then return made.Handle(request). C# can write the first part as made ??= make(), which means "if it's null, give it this".
answer: src/Framework.Middleware/OnFirstUse.cs:
~~~csharp
using Framework.Core;

namespace Framework.Middleware;

/// <summary>
/// Stands in for a handler that is expensive to make. The first request
/// makes it; that request and every later one go to it.
/// </summary>
public sealed class OnFirstUse(Func<IHandler> make) : IHandler
{
    private IHandler? made;

    public Response Handle(Request request)
    {
        made ??= make();
        return made.Handle(request);
    }
}
~~~
tests/Framework.Middleware.Tests/OnFirstUseTests.cs:
~~~csharp
using Framework.Core;

namespace Framework.Middleware.Tests;

public class OnFirstUseTests
{
    [Fact]
    public void The_page_is_made_by_the_first_request_and_only_once()
    {
        var times = 0;
        var page = new OnFirstUse(() => { times++; return new Echo(); });
        Assert.Equal(0, times);
        Assert.Equal("GET /a", page.Handle(new Request("GET", "/a")).Body);
        Assert.Equal("GET /b", page.Handle(new Request("GET", "/b")).Body);
        Assert.Equal(1, times);
    }
}
~~~
In samples/Framework.Demo/Program.cs:
~~~csharp
router.Map("GET", "/catalogue", new OnFirstUse(() => new Catalogue()));
~~~
At the end of docs/classes.mmd:
~~~
    IHandler <|.. Timed
    Timed --> IHandler : inner
    IHandler <|.. FunctionHandler
    IHandler <|.. OnFirstUse
    OnFirstUse --> IHandler : made
~~~
Then git add src tests samples docs and git commit -m "Make a page when it's first asked for". Two slips to look for. return make().Handle(request) works, and makes a new catalogue for every visitor. And a static field makes every OnFirstUse in the site share one page: the singleton again.
```

```check
run "cd framework; dotnet test" stdout="Passed!" without="Failed!" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import pathlib; print(any('new OnFirstUse(' in f.read_text(encoding='utf-8') for f in pathlib.Path('../framework/tests/Framework.Middleware.Tests').glob('*.cs')))\"" stdout="True" -- Write a test that makes an OnFirstUse.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../framework/src/Framework.Middleware/Framework.Middleware.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Framework.Core; using Framework.Middleware; var n = 0; var a = new OnFirstUse(() => { n++; return new Seen(); }); Console.Write(n + ~|~); foreach (var p in new[] { ~/a~, ~/b~ }) Console.Write(a.Handle(new Request(~POST~, p, null, ~hi~)).Body + ~|~); Console.Write(n + ~|~ + new OnFirstUse(() => new NotFoundHandler()).Handle(new Request(~GET~, ~/c~)).Body); class Seen : IHandler { public Response Handle(Request r) => Response.Text(r.Method + r.Path + r.Body); }'; f.write_text('#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-400:])\"" stdout="0|POST/ahi|POST/bhi|1|no page at /c" -- Nothing should be made before the first request, one handler should answer both requests, and a second OnFirstUse should have its own.
run "cd kit; .venv/Scripts/python -c \"import re, subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='GET /' + chr(10) + 'GET /catalogue' + chr(10) + 'GET /catalogue' + chr(10), capture_output=True, text=True); t = [int(n) for n in re.findall('GET /catalogue took ([0-9]+) ms', r.stderr)]; print(r.stdout.count('200 three books'), len(t) == 2 and t[0] >= 1400 and t[1] < 700)\"" stdout="2 True" -- In the demo, the first GET /catalogue should wait for the page to be made, and the second shouldn't.
run "cd kit; .venv/Scripts/python -c \"import pathlib; t = pathlib.Path('../framework/docs/classes.mmd').read_text(encoding='utf-8'); lines = [''.join(l.split(chr(34))[::2]).split(':')[0].replace(' ', '').strip() for l in t.splitlines()]; is_a = lambda c: 'IHandler<|..' + c in lines or c + '..|>IHandler' in lines; has = lambda c: c + '-->IHandler' in lines or 'IHandler<--' + c in lines; print([is_a(c) for c in ('Timed', 'FunctionHandler', 'OnFirstUse')], [has(c) for c in ('Timed', 'FunctionHandler', 'OnFirstUse')])\"" stdout="[True, True, True] [True, False, True]" -- classes.mmd should show all three as IHandlers. Timed and OnFirstUse keep one, and FunctionHandler doesn't.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('src/Framework.Middleware/OnFirstUse.cs' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit OnFirstUse, its test, the demo and the diagram, with nothing left over.
```

**What these checks establish, and what they don't.** They count how often your function is called, and they time the demo's two visits to the catalogue. They send one request after another, as our host does. If two came at the same moment, both could find `made` empty and make a page each. C# has a ready-made answer for that, `Lazy<T>`, and you'll meet the problem itself when Framework answers several visitors at once.

You've traded something, too. The site starts faster, and the first visitor to the catalogue waits. If the catalogue can't be made at all, you find out from a visitor and not at the start. That's right for a page that's seldom opened, and wrong for the front page.

## The twelve, by their problem {#the-twelve-by-their-problem}

Don't learn this table by heart. Come back to it with a problem in hand, and read the first column:

| Your problem | Pattern | You've seen it in | Leave it when |
|---|---|---|---|
| Making it takes knowledge the caller shouldn't need | Factory | `NotFound(path)` | `new` says it all |
| Several made objects must match | Abstract Factory | text or JSON parts | there's one family |
| It arrives in pieces, but must be complete | Builder | a request, line by line | you have all the parts at once |
| Almost the same as one you have | Prototype | `with`, `replace` | it holds parts that can change |
| There must be only one | Singleton | the `System` clock | it holds anything that changes |
| Right behaviour, wrong interface | Adapter | `FunctionHandler`, `LineTransport` | you can change either side |
| Add behaviour, in any combination | Decorator | `Timed`, `CatchErrors` | one place needs it |
| Control whether or when it's reached | Proxy | `OnFirstUse` | access needs no control |
| A whole should be used like its parts | Composite | `Router` in a `Router` | nothing nests |
| A complicated part needs a simple door | Facade | Ledger's `Books` | the part is simple |
| Two things vary, each in its own way | Bridge | `Host` and `ITransport` | one of them has one kind |
| Too many equal objects | Flyweight | shared letters | memory isn't the problem |

**What else, and why not.** Often a language feature does the job. A function that takes a function is a decorator without a class, and `with` is a prototype without one. Some teams use the names in class names, such as `TimedHandlerDecorator`. `Timed` says what it does, and the pattern's name belongs in the conversation about it.

```predict
question: An agent was asked for a page that shows the opening hours. It delivers IOpeningHoursProvider, OpeningHoursProviderFactory, OpeningHoursService.Instance and a page that uses them. The hours never change. What would you say?
explain: Ask each pattern for its problem. The interface has one class behind it, and nobody has named a second. The factory hides one call of new. The singleton is a hidden connection between everything that uses it, and here it isn't needed at all. What's left is router.Map("GET", "/hours", new FunctionHandler(_ => Response.Text("9 to 5"))). Say it so that it can be checked: "One line in Program.cs and no new types, unless you can show me the second case that needs one."
```

## What you can do now

- **A pattern is a named answer to a problem.** Name the problem first. If you can't, you don't need the pattern.
- **Decorator, proxy, adapter and composite are told apart by what they hold and what for.** Its own kind, to add something. Its own kind, to control access. Another kind, to convert it. Many of its own kind, to act as one.
- **Measure a duration with a counter, not with the time of day**, and test it with a clock that moves only when told. Nobody waits, and the answer is always 40.
- **A singleton connects everyone who uses it.** Two correct tests got 3 between them. Make one object in the composition root and hand it over.
- **A function that makes an object is the smallest factory.** It lets somebody else decide when, and whether, it's made.

**Next:** 03-04-02 is about passing work along. The wrappers inside each other in `Program.cs` are getting hard to read, and they become a list.
