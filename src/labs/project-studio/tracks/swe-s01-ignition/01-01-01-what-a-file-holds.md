---
title: What a File Holds: Bytes, Text and Meaning
track: 01 · Ignition
runtime: python
---

Ask three people how long a word is and you can get three right answers. This lesson starts **Kit**, a set of small command-line tools you will grow through the course, with its first tool, `count`. Building it shows you the difference between what a file *holds*, what those contents *represent*, and what they *mean*. That difference is under every bug where "the data looked fine".

**By the end you can:**

- Given a file, report its size in bytes and in characters, and explain why the two numbers differ.
- Work out by hand which bytes store a number or a character, and say why each step of the rule is there.
- Predict what a program reports when the same bytes are read under a different assumption about their encoding.
- Explain why a program's source file is data to one program and instructions to another.

**You need:** Python 3.10 or later, and the basics of one programming language. The code is Python; each piece of Python syntax that isn't common to most languages is explained where it first appears.

## Set up the course folder and Kit

The whole course lives in one folder. Project Studio asks you to choose it the first time you open a lesson; pick an empty folder, for example one called `swe`. Every project you build gets its own subfolder inside it, and you move between them in the terminal, as you would on any real codebase.

Choose **Lesson + editor** at the top of the window. The editor opens beside this text. Under it is a thin bar: click **Terminal** there to open the terminal, and click it again to hide it. Hiding it doesn't stop anything running in it. The terminal starts in the course folder. Make Kit's subfolder and move into it:

```
mkdir kit
cd kit
```

`mkdir` makes a directory; `cd` ("change directory") makes it the terminal's current folder, so the commands that follow run inside `kit`. Every Kit command in this course assumes you are there. If you open a new terminal later, `cd kit` again first.

Now create a **virtual environment**: a private copy of Python for this project, so packages installed later don't affect anything else on your computer. It lives in a folder called `.venv` inside `kit`.

| | Windows (PowerShell) | macOS or Linux |
|---|---|---|
| Create it | `python -m venv .venv` | `python3 -m venv .venv` |
| Its Python | `.venv\Scripts\python` | `.venv/bin/python` |

Run your environment's Python with `--version` to see that it works, for example `.venv/bin/python --version`. It prints something like `Python 3.13.2`.

```check
run "cd kit; .venv/Scripts/python --version" stdout="Python 3" -- Make the kit folder inside the course folder, cd into it, and create the virtual environment there (see the table above).
```

## Why a byte stops at 255 {#why-255}

A disk or a memory chip can't store a letter, or even a number. It stores things that are in one of two states: magnetised one way or the other, charged or not. Think of each one as a switch, off or on. Each is one **bit**, written 0 or 1.

One switch can tell two things apart. That isn't much, so computers use switches in groups. Move **Switches** below from 1 up to 8, one at a time, and watch the number of patterns.

```figure
name: swe/Switches
caption: Click a switch to turn it on or off. Then press **Add 1** a few times and watch how the switches count.
props: {"value": 0, "count": 1}
```

Every switch you add doubles the patterns, because each old pattern can now go with the new switch off, or with it on. Eight switches give 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 = 256 patterns.

A group of eight is a **byte**. Give each pattern a number, starting at 0, and the last of the 256 patterns gets number 255. That is all "a byte is a number from 0 to 255" means. 255 isn't a limit somebody picked. It is what eight switches come to.

The worth of each switch comes from the same doubling. The switch on the right is worth 1. With only that one you can count to 1, so the next must be worth 2, or you couldn't write 2. Those two together reach 3, so the next is worth 4, then 8, 16, 32, 64 and 128.

```predict
question: Which switches are on for 104? Use the worths 128, 64, 32, 16, 8, 4, 2, 1, starting from the biggest that fits.
choice: 64, 32 and 8
choice: 64, 32, 4 and 2
choice: 128 and 16
answer: 64, 32 and 8
explain: 128 is too big. Take 64, which leaves 40. Take 32, which leaves 8. Take 8, which leaves 0. So 64 + 32 + 8 = 104, and the pattern is 01101000. Taking the biggest that fits always works, because all the smaller switches together come to one less than it: they could never make up for leaving it out.
verify: cd kit; .venv/Scripts/python -c "print(', '.join(str(w) for w in [128,64,32,16,8,4,2,1] if 104 & w).replace(', 8', ' and 8'))"
```

Why eight, and not seven or ten? That part *was* a choice. Early computers used groups of six, seven, nine and others. Eight is enough for the letters, digits and punctuation of English with room to spare, and after IBM built its widely copied System/360 on it in the 1960s, the rest of the industry settled on it.

## Why the next byte counts 256s {#why-256}

A byte stops at 255. How do you store 256?

You already know the answer from counting on paper. After 9 there is no next digit, so you put the ones back to 0 and write a 1 to the left: 10. That 1 is worth ten because it marks *one full round of the ones place*, and a full round is ten values, 0 to 9.

Do the same with bytes. Press **Add 1** and watch the moment the right-hand byte is full.

```figure
name: swe/PlaceValue
caption: Two bytes side by side. Go past 255, then switch **Each place holds** to a digit and see the same thing happen after 9.
props: {"base": 256, "start": 253}
```

A full round of a byte is 256 values, 0 to 255. So a 1 in the next byte is worth 256, a 2 is worth 512, and so on:

**number = left byte × 256 + right byte**

Nothing about 256 is special to computers here. The left place is always worth *the number of values the right place can hold*: ten for a digit, 256 for a byte. A third byte would count full rounds of the first two together: 256 × 256 = 65,536.

```predict
question: What is the biggest number two bytes can hold?
choice: 510
choice: 65535
choice: 65536
answer: 65535
explain: Both bytes full is 255 × 256 + 255 = 65,535. You can check it another way: two bytes are sixteen switches, so they have 2 to the power 16 = 65,536 patterns, and counting from 0 the last one is 65,535. 510 is 255 + 255, which would make the left byte worth no more than the right one.
verify: cd kit; .venv/Scripts/python -c "print(255 * 256 + 255)"
```

You can go the other way too. To split a number into two bytes, ask how many full 256s it holds (the left byte) and what is left over (the right byte). 1000 holds three, since 3 × 256 = 768, with 232 left: the bytes 3 and 232. The [calculator](#/look-up/calculator) opens on top of this page if you want it.

## Same bytes, different meanings

A file is a sequence of bytes. Nothing else is stored: no letters, no words, no "this is text".

Here are two bytes: `104` and `105`.

A text program shows them as `hi`. Why is 104 an `h`? Only because people agreed on it. In the 1960s an American committee wrote a numbered list of 128 characters called **ASCII**, so that machines from different makers could exchange text. `h` is number 104 on that list, and `i` is 105. Any other numbering would have worked, as long as the writer and the reader used the same one. The whole list is in the [ASCII table](#/look-up/bytes?at=ascii).

A program that expects a two-byte number uses the other rule you know: left byte × 256, plus the right byte.

```predict
question: Read as one two-byte number (first byte × 256, plus the second byte), what number do the bytes 104 and 105 make?
answer: 26729
explain: The left byte says 104 full rounds of 256 have gone by: 104 × 256 = 26624. The right byte adds 105 more: 26729. The bytes didn't change. Only the rule used to read them changed. That rule is a **representation**: an agreement about how numbers stand for something. The same bytes are the text "hi" under one representation and the number 26729 under another.
verify: cd kit; .venv/Scripts/python -c "print(104 * 256 + 105)"
```

The figure below holds those two bytes. Read them as text, then change **Read as** and read them again.

```figure
name: swe/Bytes
caption: The row marked **In the file** never changes. Only the rule for reading it does.
props: {"text": "hi", "written": "utf-8", "read": "utf-8", "readers": ["utf-8", "number"], "editable": false}
```

Keep three layers apart from here on:

- **Information**: what is stored, the bytes themselves.
- **Representation**: the rule that maps them to something, such as text in an encoding or a number in a byte order.
- **Meaning**: what that something is about. `hi` is a greeting. A program never sees this layer; people supply it.

Even "the left byte counts the 256s" is part of the representation. You could agree to put the ones byte first instead, and the same two bytes would be 104 + 105 × 256 = 26984. Most processors do store numbers that way round. Both orders are in use, so a file format has to say which one it means. Lesson 01-03-03 deals with that.

## Room for every character {#room-for-every-character}

ASCII has 128 characters, 0 to 127. That is what seven switches can number, so in an eight-switch byte the biggest switch, worth 128, is always off. Half the patterns, 128 to 255, are free.

English fits in ASCII. French doesn't: there is no é. The obvious fix is to use the free half, and an encoding called **Latin-1** does. It uses the free numbers for more characters, among them é (233), ñ (241) and ü (252). One byte, one character, simple.

But the free half is soon full. Greek, Russian and Arabic each made their own list for the same 128 numbers, so byte 233 was é in one country's files and a different letter in another's. And Chinese has tens of thousands of characters. No list of 256 will ever do.

**Unicode** solved the first half of the problem: one list for everybody, with more than 150,000 characters, each with its own number. It kept the old numbers, so `h` is still 104 and é is still 233.

The other half is how to store those numbers as bytes. They go past a million, which needs three bytes.

```predict
question: The simplest rule would be "three bytes for every character". What goes wrong with it for a plain English file?
choice: The letters would get the wrong numbers
choice: The file becomes three times as big, and older programs that expect ASCII can't read it
choice: Three bytes aren't enough for all of Unicode
answer: The file becomes three times as big, and older programs that expect ASCII can't read it
explain: Each English letter would be stored as two zero bytes and the byte ASCII already used. That triples the size for nothing, and every program and file written for ASCII stops matching. Three bytes are enough: they reach 16,777,215, and Unicode stops at 1,114,111.
```

So the rule has to use one byte for ASCII characters and more only when a character needs it. The next step builds that rule.

## How é becomes two bytes {#how-utf-8-packs}

If characters take different numbers of bytes, a reader faces a new question at every byte: is this a whole character, the start of a longer one, or the middle of one? Nothing in the file says where characters begin. So the bytes themselves have to say it.

**UTF-8** spends the first few switches of each byte on that answer:

| The byte starts with | It means | Switches left for the number |
|---|---|---|
| `0` | A whole character, same as ASCII | 7 |
| `110` | A character of two bytes starts here | 5 |
| `1110` | A character of three bytes starts here | 4 |
| `11110` | A character of four bytes starts here | 3 |
| `10` | This byte continues a character | 6 |

It is less arbitrary than it looks. ASCII bytes always have the biggest switch off, so `0` was already theirs, and every old ASCII file is a UTF-8 file with nothing changed. The other bytes must begin with 1. In a starting byte, the number of 1s before the first 0 is the number of bytes.

Now pack é, number 233. Step through it:

```figure
name: swe/PackUtf8
caption: Orange switches are fixed by UTF-8. Blue ones carry the character's number. Afterwards, try `h`, `€` and an emoji.
props: {"char": "é"}
```

You can do it with ordinary arithmetic too. The second byte has six switches for the number, and six switches count 64 values, 0 to 63. So this is the idea behind the 256s again, with 64 in its place: the first byte counts full 64s.

1. 233 holds three 64s (192), with 41 left over.
2. The first byte is the marker `110`, worth 128 + 64 = 192, plus 3: **195**.
3. The second byte is the marker `10`, worth 128, plus 41: **169**.

```predict
question: ñ is number 241. Which two bytes store it in UTF-8?
choice: 195 and 177
choice: 195 and 241
choice: 192 and 177
choice: 0 and 241
answer: 195 and 177
explain: 241 holds three 64s (192), with 49 left over. The first byte is 192 + 3 = 195 and the second is 128 + 49 = 177. The first byte is the same as for é because both numbers have three full 64s in them. "0 and 241" is the plain two-byte number, which gives the reader no way to know the two belong together.
verify: cd kit; .venv/Scripts/python -c "print(*'\u00f1'.encode('utf-8'), sep=' and ')"
```

The patterns also fix which numbers each kind of byte can be. `10` followed by six switches runs from 128 to 191. A starting byte is 192 or more. An ASCII byte is below 128. The ranges never overlap, so a reader dropped into the middle of a file can always find where the next character starts. The [UTF-8 page](#/look-up/bytes?at=utf-8) has the patterns in one place.

**Want this slower, or in more depth?** The Bits and Bytes lab builds it one need at a time: [what each slot holds](#/lab/bytes-lab?lesson=groups), [why the labels in the table are what they are](#/lab/bytes-lab?lesson=labels), and [how é becomes two bytes](#/lab/bytes-lab?lesson=packing). To ask any single bit what it stands for, [take é apart](#/lab/bytes-lab?inspect=%C3%A9). You don't need any of it to go on here.

## Write two sample files

To study representation you need files whose exact bytes you control. Typing them in an editor won't do: the editor chooses the bytes for you. This script writes them.

`\u00e9` is a way to write the character é in Python by its Unicode number, 233 (hexadecimal `e9`), so the script itself contains no unusual characters. `encode` turns text into bytes using a named encoding. `write_bytes` writes exactly those bytes, with nothing added.

```predict
question: hello.txt will hold "héllo" followed by a newline, encoded as UTF-8. How many bytes will the file contain?
choice: 6
choice: 7
choice: 12
answer: 7
explain: Five letters and a newline are six characters. h, l, l, o and the newline are ASCII, one byte each. é is number 233, too big for the seven switches of a one-byte character, so it takes two: 195 and 169. Six characters, seven bytes. Latin-1 stores é as the single byte 233, so latin1.txt will be six bytes.
verify: cd kit; .venv/Scripts/python -c "print(len(open('samples/hello.txt', 'rb').read()))"
```

```python file=kit/make_samples.py
# Writes the same word to two files, in two different encodings.
from pathlib import Path

word = "h\u00e9llo\n"

Path("samples").mkdir(exist_ok=True)
Path("samples/hello.txt").write_bytes(word.encode("utf-8"))
Path("samples/latin1.txt").write_bytes(word.encode("latin-1"))
```

Save the file, then run it from the terminal, in the `kit` folder: `.venv/bin/python make_samples.py` (or `.venv\Scripts\python make_samples.py` on Windows). It prints nothing; it creates the `samples` folder and both files.

The same word, in two encodings, gives two different files. Neither file says which encoding it uses. A program reading them has to be told, or has to guess.

Try that here before you write the reader. The figure writes `héllo` in one encoding and reads it in another.

```figure
name: swe/Bytes
caption: Set **Written as** to Latin-1 and count the bytes. Then type a word of your own with an accent in it.
props: {"text": "héllo", "written": "utf-8", "read": "utf-8"}
```

```check
run "cd kit; .venv/Scripts/python make_samples.py"
file kit/samples/hello.txt
file kit/samples/latin1.txt
```

## Count bytes and lines

Now the first version of `count`. It reports only what is certainly true about any file: how many bytes it holds, and how many of those bytes are the newline byte (10).

Why is the end of a line a number at all? Because a file holds only bytes, so "start a new line" has to be one too. ASCII kept its first 32 numbers for instructions to a printing machine. Number 10 is **line feed**: move the paper up one line. We still end lines with it.

- `sys.argv` is the list of words typed on the command line. `sys.argv[0]` is the script's own name, so the file to count is `sys.argv[1]`.
- `open(path, "rb")` opens the file for **r**eading in **b**inary mode. Python hands back the bytes exactly as stored. Without the `b`, Python would decode the bytes into text for you, using an encoding you didn't choose, and turn Windows line endings (13 then 10) into a single newline. The counts would describe Python's version of the file, not the file.
- `data` is a `bytes` object: a sequence of numbers from 0 to 255. `len(data)` is how many there are.
- `b"\n"` is a one-byte `bytes` value holding the newline byte. `data.count(b"\n")` counts how many times it occurs.

```python file=kit/count.py
import sys

path = sys.argv[1]
with open(path, "rb") as file:
    data = file.read()

print("bytes:", len(data))
print("lines:", data.count(b"\n"))
```

Run it on both samples:

```
.venv/bin/python count.py samples/hello.txt
.venv/bin/python count.py samples/latin1.txt
```

`hello.txt` reports 7 bytes and `latin1.txt` reports 6. Both report 1 line. Counting lines as newline bytes is a definition, not a fact of nature: a file whose last line has no newline after it reports one line fewer. The Unix `wc -l` tool uses the same definition.

Could a byte 10 be half of some other character, and be counted by mistake? Not in UTF-8. Every byte of a longer character has its biggest switch on, so it is 128 or more. A 10 is always a real newline, which is why this count works without decoding anything.

```check
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="bytes: 7" -- Run make_samples.py first, and check count.py opens the file in "rb" mode.
run "cd kit; .venv/Scripts/python count.py samples/latin1.txt" stdout="bytes: 6"
```

## Your turn: count the characters

`count` says that `hello.txt` holds 7 bytes. Ask a person how long the word in it is, and they'll look at `héllo` and its line end, and say 6. Both are right, and so far the tool can answer only one of the two questions.

Why can't it just count the characters in the file? Because there are none in it. There are bytes, and a rule for reading them. You used that rule by hand when you packed é: 195 and 169 together are one character. Going from bytes back to text is called **decoding**, and Python has it built in. Step through it:

```trace python From bytes to text
data = b"h\xc3\xa9"
text = data.decode("utf-8")
print("bytes", len(data))
print("characters", len(text))
> What does `len` count in the first print, and what in the second?
> Add another `\xc3\xa9` inside the quotes. By how much does each number grow?
```

`data.decode("utf-8")` leaves `data` as it was. It gives back a new value of a different kind: a `str`, Python's type for text. `len` counts whatever its value is made of, so it counts bytes in one and characters in the other.

```predict
question: After your change, how many characters will count report for hello.txt?
answer: 6
explain: Decoding with UTF-8 turns the two bytes 195 and 169 back into the single character é. Seven bytes become six characters. The byte count describes the representation; the character count describes the text it represents.
verify: cd kit; .venv/Scripts/python -c "print(len(open('samples/hello.txt', 'rb').read().decode('utf-8')))"
```

Now change `count.py` yourself. This time the code isn't shown.

- **You have:** `data`, all the bytes of the file.
- **You want:** a third line, `characters: 6`, under the other two.
- **Where:** at the end of the file, after both `print` lines. The next step shows why the order matters.

Save it, then run it in the terminal, still in the `kit` folder (`.venv\Scripts\python` on Windows, as before):

```
.venv/bin/python count.py samples/hello.txt
```

You're done when it prints `bytes: 7`, `lines: 1` and `characters: 6`: one file, two true sizes. If you're stuck, open the hints one at a time. Each one tells you a little more.

```hints
nudge: You can't ask for the number of characters yet, because the program has only bytes. What must exist first?
concept: Two things have to happen, in this order. First turn the bytes into text and give the text a name. Then print how long that text is. The trace above does both, for bytes written into the program. Yours are already in data, read from the file.
shape: One line that makes text from data, with decode. Then one print line built like the "bytes:" line, with a different word in the quotes and a different value inside len.
answer: Two lines at the end:
~~~python
text = data.decode("utf-8")
print("characters:", len(text))
~~~
If you wrote len(data) in the second line, it prints 7: the program counted the bytes again. The name inside len decides which layer you're counting.
```

```check
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="characters: 6" -- Decode data with "utf-8", and print the length of the text.
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="bytes: 7" -- The bytes line should still be there.
```

## When the assumption is wrong

`count` now assumes every file is UTF-8. `latin1.txt` is not.

```predict
question: What will count print for samples/latin1.txt?
choice: bytes: 6, lines: 1, characters: 6
choice: bytes: 6 and lines: 1, then an error
choice: An error before anything is printed
answer: bytes: 6 and lines: 1, then an error
explain: The program runs top to bottom. Reading and counting bytes works for any file, so the first two lines print. The decode line comes next and fails, so Python stops with an error before printing the character count.
```

Run it, `.venv/bin/python count.py samples/latin1.txt`, and read the last line of the error:

```
UnicodeDecodeError: 'utf-8' codec can't decode byte 0xe9 in position 1: invalid continuation byte
```

Here is the same failure, one character at a time. Read until it stops:

```figure
name: swe/Bytes
caption: Latin-1's bytes, read as UTF-8. The `h` is fine. The second byte breaks a rule of UTF-8.
props: {"text": "héllo", "written": "latin-1", "read": "utf-8", "editable": false}
```

Work out the cause from the evidence, not by guessing:

1. **What was observed:** the byte at position 1 (counting from 0) is `0xe9`, which is 233, Latin-1's é.
2. **Why UTF-8 rejects it:** look at the switches. 233 is `11101001`. It starts with `1110`, which promises a character of three bytes, so the next two must start with `10`. The next byte is 108 (`l`), which is `01101100`. It starts with `0`: a whole character of its own. The promise is broken, and that is what "invalid continuation byte" means.
3. **The cause:** the file is fine and the program is fine. The **assumption** connecting them, "this file is UTF-8", is false for this file.

This failure is worth having. Latin-1 gives all 256 numbers a character, so any bytes at all decode without complaint, right or wrong. UTF-8's markers leave most combinations of bytes meaning nothing. So when a file with accents in it does decode as UTF-8, that is good evidence that it *is* UTF-8: another encoding would almost never fit the pattern by luck.

```predict
question: A file holds only plain English, saved as Latin-1. What happens when `count` reads it as UTF-8?
choice: It fails, because the encoding is wrong
choice: It works, and the character count is right
choice: It works, but the character count is too high
answer: It works, and the character count is right
explain: Plain English uses only numbers below 128, and Latin-1 and UTF-8 both store those as ASCII does. The bytes are identical, so there is nothing to tell apart. That is why this bug hides: everything works until the first name with an accent arrives.
verify: cd kit; .venv/Scripts/python -c "print('It works, and the character count is right' if len('plain'.encode('latin-1').decode('utf-8')) == 5 else 'no')"
```

The next step decides what `count` should do when the decode fails.

## Report what you know, and what you don't

A tool has three honest options when a file isn't valid in the encoding it expected:

| Option | What it does | Cost |
|---|---|---|
| Crash (what happens now) | Stops with a traceback | The byte and line counts, which were true, are buried under an error |
| Replace bad bytes (`decode("utf-8", errors="replace")`) | Swaps each invalid byte for a � character and carries on | Reports a character count for text that was never there. A wrong answer that looks right |
| Report the limit | Prints what it knows, and says the bytes aren't UTF-8 text | The user learns something true and can decide what to do |

`count` takes the third. `try` runs the decode; `except UnicodeDecodeError` runs only if that specific error happens; `else` runs only if it didn't. Step through both cases and watch which lines are skipped:

```trace python Which branch runs
for data in [b"h\xc3\xa9", b"h\xe9"]:
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        print("not UTF-8 text")
    else:
        print("characters:", len(text))
> Add `b"hi"` to the list. Which branch will it take?
> Change `"utf-8"` to `"latin-1"`. Does any value still reach `except`?
```

```python file=kit/count.py
import sys

path = sys.argv[1]
with open(path, "rb") as file:
    data = file.read()

print("bytes:", len(data))
print("lines:", data.count(b"\n"))

try:
    text = data.decode("utf-8")
except UnicodeDecodeError:
    print("characters: not UTF-8 text")
else:
    print("characters:", len(text))
```

Save it and run it on both samples again:

```
.venv/bin/python count.py samples/latin1.txt
.venv/bin/python count.py samples/hello.txt
```

`latin1.txt` now prints `bytes: 6`, `lines: 1` and `characters: not UTF-8 text`, with no traceback; `hello.txt` still prints `characters: 6`.

**Break it.** The name after `except` matters. In `count.py`, make two changes: shorten `except UnicodeDecodeError:` to `except:`, and mistype the decode line as `text = dta.decode("utf-8")`.

```predict
question: `hello.txt` is valid UTF-8, and `dta` is a name that doesn't exist. What does `count.py` now print for it?
choice: characters: 6
choice: characters: not UTF-8 text
choice: A traceback ending in NameError
answer: characters: not UTF-8 text
explain: The misspelled name raises NameError. A bare except: catches every error, so that one lands in the branch written for bad encodings, and count blames a file that has nothing wrong with it. The real fault, your typing mistake, is hidden.
```

Run `.venv/bin/python count.py samples/hello.txt` and see it blame the file. Now put `UnicodeDecodeError` back, leave the typing mistake, and run it again: the traceback names the mistake and its line. Then correct `dta` to `data`.

Catch the error you have an answer for, and let the others through.

```check
run "cd kit; .venv/Scripts/python count.py samples/latin1.txt" stdout="characters: not UTF-8 text" -- Catch UnicodeDecodeError around the decode, and print the message in the except branch.
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="characters: 6"
```

## A program is data too

`count.py` is a file of bytes, like the samples. To Python it is a list of instructions. To `count` it is just bytes to count.

```predict
question: Run count on its own source, `count.py`. Will its character count equal its byte count?
choice: Yes
choice: No
answer: Yes
explain: Every character in `count.py` is plain ASCII: letters, digits, punctuation, spaces and newlines. UTF-8 stores each ASCII character as one byte, so the two counts match. Add an é to a comment and they would differ by one.
```

Run `.venv/bin/python count.py count.py`. The same bytes are instructions when Python runs them and data when `count` reads them. Whether bytes are data or instructions depends on which program reads them, not on the bytes. Later in the course that idea explains compilers, which read programs as data and write new programs, and a family of security bugs where data gets run as instructions.

```check
run "cd kit; .venv/Scripts/python count.py count.py" stdout="characters:"
```

## Your turn: choose the encoding

`count` can only report characters for UTF-8. Make the encoding a choice:

- `count.py samples/latin1.txt latin-1` reports `characters: 6`.
- `count.py samples/hello.txt latin-1` reports a character count too. Predict it before you run it.
- `count.py samples/hello.txt`, with no encoding given, still uses UTF-8 and reports `characters: 6`.

```hints
nudge: Where does count already read a word typed on the command line? The encoding is one more word.
concept: `sys.argv` holds every word after `"python"`. With a path and an encoding, `sys.argv` has three items, so the encoding is `sys.argv[2]`. Check `len(sys.argv)` before reading it, or a run without an encoding fails with an `IndexError`.
shape: Choose the encoding near the top: if `len(sys.argv) > 2`, use `sys.argv[2]`; otherwise use `"utf-8"`. Then pass that name to `decode` and to the "not … text" message.
answer: One way to write it:
~~~python
import sys

path = sys.argv[1]
if len(sys.argv) > 2:
    encoding = sys.argv[2]
else:
    encoding = "utf-8"

with open(path, "rb") as file:
    data = file.read()

print("bytes:", len(data))
print("lines:", data.count(b"\n"))

try:
    text = data.decode(encoding)
except UnicodeDecodeError:
    print("characters: not", encoding, "text")
else:
    print("characters:", len(text))
~~~
Decoding hello.txt as Latin-1 reports 7 characters. Latin-1 maps every byte to exactly one character, so it never fails. It reads UTF-8's two bytes for é as two characters: number 195 on its list is Ã and number 169 is ©, so it shows "hÃ©llo". When you meet that kind of text on a web page, you now know what happened. The decode succeeded and the answer is wrong. Never failing is not the same as being right.
```

```check
run "cd kit; .venv/Scripts/python count.py samples/latin1.txt latin-1" stdout="characters: 6" -- Read the encoding from sys.argv[2] when it is given.
run "cd kit; .venv/Scripts/python count.py samples/hello.txt latin-1" stdout="characters: 7"
run "cd kit; .venv/Scripts/python count.py samples/hello.txt" stdout="characters: 6" -- With no encoding given, count should still use UTF-8.
```

**What these checks establish, and what they don't.** They run your tool on three cases and look for one line of output in each. They don't try an encoding name Python doesn't know. Try it yourself: `count.py samples/hello.txt klingon`. Python stops with `LookupError: unknown encoding: klingon`, a different error from the one you caught. Decide whether `count` should report that more helpfully; the curriculum returns to error design in module 1.10.

## What you can do now

Try to explain each of these aloud before you read on. If one won't come, go back to its step.

- A **byte** is eight switches. Each switch doubles the patterns, so there are 256, numbered 0 to 255.
- When a place is full, the next one counts how many times it filled up. So the next byte counts 256s, as the tens digit counts tens, and UTF-8's first byte counts 64s.
- A file holds bytes and nothing else. Text, numbers and programs are **representations**: rules for reading bytes. **Meaning** comes from people, not from the file.
- An **encoding** maps characters to bytes. **Decoding** maps bytes back. UTF-8 marks each byte as a whole character, a start or a continuation, so decoding fails when the marks don't fit together.
- A byte count is always true. A character count is true only under an assumed encoding, so a good tool states its assumption and reports when the assumption fails.
- Whether bytes are **data** or **instructions** depends on which program reads them.

```predict
question: A colleague says a file "is 1,000 characters long". Before you agree, what do you need to know, and why?
explain: Which encoding the file is in. The file holds a number of bytes; the character count depends on how those bytes are decoded. The same bytes can be 1,000 characters in Latin-1 and fewer in UTF-8, or not valid UTF-8 at all. "Long" might also mean bytes, which needs no assumption at all.
```

```predict
question: Somebody shows you the bytes 226, 130, 172 and says they are UTF-8. Without a table, how many characters are they, and how do you know?
choice: One
choice: Two
choice: Three
answer: One
explain: 226 is 128 + 64 + 32 + 2, so its switches start with 1110: a character of three bytes begins here. 130 and 172 are both between 128 and 191, so both start with 10 and continue it. One character in three bytes. To find which, take off the markers: 226 - 224 = 2, 130 - 128 = 2, 172 - 128 = 44, and 2 × 4096 + 2 × 64 + 44 = 8364, the number of the euro sign. (4096 is 64 × 64, the worth of the third place.)
verify: cd kit; .venv/Scripts/python -c "t = bytes([226, 130, 172]).decode('utf-8'); print('One' if len(t) == 1 and ord(t) == 8364 else 'no')"
```

**Practise it:** [Characters as UTF-8 bytes](#/lab/from-codes-up?practice=utf8) in From Codes Up. Every question is new, with a worked answer, and three right in a row without a hint masters a drill. A minute or two on another day is worth more than ten now.

**Next:** lesson 01-01-02 makes `count` read standard input, so it can sit in a pipeline, and separates the counting from the reading and printing.
