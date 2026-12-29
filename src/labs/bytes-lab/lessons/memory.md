---
title: Where is byte number 5?
makes: A bit that remembers, and numbers kept at addresses
minutes: 35
need: NAND gives 0 only if both inputs are 1. A big number takes several bytes, and you have to agree on their order.
---

Gates have a weakness. Their output is always the answer to **now**. Let go of the switches, and it is forgotten. An adder can't say what it added before.

So how does a machine remember? With a trick that looks forbidden: **you lead the output back to the input**.

```figure
name: Remember
caption: Press Set, let go, and look. Then Reset. Before you press the same one twice, say what will happen.
```

Read it slowly. Say the upper gate gives 1. This 1 goes to the lower gate, which then gives 0. This 0 goes back to the upper gate, and a NAND with a 0 always gives 1. So it stays 1, **because it is 1**. The other state holds itself in the same way.

```ask
id: what-holds
question: Both buttons are let go. What decides whether the loop holds 0 or 1?
right: Which button was pressed last
wrong: Chance => Only right after switching on. After that, the last button counts.
wrong: The inputs, as with every gate => Both inputs are the same in both cases. That is exactly what is new.
hint: What is different between the two cases, if the inputs are the same?
why: For the first time the output depends on the past. That is memory: one bit.
```

A fast memory (the **registers** and the **cache** next to the processor) is made of such loops. The big main memory, **RAM**, is cheaper: each bit is a tiny container that is full or empty of charge. It leaks, so it has to be filled up again many times a second. Both forget everything when the power goes off. A disk or a flash chip keeps its bits, but it's far slower. That's why a program is loaded from the disk into memory, and why you have to save your work.

## Billions of bits. Which one?

Put eight bits side by side, and you have a cell for a byte. Give each cell a number, its **address**. To read, you put the address on a few wires, in bits. Gates see to it that exactly one cell answers.

```figure
name: Cells
caption: Choose cells with the address wires. Write something. What does the byte at address 8 mean, alone, and together with address 9?
```

```ask
id: address-wires
question: A memory has 65,536 cells. How many address wires does it need?
answer: 16
hint: How many bits have 65,536 patterns?
why: 2 multiplied 16 times is 65,536. An address is just a number in bits, so with 32 wires you get to about 4 billion cells. That's why old computers couldn't use more than 4 gigabytes.
```

An address says **where** something is. It says nothing about **what** it is. Whether 66 is a letter, a dot in a picture or a part of a bigger number is decided by the program that reads it.

## Why lists begin at 0

If a list begins at address 1000 and each entry takes 4 bytes, where is entry number `i`?

`address = start + i × size`

You go straight to it, with one multiplication, however long the list is. And the first entry is `start + 0 × size`. So its number is 0: the number says **how many come before it**.

```ask
id: why-fast
question: A list has a million entries. How long does it take to find entry number 900,000?
right: As long as for entry number 3, because the address is worked out and not looked for
wrong: 300,000 times as long => You would need that if you went from entry to entry.
wrong: Half as long as going through the whole list => It doesn't go through the list at all.
hint: What do you have to work out?
why: This is why `list[i]` is so fast. It needs entries of the same size, though. (A Python list has addresses in it, which are all the same size, and they point to things of any size.)
```

```drill
cellmath
```

## Now in code

```task
addresses
```

**What to keep:** two gates that feed each other hold a bit. Memory is many such cells with numbers, the addresses. An address is a number like any other. It can be worked out, stored and sent. What the bytes there mean isn't written in the memory.
