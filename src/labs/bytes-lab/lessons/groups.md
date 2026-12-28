---
title: What does each slot hold: groups and leftovers
makes: Functions that split a number into two slots and join it again
minutes: 20
need: In a row of bits, the worths from the right are 1, 2, 4, 8, 16, 32, 64 and so on.
---

This lesson is about one idea. It is behind bytes, hexadecimal, colours, addresses and UTF-8, so it's worth taking slowly.

## You already do this with time

A video is 200 minutes long. You'd say it is 3 hours and 20 minutes. You used two slots:

- The first slot, **3**, doesn't count minutes. It counts **how many full groups of 60** there are.
- The second slot, **20**, counts minutes: **what is left over** when the full groups are taken out.

Nothing was lost: 3 × 60 + 20 = 200.

Why did you start a new hour at 60, and not at 50? Because the minutes slot goes from 0 to 59, which is 60 values. When it has been through all of them it starts again at 0, and the first slot goes up by one. **The size of the group is the number of values the second slot can hold.**

```figure
name: Groups
props: {"number": 233, "size": 60}
caption: Change the number and the size of a group. The bar is always the same length. Only the way it is divided changes.
```

```ask
id: groups-of-64
question: Set the figure to 233 in groups of 64. How many full groups are there?
answer: 3
hint: 64, 128, 192, 256. Which is the last one that doesn't pass 233?
why: Three groups make 192. A fourth would need 256.
```

```ask
id: left-over
question: And how much is left over?
answer: 41
hint: 233 − 192.
why: 233 − 192 = 41. So 233 is "3 groups of 64, and 41". The number hasn't changed. It has been written in two slots.
```

## Now with bits

Why groups of 64? Because the second slot will be **six bits**, and six bits have 2 × 2 × 2 × 2 × 2 × 2 = 64 patterns. They count from 0 to 63. After 63 they have been through all their values, so the first slot has to go up by one. Six bits do what the minutes do on a clock, except that they go round after 64 and not after 60.

Here is 233 as a row of eleven bits, with a cut in it. Move the cut.

```figure
name: Cut
props: {"number": 233, "width": 11, "right": 6}
caption: The same eleven bits all the time. The cut only decides which bits you read together.
```

Look at the worths on the left of the cut when six bits are on the right: 64, 128, 256, 512, 1024. **Every one of them is a number of 64s:** 1, 2, 4, 8 and 16 of them. That is why you can read the left part as a small number by itself, 00011 = 3, and know that it is counting 64s. And the right part, 101001 = 41, is worth less than 64, so it is exactly what's left over.

You didn't have to do any division. Cutting the row of bits *is* the division.

```ask
id: what-is-the-three
question: The left slot holds 00011. What does it stand for?
right: Three groups of 64
wrong: The number 3 => Read alone it is 3, but a 3 of what? It is on the left of a six-bit slot, so each one is worth 64. In "3 hours 20" the 3 isn't three minutes either.
wrong: The character's third byte => It isn't a position. It is an amount: how many full groups there are.
hint: What is the 3 in "3 hours 20 minutes"?
why: It is a count of groups. A slot always counts something, and what it counts depends on the slots to its right.
```

```ask
id: capacity
question: The left slot has 5 bits and the right slot has 6. How many different numbers can the two hold together?
answer: 2048
hint: How many values does the left slot have? For each of them, the right slot can be any of its 64.
why: 5 bits have 32 values, and for each of them the right slot has 64: 32 × 64 = 2048. So the numbers go from 0 to 2047. Count it another way: 5 + 6 = 11 bits, and 11 doublings make 2048.
```

```drill
groups
```

```drill
joinslots
```

## Now in code

```task
split
```

**What to keep:** the left slot says *how many full groups*, the right slot says *what is left over*. A group is as big as the number of values the right slot can hold: 60 for minutes, 10 for a digit, 64 for six bits, 256 for a byte.
