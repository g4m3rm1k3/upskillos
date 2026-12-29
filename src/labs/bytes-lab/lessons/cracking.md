---
title: How is a secret message broken?
makes: A program that finds the key by itself and reads the message
minutes: 45
need: The last lesson: hidden = message XOR key, and a short key begins again and again. In Python, data[start::n] takes every n-th byte.
---

You found a hidden text of 702 bytes. You have no key. All you know is that the text is probably English, and that somebody used the scrambler from the last lesson. In this lesson you read it.

**Work only on messages that are yours, or that were made for this.** People who test systems for a living have a written permission first.

## A key of one byte

Then there are only 256 keys. A computer tries all of them in no time. But who looks at 256 results? You need a way for the program to **see** which one is a text.

A text is full of spaces, `e`, `t`, `a`, `o`. So count them. The right key gives many, a wrong one few.

```figure
name: TryKeys
caption: Try a few keys by hand first. Then let the lab try all of them, and compare the counts of the first and the second.
```

```ask
id: why-counting-works
question: XOR changes every letter. Why does counting still find the key?
right: The same letter always becomes the same byte, so what was common stays common
wrong: Because XOR leaves some letters as they are => It changes all of them if the key isn't 0.
wrong: It is luck, and it works only for this note => It works for every text that is long enough.
hint: What does every space in the text become?
why: The names of the bytes have changed, and how often each comes hasn't. The pattern of the language shines through. That is how such messages have been read for a thousand years.
```

```drill
findkey
```

## First find the length of the key

With a key of 5 bytes there are 256⁵ keys, over a million million. You can't try all of them. But you don't have to, if you find out **how long** the key is.

Think of two bytes of the message, 5 places apart. With a key of 5 letters, both were hidden with **the same** key letter. If the two were equal before, they still are. At other distances they were hidden with different letters, and equal ones happen only by chance.

So compare the hidden text with itself, moved along by 1, by 2, by 3, and count the equal bytes.

```figure
name: KeyLength
caption: Type keys of different lengths. The tall bars always give away how long the key is, and you never look at the key itself.
```

```ask
id: read-the-bars
question: In another hidden text the tall bars are at 4, 8, 12 and 16. How long is the key?
answer: 4
hint: What is the smallest distance at which the same key letter comes again?
why: The key begins again every 4 bytes. It does so after 8, 12 and 16 too, so those are tall as well.
```

## Then it is five small puzzles

You know the length is 5. Take the bytes 0, 5, 10, 15 and so on. **All of them were hidden with the first key letter alone.** That's the puzzle with 256 keys, and you've solved it. Then bytes 1, 6, 11 for the second letter, and so on.

```ask
id: tries-in-all
question: How many keys do you try in all for a key of 5 bytes, if you do it this way?
answer: 1280
hint: 256 for each letter of the key.
why: 5 × 256 = 1,280, not 256 × 256 × 256 × 256 × 256. Whenever you can check a part of a key alone, the parts are added and not multiplied. A good method never lets you do that.
```

## What would be safe?

If the key is **as long as the message, really random, and used only once**, nothing repeats, and there's nothing to count. Every text of that length is equally possible. That's called a one-time pad, and it can't be broken at all. But then you have to bring somebody a key as long as everything you'll ever say.

Real methods such as **AES** turn a short key into a stream of bytes that nobody can tell from random ones. The key has at least 128 bits. That's 2¹²⁸ keys, and nobody has found a way to check a part of it alone.

## Now in code

You get a hidden text. Write the program and read it.

```task
cracker
```

**What to keep:** hiding the letters doesn't hide how often they come, or that a key repeats. Counting finds the length of the key and then each letter alone. A safe key is long, random, and leaves no pattern.
