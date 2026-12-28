---
title: "Thinking in Diagrams"
runtime: dotnet
---

Framework has a fault that no test has found, because no test asks about it. One visitor can stop it for everybody, without meaning to. You'll find it in a few minutes, by drawing one request and asking the same question at every arrow.

That's what diagrams are for in this lesson. They aren't decoration for a finished system. Each kind leaves nearly everything out and shows one thing, and so it makes you answer a question that the code lets you skip.

You know one kind already. A class diagram shows which class knows which (03-03-01). Now come the others: what happens in which order, which parts could be replaced, and what is allowed when.

**By the end you can:**

- Draw a sequence diagram of a request, and use it to find what happens when a part fails (A).
- Make a loop that serves many people survive one of them, without hiding mistakes (A).
- Say which kind of diagram answers which question, and what each one leaves out (A).
- Design a page's behaviour, failures included, before there is any code for it (A).

**You need:** 03-04-02 (the pipeline), 03-02-03 (`Host` and `ITransport`), and 03-05-01 (Board's owners). Commands run inside `framework` until Board's turn.

## What the boxes don't say {#what-the-boxes-dont-say}

Your class diagram says that `Timed` keeps an `IHandler`, and so does `CatchErrors`. Does `Timed` do its work before the page or after it? The class diagram has no answer, because it has no time in it.

A **sequence diagram** does. Each part gets a line downwards, and time runs down the page. A message is an arrow, solid for a call and dashed for what comes back:

```figure
name: uml/SequenceDiagram
caption: One request, GET /, on its way through the demo. HeadAsGet and RefuseWhen are left out: they pass this one on. Press "Next message".
props: {"who":["Transport","Host","Timed","CatchErrors","Router","Page"],"messages":[{"from":"Host","to":"Transport","kind":"call","text":"Receive()","say":"The host asks for the next request, and waits until there is one."},{"from":"Transport","to":"Host","kind":"answer","text":"GET /","say":"A request has come. The transport hands it over as a Request."},{"from":"Host","to":"Timed","kind":"call","text":"Handle(GET /)","say":"The host knows one handler, the outermost. It doesn't know what is inside."},{"from":"Timed","to":"Timed","kind":"call","text":"starts its clock","say":"Timed does its first half now. Its second half comes after the answer."},{"from":"Timed","to":"CatchErrors","kind":"call","text":"Handle(GET /)","say":"Timed passes the request on, unchanged."},{"from":"CatchErrors","to":"Router","kind":"call","text":"Handle(GET /)","say":"So does CatchErrors. It's inside its try block now."},{"from":"Router","to":"Page","kind":"call","text":"Handle(GET /)","say":"The router has found the page for this address."},{"from":"Page","to":"Router","kind":"answer","text":"200 hello","say":"The answer goes back the same way, one step at a time."},{"from":"Router","to":"CatchErrors","kind":"answer","text":"200 hello","say":"The router passes it on."},{"from":"CatchErrors","to":"Timed","kind":"answer","text":"200 hello","say":"No exception, so CatchErrors has nothing to do."},{"from":"Timed","to":"Timed","kind":"call","text":"writes the time","say":"Timed's second half: it stops its clock and writes to the log."},{"from":"Timed","to":"Host","kind":"answer","text":"200 hello","say":"The host gets the finished answer, and writes its own line to the log."},{"from":"Host","to":"Transport","kind":"call","text":"Send(200 hello)","say":"Only now does anything go back to whoever asked."}]}
```

Look at the shape: it goes in on the way down, and comes out in reverse. Every handler but the last has two moments, one before it passes the request on, and one after.

```predict
question: Somebody is waiting for "hello". At how many places on the way could that text still be changed?
choice: Only in the page
choice: In every part that the answer passes on its way back
answer: In every part that the answer passes on its way back
explain: Router, CatchErrors, Timed and the host each hold the answer for a moment. HeadAsGet, left out here, makes use of it: it takes the body away. That's easy to see in this picture, and hard to see in the code, where each class is in a file of its own.
```

## The way of an exception {#the-way-of-an-exception}

A picture of the good case is only half the work. Now a page that fails:

```figure
name: uml/SequenceDiagram
caption: The same way for GET /broken, whose page fails.
props: {"who":["Transport","Host","Timed","CatchErrors","Router","Page"],"messages":[{"from":"Host","to":"Timed","kind":"call","text":"Handle(GET /broken)","say":"As before, the host asks the outermost handler."},{"from":"Timed","to":"CatchErrors","kind":"call","text":"Handle(GET /broken)","say":"Timed has started its clock."},{"from":"CatchErrors","to":"Router","kind":"call","text":"Handle(GET /broken)","say":"CatchErrors is inside its try block."},{"from":"Router","to":"Page","kind":"call","text":"Handle(GET /broken)","say":"The page starts to work."},{"from":"Page","to":"Router","kind":"error","text":"the shelf is empty","say":"The page throws. Nothing comes back but an exception."},{"from":"Router","to":"CatchErrors","kind":"error","text":"the shelf is empty","say":"The router has no catch, so the exception goes straight through it."},{"from":"CatchErrors","to":"CatchErrors","kind":"call","text":"writes the reason","say":"Here it ends. CatchErrors writes the reason to the log."},{"from":"CatchErrors","to":"Timed","kind":"answer","text":"500 went wrong","say":"From here on, it's an answer like any other."},{"from":"Timed","to":"Host","kind":"answer","text":"500 went wrong","say":"Timed writes its line, and passes the answer on."}]}
```

An exception isn't an answer. It skips the second half of everyone it passes, until somebody catches it.

```predict
question: Swap Timed and CatchErrors, so that Timed is inside. What happens to the line "GET /broken took … ms"?
choice: It's written as before
choice: It's missing
answer: It's missing
explain: The exception now goes through Timed, before CatchErrors stops it. Timed writes in its second half, and that's skipped. It's the reason why Timed went outside in 03-04-01. In the picture you see it without running anything.
```

## The picture as text {#the-picture-as-text}

Mermaid has sequence diagrams too. `->>` is a call, `-->>` an answer, and `loop` puts a frame around what is repeated. Create `docs/request.mmd`:

```text file=framework/docs/request.mmd
sequenceDiagram
    participant T as Transport
    participant H as Host
    participant A as The pipeline
    participant P as Page
    loop until there are no more requests
        H->>T: Receive()
        T-->>H: request
        H->>A: Handle(request)
        A->>P: Handle(request)
        P-->>A: response
        A-->>H: response
        H->>H: write to the log
        H->>T: Send(response)
    end
```

Paste it into mermaid.live to see it drawn.

All of the pipeline is one line here, since this picture is about the host. **Choosing what to leave out is the main decision in a diagram.** With all eight parts in it, the frame around the whole would be lost, and the frame is what you need next.

```check
contains framework/docs/request.mmd "loop until there are no more requests" -- The diagram should show what is repeated.
contains framework/docs/request.mmd "H->>T: Send(response)" -- The diagram should end with sending the answer.
```

## One question for every arrow {#one-question-for-every-arrow}

Take the arrows one after another and ask: **what if this doesn't come back?** It may fail, or take for ever. Who notices, and who else has to suffer?

| Arrow | If it fails | Who suffers |
|---|---|---|
| `A->>P: Handle` | `CatchErrors` makes a 500 of it | the one who asked |
| `H->>A: Handle` | can only fail if the pipeline has no `CatchErrors` | everybody: the host stops |
| `H->>T: Receive` | there's nowhere to get requests from any more | everybody, and rightly so |
| `H->>T: Send` | ? | ? |

Sending fails all the time. Somebody closes the browser, or their train enters a tunnel. Look at `Run` in `Host.cs`:

```csharp
        while (transport.Receive() is { } request)
            transport.Send(Answer(request));
```

```predict
question: Send throws an exception because one visitor is gone. Who else gets no answer?
choice: Nobody else: it was that visitor's connection
choice: Everybody who comes after
answer: Everybody who comes after
explain: Nothing here catches it, so it ends the loop, and the loop is the server. CatchErrors can't help. It's inside Handle, and that had finished. In the picture, Send is outside the pipeline, but inside the frame.
```

That's the fault. It's in code that you wrote, reviewed and tested, and every line of it is right for the good case.

## A failure with a name {#a-failure-with-a-name}

Before the host can deal with a lost visitor, it has to know how it would hear of one. `ITransport` promises nothing about that. Whoever writes the next transport can't guess it, so it goes into the contract:

```csharp file=framework/src/Framework.Hosting/ITransport.cs
using Framework.Core;

namespace Framework.Hosting;

/// <summary>
/// Where requests come from and answers go: the host's port. The contract:
/// Receive waits for the next request and returns it, or null when there
/// will be no more. Send answers the request received last, and throws an
/// IOException when whoever asked can't be reached any more. Input that isn't
/// a valid request is the transport's to refuse; the host never sees it.
/// </summary>
public interface ITransport
{
    Request? Receive();
    void Send(Response response);
}
```

Why `IOException`, and not any exception? "The visitor is gone" is news about the world, and it's to be expected. A `NullReferenceException` in `Send` is a mistake in our own code. If both look the same to the host, it can only treat them the same.

```predict
question: The host could simply catch everything that Send throws, and go on. What would be lost?
choice: Nothing: the server keeps running, and that's what matters
choice: A mistake in the transport would look like visitors who left
answer: A mistake in the transport would look like visitors who left
explain: Imagine a transport that fails for every single answer. The server runs, the log says "not sent" a thousand times, and nobody gets a page. Catch what you expect and can deal with, and let the rest be loud.
```

```check
contains framework/src/Framework.Hosting/ITransport.cs "IOException when whoever asked can't be reached any more" -- The port should say how a lost visitor is reported.
run "cd framework; dotnet build src/Framework.Hosting" stdout="0 Error(s)" -- Framework.Hosting should build.
```

## A line that is cut {#a-line-that-is-cut}

You can't ask a tunnel to appear during a test. But `ITransport` is a port, so you can write a transport that loses people whenever you like. Create `tests/Framework.Hosting.Tests/CutLineTests.cs`:

```csharp file=framework/tests/Framework.Hosting.Tests/CutLineTests.cs
using Framework.Core;

namespace Framework.Hosting.Tests;

// Whoever asks for /gone isn't there any more when the answer comes.
public class CutLine(Exception problem, params Request[] requests) : ITransport
{
    private readonly MemoryTransport line = new(requests);
    private Request? last;
    public List<Response> Sent => line.Sent;
    public Request? Receive() => last = line.Receive();
    public void Send(Response response)
    {
        if (last!.Path == "/gone") throw problem;
        line.Send(response);
    }
}

public class CutLineTests
{
    [Fact]
    public void The_next_one_is_served_when_somebody_has_gone()
    {
        var log = new StringWriter();
        var line = new CutLine(new IOException("the line is cut"), new Request("GET", "/gone"), new Request("GET", "/b"));
        new Host(new NotFoundHandler(), TimeProvider.System, log).Run(line);
        Assert.Equal([Response.NotFound("/b")], line.Sent);
        Assert.Contains("GET /gone not sent: the line is cut", log.ToString());
    }
}
```

```
dotnet test tests/Framework.Hosting.Tests --filter CutLineTests
```

It fails with `System.IO.IOException : the line is cut`, thrown out of `Run`. The fault from the picture is real.

```check
run "cd framework; dotnet test tests/Framework.Hosting.Tests --filter CutLineTests" exit=1 stdout="the line is cut" -- The new test should fail for now: the exception ends the host's loop.
```

## Your turn: the next visitor {#the-next-visitor}

Three people ask: for `/a`, for `/gone`, for `/b`. Follow what `Run` has to do:

| Request | `Answer` | `Send` | In the log | Then |
|---|---|---|---|---|
| `/a` | 404 | works | `… GET /a 404` | next request |
| `/gone` | 404 | `IOException` | `… GET /gone 404`, then `GET /gone not sent: the line is cut` | next request |
| `/b` | 404 | works | `… GET /b 404` | next request |
| none | | | | the end |

And a row that isn't about visitors: if `Send` throws anything else, `Run` throws it on, as it does today.

Change `Run` in `src/Framework.Hosting/Host.cs`. Before you write, find the place in `docs/request.mmd`: which arrow does your `try` go around, and is that inside the frame or outside?

```hints
nudge: What must still happen after the failure? Then that mustn't be inside the try.
concept: A catch goes on below its own try. If the try is around the whole while, "below" is after the loop, and the server has ended politely. If it's around Send only, inside the loop, "below" is the next request.
shape: Give the while a body in braces. In it: var answer = Answer(request); then try { transport.Send(answer); } and catch (IOException problem) { one line to the log }. The line names request.Method, request.Path and problem.Message.
answer: In Host.cs, Run becomes:
~~~csharp
    public void Run(ITransport transport)
    {
        while (transport.Receive() is { } request)
        {
            var answer = Answer(request);
            try
            {
                transport.Send(answer);
            }
            catch (IOException problem)
            {
                log.WriteLine($"{request.Method} {request.Path} not sent: {problem.Message}");
            }
        }
    }
~~~
Answer stays outside the try. If it were inside, an IOException from a page that can't read its file would be reported as a visitor who left.
```

```check
run "cd framework; dotnet test tests/Framework.Hosting.Tests" stdout="Passed!" without="Failed!" -- The host's tests should pass, the old ones and the new one.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../framework/src/Framework.Hosting/Framework.Hosting.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Framework.Core; using Framework.Hosting; var log = new StringWriter(); var host = new Host(new NotFoundHandler(), TimeProvider.System, log); var t = new Two(); host.Run(t); Console.Write(string.Join(~,~, t.Sent) + ~|~ + t.Asked + ~|~ + log.ToString().Contains(~/x not sent: cut~) + log.ToString().Contains(~/b not sent~) + ~|~); try { host.Run(new Wrong()); Console.WriteLine(~hidden~); } catch (InvalidOperationException) { Console.WriteLine(~seen~); } class Two : ITransport { public int Asked; public List<string> Sent = new(); string last = ~~; public Request? Receive() { Asked++; last = Asked switch { 1 => ~/a~, 2 => ~/x~, 3 => ~/x~, 4 => ~/b~, _ => ~~ }; return last == ~~ ? null : new Request(~GET~, last); } public void Send(Response r) { if (last == ~/x~) throw new IOException(~cut~); Sent.Add(last); } } class Wrong : ITransport { bool done; public Request? Receive() { if (done) return null; done = true; return new Request(~GET~, ~/a~); } public void Send(Response r) => throw new InvalidOperationException(~no~); }'; f.write_text('#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-400:])\"" stdout="/a,/b|5|TrueFalse|seen" -- With two lost visitors in a row, everybody else should be served, the log should say whose answer wasn't sent, and a mistake in the transport should still be seen.
```

## The picture keeps up {#the-picture-keeps-up}

**Break it.** What happens if you're generous, and catch everything? Change `IOException` to `Exception` in `Run`, and add this test to `CutLineTests`:

```csharp
    [Fact]
    public void A_mistake_in_the_transport_isnt_hidden()
    {
        var line = new CutLine(new InvalidOperationException("sent twice"), new Request("GET", "/gone"));
        Assert.Throws<InvalidOperationException>(() => new Host(new NotFoundHandler(), TimeProvider.System, new StringWriter()).Run(line));
    }
```

It fails with `No exception was thrown`. Put `IOException` back, and it passes. Keep the test: the next person who wants to be generous will meet it.

Now the diagram is out of date. In `docs/request.mmd`, add the new case below `Send`. `opt` is a frame for something that happens only sometimes, and `--x` is an answer that never arrives:

```text
        opt whoever asked is gone
            T--xH: IOException
            H->>H: write "not sent" to the log
        end
```

```
git add src tests docs
git commit -m "Go on serving when somebody has gone"
```

```check
lacks framework/src/Framework.Hosting/Host.cs "catch (Exception" -- Put IOException back in Run.
run "cd framework; dotnet test tests/Framework.Hosting.Tests --filter A_mistake_in_the_transport" stdout="Passed:     1" -- The test for a mistake in the transport should pass.
contains framework/docs/request.mmd "T--xH: IOException" -- The diagram should show the lost visitor.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('docs/request.mmd', 'CutLineTests.cs')), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit the host, its port, the tests and the diagram, with nothing left over.
```

## Parts you could replace {#parts-you-could-replace}

Step back until the classes disappear. A **component diagram** shows the parts that are built and exchanged as a whole, here the projects, and what each can't do without:

```figure
name: uml/ClassDiagram
caption: Framework as components. An arrow means "doesn't build without".
props: {"classes":[{"name":"Demo","stereotype":"component","operations":["chooses and joins the parts"],"col":1,"row":0},{"name":"Routing","stereotype":"component","operations":["which handler?"],"col":0,"row":1},{"name":"Middleware","stereotype":"component","operations":["before and after a handler"],"col":1,"row":1},{"name":"Hosting","stereotype":"component","operations":["where do requests come from?"],"col":2,"row":1},{"name":"Core","stereotype":"component","operations":["Request, Response, IHandler"],"col":1,"row":2}],"lines":[{"from":"Demo","to":"Routing","kind":"uses","say":"The demo names the router, so it needs Routing."},{"from":"Demo","to":"Middleware","kind":"uses","say":"The demo puts the pipeline together."},{"from":"Demo","to":"Hosting","kind":"uses","say":"The demo makes the host and the transport."},{"from":"Routing","to":"Core","kind":"uses","say":"The router is an IHandler, and that is defined in Core."},{"from":"Middleware","to":"Core","kind":"uses","say":"So is every step of the pipeline."},{"from":"Hosting","to":"Core","kind":"uses","say":"The host is given an IHandler. It knows of no router and no pipeline."}]}
```

This one you needn't trust. The compiler keeps the same list, one project at a time:

```
dotnet list src/Framework.Hosting/Framework.Hosting.csproj reference
```

It names `Framework.Core.csproj`, and nothing else. A diagram drawn from what the code says is called a **dependency graph**, and it can't be out of date. Draw by hand what you're planning, and let a program draw what you have.

Follow the arrows backwards from a part, and you know who is hurt when it changes. Follow them forwards, and you know what you need for testing it alone. `Hosting` needs an `IHandler` and an `ITransport`, and there's a small stand-in for each. That's how you could cut a line today.

What happens to such a picture when the system doubles? Each new part could be joined to every part that's already there:

```trace python How many arrows could there be?
pairs = 0

for parts in range(1, 11):
    pairs = pairs + (parts - 1)      # the new one, with each part before it
    if parts in (5, 10):
        print(parts, "parts:", pairs, "pairs")
> Print it for 20 as well. By how much does it grow each time the parts double?
```

Twice the parts, and about four times as many pairs that could depend on each other. Framework has 6 arrows out of 10 possible. If five more projects each needed only `Core`, and were used only by the application, that would be 10 arrows more, 16 out of 45. Rules about who may know whom keep the growth to the first kind, and that is why they get more valuable as a system grows.

```predict
question: An agent draws a component diagram of your project from memory of the conversation. What do you compare it with?
choice: With how you remember the project
choice: With what the project files say, one arrow at a time
answer: With what the project files say, one arrow at a time
explain: A diagram looks convincing whether it's right or not. For what exists already, the code has the answer, and dotnet list reference prints it. For what doesn't exist yet, there's nothing to compare with, and then the picture is a proposal to be argued about.
```

## What is allowed when {#what-is-allowed-when}

Leave Framework, and go to Board. An issue can be opened, assigned and closed. The fourth kind of picture, a **state diagram**, has a box for each state and an arrow for each event. Blockfall had one as a table in 02-07-01. The value is in asking about *every* pair of a state and an event:

```trace python Every state with every event
next_state = {
    ("open", "assign"): "open",
    ("open", "close"): "closed",
    ("closed", "assign"): "refused",
    ("closed", "close"): "refused",
}

for state in ("open", "closed"):
    for event in ("assign", "close", "reopen"):
        print(state, "+", event, "->", next_state.get((state, event), "nobody has said"))
> Somebody closes the wrong issue. What can they do about it, going by this table?
```

"Refused" is a decision: `Tracker` says so, and there are tests. "Nobody has said" is a gap. For `open` it doesn't matter. For `closed` it means that a slip of the mouse can't be undone, and no error message would ever have told you so.

Whether an issue can be reopened isn't for the programmer to decide alone. So write the picture, with the question in it. In Board's folder, create `docs/issue.mmd`:

```text file=board/docs/issue.mmd
stateDiagram-v2
    [*] --> open : Open
    open --> open : Assign
    open --> closed : Close
    note right of closed
        Assign and Close are refused here.
        To ask: may a closed issue be opened again?
    end note
```

```predict
question: You ask the people who use Board, and they say yes. What does the diagram tell you to think about, besides an arrow back to open?
choice: What becomes of the closing time, and of who had the issue
choice: Which colour the button gets
answer: What becomes of the closing time, and of who had the issue
explain: A state isn't only a name, since each comes with facts of its own. ClosedAt is null while an issue is open, so an arrow back must clear it, and then nobody can see that it had been closed. If that matters, one date isn't enough, and you need a history.
```

```check
contains board/docs/issue.mmd "open --> closed : Close" -- The state diagram should show how an issue is closed.
contains board/docs/issue.mmd "To ask:" -- The open question should be in the diagram.
```

## Which picture for which question {#which-picture-for-which-question}

| Your question | Picture | What it leaves out |
|---|---|---|
| Who knows whom, and who is made of what? | class diagram | time |
| What happens in which order, and what if it fails? | sequence diagram | every case but the one drawn |
| Which parts can be built, replaced and tested alone? | component diagram | what is inside them |
| What does the code really depend on? | dependency graph, made by a program | the reasons |
| What is allowed in which state? | state diagram, or a table | who does it |

The third column is where to be careful. If something isn't in a picture, that may be because it doesn't exist, or because this kind of picture can't show it.

```predict
question: Two people press "close" on the same issue at the same moment. Which picture would you draw to find out what happens?
choice: Class diagram
choice: Sequence diagram
choice: Component diagram
answer: Sequence diagram
explain: The question is about order. Draw both browsers, and let their messages alternate: both read the issues, both see issue 3 open, both save. The second save wins, and the first person's closing time is gone. A state diagram says that a closed issue can't be closed again, and in this order both looked before either had closed it.
```

## Your turn: closing an issue, on paper {#closing-an-issue-on-paper}

One day Board will have web pages. When somebody presses "close" for issue 3, the browser will send `POST /issues/3/close`, and a handler, `ClosePage`, will turn that into `Close(3)`. There's no such class, and you won't write it today. Decide how it behaves, while changing your mind costs nothing.

Create `docs/close-issue.mmd` in Board, with this beginning:

```text
sequenceDiagram
    participant B as Browser
    participant P as ClosePage
    participant T as Tracker
    participant I as IIssues
    alt the issue is open
        B->>P: POST /issues/3/close
        P->>T: Close(3)
        T->>I: All()
        I-->>T: every issue
        T->>I: Save(issue 3, closed)
        T-->>P: the closed issue
        P-->>B: 303, look at /issues
    end
```

Add three more branches, each beginning with `else` and a few words, and complete from the browser's request to its answer:

- There's no issue 3. The browser gets a 404.
- Issue 3 is closed already. The browser gets a 409, which means "that doesn't fit the way things are now".
- The address was `/issues/abc/close`. The browser gets a 400, "I can't make sense of that".

Show an exception as in `T--xP: ArgumentException`. For each branch decide how far the request gets, by reading `Tracker.cs`. And `Tracker` is part of a domain that knows nothing of the web, so think about whose job it is to choose the number. Commit both of Board's diagrams.

```hints
nudge: Follow Close in Tracker.cs with your finger, once for each branch. Where does it stop?
concept: In every failing branch, Save is never reached. Tracker doesn't know what a 404 is. It throws, and ClosePage translates. "abc" isn't a number, so there's nothing to call Close with.
shape: No such issue: request, Close(3), All(), the answer, T--xP: ArgumentException, P-->>B: 404. Closed already: the same with InvalidOperationException and 409. Not a number: the request, and at once P-->>B: 400.
answer: The three branches, before the last end:
~~~
    else there is no issue 3
        B->>P: POST /issues/3/close
        P->>T: Close(3)
        T->>I: All()
        I-->>T: every issue
        T--xP: ArgumentException
        P-->>B: 404, there is no issue 3
    else issue 3 is closed already
        B->>P: POST /issues/3/close
        P->>T: Close(3)
        T->>I: All()
        I-->>T: every issue
        T--xP: InvalidOperationException
        P-->>B: 409, issue 3 is already closed
    else the address has no number in it
        B->>P: POST /issues/abc/close
        P-->>B: 400, abc isn't a number
~~~
Then git add docs and git commit -m "Draw what an issue goes through, and how the web will close one". The slip to look for is T-->>P: 404. Then the rules of Board would depend on the web, and a command line that closes issues would have to deal in web numbers.
```

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, re; t = pathlib.Path('../board/docs/close-issue.mmd').read_text(encoding='utf-8'); parts = re.split(r'(?m)^ *(?:alt|else|end)(?![a-z]).*$', t); b = lambda s: next((x for x in parts if re.search('P-->>B: *' + s, x)), ''); no = lambda x: x != '' and 'Save(' not in x; print('Save(' in b('303') and 'Close(' in b('303'), no(b('400')) and 'P->>T' not in b('400'), no(b('404')) and 'All()' in b('404') and 'T--xP: ArgumentException' in b('404'), no(b('409')) and 'All()' in b('409') and 'T--xP: InvalidOperationException' in b('409'), not re.search('(?m)^ *T-.*(303|400|404|409)', t))\"" stdout="True True True True True" -- One branch each for 303, 400, 404 and 409. Only the first may save, 400 doesn't reach Tracker, 404 and 409 begin with Tracker's exceptions, and Tracker never names a status.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../board'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('docs/issue.mmd', 'docs/close-issue.mmd')), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit both diagrams in Board, with nothing left over.
```

**What these checks establish, and what they don't.** They read your diagram as text, and look for the decisions: how far each case gets, and who chooses the number. They can't tell whether `ClosePage` will do the same when it's written. When it is, each branch becomes a test, with the names already chosen.

The host now survives a visitor who leaves. A visitor who stays and never finishes is a different matter: `Receive` waits for ever, and everybody waits along. The question "or take for ever?" is still open at that arrow, and it stays open until stage 7, where several requests are served at once.

```predict
question: In your diagram, let Save fail: the disk is full. ClosePage doesn't catch that, so CatchErrors answers with a 500. The person presses "close" again. What would you ask about that second time?
explain: Ask what the first time has left behind. If nothing was saved, the second try works, or fails in the same way. If the issue was saved and something failed after that, the second try gets a 409, "already closed", and the person thinks they've done something wrong although all is well. So ask for each step whether it can safely be done twice. The arrows after Save are the ones to look at. It's a question that will come back whenever a network is involved, because "no answer" never says whether the work was done.
```

## What you can do now

- **Each kind of diagram answers one question** and leaves the rest out. Choose the question first.
- **At every arrow of a sequence diagram, ask: what if this doesn't come back?** Who notices, and who else suffers?
- **A loop that serves many must outlive a failure that concerns one.** Put the `try` around that one thing, inside the loop.
- **Catch what the contract announces, and let the rest be loud.** A caught mistake is a hidden one.
- **Ask about every state with every event.** "Refused" is a decision, and "nobody has said" is a gap.
- **Draw by hand what you plan, and let a program draw what you have.**

**Next:** 03-06-01 gives the page of rules teeth: a program that reads who may know whom, and fails the build when the code disagrees.
