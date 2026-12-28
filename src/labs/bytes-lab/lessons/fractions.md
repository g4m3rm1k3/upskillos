---
title: What is worth less than one?
makes: A converter for numbers with a binary point
minutes: 20
need: In a row of bits each place is worth twice the place on its right. The rightmost is worth 1.
---

From right to left the worths double: 1, 2, 4, 8. So from left to right they **halve**: 8, 4, 2, 1. Why stop at 1? Keep halving: a half, a quarter, an eighth.

You need a mark that says where the ones are, or nobody could tell the 1 from the ½. In our ordinary numbers that mark is the decimal point. Here it is the **binary point**:

| Place | 4 | 2 | 1 | . | ½ | ¼ | ⅛ |
|---|---|---|---|---|---|---|---|
| `101.110` | 1 | 0 | 1 | . | 1 | 1 | 0 |

That is 4 + 1 + ½ + ¼ = 5.75. It is nothing new. In 5.75 the 7 counts tenths and the 5 counts hundredths, because in our numbers each place is ten times smaller than the one before it.

```figure
name: Point
props: {"target": 5.75}
caption: Turn on the bits that make the number. Leave 0.8 for last.
```

```ask
id: next-place
question: After ½, ¼ and ⅛, what is the next place worth? Write it as a decimal number.
answer: 0.0625
hint: Half of 0.125.
why: 0.125 ÷ 2 = 0.0625, which is one sixteenth.
```

```drill
readpoint
```

## Finding the bits by doubling

With 5.75 you can try the worths one by one. For a number like 0.1 there is a better way. **Double it, and see whether it reaches 1.**

Why does that give you the first bit? Doubling moves every bit one place to the left. The bit that was worth ½ is now worth 1, so it stands in front of the point, where you can read it. Write it down, take it away, and double again for the next bit.

- 0.75 doubled is 1.5. It reached 1: the first bit is **1**, and 0.5 is left.
- 0.5 doubled is 1.0. It reached 1: the next bit is **1**, and nothing is left.

So 0.75 is `0.11`. Now try the same with 0.1.

```figure
name: Doubling
props: {"start": "0.1"}
caption: Double 0.1 until something you have seen before turns up. Compare it with 0.75 and 0.625.
```

```ask
id: tenth-bits
question: The bits of 0.1 begin with some zeros. How many zeros stand after the point before the first 1?
answer: 3
hint: 0.2, 0.4, 0.8, 1.6. Which is the first to reach 1?
why: 0.2, 0.4 and 0.8 stay below 1, so there are three zeros. Then 1.6 reaches 1. So 0.1 begins 0.0001, which fits: a tenth is less than ⅛ and more than 1/16.
```

## Why a tenth never ends

It isn't a fault of computers. You know the same thing from ordinary numbers: one third is 0.3333… and never ends, though a third is a perfectly good amount.

A number ends when it can be cut into pieces that the places have. The places after a binary point are halves, quarters, eighths: pieces you get by halving. A tenth is a half of a **fifth**, and no amount of halving gives you fifths. Our own tenths come from 10 = 2 × 5, so halves and fifths both end in decimal, and thirds don't.

```ask
id: which-ends
question: Which of these has bits that come to an end?
right: 0.375, which is three eighths
wrong: 0.2, which is one fifth => Halving never gives fifths. Doubled again and again it goes 0.4, 0.8, 0.6, 0.2, and round it goes.
wrong: 0.3, which is three tenths => Tenths need fifths, and halving never gives those.
hint: Which one can be put together from halves, quarters and eighths?
why: 0.375 = ¼ + ⅛, so it is exactly 0.011. The other two go on for ever.
```

A computer can't store something that goes on for ever. It has to stop somewhere, and what it stores is then a little off. What that does to 0.1 + 0.2 is the next lesson.

## Now in code

```task
binary_point
```

**What to keep:** after the point the worths are ½, ¼, ⅛ and so on. Doubling brings the next bit in front of the point. Only amounts made of halves of halves come to an end. A tenth doesn't.
