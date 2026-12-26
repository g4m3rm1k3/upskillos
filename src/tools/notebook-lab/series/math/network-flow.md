# Network flow and matching

Water through pipes, cars along roads, data through cables and goods through supply chains all share one question: how much can get from a source to a destination when every link has a limited **capacity**? This is the **maximum flow** problem, and its answer comes with a matching certificate, the cheapest set of links whose removal cuts the source off, the **minimum cut**. The two always have the same value. That theorem, and the augmenting-path idea behind it, also solves problems that seem to have nothing to do with flow: assigning workers to jobs, proving that no assignment exists, cleaning noise out of images and pairing people according to their preferences.

This lesson computes maximum flows with the Edmonds–Karp algorithm and checks max-flow = min-cut against every possible cut; sees why the choice of augmenting path matters; finds maximum matchings in bipartite graphs, with **Hall's theorem** explaining when everyone can be matched and **König's theorem** certifying the answer; uses a minimum cut to restore a noisy image exactly; and finds **stable matchings** with the Gale–Shapley algorithm.

Prerequisites: [graph theory: degrees, paths and trees](#/notebook-lab?lesson=math-graph-theory), [linear programming](#/notebook-lab?lesson=math-linear-programming) and [integer programming](#/notebook-lab?lesson=math-integer-programming). Run the demos in order: the first one imports the libraries the rest use.

## 1. Maximum flow and minimum cut

A **flow network** is a directed graph with a source s, a sink t and a capacity on each edge. A flow assigns each edge an amount between 0 and its capacity, with what enters every other vertex equal to what leaves it. Its value is the net amount leaving s. A **cut** splits the vertices into a side S containing s and a side T containing t, and its capacity is the total capacity of edges from S to T. Every unit of flow must cross every cut, so no flow can exceed any cut's capacity. The **max-flow min-cut theorem** says the largest flow equals the smallest cut. The **Ford–Fulkerson** method finds both. Keep a **residual network** showing how much more can be pushed along each edge, including "undo" capacity backwards along edges that already carry flow. While some path from s to t has spare residual capacity, push its bottleneck amount along it. When no such path remains, the vertices still reachable from s form a cut whose capacity equals the flow. Choosing the shortest path each time by breadth-first search is the **Edmonds–Karp** algorithm.

::: math
\[ \max_{\text{flows } f} |f| \;=\; \min_{\text{cuts } (S,T)} \sum_{u \in S,\, v \in T} c(u, v) \]
In code: run Edmonds–Karp on a six-vertex network, list the minimum cut it finds, and check it against all 16 possible cuts; then check max flow = min cut on 50 random networks of 10 vertices by brute force over all 256 cuts, and against SciPy's maximum_flow.
:::

Predict before running: in the six-vertex network, the source's two outgoing edges have capacities 16 and 13. Can the maximum flow be 29?

```python type
import itertools
import math
import random
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from collections import deque
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import maximum_flow, breadth_first_order

def residual_graph(n, cap):
    res = {}
    adj = {v: set() for v in range(n)}
    for (u, v), c in cap.items():
        res[(u, v)] = res.get((u, v), 0) + c
        res.setdefault((v, u), 0)
        adj[u].add(v); adj[v].add(u)
    return res, adj

def bfs_path(res, adj, s, t):
    parent = {s: None}
    q = deque([s])
    while q and t not in parent:
        u = q.popleft()
        for w in sorted(adj[u]):
            if w not in parent and res[(u, w)] > 0:
                parent[w] = u; q.append(w)
    if t not in parent:
        return None, set(parent)
    path, v = [], t
    while parent[v] is not None:
        path.append((parent[v], v)); v = parent[v]
    return path[::-1], set(parent)

def edmonds_karp(n, cap, s, t):
    res, adj = residual_graph(n, cap)
    flow = augmentations = 0
    while True:
        path, reached = bfs_path(res, adj, s, t)
        if path is None:
            return flow, reached, augmentations
        b = min(res[e] for e in path)
        for u, v in path:
            res[(u, v)] -= b; res[(v, u)] += b
        flow += b; augmentations += 1

def cut_capacity(cap, S):
    return sum(c for (u, v), c in cap.items() if u in S and v not in S)

net = {(0, 1): 16, (0, 2): 13, (1, 3): 12, (2, 1): 4, (2, 4): 14, (3, 2): 9, (3, 5): 20, (4, 3): 7, (4, 5): 4}
flow, S, aug = edmonds_karp(6, net, 0, 5)
print(f"maximum flow {flow} found in {aug} augmentations; source side of the cut {sorted(S)};"
      f" cut edges {[(u, v, c) for (u, v), c in net.items() if u in S and v not in S]}, capacity {cut_capacity(net, S)}")
all_cuts = [(cut_capacity(net, {0} | set(extra)), sorted({0} | set(extra))) for r in range(5) for extra in itertools.combinations(range(1, 5), r)]
print(f"all {len(all_cuts)} cuts: smallest capacity {min(all_cuts)[0]}, largest {max(all_cuts)[0]}")

rng = random.Random(4)
agree_brute = agree_scipy = 0
for trial in range(50):
    n = 10
    cap = {(u, v): rng.randint(1, 20) for u in range(n) for v in range(n) if u != v and rng.random() < 0.3}
    f, _, _ = edmonds_karp(n, cap, 0, n - 1)
    best_cut = min(cut_capacity(cap, {0} | set(extra)) for r in range(n - 1) for extra in itertools.combinations(range(1, n - 1), r))
    rows_, cols_ = zip(*cap) if cap else ((), ())
    M = csr_matrix((np.array(list(cap.values()), dtype=np.int32), (np.array(rows_), np.array(cols_))), shape=(n, n))
    agree_brute += f == best_cut
    agree_scipy += f == maximum_flow(M, 0, n - 1).flow_value
print(f"50 random networks: max flow = min cut (brute force over 256 cuts) in {agree_brute}; agrees with SciPy in {agree_scipy}")
```

```output
maximum flow 23 found in 3 augmentations; source side of the cut [0, 1, 2, 4]; cut edges [(1, 3, 12), (4, 3, 7), (4, 5, 4)], capacity 23
all 16 cuts: smallest capacity 23, largest 62
50 random networks: max flow = min cut (brute force over 256 cuts) in 50; agrees with SciPy in 50
```

The source can send at most 29, but the maximum flow is 23. Edmonds–Karp finds it in 3 augmentations, and the vertices still reachable from the source at the end, {0, 1, 2, 4}, mark a cut through the edges 1→3 (12), 4→3 (7) and 4→5 (4), with capacity 12 + 7 + 4 = 23. Checking all 16 cuts confirms that none is smaller. So the cut is a **certificate**: anyone can add up three numbers and see that 23 is the best possible, with no need to trust the algorithm. In all 50 random networks the flow equals the smallest of the 256 cuts and agrees with SciPy. The theorem is a case of linear-programming duality. Maximum flow is a linear programme, and its dual asks for the cheapest way to separate s from t.

## 2. Choosing augmenting paths

Ford–Fulkerson works with any augmenting path, but the choice matters. In a diamond with capacities of 1,000 on its four outer edges and 1 on a middle edge, the best two paths finish in 2 augmentations. An unlucky choice that uses the middle edge every time, forwards and then backwards, pushes only 1 unit each time and needs 2,000. With irrational capacities a badly chosen sequence can even fail to finish. Edmonds–Karp's rule of taking the shortest path fixes this: the distance from s to t in the residual network never decreases, and each edge can be the bottleneck only a limited number of times at each distance, so it needs at most VE/2 augmentations whatever the capacities. Another good rule is to take the **fattest path**, the one with the largest bottleneck.

::: math
\[ \text{Edmonds–Karp: at most } \tfrac{1}{2}VE \text{ augmentations, so } O(VE^2) \text{ time}, \qquad \text{integer capacities} \Rightarrow \text{an integer maximum flow} \]
In code: count augmentations on the diamond using the longest augmenting path each time versus the shortest; then compare shortest-path, depth-first and fattest-path rules on random networks with capacities up to 1,000.
:::

Predict before running: on random networks of 30 vertices, roughly how many times more augmentations will depth-first search need than breadth-first search?

```python type
def dfs_path(res, adj, s, t):
    parent, stack = {s: None}, [s]
    while stack:
        u = stack.pop()
        if u == t:
            break
        for w in sorted(adj[u], reverse=True):
            if w not in parent and res[(u, w)] > 0:
                parent[w] = u; stack.append(w)
    if t not in parent:
        return None, set(parent)
    path, v = [], t
    while parent[v] is not None:
        path.append((parent[v], v)); v = parent[v]
    return path[::-1], set(parent)

def fattest_path(res, adj, s, t):
    best, parent, done = {s: math.inf}, {s: None}, set()
    while True:
        cand = [(b, v) for v, b in best.items() if v not in done]
        if not cand:
            break
        b, u = max(cand)
        done.add(u)
        for w in adj[u]:
            nb = min(b, res[(u, w)])
            if nb > 0 and nb > best.get(w, 0) and w not in done:
                best[w], parent[w] = nb, u
    if t not in parent:
        return None, set(parent)
    path, v = [], t
    while parent[v] is not None:
        path.append((parent[v], v)); v = parent[v]
    return path[::-1], set(parent)

def longest_path(res, adj, s, t):
    best = None
    def extend(path, seen):
        nonlocal best
        u = path[-1][1] if path else s
        if u == t:
            if best is None or len(path) > len(best):
                best = list(path)
            return
        for w in adj[u]:
            if w not in seen and res[(u, w)] > 0:
                extend(path + [(u, w)], seen | {w})
    extend([], {s})
    return best, None

def count_augmentations(n, cap, s, t, finder):
    res, adj = residual_graph(n, cap)
    flow = count = 0
    while True:
        path, _ = finder(res, adj, s, t)
        if path is None:
            return flow, count
        b = min(res[e] for e in path)
        for u, v in path:
            res[(u, v)] -= b; res[(v, u)] += b
        flow += b; count += 1

diamond = {(0, 1): 1000, (0, 2): 1000, (1, 2): 1, (1, 3): 1000, (2, 3): 1000}
for name, finder in (("shortest (BFS)", bfs_path), ("longest path", longest_path)):
    f, c = count_augmentations(4, diamond, 0, 3, finder)
    print(f"diamond, {name:15s}: flow {f}, augmentations {c}")

rng2 = random.Random(7)
rows = []
for trial in range(12):
    n = 30
    cap = {(u, v): rng2.randint(1, 1000) for u in range(n) for v in range(n) if u != v and rng2.random() < 0.15}
    counts = {name: count_augmentations(n, cap, 0, n - 1, fnd) for name, fnd in (("BFS", bfs_path), ("DFS", dfs_path), ("fattest", fattest_path))}
    assert len({f for f, _ in counts.values()}) == 1
    rows.append({"edges": len(cap), "max flow": counts["BFS"][0], **{name: c for name, (f, c) in counts.items()}})
table = pd.DataFrame(rows)
print(table.to_string(index=False))
print("mean augmentations:", table[["BFS", "DFS", "fattest"]].mean().round(1).to_dict())
```

```output
diamond, shortest (BFS) : flow 2000, augmentations 2
diamond, longest path   : flow 2000, augmentations 2000
 edges  max flow  BFS  DFS  fattest
   149      2700   12   14        6
   121       253    1    3        1
   127      1857    8   19        3
   126      1361   11   25        5
   149       673    3    9        2
   125       881    7    8        4
   136       875    5    5        4
   130      1088    7   12        5
   146      1267    6   14        4
   149      2611   17   23        8
   113        11    1    1        1
   126       451    2    5        2
mean augmentations: {'BFS': 6.7, 'DFS': 11.5, 'fattest': 3.8}
```

On the diamond, shortest paths finish in 2 augmentations of 1,000 each. Always taking the longest available path goes through the middle edge every time, forwards on one step and backwards, as an undo, on the next, and needs 2,000 augmentations of a single unit. The capacities, not the size of the graph, set the running time, which is what Edmonds–Karp's rule removes. On the random networks all three rules find the same maximum flow, as they must, but depth-first search, which follows long winding paths with small bottlenecks, needs more augmentations than breadth-first search: 11.5 against 6.7 on average, and up to three times as many on a single network. The fattest-path rule needs the fewest of all, 3.8 on average, since each step pushes as much as possible, though each of its searches costs more. Because every bottleneck is a whole number when the capacities are, the maximum flow found is always a whole number on every edge, the **integrality** property that the next section relies on.

## 3. Bipartite matching, Hall and König

A **matching** in a graph is a set of edges with no shared vertex. In a bipartite graph of workers and the tasks each is qualified for, a maximum matching assigns as many workers as possible. It is a flow problem: join s to every worker and every task to t with capacity 1, and point each qualification edge from worker to task. By integrality, a maximum flow uses each edge 0 or 1 times, so it is a maximum matching. The simplest algorithm searches for **augmenting paths** directly, paths that alternate between unmatched and matched edges and start and end at unmatched vertices, and flips them to grow the matching by one. **Hall's theorem** says every worker can be matched exactly when every group X of workers is qualified, between them, for at least |X| tasks. **König's theorem** says the maximum matching size equals the minimum number of vertices needed to touch every edge, a **vertex cover**. Both certificates come out of the final search.

::: math
\[ \text{perfect matching of } L \iff |N(X)| \ge |X| \ \ \forall X \subseteq L \ (\text{Hall}), \qquad \max |M| = \min |\text{vertex cover}| \ (\text{König}) \]
In code: match 10 workers to 10 tasks with augmenting paths; when no complete assignment exists, extract a group of workers who violate Hall's condition and a vertex cover the same size as the matching; check matching sizes against maximum flows on random bipartite graphs, and estimate how often a random bipartite graph has a perfect matching as the edge probability grows.
:::

Predict before running: with 40 workers and 40 tasks, each pair qualified independently with probability p, how large must p be before a complete assignment usually exists?

```python type
def max_matching(adj, n_right):
    match_r = [None] * n_right
    def augment(u, seen):
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                if match_r[v] is None or augment(match_r[v], seen):
                    match_r[v] = u
                    return True
        return False
    size = sum(augment(u, set()) for u in range(len(adj)))
    return size, match_r

def konig_certificates(adj, n_right, match_r):
    match_l = {u: v for v, u in enumerate(match_r) if u is not None}
    Z_left = {u for u in range(len(adj)) if u not in match_l}
    Z_right, frontier = set(), list(Z_left)
    while frontier:                                   # alternate: any edge from the left, matched edges back
        u = frontier.pop()
        for v in adj[u]:
            if v not in Z_right:
                Z_right.add(v)
                w = match_r[v]
                if w is not None and w not in Z_left:
                    Z_left.add(w); frontier.append(w)
    cover = [("worker", u) for u in range(len(adj)) if u not in Z_left] + [("task", v) for v in sorted(Z_right)]
    return sorted(Z_left), sorted(Z_right), cover

rng3 = random.Random(11)
workers = [sorted(rng3.sample(range(10), rng3.choice([1, 1, 2, 3]))) for _ in range(10)]
size, match_r = max_matching(workers, 10)
print("qualifications:", {f"W{u}": [f"T{v}" for v in vs] for u, vs in enumerate(workers)})
print(f"maximum matching: {size} of 10 workers placed:", {f"W{u}": f"T{v}" for v, u in enumerate(match_r) if u is not None})
X, NX, cover = konig_certificates(workers, 10, match_r)
print(f"Hall violation: workers {X} are qualified only for tasks {NX}: {len(X)} workers, {len(NX)} tasks")
print(f"Konig vertex cover of size {len(cover)} touching every edge: {all(('worker', u) in cover or ('task', v) in cover for u in range(10) for v in workers[u])}")

agree = 0
for trial in range(30):
    nL = nR = 15
    adj = [[v for v in range(nR) if rng3.random() < 0.12] for _ in range(nL)]
    cap = {(0, 1 + u): 1 for u in range(nL)}
    cap.update({(1 + u, 1 + nL + v): 1 for u in range(nL) for v in adj[u]})
    cap.update({(1 + nL + v, 1 + nL + nR): 1 for v in range(nR)})
    m, mr = max_matching(adj, nR)
    agree += m == edmonds_karp(nL + nR + 2, cap, 0, nL + nR + 1)[0] == len(konig_certificates(adj, nR, mr)[2])
print(f"\n30 random bipartite graphs: matching size = max flow = Konig cover size in {agree}")

rows = []
for p in (0.04, 0.06, 0.08, 0.10, 0.12, 0.15, 0.20):
    perfect = sum(max_matching([[v for v in range(40) if rng3.random() < p] for _ in range(40)], 40)[0] == 40 for _ in range(200))
    rows.append({"p": p, "expected qualifications per worker": 40 * p, "perfect matching": f"{perfect / 2:.0f}%"})
print(pd.DataFrame(rows).to_string(index=False), f"\n(ln 40 / 40 = {math.log(40) / 40:.3f})")
```

```output
qualifications: {'W0': ['T7', 'T8', 'T9'], 'W1': ['T2'], 'W2': ['T1', 'T2', 'T9'], 'W3': ['T1', 'T2', 'T4'], 'W4': ['T9'], 'W5': ['T0', 'T2', 'T7'], 'W6': ['T0'], 'W7': ['T3'], 'W8': ['T9'], 'W9': ['T7']}
maximum matching: 8 of 10 workers placed: {'W6': 'T0', 'W2': 'T1', 'W1': 'T2', 'W7': 'T3', 'W3': 'T4', 'W5': 'T7', 'W0': 'T8', 'W4': 'T9'}
Hall violation: workers [1, 4, 5, 6, 8, 9] are qualified only for tasks [0, 2, 7, 9]: 6 workers, 4 tasks
Konig vertex cover of size 8 touching every edge: True

30 random bipartite graphs: matching size = max flow = Konig cover size in 30
   p  expected qualifications per worker perfect matching
0.04                                 1.6               0%
0.06                                 2.4               0%
0.08                                 3.2               4%
0.10                                 4.0              28%
0.12                                 4.8              59%
0.15                                 6.0              88%
0.20                                 8.0              98%
(ln 40 / 40 = 0.092)
```

The augmenting-path search places as many workers as possible, and when it falls short it explains why. Here 8 of the 10 workers are placed. The 6 workers in the Hall violation, W1, W4, W5, W6, W8 and W9, are between them qualified for only 4 tasks, so at least 2 of them must go unplaced, however clever the assignment. The König cover is a set of workers and tasks touching every qualification edge, and it has 8 members, the same as the matching. Since each matched edge needs its own cover vertex, no matching can be larger: the cover proves the matching optimal, just as a minimum cut proves a flow optimal. In all 30 random bipartite graphs, matching size, maximum flow and cover size agree. In the random 40 × 40 graphs, perfect matchings almost never occur while each worker averages 3 qualifications or fewer, occur 59% of the time at 4.8, and 98% of the time at 8. The threshold sits near p = ln n / n ≈ 0.09, the point where isolated workers with no qualifications at all stop appearing. That is the usual obstacle, the smallest possible Hall violation.

::: challenge Maximum bipartite matching [medium]
Write `matching_size(adj, n_right)` where `adj[u]` lists the right-hand vertices (numbered 0 to n_right − 1) adjacent to left vertex u. Return the size of a maximum matching, found by augmenting paths: for each left vertex, try each neighbour, taking it if it is free or if its current partner can be moved to another neighbour.
```python starter
def matching_size(adj, n_right):
    used, size = set(), 0
    for nbrs in adj:
        for v in nbrs:
            if v not in used:
                used.add(v); size += 1
                break
    return size
```
```python solution
def matching_size(adj, n_right):
    match_r = [None] * n_right
    def augment(u, seen):
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                if match_r[v] is None or augment(match_r[v], seen):
                    match_r[v] = u
                    return True
        return False
    return sum(augment(u, set()) for u in range(len(adj)))
```
```python test
import random as _random
def _brute(adj, u=0, used=frozenset()):
    if u == len(adj):
        return 0
    return max([_brute(adj, u + 1, used)] + [1 + _brute(adj, u + 1, used | {v}) for v in adj[u] if v not in used])
assert matching_size([[0, 1], [0]], 2) == 2, "Greedy takes task 0 for worker 0 and gets stuck."
assert matching_size([[0], [0], [0]], 1) == 1, "Three workers, one task."
_rng = _random.Random(5)
for _ in range(40):
    _adj = [[v for v in range(6) if _rng.random() < 0.35] for _ in range(6)]
    assert matching_size(_adj, 6) == _brute(_adj), f"Wrong size for {_adj}."
"SUCCESS: You found maximum matchings with augmenting paths."
```
Hint: keep `match_r[v]`, the left partner of each right vertex, and write a recursive `augment(u, seen)` that tries to free a neighbour by re-matching its partner.
:::

## 4. Minimum cuts in images

Minimum cuts solve labelling problems exactly. Take a black-and-white image corrupted by noise that flips 20% of the pixels. A good restoration should agree with the observed pixels where it can, but also be **smooth**, with neighbouring pixels usually the same colour. Give each labelling an energy: a cost λ for each pixel whose label differs from the observation, plus a cost β for each pair of neighbouring pixels with different labels. Minimising this over all 2^{1600} labellings of a 40 × 40 image looks hopeless, but it is a minimum cut. Build a network with a vertex per pixel, an edge from s to each pixel with the cost of labelling it black, an edge from each pixel to t with the cost of labelling it white, and edges of capacity β between neighbours. A cut assigns each pixel a side, its capacity is exactly the energy of that labelling, and the minimum cut is the best labelling. This **graph cut** method was a mainstay of computer vision for segmentation and stereo.

::: math
\[ E(x) = \lambda \sum_p [x_p \ne y_p] + \beta \sum_{p \sim q} [x_p \ne x_q], \qquad \min_x E(x) = \text{minimum } s\text{–}t \text{ cut} \]
In code: corrupt a 40 × 40 picture with 20% flipped pixels, restore it by a minimum cut for several values of β using SciPy's maximum_flow, read the labelling from the residual network, and compare the error rate with the noisy image and with a 3 × 3 majority filter.
:::

Predict before running: the noisy image has about 20% of its pixels wrong. What error rate will the best smoothing weight β reach?

```python type
H = W = 40
yy, xx = np.mgrid[0:H, 0:W]
truth = (((yy - 20) ** 2 + (xx - 14) ** 2 < 120) | ((abs(yy - 22) < 13) & (abs(xx - 30) < 5))).astype(int)
rng4 = np.random.default_rng(1)
noisy = truth ^ (rng4.random((H, W)) < 0.2)

def graph_cut_restore(obs, lam, beta):
    n = H * W
    s, t = n, n + 1
    rows_, cols_, caps = [], [], []
    for i in range(H):
        for j in range(W):
            p = i * W + j
            rows_ += [s, p]; cols_ += [p, t]
            caps += [lam if obs[i, j] == 1 else 0, lam if obs[i, j] == 0 else 0]     # cost of white, cost of black
            for di, dj in ((0, 1), (1, 0)):
                if i + di < H and j + dj < W:
                    q = (i + di) * W + j + dj
                    rows_ += [p, q]; cols_ += [q, p]; caps += [beta, beta]
    C = csr_matrix((np.array(caps, dtype=np.int32), (rows_, cols_)), shape=(n + 2, n + 2))
    result = maximum_flow(C, s, t)
    R = (C - result.flow).tocsr()
    R.data[R.data <= 0] = 0
    R.eliminate_zeros()
    source_side = breadth_first_order(R, s, directed=True, return_predecessors=False)
    label = np.zeros(n + 2, dtype=int)
    label[source_side] = 1
    return label[:n].reshape(H, W), result.flow_value

lam = 14                                    # about 10 * ln(0.8 / 0.2)
rows = []
for beta in (0, 3, 6, 10, 15, 25, 40):
    restored, energy = graph_cut_restore(noisy, lam, beta)
    rows.append({"beta": beta, "minimum energy": energy, "error rate": f"{(restored != truth).mean():.1%}"})
padded = np.pad(noisy, 1, mode="edge")
majority = (sum(padded[di:di + H, dj:dj + W] for di in range(3) for dj in range(3)) >= 5).astype(int)
print(f"noisy image error rate {(noisy != truth).mean():.1%}; 3x3 majority filter {(majority != truth).mean():.1%}")
print(pd.DataFrame(rows).to_string(index=False))
best, _ = graph_cut_restore(noisy, lam, 10)
fig, axes = plt.subplots(1, 4, figsize=(11, 3))
for ax, img, title in zip(axes, (truth, noisy, majority, best), ("truth", "20% of pixels flipped", "majority filter", "minimum cut, beta = 10")):
    ax.imshow(img, cmap="gray_r"); ax.set_title(title); ax.axis("off")
plt.tight_layout(); plt.show()
```

```output
noisy image error rate 19.0%; 3x3 majority filter 5.4%
 beta  minimum energy error rate
    0               0      19.0%
    3            3060      19.0%
    6            4756       5.6%
   10            5418       3.2%
   15            6072       3.1%
   25            7260       4.9%
   40            8826       7.4%
```

With β = 0 there is no reward for smoothness, so the minimum cut just copies the noisy image and the error stays at 19.0%. β = 3 is still too weak to overturn a single pixel's evidence, since a lone flipped pixel has 4 neighbours and 4 × 3 < 14. Once 4β exceeds λ, isolated flipped pixels cost more to keep than to correct, and the error rate falls to 3.2% at β = 10 and 3.1% at β = 15, below the majority filter's 5.4%, which rounds corners and leaves clumps of noise. Push β too far and smoothness wins over the evidence: thin parts of the picture, such as the bar, start to be eaten away, and the error rises again, to 7.4% at β = 40. The β column is a modelling choice, but for each choice the minimum cut gives the exact optimum of the energy, not an approximation, among an astronomically large number of labellings. Its value is the "minimum energy" column, the maximum flow. Exactness holds for two labels with smoothness costs like these. With three or more labels the problem becomes NP-hard, and graph-cut methods solve it approximately by a sequence of two-label cuts.

## 5. Stable matching

Sometimes both sides have preferences: students and schools, doctors and hospitals, applicants and jobs. A matching is **unstable** if some pair who are not matched to each other would both rather be together than with their assigned partners, since they have every reason to break away. The **Gale–Shapley** algorithm always finds a stable matching. Each unmatched proposer proposes to the most preferred receiver who has not yet rejected them. Each receiver holds on to the best offer so far and rejects the rest. Receivers' partners only improve and proposers work down their lists, so it ends after at most n² proposals with everyone matched and no unstable pair. It is also lopsided: every proposer gets the best partner they could have in any stable matching, and every receiver gets the worst. It is used to assign doctors to hospitals in the United States and pupils to schools in several cities.

::: math
\[ (p, r) \text{ blocks } M \iff r \succ_p M(p) \text{ and } p \succ_r M(r), \qquad \text{proposals} \le n^2, \quad \mathbb{E}[\text{proposals}] \approx n H_n \]
In code: run Gale–Shapley on random preferences for 6 people per side, check every one of the 720 matchings for stability, and confirm that each proposer gets their best stable partner; then, for 200 per side, compare the average rank of the partner each side gets, with proposers and receivers swapped.
:::

Predict before running: with 200 proposers and 200 receivers ranking each other at random, what rank will the average proposer's partner have on their list, and what will the average receiver's be?

```python type
def gale_shapley(prop_pref, recv_pref):
    n = len(prop_pref)
    rank = [{p: i for i, p in enumerate(r)} for r in recv_pref]
    next_choice, holder = [0] * n, [None] * n
    free, proposals = deque(range(n)), 0
    while free:
        p = free.popleft()
        r = prop_pref[p][next_choice[p]]
        next_choice[p] += 1; proposals += 1
        if holder[r] is None:
            holder[r] = p
        elif rank[r][p] < rank[r][holder[r]]:
            free.append(holder[r]); holder[r] = p
        else:
            free.append(p)
    match = [None] * n
    for r, p in enumerate(holder):
        match[p] = r
    return match, proposals

def blocking_pairs(match, prop_pref, recv_pref):
    n = len(match)
    partner_of = {r: p for p, r in enumerate(match)}
    prank = [{r: i for i, r in enumerate(pp)} for pp in prop_pref]
    rrank = [{p: i for i, p in enumerate(rp)} for rp in recv_pref]
    return [(p, r) for p in range(n) for r in range(n)
            if prank[p][r] < prank[p][match[p]] and rrank[r][p] < rrank[r][partner_of[r]]]

def random_prefs(n, rng):
    return [rng.sample(range(n), n) for _ in range(n)]

rng5 = random.Random(2)
P, Rp = random_prefs(6, rng5), random_prefs(6, rng5)
gs, props = gale_shapley(P, Rp)
stable = [m for m in itertools.permutations(range(6)) if not blocking_pairs(list(m), P, Rp)]
best_stable = [min(P[p].index(m[p]) for m in stable) for p in range(6)]
print(f"6 per side: Gale-Shapley matching {gs} after {props} proposals; blocking pairs {blocking_pairs(gs, P, Rp)}")
print(f"{len(stable)} of 720 matchings are stable; every proposer gets their best stable partner: {[P[p].index(gs[p]) for p in range(6)] == best_stable}")
some_unstable = next(m for m in itertools.permutations(range(6)) if blocking_pairs(list(m), P, Rp))
print(f"an unstable matching {list(some_unstable)} has blocking pairs {blocking_pairs(list(some_unstable), P, Rp)[:3]}")

rows = []
for trial in range(5):
    n = 200
    A, B = random_prefs(n, rng5), random_prefs(n, rng5)
    m, props = gale_shapley(A, B)
    assert not blocking_pairs(m, A, B)
    a_rank = np.mean([A[p].index(m[p]) + 1 for p in range(n)])
    b_rank = np.mean([B[m[p]].index(p) + 1 for p in range(n)])
    m2, _ = gale_shapley(B, A)
    rows.append({"proposals": props, "proposer avg rank": round(float(a_rank), 1), "receiver avg rank": round(float(b_rank), 1),
                 "same matching if B proposes": all(m2[m[p]] == p for p in range(n))})
print(pd.DataFrame(rows).to_string(index=False))
print(f"n H_n = {200 * sum(1 / k for k in range(1, 201)):.0f};  ln n = {math.log(200):.1f};  n / ln n = {200 / math.log(200):.1f}")
```

```output
6 per side: Gale-Shapley matching [5, 2, 3, 0, 4, 1] after 8 proposals; blocking pairs []
2 of 720 matchings are stable; every proposer gets their best stable partner: True
an unstable matching [0, 1, 2, 3, 4, 5] has blocking pairs [(1, 2), (1, 4), (3, 0)]
 proposals  proposer avg rank  receiver avg rank  same matching if B proposes
      1341                6.7               26.5                        False
       934                4.7               43.4                        False
      1489                7.4               28.5                        False
       991                5.0               38.6                        False
       889                4.4               41.3                        False
n H_n = 1176;  ln n = 5.3;  n / ln n = 37.7
```

On the small example, Gale–Shapley's matching has no blocking pair, and checking all 720 matchings confirms both that only 2 are stable and that each proposer receives the best partner available in any of them. Most matchings are unstable, and the printed one shows pairs who would leave their partners for each other. With 200 per side and random preferences, the number of proposals is close to n·Hₙ ≈ 1,176, far below the worst case of 40,000. The proposers end up, on average, with between their 4th and 7th choice, close to ln n ≈ 5.3, while receivers average between their 26th and 43rd, close to n / ln n ≈ 38. When the other side proposes, the matching was different in all five trials, with the advantage reversed. Which side proposes is therefore a policy decision, and the doctor-matching programme in the United States was redesigned in the 1990s so that the applicants propose. Stability is also strategy-proof for proposers: none can gain by lying about their preferences.

::: challenge Checking stability [easy]
Write `is_stable(match, prop_pref, recv_pref)` where `match[p]` is the receiver matched to proposer p, and `prop_pref[p]` and `recv_pref[r]` list partners from most to least preferred. Return True when no proposer p and receiver r, not matched to each other, both prefer each other to their current partners.
```python starter
def is_stable(match, prop_pref, recv_pref):
    return len(set(match)) == len(match)
```
```python solution
def is_stable(match, prop_pref, recv_pref):
    n = len(match)
    partner_of = {r: p for p, r in enumerate(match)}
    for p in range(n):
        for r in prop_pref[p][: prop_pref[p].index(match[p])]:
            if recv_pref[r].index(p) < recv_pref[r].index(partner_of[r]):
                return False
    return True
```
```python test
_P = [[0, 1], [0, 1]]
_R = [[1, 0], [0, 1]]
assert is_stable([1, 0], _P, _R), "Receiver 0 prefers proposer 1, who prefers receiver 0: matching 1 with 0 is stable."
assert not is_stable([0, 1], _P, _R), "Proposer 1 and receiver 0 prefer each other."
_P3 = [[0, 1, 2], [1, 0, 2], [0, 2, 1]]
_R3 = [[2, 0, 1], [0, 1, 2], [1, 2, 0]]
assert is_stable([1, 2, 0], _P3, _R3), "No pair prefers each other here."
assert not is_stable([0, 1, 2], _P3, _R3) and not is_stable([1, 0, 2], _P3, _R3), "These matchings have blocking pairs."
"SUCCESS: You checked matchings for blocking pairs."
```
Hint: for each proposer, look only at receivers they rank above their current partner, and ask whether that receiver ranks the proposer above their own partner.
:::

## Reference: network flow and matching

- Max-flow min-cut: the largest flow equals the smallest cut capacity; the reachable set in the final residual network gives the cut, a certificate.
- Ford–Fulkerson augments along residual paths; Edmonds–Karp (shortest paths) needs at most VE/2 augmentations; integer capacities give integer flows.
- Bipartite matching is unit-capacity flow; augmenting paths grow it; Hall's condition decides perfect matchings; König: max matching = min vertex cover.
- Graph cuts: two-label energies with smoothness terms are minimised exactly by one minimum cut.
- Gale–Shapley finds a stable matching in at most n² proposals, best for proposers and worst for receivers.

As a transfer task, take a small real allocation problem, such as volunteers and shifts or students and project topics, write down who can take what, find a maximum matching, and if not everyone can be placed, use the Hall violation to say exactly which group is short of options and what single change would fix it. The next lesson leaves graphs for the integers: divisibility, primes and the Euclidean algorithm.
