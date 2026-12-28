---
title: Why is 0.1 + 0.2 not 0.3?
makes: A program that takes a decimal number apart, and sums that are exact
minutes: 30
need: After a binary point the places are worth ½, ¼, ⅛ and so on. The bits of 0.1 go on for ever.
---

Ask Python for `0.1 + 0.2` and it says `0.30000000000000004`. JavaScript says the same, and so do most other languages. To see why, you need to know what is stored.

## The need: very big and very small

A program may need the width of an atom and the distance to a star. If you fix the point in one place, you waste bits on one of them and run out for the other. So let the point move, and **store how far it moved**. That is where the name **floating point** comes from.

You may know this from big decimal numbers: 45,000 is written 4.5 × 10⁴. The 4 says how many places the point was moved. With bits it goes like this:

- 6.5 is `110.1`
- Move the point left until a single 1 stands before it: `1.101`. That took **2** places.
- Every place is a doubling, so 6.5 is `1.101` × 2 × 2.

```drill
movepoint
```

(The number of places is the number of doublings that fit. In the first lesson that count was called the logarithm.)

## Three slots

A decimal number takes 64 bits, cut into three slots. Each answers one question:

| Slot | Bits | The question |
|---|---|---|
| Sign | 1 | Is it below zero? |
| Exponent | 11 | How many places was the point moved? |
| Fraction | 52 | Which bits come after the point? |

Two things look strange until you ask what they are for.

**The 1 before the point isn't stored.** After the point has been moved there is always a 1 in front of it, so storing it would tell the reader nothing. Leaving it out makes room for one more bit of the number.

**The number of places is stored with 1023 added.** For a small number like 0.1 the point moves the *other* way, so the count is negative. Adding 1023 keeps the slot from needing a minus sign, and it means that a bigger number always has a bigger pattern in this slot. The reader takes 1023 away again.

```figure
name: FloatSlots
props: {"value": "6.5"}
caption: Look at 6.5 first and find its 101. Then look at 0.1, and read the last line carefully.
```

```ask
id: forty
question: 40 is 101000 in bits. How many places does the point move?
answer: 5
hint: From the right end, until only the first 1 is in front of it.
why: 101000 becomes 1.01000, and that is five places. The slot stores 5 + 1023 = 1028.
```

```ask
id: hidden-one
question: Why is the 1 before the point left out?
right: It is always 1, so storing it would tell the reader nothing
wrong: There is no room for it => They chose the sizes of the slots. They could have made room, but it would have been wasted.
wrong: It is stored in the exponent => The exponent only holds how far the point moved.
hint: Could anything else stand there, once the point has been moved?
why: A bit that can only have one value carries no information. Leaving out what the reader already knows is the main idea of compression, and you'll meet it again there.
```

## Now the sum

The bits of 0.1 never end, and the slot has 52 places. So the number is cut and rounded there. What is stored isn't 0.1. It is the nearest number that fits, a tiny bit more than 0.1. Choose 0.1 in the figure and read the last line.

- 0.1 is stored a little **too big**.
- 0.2 is stored a little **too big**.
- Their sum doesn't fit exactly either, so it is rounded once more, **up**.
- 0.3 by itself is stored a little **too small**.

So the sum and 0.3 end up on two different numbers, right beside each other: there is nothing between them that could be stored. Compare them in the figure. Only the end of the last slot is different.

```ask
id: exact-sum
question: What does Python say to 0.5 + 0.25 == 0.75?
right: True, because all three can be stored exactly
wrong: False, because decimal numbers are never exact => Many are. These three are made of a half and a quarter.
wrong: False, because the sum is rounded => Rounding only does something when the bits don't fit. These need two places out of 52.
hint: Write the three numbers in bits: 0.1, 0.01 and 0.11.
why: Decimal numbers in a computer aren't fuzzy. Each one is one exact number. The trouble only starts when the number you want isn't one of those.
```

Why does Python print 0.1, then, if that isn't what is stored? It prints the shortest decimal that leads back to the same 64 bits. For the sum, 0.3 leads to its neighbour, so it needs more digits: 0.30000000000000004.

## What to do about it

- **Measurements and calculations:** don't ask whether two results are equal. Ask whether they are *close*. Python has `math.isclose(a, b)`.
- **Money:** count whole cents. Whole numbers are stored exactly. 10 + 20 is 30, always.

```ask
id: loop-until
question: A program starts x at 0 and adds 0.1 while x != 1. What happens?
right: It never stops, because x passes 1 without being exactly 1
wrong: It stops after ten steps => After ten steps x is 0.9999999999999999. That is not equal to 1.
wrong: Python reports an error => Nothing here is an error to Python. It does what you asked.
hint: Ten small mistakes have been added up by then.
why: Use a whole number to count the steps, and calculate x from it. Or write while x < 1, and know that you may get one step more than you expected.
```

## Now in code

First take a number apart. `bits[1:12]` is the piece of a text from place 1 up to, but not including, place 12, counting from 0.

```task
float_parts
```

```task
cents
```

**What to keep:** a decimal number is stored as a sign, a count of places, and 52 bits after the point. Each pattern is one exact number, and what you type is moved to the nearest one. So compare with a small margin, and count money in cents.
