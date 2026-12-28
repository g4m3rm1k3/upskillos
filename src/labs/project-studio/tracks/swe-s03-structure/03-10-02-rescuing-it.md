---
title: "Rescuing It"
runtime: python
---

The lending desk is mapped and pinned down. Adding feature sixteen took you eight places. The next one will take eight places again, and somebody will forget one, as Sam did.

There's a tempting plan: "Give me six months, and I'll write it again, properly." Nearly every team with a muddy program has said this at some time. Most of those who did it wish they hadn't.

In this lesson, the desk gets better while people work with it. After each step it runs, and after each step you could stop.

**By the end you can:**

- Say why rewriting usually fails, and when it's right (R).
- Stop a program from getting worse before you make it better (A).
- Delete dead code without fear (A).
- Give a rule a place of its own, and move a program over to it piece by piece (A).
- Keep the new part clean with a fence (A).

**You need:** 03-10-01, with `desk-muddy` as you left it: feature sixteen is in, and all days pass. Commands run in `desk-muddy` unless it says otherwise, with Kit's Python: `../kit/.venv/Scripts/python`.

## Why not write it again? {#why-not-write-it-again}

The old desk doesn't stand still while you write a new one. People still need features. Say it gets two a month, and you can write five a month of the new one:

```trace python Catching up
old, new, month = 16, 0, 0

while new < old:
    month = month + 1
    old = old + 2
    new = new + 5
    print("month", month, "the old one has", old, "features, the new one", min(new, old))
> What if the old one gets nothing new in that time? And who would have to agree to that?
```

Six months in which nobody has anything from your work. If the money runs out in month five, everything's lost. And the sum is still too friendly. It assumes that you know all the features. But who would have told you that a book on a Sunday is due on Monday? It wasn't written anywhere except in the code.

So two things usually go wrong with a rewrite: the goal moves, and the old program knows more than anybody remembers.

It can be right all the same: if the program is small enough to do in a week, if what it stands on no longer exists, or if it's to do something quite different.

```predict
question: What may you demand from the others while you're repairing?
choice: Nobody may touch the program for half a year
choice: For a few days, no new features in the part you're moving
answer: For a few days, no new features in the part you're moving
explain: That's called a feature freeze. It's cheap if it's short and covers one part, and nobody will accept it if it's long and covers everything. Small steps make short freezes. It's one more reason for them.
```

## It may not get worse {#it-may-not-get-worse}

Before you bail out a boat, you close the hole. `handle` in `desk.py` has 86 lines, because each feature put five more into it. "Please keep functions short" won't stop that. A test will.

The trick is a limit that's *what it is today*, and that may only fall. It's called a **ratchet**, after the tool that turns one way only. Create `tests/test_ratchet.py`:

```python file=desk-muddy/tests/test_ratchet.py
import ast
import pathlib

DESK = pathlib.Path(__file__).parent.parent
NORMAL = 20
# The functions that are longer than that, and how long each may be. These numbers only go down.
LIMITS = {"desk.py handle": 86}


# How many lines each function has: {"desk.py handle": 86, ...}
def lengths():
    found = {}
    for path in [*DESK.glob("*.py"), *DESK.glob("lending/*.py")]:
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if isinstance(node, ast.FunctionDef):
                found[f"{path.relative_to(DESK).as_posix()} {node.name}"] = node.end_lineno - node.lineno + 1
    return found


# What's wrong with these lengths, one sentence for each function.
def complaints(limits, measured):
    return []


def test_no_function_grows():
    assert complaints(LIMITS, lengths()) == []
```

If you've solved the last lesson differently, your `handle` may not have exactly 86 lines. The test will soon tell you your number.

```predict
question: A rule "no function over 20 lines, from today on" would be simpler. What would happen?
choice: Everybody would clean up at once
choice: The test would be red from the first day, and soon nobody would look at it
answer: The test would be red from the first day, and soon nobody would look at it
explain: A guard that always shouts is no guard. The ratchet is green today, and it goes red at the moment when somebody makes it worse. You don't need permission or a plan for that, and you can do it in any project, on any day.
```

```check
run "cd desk-muddy; ../kit/.venv/Scripts/python -c \"import sys; sys.path.insert(0, 'tests'); import test_ratchet as t; print(t.NORMAL, 'desk.py handle' in t.lengths())\"" stdout="20 True" -- Create tests/test_ratchet.py in desk-muddy.
```

## Your turn: the ratchet {#the-ratchet}

Write `complaints(limits, measured)`. Both are dictionaries from a function's name to a number of lines. A function without a limit may have `NORMAL` lines. By hand:

| Function | Limit | Measured | What it says |
|---|---|---|---|
| `big` | 91 | 95 | `big has 95 lines, and may have 91` |
| `new` | none | 35 | `new has 35 lines, and may have 20` |
| `better` | 40 | 30 | `better has only 30 lines: lower its limit from 40` |
| `old` | 50 | not there | `old is gone: remove its limit` |
| `same` | 25 | 25 | nothing |
| `small` | none | 3 | nothing |

The third row is what makes it a ratchet. If you make a function shorter and the limit stays, somebody can fill it up again.

It returns a list of these sentences: first those about functions that are there, in the order of `measured`, and then those about the ones that are gone.

```hints
nudge: Which dictionary do you go through? Is there something that you'd never see that way?
concept: Go through measured first. For each function you need its limit, or 20. Too many lines is one complaint, and too few is another, but only if it has a limit of its own. Then go through limits, for those that aren't measured any more.
shape: limit = limits.get(name, NORMAL). Then if lines > limit, and elif name in limits and lines < limit. At the end, for name in limits: if name not in measured.
answer: In tests/test_ratchet.py:
~~~python
def complaints(limits, measured):
    found = []
    for name, lines in measured.items():
        limit = limits.get(name, NORMAL)
        if lines > limit:
            found.append(f"{name} has {lines} lines, and may have {limit}")
        elif name in limits and lines < limit:
            found.append(f"{name} has only {lines} lines: lower its limit from {limit}")
    return found + [f"{name} is gone: remove its limit" for name in limits if name not in measured]
~~~
Run the tests. If it complains about handle, enter your number in LIMITS. Then git add tests, and git commit -m "No function may grow".
The slip to look for is a missing name in limits in the elif. Then every short function is told to lower a limit that it hasn't got.
```

```check
run "cd desk-muddy; ../kit/.venv/Scripts/python -c \"import sys; sys.path.insert(0, 'tests'); from test_ratchet import complaints; print('; '.join(complaints({'big': 91, 'better': 40, 'old': 50, 'same': 25}, {'big': 95, 'new': 35, 'better': 30, 'same': 25, 'small': 3})))\"" stdout="big has 95 lines, and may have 91; new has 35 lines, and may have 20; better has only 30 lines: lower its limit from 40; old is gone: remove its limit" -- Four of the six have something to complain about, in the words of the table.
run "cd desk-muddy; ../kit/.venv/Scripts/python -c \"import sys; sys.path.insert(0, 'tests'); from test_ratchet import complaints; print(complaints({'a': 30, 'b': 15}, {'c': 20, 'b': 15, 'a': 30}), complaints({'b': 15}, {'b': 16}))\"" stdout="[] ['b has 16 lines, and may have 15']" -- A function at its limit is fine, and a limit below 20 counts too.
run "cd desk-muddy; ../kit/.venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- With your own number for handle, all tests should pass.
run "cd desk-muddy; git log --format=%s -3 -- tests/test_ratchet.py" stdout="No function may grow" -- Commit the ratchet.
```

## What nobody needs {#what-nobody-needs}

The cheapest repair is deleting. What's gone needn't be understood or moved. But how do you know that something's dead? You need two witnesses:

1. **Coverage:** does it ever run? Let all your days run under it. `-a` adds each to the ones before:

```
cat tests/days/busy.txt | ../kit/.venv/Scripts/python -m coverage run -a desk.py
../kit/.venv/Scripts/python -m coverage report -m
```

(Delete `desk.json` before each day.) With all days, three pieces remain: lines 22 to 25 in `report.py`, and in `util.py` the body of `fine_text` and two lines near the top.

2. **Search:** does anybody mention it? `git grep -n fine_text` finds only the line where it's defined. And `git grep -n "report.export"` finds `export2`, but nobody who calls `export`.

```predict
question: The two lines near the top of util.py have never run either. Are they dead?
choice: Yes, coverage says so
choice: No, your days all begin with an empty folder
answer: No, your days all begin with an empty folder
explain: They read desk.json, if it exists. In the library they run every morning. In your tests they never do. Coverage says "I've never seen it run", and that isn't the same as "nobody needs it". So you ask both witnesses. And you've found a hole in your net, too.
```

Delete `export` from `report.py` and `fine_text` from `util.py`. Then look at `util.py`. Who still needs `import fees` there? Nobody, so it goes as well. And with it goes the circle on your map. It hung on one dead function.

Run the tests, and commit: `git commit -am "Remove two functions that nobody calls"`.

```check
run "cd desk-muddy; ../kit/.venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- All days should pass as before.
lacks desk-muddy/util.py "fine_text" -- fine_text can go.
lacks desk-muddy/util.py "import fees" -- Nothing in util.py needs fees any more.
run "cd desk-muddy; git log --format=%s -5" stdout="Remove two functions that nobody calls" -- Commit it.
```

## A place for the rule {#a-place-for-the-rule}

Now for the 28 days. You'd like to move the rule out, but everything in this program holds on to `util.data`, and that's read from a file on import. You can't get hold of one piece.

What you need is a **seam**: a place where you can take something apart without tearing it. In code that's a place where you can put in something else, without changing the code around it. Often it's enough that a function gets what it needs, and doesn't fetch it. Create the folder `lending`, and in it:

```python file=desk-muddy/lending/loans.py
"""The rules for lending. Nothing here knows where the data is kept."""

from datetime import date, timedelta


# The day on which a loan has to be back. A loan is {"member": ..., "day": the day it was lent},
# and kind is what its member is: "", "child" or "teacher".
def due_day(loan, kind):
    due = date.fromisoformat(loan["day"]) + timedelta(days=56 if kind == "teacher" else 28)
    return due + timedelta(days=1) if due.weekday() == 6 else due


def days_late(loan, kind, today):
    return max(0, (date.fromisoformat(today) - due_day(loan, kind)).days)


# In cents.
def fine(loan, kind, today):
    return days_late(loan, kind, today) * (5 if kind == "child" else 10)
```

No `util`, no file. Try it without any library:

```
../kit/.venv/Scripts/python -c "from lending import loans; print(loans.due_day({'day': '2026-03-01'}, 'teacher'))"
```

It prints `2026-04-27`. You couldn't ask any part of the old program such a question.

```predict
question: The clean desk has a table, LOAN_DAYS[kind], which stops with a KeyError if it doesn't know the kind. Here it says "56 if teacher, else 28". Why not take the better version?
choice: Because a table is slower
choice: Because the old desk gives an unknown kind 28 days, and today nothing should change
answer: Because the old desk gives an unknown kind 28 days, and today nothing should change
explain: Perhaps there's a member in the library's file with the kind "student", whom you know nothing about. With the table, the desk would stop when they come. Maybe the table is better. But that would be a change of behaviour, and it gets a commit of its own, with the other hat on.
```

```check
run "cd desk-muddy; ../kit/.venv/Scripts/python -c \"from lending import loans; print(loans.due_day({'day': '2026-03-01'}, 'student'), loans.fine({'day': '2026-03-02'}, 'child', '2026-04-02'))\"" stdout="2026-03-30 15" -- Create lending/loans.py in desk-muddy.
```

## One place after another {#one-place-after-another}

The new place is there, and nobody uses it. The old program goes on as before. Now you send one place after another there, and **run the tests after each one**. In `desk.py`, add `from lending import loans` at the top. In `lend`, this replaces the calculation above the last `print`:

```python
                d = loans.due_day(data["loans"][w[1]], data["members"][w[2]]["kind"])
```

In `return`, below `l = data["loans"][w[1]]`:

```python
            kind = data["members"][l["member"]]["kind"]
            late = loans.days_late(l, kind, w[2])
            if late > 0:
                print(w[1], "back,", late, "days late:", fees.money(loans.fine(l, kind, w[2])))
```

In `report.py`, import `loans` too. In `overdue`:

```python
        d = loans.due_day(l, util.data["members"][l["member"]]["kind"])
```

And in `receipt`, everything inside `if l["member"] == m:`:

```python
            kind = util.data["members"][m]["kind"]
            print("  " + util.data["books"][b]["title"] + ", due", loans.due_day(l, kind))
            total = total + loans.fine(l, kind, today)
```

Now nobody calls `days_late` in `fees.py`. You know what to do.

**Break it:** in `lending/loans.py`, turn the 6 for Sunday into a 5, and run the tests.

```predict
question: The rule for Sundays stood in five places. Now you've broken it in one. What do you notice?
choice: Only one of the commands is wrong
choice: Lend, overdue, receipt and return are all wrong at once
answer: Lend, overdue, receipt and return are all wrong at once
explain: That sounds worse, and it's what you want. A fault that's wrong everywhere is seen on the first day. When Sam forgot two of the places, it took months until somebody noticed: you.
```

Put the 6 back. The ratchet complains as well, because `handle` got shorter. Lower its limit, and commit: `git add .`, `git commit -m "Lend, return, overdue and receipt share one rule"`.

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()); r = subprocess.run([sys.executable, pathlib.Path('../desk-muddy/desk.py').resolve()], input='add-book A1 Emma; add-book A2 Ulysses; add-book A3 It; add-member K1 Kit child; add-member S1 Pat student; add-member T1 Eve teacher; lend A1 K1 2026-05-03; lend A2 S1 2026-05-04; lend A3 T1 2026-05-10; books; search zzz; stats 2026-06-01; overdue 2026-06-01; export; receipt K1 2026-06-04; receipt S1 2026-06-04; receipt T1 2026-07-08; receipt X9 2026-06-04; overdue 2026-07-07; return A1 2026-06-04; return A2 2026-06-05; stats 2026-07-06; stats 2026-07-07; return A3 2026-07-08; overdue 2026-08-01'.replace('; ', '\\n'), cwd=d, capture_output=True, text=True); print('; '.join((r.stdout + r.stderr[-90:] + (d / 'loans.csv').read_text()).split('\\n')))\"" stdout="A1 Emma; A2 Ulysses; A3 It; K1 Kit; S1 Pat; T1 Eve; A1 to K1, due 2026-06-01; A2 to S1, due 2026-06-01; A3 to T1, due 2026-07-06; A1 Emma: K1 until 2026-06-01; A2 Ulysses: S1 until 2026-06-01; A3 It: T1 until 2026-07-06; 3 books, 3 out, 1 late; nothing is overdue; 3 loans in loans.csv; Kit;   Emma, due 2026-06-01;   to pay today: 0.15; Pat;   Ulysses, due 2026-06-01;   to pay today: 0.30; Eve;   It, due 2026-07-06;   to pay today: 0.20; no member X9; A1 Emma: K1 Kit, 36 days; A2 Ulysses: S1 Pat, 36 days; A3 It: T1 Eve, 1 days; A1 back, 3 days late: 0.15; A2 back, 4 days late: 0.40; 3 books, 1 out, 1 late; 3 books, 1 out, 1 late; A3 back, 2 days late: 0.20; nothing is overdue; book,member,due; A1,K1,2026-05-31; A2,S1,2026-06-01; A3,T1,2026-07-05;" -- The desk should still answer as before, its faults included. An unknown kind has 28 days.
run "cd desk-muddy; ../kit/.venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- All tests should pass, the ratchet included.
run "cd desk-muddy; git grep -c loans\\. -- desk.py report.py; git grep -n days_late -- fees.py" stdout="report.py:" without="def days_late" exit=1 -- desk.py and report.py should use loans, and days_late should be gone from fees.py.
run "cd desk-muddy; git log --format=%s -5" stdout="Lend, return, overdue and receipt share one rule" -- Commit it.
```

## Two places were wrong {#two-places-were-wrong}

`stats` and `export` still count for themselves, and they don't know about Sundays. You've left that alone for a whole lesson. Now you change hats. You asked at the library, and they said: "Monday, of course. Everywhere."

In `report.py`, in `export2`, the due day in the line with `f.write` becomes:

```python
str(loans.due_day(l, util.data["members"][l["member"]]["kind"]))
```

And in `stats`, the `if` and a line above it:

```python
        l = util.data["loans"][b]
        if loans.days_late(l, util.data["members"][l["member"]]["kind"], today) > 0:
```

Now your days have to fail. The answers have changed, and that was the point. Delete the `.out` files of the days that fail, run the tests twice, and read what's different:

```
git diff tests
```

```
-4 books, 4 out, 1 late
+4 books, 4 out, 0 late
-B1,M1,2026-03-29
+B1,M1,2026-03-30
```

(And for the teacher's Sunday, April 26 becomes April 27.) Every changed line has to be one that you can explain. That's the whole review.

```predict
question: What if there'd been another changed line, say in a receipt?
choice: Then the receipt was probably wrong too, and it's right now
choice: Then you stop, because you didn't mean to change it
answer: Then you stop, because you didn't mean to change it
explain: Recording new answers is easy, and that's the danger of such tests. If you simply accept whatever is new, they catch nothing any more. So first you say what should change, and then you look if it's that and nothing else.
```

`loan_days` and `days_between` in `util.py` have no users now, so delete them. Remove the entry from `MAP.md` under "Looks wrong". Commit: `git add .`, `git commit -m "Count Mondays in stats and export too"`.

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()); r = subprocess.run([sys.executable, pathlib.Path('../desk-muddy/desk.py').resolve()], input='add-book A1 Emma; add-book A2 Ulysses; add-book A3 It; add-member K1 Kit child; add-member S1 Pat student; add-member T1 Eve teacher; lend A1 K1 2026-05-03; lend A2 S1 2026-05-04; lend A3 T1 2026-05-10; books; search zzz; stats 2026-06-01; overdue 2026-06-01; export; receipt K1 2026-06-04; receipt S1 2026-06-04; receipt T1 2026-07-08; receipt X9 2026-06-04; overdue 2026-07-07; return A1 2026-06-04; return A2 2026-06-05; stats 2026-07-06; stats 2026-07-07; return A3 2026-07-08; overdue 2026-08-01'.replace('; ', '\\n'), cwd=d, capture_output=True, text=True); print('; '.join((r.stdout + r.stderr[-90:] + (d / 'loans.csv').read_text()).split('\\n')))\"" stdout="A1 Emma; A2 Ulysses; A3 It; K1 Kit; S1 Pat; T1 Eve; A1 to K1, due 2026-06-01; A2 to S1, due 2026-06-01; A3 to T1, due 2026-07-06; A1 Emma: K1 until 2026-06-01; A2 Ulysses: S1 until 2026-06-01; A3 It: T1 until 2026-07-06; 3 books, 3 out, 0 late; nothing is overdue; 3 loans in loans.csv; Kit;   Emma, due 2026-06-01;   to pay today: 0.15; Pat;   Ulysses, due 2026-06-01;   to pay today: 0.30; Eve;   It, due 2026-07-06;   to pay today: 0.20; no member X9; A1 Emma: K1 Kit, 36 days; A2 Ulysses: S1 Pat, 36 days; A3 It: T1 Eve, 1 days; A1 back, 3 days late: 0.15; A2 back, 4 days late: 0.40; 3 books, 1 out, 0 late; 3 books, 1 out, 1 late; A3 back, 2 days late: 0.20; nothing is overdue; book,member,due; A1,K1,2026-06-01; A2,S1,2026-06-01; A3,T1,2026-07-06;" -- stats and export should know about Sundays, and everything else should be as before.
run "cd desk-muddy; ../kit/.venv/Scripts/python -m pytest -q" stdout="passed" without="failed" -- All tests should pass with the new answers.
run "cd desk-muddy; git log --format=%s -1 -- tests/days" stdout="Count Mondays in stats and export too" -- Commit the new answers together with the repair.
```

## Growing around it {#growing-around-it}

`handle` is still a chain of eleven branches that print. You want to have commands like in the clean desk: functions that get the data and return lines. But not all at once.

In the rainforest there's a fig that grows around a tree. For years they stand together. In the end the fig stands alone, and the tree inside is gone. Martin Fowler named a way of rebuilding after it, the **strangler fig**: the new one is put in front of the old one, takes over one piece after another, and passes on the rest.

```python file=desk-muddy/lending/views.py
"""Commands that only look. Each gets the data and the words after its name, and returns lines."""

from lending import loans


def kind_of(data, loan):
    return data["members"][loan["member"]]["kind"]


def books(data):
    lines = []
    for book, about in sorted(data["books"].items()):
        loan = data["loans"].get(book)
        where = f"{loan['member']} until {loans.due_day(loan, kind_of(data, loan))}" if loan else "in"
        lines.append(f"{book} {about['title']}: {where}")
    return lines


VIEWS = {"books": books}
```

In `desk.py`, add `from lending.views import VIEWS`, and put this in front of the chain, so that its first `if` becomes an `elif`:

```python
    w = line.split(" ")
    if w[0] in VIEWS:
        for answer in VIEWS[w[0]](data, *w[1:]):
            print(answer)
    elif w[0] == "add-book":
```

Now the new `books` answers, and the old branch is never reached. Delete it. Imports that nobody needs any more go too. The tests are green, the limit gets lower, and you commit: `git add .`, `git commit -m "Answer books from the new part"`.

```predict
question: You have to go home now, and tomorrow there's something more urgent. In what state is the desk?
choice: Half finished, nobody can use it
choice: It works, one command is new and ten are old
answer: It works, one command is new and ten are old
explain: That's the difference from the rewrite. You can stop after any command, for a day or for ever. Perhaps some old branches will never be moved, because nobody ever changes them. Then they cost nothing.
```

```check
run "cd desk-muddy; ../kit/.venv/Scripts/python -c \"from lending.views import VIEWS; print(VIEWS['books']({'books': {'B2': {'title': 'Emma'}, 'B1': {'title': 'Dune'}}, 'members': {'M1': {'name': 'Ada', 'kind': ''}}, 'loans': {'B1': {'member': 'M1', 'day': '2026-03-02'}}}))\"" stdout="['B1 Dune: M1 until 2026-03-30', 'B2 Emma: in']" -- lending/views.py should answer books.
contains desk-muddy/desk.py "in VIEWS" -- desk.py should ask VIEWS first.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()); r = subprocess.run([sys.executable, pathlib.Path('../desk-muddy/desk.py').resolve()], input='add-book A1 Emma; add-book A2 Ulysses; add-book A3 It; add-member K1 Kit child; add-member S1 Pat student; add-member T1 Eve teacher; lend A1 K1 2026-05-03; lend A2 S1 2026-05-04; lend A3 T1 2026-05-10; books; search zzz; stats 2026-06-01; overdue 2026-06-01; export; receipt K1 2026-06-04; receipt S1 2026-06-04; receipt T1 2026-07-08; receipt X9 2026-06-04; overdue 2026-07-07; return A1 2026-06-04; return A2 2026-06-05; stats 2026-07-06; stats 2026-07-07; return A3 2026-07-08; overdue 2026-08-01'.replace('; ', '\\n'), cwd=d, capture_output=True, text=True); print('; '.join((r.stdout + r.stderr[-90:] + (d / 'loans.csv').read_text()).split('\\n')))\"" stdout="A1 Emma; A2 Ulysses; A3 It; K1 Kit; S1 Pat; T1 Eve; A1 to K1, due 2026-06-01; A2 to S1, due 2026-06-01; A3 to T1, due 2026-07-06; A1 Emma: K1 until 2026-06-01; A2 Ulysses: S1 until 2026-06-01; A3 It: T1 until 2026-07-06; 3 books, 3 out, 0 late; nothing is overdue; 3 loans in loans.csv; Kit;   Emma, due 2026-06-01;   to pay today: 0.15; Pat;   Ulysses, due 2026-06-01;   to pay today: 0.30; Eve;   It, due 2026-07-06;   to pay today: 0.20; no member X9; A1 Emma: K1 Kit, 36 days; A2 Ulysses: S1 Pat, 36 days; A3 It: T1 Eve, 1 days; A1 back, 3 days late: 0.15; A2 back, 4 days late: 0.40; 3 books, 1 out, 0 late; 3 books, 1 out, 1 late; A3 back, 2 days late: 0.20; nothing is overdue; book,member,due; A1,K1,2026-06-01; A2,S1,2026-06-01; A3,T1,2026-07-06;" -- The desk should answer as before.
run "cd desk-muddy; ../kit/.venv/Scripts/python -m pytest -q; git log --format=%s -3" stdout="Answer books from the new part" without="failed" -- Lower the limit until the tests pass, and commit.
```

## Three ways to change it while it runs {#three-ways}

| | What you do | When |
|---|---|---|
| **Seam** | Give a function what it needs, so that something else can be put in | You can't get hold of a piece to test it |
| **Strangler fig** | Put the new one in front, and move over command by command | Whole pieces are asked from outside, such as commands or pages |
| **Branch by abstraction** | Put one function in between, move everybody to it, then change what's behind it | Something deep inside, that everybody uses |

You've done the first two. And without knowing it, you've done half of the third. Everybody now asks `due_day`. So you could change how it knows the answer, for instance store the due day with the loan, as the clean desk does. For some time there would be loans of both kinds in the file:

```trace python Behind one function
from datetime import date, timedelta

def due_day(loan):
    if "due" in loan:
        return date.fromisoformat(loan["due"])
    return date.fromisoformat(loan["day"]) + timedelta(days=28)

old_loan = {"member": "M1", "day": "2026-03-02"}
new_loan = {"member": "M1", "due": "2026-03-30"}
print(due_day(old_loan), due_day(new_loan))
> How many other functions have to know that there are two kinds of loans?
```

"Branch" here doesn't mean a branch in Git. On the contrary: it's how you *avoid* one that lives for weeks. Old and new are side by side on `main`, and work.

```predict
question: When may the old way in due_day be deleted?
choice: As soon as the new one works
choice: When there's no loan left in the file without a due day
answer: When there's no loan left in the file without a due day
explain: The code would be ready at once, but the data isn't. After 56 days all old loans should be back, or you convert the file once, as in 02-04-03. Such a last step is often forgotten, and then two ways live side by side for ever. So write it into DEBT.md, with the event.
```

## A fence around the new part {#a-fence}

The new part is clean because you've just written it. In half a year someone in a hurry will write `import util` in `lending/views.py`, and it begins again. Kit has `archcheck`, from 03-06-01. Tell it the rule:

```toml file=desk-muddy/architecture.toml
# What the clean part may import. The old files beside it may import what they like.
unchecked = ["*.py", "tests/**/*.py"]

[parts]
lending = ["datetime", "pathlib"]
```

The old part may use the new one, never the other way round. That way the new one can stand alone some day. And so that somebody asks, also create `done.toml`:

```toml
# What "done" means for the desk. Kit asks: python ../kit/done.py .

[commands]
tests = "python -m pytest -q"
imports = "python ../kit/archcheck.py ."

[limits]
staged_lines = 400
```

```
../kit/.venv/Scripts/python ../kit/done.py .
```

```
yes  tests
yes  imports
yes  size
done
```

Commit both: `git add .`, `git commit -m "Keep the old part out of the new one"`.

```check
run "cd desk-muddy; ../kit/.venv/Scripts/python ../kit/archcheck.py ." stdout="0 problems" -- Nothing in lending may import from the old files.
run "cd desk-muddy; ../kit/.venv/Scripts/python ../kit/done.py ." stdout="yes  imports" -- done.toml should ask for the tests and the imports.
run "cd desk-muddy; git log --format=%s -3 -- architecture.toml" stdout="Keep the old part out of the new one" -- Commit it.
```

## Your turn: the rest of report {#the-rest-of-report}

`books` has moved. Four commands that only look are still in the old part: `overdue`, `export`, `receipt` and `stats`.

- Move them to `lending/views.py`, **one at a time**, each with its own commit. The days pass after each one, without new `.out` files.
- When `report.py` is empty, delete it. `fees.py` then has only `money` left. Move that too, and delete the file.
- `faults.py` looks for text in files that are gone. It's done its work, so delete it.
- The limit of `handle` is what `handle` is. `done.py` says `done`.
- `lend`, `return` and the others that change something stay where they are.

You may look at `views.py` in `desk-clean`. Its loans have a due day, though, and yours have to ask `loans.due_day`.

```hints
nudge: Which of the four is the shortest? What does it need besides the data?
concept: The functions print, and the new ones return lines. So collect in a list what was printed. util.data becomes the parameter data, and the words after the command become the other parameters.
shape: def stats(data, today): late is the number of loans for which loans.days_late(loan, kind_of(data, loan), today) > 0, and it returns a list with one line. Then "stats": stats goes into VIEWS, and the branch in desk.py goes away. An empty overdue list becomes ["nothing is overdue"], and lines or [...] does that.
answer: All four, in lending/views.py. With import pathlib at the top, and money below the imports:
~~~python
def money(cents):
    return f"{cents // 100}.{cents % 100:02}"
~~~
~~~python
def overdue(data, today):
    lines = []
    for book, loan in sorted(data["loans"].items()):
        late = loans.days_late(loan, kind_of(data, loan), today)
        if late:
            member = loan["member"]
            lines.append(f"{book} {data['books'][book]['title']}: {member} {data['members'][member]['name']}, {late} days")
    return lines or ["nothing is overdue"]


def export(data):
    rows = [f"{book},{loan['member']},{loans.due_day(loan, kind_of(data, loan))}" for book, loan in sorted(data["loans"].items())]
    pathlib.Path("loans.csv").write_text("\n".join(["book,member,due", *rows]) + "\n", encoding="utf-8")
    return [f"{len(rows)} loans in loans.csv"]


def receipt(data, member, today):
    if member not in data["members"]:
        return [f"no member {member}"]
    about, lines, total = data["members"][member], [], 0
    for book, loan in sorted(data["loans"].items()):
        if loan["member"] == member:
            lines.append(f"  {data['books'][book]['title']}, due {loans.due_day(loan, about['kind'])}")
            total += loans.fine(loan, about["kind"], today)
    return [about["name"], *lines, f"  to pay today: {money(total)}"]


def stats(data, today):
    late = sum(loans.days_late(loan, kind_of(data, loan), today) > 0 for loan in data["loans"].values())
    return [f"{len(data['books'])} books, {len(data['loans'])} out, {late} late"]


VIEWS = {"books": books, "export": export, "overdue": overdue, "receipt": receipt, "stats": stats}
~~~
In desk.py, from lending.views import VIEWS, money, and money(...) in place of fees.money(...). One commit for each command, such as git commit -am "Answer stats from the new part", and at the end git add -A, and git commit -m "Take away the old reports".
The slip to look for is total += in receipt without the loans of others being left out: if loan["member"] == member.
```

```check
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys, tempfile; d = pathlib.Path(tempfile.mkdtemp()); r = subprocess.run([sys.executable, pathlib.Path('../desk-muddy/desk.py').resolve()], input='add-book A1 Emma; add-book A2 Ulysses; add-book A3 It; add-member K1 Kit child; add-member S1 Pat student; add-member T1 Eve teacher; lend A1 K1 2026-05-03; lend A2 S1 2026-05-04; lend A3 T1 2026-05-10; books; search zzz; stats 2026-06-01; overdue 2026-06-01; export; receipt K1 2026-06-04; receipt S1 2026-06-04; receipt T1 2026-07-08; receipt X9 2026-06-04; overdue 2026-07-07; return A1 2026-06-04; return A2 2026-06-05; stats 2026-07-06; stats 2026-07-07; return A3 2026-07-08; overdue 2026-08-01'.replace('; ', '\\n'), cwd=d, capture_output=True, text=True); print('; '.join((r.stdout + r.stderr[-90:] + (d / 'loans.csv').read_text()).split('\\n')))\"" stdout="A1 Emma; A2 Ulysses; A3 It; K1 Kit; S1 Pat; T1 Eve; A1 to K1, due 2026-06-01; A2 to S1, due 2026-06-01; A3 to T1, due 2026-07-06; A1 Emma: K1 until 2026-06-01; A2 Ulysses: S1 until 2026-06-01; A3 It: T1 until 2026-07-06; 3 books, 3 out, 0 late; nothing is overdue; 3 loans in loans.csv; Kit;   Emma, due 2026-06-01;   to pay today: 0.15; Pat;   Ulysses, due 2026-06-01;   to pay today: 0.30; Eve;   It, due 2026-07-06;   to pay today: 0.20; no member X9; A1 Emma: K1 Kit, 36 days; A2 Ulysses: S1 Pat, 36 days; A3 It: T1 Eve, 1 days; A1 back, 3 days late: 0.15; A2 back, 4 days late: 0.40; 3 books, 1 out, 0 late; 3 books, 1 out, 1 late; A3 back, 2 days late: 0.20; nothing is overdue; book,member,due; A1,K1,2026-06-01; A2,S1,2026-06-01; A3,T1,2026-07-06;" -- Every command should answer as before.
missing desk-muddy/report.py -- When the last command has moved, delete report.py.
missing desk-muddy/fees.py -- fees.py should be gone too.
missing desk-muddy/faults.py -- faults.py has done its work.
run "cd desk-muddy; ../kit/.venv/Scripts/python -c \"import sys; sys.path.insert(0, 'tests'); import test_ratchet as t; from lending.views import VIEWS; print(sorted(VIEWS)[:5], t.complaints(t.LIMITS, t.lengths()), t.lengths()['desk.py handle'] <= 75)\"" stdout="['books', 'export', 'overdue', 'receipt', 'stats'] [] True" -- The five commands should be in VIEWS, and handle's limit should be its length.
run "cd desk-muddy; ../kit/.venv/Scripts/python ../kit/done.py ." stdout="yes  tests" -- done.py should say yes to everything.
run "cd desk-muddy; git grep -l timedelta -- *.py" stdout="lending/loans.py" without="desk.py" -- Only loans.py should count days.
run "cd desk-muddy; git log --format=%s -1 -- tests/days" stdout="Count Mondays in stats and export too" -- The recorded answers shouldn't have changed since the repair.
run "cd kit; .venv/Scripts/python -c \"import subprocess; git = lambda *a: subprocess.run(['git', '-C', '../desk-muddy', *a], capture_output=True, text=True).stdout; print(repr(git('status', '--porcelain')), len(git('log', '--format=%h', '--', 'lending/views.py').split()) >= 5)\"" stdout="'' True" -- Commit each command on its own: views.py should have at least five commits.
```

**What these checks establish, and what they don't.** They play days that aren't yours, on a Sunday and with a kind of member that nobody knows. They look if the old files are gone and if you've moved one command at a time. They don't say that the desk is beautiful now, and it isn't. `handle` still has more than 60 lines, and `util` still reads a file on import. But the part that changes most has a place, a rule stands in one spot, and nothing can get worse without someone noticing.

```predict
question: You'd like an agent to do such a rescue. How do you set it up, so that you can look away between the steps?
explain: As a loop with a guard that isn't the agent: "Move one command. Run done.py. If it says done, commit with the command's name, and take the next one. If it doesn't, go back to the last commit, and try a smaller step. Never change a file in tests/days. Never raise a number in LIMITS. After three failures in a row, stop, and tell me what you've learned." Two of these sentences matter most: the ones that protect the net and the ratchet. Otherwise the easiest way to get green is to loosen them. And you check just that, with git log -- tests/days, as the check above did.
```

## What you can do now

- **A rewrite chases a goal that moves,** and forgets what only the code knew.
- **First a ratchet, then the repairs.** It may not get worse from today on.
- **Dead code needs two witnesses:** it never runs, and nobody mentions it.
- **One rule, one place, and everybody asks there.** Then you can change what's behind it.
- **The new part grows around the old one,** with a fence. After each step you may stop.

**Next:** 03-11-01. All your projects work, but could somebody else find their way in? Documents that stay true.
