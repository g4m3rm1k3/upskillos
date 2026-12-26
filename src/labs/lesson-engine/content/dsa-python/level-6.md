---
series: dsa-python
level: 6
title: Binary Search
lang: python
---

# Binary Search

I'm thinking of a number between 1 and 1,000. You may guess, and I'll say "higher" or "lower". How many guesses do you need?

If you always guess the middle, never more than 10. For a number between 1 and a **million**, 20 guesses are enough. For a billion, 30.

```python
def guesses_needed(n):
    guesses = 0
    while n > 0:
        guesses += 1
        n = n // 2          # one guess throws away half
    return guesses

for n in [10, 1000, 1_000_000, 1_000_000_000]:
    print(f"{n:>13,} {guesses_needed(n):>3}")
```

```output
           10   4
        1,000  10
    1,000,000  20
1,000,000,000  30
```

A thousand times more data costs ten more steps. This is O(log n), and it's one of the best bargains in computing. The price is a condition: **the data must be sorted**, so that one look tells you which half to throw away.

## The window that contains the answer

Binary search keeps a window with a promise, its invariant: *if the target is in the list, it is between `low` and `high`.* Look at the middle, and shrink the window in a way that keeps the promise.

```text
looking for 23 in   [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]

low=0  high=9   middle=4 -> 16   too small: the answer is right of 4
low=5  high=9   middle=7 -> 56   too big:   the answer is left of 7
low=5  high=6   middle=5 -> 23   found at position 5
```

Two details cause most of the bugs:

- **The middle is thrown away too.** We've looked at it, so `low = middle + 1`, not `low = middle`. With `low = middle`, a window of two items can stay the same forever.
- **A window with one item still has to be checked.** So the loop runs while `low <= high`.

```check
Someone writes `low = middle` instead of `low = middle + 1`. What happens when searching for 9 in `[4, 9]`?
- [ ] It finds 9 one step later than it should :: The window never gets any smaller, so there is no later step in which it is found.
- [x] It never ends: low stays 0, high stays 1, middle stays 0 :: Right. (0 + 1) // 2 is 0, and 4 is too small, so low becomes 0 again.
- [ ] It returns -1 :: It would return -1 if the window became empty, but it never does.
- [ ] Python raises an IndexError :: All the positions are valid. It just looks at the same one again and again.
```

## Challenge: binary search

Write `binary_search(items, target)` that returns the position of `target` in the sorted list `items`, or `-1` if it isn't there.

The last test counts how often you read from the list. A list of 1,000 items may be read 20 times at most.

```challenge
def binary_search(items, target):
    pass
```

```hint
Start with `low, high = 0, len(items) - 1` and loop while `low <= high`.
---
Take `middle = (low + high) // 2`. Three cases: found it, too small (`low = middle + 1`), too big (`high = middle - 1`).
---
Read `items[middle]` once and keep it in a variable. If the loop ends, the window is empty: `return -1`.
```

```test
class Watched(list):
    reads = 0
    def __getitem__(self, i):
        Watched.reads += 1
        return super().__getitem__(i)
    def __iter__(self):
        raise RuntimeError("read the whole list")
    __contains__ = index = __iter__
assert [binary_search([4, 9, 12, 20], n) for n in (4, 9, 12, 20)] == [0, 1, 2, 3]
assert [binary_search([4, 9, 12], n) for n in (1, 5, 30)] == [-1, -1, -1]
assert binary_search([], 5) == -1
assert binary_search([42], 42) == 0
assert binary_search(Watched(range(0, 2000, 2)), 1998) == 999 and Watched.reads <= 20
```

```solution
def binary_search(items, target):
    low, high = 0, len(items) - 1
    while low <= high:
        middle = (low + high) // 2
        value = items[middle]
        if value == target:
            return middle
        if value < target:
            low = middle + 1
        else:
            high = middle - 1
    return -1
```

## Find the border, not the item

Often the question isn't "where is 7?" but "where do the values of at least 7 **begin**?" That one question finds first positions, insertion points and counts.

Think of the list as a row of answers to a yes/no question, "is it at least 7?":

```text
values      3   5   7   7   7   9
at least 7  no  no  yes yes yes yes
                    ^ the border
```

First only no, then only yes. We look for the first yes. This version has no special case for "found":

```python
def first_at_least(items, target):
    low, high = 0, len(items)      # high = len(items) means "no yes at all"
    while low < high:
        middle = (low + high) // 2
        if items[middle] >= target:
            high = middle          # a yes: the border is here or further left
        else:
            low = middle + 1       # a no: the border is further right
    return low

values = [3, 5, 7, 7, 7, 9]
for target in [7, 6, 1, 10]:
    print(target, first_at_least(values, target))
```

```output
7 2
6 2
1 0
10 6
```

Here `high = middle` is right and not `middle - 1`, because the middle itself could be the border. Does the window always shrink? Yes: `middle` is rounded down, so it's always less than `high`.

The standard library has this as `bisect.bisect_left(items, target)`. Its partner `bisect_right` finds the first value that is *greater* than the target.

## Challenge: search range

A sorted log has many entries with the same time. Write `search_range(items, target)` that returns `[first, last]`, the first and last position of `target`, or `[-1, -1]` if it isn't there.

Don't walk from one end of the range to the other: with a million equal entries, that is a million steps. The last test counts reads again.

```challenge
def search_range(items, target):
    pass
```

```hint
Write `first_at_least` inside your answer. It gives you the first position. How do you make sure that the target is really there?
---
After `first = first_at_least(items, target)`: if `first == len(items)` or `items[first] != target`, return `[-1, -1]`.
---
The last position is just before the first value that is *greater*. For whole numbers that's `first_at_least(items, target + 1) - 1`. For any kind of value, write a second search with `>`.
```

```test
class Watched(list):
    reads = 0
    def __getitem__(self, i):
        Watched.reads += 1
        return super().__getitem__(i)
    def __iter__(self):
        raise RuntimeError("read the whole list")
    __contains__ = index = count = __iter__
assert search_range([5, 7, 7, 8, 8, 10], 8) == [3, 4]
assert search_range([5, 7, 7, 8, 8, 10], 5) == [0, 0] and search_range([5, 7, 8, 10, 10], 10) == [3, 4]
assert search_range([5, 7, 7, 8], 6) == [-1, -1] and search_range([5, 7], 9) == [-1, -1]
assert search_range([], 5) == [-1, -1]
assert search_range(Watched([1] * 100 + [2] * 800 + [3] * 100), 2) == [100, 899] and Watched.reads <= 30
```

```solution
def first_at_least(items, target):
    low, high = 0, len(items)
    while low < high:
        middle = (low + high) // 2
        if items[middle] >= target:
            high = middle
        else:
            low = middle + 1
    return low

def search_range(items, target):
    first = first_at_least(items, target)
    if first == len(items) or items[first] != target:
        return [-1, -1]
    return [first, first_at_least(items, target + 1) - 1]
```

## Search without a list

Binary search doesn't need a list at all. It needs a question whose answers go **no, no, no, yes, yes, yes** as a number grows.

What is the whole square root of 2,000,000? Ask: "is `x * x` more than 2,000,000?" For small `x` no, for large `x` yes.

```python
def whole_root(n):
    low, high = 0, n + 1
    looks = 0
    while low < high:
        looks += 1
        middle = (low + high) // 2
        if middle * middle > n:
            high = middle
        else:
            low = middle + 1
    return low - 1, looks        # the last no is just before the first yes

print(whole_root(2_000_000))
print(whole_root(16))
```

```output
(1414, 21)
(4, 4)
```

It never tried the numbers one by one. This is called *searching on the answer*, and it solves problems that don't look like searching: "What is the smallest server that can carry the load?", "Which commit broke the build?" (`git bisect` does exactly this), "How slowly can the machine run and still finish in time?"

The recipe:

1. Name the number you are looking for, and a range that surely contains it.
2. Write a function that answers yes or no for **one** candidate.
3. Check that once the answer is yes, it stays yes.
4. Use the border search.

```check
For which of these questions can you search on the answer?
- [ ] "Is this number of guests a prime number?" to find the first prime above 1,000 :: The answers switch back and forth: yes for 1009, no for 1010, yes for 1013. A no in the middle doesn't tell you which half to throw away.
- [x] "Does the video fit on the disk at this quality?" to find the best quality that fits :: Right. If one quality doesn't fit, no higher quality fits either. The answers change only once.
- [ ] "Is this a customer's favourite colour?" to find the favourite :: Colours have no order in which the answer changes only once.
- [ ] "Did the share price rise today?" to find the best day :: The answers go up and down from day to day.
```

## Challenge: slowest speed

A printer has a stack of jobs, with a number of pages each. At speed `s` it prints `s` pages an hour, and it only starts a new job at the beginning of an hour: a job with 7 pages at speed 3 takes 3 hours.

Slow printing saves toner. Write `slowest_speed(pages, hours)` that returns the smallest whole speed at which all the jobs are finished within `hours`. Return `None` if it's impossible: every job needs at least one hour.

Example: `slowest_speed([3, 6, 7, 11], 8)` is 4, because 1 + 2 + 2 + 3 = 8.

```challenge
def slowest_speed(pages, hours):
    pass
```

```hint
First write the yes/no question: how many hours do the jobs take at speed `s`, and is that at most `hours`? A job takes `(p + s - 1) // s` hours, which is division rounded up.
---
The slowest possible speed is 1. A speed of `max(pages)` finishes every job in one hour, so a higher one never helps. That's your range.
---
Border search: if the speed is enough, `high = middle`, otherwise `low = middle + 1`. Handle `len(pages) > hours` first.
```

```test
assert slowest_speed([3, 6, 7, 11], 8) == 4
assert slowest_speed([30, 11, 23, 4, 20], 5) == 30
assert slowest_speed([30, 11, 23, 4, 20], 6) == 23
assert slowest_speed([5, 5, 5], 2) == None
assert slowest_speed([1_000_000_000], 2) == 500_000_000
assert slowest_speed([1, 1], 9) == 1
```

```solution
def slowest_speed(pages, hours):
    if len(pages) > hours:
        return None
    low, high = 1, max(pages)
    while low < high:
        speed = (low + high) // 2
        needed = sum((p + speed - 1) // speed for p in pages)
        if needed <= hours:
            high = speed
        else:
            low = speed + 1
    return low
```

## Is it worth sorting first?

Sorting costs O(n log n), and one plain scan costs O(n). For a single search, just scan. For many searches in data that rarely changes, sort once and use binary search. If you only ask "is it in there?", a set is quicker still. Sorted data wins when you ask about **order**: the first after noon, all between 10 and 20, the nearest value.

**Common mistakes**

- Searching a list that isn't sorted, or is sorted by something else than you compare.
- Mixing the two versions. With `high = len(items) - 1` use `<=` and `middle - 1`. With `high = len(items)` use `<` and `high = middle`.
- Forgetting that a border search can return `len(items)`, which isn't a valid position.

**Debug tip:** test every binary search on lists of length 0, 1, 2 and 3, for each item and for each gap between items. That is about 16 quick checks, and they catch nearly everything.
