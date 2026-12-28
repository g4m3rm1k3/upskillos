---
title: What does one bit stand for?
makes: A function that says how many bits a job needs
minutes: 15
need: Nothing. Start here if you like.
---

A memory chip is full of tiny places that are each in one of two states: holding a charge, or not. That is all. One place is a **bit**. We write its two states as 0 and 1 because that is short, not because there is a number in there.

So what does a bit that is 1 *stand for*? By itself, nothing. It stands for whatever people agreed it stands for:

| The agreement | 0 | 1 |
|---|---|---|
| Is the door locked? | no | yes |
| Which way is the lift going? | down | up |
| Is this dot of the picture lit? | dark | lit |

The bit is the same in all three. The agreement isn't stored beside it, and nothing in the chip can tell you which one was meant. **Every time you meet a bit in this lab, ask that question: what was agreed that this stands for?**

```ask
id: whole-memory
question: You find a chip with one bit in it, and the bit is 1. What do you know?
right: That it is in one of its two states, and nothing more
wrong: That it holds the number one => One is only our name for that state. With the lift agreement the same state means "up", which isn't a number at all.
wrong: That something is true => Only if somebody agreed that this bit answers a yes-or-no question, and that 1 means yes. The chip doesn't say.
hint: Is the agreement stored anywhere in the bit?
why: The state is all there is. The meaning is in the agreement, and the agreement is somewhere else: in a program, in a document, or in somebody's head.
```

## More bits, more things to choose from

One bit can tell two things apart. To tell more things apart, put bits side by side and agree on a meaning for each **pattern**.

```figure
name: Patterns
caption: Choose what to stand for, then add bits until every item has a pattern of its own.
```

Each bit you add **doubles** the number of patterns. Every old pattern can now have the new bit off, or on, so each old pattern becomes two.

- 1 bit: 2 patterns
- 2 bits: 2 × 2 = 4
- 3 bits: 2 × 2 × 2 = 8

That is where all the odd numbers in computing come from: 32, 64, 128, 256. They are just doublings. Five bits have 32 patterns, six bits have 64, and eight bits, a **byte**, have 256.

```ask
id: seven-days
question: There are 7 days in a week. How many bits do you need to give each day its own pattern?
answer: 3
hint: 2 bits have 4 patterns. Is that enough?
why: Two bits have 4 patterns, too few. Three have 8, which is enough, with one pattern left that stands for nothing. Spare patterns like that are normal, and you will meet them again in text.
```

```ask
id: one-more
question: A program uses 5 bits to say which of 32 players is meant. A 33rd player joins. How many bits are needed now?
answer: 6
hint: 5 bits have 32 patterns, and all of them are taken.
why: One extra player needs one extra bit, and that bit doubles the room to 64 patterns. This is why limits in old games and file formats are numbers like 32, 64 and 255.
```

```drill
howmany
```

## Now in code

```task
bits_needed
```

**What to keep:** a row of bits is a choice from a list. *How many bits* tells you how long the list can be. *What each pattern stands for* is an agreement, and it isn't stored in the bits.
