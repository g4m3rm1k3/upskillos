---
title: How much is really in a picture?
makes: Pictures from a single column and a single row, and a test that finds out whether one is enough
minutes: 25
need: A picture is a table of numbers, one for each dot.
---

Here is a table with 12 numbers:

```text
10  20  30   40
20  40  60   80
30  60  90  120
```

How many numbers do you need to describe it? Look at the rows. The second is twice the first, and the third is three times the first. So it is enough to say: **the row** `10 20 30 40`, and **how strong** it is each time, `1 2 3`. That is 7 numbers, and you can work out all twelve.

Each place in the table is a number from the column times a number from the row. A table that can be made like that is called a **layer** here. (In books: a matrix of rank 1.)

```figure
name: LayerPlay
caption: Click the numbers at the edge and watch a whole row or column change. Then add the second layer.
```

```ask
id: seven-numbers
question: A layer is 100 rows high and 80 columns wide. How many numbers describe it?
answer: 180
hint: One column and one row.
why: 100 + 80 = 180, for a table of 8,000 numbers.
```

You can also see that it's little. In a single layer all rows look alike. It can show a slope, stripes or a soft cross. It can't show a face.

## Several layers

Add two layers, place by place, and there is more in the picture. The number of layers a table needs is called its **rank**. It says **how much is really in there**, however big the table is.

```ask
id: which-rank
question: What rank has a picture with vertical stripes, 500 dots high?
right: 1. Every row is the same row
wrong: 500, one for each row => All 500 rows are alike. One row, and a column of ones, is enough.
wrong: As many as there are stripes => However many stripes there are, they all stand in the same single row.
hint: How many different rows are there?
why: One row describes the stripes, and the column says "once" for each line. A picture can be huge and still have next to nothing in it.
```

```drill
missing
```

## Real photos

A photo has neither rank 1 nor 2. Every row differs a little from all the others, so strictly speaking it needs as many layers as it has rows. Then nothing is gained: 500 layers of 1,001 numbers each are twice as many as the 250,000 dots.

```ask
id: when-worth
question: A picture of 100 by 100 dots is stored in layers of 200 numbers. Up to how many layers is it fewer numbers than dots?
answer: 49
hint: 10,000 dots. How often do 200 fit, and still fewer?
why: 50 layers are exactly 10,000 numbers. With 49 it is 9,800.
```

But most of these layers hardly do anything. They change a dot by a tiny amount. **If you knew which ones are strong, you could keep those and leave out the rest.** That is what the next lesson does.

## Now in code

```task
layers
```

**What to keep:** a column times a row makes a whole table, a layer. The number of layers that a table needs, its rank, says how much is really in it. Stripes and slopes need one, photos need many, but most of those are weak.
