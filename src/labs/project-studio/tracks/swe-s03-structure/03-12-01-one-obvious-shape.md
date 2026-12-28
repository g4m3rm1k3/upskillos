---
title: "One Obvious Shape"
runtime: dotnet
---

Two people write a new tool for Kit, on the same afternoon. Both tools work, and both have tests. But one stops with `fail(...)` when a file is missing, and the other with `sys.exit(...)`. One gives back a list, and the other prints from the middle of a loop. One test file is called `test_links.py`, and the other `links_test.py`.

Nobody made a mistake. Still, everybody who reads both from now on has to ask, at each difference: is that on purpose?

An agent makes this worse, since it can write ten tools in an afternoon, and each time it copies whatever it happened to read last. So a project needs **one obvious shape** for each kind of thing that's made more than once, and the shape has to be easier to use than to avoid.

**By the end you can:**

- Make a template for something that's made again and again (A).
- Fill it with a program, without surprises (A).
- Begin new code so that it can't look finished (A).
- Give a task with limits, a counter-example and an end (A).

**You need:** 03-11-02 (`AGENTS.md`), 03-04-01 and 03-04-02 (middleware). You'll work in `kit` and in `framework`.

## Is that on purpose? {#is-that-on-purpose}

Kit has this trouble already. In `kit`, look at how `hexdump.py` tells you that you did something wrong:

```
git grep -n -e "fail(" -e "sys.exit(" -- hexdump.py
```

```
hexdump.py:117:            sys.exit("unknown format " + fmt + "; use one of: " + " ".join(FORMATS))
hexdump.py:125:        fail(name + ": " + error.strerror)
```

Two ways, eight lines apart.

```predict
question: Why does the one use sys.exit, and the other fail?
choice: A wrong format is worse than a missing file
choice: There's no reason. fail came later, and one line was forgotten
answer: There's no reason. fail came later, and one line was forgotten
explain: You wrote the first line before kitargs had fail. You know that, or can find it with git log. But somebody new sees only two ways, and looks for a rule. If they find none, they copy one of them, by chance. That way every small difference costs time again and again, although it means nothing.
```

If things that are the same also look the same, a difference says something. That's the whole value of one shape. It isn't that this one is the most beautiful.

## Copy an old one? {#copy-an-old-one}

The usual way to begin is to copy the last file and change it. Try it, in `kit`:

```
cp uniq.py later.py
.venv/Scripts/python later.py --help
```

```
usage: later.py FILE [--count] [--fold]
```

**Break it.** Now you'd have to take out everything that belongs to `uniq`: two options, a first line that says something else, the import of `csvtool`, and a comment about Windows. What do you forget?

```predict
question: Which kind of leftover is the most dangerous one?
choice: One that stops the program with an error
choice: One that works, but isn't right here, such as an option that does nothing sensible
answer: One that works, but isn't right here, such as an option that does nothing sensible
explain: You notice an error at once. An option that's left over, a comment on another program, or a catch around the wrong thing stay for years. Later, somebody thinks that they're there for a reason, and copies them again.
```

Delete `later.py`. A copy brings along two things, the shape and what's special about it. A **template** is an example where the special parts have been cut out. It has holes, and each hole has a name.

Create the folder `templates` in `kit`, and in it:

```text file=kit/templates/tool.txt
Now, in this order:
1. In tests/test_{{name}}.py, write down what it should find. See the test fail.
2. Write found in {{name}}.py, until the tests pass.
3. Add ("{{name}}.py", 1) to TOOLS in tests/test_usage.py.
4. Commit: git add . and git commit -m "Add {{name}}"

=== {{name}}.py
"""{{what}} python {{name}}.py FILE"""

import pathlib
import sys

from kitargs import expect


# What there is to say about a text, one line for each thing found.
def found(text):
    raise NotImplementedError("{{name}} can't do anything yet")


def main():
    path = pathlib.Path(expect(sys.argv[1:], 1, "FILE")[0])
    lines = found(path.read_text(encoding="utf-8"))
    print("\n".join(lines) or "nothing found")
    sys.exit(1 if lines else 0)


if __name__ == "__main__":
    main()

=== tests/test_{{name}}.py
from {{name}} import found


def test_it_finds_what_its_for():
    assert found("a text with one in it") == ["what {{name}} should say"]


def test_it_leaves_the_rest_alone():
    assert found("a text with nothing in it\n") == []
```

It's a `.txt`, so that neither Ruff nor pytest takes it for a program. A line with `===` says where the next file begins. What's above the first one is for the person. It's the list of what's still to be done.

```check
missing kit/later.py -- Delete the copy, later.py.
contains kit/templates/tool.txt "=== tests/test_{{name}}.py" -- Create templates/tool.txt in kit.
contains kit/templates/tool.txt "raise NotImplementedError" -- What's new should say that it can't do anything yet.
```

## A small program that makes the files {#makes-the-files}

Filling holes by hand is what we wanted to get away from. Create `new.py` in `kit`:

```python file=kit/new.py
"""Make the files for something new from a template. python new.py FOLDER KIND NAME WHAT"""

import pathlib
import re
import sys

from kitargs import expect, fail


# The text with every hole, such as {{name}}, filled with its value.
def fill(text, values):
    return text


# What a template says to the person, and its files. A line "=== path" begins a file.
def pieces(text):
    note, *rest = re.split(r"^=== (.+)\n", text, flags=re.MULTILINE)
    return note.strip(), {path: body.strip() + "\n" for path, body in zip(rest[::2], rest[1::2], strict=True)}


def main():
    where, kind, name, what = expect(sys.argv[1:], 4, "FOLDER KIND NAME WHAT")
    folder = pathlib.Path(where)
    template = folder / "templates" / f"{kind}.txt"
    if not template.exists():
        fail(f"there's no {template.as_posix()}")
    note, files = pieces(fill(template.read_text(encoding="utf-8"), {"name": name, "what": what}))
    there = [path for path in files if (folder / path).exists()]
    if there:
        fail(f"{there[0]} is there already")
    for path, body in files.items():
        (folder / path).write_text(body, encoding="utf-8")
        print("made", path)
    print(note)


if __name__ == "__main__":
    main()
```

Read `main` from the top. It asks for four things, fills the holes, takes the text apart, and looks **first** whether one of the files is there already. Only then does it write.

```predict
question: Why doesn't it look at each file just before it writes that one?
choice: It would be slower
choice: If the second one is there already, the first one would have been written, and you'd have half a tool
answer: If the second one is there already, the first one would have been written, and you'd have half a tool
explain: All of it or nothing, as in 03-04-04. It also never overwrites anything. A program that makes files and overwrites yours when you make a mistake in the name is used exactly once.
```

`fill` does nothing yet. So the holes stay holes, even in the names of the files. Better not to start it now. You'd get a file called `{{name}}.py`.

```check
contains kit/new.py "def fill(text, values):" -- Create new.py in kit.
```

## Your turn: fill the holes {#fill-the-holes}

`fill(text, values)` gives the text back with a value in every hole. First by hand. The values are `name` = `later` and `what` = `Is {{name}} a word?`:

| Text | Result |
|---|---|
| `from {{name}} import found` | `from later import found` |
| `{{name}}, {{name}}` | `later, later` |
| `print(f"{name}")` | the same. One brace isn't a hole, that's an f-string |
| `{{nmae}}.py` | an error, a `KeyError`. Nobody has a value for `nmae` |
| `{{name}}: {{what}}` | think about it, and then step through this: |

```trace python One hole after the other
values = {"what": "Is {{name}} a word?", "name": "later"}
text = "{{name}}: {{what}}"

for word, value in values.items():
    text = text.replace("{{" + word + "}}", value)
    print(text)
> Somebody typed {{name}} as a part of their sentence. What happened to it? Would it be the same if name came first in values?
```

That's wrong, and it's a kind of fault with a long history: something that was **given** is suddenly treated as if it belonged to the **template**. With web pages and databases, attackers come in that way. You'll meet it again there. The right result is `later: Is {{name}} a word?`.

So the text may be walked through only once. `re.sub` does that. Instead of a fixed text it also takes a function. That gets each place that was found, and returns what belongs there:

```trace python A function that says what belongs there
import re

def double(found):
    return str(int(found[0]) * 2)

print(re.sub(r"\d+", double, "3 books, 14 days"))
> How often is double called? Is the 6 that it gives back looked at again?
```

`found[0]` is everything that was found, `found[1]` only the part in the first round brackets of the pattern.

```hints
nudge: Say in one sentence what a hole looks like. Which part of it do you need, to look up the value?
concept: Two opening braces, a word, two closing ones. In a pattern, braces have a meaning of their own, so they need a backslash. The word goes into round brackets, so that you can ask for it alone.
shape: return re.sub(r"\{\{(\w+)\}\}", a function, text). The function gets the place, and returns values[...] for the word in it. If the word isn't in values, Python raises the KeyError by itself, so don't use .get.
answer: In new.py:
~~~python
def fill(text, values):
    return re.sub(r"\{\{(\w+)\}\}", lambda hole: values[hole[1]], text)
~~~
With values.get(hole[1], "") a typing mistake in a template would give a file with a gap in it, and nobody would notice. This way it stops, before anything is written.
```

Add `("new.py", 4)` to `TOOLS` in `tests/test_usage.py`. Then `git add .`, and `git commit -m "Make new things from a template"`.

```check
run "cd kit; .venv/Scripts/python -c \"from new import fill; print(fill('from {{name}} import found, {{name}} {name} {{ x }}', {'name': 'later', 'what': 'x'}))\"" stdout="from later import found, later {name} {{ x }}" -- Every hole should be filled, and what isn't a hole should stay.
run "cd kit; .venv/Scripts/python -c \"from new import fill; a, b = 'Is {{name}} a word?', 'later'; print(fill('{{name}}: {{what}}', {'name': b, 'what': a}), '|', fill('{{name}}: {{what}}', {'what': a, 'name': b}))\"" stdout="later: Is {{name}} a word? | later: Is {{name}} a word?" -- What somebody gives as a value isn't a template, in whichever order the values come.
run "cd kit; .venv/Scripts/python -c \"from new import fill; print(repr(fill('{{what}}', {'what': 'a\\\\1b'})))\"" stdout="'a\\\\1b'" -- A backslash in a value should stay as it is.
run "cd kit; .venv/Scripts/python -c \"from new import fill\ntry: print(repr(fill('{{nmae}}', {'name': 'later'})))\nexcept KeyError as hole: print('nobody has', hole)\"" stdout="nobody has 'nmae'" -- A hole that nobody has a value for should stop the program with a KeyError.
contains kit/tests/test_usage.py "(\"new.py\", 4)" -- Add new.py to TOOLS.
run "cd kit; git status --porcelain -- new.py templates tests; git log --format=%s -3 -- new.py" stdout="Make new things from a template" without=".py" -- Commit it.
```

## A tool, from the first line to the commit {#a-tool}

Now make one:

```
.venv/Scripts/python new.py . tool later "Which lines did we leave for later?"
```

```
made later.py
made tests/test_later.py
Now, in this order:
1. In tests/test_later.py, write down what it should find. See the test fail.
```

(And three more.) `later` is to find the lines in which somebody wrote `TODO` or `FIXME`. Before you change anything, run `.venv/Scripts/python -m pytest -q tests/test_later.py`.

```predict
question: Both tests fail with "later can't do anything yet". Is that a fault of the template?
choice: Yes, what a template makes should pass its tests
choice: No, it's what it's for
answer: No, it's what it's for
explain: Nothing is done yet, so nothing may say "done". If the new function returned [] and the tests asked for nothing, everything would be green from the first second. Then you, or an agent, could stop at any time, and the checks would say yes. A stub that fails loudly can't be forgotten.
```

Do what the list says. The tests first:

```python
from later import found


def test_it_finds_what_its_for():
    assert found("a = 1\n    b = 2  # TODO: ask Sam\n") == ["2: b = 2  # TODO: ask Sam"]


def test_it_leaves_the_rest_alone():
    assert found("TODOS = []\nmastodon\n") == []
```

Then the function, with `import re` at the top of `later.py`:

```python
def found(text):
    lines = enumerate(text.splitlines(), 1)
    return [f"{number}: {line.strip()}" for number, line in lines if re.search(r"\b(TODO|FIXME)\b", line)]
```

Then 3 and 4. See how little there was to decide: only what the tool is to find, and nothing else.

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_later.py" stdout="2 passed" -- Follow the list: write the tests, then found, until both pass.
run "cd kit; .venv/Scripts/python -c \"from later import found; print(found('# FIXME\\nx = 1\\n  TODO, ask  \\nTODOS'))\"" stdout="['1: # FIXME', '3: TODO, ask']" -- It should find both words, only as whole words, with the number of the line.
run "cd kit; .venv/Scripts/python later.py --help" stdout="usage: later.py FILE" -- The rest comes from the template.
run "cd kit; git status --porcelain -- later.py tests; git log --format=%s -3 -- later.py" stdout="Add later" without=".py" -- Add it to TOOLS, and commit it.
```

## What isn't in the template {#what-isnt-in-the-template}

Tell those who come after you. In Kit's `AGENTS.md`, under "Habits", replace the first two lines by these:

```markdown
- `python new.py . tool NAME WHAT` begins a new tool, and says what's left to do. A finished one: `later.py`.
```

A sentence went away, and a command took its place. That's what you want.

```predict
question: The template has no option such as --json, although some tools have one. Should you add it, so that people don't have to look it up?
choice: Yes, deleting is easier than writing
choice: No, only what every new one needs
answer: No, only what every new one needs
explain: What isn't needed, people leave in, as with the copy of uniq.py. A template with three unused options makes ten tools with three unused options each. Something goes into the template only when you've added it by hand to the last three tools.
```

The template is an example, so it's copied with its faults, too. If you change it, only the new tools get better. The old ones stay as they are. So keep in the template only what's really about shape, and put what they share into `kitargs.py`. There, one change reaches all of them.

Commit: `git commit -am "Say how a new tool begins"`.

```check
contains kit/AGENTS.md "`python new.py . tool NAME WHAT`" -- The guide should say how to begin a new tool.
lacks kit/AGENTS.md "Add it to `TOOLS`" -- Take out the line about TOOLS. The template's list says it now.
run "cd kit; .venv/Scripts/python doccheck.py AGENTS.md; git log --format=%s -3 -- AGENTS.md" stdout="Say how a new tool begins" without="isn't there" -- Commit it.
```

## A task with an end {#a-task-with-an-end}

A template says what a thing looks like. It can't say what you want this time. Suppose that people type `/catalogue/` instead of `/catalogue` in Framework's demo, and get a 404. You could ask:

> Please fix the problem with slashes at the end.

Or like this:

~~~
Add the middleware WithoutLastSlash to Framework.

Goal:       /catalogue/ gives the same answer as /catalogue.
Begin with: new.py in Kit, with framework's template "middleware".
Only touch: the two new files, and Program.cs.
Not:        a change in Router, or a redirect to the other address.
Watch out:  the page / has to stay /.
Done when:  dotnet test passes, the demo answers GET /catalogue/,
            and it's one commit.
~~~

| Part | Without it |
|---|---|
| **Only touch** (a limit) | The change lands in seven files, all of them "while I was at it" |
| **Not** (a counter-example) | You get the solution that's obvious, and that you had already rejected |
| **Done when** (an end) | "Done" means that somebody believes so |

```predict
question: "Not: a change in Router." Why is it worth writing that down, if a good programmer would see it anyway?
choice: To show who's in charge
choice: It is the first idea of nearly everybody, and it works. That it's in the wrong place shows only later
answer: It is the first idea of nearly everybody, and it works. That it's in the wrong place shows only later
explain: Router compares paths, so that seems to be the place. Then the rule applies to every router, also to those that somebody wants to be exact, and no test fails. You know that now because you've thought about it. The other one hasn't, so give them your thought and not only your wish. Two or three of these are enough. Forbid only what's really likely.
```

You'll do this task yourself in the next step.

## Your turn: a shape for middleware {#a-shape-for-middleware}

Framework has six wrappers, and each begins in the same way. Look at `HeadAsGet.cs` and its tests. Then:

1. Write `framework/templates/middleware.txt` with the same holes, `{{name}}` and `{{what}}`. It makes `src/Framework.Middleware/{{name}}.cs` and `tests/Framework.Middleware.Tests/{{name}}Tests.cs`.
2. The new class takes `IHandler inner`, and `Handle` **fails loudly** as long as nobody has written it. One test fails until somebody writes down what it should do.
3. There's a second test that every wrapper needs, and that people forget: a request that isn't meant arrives unchanged. Put it into the template. `Echo` is in `StandIns.cs`.
4. Commit it: "Give middleware a shape".
5. Now do the task from the last step with it, as it's written there. In `kit`: `.venv/Scripts/python new.py ../framework middleware WithoutLastSlash "What it does, in a sentence."` Commit it: "Add WithoutLastSlash".

```hints
nudge: Take HeadAsGet.cs, and cross out everything that has to do with HEAD. What's left is the template. Do the same with its tests.
concept: The list on top, then two parts with === and the path. In C#, throw new NotImplementedException(...) does what raise NotImplementedError does in Python, and Assert.Fail("...") makes a test fail. For the task: a Request can't be changed, so make a new one with the shorter path, as HeadAsGet does, with the same headers and body.
shape: In Handle: if the path is "/" or doesn't end in '/', return inner.Handle(request). Otherwise return inner.Handle(new Request(request.Method, request.Path[..^1], request.Headers, request.Body)). [..^1] is everything but the last character. In Program.cs: .Use(next => new WithoutLastSlash(next)), before EndWith.
answer: framework/templates/middleware.txt:
~~~
Now, in this order:
1. In tests/Framework.Middleware.Tests/{{name}}Tests.cs, write down what it should do. See it fail.
2. Write Handle in src/Framework.Middleware/{{name}}.cs, until the tests pass.
3. Put it into the pipeline in samples/Framework.Demo/Program.cs. The order matters.
4. Run dotnet test, and commit: git add . and git commit -m "Add {{name}}"

=== src/Framework.Middleware/{{name}}.cs
using Framework.Core;

namespace Framework.Middleware;

/// <summary>
/// {{what}}
/// </summary>
public sealed class {{name}}(IHandler inner) : IHandler
{
    public Response Handle(Request request)
    {
        // Ask with: inner.Handle(request)
        throw new NotImplementedException("{{name}} can't do anything yet");
    }
}

=== tests/Framework.Middleware.Tests/{{name}}Tests.cs
using Framework.Core;

namespace Framework.Middleware.Tests;

public class {{name}}Tests
{
    [Fact]
    public void It_does_what_its_for()
    {
        Assert.Fail("write down here what {{name}} should do");
    }

    [Fact]
    public void Any_other_request_arrives_as_it_was()
    {
        var answer = new {{name}}(new Echo()).Handle(new Request("POST", "/notes"));
        Assert.Equal(Response.Text("POST /notes"), answer);
    }
}
~~~
src/Framework.Middleware/WithoutLastSlash.cs:
~~~csharp
using Framework.Core;

namespace Framework.Middleware;

/// <summary>
/// Answers /shelf/ as /shelf, because people type both. The page / stays as it is.
/// </summary>
public sealed class WithoutLastSlash(IHandler inner) : IHandler
{
    public Response Handle(Request request)
    {
        if (request.Path == "/" || !request.Path.EndsWith('/'))
            return inner.Handle(request);
        return inner.Handle(new Request(request.Method, request.Path[..^1], request.Headers, request.Body));
    }
}
~~~
tests/Framework.Middleware.Tests/WithoutLastSlashTests.cs:
~~~csharp
using Framework.Core;

namespace Framework.Middleware.Tests;

public class WithoutLastSlashTests
{
    [Fact]
    public void A_slash_at_the_end_makes_no_difference()
    {
        var answer = new WithoutLastSlash(new Echo()).Handle(new Request("GET", "/shelf/"));
        Assert.Equal(Response.Text("GET /shelf"), answer);
    }

    [Fact]
    public void The_first_page_keeps_its_slash()
    {
        var answer = new WithoutLastSlash(new Echo()).Handle(new Request("GET", "/"));
        Assert.Equal(Response.Text("GET /"), answer);
    }

    [Fact]
    public void Any_other_request_arrives_as_it_was()
    {
        var answer = new WithoutLastSlash(new Echo()).Handle(new Request("POST", "/notes"));
        Assert.Equal(Response.Text("POST /notes"), answer);
    }
}
~~~
In samples/Framework.Demo/Program.cs, after RefuseWhen:
~~~csharp
    .Use(next => new WithoutLastSlash(next))
~~~
After RefuseWhen, because that one looks at paths which begin with /staff/. If the slash were gone already, /staff/ would become /staff, and the rule wouldn't see it any more.
```

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, new; note, files = new.pieces(new.fill(pathlib.Path('../framework/templates/middleware.txt').read_text(encoding='utf-8'), {'name': 'Probe', 'what': 'Something new.'})); text = ' '.join(' '.join(files.values()).split()); print(' '.join(sorted(files)), '|', 'class Probe(IHandler inner) : IHandler' in text, 'Something new.' in text, 'NotImplementedException' in text, 'Assert.Fail(' in text, 'new Probe(new Echo())' in text, 'dotnet test' in note)\"" stdout="src/Framework.Middleware/Probe.cs tests/Framework.Middleware.Tests/ProbeTests.cs | True True True True True True" -- The template should make two files, with a Handle that fails loudly, one test that fails, one with Echo, and a list on top that ends with dotnet test.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../framework/src/Framework.Middleware/Framework.Middleware.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Framework.Core; using Framework.Middleware; var app = new WithoutLastSlash(new Show()); foreach (var path in new[] { ~/~, ~/shelf~, ~/shelf/~, ~/a/b/~ }) Console.Write(app.Handle(new Request(~POST~, path, new Dictionary<string, string> { [~A~] = ~1~ }, ~text~)).Body + ~ ~); class Show : IHandler { public Response Handle(Request r) => Response.Text(r.Method + r.Path + r.Headers.Count + r.Body); }'; f.write_text('#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip()[-400:])\"" stdout="POST/1text POST/shelf1text POST/shelf1text POST/a/b1text" timeout=120 -- Only the last slash should be gone, never the one of the first page, and the method, headers and body should be the same.
run "cd kit; .venv/Scripts/python -c \"import subprocess; r = subprocess.run(['dotnet', 'run', '--project', '../framework/samples/Framework.Demo'], input='GET /catalogue/\\nGET /staff/\\nGET /\\n', capture_output=True, text=True, encoding='utf-8'); print([line for line in r.stdout.splitlines() if line[:3].isdigit()])\"" stdout="['200 three books', '403 staff only', '200 hello']" timeout=120 -- In the demo, /catalogue/ should be found, and /staff/ should still be refused.
run "cd framework; dotnet test" timeout=300 -- All tests should pass, the new ones too.
run "cd kit; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', '-C', '../framework', *a], capture_output=True, text=True).stdout; print(repr(git('status', '--porcelain')), 'WithoutLastSlash' in git('show', '--format=', '--name-only', ':/Add WithoutLastSlash'), 'Router' in git('show', '--format=', '--name-only', ':/Add WithoutLastSlash'), 'Give middleware a shape' in git('log', '--format=%s'))\"" stdout="'' True False True" -- Two commits, "Give middleware a shape" and "Add WithoutLastSlash", and no change in the router.
```

**What these checks establish, and what they don't.** They make a middleware called `Probe` from your template and look at it, and they send requests through your wrapper that you didn't think of. They don't say if your template is a good one. You'll see that when the third or fourth wrapper is made with it. Look at what people delete or add every time. That's what's wrong in the template.

```predict
question: You give an agent the task from the step before, and it does everything right. In addition it corrects a typing mistake in Router.cs. Do you accept that?
explain: No, although the correction is right. You said "only touch", and it's outside. If you let it go because it's small, you have to look for such things in every change from now on, and your limit no longer means anything. The better way: the agent tells you about it ("I saw a typing mistake in Router.cs, and left it"), and it gets a commit of its own. So put this sentence into your guide: "If you see something else, say so, and don't do it." A limit that a program checks is even better, as in done.py.
```

## What you can do now

- **What's the same looks the same.** Then a difference means something.
- **A template is an example with holes,** and a program fills them, in one pass.
- **What's new fails loudly** until somebody has done the work.
- **Only what everyone needs goes into it.** What they share goes into a common module.
- **A task needs limits, a "not" and an end.** Give away your thought, and not only your wish.

**Next:** 03-12-02. If the shape is clear and the task has limits, two people can work at the same time. How do they not step on each other's toes, and who reads what they made?
