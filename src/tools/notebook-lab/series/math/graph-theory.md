# Graph theory: degrees, paths and trees

A **graph** is a set of vertices joined by edges: people and friendships, junctions and roads, atoms and bonds, web pages and links. The graphs-and-networks lesson met degrees, adjacency matrices and Euler trails, and the shortest-paths lesson found routes. This lesson asks the questions that make graph theory a branch of mathematics rather than a data structure. Which lists of degrees can a graph actually have? How many trees can be built on n labelled vertices? When can the vertices be split into two sides with every edge crossing between them? When is there a round trip through every vertex exactly once? Which graphs can be drawn on paper with no crossing edges? Each has a clean answer, or a famous lack of one.

This lesson tests degree sequences with the Havel–Hakimi algorithm and compares random networks; counts labelled trees three ways, by brute force, by **Prüfer codes** and by the **matrix-tree theorem**; finds bipartite structure and odd cycles by breadth-first search and sees greedy colouring fail; searches for Hamiltonian cycles with dynamic programming and builds a knight's tour; and uses Euler's formula V − E + F = 2 to prove that some graphs cannot be drawn flat.

Prerequisites: [graphs and networks](#/notebook-lab?lesson=math-graphs-and-networks), [relations and equivalence classes](#/notebook-lab?lesson=math-relations), [mathematical induction](#/notebook-lab?lesson=math-induction) and [determinants](#/notebook-lab?lesson=math-determinants). Run the demos in order: the first one imports the libraries the rest use.

## 1. Degree sequences

Every edge has two ends, so the degrees of a graph add up to twice the number of edges, the **handshake lemma**. It follows that the number of vertices with odd degree is even. But an even degree sum is not enough: no simple graph on four vertices has degrees (3, 3, 1, 1), since the two vertices of degree 3 would each need to be joined to every other vertex, giving the others degree at least 2. The **Havel–Hakimi** algorithm decides whether a list is **graphical** (the degree list of some simple graph). Take the largest degree d, remove it, subtract 1 from the next d largest degrees, and repeat. The list is graphical exactly when this ends with all zeros and never needs a negative number. Real networks have characteristic degree lists: purely random graphs have degrees bunched around the average, while networks that grow by **preferential attachment**, where newcomers link to already popular vertices, develop hubs with enormous degrees.

::: math
\[ \sum_v \deg v = 2|E|, \qquad (d_1 \ge \dots \ge d_n) \text{ graphical} \iff (d_2 - 1, \dots, d_{d_1+1} - 1, d_{d_1+2}, \dots, d_n) \text{ graphical} \]
In code: enumerate all 32,768 graphs on 6 vertices, collect their degree sequences, and check that Havel–Hakimi accepts exactly those; then build a random graph and a preferential-attachment graph with 2,000 vertices and the same number of edges, and compare their largest degrees and degree spreads.
:::

Predict before running: in a growing network of 2,000 vertices with about 4,000 edges, how large will the biggest hub's degree be, compared with about 11 in a purely random graph?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from collections import deque
from scipy.spatial import Delaunay

def havel_hakimi(seq):
    seq = sorted(seq, reverse=True)
    while seq and seq[0] > 0:
        d = seq.pop(0)
        if d > len(seq):
            return False
        for i in range(d):
            seq[i] -= 1
            if seq[i] < 0:
                return False
        seq.sort(reverse=True)
    return True

n6 = 6
pairs = list(itertools.combinations(range(n6), 2))
realised = set()
for mask in range(1 << len(pairs)):
    deg = [0] * n6
    for b, (u, v) in enumerate(pairs):
        if (mask >> b) & 1:
            deg[u] += 1; deg[v] += 1
    realised.add(tuple(sorted(deg, reverse=True)))
candidates = {tuple(sorted(c, reverse=True)) for c in itertools.product(range(n6), repeat=n6)}
hh_yes = {c for c in candidates if havel_hakimi(list(c))}
print(f"6 vertices: {len(realised)} distinct degree sequences occur; Havel-Hakimi accepts exactly these: {hh_yes == realised}")
print("(3,3,1,1):", havel_hakimi([3, 3, 1, 1]), "   (3,3,2,2,2):", havel_hakimi([3, 3, 2, 2, 2]), "   even sums but not all graphical:",
      sum(1 for c in candidates if sum(c) % 2 == 0 and not havel_hakimi(list(c))))

rng = random.Random(3)
N, m_new = 2000, 2
ba_deg = [0] * N
targets = []                                     # each vertex appears once per edge end: picking from it is preferential
for v in range(m_new + 1):
    for u in range(v):
        ba_deg[u] += 1; ba_deg[v] += 1; targets += [u, v]
for v in range(m_new + 1, N):
    chosen = set()
    while len(chosen) < m_new:
        chosen.add(rng.choice(targets))
    for u in chosen:
        ba_deg[u] += 1; ba_deg[v] += 1; targets += [u, v]
E = sum(ba_deg) // 2
er_deg = [0] * N
for _ in range(E):
    while True:
        u, v = rng.randrange(N), rng.randrange(N)
        if u != v:
            break
    er_deg[u] += 1; er_deg[v] += 1
for name, deg in (("random (Erdos-Renyi)", er_deg), ("preferential attachment", ba_deg)):
    d = np.array(deg)
    print(f"{name:24s}: {E} edges, mean degree {d.mean():.2f}, max {d.max()}, sd {d.std():.2f}, vertices with degree >= 20: {(d >= 20).sum()}")
```

```output
6 vertices: 102 distinct degree sequences occur; Havel-Hakimi accepts exactly these: True
(3,3,1,1): False    (3,3,2,2,2): True    even sums but not all graphical: 134
random (Erdos-Renyi)    : 3997 edges, mean degree 4.00, max 11, sd 1.99, vertices with degree >= 20: 0
preferential attachment : 3997 edges, mean degree 4.00, max 162, sd 6.36, vertices with degree >= 20: 29
```

On six vertices, the degree sequences that actually occur among all 32,768 graphs are exactly the ones Havel–Hakimi accepts, so the algorithm is right in every case there. (3, 3, 1, 1) is rejected even though its sum is even, and many other even-sum lists are rejected too. The two random networks have the same number of vertices and edges and the same average degree of about 4, but very different shapes. In the purely random graph, degrees cluster near the average, the largest is 11, and no vertex reaches 20. In the preferential-attachment graph, early vertices keep attracting links and the biggest hub has degree 162, with 29 vertices at 20 or more and a standard deviation of 6.4 against 2.0. Real networks such as the web, citation networks and airline routes look like the second, with heavy-tailed degree distributions, which is why they are robust to random failures but fragile when the hubs are attacked.

::: challenge Havel–Hakimi [medium]
Write `is_graphical(seq)` returning True when the list of non-negative integers is the degree sequence of some simple graph, using Havel–Hakimi: repeatedly remove the largest degree d and subtract 1 from the next d largest, failing if there are not enough entries or an entry goes negative.
```python starter
def is_graphical(seq):
    return sum(seq) % 2 == 0
```
```python solution
def is_graphical(seq):
    seq = sorted(seq, reverse=True)
    while seq and seq[0] > 0:
        d = seq.pop(0)
        if d > len(seq):
            return False
        for i in range(d):
            seq[i] -= 1
            if seq[i] < 0:
                return False
        seq.sort(reverse=True)
    return True
```
```python test
assert is_graphical([2, 2, 2]) and is_graphical([3, 3, 3, 3]), "A triangle and K4."
assert not is_graphical([3, 3, 1, 1]), "Even sum but not graphical."
assert not is_graphical([4, 1, 1]), "A degree larger than the number of other vertices."
assert is_graphical([]) and is_graphical([0, 0]), "Empty graphs are fine."
"SUCCESS: You tested degree sequences."
```
Hint: the vertex with the largest degree d can always be joined to the d vertices of next-largest degree, so remove it and decrease those d entries.
:::

## 2. Counting trees

A **tree** on n vertices is a connected graph with no cycles, and it always has exactly n − 1 edges. How many different trees can be built on n labelled vertices? The answer, **Cayley's formula**, is nⁿ⁻²: 1, 1, 3, 16, 125, …. A beautiful proof uses the **Prüfer code**, a bijection between labelled trees and sequences of length n − 2 drawn from the n labels. Repeatedly remove the leaf with the smallest label and write down its neighbour. Since there are nⁿ⁻² sequences, there are nⁿ⁻² trees. For trees inside a given graph, the spanning trees, Kirchhoff's **matrix-tree theorem** gives the count as any cofactor of the graph's Laplacian matrix L = D − A, a determinant. Applied to the complete graph it gives Cayley's formula again.

::: math
\[ \#\text{labelled trees on } n \text{ vertices} = n^{n-2}, \qquad \#\text{spanning trees of } G = \det L_{(i)}, \quad L = D - A \]
In code: count trees on n ≤ 7 vertices by brute force over all sets of n − 1 edges; check that Prüfer encoding and decoding are inverse and give 6⁴ = 1,296 distinct trees on 6 vertices; and count spanning trees of grid graphs with the matrix-tree theorem, checking a small grid by brute force.
:::

Predict before running: how many spanning trees does a 3 × 3 grid of vertices have?

```python type
def is_tree(n, edges):
    parent = list(range(n))
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for u, v in edges:
        ru, rv = find(u), find(v)
        if ru == rv:
            return False
        parent[ru] = rv
    return len(edges) == n - 1

print("labelled trees by brute force:", {n: sum(is_tree(n, es) for es in itertools.combinations(itertools.combinations(range(n), 2), n - 1)) for n in range(2, 8)})
print("Cayley n^(n-2):               ", {n: n ** (n - 2) for n in range(2, 8)})

def prufer_encode(n, edges):
    adj = {v: set() for v in range(n)}
    for u, v in edges:
        adj[u].add(v); adj[v].add(u)
    code = []
    for _ in range(n - 2):
        leaf = min(v for v in adj if len(adj[v]) == 1)
        nb = adj[leaf].pop(); adj[nb].discard(leaf); del adj[leaf]
        code.append(nb)
    return tuple(code)

def prufer_decode(code):
    n = len(code) + 2
    degree = [1] * n
    for c in code:
        degree[c] += 1
    edges = []
    for c in code:
        leaf = min(v for v in range(n) if degree[v] == 1)
        edges.append(tuple(sorted((leaf, c)))); degree[leaf] -= 1; degree[c] -= 1
    u, v = [w for w in range(n) if degree[w] == 1]
    return frozenset(edges + [(u, v)])

trees6 = {prufer_decode(code) for code in itertools.product(range(6), repeat=4)}
print(f"\nPrufer: {len(trees6)} distinct trees decoded from 6^4 codes; all are trees: {all(is_tree(6, list(t)) for t in trees6)};"
      f" encode(decode(code)) = code for all: {all(prufer_encode(6, list(prufer_decode(c))) == c for c in itertools.product(range(6), repeat=4))}")

def grid_laplacian(r, c):
    idx = lambda i, j: i * c + j
    L = np.zeros((r * c, r * c))
    for i in range(r):
        for j in range(c):
            for di, dj in ((0, 1), (1, 0)):
                if i + di < r and j + dj < c:
                    a, b = idx(i, j), idx(i + di, j + dj)
                    L[a, a] += 1; L[b, b] += 1; L[a, b] -= 1; L[b, a] -= 1
    return L

def spanning_trees(L):
    return round(np.linalg.det(L[1:, 1:]))

L23 = grid_laplacian(2, 3)
grid_edges = [(a, b) for a in range(6) for b in range(a + 1, 6) if L23[a, b] != 0]
brute23 = sum(is_tree(6, es) for es in itertools.combinations(grid_edges, 5))
print(f"\n2x3 grid: matrix-tree theorem {spanning_trees(L23)}, brute force {brute23}")
for r, c in ((3, 3), (4, 4), (5, 5), (8, 8)):
    print(f"{r}x{c} grid: {spanning_trees(grid_laplacian(r, c)):,} spanning trees")
K = len(range(7))
LK = K * np.eye(K) - np.ones((K, K))
print(f"complete graph K7 by the matrix-tree theorem: {spanning_trees(LK)} = 7^5 = {7**5}")
```

```output
labelled trees by brute force: {2: 1, 3: 3, 4: 16, 5: 125, 6: 1296, 7: 16807}
Cayley n^(n-2):                {2: 1, 3: 3, 4: 16, 5: 125, 6: 1296, 7: 16807}

Prufer: 1296 distinct trees decoded from 6^4 codes; all are trees: True; encode(decode(code)) = code for all: True

2x3 grid: matrix-tree theorem 15, brute force 15
3x3 grid: 192 spanning trees
4x4 grid: 100,352 spanning trees
5x5 grid: 557,568,000 spanning trees
8x8 grid: 126,231,322,912,499,639,194,222,592 spanning trees
complete graph K7 by the matrix-tree theorem: 16807 = 7^5 = 16807
```

Brute force over every set of n − 1 edges finds 1, 3, 16, 125, 1,296 and 16,807 trees on 2 to 7 labelled vertices, exactly nⁿ⁻². The Prüfer codes show why. All 1,296 sequences of length 4 from six labels decode to different trees, every one a genuine tree, and encoding each decoded tree gives back its code, so codes and trees are in perfect one-to-one correspondence. The matrix-tree theorem agrees with brute force on the 2 × 3 grid, 15 spanning trees, and then counts what brute force never could: 192 for the 3 × 3 grid, 100,352 for 4 × 4, 557,568,000 for 5 × 5, and about 1.3 × 10²⁶ for 8 × 8. Applied to the complete graph K₇ it gives 7⁵ = 16,807, Cayley's formula once more. Spanning-tree counts measure how many independent routes a network has, and they appear in electrical network theory, where Kirchhoff found them, and in the reliability of communication networks.

## 3. Bipartite graphs and colouring

A graph is **bipartite** if its vertices can be split into two sides with every edge crossing between them, like workers and jobs, or users and products. Equivalently, it can be coloured with two colours so that every edge joins different colours. **König's theorem** characterises bipartite graphs: a graph is bipartite exactly when it has no cycle of odd length. Breadth-first search tests it. Colour the start vertex, give each newly reached vertex the opposite colour to its discoverer, and if an edge ever joins two vertices of the same colour, the two search paths back to their common ancestor plus that edge form an odd cycle. Colouring with more colours is much harder. Finding the minimum number of colours, the **chromatic number**, is NP-hard, and the simple greedy method can be badly fooled by the order in which it visits vertices.

::: math
\[ G \text{ bipartite} \iff G \text{ has no odd cycle} \iff \chi(G) \le 2, \qquad \text{greedy: give each vertex the smallest colour unused by its earlier neighbours} \]
In code: test cycles, a grid, a cube graph and the Petersen graph for bipartiteness with BFS, printing an odd cycle when one exists; then colour a "crown" graph greedily in two different vertex orders and compare the colours used with its chromatic number of 2.
:::

Predict before running: the crown graph on 2k vertices is bipartite, so 2 colours suffice. How many colours can greedy colouring use in a bad order for k = 10?

```python type
def bipartite_or_odd_cycle(adj):
    colour, parent = {}, {}
    for s in adj:
        if s in colour:
            continue
        colour[s], parent[s] = 0, None
        q = deque([s])
        while q:
            u = q.popleft()
            for w in adj[u]:
                if w not in colour:
                    colour[w], parent[w] = 1 - colour[u], u
                    q.append(w)
                elif colour[w] == colour[u]:
                    path_u, path_w = [u], [w]
                    while path_u[-1] is not None: path_u.append(parent[path_u[-1]])
                    while path_w[-1] is not None: path_w.append(parent[path_w[-1]])
                    path_u, path_w = path_u[:-1], path_w[:-1]
                    common = next(x for x in path_u if x in path_w)
                    cycle = path_u[: path_u.index(common) + 1] + path_w[: path_w.index(common)][::-1]
                    return False, cycle
    return True, None

def from_edges(n, edges):
    adj = {v: [] for v in range(n)}
    for u, v in edges:
        adj[u].append(v); adj[v].append(u)
    return adj

cycle = lambda n: from_edges(n, [(i, (i + 1) % n) for i in range(n)])
grid = from_edges(12, [(i * 4 + j, i * 4 + j + 1) for i in range(3) for j in range(3)] + [(i * 4 + j, (i + 1) * 4 + j) for i in range(2) for j in range(4)])
cube = from_edges(8, [(a, a ^ (1 << b)) for a in range(8) for b in range(3) if a < a ^ (1 << b)])
petersen = from_edges(10, [(i, (i + 1) % 5) for i in range(5)] + [(i, i + 5) for i in range(5)] + [(5 + i, 5 + (i + 2) % 5) for i in range(5)])
for name, g in (("cycle C6", cycle(6)), ("cycle C7", cycle(7)), ("3x4 grid", grid), ("cube", cube), ("Petersen", petersen)):
    ok, odd = bipartite_or_odd_cycle(g)
    print(f"{name:9s}: bipartite {ok}" + ("" if ok else f"; odd cycle found: {odd} (length {len(odd)})"))

def greedy(adj, order):
    col = {}
    for v in order:
        used = {col[w] for w in adj[v] if w in col}
        col[v] = next(c for c in range(len(adj)) if c not in used)
    return len(set(col.values()))

k = 10
crown = from_edges(2 * k, [(i, k + j) for i in range(k) for j in range(k) if i != j])      # a_i -- b_j for i != j
print(f"\ncrown graph, {2 * k} vertices: bipartite {bipartite_or_odd_cycle(crown)[0]}")
print("greedy, all of one side first:", greedy(crown, list(range(2 * k))), "colours")
print("greedy, alternating a0, b0, a1, b1, ...:", greedy(crown, [v for i in range(k) for v in (i, k + i)]), "colours")
```

```output
cycle C6 : bipartite True
cycle C7 : bipartite False; odd cycle found: [3, 2, 1, 0, 6, 5, 4] (length 7)
3x4 grid : bipartite True
cube     : bipartite True
Petersen : bipartite False; odd cycle found: [2, 1, 0, 4, 3] (length 5)

crown graph, 20 vertices: bipartite True
greedy, all of one side first: 2 colours
greedy, alternating a0, b0, a1, b1, ...: 10 colours
```

Even cycles, the grid and the cube graph are bipartite: the grid like a chessboard, the cube by the parity of the number of 1 bits in each corner's label. The 7-cycle and the Petersen graph are not, and BFS hands over an odd cycle as proof, of length 7 for C₇ and 5 for the Petersen graph, so the answer can be checked. König's theorem is what makes the search complete: if BFS finds no clash, there is no odd cycle anywhere. The crown graph is bipartite too, two colours suffice, and greedy colouring finds them when it colours one whole side first. In the alternating order a₀, b₀, a₁, b₁, …, greedy uses 10 colours, because each pair aᵢ, bᵢ is not joined while each is joined to every earlier vertex of the other side, so every pair is forced onto a new colour. A greedy method is only as good as its order, and no fast method is known that always finds the chromatic number.

::: challenge Testing bipartiteness [easy]
Write `is_bipartite(adj)` for a graph given as a dict from each vertex to a list of neighbours, returning True when its vertices can be coloured with two colours so that every edge joins different colours. Use breadth-first search from every uncoloured vertex.
```python starter
def is_bipartite(adj):
    return all(len(nbrs) % 2 == 0 for nbrs in adj.values())
```
```python solution
def is_bipartite(adj):
    from collections import deque
    colour = {}
    for s in adj:
        if s in colour:
            continue
        colour[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for w in adj[u]:
                if w not in colour:
                    colour[w] = 1 - colour[u]
                    queue.append(w)
                elif colour[w] == colour[u]:
                    return False
    return True
```
```python test
_c = lambda n: {i: [(i - 1) % n, (i + 1) % n] for i in range(n)}
assert is_bipartite(_c(6)) and not is_bipartite(_c(5)), "Even cycles are bipartite, odd ones are not."
assert is_bipartite({0: [1], 1: [0], 2: [3], 3: [2], 4: []}), "Disconnected pieces must each be checked."
assert not is_bipartite({0: [1, 2], 1: [0, 2], 2: [0, 1], 3: []}), "A triangle in one piece."
"SUCCESS: You tested bipartiteness."
```
Hint: give each newly reached vertex the opposite colour to the vertex that reached it, and fail if an edge joins two vertices of the same colour.
:::

## 4. Hamiltonian cycles

An Euler trail uses every edge once, and the graphs-and-networks lesson showed it exists exactly when the degrees allow it, a fast test. A **Hamiltonian cycle** visits every vertex exactly once and returns to the start, and no fast test is known: deciding whether one exists is NP-complete. For small graphs the **Held–Karp** dynamic program decides it in about 2ⁿn² steps instead of n! by recording, for each subset of vertices and each end vertex, whether some path covers exactly that subset. Sufficient conditions help in special cases: **Dirac's theorem** says a graph on n ≥ 3 vertices in which every degree is at least n/2 has a Hamiltonian cycle. And heuristics often succeed where the general problem is hard, as **Warnsdorff's rule** does for the knight's tour: always move the knight to the square with the fewest onward moves.

::: math
\[ H[S][v] = \bigvee_{u \in S \setminus \{v\},\; uv \in E} H[S \setminus \{v\}][u], \qquad \deg v \ge n/2 \;\forall v \;\Rightarrow\; \text{Hamiltonian (Dirac)} \]
In code: decide Hamiltonicity with Held–Karp for the cube graph, the Petersen graph and random graphs that do and do not satisfy Dirac's condition; then build a knight's tour of the 8 × 8 board with Warnsdorff's rule from every starting square and count how often it succeeds.
:::

Predict before running: the Petersen graph has 10 vertices, each of degree 3, and is highly symmetric. Does it have a Hamiltonian cycle?

```python type
def hamiltonian_cycle_exists(adj):
    n = len(adj)
    nbr = [0] * n
    for v in range(n):
        for w in adj[v]:
            nbr[v] |= 1 << w
    reach = [0] * (1 << n)                  # reach[S] = bitmask of end vertices v of a path from 0 covering exactly S
    reach[1] = 1
    for S in range(1, 1 << n):
        if not (S & 1) or not reach[S]:
            continue
        ends = reach[S]
        for v in range(n):
            if (ends >> v) & 1:
                ext = nbr[v] & ~S
                while ext:
                    w = (ext & -ext).bit_length() - 1
                    reach[S | (1 << w)] |= 1 << w
                    ext &= ext - 1
    return bool(reach[(1 << n) - 1] & nbr[0])

def random_graph(n, p, seed):
    r = random.Random(seed)
    return from_edges(n, [(u, v) for u in range(n) for v in range(u + 1, n) if r.random() < p])

for name, g in (("cube", cube), ("Petersen", petersen), ("cycle C7", cycle(7))):
    print(f"{name:9s}: Hamiltonian cycle {hamiltonian_cycle_exists(g)}")
rows = []
for p in (0.2, 0.3, 0.5, 0.7):
    graphs = [random_graph(12, p, s) for s in range(40)]
    dirac = [min(len(g[v]) for v in g) >= 6 for g in graphs]
    ham = [hamiltonian_cycle_exists(g) for g in graphs]
    rows.append({"edge prob": p, "Hamiltonian": sum(ham), "satisfy Dirac": sum(dirac), "Dirac but not Hamiltonian": sum(d and not h for d, h in zip(dirac, ham))})
print(pd.DataFrame(rows).to_string(index=False), "(40 random graphs on 12 vertices each)")

moves = [(1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2)]
def warnsdorff(start, size=8):
    visited = {start}; path = [start]
    while len(path) < size * size:
        r, c = path[-1]
        options = [(r + dr, c + dc) for dr, dc in moves if 0 <= r + dr < size and 0 <= c + dc < size and (r + dr, c + dc) not in visited]
        if not options:
            return None
        onward = lambda sq: sum(1 for dr, dc in moves if 0 <= sq[0] + dr < size and 0 <= sq[1] + dc < size and (sq[0] + dr, sq[1] + dc) not in visited)
        nxt = min(options, key=lambda sq: (onward(sq), sq))
        visited.add(nxt); path.append(nxt)
    return path
tours = {sq: warnsdorff(sq) for sq in itertools.product(range(8), repeat=2)}
print(f"\nknight's tour by Warnsdorff's rule: succeeded from {sum(t is not None for t in tours.values())} of 64 starting squares")
board = np.zeros((8, 8), dtype=int)
for step, (r, c) in enumerate(tours[(0, 0)], start=1):
    board[r, c] = step
print(board)
```

```output
cube     : Hamiltonian cycle True
Petersen : Hamiltonian cycle False
cycle C7 : Hamiltonian cycle True
 edge prob  Hamiltonian  satisfy Dirac  Dirac but not Hamiltonian
       0.2            0              0                          0
       0.3           11              0                          0
       0.5           37              0                          0
       0.7           40             17                          0 (40 random graphs on 12 vertices each)

knight's tour by Warnsdorff's rule: succeeded from 61 of 64 starting squares
[[ 1 16 31 40  3 18 21 56]
 [30 39  2 17 42 55  4 19]
 [15 32 41 46 53 20 57 22]
 [38 29 48 43 58 45 54  5]
 [33 14 37 52 47 60 23 62]
 [28 49 34 59 44 63  6  9]
 [13 36 51 26 11  8 61 24]
 [50 27 12 35 64 25 10  7]]
```

The cube graph has a Hamiltonian cycle (a Gray code walks around it), the 7-cycle trivially is one, and the Petersen graph has none, although every vertex has degree 3 and the graph looks perfectly regular. The Held–Karp search proves that by exhausting every possibility in about 2¹⁰·10 states, where trying all 9! orderings would take hundreds of thousands. In the random graphs, Hamiltonian cycles become common as the edge probability rises. At edge probability 0.2 none of the 40 graphs has one, at 0.5 37 do, and at 0.7 all 40 do. All 17 graphs that satisfy Dirac's condition are Hamiltonian, as the theorem guarantees, but 37 graphs at probability 0.5 are Hamiltonian while none of them satisfies it: the condition is sufficient, not necessary. Warnsdorff's rule, with ties broken by position, finds a complete knight's tour from 61 of the 64 starting squares with no backtracking at all, and gets stuck from the other 3. The printed board shows one, numbered 1 to 64 from the corner. Hard problems in general can still be easy on the instances people care about.

## 5. Planar graphs and Euler's formula

A graph is **planar** if it can be drawn in the plane without edges crossing. A planar drawing divides the plane into **faces**, counting the outer one, and for a connected planar graph **Euler's formula** says V − E + F = 2, whatever the drawing. It holds for the surfaces of convex polyhedra, such as the cube with 8 − 12 + 6 = 2. Because every face of a simple planar graph is bounded by at least 3 edges and every edge borders at most 2 faces, 3F ≤ 2E, and combining this with Euler's formula gives E ≤ 3V − 6. So K₅, with 5 vertices and 10 edges, more than 3·5 − 6 = 9, cannot be planar. For bipartite graphs every face has at least 4 edges, giving E ≤ 2V − 4, which rules out K₃,₃, the "three houses and three utilities" puzzle. **Kuratowski's theorem** says these two are, in a precise sense, the only obstacles.

::: math
\[ V - E + F = 2, \qquad 3F \le 2E \Rightarrow E \le 3V - 6, \qquad \text{bipartite: } 4F \le 2E \Rightarrow E \le 2V - 4 \]
In code: check Euler's formula for the five Platonic solids; triangulate random points with SciPy's Delaunay routine and check V − E + F = 2 and E = 3V − 3 − h, where h is the number of points on the convex hull; then apply the edge bounds to K₄, K₅, K₃,₃, the cube and the Petersen graph.
:::

Predict before running: does the edge bound E ≤ 3V − 6 rule out the Petersen graph (10 vertices, 15 edges)?

```python type
platonic = {"tetrahedron": (4, 6, 4), "cube": (8, 12, 6), "octahedron": (6, 12, 8), "dodecahedron": (20, 30, 12), "icosahedron": (12, 30, 20)}
for name, (V, E_, F) in platonic.items():
    print(f"{name:13s}: V - E + F = {V} - {E_} + {F} = {V - E_ + F}")

rng5 = np.random.default_rng(2)
for npts in (20, 200, 2000):
    pts = rng5.random((npts, 2))
    tri = Delaunay(pts)
    edges = {tuple(sorted((a, b))) for simplex in tri.simplices for a, b in itertools.combinations(simplex, 2)}
    V, E_, F = npts, len(edges), len(tri.simplices) + 1
    h = len(tri.convex_hull)
    print(f"Delaunay on {npts:4d} random points: V - E + F = {V - E_ + F};  E = {E_} = 3V - 3 - h = {3 * V - 3 - h}  (hull points h = {h})")

tests = {"K4": (4, 6, False), "K5": (5, 10, False), "K3,3": (6, 9, True), "cube": (8, 12, True), "Petersen": (10, 15, False)}
print()
for name, (V, E_, bip) in tests.items():
    bound = 2 * V - 4 if bip else 3 * V - 6
    verdict = "not planar (bound violated)" if E_ > bound else "bound satisfied (test inconclusive)"
    print(f"{name:8s}: V = {V}, E = {E_}, bound {'2V-4' if bip else '3V-6'} = {bound} -> {verdict}")
```

```output
tetrahedron  : V - E + F = 4 - 6 + 4 = 2
cube         : V - E + F = 8 - 12 + 6 = 2
octahedron   : V - E + F = 6 - 12 + 8 = 2
dodecahedron : V - E + F = 20 - 30 + 12 = 2
icosahedron  : V - E + F = 12 - 30 + 20 = 2
Delaunay on   20 random points: V - E + F = 2;  E = 49 = 3V - 3 - h = 49  (hull points h = 8)
Delaunay on  200 random points: V - E + F = 2;  E = 585 = 3V - 3 - h = 585  (hull points h = 12)
Delaunay on 2000 random points: V - E + F = 2;  E = 5982 = 3V - 3 - h = 5982  (hull points h = 15)

K4      : V = 4, E = 6, bound 3V-6 = 6 -> bound satisfied (test inconclusive)
K5      : V = 5, E = 10, bound 3V-6 = 9 -> not planar (bound violated)
K3,3    : V = 6, E = 9, bound 2V-4 = 8 -> not planar (bound violated)
cube    : V = 8, E = 12, bound 2V-4 = 12 -> bound satisfied (test inconclusive)
Petersen: V = 10, E = 15, bound 3V-6 = 24 -> bound satisfied (test inconclusive)
```

Every Platonic solid gives V − E + F = 2, and so does every Delaunay triangulation of random points, from 20 points to 2,000. Their edge counts also match E = 3V − 3 − h exactly, the formula that Euler's formula gives for triangulations when the h points on the outer boundary are taken into account. The edge bounds then prove non-planarity with simple arithmetic. K₅ has 10 edges where a planar graph on 5 vertices can have at most 9, and K₃,₃, being bipartite, has 9 edges where at most 8 are allowed. No drawing of either, however clever, avoids a crossing. The cube satisfies its bound and is planar. The Petersen graph also satisfies E ≤ 3V − 6, so the test is inconclusive: a bound can rule a graph out but never in. The Petersen graph is in fact not planar, which shows up through its girth of 5 (every face would need at least 5 edges, giving E ≤ 5(V − 2)/3 ≈ 13.3) or by finding K₃,₃ hidden inside it. The next lesson moves from the structure of graphs to flows through them: network flow and matching.

## Reference: graph theory

- Handshake lemma Σ deg = 2|E|; Havel–Hakimi decides whether a degree list is graphical; preferential attachment creates hubs.
- Trees: n − 1 edges; Cayley nⁿ⁻² labelled trees; Prüfer codes are a bijection; spanning trees = det of a Laplacian cofactor.
- Bipartite ⇔ no odd cycle (König), tested by BFS 2-colouring; chromatic number is NP-hard; greedy depends on order.
- Hamiltonian cycles: NP-complete; Held–Karp DP in O(2ⁿn²); Dirac's degree ≥ n/2 is sufficient; Warnsdorff's rule for knight's tours.
- Planar: V − E + F = 2; E ≤ 3V − 6, bipartite E ≤ 2V − 4; K₅ and K₃,₃ are not planar (Kuratowski).

As a transfer task, take a map of the counties or states of your own country as a graph of shared borders, check that it satisfies E ≤ 3V − 6, colour it greedily in several orders to find how few colours you can reach (the four-colour theorem promises four), and test whether it has a Hamiltonian cycle with Held–Karp if it has 25 or fewer regions. The next lesson is network flow and matching.
