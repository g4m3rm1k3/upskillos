---
series: dsa-python
level: 10
title: Graphs
lang: python
---

# Graphs

"How are you connected to that person?" "Which stations do I change at?" "If this server fails, who loses the connection?" All these questions are about things and the **connections** between them.

That's a *graph*: a set of nodes, and edges that join two of them. A tree is a graph with a strict rule: one parent each, and no way to walk in a circle. In a graph everything is allowed. There may be several ways to the same place, circles, and parts that aren't connected at all.

## How to store connections

A road goes both ways: the graph is *undirected*. "Ada follows Ben" goes one way: that's *directed*. The usual way to store both is a dict that gives each node its neighbours, an *adjacency list*.

```python
roads = [("Aby", "Bex"), ("Bex", "Cam"), ("Aby", "Cam"), ("Dun", "Ely")]

neighbours = {}
for a, b in roads:
    neighbours.setdefault(a, []).append(b)
    neighbours.setdefault(b, []).append(a)     # leave this out for one-way roads

for town, near in neighbours.items():
    print(town, near)
```

```output
Aby ['Bex', 'Cam']
Bex ['Aby', 'Cam']
Cam ['Bex', 'Aby']
Dun ['Ely']
Ely ['Dun']
```

The other way is a table with a row and a column for each node, and a 1 where there is an edge. Looking up "is there an edge between A and B?" takes one step in a table. But a table has n² cells. For a million people with 200 friends each, that's 1,000,000,000,000 cells, against 200 million entries in the lists. Most real graphs have few edges per node, so lists are the normal choice.

We count two sizes in a graph: `V` nodes (vertices) and `E` edges.

## Exploring without walking in circles

To find everything that can be reached, keep two things: the places you've **seen**, and the places you **still have to visit**. The seen set is what makes graphs different from trees. Without it, Aby → Bex → Aby → Bex goes on forever.

```python
from collections import deque

city = {
    "home": ["park", "shop"], "park": ["home", "lake"], "shop": ["home", "bank"],
    "lake": ["park", "bank", "hill"], "bank": ["shop", "lake"], "hill": ["lake"], "island": [],
}

def explore(start, next_place):
    seen = {start}
    waiting = deque([start])
    order = []
    while waiting:
        place = next_place(waiting)
        order.append(place)
        for near in city[place]:
            if near not in seen:
                seen.add(near)
                waiting.append(near)
    return order

print("queue:", explore("home", deque.popleft))
print("stack:", explore("home", deque.pop))
```

```output
queue: ['home', 'park', 'shop', 'lake', 'bank', 'hill']
stack: ['home', 'shop', 'bank', 'lake', 'hill', 'park']
```

One word is different: which end we take from.

- From the front, a **queue**: *breadth-first search*, BFS. First everything one step away, then everything two steps away, like rings in water.
- From the back, a **stack**: a *depth-first* walk, DFS. It follows one way as far as it goes, then comes back. You can also write DFS with recursion.

Both visit each node once and look at each edge once in each direction: **O(V + E)**. And both never get to the island.

```check
Why is a place added to `seen` when it's put in the queue, and not later when it's taken out?
- [ ] It makes no difference :: The set of places found is the same, but not the work.
- [x] Otherwise several neighbours could put the same place in the queue before it is visited :: Right. "bank" is a neighbour of both "shop" and "lake". Marking late lets duplicates in, and in a graph with many edges the queue can become huge.
- [ ] Because sets are slower than queues :: Both are O(1). It's about when the mark is made.
- [ ] Because the start has to be in `seen` :: The start does belong there, but that doesn't explain when to mark the others.
```

## Challenge: has path

Write `has_path(graph, start, end)` for a directed graph. `graph` maps each node to the list of nodes it points to. A node that points to nothing may be **missing** from the dict. There's always a path from a node to itself.

```challenge
def has_path(graph, start, end):
    pass
```

```hint
Explore from `start`, with a list as a stack or a deque as a queue, and a `seen` set. When can you stop early?
---
Take a node. If it is `end`, return `True`. Otherwise add the unseen neighbours. If nothing is left to visit, return `False`.
---
`graph.get(node, [])` gives an empty list for a node that is missing.
```

```test
links = {"a": ["b", "c"], "b": ["d"], "c": ["b"], "d": ["a"], "e": ["a"]}
assert has_path(links, "a", "d") == True and has_path(links, "c", "a") == True
assert has_path(links, "a", "e") == False
assert has_path(links, "e", "d") == True and has_path(links, "e", "e") == True
assert has_path({"a": ["b"]}, "b", "a") == False
assert has_path({"a": ["b"]}, "a", "b") == True and has_path({}, "x", "x") == True
assert has_path({n: [n + 1] for n in range(5000)}, 0, 5000) == True
```

```solution
def has_path(graph, start, end):
    seen = {start}
    to_visit = [start]
    while to_visit:
        node = to_visit.pop()
        if node == end:
            return True
        for near in graph.get(node, []):
            if near not in seen:
                seen.add(near)
                to_visit.append(near)
    return False
```

## The shortest way

BFS has a gift: **the first time it gets to a place, it came by a shortest way**, counted in steps. The rings guarantee it. Everything at distance 2 is found before anything at distance 3.

To know the way itself and not only its length, note for each place where you **came from**. Then walk back from the end.

```python
from collections import deque

city = {
    "home": ["park", "shop"], "park": ["home", "lake"], "shop": ["home", "bank"],
    "lake": ["park", "bank", "hill"], "bank": ["shop", "lake"], "hill": ["lake"],
}

came_from = {"home": None}           # also does the job of `seen`
queue = deque(["home"])
while queue:
    place = queue.popleft()
    for near in city[place]:
        if near not in came_from:
            came_from[near] = place
            queue.append(near)

print(came_from)

way = []
place = "hill"
while place is not None:
    way.append(place)
    place = came_from[place]
print(" -> ".join(reversed(way)))
```

```output
{'home': None, 'park': 'home', 'shop': 'home', 'lake': 'park', 'bank': 'shop', 'hill': 'lake'}
home -> park -> lake -> hill
```

Storing one reference per place is much cheaper than storing a whole path for each place in the queue.

This works when each step costs the same. If roads have different lengths, two short roads may beat one long road, and BFS is wrong. Level 17 has the answer to that.

## Challenge: shortest way through a maze

A graph doesn't have to be stored as a graph. In a maze, every free cell is a node, and the free cells next to it are its neighbours. You can work them out when you need them.

Write `shortest_way(maze, start, goal)`. The maze is a list of strings, `#` is a wall, and everything else is free. `start` and `goal` are `(row, column)`, and both are free. You move up, down, left or right. Return the smallest number of steps, or `None` if the goal can't be reached.

```challenge
from collections import deque

def shortest_way(maze, start, goal):
    pass
```

```hint
BFS with cells as nodes. Instead of a set, use a dict that holds the number of steps to each cell: `steps = {start: 0}`.
---
The four neighbours: `for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):` with `cell = (row + dr, column + dc)`.
---
A cell is allowed if `0 <= r < len(maze)`, `0 <= c < len(maze[r])`, it isn't `#`, and it isn't in `steps` yet. Without the check for 0, `maze[-1]` quietly gives the last row.
```

```test
maze = ["....#",
"###.#",
"....."]
assert shortest_way(maze, (0, 0), (2, 0)) == 8
assert shortest_way(maze, (0, 0), (2, 4)) == 6
assert shortest_way(maze, (0, 0), (0, 4)) == None
assert shortest_way(maze, (1, 3), (1, 3)) == 0
assert shortest_way([".#.", ".#.", "..."], (0, 0), (0, 2)) == 6
assert shortest_way([".", "#", "."], (0, 0), (2, 0)) == None and shortest_way(["." * 40] * 40, (0, 0), (39, 39)) == 78
```

```solution
from collections import deque

def shortest_way(maze, start, goal):
    steps = {start: 0}
    queue = deque([start])
    while queue:
        row, column = queue.popleft()
        if (row, column) == goal:
            return steps[goal]
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            r, c = row + dr, column + dc
            if (0 <= r < len(maze) and 0 <= c < len(maze[r])
                    and maze[r][c] != "#" and (r, c) not in steps):
                steps[r, c] = steps[row, column] + 1
                queue.append((r, c))
    return None
```

```check
You want to know in how few moves a puzzle (such as a sliding puzzle) can be solved. What are the nodes and the edges?
- [ ] The nodes are the pieces, and the edges join pieces that touch :: That describes one position. The question is about how to get from one position to another.
- [x] The nodes are the positions of the whole puzzle, and an edge is one move :: Right. The shortest path from the current position to the solved one is the smallest number of moves. BFS finds it, as long as there aren't too many positions.
- [ ] It isn't a graph problem :: No roads are drawn on it, but there are states and steps between them. That's all a graph needs.
- [ ] The nodes are the moves, and the edges are the positions :: One move can be made in many positions, so it doesn't describe where you are.
```

## Parts that hang together

A graph can fall apart into pieces that aren't connected. Each piece is a *connected component*. To find them all: take any node that hasn't been seen, explore everything you can reach from it, and that's one component. Then take the next unseen node.

It looks like a loop over the nodes with a search inside. Is it O(V × (V + E))? No. The `seen` set is shared by all the searches, so each node is still visited only once in total: O(V + E).

## Challenge: count components

A set of computers is joined by cables. Write `components(nodes, cables)` that returns the groups of computers that can reach each other.

- `nodes` is a list of names, `cables` a list of pairs. A cable works in both directions.
- Return a list of sorted lists. The biggest group comes first, and groups of equal size are ordered by their first name.
- A computer without a cable is a group on its own.

```challenge
def components(nodes, cables):
    groups = []
    return groups
```

```hint
First build the neighbours. Start with an entry for **every** node, `{node: [] for node in nodes}`, so that lonely computers are there too.
---
For each node in `nodes`: if it hasn't been seen, explore from it, and collect everything you visit in a new group. Use one `seen` set for all the searches.
---
Sort each group. Then sort the groups with `key=lambda group: (-len(group), group)`.
```

```test
names = ["web", "db", "mail", "cache", "lamp", "bulb"]
assert components(names, [("web", "db"), ("cache", "web"), ("lamp", "bulb")]) == [["cache", "db", "web"], ["bulb", "lamp"], ["mail"]]
assert components(["b", "a"], []) == [["a"], ["b"]]
assert components(["a", "b", "c"], [("a", "b"), ("b", "c"), ("c", "a"), ("a", "b")]) == [["a", "b", "c"]]
assert components([], []) == []
assert components(["d", "c", "b", "a"], [("d", "a"), ("c", "b")]) == [["a", "d"], ["b", "c"]]
line = list(range(3000))
assert components(line, list(zip(line, line[1:]))) == [line]
```

```solution
def components(nodes, cables):
    neighbours = {node: [] for node in nodes}
    for a, b in cables:
        neighbours[a].append(b)
        neighbours[b].append(a)
    seen = set()
    groups = []
    for start in nodes:
        if start in seen:
            continue
        seen.add(start)
        group = []
        to_visit = [start]
        while to_visit:
            node = to_visit.pop()
            group.append(node)
            for near in neighbours[node]:
                if near not in seen:
                    seen.add(near)
                    to_visit.append(near)
        groups.append(sorted(group))
    return sorted(groups, key=lambda group: (-len(group), group))
```

## Which search?

| Question | Use |
|---|---|
| Can I get there? Which parts hang together? | either one |
| What is the smallest number of steps? | BFS |
| Is there a circle? In what order must things be done? | DFS (level 17) |
| Which way is the shortest, when steps have different costs? | Dijkstra (level 17) |

**Common mistakes**

- No `seen` set, or one that is created anew in each round.
- Adding only one direction of an undirected edge.
- Forgetting nodes that have no edges.
- Recursive DFS on a big graph. A path of 5,000 nodes breaks Python's limit, so use your own stack.

**Debug tip:** print each node as you take it out, with the number of steps it took to get there. In a BFS, these numbers may never go down. If they do, you took from the wrong end.
