---
title: Three Models of a Program: Function, State Machine, Process
runtime: python
---

`count` reads its whole input into memory before it counts anything. For a sample file that's fine. For a 20 GB log on a laptop with 16 GB of memory, it fails, and for a pipe that never ends, such as a server's live log, it never prints anything at all. Real tools read a piece at a time. Making `count` do that looks like plumbing. It turns out to need an idea every later module uses: **state**, what a computation has to remember between one moment and the next.

**By the end you can:**

- Say what a computation must remember to process its input in pieces, show what goes wrong when it forgets, and test it at several piece sizes to catch that.
- Write a small state machine as a table of states and transitions, and trace it by hand on an input.
- Describe one program as a function, a state machine and a process, and say which model answers a given question about it, including what its exit status tells another program.

**You need:** lesson 01-01-03, with `kit/count.py` and `kit/check_counts.py` as you left them (including your line definition from the task). Every command runs inside the `kit` folder.

## Pieces don't add up

Before changing `count`, find out what goes wrong if you just cut the input into pieces, count each piece with `measure`, and add up the results. This small experiment does that, for pieces of 7 bytes.

`data[i:i + size]` is a **slice**: the bytes from position `i` up to, but not including, `i + size`. `range(0, len(data), size)` counts 0, 7, 14, … , so the slices are consecutive pieces. (A slice that runs past the end just stops at the end.) The data is two lines, the second with an `é` in it.

```python file=kit/pieces.py
from count import measure

data = b"hello world\nh\xc3\xa9llo\n"
print("whole:", measure(data, "utf-8"))

size = 7
pieces = [data[i:i + size] for i in range(0, len(data), size)]
print("pieces:", pieces)

bytes_total = 0
lines_total = 0
words_total = 0
undecodable = 0
for piece in pieces:
    counts = measure(piece, "utf-8")
    bytes_total += counts["bytes"]
    lines_total += counts["lines"]
    words_total += counts["words"]
    if counts["characters"] is None:
        undecodable += 1
print("added up: bytes", bytes_total, "lines", lines_total, "words", words_total)
print("pieces that would not decode:", undecodable)
```

```predict
question: The whole data has 19 bytes, 2 lines and 3 words. Which of those does adding up the pieces still get right?
choice: All three
choice: Bytes only
choice: Bytes and lines
choice: None of them
answer: Bytes only
explain: A byte is never split between two pieces, so the byte counts add up. A word is: `world` is cut into `w` and `orld`, and each half counts as a word. Lines break because of your rule from 01-01-03: a piece that doesn't end in a newline gets an extra line, though it's only part of a line.
```

Save it and run `.venv/bin/python pieces.py`:

```
whole: {'bytes': 19, 'lines': 2, 'words': 3, 'characters': 18}
pieces: [b'hello w', b'orld\nh\xc3', b'\xa9llo\n']
added up: bytes 19 lines 4 words 5
pieces that would not decode: 2
```

Read the pieces line. `world` is cut after its `w`. Worse, the `é`'s two bytes, `\xc3\xa9`, are cut apart, so neither piece holding half of it decodes: no character count is possible at all.

A count can be added up piece by piece only if nothing it counts can cross a boundary between pieces. Bytes can't. Words, lines with your final-run rule, and multi-byte characters all can. To count those in pieces, the counting has to carry something across each boundary. What it carries is its **state**.

```check
run "cd kit; .venv/Scripts/python pieces.py" stdout="added up: bytes 19 lines 4 words 5" -- Start from count.py as you left it after 01-01-03, with the line definition from its task.
```

## Which answers can be put together? {#which-answers-combine}

Before mending the word count, look at why the byte count survived. There is a simple test: *if you know only the answer for the left part and the answer for the right part, can you work out the answer for the whole?*

- **Bytes:** 7 and 5 make 12. Always. Add them.
- **Words:** 1 and 1 make... 2 if the parts were `a ` and `b`, but 1 if they were `hel` and `lo`. The same two answers, two different totals. So the answers don't contain enough to work it out, and no clever formula will help.

That second line is a proof, not an opinion. One pair of answers with two possible totals is enough to show it can't be done.

The test isn't only about adding. The largest byte in the data passes it: take the larger of the two.

```predict
question: Four computers each take a quarter of a huge file and send back only one answer. For which question can you get the answer for the whole file from those four?
choice: Which byte is the most common?
choice: What is the longest line?
choice: What is the smallest byte?
answer: What is the smallest byte?
explain: The smallest of the four is the smallest of all. The most common byte fails: if one part is `aaabb` and another `cccbb`, they answer a and c, but the whole has four b's. The longest line fails because a line can be cut between two computers.
```

There is a way out when the test fails, and it is the idea of this lesson: *send back more than the answer.* For the most common byte, send how often each of the 256 bytes occurs. Those counts can be added, and the winner read off at the end. For words, the extra thing turns out to be very small.

## Remember one thing: a state machine

To count words across pieces, what must be remembered at a boundary? Only one fact: *was the last byte inside a word?* If it was, a non-whitespace byte at the start of the next piece continues that word; if not, it starts a new one.

That is the second algorithm from 01-01-03, `count_word_starts`, which asked "is `data[i - 1]` whitespace?". There the previous byte was always there to look at. Here it may be in a piece that's gone, so instead of looking back, the counter *remembers* the answer, in a variable called `in_word`. Starting with `in_word` false is the `i == 0` case: the edge of the data counts as whitespace.

A computation that moves between a fixed set of situations, called **states**, as each input arrives is a **state machine**. This one has two states, and its whole behaviour fits in a table:

| In state | Next byte is | Move to | And |
|---|---|---|---|
| between words | whitespace | between words | nothing |
| between words | anything else | in a word | count one word |
| in a word | whitespace | between words | nothing |
| in a word | anything else | in a word | nothing |

```predict
question: Start between words with 0 words counted, and feed the bytes of `a  b` one at a time (a, space, space, b). Which state are you in after the last byte, and how many words have been counted?
choice: Between words, 2 words
choice: In a word, 2 words
choice: In a word, 3 words
answer: In a word, 2 words
explain: a moves you into a word and counts 1. The first space moves you out; the second space keeps you out, counting nothing, which is why runs of spaces never matter. b moves you into a word and counts 2. The machine ends in a word, which is fine: finishing in a word doesn't count it again.
```

Here is that machine reading `hello world` in pieces of 7, the pieces your experiment used. Feed it one character at a time and watch what crosses each boundary.

```figure
name: swe/StateMachine
caption: Run it to the end, then tick **Forget the state between pieces** and run it again. Which word is counted twice, and at which boundary?
props: {"input": "hello world", "size": 7}
```

Now build it, for words only. Three functions together make the machine, because there are three moments: before any input, each time a piece arrives, and after the last one.

- `start()` returns the state before any input: nothing counted, not in a word.
- `feed(state, chunk)` takes the current state and the next piece, and returns the new state.
- `finish(state)` turns the final state into the counts. The answer is the count; `in_word` was only needed on the way.

`start` and `finish` are here. `feed`, the machine itself, is a stub that ignores its piece. `measure` and `main` don't change.

```python file=kit/count.py
import json
import sys

# ASCII whitespace, the six bytes from the definition of a word.
WHITESPACE = b" \t\n\r\x0b\x0c"


# The counting: bytes in, counts out. It reads nothing and prints nothing.
def measure(data, encoding):
    try:
        characters = len(data.decode(encoding))
    except UnicodeDecodeError:
        characters = None
    lines = data.count(b"\n")
    if data and not data.endswith(b"\n"):
        lines += 1
    return {
        "bytes": len(data),
        "lines": lines,
        "words": len(data.split()),
        "characters": characters,
    }


# The same counting as a state machine, fed one piece at a time.
def start():
    return {"words": 0, "in_word": False}


def feed(state, chunk):
    return state  # yours to write, in the next step


def finish(state):
    return {"words": state["words"]}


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

Save it. `count.py` itself behaves as before (`main` still uses `measure`), so try the machine directly, feeding it `hel` and then `lo`, a word cut in two:

```
.venv/bin/python -c "from count import start, feed, finish; print(finish(feed(feed(start(), b'hel'), b'lo')))"
```

It prints `{'words': 0}`. Read the command from the inside out: `start()` makes a state, the inner `feed` gets `hel`, the outer `feed` gets `lo` and *the state the inner one returned*. That's the only connection between the pieces.

```check
run "cd kit; .venv/Scripts/python -c \"from count import start, feed, finish; print(start(), finish(dict(words=2, in_word=True)))\"" stdout="{'words': 0, 'in_word': False} {'words': 2}" -- Type start and finish as shown, and the feed stub between them.
```

## Your turn: write feed {#write-feed}

You've run this machine by hand, in the figure. Now make `feed` do it. Here is the whole table again, with the state written the way the program keeps it:

| `in_word` is | Next byte is | `in_word` becomes | `words` |
|---|---|---|---|
| `False` | whitespace | `False` | the same |
| `False` | anything else | `True` | one more |
| `True` | whitespace | `False` | the same |
| `True` | anything else | `True` | the same |

Look for what the rows share. After *any* whitespace byte, `in_word` is `False`, whatever it was. `words` changes in one row only. So the four rows don't need four cases.

And here is one call, worked out. The state says that the last piece ended inside a word:

| | `words` | `in_word` |
|---|---|---|
| The state that comes in | 1 | `True` |
| after `l` | 1 | `True` |
| after `o` | 1 | `True` |
| after the space | 1 | `False` |
| after `w` | 2 | `True` |
| The state that goes out | 2 | `True` |

That's `feed({"words": 1, "in_word": True}, b"lo w")`. Notice the first row. The machine begins where the last piece *stopped*, and not at zero. It's the whole reason for having a state.

One more rule: return a **new** dictionary, and don't change the one you're given. Whoever called `feed` may still want the old state, for example to try another piece on it.

Write the body of `feed` in `count.py`, in place of `return state`. Then run the same command as before. You're done when it prints `{'words': 1}`: one word, though it came in two pieces.

```hints
nudge: What does feed need to know before it looks at the first byte of the piece? Where can it get that?
concept: Three parts. Take the two facts out of the state and give them names. Go through the bytes of the chunk one at a time, and change those two names as the table says. Put them into a new dictionary and return it.
shape: in_word = state["in_word"] and words = state["words"]. Then for byte in chunk, with two cases inside. If the byte is in WHITESPACE, you're out of a word. Otherwise, only if you were not in a word already, a new one starts: set in_word to True and add 1 to words. After the loop, return the dictionary.
answer: One way to write it:
~~~python
def feed(state, chunk):
    in_word = state["in_word"]
    words = state["words"]
    for byte in chunk:
        if byte in WHITESPACE:
            in_word = False
        elif not in_word:
            in_word = True
            words += 1
    return {"words": words, "in_word": in_word}
~~~
"elif not in_word" is the second row of the table. The fourth row needs no code, because nothing happens in it. Two slips to look for: in_word = False at the top, which forgets the last piece and gives 2 for hel and lo, and return inside the loop, which stops after one byte.
```

```predict
question: What is the state's `words` value after `feed(feed(start(), b'hel'), b'lo wor')`?
answer: 2
explain: hel starts word 1 and leaves the machine in a word. lo continues it, the space leaves it, and wor starts word 2. The machine is in a word again at the end, so if the next piece begins with ld, that continues word 2.
verify: cd kit; .venv/Scripts/python -c "from count import start, feed; print(feed(feed(start(), b'hel'), b'lo wor')['words'])"
```

Notice what `feed` is: a function from (state, input) to a new state. The state machine is built out of a function. The difference from `measure` is that `measure` must see all of its input in one call, while `feed` sees one piece and a summary of everything before it.

```check
run "cd kit; .venv/Scripts/python -c \"from count import start, feed, finish; print('words', finish(feed(feed(start(), b'hel'), b'lo'))['words'])\"" stdout="words 1" -- start, feed and finish should count a word cut across two pieces once.
run "cd kit; .venv/Scripts/python -c \"from count import start, feed, finish; print('words', finish(feed(feed(start(), b'a '), b'b'))['words'])\"" stdout="words 2" -- A whitespace byte should take the machine out of a word, so the next piece can start a new one.
run "cd kit; .venv/Scripts/python -c \"from count import feed; print(feed(dict(words=1, in_word=True), b'lo w') == dict(words=2, in_word=True), feed(dict(words=5, in_word=False), b'') == dict(words=5, in_word=False))\"" stdout="True True" -- feed should carry on from the state it's given, as in the worked example, and an empty piece should change nothing.
run "cd kit; .venv/Scripts/python -c \"from count import start, feed; s = start(); feed(s, b'a'); print(s == start())\"" stdout="True" -- feed should return a new dictionary, and leave the one it's given as it was.
```

## How do you know that is enough? {#enough-to-remember}

The machine has thrown away everything about the past except the count and one yes-or-no fact. The past might be a million bytes long. How can you be sure nothing else is needed?

Ask what the past is *for*. The machine only needs it to handle what comes next. So compare two pasts and ask: *is there anything that could come next for which they must be treated differently?*

- `hello` and `x`: suppose `lo wor` comes next, or a space, or nothing. Whatever comes, both add the same number of words from here on. The machine may treat them as the same past.
- `hello` and `hello ` (with a space): suppose `a` comes next. After the first it continues a word, and adds none. After the second it starts one, and adds 1. They must be kept apart.

Sort every possible past this way and only two groups come out: those that end inside a word, and those that don't. Two groups, so two states. Fewer would mix pasts that need different treatment. More would remember a difference that never matters.

This is how you *find* a state machine, instead of guessing one: the states are the differences in the past that can still matter.

```predict
question: A machine must report whether the input contains two newlines one after the other, anywhere. How many states does it need?
choice: 2
choice: 3
choice: 4
answer: 3
explain: The pasts fall into three groups: nothing found and the last byte wasn't a newline; nothing found and the last byte was a newline, so one more would finish it; and already found, after which nothing that comes can change the answer. Two states can't do it: the first two groups differ when a newline comes next, and the third differs from both when the input simply ends.
```

Try the same question on the next part: what must a machine remember about the past to count *lines* by your definition?

## Your turn: lines need the last byte {#last-byte}

Two more counts can join the machine. Bytes and newlines add up, so each needs only a running total.

Lines need one more thing. Your rule from 01-01-03 adds a line when the data doesn't end in a newline. In `pieces.py` that rule ran at the end of every piece, and gave 4 lines instead of 2. It must run once, at the true end, and `feed` can't know which piece is the last. So `feed` remembers the most recent byte it saw, in `last`, and `finish` applies the rule.

```predict
question: The pieces are `b"one\ntw"` and `b"o"`. When `finish` runs, what is in the state?
choice: newlines 1, and last is the byte for o
choice: newlines 1, and last is the newline byte
choice: newlines 0, because the second piece has none
answer: newlines 1, and last is the byte for o
explain: The newline was counted in the first piece and the total was carried on. The last byte seen is `o`, which isn't a newline, so finish adds one line for the unfinished one: 2 lines.
```

So the state grows by three entries. This is what each is for:

| Entry | What it remembers | Who needs it |
|---|---|---|
| `"bytes"` | how many bytes so far | `finish` hands it on as it is |
| `"newlines"` | how many newline bytes so far | `finish`, as the start of the line count |
| `"last"` | the most recent byte, or `None` if there hasn't been one | `finish`, to see whether the last line was left unfinished |

`last` starts as `None`, because before any input there is no last byte. That matters for empty data: no bytes means no unfinished line, and 0 lines.

Three pieces of Python you'll want:

- `len(chunk)` and `chunk.count(b"\n")` work on a piece as they do on the whole.
- `chunk[-1]` is the last byte of a piece, as a number. An *empty* piece has none, and asking for it is an error, so `feed` must then keep the `last` it had.
- The newline byte is number 10. Put `NEWLINE = 10` under `WHITESPACE` at the top, so that `finish` can say what it compares with.

Now extend all three functions in `count.py`. Go one at a time: `start` gets three new entries, `feed` brings each up to date, and `finish` returns `"bytes"` and `"lines"` beside `"words"`. Then feed the machine a line cut in two:

```
.venv/bin/python -c "from count import start, feed, finish; print(finish(feed(feed(start(), b'one\ntw'), b'o')))"
```

You're done when it reports 7 bytes, 2 lines and 2 words.

```hints
nudge: Take one entry through all three functions before you begin the next. Start with "bytes", the easiest.
concept: Two of the entries are running totals: the new value is the old one from the state plus what this piece adds. The third isn't a total. It's replaced by the end of the new piece, if the piece has anything in it. finish then uses the rule from 01-01-03: one line for each newline, and one more if there is a last byte and it isn't a newline.
shape: In start: "bytes": 0, "newlines": 0 and "last": None. In feed: last = state["last"], then if chunk: last = chunk[-1]. In the returned dictionary, "bytes": state["bytes"] + len(chunk), the same idea for "newlines", and "last": last. In finish: lines = state["newlines"], then add 1 if last is not None and is not NEWLINE.
answer: NEWLINE = 10 at the top, and the three functions:
~~~python
# The same counting as a state machine, fed one piece at a time.
def start():
    return {"bytes": 0, "newlines": 0, "words": 0, "in_word": False, "last": None}


def feed(state, chunk):
    in_word = state["in_word"]
    words = state["words"]
    for byte in chunk:
        if byte in WHITESPACE:
            in_word = False
        elif not in_word:
            in_word = True
            words += 1
    last = state["last"]
    if chunk:
        last = chunk[-1]
    return {
        "bytes": state["bytes"] + len(chunk),
        "newlines": state["newlines"] + chunk.count(b"\n"),
        "words": words,
        "in_word": in_word,
        "last": last,
    }


def finish(state):
    lines = state["newlines"]
    if state["last"] is not None and state["last"] != NEWLINE:
        lines += 1
    return {"bytes": state["bytes"], "lines": lines, "words": state["words"]}
~~~
If only the last-line rule is wrong, look at where it runs. In feed it would run once for every piece, and that was the fault in pieces.py. The question "was that the end?" can be answered only in finish.
```

```check
run "cd kit; .venv/Scripts/python -c \"from count import start, feed, finish; print(finish(feed(feed(start(), b'one\\ntw'), b'o')) == dict(bytes=7, lines=2, words=2))\"" stdout="True" -- finish should return bytes, lines and words, counted across both pieces.
run "cd kit; .venv/Scripts/python -c \"from count import start, feed, finish; print(finish(feed(feed(start(), b'a\\n'), b'b'))['lines'], finish(feed(feed(start(), b'a'), b'\\n'))['lines'])\"" stdout="2 1" -- finish should apply the final-line rule using the last byte of the data, not of each piece.
run "cd kit; .venv/Scripts/python -c \"from count import start, feed, finish; print(finish(start())['lines'], finish(feed(feed(start(), b'a'), b''))['lines'])\"" stdout="0 1" -- No input means 0 lines, and an empty piece should leave last as it was.
```

## A character cut in half

Words needed one remembered fact. Characters need more: when a piece ends in the middle of a character, the bytes seen so far must be kept until the rest arrive. Python already has a machine that does that, an **incremental decoder**.

`codecs.getincrementaldecoder("utf-8")` returns a maker of UTF-8 decoders, and calling it, with `()`, makes one. Each call to its `decode(chunk)` returns the text for the complete characters so far, and keeps any unfinished character's bytes inside itself until the next call. Step through it on the `é` cut in half. `getstate()[0]` is a look inside, at the bytes it is keeping:

```trace python Half a character, kept for later
import codecs

decoder = codecs.getincrementaldecoder("utf-8")()
characters = 0
for piece in [b"h\xc3", b"\xa9llo"]:
    text = decoder.decode(piece)
    characters += len(text)
    kept = decoder.getstate()[0]
print(characters)
> What is in `kept` after the first piece, and after the second?
> Cut the same six bytes in three pieces, anywhere you like. Does the answer change?
```

The first piece gives just `h`, because `\xc3` is only half a character; then `éllo` arrives, once the other half is there.

So the state gets two more entries: the decoder, and the characters counted so far. `start` now takes the encoding, because the decoder needs it.

The file below shows the whole of `count.py` again. If you wrote your own `start`, `feed` or `finish` differently and they pass, keep them. Add only what's new: the import, the two entries, and the lines about the decoder.

There's one honest catch. `feed` builds a new dictionary each time, but the decoder in it is the *same* decoder, and `decode` changes it. So once you've fed a state, the old state is no longer safe to reuse; only the newest one is. A value that changes itself, shared between two places, is exactly the subject of module 1.4.

```python file=kit/count.py
import codecs
import json
import sys

# ASCII whitespace, the six bytes from the definition of a word.
WHITESPACE = b" \t\n\r\x0b\x0c"
NEWLINE = 10  # the value of the byte b"\n"


# The counting: bytes in, counts out. It reads nothing and prints nothing.
def measure(data, encoding):
    try:
        characters = len(data.decode(encoding))
    except UnicodeDecodeError:
        characters = None
    lines = data.count(b"\n")
    if data and not data.endswith(b"\n"):
        lines += 1
    return {
        "bytes": len(data),
        "lines": lines,
        "words": len(data.split()),
        "characters": characters,
    }


# The same counting as a state machine, fed one piece at a time.
def start(encoding):
    return {
        "bytes": 0,
        "newlines": 0,
        "words": 0,
        "in_word": False,
        "last": None,
        "characters": 0,
        "decoder": codecs.getincrementaldecoder(encoding)(),
    }


def feed(state, chunk):
    in_word = state["in_word"]
    words = state["words"]
    for byte in chunk:
        if byte in WHITESPACE:
            in_word = False
        elif not in_word:
            in_word = True
            words += 1
    last = state["last"]
    if chunk:
        last = chunk[-1]
    decoder = state["decoder"]
    characters = state["characters"] + len(decoder.decode(chunk))
    return {
        "bytes": state["bytes"] + len(chunk),
        "newlines": state["newlines"] + chunk.count(b"\n"),
        "words": words,
        "in_word": in_word,
        "last": last,
        "characters": characters,
        "decoder": decoder,
    }


def finish(state):
    lines = state["newlines"]
    if state["last"] is not None and state["last"] != NEWLINE:
        lines += 1
    return {
        "bytes": state["bytes"],
        "lines": lines,
        "words": state["words"],
        "characters": state["characters"],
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

Save it, and feed the machine the two halves of `héllo\n`:

```
.venv/bin/python -c "from count import start, feed, finish; print(finish(feed(feed(start('utf-8'), b'h\xc3'), b'\xa9llo\n')))"
```

It prints `{'bytes': 7, 'lines': 1, 'words': 1, 'characters': 6}`, the same counts `count.py samples/hello.txt` gives for the whole file.

```check
run "cd kit; .venv/Scripts/python -c \"from count import start, feed, finish; print(finish(feed(feed(start('utf-8'), b'h\\xc3'), b'\\xa9llo\\n')))\"" stdout="'characters': 6" -- Keep an incremental decoder in the state so a character split across pieces is counted once.
```

## Bytes that aren't text {#not-text}

The machine works on good text. Give it two kinds of bad data. First, `héllo` in Latin-1:

```
.venv/bin/python -c "from count import start, feed, finish; print(finish(feed(start('utf-8'), b'h\xe9llo')))"
```

It stops with a traceback ending in `UnicodeDecodeError`, and the byte, line and word counts, which were true, are lost. `measure` already does better: it reports `None` for characters and keeps the rest.

The second is quieter: data that ends halfway through a character.

```predict
question: What does `finish(feed(start('utf-8'), b'h\xc3'))` give for `characters` now?
choice: None, because the data isn't valid UTF-8
choice: 1, as if nothing were wrong
choice: 2, one for each byte
answer: 1, as if nothing were wrong
explain: The decoder is keeping `\xc3` and waiting for the other half. Nobody told it that no more is coming, so it can't complain, and the machine reports 1 character for data that isn't text. No error and a wrong answer: the worse of the two failures.
```

Both need `UnicodeDecodeError` caught, in two different places:

- In `feed`, a piece can hold bytes that no later piece could rescue. Then the state's `characters` and `decoder` both become `None`, and every later piece skips decoding.
- In `finish`, `decode(b"", final=True)` means "no more bytes are coming". If an unfinished character is still waiting then, it raises the error.

```python file=kit/count.py
import codecs
import json
import sys

# ASCII whitespace, the six bytes from the definition of a word.
WHITESPACE = b" \t\n\r\x0b\x0c"
NEWLINE = 10  # the value of the byte b"\n"


# The counting: bytes in, counts out. It reads nothing and prints nothing.
def measure(data, encoding):
    try:
        characters = len(data.decode(encoding))
    except UnicodeDecodeError:
        characters = None
    lines = data.count(b"\n")
    if data and not data.endswith(b"\n"):
        lines += 1
    return {
        "bytes": len(data),
        "lines": lines,
        "words": len(data.split()),
        "characters": characters,
    }


# The same counting as a state machine, fed one piece at a time.
def start(encoding):
    return {
        "bytes": 0,
        "newlines": 0,
        "words": 0,
        "in_word": False,
        "last": None,
        "characters": 0,
        "decoder": codecs.getincrementaldecoder(encoding)(),
    }


def feed(state, chunk):
    in_word = state["in_word"]
    words = state["words"]
    for byte in chunk:
        if byte in WHITESPACE:
            in_word = False
        elif not in_word:
            in_word = True
            words += 1
    last = state["last"]
    if chunk:
        last = chunk[-1]
    characters = state["characters"]
    decoder = state["decoder"]
    if decoder is not None:
        try:
            characters += len(decoder.decode(chunk))
        except UnicodeDecodeError:
            characters = None
            decoder = None
    return {
        "bytes": state["bytes"] + len(chunk),
        "newlines": state["newlines"] + chunk.count(b"\n"),
        "words": words,
        "in_word": in_word,
        "last": last,
        "characters": characters,
        "decoder": decoder,
    }


def finish(state):
    lines = state["newlines"]
    if state["last"] is not None and state["last"] != NEWLINE:
        lines += 1
    characters = state["characters"]
    if state["decoder"] is not None:
        try:
            characters += len(state["decoder"].decode(b"", final=True))
        except UnicodeDecodeError:
            characters = None
    return {
        "bytes": state["bytes"],
        "lines": lines,
        "words": state["words"],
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

Save it and run both cases again. Each now prints `'characters': None`, with the other counts kept.

```check
run "cd kit; .venv/Scripts/python -c \"from count import start, feed, finish; print(finish(feed(feed(start('utf-8'), b'h\\xe9llo'), b' you')))\"" stdout="'words': 2, 'characters': None" -- When a piece doesn't decode, feed should set characters and decoder to None and carry on counting the rest.
run "cd kit; .venv/Scripts/python -c \"from count import start, feed, finish; print(finish(feed(start('utf-8'), b'h\\xc3')))\"" stdout="'characters': None" -- Data that ends halfway through a character isn't text: decode(b'', final=True) in finish should catch that.
```

## One table, every chunk size

Two examples worked. The specification tables from 01-01-03 hold many more, and they don't care how the counting is done. So check the machine against the same tables, fed in pieces of 1, 2, 3 and 4096 bytes. If its state is right, the piece size can't matter. A machine that counts correctly only for some piece sizes has a bug in what it remembers.

`stream_counts` feeds data to the machine in pieces of one size. The words loop now collects five answers for each row: `measure`'s, then the machine's at each size. `got.count(expected) == len(got)` means every value in `got` equals `expected`. `count_word_starts` has done its job and goes: `feed` is the same algorithm in streaming form. The lines table and its loop are the ones you wrote in 01-01-03; keep yours if they differ.

```python file=kit/check_counts.py
from count import feed, finish, measure, start

# A word is a run of bytes that are not ASCII whitespace,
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

SIZES = [1, 2, 3, 4096]


# Feed data to the state machine in pieces of the given size.
def stream_counts(data, size):
    state = start("utf-8")
    for i in range(0, len(data), size):
        state = feed(state, data[i:i + size])
    return finish(state)


passed = 0
for data, expected in WORD_EXAMPLES:
    # The whole data at once, then in pieces of every size.
    got = [measure(data, "utf-8")["words"]]
    for size in SIZES:
        got.append(stream_counts(data, size)["words"])
    if got.count(expected) == len(got):
        passed += 1
    else:
        print("FAIL:", data, "expected", expected, "got", got)
print("passed:", passed, "of", len(WORD_EXAMPLES))

passed = 0
for data, expected in LINE_EXAMPLES:
    got = measure(data, "utf-8")["lines"]
    if got == expected:
        passed += 1
    else:
        print("FAIL:", data, "gave", got, "expected", expected)
print("lines passed:", passed, "of", len(LINE_EXAMPLES))
```

Save it and run `.venv/bin/python check_counts.py`. It prints `passed: 8 of 8` and `lines passed: 7 of 7` (more if you added rows).

**Break it.** In `count.py`'s `feed`, change `in_word = state["in_word"]` to `in_word = False` (or the line that does the same in your own version), so every piece starts as if at the edge of the data. That's the bug the pieces experiment had: forgetting state at a boundary.

```predict
question: With that change, run `check_counts.py`. In each FAIL line, `got` lists the result for the whole data, then pieces of 1, 2, 3 and 4096. Which of those five are still right?
choice: None of them
choice: Only the whole data
choice: The whole data and pieces of 4096
choice: All of them: in_word starts False anyway
answer: The whole data and pieces of 4096
explain: Every example is shorter than 4096 bytes, so at that size the data arrives as one piece, and a machine that forgets between pieces has nothing to forget. measure uses split, not the machine. Only the small sizes create boundaries, and at every boundary inside a word the broken machine counts a new word.
```

Run it. The first failure reads `FAIL: b'hello' expected 1 got [1, 5, 3, 2, 1]`: one word fed a byte at a time became five. Read the evidence: the whole-data and 4096 results are right, so the counting logic is fine within a piece; the small sizes are wrong, so the fault is at the boundaries, in what is carried between pieces. A check that only ever fed the data as one piece would pass this bug every time. That's why the table runs at several sizes, including 1, where every byte is a boundary.

Change the line back to `in_word = state["in_word"]` and run the check again: all pass.

```check
run "cd kit; .venv/Scripts/python check_counts.py" stdout="passed: 8 of 8" without="FAIL" -- If words fail at small sizes, feed should start from in_word = state["in_word"], not False.
contains kit/check_counts.py "stream_counts(data, size)" -- The words loop should also feed each example to the machine, at every size in SIZES.
```

## One check for every table {#one-check}

Lines should be tested at every size too, and so should characters, which have no table yet. That would make three copies of a loop where only the table and the name of the count differ. A mistake repaired in one copy would stay in the others.

What differs between copies becomes a parameter. `check(name, examples)` is the words loop, with `name` where it said `"words"` and `examples` where it said `WORD_EXAMPLES`. It returns how many rows failed, and `failed` adds those up; the last step of this lesson uses it.

The new table is for characters. Its last two rows are the bad data from before, and expect `None`.

```python file=kit/check_counts.py
from count import feed, finish, measure, start

# A word is a run of bytes that are not ASCII whitespace,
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

# Characters in UTF-8; None when the bytes aren't UTF-8 text.
CHARACTER_EXAMPLES = [
    (b"", 0),
    (b"h\xc3\xa9llo\n", 6),
    (b"\xe2\x80\x94", 1),
    (b"h\xe9llo", None),
    (b"h\xc3", None),
]

SIZES = [1, 2, 3, 4096]


# Feed data to the state machine in pieces of the given size.
def stream_counts(data, size):
    state = start("utf-8")
    for i in range(0, len(data), size):
        state = feed(state, data[i:i + size])
    return finish(state)


def check(name, examples):
    passed = 0
    for data, expected in examples:
        # The whole data at once, then in pieces of every size.
        got = [measure(data, "utf-8")[name]]
        for size in SIZES:
            got.append(stream_counts(data, size)[name])
        if got.count(expected) == len(got):
            passed += 1
        else:
            print("FAIL:", name, data, "expected", expected, "got", got)
    print(name, "passed:", passed, "of", len(examples))
    return len(examples) - passed


failed = check("words", WORD_EXAMPLES)
failed += check("lines", LINE_EXAMPLES)
failed += check("characters", CHARACTER_EXAMPLES)
```

Save it and run `.venv/bin/python check_counts.py`. It prints `words passed: 8 of 8`, `lines passed: 7 of 7` (more if you added rows) and `characters passed: 5 of 5`.

```predict
question: `finish` adds a line when the last byte isn't a newline. Suppose `feed` did that at the end of every piece instead. For the row `(b"a\nb", 2)`, `got` has five results: the whole data, then pieces of 1, 2, 3 and 4096. Which would be wrong?
choice: Only pieces of 1
choice: Pieces of 1 and 2
choice: All but the whole data
answer: Only pieces of 1
explain: At size 1 the first piece is `a`, which doesn't end in a newline, so an extra line is counted there: 3. At size 2 the cut falls just after the newline, so the bug doesn't show, by luck. At 3 and 4096 there is no boundary at all. One size, or one row, can miss a bug; many rows at several sizes leave less room for luck.
```

```check
run "cd kit; .venv/Scripts/python check_counts.py" stdout="characters passed: 5 of 5" without="FAIL" -- If words fail at small sizes, feed should start from in_word = state["in_word"], not False.
```

## Read a piece at a time

Now `main` can stream. A file opened with `open(path, "rb")` and `sys.stdin.buffer` both have a `read(n)` method that returns up to `n` bytes, and an empty `b""` once the input is used up. Empty bytes count as false in an `if`, so `if not chunk: break` leaves the loop at the end of the input. The new function `count_stream` reads 65536 bytes (64 KiB) at a time, a common size for this, and feeds each piece to the machine.

`measure` doesn't have to go. It becomes the machine fed one piece: all the data. Its old `split` version can be deleted safely, because the machine passes the same tables it did. `pieces.py` still works too, since `measure` keeps its name and meaning.

```python file=kit/count.py
import codecs
import json
import sys

# ASCII whitespace, the six bytes from the definition of a word.
WHITESPACE = b" \t\n\r\x0b\x0c"
NEWLINE = 10  # the value of the byte b"\n"
CHUNK_SIZE = 65536  # how many bytes to read at a time


# The counting as a state machine, fed one piece at a time.
def start(encoding):
    return {
        "bytes": 0,
        "newlines": 0,
        "words": 0,
        "in_word": False,
        "last": None,
        "characters": 0,
        "decoder": codecs.getincrementaldecoder(encoding)(),
    }


def feed(state, chunk):
    in_word = state["in_word"]
    words = state["words"]
    for byte in chunk:
        if byte in WHITESPACE:
            in_word = False
        elif not in_word:
            in_word = True
            words += 1
    last = state["last"]
    if chunk:
        last = chunk[-1]
    characters = state["characters"]
    decoder = state["decoder"]
    if decoder is not None:
        try:
            characters += len(decoder.decode(chunk))
        except UnicodeDecodeError:
            characters = None
            decoder = None
    return {
        "bytes": state["bytes"] + len(chunk),
        "newlines": state["newlines"] + chunk.count(b"\n"),
        "words": words,
        "in_word": in_word,
        "last": last,
        "characters": characters,
        "decoder": decoder,
    }


def finish(state):
    lines = state["newlines"]
    if state["last"] is not None and state["last"] != NEWLINE:
        lines += 1
    characters = state["characters"]
    if state["decoder"] is not None:
        try:
            characters += len(state["decoder"].decode(b"", final=True))
        except UnicodeDecodeError:
            characters = None
    return {
        "bytes": state["bytes"],
        "lines": lines,
        "words": state["words"],
        "characters": characters,
    }


# The counting as a function: all the bytes in, counts out.
def measure(data, encoding):
    return finish(feed(start(encoding), data))


# Read a stream a piece at a time, feeding each piece to the machine.
def count_stream(stream, encoding):
    state = start(encoding)
    while True:
        chunk = stream.read(CHUNK_SIZE)
        if not chunk:
            break
        state = feed(state, chunk)
    return finish(state)


# The program: read the input, count it, print the result.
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
            counts = count_stream(file, encoding)
    else:
        counts = count_stream(sys.stdin.buffer, encoding)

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

Save it and run three things:

- `.venv/bin/python check_counts.py`: all three tables still pass, now with `measure` built on the machine.
- `.venv/bin/python count.py samples/hello.txt`: 7 bytes, 1 line, 1 word, 6 characters, exactly as before.
- `.venv/bin/python count.py samples/latin1.txt latin-1`: 6 characters. The decoder gets the encoding the user chose.

```check
run "cd kit; .venv/Scripts/python check_counts.py" stdout="characters passed: 5 of 5" without="FAIL" -- measure should now be finish(feed(start(encoding), data)).
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="characters: 6" -- main should count the file with count_stream.
run "cd kit; .venv/Scripts/python count.py samples/latin1.txt latin-1" stdout="characters: 6" -- count_stream should pass the chosen encoding to start.
run "cd kit; .venv/Scripts/python count.py" stdin="a b\nc\n" stdout="words: 3" -- Standard input should be read with count_stream(sys.stdin.buffer, encoding).
run "cd kit; .venv/Scripts/python -c \"import count; count.CHUNK_SIZE = 1; print(count.count_stream(open('samples/hello.txt', 'rb'), 'utf-8'))\"" stdout="'characters': 6" -- count_stream should read CHUNK_SIZE bytes at a time until read returns empty bytes.
```

## Why 64 KiB at a time? {#why-64-kib}

`CHUNK_SIZE` is 65536. You have met that number: it is 256 × 256, or 2¹⁶. Sizes in computers are usually powers of two because memory and disks are divided up that way. But why this one, and not 1, or a thousand million?

Every `read` is a request to the operating system: the program stops, the system checks the request, copies bytes over, and the program goes on. That has a cost of its own, however few bytes you ask for. Suppose it is one millionth of a second, and the file is 20 GB (20,000,000,000 bytes).

```predict
question: Reading 1 byte per request, how long do the requests alone take?
choice: About 20 seconds
choice: About 5 and a half minutes
choice: About 5 and a half hours
answer: About 5 and a half hours
explain: There are 20,000,000,000 requests at a millionth of a second each: 20,000 seconds. Divide by 3,600 seconds in an hour: about 5.6 hours, before a single word is counted.
verify: cd kit; .venv/Scripts/python -c "h = 20000000000 / 1000000 / 3600; print('About 5 and a half hours' if 5.4 < h < 5.7 else h)"
```

Now with 64 KiB per request: 20,000,000,000 / 65,536 is about 305,000 requests, or 0.3 seconds. The cost has gone from hours to nothing you would notice.

Would 64 MiB be better still? It would save most of the remaining 0.3 seconds, out of a run that takes many minutes, and use a thousand times the memory. That is the shape of many choices in engineering: the first steps gain almost everything, then the gain flattens out while the cost keeps growing. A good value is just past the bend. Anything from about 16 KiB to 1 MiB would do here, and nobody could tell the difference.

(The millionth of a second is a round figure to reason with, and Python's own file objects soften the worst case by reading ahead. The way of thinking is what to keep: a fixed cost per request, spread over more bytes.)

## Watch the memory

The point of streaming was memory, so measure it rather than trusting the argument. First make a 10 MB file, a short line repeated half a million times:

```
.venv/bin/python -c "open('big.txt', 'wb').write(b'the quick brown fox\n' * 500000)"
```

Python's standard `tracemalloc` module records the memory Python allocates. `tracemalloc.get_traced_memory()` returns two numbers, current use and the **peak** (the most in use at any moment since tracing started, or since `reset_peak()`); `[1]` is the peak. This script counts `big.txt` both ways and prints each peak in megabytes.

```python file=kit/memory_check.py
import tracemalloc

import count

tracemalloc.start()
with open("big.txt", "rb") as file:
    print(count.count_stream(file, "utf-8"))
print("streaming peak MB:", round(tracemalloc.get_traced_memory()[1] / 1000000, 1))

tracemalloc.reset_peak()
with open("big.txt", "rb") as file:
    data = file.read()
print(count.measure(data, "utf-8"))
print("whole-file peak MB:", round(tracemalloc.get_traced_memory()[1] / 1000000, 1))
```

```predict
question: Roughly what peaks will it report for the 10 MB file?
choice: About 10 MB for both
choice: Well under 1 MB streaming; at least 10 MB whole-file
choice: About 10 MB streaming; about 20 MB whole-file
answer: Well under 1 MB streaming; at least 10 MB whole-file
explain: Streaming holds one 64 KiB piece, its decoded text and the small state, whatever the file's size. Reading the whole file holds all 10 MB of bytes, and decoding them makes a second 10 MB copy as text, so the whole-file peak is nearer 20 MB.
```

Save it and run `.venv/bin/python memory_check.py`. Both lines of counts agree (10000000 bytes, 500000 lines, 2000000 words). On one Windows machine the peaks were 0.3 MB streaming and 20.0 MB whole-file; yours will be close. Make the file ten times bigger and the whole-file peak grows ten times, while the streaming peak stays where it is. You can delete `big.txt` afterwards (`Remove-Item big.txt` in PowerShell, `rm big.txt` on macOS or Linux).

**What else, and why not.** Streaming isn't free:

| Approach | Cost |
|---|---|
| Read everything, then `split()` (01-01-03) | Memory grows with the input, and nothing is printed until the input ends. Simplest, and fastest per byte: `split` runs inside Python's C code |
| Stream through a state machine in Python (chosen) | Memory stays fixed. But the `for byte in chunk` loop runs Python code once per byte: on the 10 MB file it took 0.8 seconds against 0.17 for reading and splitting, on one machine |
| Stream, but `split()` each piece and patch the boundaries | Fast and fixed memory, but every boundary needs special cases (did the piece start mid-word? end mid-word? mid-character?), and each case is a new place to be wrong. The every-size table would be the only thing keeping it honest |

```check
run "cd kit; .venv/Scripts/python -c \"open('big.txt', 'wb').write(b'the quick brown fox\\n' * 500000)\"" -- This makes big.txt, if it isn't there yet.
run "cd kit; .venv/Scripts/python memory_check.py" stdout="'words': 2000000" -- memory_check.py should count big.txt with count_stream and with measure.
```

## Three models of one program

You now have three ways to describe `count`, and each answers different questions.

| Model | `count` seen as | Answers questions like |
|---|---|---|
| **Function** | `measure(data, encoding)`: all the bytes in, the counts out | What should the output be for this input? Is it correct? (The specification tables are written in this model.) |
| **State machine** | `start`, `feed`, `finish`: a state, changed by each piece of input | What must be remembered between pieces? Does it work at every piece size? How much memory does it need? |
| **Process** | One run: it reads a stream, prints lines, and ends with an exit status | What happens when it's actually run: where the input comes from, where the output goes, how long it takes, and whether it succeeded |

None of the three is the "real" one. They're views of the same program, and a good engineer switches between them on purpose. A bug report that says "it hangs on my pipe" is a process question; "it counts one word as two" may be a state question; "what should it say for `a - b`?" is a function question.

## Your turn: say it with a number {#exit-status}

The process model has one thing you haven't used yet. 01-01-02 said every process ends with an **exit status**, 0 for success and anything else for failure. To see it, run a program and then ask the shell about the last command:

| Windows (PowerShell) | macOS or Linux |
|---|---|
| `.venv\Scripts\python check_counts.py` then `$LASTEXITCODE` | `.venv/bin/python check_counts.py` then `echo $?` |

Everything passes, and the status is `0`. Now make a row wrong: in `check_counts.py`, change `(b"hello", 1)` to `(b"hello", 2)`, and run both commands again.

```predict
question: One row now fails, and check_counts.py prints a FAIL line. What exit status does it end with?
choice: 0
choice: 1
answer: 0
explain: Printing is only output. The program ran to its last line and nothing stopped it, so to the operating system it was a success. A status other than 0 comes only from an uncaught error, or from a program that asks for it.
```

You can read the word FAIL. A program can't, at least not without searching the text. Later in the course a script will run these checks for you before you save a version of your work, and it will look only at the number. With this one it would say "all fine" every time.

So the check must end with 1 when something failed. You need two things for it:

- `sys.exit(1)` ends the process at once, with status 1. It's in the `sys` module, so the file needs `import sys` at the top. A program that simply reaches its last line ends with 0.
- `failed` already holds the number of rows that failed, in all the tables. You added it up in the step "One check for every table", and nothing has used it yet.

Leave the wrong row in, so you can see your change work. Then write the end of `check_counts.py`: if any row failed, end with status 1.

```hints
nudge: At which moment does the program know whether anything failed?
concept: Only after the last table. So the decision belongs at the very end of the file, after the three check lines, and it depends on one number. When nothing failed, there's nothing to do: ending normally already means 0.
shape: import sys at the top. At the end, an if that asks whether failed is more than 0, and inside it sys.exit(1).
answer: import sys as the first line, and at the end of the file, not indented under anything:
~~~python
if failed > 0:
    sys.exit(1)
~~~
Why not sys.exit(failed)? It works for small numbers. But on macOS and Linux a status is a single byte, so 256 failures would come out as 0, a success. You know why, from 01-01-01.
```

Run it with the wrong row: a FAIL line, and status `1`. Put the 1 back in the table, run it again, and the status is `0`.

```predict
question: What exit status does `count.py missing.txt` end with, for a file that doesn't exist?
explain: 1. `count.py` doesn't catch the `FileNotFoundError`, and a Python program that stops with an uncaught exception ends with status 1. The traceback goes to standard error and the status says "failed", so a script running count can tell, even if it never reads the error text. Run it and check with `$LASTEXITCODE` or `echo $?`.
```

```check
run "cd kit; .venv/Scripts/python check_counts.py" exit=0 stdout="characters passed: 5 of 5" without="FAIL" -- With every row as in the lesson, check_counts.py should end with status 0.
run "cd kit; .venv/Scripts/python -c \"import pathlib, subprocess, sys; q = chr(34); s = pathlib.Path('check_counts.py').read_text(encoding='utf-8'); bad = s.replace('(b' + q + 'hello' + q + ', 1)', '(b' + q + 'hello' + q + ', 2)'); r = subprocess.run([sys.executable, '-c', bad], capture_output=True, text=True); print(bad != s, r.returncode, r.stderr.strip().split(chr(10))[-1])\"" stdout="True 1" without="NameError" -- With a wrong row in the table, check_counts.py should end with status 1, by calling sys.exit. A NameError means import sys is missing at the top.
run "cd kit; .venv/Scripts/python count.py missing.txt" exit=1 -- A missing file should end count with a non-zero status.
```

## Your turn: the longest line

Add a fifth count, `longest`: the length of the longest line. Use this specification:

> **longest** is the length in bytes of the longest line, not counting the newline byte that ends it. Lines are as your line definition says, so a final line with no newline counts. Empty input gives 0.

1. **Specification first.** Add a `LONGEST_EXAMPLES` table to `check_counts.py` and a line `failed += check("longest", LONGEST_EXAMPLES)`. Include at least: empty input; `b"a\n"`; a short line after a long one; a final line with no newline that's the longest; only newlines; and a line ending in `\r\n` (by this definition, the `\r` counts as a byte of the line). Decide every expected value from the sentence.
2. **Run it and watch it fail.**
3. **Decide what the machine must remember** between pieces. Then add it to `start`, `feed` and `finish`, and a `longest:` line to `main`'s output.

It must pass at every piece size, so the state is the design decision here, not the arithmetic.

```hints
nudge: Halfway through a line, when a piece ends, what do you need to know to carry on? And what do you need to know about the lines already finished?
concept: Two numbers: the length of the line in progress, which carries across a boundary like `in_word` does, and the longest finished line so far. On a newline byte, compare the line in progress with the longest and reset it to 0; on any other byte, add 1. The final line may have no newline, so `finish` must compare once more.
shape: `start`: `"line_length": 0` and `"longest": 0`. `feed`: a loop over the chunk's bytes; if `byte == NEWLINE`, `longest = max(longest, line_length)` and `line_length = 0`, else `line_length += 1`; put both in the returned dictionary. `finish`: `"longest": max(state["longest"], state["line_length"])`. `main`: `print("longest:", counts["longest"])`.
answer: In `start`'s dictionary add `"line_length": 0` and `"longest": 0`. In `feed`, after the words loop:
~~~python
    line_length = state["line_length"]
    longest = state["longest"]
    for byte in chunk:
        if byte == NEWLINE:
            longest = max(longest, line_length)
            line_length = 0
        else:
            line_length += 1
~~~
and add `"line_length": line_length` and `"longest": longest` to the dictionary `feed` returns. In `finish`'s dictionary add:
~~~python
        "longest": max(state["longest"], state["line_length"]),
~~~
In `main`, after the characters lines: `print("longest:", counts["longest"])`. One table:
~~~python
LONGEST_EXAMPLES = [
    (b"", 0),
    (b"a\n", 1),
    (b"abc\nde\n", 3),
    (b"ab\nabcd", 4),
    (b"\n\n", 0),
    (b"ab\r\n", 3),
]
~~~
Two tempting mistakes, and the rows that catch them. Leaving `finish`'s `max` out gives 2 for `b"ab\nabcd"`: the last line is never compared. Starting `line_length` at 0 in every `feed`, instead of taking it from the state, passes the whole-data run and fails at small sizes, like the `in_word` bug.
```

```check
run "cd kit; .venv/Scripts/python -c \"from count import measure; print([measure(d, 'utf-8')['longest'] for d in (b'', b'a\\n', b'abc\\nde\\n', b'ab\\nabcd', b'\\n\\n', b'ab\\r\\n')])\"" stdout="[0, 1, 3, 4, 0, 3]" -- longest is the longest line in bytes, without its newline; the final line counts even with no newline.
run "cd kit; .venv/Scripts/python -c \"from functools import reduce; from count import start, feed, finish; d = b'ab\\nabcd'; print('longest', finish(reduce(feed, [d[i:i + 1] for i in range(len(d))], start('utf-8')))['longest'])\"" stdout="longest 4" -- Fed one byte at a time, the machine must carry the line in progress across pieces.
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="longest: 6" -- main should print a longest: line.
run "cd kit; .venv/Scripts/python check_counts.py" exit=0 -- Every table in check_counts.py should pass, at every size.
```

**What these checks establish, and what they don't.** They compute `longest` for six inputs as one piece, for one input a byte at a time, and on the sample file, and they run your tables. They don't read your `LONGEST_EXAMPLES`, so whether it has the boundary rows is yours to judge; and the last check passes whatever your table says, as long as your code agrees with it. Note the sample file's answer: `longest: 6`, though `héllo` is five characters, because the specification counts bytes. If you think a user would expect 5, that's a specification question, and the place to argue it is the sentence, before the code.

## What you can do now

- If the answers for two parts always give the answer for the whole, no state is needed. If one pair of answers could mean two totals, keep more than the answer.
- To find the states, sort all possible pasts into groups that nothing coming next can tell apart.
- **State** is what a computation must remember between one input and the next. Find it by asking what you'd need to know if the input stopped here and resumed later. Counts that can't cross a boundary, like bytes, need only a running total; words need "am I inside one?"; characters need the unfinished bytes.
- A **state machine** is a set of states and a rule for each input: a table you can trace by hand, built from a function from (state, input) to the next state.
- Test a streaming computation at several piece sizes, including 1. A bug in what's remembered hides when the input arrives in one piece.
- The same program is a **function** (what output for this input), a **state machine** (what it remembers, how much memory), and a **process** (a run with streams and an exit status). Choose the model that fits the question.
- A process's exit status is how a program tells other programs whether it succeeded: 0 for success, anything else for failure.

```predict
question: A colleague's tool counts sentences in uploaded files and reads them in 64 KiB pieces. Users report that, very rarely, a big file has one sentence more than they expect; small files are always right. Using this lesson's models, where do you look first, and what test would you write?
explain: It's a state question: small files arrive in one piece, so they never meet a boundary, and the bug appears only when a sentence (or its full stop, or a multi-byte character) is cut across two pieces. That points at what the machine forgets between pieces. Write the specification table, if there isn't one, and run it with the pieces at several sizes, including 1; the failing size and row will show which state is missing.
```

**Next:** module 1.2 is logic: conditions as statements you can rewrite, simplify and check. Kit gets `filter`, which keeps the lines matching an AND / OR / NOT query, and a second project starts, Blockfall, a falling-block game in JavaScript. The catch from this lesson, a value that changes itself while two names share it, gets its own module, 1.4.
