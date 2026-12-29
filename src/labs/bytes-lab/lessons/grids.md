---
title: What does multiplying grids of numbers do?
makes: A colour machine by hand, and one line of NumPy that changes a whole picture
minutes: 30
need: A list of numbers. A colour dot is three numbers, for red, green and blue.
---

The methods so far gave back every bit. The ones in this part don't: they leave out what matters least. To find out what that is, you need one tool, and it is worth learning well, because pictures, sound, 3D games and neural networks all use it.

A **grid** of numbers, called a **matrix**, can be a table or a picture. But it can also be a **machine**: a list of numbers goes in, and another list comes out.

Here is the rule. **Each row of the grid makes one number.** Multiply the row and the list, item by item, and add up.

```text
grid         in         out
[2  0]                  2 × 1 + 0 × 1 = 2
[0  3]   @  [1, 1]  =   0 × 1 + 3 × 1 = 3
```

You've met one row of such a machine if you ever made a photo grey: 0.299 × red + 0.587 × green + 0.114 × blue. That is a row of three numbers and a list of three.

```figure
name: Machine
caption: The list is a point: how far across, how far up. The machine sends every corner of the F to a new place. Follow one corner in numbers.
```

```ask
id: apply-one
question: The grid has the rows `[1, 2]` and `[0, 1]`. The list `[3, 4]` goes in. What is the first number that comes out?
answer: 11
hint: The first row makes the first number: 1 × 3 + 2 × 4.
why: 3 + 8 = 11. The second row gives 0 × 3 + 1 × 4 = 4.
```

What does a number in the grid mean? The one in row 1, column 2 says **how much of the second input goes into the first output**. A 0 means "none of it".

```ask
id: swap-machine
question: Which grid makes a photo in which red and blue have changed places?
right: Rows [0, 0, 1], [0, 1, 0], [1, 0, 0]
wrong: Rows [1, 0, 0], [0, 1, 0], [0, 0, 1] => Each output takes its own input, so nothing changes.
wrong: Rows [1, 1, 1], [1, 1, 1], [1, 1, 1] => Every output gets all three, so red, green and blue become equal: a grey.
hint: The first row makes the new red. Which old light should it take?
why: The first row takes only the third input, the old blue. The last row takes only the first, the old red.
```

```drill
rowtimes
```

## Can it be undone?

Turning can be undone, and so can stretching. "Flatten" can't: every point falls onto one line, and nobody can say how high it was. In such a machine one row says nothing that the others don't say already. Keep that in mind for the next lesson.

```ask
id: flatten
question: "Flatten" sends the point [3, 5] to [3, 0]. Where does it send [3, −8]?
right: Also to [3, 0], so the two can't be told apart afterwards
wrong: To [3, −8], because it is already below => The second row is [0, 0], so the second number is always 0.
wrong: To [0, 0] => The first row is [1, 0], so the 3 stays.
hint: Work out both rows.
why: Two different inputs gave the same output. That is what "losing something" means, in numbers.
```

## Now in code

By hand you need loops. The library **NumPy** does it for whole grids at once, and much faster. There, `grid @ values` is the rule above, and `grid + 5` adds 5 to every number.

One trap: NumPy can store a picture in single bytes, and then 200 + 100 is 44, because a byte wraps around. `np.array(picture)` from ordinary Python numbers gives you big ones, so it's safe here.

```task
machine
```

**What to keep:** a grid is a machine. Each of its rows makes one output number: multiply item by item and add. The entry in row r and column c says how much of input c goes into output r.
