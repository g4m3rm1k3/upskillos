---
title: How does guessing the next value save bits?
makes: A picture stored as the errors of a guess, and brought back exactly
minutes: 25
need: A picture is a grid of dots, each a number from 0 to 255. What is common should cost few bits.
---

Here are five dots from a photo of the sky:

```text
181  183  182  184  185
```

No runs. No repeated pieces. Five different values, so no value is more common than another. Every method so far finds nothing. And yet you'd say that these dots are nearly the same.

Write down how each one **differs from the one before**:

```text
181  +2  −1  +2  +1
```

Now they're small numbers, and the same ones come again and again. That is something Huffman's codes can use.

The idea behind it is more general. **Guess** the next value from the ones you already have, and store only **how far off** the guess was. The reader makes the same guess, adds the error, and has the exact value. Nothing is lost.

```figure
name: Guess
caption: The errors look like a flat grey, because they are small. Try the guesses and compare the bits a dot needs. Then try "no guess".
```

```ask
id: reader-same-guess
question: Why may you guess only from dots that come earlier?
right: The reader has to make the same guess, and at that moment it has only the earlier ones
wrong: Because later dots are less alike => The dot on the right is just as much alike as the one on the left.
wrong: Because it is faster => It wouldn't be slower. It couldn't be undone.
hint: The reader is in the middle of the picture. What does it know?
why: Writer and reader have to guess in exactly the same way, from the same data. Otherwise the errors are added to the wrong guess.
```

## Below zero, in a byte

The error can be negative. If the guess was 183 and the dot is 182, the error is −1. A byte has no −1, but it goes round: add 256, and −1 is stored as **255**. The reader calculates 183 + 255 = 438, takes away 256, and has 182 again.

So small negative errors are big numbers, 255, 254, 253. That doesn't matter. What matters is that **few different values** are common.

```ask
id: wrap-error
question: The guess is 3 and the dot is 250. What is stored?
answer: 247
hint: 250 − 3.
why: 247, which fits as it is. The other way round, guess 250 and dot 3, the error is −247, stored as 9. Every pair of values works.
```

```drill
fromerror
```

## Where you have it already

- **PNG** puts one byte in front of each row. It says which guess is used for that row: none, left, above, halfway between, or a cleverer one. That was the extra 0 in the PNG file from the part on pictures.
- **FLAC**, for music without loss, guesses the next sample from several before it, as if a line went on. The errors are small when the wave is smooth.
- **Film** guesses each picture from the one before. Mostly little has moved.

```ask
id: noise-guess
question: You use the guess "like the left one" on pure noise. What happens to the bits needed for each dot?
right: They stay at about 8, because the left dot says nothing about the next one
wrong: They get fewer, because errors are always small => Only if neighbours are alike. In noise, 200 may follow 3.
wrong: The noise can't be brought back any more => It can. The method is exact for all data. It just doesn't help here.
hint: Does knowing one dot of noise help you to guess the next?
why: A guess helps only when it is based on something true about the data. This is the place where knowing your data pays.
```

## Now in code

```task
guess
```

**What to keep:** guess from what the reader already has, and store the error. If the guess fits the data, the errors are small and few, and any method afterwards does better.
