---
series: dsa-python
level: 4
title: Queues & Deques
lang: python
---

# Queues & Deques

Three people send a document to the printer. The one who sent it first gets it first. Anything else would feel unfair, and somebody might wait forever.

First in, first out: FIFO. That's a *queue*. New items join at the back, and the next one is taken from the front. Queues are everywhere that work arrives faster than it can be done: printers, web servers, message systems, the keys you press while a program is busy.

## Why a list is a bad queue

`append` at the back is cheap. But `pop(0)` at the front leaves an empty box, and every other item has to shift left to fill it. Let's count those shifts for a queue that is emptied completely:

```python
def shifts_to_empty(n):
    shifts = 0
    waiting = n
    while waiting:
        waiting -= 1          # take the first one out…
        shifts += waiting     # …and all the others move up
    return shifts

for n in [1000, 2000, 4000]:
    print(n, shifts_to_empty(n))
```

```output
1000 499500
2000 1999000
4000 7998000
```

Twice the items, four times the shifts: O(n²) to empty a queue. The standard library has a structure that is quick at **both** ends. It is called `deque` (say "deck"), short for *double-ended queue*.

```python
from collections import deque

jobs = deque(["report", "photo"])
jobs.append("ticket")             # join at the back
print(jobs.popleft())             # take from the front
jobs.appendleft("URGENT")         # jump the queue
print(jobs)
print(jobs[0], jobs[-1], len(jobs))
```

```output
report
deque(['URGENT', 'photo', 'ticket'])
URGENT ticket 3
```

Inside, a deque is a chain of small blocks, each with room for a number of items, and it knows where both ends are. Adding or removing at either end touches one block: O(1). The price is that reaching the *middle*, `jobs[50000]`, means walking along the blocks: O(n). A list is the opposite: quick anywhere in the middle, slow at the front.

```check
A chat program keeps the messages of a room. It adds new ones at the end, deletes the oldest when there are more than 10,000, and shows the message at any position the user scrolls to. What fits best?
- [ ] A list, using `pop(0)` to delete the oldest :: Reading any position is quick, but every new message now shifts 10,000 references.
- [ ] A deque, because it's quick at both ends :: Adding and deleting are quick, but jumping to a message in the middle walks along the blocks.
- [x] A fixed row of 10,000 boxes in which the newest overwrites the oldest :: Right. Adding, dropping the oldest and reading any position are all O(1). You build this *ring buffer* below.
- [ ] A set :: A set has no order, and it would drop messages with the same text.
```

## Challenge: rotate queue

A game deals with players in turn. Write `rotate_queue(q, k)` that returns a **new** deque in which the last `k` players have moved to the front, in the same order. `deque([1, 2, 3, 4, 5])` by 2 gives `deque([4, 5, 1, 2, 3])`.

`k` may be bigger than the queue, and the queue may be empty. Don't change `q`, and don't use the ready-made `rotate` method: the point is to do it with `pop`, `popleft`, `append` and `appendleft`.

```challenge
from collections import deque

def rotate_queue(q, k):
    pass
```

```hint
Start with a copy: `result = deque(q)`.
---
Moving one player from the back to the front is `result.appendleft(result.pop())`. How often do you need it?
---
`k % len(result)` times. An empty queue has to return before that, because `k % 0` is an error.
```

```test
players = deque([1, 2, 3, 4, 5])
assert rotate_queue(players, 2) == deque([4, 5, 1, 2, 3])
assert rotate_queue(players, 11) == deque([5, 1, 2, 3, 4])
assert rotate_queue(players, 5) == players and rotate_queue(players, 0) is not players
assert rotate_queue(deque(), 3) == deque()
assert players == deque([1, 2, 3, 4, 5])
assert "rotate" not in rotate_queue.__code__.co_names
```

```solution
from collections import deque

def rotate_queue(q, k):
    result = deque(q)
    if not result:
        return result
    for _ in range(k % len(result)):
        result.appendleft(result.pop())
    return result
```

## Taking turns

What if one job is huge? With a plain queue, everybody behind it waits. Operating systems solve this with *round robin*: each job gets a short turn, and if it isn't finished it goes to the back.

```python
from collections import deque

def round_robin(jobs, turn):
    queue = deque(jobs)
    clock = 0
    while queue:
        name, left = queue.popleft()
        worked = min(left, turn)
        clock += worked
        if left > worked:
            queue.append((name, left - worked))
        else:
            print(f"{name} done at {clock}")

print("one after the other")
round_robin([("video", 9), ("mail", 2), ("photo", 3)], turn=100)
print("in turns of 2")
round_robin([("video", 9), ("mail", 2), ("photo", 3)], turn=2)
```

```output
one after the other
video done at 9
mail done at 11
photo done at 14
in turns of 2
mail done at 4
photo done at 9
video done at 14
```

The total is 14 either way. The mail is done at 4 instead of 11, and the photo at 9 instead of 14. The video pays for that: it ends at 14 instead of 9. That's a good deal when many short jobs would otherwise wait behind a long one, and it is how your computer can seem to do a hundred things at once.

## A window that slides

A deque with a `maxlen` throws the oldest item out on its own:

```python
from collections import deque

last_three = deque(maxlen=3)
for reading in [21, 22, 25, 30, 29]:
    last_three.append(reading)
    print(list(last_three))
```

```output
[21]
[21, 22]
[21, 22, 25]
[22, 25, 30]
[25, 30, 29]
```

Now suppose you want the average of the last `k` readings each time a new one arrives. Calling `sum(window)` every time adds up `k` numbers for each reading. With a window of 1,000 that's a thousand steps per reading.

But between two windows only two things change: **one number comes in and one goes out.** If you keep the total, you can correct it in two steps, whatever the size of the window. This idea, *update the answer instead of working it out again*, comes back in level 11.

## Challenge: moving average

Write `moving_average(numbers, k)` that returns a list with one average for each number: the average of that number and up to `k - 1` numbers before it. At the start there are fewer than `k`, so average the ones you have.

The last test counts additions. Keep a running total.

```challenge
from collections import deque

def moving_average(numbers, k):
    pass
```

```hint
Keep three things: the window (a deque), the total of what is in it, and the list of averages.
---
For each number: add it to the window and to the total. If the window is now longer than `k`, take the oldest out and subtract it from the total.
---
The average is `total / len(window)`. At the start, the length of the window isn't `k` yet.
```

```test
assert moving_average([1, 2, 3, 4, 5], 3) == [1.0, 1.5, 2.0, 3.0, 4.0]
assert moving_average([10, 20, 30], 1) == [10.0, 20.0, 30.0]
assert moving_average([4, 8], 5) == [4.0, 6.0]
assert moving_average([], 3) == []
class Counted(int):
    additions = 0
    def __add__(self, other):
        Counted.additions += 1
        return Counted(int(self) + int(other))
    __radd__ = __add__
assert moving_average([Counted(6)] * 300, 50) == [6.0] * 300 and Counted.additions < 1000
```

```solution
from collections import deque

def moving_average(numbers, k):
    window = deque()
    total = 0
    averages = []
    for number in numbers:
        window.append(number)
        total += number
        if len(window) > k:
            total -= window.popleft()
        averages.append(total / len(window))
    return averages
```

One warning for real sensor data: with floats, a running total collects tiny rounding errors over millions of updates. Programs that run for months work the total out again from time to time.

## A queue in a fixed row of boxes

Hardware, sound cards and network drivers often can't ask for more memory while they work. They use a *ring buffer*: a fixed row of boxes, with a number that says where the oldest item is. Nothing ever shifts. When a position runs past the end, the remainder brings it back to box 0.

```python
capacity = 5
start = 3                       # the oldest item is in box 3
for i in range(5):
    print(f"item {i} is in box {(start + i) % capacity}")
```

```output
item 0 is in box 3
item 1 is in box 4
item 2 is in box 0
item 3 is in box 1
item 4 is in box 2
```

The line `(start + i) % capacity` is the whole trick.

```check
A ring buffer has 8 boxes. The oldest item is in box 6 and there are 5 items. Which box does the next item go into?
- [ ] Box 11 :: There is no box 11. The position has to come back to the start: 11 % 8.
- [ ] Box 5 :: Five is the number of items. The place depends on where the oldest is as well.
- [x] Box 3 :: Right. The items are in boxes 6, 7, 0, 1, 2. The next is (6 + 5) % 8 = 3.
- [ ] Box 7 :: Box 7 holds the second oldest item.
```

## Challenge: recent items

Build the ring buffer for "the last `capacity` messages". Write a class `Recent`:

- `Recent(capacity)` makes the row: `self.boxes = [None] * capacity`. The row never changes its length.
- `add(item)` stores an item. When the row is full, it overwrites the oldest.
- `get(i)` returns item `i`, where 0 is the **oldest** that is still there. If there is no such item, raise `IndexError("no item 4")`.
- `len(recent)` is the number of items.

```challenge
class Recent:
    def __init__(self, capacity):
        self.boxes = [None] * capacity
        self.start = 0        # the box with the oldest item
        self.size = 0

    def __len__(self):
        return self.size

    def add(self, item):
        pass

    def get(self, i):
        pass
```

```hint
The next free box is `(self.start + self.size) % len(self.boxes)`. When the row is full, which box is that?
---
When the row is full, that formula gives the oldest item's box, and that's the one to overwrite. Then the *second* oldest becomes the oldest: `self.start` moves on by one (with `%`), and the size stays.
---
`get(i)` returns `self.boxes[(self.start + i) % len(self.boxes)]`, after checking `0 <= i < self.size`.
```

```test
log = Recent(3)
log.add("a"); log.add("b")
assert (len(log), log.get(0), log.get(1)) == (2, "a", "b")
assert error_from(log.get, 2) == "IndexError: no item 2"
for item in "cdefg":
    log.add(item)
assert [log.get(i) for i in range(len(log))] == ["e", "f", "g"]
assert len(log.boxes) == 3 and sorted(log.boxes) == ["e", "f", "g"]
assert error_from(log.get, -1) == "IndexError: no item -1"
```

```solution
class Recent:
    def __init__(self, capacity):
        self.boxes = [None] * capacity
        self.start = 0        # the box with the oldest item
        self.size = 0

    def __len__(self):
        return self.size

    def add(self, item):
        self.boxes[(self.start + self.size) % len(self.boxes)] = item
        if self.size < len(self.boxes):
            self.size += 1
        else:
            self.start = (self.start + 1) % len(self.boxes)

    def get(self, i):
        if not 0 <= i < self.size:
            raise IndexError(f"no item {i}")
        return self.boxes[(self.start + i) % len(self.boxes)]
```

## When to reach for a queue

- Work must be done in the order it arrived.
- You need the last `k` items of a stream: `deque(maxlen=k)` or a ring buffer.
- You explore step by step outwards from a starting point: first everything one step away, then everything two steps away. That's breadth-first search, in level 10.

A queue can also grow without limit when work keeps arriving faster than it is done. Real systems set a maximum size and decide what happens at the limit: refuse, drop the oldest, or make the sender wait.

**Common mistakes**

- `list.pop(0)` in a loop. It works in every small test and is slow in real use.
- Dividing by `k` in a moving average before the window is full.
- Removing items from a deque while looping over it. Python stops with a `RuntimeError`.

**Debug tip:** when a ring buffer misbehaves, test it with a capacity of 3 and add 7 items. You'll go around twice, and every wrap-around bug will show.
