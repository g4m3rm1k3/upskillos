---
title: "Objects That Collaborate"
runtime: dotnet
---

Framework has a fault that nobody has met yet. Let one page throw an exception, and the whole server is gone: every other page, for every visitor, until someone starts it again. It has a second one, quieter. A browser may ask `HEAD /`, which means "tell me about this page, but don't send it", and Framework says there's no such page.

Both need the same kind of repair: something that applies to *every* page. Where do you put it? In each page, it gets forgotten in the eleventh. In the router, the router gets a second job, then a third. The answer most people reach for first is inheritance, a special kind of router. You'll try that, count what it costs, and then do it another way: small objects that each do one thing and hand the rest to the next.

Then you'll draw it. A handful of boxes and lines called a **class diagram** says in one look what takes six files to read.

**By the end you can:**

- Explain how one call can run different code, depending on the object that receives it (U).
- Say what inheriting from a class ties you to, and when it's still the right choice (U).
- Add behaviour to an object by wrapping it in another with the same interface, and choose the order of the wrappers (A).
- Read and draw a UML class diagram with interfaces, kept objects and owned objects (A).

**You need:** 03-02-03 (`Router`, `Host`, injection, the composition root) and 03-01-01 (interfaces). Commands run inside `framework`.

## Two faults on purpose

See both faults first. Give the demo a page that fails. Replace `samples/Framework.Demo/Program.cs`:

```csharp file=framework/samples/Framework.Demo/Program.cs
using Framework.Core;
using Framework.Hosting;
using Framework.Routing;

// The one place that chooses the parts and joins them.
var router = new Router(new NotFoundHandler());
router.Map("GET", "/", new Hello());
router.Map("GET", "/broken", new Broken());
var host = new Host(router, TimeProvider.System, Console.Error);
host.Run(new LineTransport(Console.In, Console.Out));

class Hello : IHandler
{
    public Response Handle(Request request) => Response.Text("hello");
}

// A page with a fault in it, to see what happens to the others.
class Broken : IHandler
{
    public Response Handle(Request request) => throw new InvalidOperationException("the shelf is empty");
}
```

Run it, and type `HEAD /`, then `GET /broken`:

```
dotnet run --project samples/Framework.Demo
```

You'll see something like this:

```
HEAD /
2026-12-27 07:35:37Z HEAD / 404
404 no page at /
GET /broken
Unhandled exception. System.InvalidOperationException: the shelf is empty
   at Broken.Handle(Request request) in …\Program.cs:line 20
   at Framework.Routing.Router.Handle(Request request) in …\Router.cs:line 25
   at Framework.Hosting.Host.Answer(Request request) in …\Host.cs:line 31
```

You're back at the prompt. Now type `GET /`? There's nothing left to type it to.

```predict
question: Whose fault is it that the front page is gone too?
choice: The host's, for not expecting a page to fail
choice: The broken page's, for failing
choice: Nobody's yet: no part has been given the job of dealing with a failure
answer: Nobody's yet: no part has been given the job of dealing with a failure
explain: Pages will always fail sometimes, so "write better pages" is no plan. And the host's job is to fetch and log. Read the last three lines from the bottom up: the host called the router, the router called the page, and the exception went back up through all of them because none of them was asked to stop it.
```

`HEAD` is a promise HTTP makes: the answer to `HEAD` is the answer to `GET` without the body. Programs use it to ask whether a page exists or has changed, without downloading it. Our router was told about `GET /` only, so to the router `HEAD /` is a different question.

```check
contains framework/samples/Framework.Demo/Program.cs "/broken" -- Add the page that fails.
run "cd framework; dotnet build" stdout="0 Error(s)" -- The solution should build.
```

## One question, many answers {#one-question-many-answers}

Before repairing anything, look at what already works. The router calls `Handle` on a handler, and it has never heard of `Hello` or `Broken`. How does the right code run?

An **object** is some data together with the class it was made from. The class holds the code. When you call a method, the program looks at the object, finds its class, and runs *that* class's method. Python lets you do the looking up by hand:

```trace python The object decides which code runs
class Hello:
    def handle(self, path):
        return "hello"

class NotFound:
    def handle(self, path):
        return "no page at " + path

def answer(handler, path):
    return handler.handle(path)               # which handle?

def by_hand(handler, path):
    found = type(handler)                     # the object's class
    return found.handle(handler, path)        # that class's code

for handler in (Hello(), NotFound()):
    print(answer(handler, "/x"), "|", by_hand(handler, "/x"))
> Add a class Shout whose handle returns path.upper(), and put a Shout() in the loop. Did answer have to change?
```

`answer` has one line and gives two results. This is **polymorphism**, "many shapes": one call, and the object that receives it decides what happens. Without it, the router would need an `if` for every kind of page in the world, and a new page would mean a new version of Framework.

Python looks for `handle` when the call happens, and takes any object that has one. That's an unwritten interface, which Python programmers call a **protocol**. C# wants it in writing.

**Break it.** In `Program.cs`, change `class Hello : IHandler` to `class Hello`. The method stays exactly as it is.

```predict
question: Hello still has a Handle method of the right shape. Does the program build?
choice: Yes: it has the method, and that's what's called
choice: No: it no longer says that it's an IHandler
answer: No: it no longer says that it's an IHandler
explain: "error CS1503: Argument 3: cannot convert from 'Hello' to 'Framework.Core.IHandler'". In C# a class must declare the interfaces it keeps. It's more typing, and you get two things for it: the mistake is found before the program runs, and nobody passes for a handler by accident, only by having a method of the same name.
```

Put `: IHandler` back, and build: `0 Error(s)`.

```check
contains framework/samples/Framework.Demo/Program.cs "class Hello : IHandler" -- Give Hello its interface back.
run "cd framework; dotnet build" stdout="0 Error(s)" -- The solution should build again.
```

## Building on another class {#building-on-another-class}

Now the repair. The router is almost right: we want one that also understands `HEAD`. **Inheritance** says that directly. A class can be declared as a special kind of another one: it starts with everything the other has, and **overrides** the methods that should be different.

It looks free. Here's a small case of what it costs. `Shelf` keeps books. `CountingShelf` is a shelf that also counts what's put on it:

```trace python A class that knows too little about its parent
class Shelf:
    def __init__(self):
        self.books = []
    def add(self, book):
        self.books.append(book)
    def add_all(self, books):
        for book in books:
            self.add(book)

class CountingShelf(Shelf):
    count = 0
    def add(self, book):
        self.count += 1
        super().add(book)                # the parent's add
    def add_all(self, books):
        self.count += len(books)
        super().add_all(books)           # the parent's add_all

shelf = CountingShelf()
shelf.add_all(["Emma", "Dune", "Ulysses"])
print(len(shelf.books), "books, counted", shelf.count)
> In Shelf.add_all, write self.books.append(book) in place of self.add(book). What's counted now?
> Which class had the fault: Shelf or CountingShelf?
```

Three books, counted six times. `add_all` counts three and calls the parent's `add_all`. That one calls `self.add` for each book. `self` is a `CountingShelf`, so *its* `add` runs, and counts three more.

Read either class alone and it's correct. The fault is in something neither says: that `add_all` uses `add`. To inherit safely you have to know how the parent works inside. And when its author changes that, a harmless tidying to them, your class breaks. 03-01-01 called it a leak: inheritance lets the inside of a class out to its children.

**Break it.** Try it on the router. Create `src/Framework.Routing/HeadRouter.cs` with these lines, and build:

```
using Framework.Core;
namespace Framework.Routing;
public class HeadRouter(IHandler otherwise) : Router(otherwise);
```

```
error CS0509: 'HeadRouter': cannot derive from sealed type 'Router'
```

`Router` was declared `sealed`, which means that nobody may inherit from it. Now you know why. A class that others may inherit from has to promise how its methods use each other, for ever. `Router` makes no such promise, and says so. Delete the file again:

```
rm src/Framework.Routing/HeadRouter.cs
```

```check
missing framework/src/Framework.Routing/HeadRouter.cs -- Delete HeadRouter.cs again.
run "cd framework; dotnet build" stdout="0 Error(s)" -- The solution should build without it.
```

## Counting the classes {#counting-the-classes}

We could take `sealed` away. Suppose we did, and wrote the inheriting classes with great care. There's a second cost, and it can be counted.

Some applications want `HEAD`, some want failures caught, some want both. With inheritance, each wish is a class: `HeadRouter`, `SafeRouter`, and for both, `HeadSafeRouter`. Then somebody wants answers timed as well:

```trace python How many classes for how many wishes
from itertools import combinations

def wishes(features):
    found = []
    for size in range(1, len(features) + 1):
        for some in combinations(features, size):
            found.append("".join(some) + "Router")
    return found

print(wishes(["Head", "Safe"]))
print(wishes(["Head", "Safe", "Timed"]))
for n in range(1, 7):
    print(n, "features:", 2 ** n - 1, "classes, or", n, "wrappers")
> Take the names for three features. Which of them were there already with two?
```

Why 2ⁿ − 1? Each feature is either in or out: two choices for the first, times two for the second, and so on, which makes 2ⁿ combinations. One of them is "nothing at all", and that's the plain router we have. Every new feature *doubles* the number.

```predict
question: You have four features as subclasses, 15 classes, and add a fifth. How many classes must you write?
choice: 1
choice: 5
choice: 16
answer: 16
explain: Two to the fifth is 32, less the plain one is 31, and you had 15. The new feature has to be combined with each of the 15 there are, and also stand alone. The number of features grew by one, and the work by sixteen.
```

The last column is what we want: one class per feature, and any combination made by putting objects together. For that, a feature mustn't *be* a router. It has to *have* one.

Building an object out of other objects is called **composition**. The rule of thumb you'll hear is "prefer composition to inheritance", and you've just seen its two reasons: it doesn't depend on the insides of the other class, and its cost adds up where inheritance multiplies.

## A place for it {#a-place-for-it}

Code that sits between the host and the pages is called **middleware**: it's in the middle. It gets a project of its own. In Core it would change what should change least. In Routing it would bind people who only want `HEAD` to our router. It needs to know what a handler is, and nothing else, so it references Core alone:

```
dotnet new classlib -n Framework.Middleware -o src/Framework.Middleware
dotnet new xunit -n Framework.Middleware.Tests -o tests/Framework.Middleware.Tests
dotnet sln add src/Framework.Middleware/Framework.Middleware.csproj tests/Framework.Middleware.Tests/Framework.Middleware.Tests.csproj
dotnet add src/Framework.Middleware/Framework.Middleware.csproj reference src/Framework.Core/Framework.Core.csproj
dotnet add tests/Framework.Middleware.Tests/Framework.Middleware.Tests.csproj reference src/Framework.Middleware/Framework.Middleware.csproj
rm src/Framework.Middleware/Class1.cs
rm tests/Framework.Middleware.Tests/UnitTest1.cs
```

Run `dotnet build`: `0 Error(s)`.

```check
run "cd framework; dotnet list src/Framework.Middleware/Framework.Middleware.csproj reference" stdout="Framework.Core.csproj" without="Routing" -- Middleware should reference Core, and not Routing.
run "cd framework; dotnet sln list" stdout="Framework.Middleware.Tests.csproj" -- The solution should list the middleware's tests.
missing framework/src/Framework.Middleware/Class1.cs -- Delete the template's Class1.cs.
missing framework/tests/Framework.Middleware.Tests/UnitTest1.cs -- Delete the template's UnitTest1.cs.
run "cd framework; dotnet build" stdout="0 Error(s)" -- The solution should build.
```

## A handler that has a handler {#a-handler-that-has-a-handler}

The first feature. Create `src/Framework.Middleware/HeadAsGet.cs`:

```csharp file=framework/src/Framework.Middleware/HeadAsGet.cs
using Framework.Core;

namespace Framework.Middleware;

/// <summary>
/// Answers HEAD as HTTP asks: the inner handler's answer to the same
/// request with GET, without the body. Every other request goes to the
/// inner handler as it came.
/// </summary>
public sealed class HeadAsGet(IHandler inner) : IHandler
{
    public Response Handle(Request request)
    {
        if (request.Method != "HEAD")
            return inner.Handle(request);
        var answer = inner.Handle(new Request("GET", request.Path, request.Headers, request.Body));
        return new Response(answer.Status, answer.ContentType, "");
    }
}
```

Look at the first line of the class. `IHandler` is there twice. `: IHandler` says what a `HeadAsGet` *is*, and `(IHandler inner)` says what it *has*. That pair is the whole trick:

- Because it **has** a handler, it can leave the real work to it. Passing a call on to an object you hold is **delegation**.
- Because it **is** a handler, whoever used the inner one can use this one, and won't notice.

A `Request` can't be changed (03-01-02), so for `HEAD` a new one is made with `GET` in it, and everything else copied. The answer keeps its status and content type, and loses its body.

```predict
question: What does HeadAsGet have to know about the class of inner?
choice: That it's a Router
choice: That it has routes for GET
choice: Only that it's an IHandler
answer: Only that it's an IHandler
explain: It could be a router, a single page, or another HeadAsGet. So this one class works for every handler written so far and every one that will be. Compare HeadRouter, which would have worked for Router and for nothing else.
```

Build: `0 Error(s)`.

```check
contains framework/src/Framework.Middleware/HeadAsGet.cs "class HeadAsGet(IHandler inner) : IHandler" -- HeadAsGet should be a handler that is given a handler.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Middleware should build with HeadAsGet.cs.
```

## Three little pages {#three-little-pages}

To test a wrapper you need something to wrap. Create `tests/Framework.Middleware.Tests/StandIns.cs`:

```csharp file=framework/tests/Framework.Middleware.Tests/StandIns.cs
using Framework.Core;

namespace Framework.Middleware.Tests;

// Answers with the method and path it was asked for, so a test can see what
// reached it.
public class Echo : IHandler
{
    public Response Handle(Request request) => Response.Text($"{request.Method} {request.Path}");
}

// A page that exists for GET only, as most pages do.
public class GetOnly : IHandler
{
    public Response Handle(Request request) =>
        request.Method == "GET" ? Response.Text("hello") : Response.NotFound(request.Path);
}

// A page with a fault in it.
public class Broken : IHandler
{
    public Response Handle(Request request) => throw new InvalidOperationException("the shelf is empty");
}
```

Each makes one thing visible. `Echo` tells what reached it. `GetOnly` behaves like the pages in the demo. `Broken` fails every time, which a real page never does when you need it to.

Build: `0 Error(s)`.

```check
contains framework/tests/Framework.Middleware.Tests/StandIns.cs "class Echo : IHandler" -- Create the three stand-ins.
run "cd framework; dotnet build" stdout="0 Error(s)" -- The tests should build with StandIns.cs.
```

## HEAD, tested {#head-tested}

Create `tests/Framework.Middleware.Tests/HeadAsGetTests.cs`:

```csharp file=framework/tests/Framework.Middleware.Tests/HeadAsGetTests.cs
using Framework.Core;

namespace Framework.Middleware.Tests;

public class HeadAsGetTests
{
    [Fact]
    public void HEAD_gets_the_answer_to_GET_without_its_body()
    {
        var answer = new HeadAsGet(new GetOnly()).Handle(new Request("HEAD", "/"));
        Assert.Equal(200, answer.Status);
        Assert.Equal("", answer.Body);
    }

    [Fact]
    public void Any_other_request_arrives_as_it_was()
    {
        var answer = new HeadAsGet(new Echo()).Handle(new Request("POST", "/notes"));
        Assert.Equal("POST /notes", answer.Body);
    }
}
```

There's no router here, and no host. A small object with one job can be tested alone, in two lines.

```
dotnet test tests/Framework.Middleware.Tests
```

`Passed: 2`.

**Break it.** In `HeadAsGet.cs`, pass on the request you were given: change `inner.Handle(new Request("GET", request.Path, request.Headers, request.Body))` to `inner.Handle(request)`.

```predict
question: What does the first test say now?
choice: Expected 200, got 404
choice: Expected no body, got "hello"
choice: It still passes
answer: Expected 200, got 404
explain: GetOnly is asked for HEAD, and says there's no such page. That's the fault you saw in the demo. The body is still thrown away, so a test that looked only at the body would have passed.
```

Run the test to see it, and put the line back.

```check
contains framework/src/Framework.Middleware/HeadAsGet.cs "\"GET\"" -- Put the GET request back.
run "cd framework; dotnet test tests/Framework.Middleware.Tests" stdout="Passed:     2" without="Failed!" -- Both HEAD tests should pass.
```

## A handler that catches {#a-handler-that-catches}

The second feature has the same shape. Create `src/Framework.Middleware/CatchErrors.cs`:

```csharp file=framework/src/Framework.Middleware/CatchErrors.cs
using Framework.Core;

namespace Framework.Middleware;

/// <summary>
/// Keeps one failing page from stopping everything. When the inner handler
/// throws, the log gets the reason, and whoever asked gets a 500 that says
/// only that something went wrong.
/// </summary>
public sealed class CatchErrors(IHandler inner, TextWriter log) : IHandler
{
    public Response Handle(Request request)
    {
        try
        {
            return inner.Handle(request);
        }
        catch (Exception problem)
        {
            log.WriteLine($"{request.Method} {request.Path} failed: {problem.Message}");
            return new Response(500, "text/plain; charset=utf-8", "something went wrong here");
        }
    }
}
```

500 is HTTP's code for "this is my fault, not yours".

```predict
question: The log gets problem.Message, and the visitor gets only "something went wrong here". Why not tell the visitor the reason too?
choice: It would make the answer too long
choice: The message was written for programmers, and can give away file names, queries or other people's data
answer: The message was written for programmers, and can give away file names, queries or other people's data
explain: "Could not open C:\data\customers.db" helps you, and it helps an attacker just as much. So the reason goes where only you can read it. It has to go somewhere, though: a catch that logs nothing turns a loud fault into a silent one.
```

Build: `0 Error(s)`.

```check
contains framework/src/Framework.Middleware/CatchErrors.cs "class CatchErrors(IHandler inner, TextWriter log) : IHandler" -- CatchErrors should be a handler that is given a handler and a log.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Middleware should build with CatchErrors.cs.
```

## Caught, and told to the right person {#caught-and-told}

Create `tests/Framework.Middleware.Tests/CatchErrorsTests.cs`:

```csharp file=framework/tests/Framework.Middleware.Tests/CatchErrorsTests.cs
using Framework.Core;

namespace Framework.Middleware.Tests;

public class CatchErrorsTests
{
    private readonly StringWriter log = new();

    [Fact]
    public void A_failing_page_gives_a_500_and_the_log_says_why()
    {
        var answer = new CatchErrors(new Broken(), log).Handle(new Request("GET", "/shelf"));
        Assert.Equal(500, answer.Status);
        Assert.DoesNotContain("shelf is empty", answer.Body);
        Assert.Equal("GET /shelf failed: the shelf is empty", log.ToString().Trim());
    }

    [Fact]
    public void A_page_that_works_is_left_alone()
    {
        var answer = new CatchErrors(new Echo(), log).Handle(new Request("GET", "/notes"));
        Assert.Equal(Response.Text("GET /notes"), answer);
        Assert.Equal("", log.ToString());
    }
}
```

`Assert.DoesNotContain` is a test of what mustn't happen: the reason stays out of the answer. The second test guards something easy to forget. A wrapper must do nothing at all when there's nothing for it to do. Run the tests again: `Passed: 4`.

**Break it.** In `CatchErrors.cs`, put `problem.Message` where `"something went wrong here"` stands, and run them:

```
Assert.DoesNotContain() Failure: Sub-string found
String: "the shelf is empty"
```

It's a natural thing to write while you're looking for a fault, and just as natural to leave in. Put the words back.

```check
contains framework/src/Framework.Middleware/CatchErrors.cs "\"something went wrong here\"" -- Put the harmless words back.
run "cd framework; dotnet test tests/Framework.Middleware.Tests" stdout="Passed:     4" without="Failed!" -- All four middleware tests should pass.
```

## Which goes outside? {#which-goes-outside}

Two wrappers and a page can be put together in two ways. Does it matter? Both features do their own job in either order, so it's tempting to say no. Follow a `HEAD` request to a page that fails, both ways:

```trace python Two orders, two answers
def broken(method):
    raise ValueError("the shelf is empty")

def head_as_get(inner):
    def handle(method):
        if method != "HEAD":
            return inner(method)
        status, body = inner("GET")
        return status, ""
    return handle

def catch_errors(inner):
    def handle(method):
        try:
            return inner(method)
        except ValueError:
            return 500, "something went wrong here"
    return handle

one = head_as_get(catch_errors(broken))
two = catch_errors(head_as_get(broken))
print("HEAD outside: ", one("HEAD"))
print("catch outside:", two("HEAD"))
> Step into two("HEAD") and watch for the line that empties the body. Is it ever reached?
```

A `HEAD` answer must have no body, whatever happens. With the catching outside, the exception flies past the line that empties the body, and the 500 is made *after* `HeadAsGet` has lost its chance. So **the wrapper that must see every answer goes outside the wrappers that can make one**.

Nothing in either class says so. It's a fact about the two together, and a fact about two objects belongs in a test. Create `tests/Framework.Middleware.Tests/OrderTests.cs`:

```csharp file=framework/tests/Framework.Middleware.Tests/OrderTests.cs
using Framework.Core;

namespace Framework.Middleware.Tests;

public class OrderTests
{
    [Fact]
    public void A_failing_page_asked_for_with_HEAD_gives_no_body()
    {
        var app = new HeadAsGet(new CatchErrors(new Broken(), TextWriter.Null));
        var answer = app.Handle(new Request("HEAD", "/shelf"));
        Assert.Equal(500, answer.Status);
        Assert.Equal("", answer.Body);
    }
}
```

`TextWriter.Null` is a log that throws everything away. Run the tests: `Passed: 5`.

**Break it.** Swap the two in the test, so that it reads `new CatchErrors(new HeadAsGet(new Broken()), TextWriter.Null)`. You'll get `Expected: ""` and `Actual: "something went wrong here"`. Swap them back.

```check
contains framework/tests/Framework.Middleware.Tests/OrderTests.cs "new HeadAsGet(new CatchErrors(" -- HeadAsGet should be outside CatchErrors.
run "cd framework; dotnet test tests/Framework.Middleware.Tests" stdout="Passed:     5" without="Failed!" -- All five middleware tests should pass.
```

## Joined in one line {#joined-in-one-line}

Who decides which wrappers an application gets, and in what order? The composition root, as always. Let the demo use the new project:

```
dotnet add samples/Framework.Demo/Framework.Demo.csproj reference src/Framework.Middleware/Framework.Middleware.csproj
```

`Program.cs` gets one new line, the one that begins `var app`, and the host is given `app` instead of `router`:

```csharp file=framework/samples/Framework.Demo/Program.cs
using Framework.Core;
using Framework.Hosting;
using Framework.Middleware;
using Framework.Routing;

// The one place that chooses the parts and joins them.
var router = new Router(new NotFoundHandler());
router.Map("GET", "/", new Hello());
router.Map("GET", "/broken", new Broken());
var app = new HeadAsGet(new CatchErrors(router, Console.Error));
var host = new Host(app, TimeProvider.System, Console.Error);
host.Run(new LineTransport(Console.In, Console.Out));

class Hello : IHandler
{
    public Response Handle(Request request) => Response.Text("hello");
}

// A page with a fault in it, to see what happens to the others.
class Broken : IHandler
{
    public Response Handle(Request request) => throw new InvalidOperationException("the shelf is empty");
}
```

Read that line from the outside in, the way a request goes: first `HeadAsGet`, then `CatchErrors`, then the router. The answer comes back the other way. A row of handlers that a request passes through like this is a **pipeline**.

Run it, and type `HEAD /`, `GET /broken`, `HEAD /broken` and `GET /`:

```
2026-12-27 07:35:50Z HEAD / 200
200 
GET /broken failed: the shelf is empty
2026-12-27 07:35:50Z GET /broken 500
500 something went wrong here
GET /broken failed: the shelf is empty
2026-12-27 07:35:50Z HEAD /broken 500
500 
2026-12-27 07:35:50Z GET / 200
200 hello
```

The front page is still there after two failures.

```predict
question: How many lines of Router.cs and Host.cs did you change for this?
choice: None
choice: One in each
choice: Only Host.cs, to catch the exception
answer: None
explain: The host asks for an IHandler and got one. The router answers whoever calls it. Both features went in between, through a door that was made in 03-02-03 for another reason. Git will show you: the commit has new files, and changes only in the demo and the solution.
```

Stop the program (Ctrl+Z and Enter on Windows, Ctrl+D elsewhere), and commit:

```
git add Framework.slnx src tests samples
git commit -m "Answer HEAD, and survive a page that fails, with two small wrappers"
```

```check
run "cd kit; .venv/Scripts/python -c \"import subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='HEAD /' + chr(10) + 'GET /broken' + chr(10) + 'HEAD /broken' + chr(10) + 'GET /' + chr(10), capture_output=True, text=True); print([l.strip()[:9] for l in r.stdout.splitlines()], r.stderr.count('failed: the shelf is empty'))\"" stdout="['200', '500 somet', '500', '200 hello'] 2" -- The demo should answer 200, 500, 500 and 200, with a body only for GET, and log both failures.
run "cd framework; dotnet test" stdout="Passed!" without="Failed!" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('src/Framework.Middleware/CatchErrors.cs' in files, 'tests/Framework.Middleware.Tests/OrderTests.cs' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True" -- Commit the middleware and its tests, with nothing left over.
```

## The same thing, drawn {#the-same-thing-drawn}

Try explaining to a colleague how those classes fit together. You'll soon be drawing boxes. The world agreed on what the boxes and lines mean, so that anyone can read yours. The agreement is **UML**, the Unified Modeling Language, and its most used picture is the **class diagram**. Here's yours:

```figure
name: uml/ClassDiagram
caption: Framework's handlers. Press a button to read one line as a sentence.
props: {"classes":[{"name":"IHandler","stereotype":"interface","operations":["+Handle(Request): Response"],"col":1,"row":0},{"name":"Router","fields":["-routes","-otherwise"],"operations":["+Map(…)","+Handle(…)"],"col":0,"row":1},{"name":"HeadAsGet","fields":["-inner"],"operations":["+Handle(…)"],"col":1,"row":1},{"name":"CatchErrors","fields":["-inner","-log"],"operations":["+Handle(…)"],"col":2,"row":1},{"name":"Route","stereotype":"record","fields":["+Method","+Path","+Handler"],"operations":["+Matches(…): bool"],"col":0,"row":2}],"lines":[{"from":"Router","to":"IHandler","kind":"implements","say":"A Router can be used wherever an IHandler is asked for. In the code: class Router : IHandler."},{"from":"Router","to":"IHandler","kind":"keeps","say":"A Router keeps the IHandler it was given for requests that nothing matches. In the code: the field otherwise."},{"from":"HeadAsGet","to":"IHandler","kind":"implements","say":"A HeadAsGet can be used wherever an IHandler is asked for."},{"from":"HeadAsGet","to":"IHandler","kind":"keeps","say":"A HeadAsGet keeps one IHandler, and doesn’t know which class it is. In the code: the parameter inner."},{"from":"CatchErrors","to":"IHandler","kind":"implements","say":"A CatchErrors can be used wherever an IHandler is asked for."},{"from":"CatchErrors","to":"IHandler","kind":"keeps","say":"A CatchErrors keeps one IHandler. In the code: the parameter inner."},{"from":"Router","to":"Route","kind":"owns","many":"0..*","say":"A Router owns any number of Routes. It makes them itself, and nobody else ever sees one. In the code: List<Route> routes."}]}
```

A box is a class. Under its name come its data, and under that its methods. `+` is public and `-` is private. `«interface»` marks one that only promises.

The lines are the point. Each comes from something you can put your finger on in the code:

| Line | Say it as | In C# |
|---|---|---|
| Dashed, hollow triangle | is a kind of, by promise (**implements**) | `class HeadAsGet : IHandler` |
| Solid, hollow triangle | is a kind of, built on (**inherits**) | `class StoppedClock : TimeProvider` |
| Solid, open arrow | keeps one it was given (**association**) | the parameter `inner`, a field |
| Solid, filled diamond | owns: makes them, and they end with it (**composition**) | `List<Route> routes` |
| Dashed, open arrow | only mentions it (**dependency**) | `Response` as a return type |

The arrow points at the class that is *named*, from the one whose code names it. That's the direction of dependency you've used since 03-02-02. The triangle points at the general one.

`0..*` beside `Route` is a **multiplicity**: how many. "Any number, also none." You'll see `1`, `0..1` (perhaps one) and `1..*` (at least one).

```predict
question: HeadAsGet has two lines, and both go to IHandler. What would it be without the solid one?
choice: The same: the dashed line says enough
choice: A handler that holds no other handler, like Hello
choice: A router
answer: A handler that holds no other handler, like Hello
explain: The dashed line says what it is, the solid one what it has. A box with both lines to the same interface is the wrapper's signature. Once you know it, you can spot a wrapper in a diagram of a system you've never seen.
```

A warning about one word. In "composition or inheritance", *composition* means any object built from others. UML's filled diamond is narrower: the part belongs to one owner. `HeadAsGet` is composition in the first sense, but gets a plain arrow, because its inner handler was made elsewhere and could be shared. There's also a hollow diamond, *aggregation*. The UML standard itself leaves its exact meaning open, so many people leave it out, and so shall we.

## A diagram that lives with the code {#a-diagram-that-lives-with-the-code}

A picture made by hand is right on the day it's drawn. Keep it as *text*, next to the code, and it can change in the same commit. **Mermaid** is a small language for that, and GitHub draws it for you. Create `docs/classes.mmd`:

```text file=framework/docs/classes.mmd
classDiagram
    class IHandler {
        <<interface>>
        +Handle(Request) Response
    }
    class Router {
        -routes
        -otherwise
        +Map(method, path, handler)
    }
    IHandler <|.. NotFoundHandler
    IHandler <|.. Router
    Router --> IHandler : otherwise
    Router *-- "0..*" Route
    Route --> IHandler : Handler
```

It's the notation, typed. `<|` is the triangle, `..` is dashed, `--` is solid, `*` is the diamond. So `IHandler <|.. Router` reads "Router implements IHandler".

Two classes are missing: the ones you wrote today. Add `HeadAsGet` and `CatchErrors`, each with the two lines that make a wrapper. To see the picture, paste the text into the editor at mermaid.live, which draws it in your browser.

```hints
nudge: Router has both lines you need, among others.
concept: Each wrapper is an IHandler (dashed, triangle at IHandler) and keeps one (solid arrow to IHandler).
shape: IHandler <|.. Name on one line, Name --> IHandler : inner on the next.
answer: Add these four lines at the end:
~~~
    IHandler <|.. HeadAsGet
    HeadAsGet --> IHandler : inner
    IHandler <|.. CatchErrors
    CatchErrors --> IHandler : inner
~~~
```

Two rules keep a diagram useful. **Leave things out**: this one says nothing of `Request`, because every box would have a line to it, and a picture of everything shows nothing. And **draw it when there's a question**, such as "who holds whom?".

For drawing with the mouse, there's the [UML Studio](#/lab/uml-studio) in this app. It opens over the lesson, reads each line as a sentence too, and writes Mermaid. It's the better tool when you're still thinking, before there's any code.

Commit:

```
git add docs
git commit -m "Draw how the handlers fit together"
```

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib; t = pathlib.Path('../framework/docs/classes.mmd').read_text(encoding='utf-8'); lines = [''.join(l.split(chr(34))[::2]).split(':')[0].replace(' ', '').strip() for l in t.splitlines()]; print(any(x in lines for x in ('IHandler<|..HeadAsGet', 'HeadAsGet..|>IHandler')) and any(x in lines for x in ('HeadAsGet-->IHandler', 'IHandler<--HeadAsGet')) and any(x in lines for x in ('IHandler<|..CatchErrors', 'CatchErrors..|>IHandler')) and any(x in lines for x in ('CatchErrors-->IHandler', 'IHandler<--CatchErrors')))\"" stdout="True" -- classes.mmd should say that HeadAsGet and CatchErrors each implement IHandler and each keep one.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('docs/classes.mmd' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit the diagram, with nothing left over.
```

## Classes and objects aren't the same picture {#classes-and-objects}

A class diagram shows what *can* be connected. It has one box for `IHandler`, and lines going to it from three classes. In the running demo there are particular objects, in a particular order:

```
Host ──► HeadAsGet ──► CatchErrors ──► Router ──► Hello
                                         ├──────► Broken
                                         └──────► NotFoundHandler
```

That's an **object diagram**. The order you worked so hard for is visible only here.

```predict
question: You swap HeadAsGet and CatchErrors in Program.cs, which brings the fault back. What changes in the class diagram?
choice: The two boxes change places
choice: Nothing
answer: Nothing
explain: Each still is an IHandler and still keeps one. The classes allow both orders, so a diagram of classes can't tell a right one from a wrong one. Each picture answers one kind of question. To show what happens first and what next, there's a third kind, the sequence diagram, in 03-05-02.
```

Here's where the other diagrams of this course are, so you know which to reach for:

| Your question | Diagram | Where |
|---|---|---|
| Which classes are there, and who knows whom? | class diagram | here |
| What data is kept, and how many of each belong together? | entity-relationship diagram (ERD) | 02-08-02 |
| In what order do things happen? Which states are there? | sequence and state diagrams | 03-05-02 |
| What are the big parts, seen from outside? | C4 | 03-11-01 |

## When inheritance is right {#when-inheritance-is-right}

You used it in the last lesson, and it was right. `StoppedClock : TimeProvider` overrides one method. Why was that safe, and `HeadRouter` not?

| Ask | `StoppedClock` | `HeadRouter` |
|---|---|---|
| Was the parent made to be inherited from? | Yes: its methods are declared `virtual`, open to be overridden | No: `sealed` |
| Is the child truly a kind of the parent, everywhere the parent is used? | Yes, it tells the time | Yes |
| Will you want to combine it with other such children? | No, a clock is one or the other | Yes, and that's where the doubling starts |

Three good answers, and inheritance is the shorter way. One bad one, and hold the object instead.

```predict
question: An agent proposes class LoggingList : List<Issue>, which overrides Add in order to write a log line. What do you ask first?
choice: Whether the log line has the right format
choice: Whether List was made for that, and what AddRange and Insert would do
answer: Whether List was made for that, and what AddRange and Insert would do
explain: In C#, List's Add can't even be overridden, and a method that merely hides it is skipped whenever the list is used as a plain List. Nor would AddRange and Insert be logged. It's CountingShelf again. A class that has a list and offers only the methods it needs has no back doors.
```

**What else, and why not.** You could write the `try` in `Host.Answer`. That's less code, and every application then gets our words for a failure, with no way to choose others. You could give all pages a parent class, `Page`, that catches and answers `HEAD`. Then someone else's handler, such as the router, isn't covered, and a class has only one parent to give. You could make each wrapper a function that takes a handler and returns one, as the last trace did. That's the same idea in fewer lines, and in 03-04-02 you'll make a list of such steps, because a dozen wrappers inside each other are hard to read. Wrapping costs something as well: when a page fails, the list of calls has one more line in it for every wrapper, and you must look at the composition root to know who's in the row.

## Your turn: an application inside another

Board will soon have web pages, and one site should be able to hold several applications: Board at `/board`, something else at the front. Board mustn't know its own address. It should think that its pages are `/` and `/issues`.

Write a public class `Under` in `Framework.Middleware`, a handler made like this:

`new Under("/board", boardPages, everythingElse)`

- A request for `/board/issues` goes to the first handler, with the path `/issues`.
- A request for `/board` itself goes there too, with the path `/`.
- Every other request goes to the second handler, unchanged.
- What isn't the path arrives as it was sent: method, headers and body.
- It has a test, it's in `docs/classes.mmd`, and it's committed.

```predict
question: Which of these paths should not go to Board?
choice: /board/issues/7
choice: /board
choice: /boardgames
answer: /boardgames
explain: It starts with the same letters, and it's a different page. "Starts with /board" is the first rule that comes to mind, and it's wrong. Put this path in your test before you write the class.
```

```hints
nudge: HeadAsGet does nearly this. It looks at the request, and passes on either the same one or a new one.
concept: Two questions come first: is the path exactly the prefix, or does it begin with the prefix and a slash? If neither, delegate to the second handler. Otherwise cut the prefix off, and mind that a Request refuses an empty path. In the diagram, Under keeps two handlers, so it has two solid arrows, or one with a 2 beside it.
shape: public sealed class Under(string prefix, IHandler inside, IHandler otherwise) : IHandler. In Handle: if the path isn't prefix and doesn't start with prefix + "/", return otherwise.Handle(request); rest is "/" when the path is the prefix, else request.Path[prefix.Length..]; return inside.Handle(new Request(method, rest, headers, body)).
answer: src/Framework.Middleware/Under.cs:
~~~csharp
using Framework.Core;

namespace Framework.Middleware;

/// <summary>
/// Gives one application a part of another's addresses. A request for the
/// prefix, or for anything below it, goes to inside with the prefix taken
/// off its path; every other request goes to otherwise as it came.
/// </summary>
public sealed class Under(string prefix, IHandler inside, IHandler otherwise) : IHandler
{
    public Response Handle(Request request)
    {
        if (request.Path != prefix && !request.Path.StartsWith(prefix + "/"))
            return otherwise.Handle(request);
        var rest = request.Path == prefix ? "/" : request.Path[prefix.Length..];
        return inside.Handle(new Request(request.Method, rest, request.Headers, request.Body));
    }
}
~~~
tests/Framework.Middleware.Tests/UnderTests.cs:
~~~csharp
using Framework.Core;

namespace Framework.Middleware.Tests;

public class UnderTests
{
    [Theory]
    [InlineData("/board/issues", "GET /issues")]
    [InlineData("/board", "GET /")]
    [InlineData("/boardgames", "no page at /boardgames")]
    [InlineData("/", "no page at /")]
    public void Only_paths_below_the_prefix_go_inside_and_without_it(string path, string words)
    {
        var app = new Under("/board", new Echo(), new NotFoundHandler());
        Assert.Equal(words, app.Handle(new Request("GET", path)).Body);
    }
}
~~~
In docs/classes.mmd:
~~~
    IHandler <|.. Under
    Under --> IHandler : inside
    Under --> IHandler : otherwise
~~~
Then git add src tests docs and git commit -m "Let one application live under another's address". The tempting slips are StartsWith(prefix) alone, which catches /boardgames, and new Request(request.Method, rest), which loses the headers and the body without a word, since both have defaults.
```

```check
run "cd framework; dotnet test" stdout="Passed!" without="Failed!" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import pathlib; print(any('new Under(' in f.read_text(encoding='utf-8') for f in pathlib.Path('../framework/tests/Framework.Middleware.Tests').glob('*.cs')))\"" stdout="True" -- Write a test that makes an Under.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../framework/src/Framework.Middleware/Framework.Middleware.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Framework.Core; using Framework.Middleware; var app = new Under(~/board~, new Seen(), new NotFoundHandler()); var h = new Dictionary<string, string> { [~X~] = ~1~ }; foreach (var p in new[] { ~/board/issues~, ~/board~, ~/boardgames~, ~/~ }) Console.Write(app.Handle(new Request(~POST~, p, h, ~hi~)).Body + ~|~); class Seen : IHandler { public Response Handle(Request r) => Response.Text(r.Method + r.Path + r.Headers.Count + r.Body); }'; f.write_text('#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-400:])\"" stdout="POST/issues1hi|POST/1hi|no page at /boardgames|no page at /|" -- Under /board, /board/issues should arrive as /issues and /board as /, with the method, headers and body kept; /boardgames and / should go to otherwise.
run "cd kit; .venv/Scripts/python -c \"import pathlib; t = pathlib.Path('../framework/docs/classes.mmd').read_text(encoding='utf-8'); lines = [''.join(l.split(chr(34))[::2]).split(':')[0].replace(' ', '').strip() for l in t.splitlines()]; print(any(x in lines for x in ('IHandler<|..Under', 'Under..|>IHandler')) and any(x in lines for x in ('Under-->IHandler', 'IHandler<--Under')))\"" stdout="True" -- classes.mmd should show Under too: it implements IHandler and keeps two.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('src/Framework.Middleware/Under.cs' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit Under, its test and the diagram, with nothing left over.
```

**What these checks establish, and what they don't.** They send four requests through your `Under` and look at what arrives. They run the demo and read its answers. They read the diagram for the lines each wrapper should have. They can't tell whether the rest of the diagram is true: nothing stops the code and the picture from drifting apart, and 03-11-01 deals with that. And one thing isn't solved. When Board has no page, its 404 says `no page at /issues`, while the visitor asked for `/board/issues`. Board can't know better, since we hid its address from it. Hiding has a price, and here it is.

```predict
question: An agent was asked to "add timing to the pages". It made a class TimedRouter that inherits from Router, and removed the word sealed to do so. All tests pass. What would you say?
explain: Ask for a wrapper: a class that is an IHandler, has an IHandler and a TimeProvider, and writes how long the inner one took. It then works for every handler and not only for routers, combines with HeadAsGet and CatchErrors without a HeadSafeTimedRouter, and Router stays sealed. Removing sealed is the warning sign. It's a public promise that others may build on Router's insides, given away to save one small class. Ask as well where in the row it should go, because a timer outside CatchErrors also times the pages that fail.
```

## What you can do now

- **One call, many answers.** The object that receives a call decides which code runs. The caller names an interface and never meets the classes behind it. That's polymorphism.
- **Inheriting ties you to the inside of the parent.** `CountingShelf` counted double because of a line in `Shelf` that nobody had promised. Features made as subclasses also multiply: n of them need 2ⁿ − 1 classes.
- **A wrapper is one and has one.** It implements the interface it holds, does one small thing, and delegates the rest. Any set of wrappers can be combined, and the parts already there don't change.
- **The order of wrappers is a decision.** The one that must see every answer goes outside the ones that can make an answer. Write a test for it, since no single class shows it.
- **A class diagram shows who is what, and who has whom.** Dashed with a triangle: implements. Solid with a triangle: inherits. Solid arrow: keeps. Filled diamond: owns. It doesn't show what happens in which order.
- **Inherit when the parent was made for it** and you won't want to combine the children. `TimeProvider` was. `Router` wasn't.

**Next:** 03-03-02 asks what makes a class a *good* one, with five questions known as SOLID, and then shows a case where the right number of classes is none: Blockfall's seven pieces.
