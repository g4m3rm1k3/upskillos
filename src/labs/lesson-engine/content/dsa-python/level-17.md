---
series: dsa-python
level: 17
title: Weighted Graphs & Order
lang: python
---

# Weighted Graphs & Order

Your map app finds the *fastest* way and not the one with the fewest turns. Your package manager installs a library *before* the programs that need it. A power company joins 500 villages with as little cable as possible.

Three questions about graphs, three famous algorithms. You already have the parts: BFS from level 10, the heap from level 13, and a bit of care.

## When steps have a price

BFS counts steps. But three short roads can be quicker than one long road. So now each edge gets a number, its *weight*: minutes, kilometres, euros.

```text
home  ---4---  mill  ---5---  lake
  \             |             /
   1            2            8
    \           |           /
     +-------- shop --------+
```

From home to mill the direct road takes 4, but over the shop it's only 1 + 2 = 3.

**Dijkstra's idea:** keep a list of places you know a way to, with the best time so far. Always go on from the one with the **smallest** time. Its time is final. Why? Every other way to it would have to go through a place that's already further away, and roads don't take less than zero minutes.

"Always the smallest, and new ones keep coming": that's a heap.

```python
import heapq

roads = {
    "home": {"mill": 4, "shop": 1}, "mill": {"home": 4, "shop": 2, "lake": 5},
    "shop": {"home": 1, "mill": 2, "lake": 8}, "lake": {"mill": 5, "shop": 8},
}

def times_from(start):
    best = {}
    waiting = [(0, start)]
    while waiting:
        time, place = heapq.heappop(waiting)
        if place in best:
            print(f"  {place} at {time}: old news")
            continue
        best[place] = time
        print(f"{place} is reached at {time}")
        for near, minutes in roads[place].items():
            if near not in best:
                heapq.heappush(waiting, (time + minutes, near))
    return best

print(times_from("home"))
```

```output
home is reached at 0
shop is reached at 1
mill is reached at 3
  mill at 4: old news
lake is reached at 8
  lake at 9: old news
{'home': 0, 'shop': 1, 'mill': 3, 'lake': 8}
```

The mill came into the heap twice: with 4 (straight there) and with 3 (over the shop). The 3 came out first. When the 4 comes out later, it's old news, and we skip it. That's easier than searching the heap for the old entry and changing it.

With `E` edges, there are at most `E` entries in the heap (twice that for two-way roads), so it takes O(E log E).

```check
When does Dijkstra's algorithm give wrong answers?
- [ ] When the graph has circles :: Circles don't matter. A place that's finished isn't visited again.
- [x] When an edge has a negative weight :: Right. "The smallest is final" only holds if going on can't make a way cheaper. With negative weights, a detour could still pay off later. The Bellman-Ford algorithm can deal with that.
- [ ] When two ways take equally long :: Then either one is right.
- [ ] When some places can't be reached :: They never get into the heap, so they're missing from the result. That is the right answer.
```

## Challenge: fastest route

Write `fastest_route(roads, start, goal)` that returns `(minutes, way)`, with the way as a list of places from start to goal. If there's no way, return `None`. `roads` maps each place to a dict of its neighbours, as above. Roads can be one-way, and a place without any roads of its own may be missing from the dict.

```challenge
import heapq

def fastest_route(roads, start, goal):
    pass
```

```hint
Besides the time, you have to know where you came from. Put it in the heap entry: `(time, place, came_from)`.
---
When a place comes out of the heap for the first time, note `came_from[place] = previous`. That dict also tells you which places are finished.
---
When the goal comes out, walk back through `came_from` until you get to the start, and turn the list around. Stopping when the goal is *pushed* would be too early: there may be a quicker way still in the heap.
```

```test
roads = {"home": {"mill": 4, "shop": 1}, "mill": {"home": 4, "shop": 2, "lake": 5}, "shop": {"home": 1, "mill": 2, "lake": 8}, "lake": {"mill": 5, "shop": 8, "pier": 0}}
assert fastest_route(roads, "home", "lake") == (8, ["home", "shop", "mill", "lake"])
assert fastest_route(roads, "home", "pier") == (8, ["home", "shop", "mill", "lake", "pier"])
assert fastest_route(roads, "pier", "home") == None and fastest_route(roads, "home", "moon") == None
assert fastest_route(roads, "shop", "shop") == (0, ["shop"]) and fastest_route({}, "x", "x") == (0, ["x"])
assert fastest_route({"a": {"d": 10, "b": 1}, "b": {"c": 1}, "c": {"d": 1}}, "a", "d") == (3, ["a", "b", "c", "d"])
size = 40
grid = {(r, c): {(r + dr, c + dc): 1 + (r * c) % 3 for dr, dc in ((0, 1), (1, 0), (0, -1), (-1, 0)) if 0 <= r + dr < size and 0 <= c + dc < size} for r in range(size) for c in range(size)}
assert fastest_route(grid, (0, 0), (0, 39))[0] == 39
```

```solution
import heapq

def fastest_route(roads, start, goal):
    came_from = {}
    waiting = [(0, start, None)]
    while waiting:
        time, place, previous = heapq.heappop(waiting)
        if place in came_from:
            continue
        came_from[place] = previous
        if place == goal:
            way = []
            while place is not None:
                way.append(place)
                place = came_from[place]
            return time, way[::-1]
        for near, minutes in roads.get(place, {}).items():
            if near not in came_from:
                heapq.heappush(waiting, (time + minutes, near, place))
    return None
```

## First things first

Now a different question. Before you can test a program, you have to build it. Before you can build it, you have to install the libraries. The edges here mean "must come before", and we want an **order** in which no arrow points backwards. That's called a *topological order*.

The idea is what you'd do yourself:

1. For each task, count how many others it's still waiting for.
2. Do any task that is waiting for nothing.
3. Cross it off for all the tasks that were waiting for it. Some of them are now waiting for nothing.

```python
from collections import deque

needs = {"test": ["build"], "build": ["install", "write"], "install": [], "write": [], "ship": ["test"]}

open_needs = {task: len(first) for task, first in needs.items()}
unlocks = {task: [] for task in needs}
for task, first in needs.items():
    for one in first:
        unlocks[one].append(task)

ready = deque(task for task, count in open_needs.items() if count == 0)
order = []
while ready:
    task = ready.popleft()
    order.append(task)
    for later in unlocks[task]:
        open_needs[later] -= 1
        if open_needs[later] == 0:
            ready.append(later)
print(order)
```

```output
['install', 'write', 'build', 'test', 'ship']
```

And if A waits for B, and B waits for A? Then neither is ever ready, and both are missing from the result. So this algorithm finds circles as well, at no extra cost: **if the order is shorter than the list of tasks, there's a circle.**

```check
In `needs` above, "install" and "write" are both ready at the start. What does that tell you?
- [ ] The order isn't correct, because there must be exactly one :: Most graphs have several correct orders. Only the arrows have to be kept.
- [x] They don't depend on each other, so they could be done at the same time :: Right. That's how build tools find out what can run in parallel: everything that's ready at the same moment.
- [ ] There's a circle between them :: In a circle, neither of them would ever be ready.
- [ ] "install" must come before "write" :: Nothing says so. They happen to be in this order in the dict.
```

## Challenge: build order

Write `build_order(needs)` that returns a list with all the tasks in a possible order.

- `needs` maps each task to the list of tasks that must come before it. A task that is only mentioned in such a list, and has no entry of its own, needs nothing.
- If several tasks are ready at the same time, take the one that comes first in the alphabet. Then there's exactly one right answer.
- If there's a circle, raise `ValueError("circle: a, b")` with all the tasks that couldn't be done, in alphabetical order.

```challenge
import heapq

def build_order(needs):
    pass
```

```hint
First collect all the tasks: the keys and everything in the lists. Give each of them a counter and an empty list of tasks that it unlocks.
---
"The first in the alphabet among those that are ready, and new ones keep coming": use a heap instead of a deque.
---
At the end, compare `len(order)` with the number of tasks. The ones that are missing have a counter above 0. Note that this includes tasks that aren't in the circle but wait for it.
```

```test
assert build_order({"test": ["build"], "build": ["write", "install"], "ship": ["test"]}) == ["install", "write", "build", "test", "ship"]
assert build_order({"c": [], "a": ["d"], "b": []}) == ["b", "c", "d", "a"]
assert build_order({}) == [] and build_order({"a": ["b"]}) == ["b", "a"]
assert error_from(build_order, {"a": ["b"], "b": ["a"], "c": []}) == "ValueError: circle: a, b"
assert error_from(build_order, {"z": ["b"], "a": ["b"], "b": ["a"], "c": []}) == "ValueError: circle: a, b, z"
assert build_order({str(n): [str(n - 1)] for n in range(1, 3000)}) == [str(n) for n in range(3000)]
```

```solution
import heapq

def build_order(needs):
    tasks = set(needs)
    for first in needs.values():
        tasks.update(first)
    open_needs = {task: len(needs.get(task, [])) for task in tasks}
    unlocks = {task: [] for task in tasks}
    for task, first in needs.items():
        for one in first:
            unlocks[one].append(task)
    ready = [task for task in tasks if open_needs[task] == 0]
    heapq.heapify(ready)
    order = []
    while ready:
        task = heapq.heappop(ready)
        order.append(task)
        for later in unlocks[task]:
            open_needs[later] -= 1
            if open_needs[later] == 0:
                heapq.heappush(ready, later)
    if len(order) < len(tasks):
        stuck = sorted(task for task in tasks if open_needs[task] > 0)
        raise ValueError("circle: " + ", ".join(stuck))
    return order
```

## Are these two connected already?

Cables are laid one after another, and in between you keep asking: "Are A and B already in the same network?" Starting a search each time costs O(V + E) per question.

*Union-find* does it almost for free. Each group has a leader, and each member points to somebody closer to the leader.

- **find**: follow the pointers up to the leader. Two members with the same leader are in the same group.
- **union**: let one leader point to the other. Two whole groups are now joined, with a single change.

```python
parent = {name: name for name in "ABCDE"}      # at first, everyone is their own leader

def find(name):
    while parent[name] != name:
        parent[name] = parent[parent[name]]    # shorten the way for the next time
        name = parent[name]
    return name

def union(a, b):
    parent[find(a)] = find(b)

union("A", "B")
union("C", "D")
print(find("A") == find("B"), find("A") == find("C"))
union("B", "D")
print(find("A") == find("C"), find("A") == find("E"))
```

```output
True False
True False
```

To keep the ways short, there are two tricks: shorten them while searching (the marked line), and always hang the smaller group under the larger. With both, a step costs practically nothing, even with millions of members.

## Challenge: cheapest network

A company wants to connect all of its offices as cheaply as possible. Kruskal's method is almost too simple: sort the possible cables by price, and take each one **unless its two ends are already connected**. This gives the cheapest network that reaches everybody, a *minimum spanning tree*.

Write `cheapest_network(offices, cables)`. A cable is a tuple `(price, a, b)`. Return `(total price, list of chosen cables)`, with the cables in the order you took them. With equal prices, the order of `sorted(cables)` decides. If not all the offices can be connected, return `None`.

```challenge
def cheapest_network(offices, cables):
    pass
```

```hint
Take `find` from the lesson, with `parent = {office: office for office in offices}`.
---
For each cable in `sorted(cables)`: find the two leaders. If they're the same, the cable would only close a circle, so skip it. Otherwise, join the groups and take the cable.
---
A network without circles that connects `n` offices has exactly `n - 1` cables. If you have fewer at the end, it isn't connected.
```

```test
cables = [(7, "Rome", "Oslo"), (1, "Rome", "Bern"), (3, "Bern", "Oslo"), (2, "Oslo", "Kiev"), (4, "Kiev", "Bern")]
assert cheapest_network(["Rome", "Oslo", "Bern", "Kiev"], cables) == (6, [(1, "Rome", "Bern"), (2, "Oslo", "Kiev"), (3, "Bern", "Oslo")])
assert cheapest_network(["Rome", "Oslo", "Bern", "Kiev", "Lima"], cables) == None
assert cheapest_network(["Rome"], []) == (0, []) and cheapest_network(["a", "b"], []) == None
assert cheapest_network(["a", "b", "c", "d"], [(1, "a", "b"), (1, "c", "d"), (2, "a", "b"), (9, "b", "c")]) == (11, [(1, "a", "b"), (1, "c", "d"), (9, "b", "c")])
assert cheapest_network(["a", "b", "c"], [(5, "a", "b"), (5, "b", "c"), (5, "a", "c")]) == (10, [(5, "a", "b"), (5, "a", "c")])
line = list(range(3000))
assert cheapest_network(line, [(1, n, n + 1) for n in range(2999)])[0] == 2999
```

```solution
def cheapest_network(offices, cables):
    parent = {office: office for office in offices}

    def find(office):
        while parent[office] != office:
            parent[office] = parent[parent[office]]
            office = parent[office]
        return office

    total = 0
    chosen = []
    for price, a, b in sorted(cables):
        leader_a, leader_b = find(a), find(b)
        if leader_a != leader_b:
            parent[leader_a] = leader_b
            total += price
            chosen.append((price, a, b))
    if len(chosen) < len(offices) - 1:
        return None
    return total, chosen
```

## Which one?

| Question | Tool | Cost |
|---|---|---|
| fewest steps | BFS | O(V + E) |
| cheapest way, no negative weights | Dijkstra with a heap | O(E log E) |
| what comes first? is there a circle? | topological order | O(V + E) |
| are they connected, while edges are being added? | union-find | almost O(1) each |
| cheapest network for all | Kruskal | O(E log E) |

**Common mistakes**

- Declaring a place finished in Dijkstra when it's *pushed*. It's only final when it comes *out*.
- Mixing up the direction of the arrows: does `needs[a]` contain what comes before `a`, or what comes after it?
- Comparing `parent[a] == parent[b]` in union-find instead of `find(a) == find(b)`.

**Debug tip:** draw a graph with four or five nodes in which the direct way is *not* the cheapest, such as the one at the top. If your code gets that one right, and one with a place that can't be reached, it's most likely correct.
