---
title: "Documents That Stay True"
runtime: python
---

Open `README.md` in `kit`. It says that Kit has five tools: count, filter, hexdump, tree and csv.

When you wrote that, in 01-08-01, it was right. Since then you've written dozens more, and nobody told the README. It didn't become wrong through a mistake. It became wrong because you kept working.

That's the trouble with documents: code that's wrong gets noticed, and a sentence that's wrong just stands there. This lesson is about writing few documents, each for one question, and about letting the computer notice when one begins to lie.

**By the end you can:**

- Say which document answers which question, and leave out the rest (A).
- Tell a document about now from a record of then (A).
- Test a README and a docstring (A).
- Write a decision record and a runbook that somebody else can use (A).

**You need:** 03-02-01 (modules), 03-06-02 (`done.py`). You'll work in all five projects. Commands use the project's own Python where there is one, and otherwise Kit's.

## Five questions {#five-questions}

Somebody new opens Ledger's folder. It might be a friend, an agent, or you in two years. They don't want "documentation". They have questions, and they come in this order:

| Question | Document | Read by somebody who |
|---|---|---|
| What is this, and how do I start it? | README | has never seen it |
| Where is what? | Architecture overview | wants to change something |
| How do I call this? | Docstring | is writing code right now |
| Why is it like this? | Decision record | wants to change what looks odd |
| It's broken. What do I do? | Runbook | is in a hurry, perhaps at night |

If a sentence answers none of these, or answers it in the wrong place, nobody will find it. The reason for CSV files doesn't belong in the README, and how to start the program doesn't belong in a decision.

```predict
question: In Ledger's MODULES.md, near the end of the layers, there's a sentence about "the tkinter window to come". Is it right?
choice: Yes
choice: No, the window came long ago
answer: No, the window came long ago
explain: ui/window.py has been there since stage 2, and it's even in the table right above that sentence. layers.py checks that every module is in the table. Nobody checks the sentence. So the table is right, and the sentence isn't.
```

Put it right in `ledger/MODULES.md`: "The interface may use both." Commit with `git commit -am "The window has come"`.

```check
lacks ledger/MODULES.md "to come" -- In ledger, correct the sentence about the window in MODULES.md.
contains ledger/MODULES.md "The interface may use both" -- It should say: The interface may use both.
run "cd ledger; git log --format=%s -3 -- MODULES.md" stdout="The window has come" -- Commit it.
```

## Now, and then {#now-and-then}

`STORAGE.md` is out of date, too. It says that Ledger's data is one file, `budget.csv`, and that file has been gone for ages.

```predict
question: Should you correct STORAGE.md as well?
choice: Yes, what's wrong has to be corrected
choice: No, it says what was decided on that day, and why
answer: No, it says what was decided on that day, and why
explain: It begins with "Decided 2026-11-16". It isn't about today, it's a record. If you changed it, you'd lose the answer to "what did they know at the time?". When the decision changed, a new one was written: DATA.md begins with "Replaces STORAGE.md".
```

So there are two kinds of documents, and they age differently:

| | About now | About then |
|---|---|---|
| Examples | README, overview, docstring, runbook | Decision record, commit message |
| When things change | It has to change too | It stays, and a new one replaces it |
| What goes wrong | It lies | It isn't found |
| What helps | A check | Date, name, and a link to what replaced it |

For those on the left there's one rule that saves most of the work: **write down only what nobody can look up**. A list of all tools in the README will be wrong soon. "Each tool is a file in this folder, and its first line says what it's for" will still be right in a year. The folders and names are a document as well, the only one that's always true.

How would you find lies by computer? Names of files are a good start. This is how you'd pick them out of a text:

```trace python Which files are gone?
text = "Read `store.py` first. `total.py` prints the month, and `budget.csv` holds it."
files = {"store.py", "total.py", "transactions.csv"}

parts = text.split("`")
for name in parts[1::2]:
    print(name, name in files)
> Why does every second part lie between two backticks?
```

## A front door {#a-front-door}

Ledger has nine documents and no README. Whoever comes in stands in front of nine doors. Create `README.md` in `ledger`:

```markdown file=ledger/README.md
# Ledger

A household budget for two people who share a computer: what was spent, on what, and by whom.
It needs Python and nothing else.

### Start

`python -m ui.window` opens the window. That's all you need for every day.
`python -m ui.total` prints the spending by category. This checks the stored data:

    $ python -m storage.check_data
    0 problems

### Where to go on

| Question | Look here |
|---|---|
| What do the words mean, and which rules hold? | `SPEC.md` |
| Which file does what, and what may use what? | `MODULES.md` |
| Why is it built like this? | `DECISION.md`, `DATA.md` |
| Something's broken. What now? | `RUNBOOK.md` |
| Is my change finished? | `python ../kit/done.py .` |
```

It's short, and mostly it points to other places. That's its job. And it has an **example**: a command after a `$`, and below it what the command prints.

```predict
question: The README could also show what python -m ui.total prints. Why doesn't it?
choice: The output is too long
choice: It'll be different after the next entry
answer: It'll be different after the next entry
explain: An example has to hold as long as the program does what it should. The sum of the groceries changes each week, and nothing's wrong with that. "0 problems" has to be there always. If it isn't, you want to know.
```

(`RUNBOOK.md` doesn't exist yet. You'll see in a moment who notices.)

```check
contains ledger/README.md "    $ python -m storage.check_data" -- Create README.md in ledger, with the example indented by four spaces.
```

## Does it still tell the truth? {#does-it-still-tell-the-truth}

An example with its output is a test that somebody wrote without knowing it. It has an input and an expected result. So somebody can run it. Create `doccheck.py` in `kit`:

```python file=kit/doccheck.py
"""Does a README still tell the truth? Runs its examples, and looks for the files it names. python doccheck.py FILE"""

import pathlib
import re
import subprocess
import sys

from kitargs import expect

# A name in backticks that must be a file or a folder: `count.py`, `docs/`, `src/Framework.Core/`.
NAMED = re.compile(r"`([\w./-]+(?:\.(?:cs|csv|html|js|md|mmd|py|slnx|toml|txt)|/))`")


# The examples in a text, as (command, the lines it should print).
def examples(text):
    return []


# What a command prints in a folder. "python" is the Python that runs this program.
def output(command, folder):
    words = [sys.executable if word == "python" else word for word in command.split()]
    result = subprocess.run(words, cwd=folder, capture_output=True, text=True, encoding="utf-8", check=False)
    return [line.rstrip() for line in (result.stdout + result.stderr).splitlines()]


def problems(path):
    text, folder = path.read_text(encoding="utf-8"), path.parent
    for command, promised in examples(text):
        real = output(command, folder)
        if real != promised:
            yield "\n  ".join([f"$ {command} doesn't print what {path.name} says, but:", *real])
    yield from (f"{name} isn't there" for name in NAMED.findall(text) if not (folder / name).exists())


def main():
    path = pathlib.Path(expect(sys.argv[1:], 1, "FILE")[0])
    found, count = list(problems(path)), len(examples(path.read_text(encoding="utf-8")))
    print("\n".join([*found, f"{count} examples, {len(found)} problems"]))
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
```

It asks two things: do the examples print what's promised, and are the files there that the text names in backticks? The second one works already. In `kit`:

```
.venv/Scripts/python doccheck.py ../ledger/README.md
```

```
RUNBOOK.md isn't there
0 examples, 1 problems
```

```check
run "cd kit; .venv/Scripts/python doccheck.py ../ledger/README.md" stdout="examples" exit=1 -- Create doccheck.py in kit. It should notice that RUNBOOK.md isn't there.
```

## Your turn: find the examples {#find-the-examples}

It says "0 examples", because `examples(text)` is still empty. In a README, an example is indented by four spaces:

```
Start it:

    $ python a.py
    one
      two

    python b.py

    $ python c.py
    $ python d.py
```

Go through it with a pencil, line by line:

| Line | What it is |
|---|---|
| `Start it:` | text |
| `$ python a.py` | a command, so an example begins |
| `one`, then `two` | what it prints. Two of the six spaces before `two` belong to the output |
| the empty line | the end of this example |
| `python b.py` | indented, but without a `$`: no example |
| `$ python c.py` | a command that prints nothing |
| `$ python d.py` | the next one |

The answer: `[("python a.py", ["one", "  two"]), ("python c.py", []), ("python d.py", [])]`.

```hints
nudge: When you see an indented line without a $, what do you have to know to decide if it counts?
concept: Whether you're inside an example. A line with $ opens one. A line that isn't indented, such as an empty one, closes it. An indented line belongs to the last example, if one is open.
shape: found = [] and inside = False. For each line in text.splitlines(): if it starts with "    $ ", append (line[6:], []) and set inside to True; elif inside and it starts with four spaces, append line[4:] to found[-1][1]; else inside = False.
answer: In doccheck.py:
~~~python
def examples(text):
    found = []
    inside = False
    for line in text.splitlines():
        if line.startswith("    $ "):
            found.append((line[6:], []))
            inside = True
        elif inside and line.startswith("    "):
            found[-1][1].append(line[4:])
        else:
            inside = False
    return found
~~~
In tests/test_usage.py, add ("doccheck.py", 1) to TOOLS. Then git add doccheck.py tests/test_usage.py, and git commit -m "Check that a README tells the truth".
The slip to look for is strip() on the output lines. Then the two spaces before "two" are lost, and a table that's shifted counts as right.
```

```check
run "cd kit; .venv/Scripts/python -c \"from doccheck import examples; print(examples('Start it:\\n\\n    $ python a.py\\n    one\\n      two\\n\\n    python b.py\\n\\n    $ python c.py\\n    $ python d.py'))\"" stdout="[('python a.py', ['one', '  two']), ('python c.py', []), ('python d.py', [])]" -- It should find the three examples of the table, with their output.
run "cd kit; .venv/Scripts/python -c \"from doccheck import examples; print(examples('    not one\\n    $ x --y 1\\nText\\n    not output\\n'))\"" stdout="[('x --y 1', [])]" -- Text ends an example. What's indented after it doesn't belong to it.
run "cd kit; .venv/Scripts/python doccheck.py ../ledger/README.md" stdout="1 examples, 1 problems" exit=1 -- In Ledger's README it should find one example, and the missing RUNBOOK.md.
contains kit/tests/test_usage.py "\"doccheck.py\", 1" -- Add doccheck.py to TOOLS in tests/test_usage.py.
run "cd kit; git status --porcelain -- doccheck.py tests/test_usage.py; git log --format=%s -3 -- doccheck.py" stdout="Check that a README tells the truth" without="doccheck.py" -- Commit the tool with its line in the tests.
```

## Kit tells the truth again {#kit-tells-the-truth}

Now Kit's own README. Replace it:

```markdown file=kit/README.md
# Kit

Small command-line tools for looking at files and at projects, written while learning software
engineering. Each tool is one file in this folder, and its first line says what it's for.

### Start

The first time, make an environment in this folder:

    python -m venv .venv
    .venv/Scripts/python -m pip install -e . pytest==9.2.0 ruff==0.17.5

(On macOS and Linux it's `.venv/bin/python`.) From then on use that Python. Every tool says what it needs:

    $ python uniq.py --help
    usage: uniq.py FILE [--count] [--fold]

    $ python count.py samples/hello.txt
    bytes: 7
    lines: 1
    words: 1
    characters: 6
    graphemes: 6
    longest: 6

A mistake in how it's called goes to standard error, with exit status 1:

    $ python diff.py samples/hello.txt
    diff.py: expected 2 arguments, and got 1; usage: FILE_A FILE_B

### Change something

`python run_checks.py` runs every check, this file's examples included. Git runs it before each commit.
What all tools share is in `kitargs.py`. The tests are in `tests/`.
```

It names no list of tools. In exchange it shows three that stand for all. So that it stays true, `run_checks.py` has to ask. Add this below the other `COMMANDS.append` lines:

```python
COMMANDS.append([sys.executable, "doccheck.py", "README.md"])
```

**Break it.** In `uniq.py`, change the usage from `[--count]` to `[--counts]`, as somebody might who's tidying up. Then `.venv/Scripts/python doccheck.py README.md`:

```
$ python uniq.py --help doesn't print what README.md says, but:
  usage: uniq.py FILE [--counts] [--fold]
3 examples, 1 problems
```

```predict
question: The usage has changed, and the README is now "wrong". Who has to give way?
choice: The README, always
choice: You have to look: either the change was a mistake, or the README has to follow
answer: You have to look: either the change was a mistake, or the README has to follow
explain: The check only knows that the two disagree. Here the change was the mistake, since the option is still called --count. It's the same with every test. Red means "decide", and not "adapt the expected value".
```

Take it back with `git checkout uniq.py`, and commit the rest: `git add README.md run_checks.py`, `git commit -m "Write Kit's README anew, and check it"`.

```check
run "cd kit; .venv/Scripts/python doccheck.py README.md" stdout="3 examples, 0 problems" -- The three examples in Kit's README should be right.
contains kit/run_checks.py "\"doccheck.py\", \"README.md\"" -- run_checks.py should check the README.
run "cd kit; git status --porcelain -- uniq.py README.md run_checks.py; git log --format=%s -3 -- README.md" stdout="Write Kit's README anew, and check it" without=".py" -- Take the experiment back, and commit the README and run_checks.py.
```

## Beside the code {#beside-the-code}

How do you call `to_base` in `bases.py`? There's a comment above it. But a comment is only seen by those who have the file open. Python has a place for this, a string as the first thing in the function, its **docstring**. Editors show it when you type the name, and `help` prints it. Replace the comment in `bases.py`:

```python
def to_base(n, base):
    """Write a whole number, zero or more, in a base from 2 to 16.

    >>> to_base(255, 16)
    'ff'
    >>> to_base(10, 2)
    '1010'
    """
```

The lines with `>>>` look like a conversation with Python. They're examples again, and Python can check them by itself:

```
.venv/Scripts/python -m doctest bases.py
.venv/Scripts/python -m pydoc bases
```

(If the second one waits at the end of a page, press the space bar, and `q` to leave.)

The first one prints nothing, so everything's right. The second one makes a page out of it, a small **API document**. Nobody had to write that page, and nobody has to keep it up to date.

C# has the same with `/// <summary>`, and you've been writing that in Framework since 03-01-02.

```predict
question: Should every function in Kit get a docstring now?
choice: Yes, for completeness
choice: Only those that somebody calls from another file, and whose name doesn't say it all
answer: Only those that somebody calls from another file, and whose name doesn't say it all
explain: "to_base: converts to a base" costs three lines, and helps nobody. A docstring pays where the reader has questions that the name leaves open: which bases, is zero allowed, what comes back? If you have nothing to say on that, say nothing.
```

Add `COMMANDS.append([sys.executable, "-m", "doctest", "bases.py"])` to `run_checks.py`, and commit: `git commit -am "Show how to call to_base, with examples that run"`.

```check
run "cd kit; .venv/Scripts/python -c \"import bases, doctest; r = doctest.testmod(bases); print(r.attempted >= 2, r.failed)\"" stdout="True 0" -- to_base should have a docstring with two examples that are right.
run "cd kit; .venv/Scripts/python -c \"import run_checks; print(any('doctest' in c for c in run_checks.COMMANDS))\"" stdout="True" -- run_checks.py should run the doctest.
run "cd kit; git log --format=%s -3 -- bases.py" stdout="Show how to call to_base, with examples that run" -- Commit it.
```

## When it's broken {#when-its-broken}

A **runbook** is read by someone who's worried. So it has numbered steps, each with one command and with what you should see. No reasons, no history. Create it in `ledger`:

```markdown file=ledger/RUNBOOK.md
# When something's broken

For whoever is sitting in front of it, in this folder. Do the steps in order. Don't skip one.

### "data/.lock exists"

1. Close every window of Ledger, on this computer.
2. Try again. If the message is gone, you're finished.
3. Delete the file `.lock` in the folder data, and run `python -m storage.check_data`.
4. If it says `0 problems`, you're finished. If not, go on with the next part.

### check_data finds problems, or a total can't be right

1. Don't correct anything by hand. Keep a copy first, so that nothing gets lost: `cp -r data ../data-broken`
2. Look for the newest file in `../ledger-backups`. Its name has the date and the time.
3. Put it back, with that name: `python -m zipfile -e ../ledger-backups/NAME data`
4. Run `python -m storage.check_data`. It has to say `0 problems`.
5. Whatever was entered after the backup is in `../data-broken`. Enter it again, in the window.
```

Would you trust it? A runbook that nobody has tried is a guess. So hold a drill. First a backup, in `ledger`:

```
.venv/Scripts/python -m storage.backup
```

Now do some damage. In `data/transactions.csv`, change the category in the first row from 1 to 99, and save. Then forget that you know what's wrong. Go through the second part of the runbook step by step, and type only what's written there.

```predict
question: DATA.md says "run backup.py". The runbook and you use python -m storage.backup. Which is right today?
choice: DATA.md
choice: The runbook
answer: The runbook
explain: When DATA.md was written, backup.py lay at the top. It moved into storage in 03-02. As a record, DATA.md may stay as it is. If it were your runbook, you'd now stand there at night with a command that doesn't work. That's why the drill is part of it, and not an extra.
```

At the end it says `0 problems`. Delete `../data-broken`. Then let `done.py` watch over the README. In `ledger/done.toml`, under `[commands]`:

```toml
readme = "python ../kit/doccheck.py README.md"
```

Commit: `git add README.md RUNBOOK.md done.toml`, `git commit -m "Give Ledger a front door and a runbook"`.

```check
run "cd ledger; .venv/Scripts/python -m storage.check_data" stdout="0 problems" -- After the drill, the data should be whole again.
run "cd ledger; git status --porcelain -- data; .venv/Scripts/python ../kit/doccheck.py README.md" stdout="1 examples, 0 problems" without="transactions" -- The data should be as it was, and the README should be right.
contains ledger/done.toml "doccheck.py README.md" -- done.toml should check the README.
run "cd ledger; git log --format=%s -3 -- RUNBOOK.md" stdout="Give Ledger a front door and a runbook" -- Commit README.md, RUNBOOK.md and done.toml.
```

## Drawings, each for one question {#drawings}

For the overview, a drawing often says more than a page. But the usual one, with everything in it, says nothing. You've drawn several since 03-05-02. Each answers one question:

| Drawing | Question | Ours |
|---|---|---|
| Context (C4, level 1) | Who uses it, and what does it talk to? | Ledger: two people, and the bank's files |
| Containers (C4, level 2) | Which programs run, and where's the data? | Ledger: one window, one folder |
| Components (C4, level 3) | What are its parts, and who uses whom? | the layers in `architecture.toml` |
| Sequence | In which order do they talk? | `docs/request.mmd` in Framework |
| States | What can happen to one thing? | `docs/issue.mmd` in Board |
| Entities (ER) | What do we store, and what refers to what? | seen in 02-08-02, but not in the project |

**C4** is Simon Brown's name for looking at a system from four distances, like a map that you zoom into. The fourth level is the code itself, and nobody needs to draw that.

The best drawing is one that nobody draws. Ledger's components are in `architecture.toml`, and `archcheck` makes sure that it's true. So this can't go out of date:

```trace python A drawing that can't lie
parts = {
    "domain": [],
    "storage": ["domain"],
    "ui": ["domain", "storage"],
}

print("flowchart TD")
for part, others in parts.items():
    for other in others:
        print(f"    {part} --> {other}")
> What do you have to change in the drawing if ui may no longer use storage?
```

The last one you write by hand. In 02-08-02 it was a picture made of characters. As a list of lines it can be drawn, and Git shows what changes in it:

```text file=ledger/docs/data.mmd
erDiagram
    accounts ||--o{ transactions : "paid from"
    categories ||--o{ transactions : "spent on"
    transactions ||--o{ transaction_tags : has
    tags ||--o{ transaction_tags : "used in"
    transactions {
        int id PK
        date date
        int account_id FK
        int category_id FK
        int cents
    }
```

`||--o{` is what was `1 ──<` there: "one, to any number". (GitHub and VS Code draw such files.)

```predict
question: Read the first line aloud, from left to right. What does it say?
choice: One account has any number of transactions, and each transaction belongs to exactly one account
choice: Each account has exactly one transaction
answer: One account has any number of transactions, and each transaction belongs to exactly one account
explain: The two strokes stand next to accounts, so on that side there's exactly one. The circle and the fork stand next to transactions: none, one or many. And transaction_tags is there because a transaction may have several tags and a tag several transactions. You know that from 02-02-02.
```

Commit it: `git add docs`, `git commit -m "Draw what Ledger stores"`.

```check
contains ledger/docs/data.mmd "accounts ||--o{ transactions" -- Create docs/data.mmd in ledger.
run "cd ledger; git log --format=%s -3 -- docs/data.mmd" stdout="Draw what Ledger stores" -- Commit it.
```

## Your turn: three doors and a reason {#three-doors-and-a-reason}

Framework, Board and Blockfall have no README yet, and Framework has a decision that isn't written anywhere: *why does it have no network?* You've known the reason since 03-01-02.

- `README.md` in `framework`, `board` and `blockfall`: what it is, how to start or test it, and where things are. At most 30 lines each. Look at the folders before you write, and try what you promise.
- `framework/docs/decisions/0001-in-memory-first.md`, with the parts that `DECISION.md` in Ledger has: **Context, Options considered, Decision, Consequences, Revisit when**, each under `###`. Also a date and a name.
- Among the consequences there's at least one that you *don't* like. Without that, it's an advertisement.
- `doccheck.py` finds no problem in any of the three.
- Commit in each project.

```hints
nudge: Don't begin with writing. Go into the folder and ask the five questions as if you'd never seen it. What did you have to look up?
concept: For the README, answer only the first two questions, and point to other files for the rest. For the decision, think back: what else could Framework have begun with? What did you get for it, what can't you do today, and what would make you think again?
shape: README: # Name, two sentences, ### Start with the commands, ### Where things are with one line for each folder, in backticks. Decision: # 1. Requests in memory first, no network, then Decided, date, by whom, and the five parts.
answer: framework/README.md:
~~~
# Framework

A small web framework in C#, built to learn how one works. An application is made of handlers:
each gets a request and returns a response. There's no network yet, so requests are typed as lines.

### Start

You need the .NET 10 SDK. In this folder:

    dotnet test
    dotnet run --project samples/Framework.Demo

Then type `GET /`. The demo in `samples/Framework.Demo/Program.cs` shows how the parts are joined.

### Where things are

- `src/Framework.Core/`: requests, responses and what a handler is. It knows none of the others.
- `src/Framework.Routing/`: which handler answers which path.
- `src/Framework.Middleware/`: steps that a request meets on the way.
- `src/Framework.Hosting/`: where requests come from. The network will come in here.
- Who may use whom is in `tests/Framework.Architecture.Tests/ReferenceTests.cs`, and it's checked.

### Why, and what's missing

Decisions are in `docs/decisions/`, and what we owe is in `DEBT.md`.
~~~
framework/docs/decisions/0001-in-memory-first.md:
~~~
# 1. Requests in memory first, no network

Decided 2026-12-28, by Sam.

### Context

A web framework answers requests that come over a network. But reading bytes from a socket and deciding who answers are two different things, and we're building the second one first. Tests that need a network are slow, and fail for reasons of their own.

### Options considered

- Start with a server from .NET's library: real pages on the first day; every handler would soon know that server's types.
- Start with sockets of our own: we'd learn a lot about bytes, and nothing about handlers for weeks.
- Start with Request and Response as plain objects: nothing to see in a browser for a long time.

### Decision

Core has Request and Response as plain objects. Where they come from is behind ITransport, in Hosting. For now that's lines typed in a terminal.

### Consequences

- All tests run in memory, in about a second.
- Nobody can open the demo in a browser.
- What only shows on a network, such as slow visitors, isn't tested. DEBT.md has one such case.

### Revisit when

- Board wants to show its first page in a browser.
~~~
board/README.md:
~~~
# Board

An issue tracker for a small team, built to learn how to design a system. So far it has the rules
and a way to keep the data, but no pages: nothing to open yet.

### Start

You need the .NET 10 SDK. In this folder: `dotnet test`

### Where things are

- `src/Board.Domain/`: the rules about issues and people. It knows no other project.
- `src/Board.Storage/`: keeps them.
- `OWNERS.md`: who decides about which fact.
- `docs/`: diagrams, such as how closing an issue will go.
~~~
blockfall/README.md:
~~~
# Blockfall

A game of falling blocks that runs in a browser, without anything to install.

### Start

Open `index.html`. The arrows move, x turns, c holds. For the tests, open `tests.html` and `replay.html`.

### Where things are

- `rules.js`: what's allowed, without a page or a clock. `states.js` and `play.js` build on it.
- `game.js`: keys, clock and drawing.
- `SCORING.md`, `SAVE-FORMAT.md` and `PLAN.md`: what was decided, and why.
~~~
In each of the three: git add ., and git commit -m "Say what this is, and where things are".
```

```check
run "cd kit; .venv/Scripts/python doccheck.py ../framework/README.md; .venv/Scripts/python doccheck.py ../board/README.md; .venv/Scripts/python doccheck.py ../blockfall/README.md" stdout="0 problems" without="isn't there" -- Every file that the three READMEs name should be there.
run "cd kit; .venv/Scripts/python -c \"import pathlib; print([(p, len(t.splitlines()) <= 30, t.count('\\x60') >= 4, w in t) for p, w in [('framework', 'dotnet test'), ('board', 'dotnet test'), ('blockfall', 'index.html')] for t in [pathlib.Path('..', p, 'README.md').read_text(encoding='utf-8')]])\"" stdout="[('framework', True, True, True), ('board', True, True, True), ('blockfall', True, True, True)]" -- Each README has at most 30 lines, says how to start or test, and names at least two places in backticks.
run "cd kit; .venv/Scripts/python -c \"import pathlib, re; t = pathlib.Path('../framework/docs/decisions/0001-in-memory-first.md').read_text(encoding='utf-8'); s = dict(zip(*[iter(re.split(r'(?m)^#+ (.+)$', t)[1:])] * 2)); print([len(s.get(k, '').split()) >= 8 for k in ['Context', 'Options considered', 'Decision', 'Consequences', 'Revisit when']], bool(re.search(r'\\d{4}-\\d\\d-\\d\\d', t)))\"" stdout="[True, True, True, True, True] True" -- The decision needs its five parts, each with at least a sentence, and a date.
run "cd kit; .venv/Scripts/python -c \"import subprocess; print([subprocess.run(['git', '-C', '../' + p, 'status', '--porcelain', '--', 'README.md', 'docs'], capture_output=True, text=True).stdout for p in ['framework', 'board', 'blockfall']], [subprocess.run(['git', '-C', '../' + p, 'ls-files', 'README.md'], capture_output=True, text=True).stdout.strip() for p in ['framework', 'board', 'blockfall']])\"" stdout="['', '', ''] ['README.md', 'README.md', 'README.md']" -- Commit in all three projects.
```

**What these checks establish, and what they don't.** They look if the files are there, if the parts have something in them, and if the names in backticks are right. They can't read. A README can pass them all and still help nobody. For that there's only one test: give it to someone who doesn't know the project, watch what they do, and **don't say anything**. Where they stop, a sentence is missing.

```predict
question: You ask an agent to "write documentation for this project". You get 14 files, 2,000 lines, well worded. What's wrong with it, and how would you ask instead?
explain: Most of it repeats in words what the code says anyway, so from now on every change has to be made twice, and after a few weeks half of it lies. It also can't contain the best part: why you decided something, because the agent wasn't there. It will invent a reason that sounds good. Ask for documents with one question each: "Write a README of at most 30 lines for someone who's never seen this. Every command in it must be one that you've run, with its output. Name no list that a folder already shows. For decisions, ask me for the reasons. Don't invent any." And doccheck then tells you if the commands are true.
```

## What you can do now

- **One document, one question, one reader.** README, overview, docstring, decision, runbook.
- **What's about now has to be checked. What's about then is never changed,** only replaced.
- **An example with its output is a test.** So run it.
- **Write down only what nobody can look up,** above all the reasons.
- **A runbook counts only after a drill.**

**Next:** 03-11-02. Now the documents are for someone who wants to work here: which commands, which habits, which borders, and which words.
