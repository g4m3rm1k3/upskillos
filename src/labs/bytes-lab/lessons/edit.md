---
title: What does editing a photo do to the numbers?
makes: Four edits of a small photo editor
minutes: 25
need: A grey picture is a list of rows of numbers, 0 for black to 255 for white, and picture[y][x] is the dot in row y, column x.
---

A photo is a grid of numbers. So whatever an editing program does to it, however clever it looks, can only be one of two things: **change the numbers, or move them**.

```figure
name: Edit
props: {"edit": "brighter by 60"}
caption: Choose an edit and click a dot in the right picture. The marked dot on the left is where it came from.
```

## Changing the numbers

**Brighter** means adding the same amount to every dot. The moon is 230. Add 60 and you get 290, which doesn't fit in a byte. Look at "brighter, not held" in the figure: 290 wraps to 34, and the brightest part of the picture turns nearly black.

So a program has to hold the value: anything above 255 becomes 255, and anything below 0 becomes 0. This is called **clamping**, or clipping.

- `min(255, v)` gives the smaller of the two numbers, so never more than 255.
- `max(0, v)` gives the bigger of the two, so never less than 0.

```ask
id: hold-value
question: A dot is 30. The picture is made darker by 50, and values are held between 0 and 255. What is the dot now?
answer: 0
hint: 30 − 50 is below zero.
why: 30 − 50 = −20, and that is held at 0. In a byte that isn't held it would wrap to 236, almost white.
```

**The negative** turns black to white and white to black. 0 becomes 255, 255 becomes 0, and everything between keeps its distance from the other end: 255 − v.

```drill
editdot
```

## Can you undo it?

Take the negative twice and every number is back: 255 − (255 − v) = v. What about brighter by 60, and then darker by 60?

```ask
id: undo-brighter
question: You make a photo brighter by 60, with values held at 255, and then darker by 60. Do you have the old photo back?
right: Not everywhere. Dots that were above 195 are now all 195
wrong: Yes, because + 60 and − 60 cancel => They do for a dot of 100. But follow a dot of 230: 255 after the first step, 195 after the second.
wrong: No, every dot is different => A dot of 100 becomes 160 and then 100 again. Only the bright ones are lost.
hint: Follow a dot of 230 and a dot of 250 through both steps.
why: 230 and 250 both became 255. After that nothing tells them apart, so no program can bring them back. The information is gone. Remember this one: some ways of making files smaller lose information in just this way, on purpose.
```

## Moving the numbers

**Mirror:** every row is read backwards. No number changes, so nothing is lost.

**A quarter turn to the right:** look at a small one.

```text
1 2 3         4 1
4 5 6    →    5 2
              6 3
```

The new first row, 4 1, is the old first **column**, read from the bottom up. The second row is the second column, and so on. So two rows of three become three rows of two.

```ask
id: turned-size
question: A photo has 1080 rows of 1920 dots. You turn it a quarter to the right. How many rows does it have now?
answer: 1920
hint: What becomes a row?
why: Every column becomes a row, and there were 1920 columns.
```

## Now in code

`row[::-1]` is a list read backwards. It works for the list of rows too: `picture[::-1]` starts at the bottom row.

```task
edit
```

**What to keep:** an edit changes the numbers or moves them. Sums have to be held between 0 and 255, or they wrap. When different values become the same value, no undo can tell them apart again.
