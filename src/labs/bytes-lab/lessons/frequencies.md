---
title: How is a row of dots a mix of waves?
makes: A row taken apart into eight waves, and put together again
minutes: 35
need: Multiplying two lists item by item and adding up. Cosine is explained here.
---

A choir sings a chord. What reaches your ear is one wave, a single line going up and down. And yet you hear the separate voices. Your ear takes the wave apart: **how much low, how much middle, how much high**.

You can do the same with a row of dots. Eight dots go in. Out come eight other numbers that say how much slow change there is in them, and how much fast.

## With plain patterns first

Take four dots: `9 7 3 1`. And take four patterns that are as different from each other as can be:

| | Pattern | It stands for |
|---|---|---|
| 0 | `+1 +1 +1 +1` | the average |
| 1 | `+1 +1 −1 −1` | left against right |
| 2 | `+1 −1 −1 +1` | outside against inside |
| 3 | `+1 −1 +1 −1` | every dot against its neighbour |

**How much of a pattern is in the row?** Multiply each dot by the number below it, add up, and divide by 4. For pattern 1: (9 + 7 − 3 − 1) ÷ 4 = 3.

If the row goes up and down *with* the pattern, everything adds up and the number is large. If they have nothing to do with each other, plus and minus cancel, and it is 0.

```ask
id: pattern-zero
question: How much of pattern 0 is in `9 7 3 1`?
answer: 5
hint: All four count with a plus.
why: 20 ÷ 4 = 5, the average of the four dots.
```

The other two are 0 for pattern 2 and 1 for pattern 3. Now go back: 5 of pattern 0, 3 of pattern 1, 0 of pattern 2, 1 of pattern 3. The first dot is 5 + 3 + 0 + 1 = 9. The second is 5 + 3 − 0 − 1 = 7. Everything is there again.

```drill
howmuchwave
```

Four numbers have become four other numbers. Nothing is gained yet. But look: **the big ones stand in front, and the last two are nearly nothing**.

## With smooth waves

Real pictures don't jump, they glide. So instead of +1 and −1 take smooth waves. They come from a point going round a circle: its place from left to right, from 1 to −1 and back, is called the **cosine**, `math.cos` in Python.

Wave 0 doesn't move. Wave 1 makes half a turn over the eight dots, wave 2 a whole one, and wave 7 is the fastest.

```figure
name: Mix
caption: Each box is a wave, and the number is how much of it is in the row. Keep fewer waves, and compare the two rows. Then try the edge.
```

Taking a row apart like this is called the **cosine transform**, or DCT.

```ask
id: soft-slope
question: A soft slope needs only two of the eight waves to look right. Why?
right: It changes slowly, so there is hardly anything of the fast waves in it
wrong: Because it has only two different brightnesses => It has eight. What counts is how quickly they change.
wrong: Because the other waves are too fast to see => You'd see them well. They just aren't in there.
hint: Look at the numbers under waves 2 to 7.
why: Most places in a photo are like that: sky, skin, walls. So for most places a few numbers are enough. An edge is the opposite. It needs all the waves together.
```

```ask
id: flat-row
question: All eight dots are 130. How many of the eight amounts aren't zero?
answer: 1
hint: Does anything change along the row?
why: Only wave 0, the average, with 130. All others go up as much as down, so plus and minus cancel.
```

## Now in code

```task
waves
```

**What to keep:** "how much of this is in there?" is answered by multiplying item by item and adding up. A row of dots can be written as amounts of slow and fast waves, without any loss. In most places of a picture the fast ones are nearly zero.
