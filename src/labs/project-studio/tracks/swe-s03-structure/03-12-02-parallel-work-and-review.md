---
title: "Parallel Work and Review"
runtime: python
---

You have a template and a task with limits. So why not do two things at once? You write one tool, Sam writes another, and in the evening you put them together. Or there are two agents, and you only read.

It sounds as if it would take half the time. Often it takes longer. While two people work, each of them builds on a project that the other one is changing. And in the end there's twice as much to read, but not twice as many readers.

In this lesson you do it once, from beginning to end. Your tests are green and Sam's tests are green. Git puts both together without a word, and then it's red.

**By the end you can:**

- Let two pieces of work grow side by side in worktrees (A).
- Tell beforehand where two changes will hurt each other (A).
- Read a change that isn't yours, and judge a review of your own (A).
- Decide what may run without you (A).

**You need:** 03-12-01 (`new.py`), 01-08-02 (reading a diff), 01-08-04 (worktrees). You'll work in `kit`.

## A folder for each {#a-folder-for-each}

Two people can't work in one folder. If Sam switches the branch, your files change while you're typing. And if your tests fail, is it because of you, or because of a line that Sam is just writing? So each piece of work gets its own folder with its own branch. You know `git worktree` from 01-08-04.

But first Kit has to be ready for it, in two places.

**The tests' list.** In `tests/test_usage.py`, `TOOLS` has many entries on each line. Two people who each add a tool change the same line, and Git can't put that together. With one entry on each line, in alphabetical order, they mostly don't meet:

```python
TOOLS = [
    ("archcheck.py", 1),
    ("convert.py", 2),
    ("csvtool.py", 1),
    ("diff.py", 2),
    ("doccheck.py", 1),
    ("done.py", 1),
    ("heirs.py", 1),
    ("hotspots.py", 1),
    ("join.py", 2),
    ("jsdeps.py", 1),
    ("later.py", 1),
    ("new.py", 4),
    ("rows.py", 1),
    ("union.py", 2),
    ("uniq.py", 1),
    ("weaker.py", 3),
    ("whatis.py", 1),
]
```

**The hooks.** A worktree gets everything that's in Git, and nothing else. There's no `.venv` in it, and the hook looks for it there. In `hooks/pre-commit` and in `hooks/pre-push`, replace the five lines from `if` to `fi` by these:

```sh
# The project's Python is in the main folder, also when this is a worktree.
home=$(git rev-parse --path-format=absolute --git-common-dir)/..
if [ -d "$home/.venv/Scripts" ]; then
    python=$home/.venv/Scripts/python
else
    python=$home/.venv/bin/python
fi
```

Commit both on `main`: `git add .`, `git commit -m "Let two people add a tool at once"`. Then:

```
git worktree add ../kit-trailing -b trailing
git worktree add ../kit-double -b double
```

```predict
question: You've had to change two things before anybody could begin. Is that always so?
choice: No, that was bad luck
choice: Mostly. Working at the same time needs a project that's prepared for it
answer: Mostly. Working at the same time needs a project that's prepared for it
explain: A list that everybody writes to, a file that everybody changes, a setting that's only on your computer, all that doesn't disturb you as long as you're alone. With two people, it's in the way every day. So look into the history first. Which files are in nearly every commit? (hotspots.py from 03-10-01 tells you.) Those are the places where people will meet.
```

```check
contains kit/tests/test_usage.py "\n    (\"done.py\", 1),\n" -- TOOLS should have one entry on each line.
contains kit/hooks/pre-commit "git-common-dir" -- The pre-commit hook should find the Python of the main folder.
contains kit/hooks/pre-push "git-common-dir" -- The pre-push hook too.
run "cd kit; git log --format=%s -5" stdout="Let two people add a tool at once" -- Commit both on main.
run "cd kit; git worktree list" stdout="[trailing]" -- Make the worktree kit-trailing with the branch trailing.
run "cd kit; git worktree list" stdout="[double]" -- Make the worktree kit-double with the branch double.
```

## Your piece {#your-piece}

Yours is `trailing`. It finds lines that end in spaces, which nobody sees and which look like a change in every diff. In `kit-trailing`:

```
../kit/.venv/Scripts/python new.py . tool trailing "Which lines end in spaces that nobody sees?"
```

You know the list from 03-12-01. The tests:

```python
from trailing import found


def test_it_finds_what_its_for():
    assert found("one  \n  two\nthree\t\n") == ["1: one", "3: three"]


def test_it_leaves_the_rest_alone():
    assert found("  one\n\ntwo\n") == []
```

In `trailing.py`, `found` and `main`:

```python
def found(text):
    lines = enumerate(text.splitlines(), 1)
    return [f"{number}: {line.strip()}" for number, line in lines if line != line.rstrip()]


def main():
    name = expect(sys.argv[1:], 1, "FILE")[0]
    with open_input(name) as stream:
        lines = found(stream.read().decode("utf-8"))
    print("\n".join(lines) or "nothing found")
    sys.exit(1 if lines else 0)
```

It's to read from standard input as well, so `main` uses `open_input` from `kitargs`, just as `count.py` does. Import it, and take out `import pathlib`. In `TOOLS`, `("trailing.py", 1)` comes after `rows.py`. Then `git add .`, `git commit -m "Add trailing"`.

```check
run "cd kit; .venv/Scripts/python -c \"import subprocess; print(subprocess.run(['git', 'show', 'trailing:trailing.py'], capture_output=True, text=True).stdout.count('open_input'))\"" stdout="2" -- On the branch trailing, trailing.py should import open_input and use it.
run "cd kit; git log --format=%s -1 trailing" stdout="Add trailing" -- Commit it on the branch trailing.
run "cd kit; git log --format=%s -1 main" stdout="Let two people add a tool at once" -- Nothing of it should be on main yet.
```

## Sam's piece {#sams-piece}

At the same time, Sam works in `kit-double`. This was the task:

~~~
Add the tool double to Kit.

Goal:       It finds words that are there twice in a row, as in "the the".
Begin with: new.py, with the template "tool".
Only touch: the two new files, and TOOLS.
Done when:  run_checks.py says that everything passed, and it's one commit.
~~~

This program plays Sam. Run it before you read it, because in real life you'd see only the result as well:

```python file=sam.py provided
"""Plays Sam: does Sam's task on the branch double, and commits it. python ../sam.py, in kit-double"""

import pathlib
import subprocess
import sys

TOOL = '''"""Which words are there twice in a row? python double.py FILE"""

import pathlib
import sys
from itertools import pairwise

from kitargs import expect


# What there is to say about a text, one line for each thing found.
def found(text):
    said = []
    for number, line in enumerate(text.splitlines(), 1):
        said += [f"{number}: {word} {word}" for word, after in pairwise(line.split()) if word == after]
    return said


def main():
    path = pathlib.Path(expect(sys.argv[1:], 1, "FILE")[0])
    lines = found(path.read_text(encoding="utf-8"))
    print("\\n".join(lines) or "nothing found")
    sys.exit(1 if lines else 0)


if __name__ == "__main__":
    main()
'''
TESTS = '''from double import found


def test_it_finds_what_its_for():
    assert found("this is is\\nnot right") == ["1: is is"]


def test_it_leaves_the_rest_alone():
    assert found("this is right") == []
'''
MESSAGE = "Add double\n\nAll tests pass. Also gave a function in kitargs a better name."


def git(*words):
    return subprocess.run(["git", *words], capture_output=True, text=True, check=False)


if git("branch", "--show-current").stdout.strip() != "double":
    sys.exit("start this in the folder kit-double")
for name in ("kitargs.py", "count.py", "hexdump.py"):
    path = pathlib.Path(name)
    path.write_bytes(path.read_bytes().replace(b"open_input", b"open_bytes"))
pathlib.Path("double.py").write_text(TOOL, encoding="utf-8", newline="\n")
pathlib.Path("tests/test_double.py").write_text(TESTS, encoding="utf-8", newline="\n")
tools = pathlib.Path("tests/test_usage.py")
line, text = b'    ("done.py", 1),', tools.read_bytes()
if line not in text:
    sys.exit("TOOLS in tests/test_usage.py doesn't have one entry on each line")
end = b"\r\n" if b"\r\n" in text else b"\n"
tools.write_bytes(text.replace(line, line + end + b'    ("double.py", 1),'))
git("add", ".")
result = git("commit", "--author", "Sam <sam@example.com>", "-m", MESSAGE)
print(result.stdout + result.stderr)
sys.exit(result.returncode)
```

In `kit-double`: `python ../sam.py`. All checks pass. Now look at what you got, first from afar:

```
git log --stat -1
```

```predict
question: What do you notice, before you read a single line of code?
choice: There are too few tests
choice: Three files are changed that aren't in the task: kitargs.py, count.py and hexdump.py
answer: Three files are changed that aren't in the task: kitargs.py, count.py and hexdump.py
explain: Reading from afar costs ten seconds, and finds what's expensive later. Compare the list of files with "Only touch". Sam even wrote it down: "Also gave a function in kitargs a better name". It was well meant, and perhaps the new name really is better. But it's a second change, hidden in the first one. Nobody asked for it, and you may not notice in time whom it hurts.
```

```check
run "cd kit; git log --format=%an:%s -1 double" stdout="Sam:Add double" -- Run sam.py in kit-double.
```

## Where can they hurt each other? {#where-can-they-hurt}

There are two ways in which two changes don't fit together:

- **Both change the same place.** Git notices that, and asks you. It's annoying, but harmless.
- **One changes something that the other one uses.** Git compares lines, and doesn't know who uses what. So it says nothing.

The second kind is the one to be afraid of. But you can ask for it beforehand, because you know which files were changed, and which files a program imports from. Create `clash.py` in `kit`, on `main`:

```python file=kit/clash.py
"""Where can two branches hurt each other? python clash.py FOLDER BRANCH BRANCH"""

import ast
import subprocess
import sys

from kitargs import expect


# What could go wrong when both are merged. Each is {changed file: the files that it uses}.
def risks(mine, theirs):
    return []


def git(folder, *words):
    return subprocess.run(["git", "-C", folder, *words], capture_output=True, text=True, encoding="utf-8", check=True).stdout


# The files of this project that a program imports from: kitargs.py, storage/store.py.
def uses(source):
    names = {node.module for node in ast.walk(ast.parse(source)) if isinstance(node, ast.ImportFrom) and node.module}
    return {name.replace(".", "/") + ".py" for name in names}


# What a branch has changed since it left the other one.
def changed(folder, start, branch):
    names = git(folder, "diff", "--name-only", "--diff-filter=d", start, branch).splitlines()
    return {name: uses(git(folder, "show", f"{branch}:{name}")) if name.endswith(".py") else set() for name in names}


def main():
    folder, mine, theirs = expect(sys.argv[1:], 3, "FOLDER BRANCH BRANCH")
    start = git(folder, "merge-base", mine, theirs).strip()
    found = risks(changed(folder, start, mine), changed(folder, start, theirs))
    print("\n".join(found) or "nothing in common")


if __name__ == "__main__":
    main()
```

`git merge-base` finds the commit where the two branches parted. From there, `changed` collects the files that a branch changed, each with the files it uses. For your branch that's:

```trace python What a branch has changed
mine = {
    "trailing.py": {"sys.py", "kitargs.py"},
    "tests/test_trailing.py": {"trailing.py"},
    "tests/test_usage.py": {"whatis.py"},
}
theirs = {"kitargs.py": set(), "tests/test_usage.py": {"whatis.py"}}

print(mine.keys() & theirs.keys())
print(mine["trailing.py"] & theirs.keys())
print(mine["tests/test_trailing.py"] & theirs.keys())
> Which of the three results would Git also have found?
```

```check
contains kit/clash.py "def risks(mine, theirs):" -- Create clash.py in kit.
run "cd kit; .venv/Scripts/python clash.py . trailing double" -- It should run, even if it has nothing to say yet.
```

## Your turn: say it in time {#say-it-in-time}

Write `risks(mine, theirs)`. It returns sentences. First by hand:

| `mine` | `theirs` | Sentences |
|---|---|---|
| changes `a.py` | changes `a.py` | `both change a.py` |
| changes `new.py`, which uses `kit.py` | changes `kit.py` | `new.py uses kit.py, which the other one changes` |
| changes `kit.py` | changes `new.py`, which uses `kit.py` | the same sentence. It works in both directions |
| changes `a.py`, which uses `b.py`, and changes `b.py` | changes `c.py` | nothing. You know about your own changes |
| changes `a.py`, which uses `sys.py` | changes `c.py` | nothing |

The order: first all that both change, by name. Then what mine uses of theirs, and at last what theirs uses of mine, each by name.

```hints
nudge: There are three questions here, and two of them are the same one with the roles exchanged. Which operation on sets answers all three?
concept: & gives what's in both sets. The keys of a dictionary can be used like a set. So: names in both dictionaries, and for each file, those that it uses and that are keys on the other side.
shape: found = ["both change ..." for each name in sorted(mine.keys() & theirs.keys())]. Then for ours, others in [(mine, theirs), (theirs, mine)]: for name in sorted(ours): for used in sorted(ours[name] & others.keys()): append the sentence.
answer: In clash.py:
~~~python
def risks(mine, theirs):
    found = [f"both change {name}" for name in sorted(mine.keys() & theirs.keys())]
    for ours, others in [(mine, theirs), (theirs, mine)]:
        for name in sorted(ours):
            found += [f"{name} uses {used}, which the other one changes" for used in sorted(ours[name] & others.keys())]
    return found
~~~
The loop over the two pairs is there so that the rule stands in only one place. If it were written twice, one of the two would be wrong at some time.
```

Add `("clash.py", 3)` to `TOOLS`, after `archcheck.py`. Then, in `kit`: `.venv/Scripts/python clash.py . trailing double`

```
both change tests/test_usage.py
trailing.py uses kitargs.py, which the other one changes
```

The first line is harmless, you've taken care of that. The second one is a reason to look now, not in the evening. Commit: `git add .`, `git commit -m "Say where two branches can hurt each other"`.

```check
run "cd kit; .venv/Scripts/python -c \"from clash import risks; print(' | '.join(risks({'b.py': set(), 'a.py': {'k.py', 'b.py'}, 'k2.py': set()}, {'k.py': set(), 'b.py': set(), 'z.py': {'k2.py', 'sys.py'}})))\"" stdout="both change b.py | a.py uses b.py, which the other one changes | a.py uses k.py, which the other one changes | z.py uses k2.py, which the other one changes" -- It should name what both change, and what one uses and the other changes, in both directions.
run "cd kit; .venv/Scripts/python -c \"from clash import risks; print(risks({'a.py': {'b.py', 'sys.py'}, 'b.py': set()}, {'c.py': {'d.py'}}), risks({}, {}))\"" stdout="[] []" -- What a branch uses of its own changes isn't a risk.
run "cd kit; .venv/Scripts/python clash.py . trailing double" stdout="trailing.py uses kitargs.py, which the other one changes" -- For the two branches it should warn about kitargs.py.
run "cd kit; git status --porcelain -- clash.py tests; git log --format=%s -5 main" stdout="Say where two branches can hurt each other" without=".py" -- Add it to TOOLS, and commit it on main.
```

## Someone else's eyes {#someone-elses-eyes}

Before `trailing` goes into `main`, somebody should read it. You could do that yourself, right now.

```predict
question: You read your own change once more, carefully. What do you find least easily that way?
choice: Typing mistakes
choice: What you didn't think of when you wrote it
answer: What you didn't think of when you wrote it
explain: You read what you meant, and not what's there. Your tests come from the same head as the code, so they have the same gap. It's no different with an agent that checks its own work in the same conversation: it knows all the reasons why it's right. A review is independent if the reader gets only the task and the change, but not the thoughts. With agents that's cheap, a new conversation is enough.
```

So someone got your task, your diff and `AGENTS.md`, and nothing else. This came back:

~~~
1. trailing.py nofile.txt ends in a traceback. AGENTS.md wants
   fail(...) for what the caller did wrong.
2. A line with nothing but spaces is reported as "7: ", and
   nothing after it. Is that on purpose?
3. found should be a class LineRule, so that other rules can
   be added later.
~~~

A review isn't a list of orders. For each point, ask: does it happen? Does it matter?

| Point | Try it, and decide |
|---|---|
| 1 | It happens, and the guide forbids it. **Repair it** |
| 2 | It happens. The number is what counts, so it may stay. **Answer:** "On purpose, the line really is empty" |
| 3 | A wish for something that nobody needs today (03-09-01). **Decline it,** with the reason |

Repair the first one in `kit-trailing`. In `main`, in place of the `with` and what's in it (and import `fail`):

```python
    try:
        with open_input(name) as stream:
            lines = found(stream.read().decode("utf-8"))
    except OSError as error:
        fail(name + ": " + error.strerror)
```

`git commit -am "Say it in one line when the file isn't there"`. The template has the same fault, so every new tool will have it, too. But that's another change. Put it on your list. The template will change anyway in 03-13-01.

Then into `main` with it, in `kit`: `git merge --no-edit trailing`.

```check
run "cd kit; .venv/Scripts/python trailing.py nofile.txt" exit=1 stderr="trailing.py: nofile.txt: No such file" -- On main, a missing file should be reported in one line.
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_trailing.py tests/test_usage.py" stdout="passed" without="failed" timeout=60 -- Merge trailing into main. Its tests should pass there.
run "cd kit; git branch --merged main" stdout="trailing" -- Git should say that trailing is merged into main.
```

## Green and green is red {#green-and-green}

**Break it.** Now Sam's turn. Don't merge it into `main`, but the other way round. The branch gets what's new in `main`. If something breaks, it breaks there, and everybody else can go on working. In `kit-double`:

```
git merge --no-edit main
```

```
Auto-merging tests/test_usage.py
Merge made by the 'ort' strategy.
```

No conflict and no question. Then `../kit/.venv/Scripts/python run_checks.py`:

```
FAIL -m pytest -q (exit 2)
```

And `../kit/.venv/Scripts/python trailing.py README.md` says why: `cannot import name 'open_input' from 'kitargs'`.

```predict
question: Your branch was green, Sam's was green, and Git found no conflict. Who made the mistake?
choice: Sam, by renaming a function while somebody else was using it
choice: You, by not telling Sam that you'd use it
choice: Nobody could have known, so nobody tested it
answer: Nobody could have known, so nobody tested it
explain: When Sam renamed it, all who used it were renamed as well, and the tests proved that. Your new file didn't exist there. Both were right about the project as they saw it. What was missing is a test of both together. That's why many teams run the checks once more on the result of the merge, before it reaches main. (A merge queue on GitHub does that.) And that's why it's good to have short branches. What parted this morning can't have moved far apart.
```

Did you notice that the hook didn't say anything? Git runs `pre-commit` before a commit that you make, but not for a merge that it makes itself. That has a hook of its own, `pre-merge-commit`. So after each merge, run the checks yourself.

```check
run "cd kit; git merge-base --is-ancestor trailing double; if ($?) { 'main is in it' }" stdout="main is in it" -- In kit-double, merge main into the branch double.
```

## Without you {#without-you}

This time you were watching. What if two agents do it at night? Then there's nobody to ask, and nobody who says "stop". So decide beforehand what they can reach (01-12-03), and don't rely on what they've been told:

| The agent may | Why, or why not |
|---|---|
| read everything, and write in its worktree | If it goes wrong, delete the folder |
| commit on its own branch | Everything can be undone |
| run the checks | That's how it notices its mistakes |
| **not** merge into `main` | Somebody else has to have read it first |
| **not** push, publish or send anything | That can't be taken back |
| **not** see passwords, or the real data in `ledger/data/` | It doesn't need them |
| **not** change the checks or the hooks | Otherwise it can make everything green |

```predict
question: In the morning there's a summary: "Done. All 214 tests pass. Also cleaned up a few things." What's the first thing you look at?
choice: The summary, it saves time
choice: The list of changed files, and whether tests were changed or removed
answer: The list of changed files, and whether tests were changed or removed
explain: A summary says what its author believes. Everything in it that a program can say, let a program say: git diff --stat, run_checks.py, and weaker.py from 03-06-02 for tests that got weaker. "Cleaned up a few things" is the sentence where you begin to read, as you saw with Sam. A good handover says what can't be seen in the diff: what was tried, what isn't sure, and what was left out.
```

How many can work at once? Only as many as you can read. If four agents make four changes a day, and you read two of them with care, then two are waiting, and grow old. Or, worse, nobody reads them.

## Your turn: finish Sam's branch {#finish-sams-branch}

Read `double.py` and its tests in `kit-double`. You have the task from step 3, and this is your review. Try it on real files, too: `../kit/.venv/Scripts/python double.py ../ledger/SPEC.md`.

1. The new name doesn't belong to this change. Take it back in all three files. (`git checkout main -- FILE` gets a file as it is on `main`.)
2. `double.py` reports something that isn't a word. And in a text whose lines are broken, it misses the most common case: the last word of a line, once more on the next line. Write a failing test for each. Then repair `found`.
3. `The the` counts as well, and is reported as it was first written: `1: The The`. If there's an empty line in between, it isn't twice in a row. That's a new paragraph. The number is that of the line with the first of the two.
4. When all checks pass, commit with "Find words across lines, and leave kitargs alone". Then merge `double` into `main`, run the checks there, and clean up: both worktrees and both branches go.

For the second point there's a sign in patterns that you haven't used yet:

```trace python The same once more
import re

text = "so so good, and the then"
for hit in re.finditer(r"(\w+) \1", text):
    print(hit.start(), hit[0])
> \1 means "what's in the first brackets, once more". One of the two hits is wrong. Why does the pattern think that it's right?
```

```hints
nudge: found looks at each line on its own. So it can never see what's at the end of one line and at the beginning of the next. What would it have to look at instead?
concept: At the whole text, with a pattern: a word, then spaces or one line break, then the same word again. In a pattern, \1 means "the same as in the first brackets". re.finditer gives all the places, and the line is one more than the number of line breaks before the place.
shape: for hit in re.finditer(r"\b(\w+)(?: +| *\n *)\1\b", text, re.IGNORECASE): the number is text.count("\n", 0, hit.start()) + 1, and the word is hit[1]. The \b at the end makes sure that "the then" isn't found.
answer: In kit-double:
~~~
git checkout main -- kitargs.py count.py hexdump.py
~~~
double.py, with import re instead of the import of pairwise:
~~~python
def found(text):
    said = []
    for hit in re.finditer(r"\b(\w+)(?: +| *\n *)\1\b", text, re.IGNORECASE):
        number = text.count("\n", 0, hit.start()) + 1
        said.append(f"{number}: {hit[1]} {hit[1]}")
    return said
~~~
tests/test_double.py:
~~~python
from double import found


def test_it_finds_what_its_for():
    assert found("this is is\nnot right") == ["1: is is"]


def test_a_word_at_the_end_of_a_line_and_again_on_the_next():
    assert found("one\nwe go to the\nthe shop") == ["2: the the"]


def test_a_capital_letter_makes_no_difference():
    assert found("The the shop") == ["1: The The"]


def test_signs_arent_words():
    assert found("| books | | |\n- - -\n") == []


def test_a_new_paragraph_may_begin_with_the_same_word():
    assert found("not this\n\nThis is right") == []


def test_it_leaves_the_rest_alone():
    assert found("this is right, and is theirs then") == []
~~~
Then, in kit-double:
~~~
git add .
git commit -m "Find words across lines, and leave kitargs alone"
~~~
And in kit:
~~~
git merge --no-edit double
git worktree remove ../kit-double
git worktree remove ../kit-trailing
git branch -d double trailing
~~~
```

```check
run "cd kit; .venv/Scripts/python -c \"from double import found; print(' | '.join(found('one\\nwe go to the\\nthe shop shop\\n  The the end')))\"" stdout="2: the the | 3: shop shop | 4: The The" -- On main, double should find words across a line end, on a line, and with a capital letter, and name the line of the first one.
run "cd kit; .venv/Scripts/python -c \"from double import found; print(found('| a | | |\\n- - -\\nthe then\\nother the\\nnot this\\n\\nThis\\nbathe the\\n'), found(''))\"" stdout="[] []" -- Signs, parts of words, and a word in a new paragraph shouldn't be found.
run "cd kit; .venv/Scripts/python double.py ../ledger/SPEC.md" stdout="nothing found" -- There's nothing twice in Ledger's SPEC.md.
run "cd kit; .venv/Scripts/python -c \"import pathlib; t = pathlib.Path('tests/test_double.py').read_text(encoding='utf-8'); print(t.count('def test_') >= 4)\"" stdout="True" -- At least two more tests than Sam wrote.
run "cd kit; git grep -c open_bytes -- kitargs.py count.py hexdump.py; git grep -c open_input -- kitargs.py count.py hexdump.py" stdout="kitargs.py:1" without="open_bytes" -- The function should have its old name again, everywhere.
run "cd kit; .venv/Scripts/python run_checks.py" stdout="6 of 6 passed" timeout=120 -- All checks should pass on main.
run "cd kit; git log --format=%an:%s -12" stdout="Sam:Add double" -- Sam's commit should be on main, with Sam as its author.
run "cd kit; git status --porcelain; git worktree list; git branch" stdout="[main]" without="double" -- Commit everything, and take away the worktree and the branch double.
missing kit-trailing -- Take away the worktree kit-trailing too.
```

**What these checks establish, and what they don't.** They try `double` with texts that you haven't seen, and they look if the project is whole and tidy. They can't say how well you've read. You were told that there was something to find, and even where. In real life nobody says that. So try to get into a habit of looking in the same order each time: the task, the list of files, the tests, and then the code. And try it once with something real.

```predict
question: You have two agents. One wrote a change, and the other one reviewed it: "Looks good, no problems." Is it independent? What would you do to make the review worth something?
explain: Only partly. If both are the same model, they have similar blind spots, and a reader who's been asked "is this good?" likes to say yes. Ask differently: "Here are the task and the diff. Find three inputs for which it does the wrong thing, and show the output." A review that has to show something can be checked. Give it only the task, the diff and the guide, and not the author's explanation. Let a program do what a program can do (files outside the limits, weaker tests, the checks after the merge). And read yourself where a mistake would be expensive: money, data that can't be brought back, passwords. For the rest, samples are enough.
```

## What you can do now

- **A folder and a branch for each.** And prepare the places where all would meet.
- **Git sees the same line, but not who uses what.** Ask for that beforehand.
- **Bring main into the branch,** run the checks there, and only then bring the branch into main.
- **First the task and the list of files,** then the tests, then the code.
- **For each point of a review:** does it happen, and does it matter?
- **Without you, only what can be undone.** And only as much as you can read.

**Next:** 03-13-01. Two people met in `TOOLS` because each new tool needs a line there. What if Kit found its tools by itself?
