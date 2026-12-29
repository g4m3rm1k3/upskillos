---
title: Why can nothing shrink every file?
makes: A program that catches a compressor promising the impossible
minutes: 20
need: One bit has 2 patterns, two bits have 4, and each further bit doubles the number.
---

Every few years somebody sells a program that makes **any** file smaller, losing nothing. If it were true, you could use it on its own result, again and again, until your whole disk fits into one bit.

It can't be done. And you don't need to look at the program to know it. You only have to count.

Take all files of exactly 3 bits. There are 8. A compressor that shortens each of them has to give each one a file with fewer than 3 bits. **How many of those are there?**

```figure
name: MoreLong
caption: On the left all files of that length, on the right all shorter ones. Try to find a length where the shorter ones are enough.
```

With 0 bits there is 1 file, the empty one. With 1 bit there are 2, and with 2 bits 4. Together 1 + 2 + 4 = **7**. Eight files, seven places.

```ask
id: both-the-same
question: What if two files share the same short one?
right: Then nobody can bring them back, because the short file doesn't say which of the two it was
wrong: That is fine, the program remembers which was which => It would have to remember it in the packed file, and that makes the file longer.
wrong: That can't happen if the program is clever enough => It has to happen. Eight things don't fit in seven places.
hint: You get the short file. Which of the two do you give back?
why: Lossless means that every file can be brought back. So no two may become the same.
```

```drill
countfiles
```

## So how can compression work at all?

Because **you don't want to compress all files**. Of all possible files, nearly every one is noise: bytes without any order. Nobody has ever wanted to keep those. Texts, pictures and songs are a tiny part, and they have patterns.

A compressor gives short codes to the files people have, and pays for it with longer codes for the noise. That is a trade, and a very good one.

```ask
id: one-byte-less
question: What share of all files can become at least one byte (8 bits) shorter, with the best compressor there could ever be?
right: Less than 1 in 100
wrong: About half => About half could become one bit shorter. Each bit more halves the number of places again.
wrong: Nearly all, if it is good enough => The number of short files doesn't depend on the program.
hint: How many files are 8 bits shorter, compared with the long ones?
why: Eight bits less means 2⁸ = 256 times fewer patterns. With all the shorter lengths together it is still less than 1 in 128.
```

## How to use it

This way of thinking saves you a lot of time. When you hear of a new method, don't ask "does it make things smaller?" Ask: **which files does it make bigger?** If the answer is "none", something is wrong: it loses data, or it hides some of it elsewhere.

And if you invent one yourself, begin with the question **what do I know about my data** that isn't true of noise.

```ask
id: zip-of-zip
question: You put a ZIP file into another ZIP. What do you expect?
right: It gets a little bigger, because the first one already took out the patterns
wrong: It gets smaller by the same factor again => Then you could go on until nothing is left.
wrong: It stays exactly the same => The second ZIP adds its own header and list, even if it finds nothing.
hint: What does good packing leave behind?
why: The better something is packed, the more it looks like noise. (Only when the data repeats in the extreme, such as a million zeros, does the first result still have a pattern of its own.)
```

## Now in code

You write a test that takes any compressor and finds two files that become the same, if there are two.

```task
nofree
```

**What to keep:** there are fewer short files than long ones. So whoever shortens some files must lengthen others. Compression works because the files we care about aren't just any files.
