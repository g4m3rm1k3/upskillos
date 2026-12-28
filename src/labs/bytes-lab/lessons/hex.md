---
title: Why do people write bytes as E9?
makes: Your own converter to hexadecimal
minutes: 15
need: A byte is eight bits, with the worths 128, 64, 32, 16, 8, 4, 2 and 1.
---

First, what hexadecimal (**hex**) is *for*, because that is easy to miss. **Nothing in a computer is stored in hex.** Memory holds bits. Hex is a way to write bits down for people to read, just as shorthand is a way to write speech.

Why do we need one? Here is one byte, written three ways:

| In bits | In decimal | In hex |
|---|---|---|
| `11101001` | 233 | E9 |

Bits show you everything, but they're long, and a page full of them can't be read. Decimal is short, but it **hides the bits**: look at 233 and try to say whether the bit worth 8 is on. You have to work it out. Hex is short *and* shows the bits, once you know sixteen small patterns.

## Cut the byte in half

Four bits have 16 patterns, 0 to 15. So cut a byte into two halves of four bits. The right half counts what is left over, and the left half counts groups of 16.

Each half needs a single symbol. For 0 to 9 we have the digits. For 10 to 15 we've run out, so people agreed to use letters: A is 10, B is 11, C is 12, D is 13, E is 14 and F is 15.

```figure
name: Hex
props: {"value": 233}
caption: Click the bits. The table is only the sixteen patterns of four bits. Each entry gives the bits, the number they make, and its one-symbol name. The two in use are marked.
```

So when you see a table that says `1110` is E, this is all it says: *the four bits 1110 make 8 + 4 + 2 = 14, and we write 14 with one symbol, E.* You don't have to learn the table. You can work out every row of it from the worths 8, 4, 2 and 1.

```ask
id: why-letters
question: Why can't hex write the left half of this byte as 14?
right: Because one half must be one symbol, or you couldn't tell where a half ends
wrong: Because computers don't know the number 14 => The computer has only the bits. Hex is for people.
wrong: Because 14 is too big for four bits => Four bits go up to 15, so 14 fits.
hint: Read 149 as two halves. Is it 14 and 9, or 1 and 49?
why: 149 could be 14 and 9, or an ordinary number. E9 can be read in only one way: E, then 9.
```

```ask
id: flip-one
question: E9 is 1110 1001. The leftmost bit is switched off. What is the byte's new left digit?
right: 6
wrong: D => D is 13, one less than E. But the bit that went off is worth 8 in its half, not 1.
wrong: E => The left half has changed from 1110 to 0110, so its symbol must change.
hint: 1110 becomes 0110. Add up the worths.
why: 0110 is 4 + 2 = 6, so the byte is now 69. The right half didn't change, so neither did its digit. In decimal the same change is 233 to 105, and you can't see from that which bit moved.
```

## The same four bits can be something else

Here is a trap that catches nearly everybody. The pattern `1110` turns up again in the lesson on UTF-8, at the front of a byte, and there it does **not** mean 14 or E. There it is a label that says "a character of three bytes starts here".

It isn't a contradiction. Four bits on or off don't mean anything until you know the agreement. Whenever you see a table of bit patterns, ask *which question does this table answer?* This one answers: "how do I write these four bits with one symbol?"

```drill
hexbyte
```

## Now in code

```task
to_hex
```

**What to keep:** hex is for people. One hex digit is exactly four bits, so two digits are exactly one byte, and you can go between bits and hex one digit at a time without any other arithmetic. `0x` in front of a number, as in `0xE9`, only says "this is written in hex".
