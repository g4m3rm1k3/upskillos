---
title: "Injection and Ports: Framework Splits, Board Starts"
runtime: dotnet
---

Framework can answer a request made in memory. Two things are missing. Something must choose *which* handler answers, `/notes` here and `/users` there. And something must fetch requests from the outside world and send the answers back.

Both could go in `Framework.Core`, next to `Request`. Ledger showed where that leads: anything can use anything, unless someone remembers to run a checker. C# offers something stronger. Put each job in its own project, and the compiler refuses every use you didn't allow.

That leaves a puzzle. The part that fetches requests must *call* the application, and the application's rules must *call* something that stores data. How can they, if they aren't allowed to know each other? The answer is this lesson: a part says what it needs, and somebody else hands it over. You'll use it to split Framework in three, and to start **Board**, the course's issue tracker, whose rules know nothing of files or the web.

**By the end you can:**

- Explain why a part that is given what it needs is easier to test and to reuse than one that fetches it (U).
- Pass a dependency in through a constructor, and choose all the parts in one place (A).
- Design a port, an interface owned by the code that needs it, and write two adapters for it (A).
- Split a C# solution so that the compiler refuses a wrong dependency, and read the three errors it gives (A).

**You need:** 03-01-02 (`Request`, `Response`, `IHandler`, contracts), 03-02-02 (layers and the direction of dependencies). Commands run inside `framework` until Board starts.

## Three jobs, one project

Framework is about to have three jobs:

| Job | Question it answers | What would change it |
|---|---|---|
| Core | What is a request, and what is a response? | HTTP itself |
| Routing | Which handler answers this one? | Fancier addresses, such as `/notes/7` |
| Hosting | Where do requests come from? | A network, in stage 7 |

The third column is the reason to split. Things that change for different reasons get in each other's way. This small program follows a change to everything it can reach, first with one project and then with three:

```trace python What a change can reach
def reached(uses, changed):
    found = [changed]
    for project in found:                 # the list grows as we go
        for other in uses:
            if project in uses[other] and other not in found:
                found.append(other)
    return found

one = {"Framework": [], "app": ["Framework"], "tests": ["Framework"]}
three = {
    "Core": [],
    "Routing": ["Core"],
    "Hosting": ["Core"],
    "app": ["Core", "Routing", "Hosting"],
}

print("one project:    ", reached(one, "Framework"))
print("Hosting changes:", reached(three, "Hosting"))
print("Core changes:   ", reached(three, "Core"))
> Print what a change to Routing reaches. Then let Hosting use Routing as well, and look again.
```

A change to Hosting can't break Routing, because Routing doesn't use it. A change to Core reaches everything. So Core should be the part that changes least, and it is: what a request *is* was settled decades ago. That's a rule you can use anywhere: **point dependencies at what changes least**.

```predict
question: Should Hosting be allowed to use Routing? A host needs an application to hand requests to, and most applications will use the router.
choice: Yes: the host has to call the router
choice: No: the host has to call an IHandler, and the router is one
answer: No: the host has to call an IHandler, and the router is one
explain: The host never needs to know that routes exist. It needs something that turns a Request into a Response, and Core has a name for that: IHandler. An application with one page and no router can then use the same host.
```

## Three projects {#three-projects}

Make the two new projects, and let each use Core:

```
dotnet new classlib -n Framework.Routing -o src/Framework.Routing
dotnet new classlib -n Framework.Hosting -o src/Framework.Hosting
dotnet add src/Framework.Routing/Framework.Routing.csproj reference src/Framework.Core/Framework.Core.csproj
dotnet add src/Framework.Hosting/Framework.Hosting.csproj reference src/Framework.Core/Framework.Core.csproj
```

Each gets a test project that uses only the project it tests:

```
dotnet new xunit -n Framework.Routing.Tests -o tests/Framework.Routing.Tests
dotnet new xunit -n Framework.Hosting.Tests -o tests/Framework.Hosting.Tests
dotnet add tests/Framework.Routing.Tests/Framework.Routing.Tests.csproj reference src/Framework.Routing/Framework.Routing.csproj
dotnet add tests/Framework.Hosting.Tests/Framework.Hosting.Tests.csproj reference src/Framework.Hosting/Framework.Hosting.csproj
```

Put all four in the solution, and delete the templates' placeholder files:

```
dotnet sln add src/Framework.Routing/Framework.Routing.csproj src/Framework.Hosting/Framework.Hosting.csproj
dotnet sln add tests/Framework.Routing.Tests/Framework.Routing.Tests.csproj tests/Framework.Hosting.Tests/Framework.Hosting.Tests.csproj
rm src/Framework.Routing/Class1.cs
rm src/Framework.Hosting/Class1.cs
rm tests/Framework.Routing.Tests/UnitTest1.cs
rm tests/Framework.Hosting.Tests/UnitTest1.cs
```

Run `dotnet build`: `0 Error(s)`. The arrows now look like this:

```
Framework.Routing ──► Framework.Core ◄── Framework.Hosting
```

Those arrows are lines in the `.csproj` files. Open `src/Framework.Routing/Framework.Routing.csproj` and you'll find `<ProjectReference Include="..\Framework.Core\Framework.Core.csproj" />`. In Ledger the rule was in `layers.py`, which someone had to run. Here it's in the build, and nobody can forget to build.

```check
run "cd framework; dotnet list src/Framework.Routing/Framework.Routing.csproj reference" stdout="Framework.Core.csproj" -- Routing should reference Core.
run "cd framework; dotnet list src/Framework.Hosting/Framework.Hosting.csproj reference" stdout="Framework.Core.csproj" without="Routing" -- Hosting should reference Core, and not Routing.
run "cd framework; dotnet sln list" stdout="Framework.Routing.Tests.csproj" -- The solution should list the routing tests.
run "cd framework; dotnet sln list" stdout="Framework.Hosting.Tests.csproj" -- The solution should list the hosting tests.
missing framework/src/Framework.Routing/Class1.cs -- Delete Routing's Class1.cs.
missing framework/src/Framework.Hosting/Class1.cs -- Delete Hosting's Class1.cs.
missing framework/tests/Framework.Routing.Tests/UnitTest1.cs -- Delete the routing tests' UnitTest1.cs.
missing framework/tests/Framework.Hosting.Tests/UnitTest1.cs -- Delete the hosting tests' UnitTest1.cs.
run "cd framework; dotnet build" stdout="0 Error(s)" -- The solution should build.
```

## The arrow that can't be drawn {#the-arrow-that-cant-be-drawn}

**Break it.** Suppose somebody working in Core wants a helper from Routing. Give Core the reference:

```
dotnet add src/Framework.Core/Framework.Core.csproj reference src/Framework.Routing/Framework.Routing.csproj
```

```predict
question: That command says the reference was added. What does dotnet build say now?
choice: It builds, with a warning
choice: It fails: there's a circle
answer: It fails: there's a circle
explain: To compile Routing, the compiler needs the finished Core. To compile Core, it now needs the finished Routing. Neither can be first. In 03-02-02 Python could start loading such a pair and fail halfway. Here nothing gets as far as running.
```

Run `dotnet build`:

```
error MSB4006: There is a circular dependency in the target dependency graph
```

No code uses the reference yet, and still it fails. The arrow itself is refused. Take it away, and build again (`0 Error(s)`):

```
dotnet remove src/Framework.Core/Framework.Core.csproj reference src/Framework.Routing/Framework.Routing.csproj
```

```check
run "cd framework; dotnet list src/Framework.Core/Framework.Core.csproj reference" stdout="There are no Project to Project references" -- Core should reference no other project.
run "cd framework; dotnet build" stdout="0 Error(s)" -- With the circle gone, the solution should build.
```

## One line of the table {#one-line-of-the-table}

A router is a table: for this method and this path, that handler. Start with one line of it. Create `src/Framework.Routing/Route.cs`:

```csharp file=framework/src/Framework.Routing/Route.cs
using Framework.Core;

namespace Framework.Routing;

// One line of the router's table. internal: only this project can name it,
// so the way routes are kept can change without breaking anyone.
internal sealed record Route(string Method, string Path, IHandler Handler)
{
    public bool Matches(Request request) => request.Method == Method && request.Path == Path;
}
```

`Matches` compares both exactly. HTTP says methods and paths are case-sensitive, so `/Notes` is a different page from `/notes`. Only header names ignore case, which 03-01-02 sealed inside `Request`.

The new word is **`internal`**. You know `public` (anyone) and `private` (this class only). `internal` lies between them: anyone *in this project*. It's 03-01-01's information hiding, for a whole project. What's public is a promise to people you've never met, and what's internal you may change on any afternoon. Later a route will have to match `/notes/7`, so `Route` will change. Nobody outside may lean on it.

Run `dotnet build`: `0 Error(s)`.

```check
contains framework/src/Framework.Routing/Route.cs "internal sealed record Route" -- Route should be internal to Framework.Routing.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Routing should build with Route.cs.
```

## The router {#the-router}

What should a router do with a request that matches nothing? It could make a `NotFoundHandler` itself, with `new`. Then every application gets our plain "no page at" for ever, and one that wants its own page must change Framework. So the router doesn't choose. It asks for a handler to use, in its constructor. Create `src/Framework.Routing/Router.cs`:

```csharp file=framework/src/Framework.Routing/Router.cs
using Framework.Core;

namespace Framework.Routing;

/// <summary>
/// Sends each request to the handler mapped to its method and path, and a
/// request that nothing is mapped to, to the handler given as otherwise. When
/// two mappings match, the first one answers.
/// </summary>
public sealed class Router : IHandler
{
    private readonly List<Route> routes = [];
    private readonly IHandler otherwise;

    public Router(IHandler otherwise)
    {
        this.otherwise = otherwise;
    }

    public void Map(string method, string path, IHandler handler) => routes.Add(new Route(method, path, handler));

    public Response Handle(Request request)
    {
        var route = routes.Find(route => route.Matches(request));
        return (route?.Handler ?? otherwise).Handle(request);
    }
}
```

- `private readonly IHandler otherwise;` is a field that only the constructor may set. `this.otherwise = otherwise` puts the parameter in it.
- `List<Route> routes = []` starts an empty list. `routes.Find(…)` gives the first route for which the lambda is true, or `null`.
- `route?.Handler ?? otherwise` reads: the route's handler if there's a route, or else `otherwise`.

Something a class needs in order to work is a **dependency** of it. Handing it over from outside, instead of letting the class make it, is **dependency injection**. It's a grand name for passing an argument.

And the router is itself an `IHandler`: a request goes in, a response comes out. So one router can be mapped inside another, and a host needs no special case for it.

```check
contains framework/src/Framework.Routing/Router.cs "public Router(IHandler otherwise)" -- The router should be given its fallback handler.
lacks framework/src/Framework.Routing/Router.cs "NotFoundHandler" -- The router shouldn't choose the fallback itself.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Routing should build with Router.cs.
```

## Who answered? {#who-answered}

To test the router, a test must see *which* handler was chosen. Since the router takes any handler, the test can give it ones that say their own name. Create `tests/Framework.Routing.Tests/RouterTests.cs`:

```csharp file=framework/tests/Framework.Routing.Tests/RouterTests.cs
using Framework.Core;

namespace Framework.Routing.Tests;

// Answers every request with the same words, so a test can see who answered.
public class Says(string words) : IHandler
{
    public Response Handle(Request request) => Response.Text(words);
}

public class RouterTests
{
    [Theory]
    [InlineData("GET", "/notes", "the notes")]
    [InlineData("POST", "/notes", "saved")]
    [InlineData("GET", "/nowhere", "otherwise")]
    public void A_request_goes_to_the_handler_for_its_method_and_path(string method, string path, string words)
    {
        var router = new Router(new Says("otherwise"));
        router.Map("GET", "/notes", new Says("the notes"));
        router.Map("POST", "/notes", new Says("saved"));
        Assert.Equal(Response.Text(words), router.Handle(new Request(method, path)));
    }
}
```

`class Says(string words)` is a short form: the parameters after the class name are the constructor's, and the whole class can use them. Run the tests of this project alone:

```
dotnet test tests/Framework.Routing.Tests
```

`Passed: 3`. The third line shows the injection at work. The test chose what "nothing matches" means, and the router did as it was told.

**Break it.** Try to reach past the door. Add this line at the end of `RouterTests.cs`, and build:

```
public class Peek { object r = new Route("GET", "/", new Says("x")); }
```

```predict
question: The test project has a reference to Framework.Routing, where Route lives. What does the compiler say?
choice: Nothing: the reference lets it use everything
choice: It refuses: Route is internal
answer: It refuses: Route is internal
explain: The reference opens the project's door, and only what's public stands behind it. "error CS0122: 'Route' is inaccessible due to its protection level". The tests are outside too, so they test what a user of the router sees. That's why they'll still pass when Route changes.
```

Take the line out again.

```check
lacks framework/tests/Framework.Routing.Tests/RouterTests.cs "Peek" -- Take the Peek line out again.
run "cd framework; dotnet test tests/Framework.Routing.Tests" stdout="Passed:     3" without="Failed!" -- The three routing tests should pass.
```

## A host that helps itself {#a-host-that-helps-itself}

Now the other side. A **host** passes requests to the application, and keeps a log: when, what was asked, what came back. Here's the obvious way to write it. Create `src/Framework.Hosting/Host.cs`:

```csharp file=framework/src/Framework.Hosting/Host.cs
using Framework.Core;

namespace Framework.Hosting;

public sealed class Host
{
    private readonly IHandler app = new NotFoundHandler();

    public Response Answer(Request request)
    {
        var response = app.Handle(request);
        Console.WriteLine($"{DateTimeOffset.UtcNow:u} {request.Method} {request.Path} {response.Status}");
        return response;
    }
}
```

`:u` writes a time as `2026-12-26 09:30:00Z`: year first, so the lines sort by time, and the same in every country. The `Z` says it's UTC (02-11-02).

It builds. Now try to test the log line. What would the test expect? Here's the same difficulty in small. `real_clock` stands in for a clock that moves on:

```trace python Fetched, or handed over
ticking = iter(["09:30:01", "09:30:02", "09:30:03"])

def real_clock():
    return next(ticking)

def fetches(path):                     # gets the time itself
    return real_clock() + " " + path

def is_given(path, clock):             # is handed a clock
    return clock() + " " + path

print("twice the same?", fetches("/notes") == fetches("/notes"))

def stopped():
    return "12:00:00"

print("in a test:", is_given("/notes", stopped) == "12:00:00 /notes")
print("for real: ", is_given("/notes", real_clock))
> Write a test of fetches that passes every time. What must it leave unchecked?
```

`fetches` gives a different answer each time for the same input. A test can only say "it ends with `/notes`". `is_given` does the same work, and the caller decides which clock.

```predict
question: The host above fetches three things for itself. Which three?
choice: The request, the response and the status
choice: The application, the clock and the place to log to
answer: The application, the clock and the place to log to
explain: new NotFoundHandler(), DateTimeOffset.UtcNow and Console. So this host can serve one application only, log one unpredictable time, and write to one place. None of the three can be seen from outside: its constructor asks for nothing, as if it needed nothing.
```

```check
contains framework/src/Framework.Hosting/Host.cs "public sealed class Host" -- Create Host.cs with the Host class.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Hosting should build with Host.cs.
```

## Given, not made {#given-not-made}

Turn all three into constructor parameters:

```csharp file=framework/src/Framework.Hosting/Host.cs
using Framework.Core;

namespace Framework.Hosting;

/// <summary>
/// Hands requests to an application, and logs each one: when, what was
/// asked and the status it got. It's given all it needs and makes nothing.
/// </summary>
public sealed class Host
{
    private readonly IHandler app;
    private readonly TimeProvider clock;
    private readonly TextWriter log;

    public Host(IHandler app, TimeProvider clock, TextWriter log)
    {
        this.app = app;
        this.clock = clock;
        this.log = log;
    }

    public Response Answer(Request request)
    {
        var response = app.Handle(request);
        log.WriteLine($"{clock.GetUtcNow():u} {request.Method} {request.Path} {response.Status}");
        return response;
    }
}
```

Each parameter has the *widest* type that will do. `IHandler` is any application. `TimeProvider` is .NET's own class for "something that knows the time". `TextWriter` is anything text can be written to: the console, a file, or a string in memory.

The method barely changed. What changed is who chooses. The constructor also became honest: to make a `Host`, you must see everything it depends on. If that list ever grows to nine, the class has too many jobs, and now you'd notice.

**Break it.** Add `using Framework.Routing;` as the first line of `Host.cs`, and build.

```predict
question: Hosting has no reference to Routing. What does the compiler make of that line?
choice: It's ignored, since nothing from it is used
choice: It's an error: there's no such namespace
answer: It's an error: there's no such namespace
explain: "error CS0234: The type or namespace name 'Routing' does not exist in the namespace 'Framework'". From inside Hosting, Routing doesn't exist. Compare Python: from ui.window import Window worked in storage/importer.py as far as the language was concerned, and only layers.py objected.
```

Take the line out again, and build: `0 Error(s)`.

```check
contains framework/src/Framework.Hosting/Host.cs "public Host(IHandler app, TimeProvider clock, TextWriter log)" -- The host should be given its application, clock and log.
lacks framework/src/Framework.Hosting/Host.cs "Framework.Routing" -- Hosting shouldn't use Routing.
lacks framework/src/Framework.Hosting/Host.cs "DateTimeOffset.UtcNow" -- The host should ask its own clock for the time.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Hosting should build.
```

## A clock that stands still {#a-clock-that-stands-still}

Now the log line can be tested exactly. Create `tests/Framework.Hosting.Tests/HostTests.cs`:

```csharp file=framework/tests/Framework.Hosting.Tests/HostTests.cs
using Framework.Core;

namespace Framework.Hosting.Tests;

// A clock that always says the same time.
public class StoppedClock(DateTimeOffset now) : TimeProvider
{
    public override DateTimeOffset GetUtcNow() => now;
}

public class HostTests
{
    private readonly StoppedClock clock = new(new DateTimeOffset(2026, 12, 26, 9, 30, 0, TimeSpan.Zero));
    private readonly StringWriter log = new();

    [Fact]
    public void Each_request_is_logged_with_its_time_and_status()
    {
        var host = new Host(new NotFoundHandler(), clock, log);
        host.Answer(new Request("GET", "/nowhere"));
        Assert.Equal("2026-12-26 09:30:00Z GET /nowhere 404", log.ToString().Trim());
    }
}
```

`StoppedClock` is a `TimeProvider` with one answer replaced: `override` puts its own `GetUtcNow` in place of the real one. `StringWriter` is a `TextWriter` that keeps the text. Run:

```
dotnet test tests/Framework.Hosting.Tests
```

`Passed: 1`.

**Break it.** In `Host.cs`, replace `clock.GetUtcNow()` with `DateTimeOffset.UtcNow`, and run the test again:

```
Expected: "2026-12-26 09:30:00Z GET /nowhere 404"
Actual:   "2026-12-27 00:30:29Z GET /nowhere 404"
```

Your second line shows your own time. The host was given a clock and didn't use it. That's the fault to look for in a review: a class that takes a dependency and then goes round it. Put `clock.GetUtcNow()` back.

```check
contains framework/src/Framework.Hosting/Host.cs "clock.GetUtcNow()" -- Put clock.GetUtcNow() back.
run "cd framework; dotnet test tests/Framework.Hosting.Tests" stdout="Passed:     1" without="Failed!" -- The host's test should pass.
```

## Where requests come from {#where-requests-come-from}

The host still waits to be called. A real one must *fetch* requests: from a network in stage 7, from your keyboard today, from a list in a test. The host can't know which. So it does what the router did, and says what it needs. This time no type in .NET fits, so the host gets an interface of its own:

```trace python One loop, two ends
def run(app, transport):                  # knows neither end
    while (request := transport.receive()) is not None:
        transport.send(app(request))

class FromList:
    def __init__(self, waiting):
        self.waiting, self.sent = waiting, []
    def receive(self):
        return self.waiting.pop(0) if self.waiting else None
    def send(self, response):
        self.sent.append(response)

class FromText:
    def __init__(self, text):
        self.lines = iter(text.split(";"))
    def receive(self):
        return next(self.lines, None)
    def send(self, response):
        print("  >", response)

test = FromList(["/a", "/b"])
run(str.upper, test)
print("kept:", test.sent)
run(str.upper, FromText("/notes;/users"))
> Write a third end: one that receives the same request three times.
> run calls FromList, but does it mention it anywhere?
```

`run` *calls* `FromList`, and knows only the two questions it asks. In 03-02-02 a lower layer was handed a function to call, a callback. This is the same idea with two functions that belong together.

An interface like that is a **port**: the host's own statement of what it needs from outside. A class that connects a port to something real is an **adapter**. The picture is a wall socket. The socket is one shape, set by the house, and each appliance brings a plug that fits. Create `src/Framework.Hosting/ITransport.cs`:

```csharp file=framework/src/Framework.Hosting/ITransport.cs
using Framework.Core;

namespace Framework.Hosting;

/// <summary>
/// Where requests come from and answers go: the host's port. The contract:
/// Receive waits for the next request and returns it, or null when there
/// will be no more. Send answers the request received last. Input that isn't
/// a valid request is the transport's to refuse; the host never sees it.
/// </summary>
public interface ITransport
{
    Request? Receive();
    void Send(Response response);
}
```

```predict
question: In stage 7 a network adapter will implement ITransport. Which way does the arrow between the two point?
choice: The host uses the adapter
choice: The adapter uses the host's interface
answer: The adapter uses the host's interface
explain: The adapter must name ITransport in order to implement it. The host names only ITransport and never the adapter. When the program runs, calls go from the host to the adapter. In the code, the dependency points the other way. That turning round is the whole trick, and it's called dependency inversion.
```

```check
contains framework/src/Framework.Hosting/ITransport.cs "public interface ITransport" -- Create the ITransport interface.
contains framework/src/Framework.Hosting/ITransport.cs "Request? Receive();" -- Receive should return the next request, or null.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Hosting should build with ITransport.cs.
```

## The host's loop {#the-hosts-loop}

Give `Host` a `Run` method: receive, answer, send, until there are no more.

```csharp file=framework/src/Framework.Hosting/Host.cs
using Framework.Core;

namespace Framework.Hosting;

/// <summary>
/// Hands requests to an application, and logs each one: when, what was
/// asked and the status it got. It's given all it needs and makes nothing.
/// </summary>
public sealed class Host
{
    private readonly IHandler app;
    private readonly TimeProvider clock;
    private readonly TextWriter log;

    public Host(IHandler app, TimeProvider clock, TextWriter log)
    {
        this.app = app;
        this.clock = clock;
        this.log = log;
    }

    /// <summary>Answers requests from the transport until there are no more.</summary>
    public void Run(ITransport transport)
    {
        while (transport.Receive() is { } request)
            transport.Send(Answer(request));
    }

    public Response Answer(Request request)
    {
        var response = app.Handle(request);
        log.WriteLine($"{clock.GetUtcNow():u} {request.Method} {request.Path} {response.Status}");
        return response;
    }
}
```

`transport.Receive() is { } request` is true when the value isn't `null`, and then names it `request`. The transport is a parameter of `Run`, and not of the constructor, because it belongs to one run. The application, the clock and the log stay the same for all of them.

This loop answers one request at a time. The second waits for the first. That's enough for typed lines, and it won't be enough for a network. Stage 7 deals with it.

Run `dotnet build`: `0 Error(s)`.

```check
contains framework/src/Framework.Hosting/Host.cs "public void Run(ITransport transport)" -- The host should have a Run method that takes a transport.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Hosting should build.
```

## An adapter for tests {#an-adapter-for-tests}

The first adapter hands over requests from a list, and keeps the answers. It's needed only by tests, so it lives with them. The whole of `HostTests.cs`:

```csharp file=framework/tests/Framework.Hosting.Tests/HostTests.cs
using Framework.Core;

namespace Framework.Hosting.Tests;

// A clock that always says the same time.
public class StoppedClock(DateTimeOffset now) : TimeProvider
{
    public override DateTimeOffset GetUtcNow() => now;
}

// A transport with no network: it hands over the requests it was given, and
// keeps the answers for the test to look at.
public class MemoryTransport(params Request[] requests) : ITransport
{
    private readonly Queue<Request> waiting = new(requests);
    public List<Response> Sent { get; } = [];

    public Request? Receive() => waiting.TryDequeue(out var request) ? request : null;
    public void Send(Response response) => Sent.Add(response);
}

public class HostTests
{
    private readonly StoppedClock clock = new(new DateTimeOffset(2026, 12, 26, 9, 30, 0, TimeSpan.Zero));
    private readonly StringWriter log = new();

    [Fact]
    public void Each_request_is_logged_with_its_time_and_status()
    {
        var host = new Host(new NotFoundHandler(), clock, log);
        host.Answer(new Request("GET", "/nowhere"));
        Assert.Equal("2026-12-26 09:30:00Z GET /nowhere 404", log.ToString().Trim());
    }

    [Fact]
    public void Every_request_is_answered_in_order_until_there_are_no_more()
    {
        var transport = new MemoryTransport(new Request("GET", "/a"), new Request("GET", "/b"));
        new Host(new NotFoundHandler(), clock, log).Run(transport);
        Assert.Equal([Response.NotFound("/a"), Response.NotFound("/b")], transport.Sent);
    }
}
```

`params Request[] requests` lets the caller list as many as it likes, as the new test does. `TryDequeue` takes the next one from the queue, and returns `false` when the queue is empty.

```
dotnet test tests/Framework.Hosting.Tests
```

`Passed: 2`. A whole server loop ran, with no server.

```check
run "cd framework; dotnet test tests/Framework.Hosting.Tests" stdout="Passed:     2" without="Failed!" -- Both host tests should pass.
```

## An adapter for the keyboard {#an-adapter-for-the-keyboard}

The second adapter is for people. You type `GET /notes`, and it writes the answer. Create `src/Framework.Hosting/LineTransport.cs`:

```csharp file=framework/src/Framework.Hosting/LineTransport.cs
using Framework.Core;

namespace Framework.Hosting;

/// <summary>
/// Requests typed as lines, such as "GET /notes", with answers written back
/// as text. A line that isn't a request is answered here, with a 400.
/// </summary>
public sealed class LineTransport(TextReader input, TextWriter output) : ITransport
{
    public Request? Receive()
    {
        while (input.ReadLine() is { } line)
        {
            var words = line.Split(' ', 2);
            try { return new Request(words[0], words.Length > 1 ? words[1] : ""); }
            catch (ArgumentException problem) { Send(new Response(400, "text/plain; charset=utf-8", problem.Message)); }
        }
        return null;
    }

    public void Send(Response response) => output.WriteLine($"{response.Status} {response.Body}");
}
```

`line.Split(' ', 2)` cuts at the first space, into two pieces at most.

```predict
question: Someone types get /notes, in small letters. Request's constructor refuses it. What does the application see?
choice: Nothing at all
choice: A Request whose Method is "get"
choice: An exception
answer: Nothing at all
explain: The adapter catches the refusal, answers 400 itself (HTTP's code for "I can't make sense of this request") and reads the next line. So the port's contract holds: whatever Receive returns is a valid Request. 03-01-02 ended by asking where a bad method should be dealt with. This is the place.
```

The adapter translates between two languages: typed lines outside, `Request` and `Response` inside. That's all an adapter should do. If you find a rule of the application in one, it's in the wrong place.

It takes a `TextReader` and a `TextWriter`, and not `Console`, for the reason you know by now. Build it: `0 Error(s)`.

```check
contains framework/src/Framework.Hosting/LineTransport.cs ": ITransport" -- LineTransport should implement ITransport.
lacks framework/src/Framework.Hosting/LineTransport.cs "Console" -- LineTransport should be given where to read and write.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Hosting should build with LineTransport.cs.
```

## One place that chooses {#one-place-that-chooses}

Every part now waits to be given things. Somebody has to choose at last, and that's the program itself. Make one, a console program that uses all the parts:

```
dotnet new console -n Framework.Demo -o samples/Framework.Demo
dotnet sln add samples/Framework.Demo/Framework.Demo.csproj
dotnet add samples/Framework.Demo/Framework.Demo.csproj reference src/Framework.Routing/Framework.Routing.csproj src/Framework.Hosting/Framework.Hosting.csproj
```

Replace `samples/Framework.Demo/Program.cs`:

```csharp file=framework/samples/Framework.Demo/Program.cs
using Framework.Core;
using Framework.Hosting;
using Framework.Routing;

// The one place that chooses the parts and joins them.
var router = new Router(new NotFoundHandler());
router.Map("GET", "/", new Hello());
var host = new Host(router, TimeProvider.System, Console.Error);
host.Run(new LineTransport(Console.In, Console.Out));

class Hello : IHandler
{
    public Response Handle(Request request) => Response.Text("hello");
}
```

Four lines choose everything: which pages, which clock, where the log goes, where requests come from. The place where a program's parts are chosen and joined is its **composition root**. It's the only code that knows them all, and it has no rules in it. `ui/window.py` played that part in Ledger when it made the `CsvBooks`.

The log goes to `Console.Error` and the answers to `Console.Out`, so that a program reading the answers doesn't get the log mixed in (01-01-02). Run it:

```
dotnet run --project samples/Framework.Demo
```

Type `GET /`, then `GET /notes`, then `get /`. You'll see something like this:

```
GET /
2026-12-27 00:29:44Z GET / 200
200 hello
GET /notes
2026-12-27 00:29:44Z GET /notes 404
404 no page at /notes
get /
400 method get isn't one of GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS (Parameter 'method')
```

The last one has no log line: the host never saw it. To stop, press Ctrl+Z and then Enter on Windows, or Ctrl+D on macOS and Linux. That ends the input, `Receive` returns `null`, and the loop is over.

Commit:

```
git add Framework.slnx src tests samples
git commit -m "Split Framework into Core, Routing and Hosting, joined by a demo"
```

```check
run "cd kit; .venv/Scripts/python -c \"import subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='GET /' + chr(10) + 'GET /notes' + chr(10) + 'get /' + chr(10), capture_output=True, text=True); print([l[:9] for l in r.stdout.splitlines()], len(r.stderr.splitlines()))\"" stdout="['200 hello', '404 no pa', '400 metho'] 2" -- The demo should answer 200, 404 and 400, and log the two requests the host saw.
run "cd framework; dotnet test" stdout="Passed!" without="Failed!" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('src/Framework.Hosting/LineTransport.cs' in files, 'samples/Framework.Demo/Program.cs' in files, 'bin/' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True False True" -- Commit the split, with nothing left over.
```

## Board starts from the inside {#board-starts}

**Board** is an issue tracker for several people: something is wrong, someone writes it down, later it's closed. It will get web pages, a database and logins. Which comes first?

The rules do. "Issues are numbered from 1", "an issue is closed only once": they'd be true on paper. So Board starts as one project that references nothing, not even Framework. Go back to the course folder and make it, with its own repository:

```
cd ..
mkdir board
cd board
git init -b main
dotnet new gitignore
dotnet new sln -n Board
dotnet new classlib -n Board.Domain -o src/Board.Domain
dotnet new xunit -n Board.Domain.Tests -o tests/Board.Domain.Tests
dotnet sln add src/Board.Domain/Board.Domain.csproj tests/Board.Domain.Tests/Board.Domain.Tests.csproj
dotnet add tests/Board.Domain.Tests/Board.Domain.Tests.csproj reference src/Board.Domain/Board.Domain.csproj
rm src/Board.Domain/Class1.cs
rm tests/Board.Domain.Tests/UnitTest1.cs
```

From here on, commands run inside `board`. Run `dotnet build`: `0 Error(s)`.

```predict
question: Board will be a web application, built on Framework. Why shouldn't its domain use Framework's Request?
choice: Because a project can't use another repository
choice: Because its rules would then need a web request to run
answer: Because its rules would then need a web request to run
explain: "Close issue 7" could come from a web page, a command line, a timer or a test. If closing took a Request, each of them would have to dress up as a browser. The web part of Board will translate a Request into Close(7), as LineTransport translates a line into a Request. That part will use both. The domain uses neither.
```

```check
run "cd board; dotnet sln list" stdout="Board.Domain.Tests.csproj" -- The solution should list the domain's tests.
run "cd board; dotnet list src/Board.Domain/Board.Domain.csproj reference" stdout="There are no Project to Project references" -- Board's domain should reference no project.
missing board/src/Board.Domain/Class1.cs -- Delete the template's Class1.cs.
missing board/tests/Board.Domain.Tests/UnitTest1.cs -- Delete the template's UnitTest1.cs.
run "cd board; dotnet build" stdout="0 Error(s)" -- Board should build.
```

## An issue {#an-issue}

What's an issue, to the people using it? A number to call it by, a title, when it was opened and when it was closed. Create `src/Board.Domain/Issue.cs`:

```csharp file=board/src/Board.Domain/Issue.cs
namespace Board.Domain;

/// <summary>
/// Something to be done, as the people using Board see it. ClosedAt is null
/// while the issue is open.
/// </summary>
public sealed record Issue(int Number, string Title, DateTimeOffset OpenedAt, DateTimeOffset? ClosedAt = null);
```

There's no `IsOpen` property next to `ClosedAt`. The two could disagree, and one fact should have one home (03-02-02). Build it: `0 Error(s)`.

```check
contains board/src/Board.Domain/Issue.cs "record Issue(int Number, string Title" -- Create the Issue record.
run "cd board; dotnet build" stdout="0 Error(s)" -- Board.Domain should build with Issue.cs.
```

## The domain's port {#the-domains-port}

Issues have to be kept somewhere, and the domain mustn't know where. It says what it needs. Two questions are enough: give me all of them, and keep this one. Before writing that down, look at how little it takes to get it wrong. Numbers come from the last issue in the list, plus one:

```trace python The order nobody mentioned
def next_number(issues):
    return issues[-1][0] + 1 if issues else 1

def save_sorted(issues, issue):
    return sorted([i for i in issues if i[0] != issue[0]] + [issue])

def save_at_end(issues, issue):
    return [i for i in issues if i[0] != issue[0]] + [issue]

for save in (save_sorted, save_at_end):
    issues = []
    for title in ("door", "milk"):
        issues = save(issues, (next_number(issues), title))
    issues = save(issues, (1, "door, closed"))      # close issue 1
    issues = save(issues, (next_number(issues), "lamp"))
    print(save.__name__, issues)
> With save_at_end, what happened to the milk?
```

`save_at_end` keeps every issue it's given, and still an issue disappears. Closing issue 1 moved it to the end, so the next number was 2, and the lamp replaced the milk. Neither function is wrong alone. They disagreed about something nobody had written down. So the order goes in the contract. Create `src/Board.Domain/IIssues.cs`:

```csharp file=board/src/Board.Domain/IIssues.cs
namespace Board.Domain;

/// <summary>
/// Where the issues are kept: the domain's port. The contract: All returns
/// every issue, lowest number first. Save keeps an issue, in place of the
/// one with the same number if there is one.
/// </summary>
public interface IIssues
{
    IReadOnlyList<Issue> All();
    void Save(Issue issue);
}
```

The port lives in the *domain's* project, and speaks its language: issues, not files or rows. If it lived with the storage, the domain would need a reference to storage, and the arrow would point outwards. Whoever needs it owns it. Build: `0 Error(s)`.

```check
contains board/src/Board.Domain/IIssues.cs "IReadOnlyList<Issue> All();" -- The port should offer all issues.
contains board/src/Board.Domain/IIssues.cs "void Save(Issue issue);" -- The port should keep an issue.
run "cd board; dotnet build" stdout="0 Error(s)" -- Board.Domain should build with IIssues.cs.
```

## Opening an issue {#opening-an-issue}

Now the rules, in a class that is given its issues and its clock. Create `src/Board.Domain/Tracker.cs`:

```csharp file=board/src/Board.Domain/Tracker.cs
namespace Board.Domain;

/// <summary>
/// Board's rules: issues are numbered 1, 2, 3 and so on, have a title, and
/// are closed once.
/// </summary>
public sealed class Tracker(IIssues issues, TimeProvider clock)
{
    public Issue Open(string title)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("an issue needs a title", nameof(title));
        var last = issues.All().LastOrDefault()?.Number ?? 0;
        var issue = new Issue(last + 1, title, clock.GetUtcNow());
        issues.Save(issue);
        return issue;
    }
}
```

`issues.All().LastOrDefault()` is the last issue, or `null` if there are none. `?.Number ?? 0` makes that 0, so the first issue gets number 1. Starting at 1 is no law of nature. It's how people count things they talk about.

Two people opening an issue at the same moment could both see the same last number. In one program answering one request at a time that can't happen. Board's database will have to deal with it, and this is a limit to remember.

Build: `0 Error(s)`.

```check
contains board/src/Board.Domain/Tracker.cs "Tracker(IIssues issues, TimeProvider clock)" -- The tracker should be given its issues and its clock.
run "cd board; dotnet build" stdout="0 Error(s)" -- Board.Domain should build with Tracker.cs.
```

## Stand-ins for the outside {#stand-ins-for-the-outside}

The tests need issues without a file, and a clock that moves when they say so. Create `tests/Board.Domain.Tests/StandIns.cs`:

```csharp file=board/tests/Board.Domain.Tests/StandIns.cs
namespace Board.Domain.Tests;

public class MemoryIssues : IIssues
{
    private readonly SortedDictionary<int, Issue> kept = [];
    public IReadOnlyList<Issue> All() => [.. kept.Values];
    public void Save(Issue issue) => kept[issue.Number] = issue;
}

// A clock the test moves by hand.
public class HandClock : TimeProvider
{
    public DateTimeOffset Now { get; set; } = new(2026, 12, 26, 9, 0, 0, TimeSpan.Zero);
    public override DateTimeOffset GetUtcNow() => Now;
}
```

A `SortedDictionary` keeps its entries in the order of their keys, which gives `All` the order the contract asks for. `[.. kept.Values]` copies the values into a new list. This is a real adapter, a complete one, that happens to forget everything when the test ends.

Build: `0 Error(s)`. Then create `TrackerTests.cs` in the next step.

```check
contains board/tests/Board.Domain.Tests/StandIns.cs "MemoryIssues : IIssues" -- Create the in-memory issues.
run "cd board; dotnet build" stdout="0 Error(s)" -- The tests should build with StandIns.cs.
```

## The first rule, tested {#the-first-rule-tested}

Create `tests/Board.Domain.Tests/TrackerTests.cs`:

```csharp file=board/tests/Board.Domain.Tests/TrackerTests.cs
namespace Board.Domain.Tests;

public class TrackerTests
{
    private readonly HandClock clock = new();
    private readonly Tracker tracker;
    public TrackerTests() => tracker = new Tracker(new MemoryIssues(), clock);

    [Fact]
    public void Issues_are_numbered_from_1()
    {
        Assert.Equal(1, tracker.Open("The door sticks").Number);
        Assert.Equal(2, tracker.Open("No milk").Number);
    }
}
```

xUnit makes a new `TrackerTests` for every test, so each one starts with an empty board. The constructor is this test's composition root. Run `dotnet test`: `Passed: 1`.

```check
run "cd board; dotnet test" stdout="Passed:     1" without="Failed!" -- The first domain test should pass.
```

## Closing an issue {#closing-an-issue}

Closing has two ways to go wrong: there's no such issue, or it's closed already. The whole of `Tracker.cs`:

```csharp file=board/src/Board.Domain/Tracker.cs
namespace Board.Domain;

/// <summary>
/// Board's rules: issues are numbered 1, 2, 3 and so on, have a title, and
/// are closed once.
/// </summary>
public sealed class Tracker(IIssues issues, TimeProvider clock)
{
    public Issue Open(string title)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("an issue needs a title", nameof(title));
        var last = issues.All().LastOrDefault()?.Number ?? 0;
        var issue = new Issue(last + 1, title, clock.GetUtcNow());
        issues.Save(issue);
        return issue;
    }

    public Issue Close(int number)
    {
        var issue = issues.All().FirstOrDefault(issue => issue.Number == number)
            ?? throw new ArgumentException($"there is no issue {number}", nameof(number));
        if (issue.ClosedAt is not null)
            throw new InvalidOperationException($"issue {number} is already closed");
        var closed = issue with { ClosedAt = clock.GetUtcNow() };
        issues.Save(closed);
        return closed;
    }
}
```

`issue with { ClosedAt = … }` makes a copy of the record with one property changed. `FirstOrDefault(…) ?? throw …` gives the issue, or throws if there's none.

Closing twice is refused, and not quietly accepted, because the second closing would overwrite the time of the first. Build: `0 Error(s)`.

```check
contains board/src/Board.Domain/Tracker.cs "public Issue Close(int number)" -- The tracker should be able to close an issue.
run "cd board; dotnet build" stdout="0 Error(s)" -- Board.Domain should build.
```

## Three days in no time {#three-days-in-no-time}

A rule about time usually makes a slow test, or none. With a clock you can move, three days take one line. The whole of `TrackerTests.cs`:

```csharp file=board/tests/Board.Domain.Tests/TrackerTests.cs
namespace Board.Domain.Tests;

public class TrackerTests
{
    private readonly HandClock clock = new();
    private readonly Tracker tracker;
    public TrackerTests() => tracker = new Tracker(new MemoryIssues(), clock);

    [Fact]
    public void Issues_are_numbered_from_1()
    {
        Assert.Equal(1, tracker.Open("The door sticks").Number);
        Assert.Equal(2, tracker.Open("No milk").Number);
    }

    [Fact]
    public void An_issue_remembers_when_it_was_opened_and_closed()
    {
        var opened = tracker.Open("The door sticks");
        clock.Now += TimeSpan.FromDays(3);
        var closed = tracker.Close(1);
        Assert.Equal(TimeSpan.FromDays(3), closed.ClosedAt - opened.OpenedAt);
    }

    [Fact]
    public void An_issue_is_closed_only_once()
    {
        tracker.Open("The door sticks");
        tracker.Close(1);
        Assert.Throws<InvalidOperationException>(() => tracker.Close(1));
    }

    [Fact]
    public void A_number_is_never_used_twice()
    {
        tracker.Open("The door sticks");
        tracker.Open("No milk");
        tracker.Close(1);
        Assert.Equal(3, tracker.Open("The lamp hums").Number);
    }
}
```

Run `dotnet test`: `Passed: 4`. The last test is the lost milk.

**Break it.** In `StandIns.cs`, make `MemoryIssues` break its contract. Reverse the order `All` gives, by changing `[.. kept.Values]` to `[.. kept.Values.Reverse()]`.

```predict
question: Which of the four tests fail?
choice: None of them
choice: Only the last one, about numbers never used twice
choice: That one and the first, about numbers from 1
answer: Only the last one, about numbers never used twice
explain: Backwards, the last in the list is issue 1. The second issue still gets number 2, and so does the third. The test that opens only two can't tell the difference. It's a fault that shows only from the third issue on, which is why the contract states the order.
```

Run the tests to see it, and change it back. Then commit Board's start:

```
git add .gitignore Board.slnx src tests
git commit -m "Start Board: its rules, with a port for where the issues are kept"
```

```check
lacks board/tests/Board.Domain.Tests/StandIns.cs "Reverse" -- Put MemoryIssues back in order.
run "cd board; dotnet test" stdout="Passed:     4" without="Failed!" -- All four domain tests should pass.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../board'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('src/Board.Domain/Tracker.cs' in files, 'Board.slnx' in files, 'bin/' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True False True" -- Commit Board's start, with nothing left over.
```

## When not to {#when-not-to}

Every port costs a file, a name, and one more jump for whoever reads the code. So which dependencies deserve one?

| Dependency | Give it from outside? | Why |
|---|---|---|
| The time, chance, files, a network | Yes | The answer changes, or it's slow, or it can fail |
| Something with two versions already | Yes | Somebody has to choose |
| `Issue`, `List`, `Response` | No, just use `new` | Same input, same answer, and no second version in sight |

```predict
question: A teammate adds an interface IIssueNumberer, with one class that returns last + 1, "in case we change how numbers work". Would you accept it?
choice: Yes: more ports make the code more flexible
choice: No: it's arithmetic, with one version and nothing outside
answer: No: it's arithmetic, with one version and nothing outside
explain: Nothing about last + 1 is slow, uncertain or hard to test, and there's no second version. If numbers ever work differently, one line in Tracker changes. An interface for a change nobody has asked for is a cost paid today for a guess.
```

**What else, and why not.** You could let the host reach for a global, such as `Clock.Current`, that tests replace. It's less typing. But the dependency is hidden again, and two tests running at once would share the one clock. You could use a **dependency injection container**: a library where you register each part, and it builds the objects by reading their constructors. ASP.NET Core has one built in. It pays when a program has a hundred parts. With five, four lines of `new` say the same, and the compiler checks them. You could make fakes with a mocking library, instead of writing `MemoryIssues`. That's quicker for a big interface. A small port makes the hand-written one short, and it behaves like real storage, which a list of canned answers doesn't.

## Your turn: issues that stay

Board forgets everything when the program ends. Give its port a second adapter, one that keeps the issues in a file, **without changing a character in `Board.Domain`**.

- A new project `Board.Storage` in `src/`, in the solution, that references `Board.Domain`. The domain still references nothing.
- A public class `FileIssues` that implements `IIssues`. Its constructor takes the path of the file. When there's no file yet, there are no issues.
- A second `FileIssues` made with the same path sees everything the first one saved: number, title and both times.
- It keeps the whole of the port's contract.
- A test project `Board.Storage.Tests` with at least one test that saves, opens the file again and compares. Commit.

You choose the file's format. .NET can turn a list of records into JSON and back: `JsonSerializer.Serialize(list)` and `JsonSerializer.Deserialize<List<Issue>>(text)`, in the namespace `System.Text.Json`.

```predict
question: Once FileIssues is written, what must change in Tracker before it can use it?
choice: Its constructor
choice: The lines that call Save
choice: Nothing
answer: Nothing
explain: Tracker asks for an IIssues, and FileIssues is one. The line that changes is in whatever makes the Tracker: new Tracker(new FileIssues("issues.json"), TimeProvider.System). If you find yourself editing Tracker, the port has a leak.
```

```hints
nudge: MemoryIssues is only a few lines long. Which of them know that the issues are in memory?
concept: The adapter translates between two languages: issues on one side, text in a file on the other. All reads the text and makes issues. Save needs every issue but the old version of this one, plus this one, written back in the order the contract asks for. Read the port's comment again before you call it finished: the last thing it says about All is the one that gets forgotten.
shape: public sealed class FileIssues(string path) : IIssues, with All() => File.Exists(path) ? (deserialize File.ReadAllText(path), or [] if that gives null) : []; and Save(issue): take All() without the issue of the same number, Append(issue), OrderBy(number), serialize, File.WriteAllText. For the projects, repeat the commands that made Board.Domain with Storage in the name, and add a reference from Board.Storage to Board.Domain.
answer: The projects, inside board:
~~~
dotnet new classlib -n Board.Storage -o src/Board.Storage
dotnet new xunit -n Board.Storage.Tests -o tests/Board.Storage.Tests
dotnet sln add src/Board.Storage/Board.Storage.csproj tests/Board.Storage.Tests/Board.Storage.Tests.csproj
dotnet add src/Board.Storage/Board.Storage.csproj reference src/Board.Domain/Board.Domain.csproj
dotnet add tests/Board.Storage.Tests/Board.Storage.Tests.csproj reference src/Board.Storage/Board.Storage.csproj
rm src/Board.Storage/Class1.cs
rm tests/Board.Storage.Tests/UnitTest1.cs
~~~
src/Board.Storage/FileIssues.cs:
~~~csharp
using System.Text.Json;
using Board.Domain;

namespace Board.Storage;

/// <summary>Keeps the issues in one JSON file. No file yet means no issues.</summary>
public sealed class FileIssues(string path) : IIssues
{
    public IReadOnlyList<Issue> All() =>
        File.Exists(path) ? JsonSerializer.Deserialize<List<Issue>>(File.ReadAllText(path)) ?? [] : [];

    public void Save(Issue issue)
    {
        var others = All().Where(kept => kept.Number != issue.Number);
        File.WriteAllText(path, JsonSerializer.Serialize(others.Append(issue).OrderBy(kept => kept.Number)));
    }
}
~~~
tests/Board.Storage.Tests/FileIssuesTests.cs:
~~~csharp
using Board.Domain;

namespace Board.Storage.Tests;

public class FileIssuesTests
{
    // A path to a file that doesn't exist yet, in the computer's temporary folder.
    private readonly string path = Path.Combine(Path.GetTempPath(), Path.GetRandomFileName());

    [Fact]
    public void Issues_are_still_there_when_the_file_is_opened_again()
    {
        var tracker = new Tracker(new FileIssues(path), TimeProvider.System);
        tracker.Open("The door sticks");
        tracker.Open("No milk");
        var closed = tracker.Close(1);
        var again = new FileIssues(path).All();
        Assert.Equal([1, 2], again.Select(issue => issue.Number));
        Assert.Equal(closed, again[0]);
    }
}
~~~
Then git add Board.slnx src tests and git commit -m "Keep Board's issues in a file". The tempting slip is Save without OrderBy: a test that saves one issue still passes, and the third issue, opened after closing the first, overwrites the second. The other is a reference from Board.Domain to Board.Storage, so that Tracker can make a FileIssues itself.
```

```check
run "cd board; dotnet list src/Board.Domain/Board.Domain.csproj reference" stdout="There are no Project to Project references" -- Board's domain should still reference nothing.
run "cd board; dotnet list src/Board.Storage/Board.Storage.csproj reference" stdout="Board.Domain.csproj" -- Board.Storage should reference the domain.
run "cd board; dotnet sln list" stdout="Board.Storage.Tests.csproj" -- The solution should list the storage tests.
run "cd board; dotnet test" stdout="Passed!" without="Failed!" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../board/src/Board.Storage/Board.Storage.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Board.Domain; using Board.Storage; var p = Path.Combine(Path.GetTempPath(), Path.GetRandomFileName()); Console.Write(new FileIssues(p).All().Count); var t = new Tracker(new FileIssues(p), TimeProvider.System); t.Open(~door~); t.Open(~milk~); var c = t.Close(1); t.Open(~lamp~); var all = new FileIssues(p).All(); Console.WriteLine(~ ~ + string.Join(~,~, all.Select(i => i.Number + i.Title)) + ~ ~ + (all[0] == c) + ~ ~ + (all[1].ClosedAt is null)); File.Delete(p);'; f.write_text('#:property PublishAot=false' + chr(10) + '#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-400:])\"" stdout="0 1door,2milk,3lamp True True" -- Through your FileIssues, a closed issue should keep its times, stay in its place, and the third issue should get number 3.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../board'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print('FileIssues' in git('grep', '-l', 'FileIssues', 'HEAD', '--', 'src/Board.Storage').stdout + git('grep', '-h', 'FileIssues', 'HEAD', '--', 'src/Board.Storage').stdout, 'FileIssues' in git('grep', '-h', 'FileIssues', 'HEAD', '--', 'tests/Board.Storage.Tests').stdout, 'Start Board' in git('log', '-1', '--format=%s', '--', 'src/Board.Domain').stdout, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True True" -- Commit FileIssues and its test, with Board.Domain unchanged and nothing left over.
```

**What these checks establish, and what they don't.** They check that Core and Board's domain reference no project, that Hosting doesn't reference Routing, and that the demo answers and logs as shown. A small program of their own opens, closes and opens issues through your `FileIssues`, reads them back through a second one, and looks at the numbers. They don't show that the domain is free of the outside. References guard only what's in another project, and .NET's own `File` and `DateTimeOffset.UtcNow` need no reference at all: a `File.WriteAllText` inside `Tracker` would compile without a murmur. 03-06-01 writes a test for that. Nor is `FileIssues` safe if the computer stops halfway through writing, or if two programs save at once. Ledger met both, in `storage/`.

```predict
question: You ask an agent to "email the owner when an issue is closed". It adds an email library to Board.Domain and sends the message inside Close. Every test you have still passes, more slowly. What would you ask for instead?
explain: Closing an issue now needs a mail server, so every test of Close either sends mail or fails. The rule "tell the owner" belongs to the domain, and how to tell them doesn't. Ask for a port in Board.Domain, such as INotices with one method, given to Tracker's constructor; an adapter that sends email, in its own project; and a test with a stand-in that keeps the notices in a list. And ask for a check that can be run: Board.Domain's project file has no references and no packages.
```

## What you can do now

- **Dependency injection is passing an argument.** A part that makes its own clock, log or storage can be used and tested in one way only. A part that's given them can be used with any, and its constructor shows what it needs.
- **A port is an interface owned by the code that needs it.** It speaks that code's language, and its contract includes the things nobody thinks of saying, like the order. An **adapter** translates between the port and something real.
- **Calls and dependencies may point in opposite directions.** The host calls the transport, and the transport's code depends on the host's interface. So rules can use storage without knowing it.
- **One place chooses.** The composition root makes the real parts and joins them. It knows everything, and decides nothing else.
- **Projects make the compiler the guard.** A circle (MSB4006), a project that isn't referenced (CS0234) and an `internal` type (CS0122) are all refused before anything runs.
- **Not everything needs a port.** Things outside your program do, and things with two versions. Arithmetic doesn't.

**Next:** 03-03-01 looks inside the parts. The router and the steps around it become small objects that work together, and you'll compare building a class *from* others with building it *on* another.
