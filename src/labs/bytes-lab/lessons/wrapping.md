---
title: What happens when a number is too big for its bits?
makes: A sum that wraps the way a real byte does
minutes: 20
need: Eight bits have the worths 128, 64, 32, 16, 8, 4, 2 and 1, so a byte holds 0 to 255.
---

A car has a mileage counter with six digits. It shows 999999, and the car goes one more mile. What does it show? 000000. Every wheel turned over, and there was no seventh wheel to receive the 1.

A byte does the same after 255. To see exactly how, you need to add two rows of bits.

## Adding in columns

You add 58 and 67 on paper from the right: 8 + 7 is 15, so you write 5 and **carry** a 1 to the next column. You carry because one digit stops at 9.

With bits it is the same, and there is less to know, because one bit stops at 1:

| In the column | Write | Carry |
|---|---|---|
| 0 + 0 = 0 | 0 | 0 |
| 1 + 0 = 1 | 1 | 0 |
| 1 + 1 = 2, which is `10` in bits | 0 | 1 |
| 1 + 1 and a carried 1 = 3, which is `11` | 1 | 1 |

A carried 1 is worth the right amount by itself. Two bits worth 4 make 8, and the next column to the left is the one for 8s.

```figure
name: AddBytes
props: {"a": 200, "b": 100}
caption: Step through the columns from the right. Then try 20 and 30, and 255 and 1.
```

```ask
id: column-of-three
question: In one column both bits are 1, and a 1 was carried in from the right. What do you write, and what do you carry?
right: Write 1 and carry 1
wrong: Write 0 and carry 1 => That is for a 2, `10`. Here there are three 1s.
wrong: Write 3 and carry nothing => A place can hold only 0 or 1.
hint: Three is 11 in bits.
why: Three is one 2 and one 1. The 1 stays in this column. The 2 is a single 1 in the next column, because that column is worth twice as much.
```

## The bit with nowhere to go

200 + 100 is 300. The last column carries a 1, and that 1 is worth 256. A byte has no place for 256, so the 1 is dropped. The eight places that exist are all correct. What's missing is exactly 256:

300 − 256 = **44**

This is called **overflow**, and the number is said to **wrap**. Nothing warns you. The byte now holds a perfectly ordinary 44.

```ask
id: wrap-250
question: A byte holds 250. A program adds 10. What does the byte hold?
answer: 4
hint: 250 + 10 = 260. Which worth has no place in a byte?
why: 260 − 256 = 4. You could also count: five steps reach 255, the sixth goes to 0, and four more reach 4.
```

```drill
wrap
```

```ask
id: notice-wrap
question: You add two bytes and see only the eight bits that were kept. How can you tell that the sum wrapped?
right: The result is smaller than the numbers you added
wrong: The result is bigger than 255 => It can't be. Eight bits never show more than 255, and that is the whole trouble.
wrong: You can't, because the bit is gone => The bit is gone, but it left a trace. Compare 44 with the 200 you started from.
hint: You added 100 to 200, and got 44.
why: You added something below 256 and then lost 256, so altogether you went down. Without a wrap, adding never makes a number smaller. Processors also keep the lost carry for a moment, so that a program can look at it.
```

## More room: two bytes

For bigger numbers, put two bytes side by side. The right byte wraps after 256 values, so the left byte counts how many times it went round. It is groups and leftovers again, like hours and minutes, with groups of 256.

1000 = **3** × 256 + **232**, so the two bytes are 3 and 232.

And the carry finally has somewhere to go: when the right byte wraps, the lost 1 is added to the left byte. That is how a processor adds numbers of any length, one piece at a time.

```ask
id: two-byte-value
question: Two bytes hold 2 and 10, with the one that counts 256s first. What number is that?
answer: 522
hint: 2 groups of 256, and 10 left over.
why: 2 × 256 = 512, and 512 + 10 = 522.
```

Two bytes stop at 65,535, and then they wrap too. Four bytes stop at about 4.29 billion. A counter always has an end, and somebody has to choose how far away it is.

## Now in code

Python's own whole numbers get more room whenever they need it, so `200 + 100` is simply 300. To act like a byte, keep what is left over after groups of 256: `300 % 256` is 44. (`%` gives what is left over, and `//` counts the full groups.)

```task
add_byte
```

**What to keep:** a byte keeps the lower eight bits of a sum and drops the one worth 256. The number that's left is ordinary and wrong, and nobody tells you. Two bytes together count groups of 256 and what is left over.
