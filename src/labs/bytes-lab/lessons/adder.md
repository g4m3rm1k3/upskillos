---
title: How do switches add?
makes: An adder for whole bytes made of gates, which can also subtract
minutes: 40
need: XOR is 1 if two bits are different, and AND is 1 if both are 1. A byte wraps round after 255.
---

You learned at school to add in columns: 7 + 5 is 12, write 2, carry 1. With bits it's the same, only easier, because a column has only 0 and 1.

| a | b | a + b | carry | sum |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 | 1 |
| 1 | 0 | 1 | 0 | 1 |
| 1 | 1 | 2 | 1 | 0 |

Look at the last two columns alone. You know both tables.

```ask
id: which-gates
question: Which gates give the carry and the sum?
right: The carry is AND, and the sum is XOR
wrong: The carry is OR, and the sum is AND => Compare row 0 1: OR would give a carry there.
wrong: Both are XOR => For 1 and 1 the carry is 1, and XOR gives 0.
hint: The carry is 1 only in the last row. The sum is 1 where the two are different.
why: So **two gates can add two bits**. Nobody told them what a number is. The tables are the same, and that's enough.
```

These two gates together are called a **half adder**. Half, because one thing is missing: from the second column on, a carry comes in from the right. So a column adds **three** bits. It uses two half adders, one after the other.

```figure
name: OneColumn
caption: Switch through all eight settings. Can both ANDs be 1 at the same time? Try to make it happen.
```

```ask
id: one-one-one
question: In a column, a, b and the carry in are all 1. Which sum bit does it write?
answer: 1
hint: 1 + 1 + 1 is 3. How is 3 written in bits?
why: 3 is `11`, so the sum is 1 and the carry is 1. More than 3 can't happen, and that's why one carry bit is always enough.
```

## Eight of them in a row

```figure
name: ByteAdder
caption: Read the columns from the right. Each carry out is the carry in of the column to its left. Then try 255 + 1.
```

200 + 100 shows 44. You know this from the lesson on wrapping. Now you can see **why**: there's no ninth column. The last carry comes out on the left, and nobody takes it.

```drill
gateadd
```

## The same gates subtract

Do we need a second machine for minus? No. In the lesson on negative numbers you found the rule: **flip every bit and add 1**, and you have the negative number. The flipping is done by eight gates. And the "add 1"? The first column has a carry in that nobody uses. Put a 1 there.

```ask
id: why-flip-works
question: Why does adding the flipped b, plus 1, take b away?
right: b and its flipped bits together are 255. With 1 more that is 256, and 256 is lost in a byte. So the flipped b plus 1 acts as −b
wrong: Because flipping turns plus into minus => The adder adds as always. It is the number that is different.
wrong: It only works for small numbers => It works for every pair of bytes, always % 256.
hint: What is b plus the flipped b?
why: a + (255 − b) + 1 = a − b + 256, and the 256 falls out on the left. One machine, two jobs. This is the reason why computers write negative numbers in this way.
```

## Now in code

```task
gateadder
```

**What to keep:** the tables of XOR and AND are the same as those of sum and carry. A column needs two half adders and an OR, and eight columns add a byte. With b flipped and a 1 as the first carry, the same gates subtract.
