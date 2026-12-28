---
title: "Architecture That Fails the Build"
runtime: dotnet
---

`OWNERS.md` says that only `Tracker` is given an `IIssues`. `MODULES.md` says that Ledger's domain uses no files. Both are true today. What happens on the day somebody breaks one of them?

Nothing. The code runs, the tests pass, and the page goes on saying what was once decided. A person in a hurry doesn't read it. An agent may have read it, and does the opposite forty files later.

So in this lesson, decisions become programs. You write a checker that reads a rule and the code, and says no when they disagree. Then you do the same in C#, with nothing but a test.

**By the end you can:**

- Explain why a list of what is allowed finds more than a list of what is forbidden (U).
- Write a checker that reads a project's imports, and fails when one breaks a rule (A).
- Write an architecture test that makes a wrong reference fail the build (A).
- Turn a sentence from a design page into a check, and say what the check can't see (A).

**You need:** 03-02-02 (Ledger's layers and `layers.py`), 03-02-03 (Framework's projects), 03-05-01 (`OWNERS.md`).

## What the checker doesn't see {#what-the-checker-doesnt-see}

Ledger has a checker already. Try it. Break the rule that the domain doesn't touch files: in `ledger/domain/money.py`, add this as the first line, and run the checker in `ledger`:

```python
import os
```

```
.venv/Scripts/python layers.py
```

```predict
question: What does layers.py say about the domain importing os?
choice: domain may not import os
choice: 0 problems
answer: 0 problems
explain: It looks at imports between Ledger's own modules, and for one name besides, tkinter. Nobody thought of os. The rule in our heads was "the domain knows no files", and the rule in the program is "the domain knows no windows".
```

Leave the line there. Your new checker is going to find it.

```check
contains ledger/domain/money.py "import os" -- Put import os into domain/money.py, for now.
run "cd ledger; .venv/Scripts/python layers.py" stdout="0 problems" -- layers.py shouldn't notice it.
```

## Forbidden, or allowed? {#forbidden-or-allowed}

You could add `os` next to `tkinter`. And then `shutil`, `pathlib`, `sqlite3`, and whatever somebody publishes tomorrow. Turn it round, and list what the domain *does* need:

```trace python Two lists, one new import
forbidden = {"tkinter", "os", "sqlite3"}
allowed = {"re", "datetime", "dataclasses"}

for name in ("re", "os", "requests", "enum"):
    by_first = "refused" if name in forbidden else "fine"
    by_second = "fine" if name in allowed else "refused"
    print(f"{name:10} {by_first:10} {by_second}")
> requests sends data over the network. enum is harmless. Which list is wrong about which, and how would you find out?
```

Both lists are incomplete, and each is wrong once. The difference is in what happens next. When the list of forbidden things is wrong, it lets something in and says nothing. When the list of allowed things is wrong, it refuses something harmless, and somebody looks into it within the minute.

**Choose the list whose mistakes are loud.** That's an **allowlist**. The same holds for people with keys, for addresses that a server may call, and for packages in a project.

```predict
question: An allowlist refuses enum, which the domain has a good use for. What does the developer do?
choice: Add enum to the list, in the same commit
choice: Work around it without enum
answer: Add enum to the list, in the same commit
explain: That's a line in a diff, which somebody reads: "the domain now uses enum, fine". Had it been "requests", the same line would have started a conversation. The list doesn't make decisions. It makes sure that there is one.
```

## The rule as data {#the-rule-as-data}

The list belongs to Ledger, since it's a decision about Ledger. The program that checks it belongs to Kit, because any Python project could use it. So they meet in a file. Create `ledger/architecture.toml`:

```toml file=ledger/architecture.toml
# Which part of Ledger may import what. A part may always import itself.
# Checked by Kit: python ../kit/archcheck.py .

# Tools and tests are run by hand, and may use anything.
unchecked = ["*.py", "tests/*.py"]

[parts]
domain = ["calendar", "collections", "dataclasses", "datetime", "enum", "re", "typing"]
storage = [
    "domain",
    "collections", "csv", "dataclasses", "datetime", "filecmp", "glob",
    "os", "re", "shutil", "sys", "tempfile", "time",
]
ui = ["domain", "storage", "re", "sys", "tkinter"]
```

It was made by looking at what the modules import today, and asking of each name: is this what the part is for? `csv` in storage, yes. Had there been a `csv` in the domain, writing it down would have been the wrong answer.

```check
run "cd kit; .venv/Scripts/python -c \"import tomllib; r = tomllib.load(open('../ledger/architecture.toml', 'rb')); print(sorted(r['parts']), 'os' in r['parts']['domain'], 'domain' in r['parts']['ui'])\"" stdout="['domain', 'storage', 'ui'] False True" -- architecture.toml should have the three parts, and the domain no os.
```

## What a file imports {#what-a-file-imports}

`layers.py` showed how: `ast` reads code without running it. This time each import comes with its line number, so that a message can say where. Create `kit/archcheck.py`:

```python file=kit/archcheck.py
"""Check which part of a Python project imports what, against its architecture.toml."""

import ast
import pathlib
import sys
import tomllib


# Every import in a file, as (line, name). "from storage import store" gives
# storage.store. "from . import x" stays inside its own folder, and is left out.
def imports(path):
    found = []
    for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
        if isinstance(node, ast.Import):
            found += [(node.lineno, alias.name) for alias in node.names]
        elif isinstance(node, ast.ImportFrom) and node.level == 0:
            found += [(node.lineno, f"{node.module}.{alias.name}") for alias in node.names]
    return sorted(found)


# Is this import covered by one of the permitted names?
def allowed(name, permitted):
    return True
```

`allowed` says yes to everything for now. It's the part that decides, so it gets tests before it gets an answer.

```check
run "cd kit; .venv/Scripts/python -c \"import archcheck, pathlib; print(archcheck.imports(pathlib.Path('../ledger/domain/money.py'))[0], archcheck.imports(pathlib.Path('../ledger/storage/filing.py'))[1])\"" stdout="(1, 'os') (3, 'domain.matching.recorded')" -- imports should give each import with its line.
```

## Which names count {#which-names-count}

A permission for `domain` has to cover `domain.money.Money`, which is what `from domain.money import Money` asks for. It mustn't cover `domain_tools`, which is another module that happens to begin with the same letters. Create `kit/tests/test_archcheck.py`:

```python file=kit/tests/test_archcheck.py
import pytest

import archcheck


@pytest.mark.parametrize(("name", "permitted", "expected"), [
    ("re", ["re"], True),
    ("domain.money.Money", ["re", "domain"], True),
    ("os.path.join", ["os.path"], True),
    ("os", ["re", "domain"], False),
    ("os.remove", ["os.path"], False),
    ("domain_tools", ["domain"], False),
    ("re", [], False),
])
def test_a_permission_covers_a_name_and_what_is_inside_it(name, permitted, expected):
    assert archcheck.allowed(name, permitted) is expected
```

```
.venv/Scripts/python -m pytest -q tests/test_archcheck.py
```

`4 failed, 3 passed`: it's right wherever the answer is yes.

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_archcheck.py" exit=1 stdout="4 failed, 3 passed" -- Four cases should fail for now, because allowed says yes to everything.
```

## Your turn: is it covered? {#is-it-covered}

Write `allowed(name, permitted)` in `archcheck.py`. Work out by hand why each answer is what it is:

| Name | Permitted | Answer | Because |
|---|---|---|---|
| `re` | `re` | yes | it's the same name |
| `domain.money.Money` | `re`, `domain` | yes | it's inside `domain` |
| `os.remove` | `os.path` | no | the permission is for one part of `os` |
| `domain_tools` | `domain` | no | the letters agree, the name doesn't |
| `re` | nothing | no | nothing is permitted |

What comes right after `domain` in the second row, and what in the fourth?

```hints
nudge: Take one permitted name at a time. When does it cover the import, and in how many ways can that be?
concept: There are two ways: the names are the same, or the import is inside. "Inside" means that the permitted name is followed by a dot.
shape: A name is covered if any(...) of the permitted ones fits: name == other, or name.startswith(other + ".").
answer: In archcheck.py, replace the last line of allowed:
~~~python
    return any(name == other or name.startswith(other + ".") for other in permitted)
~~~
The slip to look for is startswith(other) without the dot. It works for all of Ledger today, and lets domain_tools in on the day somebody creates it.
```

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_archcheck.py" stdout="7 passed" without="failed" -- All seven cases should be right.
```

## Every file has a part {#every-file-has-a-part}

Now go through the project, and report each import that isn't covered. An empty report is good news. Or is it?

```trace python Two empty reports
def wrong_imports(files, permitted):
    found = []
    for file, names in files.items():
        for name in names:
            if name not in permitted:
                found.append(f"{file} imports {name}")
    return found

print(wrong_imports({"money.py": ["re", "os"]}, ["re"]))
print(wrong_imports({"money.py": ["re"]}, ["re"]))
print(wrong_imports({}, ["re"]))
> Which of the three would you be glad to see? What could the function return as well, so that you can tell the last two apart?
```

"All is well" and "I saw nothing" look the same. So a file that is in none of the parts, in a new folder, say, mustn't be skipped in silence. Add this at the end of `archcheck.py`:

```python edit=kit/archcheck.py mode=append


# What breaks the rules: an import that isn't permitted, or a file that has
# no part. Files matching a pattern under "unchecked" may import anything.
def problems(folder, rules):
    found = []
    placed = {path for pattern in rules["unchecked"] for path in folder.glob(pattern)}
    for part, permitted in rules["parts"].items():
        for path in sorted(folder.glob(f"{part}/**/*.py")):
            placed.add(path)
            for line, name in imports(path):
                if not allowed(name, [part, *permitted]):
                    found.append(f"{path.relative_to(folder).as_posix()}:{line} imports {name}, and {part} may not")
    every = {path for path in folder.glob("**/*.py") if ".venv" not in path.parts}
    return found + [f"{path.relative_to(folder).as_posix()} belongs to no part" for path in sorted(every - placed)]
```

`every - placed` are the files that no rule has spoken for. They're a problem in themselves.

```predict
question: Somebody mistypes a part in architecture.toml, and writes "domian". There's no such folder, so no file in it breaks a rule. What does the checker say?
choice: 0 problems, since nothing was checked
choice: Every file in domain/ belongs to no part
answer: Every file in domain/ belongs to no part
explain: That's what the last two lines are for. A check that looked at nothing passes, and it's the most dangerous way for a check to be wrong. Whenever you write one, ask what it says if it finds nothing to look at.
```

```check
run "cd kit; .venv/Scripts/python -c \"import archcheck, pathlib, tempfile; d = pathlib.Path(tempfile.mkdtemp()); [(d / f).parent.mkdir(exist_ok=True) or (d / f).write_text(t) for f, t in (('a/x.py', 'import re\\nimport a.y\\nfrom b import z\\n'), ('b/z.py', 'import csv'), ('c/w.py', ''), ('top.py', 'import os'))]; print(archcheck.problems(d, {'unchecked': ['*.py'], 'parts': {'a': ['re'], 'b': ['csv']}}))\"" stdout="['a/x.py:3 imports b.z, and a may not', 'c/w.py belongs to no part']" -- problems should report a wrong import with its line, and a file without a part.
```

## It says no {#it-says-no}

The last piece makes it a program. The important line is `sys.exit(1 if found else 0)`: that number is all that a hook, a build server or an agent needs to know that something is wrong. Add it at the end:

```python edit=kit/archcheck.py mode=append


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: archcheck.py FOLDER")
    folder = pathlib.Path(sys.argv[1])
    found = problems(folder, tomllib.loads((folder / "architecture.toml").read_text(encoding="utf-8")))
    print("\n".join([*found, f"{len(found)} problem{'' if len(found) == 1 else 's'}"]))
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
```

Run it in `kit`:

```
.venv/Scripts/python archcheck.py ../ledger
```

```
domain/money.py:1 imports os, and domain may not
1 problem
```

There's the line you left in `money.py`.

**Break it.** Add something nobody has thought of: a folder `ledger/web` with a file `page.py`, whose only line is `import socket`. Run it again.

```predict
question: What does it say about web/page.py?
choice: web/page.py:1 imports socket, and web may not
choice: web/page.py belongs to no part
answer: web/page.py belongs to no part
explain: There's no part called web, so there's no rule that socket could break. The first thing to decide is what this folder is for. Afterwards it gets a line in architecture.toml, and then its imports are looked at.
```

Now take both away again, the folder `web` and the first line of `money.py`. Then it says `0 problems`.

```check
missing ledger/web/page.py -- Delete the folder ledger/web again.
run "cd kit; .venv/Scripts/python archcheck.py ../ledger" stdout="0 problems" -- Ledger should follow its rules again: take import os out of money.py.
run "cd kit; .venv/Scripts/python -c \"import pathlib, shutil, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()) / 'l'; shutil.copytree('../ledger', d, ignore=shutil.ignore_patterns('.venv', '.git', 'data')); f = d / 'storage/unit.py'; f.write_text('import tkinter\\n' + f.read_text(encoding='utf-8'), encoding='utf-8'); r = subprocess.run([sys.executable, 'archcheck.py', str(d)], capture_output=True, text=True); print(r.returncode, r.stdout.splitlines()[0])\"" stdout="1 storage/unit.py:1 imports tkinter, and storage may not" -- With a wrong import, archcheck should say where it is and exit with 1.
```

## One home for the rule {#one-home-for-the-rule}

Which layer may import what now stands in two places: in `architecture.toml`, and in `layers.py`. You know from 03-05-01 how that ends. Take it out of the older one. `layers.py` keeps the two jobs that nobody else does, finding cycles and modules missing from `MODULES.md`:

```python file=ledger/layers.py
import ast
import pathlib
import sys

# Ledger's modules: the tools at the top, and one folder for each layer. Which
# layer may import what is in architecture.toml, and Kit's archcheck checks it.
# This file looks for cycles, and for modules that MODULES.md doesn't mention.
LAYERS = ("domain", "storage", "ui")


# storage/importer.py -> storage.importer; scale.py -> scale
def module_name(path):
    return ".".join(path.with_suffix("").parts)


# Every name a file imports, read from its code (ast) rather than by running
# it. "from storage import store" imports storage.store, so both are listed.
def imports(path):
    found = set()
    for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
        if isinstance(node, ast.Import):
            found |= {alias.name for alias in node.names}
        elif isinstance(node, ast.ImportFrom) and node.module:
            found |= {node.module} | {f"{node.module}.{alias.name}" for alias in node.names}
    return found


# Each cycle in the graph once, as a list of modules that ends where it starts.
def cycles(graph):
    found = []
    def visit(module, path):
        for target in graph[module]:
            if target in path:
                cycle = path[path.index(target):] + [target]
                if sorted(cycle[:-1]) not in [sorted(c[:-1]) for c in found]:
                    found.append(cycle)
            else:
                visit(target, path + [target])
    for module in graph:
        visit(module, [module])
    return found


def problems(graph, documented):
    found = [f"{module.replace('.', '/')}.py isn't in MODULES.md's table" for module in graph if module.replace(".", "/") + ".py" not in documented]
    found += ["a cycle: " + " -> ".join(cycle) for cycle in cycles(graph)]
    return found


if __name__ == "__main__":
    files = sorted(pathlib.Path(".").glob("*.py")) + sorted(p for layer in LAYERS for p in pathlib.Path(layer).glob("*.py"))
    files = [path for path in files if path.name != "__init__.py"]
    ours = {module_name(path) for path in files}
    named = {module_name(path): imports(path) for path in files}
    graph = {module: sorted(names & ours) for module, names in named.items()}
    for module, targets in graph.items():
        if targets:
            print(f"{module} -> {', '.join(targets)}")
    documented = pathlib.Path("MODULES.md").read_text(encoding="utf-8")
    found = problems(graph, documented)
    for problem in found:
        print(problem)
    print(f"{len(found)} problem{'' if len(found) == 1 else 's'} in {len(graph)} modules")
    sys.exit(1 if found else 0)
```

In `MODULES.md`, change what the row for `layers.py` says to `Finding cycles, and modules missing from this table`. Below the table, after "Tools, run by hand, may use anything.", add: `architecture.toml has this rule in a form that Kit's archcheck.py can check.`

Then commit in both projects. In `kit`:

```
git add archcheck.py tests/test_archcheck.py
git commit -m "Check which part of a project imports what"
```

And in `ledger`:

```
git add architecture.toml layers.py MODULES.md
git commit -m "Write down what each layer may import, for Kit to check"
```

```check
run "cd ledger; .venv/Scripts/python layers.py" stdout="0 problems in 32 modules" -- layers.py should still find no cycles and no missing modules.
lacks ledger/layers.py "ALLOWED" -- The rule about imports should be gone from layers.py.
contains ledger/MODULES.md "architecture.toml has this rule" -- MODULES.md should say where the rule can be found.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../kit'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('archcheck.py', 'tests/test_archcheck.py')), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit archcheck.py and its tests in Kit, with nothing left over.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../ledger'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('architecture.toml', 'layers.py')), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit architecture.toml, layers.py and MODULES.md in Ledger, with nothing left over.
```

## In C#, the compiler does half {#in-csharp-the-compiler-does-half}

Framework needs no `archcheck`. `Hosting` can't use the router, because its project has no reference to `Routing`, and the compiler refuses the name.

But who guards the reference? It's one line in a project file, and a single command adds it. An IDE even offers to do it for you: "missing reference, add it?" The compiler then finds everything in order.

So the thing to check is the list of references. It's a job for a test, because tests are run anyway. In `framework`, make a project for tests about the solution itself:

```
dotnet new xunit -n Framework.Architecture.Tests -o tests/Framework.Architecture.Tests
dotnet sln add tests/Framework.Architecture.Tests/Framework.Architecture.Tests.csproj
rm tests/Framework.Architecture.Tests/UnitTest1.cs
```

```check
run "cd framework; dotnet sln list" stdout="Framework.Architecture.Tests.csproj" -- The solution should list the new test project.
missing framework/tests/Framework.Architecture.Tests/UnitTest1.cs -- Delete the template's UnitTest1.cs.
```

## Who has a rule {#who-has-a-rule}

First the allowlist, and the question from before: does every project have a line in it? Create `tests/Framework.Architecture.Tests/ReferenceTests.cs`:

```csharp file=framework/tests/Framework.Architecture.Tests/ReferenceTests.cs
namespace Framework.Architecture.Tests;

public class ReferenceTests
{
    // What each project in src may reference. Whoever adds a line here
    // decides about the architecture, and should say why in the commit.
    private static readonly Dictionary<string, string[]> Allowed = new()
    {
        ["Framework.Core"] = [],
        ["Framework.Hosting"] = ["Framework.Core"],
        ["Framework.Middleware"] = ["Framework.Core"],
        ["Framework.Routing"] = ["Framework.Core"],
    };

    [Fact]
    public void Every_project_has_its_rule()
    {
        var folder = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(folder.FullName, "Framework.slnx")))
            folder = folder.Parent!;
        var projects = folder.GetDirectories("src")[0].GetFiles("*.csproj", SearchOption.AllDirectories);
        Assert.Equal(Allowed.Keys, projects.Select(NameOf).Order());
    }

    private static string NameOf(FileInfo project) => project.Name.Replace(".csproj", "");
}
```

A test runs deep inside `bin`, so it walks up until it meets the solution file. From there it finds the projects by looking, and doesn't rely on a list that somebody has to keep.

```check
run "cd framework; dotnet test tests/Framework.Architecture.Tests" stdout="Passed:     1" -- Every project in src should have its line in Allowed.
```

## What it references {#what-it-references}

Now read the project files. They're XML, and .NET can take XML apart. The test gets its second half, and a name that says so:

```csharp file=framework/tests/Framework.Architecture.Tests/ReferenceTests.cs
using System.Xml.Linq;

namespace Framework.Architecture.Tests;

public class ReferenceTests
{
    // What each project in src may reference. Whoever adds a line here
    // decides about the architecture, and should say why in the commit.
    private static readonly Dictionary<string, string[]> Allowed = new()
    {
        ["Framework.Core"] = [],
        ["Framework.Hosting"] = ["Framework.Core"],
        ["Framework.Middleware"] = ["Framework.Core"],
        ["Framework.Routing"] = ["Framework.Core"],
    };

    [Fact]
    public void Every_project_references_only_what_it_may()
    {
        var folder = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(folder.FullName, "Framework.slnx")))
            folder = folder.Parent!;
        var projects = folder.GetDirectories("src")[0].GetFiles("*.csproj", SearchOption.AllDirectories);
        Assert.Equal(Allowed.Keys, projects.Select(NameOf).Order());
        Assert.All(projects, project => Assert.Empty(References(project).Except(Allowed[NameOf(project)])));
    }

    private static string NameOf(FileInfo project) => project.Name.Replace(".csproj", "");

    // Other projects and packages alike: both are things it can't be built without.
    private static IEnumerable<string> References(FileInfo project) =>
        from line in XDocument.Load(project.FullName).Descendants()
        where line.Name.LocalName is "ProjectReference" or "PackageReference"
        select line.Attribute("Include")!.Value.Split('\\', '/').Last().Replace(".csproj", "");
}
```

`Except` gives what is in the first list and not in the second: here, whatever is referenced and not allowed. For each project it should be nothing.

`PackageReference` is in there on purpose. A package from the internet is code that you didn't write, that you'll have to update, and that runs with all the rights of your program. "Core uses no packages" is a decision worth guarding, so this is an allowlist for dependencies as well.

```check
run "cd framework; dotnet test tests/Framework.Architecture.Tests --filter Every_project_references" stdout="Passed:     1" -- Framework's references should all be allowed.
```

## One line too many {#one-line-too-many}

Do what the helpful IDE does:

```
dotnet add src/Framework.Hosting/Framework.Hosting.csproj reference src/Framework.Routing/Framework.Routing.csproj
dotnet build
dotnet test tests/Framework.Architecture.Tests
```

```predict
question: Two of these commands have an opinion about the new reference. Which one objects?
choice: dotnet build
choice: dotnet test
answer: dotnet test
explain: The compiler refuses circles, as you saw in 03-02-03, and this isn't one. For the compiler any other reference is as good as the next. That Hosting shouldn't know of routers is your decision, and only your test knows it: Collection: ["Framework.Routing"].
```

Take the reference out again, and commit the test:

```
dotnet remove src/Framework.Hosting/Framework.Hosting.csproj reference src/Framework.Routing/Framework.Routing.csproj
git add Framework.slnx tests
git commit -m "Fail when a project references what it may not"
```

```check
lacks framework/src/Framework.Hosting/Framework.Hosting.csproj "Framework.Routing" -- Take the reference to Routing out again.
run "cd kit; .venv/Scripts/python -c \"import pathlib, shutil, subprocess, tempfile; d = pathlib.Path(tempfile.mkdtemp()) / 'f'; shutil.copytree('../framework', d, ignore=shutil.ignore_patterns('bin', 'obj', '.git')); f = d / 'src/Framework.Core/Framework.Core.csproj'; t = f.read_text(encoding='utf-8-sig'); f.write_text(t.replace('</Project>', '<ItemGroup><PackageReference Include=' + chr(34) + 'Some.Package' + chr(34) + ' Version=' + chr(34) + '1.0.0' + chr(34) + ' /></ItemGroup></Project>'), encoding='utf-8'); r = subprocess.run(['dotnet', 'test', 'tests/Framework.Architecture.Tests'], cwd=d, capture_output=True, text=True); print('Some.Package' in r.stdout, 'Passed!' in r.stdout)\"" stdout="True False" -- In a copy of Framework, a package that isn't allowed should fail your test.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../framework'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('ReferenceTests.cs',)), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit the solution and the new test project, with nothing left over.
```

## What else can be measured? {#what-else-can-be-measured}

Any test about the shape or the behaviour of the whole system, rather than one function, is called a **fitness function**. The name comes from breeding: decide what counts as fit, and measure every generation. "No forbidden import" is one. Others are "a month's report takes less than a second" (Ledger's N1), or "the page is no larger than 100 kB".

Every check costs something as well. It has to be kept up, and one that cries wolf teaches people to ignore all of them. So use the earliest guard that can do the job:

| Guard | When it speaks | Example from your projects |
|---|---|---|
| there's no way to say it | while you type | `Overview` has no `Save` |
| the compiler | seconds later | no reference to `Routing`, no router |
| a test or a checker | before the commit | `ReferenceTests`, `archcheck` |
| a person who reviews | hours or days later | "is this what the part is for?" |
| nobody | when it hurts | a sentence in a document |

```predict
question: "Names in the domain should be words that Sam and Alex use." Which guard fits?
choice: A checker with a list of all permitted words
choice: A person who reviews
answer: A person who reviews
explain: A program can compare words with a list, as vocab.py does for SPEC.md. Whether a new word is what people really say needs judgment. Give the machine whatever it can decide, and then the reviewer has time for the rest.
```

## Your turn: the owners' page gets teeth {#the-owners-page-gets-teeth}

`OWNERS.md` in Board says: "Only Tracker is given an IIssues, and only Members an IPeople." Make that a test.

- A class `OwnersTests` in `tests/Board.Domain.Tests/OwnersTests.cs`.
- It finds every class in `Board.Domain` that is *given* an `IIssues`, which means that a constructor asks for one. The answer must be `Tracker`, and nobody else. The same for `IPeople` and `Members`.
- A new class that asks for an `IIssueList` is fine, and needs no change in the test.
- In `OWNERS.md`, the rule says at its end: `Checked by OwnersTests.` Commit.

A running .NET program can look at its own classes. That's called **reflection**, and these are the pieces:

| Expression | Gives |
|---|---|
| `typeof(Tracker).Assembly.GetTypes()` | all types in `Board.Domain` |
| `type.GetConstructors()` | a type's public constructors |
| `made.GetParameters()` | what a constructor asks for |
| `given.ParameterType == typeof(IIssues)` | is it exactly this type? |

```hints
nudge: Say it as a question about all types: which of them have a constructor with a parameter of this type?
concept: Filter the types. For each, put the parameters of all its constructors in one list with SelectMany, and ask if Any of them is the port. What is left are the holders. Compare their names with the one name you expect, and compare the whole list, so that one too many is a failure.
shape: A [Theory] with two [InlineData] lines, typeof(IIssues) with "Tracker" and typeof(IPeople) with "Members". In it: GetTypes().Where(type => type.GetConstructors().SelectMany(made => made.GetParameters()).Any(given => given.ParameterType == port)).Select(type => type.Name), and Assert.Equal([owner], holders).
answer: tests/Board.Domain.Tests/OwnersTests.cs:
~~~csharp
namespace Board.Domain.Tests;

public class OwnersTests
{
    // From OWNERS.md: who is given a port that can save, and nobody else.
    [Theory]
    [InlineData(typeof(IIssues), "Tracker")]
    [InlineData(typeof(IPeople), "Members")]
    public void Only_the_owner_is_given_the_right_to_save(Type port, string owner)
    {
        var holders = typeof(Tracker).Assembly.GetTypes()
            .Where(type => type.GetConstructors().SelectMany(made => made.GetParameters()).Any(given => given.ParameterType == port))
            .Select(type => type.Name);
        Assert.Equal([owner], holders);
    }
}
~~~
In OWNERS.md:
~~~
- Only Tracker is given an IIssues, and only Members an IPeople. Checked by OwnersTests.
~~~
Then git add OWNERS.md tests and git commit -m "Check that only its owner can save an issue or a person". The slip to look for is Assert.Contains("Tracker", holders). It says that Tracker is one of them, and is still true when there are ten.
```

```check
run "cd board; dotnet test tests/Board.Domain.Tests --filter OwnersTests" stdout="Passed!" -- Board should pass the tests in OwnersTests.
run "cd kit; .venv/Scripts/python -c \"import pathlib, shutil, subprocess, tempfile; d = pathlib.Path(tempfile.mkdtemp()) / 'board'; shutil.copytree('../board', d, ignore=shutil.ignore_patterns('bin', 'obj', '.git')); put = lambda name, port: (d / 'src/Board.Domain' / (name + '.cs')).write_text('namespace Board.Domain; public sealed class ' + name + '(' + port + ' given) { public int Count => given.All().Count; }'); go = lambda: 'Passed!' in subprocess.run(['dotnet', 'test', 'tests/Board.Domain.Tests', '--filter', 'OwnersTests'], cwd=d, capture_output=True, text=True).stdout; put('Reader', 'IIssueList'); a = go(); put('Taker', 'IIssues'); b = go(); put('Taker', 'IPeople'); print(a, b, go())\"" stdout="True False False" -- In a copy of Board, your tests should accept a new class that only reads, and refuse one that is given an IIssues, or an IPeople.
contains board/OWNERS.md "Checked by OwnersTests." -- OWNERS.md should say which test checks the rule.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../board'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('OwnersTests.cs',)), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit OWNERS.md and the test, with nothing left over.
```

**What these checks establish, and what they don't.** They put a wrong import, a package and a greedy class into copies of your projects, and see whether your guards object. The guards have gaps. `archcheck` reads `import` lines, and Python can also import a module whose name is worked out while the program runs. `OwnersTests` looks at constructors, so a method that asks for an `IIssues`, or a class that makes its own `FileIssues`, gets past it. They're good against slips and against haste. Somebody who wants to get around them will manage, and it will look odd in the diff.

```predict
question: An agent was asked to show a warning when an import fails. Its diff has two parts: storage/importer.py now imports tkinter, and architecture.toml now lists tkinter under storage. Both checkers and all tests pass. What do you say in the review?
explain: Say that the guard has been moved, and nobody asked for that. The checks pass because the rule was changed to fit the code. A change to architecture.toml is a change of the architecture, so it needs a reason of its own, and "otherwise the check fails" isn't one. Here the window should show the warning, since it calls the importer and gets its answer. It helps to tell agents in advance: rule files, tests and allowlists aren't to be edited to make a check pass; stop and ask. And look at those files first in every diff.
```

## What you can do now

- **A rule that nothing checks is a wish.** Turn it into a program that ends with 1 when it's broken.
- **Choose the list whose mistakes are loud.** An allowlist refuses what nobody has decided about.
- **Ask what your check says when it finds nothing to look at.** Files without a part, and projects without a line, are problems too.
- **Rules are data, and belong to the project.** The program that checks them can serve many projects.
- **Use the earliest guard that can do the job:** the type, the compiler, a test, and a person for what needs judgment.
- **In a diff, read the rule files first.** That's where a guard gets moved.

**Next:** 03-06-02 gathers all these guards behind one command, so that "is it done?" has an answer that doesn't depend on anybody's memory.
