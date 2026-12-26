---
series: dsa-python
level: 13
title: Heaps & Priority Queues
lang: python
---

# Heaps & Priority Queues

An emergency room doesn't treat people in the order they arrive. The most urgent one comes next, and new patients keep coming in. Which structure fits?

- A **sorted list** gives the most urgent at once, but each new arrival has to be slid into place: O(n).
- An **unsorted list** takes new arrivals at once, but finding the most urgent means looking at everybody: O(n).

We only ever need the *next* one, so sorting everybody is more order than we need. A *heap* keeps just enough order: both operations take O(log n).

## Just enough order

A heap is a binary tree with one rule: **no parent is bigger than its children.** So the smallest item is always at the top. Between brothers and sisters there's no rule at all.

```text
              2
           /     \
          5       3
        /   \    / \
       9     6  8   4
```

The tree is filled level by level from the left, without gaps. Then it doesn't need nodes and references. A plain list will do, read from top to bottom:

```python
heap = [2, 5, 3, 9, 6, 8, 4]

for i, value in enumerate(heap):
    children = heap[2 * i + 1:2 * i + 3]
    print(f"position {i}: {value}, children {children}, parent at {(i - 1) // 2 if i else '-'}")
```

```output
position 0: 2, children [5, 3], parent at -
position 1: 5, children [9, 6], parent at 0
position 2: 3, children [8, 4], parent at 0
position 3: 9, children [], parent at 1
position 4: 6, children [], parent at 1
position 5: 8, children [], parent at 2
position 6: 4, children [], parent at 2
```

These are the three formulas: the children of `i` are at `2i + 1` and `2i + 2`, and the parent is at `(i − 1) // 2`. And because there are no gaps, a heap with a million items is only 20 levels high.

```check
Which of these lists is a valid heap?
- [ ] `[1, 4, 2, 3, 5]` :: Position 1 holds 4, and its children are at 3 and 4: the values 3 and 5. The 3 is smaller than its parent.
- [x] `[1, 3, 2, 7, 4]` :: Right. 1 is above 3 and 2, and 3 is above 7 and 4. That 2 comes after 3 doesn't matter.
- [ ] `[2, 1, 3]` :: The 1 is smaller than its parent 2.
- [ ] Only a sorted list is a valid heap :: Every sorted list is a heap, but most heaps aren't sorted. That's the "just enough".
```

## Adding: up

Put the new item in the next free place, at the end of the list. It may be too small for that place. While it's smaller than its parent, swap the two.

```python
def push(heap, value):
    heap.append(value)
    i = len(heap) - 1
    print(heap)
    while i > 0 and heap[i] < heap[(i - 1) // 2]:
        parent = (i - 1) // 2
        heap[i], heap[parent] = heap[parent], heap[i]
        i = parent
        print(heap)

push([2, 5, 3, 9, 6, 8, 4], 1)
```

```output
[2, 5, 3, 9, 6, 8, 4, 1]
[2, 5, 3, 1, 6, 8, 4, 9]
[2, 1, 3, 5, 6, 8, 4, 9]
[1, 2, 3, 5, 6, 8, 4, 9]
```

The new 1 climbed from the bottom to the top in 3 swaps. It can't be more than the height of the tree: O(log n).

## Taking: down

The smallest is at the top. If you take it out, there's a hole. Move the **last** item of the list there, so that the tree has no gaps. It's most likely too big for the top, so let it sink: swap it with its **smaller** child, as long as that child is smaller than it is.

Why the smaller child? The one that goes up becomes the parent of the other one. Only the smaller of the two may do that.

## Challenge: min heap

Write the class `MinHeap`, on a plain list and without `heapq` or sorting:

- `push(value)` adds a value
- `pop()` removes and returns the smallest. If the heap is empty, it raises `IndexError("empty heap")`
- `len(heap)` is the number of items

```challenge
class MinHeap:
    def __init__(self):
        self.items = []

    def __len__(self):
        return len(self.items)

    def push(self, value):
        self.items.append(value)

    def pop(self):
        if not self.items:
            raise IndexError("empty heap")
        return self.items.pop()
```

```hint
`push` is the function from the lesson, with `self.items` as the heap.
---
In `pop`: remember `top = items[0]`, take the last one off with `last = items.pop()`, and if there's still something in the list, put `items[0] = last` and let it sink from position 0.
---
Sinking: `child = 2 * i + 1`. Stop if there's no child. If there is a right child and it's smaller, take `child + 1`. If `items[child]` isn't smaller than `items[i]`, stop. Otherwise swap, and go on from `child`.
```

```test
def is_heap(items):
    return all(items[(i - 1) // 2] <= items[i] for i in range(1, len(items)))
heap = MinHeap()
for value in [5, 9, 2, 7, 2, 8, 1, 6]:
    heap.push(value)
assert is_heap(heap.items) and len(heap) == 8 and heap.items[0] == 1
assert [heap.pop() for _ in range(3)] == [1, 2, 2] and is_heap(heap.items)
heap.push(0)
assert [heap.pop() for _ in range(len(heap))] == [0, 5, 6, 7, 8, 9]
assert error_from(heap.pop) == "IndexError: empty heap"
class Counted(int):
    compared = 0
    def __lt__(self, other):
        Counted.compared += 1
        return int(self) < int(other)
    def __gt__(self, other):
        Counted.compared += 1
        return int(self) > int(other)
big = MinHeap()
for n in range(500):
    big.push(Counted(n * 7 % 500))
assert [big.pop() for _ in range(500)] == list(range(500)) and 500 < Counted.compared < 15000
```

```solution
class MinHeap:
    def __init__(self):
        self.items = []

    def __len__(self):
        return len(self.items)

    def push(self, value):
        items = self.items
        items.append(value)
        i = len(items) - 1
        while i > 0:
            parent = (i - 1) // 2
            if not items[i] < items[parent]:
                break
            items[i], items[parent] = items[parent], items[i]
            i = parent

    def pop(self):
        items = self.items
        if not items:
            raise IndexError("empty heap")
        top = items[0]
        last = items.pop()
        if items:
            items[0] = last
            i = 0
            while True:
                child = 2 * i + 1
                if child >= len(items):
                    break
                if child + 1 < len(items) and items[child + 1] < items[child]:
                    child += 1
                if not items[child] < items[i]:
                    break
                items[i], items[child] = items[child], items[i]
                i = child
        return top
```

If you push n items and pop them all again, they come out sorted, in O(n log n). This is called *heapsort*.

## In real code: heapq

The standard library has the same thing for ordinary lists. The module is called `heapq`.

```python
import heapq

waiting = []
heapq.heappush(waiting, (3, "sprained ankle"))
heapq.heappush(waiting, (1, "chest pain"))
heapq.heappush(waiting, (2, "broken arm"))

print(waiting[0])                 # look without taking
while waiting:
    urgency, what = heapq.heappop(waiting)
    print(urgency, what)

numbers = [9, 4, 7, 1, 8]
heapq.heapify(numbers)            # turns a list into a heap, in O(n)
print(numbers[0])
```

```output
(1, 'chest pain')
1 chest pain
2 broken arm
3 sprained ankle
1
```

The pairs are compared like all tuples: first by urgency, then by the second part. That can go wrong in two ways. Two patients with the same urgency are ordered by the alphabet, and not by arrival. And if the second part is a dict or an object, Python can't compare it and stops with an error. The cure for both is a counter in the middle: `(urgency, number, patient)`. No two numbers are equal, so the third part is never looked at.

`heapq` only knows smallest first. For largest first, push `-urgency`.

```check
You have 10 million log entries and want the 5 slowest requests. What is the best plan?
- [ ] Sort everything and take the last 5 :: It works, but it keeps 10 million entries in memory and sorts them all, for the sake of five.
- [ ] Search for the maximum five times :: Only 50 million steps, but the whole list has to stay in memory, and with 500 instead of 5 it gets slow.
- [x] Go through once, with a heap that never holds more than 5 entries :: Right. At the top is the smallest of the five best. A new entry only has to be compared with that one, and most are dismissed at once. It also works for a stream that never ends.
- [ ] Put all 10 million in a heap and take out 5 :: Quicker than sorting, but you still keep all 10 million.
```

## Challenge: top k

Write `top_k(stream, k, key)` that returns the `k` items with the largest `key(item)`, the largest first. Items with equal keys come in the order in which they arrived, and if there isn't room for all of them, the ones that came earlier stay.

`stream` can be a generator, so you can go through it only once. Never hold more than `k + 1` items. Items may be things that can't be compared, such as dicts. `k` is at least 1.

```challenge
import heapq

def top_k(stream, k, key):
    pass
```

```hint
Keep a heap in which the *weakest* of the chosen ones is at the top, ready to be thrown out. Which tuple do you push?
---
The weakest has the smallest key, and among equal keys it's the one that arrived **last**. With `(key(item), -number, item)`, that is the smallest tuple. `-number` is always different, so the items are never compared.
---
For each item: push it, and if the heap now holds more than `k`, pop once. At the end, `sorted(heap, reverse=True)` gives the largest first, and equal keys in the order of arrival.
```

```test
def requests():
    for name, ms in [("a", 30), ("b", 90), ("c", 10), ("d", 90), ("e", 40), ("f", 90)]:
        yield {"name": name, "ms": ms}
def names(k):
    return "".join(r["name"] for r in top_k(requests(), k, key=lambda r: r["ms"]))
assert names(1) == "b"
assert names(2) == "bd"
assert names(4) == "bdfe" and names(9) == "bdfeac"
assert top_k([], 3, key=abs) == [] and top_k([3, -5, 4], 2, key=abs) == [-5, 4]
class Item:
    alive = most = 0
    def __init__(self, n):
        self.n = n
        Item.alive += 1
        Item.most = max(Item.most, Item.alive)
    def __del__(self):
        Item.alive -= 1
assert [i.n for i in top_k((Item(n * 37 % 1000) for n in range(1000)), 3, key=lambda i: i.n)] == [999, 998, 997] and Item.most < 15
```

```solution
import heapq

def top_k(stream, k, key):
    heap = []
    for number, item in enumerate(stream):
        heapq.heappush(heap, (key(item), -number, item))
        if len(heap) > k:
            heapq.heappop(heap)
    return [item for _, _, item in sorted(heap, reverse=True)]
```

## Two heaps, back to back

Prices come in one by one, and you want the *median* at each moment: the value in the middle, with half the prices below and half above. Sorting again after each price is wasteful.

You only need to know what's **next to the middle**. So keep two halves:

```text
   low half                    high half
   (largest at the top)        (smallest at the top)
   1  3  4  [6]     |     [7]  9  12
             the median is between the two tops
```

Each half shows you the one item you need. For the low half, you want the largest on top, so store the numbers with a minus sign. After each new price, move one item over if one of the halves has become too big.

## Challenge: running median

Write a class `RunningMedian`:

- `add(number)` takes a new number, in O(log n)
- `median()` returns the middle value. With an even number of values, it's the average of the two in the middle. With no values, it returns `None`.

```challenge
import heapq

class RunningMedian:
    def __init__(self):
        self.low = []       # the smaller half, stored as negative numbers
        self.high = []      # the larger half

    def add(self, number):
        pass

    def median(self):
        pass
```

```hint
Decide on one rule: `low` holds as many as `high`, or one more. Then for an odd count the median is the top of `low`.
---
A new number has to end up on the right side. A neat way: push it into `low`, then move the largest of `low` over to `high`. Now everything in `high` is at least as large as everything in `low`.
---
After that, `high` may be too big: if `len(high) > len(low)`, move its smallest back to `low`. Mind the minus sign each time something goes into or comes out of `low`.
```

```test
feed = RunningMedian()
assert feed.median() == None
seen = []
for price in [5, 15, 1, 3, 8, 8, -2]:
    feed.add(price)
    seen.append(feed.median())
assert seen == [5, 10, 5, 4, 5, 6.5, 5]
down = RunningMedian()
for price in range(100, 0, -1):
    down.add(price)
assert down.median() == 50.5
assert sorted([len(down.low), len(down.high)]) == [50, 50]
assert max(-n for n in down.low) <= min(down.high) and down.median() == 50.5
```

```solution
import heapq

class RunningMedian:
    def __init__(self):
        self.low = []       # the smaller half, stored as negative numbers
        self.high = []      # the larger half

    def add(self, number):
        heapq.heappush(self.low, -number)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):
        if not self.low:
            return None
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (self.high[0] - self.low[0]) / 2
```

## When to reach for a heap

- You keep needing the smallest (or largest), and new items arrive in between: schedulers, event simulations, Dijkstra's algorithm (level 17).
- You want the top k of something big.
- You merge many sorted lists: put the first item of each in a heap.

If nothing new arrives in between, sort once instead. And a heap can't find any *other* item quickly: searching for a given value is O(n).

**Common mistakes**

- Thinking the list behind a heap is sorted. Only `heap[0]` is certain.
- Changing an item that's already in the heap. Its place is then wrong, and nobody notices. Push a new entry, and ignore the old one when it comes out.
- Using `heap.pop()` instead of `heapq.heappop(heap)`. That takes the last item of the list, not the smallest.

**Debug tip:** one line checks the whole rule: `all(heap[(i - 1) // 2] <= heap[i] for i in range(1, len(heap)))`. Call it after each push and pop while you're searching for a bug, and you'll find the exact operation that breaks the order.
