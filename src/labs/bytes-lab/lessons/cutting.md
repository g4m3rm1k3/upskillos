---
title: How does a program cut bits apart and join them?
makes: A clock time packed into one number, and taken out again
minutes: 20
need: A number can be split into full groups and what is left over. With six bits on the right, the left part counts groups of 64.
---

A time of day has an hour, 0 to 23, and a minute, 0 to 59. You could store them as two numbers. But look at what they need: the hour fits in 5 bits (32 patterns) and the minute in 6 (64 patterns). That's eleven bits, so both fit in one number with a cut in the middle.

Programs do this all the time, in file formats, network messages and colours, because it saves space. So they need a way to push bits together and pull them apart again. There are four operators for it.

```figure
name: Operators
props: {"hour": 14, "minute": 35}
caption: Step through it. Each row is the same eleven places, so you can see which bits moved and which were kept.
```

What each one is *for*:

| Python | What it does to the row | What you use it for |
|---|---|---|
| `n << 6` | Moves every bit six places left and puts six 0s on the right | Making room for another slot |
| `a \| b` | A place is on if it is on in `a` **or** in `b` | Putting a slot into the empty room |
| `n >> 6` | Moves every bit six places right; the six on the right fall off | Reading the left slot |
| `n & mask` | A place stays on only if it is on in `n` **and** in the mask | Reading the right slot |

A **mask** is a number you choose for its bits: 1 where you want to keep a bit, 0 where you want to clear it. For the right six bits it is `0b111111`, which is 63. Python reads `0b` as "what follows is written in bits".

```ask
id: shift-is-times
question: The hour, 14, is moved six places left. Which number is it now?
answer: 896
hint: One place left makes every bit's worth double. Six places make it double six times.
why: Six doublings are × 64, and 14 × 64 = 896. That is the same rule as before: the left slot counts groups of 64. Moving left multiplies, and moving right divides and throws away what is left over.
```

```ask
id: or-without-room
question: What goes wrong if you write hour | minute without making room first?
right: The hour and the minute land on the same places, and you can't separate them again
wrong: Python gives an error => Both are ordinary numbers, so Python is happy. The answer is simply useless.
wrong: Nothing, the order of the bits doesn't matter => 14 is 001110 and 35 is 100011. Both have the bit worth 2 on, and in the result nobody can tell whose it was.
hint: Write 14 and 35 under each other, both starting at the right.
why: Each place can hold one bit. If two slots share a place, the information about which one turned it on is gone.
```

## The same bits, a different agreement

14:35 packs into 931. Now for a surprise: in the list of characters that computers use, number 931 is **Σ**, the Greek letter sigma. A text program that receives these eleven bits shows Σ. A clock program shows 14:35. Neither is wrong.

```ask
id: e-acute-as-time
question: The character é is number 233, which is 3 × 64 + 41. If a clock program received it, which hour would it show?
answer: 3
hint: The hour is the left slot.
why: It would show 3:41. The slots are the same, 5 bits and 6 bits. Only the agreement about what they stand for is different. You'll use exactly this cut to store é in the lesson on packing characters.
```

```ask
id: spare-minutes
question: Six bits can hold 0 to 63, but a minute only goes to 59. What should a program do with a minute slot that holds 61?
right: Treat the data as damaged or wrong, because no correct program would write it
wrong: Show it as one minute past the next hour => That hides the problem. Whoever wrote 61 made a mistake or meant something else, and the time you show would be invented.
wrong: It can't happen, because a minute never goes past 59 => The bits can hold it, so sooner or later a fault or an attacker will send it.
hint: The spare patterns stand for nothing. What does it tell you if one turns up?
why: Patterns that stand for nothing are useful: they are how a reader notices that something is wrong. UTF-8 has patterns like that too.
```

```drill
operators
```

## Now in code

```task
pack_time
```

**What to keep:** `<<` makes room, `|` fills it, `>>` reads the left slot and `&` with a mask reads the right one. It is groups and leftovers again, done with bits and no division.
