---
title: How can a message repair itself?
makes: A code that finds one wrong bit and puts it right
minutes: 35
need: Even numbers are 0, 2, 4, 6. In places worth 4, 2 and 1, any number from 0 to 7 can be made.
---

A check says **that** something is wrong. Then you ask for the data again. But what if you can't ask? A space probe is hours away. A scratched disc has no second copy. A memory chip has to go on working at once.

Then the message must carry enough extra to say **which** bit is wrong. For a bit, that's all you need: if you know which one, the right value is the other one.

## The easy way costs a lot

You could send every bit three times, `1` as `111`. If `101` arrives, two of three say 1.

```ask
id: three-times
question: Four bits of data, each sent three times. How many bits is that?
answer: 12
hint: Four times three.
why: 4 × 3 = 12, so two thirds of everything sent is only for safety. The way below needs 7.
```

## One extra bit for a group

Take some bits and add one more, chosen so that the **number of ones is even**. `1 0 1` has two ones, so add 0. `1 1 1` has three, so add 1. This extra bit is a **parity bit**.

If one bit flips, the number of ones becomes odd, and you notice. You don't know which one it was. For that, use **several groups that overlap**.

Here is the idea of Richard Hamming, from 1950. Number the places from 1 to 7. Each number is a sum of 4, 2 and 1:

| Place | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| is | 1 | 2 | 2 + 1 | 4 | 4 + 1 | 4 + 2 | 4 + 2 + 1 |

**Check 1** looks at every place with a 1 in its sum: 1, 3, 5, 7. **Check 2** looks at those with a 2: 2, 3, 6, 7. **Check 4** at those with a 4: 4, 5, 6, 7.

Now say place 6 flips. 6 is 4 + 2, so check 4 and check 2 fail, and check 1 doesn't. **Add up the checks that fail, and you have the place.**

```figure
name: Repair
caption: Damage one bit after the other, also the check bits. Before you read the last line, add up the failing checks yourself.
```

```ask
id: which-is-wrong
question: Checks 1 and 4 fail, and check 2 is fine. Which place is wrong?
answer: 5
hint: Add the names of the failing checks.
why: 4 + 1 = 5. Place 5 is the only one that checks 1 and 4 look at and check 2 doesn't.
```

```ask
id: only-one-fails
question: Only check 2 fails. What was damaged?
right: The check bit at place 2 itself. The data is fine
wrong: Place 3, since check 2 looks at it => Then check 1 would fail too, because 3 = 2 + 1.
wrong: Nothing, one failure doesn't count => Something changed, or all the checks would be fine.
hint: Which place is seen by check 2 and by no other?
why: Places 1, 2 and 4 are each seen by one check only. That is why the check bits sit exactly there: they are protected as well.
```

```drill
whichplace
```

## Where it ends

```ask
id: two-wrong
question: Two bits are damaged at once, places 1 and 2. What happens?
right: Checks 1 and 2 fail, the reader "repairs" place 3, and now three bits are wrong
wrong: Both are repaired => The sum gives one place. There's no room in it for two.
wrong: It notices that there are two and gives up => Three checks can only say 0 to 7, and all eight are taken: no mistake, or one of seven places.
hint: Which place do the failing checks add up to?
why: 1 + 2 = 3, so it flips a good bit. The code was made for one mistake in seven bits. Memory chips add one more parity bit over everything, and that one tells one mistake from two.
```

Real codes go on from here. The **Reed–Solomon** code on CDs and in QR codes repairs whole bytes, many at once. That's why a QR code can still be read with a logo in the middle.

## Now in code

The last case but one tries all 16 words with every possible single mistake.

```task
hamming
```

**What to keep:** if the checks look at overlapping groups, the pattern of failures points to the place. Knowing the place is enough, because a bit has only one other value. Each code can repair only as much as it was made for.
