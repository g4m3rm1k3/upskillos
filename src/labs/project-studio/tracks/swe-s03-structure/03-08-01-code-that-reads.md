---
title: "Code That Reads"
runtime: python
---

A line of code is written once. It's read when it's reviewed, when somebody looks for a fault, when the next feature is added, and by every agent that opens the file. If a function takes you ten minutes to understand and it could have been one, those nine minutes are paid again each time.

So "readable" isn't about beauty. It's about how long it takes until a reader can say: "I know what this does, and I know what I may change." In this lesson you find out what takes the time. Then you give Kit's tools one thing that they've been saying in five different ways, or not at all.

**By the end you can:**

- Give names that save the reader a look elsewhere, and say why a name is bad (A).
- Decide which comments to keep, and delete the rest (A).
- Tell duplication that hurts from duplication that's an accident (A).
- Recognise common smells, and know what a smell does and doesn't mean (A).

**You need:** 03-07-02 and Kit's `kitargs.py` (01-06-02). Commands run inside `kit`.

## Ten minutes for six lines {#ten-minutes-for-six-lines}

What does this do? Step through it, and then say it in one sentence without using the letters:

```trace python What does proc do?
def proc(d, f):
    r = []
    for x in d:
        if x[1] > 0 and not x[2] != f:
            r.append(x[0])
    return r

rows = [("rent", 95000, "paid"), ("phone", 3999, "open"), ("refund", -450, "open")]
print(proc(rows, "open"))
> What are d, f, r and x? Where did you have to look to find out?
> Write the condition again without "not".
```

It's correct, and it's short. The time went into other things. You had to go down to `rows` to learn what `x[1]` is, keep four letters in mind, and take `not … !=` apart. Nobody can hold many such things at once. Four or five, and one falls out.

```predict
question: Which change helps the next reader most?
choice: A comment above it: "filters the rows"
choice: Names in place of the letters and the numbers
answer: Names in place of the letters and the numbers
explain: The comment would say what the word "proc" didn't, and you'd still have to look up x[1]. A name stands exactly where the question comes up. A comment stands somewhere above it.
```

## A name saves a look {#a-name-saves-a-look}

The same function:

```python
def spent_on(transactions, wanted_status):
    names = []
    for name, cents, status in transactions:
        if cents > 0 and status == wanted_status:
            names.append(name)
    return names
```

It has as many lines as before, and you needn't look anywhere else. All the rules about names follow from that one thought: **the reader is here, and the answer should be here too.**

| Rule | The look that it saves |
|---|---|
| Say what it is, and not what it's made of: `transactions`, not `data` or `list1` | to where it was filled |
| Put the unit in: `cents`, `wait_seconds` | to where it's used in a sum |
| A yes or no reads like a question: `is_full`, `can_undo` | to what True means here |
| The further away it's used, the longer the name | back up the page |
| One word for one thing in the whole project | to find out if `held` and `hold` differ |

The fourth rule allows short names as well. In a loop of two lines, `i` is a good name. You can see where it comes from without moving your eyes.

```predict
question: A function is called check_and_save(row). What does the name tell you, apart from what it does?
choice: That it does two things
choice: That it's well tested
answer: That it does two things
explain: If you can't find an honest name without "and", the function is probably two. Somebody who only wants to check can't use it. Giving names is a test of the design: what's hard to name is usually badly cut.
```

## Why, and not what {#why-and-not-what}

Four comments. Two of them are from Kit:

```python
i = i + 2                       # add 2 to i
WIDTH = 16                      # how many bytes to show on each line, as xxd does
# rows = sorted(rows)
total = lines + 1               # the first and the last line both count
```

The first one repeats the line. It costs reading time, and one day it'll be wrong: somebody writes `i + 3`, and no test looks at comments. The third is code that has been switched off. Git keeps old code (01-08-01), so here it only raises the question whether it's still needed.

The second and the fourth say something that the code can't: **why** it's this way. Why 16 and not 20? Because another program does the same. Why `+ 1`? Without the comment, somebody would "repair" it.

```predict
question: You feel that a line needs a comment that says what it does. What do you try first?
choice: Writing the line so that it needs none, with a better name
choice: Writing the comment in full sentences
answer: Writing the line so that it needs none, with a better name
explain: A name is used by the code, so it moves along when the code moves. If you've done that and there's still a "why" left, write that. Some whys are worth five lines, such as the one about cents in Ledger's Money.
```

Ruff finds switched-off code. In `pyproject.toml`, add `"ERA"` to the rules (it stands for "eradicate"):

```toml
extend-select = ["C901", "ERA"]  # functions with too many ways through them, and code in comments
```

Run `.venv/Scripts/python -m ruff check .`. Kit has none, and from now on it can't get any.

```check
run "cd kit; .venv/Scripts/python -c \"import subprocess, sys; r = subprocess.run([sys.executable, '-m', 'ruff', 'check', '--stdin-filename', 'x.py', '-'], input='a = 1\\n# a = sorted([a])\\nprint(a)\\n', capture_output=True, text=True); print('ERA001' in r.stdout)\"" stdout="True" -- Ruff should refuse a line of code in a comment.
run "cd kit; .venv/Scripts/python -m ruff check ." stdout="All checks passed!" -- Kit itself should pass.
```

## Run them with nothing {#run-them-with-nothing}

Now to Kit. **Break it:** start three of your tools the way somebody does who doesn't know them, without a file:

```
.venv/Scripts/python csvtool.py
.venv/Scripts/python weaker.py
.venv/Scripts/python union.py
```

The first two end in a traceback with `IndexError: list index out of range`. The third says `union.py: expected two files; usage: FILE_A FILE_B`. Why can `union.py` do it? Because it has the lines for it. Look for them:

```
git grep -n "; usage: " -- "*.py"
```

```
convert.py:124:        fail("expected IN and OUT; usage: " + USAGE)
diff.py:26:        fail("expected two files; usage: " + USAGE)
join.py:47:        fail("expected two files and --on COLUMN; usage: " + USAGE)
rows.py:33:        fail("expected one FILE; usage: " + USAGE)
union.py:26:        fail("expected two files; usage: " + USAGE)
uniq.py:61:        fail("expected one FILE; usage: " + USAGE)
```

Six tools say the same thing in four ways, two more (`archcheck`, `jsdeps`) say it in a fifth, and three forgot it. That's how duplication usually looks. The copies don't stay equal, and the newest ones are missing something.

```predict
question: weaker.py was written last. Why does it have no message, although Kit has had one for so long?
choice: Because the author had to remember to copy it
choice: Because it's a small tool
answer: Because the author had to remember to copy it
explain: The rule "a tool says what it needs" isn't written anywhere. It's in six files, as lines to copy. Whoever hasn't seen those files doesn't know the rule. An agent that's asked for a new tool looks at one or two others, and copies whatever happens to be there.
```

## The same for the same reason {#the-same-for-the-same-reason}

Is it always wrong if two pieces of code are equal? Here two rules have the same number, and somebody has put them together:

```trace python Two rules that look alike
def twenty_percent(cents):
    return cents * 20 // 100

def tax(cents):
    return twenty_percent(cents)

def tip(cents):
    return twenty_percent(cents)

print("before:", tax(5000), tip(5000))

def twenty_percent(cents):          # the tax goes up to 21
    return cents * 21 // 100

print("after: ", tax(5000), tip(5000))
> Who decides about the tax, and who about the tip?
```

The government raised the tax, and the waiter gets more. The two were equal by accident. So the question isn't "do they look alike?" It's: **if one changes, must the other change as well, for the same reason?** If yes, it's one piece of knowledge, and it should be in one place. That's what "don't repeat yourself" (**DRY**) means. If no, leave them apart.

You often can't tell when there are two. With the third one you see what they have in common and what's different. That's the **rule of three**: write it, copy it once with a bad conscience, and bring it together at the third.

```predict
question: hexdump.py and csvtool.py both contain "except OSError as error: fail(name + ": " + error.strerror)". Should this move into one function?
choice: If the way Kit reports a missing file changes, both must change, so it's one piece of knowledge
choice: No, because they're different tools
answer: If the way Kit reports a missing file changes, both must change, so it's one piece of knowledge
explain: What counts is the reason, and not the place. Whether it's worth moving is a second question. It's two lines, and the tools read the file in different ways. "It's one piece of knowledge" is what speaks for it, and "the shared version would be harder to read" is what may speak against it.
```

## Say it once {#say-it-once}

The eleven tools have one reason to change together: Kit decides how a tool tells you what it needs. So the rule gets a place in `kitargs.py`, and a name. Add this at the end:

```python edit=kit/kitargs.py mode=append


# The arguments that are left when the options have been taken out: exactly
# count of them. With --help among them it shows the usage and stops, and with
# any other number it stops with a message.
def expect(args, count, usage):
    return args
```

It lets everything through for now. A tool that needs one folder will write this:

```python
    [name] = expect(sys.argv[1:], 1, "FOLDER")
```

`[name] = …` takes the only thing out of a list of one, as `a, b = …` does with two.

```check
run "cd kit; .venv/Scripts/python -c \"import kitargs; print(kitargs.expect(['a', 'b'], 2, 'A B'))\"" stdout="['a', 'b']" -- kitargs.py should have an expect that hands the arguments back.
```

## What it says, and to whom {#what-it-says-and-to-whom}

`fail` and `help_if_asked` end the program, by raising `SystemExit`. A test can wait for that, and look at what was printed. Create `tests/test_kitargs.py`:

```python file=kit/tests/test_kitargs.py
import pytest

import kitargs


def test_the_right_number_is_handed_back():
    assert kitargs.expect(["a.csv", "b.csv"], 2, "OLD NEW") == ["a.csv", "b.csv"]


@pytest.mark.parametrize(("args", "status", "words"), [
    ([], 1, "expected 2 arguments, and got 0; usage: OLD NEW"),
    (["a", "b", "c"], 1, "expected 2 arguments, and got 3; usage: OLD NEW"),
    (["--help"], 0, "OLD NEW"),
])
def test_anything_else_ends_the_program_with_the_usage(capsys, args, status, words):
    with pytest.raises(SystemExit) as end:
        kitargs.expect(args, 2, "OLD NEW")
    printed = capsys.readouterr()
    assert (end.value.code, words in printed.out + printed.err) == (status, True)
```

`capsys` is pytest's own: it collects what's printed while the test runs.

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_kitargs.py" exit=1 stdout="3 failed, 1 passed" -- Only the right number should work for now.
```

## Your turn: expect {#write-expect}

Write `expect(args, count, usage)`. What has to happen, for a tool that needs 2:

| Arguments | What happens | Exit status |
|---|---|---|
| `a.csv b.csv` | they're handed back | none, the tool goes on |
| nothing | `expected 2 arguments, and got 0; usage: OLD NEW` | 1 |
| `a.csv b.csv c.csv` | `expected 2 arguments, and got 3; usage: OLD NEW` | 1 |
| `--help` | the usage | 0 |

And for a tool that needs 1, it says "expected 1 argument", without the s.

Which question has to come first? Look at the last row, and count its arguments.

```hints
nudge: The file kitargs.py already has a function that shows the usage, and one that stops with a message. What's left for you is a question and a sentence.
concept: --help is one argument, so a tool that needs two would complain about the number. That's why help is asked about first. After that, compare the number you have with the number you need, in both directions.
shape: help_if_asked(args, usage) on the first line. Then if len(args) != count: fail(...), with an f-string for the sentence. The return stays as it is. For the s: '' if count == 1 else 's'.
answer: In kitargs.py:
~~~python
def expect(args, count, usage):
    help_if_asked(args, usage)
    if len(args) != count:
        fail(f"expected {count} argument{'' if count == 1 else 's'}, and got {len(args)}; usage: {usage}")
    return args
~~~
The slip to look for: with < in place of !=, a third file is accepted and never read. The user believes that it was part of the answer.
```

```check
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_kitargs.py" stdout="4 passed" without="failed" -- All four cases should be right.
run "cd kit; .venv/Scripts/python -c \"import kitargs; kitargs.expect([], 1, 'FOLDER')\"" exit=1 -- With an argument missing, the exit status should be 1.
run "cd kit; .venv/Scripts/python -c \"import contextlib, io, kitargs; out = io.StringIO(); exec('try:\\n    with contextlib.redirect_stderr(out):\\n        kitargs.expect([], 1, chr(70))\\nexcept SystemExit:\\n    print(out.getvalue())')\"" stdout="expected 1 argument, and got 0; usage: F" -- One is "1 argument", and the message belongs on standard error.
```

## One function for everything {#one-function-for-everything}

`fields.py` needs a folder and *one or more* files. It's the only tool in Kit that does. Shall `expect` learn that as well?

```python
def expect(args, count, usage, at_least=False, kinds=None, allow_dash=False, quiet=False):
```

This is how good functions go bad. Each switch is small and sensible, and each is there for one caller. But somebody who reads `expect` now reads about all of them, and four switches that are on or off make 2 × 2 × 2 × 2 = 16 kinds of behaviour. This is the **wrong abstraction**: a shared piece that's harder to understand than the copies it replaced. The way back is hard, because everything hangs on it. A second copy costs you two lines.

```predict
question: So what do you do about fields.py?
choice: Give expect the switch at_least
choice: Let fields.py ask for itself, until a second and a third tool need the same
answer: Let fields.py ask for itself, until a second and a third tool need the same
explain: It's two lines in one file: help_if_asked, and an if with fail. Nobody else has this reason to change. "You aren't gonna need it" (YAGNI) is the short form, and "keep it simple" (KISS) the other. Both say: solve what you have.
```

Do it. In `fields.py`, `main` begins like this, with `from kitargs import fail, help_if_asked` below the other imports:

```python
    help_if_asked(sys.argv[1:], USAGE)
    if len(sys.argv) < 3:
        fail("expected a folder and at least one file; usage: " + USAGE)
```

`USAGE = "DATA_FOLDER FILE..."` goes above the first function.

```check
run "cd kit; .venv/Scripts/python fields.py samples" exit=1 -- With a folder only, fields.py should stop.
run "cd kit; .venv/Scripts/python fields.py --help" stdout="usage: fields.py DATA_FOLDER FILE..." -- And it should have a help.
run "cd kit; .venv/Scripts/python -m pytest -q tests/test_fields.py" stdout="6 passed" -- What it finds shouldn't have changed.
```

## How long is too long? {#how-long-is-too-long}

A function has a good length if you can see all of it at once. That's a screen, so perhaps forty lines, and it's no law of nature. Which are Kit's longest? Write a tool for it. Look at how much of it is about arguments now:

```python file=kit/long.py
"""The longest functions of a Python project. python long.py FOLDER"""

import ast
import pathlib
import sys

from kitargs import expect


# Every function in a file, as (lines, name). Its first and its last line both
# belong to it, so lines 3 to 5 are three lines.
def lengths(path):
    tree = ast.parse(path.read_text(encoding="utf-8"))
    return [(node.end_lineno - node.lineno + 1, node.name) for node in ast.walk(tree) if isinstance(node, ast.FunctionDef)]


def main():
    [name] = expect(sys.argv[1:], 1, "FOLDER")
    folder = pathlib.Path(name)
    found = [(lines, f"{path.relative_to(folder).as_posix()} {function}")
             for path in folder.rglob("*.py") if ".venv" not in path.parts
             for lines, function in lengths(path)]
    for lines, where in sorted(found, reverse=True)[:5]:
        print(f"{lines:4} {where}")


if __name__ == "__main__":
    main()
```

```
.venv/Scripts/python long.py .
```

```
  47 count.py feed
  41 csvtool.py parse_csv
  40 count.py main
  36 filter.py main
  33 jsdeps.py main
```

Something like this is called a **code smell**: a sign on the surface that something underneath *may* be wrong. A smell is a question and not a verdict. These are the ones you'll meet most:

| Smell | It asks | Often the answer |
|---|---|---|
| Long function | Can you name a part of it? | Give that part a function of its own |
| Mysterious name | What is it, in one sentence? | That sentence, shortened |
| Many parameters | Do some always travel together? | A class, like `Money` or `BankRow` |
| A switch as a parameter | Is it two functions? | Two functions |
| Deep nesting | Can the odd cases leave first? | `if …: return` at the top |
| The same change in many files | One piece of knowledge? | One place for it |
| One file, changed for every reason | Several jobs? | One file for each |
| A number out of nowhere | Why this one? | A name, and a why |
| Code that nobody calls | Is it needed? | Delete it |

```predict
question: feed in count.py is the longest, with 47 lines. It takes a piece of a file, and brings six counters up to date. An agent offers to cut it into six functions. Do you accept?
choice: Yes, 47 lines is too long
choice: Not for the number of lines alone: first ask if a reader would understand it more quickly
answer: Not for the number of lines alone: first ask if a reader would understand it more quickly
explain: The parts are short and stand one below the other, and the difficult ones say why. You can read it from top to bottom. In six functions you'd have to jump, and all six would pass the same state around. Sometimes the answer to a smell is "I looked, and it's fine".
```

```check
run "cd kit; .venv/Scripts/python long.py ." stdout="47 count.py feed" -- long.py should list Kit's longest functions.
run "cd kit; .venv/Scripts/python long.py" exit=1 -- Without a folder it should stop with a message.
```

## Your turn: eleven tools, one voice {#eleven-tools-one-voice}

Give all eleven tools the same voice. Start with the list of what's wanted. Create `tests/test_usage.py`:

```python
import pytest

# Every tool that needs an exact number of arguments, and that number.
TOOLS = [
    ("archcheck.py", 1), ("convert.py", 2), ("csvtool.py", 1), ("diff.py", 2), ("done.py", 1), ("join.py", 2),
    ("jsdeps.py", 1), ("rows.py", 1), ("union.py", 2), ("uniq.py", 1), ("weaker.py", 3),
]


@pytest.mark.parametrize(("tool", "count"), TOOLS)
def test_a_tool_says_what_it_needs(run_kit, tool, count):
    result = run_kit(tool)
    assert result.returncode == 1
    assert result.stderr.startswith(f"{tool}: expected {count} argument")
    assert run_kit(tool, "--help").stdout.startswith(f"usage: {tool} ")
```

11 failed. Take one tool after the other, and run the tests after each. The number goes down by one every time.

- Options are taken out first, as before. Then `expect` gets what's left.
- `join.py` also needs `--on COLUMN`. That's a rule of its own, so it keeps an `if` of its own, with its message.
- What nobody needs any more goes: old checks, and imports. Ruff tells you which.
- What the tools do with the right arguments stays exactly as it is.

When everything passes (`run_checks.py`), commit it all, with `long.py`.

```hints
nudge: Do union.py first. Which lines are about the number of arguments, and what do they turn into?
concept: There are three kinds of tool. Those with a copy of the check lose it, and get one line with expect. Those with options call take_flag or take_option first and give the rest to expect. Those that had no check at all (csvtool, done, weaker) get one, and names in place of sys.argv[1].
shape: union.py and diff.py: expect(sys.argv[1:], 2, USAGE) for three lines. rows.py: column, args = take_option(...), then expect(args, 1, USAGE). weaker.py: folder, old, new = expect(sys.argv[1:], 3, "FOLDER OLD NEW"). help_if_asked goes in each of them, because expect does it.
answer: The lines about arguments, tool by tool. The import becomes "from kitargs import expect", with whatever else the tool still uses.
~~~python
# archcheck.py and done.py
    [name] = expect(sys.argv[1:], 1, "FOLDER")
    folder = pathlib.Path(name)

# convert.py
    canonical, args = take_flag(sys.argv[1:], "--canonical")
    source, target = expect(args, 2, USAGE)

# csvtool.py
    name, args = take_option(sys.argv[1:], "--column")
    expect(args, 1, USAGE)

# diff.py and union.py
    expect(sys.argv[1:], 2, USAGE)

# join.py
    lookup, args = take_flag(sys.argv[1:], "--lookup")
    column, args = take_option(args, "--on")
    expect(args, 2, USAGE)
    if column is None:
        fail("expected --on COLUMN; usage: " + USAGE)

# jsdeps.py, in its last line
    main(*expect(sys.argv[1:], 1, "FOLDER"))

# rows.py
    column, args = take_option(sys.argv[1:], "--sum")
    expect(args, 1, USAGE)

# uniq.py
    counting, args = take_flag(sys.argv[1:], "--count")
    folding, args = take_flag(args, "--fold")
    expect(args, 1, USAGE)

# weaker.py
    folder, old, new = expect(sys.argv[1:], 3, "FOLDER OLD NEW")
    found = weaker(tests_of(folder, old), tests_of(folder, new))
~~~
Then:
~~~
git add .
git commit -m "Let every tool say what it needs, in one way"
~~~
The slip to look for: in join.py, a column that's missing must still be reported, and as a missing column.
```

```check
run "cd kit; .venv/Scripts/python -c \"import subprocess, sys; tools = {'archcheck': 1, 'convert': 2, 'csvtool': 1, 'diff': 2, 'done': 1, 'join': 2, 'jsdeps': 1, 'rows': 1, 'union': 2, 'uniq': 1, 'weaker': 3}; run = lambda *a: subprocess.run([sys.executable, *a], capture_output=True, text=True); print([t for t, n in tools.items() if not run(t + '.py', *['x'] * (n + 1)).stderr.startswith(f'{t}.py: expected {n} argument')], [t for t in tools if not run(t + '.py', '--help').stdout.startswith(f'usage: {t}.py ')])\"" stdout="[] []" timeout=180 -- Each of the eleven should refuse one argument too many, and have a help.
run "cd kit; git grep -c \"; usage: \" -- \"*.py\"" stdout="kitargs.py:1" without="union.py" -- The sentence should be in kitargs.py, and no longer in the tools.
run "cd kit; .venv/Scripts/python join.py samples/people.csv samples/people.csv" exit=1 -- join.py should still insist on a column.
run "cd kit; .venv/Scripts/python -c \"import subprocess, sys; print(subprocess.run([sys.executable, 'join.py', 'a', 'b'], capture_output=True, text=True).stderr)\"" stdout="--on COLUMN" without="expected 2" -- And say that it's the column that's missing.
run "cd kit; .venv/Scripts/python run_checks.py" stdout="3 of 3 passed" timeout=180 -- All of Kit's checks should pass, so that nothing else has changed.
run "cd kit; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True).stdout; files = git('ls-files'); print(all(f in files for f in ('long.py', 'tests/test_usage.py', 'tests/test_kitargs.py')), 'expect(' in git('show', 'HEAD:weaker.py'), git('status', '--porcelain').strip() == '')\"" stdout="True True True" -- Commit everything in Kit, with nothing left over.
```

**What these checks establish, and what they don't.** They run every tool with too many arguments and with `--help`, and Kit's own tests say that the rest still works. `git diff HEAD~1 --stat` will show that hardly any lines were saved. That was never the aim. What you've gained is that the next change to this rule is one change, and that a new tool gets it right with one line. Whether your names are good, no check can tell you. Ask somebody who hasn't seen the code what a function does, and tell them only its name.

```predict
question: An agent has written 300 lines for you that work. Each time you ask it to "make this more readable", it adds comments. What do you ask for in its place?
explain: Something that can be checked. For example: "Rename whatever needs a comment to be understood, and delete the comments that repeat the code. Keep the ones that say why. Where a rule appears twice, tell me both places before you change anything, and say whether they have the same reason to change. Don't add parameters to shared functions. The tests mustn't change." Then read one function that you know nothing about, and measure how long it takes until you can say what it does. That's what readable means.
```

## What you can do now

- **The reader is here, so the answer should be here too.** That's where all the rules about names come from.
- **A comment says why.** What the code does, the code should say itself.
- **Duplication is about knowledge:** two pieces that must change together, for the same reason. Looking alike is not enough.
- **A copy is cheaper than the wrong abstraction.** A shared function that grows a switch for each caller is a warning.
- **A smell is a question.** "I looked, and it's fine" is a good answer, if you did look.

**Next:** 03-08-02 has a function of 200 lines, and the way to take it apart without breaking it.
