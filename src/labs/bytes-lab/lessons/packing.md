---
title: How does é become two bytes?
makes: Your own UTF-8 encoder
minutes: 25
need: A number can be split into groups of 64 and what is left over. In UTF-8 the front of each byte is a label: 110 starts a character of two bytes, and 10 continues one.
---

In the list of characters, é is number 233. You want to store it in UTF-8. Everything you need comes from two questions.

## 1. How many bytes?

Take the smallest shape with room for the number. The room is the bits the labels leave free:

| Shape | Bits for the number | Holds numbers up to |
|---|---|---|
| `0_______` | 7 | 127 |
| `110_____ 10______` | 5 + 6 = 11 | 2,047 |
| `1110____ 10______ 10______` | 4 + 6 + 6 = 16 | 65,535 |
| `11110___ 10______ 10______ 10______` | 3 + 6 + 6 + 6 = 21 | 2,097,151 |

233 doesn't fit in 7 bits, because they stop at 127. It fits in 11.

## 2. What goes in each slot?

The second byte has six free bits, so it holds what is left over, 0 to 63. The first byte therefore counts groups of 64. That is the same split as hours and minutes:

- 233 is **3** groups of 64, which is 192, with **41** left over.
- First byte: the label 110, then 3 in five bits: `110` `00011`. As a number: 192 + 3 = **195**.
- Second byte: the label 10, then 41 in six bits: `10` `101001`. As a number: 128 + 41 = **169**.

Why "192 + 3"? Because the label also sits on places that have worths. `110` at the front of a byte is on 128 and 64, and together those are 192. It isn't part of é's number. It is simply what the label looks like if you read the whole byte as one number.

Now click any bit below and ask it what it stands for.

```figure
name: TakeApart
props: {"character": "é"}
caption: Try h, Σ, € and 😀 as well. The questions stay the same, and only the number of slots changes.
```

```ask
id: why-three
question: The first byte of é is 11000011. What do its last five bits, 00011, stand for?
right: Three full groups of 64
wrong: The number 3 on the list of characters => Line 3 of the list is a control code. The 3 counts groups, because there is a slot of six bits to its right.
wrong: That the character has three bytes => The number of bytes is in the label, 110: two.
hint: The slot to its right holds 0 to 63.
why: The slot on the right goes round after 64 values, so the slot on the left counts how many times it went round.
```

```ask
id: capacity-two
question: The first slot has 5 bits, so 32 values. The second has 6 bits, so 64 values. What is the biggest number the two can hold?
answer: 2047
hint: 32 × 64 numbers, starting at 0.
why: There are 32 × 64 = 2048 numbers, from 0 to 2047. Number 2048 needs the next shape.
```

## Some patterns are never used

Two bytes *could* hold the number 104, as 1 group of 64 and 40 left over. But `h` already has a one-byte form. If both were allowed, the same word could be stored in several ways, and a search for one would miss the other. So the rule is: **always use the shortest shape that fits.** The two-byte forms of 0 to 127 stand for nothing, and a careful reader refuses them.

```ask
id: never-192
question: A UTF-8 file never contains the byte 192, which is 110 00000. Why not?
right: Its slot says "no groups of 64", so the number is below 64 and should have been one byte
wrong: Because 192 isn't a valid byte => Every number from 0 to 255 is a valid byte. It's UTF-8's rule that leaves this one without a use.
wrong: Because the label 110 isn't allowed => The label is fine: 195 has it too. Look at the slot behind it.
hint: What number could the character have if the left slot is 0?
why: With 0 groups the number is only what's left over, 0 to 63. That fits in one byte, so the two-byte form isn't allowed.
```

```drill
packtwo
```

## Three slots

€ is number 8364, too big for 11 bits, so it takes the three-byte shape. The slots have 4, 6 and 6 bits. The last slot is what's left over. The middle slot counts 64s. And the middle slot also goes round after 64 values, so the first slot counts groups of 64 × 64 = **4096**.

A clock with seconds does the same: seconds, then groups of 60 seconds, then groups of 60 × 60 = 3600 seconds.

8364 = **2** × 4096 + **2** × 64 + **44**

```ask
id: euro-first
question: So the first byte of € is the label 1110 and then 2 in four bits. What number is the whole byte?
answer: 226
hint: 1110 at the front of a byte is on the places 128, 64 and 32.
why: 128 + 64 + 32 = 224, and 224 + 2 = 226. The other two bytes are 128 + 2 = 130 and 128 + 44 = 172.
```

## Now in code

```task
encode
```

**What to keep:** choose the shortest shape with room, fill the slots from the right with groups and leftovers, and put the labels in front. In a byte of UTF-8, every bit is either part of a label or part of a slot. There is nothing else in it.
