---
title: Why is merge sort so much faster?
makes: Two ways to sort, with every comparison counted
minutes: 30
need: Loops inside loops, and a function that calls itself on a smaller problem.
---

Sort a hand of playing cards. Most people do something like this: find the smallest card and put it first. Find the smallest of the others and put it second. And so on, until none are left. That is **selection sort**.

It works, and for ten cards it is fine. How much work is it? A computer can only compare two cards at a time. So count the **comparisons**.

The smallest of 10 takes 9 comparisons. Then the smallest of 9 takes 8. Together 9 + 8 + 7 + … + 1 = 45. That is 10 × 9 ÷ 2.

```ask
id: selection-hundred
question: How many comparisons does selection sort need for 100 cards?
answer: 4950
hint: 100 × 99 ÷ 2.
why: 9,900 ÷ 2 = 4,950. Ten times as many cards take more than a hundred times the work.
```

For a million cards it is about 500,000,000,000. That is no longer fine.

## Joining is cheap

Now suppose you have two piles that are **already sorted**. To join them into one, you only ever look at the two top cards. The smaller one goes next. Every comparison puts one card in its place.

```ask
id: merge-most
question: Two sorted piles of 4 cards each are joined. How many comparisons does it take at most?
answer: 7
hint: Each comparison places one card. Does the last card need one?
why: 8 cards, and the last one has nobody left to be compared with: 7. If one pile runs out early it is even fewer, because the rest of the other is sorted already.
```

So let's sort by joining. Where do sorted piles come from? **One card alone is sorted.** Begin with piles of 1. Join them in pairs to get piles of 2, then 4, then 8. That is **merge sort**.

```figure
name: SortRace
caption: The same numbers on both sides. Go round by round, then jump to the end. Compare the counts for 8, 16, 32 and 64 numbers.
```

## Count the rounds

In each round every card is moved once, which costs at most about n comparisons for n cards. And how many rounds? The piles double: 1, 2, 4, 8… For 64 cards that is 6 rounds. For a million it is 20.

- Selection sort: about n × n ÷ 2. For a million, 500,000,000,000.
- Merge sort: about n × rounds. For a million, 20,000,000.

That is **25,000 times less work** for the same result. At a million comparisons a second, twenty seconds instead of six days.

The number of doublings to reach n is the logarithm of n, so people write O(n log n) for merge sort, and O(n²) for selection sort.

```ask
id: small-lists
question: Does that mean that selection sort is always worse?
right: No. For a handful of items the difference is tiny, and it is simpler
wrong: Yes, for every list => Look at the figure for 8 numbers: 28 comparisons against about 16. Nobody would notice.
wrong: No, it is faster when the numbers are very big => The size of the numbers doesn't matter here. How many there are does.
hint: Compare the counts for 8 numbers.
why: How the work grows decides when there is a lot of data. Python's own `sorted` joins sorted pieces too, and it makes its smallest pieces with a simple method.
```

```drill
sortwork
```

## Now in code

Merge sort is short because it calls itself: sort the left half, sort the right half, join them. A list of one item, or none, is sorted already. That is where it stops.

```task
sorting
```

In your own programs, use `sorted(items)`. You wrote these to see where the speed comes from.

**What to keep:** comparing everything with everything grows with n × n. Splitting in half and joining sorted pieces grows with n times the number of halvings. For large data that is the difference between seconds and days.
