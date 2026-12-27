---
title: What "Correct" Means: Specifications, Algorithms and Counterexamples
runtime: python
---

`count` reports bytes, lines and characters. The tool it's modelled on also counts words, so that's next, and it looks like one line of code. Before you write it, try to say exactly what a word is. That turns out to be the hard part, and it leads to the question this lesson answers: what does it mean for a program to be *correct*?

**By the end you can:**

- Write a specification for a small computation: a definition in one sentence, plus a table of example inputs with the outputs it requires, including the awkward cases.
- Run an implementation against that table, and explain why passing examples is evidence but never proof, while one failing example is proof of a bug.
- Name the levels of a solution (problem, algorithm, program, process, machine) for a piece of `count`, and tell which level a given change belongs to.

**You need:** lesson 01-01-02, and `kit/count.py` as you left it (with `--json`). Every command in this lesson runs inside the `kit` folder; if your terminal is somewhere else, `cd kit` first.

## How many words?

Python's `split()` method, with no argument, breaks a string into pieces wherever there's whitespace, and drops the whitespace. `len` of the result is a word count. Here it is on a short phrase whose two middle words are joined by a dash, `one—two three`. (`\u2014` is how you write that dash, the em dash, inside a Python string without having to type it.)

```predict
question: How many pieces does `'one\u2014two three'.split()` give? Run `.venv/bin/python -c "print(len('one\u2014two three'.split()))"` to find out.
answer: 2
explain: `split()` breaks only at whitespace, and the dash isn't whitespace, so `one—two` stays one piece: two pieces in all. A person reading it would probably say three words: one, two, three.
verify: cd kit; .venv/Scripts/python -c "print(len('one\u2014two three'.split()))"
```

Now try `'a - b'` the same way. `split()` says 3, because the lone `-` is a piece. A person would probably say 2: a dash on its own isn't a word.

So `split()` disagrees with a person in both directions. Which one is right? Neither, yet. "Count the words" isn't a precise enough request for either answer to be right or wrong. Other reasonable rules exist too: count runs of letters, so `don't` is two words; or know English, so `e-mail` is one. Each gives different numbers on some inputs.

A program can only be correct or incorrect *with respect to* a statement of what it should do. That statement is its **specification**. Until there is one, a wrong answer can't be told from a different opinion.

```check
run "cd kit; .venv/Scripts/python count.py --json samples/hello.txt" stdout="\"characters\": 6" -- Start from count.py as it was at the end of 01-01-02, with the --json flag.
```

## Write the definition before the code

Here is `count`'s definition of a word. It has two parts.

**The sentence:** a word is a run of bytes that aren't ASCII whitespace, as long as it can go, so that the bytes on either side are whitespace or the edge of the data. **ASCII whitespace** is exactly six bytes: space, tab, newline, carriage return, vertical tab and form feed.

**The examples**, each with the count the sentence requires:

| Input bytes | Words | Why |
|---|---|---|
| `b""` | 0 | Nothing at all |
| `b"hello"` | 1 | A run that touches both edges |
| `b"hello world\n"` | 2 | The final newline ends a word; it doesn't start one |
| `b"  two   spaces  "` | 2 | Several spaces in a row are one gap |
| `b"tab\tand\r\nwindows"` | 3 | Tab, carriage return and newline separate words too |
| `b"\n\n\n"` | 0 | Whitespace only |
| `b"one\xe2\x80\x94two three"` | 2 | The dash's UTF-8 bytes aren't whitespace |
| `b"a - b"` | 3 | A lone `-` is a run, so it's a word |

The last two rows record decisions, not facts. A person might count them differently, and this definition says what `count` does anyway. That makes `count` match the Unix `wc -w` tool on ASCII text, so scripts that expect `wc`'s numbers get them.

Notice that the sentence talks about bytes, not characters. Words don't depend on an encoding, so `count` can report them even for bytes that won't decode.

The table is more than documentation: it can run. Make a new file, `check_counts.py`, holding the table as a list of pairs, `(input, expected)`, and a loop that calls `measure` on every input and compares. `for data, expected in WORD_EXAMPLES:` takes each pair apart into its two names. Here is that loop at work on a smaller rule, "the size of a number, ignoring its sign":

```trace python A table that runs
def size_of(n):
    return n

for n, expected in [(3, 3), (0, 0), (-2, 2)]:
    got = size_of(n)
    if got != expected:
        print("FAIL:", n, "gave", got, "expected", expected)
> Which row finds the mistake? Repair `size_of` so that every row passes.
> Remove the row that failed, and undo your repair. What does the table say about the wrong function now?
```

Bytes literals can only hold ASCII, so the dash is written as its three bytes, `\xe2\x80\x94`, as in 01-01-01.

```python file=kit/check_counts.py
from count import measure

# The definition: a word is a run of bytes that are not ASCII whitespace,
# as long as it can go: whitespace or the edge of the data on both sides.
# ASCII whitespace: space, tab, newline, carriage return, vertical tab, form feed.
WORD_EXAMPLES = [
    (b"", 0),
    (b"hello", 1),
    (b"hello world\n", 2),
    (b"  two   spaces  ", 2),
    (b"tab\tand\r\nwindows", 3),
    (b"\n\n\n", 0),
    (b"one\xe2\x80\x94two three", 2),
    (b"a - b", 3),
]

passed = 0
for data, expected in WORD_EXAMPLES:
    got = measure(data, "utf-8")["words"]
    if got == expected:
        passed += 1
    else:
        print("FAIL:", data, "gave", got, "expected", expected)
print("passed:", passed, "of", len(WORD_EXAMPLES))
```

Save it and run it before `measure` counts any words:

```
.venv/bin/python check_counts.py
```

It stops with a traceback ending `KeyError: 'words'`: the dictionary `measure` returns has no `"words"` key. That failure is expected, and it's useful. You've now seen this check fail when the feature is missing, so when it passes later, the pass will mean something.

```check
run "cd kit; .venv/Scripts/python check_counts.py" exit=1 stderr="KeyError: 'words'" -- check_counts.py should import measure and read its "words" key. measure has no words yet, so a KeyError is expected at this step.
```

## Where the awkward cases come from {#finding-awkward-cases}

How did that table get its rows? Not by thinking hard until odd inputs came to mind. That finds the cases you already worry about. There is a method: take the definition apart, phrase by phrase, and ask of each phrase *where does it start or stop being true?*

> a word is **a run** of bytes that **aren't ASCII whitespace**, **as long as it can go**, so that the bytes on either side are whitespace **or the edge of the data**

| Phrase | The question it raises | Rows |
|---|---|---|
| a run | What about none, one, several? | `b""`, `b"hello"`, `b"hello world\n"` |
| aren't ASCII whitespace | Is every kind of whitespace treated the same? What looks like a gap but isn't? | the tab row, the dash row |
| as long as it can go | What if several separators come together? | the spaces row |
| or the edge | Starts with a word? Ends with one? Starts or ends with whitespace? | `b"hello"`, the spaces row |

Bugs gather at these places because the program has to *do something different* on each side of them. In the middle of a word every byte is handled like the last one, so a hundred more letters test nothing new.

For anything with a limit, the same method gives a rule of thumb: try the last value on one side and the first on the other. The six whitespace bytes are 9, 10, 11, 12, 13 and 32. The first five sit together because ASCII grouped the codes that move a printer's head: tab, line feed, vertical tab, form feed (next page) and carriage return. So the interesting bytes are 8, 9, 13 and 14, and 31, 32 and 33.

```predict
question: Go through the phrases again. Which case from the definition has no row in the table?
choice: Whitespace at both ends
choice: Vertical tab and form feed as separators
choice: Data with no words in it
choice: More than one separator in a row
answer: Vertical tab and form feed as separators
explain: The definition names six bytes, and the rows use only four of them. Code that forgot the other two would pass all eight rows. Whitespace at both ends and runs of separators are in the spaces row, and two rows have no words. You found a gap in the evidence without looking at any code, which is what the method is for.
```

A row such as `(b"a\x0bb\x0cc", 3)` would close the gap. (`\x0b` is byte 11 and `\x0c` is byte 12.) The checks in this lesson expect eight rows, so keep it in mind and add it at the end.

## A first attempt that looks right

Words are separated by spaces. So count the spaces and add one: `hello world` has one space and two words. That idea is plausible enough that people write it, so try it. **This version is wrong on purpose.**

`measure` gets a `"words"` entry (the dictionary is now spread over several lines, one key per line, so it stays readable), and `main` prints a `words:` line.

```python file=kit/count.py
import json
import sys


# The counting: bytes in, counts out. It reads nothing and prints nothing.
def measure(data, encoding):
    try:
        characters = len(data.decode(encoding))
    except UnicodeDecodeError:
        characters = None
    return {
        "bytes": len(data),
        "lines": data.count(b"\n"),
        "words": data.count(b" ") + 1,
        "characters": characters,
    }


# The program: read the input, call measure, print the result.
def main():
    args = sys.argv[1:]
    as_json = "--json" in args
    args = [arg for arg in args if arg != "--json"]

    if len(args) > 1:
        encoding = args[1]
    else:
        encoding = "utf-8"

    if len(args) > 0 and args[0] != "-":
        with open(args[0], "rb") as file:
            data = file.read()
    else:
        data = sys.stdin.buffer.read()

    counts = measure(data, encoding)
    if as_json:
        print(json.dumps(counts))
        return
    print("bytes:", counts["bytes"])
    print("lines:", counts["lines"])
    print("words:", counts["words"])
    if counts["characters"] is None:
        print("characters: not", encoding, "text")
    else:
        print("characters:", counts["characters"])


if __name__ == "__main__":
    main()
```

Save it and run it on the sample: `.venv/bin/python count.py samples/hello.txt` prints `bytes: 7`, `lines: 1`, `words: 1`, `characters: 6`. One word is right. If you stopped here you'd believe it works.

```predict
question: Now run `.venv/bin/python check_counts.py`. How many of the 8 examples pass?
answer: 4
explain: The four that pass are the ones the idea was built from: one word, two words with one space, and two rows where single spaces happen to separate everything (the dash row and `a - b`). The four that fail each break an assumption the idea made without saying so.
verify: cd kit; (.venv/Scripts/python check_counts.py | Select-Object -Last 1).Split(' ')[1]
```

Run it:

```
FAIL: b'' gave 1 expected 0
FAIL: b'  two   spaces  ' gave 8 expected 2
FAIL: b'tab\tand\r\nwindows' gave 1 expected 3
FAIL: b'\n\n\n' gave 1 expected 0
passed: 4 of 8
```

Read each failure as evidence of a hidden assumption:

1. **`b''` gave 1.** The `+ 1` assumes there is at least one word. Empty input has none.
2. **Double spaces gave 8.** Counting spaces assumes exactly one space between words and none at the ends.
3. **Tabs and line endings gave 1.** It assumes the space is the only separator.
4. **Newlines only gave 1.** The `+ 1` again, this time on input that's all whitespace.

The obvious example, `hello world`, could never have found these. It was the case the idea came from. Each failure above is a **counterexample**: one input on which the program's output differs from what the specification requires. A single counterexample is enough to prove a program incorrect, however many other examples it passes.

Notice too that `check_counts.py` printed four failures and then ended normally. A program that runs it can't tell success from failure, except by reading the text. Lesson 01-01-04 gives it an exit status that says which.

```check
run "cd kit; .venv/Scripts/python check_counts.py" stdout="passed: 4 of 8" -- Use data.count(b" ") + 1 for this step; the next step replaces it.
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="words: 1" -- main should print a words: line from counts["words"].
```

## Your turn: meet the definition

`bytes` has a `split()` method too. With no argument it does exactly what the sentence describes: it breaks the data at runs of ASCII whitespace, of any length, and leaves out the empty pieces that would come from whitespace at the start or end. Those are the six bytes from the definition, no more. With an argument it means something else, so the argument matters:

```predict
question: What does `.venv/bin/python -c "print(b'  two'.split(b' '), b'  two'.split())"` print?
choice: [b'two'] [b'two']
choice: [b'', b'', b'two'] [b'two']
choice: [b'', b'', b'two'] [b'', b'', b'two']
answer: [b'', b'', b'two'] [b'two']
explain: `split(b' ')` breaks at every single space and keeps what lies between, so two leading spaces give two empty pieces. `split()` with no argument treats any run of whitespace as one break and drops empty pieces. Only the second matches the definition.
verify: cd kit; .venv/Scripts/python -c "print(b'  two'.split(b' '), b'  two'.split())"
```

Now you have all you need. Look at the `"words"` entry in `measure`. It counts spaces and adds one, and you know four inputs where that's wrong. Replace that one expression with one that counts what the definition says: how many runs of non-whitespace there are in `data`.

The table is the judge, and it doesn't care how you do it. Run it after your change:

```
.venv/bin/python check_counts.py
```

You're done when it prints `passed: 8 of 8` and no FAIL lines.

```hints
nudge: Of the two split calls you just compared, one gives back exactly the words. What's left to find out about its result?
concept: The definition says a word is a run of non-whitespace. data.split() gives a list with one item for each such run, and nothing else. You need how many there are, not the words themselves.
shape: Ask for the length of the list that split gives you. No + 1: that was a patch for counting the gaps, and now you're counting the words themselves.
answer: In measure's dictionary:
~~~python
        "words": len(data.split()),
~~~
If you wrote data.split(b" "), the table gives you two or more FAIL lines, because empty pieces are counted and tabs aren't seen.
```

Then run the tool itself: `.venv/bin/python count.py samples/hello.txt` still prints `words: 1`. That answer was right before, too. Only the table could tell the two versions apart.

```predict
question: You didn't touch the --json code. What does `.venv/bin/python count.py --json samples/hello.txt` print now?
choice: {"bytes": 7, "lines": 1, "characters": 6}
choice: {"bytes": 7, "lines": 1, "words": 1, "characters": 6}
choice: An error, because the JSON code doesn't know about words
answer: {"bytes": 7, "lines": 1, "words": 1, "characters": 6}
explain: The JSON output is json.dumps of whatever dictionary measure returns, so a new key appears in it for free. That is 01-01-02's separation paying off: the counting changed and the output code didn't need to.
verify: cd kit; .venv/Scripts/python count.py --json samples/hello.txt
```

**So is it correct now?** A program is **correct** when it meets its specification for every input in its **domain**, the set of inputs it's meant to accept. `count`'s domain is every possible sequence of bytes. Eight passing examples cover eight of them. There are infinitely many others.

That's the asymmetry at the centre of this lesson. One counterexample *proves* a program incorrect. No number of passing examples proves it correct; they are evidence, and better examples (the empty input, the edges, the separators) are stronger evidence than more of the same easy kind. To claim correctness for every input you need an argument. Here's one: `split()` breaks the data at every maximal run of whitespace and drops the empty pieces, so the pieces are exactly the maximal runs of non-whitespace, which is the sentence's definition of a word. So their number is the word count. The table checks that argument wasn't wishful thinking.

There's a second question correctness doesn't answer. `count` reports 3 words for `a - b`, and that's correct. Whether it's what its users *want* is a question about the specification, not the program. When a result surprises you, ask first which one is wrong: the program, for failing its specification, or the specification, for not saying what people need.

**What else, and why not.** Other definitions of a word were possible:

| Definition | Cost |
|---|---|
| Split the decoded text, with Python's `str.split()` | Also splits at Unicode spaces such as the no-break space, which is nicer for text. But it needs an encoding, gives no count when the bytes don't decode, and stops matching `wc -w` |
| Runs of letters and digits, the pattern `\w+` | Gives 2 for `a - b`, as a person would, but also 2 for `don't` and 2 for `e-mail` |
| What a person would say | Needs knowledge of each language: is `e-mail` one word, and `New York`? No short sentence states it, so no table can be complete |
| Runs of non-whitespace bytes (chosen) | Says `-` is a word, and `one—two` one word. In exchange it is short, exact, needs no encoding, and matches `wc -w` |

```check
run "cd kit; .venv/Scripts/python check_counts.py" stdout="passed: 8 of 8" without="FAIL" -- Use len(data.split()) for the words count.
run "cd kit; .venv/Scripts/python -c \"from count import measure; print('words', measure(b' a  b\\t', 'utf-8')['words'])\"" stdout="words 2" -- measure should count runs of non-whitespace, whatever whitespace surrounds them.
run "cd kit; .venv/Scripts/python count.py --json samples/hello.txt" stdout="\"words\": 1" -- The JSON output should now include the words count.
run "cd kit; .venv/Scripts/python count.py" stdin="a b\nc\n" stdout="words: 3" -- Words should be counted on standard input too.
```

## Why you can't try every input {#too-many-inputs}

Eight examples are few. A computer is fast. Why not test *every* input, and be certain?

Count them. An input of one byte can be any of 256 values. For two bytes, each of the 256 first bytes can go with each of the 256 second bytes: 256 × 256. Every extra byte multiplies by 256 again, so there are 256ⁿ inputs of length *n*.

```predict
question: How many different inputs are there of exactly three bytes?
choice: 768
choice: 65536
choice: 16777216
answer: 16777216
explain: 256 × 256 × 256 = 16,777,216. Adding instead of multiplying gives 768, which would be right only if you could change one byte at a time and never combine the changes. It is the same doubling argument as for switches in 01-01-01, with 256 in place of 2.
verify: cd kit; .venv/Scripts/python -c "print(256 ** 3)"
```

Three bytes are still possible to try. Now take eight, the length of `one two!`:

- 256⁸ is about 18,000,000,000,000,000,000 inputs.
- At a thousand million checks a second, that is 18 thousand million seconds.
- A year has about 31.5 million seconds, so it takes **more than 580 years**.

And eight bytes is a tiny file. (The [calculator](#/look-up/calculator) will confirm it: `256^8/10^9/31557600`.) So this isn't about slow computers. Testing everything is out of reach for almost any program that takes input, and the domain of `count` has no longest input at all.

That leaves two tools, and you need both:

- **Examples** can show a program is wrong. The statement "it works for every input" is destroyed by one input where it doesn't.
- **An argument** can show it is right. It talks about *any* input at once, by using only what all of them have in common.

The argument about `split()` in the last step was of the second kind. Two steps from now you'll make one for a loop.

## Problem, algorithm, program, process

You've now seen word counting at several levels, and it helps to name them, because a change or a bug usually lives at just one.

- **The problem** is the specification: the sentence and the table. It says *what*, not how.
- **An algorithm** is a method for solving it, precise enough to follow by hand: "break the data at whitespace runs and count the pieces". It doesn't depend on any language.
- **A program** is an algorithm written in a particular language: `len(data.split())` in `count.py`.
- **A process** is one run of a program: what the operating system starts each time you type the command, with its own input, its own memory, and an exit status when it ends.

One problem can have several algorithms. Here's a second for the same specification: walk through the bytes and count the places where a word *starts*, meaning a non-whitespace byte that is either the very first byte or comes right after a whitespace byte.

```predict
question: Follow that method by hand on the bytes of `b"  go  home"`. How many bytes does it count?
answer: 2
explain: The g comes right after a space, and so does the h, so those two count. The o of go is not whitespace either, but the byte before it is g, so it is in the middle of a word. Spaces never count, however many there are.
verify: cd kit; .venv/Scripts/python -c "print(len(b'  go  home'.split()))"
```

Why should counting starts give the number of *words*? Because every word has exactly one first byte, and every first byte belongs to exactly one word. Pair them up and nothing is left over on either side, so the two counts must be equal. Counting something easier that matches one for one is an old trick: to count people in a crowd photograph, count noses.

So a second algorithm could check the first: if both are right, they must always agree. Get `check_counts.py` ready for it. The loop now asks both, and a row passes only when both give the expected number. The new function is a stub that always says 0:

```python file=kit/check_counts.py
from count import measure

# The definition: a word is a run of bytes that are not ASCII whitespace,
# as long as it can go: whitespace or the edge of the data on both sides.
# ASCII whitespace: space, tab, newline, carriage return, vertical tab, form feed.
WORD_EXAMPLES = [
    (b"", 0),
    (b"hello", 1),
    (b"hello world\n", 2),
    (b"  two   spaces  ", 2),
    (b"tab\tand\r\nwindows", 3),
    (b"\n\n\n", 0),
    (b"one\xe2\x80\x94two three", 2),
    (b"a - b", 3),
]

WHITESPACE = b" \t\n\r\x0b\x0c"


# A second algorithm: count the places where a word starts.
def count_word_starts(data):
    return 0  # yours to write, in the next step


passed = 0
for data, expected in WORD_EXAMPLES:
    by_split = measure(data, "utf-8")["words"]
    by_starts = count_word_starts(data)
    if by_split == expected and by_starts == expected:
        passed += 1
    else:
        print("FAIL:", data, "split gave", by_split, "starts gave", by_starts, "expected", expected)
print("passed:", passed, "of", len(WORD_EXAMPLES))
```

Save it and run `.venv/bin/python check_counts.py`. Six rows fail, all with `starts gave 0`, and it ends with `passed: 2 of 8`. Those two are the inputs with no words in them, where 0 happens to be right.

```check
run "cd kit; .venv/Scripts/python -c \"import check_counts as c; print(len(c.WORD_EXAMPLES), len(c.WHITESPACE), callable(c.count_word_starts))\"" stdout="8 6 True" -- check_counts.py should have the table, WHITESPACE and count_word_starts.
contains kit/check_counts.py "by_starts == expected" -- A row should pass only when both algorithms give the expected number.
```

## Your turn: count where words start {#count-the-starts}

Your eye finds the start of a word at once. A program sees one byte at a time, so it needs a question it can ask about each byte. The rule gives you one: *this byte isn't whitespace, and what comes before it is whitespace or the edge.*

To ask it, you need two things from Python:

- `data[i]` is the byte at position `i`, as a number from 0 to 255 (01-01-01 again), and `data[i - 1]` is the one before it.
- `in` tells whether a byte is one of a set: `32 in WHITESPACE` is true, because 32 is the space.

`range(len(data))` gives every position. Step through and look at each byte together with what's before it:

```trace python Each byte, and what comes before it
data = b" hi yo"
for i in range(len(data)):
    if i == 0:
        before = "edge"
    else:
        before = chr(data[i - 1])
    print(i, repr(chr(data[i])), "comes after", repr(before))
> At which positions does a word start? Say why, for each.
> Why does position 0 need a case of its own?
```

Do the same six bytes on paper, as your program will. Cover the last column and fill it in yourself:

| `i` | Byte | Is it whitespace? | Whitespace or edge before it? | Words started so far |
|---|---|---|---|---|
| 0 | space | yes | yes, the edge | 0 |
| 1 | `h` | no | yes | 1 |
| 2 | `i` | no | no | 1 |
| 3 | space | yes | no | 1 |
| 4 | `y` | no | yes | 2 |
| 5 | `o` | no | no | 2 |

The last column is a number that starts at 0 and sometimes goes up by one. In the program it needs a name, and it has to live *outside* the loop, or it would start again at every byte.

Now write the body of `count_word_starts(data)` in `check_counts.py`, in place of `return 0`. It gives back how many words start in `data`. You're done when `.venv/bin/python check_counts.py` prints `passed: 8 of 8`.

```hints
nudge: Read the table's columns from left to right. Which are questions about a byte, and which one is something you have to remember?
concept: Go through all positions. At each one, ask both questions. Only if the byte isn't whitespace and has whitespace or the edge before it, add 1 to the number you're keeping. After the last byte, that number is the answer.
shape: starts = 0, then a for loop over range(len(data)), then one if inside it that adds 1 to starts, and return starts after the loop, not inside it. The edge is the case i == 0. Ask about it first: Python stops at the first true part of an "or", so data[i - 1] is then never looked at.
answer: One way to write it:
~~~python
def count_word_starts(data):
    starts = 0
    for i in range(len(data)):
        if data[i] not in WHITESPACE and (i == 0 or data[i - 1] in WHITESPACE):
            starts += 1
    return starts
~~~
Three slips, and how they look. With return inside the loop, the answer is never more than 1. With starts = 0 inside the loop, the same. Without the brackets around the "or" part, "and" is taken first, so every byte that follows a space counts, even another space.
```

Two different algorithms now meet one specification, and one table checks both. That is what a specification is for: it lets you judge code you didn't write, or a method you wouldn't have chosen, without reading it line by line first. That holds whether the code came from a teammate, a library or an AI tool.

```check
run "cd kit; .venv/Scripts/python check_counts.py" stdout="passed: 8 of 8" without="FAIL" -- count_word_starts should agree with the table.
run "cd kit; .venv/Scripts/python -c \"import check_counts as c; print('starts', c.count_word_starts(b'hello'), c.count_word_starts(b'a\\x0bb\\x0cc '))\"" stdout="starts 1 3" -- A word at the very start of the data counts, and all six whitespace bytes separate words.
```

## Two methods, one specification {#two-methods}

Your version may look different from the one in the last hint. Both are fine if they pass. Here is that version's test, because one part of it is easy to lose:

```
if data[i] not in WHITESPACE and (i == 0 or data[i - 1] in WHITESPACE):
```

**Break it.** For this experiment, make your test read like that line, and then delete `i == 0 or` from it.

```predict
question: Python doesn't stop with an error. How many of the 8 rows still pass? (Hint: what is `data[-1]` in Python?)
answer: 4
explain: At `i == 0`, `data[i - 1]` is `data[-1]`, and a negative index counts from the end: it's the last byte. So the first word is counted only when the data happens to end in whitespace. `hello` gives 0, while `hello world\n` still gives 2, because it ends in a newline. Four rows fail (hello, the tab row, the dash row and `a - b`), all inputs that end in a non-whitespace byte. The `i == 0` test is how the code says "the edge of the data", from the definition's sentence.
```

Run the check and read which rows fail. What do their inputs have in common? Then put the `i == 0` part back and see `passed: 8 of 8` again.

```predict
question: Somebody replaces `count_word_starts` with a version that counts where words *end*, and all eight rows still pass. Which levels changed?
choice: The problem and the algorithm
choice: The algorithm and the program
choice: Only the program
answer: The algorithm and the program
explain: The method is different, so the algorithm changed, and so did the code that carries it out. The problem is the sentence and the table, and neither moved: that is why the same table could judge the new version. Counting ends works for the same reason as counting starts, since each word has exactly one last byte.
```

**Below the program: the machine.** Python doesn't run your text directly. It first translates each function into **bytecode**, a list of simple instructions for the Python interpreter, which is itself a program running on the processor. You can see `measure`'s instructions:

```
.venv/bin/python -c "import dis, count; dis.dis(count.measure)"
```

Find the block that starts by loading `'words'`. It loads `len` and `data`, looks up `split`, and then has two `CALL` instructions: the first calls `split()`, the second calls `len` on the result. The instruction names vary between Python versions, which is the point: the same program becomes different instructions on a different Python, and the program's meaning doesn't change. 01-01-01 said instructions are a kind of data; this is the data the interpreter actually executes.

**And one level up: the process.** `count.py` is one program. Each time you run it, the operating system starts a new process and gives it a number, its **process id**. Run this twice:

```
.venv/bin/python -c "import os; print(os.getpid())"
```

You almost always get a different number: a new process for each run, from the same program. (The number is a hidden input of the kind 01-01-02 described. The program didn't choose it, and it can't predict it.)

| Level | For words in `count` | A change at this level |
|---|---|---|
| Problem | The sentence and the table | Deciding `-` alone shouldn't count |
| Algorithm | Split and count pieces, or count word starts | Switching from one to the other |
| Program | `len(data.split())` in `count.py` | Renaming a variable, or porting to another language |
| Machine | Bytecode, run by the interpreter on the processor | Upgrading Python |
| Process | One run, on one input, with one exit status | Running it on a different file |

```check
run "cd kit; .venv/Scripts/python check_counts.py" stdout="passed: 8 of 8" without="FAIL" -- Put the i == 0 test back: count_word_starts should agree with the table.
```

## Showing that a loop is right {#why-the-loop-is-right}

`count_word_starts` has a loop that can go round any number of times. You can't follow every possible run. But you can find one sentence that is true *every time round*, whatever the data:

> After looking at the first `i` bytes, `starts` is the number of words that begin in those `i` bytes.

A sentence like that is called a **loop invariant**, and three questions turn it into an argument for every input:

1. **Is it true before the loop starts?** `i` is 0 and `starts` is 0. No words begin in no bytes. True.
2. **If it is true before one time round, is it still true after?** The next byte either begins a word or it doesn't. It does exactly when it isn't whitespace and has whitespace or the edge before it, and that is exactly when the code adds 1. So it stays true.
3. **What does it say at the end?** `i` is the length of the data, so `starts` is the number of words that begin in all of it. That is the word count.

The first holds, and each step hands the truth on to the next, like dominoes. So it holds at the end, for three bytes or three million. Nothing in the argument mentions a particular input.

```predict
question: Use the invariant on `b"hi yo"`. What is `starts` after the first 4 bytes?
answer: 2
explain: The first four bytes are h, i, a space and y. Two words begin in them, hi and yo. It doesn't matter that yo isn't finished: the sentence is about words that begin. You didn't have to run the loop to know this, and that is what an invariant is good for.
verify: cd kit; .venv/Scripts/python -c "import check_counts as c; print(c.count_word_starts(b'hi y'))"
```

The questions find bugs too. Without `i == 0 or`, question 2 fails at the very first byte: a word begins there and the code doesn't add 1. You would have caught it before running anything.

## Try every small input {#every-small-input}

You can't try every input. You *can* try every small one, and that is far stronger than it sounds. Most bugs that show up in a long input also show up in a very short one, because a bug needs a situation, not a lot of data.

Two more savings make it tiny. All letters are treated alike, so one letter can stand for all of them. And you don't need a table of answers if you have two algorithms: let each check the other.

Here are all the texts of up to two characters made from `a` and a space, seven in all. They test the wrong idea from earlier, "count the spaces and add one":

```trace python Every short text
from itertools import product

def by_spaces(text):
    return text.count(" ") + 1

def by_split(text):
    return len(text.split())

for length in range(3):
    for letters in product("a ", repeat=length):
        text = "".join(letters)
        if by_spaces(text) != by_split(text):
            print(repr(text), by_spaces(text), by_split(text))
> How many of the seven texts expose the bug? What do they have in common?
> Change `range(3)` to `range(4)`. Does `a a` appear among the failures?
```

`product("a ", repeat=2)` gives every pair: `aa`, `a` and a space, a space and `a`, two spaces. Five of the seven inputs catch the bug. Compare that with `hello world`, which can't.

Now the same for your two real algorithms, with a newline as a third letter and every length up to six:

```
.venv/bin/python -c "from itertools import product; from count import measure; from check_counts import count_word_starts; tried = [bytes(t) for n in range(7) for t in product(b'a \n', repeat=n)]; print(len(tried), all(measure(d, 'utf-8')['words'] == count_word_starts(d) for d in tried))"
```

After the table's own line it prints `1093 True`: 1,093 inputs, and the two never disagree. (1 + 3 + 9 + 27 + 81 + 243 + 729 = 1093, the same counting as before, with 3 in place of 256.)

```predict
question: Both algorithms agree on all 1,093 inputs. What could still be wrong?
choice: Nothing: this proves both are correct
choice: They could share a mistake, such as both forgetting the form feed
choice: They could disagree on `hello world`
answer: They could share a mistake, such as both forgetting the form feed
explain: Comparing two programs finds where they differ. If both have the same wrong idea, they agree and are both wrong. And the form feed isn't among the three letters, so nothing here tried it. `hello world` is covered in effect, because it has the same shape as `a a`. The definition is still what they have to meet.
```

```check
run "cd kit; .venv/Scripts/python -c \"from itertools import product; from count import measure; from check_counts import count_word_starts; tried = [bytes(t) for n in range(7) for t in product(b'a \\n', repeat=n)]; print(len(tried), all(measure(d, 'utf-8')['words'] == count_word_starts(d) for d in tried))\"" stdout="1093 True" -- Put `i == 0 or` back in count_word_starts, and check that measure uses len(data.split()).
```

## Your turn: what counts as a line

`count` has had an unwritten specification since 01-01-01: a line is whatever ends in a newline byte. So `b"a\nb"`, two lines to anyone looking at it, gives `lines: 1`, and a file whose last line has no newline after it reports one line too few.

Change the definition so that a final run of bytes with no newline after it is a line too. Do it in the order this lesson taught:

1. **Specification first.** Write the new definition as a sentence in a comment, and a `LINE_EXAMPLES` table in `check_counts.py` with a loop like the words one. Include at least the empty input, text without a final newline, text with one, two newlines in a row, Windows line endings (`\r\n`), and a lone carriage return, `b"a\rb"`. Decide each expected count from your sentence, not from what any code prints.
2. **Run it and watch it fail** against the current `measure`.
3. **Then change `measure`** until the table passes, and `count.py samples/hello.txt` still reports 1 line.

This changes `count`'s behaviour on purpose: on a file without a final newline, `count` will now say one more line than `wc -l` does. The specification is where that decision is recorded.

```hints
nudge: When is the current count one short? Look at the last byte of the data.
concept: Every newline still ends a line, so `data.count(b"\n")` is still the starting point. The one extra line exists only when there is data and its last byte isn't a newline. Empty bytes count as false in an if, so `if data` means "there is at least one byte". bytes has an `endswith` method.
shape: In `measure`, compute lines before the return: start from `data.count(b"\n")`, then if `data and not data.endswith(b"\n")`, add 1. Put lines in the dictionary. In `check_counts.py`, copy the words loop, change `WORD_EXAMPLES` to `LINE_EXAMPLES` and `"words"` to `"lines"`, and print `"lines passed:"`.
answer: In measure, before the return (and use "lines": lines in the dictionary):
~~~python
    lines = data.count(b"\n")
    if data and not data.endswith(b"\n"):
        lines += 1
~~~
In `check_counts.py`, after the words loop:
~~~python
# A line is a run of bytes ending in a newline, or a final run of
# bytes after the last newline, if there is one.
LINE_EXAMPLES = [
    (b"", 0),
    (b"a", 1),
    (b"a\n", 1),
    (b"a\nb", 2),
    (b"\n\n", 2),
    (b"a\r\nb\r\n", 2),
    (b"a\rb", 1),
]

passed = 0
for data, expected in LINE_EXAMPLES:
    got = measure(data, "utf-8")["lines"]
    if got == expected:
        passed += 1
    else:
        print("FAIL:", data, "gave", got, "expected", expected)
print("lines passed:", passed, "of", len(LINE_EXAMPLES))
~~~
Against the old `measure`, three rows fail: `b"a"`, `b"a\nb"` and `b"a\rb"`. A tempting shortcut is `len(data.splitlines())`. It passes every row but one: `bytes.splitlines` also breaks at a lone carriage return, so it gives 2 for `b"a\rb"`. That's only wrong because the sentence says a line ends at a newline byte. If your sentence said otherwise, your table and code should both say so, and agree.
```

```check
run "cd kit; .venv/Scripts/python -c \"from count import measure; print([measure(d, 'utf-8')['lines'] for d in (b'', b'a', b'a\\n', b'a\\nb', b'a\\rb')])\"" stdout="[0, 1, 1, 2, 1]" -- A final run of bytes without a newline is a line; a lone carriage return isn't a line ending.
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="lines: 1" -- A file that ends in a newline should still report the same line count.
run "cd kit; .venv/Scripts/python -c \"from count import measure; print('words', measure(b'one two', 'utf-8')['words'])\"" stdout="words 2" -- The word count shouldn't change.
```

**What these checks establish, and what they don't.** They call `measure` on five inputs and look at the line counts, run `count` on the sample file, and make sure the word count still works. They don't look at your `LINE_EXAMPLES` table, so they can't tell whether you wrote the specification first, or whether your table has the boundary cases in it; that part is yours to judge. They also pass on code that works for these five inputs and fails on others. That's this lesson's asymmetry applied to the checks themselves: they are examples too. Add a row of your own that the checks don't try, such as `b"\n"` or `b"a\n\nb"`, and decide its expected count from your sentence before you run it.

## What you can do now

- A program is correct only with respect to a specification. Write it first: one exact sentence, plus a table of examples that includes the empty input, the edges and the awkward cases. Then make the table run.
- The awkward cases are in the definition. Take each phrase and ask where it starts or stops being true.
- For a loop, find a sentence that is true every time round. If it holds at the start and each step keeps it, it holds at the end, for every input.
- You can't try every input, but you can try every small one, with a second algorithm to compare against.
- One counterexample proves a program incorrect. Passing examples are evidence, never proof; covering all inputs takes an argument about the algorithm, and the table checks the argument.
- When a result surprises you, decide whether the program broke its specification or the specification says the wrong thing. They're fixed in different places.
- A problem can have many algorithms, an algorithm many programs, and a program many processes; under the program is the machine that runs it. A specification lets you judge any of them without trusting how it was built.

```predict
question: A teammate's AI tool writes `count_sentences(text)` and reports "all tests pass": five examples it wrote itself, every one a plain sentence ending in a full stop. What do you ask for before you trust the function, and why?
explain: The specification: what counts as a sentence? Do "Dr. Smith", "Wait...", "Really?!" and a text with no final full stop count as one sentence, several, or none? Then examples chosen from that definition, especially the edges, written separately from the code. Examples made up alongside the code tend to share its assumptions, the way `hello world` could never catch the space-counting bug. Passing them is evidence that the five cases work, not that the function is correct.
```

**Next:** lesson 01-01-04 rebuilds the word count as a machine that reads its input a piece at a time, remembering only whether it's inside a word, and gives `check_counts.py` an exit status that says whether everything passed.
