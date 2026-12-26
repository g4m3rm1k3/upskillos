---
series: dsa-python
level: 15
title: Quicksort, Quickselect & Stability
lang: python
---

# Quicksort, Quickselect & Stability

You need the *median* income of 10 million people: the one in the middle. Sorting all 10 million would do it. But you don't care who is 1st, 2nd or 3rd. Can you get to the middle without putting everything in order?

You can, and the trick also gives you quicksort, one of the most widely used sorting methods there is. Both rest on a single step: **split the items around one of them.**

## Partition

Choose an item, the *pivot*. Bring everything smaller to its left and everything else to its right. The pivot is then in its **final** place, for good. The two sides are still a mess, but no item ever has to change sides again.

```text
[7, 2, 9, 4, 1, 6]      pivot 6
[2, 4, 1,   6,   9, 7]      3 items are smaller, so 6 belongs at position 3
```

You know a way to do this in place, without a second list: the reader and writer from level 1. The writer marks the border behind the small items.

## Challenge: partition

Write `partition(items, low, high)` that splits the part of the list from `low` to `high` (**both** included) in place. The pivot is the last item of this part, `items[high]`.

Afterwards, everything smaller than the pivot is to its left, and everything else is to its right. Return the pivot's new position. Leave everything outside of `low` to `high` alone.

```challenge
def partition(items, low, high):
    pivot = items[high]
    return high
```

```hint
Start with `border = low`. Everything before `border` is known to be smaller than the pivot.
---
Go through the positions from `low` up to but not including `high`. If the item is smaller than the pivot, swap it with the one at `border`, and move `border` on by one.
---
At the end, swap the pivot itself (at `high`) with the item at `border`, and return `border`.
```

```test
def check(items, low, high):
    before, pivot = items[:], items[high]
    p = partition(items, low, high)
    return (items[p] == pivot and all(x < pivot for x in items[low:p]) and all(x >= pivot for x in items[p + 1:high + 1])
        and sorted(items[low:high + 1]) == sorted(before[low:high + 1]) and items[:low] == before[:low] and items[high + 1:] == before[high + 1:])
row = [7, 2, 9, 4, 1, 6]
assert partition(row, 0, 5) == 3 and row[3] == 6
assert check([7, 2, 9, 4, 1, 6], 0, 5) and check([5], 0, 0)
assert check([9, 8, 1, 7, 2, 5, 0], 1, 5)
assert check([3, 3, 3, 3], 0, 3) and check([1, 2, 3], 0, 2) and check([3, 2, 1], 0, 2)
assert "sort" not in partition.__code__.co_names and "sorted" not in partition.__code__.co_names
```

```solution
def partition(items, low, high):
    pivot = items[high]
    border = low
    for i in range(low, high):
        if items[i] < pivot:
            items[i], items[border] = items[border], items[i]
            border += 1
    items[high], items[border] = items[border], items[high]
    return border
```

## Quicksort

Split, then sort the two sides in the same way. That's all. No merging afterwards, because everything is already on its right side.

Here is an easy version with new lists, to look at the idea:

```python
def quicksort(items, depth=0):
    if len(items) <= 1:
        return items
    pivot = items[-1]
    small = [x for x in items[:-1] if x < pivot]
    rest = [x for x in items[:-1] if x >= pivot]
    print("  " * depth, small, pivot, rest)
    return quicksort(small, depth + 1) + [pivot] + quicksort(rest, depth + 1)

print(quicksort([7, 2, 9, 4, 1, 6]))
```

```output
 [2, 4, 1] 6 [7, 9]
   [] 1 [2, 4]
     [2] 4 []
   [7] 9 []
[1, 2, 4, 6, 7, 9]
```

If the pivot lands near the middle each time, the parts are halved, and there are about log n layers with n steps each: **O(n log n)**.

And if it doesn't? What happens with a list that's **already sorted**, if the pivot is always the last item?

```python
import random

def comparisons(items, choose):
    total = 0
    to_do = [items]
    while to_do:
        part = to_do.pop()
        if len(part) > 1:
            pivot = choose(part)
            total += len(part) - 1
            to_do.append([x for x in part if x < pivot])
            to_do.append([x for x in part if x > pivot])
    return total

random.seed(4)
tidy = list(range(1000))
print("last item as pivot:  ", comparisons(tidy, lambda part: part[-1]))
print("random item as pivot:", comparisons(tidy, random.choice))
```

```output
last item as pivot:   499500
random item as pivot: 10816
```

The last item of a sorted list is the largest. Nothing is halved, and only the pivot itself drops out: n − 1, n − 2, n − 3… That's O(n²), on the most harmless input there is.

A **random** pivot fixes it. No particular input is bad any more. You'd have to be unlucky again and again, and with a thousand items that practically never happens.

```check
Quicksort can take O(n²) in the worst case, and merge sort never does. Why is quicksort still so popular?
- [ ] Because it makes fewer comparisons than merge sort :: It usually makes a few more: about 1.4 n log₂ n on average.
- [x] Because it works in place and reads neighbouring memory in order, which is fast on real computers :: Right. It needs no second list, and with a random pivot the worst case is a theoretical worry. Many libraries also switch to another method if it goes badly.
- [ ] Because it keeps equal items in order :: It doesn't. The swaps over long distances mix them up.
- [ ] Because it's the only one that can sort text :: Any sort that compares items can do that.
```

## Challenge: quicksort in place

Write `quicksort(items)` that sorts the list itself and returns `None`, like `list.sort()`. Choose a **random** pivot, build no new lists of items, and don't use `sort` or `sorted`.

The last test has a sorted list and one with many equal values. Think about the second: if all the items are equal, "everything that isn't smaller" is *everything*, and nothing gets halved. The three regions from level 1 solve it: smaller, equal, larger. The equal ones are finished.

```challenge
import random

def quicksort(items):
    pass
```

```hint
Write an inner function `split(low, high)` that sorts one part. If `low >= high`, there's nothing to do. Choose `pivot = items[random.randint(low, high)]`.
---
Three regions, as in "sort tickets": `front, now, back = low, low, high`. While `now <= back`: smaller goes to the front (move `front` and `now`), larger goes to the back (move only `back`), equal stays (move `now`).
---
Afterwards the equal ones are at `front` to `back`. Sort what's left of them with `split(low, front - 1)`, and what's right of them with `split(back + 1, high)`.
```

```test
def after(items):
    result = quicksort(items)
    return items if result is None else "should return None"
assert after([7, 2, 9, 4, 1, 6]) == [1, 2, 4, 6, 7, 9]
assert after([]) == [] and after([1]) == [1] and after([2, 1]) == [1, 2]
assert after([3, 1, 3, 2, 1, 3]) == [1, 1, 2, 3, 3, 3]
assert not {"sort", "sorted"} & set(quicksort.__code__.co_names) and after(list("quick")) == list("cikqu")
class Counted(int):
    compared = 0
    def __lt__(self, other):
        Counted.compared += 1
        return int(self) < int(other)
    def __gt__(self, other):
        Counted.compared += 1
        return int(self) > int(other)
    def __le__(self, other):
        Counted.compared += 1
        return int(self) <= int(other)
    def __ge__(self, other):
        Counted.compared += 1
        return int(self) >= int(other)
assert after([Counted(n) for n in range(600)]) == list(range(600)) and Counted.compared < 40000
Counted.compared = 0
assert after([Counted(5) for n in range(600)]) == [5] * 600 and Counted.compared < 10000
```

```solution
import random

def quicksort(items):
    def split(low, high):
        if low >= high:
            return
        pivot = items[random.randint(low, high)]
        front, now, back = low, low, high
        while now <= back:
            if items[now] < pivot:
                items[now], items[front] = items[front], items[now]
                front += 1
                now += 1
            elif items[now] > pivot:
                items[now], items[back] = items[back], items[now]
                back -= 1
            else:
                now += 1
        split(low, front - 1)
        split(back + 1, high)

    split(0, len(items) - 1)
```

## Quickselect: only follow the side that matters

Back to the median. After one partition, you know the pivot's final position. Is the position you're looking for further left? Then forget the right side completely. That is binary search in a mess.

How much work is it, if the parts are roughly halved?

```text
n + n/2 + n/4 + n/8 + …  <  2n
```

So it's **O(n)** on average. Sorting has to follow both sides, and that's where the factor log n comes from.

```check
You're looking for the item at position 2 of the sorted order in `[7, 2, 9, 4, 1, 6]` (counting from 0). The first pivot is 6, and it lands at position 3. What's next?
- [ ] Go on in the right part, `[9, 7]` :: Those are the items for positions 4 and 5. Position 2 is on the left.
- [x] Go on in the left part, `[2, 4, 1]`, still looking for position 2 :: Right. If you keep working in the same list, the position stays the same. Only if you cut out new lists do you have to subtract when you go right.
- [ ] The answer is 6 :: 6 belongs to position 3.
- [ ] Sort the left part :: That would give the right answer, but it's more work than needed. One more partition will do.
```

## Challenge: k-th smallest

Write `kth_smallest(items, k)`. It returns the item that would be at position `k` (from 0) if the list were sorted. Raise `IndexError("no item 9")` if there's no such position. The given list must stay as it was. Make a copy and work in it. O(n) on average: the test counts comparisons.

```challenge
import random

def kth_smallest(items, k):
    pass
```

```hint
Take the splitting loop from quicksort. After it, the equal ones are at `front` to `back`. There are three cases for `k`.
---
`k < front`: go on with `high = front - 1`. `k > back`: go on with `low = back + 1`. Otherwise `k` is among the equal ones, and the answer is the pivot.
---
No recursion needed: put it all in a `while True:` that changes `low` and `high`.
```

```test
row = [7, 2, 9, 4, 1, 6]
assert [kth_smallest(row, k) for k in range(6)] == [1, 2, 4, 6, 7, 9]
assert row == [7, 2, 9, 4, 1, 6]
assert kth_smallest([5, 5, 1, 5], 2) == 5 and kth_smallest([8], 0) == 8
assert error_from(kth_smallest, row, 9) == "IndexError: no item 9" and error_from(kth_smallest, row, -1) == "IndexError: no item -1"
class Counted(int):
    compared = 0
for name in ("__lt__", "__gt__", "__le__", "__ge__"):
    def method(self, other, plain=getattr(int, name)):
        Counted.compared += 1
        return plain(self, other)
    setattr(Counted, name, method)
assert all(kth_smallest([Counted(n * 3001 % 8000) for n in range(8000)], 4000) == 4000 for _ in range(5)) and Counted.compared < 5 * 8000 * 9
```

```solution
import random

def kth_smallest(items, k):
    if not 0 <= k < len(items):
        raise IndexError(f"no item {k}")
    items = items[:]
    low, high = 0, len(items) - 1
    while True:
        pivot = items[random.randint(low, high)]
        front, now, back = low, low, high
        while now <= back:
            if items[now] < pivot:
                items[now], items[front] = items[front], items[now]
                front += 1
                now += 1
            elif items[now] > pivot:
                items[now], items[back] = items[back], items[now]
                back -= 1
            else:
                now += 1
        if k < front:
            high = front - 1
        elif k > back:
            low = back + 1
        else:
            return pivot
```

## Stable or not

A sort is *stable* if items with equal keys keep their order. Merge sort and Python's `sorted` are stable. Quicksort isn't: a swap can carry an item past an equal one.

When does it matter? When the items have more to them than the key. If you've sorted your mail by date and then sort it by sender, you expect each sender's mails to still be in order of date.

## Sorting without comparing

Level 8 showed that nobody can sort with fewer than about n log n *comparisons*. But what if you don't compare at all? If the keys are small whole numbers, such as grades from 1 to 6 or ages, you can **count** them.

```python
grades = [3, 1, 2, 3, 1, 3]

counts = [0] * 4
for grade in grades:
    counts[grade] += 1
print("how many of each:", counts)

starts, total = [], 0
for count in counts:
    starts.append(total)
    total += count
print("first place for each:", starts)
```

```output
how many of each: [0, 2, 1, 3]
first place for each: [0, 0, 2, 3]
```

There's no 0, there are two 1s, one 2 and three 3s. So the 1s begin at place 0, the 2s at place 2, and the 3s at place 3. (Those are the prefix sums from level 11.) Now each item can go straight to its place. This is *counting sort*: O(n + m) for keys from 0 to m.

## Challenge: counting sort

Write `counting_sort(items, key, largest)` that returns a new list, sorted by `key(item)`. The keys are whole numbers from 0 to `largest`. The sort must be **stable**, and must not compare items or keys with each other.

```challenge
def counting_sort(items, key, largest):
    pass
```

```hint
Three passes: count the keys, work out the first place for each key, put every item in its place.
---
`result = [None] * len(items)`. For each item, in the original order: `place = starts[key(item)]`, put it there, and move `starts[key(item)]` on by one.
---
Stability comes for free, if you go through the items from front to back and the places fill up from front to back as well.
```

```test
people = [("Ann", 3), ("Bo", 1), ("Cy", 3), ("Di", 0), ("Ed", 1), ("Flo", 3)]
assert counting_sort(people, lambda p: p[1], 3) == [("Di", 0), ("Bo", 1), ("Ed", 1), ("Ann", 3), ("Cy", 3), ("Flo", 3)]
assert people[0] == ("Ann", 3) and counting_sort([], len, 5) == []
assert counting_sort(["ccc", "a", "bb", "dd", ""], len, 3) == ["", "a", "bb", "dd", "ccc"]
assert counting_sort([4, 0, 4, 2], lambda n: n, 9) == [0, 2, 4, 4]
assert not {"sort", "sorted"} & set(counting_sort.__code__.co_names)
```

```solution
def counting_sort(items, key, largest):
    counts = [0] * (largest + 1)
    for item in items:
        counts[key(item)] += 1
    starts, total = [], 0
    for count in counts:
        starts.append(total)
        total += count
    result = [None] * len(items)
    for item in items:
        place = key(item)
        result[starts[place]] = item
        starts[place] += 1
    return result
```

## All the sorts at a glance

| | average | worst | extra memory | stable |
|---|---|---|---|---|
| insertion sort | O(n²) | O(n²), O(n) if nearly sorted | O(1) | yes |
| merge sort | O(n log n) | O(n log n) | O(n) | yes |
| quicksort | O(n log n) | O(n²) | O(log n) for the calls | no |
| heapsort | O(n log n) | O(n log n) | O(1) | no |
| counting sort | O(n + m) | O(n + m) | O(n + m) | yes |
| `sorted` in Python | O(n log n) | O(n log n) | O(n) | yes |

**Common mistakes**

- Always taking the first or last item as the pivot. Sorted data is common.
- Including the pivot in one of the recursive calls. If nothing drops out, the recursion never ends.
- Using counting sort for keys with a huge range. Sorting five numbers up to a billion would need a billion counters.

**Debug tip:** after each partition, print `items[low:front]`, the equal ones, and `items[back + 1:high + 1]`. If one item is on the wrong side, you know the step that put it there.
