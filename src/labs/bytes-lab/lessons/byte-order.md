---
title: Which byte comes first?
makes: Numbers written both ways round, and read back
minutes: 20
need: One byte holds 0 to 255. A bigger number is split into groups of 256 and what is left over.
---

One byte holds a number up to 255. The number 1,000 doesn't fit, so it is split: 3 groups of 256, and 232 left over. Two bytes: 3 and 232.

Now write them into a file. **Which of the two goes first?**

- The **big part first**: `3 232`. It is how we write numbers. In 47, the big part, the 4, comes first.
- The **small part first**: `232 3`.

Both are in use. The first is called **big-endian** and the second **little-endian**, after the end of the number you begin with.

```figure
name: ByteOrder
caption: The writer and the reader each choose an order. Make them disagree, then try the numbers 0, 256 and 16,843,009.
```

```ask
id: disagree
question: A writer stores 5 in two bytes, with the big part first. The reader expects the small part first. Which number does it get?
answer: 1280
hint: The bytes are 0 and 5. The reader thinks the second one counts groups of 256.
why: 0 + 5 × 256 = 1,280. No byte is damaged. Only the agreement is.
```

This is a real source of errors, and it has a face you can learn: **a small number that comes out huge**, or a size of 16,777,216 where you expected 1. Then suspect the order.

## Why would anyone put the small part first?

Think of adding by hand. You start at the right, with the ones, because their carry is needed for the next column. A processor that reads bytes from the front gets the ones first if they stand first. The processors in nearly all PCs and phones store numbers that way.

The people who planned the internet chose the other way, and so big part first is also called **network order**. PNG uses it. WAV and BMP files were made on PCs, and use small part first.

```ask
id: one-byte
question: Does the order matter for a text stored as UTF-8?
right: No. UTF-8 is a row of single bytes, and its rule says which comes first
wrong: Yes, é takes two bytes => It does, but the rule of UTF-8 fixes their order: first the byte that announces two, then the one that continues.
wrong: Yes, on some computers the text comes out backwards => The order only concerns how one number is spread over several bytes.
hint: When does the question "which byte first?" come up?
why: The order is only a question when one number is spread over several bytes and the format leaves it open. And it is always about whole bytes. The bits inside a byte stay as they are.
```

```drill
readorder
```

## Now in code

The part below 256 is what is **left over**: `number % 256`. The rest is `number // 256`, and it may need splitting again.

```task
order
```

You'll often meet Python's own tool for this, `struct`. In `struct.pack(">H", 1000)` the `>` says big part first, `<` would say small part first, and `H` stands for a number in two bytes.

**What to keep:** a number in several bytes has two possible orders. The bytes don't say which was used. The format has to say it.
