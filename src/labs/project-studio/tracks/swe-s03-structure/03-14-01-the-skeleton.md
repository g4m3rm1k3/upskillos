---
title: "The Skeleton"
runtime: dotnet
---

"Write me a template engine." In ten minutes, an agent gives you 600 lines, and they work. But what do they do with a value that's missing? With a `<` in a title? Who reads the files? All that has been decided now, only not by you.

There's an order in which this can't happen. First the **skeleton**: where the thing ends, what goes in and comes out, which types there are, and tests that all fail. Only then the inside. Whoever fills it in, you or somebody else, can no longer build the wrong thing without a test saying so.

In this lesson you build the skeleton of Framework's template engine, and nothing of the engine. That comes in 6.5.

**By the end you can:**

- Fix the border and the types of a part before it exists (A).
- Choose types that can't hold nonsense (B).
- Write stubs that nobody can mistake for finished work (A).
- Write examples that say when it's done, and test the examples (A).

**You need:** 03-02-03 (projects and references), 03-10-02 (decisions), 03-01-02 (contracts). You'll work in `framework`.

## Where does it end? {#where-does-it-end}

A template is a page with places in it:

```
<h1>{{ title }}</h1>
```

With the value `Dune` for `title`, it becomes `<h1>Dune</h1>`. That's the whole thing. What's next to it is more interesting:

```predict
question: The pages will be in files. Should the template engine read them?
choice: Yes, then you only have to give it a file name
choice: No, it should get the text
answer: No, it should get the text
explain: With a file name, each test needs a file, and the engine has to know what happens if there isn't one, or if it changes while the program runs. All that has nothing to do with places and values. With the text, a test is one line. Whoever has files can read them and pass the text on. It doesn't work so easily the other way round.
```

The most important sentences about a border begin with "it doesn't". Write them down as a decision, before anybody asks:

```markdown file=framework/docs/decisions/0002-templates.md
# 2. A small template engine, with a narrow border

Decided 2026-12-28.

### Context

Pages are strings in C# code. Soon they'll have titles in them that visitors have typed. If somebody forgets once to escape a title, it's read as HTML.

### Options considered

- A finished engine, such as Razor: good, and ready today. But we build Framework to learn how such things work.
- Strings, with a helper for escaping: enough for three pages. Everybody has to remember it every time.
- A small engine of our own: it escapes always. We have to say exactly what it does.

### Decision

`Framework.Templates` makes a page out of a text with places and the values for them. It escapes every value. It doesn't read files, it knows no requests, and it can't calculate.

### Consequences

- It's a project before it has two users, against our own rule. Only then can the build refuse a reference from it to Core.

### Revisit when

- A page needs more than places and rows.
```

```check
contains framework/docs/decisions/0002-templates.md "It doesn't read files" -- Write the decision, with what the engine doesn't do.
```

## A project of its own {#a-project-of-its-own}

In 03-09-01 you wrote a rule: a new project needs two users that exist today. This one has none. That's why the reason is in the decision. A rule may be broken if you know what it's for, and say it aloud.

In `framework`:

```
dotnet new classlib -n Framework.Templates -o src/Framework.Templates
dotnet new xunit -n Framework.Templates.Tests -o tests/Framework.Templates.Tests
dotnet sln add src/Framework.Templates tests/Framework.Templates.Tests
dotnet add tests/Framework.Templates.Tests reference src/Framework.Templates
```

Delete `Class1.cs` and `UnitTest1.cs`. Then run `dotnet test`. The architecture test is red. It has noticed a project that nobody has decided about. In `ReferenceTests.cs`, decide:

```csharp
        ["Framework.Templates"] = [],
```

```predict
question: An empty list. Why shouldn't it be allowed to know Core, as all the others do?
choice: Because it would be slower
choice: Because then you can use it, test it and change it without thinking of requests
answer: Because then you can use it, test it and change it without thinking of requests
explain: Templates could also make an e-mail, or a file. It doesn't know what the text is for. And if somebody who fills in the engine wants to look at the request after all, the build fails, and you talk about it. That's how a border works that isn't only drawn on paper.
```

```check
run "cd framework; dotnet sln list" stdout="Framework.Templates.Tests.csproj" -- Put both projects into the solution.
missing framework/src/Framework.Templates/Class1.cs -- Delete Class1.cs.
missing framework/tests/Framework.Templates.Tests/UnitTest1.cs -- Delete UnitTest1.cs.
matches framework/tests/Framework.Architecture.Tests/ReferenceTests.cs "Framework.Templates.\\] = \\[\\]" -- In Allowed, Framework.Templates may use nothing.
run "cd framework; dotnet test tests/Framework.Architecture.Tests" timeout=120 -- The architecture test should pass again.
```

## Types that can't hold nonsense {#types-that-cant-hold-nonsense}

Once a template has been read, it's a list of parts. A part is either words or a place. The first idea for a type:

```csharp
record Part(string Kind, string? Text, string? Name);
```

How many kinds of part can that hold, and how many of them make sense?

```trace python What the type allows
for kind in ["words", "place"]:
    for text in ["Hello", None]:
        for name in ["title", None]:
            if kind == "words":
                good = text is not None and name is None
            else:
                good = name is not None and text is None
            print(kind, text, name, "good" if good else "NONSENSE")
> Two of eight are good. What if there were a third kind with a field of its own?
```

Six of eight are nonsense, such as a place without a name. Everybody who gets a `Part` has to ask about them, or hope. Choose a type that **can't** hold them:

```csharp file=framework/src/Framework.Templates/Part.cs
namespace Framework.Templates;

// What a template is made of, once it has been read. There's nothing else.
internal abstract record Part
{
    private Part() { }

    // Words that go into the page just as they are.
    internal sealed record Words(string Text) : Part;

    // A place that a value goes into.
    internal sealed record Place(string Name) : Part;
}
```

- `Words` has no name, so nobody can ask for one.
- `private Part()` closes the family. Only what's inside these braces can be a `Part`.
- `internal`: outside of this project, nobody sees the parts. They can still change without anybody noticing.

This goes by the name **make invalid states impossible**. It works in every language that has types.

```predict
question: What happens to the check "if a place has no name, throw an error"?
choice: It moves into the constructor of Place
choice: It's no longer needed, because the case can't be written down
answer: It's no longer needed, because the case can't be written down
explain: Place needs a string, and with Nullable switched on, the compiler warns about null. An if can be forgotten, and it needs a test. A type can't be forgotten. But it only refuses the wrong shape. A name that's empty or misspelt is still possible, so that has to be handled when the template is read.
```

```check
contains framework/src/Framework.Templates/Part.cs "private Part()" -- Create Part.cs, with the closed family.
run "cd framework; dotnet build src/Framework.Templates" stdout="0 Warning" timeout=120 -- It should build without a warning.
```

## Stubs that shout {#stubs-that-shout}

Now what others see. Two small types, complete right away because there's nothing in them to get wrong. `Values.cs`:

```csharp
namespace Framework.Templates;

// What goes into a template's places: a text for each name.
public sealed class Values
{
    private readonly Dictionary<string, string> texts = [];

    public Values With(string name, string text)
    {
        texts[name] = text;
        return this;
    }

    internal string? Text(string name) => texts.GetValueOrDefault(name);
}
```

`TemplateError.cs`:

```csharp
namespace Framework.Templates;

// Something is wrong with a template, or with what it was given.
// It says in which line of the template, counted from 1.
public sealed class TemplateError(int line, string message) : Exception($"line {line}: {message}")
{
    public int Line { get; } = line;
}
```

And the engine itself, with nothing in it:

```csharp file=framework/src/Framework.Templates/Template.cs
namespace Framework.Templates;

// A page with places in it, such as "Hello {{ name }}!". What it does in
// which case is in examples.txt, next to its tests.
public sealed class Template
{
    private readonly IReadOnlyList<Part> parts;

    private Template(IReadOnlyList<Part> parts) => this.parts = parts;

    // Reads a template. A TemplateError if it can't be read.
    public static Template Parse(string text) =>
        throw new NotImplementedException("Template.Parse isn't built yet");

    // The page. A TemplateError if a value is missing.
    public string Render(Values values) =>
        throw new NotImplementedException("Template.Render isn't built yet");
}
```

The two methods are **stubs**: they have a name, a type and a comment, but no inside. And one more nonsense is impossible here. The constructor is private, so there's no `Template` that hasn't gone through `Parse`.

```predict
question: Instead of throwing, Render could also return "". Then the demo would already run. Is that better?
choice: Yes, nothing breaks
choice: No, an empty page looks like an answer
answer: No, an empty page looks like an answer
explain: A stub that returns something is a lie with a delay. Somebody builds a page on it, sees nothing, and searches in their own code. An exception says where the hole is, by name. In a moment you'll see that even a test can fall for the empty page.
```

Put a line into `README.md`, under "Where things are":

```
- `src/Framework.Templates/`: pages with places in them. So far only a skeleton, no engine.
```

`git add .`, `git commit -m "Say what a template is, before there is an engine"`.

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, tempfile; p = pathlib.Path('../framework/src/Framework.Templates/Framework.Templates.csproj').resolve().as_posix(); f = pathlib.Path(tempfile.mkdtemp()) / 'probe.cs'; code = 'using Framework.Templates; Console.WriteLine(string.Join(~ ~, typeof(Template).Assembly.GetExportedTypes().Select(t => t.Name).Order())); try { Template.Parse(~x~).Render(new Values().With(~a~, ~b~)); } catch (NotImplementedException e) { Console.WriteLine(e.Message); } Console.WriteLine(new TemplateError(3, ~no~).Line);'; f.write_text('#:project ' + p + chr(10) + code.replace('~', chr(34)), encoding='utf-8'); r = subprocess.run(['dotnet', 'run', str(f)], capture_output=True, text=True); print(r.stdout.splitlines() or r.stderr.strip()[-600:])\"" stdout="Template TemplateError Values" timeout=120 -- Outside, exactly three types should be visible.
matches framework/src/Framework.Templates/Template.cs "Parse\\(string text\\) =>\\s+throw new NotImplementedException" -- Parse should throw, and say that it isn't built yet.
contains framework/README.md "src/Framework.Templates/" -- Say in the README where the templates are.
run "cd framework; git log --format=%s -5; git status --porcelain" stdout="Say what a template is, before there is an engine" without=".cs" -- Commit it.
```

## Done means this {#done-means-this}

When is the engine done? "When it works" is no answer. An **acceptance test** says it with an example: this goes in, this comes out. If all examples hold, it's done.

Such examples should also be readable by somebody who doesn't know C#. So put them into a text file, `tests/Framework.Templates.Tests/examples.txt`:

```
# A value goes into its place
template: Hello {{ name }}!
with: name = Ada
page: Hello Ada!

# Text without places stays as it is
template: <h1>Books</h1>
page: <h1>Books</h1>

# An empty template is an empty page
template:
page:
```

A blank line ends an example. The tests read the file:

```csharp file=framework/tests/Framework.Templates.Tests/ExampleTests.cs provided
namespace Framework.Templates.Tests;

public class ExampleTests
{
    private static readonly string[] Examples =
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "examples.txt"))
            .ReplaceLineEndings("\n").Trim().Split("\n\n");

    public static TheoryData<string> Names() => new(Examples.Select(NameOf));

    [Theory]
    [MemberData(nameof(Names))]
    public void Every_example_holds(string name)
    {
        var lines = Examples.Single(example => NameOf(example) == name).Split('\n');
        var values = new Values();
        foreach (var pair in All(lines, "with"))
            values.With(pair.Split(" = ")[0], pair.Split(" = ", 2)[1]);

        var refused = All(lines, "refused");
        var expected = refused.Length > 0 ? $"refused: {refused[0]}" : string.Join("\n", All(lines, "page"));
        Assert.Equal(expected, Answer(string.Join("\n", All(lines, "template")), values));
    }

    private static string Answer(string template, Values values)
    {
        try { return Template.Parse(template).Render(values); }
        catch (TemplateError error) { return $"refused: line {error.Line}"; }
    }

    private static string NameOf(string example) => example.Split('\n')[0].TrimStart('#', ' ');

    // What stands after a word such as "page:", on each line that begins with it.
    private static string[] All(string[] lines, string word) =>
        [.. from line in lines
            where line.StartsWith(word + ":")
            select line[(word.Length + 1)..] is [' ', .. var rest] ? rest : ""];
}
```

`MemberData` makes one test out of each example. So that the file is there when the tests run, put this into `Framework.Templates.Tests.csproj`, before the last line:

```xml
  <ItemGroup>
    <None Update="examples.txt" CopyToOutputDirectory="PreserveNewest" />
  </ItemGroup>
```

Run `dotnet test tests/Framework.Templates.Tests`. Three failures, and each one says the same: `Template.Parse isn't built yet`. That's the right kind of red. They don't fail because of a slip in the tests.

**Break it.** Make the stubs quiet. `Parse` returns `new([])` and `Render` returns `""`. Run the tests again:

```
Failed!  - Failed:     2, Passed:     1, Skipped:     0, Total:     3
```

One is green, although there's no engine! For the example with the empty template, an empty page is right. Whoever sees that thinks a third is done. Make the stubs loud again.

```check
run "cd framework; dotnet test tests/Framework.Templates.Tests" exit=1 stdout="Template.Parse isn't built yet" without="Passed:     1" timeout=120 -- All the examples should fail, and each should say that Parse isn't built yet.
contains framework/tests/Framework.Templates.Tests/examples.txt "# An empty template is an empty page" -- Put the three examples into examples.txt.
```

## Engines in a hurry {#engines-in-a-hurry}

Three examples. Is that enough? Here's an engine that someone has written in a hurry. It passes all three:

```trace python One place after the other
page = "{{ one }} {{ two }}"
values = {"one": "{{ two }}", "two": "secret"}

for name, value in values.items():
    page = page.replace("{{ " + name + " }}", value)
    print(page)
> The value of "one" was typed by a visitor. What did they get to see?
```

A visitor types `{{ two }}` as their name, and the page shows them something that wasn't meant for them.

So the examples have to be tested, too. With what, if there's no engine? With **wrong** ones! `sloppy.py` has twelve of them, each with another flaw. Put it into the folder above, next to `framework`. It's a throwaway tool, and you'll delete it at the end:

```python file=sloppy.py provided
"""Try your examples on engines that were written in a hurry. python sloppy.py EXAMPLES [each]"""

import re
import sys

ESCAPES = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}


class Refused(Exception):
    """The template, or what it was given, is wrong in this line."""


def escape(text, flaw):
    """The text as HTML. Each character once, so that an & isn't changed twice."""
    if flaw == "HTML in a value stays HTML":
        return text
    if flaw == "quotes in a value stay as they are":
        return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    if flaw == "an & is changed twice":
        for character in "<>\"'&":
            text = text.replace(character, ESCAPES[character])
        return text
    return "".join(ESCAPES.get(character, character) for character in text)


def read(template, flaw):
    """The template as a list of (kind, text, line): words, place, each and end."""
    parts, at = [], 0
    while at < len(template):
        begin = template.find("{{", at)
        if begin < 0:
            begin = len(template)
        if begin > at:
            parts.append(("words", template[at:begin], 0))
        if begin == len(template):
            break
        line = 1 if flaw == "it's always line 1" else template.count("\n", 0, begin) + 1
        end = template.find("}}", begin)
        if end < 0:
            if flaw == "a place that isn't closed stays there":
                parts.append(("words", template[begin:], 0))
                break
            raise Refused(line)
        inside, at = template[begin + 2 : end], end + 2
        if flaw == "without spaces it isn't a place" and not inside.startswith(" "):
            parts.append(("words", template[begin:at], 0))
        elif flaw == "only one space is taken away" and inside.startswith("  "):
            raise Refused(line)
        elif inside.split()[:1] == ["each"] and len(inside.split()) == 2:
            parts.append(("each", inside.split()[1], line))
        else:
            parts.append(("end" if inside.strip() == "end" else "place", inside.strip(), line))
    return parts


def closing(parts, begin, flaw):
    """Where the each at this place ends."""
    depth = 0
    for at in range(begin, len(parts)):
        depth += {"each": 1, "end": -1}.get(parts[at][0], 0)
        if depth == 0:
            return at
    if flaw == "an each without an end goes on to the end":
        return len(parts)
    raise Refused(parts[begin][2])


def fill(parts, values, flaw):
    """The page. values has a text or a list of rows for each name."""
    page, at, seen = [], 0, set()
    while at < len(parts):
        kind, text, line = parts[at]
        if kind == "words":
            own = flaw == "the template's own HTML is escaped"
            page.append(escape(text, flaw) if own else text)
        elif kind == "end":
            if flaw != "an end without an each is passed over":
                raise Refused(line)
        elif kind == "each":
            end, rows = closing(parts, at, flaw), values.get(text)
            if not isinstance(rows, list):
                if flaw != "rows that nobody gave are no rows":
                    raise Refused(line)
                rows = []
            if flaw == "without rows, the piece is there once":
                rows = rows or [{"title": ""}]
            for row in rows:
                inner = {
                    "a row sees only its own": row,
                    "what stands around a row comes first": row | values,
                }.get(flaw, values | row)
                page.append(fill(parts[at + 1 : end], inner, flaw))
            at = end
        elif not isinstance(values.get(text), str):
            if flaw != "a missing value is left out":
                raise Refused(line)
        elif flaw == "a name is filled in only once" and text in seen:
            page.append("{{ " + text + " }}")
        else:
            seen.add(text)
            page.append(escape(values[text], flaw))
        at += 1
    return "".join(page)


def engine(template, values, flaw=None):
    """What an engine with this flaw makes of a template. Without a flaw, what's right."""
    try:
        page = fill(read(template, flaw), values, flaw)
        if flaw == "braces in a value are filled in, too" and "{{" in page:
            page = fill(read(page, flaw), values, flaw)
    except Refused as refused:
        return f"refused: line {refused}"
    return page.replace("\n", " ") if flaw == "the lines run together" else page


PLACES = """HTML in a value stays HTML
quotes in a value stay as they are
an & is changed twice
the template's own HTML is escaped
a name is filled in only once
braces in a value are filled in, too
without spaces it isn't a place
only one space is taken away
the lines run together
a missing value is left out
a place that isn't closed stays there
it's always line 1""".splitlines()

EACH = """without rows, the piece is there once
a row sees only its own
what stands around a row comes first
rows that nobody gave are no rows
an each without an end goes on to the end
an end without an each is passed over""".splitlines()


def example(block):
    """One example: its name, the template, the values and what's expected."""
    name, *lines = block.split("\n")
    found = {word: [] for word in ("template", "with", "row", "page", "refused")}
    for line in lines:
        word, colon, rest = line.partition(":")
        if not colon or word not in found:
            sys.exit(f"{name}\n  this line begins with none of {', '.join(found)}: {line}")
        found[word].append(rest.removeprefix(" "))
    if bool(found["page"]) == bool(found["refused"]):
        sys.exit(f"{name}\n  it needs either page: or refused:")
    values = dict(pair.split(" = ", 1) for pair in found["with"])
    for row in found["row"]:
        rows, _, pair = row.partition(" ")
        values.setdefault(rows, []).extend([dict(p.split(" = ", 1) for p in pair.split(" | "))] if pair else [])
    expected = f"refused: {found['refused'][0]}" if found["refused"] else "\n".join(found["page"])
    return name.lstrip("# "), "\n".join(found["template"]), values, expected


def main():
    """Say which examples are wrong, and which sloppy engines pass them all."""
    with open(sys.argv[1], encoding="utf-8-sig") as file:
        examples = [example(block.strip("\n")) for block in re.split(r"\n\n+", file.read().strip())]
    for name, template, values, expected in examples:
        right = engine(template, values)
        if right != expected:
            sys.exit(f"{name}\n  you expect  {expected!r}\n  it should be {right!r}")
    flaws = PLACES + (EACH if "each" in sys.argv[2:] else [])
    through = [f for f in flaws if all(engine(t, v, f) == want for _, t, v, want in examples)]
    print(f"{len(examples)} examples, {len(flaws)} sloppy engines, {len(through)} get through")
    for flaw in through:
        print("  " + flaw)
    sys.exit(1 if through else 0)


if __name__ == "__main__":
    main()
```

```
kit/.venv/Scripts/python sloppy.py framework/tests/Framework.Templates.Tests/examples.txt
```

`3 examples, 12 sloppy engines, 11 get through`. If you gave someone these three examples, you could get any of the eleven back, and all tests would be green.

```check
run "kit/.venv/Scripts/python sloppy.py framework/tests/Framework.Templates.Tests/examples.txt" exit=1 stdout="12 sloppy engines, 11 get through" -- Put sloppy.py next to the projects, and try the three examples.
```

## Your turn: nobody gets through {#nobody-gets-through}

This is what the pages need. Write examples until none of the twelve gets through.

| Rule | By hand |
|---|---|
| A value is text, never HTML | `a < b` becomes `a &lt; b` |
| That goes for five characters | `&amp;` `&lt;` `&gt;` `&quot;` `&#39;` |
| The template's own HTML stays | `<h1>` stays `<h1>` |
| Spaces in the braces don't matter | `{{name}}` is a place, too |
| A name may be there several times | each time it's filled in |
| What comes in as a value isn't read again | `{{ two }}` stays `{{ two }}` |
| Lines stay lines | two `template:`, two `page:` |
| A value is missing, or a place isn't closed | refused, with the line where the place begins |

For a refusal, write `refused: line 2` in place of `page:`.

```hints
nudge: Take the first name that sloppy.py shows you. What would you have to put in so that its page looks different from the right one?
concept: An example catches an engine only if right and wrong come out differently. Without a & in the value, nobody notices that it's changed twice. With an error in line 1, nobody notices that it's always line 1. So choose values that are difficult, not values that are nice.
shape: One example can catch several. A value such as "Tom" & <i>'Jo'</i>, once in an attribute and once in the text, catches the first three and the name that's filled in only once. For the lines you need a template: with two or three lines. For the refusals, put a harmless line before the wrong one.
answer: Add to examples.txt, after a blank line:
~~~
# A value can't bring its own HTML
template: <b title="{{ title }}">{{ title }}</b>
with: title = "Tom" & <i>'Jo'</i>
page: <b title="&quot;Tom&quot; &amp; &lt;i&gt;&#39;Jo&#39;&lt;/i&gt;">&quot;Tom&quot; &amp; &lt;i&gt;&#39;Jo&#39;&lt;/i&gt;</b>

# Spaces in the braces don't matter
template: {{name}} and {{   name   }}
with: name = Ada
page: Ada and Ada

# Braces in a value are only text
template: {{ one }} {{ two }}
with: one = {{ two }}
with: two = 2
page: {{ two }} 2

# A page keeps its lines
template: one
template: {{ two }}
template: three
with: two = 2
page: one
page: 2
page: three

# A missing value is refused, with its line
template: Hello
template: {{ nmae }}!
with: name = Ada
refused: line 2

# A place that isn't closed is refused, with its line
template: Hello
template: {{ name !
with: name = Ada
refused: line 2
~~~
Six more examples, for twelve flaws. Yours may be different ones. What counts is that nobody gets through.
```

```check
run "kit/.venv/Scripts/python sloppy.py framework/tests/Framework.Templates.Tests/examples.txt" stdout="12 sloppy engines, 0 get through" -- No sloppy engine should get through, and each example has to be right.
```

## The example finds a flaw {#the-example-finds-a-flaw}

Look at one of your examples: a value is missing, `refused: line 2`. Go through it with the types. `Parse` reads the text and makes parts out of it. `Render` gets the values, and notices that one is missing. In which line?

```predict
question: What does Render know about the place?
choice: Its name and its line
choice: Only its name
answer: Only its name
explain: Place has only a Name. The line was known while reading, and then it was thrown away. With these types, nobody can build an engine that keeps this example. That's a flaw in the skeleton, and you've found it before there's a line of engine.
```

In `Part.cs`, a place gets its line, too:

```csharp
    // A place that a value goes into, and the line where it stands.
    internal sealed record Place(string Name, int Line) : Part;
```

It cost you one line. If the engine existed, it would be every place that makes or reads a `Place`. That's the use of the order: **what's still empty is cheap to change.**

```check
contains framework/src/Framework.Templates/Part.cs "Place(string Name, int Line)" -- Give Place its line.
```

## Red, but not in the way {#red-but-not-in-the-way}

Nine red tests. If you push them like that, `main` is red until 6.5. After three days, nobody looks any more, and then a real failure goes unnoticed.

So let the tests wait, visibly. In `ExampleTests.cs`:

```csharp
    [Theory(Skip = "The template engine isn't built yet")]
```

`dotnet test` now counts it under `Skipped`, with the reason.

```predict
question: What's the danger of a Skip?
choice: The tests get slower
choice: The engine gets built, and nobody takes the Skip away
answer: The engine gets built, and nobody takes the Skip away
explain: Then all is green, and nothing has been tested. "We'll think of it" is no plan. But you can let the program think of it.
```

A test for the hole, above the `Theory`:

```csharp
    // Once the engine is built, this fails. Then take it out, and the Skip as well.
    [Fact]
    public void The_engine_is_not_built_yet() =>
        Assert.Throws<NotImplementedException>(() => Template.Parse(""));
```

It's green as long as there's nothing there. On the day when somebody builds `Parse`, it turns red, and its comment says what to do. `git add .`, `git commit -m "Say when the template engine is done"`.

```check
run "cd framework; dotnet test tests/Framework.Templates.Tests" stdout="Skipped:     1" timeout=120 -- The examples should be skipped, and the test for the hole should pass.
run "cd kit; .venv/Scripts/python -c \"import pathlib, shutil, subprocess, tempfile; to = pathlib.Path(tempfile.mkdtemp()); q = chr(34); [shutil.copytree(f'../framework/{d}', to / d, ignore=shutil.ignore_patterns('bin', 'obj')) for d in ('src/Framework.Templates', 'tests/Framework.Templates.Tests')]; f = to / 'src/Framework.Templates/Template.cs'; f.write_text('namespace Framework.Templates; public sealed class Template { public static Template Parse(string text) => new(); public string Render(Values values) => ~~; }'.replace('~', q), encoding='utf-8'); r = subprocess.run(['dotnet', 'test', str(to / 'tests/Framework.Templates.Tests')], capture_output=True, text=True, encoding='utf-8', errors='replace'); print('noticed' if 'No exception was thrown' in r.stdout else r.stdout[-600:])\"" stdout="noticed" timeout=120 -- As soon as Parse does something, a test should fail.
run "cd framework; git log --format=%s -5; git status --porcelain" stdout="Say when the template engine is done" without=".cs" -- Commit it.
```

## Your turn: a piece for each row {#a-piece-for-each-row}

Board has to show a list of issues. So a template needs a piece that's there once for each row:

```
{{ each issues }}<li>{{ id }} {{ title }}</li>{{ end }}
```

Write the skeleton for that. **Don't build an engine.**

1. **`Part.cs`:** a third kind, `Each(string Name, int Line, IReadOnlyList<Part> Parts)`. Does `end` need a kind of its own?
2. **`Values.cs`:** a second `With(string name, params Values[] rows)`, and `internal IReadOnlyList<Values>? Rows(string name)`. It gives null if nobody gave rows.
3. **`ExampleTests.cs`** reads rows, too:

| Line in the example | Means |
|---|---|
| `row: books id = 1 \| title = Dune` | one row in `books`, with two values |
| `row: books` | `books` was given, but has no rows |

4. **`examples.txt`:** examples for these rules. With `each` at the end, `sloppy.py` brings six more engines.

| Rule | By hand |
|---|---|
| No rows | the piece isn't there at all |
| Inside, the row's values count, and those around it | the row's own come first |
| Nobody gave rows with this name | refused, with the line of the `each` |
| An `each` without an `end`, or the reverse | refused, with the line where it stands |

Try your examples: take the `Skip` away for a moment. Every test has to say `isn't built yet`, and nothing else. Commit: "Say what repeating means in a template".

```hints
nudge: Begin with the examples, not with the types. If you write three rows by hand, you'll see what Values has to be able to hold.
concept: A row is again a set of values, so it's again a Values. And what stands between each and end is again a list of parts. So end needs no kind of its own. In the finished tree, an end in the wrong place can't be written down at all.
shape: In ExampleTests, take the loop that fills values out into a method Filled(string[] pairs). Then group the lines of All(lines, "row") by their first word, and for each group call values.With(name, rows). A line that's only the name makes no row. For "its own come first" you need one name that's both in the row and outside, with different values.
answer: Part.cs, inside the braces:
~~~csharp
    // A piece that is there once for each row.
    internal sealed record Each(string Name, int Line, IReadOnlyList<Part> Parts) : Part;
~~~
Values.cs:
~~~csharp
namespace Framework.Templates;

// What goes into a template's places: a text or rows for each name.
public sealed class Values
{
    private readonly Dictionary<string, string> texts = [];
    private readonly Dictionary<string, IReadOnlyList<Values>> rows = [];

    public Values With(string name, string text)
    {
        texts[name] = text;
        return this;
    }

    public Values With(string name, params Values[] rows)
    {
        this.rows[name] = rows;
        return this;
    }

    internal string? Text(string name) => texts.GetValueOrDefault(name);

    internal IReadOnlyList<Values>? Rows(string name) => rows.GetValueOrDefault(name);
}
~~~
In ExampleTests.cs, in place of the loop over "with":
~~~csharp
        var values = Filled(All(lines, "with"));
        foreach (var rows in All(lines, "row").GroupBy(row => row.Split(' ')[0]))
            values.With(rows.Key, [.. from row in rows
                                      where row != rows.Key
                                      select Filled(row[(rows.Key.Length + 1)..].Split(" | "))]);
~~~
and a method:
~~~csharp
    private static Values Filled(string[] pairs)
    {
        var values = new Values();
        foreach (var pair in pairs)
            values.With(pair.Split(" = ")[0], pair.Split(" = ", 2)[1]);
        return values;
    }
~~~
Add to examples.txt, after a blank line:
~~~
# A piece is there once for each row
template: <ul>
template: {{ each books }}<li>{{ id }} {{ title }}</li>{{ end }}
template: </ul>
row: books id = 1 | title = Dune
row: books id = 2 | title = Tom & Jo
page: <ul>
page: <li>1 Dune</li><li>2 Tom &amp; Jo</li>
page: </ul>

# Without rows, nothing is there
template: a{{ each books }}<li>{{ title }}</li>{{ end }}b
row: books
page: ab

# A row can use what stands around it, and its own comes first
template: {{ each books }}{{ name }}-{{ shop }} {{ end }}{{ name }}
with: name = out
with: shop = S
row: books name = in
page: in-S out

# Rows that nobody gave are refused
template: one
template: {{ each boks }}x{{ end }}
row: books title = Dune
refused: line 2

# An each without an end is refused, where it begins
template: one
template: {{ each books }}
template: x
row: books title = Dune
refused: line 2

# An end without an each is refused
template: one
template: two {{ end }}
refused: line 2
~~~
```

```check
run "kit/.venv/Scripts/python sloppy.py framework/tests/Framework.Templates.Tests/examples.txt each" stdout="18 sloppy engines, 0 get through" -- None of the eighteen should get through.
contains framework/src/Framework.Templates/Part.cs "record Each(string Name, int Line, IReadOnlyList<Part> Parts) : Part" -- Part needs its third kind, Each.
run "cd kit; .venv/Scripts/python -c \"import pathlib, shutil, subprocess, tempfile; to = pathlib.Path(tempfile.mkdtemp()); q = chr(34); [shutil.copytree(f'../framework/{d}', to / d, ignore=shutil.ignore_patterns('bin', 'obj')) for d in ('src/Framework.Templates', 'tests/Framework.Templates.Tests')]; t = to / 'tests/Framework.Templates.Tests'; (to / 'src/Framework.Templates/Template.cs').write_text('namespace Framework.Templates; public sealed class Template { string text = ~~; public static Template Parse(string text) => new() { text = text }; public string Render(Values v) => text + v.Rows(~b~)!.Count + v.Rows(~b~)![0].Text(~x~) + v.Rows(~b~)![0].Text(~y~) + v.Rows(~b~)![1].Text(~x~) + v.Rows(~c~)!.Count + v.Text(~w~) + (v.Rows(~d~) == null); }'.replace('~', q), encoding='utf-8'); (t / 'examples.txt').write_text(chr(10).join(['# rows', 'template: t', 'with: w = z', 'row: b x = 1 | y = 2', 'row: b x = 3', 'row: c', 'page: t21230zTrue']), encoding='utf-8'); e = t / 'ExampleTests.cs'; s = e.read_text(encoding='utf-8'); a = s.index('Theory(Skip'); e.write_text(s[:a] + 'Theory' + s[s.index(')]', a) + 1:], encoding='utf-8'); r = subprocess.run(['dotnet', 'test', str(t), '--filter', 'Every_example_holds'], capture_output=True, text=True, encoding='utf-8', errors='replace'); print('rows arrive' if r.returncode == 0 else r.stdout[-900:])\"" stdout="rows arrive" timeout=120 -- What stands in a row: line should arrive in Values, and a list that's given without rows should be there and empty.
contains framework/src/Framework.Templates/Template.cs "throw new NotImplementedException(\"Template.Render" -- No engine yet. The stubs stay as they are.
run "cd framework; dotnet test" timeout=300 -- All tests should pass, with the examples skipped.
run "cd framework; git log --format=%s -3; git status --porcelain" stdout="Say what repeating means in a template" without=".cs" -- Commit it.
```

When everything's green, delete `sloppy.py`.

**What these checks establish, and what they don't.** They let eighteen wrong engines loose on your examples, and none gets through. A nineteenth, with a flaw that nobody has thought of, might. They also put a stand-in in place of the engine, to see if your rows arrive. What they can't tell you is whether the rules are the right ones. Is it good that a missing value is refused, instead of leaving a gap? You can only find that out from those who write the pages.

```predict
question: An agent fills in the engine. All examples are green. What do you look at before you take it?
explain: First at what it changed: git diff --stat should show Template.cs, the Skip and the test for the hole, and nothing else. If examples.txt or Part.cs is in there, it has changed the contract and not only fulfilled it. That may be right, but then you have to talk about it. Second, whether it has built the rules or only the examples. An "if" for a value from an example is a bad sign, and new examples with other values show it. Third, what no example names: how long does it take for a big page? You can say the first one in the task already. "You may change Template.cs. If the contract doesn't work out, stop and tell me."
```

## What you can do now

- **Border first:** write down what the part doesn't do.
- **Types that can't hold nonsense** save you the questions, and the tests for them.
- **A stub shouts.** If it returns something, even a test falls for it.
- **Examples say when it's done.** Try them on wrong engines before there's a right one.
- **What's still empty is cheap to change.** If an example can't be kept with the types, the types are wrong.

**Next:** 03-14-02. Someone else fills in a skeleton. Did they keep to the contract, and was the contract right at all?
