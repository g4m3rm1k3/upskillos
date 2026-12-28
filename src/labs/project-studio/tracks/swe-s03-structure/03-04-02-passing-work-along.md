---
title: "Passing Work Along"
runtime: dotnet
---

Read this line from the demo, and say which wrapper gets `TimeProvider.System`:

`new Timed(new HeadAsGet(new CatchErrors(router, Console.Error)), TimeProvider.System, Console.Error)`

It takes a moment. `Timed` is at the far left and its clock at the far right, with everything else in between. Each new wrapper pushes them further apart. The design is right, and the way it's written hides it.

In this lesson you turn that knot into a list. On the way you meet five patterns about *who does the next piece of work*: the next one in a row, a function you were given, a subclass, whoever asks for the next item, or a visitor who comes by. As before, each has a problem it's for, and a time to leave it alone.

**By the end you can:**

- Build a pipeline from a list of steps, and explain why it's put together from the end (A).
- Write a step that answers a request itself or passes it on, and choose its place in the row (A).
- Give a decision to an object as a function, and say when a subclass would be better (R).
- Say what an iterator and a visitor each make easy, and what they make hard (U).

**You need:** 03-04-01 (`Timed`, `FunctionHandler`, functions as arguments) and 03-03-01 (the order of wrappers). Commands run inside `framework`.

## From the inside out {#from-the-inside-out}

Why is the line so hard to read? See in which order the objects in it are made:

```trace python Made in one order, met in the other
def step(name):
    def wrap(inner):
        print("making", name, "round", inner)
        return name + "(" + inner + ")"
    return wrap

timed = step("timed")
head = step("head")
catch = step("catch")

app = timed(head(catch("router")))
print("a request meets", app)
> Add a fourth step, log = step("log"), as the outermost one. How many places in the line did you have to touch?
```

A wrapper needs the thing it wraps, so the innermost has to exist first. The program **makes** them from the inside out: `catch`, `head`, `timed`. A request **meets** them from the outside in: `timed`, `head`, `catch`. When you read the line you have to do both at once.

We'd like to write only the order in which a request meets them, one step to a line:

```
Timed, with the system's clock and the error log
HeadAsGet
CatchErrors, with the error log
and at the end, the router
```

```predict
question: Someone moves CatchErrors to the outside of the nested line. What do they have to move with it?
choice: Only its name
choice: Its name, its argument Console.Error, and a bracket at each end
answer: Its name, its argument Console.Error, and a bracket at each end
explain: In a list, moving a step is moving a line. In the nested form it's four small edits in three places, and one slip gives a different row that may well compile.
```

## A step that waits for its inner one {#a-step-that-waits}

A list needs items, and here's the difficulty. You can't put `new HeadAsGet(…)` in a list, because the handler that goes between the brackets doesn't exist yet.

You solved this in the last lesson. `OnFirstUse` couldn't be given a catalogue, so it was given *how to make one*. A step is the same with one thing more: it needs to be told what comes after it. So a step is a function that takes the next handler, and gives back a handler wrapped round it:

```csharp
next => new HeadAsGet(next)
```

Its type in C# is `Func<IHandler, IHandler>`: handler in, handler out. The arguments that only `Timed` needs stay with `Timed`:

```csharp
next => new Timed(next, TimeProvider.System, Console.Error)
```

Create `src/Framework.Middleware/Pipeline.cs`. It collects steps, and `EndWith` should join them. For now it doesn't:

```csharp file=framework/src/Framework.Middleware/Pipeline.cs
using Framework.Core;

namespace Framework.Middleware;

/// <summary>
/// Puts steps in a row in front of a handler. A request meets the steps in
/// the order in which they were added, and then the handler given last.
/// </summary>
/// <remarks>
/// A step is a function: given the handler that comes after it, it returns
/// a handler that does the step's own work and passes the rest on.
/// </remarks>
public sealed class Pipeline
{
    private readonly List<Func<IHandler, IHandler>> steps = [];

    public Pipeline Use(Func<IHandler, IHandler> step)
    {
        steps.Add(step);
        return this;
    }

    public IHandler EndWith(IHandler last)
    {
        return last;
    }
}
```

`Use` returns the pipeline itself, so that calls can be written below each other: `.Use(…)`, `.Use(…)`, `.EndWith(…)`. And you know this shape: something incomplete that collects parts, and at the end makes something finished. `Pipeline` is a Builder.

```predict
question: What does EndWith give back as it stands, after three calls of Use?
choice: The handler you gave it, with no steps round it
choice: An error, because the steps weren't used
choice: The first step
answer: The handler you gave it, with no steps round it
explain: The site would work, with no times in the log, no HEAD and nothing to catch a failure. That's the worst kind of incomplete: you'd find out when a page fails. So a test comes first.
```

Build: `0 Error(s)`.

```check
contains framework/src/Framework.Middleware/Pipeline.cs "public Pipeline Use(Func<IHandler, IHandler> step)" -- Pipeline should collect steps, each a function from handler to handler.
run "cd framework; dotnet build" stdout="0 Error(s)" -- Framework.Middleware should build with Pipeline.cs.
```

## A test that shows the order {#a-test-that-shows-the-order}

What must a test see? Which step a request met first. So the test's steps sign the answer: each puts its name and a pair of brackets round what it got from the next one. Create `tests/Framework.Middleware.Tests/PipelineTests.cs`:

```csharp file=framework/tests/Framework.Middleware.Tests/PipelineTests.cs
using Framework.Core;

namespace Framework.Middleware.Tests;

// Puts its name and brackets round the answer it gets, so that an answer
// shows which steps it went through, and in which order.
public class Signs(string name, IHandler inner) : IHandler
{
    public Response Handle(Request request) => Response.Text($"{name}({inner.Handle(request).Body})");
}

public class PipelineTests
{
    private readonly Request request = new("GET", "/");
    private readonly IHandler page = new FunctionHandler(_ => Response.Text("page"));
    private readonly Pipeline three = new Pipeline()
        .Use(next => new Signs("a", next)).Use(next => new Signs("b", next)).Use(next => new Signs("c", next));

    [Fact]
    public void The_step_added_first_is_the_first_to_meet_a_request() =>
        Assert.Equal("a(b(c(page)))", three.EndWith(page).Handle(request).Body);

    [Fact]
    public void Ending_it_a_second_time_gives_the_same_row()
    {
        three.EndWith(page);
        Assert.Equal("a(b(c(page)))", three.EndWith(page).Handle(request).Body);
    }

    [Fact]
    public void With_no_steps_the_handler_is_left_alone() =>
        Assert.Same(page, new Pipeline().EndWith(page));
}
```

`Assert.Same` asks for the very same object, and not just an equal one.

```
dotnet test tests/Framework.Middleware.Tests --filter PipelineTests
```

```predict
question: How many of the three fail, and what does the first one get?
choice: Two fail, and the first one gets "page"
choice: All three fail, with an error
choice: One fails, and it gets "c(b(a(page)))"
answer: Two fail, and the first one gets "page"
explain: EndWith hands the page back bare. That's right when there are no steps, so the third test passes already.
```

```check
run "cd framework; dotnet test tests/Framework.Middleware.Tests --filter PipelineTests" exit=1 stdout="Failed:     2, Passed:     1" -- Two tests should fail for now: the ones that expect a(b(c(page))).
```

## Your turn: join the steps {#join-the-steps}

`EndWith` gets the last handler, has the list of steps, and must give back one handler with all of them round it. Do it by hand for the test. A step can only be called with the handler that comes after it:

| | You have | You call | And you get |
|---|---|---|---|
| Start | `page` | | |
| 1 | `page` | step c | `c(page)` |
| 2 | `c(page)` | step b | `b(c(page))` |
| 3 | `b(c(page))` | step a | `a(b(c(page)))` |

Look at two things in it. What you get in one row is what you have in the next. And see in which order the steps are called, compared with the order in the list.

A step is a function in a variable, so you call it like any function: `steps[0](page)`.

Write the body of `EndWith`. You're done when all three tests pass.

```hints
nudge: You carry one thing from row to row of the table, and it grows. Which variable is that, and what's in it at the start?
concept: This is a loop that keeps a result and replaces it each time round. It must begin with the step that was added last, because only that one's next handler, the page, already exists.
shape: Start with var app = last. Count i down from steps.Count - 1 to 0. Each time, app becomes steps[i] called with app. Return app after the loop.
answer: The method in src/Framework.Middleware/Pipeline.cs:
~~~csharp
    public IHandler EndWith(IHandler last)
    {
        // From the end, because a step can only be made when the handler
        // that comes after it is there.
        var app = last;
        for (var i = steps.Count - 1; i >= 0; i--)
            app = steps[i](app);
        return app;
    }
~~~
Three slips to look for. A loop from the front gives c(b(a(page))), the row backwards. steps[i](app) without app = in front makes each wrapper and throws it away. And steps.Reverse() before a loop from the front looks right, but it turns the list itself round, so the second EndWith gets it backwards: that's what the second test is for.
```

```check
run "cd framework; dotnet test tests/Framework.Middleware.Tests --filter PipelineTests" stdout="Passed:     3" without="Failed!" -- All three pipeline tests should pass: a, b, c in the order in which they were added, a second time too.
```

## The knot becomes a list {#the-knot-becomes-a-list}

In `Program.cs`, replace the line that begins `var app`:

```csharp
// What a request meets, from the first to the last.
var app = new Pipeline()
    .Use(next => new Timed(next, TimeProvider.System, Console.Error))
    .Use(next => new HeadAsGet(next))
    .Use(next => new CatchErrors(next, Console.Error))
    .EndWith(router);
```

Every step has its own line, with its own arguments beside it. Run it, and type `GET /broken` and `HEAD /`. It answers as before, and the log still has the times:

```
GET /broken failed: the shelf is empty
GET /broken took 8 ms
500 something went wrong here
HEAD / took 0 ms
200 
```

**Break it.** The commonest slip with such a list is to forget what `next` is for. Change the second step to `.Use(next => new HeadAsGet(router))`. It compiles. Run it and type `GET /broken`:

```predict
question: What happens?
choice: The same as before: the router is where every request ends up anyway
choice: The exception ends the program
answer: The exception ends the program
explain: HeadAsGet now goes straight to the router, and CatchErrors is made and never asked. Every step after a step that ignores next is skipped, and nothing tells you until you need one of them. When you review a pipeline, look for a next that isn't used.
```

Put `next` back, and commit:

```
git add src tests samples
git commit -m "Write the wrappers as a list of steps, in the order a request meets them"
```

```check
contains framework/samples/Framework.Demo/Program.cs "new Pipeline()" -- The demo should build its row with a Pipeline.
run "cd kit; .venv/Scripts/python -c \"import re, subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='GET /broken' + chr(10) + 'HEAD /broken' + chr(10) + 'GET /' + chr(10), capture_output=True, text=True); print([l.strip() for l in r.stdout.splitlines()], re.findall('([A-Z]+ /[a-z]*) took', r.stderr))\"" stdout="['500 something went wrong here', '500', '200 hello'] ['GET /broken', 'HEAD /broken', 'GET /']" -- The demo should still catch the failure, answer HEAD without a body, and log a time for each request.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('src/Framework.Middleware/Pipeline.cs' in files, 'tests/Framework.Middleware.Tests/PipelineTests.cs' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True" -- Commit the pipeline, its tests and the demo, with nothing left over.
```

## A row where anyone may answer {#a-row-where-anyone-may-answer}

So far each step passes everything on. It doesn't have to. A step may look at a request, answer it, and leave the rest of the row alone:

```trace python Asked one after another
def staff_only(path):
    if path.startswith("/staff/"):
        return "403 staff only"

def front_page(path):
    if path == "/":
        return "200 hello"

def not_found(path):
    return "404 no page at " + path

row = [staff_only, front_page, not_found]

def answer(path):
    for link in row:
        print("  asking", link.__name__)
        said = link(path)
        if said is not None:
            return said

for path in ["/", "/staff/plans", "/nowhere"]:
    print(answer(path))
> Move not_found to the front of the row. What does everybody get?
```

This is **Chain of Responsibility**: a request goes along a row until someone takes care of it. Whoever sends it doesn't know who that will be. Web frameworks are built round it. In ASP.NET Core the calls are also named `Use`, and the steps are called middleware there too.

| Question | Chain of Responsibility |
|---|---|
| Problem | Several objects might deal with a request, and the sender shouldn't have to know which |
| Hides | Who answered |
| Costs | To know what happens you must know the whole row. A request can fall off the end if nobody takes it |
| Leave it | When you know who should answer: call it |

Our row can't be fallen off. `EndWith` demands a last handler, and an `IHandler` always answers: that's its contract since 03-01-02.

```predict
question: In a chain, step 2 of 5 answers a request itself. Which steps see that answer on its way back?
choice: All five
choice: Steps 1 and 2
choice: Steps 3, 4 and 5
answer: Steps 1 and 2
explain: The request got no further than step 2, so 3 to 5 never knew of it. Step 1 passed it on and is waiting for the answer. So a step that must see every answer, such as Timed, belongs in front of every step that might give one. It's the rule from 03-03-01 again.
```

## A decision you're given {#a-decision-youre-given}

`staff_only` has its rule built in. Another site will want another rule: only on weekdays, or only paths without `..` in them. Writing a class for each would repeat everything but the rule. So hand the rule over:

```trace python The same work, different decisions
pages = [("/slow", 414), ("/", 1), ("/catalogue", 1503), ("/about", 1)]

def by_path(page):
    return page[0]

def by_time(page):
    return -page[1]

def report(pages, order, worth_showing):
    for path, ms in sorted(pages, key=order):
        if worth_showing(ms):
            print(f"  {path} {ms} ms")

print("everything, by path:")
report(pages, by_path, lambda ms: True)
print("the slow ones, slowest first:")
report(pages, by_time, lambda ms: ms > 100)
> Write a rule that shows only pages under 10 ms. Which line of report did you change?
```

`report` knows how to go through pages and print them. It leaves two decisions to whoever calls it. That's **Strategy**: a decision taken out of the code that needs it, and passed in. In 1994 it took an interface with a class for each choice. With functions as values, most strategies are one lambda, like `key=` in Python's own `sorted`.

It costs a parameter, and a reader of `report` can no longer see what is decided. Leave it when there's one way to decide: then the rule is easier to read where it's used.

```predict
question: You've been using a strategy since 03-02-03. Which of these is one?
choice: The TimeProvider given to Host
choice: The list of routes in Router
choice: Response.NotFound
answer: The TimeProvider given to Host
explain: "What time is it?" is a decision that Host leaves to an object it was given. Injection is how a strategy gets in. The two words answer different questions: Strategy says what's being swapped, and injection says how it gets there.
```

## The gaps in a finished plan {#the-gaps-in-a-finished-plan}

There's an older way to leave a decision open, and you've used that as well. `MovingClock` had two methods, and yet `GetElapsedTime` worked on it, which you never wrote. Here's how:

```trace python The parent has the plan, the child fills the gaps
class Clock:
    def elapsed(self, start):                # the plan, written once
        return (self.ticks() - start) / self.per_second()
    def ticks(self):                         # the gaps
        raise NotImplementedError
    def per_second(self):
        raise NotImplementedError

class MovingClock(Clock):
    now = 5000
    def ticks(self):
        return self.now
    def per_second(self):
        return 1000

clock = MovingClock()
start = clock.ticks()
clock.now += 40
print(clock.elapsed(start), "seconds")
> Take per_second out of MovingClock. When do you find out: when the clock is made, or when it's used?
```

The parent's method is the plan, with gaps in it that its children fill. That's **Template Method**. It turns inheritance the right way round: here the parent calls the child, at places it chose and wrote down, so it's safe in the way that `CountingShelf` in 03-03-01 wasn't.

| | Strategy | Template Method |
|---|---|---|
| The gap is filled by | something you hand over | a subclass |
| Chosen | when the program runs | when the class is written |
| Suits | one decision | several that belong together, like ticks and ticks in a second |

```predict
question: An agent wants to write Timed, HeadAsGet and CatchErrors as children of a class MiddlewareBase, with gaps Before(request) and After(response). Which of the three doesn't fit?
choice: Timed
choice: HeadAsGet
choice: CatchErrors
answer: CatchErrors
explain: It needs a try round the call in the middle, and the plan has no gap there. A plan fixes the order of things for every child, so one that needs another order has to fight it. A step that's a plain function of next has no such trouble, because it can do anything before, after or instead of the call.
```

## One at a time {#one-at-a-time}

`Host.Run` has a loop: as long as `transport.Receive()` gives a request, answer it. `Receive` hands out one item at a time, and `null` when there are no more. The host has no idea whether they come from a list, a keyboard or a network. That's **Iterator**: walk through things without knowing how they're kept.

Nearly every language has it built in, as `for … in` in Python and `foreach` in C#. In both you write your own with `yield`, which hands out one item and waits there until the next is wanted:

```trace python Read one, answer one
def requests(lines):
    for line in lines:
        if line == "stop":
            return
        print("read:    ", line)
        yield line.split()

typed = ["GET /", "GET /slow", "stop", "GET /never"]
for method, path in requests(typed):
    print("answered:", path)
> Write list(requests(typed)) in the for line. How does the order of the lines change, and what would that mean for someone at a keyboard?
```

Reading and answering take turns. If `requests` had to give back a complete list, the first visitor would wait for the last one.

An iterator remembers how far it has got, and that's the thing to be careful with:

```trace python Find the fault
waiting = ["/a", "/b", "/c", "/d"]
for path in waiting:
    print("answering", path)
    waiting.remove(path)
print("never answered:", waiting)
> Repair it by walking over a copy: for path in list(waiting).
```

```predict
question: Why was /b skipped?
choice: remove took away the wrong one
choice: When /a was removed, /b moved into the first place, and the loop went on to the second
answer: When /a was removed, /b moved into the first place, and the loop went on to the second
explain: The iterator only remembers a position. Change the list under it, and the position means something else. Python says nothing. C# throws an exception, "Collection was modified", which is much kinder.
```

## Someone who comes by {#someone-who-comes-by}

The last one is the rarest. Remember the site made of pages and sites, which could be counted. Now you also want a list of all addresses, then a site map, then a search for dead links. Must `Page` and `Site` get a new method every time?

```trace python One visitor for each question
class Page:
    def __init__(self, address):
        self.address = address
    def accept(self, visitor):
        return visitor.page(self)

class Site:
    def __init__(self, *parts):
        self.parts = parts
    def accept(self, visitor):
        return visitor.site(self)

class Count:
    def page(self, page):
        return 1
    def site(self, site):
        return sum([part.accept(self) for part in site.parts])

class Addresses:
    def page(self, page):
        return [page.address]
    def site(self, site):
        return sum([part.accept(self) for part in site.parts], [])

whole = Site(Page("/"), Site(Page("/issues"), Page("/new")))
print(whole.accept(Count()))
print(whole.accept(Addresses()))
> Write a visitor Longest, which finds the longest address. Did you have to change Page or Site?
```

A **Visitor** is an object with one method for each kind of thing. Each thing says which kind it is by calling the right one, in `accept`. A new question is then one new class, and `Page` and `Site` stay closed.

It isn't free. It moves the difficulty to the other side:

| You add | With methods in `Page` and `Site` | With visitors |
|---|---|---|
| a question, such as "how long?" | a method in every kind: 2 places | one new class |
| a kind, such as `Redirect` | one new class | a method in every visitor: 2 places by now, more later |

```predict
question: For which of these is a visitor a good choice?
choice: Shapes in a drawing program, where users keep asking for new shapes
choice: A small programming language, with ten kinds of expression that rarely change and many things to do with them
answer: A small programming language, with ten kinds of expression that rarely change and many things to do with them
explain: Run it, print it, check its types, make it faster: many questions, few kinds. You'll meet exactly that when you build Toylang. In C#, a switch over the kinds often does the same job with less machinery.
```

## Your turn: a step that can say no {#a-step-that-can-say-no}

Some addresses aren't for everyone. Type `GET /staff/plans` in the demo today and you get a 404, only because there's no such page yet. The day someone adds it, everybody can read it.

Write a public class `RefuseWhen` in `Framework.Middleware`. It's a link in the chain, and its rule is a strategy:

`new RefuseWhen(rule, next)`

- `rule` is a `Func<Request, string?>`. It gives the reason for refusing a request, or `null` when there's nothing against it.
- With a reason, the answer is status 403, `text/plain; charset=utf-8`, and the reason as its body. The inner handler is never called.
- With `null`, the request goes to the inner handler as it is, and its answer comes back as it is.
- It has a test. In the demo it refuses every path that starts with `/staff/`, with the words `staff only`.
- It's in `docs/classes.mmd`, and it's all committed.

```predict
question: The rule is somebody else's code, and may throw an exception. A refused HEAD must have no body either. Where in the demo's row does the new step go?
choice: First, before Timed
choice: Between HeadAsGet and CatchErrors
choice: Last, after CatchErrors and before the router
answer: Last, after CatchErrors and before the router
explain: Everything that must see its answer, or its failure, comes before it: Timed for the time, HeadAsGet to empty the body, CatchErrors in case the rule throws. Refusing doesn't need to come first in the list. It only has to come before the pages.
```

```hints
nudge: HeadAsGet also has two ways out, and looks at the request to choose one.
concept: Ask the rule once, and keep what it says. If it isn't null, make the answer yourself, and don't touch the inner handler: a page that deletes something mustn't run first and be refused afterwards. For the test, wrap Broken: if the inner handler is called at all, the test fails.
shape: public sealed class RefuseWhen(Func<Request, string?> rule, IHandler inner) : IHandler. In Handle: var reason = rule(request); if reason is null, return inner.Handle(request); otherwise return a new Response with 403, the content type and the reason. In the demo, the rule is a lambda with a ? and a : in it, that gives "staff only" or null.
answer: src/Framework.Middleware/RefuseWhen.cs:
~~~csharp
using Framework.Core;

namespace Framework.Middleware;

/// <summary>
/// Refuses a request with a 403 when the rule gives a reason to, without
/// asking the inner handler. When the rule gives null, the request goes on.
/// </summary>
public sealed class RefuseWhen(Func<Request, string?> rule, IHandler inner) : IHandler
{
    public Response Handle(Request request)
    {
        var reason = rule(request);
        if (reason is null)
            return inner.Handle(request);
        return new Response(403, "text/plain; charset=utf-8", reason);
    }
}
~~~
tests/Framework.Middleware.Tests/RefuseWhenTests.cs:
~~~csharp
using Framework.Core;

namespace Framework.Middleware.Tests;

public class RefuseWhenTests
{
    [Fact]
    public void With_a_reason_the_page_is_never_asked()
    {
        var answer = new RefuseWhen(_ => "closed today", new Broken()).Handle(new Request("GET", "/"));
        Assert.Equal(new Response(403, "text/plain; charset=utf-8", "closed today"), answer);
    }

    [Fact]
    public void Without_one_the_request_goes_on()
    {
        var answer = new RefuseWhen(_ => null, new Echo()).Handle(new Request("POST", "/notes"));
        Assert.Equal(Response.Text("POST /notes"), answer);
    }
}
~~~
In samples/Framework.Demo/Program.cs, below the CatchErrors step:
~~~csharp
    .Use(next => new RefuseWhen(request => request.Path.StartsWith("/staff/") ? "staff only" : null, next))
~~~
At the end of docs/classes.mmd:
~~~
    IHandler <|.. RefuseWhen
    RefuseWhen --> IHandler : inner
~~~
Then git add src tests samples docs and git commit -m "Refuse a request when a rule gives a reason". The slip to look for is calling inner.Handle first and choosing the answer afterwards. The visitor sees a 403, and the page has run all the same.
```

```check
run "cd framework; dotnet test" stdout="Passed!" without="Failed!" -- Every test should pass.
run "cd kit; .venv/Scripts/python -c \"import pathlib; print(any('new RefuseWhen(' in f.read_text(encoding='utf-8') for f in pathlib.Path('../framework/tests/Framework.Middleware.Tests').glob('*.cs')))\"" stdout="True" -- Write a test that makes a RefuseWhen.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../framework/src/Framework.Middleware/Framework.Middleware.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Framework.Core; using Framework.Middleware; var n = 0; var page = new FunctionHandler(r => { n++; return new Response(201, ~text/html~, r.Method + r.Path + r.Body); }); var app = new RefuseWhen(r => r.Body == ~no~ ? ~because~ : null, page); foreach (var b in new[] { ~no~, ~yes~ }) { var a = app.Handle(new Request(~POST~, ~/x~, null, b)); Console.Write(a.Status + ~ ~ + a.ContentType + ~ ~ + a.Body + ~ ~ + n + ~|~); }'; f.write_text('#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-400:])\"" stdout="403 text/plain; charset=utf-8 because 0|201 text/html POST/xyes 1|" -- A refused request should get a 403 with the reason, and never reach the page. Any other should pass through, there and back, as it is.
run "cd kit; .venv/Scripts/python -c \"import re, subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='GET /staff/plans' + chr(10) + 'HEAD /staff/plans' + chr(10) + 'GET /' + chr(10), capture_output=True, text=True); print([l.strip() for l in r.stdout.splitlines()], re.findall('([A-Z]+ /[a-z/]*) took', r.stderr))\"" stdout="['403 staff only', '403', '200 hello'] ['GET /staff/plans', 'HEAD /staff/plans', 'GET /']" -- In the demo, /staff/plans should be refused, without a body for HEAD, and be timed like the others.
run "cd kit; .venv/Scripts/python -c \"import pathlib; t = pathlib.Path('../framework/docs/classes.mmd').read_text(encoding='utf-8'); lines = [''.join(l.split(chr(34))[::2]).split(':')[0].replace(' ', '').strip() for l in t.splitlines()]; print(any(x in lines for x in ('IHandler<|..RefuseWhen', 'RefuseWhen..|>IHandler')) and any(x in lines for x in ('RefuseWhen-->IHandler', 'IHandler<--RefuseWhen')))\"" stdout="True" -- classes.mmd should show that RefuseWhen is an IHandler and keeps one.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print('src/Framework.Middleware/RefuseWhen.cs' in files, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit RefuseWhen, its test, the demo and the diagram, with nothing left over.
```

**What these checks establish, and what they don't.** They count whether a refused request reached the page, and they compare every part of an answer that went through. They try one address in the demo. They don't say that the site is safe. This rule looks at the path and nothing else, so it refuses the staff as well. Knowing *who* is asking takes a good deal more, and comes in stage 8.

## The five, by their problem {#the-five-by-their-problem}

| Your problem | Pattern | You've seen it in | Leave it when |
|---|---|---|---|
| Several could answer, and the sender shouldn't know which | Chain of Responsibility | `Pipeline`, `RefuseWhen` | you know who should answer |
| One decision differs from case to case | Strategy | the rule in `RefuseWhen` | there's one way to decide |
| The plan is fixed, and several parts of it differ together | Template Method | the elapsed time of a clock | one function would do |
| Go through things without knowing how they're kept | Iterator | `foreach`, `Receive` | never mind: it's built in |
| Many questions about a few fixed kinds of thing | Visitor | `Count`, `Addresses` | new kinds keep coming |

**What else, and why not.** `Pipeline` could take the steps as a list, all at once. That's as good, and one method shorter. We could also have made a step an interface with a method `Handle(request, next)`. ASP.NET Core offers both forms. Then `Timed` couldn't be put round a single page any more without a pipeline, and as it is, each of our steps is an ordinary handler. And if you'll never have more than two wrappers, nest them. The list pays from the third one on.

```predict
question: An agent was asked to "refuse uploads over 1 MB". It adds a check to the top of all eleven pages that accept a body. Tests pass. What would you say?
explain: Ask for one step in the row, before the pages: new RefuseWhen(request => request.Body.Length > limit ? "too big" : null, next). Then a twelfth page is covered on the day it's written, there's one place to change the limit, and one test shows that the page is never reached. The eleven copies also hide a question, namely what happens to a page someone forgets. Say it so it can be checked: "one new line in Program.cs, and no change in any page."
```

## What you can do now

- **A pipeline is written in the order a request meets its steps, and made from the end**, because a step can only wrap a handler that's already there.
- **A step is a function from the next handler to a handler.** If it ignores `next`, everything after it is skipped, and nothing says so.
- **A link in a chain may answer by itself.** So whoever must see every answer comes before it.
- **Hand over one decision as a function (Strategy). Leave several gaps for a subclass (Template Method)** when they belong together.
- **An iterator gives one item at a time and remembers its place.** Don't change the list under it.
- **A visitor makes new questions cheap and new kinds dear.** Methods in the classes do the opposite.

**Next:** 03-04-03 goes back to Ledger and Blockfall for patterns about things that happen: undo and redo, a window that follows the data, and what may happen when.
