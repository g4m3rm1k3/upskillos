---
title: Why is a bit on the left worth more?
makes: Your own converter between numbers and bits
minutes: 20
need: A bit is a place that is on or off, and each extra bit doubles the number of patterns.
---

Eight bits have 256 patterns. To use them for the numbers 0 to 255 you could write a list of 256 lines: this pattern is 0, this one is 1, and so on. It would work, and it would be useless. You'd have to look up everything.

There is an agreement that needs no list: **give each bit a worth, and add up the worths of the bits that are on.**

## Which worths?

Try to choose them yourself, from the right.

- The first bit must be worth **1**, or you couldn't make the number 1.
- With that bit you can make 0 and 1. The next number you need is 2, so the next bit is worth **2**.
- With 1 and 2 you can make 0, 1, 2 and 3. The next number you need is 4, so the next bit is worth **4**.
- With 1, 2 and 4 you reach 7. So: **8**.

Each new bit is worth exactly the first number the others can't reach. That is why the worths double, and it has a useful result: every number can be made, and in only one way.

```figure
name: Worths
props: {"target": 104}
caption: Turn bits on until the sum is the number asked for. Start with the biggest worth that fits.
```

So what does the third bit from the left stand for? In this agreement: "is there a 32 in this number?" 1 says yes, 0 says no. Each bit is one yes-or-no answer about one worth.

```ask
id: third-bit
question: In a byte read as a number, the leftmost bit is on and the others are off. What is the number?
answer: 128
hint: From the right the worths are 1, 2, 4, 8, 16, 32, 64…
why: The eighth worth is 128. One bit is on, so the sum has one part.
```

```ask
id: all-on
question: All eight bits are on. What number is that?
answer: 255
hint: The next worth, for a ninth bit, would be 256. It is the first number eight bits can't reach.
why: It is one less than the next worth: 256 − 1 = 255. You could also add all eight. Either way, 256 patterns starting at 0 must end at 255.
```

```ask
id: zeros-in-front
question: You write the number 5 as 00000101. What are the five zeros in front for?
right: They keep the row eight bits wide, and say that there is no 128, 64, 32, 16 or 8 in it
wrong: Nothing; the computer leaves them out => Memory comes in whole bytes. A place that isn't on is off, and it is still there.
wrong: They make the number bigger => Each one says that a worth is not included, so it adds nothing.
hint: What does a 0 say about its worth?
why: There are always eight places, and each has to be in one of its states. Zero is an answer too: "no 128 in here".
```

```drill
readbyte
```

## Now in code

Two pieces of Python in this task may be new:

- `2 ** 7` means seven doublings, starting from 1. That is 128, the worth of the leftmost of eight bits. The right bit has had no doublings, so with eight bits the left one has had 8 − 1 = 7. That is where `width - 1` comes from.
- `worth // 2` divides and keeps only the whole part. The worths halve as you go right, and `//` keeps them whole numbers: `128 // 2` is 64, where `128 / 2` would be 64.0.

```task
to_bits
```

**What to keep:** when bits stand for a number, each bit answers "is this worth in it?" The worths are 1, 2, 4, 8, 16, 32, 64 and 128, because each has to be the first number that the smaller ones can't make.
