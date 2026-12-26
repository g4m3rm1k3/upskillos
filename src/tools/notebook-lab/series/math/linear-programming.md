# Linear programming

When the objective and every constraint are linear, an optimisation problem becomes a **linear programme** (LP): maximise or minimise cᵀx subject to linear inequalities Ax ≤ b and, usually, x ≥ 0. That sounds restrictive, yet linear programmes schedule airlines, plan refinery output, route goods through supply chains, blend animal feed and allocate advertising budgets, and solvers handle problems with millions of variables routinely. Linear programming was developed in the 1940s for military logistics, and the **simplex method** invented then remains one of the most used algorithms in the world.

The feasible region of an LP is an intersection of half-spaces, a convex polyhedron, and the objective is linear, so the [convexity lesson](#/notebook-lab?lesson=math-convexity)'s guarantees apply: a local optimum is global. More than that, an optimum (if one exists) is always found at a **vertex** of the polyhedron, which is what the simplex method exploits by walking from vertex to vertex. Every LP also has a **dual** LP whose variables are the [Lagrange multipliers](#/notebook-lab?lesson=math-lagrange-multipliers) of the constraints, the shadow prices of the resources, and the two problems have the same optimal value.

This lesson formulates and solves a production-planning LP graphically and with scipy's HiGHS solver, reads off shadow prices, builds and checks the dual, implements a small simplex method, and uses linear programming for robust curve fitting. Prerequisites: [constrained optimisation and Lagrange multipliers](#/notebook-lab?lesson=math-lagrange-multipliers), [convex functions and convex sets](#/notebook-lab?lesson=math-convexity) and [nonlinear systems](#/notebook-lab?lesson=math-nonlinear-systems). Run the demos in order: the first one imports the libraries the rest use.

## 1. Optima live at vertices

A workshop makes tables and chairs. A table earns £30 profit and needs 4 hours of carpentry, 2 hours of finishing and 6 kg of wood; a chair earns £20 and needs 2 hours of carpentry, 2 hours of finishing and 2 kg of wood. Each week there are 100 hours of carpentry, 70 hours of finishing and 140 kg of wood. How many of each maximise profit? The constraints cut the plane into a convex polygon of feasible plans. The profit's contours are parallel straight lines; sliding the line in the direction of increasing profit, the last feasible point it touches is a vertex of the polygon (or a whole edge, if the line is parallel to one).

So a two-variable LP can be solved by listing the vertices, the intersections of pairs of constraint lines that satisfy all the other constraints, and evaluating the objective at each.

::: math
\[ \max\ 30x + 20y \quad \text{s.t.}\quad 4x + 2y \le 100,\ \ 2x + 2y \le 70,\ \ 6x + 2y \le 140,\ \ x, y \ge 0 \]
In code: intersect every pair of the five constraint lines, keep the feasible intersections (the vertices), evaluate the profit at each, and plot the polygon with the best profit line.
:::

Predict before running: at the optimal plan, which resources will be used up completely?

```python type
import math
import itertools
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy.optimize import linprog

A = np.array([[4.0, 2.0], [2.0, 2.0], [6.0, 2.0], [-1.0, 0.0], [0.0, -1.0]])
b = np.array([100.0, 70.0, 140.0, 0.0, 0.0])
names = ["carpentry", "finishing", "wood", "x >= 0", "y >= 0"]
c = np.array([30.0, 20.0])
vertices = []
for i, j in itertools.combinations(range(5), 2):
    M = A[[i, j]]
    if abs(np.linalg.det(M)) < 1e-12:
        continue
    v = np.linalg.solve(M, b[[i, j]])
    if np.all(A @ v <= b + 1e-9):
        vertices.append((v, names[i], names[j]))
rows = [{"tables": v[0], "chairs": v[1], "profit": c @ v, "binding constraints": f"{n1} & {n2}"} for v, n1, n2 in vertices]
tab = pd.DataFrame(rows).sort_values("profit", ascending=False)
print(tab.round(2).to_string(index=False))
best = tab.iloc[0]
order = np.argsort([math.atan2(v[1] - 15, v[0] - 12) for v, _, _ in vertices])
poly = np.array([vertices[k][0] for k in order])
fig, ax = plt.subplots(figsize=(5, 5))
ax.fill(poly[:, 0], poly[:, 1], alpha=0.3)
xx = np.linspace(0, 40, 2)
ax.plot(xx, (best["profit"] - 30 * xx) / 20, "r--", label="best profit line")
ax.plot(best["tables"], best["chairs"], "r*", ms=12)
ax.set_xlim(0, 40); ax.set_ylim(0, 45); ax.set_xlabel("tables"); ax.set_ylabel("chairs"); ax.legend()
plt.show()
```

```output
 tables  chairs  profit   binding constraints
  15.00    20.0   850.0 carpentry & finishing
  20.00    10.0   800.0      carpentry & wood
   0.00    35.0   700.0    finishing & x >= 0
  23.33     0.0   700.0         wood & y >= 0
   0.00     0.0     0.0       x >= 0 & y >= 0
```

The feasible region has five vertices, and the most profitable is 15 tables and 20 chairs, earning £850, where the carpentry and finishing constraints meet: those two resources are used up completely, while 10 kg of wood is left over. The profit line through that vertex touches the polygon only there. Every other vertex earns less, and no point inside the polygon can do better than the best vertex, since the objective is linear. In more dimensions the number of vertices grows explosively, which is why we need an algorithm cleverer than listing them all.

::: challenge Vertices of a polygon [medium]
Write `lp_vertices(A, b)` returning a list of the feasible vertices (as NumPy arrays) of the 2-D region {x : Ax ≤ b}: for every pair of rows with a non-singular 2 × 2 system, solve for the intersection and keep it if it satisfies all constraints within 10⁻⁹. Remove duplicates (points within 10⁻⁹ of one already found).
```python starter
def lp_vertices(A, b):
    return [np.zeros(2)]
```
```python solution
def lp_vertices(A, b):
    A, b = np.asarray(A, float), np.asarray(b, float)
    out = []
    for i, j in itertools.combinations(range(len(b)), 2):
        M = A[[i, j]]
        if abs(np.linalg.det(M)) < 1e-12:
            continue
        v = np.linalg.solve(M, b[[i, j]])
        if np.all(A @ v <= b + 1e-9) and all(np.linalg.norm(v - w) > 1e-9 for w in out):
            out.append(v)
    return out
```
```python test
_v = lp_vertices(A, b)
assert len(_v) == 5 and max(c @ v for v in _v) == 850.0, "The workshop polygon."
_sq = lp_vertices([[1, 0], [-1, 0], [0, 1], [0, -1]], [1, 1, 1, 1])
assert len(_sq) == 4 and all(np.allclose(np.abs(v), 1) for v in _sq), "A square has four corners."
_tri = lp_vertices([[1, 1], [-1, 0], [0, -1], [1, 0]], [1, 0, 0, 1])
assert len(_tri) == 3, "Duplicate corner (1, 0) counted once."
"SUCCESS: You enumerated the vertices of a feasible region."
```
Hint: Loop over pairs of constraints with `itertools.combinations`, solve the 2 × 2 system, check feasibility, and skip duplicates.
:::

## 2. Solving with a library and reading shadow prices

In practice LPs are solved by library code. `scipy.optimize.linprog` minimises cᵀx subject to A_ub x ≤ b_ub, equality constraints and bounds, using the HiGHS solvers. To maximise profit, minimise its negative. Along with the optimal plan, the solver returns the **slack** of each constraint (how much of the resource is left) and its **marginal** value, the dual value or shadow price: the change in the optimal objective per unit increase in the right-hand side. A resource with slack has shadow price zero; a scarce one has a positive price, which says what an extra unit would be worth and so the most it would be worth paying for one.

::: math
\[ \text{shadow price } y_i = \frac{\partial z^*}{\partial b_i}; \qquad y_i > 0 \implies \text{constraint } i \text{ binding (no slack)}; \quad \text{slack}_i > 0 \implies y_i = 0 \]
In code: solve the workshop LP with linprog; print the plan, profit, slack and shadow price of each resource; then add 1 hour of finishing and re-solve to confirm the price; and check how far the finishing hours can rise before the price changes.
:::

Predict before running: what is one extra hour of finishing worth to the workshop?

```python type
A_ub, b_ub = A[:3], b[:3]
res = linprog(-c, A_ub=A_ub, b_ub=b_ub, bounds=[(0, None), (0, None)], method="highs")
prices = -res.ineqlin.marginals
print(f"optimal plan: {res.x[0]:.2f} tables, {res.x[1]:.2f} chairs; profit £{-res.fun:.2f}")
for nm, sl, pr in zip(names[:3], res.slack, prices):
    print(f"   {nm:10s}: slack {sl:6.2f}, shadow price £{pr:.2f} per unit")
for extra in (1.0, 10.0, 30.0, 40.0):
    b2 = b_ub.copy(); b2[1] += extra
    r2 = linprog(-c, A_ub=A_ub, b_ub=b2, bounds=[(0, None), (0, None)], method="highs")
    print(f"finishing hours {b2[1]:.0f}: profit £{-r2.fun:.2f}, gain per extra hour £{(-r2.fun + res.fun) / extra:.2f}, plan ({r2.x[0]:.2f}, {r2.x[1]:.2f})")
```

```output
optimal plan: 15.00 tables, 20.00 chairs; profit £850.00
   carpentry : slack   0.00, shadow price £5.00 per unit
   finishing : slack   0.00, shadow price £5.00 per unit
   wood      : slack  10.00, shadow price £0.00 per unit
finishing hours 71: profit £855.00, gain per extra hour £5.00, plan (14.50, 21.00)
finishing hours 80: profit £900.00, gain per extra hour £5.00, plan (10.00, 30.00)
finishing hours 100: profit £1000.00, gain per extra hour £5.00, plan (-0.00, 50.00)
finishing hours 110: profit £1000.00, gain per extra hour £3.75, plan (0.00, 50.00)
```

The solver confirms the plan of 15 tables and 20 chairs for £850, with 10 kg of wood left over (slack 10, shadow price zero) and the carpentry and finishing hours used up, each priced at £5 an hour. Adding one hour of finishing raises the profit by exactly £5, the shadow price, and so does each of the next 29 hours, while the optimal plan shifts from tables towards chairs. The price holds only over a range: by 100 finishing hours the plan has become all chairs (50 of them, using all the carpentry), and beyond that extra finishing hours are worthless, so the average gain over 40 extra hours falls below £5. Shadow prices are local information, valid until the optimal vertex changes. 

## 3. The dual problem

Every LP has a **dual**. For the primal problem "maximise cᵀx subject to Ax ≤ b, x ≥ 0", the dual is "minimise bᵀy subject to Aᵀy ≥ c, y ≥ 0". In the workshop's terms: suppose a buyer wants to purchase all the workshop's resources and offers prices y per unit. The offer is attractive to the workshop only if, for each product, the resources it uses are worth at least the product's profit (Aᵀy ≥ c). The buyer wants to pay as little as possible in total (minimise bᵀy). **Weak duality** says any feasible offer is worth at least any feasible production plan; **strong duality** says the cheapest acceptable offer equals the best plan, and the optimal prices are exactly the shadow prices.

::: math
\[ \text{primal: } \max\ c^{\mathsf T}x,\ Ax \le b,\ x \ge 0; \qquad \text{dual: } \min\ b^{\mathsf T}y,\ A^{\mathsf T}y \ge c,\ y \ge 0; \qquad c^{\mathsf T}x^* = b^{\mathsf T}y^* \]
In code: solve the dual of the workshop LP with linprog; compare its optimal value and solution with the primal profit and shadow prices; check complementary slackness, yᵢ × slackᵢ = 0 and xⱼ × (Aᵀy − c)ⱼ = 0; and show weak duality on random feasible pairs.
:::

Predict before running: what will the dual's optimal value be?

```python type
dual = linprog(b_ub, A_ub=-A_ub.T, b_ub=-c, bounds=[(0, None)] * 3, method="highs")
y = dual.x
print(f"dual optimum: prices {y.round(4)}, total value {dual.fun:.4f}; primal profit {-res.fun:.4f}")
print(f"shadow prices from the primal solve: {prices.round(4)}")
print(f"complementary slackness: y * slack = {(y * res.slack).round(10)}; x * reduced cost = {(res.x * (A_ub.T @ y - c)).round(10)}")
rs = np.random.default_rng(1)
plans = rs.uniform(0, 35, (5000, 2)); plans = plans[np.all(plans @ A_ub.T <= b_ub, axis=1)][:300]
offers = rs.uniform(0, 15, (5000, 3)); offers = offers[np.all(offers @ A_ub >= c, axis=1)][:300]
gaps = (offers @ b_ub)[:, None] - (plans @ c)[None, :]
print(f"{len(plans)} random feasible plans x {len(offers)} random feasible price lists: smallest (dual value - profit) {gaps.min():.2f}, never negative")
```

```output
dual optimum: prices [5. 5. 0.], total value 850.0000; primal profit 850.0000
shadow prices from the primal solve: [5. 5. 0.]
complementary slackness: y * slack = [0. 0. 0.]; x * reduced cost = [0. 0.]
300 random feasible plans x 300 random feasible price lists: smallest (dual value - profit) 78.88, never negative
```

The dual's optimal prices are £5 per carpentry hour, £5 per finishing hour and nothing for wood, exactly the shadow prices, and its total value is £850, equal to the best profit: strong duality. Complementary slackness holds: wood, which has slack in the primal, has zero price in the dual, and both products are made, so both product constraints in the dual hold with equality (each product's resources are priced at exactly its profit). Across 90,000 pairings of random feasible plans and random acceptable price lists, the value of the prices always exceeds the profit of the plan, as weak duality guarantees, so any feasible dual solution gives an upper bound on the best possible profit, a certificate that can prove a plan is optimal.

## 4. The simplex method

The **simplex method** walks along the edges of the feasible polyhedron from vertex to vertex, each step improving the objective, until no neighbouring vertex is better. In algebraic form, slack variables turn the inequalities into equations, and a vertex corresponds to a set of **basic** variables (the ones allowed to be nonzero). Each **pivot** brings in one non-basic variable whose increase improves the objective (the **entering** variable) and removes the basic variable that first hits zero as it grows (the **leaving** variable, chosen by the ratio test). When no variable can improve the objective, the current vertex is optimal.

The demo implements the tableau simplex method for problems of the form max cᵀx, Ax ≤ b, x ≥ 0 with b ≥ 0 (so the origin is a feasible starting vertex) and prints the vertices it visits.

::: math
\[ \text{entering } j = \arg\max_j \bar c_j > 0, \qquad \text{leaving } i = \arg\min_{i:\,a_{ij} > 0}\frac{b_i}{a_{ij}} \ \text{(ratio test)}, \qquad \text{stop when } \bar c \le 0 \]
In code: build the tableau [A | I | b; −c | 0 | 0]; pivot with the largest-coefficient rule; record the vertex and objective after each pivot; run it on the workshop problem and on a random 6-variable, 5-constraint LP checked against linprog.
:::

Predict before running: how many pivots will the simplex method need for the workshop problem, starting from making nothing?

```python type
def simplex(c, A, b, verbose=True):
    m, n = A.shape
    T = np.zeros((m + 1, n + m + 1))
    T[:m, :n] = A; T[:m, n:n + m] = np.eye(m); T[:m, -1] = b
    T[m, :n] = -c
    basis = list(range(n, n + m))
    path = []
    while True:
        x = np.zeros(n + m); x[basis] = T[:m, -1]
        path.append((x[:n].copy(), T[m, -1]))
        j = int(np.argmin(T[m, :-1]))
        if T[m, j] >= -1e-12:
            break
        col = T[:m, j]
        ratios = np.where(col > 1e-12, T[:m, -1] / np.where(col > 1e-12, col, 1), np.inf)
        i = int(np.argmin(ratios))
        if not np.isfinite(ratios[i]):
            raise ValueError("unbounded")
        T[i] /= T[i, j]
        for r in range(m + 1):
            if r != i:
                T[r] -= T[r, j] * T[i]
        basis[i] = j
    return path
path = simplex(c, A_ub, b_ub)
for k, (xv, z) in enumerate(path):
    print(f"vertex {k}: tables {xv[0]:.2f}, chairs {xv[1]:.2f}, profit {z:.2f}")
rng = np.random.default_rng(209)
A6 = rng.uniform(0.5, 3, (5, 6)); b6 = rng.uniform(10, 30, 5); c6 = rng.uniform(1, 5, 6)
p6 = simplex(c6, A6, b6)
ref = linprog(-c6, A_ub=A6, b_ub=b6, bounds=[(0, None)] * 6, method="highs")
print(f"random LP: simplex used {len(p6) - 1} pivots, optimum {p6[-1][1]:.6f}; linprog {-ref.fun:.6f}")
```

```output
vertex 0: tables 0.00, chairs 0.00, profit 0.00
vertex 1: tables 23.33, chairs 0.00, profit 700.00
vertex 2: tables 20.00, chairs 10.00, profit 800.00
vertex 3: tables 15.00, chairs 20.00, profit 850.00
random LP: simplex used 2 pivots, optimum 29.945044; linprog 29.945044
```

Starting from the origin (make nothing, profit 0), the simplex method first brings in tables, the product with the larger profit per unit, until the wood constraint stops it at 23⅓ tables; then it brings in chairs, moving along the wood edge to (20, 10), where carpentry and wood bind, and then along the carpentry edge to (15, 20), where it stops, because no edge from there improves the profit. Each step moved to an adjacent vertex and increased the profit, from £0 to £700, £800 and £850. On the random 6-variable problem it needs only two pivots and agrees with HiGHS to many digits. In the worst case the simplex method can visit exponentially many vertices, but on practical problems it typically needs a number of pivots proportional to the number of constraints; **interior-point methods**, which cut through the inside of the polyhedron, have polynomial worst-case bounds and are also offered by HiGHS.

## 5. Robust fitting with linear programming

Linear programming solves problems that do not look linear at first. Fitting a line by minimising the sum of **absolute** residuals, Σ|yᵢ − a − bxᵢ|, is far less sensitive to outliers than least squares, because a large residual counts in proportion to its size rather than its square. Absolute values are not linear, but the problem becomes an LP by introducing a variable tᵢ ≥ |rᵢ| for each residual, expressed as two linear inequalities tᵢ ≥ rᵢ and tᵢ ≥ −rᵢ, and minimising Σtᵢ. The solution is the **least absolute deviations** (median) regression line, and like a median it passes exactly through some of the data points.

::: math
\[ \min_{a, b, t}\ \sum_i t_i \quad \text{s.t.}\quad -t_i \le y_i - a - b x_i \le t_i \qquad (n + 2 \text{ variables},\ 2n \text{ constraints}) \]
In code: 40 points on y = 1 + 0.5x with small noise, plus 6 gross outliers; fit by least squares and by least absolute deviations via linprog; compare both with the true line, and count how many points the LAD line passes through exactly.
:::

Predict before running: which fit will stay close to the true slope of 0.5?

```python type
n_pts = 40
xr = np.sort(rng.uniform(0, 10, n_pts))
yr = 1 + 0.5 * xr + rng.normal(0, 0.3, n_pts)
outl = rng.choice(n_pts, 6, replace=False)
yr[outl] += rng.uniform(8, 15, 6)
coef_ls = np.polyfit(xr, yr, 1)[::-1]
cvec = np.concatenate([[0.0, 0.0], np.ones(n_pts)])
Xd = np.column_stack([np.ones(n_pts), xr])
A_lad = np.block([[-Xd, -np.eye(n_pts)], [Xd, -np.eye(n_pts)]])
b_lad = np.concatenate([-yr, yr])
lad = linprog(cvec, A_ub=A_lad, b_ub=b_lad, bounds=[(None, None), (None, None)] + [(0, None)] * n_pts, method="highs")
coef_lad = lad.x[:2]
exact = int(np.sum(np.abs(yr - Xd @ coef_lad) < 1e-7))
print(f"true line: intercept 1.000, slope 0.500")
print(f"least squares: intercept {coef_ls[0]:.3f}, slope {coef_ls[1]:.3f}")
print(f"least absolute deviations (LP with {len(cvec)} variables, {len(b_lad)} constraints): intercept {coef_lad[0]:.3f}, slope {coef_lad[1]:.3f}; passes exactly through {exact} points")
plt.scatter(xr, yr, s=12)
xx = np.linspace(0, 10, 2)
plt.plot(xx, coef_ls[0] + coef_ls[1] * xx, label="least squares")
plt.plot(xx, coef_lad[0] + coef_lad[1] * xx, label="least absolute deviations")
plt.plot(xx, 1 + 0.5 * xx, "k--", label="true")
plt.legend()
plt.show()
```

```output
true line: intercept 1.000, slope 0.500
least squares: intercept 4.691, slope 0.133
least absolute deviations (LP with 42 variables, 80 constraints): intercept 0.879, slope 0.509; passes exactly through 2 points
```

The six outliers drag the least-squares line upwards, distorting its intercept and slope noticeably, because squaring makes each outlier's pull enormous. The least-absolute-deviations line, found as a linear programme with 42 variables and 80 constraints, stays close to the true line through the bulk of the data, almost ignoring the outliers. It passes exactly through two of the data points, as a vertex solution of an LP with two free parameters must: at the optimum, two residual constraints hold with tᵢ = 0. The same trick, introducing variables bounded by linear inequalities, turns minimax fitting, many scheduling rules and absolute-value penalties into LPs.

## Reference: linear programming

- LP: optimise cᵀx subject to linear constraints; feasible region is a convex polyhedron; an optimum is at a vertex.
- `linprog(c, A_ub, b_ub, A_eq, b_eq, bounds, method="highs")` minimises; maximise by negating c; `ineqlin.marginals` gives (negated) shadow prices.
- Shadow price = change in optimal value per unit of a resource; zero for slack constraints; valid until the optimal vertex changes.
- Dual of max{cᵀx : Ax ≤ b, x ≥ 0} is min{bᵀy : Aᵀy ≥ c, y ≥ 0}; equal optimal values; complementary slackness.
- Simplex: pivot along edges (entering variable by reduced cost, leaving by ratio test); interior-point methods are the alternative.
- Absolute values via tᵢ ≥ ±rᵢ: least-absolute-deviations regression as an LP.

As a transfer task, solve a transportation problem: three warehouses with supplies of 120, 80 and 100 units and four shops with demands of 70, 90, 60 and 80, with a 3 × 4 table of shipping costs per unit that you choose. Formulate it as an LP with equality constraints, solve it with linprog, and check that the solution ships whole numbers of units even though you did not require it. Then interpret the dual values of the supply and demand constraints as the value of one extra unit at each warehouse and the cost of serving one extra unit at each shop. The next lesson asks what happens when the variables must be whole numbers: integer programming.
