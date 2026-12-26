# Integer programming

A linear programme can recommend building 14.5 tables or opening 0.4 of a warehouse. Often that is fine: round, or treat the numbers as rates. But many decisions are indivisible: a warehouse is opened or not, a machine is assigned to a job or not, a route uses an edge or not, a project is funded or not. Requiring some variables to be integers, often 0 or 1, gives an **integer programme** (or a mixed-integer programme when only some variables are integer). The modelling power is enormous: yes/no decisions, fixed costs, logical conditions and sequencing all become linear constraints on binary variables.

The price is difficulty. The feasible set is no longer convex, just a scattering of lattice points, so the vertex argument and duality of the [linear programming lesson](#/notebook-lab?lesson=math-linear-programming) no longer guarantee anything, and in general integer programming is NP-hard. Yet solvers routinely handle problems with thousands of integer variables, using **branch and bound**: solve the LP **relaxation** (dropping integrality) for a bound, split on a fractional variable, and discard any branch whose bound cannot beat the best integer solution found so far.

This lesson shows why rounding an LP solution can fail, implements branch and bound on top of linprog, uses scipy's MILP solver to model fixed costs with binary variables, and explains why some integer problems are as easy as LPs. Prerequisites: [linear programming](#/notebook-lab?lesson=math-linear-programming), [convex functions and convex sets](#/notebook-lab?lesson=math-convexity) and [constrained optimisation](#/notebook-lab?lesson=math-lagrange-multipliers). Run the demos in order: the first one imports the libraries the rest use.

## 1. Rounding is not enough

The LP relaxation's optimum is a vertex of the polygon, generally with fractional coordinates. The integer optimum is the best **lattice point** inside the polygon, and it need not be anywhere near the LP vertex. Rounding the LP solution can produce an infeasible point, or a feasible point far from the best. For small problems we can simply enumerate all lattice points to see the truth.

::: math
\[ \max\ 5x + 8y \quad \text{s.t.}\quad x + y \le 6.5,\ \ 5x + 9y \le 45,\ \ x, y \ge 0,\ \ x, y \in \mathbb Z \]
In code: solve the LP relaxation with linprog; round its solution in all four ways and check feasibility and value; enumerate all integer points in the region to find the true integer optimum; plot the polygon, the lattice points and the three candidate answers.
:::

Predict before running: will the best integer point be one of the roundings of the LP solution?

```python type
import math
import itertools
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy.optimize import linprog, milp, LinearConstraint, Bounds, linear_sum_assignment

c = np.array([5.0, 8.0])
A = np.array([[1.0, 1.0], [5.0, 9.0]])
b = np.array([6.5, 45.0])
lp = linprog(-c, A_ub=A, b_ub=b, bounds=[(0, None)] * 2, method="highs")
print(f"LP relaxation: x = {lp.x.round(4)}, value {-lp.fun:.4f}")
for fx, fy in itertools.product((math.floor, math.ceil), repeat=2):
    pt = np.array([fx(lp.x[0]), fy(lp.x[1])], float)
    feas = np.all(A @ pt <= b + 1e-9)
    print(f"   rounding to {pt.astype(int)}: feasible {feas}, value {c @ pt:.0f}")
pts = np.array([(x, y) for x in range(0, 10) for y in range(0, 10) if np.all(A @ np.array([x, y]) <= b + 1e-9)], float)
best = pts[np.argmax(pts @ c)]
print(f"integer optimum by enumeration over {len(pts)} lattice points: {best.astype(int)}, value {c @ best:.0f}")
fig, ax = plt.subplots(figsize=(5, 4))
poly = np.array([[0, 0], [6.5, 0], [lp.x[0], lp.x[1]], [0, 5]])
ax.fill(poly[:, 0], poly[:, 1], alpha=0.25)
ax.plot(pts[:, 0], pts[:, 1], "k.", ms=5)
ax.plot(*lp.x, "b*", ms=12, label="LP optimum")
ax.plot(*best, "r*", ms=12, label="integer optimum")
ax.legend(); ax.set_xlabel("x"); ax.set_ylabel("y")
plt.show()
```

```output
LP relaxation: x = [3.375 3.125], value 41.8750
   rounding to [3 3]: feasible True, value 39
   rounding to [3 4]: feasible False, value 47
   rounding to [4 3]: feasible False, value 44
   rounding to [4 4]: feasible False, value 52
integer optimum by enumeration over 25 lattice points: [0 5], value 40
```

The LP optimum is the vertex where both constraints bind, at fractional coordinates. Of its four roundings, every one that rounds a coordinate up is infeasible, and the only feasible one, (3, 3), is worth 39. Enumeration finds the best integer point elsewhere, at (0, 5) with value 40, a lattice point nowhere near the LP vertex. The gap between the LP value and the integer optimum, the **integrality gap**, is the price of indivisibility. For two variables enumeration is easy; with 50 binary variables there are 2⁵⁰ ≈ 10¹⁵ combinations, so a smarter search is essential.

::: challenge Check a rounded plan [easy]
Write `round_check(x, A, b, c)` that rounds each entry of x to the nearest integer and returns a tuple `(rounded, feasible, value)`: the rounded vector as an integer NumPy array, whether A·rounded ≤ b holds within 10⁻⁹, and cᵀ·rounded as a float.
```python starter
def round_check(x, A, b, c):
    r = np.asarray(x, float)
    return (r, True, float(np.dot(c, r)))
```
```python solution
def round_check(x, A, b, c):
    r = np.rint(np.asarray(x, float)).astype(int)
    feasible = bool(np.all(np.asarray(A, float) @ r <= np.asarray(b, float) + 1e-9))
    return (r, feasible, float(np.dot(c, r)))
```
```python test
_r, _f, _v = round_check(lp.x, A, b, c)
assert _r.dtype.kind == "i" and _r.tolist() == np.rint(lp.x).astype(int).tolist(), "Rounded to integers."
assert _f == bool(np.all(A @ np.rint(lp.x) <= b + 1e-9)), "Feasibility checked against the constraints."
_r2, _f2, _v2 = round_check([1.4, 2.6], [[1, 1]], [4], [1, 1])
assert _r2.tolist() == [1, 3] and _f2 and _v2 == 4.0, "A feasible rounding."
assert round_check([2.6, 2.6], [[1, 1]], [5], [1, 1])[1] is False, "Rounding up can break a constraint."
"SUCCESS: You checked a rounded LP solution."
```
Hint: Use `np.rint` then `astype(int)`; test the constraints with a matrix product.
:::

## 2. Branch and bound

Branch and bound searches a tree of subproblems. At each node, solve the LP relaxation with the node's extra bounds. If it is infeasible, or its value is no better than the best integer solution found so far (the **incumbent**), **prune** the node: nothing below it can help. If its solution is all-integer, it becomes a new incumbent. Otherwise pick a fractional variable xⱼ = v and **branch** into two children, one with xⱼ ≤ ⌊v⌋ and one with xⱼ ≥ ⌈v⌉, which together exclude the fractional point but keep every integer point. Because every LP relaxation bounds the integer values beneath it, the method is exact, and good bounds prune most of the tree.

::: math
\[ z_{\text{IP}} \le z_{\text{LP}}(\text{node}) \ \text{for every integer point below the node}; \qquad \text{prune if } z_{\text{LP}}(\text{node}) \le z_{\text{incumbent}} \]
In code: a depth-first branch and bound using linprog for the relaxations; solve the section 1 problem and a 0–1 knapsack with 25 items; count the nodes explored and compare with the 2²⁵ ≈ 3.4 × 10⁷ subsets of brute force; check the knapsack answer against scipy's milp.
:::

Predict before running: roughly what fraction of the 2²⁵ subsets will branch and bound need to examine?

```python type
def branch_and_bound(c, A, b, bounds):
    best_val, best_x, nodes = -np.inf, None, 0
    stack = [list(bounds)]
    while stack:
        bnds = stack.pop()
        nodes += 1
        r = linprog(-c, A_ub=A, b_ub=b, bounds=bnds, method="highs")
        if r.status != 0 or -r.fun <= best_val + 1e-9:
            continue
        frac = [j for j, v in enumerate(r.x) if abs(v - round(v)) > 1e-7]
        if not frac:
            best_val, best_x = -r.fun, np.round(r.x)
            continue
        j = max(frac, key=lambda k: abs(r.x[k] - round(r.x[k])))
        v = r.x[j]
        lo, hi = bnds[j]
        down = list(bnds); down[j] = (lo, math.floor(v))
        up = list(bnds); up[j] = (math.ceil(v), hi)
        stack.extend([down, up])
    return best_x, best_val, nodes
xb, vb, nb = branch_and_bound(c, A, b, [(0, None), (0, None)])
print(f"section 1 problem: x = {xb.astype(int)}, value {vb:.0f}, nodes explored {nb}")
rng = np.random.default_rng(210)
n_items = 25
weights = rng.integers(5, 40, n_items).astype(float)
values = (weights * rng.uniform(0.8, 1.6, n_items)).round()
capacity = 0.4 * weights.sum()
xk, vk, nk = branch_and_bound(values, weights[None, :], np.array([capacity]), [(0, 1)] * n_items)
ref = milp(-values, constraints=LinearConstraint(weights[None, :], -np.inf, capacity), integrality=np.ones(n_items), bounds=Bounds(0, 1))
print(f"knapsack with {n_items} items: value {vk:.0f} (milp {-ref.fun:.0f}), weight used {weights @ xk:.0f} of {capacity:.0f}")
print(f"nodes explored {nk}, versus {2 ** n_items:,} subsets: fraction {nk / 2 ** n_items:.1e}")
```

```output
section 1 problem: x = [0 5], value 40, nodes explored 21
knapsack with 25 items: value 319 (milp 319), weight used 213 of 213
nodes explored 457, versus 33,554,432 subsets: fraction 1.4e-05
```

Branch and bound finds the same integer optimum as enumeration for the small problem after exploring 21 nodes. For the 25-item knapsack it finds the optimal packing, agreeing with scipy's MILP solver, after exploring a few hundred nodes or so, a tiny fraction of the 33 million subsets: most branches are pruned because their LP bound already falls short of a packing found earlier. The knapsack's LP relaxation is particularly informative, since it fills the bag greedily by value per unit weight and takes a fraction of only one item, which is why its bounds prune so effectively. Industrial solvers add cutting planes, presolve, heuristics for good incumbents and careful branching rules, but the core is this loop.

## 3. Modelling with binary variables

Binary variables express decisions that linear constraints alone cannot. A **fixed cost**, paid only if a facility is used at all, is modelled with a binary yᵢ (open or not): the cost term fᵢyᵢ goes into the objective, and a **big-M** constraint, (shipments from i) ≤ Mᵢ yᵢ, forbids using a closed facility. Logical conditions follow similarly: "at most two of these" is y₁ + y₂ + y₃ ≤ 2; "if A then B" is y_A ≤ y_B.

The demo solves a small **facility location** problem: choose which of five candidate warehouses to open, each with a fixed weekly cost and a capacity, and how to supply twelve shops from the open ones at least total cost, then compares it with what the LP relaxation would suggest.

::: math
\[ \min \sum_i f_i y_i + \sum_{i,j} c_{ij} x_{ij} \quad \text{s.t.}\quad \sum_i x_{ij} = d_j,\ \ \sum_j x_{ij} \le K_i y_i,\ \ x_{ij} \ge 0,\ \ y_i \in \{0, 1\} \]
In code: random locations for 5 warehouses and 12 shops, shipping cost proportional to distance, demands, capacities and fixed costs; build the variable vector (5 binaries, then 60 shipments) and the constraint matrices; solve with milp; solve the relaxation (y between 0 and 1) with linprog; compare costs and the y values.
:::

Predict before running: in the LP relaxation, will the opening variables y come out as 0s and 1s?

```python type
nw, ns = 5, 12
wh = rng.uniform(0, 10, (nw, 2)); shops = rng.uniform(0, 10, (ns, 2))
cost = np.linalg.norm(wh[:, None, :] - shops[None, :, :], axis=2)
demand = rng.integers(10, 30, ns).astype(float)
capacity_w = np.full(nw, demand.sum() * 0.45)
fixed = rng.uniform(150, 300, nw).round()
nv = nw + nw * ns
cvec = np.concatenate([fixed, cost.ravel()])
A_eq = np.zeros((ns, nv)); A_cap = np.zeros((nw, nv))
for j in range(ns):
    for i in range(nw):
        A_eq[j, nw + i * ns + j] = 1.0
for i in range(nw):
    A_cap[i, nw + i * ns: nw + (i + 1) * ns] = 1.0
    A_cap[i, i] = -capacity_w[i]
cons = [LinearConstraint(A_eq, demand, demand), LinearConstraint(A_cap, -np.inf, 0.0)]
integrality = np.concatenate([np.ones(nw), np.zeros(nw * ns)])
ub = np.concatenate([np.ones(nw), np.full(nw * ns, np.inf)])
sol = milp(cvec, constraints=cons, integrality=integrality, bounds=Bounds(0, ub))
relax = linprog(cvec, A_ub=A_cap, b_ub=np.zeros(nw), A_eq=A_eq, b_eq=demand, bounds=list(zip(np.zeros(nv), ub)), method="highs")
y_int, y_lp = sol.x[:nw], relax.x[:nw]
print(f"MILP: open warehouses {np.flatnonzero(y_int > 0.5).tolist()}, total cost {sol.fun:.1f} (fixed {fixed @ y_int:.0f} + shipping {sol.fun - fixed @ y_int:.1f})")
print(f"LP relaxation: y = {y_lp.round(3)}, cost {relax.fun:.1f}; integrality gap {100 * (sol.fun - relax.fun) / sol.fun:.1f}%")
```

```output
MILP: open warehouses [0, 2, 3], total cost 1185.9 (fixed 524 + shipping 661.9)
LP relaxation: y = [0.482 0.    1.    0.393 0.347], cost 1051.7; integrality gap 11.3%
```

The MILP solution opens a subset of the warehouses, trading their fixed costs against shorter shipping distances, and reports the split between the two kinds of cost. The LP relaxation, allowed to "open" warehouses fractionally, sets each y to just the fraction needed to cover its shipments, paying only a fraction of each fixed cost, so its cost is a lower bound below the true optimum by the integrality gap. Its fractional y values are not a usable plan: rounding them would either violate capacity or open more warehouses than necessary. Big-M constraints are only as good as their M: here M is the warehouse capacity, the smallest valid value, which keeps the relaxation as tight as possible; a carelessly large M would weaken the bounds and slow branch and bound.

## 4. When integer problems are easy

Some integer programmes are no harder than LPs: their LP relaxation always has an integer optimal vertex, so the simplex method finds an integer answer without any branching. This happens when the constraint matrix is **totally unimodular** (every square submatrix has determinant 0, 1 or −1) and the right-hand sides are integers. The constraint matrices of network-flow problems, including transportation and **assignment** problems, have this property. By contrast, problems such as vertex cover, where each edge of a graph must have at least one endpoint chosen, have LP relaxations with fractional vertices (choose ½ of every vertex of a triangle).

::: math
\[ \text{assignment: } \min\sum_{i,j}C_{ij}x_{ij},\ \ \sum_j x_{ij} = 1,\ \sum_i x_{ij} = 1,\ \ x_{ij} \ge 0 \ \Rightarrow\ \text{LP optimum is a permutation matrix} \]
In code: an 8 × 8 assignment problem solved as an LP with linprog (no integrality) and with the Hungarian algorithm (scipy's linear_sum_assignment); check that the LP solution is all 0s and 1s; then the LP relaxation of vertex cover on a 5-cycle, which is fractional.
:::

Predict before running: will the LP relaxation of the assignment problem have any fractional entries?

```python type
m = 8
C = rng.integers(1, 50, (m, m)).astype(float)
A_rows = np.kron(np.eye(m), np.ones(m))
A_cols = np.kron(np.ones(m), np.eye(m))
lp_assign = linprog(C.ravel(), A_eq=np.vstack([A_rows, A_cols]), b_eq=np.ones(2 * m), bounds=[(0, None)] * (m * m), method="highs")
Xa = lp_assign.x.reshape(m, m)
rows_h, cols_h = linear_sum_assignment(C)
frac_entries = int(np.sum((Xa > 1e-9) & (Xa < 1 - 1e-9)))
print(f"assignment LP cost {lp_assign.fun:.0f}; Hungarian algorithm cost {C[rows_h, cols_h].sum():.0f}; fractional entries in the LP solution: {frac_entries}")
print("LP assignment (row -> column):", [int(np.argmax(r)) for r in Xa], " Hungarian:", cols_h.tolist())
edges = [(k, (k + 1) % 5) for k in range(5)]
A_vc = np.zeros((5, 5))
for e, (u, v) in enumerate(edges):
    A_vc[e, u] = A_vc[e, v] = -1.0
vc_lp = linprog(np.ones(5), A_ub=A_vc, b_ub=-np.ones(5), bounds=[(0, 1)] * 5, method="highs")
vc_ip = milp(np.ones(5), constraints=LinearConstraint(A_vc, -np.inf, -1.0), integrality=np.ones(5), bounds=Bounds(0, 1))
print(f"vertex cover of a 5-cycle: LP relaxation x = {vc_lp.x.round(3)}, value {vc_lp.fun:.2f}; integer optimum value {vc_ip.fun:.0f}")
```

```output
assignment LP cost 71; Hungarian algorithm cost 71; fractional entries in the LP solution: 0
LP assignment (row -> column): [7, 5, 4, 2, 1, 6, 3, 0]  Hungarian: [7, 5, 4, 2, 1, 6, 3, 0]
vertex cover of a 5-cycle: LP relaxation x = [0.5 0.5 0.5 0.5 0.5], value 2.50; integer optimum value 3
```

The assignment LP, solved with no integrality requirement at all, returns a solution made entirely of 0s and 1s, a permutation, with the same cost as the specialised Hungarian algorithm. Total unimodularity guarantees that every vertex of its feasible region is integral, so the simplex method can only land on a valid assignment. Vertex cover on a 5-cycle is different: the LP relaxation puts ½ on every vertex, for a value of 2.5, while the best integer cover needs 3 vertices. Recognising which kind of problem one has decides whether a plain LP suffices or branch and bound is needed.

::: challenge 0–1 knapsack by dynamic programming [medium]
For integer weights, the 0–1 knapsack can be solved exactly by dynamic programming over capacities: best[w] is the largest value achievable with total weight at most w; for each item, update best[w] = max(best[w], best[w − weight] + value) for w from the capacity down to the item's weight. Write `knapsack_dp(weights, values, capacity)` returning the optimal total value as a float.
```python starter
def knapsack_dp(weights, values, capacity):
    order = np.argsort(-np.asarray(values) / np.asarray(weights))
    total, used = 0.0, 0
    for i in order:
        if used + weights[i] <= capacity:
            used += weights[i]; total += values[i]
    return float(total)
```
```python solution
def knapsack_dp(weights, values, capacity):
    best = np.zeros(int(capacity) + 1)
    for wt, val in zip(weights, values):
        wt = int(wt)
        for w in range(int(capacity), wt - 1, -1):
            best[w] = max(best[w], best[w - wt] + val)
    return float(best[int(capacity)])
```
```python test
assert knapsack_dp([10, 20, 30], [60, 100, 120], 50) == 220.0, "Classic example: greedy by ratio gives 160."
assert knapsack_dp(weights.astype(int), values, int(capacity)) == vk, "Matches branch and bound on the 25-item knapsack."
assert knapsack_dp([5], [10], 4) == 0.0, "Nothing fits."
"SUCCESS: You solved the knapsack exactly by dynamic programming."
```
Hint: Loop w downwards so each item is used at most once; best[capacity] is the answer.
:::

## 5. Optimality gaps and early stopping

For large problems, proving optimality can take far longer than finding a good solution. Branch-and-bound solvers report two numbers as they run: the best integer solution found (an upper bound for a minimisation) and the best bound from the open nodes' relaxations (a lower bound). Their relative difference, the **optimality gap**, says how far the current solution could possibly be from the optimum. Stopping when the gap falls below 1% gives a solution guaranteed to be within 1% of the best, often in a fraction of the time.

The demo solves larger random knapsacks with scipy's milp under different gap tolerances and time limits, recording the solution value and the reported gap.

::: math
\[ \text{gap} = \frac{|z_{\text{incumbent}} - z_{\text{bound}}|}{|z_{\text{incumbent}}|}, \qquad z_{\text{bound}} \le z^* \le z_{\text{incumbent}}\ \ \text{(minimisation)} \]
In code: a 0–1 knapsack with 300 items and correlated weights and values (a harder kind); solve with milp at mip_rel_gap = 0.05, 0.01 and 0 (proved optimal), reporting value, the solver's reported gap and the node count; compare with the LP relaxation bound.
:::

Predict before running: how much better will the proved-optimal solution be than the one accepted at a 5% gap?

```python type
n_big = 300
w_big = rng.integers(10, 100, n_big).astype(float)
v_big = w_big + 10.0
cap_big = 0.5 * w_big.sum()
lp_big = linprog(-v_big, A_ub=w_big[None, :], b_ub=[cap_big], bounds=[(0, 1)] * n_big, method="highs")
print(f"LP relaxation bound: {-lp_big.fun:.2f}")
for gap in (0.05, 0.01, 0.0):
    r = milp(-v_big, constraints=LinearConstraint(w_big[None, :], -np.inf, cap_big), integrality=np.ones(n_big),
             bounds=Bounds(0, 1), options={"mip_rel_gap": gap, "time_limit": 20})
    print(f"gap tolerance {gap:4.2f}: value {-r.fun:.0f}, reported gap {getattr(r, 'mip_gap', float('nan')):.2e}, nodes {getattr(r, 'mip_node_count', 'n/a')}, status {r.status}")
```

```output
LP relaxation bound: 10327.41
gap tolerance 0.05: value 10261, reported gap 6.33e-03, nodes 1, status 0
gap tolerance 0.01: value 10261, reported gap 6.33e-03, nodes 1, status 0
gap tolerance 0.00: value 10319, reported gap 0.00e+00, nodes 1, status 0
```

The LP relaxation gives an upper bound on the best achievable value. With a 5% or a 1% tolerance the solver stops with its first good packing, worth 10,261 and already reported within 0.63% of the bound. Demanding a proof of optimality (tolerance zero) makes it keep searching, and it finds a packing worth 10,319, an improvement of about half a percent, with the gap closed to zero. The reported gap tells the user exactly how much could still be gained, which is what makes stopping early a principled decision rather than a gamble. In industrial scheduling and routing, a solution proved within a fraction of a percent of optimal in minutes is usually worth more than a proof of optimality in hours.

## Reference: integer programming

- Integer and mixed-integer programmes: LP plus integrality; non-convex, NP-hard in general.
- Rounding the LP optimum can be infeasible or poor; the integrality gap is z_LP − z_IP.
- Branch and bound: LP bounds, branch on a fractional variable (x ≤ ⌊v⌋ or x ≥ ⌈v⌉), prune by bound or infeasibility.
- Binary modelling: fixed costs with big-M (use the smallest valid M), logical constraints as linear inequalities.
- Totally unimodular constraints (assignment, transportation, network flows) give integral LP optima.
- `scipy.optimize.milp(c, constraints, integrality, bounds, options={"mip_rel_gap": ...})`; stop at a proven optimality gap.

As a transfer task, model a small exam-timetabling problem: 10 exams, 4 time slots and a list of pairs of exams that share students and so cannot be in the same slot. Use binary variables x_{e,s} (exam e in slot s), constraints that each exam gets exactly one slot and conflicting exams never share one, and an objective that penalises large slots. Solve it with milp, then add a constraint that a particular exam must come before another, and report how the optimal timetable changes. The next lesson handles problems with several objectives that pull in different directions: multi-objective optimisation.
