---
title: Where does one character end and the next begin?
makes: A function that counts the characters in a row of bytes
minutes: 25
need: Text is stored as numbers from a list of characters. One byte holds a number from 0 to 255.
---

One byte per character works for English. But the list that computers use today, **Unicode**, has more than 150,000 characters: é is 233, Σ is 931, € is 8364 and 😀 is 128,512. One byte stops at 255.

So a character will sometimes need several bytes. That sounds simple, and it creates a problem that explains everything strange about **UTF-8**, the rule nearly every text file and web page uses.

## The problem

Suppose you use one byte for small numbers and two for bigger ones. A program opens the file and finds:

`195  169  33`

Is that three small characters? Or one big one and then a small one? Or a small one and then a big one? You can't tell, and neither can the program. **Bytes have no gaps between them.** A file has no commas.

```ask
id: why-not-a-gap
question: Why not put a special byte between the characters, like a comma?
right: It would add a byte for every character, and that byte's pattern might also turn up inside a character
wrong: There is no byte left to use for it => In a list of 256 patterns you could set one aside. The trouble is what it costs, and what happens when the same pattern appears as data.
wrong: It would work, and it is what UTF-8 does => UTF-8 has no separators. The next section shows what it does instead.
hint: How big would a plain English file become?
why: An English file would double in size. And part of a big number might be the same pattern as the comma, so you would need yet another rule for that.
```

## Let each byte say what it is

The way out is to spend a few bits at the front of every byte on a **label**. The label isn't part of the character's number. It is a note to the reader. Build the labels yourself, one need at a time.

**Need 1: old files must still work.** Old ASCII characters use only 0 to 127, so their leftmost bit is always 0. Keep that: a byte that starts with `0` is a whole character.

**Need 2: a reader must recognise the later bytes** of a long character, so that it never mistakes one for a start. They must begin with 1, because 0 is taken. Give them `10`.

**Need 3: the first byte of a long character must say how many bytes there are.** It can't begin with 0 or 10, so it begins with `11`. Now count: as many 1s as there are bytes, and then a 0 to show where the counting stops.

- `110` two 1s, so two bytes
- `1110` three 1s, so three bytes
- `11110` four 1s, so four bytes

That's the whole table, and there is nothing in it to learn by heart:

| The byte starts with | The question it answers: "what is this byte?" | Bits left for the number |
|---|---|---|
| `0` | A whole character | 7 |
| `10` | The next part of a character that began earlier | 6 |
| `110` | The first of two bytes | 5 |
| `1110` | The first of three bytes | 4 |
| `11110` | The first of four bytes | 3 |

The last column is only what remains of eight bits when the label has taken its share: 8 − 3 = 5, 8 − 4 = 4, and so on. That is where the "5 bits" and "6 bits" in explanations of UTF-8 come from.

```figure
name: Stream
props: {"text": "né 5€!"}
caption: Bytes as a program receives them, with no gaps. Click one to read its label. Then press the button to drop in at a random place.
```

```ask
id: three-ones
question: A byte starts with 1110. What does the 1110 stand for here?
right: A note that says a character of three bytes begins here
wrong: The number 14, or E in hex => In a hex table, yes. Here it answers a different question: what is this byte? The same four bits, but another agreement.
wrong: Part of the character's number => The label is taken off before the number is worked out. It adds nothing to it.
hint: Count the 1s before the first 0.
why: Three 1s, three bytes. The 0 after them ends the count, and the four bits that follow are the first part of the number.
```

```ask
id: number-of-chars
question: How many characters are in the bytes 11000011, 10101001, 00100001?
answer: 2
hint: Count only the bytes where a character starts.
why: 110 starts a character of two bytes, 10 continues it, and 0 is a whole character. That's 2. These are the bytes 195, 169 and 33 from the start of the lesson: é and an exclamation mark.
```

```drill
whatbyte
```

## Labels as numbers

A program doesn't have to look at single bits. Bytes that start with `10` are exactly the numbers from `10000000` to `10111111`, which is 128 to 191. Every label is a range like that, and the ranges don't overlap.

```ask
id: range
question: What is the smallest number whose byte starts with 110?
answer: 192
hint: Write 110 and fill the rest with zeros: 11000000.
why: 128 + 64 = 192. So the bytes that begin a character of two are 192 to 223, right after the continuing bytes, 128 to 191.
```

## Now in code

```task
count_characters
```

**What to keep:** bytes come without gaps, so UTF-8 uses the front of each byte for a label. The number of 1s before the first 0 says how many bytes the character has. `10` means "I am a later part". Everything after the label belongs to the character's number.
