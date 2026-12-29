---
title: How do you find one thing in a million?
makes: Two searches that do the same job, with their work counted
minutes: 25
need: Lists, loops and `while`.
---

I think of a number from 1 to 100, and I say "higher" or "lower" to each guess. You wouldn't begin with 1, then 2, then 3. You'd say 50, because whatever I answer, **half of the numbers are out**.

Finding something in a list is the same game. If the list isn't in any order, there is no way around looking at one after the other. But if it is **sorted**, one look in the middle rules out half of it.

```figure
name: Halving
caption: The coloured part is what is still possible. Step through it, then choose a million numbers.
```

This is called **binary search**, because at each look there are two sides. The plain way, from the front, is called **linear search**.

```ask
id: must-be-sorted
question: Why does the list have to be sorted?
right: Only then does a value in the middle say anything about the values to its left and right
wrong: Because the computer can't read an unsorted list => It can. Linear search does it all the time.
wrong: Because sorted lists are shorter => They have the same items, in another order.
hint: The value in the middle is too small. What do you want to conclude about everything to its left?
why: "Too small" throws away the left side only if everything there is smaller still.
```

## How many looks?

Each look halves what is left. For 8 numbers: 8 → 4 → 2 → 1, and then you look at that one. How often can you halve a million until 1 is left?

About 20 times. And here is a fact worth remembering: **twice as many numbers cost only one look more**.

The count of halvings has a name, the **logarithm** (with base 2). It is the opposite of doubling. Double 1 twenty times and you have 1,048,576. So the logarithm of 1,048,576 is 20.

```ask
id: double-the-list
question: In a list of 1,000,000 halving needs at most 20 looks. How many in a list of 2,000,000?
answer: 21
hint: The first look halves it.
why: After one look, 1,000,000 are left, and those take 20. Linear search would need up to a million looks more.
```

```drill
looks
```

## How work grows

For a small list it doesn't matter which one you take. What matters is **how the work grows when the data does**. For that there is a short way of writing. `n` is the number of items, and the letter O stands for "about, when n is large":

| Written | It means | For 1,000 items | For 1,000,000 |
|---|---|---|---|
| O(1) | always the same: a look at one place | 1 | 1 |
| O(log n) | halving | 10 | 20 |
| O(n) | each item once | 1,000 | 1,000,000 |
| O(n²) | each item with each other item | 1,000,000 | 1,000,000,000,000 |

You read the shape off the code. A loop over all items is O(n). A loop inside a loop, both over all items, is O(n²). If each turn halves what is left, it is O(log n).

```ask
id: quadratic
question: A program compares every photo with every other photo, and takes 1 minute for 1,000 photos. How many minutes for 10,000?
answer: 100
hint: Ten times as many photos, and each is compared with ten times as many.
why: 10 × 10 = 100 times the work. For 100,000 photos it would be 10,000 minutes, a week.
```

## Now in code

```task
search
```

If you search only once, sorting first isn't worth it. If you search a thousand times, it is.

**What to keep:** in a sorted list each look throws away half, so a million items take 20 looks. When you judge a program, ask how its work grows with the data.
