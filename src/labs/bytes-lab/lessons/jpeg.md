---
title: What does JPEG throw away?
makes: A small JPEG-like compressor with a setting for how much to lose
minutes: 35
need: Eight dots can be written as amounts of eight waves, from slow to fast. In most places the fast ones are small.
---

A phone photo has 12 million dots of three bytes. That is 36 megabytes. The file has 3. Where did the other 33 go? If you compare the dots, nearly every one is a little off. And you've never noticed.

JPEG works like this:

1. **Cut** the picture into blocks of 8 by 8 dots.
2. **Take apart** each block into waves, across and down. 64 dots become 64 amounts, from "the whole block's brightness" to "the finest checks".
3. **Round** the amounts. The slow waves in small steps, the fast ones in big steps.
4. **Pack** what is left, without loss.

Only step 3 loses anything. The other three can be undone exactly.

```figure
name: SmallJpeg
caption: Click blocks in the right picture and look at their 64 numbers. Compare a block of sky with one at the edge of the house. Then throw more away.
```

## Rounding in steps

Say an amount is 47, and the step is 10. Store 47 ÷ 10 = 4.7, rounded: **5**. The reader gets 5 × 10 = **50**. It's off by 3.

With a step of 100 it is 0.47, rounded: **0**. The wave is gone.

```ask
id: step-of-twenty
question: An amount is −33 and the step is 20. Which number does the reader get back?
answer: -40
hint: −33 ÷ 20 = −1.65. Round it, then multiply by 20.
why: −1.65 is nearest to −2, and −2 × 20 = −40.
```

```drill
steps
```

Why bigger steps for the fast waves? Because your eye sees them worse. A soft shadow that is a little too dark catches your eye. That one blade of grass is a little too bright doesn't.

```ask
id: many-zeros
question: What good are all those zeros? Don't they take room too?
right: Long runs of zeros and few different numbers pack very well without loss, in step 4
wrong: A zero takes no bits => It does take bits. But "and now 50 zeros" can be said very briefly.
wrong: They make the picture smoother => That is what you see, but it isn't why they save room.
hint: What do run-length and Huffman coding like?
why: JPEG reads the 64 numbers in a zigzag from slow to fast, so that the zeros stand together at the end. Then it uses run lengths and Huffman codes.
```

## What it leaves behind

- **Blocks.** Each is rounded on its own, so neighbours no longer fit exactly. With strong compression you see the squares.
- **Rings.** An edge needs all the waves. If the fast ones are missing, faint ripples appear beside it. That is why text in a JPEG looks dirty.
- **Again and again.** Each time you open it, change it and save it, the rounding is done once more.

```ask
id: screenshot
question: You take a screenshot of a page with small letters. Which format?
right: PNG. It has sharp edges and large areas of one colour, and nothing is lost
wrong: JPEG, because it is always smaller => For this kind of picture it is often bigger, and it blurs the letters.
wrong: It makes no difference => Look at the rings around small letters in a JPEG.
hint: What does JPEG handle badly?
why: JPEG was made for photos: soft, and full of small changes. PNG was made for drawings, letters and flat colours.
```

## Now in code

```task
jpeg
```

Real JPEG also stores the colour separately from the brightness and with fewer dots, because the eye sees colour less sharply.

**What to keep:** JPEG doesn't throw away dots. It writes the picture as waves, and rounds those most that you see least. All the loss is in the rounding, and the size of the steps is the quality setting.
