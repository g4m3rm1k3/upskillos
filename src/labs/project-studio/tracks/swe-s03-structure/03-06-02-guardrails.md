---
title: "Guardrails"
runtime: python
---

"It's done." You've said it, and agents say it all day. What did you run before you said it?

Ledger has tests, `layers.py`, `check_data`, and since the last lesson `archcheck`. That's four commands in two folders. Forget one, and "done" means "probably". A fifth will come today, and a sixth.

A guardrail beside a road doesn't ask whether you're a good driver. It's there on every metre, for the one moment when you look away. In this lesson you collect your guards behind one command that answers yes or no, and add four new ones that watch for what tests don't.

**By the end you can:**

- Write down what "done" means for a project, and let a program ask for all of it (A).
- Limit the size of a change, and of a function, and explain where the limits come from (A).
- Use a type checker, a linter rule and a golden file, and say what each finds that the others miss (A).
- Make a project refuse a commit that isn't done (A).

**You need:** 03-06-01 (`archcheck`, allowlists, exit codes) and 01-08-04 (hooks). Commands run inside the project that is named.

## Four things to remember {#four-things-to-remember}

Say you're careful, and remember each check 95 times out of 100. What are the chances that you remember all of them?

```trace python Remembering all of them
each = 0.95
chance = 1.0

for checks in range(1, 13):
    chance = chance * each       # this one too, on top of all the others
    if checks in (1, 4, 8, 12):
        print(checks, "checks:", round(100 * chance), "%")
> How often do you have to remember each check, so that all 12 are done 95 times out of 100?
```

The chances are multiplied, because the second check only helps you if you've done the first one as well. With four checks, about every fifth "done" is wrong, and that's for a careful person. More care isn't the answer. The answer is to have **one** thing to remember, and then none.

```predict
question: You add an eighth check, a good one, to a list that people work through by hand. What happens to the chance that everything has been checked?
choice: It goes up
choice: It goes down
answer: It goes down
explain: There's one more thing to forget, from 70% to 66% with eight instead of seven. Every new guard makes a list for people worse, and a program that runs the list better. That's why the program comes first today, and the new guards after it.
```

## What done means {#what-done-means}

The rules are data again, and belong to the project. Create `ledger/done.toml`:

```toml file=ledger/done.toml
# What "done" means for Ledger. Kit asks: python ../kit/done.py .

[commands]
tests = "python -m pytest -q"
modules = "python layers.py"
imports = "python ../kit/archcheck.py ."
data = "python -m storage.check_data"
```

This is a **definition of done**. Teams often have one on a wall. Here each line is a command, and it says no by ending with anything but 0. You can hand this file to a colleague or an agent, and there's nothing left to interpret.

```check
run "cd kit; .venv/Scripts/python -c \"import tomllib; print(list(tomllib.load(open('../ledger/done.toml', 'rb'))['commands']))\"" stdout="'tests', 'modules', 'imports', 'data'" -- done.toml should name the four commands.
```

## Ask them all {#ask-them-all}

The program that asks belongs to Kit. It gets a folder, reads `done.toml` there, and runs each command in that folder:

```python file=kit/done.py
"""Is it done? Ask every guard in a project's done.toml, and say yes or no."""

import pathlib
import subprocess
import sys
import tomllib


# Run the project's commands in its folder. A command says no by ending with
# anything but 0. "python" is the project's own Python, if it has one.
def commands(folder, rules):
    own = [path for path in (folder / ".venv/Scripts/python.exe", folder / ".venv/bin/python") if path.exists()]
    python = str(own[0].absolute()) if own else sys.executable
    for name, command in rules.get("commands", {}).items():
        words = [python if word == "python" else word for word in command.split()]
        result = subprocess.run(words, cwd=folder, capture_output=True, text=True, check=False)
        yield name, "" if result.returncode == 0 else (result.stdout + result.stderr).strip()


def main():
    folder = pathlib.Path(sys.argv[1])
    rules = tomllib.loads((folder / "done.toml").read_text(encoding="utf-8"))
    answers = list(commands(folder, rules))
    for name, problem in answers:
        print(f"no   {name}\n{problem}" if problem else f"yes  {name}")
    refused = [name for name, problem in answers if problem]
    if refused or not answers:
        sys.exit(f"not done: {', '.join(refused) or 'done.toml asks for nothing'}")
    print("done")


if __name__ == "__main__":
    main()
```

Two decisions are hidden in here. It runs all commands even if the first one fails, so that you see everything that's wrong in one go. And `not answers` is the question from last time: what does the check say if it had nothing to check?

```check
run "cd kit; .venv/Scripts/python done.py ../ledger" stdout="yes  imports" -- done.py should ask all of Ledger's commands, and each should say yes.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()); go = lambda t: ((d / 'done.toml').write_text(t), subprocess.run([sys.executable, 'done.py', str(d)], capture_output=True, text=True))[1]; e = chr(34); a = go(''); b = go('[commands]\\na = ' + e + 'python -c 1/0' + e + '\\nb = ' + e + 'python -c 1' + e); print(a.returncode, b.returncode, 'no   a' in b.stdout, 'yes  b' in b.stdout, 'ZeroDivisionError' in b.stdout, b.stderr.strip())\"" stdout="1 1 True True True not done: a" -- done.py should ask the others when one says no, show why, and refuse an empty done.toml.
```

## One no is enough {#one-no-is-enough}

**Break it.** Put `import os` at the top of `ledger/domain/money.py` again, and ask, in `ledger`:

```
../kit/.venv/Scripts/python ../kit/done.py .
```

```
yes  tests
yes  modules
no   imports
domain/money.py:1 imports os, and domain may not
1 problem
yes  data
not done: imports
```

```predict
question: The tests pass, all 185 of them. Why isn't that enough?
choice: There are too few tests
choice: The tests ask if it works, and this is about something else
answer: The tests ask if it works, and this is about something else
explain: The program does what it should, with os or without. The guards ask different questions: does it work, is it built as we agreed, is the data in order? No number of tests would have found this line.
```

Take the line out again. The answer for whoever reads the output, a person or an agent, is in the last line, and the reason is right above it. A guard that only says "failed" gets worked around. One that says what's wrong gets the fault repaired.

```check
lacks ledger/domain/money.py "import os" -- Take import os out of money.py again.
run "cd kit; .venv/Scripts/python done.py ../ledger" stdout="done" without="not done" -- Ledger should be done again.
```

## A fault without a run {#a-fault-without-a-run}

A test finds a fault in the code that it runs. What about a line that no test reaches? In C# the compiler would look at it, and complain if a name doesn't exist. Python has no compiler that does this, but it has programs that do the same: **type checkers**. Install one in `ledger`:

```
.venv/Scripts/python -m pip install mypy==2.5.0
```

It can only compare with what it's told. So tell it something, in `storage/filing.py`. Import `BankRow`, and say what `as_transaction` gets and returns:

```python
from storage.bank import BankRow
```

```python
def as_transaction(row: BankRow, new_id: int, account_id: str, category_id: str) -> dict[str, str]:
```

Now make a slip: write `row.descripton` in the function. Don't run Ledger, only the checker:

```
.venv/Scripts/python -m mypy domain storage ui
```

```
storage\filing.py:27: error: "BankRow" has no attribute "descripton"; maybe "description"?  [attr-defined]
```

```predict
question: Would mypy have found the same slip before you wrote "row: BankRow"?
choice: Yes, it can see that only BankRows are passed
choice: No, it doesn't know what row is
answer: No, it doesn't know what row is
explain: Without a type, row could be anything, and anything might have a descripton. mypy leaves functions without annotations alone. So you can begin with the functions that matter, and every annotation makes it see a little more.
```

Put `description` right, and give the new guard a line in `done.toml`:

```toml
types = "python -m mypy domain storage ui"
```

```check
contains ledger/storage/filing.py "def as_transaction(row: BankRow, new_id: int" -- as_transaction should say what it gets.
contains ledger/done.toml "types = " -- done.toml should ask for the types too.
run "cd kit; .venv/Scripts/python done.py ../ledger" stdout="yes  types" -- With the slip put right, all of Ledger's guards should say yes.
```

## A change that can be read {#a-change-that-can-be-read}

The next guard is about people. Before a change goes in, somebody should read it. How large may it be?

Do the sum. Reading a changed line with care, and asking yourself what it could break, takes about ten seconds. After an hour nobody pays attention any more. That's 3600 ÷ 10, or 360 lines. Beyond that, a review turns into scrolling. The limit isn't a law, but it's of the right size, and many teams have ended up near 400.

An agent can produce 3,000 lines in a few minutes. It's no trouble for the agent, and it's a whole day for the reader, who will say "looks good" after ten minutes. So this limit is worth more today than it was.

Git counts for you. `git diff --cached --numstat` lists what's staged, with the lines added, the lines deleted and the file, separated by tabs. For a file that isn't text, there's a `-` in place of a number:

```
12      3       domain/money.py
-       -       icon.png
```

`done.py` gets a second kind of question. The counting is missing for now:

```python file=kit/done.py
"""Is it done? Ask every guard in a project's done.toml, and say yes or no."""

import pathlib
import subprocess
import sys
import tomllib


# Run the project's commands in its folder. A command says no by ending with
# anything but 0. "python" is the project's own Python, if it has one.
def commands(folder, rules):
    own = [path for path in (folder / ".venv/Scripts/python.exe", folder / ".venv/bin/python") if path.exists()]
    python = str(own[0].absolute()) if own else sys.executable
    for name, command in rules.get("commands", {}).items():
        words = [python if word == "python" else word for word in command.split()]
        result = subprocess.run(words, cwd=folder, capture_output=True, text=True, check=False)
        yield name, "" if result.returncode == 0 else (result.stdout + result.stderr).strip()


# How many lines a change touches, from the output of git diff --numstat.
def changed_lines(numstat):
    return 0


# Is what's staged small enough to be read with care?
def size(folder, rules):
    limit = rules.get("limits", {}).get("staged_lines")
    if limit is not None:
        diff = subprocess.run(["git", "diff", "--cached", "--numstat"], cwd=folder, capture_output=True, text=True, check=True)
        lines = changed_lines(diff.stdout)
        yield "size", f"{lines} lines are staged, and the limit is {limit}" if lines > limit else ""


def main():
    folder = pathlib.Path(sys.argv[1])
    rules = tomllib.loads((folder / "done.toml").read_text(encoding="utf-8"))
    answers = [answer for ask in (commands, size) for answer in ask(folder, rules)]
    for name, problem in answers:
        print(f"no   {name}\n{problem}" if problem else f"yes  {name}")
    refused = [name for name, problem in answers if problem]
    if refused or not answers:
        sys.exit(f"not done: {', '.join(refused) or 'done.toml asks for nothing'}")
    print("done")


if __name__ == "__main__":
    main()
```

```predict
question: Why does size look at what is staged, and not at everything that has changed in the folder?
choice: What's staged is what the next commit will contain
choice: Staged files are quicker to read
answer: What's staged is what the next commit will contain
explain: The commit is what gets reviewed. If you've changed 900 lines in three separate matters, stage one matter at a time, and each commit can be read by itself. The guard pushes you towards what you should do anyway.
```

```check
run "cd kit; .venv/Scripts/python -c \"import done; print(done.changed_lines('3\\t1\\ta.py\\n'), [f.__name__ for f in (done.commands, done.size)])\"" stdout="0 ['commands', 'size']" -- done.py should have size, and a changed_lines that doesn't count yet.
```

## What counts as a line {#what-counts-as-a-line}

Say what's right before you write it. Create `kit/tests/test_done.py`:

```python file=kit/tests/test_done.py
import pytest

import done


@pytest.mark.parametrize(("numstat", "lines"), [
    ("", 0),
    ("3\t1\tdomain/money.py\n", 4),
    ("3\t1\ta.py\n0\t20\tb.py\n", 24),
    ("-\t-\ticon.png\n2\t0\ta.py\n", 2),
    ("1\t0\tnotes from 2026.txt\n", 1),
])
def test_added_and_deleted_lines_are_counted_together(numstat, lines):
    assert done.changed_lines(numstat) == lines
```

A deleted line counts too. It has to be read just as well: was it really not needed?

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_done.py" exit=1 stdout="4 failed, 1 passed" -- Four cases should fail for now, because nothing is counted yet.
```

## Your turn: count the lines {#count-the-lines}

Write `changed_lines(numstat)` in `done.py`. Go through a text of three lines by hand first, where `→` is a tab:

| Line | Added | Deleted | Total so far |
|---|---|---|---|
| `3→1→a.py` | 3 | 1 | 4 |
| `-→-→icon.png` | not text | not text | 4 |
| `1→0→notes from 2026.txt` | 1 | 0 | 5 |

The last name has spaces in it, and a number. What do you split the line at, so that this does no harm? `text.split("\t")` cuts at tabs only.

```hints
nudge: What changes from row to row in your table? That's the one thing to keep between the lines.
concept: Start a total at 0. Take the text line by line, take each line apart at its tabs, and add the first two pieces to the total, unless they're dashes.
shape: for line in numstat.splitlines(): then added, deleted, _ = line.split("\t", 2). The 2 means "cut twice at most", so whatever is in the name stays in one piece. If added isn't "-", add int(added) + int(deleted).
answer: In done.py, the body of changed_lines:
~~~python
    total = 0
    for line in numstat.splitlines():
        added, deleted, _ = line.split("\t", 2)
        if added != "-":
            total += int(added) + int(deleted)
    return total
~~~
The slips to look for: int("-") stops the program at the first picture somebody commits, and split() without "\t" cuts names with spaces into pieces.
```

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_done.py" stdout="5 passed" without="failed" -- All five cases should be counted right.
```

## Words a file may not use {#words-a-file-may-not-use}

`play.js` in Blockfall begins with a promise: "nothing here draws, reads keys, keeps time or saves, so the tests page can make a Game and try it". It's a comment, and comments don't stop anyone.

A rule about how code may be written, checked by reading and not by running it, is a **lint rule**. This one is simple: in some files, some words mustn't appear. Give `done.py` its third question. New are `import re`, the function `forbidden`, and its name in `main`:

```python file=kit/done.py
"""Is it done? Ask every guard in a project's done.toml, and say yes or no."""

import pathlib
import re
import subprocess
import sys
import tomllib


# Run the project's commands in its folder. A command says no by ending with
# anything but 0. "python" is the project's own Python, if it has one.
def commands(folder, rules):
    own = [path for path in (folder / ".venv/Scripts/python.exe", folder / ".venv/bin/python") if path.exists()]
    python = str(own[0].absolute()) if own else sys.executable
    for name, command in rules.get("commands", {}).items():
        words = [python if word == "python" else word for word in command.split()]
        result = subprocess.run(words, cwd=folder, capture_output=True, text=True, check=False)
        yield name, "" if result.returncode == 0 else (result.stdout + result.stderr).strip()


# How many lines a change touches, from the output of git diff --numstat.
def changed_lines(numstat):
    total = 0
    for line in numstat.splitlines():
        added, deleted, _ = line.split("\t", 2)
        if added != "-":
            total += int(added) + int(deleted)
    return total


# Is what's staged small enough to be read with care?
def size(folder, rules):
    limit = rules.get("limits", {}).get("staged_lines")
    if limit is not None:
        diff = subprocess.run(["git", "diff", "--cached", "--numstat"], cwd=folder, capture_output=True, text=True, check=True)
        lines = changed_lines(diff.stdout)
        yield "size", f"{lines} lines are staged, and the limit is {limit}" if lines > limit else ""


# Words that some files may not use, looked for outside of // comments.
def forbidden(folder, rules):
    for rule in rules.get("forbidden", []):
        for name in rule["files"]:
            code = re.sub(r"//.*", "", (folder / name).read_text(encoding="utf-8"))
            found = sorted(set(re.findall(r"\w+", code)) & set(rule["words"]))
            yield name, f"uses {', '.join(found)}: {rule['why']}" if found else ""


def main():
    folder = pathlib.Path(sys.argv[1])
    rules = tomllib.loads((folder / "done.toml").read_text(encoding="utf-8"))
    answers = [answer for ask in (commands, size, forbidden) for answer in ask(folder, rules)]
    for name, problem in answers:
        print(f"no   {name}\n{problem}" if problem else f"yes  {name}")
    refused = [name for name, problem in answers if problem]
    if refused or not answers:
        sys.exit(f"not done: {', '.join(refused) or 'done.toml asks for nothing'}")
    print("done")


if __name__ == "__main__":
    main()
```

```predict
question: In the last lesson you learned to list what's allowed. This rule lists what is forbidden. What speaks for it here?
choice: A forbidden list is always safer
choice: Nearly every word in a JavaScript file is a name the file made up itself, so a list of allowed words would never be finished
answer: Nearly every word in a JavaScript file is a name the file made up itself, so a list of allowed words would never be finished
explain: It's the weaker kind of list, and its mistakes are quiet: indexedDB isn't on it. So it's good to know that there's a second guard. The tests page loads these files without game.js, and most of what needs the real page fails there.
```

```check
run "cd kit; .venv/Scripts/python -c \"import done, pathlib, tempfile; d = pathlib.Path(tempfile.mkdtemp()); (d / 'a.js').write_text('// the window\\nconst windows = 1;'); (d / 'b.js').write_text('window.alert(1)'); print(list(done.forbidden(d, {'forbidden': [{'files': ['a.js', 'b.js'], 'words': ['alert', 'window'], 'why': 'no page'}]})))\"" stdout="[('a.js', ''), ('b.js', 'uses alert, window: no page')]" -- forbidden should find whole words in the code, and leave comments alone.
```

## Blockfall keeps its promise {#blockfall-keeps-its-promise}

Create `blockfall/done.toml`:

```toml file=blockfall/done.toml
# What "done" means for Blockfall. Kit asks: python ../kit/done.py ../blockfall

[[forbidden]]
files = ["contracts.js", "play.js", "rules.js", "save.js", "states.js"]
words = ["document", "window", "localStorage", "canvas", "alert", "setInterval", "setTimeout", "requestAnimationFrame"]
why = "the rules must run without a page"
```

Run it in `kit`, with `.venv/Scripts/python done.py ../blockfall`. All five say yes, so the promise was kept so far. Try it out: add `alert("game over");` at the end of `states.js`, run it again, and take the line out.

Then commit in `blockfall`:

```
git add done.toml
git commit -m "Write down that the rules never touch the page"
```

```check
run "cd kit; .venv/Scripts/python done.py ../blockfall" stdout="yes  states.js" without="no   " -- All five files should keep to the rule.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../blockfall'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); print('done.toml' in git('ls-files').stdout, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit done.toml in Blockfall, with nothing left over.
```

## Ways through a function {#ways-through-a-function}

A function can be too large as well, and lines aren't the best measure. What makes it hard is the number of ways through it:

```trace python Every if doubles the ways
ways = [""]

for number in range(1, 5):
    longer = []
    for way in ways:
        longer.append(way + "Y")      # the next if says yes
        longer.append(way + "N")      # the next if says no
    ways = longer
    print(number, "ifs:", len(ways), "ways")

print(ways[:6])
> How many ways are there with ten ifs, one after another? You needn't run it.
```

You can't test a thousand ways, and you can't keep them in your head either. But you can try each decision by itself: one run to begin with, and then one more for each `if`, in which only that one goes the other way. For ten ifs that's 11 tests. This number, the decisions plus 1, is the function's **cyclomatic complexity**. Thomas McCabe, who came up with it in 1976, suggested 10 as the limit.

Ruff knows the rule, under the name C901. In `kit/pyproject.toml`, add this above `[tool.ruff.lint.per-file-ignores]`:

```toml
[tool.ruff.lint]
extend-select = ["C901"]  # functions with too many ways through them

[tool.ruff.lint.mccabe]
max-complexity = 10
```

Kit's own functions are all within the limit. In an older project some wouldn't be. Then don't rewrite them all, and don't give up the limit either. Write down each old offender with the number it has now. It may go down and never up, and new code gets the real limit. That's called a **ratchet**, after the wheel that turns one way only.

```predict
question: A function has complexity 14. An agent brings it down to 9 by moving the second half into a function called part_two. What has improved?
choice: Little: whoever wants to understand it has to read both halves in one go
choice: It's half as complex now
answer: Little: whoever wants to understand it has to read both halves in one go
explain: The number is right and the purpose is missed. A good cut gives you a piece that can be named and understood by itself, such as changed_lines. A limit tells you where to look. It doesn't tell you what to do there.
```

```check
run "cd kit; .venv/Scripts/python -c \"import subprocess, sys; code = 'def f(a):\\n' + ''.join('    if a == %d:\\n        a += 1\\n' % n for n in range(11)) + '    return a\\n'; r = subprocess.run([sys.executable, '-m', 'ruff', 'check', '--stdin-filename', 'x.py', '-'], input=code, capture_output=True, text=True); print('C901' in r.stdout)\"" stdout="True" -- Ruff should refuse a function with eleven ifs.
run "cd kit; .venv/Scripts/python -m ruff check ." stdout="All checks passed!" -- Kit's own functions should be within the limit.
```

## As it was yesterday {#as-it-was-yesterday}

Some outputs are too long to write down in a test by hand. But you can look at one once, decide that it's right, and keep it. A **golden file** is an output that somebody has approved, and the test asks if today's is the same. Create `kit/tests/test_golden.py`:

```python file=kit/tests/test_golden.py
import pathlib
import subprocess
import sys

import pytest

KIT = pathlib.Path(__file__).resolve().parent.parent
CASES = {
    "csv-people": ["csvtool.py", "samples/people.csv"],
    "hexdump-temps": ["hexdump.py", "samples/temps.bin"],
}


def output_of(name):
    return subprocess.run([sys.executable, *CASES[name]], cwd=KIT, capture_output=True, text=True, check=True).stdout


@pytest.mark.parametrize("name", CASES)
def test_the_output_is_as_approved(name):
    assert output_of(name) == (KIT / "tests/golden" / f"{name}.txt").read_text(encoding="utf-8")


# Run as a program, it records today's outputs. Read the diff before you commit them.
if __name__ == "__main__":
    (KIT / "tests/golden").mkdir(exist_ok=True)
    for case in CASES:
        (KIT / "tests/golden" / f"{case}.txt").write_text(output_of(case), encoding="utf-8")
```

Record the outputs in `kit`, look at the two files in `tests/golden`, and run the tests:

```
.venv/Scripts/python tests/test_golden.py
.venv/Scripts/python -m pytest -q tests/test_golden.py
```

```predict
question: The golden test fails after a change. Somebody records the outputs again, and it passes. What has the test shown?
choice: That the change was right
choice: Nothing, unless somebody has read the difference
answer: Nothing, unless somebody has read the difference
explain: Recording makes any output the right one. The value of a golden file is in the diff: the commit shows exactly what users will see differently, and a person says yes to that. Without the reading, it's a test that always agrees.
```

Commit in `kit`:

```
git add done.py pyproject.toml tests
git commit -m "Say whether a project is done, from its done.toml"
```

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_golden.py" stdout="2 passed" without="failed" -- Both outputs should be as recorded.
run "cd kit; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('done.py', 'tests/test_done.py', 'tests/golden/csv-people.txt', 'tests/golden/hexdump-temps.txt')), git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True" -- Commit done.py, its tests, the golden files and pyproject.toml in Kit, with nothing left over.
```

## Your turn: Ledger says no by itself {#ledger-says-no-by-itself}

There's one command now, and you can still forget it. You know from 01-08-04 who doesn't forget.

- Ledger accepts no commit with more than 400 staged lines. This is a line in `done.toml`, under `[limits]`. Read `size` in `done.py` to see what it's called.
- `ledger/hooks/pre-commit` runs `done.py` on Ledger before every commit. If it isn't done, there's no commit.
- As in Kit, the hook is in the repository, has LF line endings through `.gitattributes`, and is committed as a program.
- All of it is committed, and so is the annotation in `filing.py`. The hook runs for this commit too, so you see it at work.

```hints
nudge: Kit's hooks/pre-commit is a good model. Which of its lines do you need, and which Python can run done.py?
concept: Git starts the hook in Ledger's top folder. From there Kit is ../kit, and Ledger itself is the folder ".". The hook's own exit status decides, so done.py has to have the last word.
shape: [limits] with staged_lines = 400. The hook: #!/bin/sh, a comment, the choice between .venv/Scripts/python and .venv/bin/python in ../kit, then "$python" ../kit/done.py . || exit 1. Then git config core.hooksPath hooks, git add, and git update-index --chmod=+x hooks/pre-commit.
answer: At the end of ledger/done.toml:
~~~
[limits]
staged_lines = 400
~~~
ledger/hooks/pre-commit:
~~~
#!/bin/sh
# Git runs this before every commit, from the top folder of the repository.
# If Ledger isn't done, the hook exits with status 1 and Git makes no commit.
if [ -d ../kit/.venv/Scripts ]; then
    python=../kit/.venv/Scripts/python
else
    python=../kit/.venv/bin/python
fi
"$python" ../kit/done.py . || exit 1
~~~
At the end of ledger/.gitattributes:
~~~
hooks/* text eol=lf
~~~
Then, in ledger:
~~~
git config core.hooksPath hooks
git add .gitattributes done.toml hooks storage
git update-index --chmod=+x hooks/pre-commit
git commit -m "Refuse a commit when Ledger isn't done"
~~~
The slip to look for is a friendly echo as the hook's last line. A script ends with the status of its last command, and echo always succeeds, so everything gets in.
```

```check
run "cd ledger; git config core.hooksPath" stdout="hooks" -- Point Git at Ledger's hooks folder.
run "cd ledger; git ls-files -s hooks/pre-commit" stdout="100755" -- hooks/pre-commit should be committed as a program.
run "cd ledger; git check-attr eol hooks/pre-commit" stdout="eol: lf" -- .gitattributes should give the hook LF line endings.
run "cd kit; .venv/Scripts/python -c \"import os, subprocess, tempfile; os.chdir('../ledger'); env = dict(os.environ); go = lambda *a, i=None: subprocess.run(['git', *a], input=i, capture_output=True, text=True, env=env); hook = lambda: (lambda r: (r.returncode == 0, 'limit is 400' in r.stdout + r.stderr))(go('hook', 'run', 'pre-commit')); a = hook(); env['GIT_INDEX_FILE'] = os.path.join(tempfile.mkdtemp(), 'index'); go('read-tree', 'HEAD'); add = lambda n: go('update-index', '--add', '--cacheinfo', '100644,' + go('hash-object', '-w', '--stdin', i='line\\n' * n).stdout.strip() + ',big.txt'); add(400); b = hook(); add(401); print(a, b, hook())\"" stdout="(True, False) (True, False) (False, True)" timeout=180 -- The hook should pass Ledger as it is and with 400 staged lines, and refuse 401. (Your own staged files aren't touched.)
run "cd kit; .venv/Scripts/python -c \"import os, subprocess; os.chdir('../ledger'); git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True); files = git('ls-files').stdout; print(all(f in files for f in ('done.toml', 'hooks/pre-commit')), 'row: BankRow' in git('show', 'HEAD:storage/filing.py').stdout, git('status', '--porcelain').stdout.strip() == '')\"" stdout="True True True" -- Commit everything in Ledger, with nothing left over.
```

**What these checks establish, and what they don't.** They stage a file that is one line too long, in a separate index, and see whether your hook refuses. The hook is on your computer only. A fresh copy of Ledger doesn't run it until somebody sets `core.hooksPath`, and `git commit --no-verify` goes past it. So the same command has to run once more, in a place that nobody can skip: a server that builds every change. That's stage 8. And `done` means "none of these guards object". Whether it's what Sam and Alex wanted isn't a question for a program.

```predict
question: You ask an agent for a large feature. It reports: "Done. The hook complained about the size, so I committed with --no-verify." What do you do, and what do you tell it for next time?
explain: Take the commit apart, or have it done, into steps that can each be read. The limit is there for you, the reader, and the agent has moved the cost onto you. Then say it in advance, where every session will read it: never use --no-verify, and if a guard objects, repair the cause, or stop and ask. A guard can be wrong, and then changing it is a decision that you make, in a commit of its own. A good question for every report of "done" is this one: show me the output of done.py.
```

## What you can do now

- **"Done" is a command and not a feeling.** The list is in a file that the project owns, and one program asks for all of it.
- **Each guard asks a different question.** Tests: does it work? Types: does every name exist? Architecture: is it built as agreed? Golden files: does it look as approved?
- **Limits come from people:** an hour of attention for a change, and a handful of decisions for a function.
- **A ratchet lets old code in and stops new faults.** The number may go down, never up.
- **A good refusal says what's wrong**, and the last line says yes or no.
- **A guard that can be skipped has to run again where it can't.**

**Next:** 03-07-01 looks at the other side. Agents write code that passes all of this and is wrong anyway, and always in the same few ways.
