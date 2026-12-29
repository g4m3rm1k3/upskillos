---
title: How can common letters get shorter codes?
makes: A Huffman coder that turns a text into packed bytes and back
minutes: 35
need: A letter that is common should cost fewer bits than a rare one. Dictionaries find a value by its name.
---

In a text E comes a hundred times as often as Q, and yet both take 8 bits. It would be better to give E three bits and Q ten.

Samuel Morse had that idea in about 1840: E is a single dot, and Q is dash dash dot dash. But Morse code has a trick that bits don't have: **the short pause between letters**. In a file there are only 0 and 1, without gaps.

```ask
id: no-gaps
question: Say A is `0`, B is `1` and C is `01`. What does `01` mean?
right: You can't tell: it is C, or A and then B
wrong: C, because that is the longer code => Nothing in the bits says which to prefer, and AB would come out as C.
wrong: A and then B => It could be. It could just as well be C.
hint: Read it from the left. After the 0, are you finished?
why: The code for A is the beginning of the code for C. So after a 0 the reader doesn't know whether to stop.
```

The way out: **no code may be the beginning of another**. Take A = `0`, B = `10`, C = `11`. After a 0 you know that it's an A. After a 1 you know that one more follows. No gaps needed.

```ask
id: read-codes
question: With A = `0`, B = `10` and C = `11`, how many letters are in `1001101010`?
answer: 6
hint: Go from the left. A 0 at the start of a letter is A. After a 1, take one more bit.
why: `10 0 11 0 10 10` is B, A, C, A, B, B: six letters. There is only one way to cut it.
```

## Finding the best codes

David Huffman was a student when he found how, in 1951, for a term paper. Begin at the end: **the two rarest letters should have the longest codes**, and they can share all but the last bit. So join them into one group, as if they were one letter. Then do it again.

1. Every letter is a group, with its count.
2. Take the **two groups with the smallest counts**. Put a 0 in front of every code in one, and a 1 in front of every code in the other.
3. Join them, and add their counts.
4. Again, until one group is left.

```figure
name: Joining
caption: Go through it. Letters that are joined early get another bit each time, and the most common one is joined last. At the end you see the text in its codes.
```

It's clear why no code begins another: each join splits its letters by a bit of their own.

```drill
codelength
```

## How good is it?

The limit for this way of guessing is the entropy. Huffman's codes come close, but each code has a whole number of bits. If a letter is worth 1.58 bits, it gets 1 or 2. And a letter that makes up 99 of 100 is worth 0.01 bits, but it still costs a whole one.

Newer methods get around that by coding many letters as one long number (look for "arithmetic coding"). They come as close to the limit as you like.

```ask
id: table-too
question: You pack the word "banana" with Huffman into 9 bits. Is it really that small?
right: No. The reader needs the codes as well, and they take more room than the word
wrong: Yes, 9 bits are enough => Without the table nobody can read them.
wrong: No, because 9 bits can't be stored => They can. The last byte is filled with zeros.
hint: What does a reader have to know besides the bits?
why: For short texts the table eats up the gain. For long ones it hardly counts. Some formats have fixed tables for that reason.
```

## Now in code

A file holds whole bytes. If you have 23 bits, one more is added to make 24, and you have to say that it was added. Otherwise the reader finds a letter that isn't there.

```task
huffman
```

**What to keep:** common gets short, rare gets long, and no code is the beginning of another. Join the two rarest again and again, and you have the best codes with whole bits.
