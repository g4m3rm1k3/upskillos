---
series: dsa-python
level: 8
title: Sorting
lang: python
---

# Sorting

Sort your music by artist, your mail by date, your search results by price. Sorting is behind half of what a screen shows you, and it makes other things fast: binary search, finding duplicates, merging two lists.

In real code you'll call `sorted()`. So why learn how it works? Because the two ideas inside, **growing a sorted part** and **divide and conquer**, solve many other problems. And because the difference between a simple sort and a clever one is the clearest example of Big-O you will ever see.

## Insertion sort: how you sort cards

Pick up cards one at a time, and slide each new card into its place among the ones in your hand. The left part of the list is your hand, always sorted.

```python
def insertion_sort(items):
    result = items[:]
    shifts = 0
    for i in range(1, len(result)):
        card = result[i]
        j = i
        while j > 0 and result[j - 1] > card:
            result[j] = result[j - 1]       # shift a bigger card to the right
            j -= 1
            shifts += 1
        result[j] = card
        print(result[:i + 1], result[i + 1:])
    return shifts

print(insertion_sort([5, 2, 4, 1]), "shifts")
```

```output
[2, 5] [4, 1]
[2, 4, 5] [1]
[1, 2, 4, 5] []
5 shifts
```

How much work is it? It depends on how the data starts.

```python
def shifts(items):
    result, count = items[:], 0
    for i in range(1, len(result)):
        j = i
        while j > 0 and result[j - 1] > result[j]:
            result[j - 1], result[j] = result[j], result[j - 1]
            count += 1
            j -= 1
    return count

n = 400
print("already sorted ", shifts(list(range(n))))
print("two swapped    ", shifts([1, 0] + list(range(2, n))))
print("back to front  ", shifts(list(range(n, 0, -1))))
```

```output
already sorted  0
two swapped     1
back to front   79800
```

Back to front it's n(n − 1)/2: O(n²). On data that is nearly sorted, it's close to O(n), and better than anything clever. That's why real sorting functions use insertion sort for small pieces.

## Challenge: selection sort

Another simple way: find the smallest item, and swap it into position 0. Then find the smallest of the rest, and swap it into position 1. And so on.

Write `selection_sort(items)` that returns a **new** sorted list and leaves the original alone. Then the advantage of this method shows: make at most one swap per position. The function returns two things: the sorted list and the number of swaps. Don't count a swap of an item with itself.

```challenge
def selection_sort(items):
    result = items[:]
    swaps = 0
    return result, swaps
```

```hint
Two loops. The outer one goes over the positions. The inner one looks for the smallest item from that position on.
---
Remember the *position* of the smallest: `smallest = start`, then for each `i` after it: `if result[i] < result[smallest]: smallest = i`.
---
Swap after the inner loop, and only `if smallest != start`.
```

```test
given = [64, 25, 12, 22, 11]
assert selection_sort(given) == ([11, 12, 22, 25, 64], 3)
assert given == [64, 25, 12, 22, 11]
assert selection_sort([1, 2, 3]) == ([1, 2, 3], 0)
assert selection_sort([]) == ([], 0) and selection_sort([5]) == ([5], 0)
assert selection_sort([2, 3, 1, 2]) == ([1, 2, 2, 3], 3)
assert selection_sort(list("dcba")) == (list("abcd"), 2)
```

```solution
def selection_sort(items):
    result = items[:]
    swaps = 0
    for start in range(len(result)):
        smallest = start
        for i in range(start + 1, len(result)):
            if result[i] < result[smallest]:
                smallest = i
        if smallest != start:
            result[start], result[smallest] = result[smallest], result[start]
            swaps += 1
    return result, swaps
```

```check
Selection sort gets a list of 1,000 names that is already sorted. How many comparisons does it make?
- [ ] About 1,000, because nothing has to move :: That's insertion sort. Selection sort can't know that an item is the smallest without looking at all the others.
- [x] About 500,000, the same as for any other order :: Right. 999 + 998 + … + 1. It saves swaps, not comparisons.
- [ ] None :: A computer can't see that a list is sorted. It has to compare.
- [ ] About 10,000 :: That would be n log n, which the next method reaches.
```

## Challenge: merge two sorted lists

You have two piles of exam papers, each in alphabetical order. Making one ordered pile is easy: look at the two top papers, take the one that comes first, and repeat.

Write `merge_sorted(left, right)`. Both lists are sorted already. Return a new sorted list, and leave the two as they are. No `sort` and no `sorted`.

One rule for equal items: the one from `left` goes first. You'll soon see why that matters.

```challenge
def merge_sorted(left, right):
    pass
```

```hint
Use two pointers, `i` in the left list and `j` in the right one, and an empty result.
---
While both lists have items left: append the smaller of `left[i]` and `right[j]`, and move that pointer. With `<=`, the left one goes first when they are equal.
---
When one list is used up, the other still has items. They're sorted already: `result.extend(left[i:])` and `result.extend(right[j:])`. One of the two adds nothing.
```

```test
a, b = [1, 4, 9], [2, 3, 10, 12]
assert merge_sorted(a, b) == [1, 2, 3, 4, 9, 10, 12]
assert (a, b) == ([1, 4, 9], [2, 3, 10, 12])
assert merge_sorted([], [1]) == [1] and merge_sorted([1], []) == [1] and merge_sorted([], []) == []
assert merge_sorted([1, 1], [1, 2]) == [1, 1, 1, 2]
assert [type(x) for x in merge_sorted([1, 2], [1.0, 2.0])] == [int, float, int, float]
assert not {"sort", "sorted"} & set(merge_sorted.__code__.co_names)
```

```solution
def merge_sorted(left, right):
    result = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1
    result.extend(left[i:])
    result.extend(right[j:])
    return result
```

## Merge sort: divide and conquer

Merging needs sorted piles. Where do they come from? Split the list in half, sort each half… how? With merge sort. A list with one item is sorted already, and that's the base case.

```python
comparisons = 0

def merge(left, right):
    global comparisons
    result, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        comparisons += 1
        if left[i] <= right[j]:
            result.append(left[i]); i += 1
        else:
            result.append(right[j]); j += 1
    return result + left[i:] + right[j:]

def merge_sort(items):
    if len(items) <= 1:
        return items[:]
    middle = len(items) // 2
    return merge(merge_sort(items[:middle]), merge_sort(items[middle:]))

print(merge_sort([38, 27, 43, 3, 9, 82, 10]))

for n in [1000, 2000, 4000]:
    comparisons = 0
    merge_sort([(i * 7919) % n for i in range(n)])     # a mixed-up list
    print(n, comparisons, "against", n * (n - 1) // 2)
```

```output
[3, 9, 10, 27, 38, 43, 82]
1000 8415 against 499500
2000 18126 against 1999000
4000 38577 against 7998000
```

Why so few? Look at the halving as layers:

```text
1 list  of 8        n steps to merge
2 lists of 4        n steps together
4 lists of 2        n steps together
8 lists of 1        nothing to do
```

Each layer costs about n steps, and there are log₂ n layers, because you can halve only that often. Together: **O(n log n)**.

Can it be done faster still? Not if you can only compare two items at a time. n items can stand in n! different orders, and each comparison has two possible answers, so `k` comparisons can tell apart at most 2ᵏ orders. You need 2ᵏ ≥ n!, and that works out to about n log₂ n. This is one of the rare cases in which we *know* that nobody will ever find a better way.

```check
Merge sort is O(n log n) for every input. What does it cost that selection sort doesn't?
- [ ] More comparisons on large lists :: The opposite: fewer than 10,000 instead of 500,000 for 1,000 items.
- [x] Extra memory for the merged lists: O(n) :: Right. Selection sort swaps inside the list it has. Merge sort needs a second place to put the results.
- [ ] It gets equal items out of order :: With `<=` in the merge, equal items keep their order. That's a strength of merge sort.
- [ ] It only works on numbers :: It only uses `<=`, so anything that can be compared works.
```

## Sorting in real code: keys

`sorted` is excellent. It finds stretches that are already in order and merges them, so it's O(n log n) at worst and O(n) on sorted data. Your job is to tell it what to sort **by**.

```python
people = [("Ada", 36), ("Ben", 25), ("cleo", 36), ("Dev", 19)]

print(sorted(people, key=lambda person: person[1]))
print(sorted(people, key=lambda person: person[0].lower()))
print(sorted(people, key=lambda person: (-person[1], person[0].lower())))
```

```output
[('Dev', 19), ('Ben', 25), ('Ada', 36), ('cleo', 36)]
[('Ada', 36), ('Ben', 25), ('cleo', 36), ('Dev', 19)]
[('Ada', 36), ('cleo', 36), ('Ben', 25), ('Dev', 19)]
```

The `key` function is called once for each item, and the keys are compared. A tuple sorts by its first part, then by the second when the first is equal. A minus sign turns a number around, so the third line sorts by age from old to young, and by name within the same age.

In the first line Ada comes before cleo, as in the original list. `sorted` is **stable**: items with equal keys keep their order. That's what the rule for equal items in your merge was for. It means you can sort twice: first by name, then by age, and within each age the names are still in order.

## Challenge: leaderboard

Write `leaderboard(results)`. Each result is a dict with a `name`, `points` and `seconds`. Return a list of strings such as `"1. Ada 90"`, ordered like this:

1. more points first
2. with equal points: fewer seconds first
3. if both are equal: by name, ignoring upper and lower case

Players with the same points **and** the same seconds share a place, and the place after them is skipped: 1, 2, 2, 4.

```challenge
def leaderboard(results):
    lines = []
    return lines
```

```hint
One `sorted` with one key does the ordering: a tuple with three parts. Which of them needs a minus sign?
---
`key=lambda r: (-r["points"], r["seconds"], r["name"].lower())`. Then go through the sorted list with `enumerate(…, start=1)`.
---
Keep `place` from the previous round. Only change it to the current number when points or seconds differ from the previous player's.
```

```test
def player(name, points, seconds):
    return {"name": name, "points": points, "seconds": seconds}
day = [player("ben", 70, 40), player("Ada", 90, 55), player("Cleo", 70, 40), player("Dev", 70, 31), player("Eve", 10, 5)]
assert leaderboard(day) == ["1. Ada 90", "2. Dev 70", "3. ben 70", "3. Cleo 70", "5. Eve 10"]
assert day[0]["name"] == "ben" and len(day) == 5
assert leaderboard([player("Zoe", 5, 1), player("al", 5, 1), player("Bo", 5, 1)]) == ["1. al 5", "1. Bo 5", "1. Zoe 5"]
assert leaderboard([player("a", 5, 2), player("b", 5, 1)]) == ["1. b 5", "2. a 5"]
assert leaderboard([player("a", 5, 2), player("b", 9, 2)]) == ["1. b 9", "2. a 5"]
assert leaderboard([]) == []
```

```solution
def leaderboard(results):
    ordered = sorted(results, key=lambda r: (-r["points"], r["seconds"], r["name"].lower()))
    lines = []
    place, previous = 0, None
    for number, result in enumerate(ordered, start=1):
        score = (result["points"], result["seconds"])
        if score != previous:
            place, previous = number, score
        lines.append(f"{place}. {result['name']} {result['points']}")
    return lines
```

Level 15 continues with quicksort, which sorts without a second list, and with a way to find the middle value without sorting at all.

**Common mistakes**

- `items = items.sort()`. The method sorts in place and returns `None`, so your list is gone. Use `sorted(items)` or `items.sort()` alone.
- Sorting numbers that are text: `"10" < "9"` is true. Convert first, or use `key=int`.
- Sorting inside a loop. If you sort again after each new item, you do n sorts. Collect first, or use a heap (level 13).

**Debug tip:** you can check any sort with two questions: is each item at most as large as the next, and does the result contain exactly the same items as the input? Try it with `Counter(before) == Counter(after)` on lists of random numbers.
