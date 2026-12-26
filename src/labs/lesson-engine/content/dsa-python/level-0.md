---
series: dsa-python
level: 0
title: Lists & Indexing
lang: python
---

# Lists & Indexing

You have a program that works. Then the list it reads grows from 100 names to 100,000, and it freezes. Nothing in the code changed. What went wrong?

Almost always, some innocent-looking line does far more work than it seems to. This course teaches you to see that work before it hurts, and to pick a structure that avoids it. We start with the structure you already use every day: the list.

You need to know Python functions, loops, lists and dictionaries. Everything else is built here.

## What a list really is

A Python list is a row of numbered boxes, side by side in memory. Each box holds a reference: the address of a value stored somewhere else.

The boxes are all the same size, so finding box number `i` takes one small calculation:

```text
address of box i  =  address of box 0  +  i × size of one box
```

It doesn't matter if `i` is 3 or 3 million. No box is searched, so reading `items[i]` costs the same in a small list and in a huge one.

Negative numbers count from the end. `items[-1]` is the last box, because Python adds the length for you.

```python
queue = ["Ada", "Ben", "Cleo", "Dev"]

print(queue[0])
print(queue[-1])
print(queue[len(queue) - 1])
print(queue[1:3])
```

```output
Ada
Dev
Dev
['Ben', 'Cleo']
```

The slice `queue[1:3]` starts at box 1 and stops *before* box 3. So `items[a:b]` always has `b - a` items (when both are inside the list), and `items[:k] + items[k:]` gives back the whole list, with nothing lost or doubled.

## Count the steps

We could time our code with a clock, but the answer would change with the computer. Instead, count the steps and ask one question: **when the list gets bigger, how does the number of steps grow?**

Putting something at the front of a list looks as cheap as putting it at the end. Let's count how many boxes have to change.

```python
def append_moves(n):
    return 0              # the end is free: nothing has to move

def insert_front_moves(n):
    return n              # every item shifts one box to the right

for n in [10, 1000, 100000]:
    print(n, append_moves(n), insert_front_moves(n))
```

```output
10 0 10
1000 0 1000
100000 0 100000
```

One insert at the front of 100,000 items moves 100,000 references. Do that inside a loop that builds the list, and the moves add up: 0 + 1 + 2 + … That sum is about n²/2.

```python
def total_moves(n):
    moves = 0
    for size in range(n):
        moves += size     # the list already has `size` items when we insert
    return moves

for n in [100, 200, 400]:
    print(n, total_moves(n))
```

```output
100 4950
200 19900
400 79800
```

Look at the pattern: **twice the items, four times the work.** That is how a program that was fine with 100 names freezes with 100,000.

## Big-O: a name for the pattern

Big-O notation names how the work grows, and throws away details that depend on the machine.

| Name | Say it | Double the data and the work… | Example |
|---|---|---|---|
| O(1) | constant | stays the same | `items[i]`, `items.append(x)` |
| O(log n) | logarithmic | grows by one step | binary search (level 6) |
| O(n) | linear | doubles | `x in items`, `items.insert(0, x)` |
| O(n log n) | — | a little more than doubles | `sorted(items)` |
| O(n²) | quadratic | grows four times | a loop over the list inside a loop over the list |

To find the Big-O of some code, count the steps for `n` items, keep the part that grows fastest, and drop the number in front of it. `3n² + 10n + 7` is O(n²): with a million items, `n²` is so much bigger that the rest doesn't show.

```check
What is the Big-O of this code, for a list of n names?
`for name in names: if name in banned: print(name)` where `banned` is a list that is also about n long.
- [ ] O(n), because there is one `for` loop :: `name in banned` hides a second loop. For a list, `in` looks at the items one by one.
- [x] O(n²), because `in` walks through `banned` for every name :: Right. n names, up to n comparisons for each. Hidden loops like this are the most common cause of slow programs.
- [ ] O(1), because `in` is one operation :: It is one word in Python, but it does up to n comparisons on a list.
- [ ] O(2n), because two lists are read :: Reading two lists one after the other would be 2n, which we write as O(n). Here the second is read again for every item of the first.
```

## Challenge: rotate left

A screen shows a row of photos. When the viewer presses the arrow, the first `k` photos move to the end.

Write `rotate_left(items, k)` that returns a **new** list with the first `k` items moved to the end. The original must not change. `k` may be bigger than the list: rotating 5 photos by 7 is the same as rotating by 2. The list may be empty.

```challenge
def rotate_left(items, k):
    pass
```

```hint
Cut the list in two at position `k`. Which piece should come first in the answer?
---
`items[k:] + items[:k]` works when `k` is smaller than the length. For a bigger `k`, only the remainder matters: `k % len(items)`.
---
`k % 0` is an error, so deal with the empty list first: `if not items: return []`.
```

```test
photos = [1, 2, 3, 4, 5]
assert rotate_left(photos, 2) == [3, 4, 5, 1, 2]
assert rotate_left(photos, 0) == [1, 2, 3, 4, 5]
assert rotate_left(photos, 7) == [3, 4, 5, 1, 2]
assert rotate_left([], 3) == []
assert photos == [1, 2, 3, 4, 5]
assert rotate_left(photos, 5) is not photos
```

```solution
def rotate_left(items, k):
    if not items:
        return []
    k = k % len(items)
    return items[k:] + items[:k]
```

## Two names, one list

A variable doesn't hold a list. It holds a reference to one. So `b = a` gives the same list a second name, and a change through one name is seen through the other.

```python
def add_guest(guests, name):
    guests.append(name)       # changes the caller's list

def with_guest(guests, name):
    return guests + [name]    # builds a new list

party = ["Ada"]
same = party
add_guest(party, "Ben")
bigger = with_guest(party, "Cleo")

print(same)
print(party)
print(bigger)
```

```output
['Ada', 'Ben']
['Ada', 'Ben']
['Ada', 'Ben', 'Cleo']
```

Both styles are fine, if the reader can tell which one they are using. A common habit in Python: a function that changes its argument returns `None` (like `list.sort()`), and a function that returns a list leaves its argument alone (like `sorted()`).

Slicing copies. `items[:]` is a new list, and it costs O(n), because every reference is copied.

## The trap: changing a list while you loop over it

```python
scores = [0, 0, 5, 0, 7]
for score in scores:
    if score == 0:
        scores.remove(score)

print(scores)
```

```output
[5, 0, 7]
```

A zero survived. The `for` loop keeps a position. When you remove an item, everything after it shifts left, and the next item slides into a position the loop has already passed. Build a new list instead: `[s for s in scores if s != 0]`. It is correct, and it is O(n). The version above is O(n²) as well as wrong, because every `remove` searches and then shifts.

## Challenge: remove duplicates preserving order

A log contains the same message many times. Write `dedupe(items)` that returns a new list with each value once, in the order it first appeared.

Asking `value in result` on a list walks the whole list. A `set` answers the same question in one step (level 2 shows how). The last test counts comparisons, so it can tell which one you used.

```challenge
def dedupe(items):
    result = []
    return result
```

```hint
You need two things: the result list, which keeps the order, and something that quickly answers "have I seen this?".
---
Start with `seen = set()`. For each item: if it isn't in `seen`, add it to `seen` and append it to `result`.
---
`list(set(items))` removes duplicates too, but it loses the order.
```

```test
class Message:
    compared = 0
    def __init__(self, n):
        self.n = n
    def __hash__(self):
        return self.n
    def __eq__(self, other):
        Message.compared += 1
        return self.n == other.n
assert dedupe([3, 1, 3, 2, 1]) == [3, 1, 2]
assert dedupe(["b", "a", "b"]) == ["b", "a"]
assert dedupe([]) == []
assert dedupe([7, 7, 7]) == [7]
many = dedupe([Message(n) for n in range(300)])
assert len(many) == 300 and Message.compared < 1000
```

```solution
def dedupe(items):
    seen = set()
    result = []
    for item in items:
        if item not in seen:
            seen.add(item)
            result.append(item)
    return result
```

## How can append be cheap?

The boxes sit side by side. What happens when the row is full and you append one more? Python has to find a bigger row somewhere else and copy every reference across. That is O(n). So why do we call `append` O(1)?

Because it asks for **more room than it needs**. The copy is expensive, but it buys many free appends. Let's compare two ways of growing.

```python
def copies_made(n, next_capacity):
    capacity, copies = 1, 0
    for size in range(n):
        if size == capacity:             # full: move to a bigger row
            copies += size
            capacity = next_capacity(capacity)
    return copies

for n in [1000, 2000, 4000]:
    one_more = copies_made(n, lambda c: c + 1)
    double = copies_made(n, lambda c: c * 2)
    print(n, one_more, double)
```

```output
1000 499500 1023
2000 1999000 2047
4000 7998000 4095
```

Growing by one box at a time copies about n²/2 references. Doubling copies fewer than 2n in total, so **less than 2 copies per append, on average**. We call that *amortised* O(1): one append in a while is slow, but the cost spread over all of them is constant.

(Python grows by about one eighth instead of doubling. The size of the factor doesn't matter for the Big-O. What matters is that it's a share of the length and not a fixed number.)

## Challenge: growing row

Build the list yourself. You get a fixed row of boxes, `[None] * capacity`, and you may not call `append`, `insert` or `+` on it.

Write a class `GrowingRow`:

- it starts with capacity 1 and no items
- `add(value)` puts a value in the next free box. If the row is full, first make a row twice as big and copy the items over
- `get(i)` returns item `i`, and raises `IndexError("no item 7")` when there is no item `i`. Negative numbers don't need to work: they are "no item" too
- `len(row)` gives the number of items, and `row.copies` counts how many items have been copied

```challenge
class GrowingRow:
    def __init__(self):
        self.capacity = 1
        self.boxes = [None] * self.capacity
        self.size = 0
        self.copies = 0

    def __len__(self):
        return self.size

    def add(self, value):
        pass

    def get(self, i):
        pass
```

```hint
The next free box is always number `self.size`. After you fill it, `self.size` grows by one.
---
When `self.size == self.capacity`: double the capacity, make a new row of that length, copy item by item with a loop (adding 1 to `self.copies` each time), then point `self.boxes` at the new row.
---
In `get`, don't rely on the row's own error. Boxes past `size` exist but are empty, so check `if not 0 <= i < self.size:`.
```

```test
row = GrowingRow()
for n in range(9):
    row.add(n * 10)
assert [row.get(i) for i in range(len(row))] == [0, 10, 20, 30, 40, 50, 60, 70, 80]
assert (len(row), row.capacity) == (9, 16)
assert row.copies == 15
assert error_from(row.get, 9) == "IndexError: no item 9"
assert error_from(row.get, -1) == "IndexError: no item -1"
```

```solution
class GrowingRow:
    def __init__(self):
        self.capacity = 1
        self.boxes = [None] * self.capacity
        self.size = 0
        self.copies = 0

    def __len__(self):
        return self.size

    def add(self, value):
        if self.size == self.capacity:
            self.capacity *= 2
            bigger = [None] * self.capacity
            for i in range(self.size):
                bigger[i] = self.boxes[i]
                self.copies += 1
            self.boxes = bigger
        self.boxes[self.size] = value
        self.size += 1

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(f"no item {i}")
        return self.boxes[i]
```

## What to remember

- Reading or writing `items[i]`, `append` and `pop()` at the end are O(1).
- `insert(0, x)`, `pop(0)`, `x in items`, `remove` and slicing (by the length of the slice) are O(n).
- An O(n) operation inside a loop over n items is O(n²). Doubling the data makes it four times slower.

```check
A program reads a million lines and must end up with them in reverse order. Which plan is best?
- [ ] `lines.insert(0, line)` for every line :: Each insert shifts everything already there: about 500 billion moves.
- [x] `lines.append(line)` for every line, then `lines.reverse()` once at the end :: Right. A million cheap appends plus one O(n) pass.
- [ ] `lines = [line] + lines` for every line :: This builds a whole new list each time, so it is O(n²) as well.
- [ ] They all do the same work, because the result is the same :: The results match, but the work grows as n² in two of them and as n in one.
```

**Common mistakes**

- Forgetting that `b = a` doesn't copy. Use `a[:]` or `list(a)` when you need your own copy.
- Being off by one: the last index is `len(items) - 1`, and a slice stops before its end.
- Calling `k % len(items)` without asking what happens when the list is empty.

**Debug tip:** when code gives wrong answers near the ends of a list, run it by hand on lists with 0, 1 and 2 items. Most index bugs show up there.
