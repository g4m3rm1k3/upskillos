---
series: dsa-python
level: 11
title: Sliding Windows & Prefix Sums
lang: python
---

# Sliding Windows & Prefix Sums

A website has the number of visitors for every minute of the year: 525,600 numbers. The boss asks: "Which hour was the busiest?" And then: "How many visitors between the 3rd of May and the 9th of June?" And then forty more questions like that.

Adding up the numbers afresh for each question works. It's also mostly wasted effort, because the sums **overlap**. This level is about two ways not to add the same numbers twice.

## A window of fixed size

The busiest 3 minutes in a row. When the window moves one step to the right, one number comes in and one goes out. Everything between stays.

```python
visitors = [4, 1, 7, 3, 9, 2, 6]
k = 3

total = sum(visitors[:k])
best, best_start = total, 0
for end in range(k, len(visitors)):
    total += visitors[end] - visitors[end - k]      # one in, one out
    print("window", visitors[end - k + 1:end + 1], "total", total)
    if total > best:
        best, best_start = total, end - k + 1

print("best:", best, "starting at", best_start)
```

```output
window [1, 7, 3] total 11
window [7, 3, 9] total 19
window [3, 9, 2] total 14
window [9, 2, 6] total 17
best: 19 starting at 2
```

Each step costs the same for a window of 3 or of 3 million: O(n) instead of O(n × k). You've used this for the moving average in level 4.

## A window that stretches

Often the size of the window is the *question*: "What is the longest run of songs that fits into 10 minutes?" Then both ends move:

- the right end moves on one step at a time and takes in a new item
- as long as the window **breaks the rule**, the left end moves up and lets items go

```python
minutes = [3, 4, 2, 5, 1, 1, 2, 6]
limit = 10

left = total = longest = 0
for right in range(len(minutes)):
    total += minutes[right]
    while total > limit:                 # the rule is broken: shrink
        total -= minutes[left]
        left += 1
    longest = max(longest, right - left + 1)
    print(minutes[left:right + 1], total)

print("longest:", longest)
```

```output
[3] 3
[3, 4] 7
[3, 4, 2] 9
[2, 5] 7
[2, 5, 1] 8
[2, 5, 1, 1] 9
[5, 1, 1, 2] 9
[1, 1, 2, 6] 10
longest: 4
```

There's a `while` inside a `for`, and it's still O(n). The left end only ever moves forward, so it takes at most n steps in the whole run. You know this argument from the stack in level 3.

It works because of one property: **if a window breaks the rule, every bigger window around it does too.** So it is safe to give up on a left end for good.

```check
Some of the numbers can be negative, and you look for the longest run with a total of at most 10. Does the stretching window still work?
- [ ] Yes, the code doesn't care about signs :: It runs, but may give the wrong answer. That is what makes it dangerous.
- [x] No: a window that is over the limit could get back under it by taking in a negative number :: Right. With negative numbers, a broken window may be repaired by growing, so it was wrong to shrink it. Then you need the prefix sums from below.
- [ ] Yes, if the numbers are sorted first :: Sorting changes which numbers are next to each other, so it changes the question.
- [ ] No, because `max` doesn't work with negative numbers :: `max` works fine. It's the reason for shrinking that breaks down.
```

## Challenge: longest without repeats

A radio station wants the longest stretch in its playlist in which no song comes twice.

Write `longest_unique(songs)` that returns the length of the longest run of neighbouring items that are all different. It has to work for a list and for a string.

```challenge
def longest_unique(songs):
    pass
```

```hint
The rule is "nothing in the window comes twice". What do you need to remember to check this quickly?
---
Keep a set of what's in the window. When the new song is in it already, take songs out on the left until it isn't.
---
`while songs[right] in window: window.remove(songs[left]); left += 1`. Then add the new song, and compare `right - left + 1` with the best so far.
```

```test
assert longest_unique("abcabcbb") == 3
assert longest_unique("abba") == 2 and longest_unique("dvdf") == 3
assert longest_unique([1, 1, 1]) == 1 and longest_unique([]) == 0
assert longest_unique([3, 1, 4, 1, 5, 9, 2, 6]) == 6
class Song(int):
    looks = 0
    def __eq__(self, other):
        Song.looks += 1
        return int(self) == int(other)
    def __hash__(self):
        Song.looks += 1
        return int(self)
assert longest_unique([Song(n) for n in range(300)]) == 300 and Song.looks < 3000
```

```solution
def longest_unique(songs):
    window = set()
    left = longest = 0
    for right in range(len(songs)):
        while songs[right] in window:
            window.remove(songs[left])
            left += 1
        window.add(songs[right])
        longest = max(longest, right - left + 1)
    return longest
```

## Prefix sums: prepare once, answer at once

Now for the forty questions about any stretch of the year. Prepare a list of **running totals**. `before[i]` is the sum of everything before position `i`.

```python
from itertools import accumulate

visitors = [4, 1, 7, 3, 9]
before = [0] + list(accumulate(visitors))
print(before)

# the sum of positions 1, 2 and 3
print(before[4] - before[1], "=", 1 + 7 + 3)
```

```output
[0, 4, 5, 12, 15, 24]
11 = 11
```

The sum from `a` up to (not including) `b` is "everything before b" minus "everything before a":

```text
4  1  7  3  9
|--------|        before[4] = 15
|-|               before[1] = 4
   |-----|        15 - 4 = 11
```

One pass to prepare, and then two lookups and a subtraction for each question, however long the stretch. The extra 0 at the front isn't decoration. Without it, stretches that begin at position 0 need a special case.

The price: if a number in the middle changes, all the totals after it are wrong. Prefix sums are for data that stays as it is.

## Challenge: sums of rectangles

The same idea works in two dimensions. A photo program asks for the total brightness of any rectangle, thousands of times per picture.

Write a class `Picture(rows)` for a list of rows of numbers (at least one row, all equally long). `total(top, left, bottom, right)` returns the sum of the cells from row `top` up to but not including `bottom`, and from column `left` up to but not including `right`.

Prepare in the constructor. Then `total` needs only four lookups. The last test counts the additions and subtractions.

```text
before[r][c] = the sum of all cells above row r and left of column c

the rectangle = everything up to its bottom right corner
              - the part above it
              - the part to the left of it
              + the corner that was subtracted twice
```

```challenge
class Picture:
    def __init__(self, rows):
        height, width = len(rows), len(rows[0])
        self.before = [[0] * (width + 1) for _ in range(height + 1)]

    def total(self, top, left, bottom, right):
        pass
```

```hint
Fill the table row by row. A new total is the cell itself, plus the total above, plus the total to the left, minus the total diagonally above (which was counted twice).
---
`b[r + 1][c + 1] = rows[r][c] + b[r][c + 1] + b[r + 1][c] - b[r][c]`
---
`total` is the same thought the other way round: `b[bottom][right] - b[top][right] - b[bottom][left] + b[top][left]`.
```

```test
pic = Picture([[1, 2, 3], [4, 5, 6], [7, 8, 9]])
assert pic.total(0, 0, 3, 3) == 45
assert pic.total(1, 1, 3, 3) == 28 and pic.total(0, 1, 2, 2) == 7
assert pic.total(2, 0, 3, 1) == 7 and pic.total(1, 1, 1, 3) == 0
wide = Picture([[1, -1, 2, 0]])
assert wide.total(0, 1, 1, 4) == 1 and wide.total(0, 0, 1, 4) == 2
class Counted(int):
    additions = 0
    def __add__(self, other):
        Counted.additions += 1
        return Counted(int(self) + int(other))
    __radd__ = __add__
    def __sub__(self, other):
        Counted.additions += 1
        return Counted(int(self) - int(other))
big = Picture([[Counted(1)] * 60 for _ in range(60)])
Counted.additions = 0
assert [big.total(0, 0, 60, n) for n in range(10, 20)] == [60 * n for n in range(10, 20)] and Counted.additions < 50
```

```solution
class Picture:
    def __init__(self, rows):
        height, width = len(rows), len(rows[0])
        self.before = [[0] * (width + 1) for _ in range(height + 1)]
        b = self.before
        for r in range(height):
            for c in range(width):
                b[r + 1][c + 1] = rows[r][c] + b[r][c + 1] + b[r + 1][c] - b[r][c]

    def total(self, top, left, bottom, right):
        b = self.before
        return b[bottom][right] - b[top][right] - b[bottom][left] + b[top][left]
```

## Prefix sums and a dict

How many stretches add up to **exactly** 5? There may be negative numbers, so the window doesn't work.

A stretch from `a` to `b` adds up to 5 when `before[b] - before[a] == 5`. Turn it around: `before[a] == before[b] - 5`. So walk through the running totals and ask at each one: *how often have I seen the total that is 5 lower?* That's the "remember what you've seen" of level 2, with totals instead of values.

```check
The running totals of a list are 0, 3, 5, 3, 8. How many stretches of the list add up to 3?
- [ ] 1 :: Look for all the pairs in which a later total is 3 higher than an earlier one. There's more than one.
- [ ] 2 :: Close. The two pairs from 0 to 3 count (there are two 3s). There is one more.
- [x] 3 :: Right. 0 → 3 (the first one), 0 → 3 (the second one), and 5 → 8.
- [ ] 4 :: 3 → 5 is only 2 higher, and 5 → 3 goes down. Those don't count.
```

## Challenge: stretches with an exact sum

Bookings go up and down: `[3, 2, -2, 5]`. Write `count_stretches(numbers, target)` that returns how many runs of neighbouring numbers (one or more) add up to exactly `target`. One pass, no loop inside a loop.

```challenge
def count_stretches(numbers, target):
    found = 0
    return found
```

```hint
Keep a running total, and a dict that counts how often each total has come up.
---
Before the first number, the total was 0, once. So start with `seen = {0: 1}`. Otherwise you miss the stretches that begin at the start.
---
For each number: update the total, add `seen.get(total - target, 0)` to the result, and only **then** count the new total. In the other order, a target of 0 would count empty stretches.
```

```test
assert count_stretches([3, 2, -2, 5], 5) == 3
assert count_stretches([1, 1, 1], 2) == 2
assert count_stretches([0, 0], 0) == 3 and count_stretches([4], 0) == 0
assert count_stretches([], 0) == 0 and count_stretches([7], 7) == 1
class Counted(int):
    additions = 0
    def __add__(self, other):
        Counted.additions += 1
        return Counted(int(self) + int(other))
    __radd__ = __add__
assert count_stretches([Counted(1)] * 300, 299) == 2 and Counted.additions < 2000
```

```solution
def count_stretches(numbers, target):
    found = 0
    total = 0
    seen = {0: 1}
    for number in numbers:
        total += number
        found += seen.get(total - target, 0)
        seen[total] = seen.get(total, 0) + 1
    return found
```

## The largest in each window

One more question about windows: what's the **maximum** of the last `k` readings, at each moment? A sum can be corrected when a number leaves. A maximum can't: when the largest number goes, you don't know what the next largest is.

Think about who can still win. If a new reading is larger than an older one, the older one will **never** be the maximum again: it is smaller, and it leaves earlier. So throw it out at once. What's left always goes down from front to back, and the front is the maximum.

It's the monotonic stack from level 3, with one change: items can also leave at the front, when they're too old. That calls for a deque.

## Challenge: window maximum

Write `window_max(readings, k)` that returns the maximum of each full window of `k` neighbouring readings, from left to right. There are `len(readings) - k + 1` of them. If there are fewer than `k` readings, return `[]`. The last test counts comparisons.

```challenge
from collections import deque

def window_max(readings, k):
    pass
```

```hint
Keep **positions** in the deque, not values. Then you can tell when the front one is too old.
---
For each new position `i`: pop from the back while the reading there is less than or equal to the new one. Append `i`. If the front is `i - k`, it has left the window: `popleft()`.
---
From `i >= k - 1` on, the window is full. Then add `readings[candidates[0]]` to the result.
```

```test
assert window_max([1, 3, -1, -3, 5, 3, 6, 7], 3) == [3, 3, 5, 5, 6, 7]
assert window_max([9, 8, 7, 6], 2) == [9, 8, 7] and window_max([4, 4, 1], 2) == [4, 4]
assert window_max([5, 2], 1) == [5, 2] and window_max([5, 2, 3, 1], 3) == [5, 3]
assert window_max([1, 2], 3) == []
class Reading(int):
    compared = 0
def compare(name):
    def method(self, other):
        Reading.compared += 1
        return getattr(int, name)(self, other)
    return method
for name in ("__lt__", "__le__", "__gt__", "__ge__"):
    setattr(Reading, name, compare(name))
assert window_max([Reading(n) for n in range(400, 0, -1)], 100) == list(range(400, 99, -1)) and Reading.compared < 2000
```

```solution
from collections import deque

def window_max(readings, k):
    candidates = deque()
    result = []
    for i, reading in enumerate(readings):
        while candidates and readings[candidates[-1]] <= reading:
            candidates.pop()
        candidates.append(i)
        if candidates[0] == i - k:
            candidates.popleft()
        if i >= k - 1:
            result.append(readings[candidates[0]])
    return result
```

## Choose the tool

- **Longest or shortest run that keeps a rule**, and growing can only make it worse: a stretching window.
- **Many questions about sums** of data that doesn't change: prefix sums.
- **Runs with an exact sum**, or with negative numbers: prefix sums and a dict.
- **Maximum or minimum** of a moving window: a monotonic deque.

**Common mistakes**

- Using `if` instead of `while` for shrinking. One new item can push out several old ones.
- Forgetting the 0 at the front of the prefix sums, or `{0: 1}` in the dict.
- Being off by one in the length: the window from `left` to `right`, both included, has `right - left + 1` items.

**Debug tip:** write the slow version too, with two plain loops. Run both on a few hundred short random lists and compare. When they disagree, you have a tiny example to work through by hand.
