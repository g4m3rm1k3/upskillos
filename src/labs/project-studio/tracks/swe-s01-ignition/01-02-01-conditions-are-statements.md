---
title: Conditions Are Statements: Truth Tables, Short-Circuits and Truthiness
runtime: python
---

Here is a condition from a log-processing script. `has_error` says whether a line contains `error`, and `has_debug` whether it contains `debug`:

```python
if not (not has_error or has_debug):
    keep(line)
```

Which lines does it keep? Most people can't say without slowing right down, and many guess wrong. Conditions like this are everywhere in real code, and they're one of the easiest places for a bug to hide, whether a person or an AI tool wrote the code. This lesson gives you a way to read any condition exactly, and starts Kit's second tool, `filter`, which keeps the lines that match a query.

**By the end you can:**

- Write the truth table for a condition of two or three propositions, and use it to say exactly which inputs make the condition true.
- Predict which parts of an `and` / `or` expression Python evaluates, and use that order to guard an operation that could fail.
- Spot a condition that tests a value's truthiness when it means something else, such as `if line.find(term):`, and rewrite it to say what it means.

**You need:** module 1.1 (lessons 01-01-01 to 01-01-04) and its `kit` folder. Every command runs inside `kit`.

## A condition nobody can read

Each of `has_error` and `has_debug` is a **proposition**: a statement that is either true or false. "This line contains `error`" is a proposition about one line. The condition combines the two with three **logical operators**: `not` flips true and false; `a or b` is true when at least one of them is; `a and b` is true only when both are.

```predict
question: Which lines does `not (not has_error or has_debug)` keep?
choice: Lines with error, or with debug
choice: Lines with error but without debug
choice: Lines with neither error nor debug
choice: Lines with debug but without error
answer: Lines with error but without debug
explain: Work outward. `not has_error or has_debug` is true when the line lacks error or has debug. The outer `not` keeps exactly the other lines: those that have error and lack debug. The next step checks this mechanically, with no cleverness needed.
```

To try `filter` on something real you need a log file. As in 01-01-01, a small script makes it, so the bytes are exact:

```python file=kit/make_log.py
lines = [
    b"info: start\n",
    b"error: disk full\n",
    b"debug: error counter reset\n",
    b"warning: slow response\n",
    b"error: retry failed, debug id 7\n",
    b"info: done\n",
]
with open("samples/app.log", "wb") as file:
    file.write(b"".join(lines))
print("wrote samples/app.log")
```

`b"".join(lines)` glues the byte strings together with nothing between them. Save it and run `.venv/bin/python make_log.py`: it prints `wrote samples/app.log`. Line 3 is the interesting one. It's a debug line that mentions `error`, and a query for errors has to decide what to do with it.

```check
run "cd kit; .venv/Scripts/python make_log.py" stdout="wrote samples/app.log" -- make_log.py should write the six lines to samples/app.log.
file kit/samples/app.log
```

## Truth tables

Two propositions can be true or false in exactly four combinations. A **truth table** lists all four and the value of an expression in each. Because it covers every case, it doesn't predict the answer, it *is* the answer: there's nothing left over to be wrong about.

This script prints one, with a column for each operator and two for the conditions from the opening. `str(a).ljust(6)` pads the word to six characters so the columns line up. The column `a != b` is **exclusive or**, **XOR**: true when exactly one of the two is true. Everyday English "or" is often exclusive ("tea or coffee?"), but Python's `or` never is: `a or b` is true when both are.

```python file=kit/truth.py
# a: the line contains "error"    b: the line contains "debug"
print("a      b      | a and b | a or b | a != b | not (not a or b) | a and not b")
for a in [False, True]:
    for b in [False, True]:
        print(
            str(a).ljust(6), str(b).ljust(6), "|",
            str(a and b).ljust(7), "|",
            str(a or b).ljust(6), "|",
            str(a != b).ljust(6), "|",
            str(not (not a or b)).ljust(16), "|",
            a and not b,
        )
```

Save it and run `.venv/bin/python truth.py`:

```
a      b      | a and b | a or b | a != b | not (not a or b) | a and not b
False  False  | False   | False  | False  | False            | False
False  True   | False   | True   | True   | False            | False
True   False  | False   | True   | True   | True             | True
True   True   | True    | True   | False  | False            | False
```

Read the two columns on the right. They agree in every row, so the two conditions are **equivalent**: they are true for exactly the same inputs, and either can replace the other. The tangled one is true only in the row where `a` is true and `b` is false. That's the plain reading, "has error and doesn't have debug", and the next lesson shows how to rewrite one form into the other without a table.

Why four rows? The first proposition has two possible values. For each of those, the second has two, so 2 × 2. A third proposition can be false or true beside every one of the four rows you already have, so the table doubles to eight. That is the same doubling as adding a switch to a byte in 01-01-01, and it gives 2ⁿ rows for `n` propositions. A table is exact, and it grows fast.

Now use one. The figure compares the tangled condition with any condition you type. Try to find a *different-looking* one that agrees in every row.

```figure
name: swe/TruthTable
caption: Work out each row before you show it. Then type a condition of your own, in Python, and see whether it means the same.
props: {"names": ["a", "b"], "columns": ["not (not a or b)"], "compare": true, "own": "a and not b"}
```

```check
run "cd kit; .venv/Scripts/python truth.py" stdout="True   False  | False   | True   | True   | True             | True" -- Print a row for each of the four combinations of a and b.
```

## How many conditions are there? {#how-many-conditions}

You can write endless conditions about `a` and `b`. How many different things can they *mean*?

A condition's meaning is its column in the truth table, and nothing else: two conditions with the same column can't be told apart by any input. So count columns. A column has four boxes, one for each row, and each box holds False or True.

```predict
question: How many different columns of four boxes are there, if each box is False or True?
answer: 16
explain: Two ways to fill the first box, times two for the second, the third and the fourth: 2 × 2 × 2 × 2 = 16. So however long a condition on two propositions looks, it is one of sixteen. With three propositions a column has eight boxes, and 2⁸ = 256 meanings.
verify: cd kit; .venv/Scripts/python -c "import itertools; print(len(list(itertools.product([False, True], repeat=4))))"
```

That is why a tangled condition so often turns out to have a short form. There are only sixteen meanings, and most of them have a plain name:

| True in | Conditions |
|---|---|
| No row | always false |
| 1 row | `a and b`, `a and not b`, `not a and b`, `not a and not b` |
| 2 rows | `a`, `b`, `not a`, `not b`, `a == b`, `a != b` |
| 3 rows | `a or b`, `a or not b`, `not a or b`, `not a or not b` |
| All 4 rows | always true |

1 + 4 + 6 + 4 + 1 = 16, so none is missing. The table also gives you a very quick test. If one condition is true in one row and another is true in three, they can't be equivalent, and you needn't compare the rows. The next lesson catches a famous mistake that way.

## What belongs to what {#what-belongs-to-what}

`a or b and c` has no brackets. Does it mean `(a or b) and c`, or `a or (b and c)`? Python picks the second, and the reason is easier to remember than the rule.

Write False as 0 and True as 1. Then `and` is **multiplication**: 1 × 1 is 1, and a single 0 makes the whole product 0. And `or` is close to **addition**: 0 + 0 is 0, and any 1 makes the total more than 0. (1 + 1 is 2, not 1, so for `or` you ask only whether the total is above zero.)

| a | b | a × b | a and b | a + b | a or b |
|---|---|---|---|---|---|
| 0 | 0 | 0 | False | 0 | False |
| 0 | 1 | 0 | False | 1 | True |
| 1 | 0 | 0 | False | 1 | True |
| 1 | 1 | 1 | True | 2 | True |

You already read 2 + 3 × 4 as 2 + (3 × 4). Logic was first written with those same signs, by George Boole in the 1840s, and programming languages kept the order: `and` before `or`, as × comes before +. `not` comes before both, as the minus in −2 + 3 belongs to the 2 alone.

```predict
question: A guest list says `is_member or has_ticket and is_adult`. A member who is not an adult and has no ticket arrives. Does the condition let them in?
choice: Yes
choice: No
answer: Yes
explain: `and` goes first, so it reads `is_member or (has_ticket and is_adult)`. Being a member is enough by itself, and the age test applies only to people with tickets. If the rule was "members and ticket holders, adults only", the code needs brackets: `(is_member or has_ticket) and is_adult`.
verify: cd kit; .venv/Scripts/python -c "a, b, c = True, False, False; print('Yes' if a or b and c else 'No')"
```

```figure
name: swe/TruthTable
caption: The same three words, grouped both ways. Show all eight rows, and read where they part.
props: {"names": ["a", "b", "c"], "columns": ["a or b and c", "(a or b) and c"], "compare": true}
```

Knowing the order lets you read other people's conditions. In your own, when `and` and `or` meet, put the brackets in anyway. They cost two characters, and they tell the reader you meant it.

## Kit's second tool: filter

`filter` reads lines and writes out only the lines that match a query. For now a query has two groups of terms:

- `--all` terms: the line must contain every one of them (AND);
- `--none` terms: the line must contain none of them (NOT, for each).

So `filter.py samples/app.log --all error --none debug` will keep the lines with `error` and without `debug`, the opening's condition.

Build it in two halves. This step decides which lines to keep. The next one reads the query from the command line. Two things are new:

- `for line in stream:` on a stream opened in binary mode gives one line at a time, as bytes, each ending in its `b"\n"`. The file is never read whole, as in 01-01-04.
- `sys.stdout.buffer.write(line)` writes those bytes out exactly. `print` would show `b'...'` and add a second newline.

`matches` never tries to prove that a line is good. It looks for a reason to reject it: one missing `--all` term is enough, and so is one `--none` term that's present. A line that gets past every reason to reject it matches. That is why `return True` stands alone at the end.

It's written with `find`, which returns the position where a term starts. **This version has a bug on purpose.** Type it as shown, and see if you can spot the bug before the program shows it to you.

```python file=kit/filter.py
import sys


# The query: a line matches when it contains every --all term and no --none term.
def matches(line, all_terms, none_terms):
    for term in all_terms:
        if not line.find(term):
            return False
    for term in none_terms:
        if line.find(term):
            return False
    return True


# Copy the lines that match from a stream of bytes to standard output.
def filter_lines(stream, all_terms, none_terms):
    for line in stream:
        if matches(line, all_terms, none_terms):
            sys.stdout.buffer.write(line)
```

```check
run "cd kit; .venv/Scripts/python -c \"from filter import matches; print(matches(b'debug: error counter', [b'error'], []))\"" stdout="True" -- matches(line, all_terms, none_terms) should accept a debug line that mentions error.
```

## Read the query from the command line {#read-the-query}

`main` turns the words you type into the two groups. Its one idea is a variable that remembers *which list we are filling*:

- `groups` is a dictionary with an empty list for each option.
- When a word is `--all` or `--none`, `group` becomes that list. Any other word is added to it.
- `group` starts as `None`, meaning no option has been seen yet. A term that arrives then has nowhere to go, so the program says so and stops.

`sys.exit("message")` prints the message to standard error and ends the process with status 1. You know both reasons from 01-01-02: a message on standard error can't be mistaken for data by the next program in a pipe, and any status except 0 tells the shell it failed.

`arg.encode("utf-8")` turns each term into bytes, because the lines are bytes, and Python won't look for text inside bytes.

```python file=kit/filter.py
import sys


# The query: a line matches when it contains every --all term and no --none term.
def matches(line, all_terms, none_terms):
    for term in all_terms:
        if not line.find(term):
            return False
    for term in none_terms:
        if line.find(term):
            return False
    return True


# Copy the lines that match from a stream of bytes to standard output.
def filter_lines(stream, all_terms, none_terms):
    for line in stream:
        if matches(line, all_terms, none_terms):
            sys.stdout.buffer.write(line)


def main():
    args = sys.argv[1:]
    if len(args) == 0:
        sys.exit("usage: filter.py FILE [--all TERM ...] [--none TERM ...]")

    groups = {"--all": [], "--none": []}
    group = None
    for arg in args[1:]:
        if arg in groups:
            group = groups[arg]
        elif group is None:
            sys.exit("filter.py: put --all or --none before " + arg)
        else:
            group.append(arg.encode("utf-8"))

    if args[0] == "-":
        filter_lines(sys.stdin.buffer, groups["--all"], groups["--none"])
    else:
        with open(args[0], "rb") as file:
            filter_lines(file, groups["--all"], groups["--none"])


if __name__ == "__main__":
    main()
```

```predict
question: Save it and run `.venv/bin/python filter.py samples/app.log --all error`. Three of the six lines contain `error`. How many of those three does it print?
answer: 1
explain: It prints `debug: error counter reset`, and also the three lines with no error at all. The two lines that *start* with error are missing. The next step reads the evidence.
```

```check
run "cd kit; .venv/Scripts/python filter.py samples/app.log --all error" stdout="info: start" -- Use line.find(term) for this step, as shown; you'll fix it shortly.
```

## Truthiness

Run it:

```
info: start
debug: error counter reset
warning: slow response
info: done
```

Almost exactly the wrong lines. Find out what `find` returned:

```
.venv/bin/python -c "print(b'error: disk full'.find(b'error'), b'info: start'.find(b'error'))"
```

It prints `0 -1`. `find` gives the *position* of the term, 0 for the very start, and -1 when the term isn't there. It doesn't answer "is it there?" at all.

So why did `if not line.find(term):` act on it? Because an `if` accepts any value, not only `True` and `False`. Python treats some values as false, and everything else as true. Values that count as false are called **falsy**: `False`, `None`, the number `0`, and empty things (`""`, `b""`, `[]`, `{}`). Everything else is **truthy**, including -1, and even the string `"False"`. That's **truthiness**.

Now trace the bug, line by line:

- `error: disk full`: `find` gives 0, which is falsy, so `not 0` is true and the line is rejected, though it contains `error`.
- `info: start`: `find` gives -1, which is truthy, so it passes, though it has no `error`.
- `debug: error counter reset`: `find` gives 7, truthy, so it passes, correctly, but by luck.

The condition tested *a number's truthiness* when it meant *a proposition*: "does the line contain the term?". `find` can't answer that. It answers "where?".

You've already relied on the opposite care. `count.py` says `if counts["characters"] is None:`, not `if not counts["characters"]:`.

```predict
question: If count.py used `if not counts["characters"]:` instead, what would it print for an empty file?
explain: "characters: not utf-8 text". An empty file has 0 characters, and 0 is falsy, so the test can't tell "no characters" from "not text". `is None` asks the question that was meant. A truthiness test is safe only when every falsy value really means the same thing.
```

## Your turn: ask the question you meant {#ask-what-you-meant}

`matches` has two loops, and each asks its question with `find`. Python has an operator that asks "is it there?" and answers `True` or `False`, never a position:

```
.venv/bin/python -c "print(b'error' in b'error: disk full', b'error' in b'info: start')"
```

It prints `True False`. For the opposite question there is `not in`: `b'z' not in b'abc'` is `True`.

`matches` works by finding a reason to reject a line. So before you change anything, decide what counts as a reason in each loop. The first loop goes through the `--all` terms, the second through the `--none` terms. Take the query `--all error --none debug`:

| Line | Contains `error`? | Contains `debug`? | First loop | Second loop |
|---|---|---|---|---|
| `error: disk full` | yes | no | goes on | goes on: keep it |
| `info: start` | no | no | rejects | |
| `debug: error counter reset` | yes | yes | goes on | rejects |

The two loops reject for opposite reasons. Say each reason aloud as a whole sentence, "reject the line if the term ...", and then write that sentence in Python.

Change the two `if` lines in `matches`, and nothing else. You're done when `.venv/bin/python filter.py samples/app.log --all error` prints the three lines that contain `error`.

```hints
nudge: Look at the first loop only. A term from --all is in your hand, and you have a line. What must be true about the two of them for the line to be thrown away?
concept: An --all term has to be there, so its loop rejects when the term is missing. A --none term must not be there, so its loop rejects when the term is present. One of the two conditions needs a not, and the other doesn't.
shape: Both conditions have the term on the left and the line on the right: term, then in or not in, then line. The return False under each stays as it is.
answer: The function with its two new conditions:
~~~python
def matches(line, all_terms, none_terms):
    for term in all_terms:
        if term not in line:
            return False
    for term in none_terms:
        if term in line:
            return False
    return True
~~~
Two slips to look for. With the two conditions swapped, --all error keeps exactly the lines you wanted gone. And line in term asks whether the whole line sits inside the word, which it never does.
```

With both changed, `.venv/bin/python filter.py samples/app.log --all error --none debug` prints only `error: disk full`, the opening's condition at work. And `filter` joins a pipeline: `.venv/bin/python filter.py samples/app.log --none info | .venv/bin/python count.py` counts the 4 lines that aren't info lines.

You could also have kept `find` and written `line.find(term) == -1`. It's correct, but every reader has to remember what -1 stands for. `in` says what you mean.

```check
run "cd kit; .venv/Scripts/python filter.py samples/app.log --all error" stdout="error: disk full" without="info: start" -- An --all term that is missing from the line should reject it, and one that is there shouldn't, wherever it stands.
run "cd kit; .venv/Scripts/python filter.py samples/app.log --all error --none debug" stdout="error: disk full" without="counter" -- A --none term should remove every line that contains it.
run "cd kit; .venv/Scripts/python filter.py - --all error" stdin="x error\ny\n" stdout="x error" without="y" -- A path of - should read standard input.
run "cd kit; .venv/Scripts/python filter.py" exit=1 stderr="usage:" -- With no arguments, filter.py should print a usage line and end with status 1.
```

## Why 0, and why is 0 false? {#why-zero-is-false}

Two design decisions met in that bug. Each is sensible alone.

**Why does `find` say 0 for the start?** Because a position counts *how many bytes come before it*. In `error: disk full`, no bytes come before `error`, so its position is 0. In `debug: error`, the seven bytes `debug: ` come before it, so 7. Counting this way makes the arithmetic clean: `line[:p]` is exactly the `p` bytes before the term.

Then what can `find` say when the term isn't there? It must be a number that no position can be. Every count is 0 or more, so 0 is taken, and -1 is the first number that is free.

**Why does Python call 0 false?** For numbers, the habit comes from the machine. A processor compares two numbers by subtracting them and testing whether the result is zero, so "zero or not" is the question it answers most directly. The language C built its conditions on that: 0 is false, any other number is true. Python kept it, and its own `False` and `True` still *are* the numbers 0 and 1. For collections, Python asks the length: a length of 0 is false.

So the whole rule is one question: **is this value nothing?** The number zero, a length of zero, and `None`.

```predict
question: What does `bool("0")` give? The value is a string with one character in it, the digit zero.
choice: False, because it's zero
choice: True, because it isn't empty
answer: True, because it isn't empty
explain: Python doesn't read the text. For a string it asks only for the length, which is 1. The same goes for `"False"`, and for `[0]`, a list with one thing in it. This one catches people with settings read from a file, where everything arrives as text.
verify: cd kit; .venv/Scripts/python -c "print('True, because it isn' + chr(39) + 't empty' if bool('0') else 'no')"
```

```trace python Nothing, or something
values = [0, -1, "", "0", [], [0], None]
falsy = 0
for value in values:
    if value:
        print(repr(value), "counts as true")
    else:
        print(repr(value), "counts as false")
        falsy = falsy + 1
print(falsy, "of", len(values))
> Add `0.0` and `" "` (one space) to the list. Which way does each go, and why?
> True is the number 1. What does `print(True + True)` give?
```

So `if not line.find(term)` asked "is the number of bytes before the term nothing?". It's a perfectly good question. It just isn't the one we meant.

## Short-circuit evaluation

`matches` returns `False` at the first `--all` term that's missing. It doesn't look at the others, because the answer can't change: one false part makes the whole AND false. Python's `and` and `or` work the same way. It evaluates the left side first, and it evaluates the right side only if the answer still depends on it:

- `a and b`: if `a` is false, the result is false, and `b` is never evaluated.
- `a or b`: if `a` is true, the result is true, and `b` is never evaluated.

Is it really safe to skip a side? Look at the rows. Where `a` is False, `a and b` is False in *both* of them, so `b` makes no difference. Where `a` is True, `a or b` is True in both. In the rows that are left, the answer is simply whatever `b` is, so Python has to look.

This is **short-circuit evaluation**. To see it, here is a function that prints its name when it's evaluated:

```python file=kit/short.py
# check prints its name, so you can see whether Python evaluated it.
def check(name, value):
    print("checked", name)
    return value


print("and:", check("a", False) and check("b", True))
print("or:", check("a", True) or check("b", False))
print("and:", check("c", True) and check("d", False))
```

```predict
question: Save it and run `.venv/bin/python short.py`. How many "checked" lines does it print in all?
answer: 4
explain: The first and stops after a (false), and the or stops after a (true): one check each. The last and has a true left side, so it must evaluate d too: two checks. 1 + 1 + 2 = 4.
```

Short-circuiting isn't just about speed. It makes **guards** possible: a left side that checks it's safe to evaluate the right side. `count.py` has one: `len(args) > 0 and args[0] != "-"`. The order matters:

```predict
question: What does `.venv/bin/python -c "args = []; print(args[0] != '-' and len(args) > 0)"` do?
choice: Prints False
choice: Prints True
choice: Stops with IndexError
answer: Stops with IndexError
explain: The left side runs first, and args[0] on an empty list fails before len(args) > 0 is ever checked. In logic, `a and b` and `b and a` are equivalent. In Python they aren't, once evaluating one side can fail or has an effect. Swap them back and it prints False.
```

01-01-03's `count_word_starts` had a guard too: `i == 0 or data[i - 1] in WHITESPACE`.

**Break it.** In `count.py`, find `if len(args) > 0 and args[0] != "-":` and swap its two halves: `if args[0] != "-" and len(args) > 0:`. A reviewer who knows logic but not evaluation order would say nothing has changed.

```predict
question: With the halves swapped, which of these fails?
choice: count.py samples/hello.txt
choice: count.py - with text piped in
choice: count.py alone, with text piped in
choice: All three
answer: count.py alone, with text piped in
explain: Only then is the list of arguments empty, so only then is there no args[0] to look at. The other two give the right counts. A swapped guard fails in exactly the case the guard was written for, which is usually the case nobody tries.
```

Try all three (`echo hello | .venv/bin/python count.py` is the one that fails), then swap the halves back.

**What else, and why not.** `matches` could be written other ways:

| Written as | Cost |
|---|---|
| `find` compared properly: `line.find(term) != -1` | Correct, but it says "position isn't -1" when it means "contains". A reader has to translate |
| A regular expression | Much more powerful, and module 1.6 adds one. For plain terms it's slower to read, and characters such as `.` or `(` in a term would mean something unexpected |
| `term in line` (chosen) | Says exactly the proposition, and returns a real `True` or `False` |

```check
run "cd kit; .venv/Scripts/python short.py" stdout="checked d" -- short.py should print the three results; the last and must evaluate both sides.
run "cd kit; .venv/Scripts/python filter.py samples/app.log --all error" stdout="error: retry failed" -- filter.py should still keep every line that contains error.
```

## Find the fault: "a" or "b" {#what-and-gives-back}

Here is a line people write in every language, and so do AI tools now and then. It should keep warnings and errors:

~~~python
level = "info"
if level == "warning" or "error":
    print("keep")
~~~

```predict
question: level is "info". Does this print "keep"?
choice: Yes
choice: No
choice: It stops with an error
answer: Yes
explain: `==` goes before `or`, so it reads `(level == "warning") or "error"`. The left side is False, so Python looks at the right side: the string "error", which isn't empty, so it's truthy. The condition is true for every level there is.
verify: cd kit; .venv/Scripts/python -c "level = 'info'; print('Yes' if level == 'warning' or 'error' else 'No')"
```

In English, "the level is warning or error" shares "the level is" between both words. Python's `or` shares nothing: each side must be a whole proposition. Write `level == "warning" or level == "error"`, or `level in ("warning", "error")`.

The fault shows something about `and` and `or` that the truth table hides. They don't turn their result into `True` or `False`. **They give back the last value they looked at.** For a condition it makes no difference, because the value given back is truthy exactly when the answer is true. But you can see it, and people use it:

```trace python The last value looked at
print("" or "unnamed")
print("Ada" or "unnamed")
print(0 or 10)
print(3 or 10)
print([] and "never looked at")
> `x or 10` is often used for "x, or 10 if x is missing". Which of these lines shows the danger in that?
> Change the last line so that `and` does look at its right side.
```

`name or "unnamed"` is a common way to supply a default, and it's right when every falsy value means "missing". `count or 10` is wrong if 0 is a real count: it turns 0 into 10. That's the bug from `find` again, in different clothes.

## Your turn: an --any group

Add a third group, `--any`: the line must contain **at least one** of its terms (OR). Every group applies at once:

- `filter.py samples/app.log --any disk slow` keeps `error: disk full` and `warning: slow response`.
- `filter.py samples/app.log --all error --any disk retry --none counter` keeps `error: disk full` and `error: retry failed, debug id 7`.
- Commands without `--any` behave exactly as before.

You don't have to see the whole change in advance. Type the command, read what it does, and make the smallest change that helps:

```
.venv/bin/python filter.py samples/app.log --any disk slow
```

It answers `filter.py: put --all or --none before --any`. `main` took `--any` for a term, because it only knows the names in `groups`. Give `groups` a third entry, `"--any": []`, between the two, and run it again.

```predict
question: groups now has an "--any" list, and nothing else has changed. How many of the six lines does `--any disk slow` print?
answer: 6
explain: main puts disk and slow into the new list, and nobody reads that list. matches gets an empty --all group and an empty --none group, so it finds no reason to reject anything. The words are understood now, and still ignored.
```

The terms have to travel from `main` to where lines are judged. That road is the list of what to change:

| Where | What it does with the groups now | What it needs |
|---|---|---|
| `matches` | judges a line by `all_terms` and `none_terms` | a third parameter, `any_terms`, and a test that uses it |
| `filter_lines` | takes the two groups and hands them to `matches` | the third one too, in both places |
| `main` | calls `filter_lines` in two places | `groups["--any"]` in both calls |

Keep one order everywhere: all, any, none. The next lesson calls `matches` that way. Miss a place, and Python says `missing 1 required positional argument` and shows the line.

Start with `matches`. The new test goes where `return True` stands now. Those loops look for a reason to *reject*, this one for a reason to *keep*: the first `--any` term that is in the line settles it. If none is, the answer is no.

When `--any disk slow` prints its two lines, run an old command, `--all error`. It should still print three lines. If it prints none, you've found the hidden decision: "at least one of *zero* terms" is never true. Decide what `--any` should mean when nobody gave it a term, write that in the comment above `matches`, and make the code follow it.

```hints
nudge: What is the first thing that goes wrong if you run the command now? Fix only that, and run it again.
concept: An OR over a list is true as soon as one term is found, and false if the loop ends without finding one. That is also what happens when there was nothing to loop over. No group should mean no condition, so ask first whether there are any terms. An empty list is falsy, and that is safe here, because an empty list is the only falsy value a list of terms can be.
shape: In matches, after the --none loop, comes if any_terms, and everything new goes inside it: a loop that returns True at the first term found, and return False after that loop. The old return True stays last, for the case with no --any terms. Then pass any_terms along the road in the table.
answer: The new part of matches replaces nothing. It goes between the --none loop and the last return True:
~~~python
    if any_terms:
        for term in any_terms:
            if term in line:
                return True
        return False
    return True
~~~
The other lines each gain one word:
~~~python
# The query: a line matches when it contains every --all term,
# at least one --any term (if any were given), and no --none term.
def matches(line, all_terms, any_terms, none_terms):

def filter_lines(stream, all_terms, any_terms, none_terms):
        if matches(line, all_terms, any_terms, none_terms):

    groups = {"--all": [], "--any": [], "--none": []}
        filter_lines(sys.stdin.buffer, groups["--all"], groups["--any"], groups["--none"])
            filter_lines(file, groups["--all"], groups["--any"], groups["--none"])
~~~
Two slips to look for. Without if any_terms, every command that has no --any prints nothing. With return False inside the loop, only the first --any term is ever looked at, so --any disk slow loses the warning.
```

One thing is left, and no error will remind you of it. The usage line and the message "put --all or --none before" were written when there were two groups. Add `--any` to both.

```check
run "cd kit; .venv/Scripts/python filter.py samples/app.log --any disk slow" stdout="warning: slow response" without="info" -- A line should match when it contains at least one --any term.
run "cd kit; .venv/Scripts/python filter.py samples/app.log --all error --any disk retry --none counter" stdout="retry failed" without="counter" -- All three groups apply at once.
run "cd kit; .venv/Scripts/python filter.py samples/app.log --all error" stdout="debug: error counter reset" -- With no --any group, the any condition should be left out.
```

**What these checks establish, and what they don't.** They run three queries on the sample log and look for a line that should appear and one that shouldn't. They don't try every combination of groups, terms that appear twice in a line, a term that is empty (`--any ""`: what should that mean?), or upper-case text: `filter` is case-sensitive, so `--all error` misses `ERROR`. Whether it should be is a specification question. Write a truth table for your `matches` with three propositions: "has an --all term", "has an --any term" and "has a --none term". Check that its eight rows say what you meant.

## What you can do now

- A condition is built from **propositions** with `and`, `or`, `not`; `!=` on booleans is **XOR**, exactly one. Python's `or` is inclusive.
- A **truth table** lists every combination, so it settles what a condition means. Two conditions with the same column are **equivalent**.
- Without brackets, `not` goes first, then `and`, then `or`, like a minus sign, × and +. Each side of an `or` must be a whole proposition.
- Python evaluates `and` / `or` left to right and stops as soon as the answer is known. Put the **guard** first; in code, `a and b` and `b and a` can differ when evaluating one side can fail.
- `if x:` tests **truthiness**, and 0, empty values and `None` are all falsy. Test the proposition you mean (`term in line`, `x is None`) unless every falsy value means the same thing.

```predict
question: A teammate's code says `if user.discount:` to decide whether to apply a discount, where discount is a percentage that may be missing (None). A customer with a 0% discount set on purpose reports a problem. Which values does this condition mishandle, and how would you write it?
explain: 0 and None are both falsy, so the condition treats "a discount of 0" the same as "no discount recorded". Here that may happen to be harmless, but the code can't tell the two apart; if another branch handles missing discounts (say, looking up a default), the 0% customer gets the default. Say what you mean: `if user.discount is not None:`.
```

**Next:** lesson 01-02-02 rewrites conditions without a table: De Morgan's laws, implication and equivalence, and flattening `matches`' nested loops into one expression that provably means the same thing.
