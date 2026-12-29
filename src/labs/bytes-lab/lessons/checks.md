---
title: How does a reader notice damage?
makes: A checksum, and the CRC-32 that every PNG and ZIP file uses
minutes: 40
need: % 256 keeps what fits in one byte. XOR (^) gives 1 where two bits are different and 0 where they are the same.
---

The sender works out a small number from the data and sends it along. The reader works it out again from what arrived. **If the two differ, something was damaged.** This number is a **check**.

The simplest one is the sum: add up all the bytes and keep what fits in one byte.

```ask
id: sum-by-hand
question: The bytes are 200, 100 and 20. What is the check, the sum % 256?
answer: 64
hint: Add them, then take away 256.
why: 200 + 100 + 20 = 320, and 320 − 256 = 64.
```

```drill
sumcheck
```

If the two are the same, is the data fine? Try the ways of damaging it.

```figure
name: Checks
caption: The message says how much to pay. Go through all the kinds of damage, and see which check notices.
```

```ask
id: what-sum-misses
question: Why doesn't the sum notice that two bytes changed places?
right: 19 and 91 have the same digits, and adding gives the same in any order
wrong: Because the sum only looks at the first bytes => It adds all of them.
wrong: Because % 256 throws too much away => Even the whole sum would be the same.
hint: What is 1 + 9, and 9 + 1?
why: A sum forgets the order. Two mistakes can also cancel out: one byte up by one, another down by one. For real use it isn't good enough.
```

## A check that remembers the order

We want a rule in which **every bit has an effect on the whole check**, and in which it matters **when** a bit came. The **CRC** (cyclic redundancy check) does it with a small row of bits, the **register**, and two moves that you know, moving and XOR:

1. Mix the next byte into the register with XOR.
2. Eight times: move everything one place to the right. One bit falls out. **If it was a 1, XOR the register with a fixed pattern.**

That's the whole rule. Go through it slowly. The register here has 8 bits.

```figure
name: CrcSteps
caption: Before each step, look at the last bit on the right. It decides whether the pattern is mixed in.
```

Why does this work? A bit that falls out isn't lost. It comes back as the pattern, spread over several places. A few steps later those bits reach the end and spread again. A byte that came early has been spread through many steps, and a late one through few. So the same byte in another place leaves another trace.

```ask
id: crc-order
question: Type AB and go to the end, then BA. Why do the results differ, although the bytes are the same?
right: The first byte goes through 16 moves and the second through 8, so its trace depends on its place
wrong: Because A and B have different numbers => So they have in both cases. Something else must be different.
wrong: It is chance, and they could just as well be the same => For messages as short as these, two different ones never give the same check.
hint: How many moves happen after each byte is mixed in?
why: Moving and mixing go on after a byte has come in. The earlier it came, the more often it was moved and spread.
```

```drill
crcstep
```

The real one, **CRC-32**, does exactly this with a register of 32 bits and the pattern `0xEDB88320`. It begins with all ones instead of zeros (otherwise zeros at the front would leave no trace), and at the end it flips every bit.

## What a check can promise

There are 2³² checks, about 4 billion, and many more files. So two different files with the same CRC exist. If the damage is random, the chance to hit the same one is 1 in 4 billion.

```ask
id: not-against-people
question: Somebody changes a file on purpose. Does the CRC protect you?
right: No. They work out the new CRC and write it next to the changed file
wrong: Yes, any change gives another CRC => It does, and they put that one in as well. The rule is public.
wrong: Yes, if it has 32 bits => More bits help against chance, not against a person.
hint: Who else knows the rule?
why: A CRC is against accidents. Against people you need a check with a secret in it, or a signature, and those come from tested libraries.
```

## Now in code

At the end your result is compared with the one from `zlib`, the library inside ZIP programs and browsers.

```task
checks
```

**What to keep:** a check is a small number worked out from the data twice, before and after. A sum misses changes of order. A CRC spreads every bit through a register, so nearly no accident escapes it. Neither stops a person.
