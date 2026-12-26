---
series: dsa-python
level: 20
title: Final Project — The Delivery Desk
lang: python
---

# Final Project: The Delivery Desk

A small courier company calls. Its program worked well for 20 parcels a day. Now there are 20,000, and the staff wait minutes for every click. You're going to rewrite the core.

There are four parts. This time, nobody tells you which data structure to use. Each part says what it must do, how often, and with how much data. The choice is up to you. The tests count the work, so a slow solution shows up.

Before each part, ask yourself the questions from this course:

1. What is asked **most often**? That's what has to be fast.
2. Do I need equal, next, smallest, all in a range, or connected?
3. Does the data change, or does it stay as it is?
4. What does it cost with 20,000 items?

| I need… | Think of |
|---|---|
| to find by key, or "seen before?" | dict, set (levels 2, 12) |
| the most recent first / in order of arrival | stack (3) / queue (4) |
| the smallest again and again, while new ones arrive | heap (13) |
| the next one, a range, a common beginning | sorted list with binary search (6), search tree (14), trie (18) |
| the shortest way, what comes first, what's connected | graphs (10, 17) |
| the best of many combinations | greedy, DP (19), backtracking (16) |

```check
The company wants to know at any time: "How many parcels came in between 9:00 and 9:45 today?" The times arrive in order, each at the end. There are thousands of such questions. What fits?
- [ ] A dict from time to parcel :: It can only look up one exact time. For a range, you'd have to go through everything.
- [ ] A heap by time :: A heap only shows the earliest. The rest isn't in order.
- [x] A plain list of the times, with binary search for both ends :: Right. The times arrive sorted, so `append` keeps the list sorted at no cost. The number is the difference between two positions: O(log n) per question.
- [ ] A balanced search tree :: It would work. But it earns its extra effort only if new times could belong somewhere in the middle.
```

## Part 1: whose turn is it?

Parcels wait to be sent out. The most urgent one goes first, and among equally urgent ones the one that arrived first. Customers also call: "Cancel it!" or "It's urgent now!"

Taking the smallest again and again is easy. But a heap can't find a parcel in the middle in order to change it. There's a trick that you know from Dijkstra: leave the old entry where it is, note that it's no longer valid, and skip it when it comes out.

## Challenge: waiting parcels

Write a class `Waiting`:

- `add(parcel, urgency)` adds a parcel (a unique text). A smaller number is more urgent.
- `change(parcel, urgency)` changes the urgency. The parcel **keeps** its place in the order of arrival.
- `cancel(parcel)` takes it out.
- `take()` removes and returns the next parcel, or `None` if there isn't one.
- `len(waiting)` is the number of parcels that are really still waiting.

`change` and `cancel` for a parcel that isn't waiting raise `KeyError(parcel)`. Adding a parcel that is already waiting raises `ValueError`. A parcel that has been taken or cancelled may be added again, and then it counts as newly arrived. With thousands of parcels, each operation must stay fast.

```challenge
class Waiting:
    def __init__(self):
        pass

    def __len__(self):
        return 0

    def add(self, parcel, urgency):
        pass

    def change(self, parcel, urgency):
        pass

    def cancel(self, parcel):
        pass

    def take(self):
        pass
```

```hint
You need two structures: one that finds the next, and one that finds a parcel by name. What does the second one store?
---
Heap entries `(urgency, number, parcel)`, with a counter for the order of arrival. And a dict from each parcel to its **valid** entry. `change` pushes a new entry with the old number, and replaces the one in the dict.
---
`take`: pop entries until one matches the dict: `if self.valid.get(entry[2]) == entry`. The others are outdated. The length is simply the length of the dict.
```

```test
desk = Waiting()
for parcel, urgency in [("a", 5), ("b", 2), ("c", 5), ("d", 2)]:
    desk.add(parcel, urgency)
desk.cancel("b"); desk.change("a", 1); desk.change("a", 5)
assert (len(desk), desk.take(), desk.take(), desk.take(), desk.take(), len(desk)) == (3, "d", "a", "c", None, 0)
assert error_from(desk.cancel, "d") == "KeyError: 'd'" and error_from(desk.change, "zz", 1) == "KeyError: 'zz'"
desk.add("a", 3); desk.add("b", 3); desk.cancel("a"); desk.add("a", 3)
assert error_from(desk.add, "b", 1).startswith("ValueError") and [desk.take(), desk.take()] == ["b", "a"]
class Urgency(int):
    compared = 0
    def __lt__(self, other):
        Urgency.compared += 1
        return int(self) < int(other)
    def __eq__(self, other):
        Urgency.compared += 1
        return int(self) == int(other)
big = Waiting()
for n in range(1000):
    big.add(f"p{n}", Urgency(n * 7 % 1000))
for n in range(500):
    big.change(f"p{n}", Urgency(2000 + n))
assert [big.take() for _ in range(1000)][500:] == [f"p{n}" for n in range(500)]
assert len(big) == 0 and Urgency.compared < 100000
```

```solution
import heapq

class Waiting:
    def __init__(self):
        self.heap = []
        self.valid = {}          # parcel -> its valid entry in the heap
        self.arrived = 0

    def __len__(self):
        return len(self.valid)

    def _push(self, entry):
        self.valid[entry[2]] = entry
        heapq.heappush(self.heap, entry)

    def add(self, parcel, urgency):
        if parcel in self.valid:
            raise ValueError(f"{parcel} is already waiting")
        self.arrived += 1
        self._push((urgency, self.arrived, parcel))

    def change(self, parcel, urgency):
        if parcel not in self.valid:
            raise KeyError(parcel)
        self._push((urgency, self.valid[parcel][1], parcel))

    def cancel(self, parcel):
        if parcel not in self.valid:
            raise KeyError(parcel)
        del self.valid[parcel]

    def take(self):
        while self.heap:
            entry = heapq.heappop(self.heap)
            if self.valid.get(entry[2]) == entry:
                del self.valid[entry[2]]
                return entry[2]
        return None
```

## Part 2: what fits in the van?

The van carries a limited weight, and each parcel brings in a certain amount of money. Which ones should go?

"Take the ones that pay best per kilo" sounds reasonable. Look for a counterexample before you trust it:

```python
def by_value_per_kilo(parcels, limit):
    chosen, pay = [], 0
    for name, weight, money in sorted(parcels, key=lambda p: -p[2] / p[1]):
        if weight <= limit:
            limit -= weight
            pay += money
            chosen.append(name)
    return chosen, pay

parcels = [("books", 6, 13), ("lamp", 5, 10), ("shoes", 5, 10)]
print(by_value_per_kilo(parcels, 10))
print("better:", ["lamp", "shoes"], 20)
```

```output
(['books'], 13)
better: ['lamp', 'shoes'] 20
```

The books are the best per kilo, and they still ruin the plan, because the 4 kilos next to them stay empty. Greedy is out.

## Challenge: load the van

Write `load(parcels, limit)`. Each parcel is a tuple `(name, weight, money)`, with whole weights of 1 or more. Return `(money, names)`: the largest possible sum, and the names of the chosen parcels in the original order. Each parcel can go only once. If several selections bring in the same money, any of them will do.

There may be 100 parcels and a limit of 500 kilos. Trying all the selections would mean 2¹⁰⁰ of them.

```challenge
def load(parcels, limit):
    pass
```

```hint
Which smaller question comes up again and again? "What's the most money with the first `i` parcels and at most `w` kilos?" There are only 101 × 501 of these.
---
`best[i][w]` is the larger of two options: without parcel `i` it's `best[i-1][w]`. With it, if it fits: `best[i-1][w - weight] + money`.
---
To get the names, walk back from `best[n][limit]`. If the value differs from the row above, parcel `i` was taken: note it and subtract its weight. At the end, reverse the list.
```

```test
assert load([("books", 6, 13), ("lamp", 5, 10), ("shoes", 5, 10)], 10) == (20, ["lamp", "shoes"])
assert load([("a", 3, 4), ("b", 4, 5), ("c", 7, 10), ("d", 8, 11)], 14) == (19, ["a", "b", "c"])
assert load([("tv", 30, 99)], 20) == (0, []) and load([], 5) == (0, []) and load([("x", 5, 7)], 5) == (7, ["x"])
assert load([("pen", 1, 3)], 9) == (3, ["pen"])
many = [(f"p{n}", 3 + n * 7 % 29, 5 + n * 11 % 37) for n in range(60)]
money, names = load(many, 200)
chosen = [p for p in many if p[0] in names]
assert money == 607 and sum(p[2] for p in chosen) == money and sum(p[1] for p in chosen) <= 200 and [p[0] for p in chosen] == names
```

```solution
def load(parcels, limit):
    best = [[0] * (limit + 1)]
    for name, weight, money in parcels:
        above = best[-1]
        row = above[:]
        for w in range(weight, limit + 1):
            row[w] = max(above[w], above[w - weight] + money)
        best.append(row)
    names = []
    w = limit
    for i in range(len(parcels), 0, -1):
        if best[i][w] != best[i - 1][w]:
            name, weight, _ = parcels[i - 1]
            names.append(name)
            w -= weight
    return best[-1][limit], names[::-1]
```

## Part 3: which way round?

The van is loaded. It leaves the depot, visits all the stops and comes back. In which order is it quickest? The city map gives the minutes for each road, and between two stops you may drive through other places.

That makes two problems in one:

1. How long does it take from each stop to each other stop? That's a question about shortest ways.
2. Which order is best? This is the famous *travelling salesperson problem*. Nobody knows a method for it that is always right and also quick for many stops. But a van has at most 8 stops, and then a search with good pruning does the job.

```check
For the second problem, when can you cut off a branch of the search?
- [ ] When the next stop isn't the nearest one :: The best tour sometimes goes to a stop that isn't the nearest. This would cut off right answers.
- [x] When the time so far is already at least as long as the best complete tour :: Right. Driving on never makes it shorter. It's the same thought as "coin too big" in level 16.
- [ ] When the tour has come back to the same crossroads :: You may pass a place several times. Only the stops matter here.
- [ ] Never, because the last road could make up for everything :: Roads don't take negative time, so nothing can be made up for.
```

## Challenge: plan the tour

Write `plan_tour(roads, depot, stops)`. `roads` maps each place to a dict `{neighbour: minutes}`, and all the roads are listed in both directions. Return `(minutes, order)`: the total time from the depot, through all the stops, back to the depot, and the best order of the stops. If two orders take equally long, return the one that comes first in the alphabet. If a stop can't be reached, return `None`.

```challenge
import heapq

def plan_tour(roads, depot, stops):
    pass
```

```hint
Write `minutes_from(start)` with Dijkstra (level 17). Call it once for the depot and once for each stop, and keep the results in a dict.
---
Then the search: `go(place, minutes, order)`. If all the stops are in the order, add the way back and compare with the best so far. Otherwise, try each remaining stop.
---
Try the stops in alphabetical order, and only replace the best if the new time is really **shorter**. Then the first one in the alphabet stays by itself. Prune with `if minutes >= best: return`.
```

```test
city = {"depot": {"a": 4, "x": 1}, "x": {"depot": 1, "a": 1, "b": 6, "c": 2}, "a": {"depot": 4, "x": 1, "b": 3}, "b": {"a": 3, "x": 6, "c": 3}, "c": {"b": 3, "x": 2}, "moon": {}}
assert plan_tour(city, "depot", ["c", "b", "a"]) == (11, ["a", "b", "c"])
assert plan_tour(city, "depot", ["a"]) == (4, ["a"]) and plan_tour(city, "depot", []) == (0, [])
assert plan_tour(city, "depot", ["a", "moon"]) == None
assert plan_tour(city, "depot", ["c", "b"]) == (11, ["b", "c"])
names = "abcdefg"
star = {"hub": {n: 10 + i for i, n in enumerate(names)}} | {n: {"hub": 10 + i} for i, n in enumerate(names)}
assert plan_tour(star, "hub", list(reversed(names))) == (182, list(names))
line = {str(n): {str(m): 1 for m in (n - 1, n + 1) if 0 <= m <= 200} for n in range(201)}
assert plan_tour(line, "100", ["10", "150", "90", "120", "199"])[0] == 378
```

```solution
import heapq

def plan_tour(roads, depot, stops):
    def minutes_from(start):
        best = {}
        waiting = [(0, start)]
        while waiting:
            time, place = heapq.heappop(waiting)
            if place in best:
                continue
            best[place] = time
            for near, minutes in roads.get(place, {}).items():
                if near not in best:
                    heapq.heappush(waiting, (time + minutes, near))
        return best

    stops = sorted(stops)
    times = {place: minutes_from(place) for place in [depot] + stops}
    if any(stop not in times[depot] for stop in stops):
        return None

    best_minutes, best_order = float("inf"), None
    order = []

    def go(place, minutes):
        nonlocal best_minutes, best_order
        if minutes >= best_minutes and best_order is not None:
            return
        if len(order) == len(stops):
            total = minutes + times[place][depot]
            if total < best_minutes:
                best_minutes, best_order = total, order[:]
            return
        for stop in stops:
            if stop not in order:
                order.append(stop)
                go(stop, minutes + times[place][stop])
                order.pop()

    go(depot, 0)
    return best_minutes, best_order
```

## Part 4: answers for the phone

All day long customers call: "Where's my parcel?" They know the beginning of the number, or they ask what happened between two times. The staff also want to see the busiest streets of the last hour.

Here you combine several structures in one class. Each event changes all of them, and each question goes to the one that can answer it quickly.

## Challenge: the event log

Write a class `EventLog`. The times are whole minutes, and events arrive in order of time (several may have the same time).

- `add(minute, parcel, street)` stores an event.
- `where(parcel)` returns the street of the parcel's latest event, or `None`.
- `count(start, end)` returns how many events there were from minute `start` up to and including `end`.
- `find(prefix, limit)` returns the first `limit` parcel numbers in alphabetical order that begin with the prefix, each only once.
- `busiest(k)` returns the `k` streets with the most events in the **last 60 minutes**, as a list of `(street, events)`: the most events first, then in alphabetical order. The last 60 minutes are those after `latest minute - 60`.

There are thousands of events, and questions come in between. The test counts how often texts are compared, so sorting everything again for each question is too slow.

```challenge
class EventLog:
    def __init__(self):
        pass

    def add(self, minute, parcel, street):
        pass

    def where(self, parcel):
        pass

    def count(self, start, end):
        pass

    def find(self, prefix, limit):
        pass

    def busiest(self, k):
        pass
```

```hint
One structure per question. `where`: a dict. `count`: a list of the minutes, which is sorted already, and `bisect_left` and `bisect_right`.
---
`find`: a list of the parcel numbers that you keep sorted with `bisect.insort` (only for new parcels). Then start at `bisect_left(names, prefix)`, and read on while the names begin with the prefix.
---
`busiest`: a sliding window. A deque with `(minute, street)`, and a dict with the count for each street. In `add`, count the new event, then remove all the events at the front that are too old, and take streets with a count of 0 out of the dict.
```

```test
log = EventLog()
for minute, parcel, street in [(0, "K10", "Elm"), (5, "K2", "Oak"), (5, "K10", "Oak"), (30, "K11", "Elm"), (60, "A1", "Ash")]:
    log.add(minute, parcel, street)
assert (log.where("K10"), log.where("K1"), log.find("K1", 5), log.find("", 2), log.find("Z", 3)) == ("Oak", None, ["K10", "K11"], ["A1", "K10"], [])
assert (log.count(5, 5), log.count(1, 59), log.count(0, 60), log.count(61, 99), log.count(6, 29)) == (2, 3, 5, 0, 0)
assert log.busiest(5) == [("Oak", 2), ("Ash", 1), ("Elm", 1)] and log.busiest(1) == [("Oak", 2)]
log.add(65, "K2", "Elm")
assert log.busiest(5) == [("Elm", 2), ("Ash", 1)] and log.where("K2") == "Elm" and EventLog().busiest(3) == []
class Text(str):
    compared = 0
    __hash__ = str.__hash__
    def __lt__(self, other):
        Text.compared += 1
        return str(self) < str(other)
big = EventLog()
for n in range(1500):
    big.add(n, Text(f"P{n * 7 % 1500:04}"), "Elm")
    big.find("P0", 3)
assert big.find("P149", 20) == [f"P{n}" for n in range(1490, 1500)] and big.busiest(1) == [("Elm", 60)] and Text.compared < 80000
```

```solution
from bisect import bisect_left, bisect_right, insort
from collections import deque

class EventLog:
    def __init__(self):
        self.last_street = {}
        self.minutes = []
        self.names = []
        self.window = deque()
        self.per_street = {}

    def add(self, minute, parcel, street):
        if parcel not in self.last_street:
            insort(self.names, parcel)
        self.last_street[parcel] = street
        self.minutes.append(minute)
        self.window.append((minute, street))
        self.per_street[street] = self.per_street.get(street, 0) + 1
        while self.window[0][0] <= minute - 60:
            _, old = self.window.popleft()
            self.per_street[old] -= 1
            if self.per_street[old] == 0:
                del self.per_street[old]

    def where(self, parcel):
        return self.last_street.get(parcel)

    def count(self, start, end):
        return bisect_right(self.minutes, end) - bisect_left(self.minutes, start)

    def find(self, prefix, limit):
        found = []
        i = bisect_left(self.names, prefix)
        while i < len(self.names) and len(found) < limit and self.names[i].startswith(prefix):
            found.append(self.names[i])
            i += 1
        return found

    def busiest(self, k):
        ordered = sorted(self.per_street.items(), key=lambda pair: (-pair[1], pair[0]))
        return ordered[:k]
```

## You did it

You can now look at a problem and say what it costs, what the bottleneck is, and which structure removes it. That's the skill. The code of a heap can be looked up. Noticing that you *need* one can't.

To keep it:

- When you meet a new problem, first write the slow, obvious version. Then ask which work is done twice.
- Compare the fast version with the slow one on small random inputs. No other test finds so many mistakes for so little effort.
- Come back to one level a week, and solve a challenge from an empty editor.

From here, the course *Dynamic Programming* goes deeper into level 19. *Performance Engineering* measures real programs, and *Database Design* shows how the same trees and tables carry entire companies.
