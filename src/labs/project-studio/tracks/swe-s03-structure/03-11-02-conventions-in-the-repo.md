---
title: "Conventions in the Repo"
runtime: python
---

In 03-11-01 you wrote a new README for Kit. Near the top it says: "Each tool is one file in this folder, and its first line says what it's for." `doccheck.py` found no problem in it, and neither did you, perhaps.

It isn't true. `count.py` begins with `import codecs`, and `uniq.py` with `import collections`. These are the two tools that the README itself uses as examples.

The sentence describes a **convention**, a habit that everybody is supposed to have. Nobody has decided it, nobody checks it, and most files don't keep to it. This lesson is about where such habits have to live so that people and agents really follow them.

**By the end you can:**

- Choose between a check, an example and a sentence for a convention (A).
- Use names and folders so that they explain a project (A).
- Write a guide for contributors that's short, and stays true (A).
- Hand over work that isn't finished (A).

**You need:** 03-11-01 (`doccheck.py`), 03-06-02 (`done.py`). You'll work in `kit` and in `ledger`.

## How many keep to it? {#how-many-keep-to-it}

Before you argue about a convention, count. Python calls a string at the top of a file its docstring, just as with a function, and can read it without running the file. So the question "what's this file for?" can be asked of a whole folder. Create `whatis.py` in `kit`:

```python file=kit/whatis.py
"""What is each Python file in a folder for? Its first line has to say so. python whatis.py FOLDER"""

import ast
import pathlib
import sys

from kitargs import expect


# The first line of the docstring at the top of a program, or "" if there's none.
def purpose(source):
    said = ast.get_docstring(ast.parse(source))
    return said.splitlines()[0] if said else ""


def main():
    folder = pathlib.Path(expect(sys.argv[1:], 1, "FOLDER")[0])
    found = {path.name: purpose(path.read_text(encoding="utf-8")) for path in sorted(folder.glob("*.py"))}
    for name, said in found.items():
        if said:
            print(f"{name:13} {said}")
    print(list(found.values()).count(""), "of", len(found), "files don't say what they're for")


if __name__ == "__main__":
    main()
```

```predict
question: Kit has 71 programs at the top now, this one included. How many of them say in their first line what they're for?
choice: 10
choice: 41
choice: 71
answer: 10
explain: Run .venv/Scripts/python whatis.py . and see. All 10 are from the last weeks, when it had become a habit. The older ones begin with an import, or with a comment about a detail. It's normal that a habit changes on the way. It's bad only if the README claims that it was always so.
```

What it prints is a **repo map**: one line for each file, taken from the files themselves. A map like that is the first thing that newcomers need, and agents too, because an agent reads only a part of your files. It finds a tool that you have if it's told so in one line. Otherwise it writes a second one.

```check
run "cd kit; .venv/Scripts/python whatis.py ." stdout="files don't say what they're for" -- Create whatis.py in kit, and run it on Kit itself.
```

## Three places for a habit {#three-places-for-a-habit}

Where can a habit live? There are three places, and one that isn't a place:

| Where | What happens when somebody forgets it |
|---|---|
| In a **check** | They're told at once, by the computer |
| In an **example** that people copy | It mostly comes along by itself |
| In a **sentence** in a guide | Nothing, until somebody notices |
| In somebody's head | They can't forget it. They never knew it |

So go from the top down. What a check can say, let a check say. What can be seen in a good file, show there. Sentences are for the rest.

```predict
question: "Imports are in alphabetical order" is a habit in many projects. Where does it belong?
choice: In the guide, under "Style"
choice: In the linter's settings
answer: In the linter's settings
explain: A program can decide that without any doubt, and even repair it. In the guide it would only make the sentences around it harder to find. A guide with 80 rules about commas hides the one about the data.
```

"A tool says what it's for" can be checked as well. But first it has to be true. Eleven tools say nothing. Here are their first lines, as a patch:

```diff file=purposes.patch provided
diff --git a/convert.py b/convert.py
index fbf713a..0eeebb4 100644
--- a/convert.py
+++ b/convert.py
@@ -1,3 +1,5 @@
+"""Turn a table into another format: CSV, JSON or TOML."""
+
 import json
 import re
 import sys
diff --git a/count.py b/count.py
index 98d7427..c70a7f3 100644
--- a/count.py
+++ b/count.py
@@ -1,3 +1,5 @@
+"""Count a text's bytes, lines, words and characters."""
+
 import codecs
 import json
 import logging
diff --git a/csvtool.py b/csvtool.py
index 05fb401..b98755e 100644
--- a/csvtool.py
+++ b/csvtool.py
@@ -1,3 +1,5 @@
+"""Show the records of a CSV file, or one of its columns."""
+
 import json
 import sys
 
diff --git a/diff.py b/diff.py
index 74a55f1..57ddac1 100644
--- a/diff.py
+++ b/diff.py
@@ -1,3 +1,5 @@
+"""Which records does only one of two CSV files have?"""
+
 import collections
 import sys
 
diff --git a/filter.py b/filter.py
index c60ab68..74a9048 100644
--- a/filter.py
+++ b/filter.py
@@ -1,3 +1,5 @@
+"""Keep the lines of a log that match what you ask for."""
+
 import itertools
 import logging
 import os
diff --git a/hexdump.py b/hexdump.py
index 6f64b0b..e9baffd 100644
--- a/hexdump.py
+++ b/hexdump.py
@@ -1,3 +1,5 @@
+"""Show the bytes of a file, and what they could mean."""
+
 import json
 import sys
 
diff --git a/join.py b/join.py
index 8700034..5e7b3e8 100644
--- a/join.py
+++ b/join.py
@@ -1,3 +1,5 @@
+"""Put the records of two CSV files together that agree in a column."""
+
 import collections
 import sys
 
diff --git a/rows.py b/rows.py
index afa74e3..0a43459 100644
--- a/rows.py
+++ b/rows.py
@@ -1,3 +1,5 @@
+"""Count the records of a CSV file, and add up one of its columns."""
+
 import csv
 import sys
 
diff --git a/tree.py b/tree.py
index a0be55b..37faf06 100644
--- a/tree.py
+++ b/tree.py
@@ -1,3 +1,5 @@
+"""Show a folder with everything that's in it."""
+
 import os
 import sys
 
diff --git a/union.py b/union.py
index 322ad33..ec4eca0 100644
--- a/union.py
+++ b/union.py
@@ -1,3 +1,5 @@
+"""Merge two CSV files that overlap, without counting the overlap twice."""
+
 import collections
 import sys
 
diff --git a/uniq.py b/uniq.py
index d2d9944..1506275 100644
--- a/uniq.py
+++ b/uniq.py
@@ -1,3 +1,5 @@
+"""Write each record of a CSV file once, or count how often it's there."""
+
 import collections
 import csv
 import sys
```

In `kit`: `git apply --ignore-whitespace ../purposes.patch`. (If Git refuses it because one of your files begins differently, write that line in by hand, and use `git apply --exclude=FILE` for the rest.) Read the lines before you go on. For `uniq.py` it doesn't say "finds duplicates", because it doesn't do that. If you don't look into `main` before you write such a line, you write what the name suggests.

Now the check, at the end of `tests/test_usage.py`:

```python
TALKING = [tool for tool, _ in TOOLS] + ["count.py", "filter.py", "hexdump.py", "tree.py"]


@pytest.mark.parametrize("tool", TALKING)
def test_a_tool_says_what_its_for(tool):
    assert purpose(pathlib.Path(__file__).parents[1].joinpath(tool).read_text(encoding="utf-8"))
```

It needs `import pathlib` and `from whatis import purpose` at the top. Add `("whatis.py", 1)` to `TOOLS`. And put the README right:

```markdown
Small command-line tools for looking at files and at projects, written while learning software
engineering. Each tool is one file in this folder, and its first line says what it's for:
`python whatis.py .` lists them. The files that don't say it belong to lessons.
```

`git add .`, `git commit -m "Let every tool say what it's for"`.

```check
run "cd kit; .venv/Scripts/python whatis.py ." stdout="uniq.py       Write each record of a CSV file once" -- Apply purposes.patch, so that eleven more files say what they're for.
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_usage.py -k says_what_its_for" stdout="19 passed" timeout=60 -- The new test should ask 19 tools, whatis.py included.
contains kit/README.md "python whatis.py ." -- The README should say how to list the tools.
run "cd kit; git status --porcelain -- README.md tests/test_usage.py uniq.py whatis.py; git log --format=%s -3 -- whatis.py" stdout="Let every tool say what it's for" without=".py" -- Commit all of it.
```

## Names that a program reads {#names-that-a-program-reads}

The cheapest document is a good name. In Kit, `make_people.py` and `make_log.py` make samples, `test_csv.py` tests something, and `tests/data/` holds what the tests read. Nobody has to explain that. But a name is a promise, too, and sometimes a program relies on it:

```trace python Which of these will be run?
from fnmatch import fnmatch

for name in ["check_can_match.py", "check_links.py", "doccheck.py", "run_checks.py"]:
    print(name, fnmatch(name, "check_*.py"))
> run_checks.py runs every file that this pattern finds. What would happen if it were called check_all.py?
```

**Break it.** Somebody new wants a tool that looks for dead links in a file. They find a good name for it. Create `check_links.py` in `kit`:

```python
import sys

from kitargs import expect

print("looking for links in", expect(sys.argv[1:], 1, "FILE")[0])
```

Then `.venv/Scripts/python run_checks.py`. It says `FAIL check_links.py (exit 1)`, and from now on nobody can commit anything.

```predict
question: Nothing is wrong in the file. What is the mistake, and whose is it?
choice: The newcomer should have read run_checks.py first
choice: The name has a meaning in this project, and that isn't written where a newcomer looks
answer: The name has a meaning in this project, and that isn't written where a newcomer looks
explain: It is written, in a comment in run_checks.py. But you read that only when it's too late. You can't ask of everybody to read every file before they begin. So this is a sentence for the guide, since it's surprising, it costs time, and no message explains it.
```

Delete `check_links.py` again.

## A guide on one page {#a-guide-on-one-page}

Now you have what a guide is made of. It's called `AGENTS.md` here, because many coding agents look for a file with this name and read it before they begin. It's for people as well. They need the same things.

```markdown file=kit/AGENTS.md
# Working on Kit

For whoever changes something here, person or agent. What Kit is, and how to start it: `README.md`.

### Commands

- `python run_checks.py` runs everything that has to be right. Git runs it before each commit.
- `python -m pytest -q tests/test_usage.py` runs one file of tests, while you work on it.
- `python whatis.py .` shows what's here already. Look before you write something new.

### Where things go

- A tool is one file in this folder. What two tools need is in `kitargs.py`.
- Its tests are in `tests/`, and the files that they read in `tests/data/`.
- A file called check_ and something is run before each commit, without arguments. No tool may be called that.

### Habits

- Make a new tool look like `whatis.py`: first a line that says what for, `expect` for the arguments, a `main`.
- Add it to `TOOLS` in `tests/test_usage.py`.
- What the caller did wrong: `fail(name + ": no such folder")`. Not: `raise ValueError("bad input")`.
- A commit says what it does: "Add uniq". Not: "changes", "fixed it".

### Boundaries

- Never: `git commit --no-verify`, or a changed test so that it passes.
- Ask first: a new package, a changed option of a tool, anything in `hooks/`.

### Words

- tool: a program that somebody calls with arguments. The other programs here belong to lessons.
- check: a program that says no with an exit status other than 0.
```

It has five parts, always the same:

- **Commands:** what do I type, and above all, how do I know that I'm finished?
- **Where things go:** which folder, which file?
- **Habits:** each with an example, and with what it isn't.
- **Boundaries:** what's forbidden, and what do I have to ask about first?
- **Words:** what do words mean here that could mean something else?

```predict
question: Which line of this guide could you delete today, because a check would notice?
choice: Add it to TOOLS in tests/test_usage.py
choice: What the caller did wrong: fail(...)
choice: Neither of them
answer: Neither of them
explain: If a new tool isn't in TOOLS, the tests don't ask about it, so no test fails. And the linter doesn't know that Kit wants fail there. In 03-13-01 the first one goes away, because then Kit finds its tools by itself. That's the best that can happen to a sentence in a guide, that it isn't needed any more.
```

How long may it be? An agent reads the guide at the beginning of each task, and people read it once. Both forget the 40th rule. So here's a simple rule for growing: **add a line only when somebody got it wrong**, and when you do, look for one that can go.

In `README.md`, under "Change something", add the line ``How we work here is in `AGENTS.md`.`` Then `git add .`, `git commit -m "Write down how to work on Kit"`.

```check
missing kit/check_links.py -- Delete check_links.py again.
run "cd kit; .venv/Scripts/python doccheck.py AGENTS.md" stdout="0 examples, 0 problems" -- Create AGENTS.md in kit. All files that it names should be there.
contains kit/README.md "`AGENTS.md`" -- The README should point to AGENTS.md, in backticks.
run "cd kit; git log --format=%s -3 -- AGENTS.md" stdout="Write down how to work on Kit" -- Commit it.
```

## A command that's gone {#a-command-thats-gone}

The commands are the most important part of the guide, and they get old first. Files are moved and renamed. Ledger's `backup.py` moved into `storage`, and `python backup.py` in `DATA.md` hasn't worked since.

Try it. In Kit's `AGENTS.md`, change `python run_checks.py` to `python run_check.py`. Then ask `doccheck`:

```
0 examples, 0 problems
```

It doesn't notice. `doccheck` looks at names that are alone between two backticks. This one is in the middle of a command.

```predict
question: Why doesn't doccheck simply run each command in the guide, as it does with the examples?
choice: It would take too long
choice: Some of them change something: a backup, a commit, data
answer: Some of them change something: a backup, a commit, data
explain: A README that starts a backup when it's checked would be a nasty surprise, and another one could delete something. So the check asks less. It doesn't ask "does it work?", only "is the program still there?". That can be asked of every command without any danger, and it finds the most common fault.
```

Leave the wrong name in the guide. In the next step you'll write what finds it.

## Your turn: what does a command need? {#what-does-a-command-need}

Put this into `doccheck.py`. Below `NAMED`:

```python
# A command in backticks that begins with python, such as `python count.py FILE`.
COMMAND = re.compile(r"`(python [^`\n]+)`")
```

Above `problems`:

```python
# The project's own files that a command needs: python -m ui.total needs ui/total.py.
def wanted(command):
    return []
```

And at the end of `problems`, in the function:

```python
    for command in COMMAND.findall(text):
        yield from (f"{name} isn't there, for {command}" for name in wanted(command) if not (folder / name).exists())
```

Now `wanted`. Fill in the table first, with a pencil:

| Command | It needs |
|---|---|
| `python run_checks.py` | `run_checks.py` |
| `python ../kit/done.py .` | `../kit/done.py` |
| `python uniq.py FILE --count` | `uniq.py`. What `FILE` is, only the reader knows |
| `python -m pytest -q tests/test_csv.py` | `tests/test_csv.py`. `pytest` is installed, so it isn't one of our files |
| `python -m storage.backup` | `storage/backup.py` |
| `python --version` | nothing |

How do you tell `pytest` from `storage.backup`? Both come after `-m`. But only one has a dot in it, and that stands for a folder.

To look at a word together with the one before it, Python has `pairwise`:

```trace python Each word, and the one before it
from itertools import pairwise

words = "python -m ui.total --month 2026-11".split()
for before, word in pairwise(words):
    print(before, "|", word)
> Five words, but how many lines? Which word never stands on the right?
```

```hints
nudge: Which words of the command are file names already? And which one has to be turned into a file name first?
concept: Go through the words. A word that ends in .py is needed as it is. A word right after -m that has a dot in it is a module in a folder: each dot becomes a /, and .py comes at the end. All others don't count.
shape: for before, word in pairwise(command.split()). In it: if word.endswith(".py") append it; elif before == "-m" and "." in word, append word.replace(".", "/") + ".py".
answer: In doccheck.py:
~~~python
def wanted(command):
    found = []
    for before, word in pairwise(command.split()):
        if word.endswith(".py"):
            found.append(word)
        elif before == "-m" and "." in word:
            found.append(word.replace(".", "/") + ".py")
    return found
~~~
At the top it needs from itertools import pairwise. With pairs you never have to ask for a word after the last one. With words[words.index("-m") + 1] you'd have to, and "python -m" alone would stop the program.
```

Then `.venv/Scripts/python doccheck.py AGENTS.md`:

```
run_check.py isn't there, for python run_check.py
0 examples, 1 problems
```

Put the name in the guide right again. So that this is asked before each commit, add to `run_checks.py`, below the line with `README.md`:

```python
COMMANDS.append([sys.executable, "doccheck.py", "AGENTS.md"])
```

`git add .`, `git commit -m "Notice commands that are no longer there"`.

```check
run "cd kit; .venv/Scripts/python -c \"from doccheck import wanted; print(' '.join(wanted('python run_checks.py') + wanted('python ../kit/done.py .') + wanted('python uniq.py FILE --count')))\"" stdout="run_checks.py ../kit/done.py uniq.py" -- A program is needed as it's written, and arguments such as FILE aren't files.
run "cd kit; .venv/Scripts/python -c \"from doccheck import wanted; print(' '.join(wanted('python -m storage.backup') + ['|'] + wanted('python -m a.b.c --all x.y') + ['|'] + wanted('python -m pytest -q tests/test_csv.py')))\"" stdout="storage/backup.py | a/b/c.py | tests/test_csv.py" -- After -m, a name with dots is a file in a folder. pytest is installed, and a file after it is needed.
run "cd kit; .venv/Scripts/python -c \"from doccheck import wanted; print(wanted('python --version'), wanted('python -m'), wanted('python -m ruff check .'))\"" stdout="[] [] []" -- Some commands need none of our files.
run "cd kit; .venv/Scripts/python -c \"import pathlib, tempfile, doccheck; p = pathlib.Path(tempfile.mkdtemp(), 'G.md'); p.write_text('Run \\x60python -m old.gone\\x60 now.', encoding='utf-8'); print(len(list(doccheck.problems(p))), 'old/gone.py' in str(list(doccheck.problems(p))))\"" stdout="1 True" -- problems should ask wanted about each command in backticks.
run "cd kit; .venv/Scripts/python doccheck.py AGENTS.md; .venv/Scripts/python doccheck.py README.md" stdout="0 examples, 0 problems" without="isn't there" -- Put the guide right again.
contains kit/run_checks.py "\"doccheck.py\", \"AGENTS.md\"" -- run_checks.py should check the guide too.
run "cd kit; git status --porcelain -- doccheck.py run_checks.py AGENTS.md; git log --format=%s -3 -- doccheck.py" stdout="Notice commands that are no longer there" without=".md" -- Commit it.
```

## Show it, don't describe it {#show-it}

Compare two ways of saying the same thing:

> Error messages should be helpful and user-friendly.

> What the caller did wrong: `fail(name + ": no such folder")`. Not: `raise ValueError("bad input")`.

Everybody agrees with the first one, and nobody does anything differently because of it. The second one can be copied. It also shows where the border is, since it has a **counter-example**: what would be wrong, although it looks reasonable.

```predict
question: You want to tell an agent how tests are written in Ledger. What helps most?
choice: "Write clean, meaningful tests with good coverage"
choice: "Do it as in tests/test_unit.py"
choice: Ten rules about tests
answer: "Do it as in tests/test_unit.py"
explain: One good file answers questions that you didn't even think of: how the names are formed, where the sample data comes from, how much one test asks. But the file has to be a good one, since its faults are copied as well. So choose the example with care. If you don't have a good one, make that first.
```

There's a danger in it, which you know from `doccheck`: the example can be moved. That's why its name is in backticks in the guide.

## Work that isn't finished {#work-that-isnt-finished}

A guide holds for all tasks. But if you stop in the middle of one, the next person needs something else, a **handoff note**. The next person is often you, on Monday, or an agent in a new conversation that knows nothing of the last one. For example:

~~~
### Handoff: dead links, 2026-12-28

Goal: doccheck also reports links to pages that are gone.
Done: it finds the links in a text (3 tests, committed).
Next: ask for each page, at most one try per page. Start in problems().
Surprise: some sites answer 403 to programs. That isn't a dead link.
Not checked: what happens without a network.
~~~

```predict
question: Which line is worth the most to the next person, because they can find it nowhere else?
choice: Done
choice: Surprise
answer: Surprise
explain: What's done, Git and the tests also show. But what you tried in vain, and what turned out differently, is only in your head. Without this line the next person falls into the same hole, and an agent even more so, because it begins from nothing each time.
```

The note differs from the guide in one more way: it has an end. When the work is done, delete it. What's worth keeping goes into a commit message, a decision, or as one line into the guide. Blockfall's `NEXT.md` is such a note: the plan for a preview that you haven't built yet. It begins to lie on the day when you do.

## Your turn: Ledger's guide {#ledgers-guide}

Write `ledger/AGENTS.md`, with the same five parts, each under `###`: **Commands, Where things go, Habits, Boundaries, Words**. At most 40 lines. Think of someone who knows Python well and Ledger not at all. What will they do wrong on the first day?

- Commands: how do they know that they're finished? What should they do before they try something that writes data?
- Where things go: three folders and one border. What says who may use whom?
- Habits: at least two, each with a file that shows it, and with a "Not:".
- Boundaries: at least one "Never" and one "Ask first".
- Words: `SPEC.md` has them already. Point there, and don't copy the table.
- In `done.toml`, a command `guide` lets `doccheck.py` check it. In the README's table, a row points to it.
- Commit with the message "Write down how to work on Ledger".

```hints
nudge: Look at the last commits, and at MODULES.md and SPEC.md. Which mistakes were made impossible there by a check? You don't need those. Which ones can still be made?
concept: Take the surprising things. Amounts are whole cents, never 12.5. A change to several tables goes through one place, all of it or none. Nobody edits data by hand. A new module needs a row in MODULES.md. For each, find the file that does it best, and name it.
shape: # Working on Ledger, one sentence for whom, then the five parts with a list in each. In done.toml, under [commands]: guide = "python ../kit/doccheck.py AGENTS.md". In the README: | How do we work here? | `AGENTS.md` |
answer: AGENTS.md:
~~~
# Working on Ledger

For whoever changes something here, person or agent. What Ledger is, and how to start it: `README.md`.

### Commands

- `python ../kit/done.py .` says if a change is finished. Git runs it before each commit.
- `python -m pytest -q tests/test_money.py` runs one file of tests, while you work on it.
- `python -m storage.backup` before you try anything that writes data.

### Where things go

- Rules about money and days: `domain/`. Reading and writing: `storage/`. What people see: `ui/`.
- Which of them may use what is in `architecture.toml`. Each new module needs a row in `MODULES.md`.
- Why it's like this: a new decision, like `DATA.md`. An old one is never changed.

### Habits

- Amounts are whole cents in a Money, as in `domain/money.py`. Not: `12.5`.
- A change to several tables goes through `storage/unit.py`, all of it or none, as in `storage/filing.py`.
- A test's name says the rule: `test_f5_2_a_month_with_no_transactions_reports_nothing`. Not: `test_report2`.

### Boundaries

- Never: edit a file in `data/` by hand, send data anywhere, or make a test weaker so that it passes.
- Ask first: a new package, a new column, a changed rule in `SPEC.md`.

### Words

- They're in `SPEC.md`, with the words that we don't use. `python vocab.py` looks for those.
~~~
In done.toml, under [commands]:
~~~
guide = "python ../kit/doccheck.py AGENTS.md"
~~~
In the README's table:
~~~
| How do we work here? | `AGENTS.md` |
~~~
Then git add AGENTS.md README.md done.toml, and git commit -m "Write down how to work on Ledger".
```

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, re; t = pathlib.Path('../ledger/AGENTS.md').read_text(encoding='utf-8'); s = dict(zip(*[iter(re.split(r'(?m)^#+ (.+)$', t)[1:])] * 2)); print([len(s.get(k, '').split()) >= 8 for k in ['Commands', 'Where things go', 'Habits', 'Boundaries', 'Words']], len(t.splitlines()) <= 40)\"" stdout="[True, True, True, True, True] True" -- The guide needs its five parts, and at most 40 lines.
run "cd kit; .venv/Scripts/python -c \"import pathlib, re, doccheck; t = pathlib.Path('../ledger/AGENTS.md').read_text(encoding='utf-8'); s = dict(zip(*[iter(re.split(r'(?m)^#+ (.+)$', t)[1:])] * 2)); h = s.get('Habits', ''); b = s.get('Boundaries', ''); print(h.count('Not:') >= 2, len(doccheck.NAMED.findall(h)) >= 2, 'Never' in b, 'Ask first' in b, 'done.py' in s.get('Commands', ''), 'SPEC.md' in s.get('Words', ''), '| transaction' in t)\"" stdout="True True True True True True False" -- Two habits with a file and a "Not:", a "Never", an "Ask first", done.py among the commands, and SPEC.md for the words instead of a copy.
run "cd ledger; .venv/Scripts/python ../kit/doccheck.py AGENTS.md" stdout="0 problems" without="isn't there" -- Every file and command in the guide should be there.
run "cd kit; .venv/Scripts/python -c \"import pathlib, tomllib; print('AGENTS.md' in tomllib.loads(pathlib.Path('../ledger/done.toml').read_text(encoding='utf-8'))['commands'].get('guide', ''), '\\x60AGENTS.md\\x60' in pathlib.Path('../ledger/README.md').read_text(encoding='utf-8'))\"" stdout="True True" -- done.toml should check the guide as "guide", and the README should point to it.
run "cd ledger; git status --porcelain -- AGENTS.md README.md done.toml; git log --format=%s -3 -- AGENTS.md" stdout="Write down how to work on Ledger" without=".toml" -- Commit it.
```

**What these checks establish, and what they don't.** They say that the guide has its parts, is short, and names nothing that's gone. They can't say if anybody follows it, or if the right things are in it. For that, give a small task to somebody who has only the guide, a friend or an agent, and look at what they did wrong. For each mistake, ask the three questions in order: can a check say it? Can an example show it? Only then: which sentence was missing?

```predict
question: Your agent writes amounts as 12.5 again and again, although the guide says "whole cents". Somebody suggests writing it in capitals, three times. What do you do instead?
explain: The sentence is there, and it doesn't work. Louder sentences rarely help, and next week there are five in capitals. Go one place up. First look at why it does that. Perhaps an old file still shows amounts with a point, and the agent copies it, since examples are stronger than sentences. Correct that file. Then let a check say it: Ledger refuses such amounts when they're stored (02-06-02), so let a test for the new code run before the agent may say "done". After that you can delete the sentence, or leave it as one quiet line with an example.
```

## What you can do now

- **Check, example, sentence, in this order.** What's only in your head isn't a convention.
- **Count before you claim** that "we always do it like this".
- **Names and folders are read first,** and sometimes by programs.
- **A guide has five parts and one page:** commands, places, habits, boundaries, words. It grows only by mistakes that were really made.
- **A handoff note** says what surprised you, and it's deleted when the work is done.

**Next:** 03-12-01. The strongest example is one that's made for copying: a template for a new tool in Kit, and one for Framework.
