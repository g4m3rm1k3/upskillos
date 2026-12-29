---
title: Which layers matter most?
makes: A picture kept in 1, 5 and 20 layers, with the error measured
minutes: 30
need: A layer is a table made from one column and one row. Several layers added together can make any picture.
---

Any picture can be written as a sum of layers. There are many ways to do that. One of them is special:

- the **first** layer comes as close to the picture as any single layer can
- the second takes what is still missing, and comes as close to **that** as any single layer can
- and so on, until nothing is missing

So the layers come **sorted by how much they matter**. That way is called the **singular value decomposition**, or **SVD**. Each layer has a column, a row, and a **strength**. The strengths are called singular values.

```figure
name: Strongest
caption: Begin with one layer and add more. Watch how fast the bars fall, and when the count of numbers passes the 4,096 dots.
```

```ask
id: first-few
question: Why does the picture look good after so few of its 64 layers?
right: The strengths fall quickly, so the later layers change each dot only a little
wrong: Because the later layers are empty => They aren't empty. With all 64 the picture is exact, and without them it isn't.
wrong: Because your eye can't see 64 layers => You never see layers. You see their sum.
hint: Look at the bars.
why: The big shapes are strong and come first. What follows are edges and grain. A picture of pure noise has bars that hardly fall, and it can't be shortened this way.
```

```drill
svdsize
```

## How are they found?

You can find the strongest layer yourself, with patience. Guess any row. See how strongly each row of the picture agrees with it: multiply item by item and add. That gives a column. Now see how strongly each column of the picture agrees with *that*. This gives a better row. Go back and forth, and after a few rounds nothing changes any more: you have the strongest layer. Take it away from the picture, and look for the next.

NumPy has a faster way, in one line.

## Fewer numbers isn't yet a smaller file

Here you have to be careful. A dot is one byte. The numbers in a layer are decimals, such as 0.0371, and take 4 bytes each if you aren't clever about it.

```ask
id: bytes-not-numbers
question: A picture has 4,096 dots of one byte. You keep 10 layers of 129 numbers, with 4 bytes for each. How many bytes is that?
answer: 5160
hint: 10 × 129 × 4.
why: 1,290 numbers are fewer than 4,096, but 5,160 bytes are more. When you compare methods, count bytes. For photos, SVD isn't used to store files. JPEG does it better, as you'll see.
```

## Where it is used

The idea goes far beyond pictures: **write a big table as a few strong layers, and forget the rest**.

- **Noise**: the noise sits in the many weak layers. Leave those out, and the data gets cleaner.
- **Data with many columns**: the strongest layers show the directions in which things differ most. This is called principal component analysis, and in statistics you use it to understand a table with a hundred columns.
- **Suggestions**: a table of people and films, with a rating here and there. A few layers describe tastes, and fill in the empty places with a guess.
- **Large AI models** are fine-tuned by adding a layer of small rank to a huge table, because it has few numbers.

```ask
id: denoise
question: A photo has fine noise all over it. You keep 20 of its 500 layers. What happens?
right: Most of the noise goes, and some fine detail goes with it
wrong: Only the noise goes => The method can't know what is noise and what is grass. It drops whatever is weak.
wrong: The noise gets stronger => It sits mostly in the weak layers, and those are left out.
hint: Which layers hold the noise, and what else is in there?
why: "Leave out what is weak" is a guess about what matters. It is often a good one, and never a perfect one.
```

## Now in code

```task
svd
```

**What to keep:** the SVD writes a table as layers, from the strongest to the weakest. The first few give the best copy you can have with so few numbers. That is a way to shorten, to clean and to understand data.
