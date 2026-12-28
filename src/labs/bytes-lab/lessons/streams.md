---
title: How do you read a file bigger than memory?
makes: A reader that works one piece at a time and never breaks a character
minutes: 25
need: A file is a row of bytes. In UTF-8 a character takes one to four bytes, and its first byte says how many.
---

A film of 40 gigabytes plays on a phone that has 8 gigabytes of memory. It can't be loaded, so it isn't. The phone reads a small piece, shows it, forgets it, and reads the next.

Data that comes a piece at a time, in order, is called a **stream**. A file can be read that way, and what arrives from the internet can't be read in any other.

A stream remembers one thing: **its place**, how far it has been read. Each read goes on from there.

```python
piece = stream.read(1000)      # the next bytes, at most 1000
```

At the end of the data the last piece is shorter. After that you get `b""`, no bytes at all. That is how a program knows it is finished.

```ask
id: last-piece
question: A stream holds 10 bytes, and you read 4 at a time. How long is the last piece that has something in it?
answer: 2
hint: 4, then 4, and then?
why: 4 + 4 + 2 = 10. If your code expects every piece to be full, it breaks on the last one.
```

```drill
pieces
```

## Where the cut falls

You choose how big a piece is. The data doesn't care. A piece may end in the middle of a word, of a number, or of a single letter.

```figure
name: Pieces
caption: é takes two bytes and € takes three. Read them in pieces of 2, decode each piece at once, and see what comes out. Then keep back what isn't complete.
```

```ask
id: half-letter
question: Your program reads a text in pieces of 1,000 bytes and turns each into text at once. In one test in a hundred a strange � appears. Why is it so rare?
right: Only when a cut falls inside a character that takes several bytes
wrong: The disk makes a mistake now and then => The bytes are right. Read all at once, the text is fine.
wrong: The text has a few characters that UTF-8 can't store => UTF-8 can store every character there is.
hint: In most places a cut does no harm. Where does it?
why: Mistakes like this pass every small test, because a short text fits in one piece. So test with pieces of 1, 2 and 3 bytes.
```

The cure is to **keep what isn't complete** and put it in front of the next piece. The same goes for lines, records and everything else that can be cut. The place where the bytes wait is called a **buffer**.

## How much memory does it take?

However long the stream is, the program holds one piece and a few bytes kept back. To count the lines of a file with a billion bytes, a thousand bytes of memory are enough. What you **can't** do that way is to look back, unless you kept what you need.

```ask
id: which-needs-all
question: Which of these can't be done with a single pass and a small, fixed amount of memory?
right: Printing the lines in the opposite order, the last one first
wrong: Finding the biggest number => One number is enough: the biggest so far.
wrong: Counting how often each byte value occurs => That takes 256 counters, however long the file is.
hint: What do you have to remember on the way?
why: The first line to print comes at the very end, and by then you need all the others too. For the other two it is enough to remember a small summary.
```

## Now in code

```task
stream
```

**What to keep:** a stream gives the next bytes and remembers its place. Pieces end anywhere, so keep back what isn't complete. An empty piece means the end.
