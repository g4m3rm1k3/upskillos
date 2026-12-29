---
title: How few bits can it take?
makes: A program that gives the limit for any text
minutes: 35
need: With n bits you can tell 2ⁿ things apart. The rest is explained here, step by step.
---

Compression has a limit, and it can be worked out before you write any compressor. In 1948 Claude Shannon showed how. The idea begins with a feeling you know: **surprise**.

It's July, and somebody tells you "no snow today". That's no news. If they say "snow today", you listen. What you expected anyway tells you little. What was unlikely tells you a lot.

A message needs bits only for the part you **couldn't have known**.

## Counting surprise in bits

I picked one of 8 cards. You ask yes-or-no questions. "Is it in the left half?" After the first question 4 are left, then 2, then 1. Three questions, three bits. So something that is **1 in 8** is worth **3 bits**.

Something that is 1 in 2 takes one question: 1 bit. And something that always happens takes none: 0 bits.

So the bits are **how often you can halve the "one in how many"** until 1 is left. That count is the logarithm, `math.log2` in Python. `math.log2(8)` is 3.

```ask
id: one-in-32
question: Something happens 1 time in 32. How many bits is it worth?
answer: 5
hint: 32 → 16 → 8 → …
why: 32, 16, 8, 4, 2, 1. Five halvings.
```

```drill
surprisebits
```

"One in 3" isn't so even: more than one halving and fewer than two. The logarithm gives 1.58. Half a bit is nothing you can store, but it makes sense as an **average**. A hundred such letters are worth 158 bits together.

## A whole text

Take `AAAABBCD`. A is 4 of 8, one in two, so 1 bit each time. B is one in four: 2 bits. C and D are one in eight: 3 bits each.

Add it up: 4 × 1 + 2 × 2 + 3 + 3 = 14 bits for 8 letters. On average **1.75 bits** for a letter.

That average is called the **entropy** of the text. If every letter gets its own code, chosen from how common it is, no method can do better on average.

```figure
name: Surprise
caption: Rare characters cost more bits each time, but they come seldom. Look at the last column: where do most of the bits go?
```

```ask
id: four-equal
question: A text is made of A, C, G and T, all equally common. What is its entropy, in bits for a letter?
answer: 2
hint: Each one is 1 in 4.
why: 1 in 4 is 2 bits, for all four. Genes are written with these letters, and in fact they pack only a little better than 2 bits a letter.
```

```ask
id: same-letters
question: Which text has the highest entropy for each letter, if all have 12 letters?
right: ABCDEFGHIJKL
wrong: AAAAAAAAAAAB => You nearly always know what comes. That is low.
wrong: ABABABABABAB => Two letters, equally common: 1 bit each.
hint: Where can you guess the least?
why: Twelve different letters, all 1 in 12, are 3.58 bits each. The more evenly spread, the harder to guess, and the more bits.
```

## The limit depends on what you know

`abababab` has two letters, equally common, so 1 bit each. But look at it! After `a` always comes `b`. If you use the letter before, nothing is a surprise any more: 0 bits.

So "the" entropy of a text isn't one number. It belongs to a way of guessing. **A better guess gives a lower limit.** English has about 4.1 bits a letter if you only count letters. If you use the letters before, it falls below 3. People who guess the next letter from the whole sentence get to about 1.

That is where new compression methods come from. Not from cleverer codes, because those are nearly perfect already, but from **better guesses about what comes next**. The programs that write text today are, seen this way, very good guessers.

```ask
id: better-guess
question: Somebody finds a way to pack weather data better than anyone before. What did they most likely find?
right: A better way to guess the next value from the earlier ones
wrong: Codes shorter than the entropy => For a given way of guessing, the entropy is the limit. Nobody gets below it.
wrong: A way that works for all data => Counting files shows that it can't exist.
hint: What can be improved, and what is already at its limit?
why: The temperature an hour ago says a lot about the temperature now. Using that lowers the surprise, and so the bits.
```

## Now in code

```task
entropy
```

**What to keep:** something that happens one time in N is worth log2(N) bits. The average over a text is its entropy, the limit for a given way of guessing. To beat it, guess better.
