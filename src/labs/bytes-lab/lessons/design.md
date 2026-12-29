---
title: What do you know about your data?
makes: A compressor for measurements that beats ZIP on them
minutes: 45
need: Guess the next value from the earlier ones, and store only how far off the guess was. The fewer different values there are, the fewer bits they need.
---

ZIP knows nothing about your data. It takes any bytes and looks for repeated pieces. It has to be like that, because it is made for everything.

**You** know what your data is. That's your advantage, and it's the only one there is. So every design begins with a question that has nothing to do with programming: *what is true of this data that isn't true of noise?*

Take a sensor that writes down the temperature every five minutes, in hundredths of a degree:

```text
1996  2003  2010  2022  2028  2036 …
```

What do you know? It changes slowly. The next value is **close to the last one**. It jitters a little, up as often as down. ZIP sees none of that, because hardly any two pieces are equal.

```figure
name: Workbench
caption: Choose the data and a guess. The shorter the bars and the fewer bits a group needs, the better the guess fits. Which guess is best for music? And what happens with noise?
```

## Three steps

**1. Guess.** The same again, or on in a line. What is left are the errors.

**2. Make small numbers of them.** An error of −3 is as likely as +3, but a minus sign has no place in bits. So fold the numbers together: 0, −1, 1, −2, 2, −3 become 0, 1, 2, 3, 4, 5. Small errors stay small numbers, whatever their sign.

```ask
id: fold-minus-five
question: What does the error −5 become when it is folded?
answer: 9
hint: 0, −1, 1, −2, 2, −3, 3, −4, 4, −5. Count from 0. Or: 2 × 5 − 1.
why: 2 × 5 − 1 = 9. The odd numbers belong to the negative errors, the even ones to zero and above.
```

**3. Use only the bits you need.** If all errors are below 32, five bits are enough, and not sixteen. But one big jump would spoil it for all. So take **groups of 16**, and write in front of each group how wide its numbers are. A jump then only costs its own group.

```drill
folded
```

```drill
groupbits
```

```ask
id: group-size
question: Why not make the groups very small, so that a jump spoils even fewer numbers?
right: Each group has five bits in front, and with small groups those add up
wrong: Small groups are slower => A little, but that isn't the reason.
wrong: With small groups the numbers get wider => They'd get narrower. That is the advantage of small ones.
hint: What does every group cost, whatever is in it?
why: With groups of 2 the five bits cost 2.5 bits for each number. With groups of 1,000 one jump makes a thousand numbers wide. Somewhere between lies the best size, and you find it by trying.
```

FLAC, the format for music without loss, is built in just this way: a guess, then the errors, packed in groups.

## The reader comes first

Before you write the packing, decide exactly what the bits will mean. It's the agreement between writer and reader:

| Bits | Meaning |
|---|---|
| 16 | how many values there are |
| 5 | the width of the next 16 numbers |
| width × 16 | those numbers |
| … | the next group, and so on. The last one may be shorter |

```ask
id: why-count
question: Why does the number of values have to be stored? Can't the reader go on until the bits end?
right: The last byte is filled up with zeros, and they'd be read as more values
wrong: It could, but it would be slower => It would be wrong, not slow.
wrong: So that the user can see it => It is there for the reader.
hint: A file has whole bytes. What stands after the last number?
why: Up to seven zero bits are left over. A width of 0 followed by nothing means "16 values that are all exactly as guessed". So the reader would make up values.
```

## Now in code

```task
design
```

**What to keep:** knowing your data beats a method for everything. Guess, fold the errors, and pack each group in as few bits as it needs. Write down what every bit means before you write the code.
