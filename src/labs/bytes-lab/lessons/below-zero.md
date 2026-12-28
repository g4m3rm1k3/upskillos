---
title: How can bits stand for −5?
makes: A converter for bytes that can be negative
minutes: 25
need: A byte holds 0 to 255. When a sum passes 255, the bit worth 256 is lost, so 255 + 1 gives 0.
---

A bit is on or off. There is no third state for a minus sign. So people had to agree on patterns that stand for negative numbers. Any agreement is allowed. Let's see why nearly every computer ended up with the same one.

## The first idea, and its trouble

Use the left bit as a minus sign: off for plus, on for minus. Then 5 is `00000101` and −5 is `10000101`. That's easy to read. Now add them. A processor adds in columns and knows nothing about signs:

```text
  00000101     5
+ 10000101    −5
  10001010
```

The answer should be 0. By our own rule this pattern is a minus and then 10: **−10**. The adding is broken, and every processor would need a second machine for negative numbers. There is another fault too: `00000000` and `10000000` would both mean zero.

## Start from what you need

What do you want from −5? That it gives **0 when you add 5**. So don't choose a pattern. *Look for* one: which byte, added to 5, gives 0?

```ask
id: undo-five
question: Which byte from 0 to 255 gives 0 when you add 5 to it, in a byte?
answer: 251
hint: The sum has to wrap to 0, so it has to be exactly 256.
why: 251 + 5 = 256, and the bit worth 256 is lost. What's left is 0. So in a byte, adding 251 does the same as taking 5 away.
```

There it is. The ordinary adding, with its lost carry, already treats 251 as −5. All that's left is to agree to *read* it that way:

```figure
name: AddBytes
props: {"a": 5, "b": 251, "signed": true}
caption: Step through 5 and −5, and watch the last carry fall off. Then try −5 and −3, or 100 and −30.
```

In the same way −1 is 255, −2 is 254, and so on. To store a negative number, add 256 to it.

```drill
signedwrite
```

## What the left bit stands for

Half of the patterns are used for negative numbers, 128 to 255, and half for 0 to 127. Look at the bits: 128 to 255 are exactly the bytes whose **left bit is on**.

As an ordinary number, that bit was worth 128. Now every byte that has it is read as 256 less. So the bit itself is worth 128 − 256 = **−128**. The other seven keep their worths.

```figure
name: SignedByte
props: {"value": 251}
caption: The left bit is worth −128 and the rest are as before. Take 1 away until you pass 0, and watch all the bits change at once.
```

So you can read −5 straight from its bits: `11111011` is −128 + 64 + 32 + 16 + 8 + 2 + 1 = −5. This agreement is called **two's complement**.

```ask
id: all-ones
question: In this agreement, what number is 11111111?
answer: -1
hint: The seven bits on the right are worth 127 together.
why: −128 + 127 = −1. And it fits: add 1, and every column carries until the byte is 0.
```

```drill
signedread
```

```ask
id: lopsided
question: The biggest number is 127, but the smallest is −128. Why aren't there equally many on both sides?
right: Zero uses one of the patterns whose left bit is off
wrong: One pattern is wasted => All 256 patterns are used, each exactly once.
wrong: Zero is stored twice => That was the first idea's fault. Here only 00000000 is zero.
hint: Count the patterns with the left bit off: 128 of them. Which numbers do they stand for?
why: There are 128 patterns on each side. The side with the left bit off holds 0 to 127, and zero is one of its 128.
```

## Is it −56 or 200?

The byte `11001000` is 200 in one agreement and −56 in the other. The byte doesn't say which. The program that reads it has to know. In descriptions of file formats you'll see the words **unsigned** (0 to 255) and **signed** (−128 to 127).

```ask
id: wrong-reading
question: A thermometer sends −3 as one byte. A program shows 253 degrees. What went wrong?
right: The byte is fine, but the program read it as unsigned
wrong: The byte was damaged on the way => 253 is exactly the byte that stands for −3: 256 − 3.
wrong: The number was too small for a byte => A signed byte goes down to −128.
hint: Which byte stands for −3?
why: The bits arrived correctly. The program used the wrong agreement, just like text that is read by the wrong rule.
```

## A shortcut: flip and add 1

To get from any number to its opposite, turn over every bit and then add 1. Here is why it works. A byte and its flipped copy never have a 1 in the same place, and together they fill every place: `11111111`, which is 255. One more makes 256, which wraps to 0. So "flipped, plus 1" is exactly what brings the number to 0.

```ask
id: flip-five
question: 5 is 00000101. Turn over every bit. What number is the byte now, read as unsigned?
answer: 250
hint: The byte and its flipped copy add up to 255.
why: 255 − 5 = 250. Add 1 and you have 251, which stands for −5.
```

## Now in code

```task
signed_byte
```

**What to keep:** −5 is the pattern that gives 0 when 5 is added and the byte wraps. That makes the left bit worth −128, and the same adding works for every number. Whether a byte is signed isn't stored in it.
