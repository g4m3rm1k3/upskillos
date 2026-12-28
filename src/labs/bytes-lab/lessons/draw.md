---
title: How does a rule draw a picture?
makes: A gradient, a chess board and a disc, made by calculation
minutes: 25
need: A grey picture is a grid of numbers from 0 for black to 255 for white. Rows and columns are counted from 0.
---

You don't have to put every dot in its place by hand. A program can **work out** each dot from where it is. It goes to every dot in turn and asks one question: *I am in column x and row y. How bright am I?*

```figure
name: Rule
props: {"rule": "left to right"}
caption: Choose a rule, then click a dot or type its place. The sum beside the picture decides that dot, and nothing else does.
```

Each picture there is one line of arithmetic, asked 441 times. The rest of a drawing program is always the same: two loops, one inside the other.

```python
picture = []
for y in range(height):        # one row after another
    row = []
    for x in range(width):     # every dot in this row
        row.append(...)        # how bright is the dot at x, y?
    picture.append(row)
```

The inner loop finishes a whole row before `y` goes up by one. So the rows come out complete, from top to bottom, and each row is a list inside the big list. That's why you find a dot with `picture[y][x]`: first the row, then the place in it.

```ask
id: row-first
question: What does picture[2][5] give you?
right: The dot in row 2, column 5
wrong: The dot in column 2, row 5 => It would be natural to write x first, as in maths. But the big list holds rows, so the first number has to choose a row.
wrong: Dots 2 to 5 => That is a piece of a list, written with a colon: [2:5].
hint: picture[2] by itself is one item of the big list. What are its items?
why: picture[2] is a whole row, and [5] then takes place 5 in it. Mixing the two up turns the picture on its side, and it's a mistake that everybody makes.
```

## From black to white

The left column should be 0 and the right column 255, with even steps between. If the picture is 21 dots wide, the columns are 0 to 20. The last one is 20, and not 21, so column x is `x` twentieths of the way:

brightness = x × 255 // 20, or in general `x * 255 // (width - 1)`

`//` divides and drops what is left over, because a byte holds whole numbers.

```ask
id: middle-column
question: A gradient is 11 dots wide. How bright is column 4?
answer: 102
hint: The columns go from 0 to 10, so column 4 is 4 tenths of the way.
why: 4 × 255 // 10 = 1020 // 10 = 102.
```

## Stripes and squares

`x // 4` is the number of the stripe: columns 0 to 3 are in stripe 0, columns 4 to 7 in stripe 1. Even stripes are black and odd ones white. `% 2` gives what is left over after dividing by 2, which is 0 for even and 1 for odd.

For a chess board, number the blocks both across and down, and add the two numbers. One step across changes the sum by one, and so does one step down. So neighbours always have different colours.

```ask
id: block-colour
question: On a chess board with blocks of 8 dots, what is (20 // 8 + 9 // 8) % 2?
answer: 1
hint: 20 // 8 is 2, and 9 // 8 is 1.
why: 2 + 1 = 3, which is odd, so 1: the block is white.
```

## A disc

A disc is every dot that is **near enough to the middle**. How far is a dot from the middle, if it is 3 steps across and 4 steps down?

Walking, it is 7. But a circle needs the straight line. There is an old rule for that, named after Pythagoras: draw a square on each side of the corner, and together they have the same area as the square on the straight line.

3 × 3 + 4 × 4 = 9 + 16 = **25**, and 25 = 5 × 5, so the straight line is **5**.

To ask "is it nearer than the radius?" you don't even need the 5. Compare the squares: is 25 less than radius × radius? A bigger distance always has a bigger square, so the answer is the same, and the program is spared a square root.

And it doesn't matter whether the dot is left or right of the middle. −3 × −3 is 9 too.

```ask
id: in-disc
question: A disc has its middle at column 10, row 10, and radius 6. Is the dot at column 14, row 14 inside?
right: Yes: 4 × 4 + 4 × 4 = 32, and that is less than 36
wrong: No: it is 8 steps away, and 8 is more than 6 => 8 is the way along the grid, across and then down. The straight line is shorter.
wrong: No: 14 is more than 6 => What counts is how far it is from the middle, and not from the edge of the picture.
hint: How far across, how far down? Square both and add them.
why: The straight line is a little under 6. Along the grid it would be 8, and with that rule you would draw a diamond.
```

```drill
farfrom
```

## Now in code

```task
draw
```

**What to keep:** two loops visit every dot, and one sum decides how bright it is. The row comes first: `picture[y][x]`. Games, maps and image generators all end the same way, with a number for every dot.
