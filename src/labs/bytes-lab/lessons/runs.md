---
title: How do you write AAAA shorter?
makes: A run-length compressor that brings every byte back
minutes: 25
need: Data is a row of bytes, and one byte holds a number from 0 to 255.
---

Read this aloud to somebody: `AAAABBBCCD`. You won't say "A, A, A, A, B, B, B…". You'll say **"four A, three B, two C, one D"**. You have just compressed it.

Making data smaller so that it can be brought back **exactly** is called lossless compression. All of it rests on one thing: the data has a **pattern**, and saying the pattern takes less room than saying the data.

Here the pattern is repetition. A stretch of equal bytes is called a **run**, and each run is written as two bytes: how many, and which.

```figure
name: Runs
caption: Type a text with repeats, then one without. Then look at the two pictures, of the same size.
```

```ask
id: disc-or-board
question: The disc and the chess board have the same number of dots. Why does the disc become smaller, and the board bigger?
right: The disc has long stretches of one colour, and on the board every dot differs from the one before
wrong: The disc has fewer light dots => How many there are of each doesn't matter. What matters is that equal ones stand side by side.
wrong: The board has more detail for the eye => The board is very regular. You can describe it in one sentence. But it isn't the kind of pattern that this method looks for.
hint: How long is a run on the board?
why: A method sees only the pattern it was made for. The board has a perfect pattern, and run-length coding is blind to it. The methods later in this part see it.
```

## When it gets bigger

`ABCD` becomes `1 A 1 B 1 C 1 D`: twice as long. That isn't a mistake in the method. It has a price for each run, and where there are no runs you pay without getting anything.

A program can protect itself. It tries, and if the result is bigger it keeps the original. One byte in front says which of the two follows.

```ask
id: worst-case
question: With that one byte in front, how many bytes does the worst file of 1,000 bytes become?
answer: 1001
hint: If packing doesn't help, the original is stored, with the mark in front.
why: 1,000 + 1. So it can still get bigger, but only by a byte. Nearly every real format does this. It can't be avoided altogether, as the next lesson shows.
```

```drill
runsize
```

## Where is it used?

Fax machines send a page like this, because a page is mostly white. Simple drawings and icons pack well too. Photos don't: two dots side by side are almost never exactly equal.

```ask
id: long-run
question: The count is stored in one byte. A page begins with 1,000 white dots. How many runs does that take?
answer: 4
hint: One run can count to 255 at most.
why: 255 + 255 + 255 = 765, and 235 are left for the fourth run. A program that forgets this limit stores 1000 as 232, and the page comes out wrong.
```

## Now in code

The best test for any compressor is the round trip: pack it, unpack it, and compare. **It has to be the same for every input**, also for the strange ones.

```task
runs
```

**What to keep:** compressing means finding a pattern and writing the pattern down. Each method knows one kind, and makes data without that pattern a little bigger.
