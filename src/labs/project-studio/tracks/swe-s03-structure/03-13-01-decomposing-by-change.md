---
title: "Decomposing by Change"
runtime: python
---

In 03-12-02 two people met in the same list, `TOOLS`. It has to know every tool, so everybody who adds one has to go there. You've spread the entries over single lines, and that helped. But the list itself is the trouble.

It has another fault that nobody noticed. `long.py` isn't in it, and `fields.py` isn't either. Both have been tools for a long time, and all that while no test has ever asked them anything. All checks were green.

This lesson is about one question that decides how programs are taken apart: **what will change, and how many places does that touch?**

**By the end you can:**

- See from a project's history where a change spreads (A).
- Take a program apart by what's likely to change (A).
- Say when folders by layer help, and when folders by feature do (B).
- Build an extension point, and say what it costs (A).

**You need:** 03-12-01 (`new.py`), 03-11-02 (`whatis.py`), 03-09-01 (what plugins cost). You'll work in `kit`.

## How far does a change reach? {#how-far-does-a-change-reach}

You don't have to guess where changes will spread. The project has written it down. In `kit`:

```
git show --stat --format=%s ":/Add later"
```

```
Add later

 later.py            | 24 ++++++++++++++++++++++++
 tests/test_later.py |  9 +++++++++
 tests/test_usage.py |  2 +-
```

The third file isn't about `later` at all. Every new tool changes it, and always in the same way.

```predict
question: How many places would somebody have to know if a new tool should also be a command of its own when Kit is installed, such as kit-count?
choice: Three
choice: Five
answer: Five
explain: In addition to the three, pyproject.toml has two lists, the commands and the modules. Forget one of them, and the installed Kit stops with "No module named ...", although everything works in your folder. If one decision, "there's a tool called later", is written in five places, there are four ways to forget it.
```

It isn't bad that a change touches several files. It's bad if you **have to know** which ones. `later.py` and its test belong together, and everybody would look there. Nobody would think of `test_usage.py`.

## Take it apart by secrets {#by-secrets}

In 1972, David Parnas took the same small program apart in two ways. The first way was what everybody did: one module for each step, first read, then sort, then print. The second way began with a list of what might change, such as how the lines are stored. Each module got one of these decisions as its **secret**. Nobody else knew it.

Both programs did the same. Then he went through the changes that were likely. In the first one, a different way of storing the lines touched nearly every module. In the second one, it touched one.

So don't ask "what does the program do first?". Make this list instead. For Kit:

| What's likely to change | Who knows about it today | Places |
|---|---|---|
| How a mistake is reported | `kitargs.py` | 1 |
| How CSV is read | `csvtool.py` | 1 |
| What a new tool looks like | `templates/tool.txt` | 1 |
| Which tools there are | `tests/test_usage.py`, and `pyproject.toml` for some of them | 3 |
| What happens when a file is missing | each tool that reads one | many |

```predict
question: The last two rows are bad. Which one do you work on first?
choice: The one with the most places
choice: The one that changes most often
answer: The one that changes most often
explain: Places alone cost nothing. A decision that's in twenty places and never changes again is only ugly. Since the list exists, nine tools were added, so it was changed nine times. How a missing file is reported hasn't changed. (But three tools do it wrong. You'll come to that.) What counts is how often, times how many, as in hotspots.py.
```

## By layer, or by feature? {#by-layer-or-by-feature}

The same question comes up for folders. Ledger has one for each **layer**: `domain`, `storage`, `ui`. Look at a few of its commits:

```trace python Which folders does each change touch?
commits = {
    "choose a category": ["domain/commands.py", "ui/sort.py"],
    "save sorted rows": [
        "domain/sorting.py", "storage/filing.py", "ui/sort.py"],
    "wait for the lock": ["storage/locking.py"],
}

for what, files in commits.items():
    layers = sorted({file.split("/")[0] for file in files})
    print(what, "->", layers)
> Suppose the folders were called inbox, reports and safety. Which folders would each of the three changes touch then?
```

With folders by **feature**, everything about sorting the inbox would be in one place, its rules, its window and what it stores.

| | By layer | By feature |
|---|---|---|
| Easy to change | the kind of storage, the kind of window | one thing that people do |
| Hard to change | one thing that people do, across all layers | what all features have in common |
| The rule that's checked | who may use whom | features don't know each other |
| Suits | small programs, one team | large programs, several teams |

```predict
question: Ledger has 20 modules in its layers, and one of the next steps is a database in place of the CSV files. Should it change to folders by feature now?
choice: Yes, most commits touch several layers
choice: No, not now
answer: No, not now
explain: With 20 files you find everything anyway. And the big change that's coming is exactly the one that layers are good for: it stays in storage. If there were five people on it, each with their own feature, it would look different. You can also mix them: features outside, and inside each large feature the layers. Decide by the changes that are coming, and not by what a book likes.
```

## Who finds the tools? {#who-finds-the-tools}

Now to the list. An **extension point** is a place where something new can be added without changing what's already there. For Kit that means: there's a new file, and all who need to know about it find it themselves.

For that the files have to say what they are. Kit already has the convention: the first line says what it's for, and there's a `main`. Create `kit.py`:

```python file=kit/kit.py
"""Kit's tools, by name. python kit.py lists them, and python kit.py uniq FILE runs uniq."""

import ast
import pathlib
import runpy
import sys

from kitargs import fail, help_if_asked
from whatis import purpose

HERE = pathlib.Path(__file__).parent


# The tools among some programs, as {name: what it's for}. sources is {file name: the program's text}.
def tools(sources):
    return {}


# All programs in Kit's folder, as {file name: the program's text}.
def programs():
    return {path.name: path.read_text(encoding="utf-8") for path in sorted(HERE.glob("*.py"))}


def main():
    name, *args = sys.argv[1:] or [None]
    found = tools(programs())
    if name is None:
        print("\n".join(f"{tool:10} {said}" for tool, said in found.items()))
        return
    help_if_asked([name], "[TOOL ARGUMENT...]")
    if name not in found:
        fail(f"there's no tool called {name}; without a name you get the list")
    sys.argv = [f"{name}.py", *args]
    runpy.run_path(str(HERE / f"{name}.py"), run_name="__main__")


if __name__ == "__main__":
    main()
```

It does two things. Without a name it lists the tools, and with a name it runs one, just as if you'd started that file itself. `runpy` is Python's own way of doing that.

```predict
question: To find out whether a file has a main, you could import it and look. Why does tools get only the text of the programs?
choice: Reading is faster
choice: Importing runs the file, and some of Kit's files write something when they're run
answer: Importing runs the file, and some of Kit's files write something when they're run
explain: make_people.py and its friends have no main. They write their files as soon as anybody imports them. A list of tools that creates files along the way would be a nasty surprise. ast reads the program without running it, as in whatis.py. Many plugin systems do import everything they find, and one broken file then stops the whole program.
```

```check
run "cd kit; .venv/Scripts/python kit.py nothing" exit=1 stderr="there's no tool called nothing" -- Create kit.py in kit. As long as tools finds nothing, there's no tool of any name.
```

## Your turn: what is a tool? {#what-is-a-tool}

Write `tools(sources)`. A program is a tool if its first line says what it's for **and** it has a function `main`. By hand first:

| File and text | A tool? |
|---|---|
| `a.py`: `"""Does a."""`, then `def main(): ...` | yes, as `a`: `Does a.` |
| `b.py`: `def main(): ...` | no, it doesn't say what it's for |
| `c.py`: `"""Does c."""`, then `print("c")` | no `main`, so there's nothing to call |
| `d.py`: `"""Has no def main(): of its own."""` | no. The words are only in the text |
| `e.py`: `"""Does e."""`, then a class with a `main` in it | no. That `main` belongs to the class |

What does Python see at the outermost level of a program?

```trace python A program, taken apart
import ast

source = """
import os
def main():
    pass
class E:
    def main(self):
        pass
"""
for node in ast.parse(source).body:
    print(type(node).__name__, getattr(node, "name", "-"))
> There are two functions called main in this text. Why does only one of them turn up?
```

```hints
nudge: The last two rows show why looking for "def main" in the text isn't enough. What does Python itself know about the program, once it has read it?
concept: ast.parse(source).body has everything that stands at the outermost level of the program, in order. A function is an ast.FunctionDef there, and it has a name. purpose(source) gives the first line, or "".
shape: found = {}. For each name and source: collect node.name for every node in ast.parse(source).body that is an ast.FunctionDef. If purpose(source) says something and "main" is among them: found[name.removesuffix(".py")] = purpose(source).
answer: In kit.py:
~~~python
def tools(sources):
    found = {}
    for name, source in sources.items():
        functions = [node.name for node in ast.parse(source).body if isinstance(node, ast.FunctionDef)]
        if purpose(source) and "main" in functions:
            found[name.removesuffix(".py")] = purpose(source)
    return found
~~~
removesuffix takes ".py" only from the end. With replace(".py", ""), a file called my.python.py would lose too much.
```

Now `.venv/Scripts/python kit.py`. Look for `long` and `fields` in the list. They're there, without anybody having added them. And `.venv/Scripts/python kit.py double README.md` runs one.

`git add .`, `git commit -m "Let Kit find its own tools"`.

```check
run "cd kit; .venv/Scripts/python -c \"from kit import tools; q = chr(34) * 3; m = 'def main():\\n    pass\\n'; print(tools({'a.py': q + 'Does a.\\nAnd more.' + q + '\\n' + m, 'b.py': m, 'c.py': q + 'Does c.' + q + '\\nprint(1)\\n', 'd.py': q + 'Has no def main(): of its own.' + q, 'e.py': q + 'Does e.' + q + '\\nclass E:\\n    def main(self):\\n        pass\\n'}))\"" stdout="{'a': 'Does a.'}" -- Of the five files in the table, only a.py is a tool, and its first line is what it's for.
run "cd kit; .venv/Scripts/python -c \"from kit import tools; q = chr(34) * 3; print(tools({'x.py': 'import wrong\\nraise SystemExit(9)\\n', 'my.python.py': q + 'Two dots.' + q + '\\nimport nothing_like_this\\ndef other():\\n    pass\\ndef main():\\n    pass\\n'}))\"" stdout="{'my.python': 'Two dots.'}" -- No program should be run while looking, and only the .py at the end goes.
run "cd kit; .venv/Scripts/python kit.py" stdout="long       The longest functions of a Python project." -- The list should have long, which nobody had entered.
run "cd kit; .venv/Scripts/python kit.py uniq --help" stdout="usage: uniq.py FILE" -- With a name it should run the tool.
run "cd kit; git status --porcelain -- kit.py; git log --format=%s -3 -- kit.py" stdout="Let Kit find its own tools" without=".py" -- Commit it.
```

## A list that nobody writes {#a-list-that-nobody-writes}

The tests can ask `kit.py` now, too. How many arguments a tool needs, it says itself with `--help`. Replace all of `tests/test_usage.py`:

```python file=kit/tests/test_usage.py
import re

import pytest

from kit import programs, tools

TOOLS = tools(programs())


@pytest.mark.parametrize("tool", TOOLS)
def test_a_tool_says_what_it_needs(run_kit, tool):
    said = run_kit(f"{tool}.py", "--help")
    assert said.returncode == 0
    assert said.stdout.startswith(f"usage: {tool}.py ")
    # What comes before the first bracket has to be given: "FILE [--count]".
    if re.match(r"usage: \S+ [A-Z]", said.stdout):
        result = run_kit(f"{tool}.py")
        assert result.returncode == 1
        assert result.stderr.startswith(f"{tool}.py: expected ")
```

The 20 entries of `TOOLS` are gone. Run it: `.venv/Scripts/python -m pytest -q tests/test_usage.py`

```
FAILED tests/test_usage.py::test_a_tool_says_what_it_needs[filter]
```

```predict
question: filter.py hasn't changed. Why does it fail today?
choice: The new test is wrong
choice: It never did what the others do, but it wasn't in the list, so nobody asked
answer: It never did what the others do, but it wasn't in the list, so nobody asked
explain: filter.py --help says "filter.py: --help: No such file or directory". It takes the word for a file. That's been so since stage 1. A list written by hand contains what somebody thought of, so you can't see from it what's missing. A list that's found contains everything, and that shows you what has been wrong for a long time.
```

Repair it. In `filter.py`, below the imports:

```python
USAGE = "FILE [--output OUT] [--regex PATTERN] [--all TERM ...] [--any TERM ...] [--none TERM ...]"
```

In `main`, after `setup_logging()`, `help_if_asked(sys.argv[1:], USAGE)`. (Import it from `kitargs`.) And where it found no arguments:

```python
        fail("expected a FILE; usage: " + USAGE)
```

Commit: `git add .`, `git commit -m "Ask every tool that there is what it needs"`.

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_usage.py" stdout="passed" without="failed" timeout=90 -- All tools should say what they need, filter too.
lacks kit/tests/test_usage.py "(\"uniq.py\", 1)" -- The list written by hand should be gone.
run "cd kit; .venv/Scripts/python filter.py --help" stdout="usage: filter.py FILE [--output OUT]" -- filter.py should answer to --help.
run "cd kit; git status --porcelain -- filter.py tests; git log --format=%s -3 -- filter.py" stdout="Ask every tool that there is what it needs" without=".py" -- Commit it.
```

## What does it cost? {#what-does-it-cost}

**Break it.** Delete the first line of `later.py`, the docstring. Then run `.venv/Scripts/python run_checks.py`, and look for `later` in the output of `kit.py`.

Everything's green, and the tool is gone. Without a list, there's nobody any more who knows that it *should* be there.

```predict
question: What has really changed, compared with the list?
choice: Now nothing can be forgotten any more
choice: You can forget something else: not the entry, but the sign by which it's found
answer: You can forget something else: not the entry, but the sign by which it's found
explain: That's the price of every extension point that finds things by itself, whether by name, by folder or by first line. Someone forgets the sign, and nothing says so. So such a search always needs somebody who notices what almost fits.
```

What almost fits here? Whoever uses `kitargs` wants arguments, so it's a tool. Add to `tests/test_usage.py`:

```python
def test_whoever_uses_kitargs_is_a_tool():
    users = [name for name, text in programs().items() if "from kitargs import" in text]
    assert [name for name in users if name.removesuffix(".py") not in TOOLS] == []
```

Run it, see that it names `later.py`, and get the file back with `git checkout later.py`. Commit the test: `git commit -am "Notice a tool that says nothing about itself"`.

There's a second cost. Search for whoever calls `main` in `double.py`, and you won't find anybody. The way from `kit.py` to there isn't written down anywhere. In 03-09-01 that cost 207 lines for one sentence. So when is it worth it?

- There are **several already,** and not "perhaps some day". Kit has more than twenty.
- They differ **always in the same place**. Every tool has a `main`, arguments and an exit status.
- New ones come **often**, or from people who shouldn't have to know the core.

If one of these is missing, write a list with three entries. It's honest, it can be searched, and everybody understands it.

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_usage.py -k whoever_uses_kitargs" stdout="1 passed" -- Add the test, and get later.py back.
run "cd kit; .venv/Scripts/python -c \"import shutil, subprocess, sys, tempfile, pathlib; d = pathlib.Path(tempfile.mkdtemp()) / 'kit'; shutil.copytree('.', d, ignore=shutil.ignore_patterns('.venv', '.git', '*.egg-info')); p = d / 'later.py'; t = p.read_text(encoding='utf-8'); p.write_text('# no first line' + t[t.index(chr(10)):], encoding='utf-8'); r = subprocess.run([sys.executable, '-m', 'pytest', '-q', 'tests/test_usage.py', '-k', 'kitargs'], cwd=d, capture_output=True, text=True); print(r.returncode, 'later.py' in r.stdout)\"" stdout="1 True" timeout=60 -- In a copy of Kit where later.py says nothing about itself, the test should fail and name it.
run "cd kit; git status --porcelain -- later.py tests; git log --format=%s -3 -- tests/test_usage.py" stdout="Notice a tool that says nothing about itself" without=".py" -- Commit the test.
```

## Your turn: one file, and one place {#one-file-and-one-place}

Two rows of the table from step 2 are left. First, a new tool should really be one file and its test. Second, what happens when a file is missing should be decided in **one** place. `later.py`, `double.py` and `doccheck.py` still end in a traceback, and so does each tool that the template makes. (That was on your list since 03-12-02.)

1. Write a test for **all** tools: whoever needs one `FILE` reports a missing one with `later.py: nofile.txt: No such file or directory`, on one line. See three of them fail.
2. `kitargs.py` gets `read_text(name)`. It returns the text of a file, or stops with that message. The three tools use it.
3. The template uses it, too. Its list no longer mentions `TOOLS`. Commit: "Say in one place that a file isn't there".
4. Now the test of it all. Make the tool `wide`: which lines have more than 120 characters? For a line it says `2: 121 characters`. Commit it as "Add wide", with **two files** in the commit and not one more.
5. In `README.md` and `AGENTS.md`, `python kit.py` now lists the tools. Commit: "Say how to list the tools".

```hints
nudge: In step 1 you don't have to name any tool. TOOLS knows them all. How do you see from the help which ones need a file?
concept: The usage begins with "usage: later.py FILE". A pattern finds that, and \b after FILE makes sure that FILE_A isn't meant. read_text is try, open, read, and in the except for OSError, fail with the name and error.strerror. Since fail ends the program, nothing has to be returned there.
shape: The test: for each tool in TOOLS, if re.match(r"usage: \S+ FILE\b", help): run it with nofile.txt, compare returncode and stderr. In the tools: text = read_text(expect(sys.argv[1:], 1, "FILE")[0]). doccheck also needs the path, for the folder, so there it's text = read_text(path) in problems and in main.
answer: At the end of tests/test_usage.py:
~~~python
@pytest.mark.parametrize("tool", TOOLS)
def test_a_missing_file_is_said_in_one_line(run_kit, tool):
    if re.match(r"usage: \S+ FILE\b", run_kit(f"{tool}.py", "--help").stdout):
        result = run_kit(f"{tool}.py", "nofile.txt")
        assert result.returncode == 1
        assert result.stderr == f"{tool}.py: nofile.txt: No such file or directory\n"
~~~
At the end of kitargs.py:
~~~python
# The text of a file that the caller named, or a message and exit status 1.
def read_text(name):
    try:
        with open(name, encoding="utf-8") as file:
            return file.read()
    except OSError as error:
        fail(f"{name}: {error.strerror}")
~~~
templates/tool.txt:
~~~
Now, in this order:
1. In tests/test_{{name}}.py, write down what it should find. See the test fail.
2. Write found in {{name}}.py, until the tests pass.
3. Commit: git add . and git commit -m "Add {{name}}"
Kit finds the tool by itself. python kit.py has to list it.

=== {{name}}.py
"""{{what}} python {{name}}.py FILE"""

import sys

from kitargs import expect, read_text


# What there is to say about a text, one line for each thing found.
def found(text):
    raise NotImplementedError("{{name}} can't do anything yet")


def main():
    lines = found(read_text(expect(sys.argv[1:], 1, "FILE")[0]))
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
~~~
In later.py and double.py, main as in the template, without import pathlib. In doccheck.py, import read_text, and write read_text(path) in both places where path.read_text(encoding="utf-8") was. Commit all of it. Then:
~~~
.venv/Scripts/python new.py . tool wide "Which lines are too long to read?"
~~~
tests/test_wide.py:
~~~python
from wide import found


def test_it_finds_what_its_for():
    assert found("short\n" + "x" * 121 + "\n") == ["2: 121 characters"]


def test_it_leaves_the_rest_alone():
    assert found("x" * 120 + "\n\n") == []
~~~
In wide.py:
~~~python
def found(text):
    lines = enumerate(text.splitlines(), 1)
    return [f"{number}: {len(line)} characters" for number, line in lines if len(line) > 120]
~~~
git add . and git commit -m "Add wide". Then in README.md and AGENTS.md, python kit.py in place of python whatis.py .
```

```check
run "cd kit; .venv/Scripts/python -c \"import subprocess, sys; print([subprocess.run([sys.executable, t + '.py', 'nofile.txt'], capture_output=True, text=True).stderr == t + '.py: nofile.txt: No such file or directory\\n' for t in ['later', 'double', 'doccheck', 'uniq', 'wide']])\"" stdout="[True, True, True, True, True]" -- All of these tools should report a missing file in the same way, on one line.
run "cd kit; .venv/Scripts/python -c \"import pathlib; t = [pathlib.Path(n).read_text(encoding='utf-8') for n in ['kitargs.py', 'later.py', 'double.py', 'doccheck.py', 'templates/tool.txt', 'tests/test_usage.py']]; print('def read_text(' in t[0], [y for x in t[1:5] for y in (' read_text(' in x or '(read_text(' in x, '.read_text(' in x)], 'TOOLS' in t[4], 'nofile' in t[5] or 'No such file' in t[5])\"" stdout="True [True, False, True, False, True, False, True, False] False True" -- Only read_text in kitargs.py should know how a file is read. The template shouldn't mention TOOLS, and one test should ask all tools.
run "cd kit; .venv/Scripts/python -c \"import shutil, subprocess, sys, tempfile, pathlib; d = pathlib.Path(tempfile.mkdtemp()) / 'kit'; shutil.copytree('.', d, ignore=shutil.ignore_patterns('.venv', '.git', '*.egg-info')); run = lambda *a: subprocess.run([sys.executable, *a], cwd=d, capture_output=True, text=True); run('new.py', '.', 'tool', 'probe', 'What is this?'); r = run('-m', 'pytest', '-q', 'tests/test_usage.py'); print(r.returncode, r.stdout.count('failed'), 'probe      What is this?' in run('kit.py').stdout)\"" stdout="0 0 True" timeout=120 -- A tool that new.py makes in a copy of Kit should be found at once, and should pass all the tests for tools.
run "cd kit; .venv/Scripts/python -c \"from wide import found; print(found('x' * 121 + '\\n' + 'x' * 120 + '\\n' + ' ' * 200))\"" stdout="['1: 121 characters', '3: 200 characters']" -- wide should find lines with more than 120 characters, and say how many they have.
run "cd kit; git show --format= --name-only ':/Add wide'; git status --porcelain" stdout="tests/test_wide.py\nwide.py" without="test_usage" -- The commit "Add wide" should have two files, and nothing should be left over.
run "cd kit; git log --format=%s -6" stdout="Say in one place that a file isn't there" -- Commit the one place before wide.
contains kit/AGENTS.md "`python kit.py`" -- The guide should say how to list the tools.
contains kit/README.md "`python kit.py`" -- The README too.
run "cd kit; .venv/Scripts/python run_checks.py" stdout="6 of 6 passed" timeout=120 -- All checks should pass.
```

**What these checks establish, and what they don't.** They copy Kit, make a tool in the copy that you haven't seen, and look if it's found without a single change in another file. So the extension point works for this kind of change. They don't say if it was the right kind. If the next wish is "every tool should also write JSON", you'll touch all of them again. No way of taking a program apart is good for every change. It's good for those you expected.

```predict
question: An agent suggests: "I'll make the output formats, the way of reading files and the messages pluggable as well, so that Kit is ready for the future." What do you ask it?
explain: "Show me the commits." For each point of change that it wants to open: how often has it changed in this project, and in how many places? For the tools it was nine times in the same list, so it was worth it. For output formats it was perhaps twice. If there's no history, ask for the second case that exists today, not the one that might come. An extension point in the wrong place is worse than none, since all later code goes through it, and it's hard to take out again. What an agent may do at once: make the change easy, with one place for each decision, as with read_text. That's not a plugin. It's just a function.
```

## What you can do now

- **What changes together belongs together,** and Git's history shows what that is.
- **Every module keeps one decision to itself** (Parnas). Begin with the list of what's likely to change.
- **Layers help when the technology changes, features when the wishes change.**
- **An extension point finds what's new.** It's worth it with many of the same kind, and it needs somebody who notices what almost fits.
- **One test for all,** also for those that don't exist yet.

**Next:** 03-13-02. Before you begin a change, say which files it will touch. Then compare that with what really happened.
