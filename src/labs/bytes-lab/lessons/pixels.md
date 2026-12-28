---
title: How is a picture a row of bits?
makes: A small picture stored in eight bytes, and got back
minutes: 20
need: A byte is eight bits, each on or off, with the worths 128, 64, 32, 16, 8, 4, 2 and 1.
---

Look at a screen through a magnifying glass. There are no lines and no letters. There are only small dots in rows, each lit or dark. A dot is called a **pixel**.

If a dot can only be lit or dark, one bit is enough for it. Agree that 1 means lit, and a row of eight dots is one byte.

```figure
name: DotGrid
caption: Click the dots. The bits beside each row are the dots themselves, and the number is only a short way to write them.
```

The number 60 in the first row has nothing to do with sixty of anything. It is what you get when you read `00111100` with the worths. **What each bit stands for is a dot, and its place in the row says which one.**

```ask
id: row-byte
question: A row of eight dots has only its two outermost dots lit. Which number is stored for it?
answer: 129
hint: 10000001. Add the worths of the two that are on.
why: The left dot is worth 128 and the right one 1. 128 + 1 = 129.
```

```ask
id: icon-size
question: An icon is 16 dots wide and 16 high, with one bit for each dot. How many bytes does it take?
answer: 32
hint: How many dots are there? Eight of them fit in a byte.
why: 16 × 16 = 256 dots, and 256 ÷ 8 = 32 bytes. Or: each row takes two bytes, and there are 16 rows.
```

## A picture has no rows

A file is one long line of bytes. Nothing in it says "new row". So the rows are laid one after another, and the reader has to cut the line up again. For that it needs to know one thing: **how many dots are in a row**.

Below, the same 64 dots stand in one line, as they do in a file. Change where the line is cut.

```figure
name: Unroll
props: {"width": 7}
caption: The line at the top never changes. Slide until you can see what the picture is.
```

A picture that comes out slanted, with every row shifted a little, is a picture that is read with the wrong width.

```ask
id: width-missing
question: A file holds 48 bits, one for each dot, and nothing else. How big is the picture?
right: You can't tell. It could be 8 by 6, 6 by 8, 12 by 4 and more
wrong: 48 dots wide and 1 high => That is one possibility. Nothing in the bits says that it is the right one.
wrong: 7 by 7, the nearest to a square => 7 × 7 is 49, and in any case the bits don't say that it is square.
hint: Is the width written down anywhere?
why: The width isn't in the dots, so it has to be stored too. That is one reason why image files begin with a header, which you'll write yourself in the last lesson of this part.
```

## Where is a dot in the line?

Programs count rows and columns from 0. Take the dot in row 2, column 3, with 8 dots in a row. Before it come two **full rows**, which is 16 dots, and then 3 more. So it is at place 2 × 8 + 3 = **19**.

And back: 19 is 2 full groups of 8, with 3 left over. Row 2, column 3. The row is how many groups, and the column is what is left over, just like hours and minutes.

```ask
id: dot-place
question: A picture has 10 dots in a row. Which place in the line has the dot in row 3, column 4?
answer: 34
hint: Three full rows come before it.
why: 3 × 10 + 4 = 34.
```

```drill
dotplace
```

## Now in code

```task
dots
```

**What to keep:** a picture is a grid of dots, stored as one line. With one bit for each dot, a byte holds eight. The dot in row y and column x is at place y × width + x, and the width has to be stored as well.
