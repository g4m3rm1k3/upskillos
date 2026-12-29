---
title: How do you start on a problem that is too big?
makes: A hex dump program, made of four small functions that are each checked alone
minutes: 30
need: Writing a small function with a loop. A byte is a number from 0 to 255, and two hex digits write it.
---

Here is a job. Take any file and show it like this, so that a person can study it:

```text
0000  48 69 20 C3 A9 0A 41 20  Hi ...A 
0008  66 69 6C 65 20 69 73 20  file is 
```

On the left stands the place of the first byte in the line, in the middle the bytes in hex, and on the right the same bytes as characters. It is called a hex dump.

You could stare at it for a while and not know what to type first. That is normal: **nobody can write it in one go**. The way in is to ask a different question. Not "how do I write this?", but **"which smaller things would I need?"**

```figure
name: BreakUp
caption: Click a part of the dump, or a job. Every part can be made by a small function that knows nothing about the others.
```

```ask
id: first-piece
question: Which of these is the best piece to write first?
right: Turn a few bytes into hex digits
wrong: The whole program without the characters on the right => That is still the whole problem, with one part left out. If it goes wrong you have to search everywhere.
wrong: Open the file => You can do without a file for now. A few bytes typed in by hand are easier to check.
hint: What can you write in a few lines and check with an example you can work out by hand?
why: It has a clear input and output, `[72, 105]` gives `48 69`, and it needs nothing else. When it works you never have to think about it again.
```

This is called **decomposition**, breaking up. A good piece has three signs:

- you can say in one sentence **what goes in and what comes out**
- you can check it alone, with a small example
- it doesn't need to know who uses it

## See what repeats

Now look for what is the same in every part. Each line of the dump is made in the same way, from other bytes. So there will be one function for a line, and a loop around it.

Inside the pieces there is a pattern too, one you'll write hundreds of times: **start with something, then go through the items and update it**.

```python
text = ""                          # start
for byte in piece:                 # for each item
    text = text + chr(byte)        # update
```

Start with 0 and add, and you have a sum. Start with 0 and add 1 sometimes, and you have a count. Start with the first item and replace it by a bigger one, and you have the biggest.

```drill
accumulate
```

## Forget how it works

Once `hex_part` works, the rest of the program only needs its name. `line` calls it and doesn't care how it is done. That is called **abstraction**: a name that says *what*, and hides *how*.

It also lets you change your mind. If you find a faster way to write hex digits, you change one function, and nothing else notices.

```ask
id: hide-how
question: You want to show the bytes in small hex letters, "c3" and not "C3". How many functions do you have to change?
answer: 1
hint: Which function decides what a byte looks like in hex?
why: Only `hex_part`. The others use what it gives and never look inside. If the hex digits were made in several places, you'd have to find them all.
```

## Unusual inputs

The last question for every piece: **what is the strangest thing that could be put in?** Nothing at all. One byte. A length that doesn't divide evenly. Such inputs are called **edge cases**, and most mistakes live there.

```ask
id: how-many-lines
question: A file of 20 bytes is shown with 8 bytes in a line. How many lines does the dump have?
answer: 3
hint: Two full lines hold 16.
why: 8, 8 and 4. The last line is shorter, and it still has to be there. A program that only counts full lines, `20 // 8`, loses the last four bytes.
```

## Now in code

```task
dump
```

**What to keep:** break the job into pieces you can describe in a sentence and check alone. Look for what repeats. Give each piece a name and forget its inside. Then try the empty, the smallest and the uneven input.
