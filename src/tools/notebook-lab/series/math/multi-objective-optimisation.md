# Multi-objective optimisation

Real design decisions rarely have a single objective. A bridge should be cheap and strong; a car light and safe; a drug effective and free of side effects; an investment profitable and low-risk; a machine-learning model accurate and small. These goals conflict: improving one usually worsens another. There is then no single "best" answer, but a set of best **compromises**, each of which cannot be improved in one objective without being worsened in another. That set is the **Pareto front**, after the economist Vilfredo Pareto, and finding it, and then choosing from it, is **multi-objective optimisation**.

The mathematics separates two jobs. The first is objective: identify the designs that are not dominated by any other. The second involves values: decide how much of one goal is worth giving up for another. This lesson finds Pareto fronts directly from samples, traces them with two standard methods, the **weighted sum** and the **ε-constraint** method, and shows that the weighted sum misses parts of a non-convex front. It then traces the efficient frontier of an investment portfolio and finishes with tools for choosing among compromises and comparing whole fronts.

Prerequisites: [integer programming](#/notebook-lab?lesson=math-integer-programming), [constrained optimisation and Lagrange multipliers](#/notebook-lab?lesson=math-lagrange-multipliers) and [convex functions and convex sets](#/notebook-lab?lesson=math-convexity). Run the demos in order: the first one imports the libraries the rest use.

## 1. Dominance and the Pareto front

Suppose both objectives are to be minimised, say cost and weight. Design A **dominates** design B if A is at least as good in every objective and strictly better in at least one. A design that no other design dominates is **Pareto optimal**, and the set of their objective values is the Pareto front. Every rational choice lies on the front: picking a dominated design means accepting something worse in some respect for nothing in return.

Given a finite set of candidates, the front can be found by checking each against all others, or more efficiently in two objectives by sorting on the first objective and sweeping for new minima of the second.

::: math
\[ a \prec b \iff f_k(a) \le f_k(b)\ \forall k \ \text{ and }\ f_k(a) < f_k(b) \text{ for some } k; \qquad \text{Pareto set} = \{a : \nexists\, b \prec a\} \]
In code: 400 random beam designs (width and depth in a range), with cost proportional to cross-sectional area and deflection under load proportional to 1/(width × depth³); find the non-dominated designs by the sorting sweep, check against the pairwise definition, and plot all designs with the front highlighted.
:::

Predict before running: will the Pareto-optimal beams tend to be wide and shallow, or narrow and deep?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import optimize

rng = np.random.default_rng(211)
width = rng.uniform(0.05, 0.3, 400)
depth = rng.uniform(0.1, 0.6, 400)
cost = 1000 * width * depth
deflection = 1e-3 / (width * depth ** 3)
F = np.column_stack([cost, deflection])
def pareto_sweep(F):
    order = np.lexsort((F[:, 1], F[:, 0]))
    keep, best2 = [], np.inf
    for i in order:
        if F[i, 1] < best2:
            keep.append(i); best2 = F[i, 1]
    return np.array(keep)
front = pareto_sweep(F)
dominated = lambda i: np.any(np.all(F <= F[i], axis=1) & np.any(F < F[i], axis=1))
front_pairwise = np.array([i for i in range(len(F)) if not dominated(i)])
print(f"{len(front)} Pareto-optimal designs out of {len(F)}; pairwise check agrees: {set(front) == set(front_pairwise)}")
print(f"depth/width ratio: Pareto designs median {np.median(depth[front] / width[front]):.2f}, all designs median {np.median(depth / width):.2f}")
plt.scatter(cost, deflection, s=8, alpha=0.4, label="all designs")
fr = front[np.argsort(cost[front])]
plt.plot(cost[fr], deflection[fr], "r.-", label="Pareto front")
plt.yscale("log"); plt.xlabel("cost"); plt.ylabel("deflection"); plt.legend()
plt.show()
```

```output
41 Pareto-optimal designs out of 400; pairwise check agrees: True
depth/width ratio: Pareto designs median 4.73, all designs median 1.95
```

Only a small fraction of the 400 random designs are Pareto optimal, and the fast sorting sweep finds exactly the same set as the pairwise definition. The front runs from cheap, flexible beams to expensive, stiff ones; every other design is beaten by some front design that is both cheaper and stiffer. The Pareto designs are much deeper relative to their width than the typical random design, because stiffness grows with the cube of depth but cost only linearly: depth buys stiffness cheaply. The front itself does not say which beam to choose; it only removes the designs that should never be chosen.

::: challenge Pareto mask [medium]
Write `pareto_mask(F)` for an (n, k) array of objective values to be minimised, returning a boolean array of length n that is True for the non-dominated rows (no other row is ≤ in every column and < in at least one).
```python starter
def pareto_mask(F):
    F = np.asarray(F, float)
    return F[:, 0] <= np.median(F[:, 0])
```
```python solution
def pareto_mask(F):
    F = np.asarray(F, float)
    mask = np.ones(len(F), bool)
    for i in range(len(F)):
        dom = np.all(F <= F[i], axis=1) & np.any(F < F[i], axis=1)
        mask[i] = not np.any(dom)
    return mask
```
```python test
assert pareto_mask([[1, 5], [2, 3], [3, 4], [4, 1], [2, 3]]).tolist() == [True, True, False, True, True], "Duplicates do not dominate each other."
assert set(np.flatnonzero(pareto_mask(F))) == set(front), "Matches the beam front."
_F3 = np.array([[1, 1, 1], [0, 2, 2], [2, 0, 2], [1, 1, 2]])
assert pareto_mask(_F3).tolist() == [True, True, True, False], "Three objectives."
"SUCCESS: You identified the non-dominated designs."
```
Hint: For each row, test whether any row is ≤ in all columns and < in at least one.
:::

## 2. The weighted sum and its blind spot

The most common way to turn several objectives into one is to minimise a **weighted sum** w f₁ + (1 − w) f₂. Every minimiser of a weighted sum with positive weights is Pareto optimal, and sweeping w from 0 to 1 traces out points of the front. Geometrically, each weight defines a family of parallel straight lines in objective space, and the minimiser is where the lowest such line touches the set of achievable objective values.

That geometry reveals a blind spot. If the front has a **non-convex** (bulging inwards) region, no straight line can touch it there without first touching the front elsewhere, so no choice of weights ever finds those Pareto points. The demo uses the simplest test problem whose front is non-convex.

::: math
\[ \min_x\ w\,f_1(x) + (1 - w)\,f_2(x), \quad w \in (0, 1); \qquad \text{finds exactly the points of the front on its convex hull} \]
In code: two objectives of one variable x in [0, 1], f₁ = x and f₂ = 1 − x², whose front bulges inwards along its whole length; minimise the weighted sum for 200 weights; compare the points found with the true front computed on a fine grid.
:::

Predict before running: will 200 different weights find 200 different points on the front?

```python type
xg = np.linspace(0, 1, 20001)
f1 = lambda x: x
f2 = lambda x: 1 - x ** 2
Fg = np.column_stack([f1(xg), f2(xg)])
front_g = pareto_sweep(Fg)
found = set()
for w in np.linspace(0.005, 0.995, 200):
    k = int(np.argmin(w * Fg[:, 0] + (1 - w) * Fg[:, 1]))
    found.add(k)
found = np.array(sorted(found))
print(f"true front: {len(front_g)} grid points, spanning f1 from {Fg[front_g, 0].min():.3f} to {Fg[front_g, 0].max():.3f}")
print(f"weighted sums with 200 weights found {len(found)} distinct points")
fr_sorted = np.sort(Fg[front_g, 0])
gaps = np.diff(np.sort(Fg[found, 0]))
print(f"largest stretch of the front (in f1) with no weighted-sum solution: {gaps.max():.3f}")
plt.plot(Fg[:, 0], Fg[:, 1], color="0.8", label="achievable")
plt.plot(Fg[front_g, 0], Fg[front_g, 1], "k.", ms=2, label="Pareto front")
plt.plot(Fg[found, 0], Fg[found, 1], "ro", ms=5, label="weighted-sum solutions")
plt.xlabel("f1"); plt.ylabel("f2"); plt.legend()
plt.show()
```

```output
true front: 20001 grid points, spanning f1 from 0.000 to 1.000
weighted sums with 200 weights found 2 distinct points
largest stretch of the front (in f1) with no weighted-sum solution: 1.000
```

Every point of this front is Pareto optimal, yet the 200 weights find only its two end points: for each weight, the straight line pressed against the bulging curve touches it first at one end or the other, so the whole interior of the front, the entire range of genuine compromises, is never found. On fronts that are non-convex only in places, the same thing happens in those stretches. A decision maker using weighted sums would never be offered those compromises, however carefully the weights were chosen, and would see the solution jump abruptly as the weights crossed certain values.

## 3. The ε-constraint method

The **ε-constraint** method avoids the blind spot. Keep one objective and turn the other into a constraint: minimise f₂ subject to f₁ ≤ ε, and sweep ε across the range of f₁. Each solution is (weakly) Pareto optimal, and because the constraint picks out a vertical slice rather than a tangent line, every point of the front, convex or not, can be found by choosing ε appropriately. The price is that each subproblem is constrained, and that an ε larger than needed gives the same point repeatedly.

::: math
\[ \min_x f_2(x) \quad \text{s.t.}\quad f_1(x) \le \varepsilon, \qquad \varepsilon \text{ swept over } [\min f_1, \max f_1] \]
In code: solve the ε-constraint problem on the same test functions for 60 values of ε (each by restricting the grid to f₁ ≤ ε and minimising f₂ there, which is exact for this one-variable problem); check that every solution is on the true front and measure the largest uncovered stretch.
:::

Predict before running: will the ε-constraint method reach the stretches that the weighted sum missed?

```python type
found_eps = set()
for eps in np.linspace(Fg[:, 0].min(), Fg[:, 0].max(), 60):
    ok = np.flatnonzero(Fg[:, 0] <= eps)
    k = ok[np.argmin(Fg[ok, 1])]
    found_eps.add(k)
found_eps = np.array(sorted(found_eps))
on_front = np.isin(found_eps, front_g)
print(f"epsilon-constraint found {len(found_eps)} distinct points; all on the true front: {on_front.all()}")
print(f"largest uncovered stretch in f1: {np.diff(np.sort(Fg[found_eps, 0])).max():.3f} (weighted sum: {gaps.max():.3f})")
plt.plot(Fg[front_g, 0], Fg[front_g, 1], "k.", ms=2, label="Pareto front")
plt.plot(Fg[found, 0], Fg[found, 1], "ro", ms=6, label="weighted sum")
plt.plot(Fg[found_eps, 0], Fg[found_eps, 1], "b+", ms=8, label="epsilon-constraint")
plt.xlabel("f1"); plt.ylabel("f2"); plt.legend()
plt.show()
```

```output
epsilon-constraint found 60 distinct points; all on the true front: True
largest uncovered stretch in f1: 0.017 (weighted sum: 1.000)
```

The ε-constraint solutions all lie on the true front and are spread evenly along all of it, including the whole interior that the weighted sum could not reach; the largest uncovered stretch is just the spacing of the 60 values of ε. (Where a front has genuine gaps, no method can find points there, because there are none.) In practice each ε-constraint subproblem is solved with a constrained optimiser such as SLSQP or a linear or integer programming solver, and the method extends to more objectives by constraining all but one.

::: challenge Hypervolume in two objectives [medium]
The **hypervolume** of a set of points (both objectives minimised) relative to a reference point r is the area of the region dominated by the set and bounded by r: the union of the rectangles from each point to r. Write `hypervolume_2d(points, ref)` computing it for points that all lie below and to the left of ref: keep the non-dominated points, sort them by the first objective, and add up the rectangular strips.
```python starter
def hypervolume_2d(points, ref):
    P = np.asarray(points, float)
    return float(np.sum((ref[0] - P[:, 0]) * (ref[1] - P[:, 1])))
```
```python solution
def hypervolume_2d(points, ref):
    P = np.asarray(points, float)
    P = P[pareto_sweep(P)]
    P = P[np.argsort(P[:, 0])]
    area, prev_y = 0.0, ref[1]
    for x, y in P:
        area += (ref[0] - x) * (prev_y - y)
        prev_y = y
    return float(area)
```
```python test
assert abs(hypervolume_2d([[1, 1]], (2, 2)) - 1.0) < 1e-12, "One point: one rectangle."
assert abs(hypervolume_2d([[0, 2], [1, 1], [2, 0]], (3, 3)) - 6.0) < 1e-12, "A staircase of three points."
assert abs(hypervolume_2d([[0, 2], [1, 1], [2, 0], [1.5, 1.5]], (3, 3)) - 6.0) < 1e-12, "A dominated point adds nothing."
"SUCCESS: You computed a two-objective hypervolume."
```
Hint: After sorting the front by f₁, each point adds a strip of width ref₀ − x and height (previous y) − y.
:::

## 4. The efficient frontier of a portfolio

Markowitz's portfolio theory is a multi-objective problem with two objectives: maximise expected return and minimise risk, measured by the variance (or standard deviation) of the return. For weights w on n assets with expected returns μ and covariance Σ, the expected return is μᵀw and the variance wᵀΣw. The ε-constraint form is natural: minimise variance subject to a target return. Each target gives a quadratic programme, and the solutions trace the **efficient frontier**, the upper-left boundary of all achievable (risk, return) pairs. Its shape, a curve bending away from the axis, shows **diversification**: combining assets reduces risk below that of any single asset at the same return.

::: math
\[ \min_w\ w^{\mathsf T}\Sigma w \quad \text{s.t.}\quad \mu^{\mathsf T}w = r,\ \ \mathbf 1^{\mathsf T}w = 1,\ \ w \ge 0 \]
In code: 6 assets with chosen expected returns and a random positive-definite covariance; for 40 target returns between the smallest and largest asset return, solve the long-only problem with SLSQP; plot the frontier with the individual assets and 3,000 random portfolios; report the minimum-variance portfolio.
:::

Predict before running: will the least risky portfolio put all its money into the least risky single asset?

```python type
mu = np.array([0.04, 0.06, 0.07, 0.09, 0.11, 0.13])
vols = np.array([0.08, 0.12, 0.14, 0.18, 0.24, 0.30])
Lr = rng.normal(0, 1, (6, 6)); M = Lr @ Lr.T + 6 * np.eye(6); corr = M / np.sqrt(np.outer(np.diag(M), np.diag(M)))
Sigma = np.outer(vols, vols) * corr
def min_var(target):
    cons = [{"type": "eq", "fun": lambda w: mu @ w - target}, {"type": "eq", "fun": lambda w: w.sum() - 1}]
    r = optimize.minimize(lambda w: w @ Sigma @ w, np.full(6, 1 / 6), jac=lambda w: 2 * Sigma @ w,
                          constraints=cons, bounds=[(0, 1)] * 6, method="SLSQP", options={"ftol": 1e-12})
    return r.x
targets = np.linspace(mu.min(), mu.max(), 40)
frontier = []
for t in targets:
    w = min_var(t)
    frontier.append((math.sqrt(w @ Sigma @ w), mu @ w))
frontier = np.array(frontier)
cons_gmv = [{"type": "eq", "fun": lambda w: w.sum() - 1}]
gmv = optimize.minimize(lambda w: w @ Sigma @ w, np.full(6, 1 / 6), constraints=cons_gmv, bounds=[(0, 1)] * 6, method="SLSQP", options={"ftol": 1e-14}).x
print(f"minimum-variance portfolio weights {gmv.round(3)}; risk {math.sqrt(gmv @ Sigma @ gmv):.4f}, return {mu @ gmv:.4f}")
print(f"least risky single asset: risk {vols.min():.4f}, return {mu[np.argmin(vols)]:.4f}")
Wr = rng.dirichlet(np.ones(6), 3000)
plt.scatter(np.sqrt(np.einsum("ij,jk,ik->i", Wr, Sigma, Wr)), Wr @ mu, s=3, alpha=0.3, label="random portfolios")
plt.plot(frontier[:, 0], frontier[:, 1], "r-", label="efficient frontier")
plt.plot(vols, mu, "k^", label="single assets")
plt.xlabel("risk (standard deviation)"); plt.ylabel("expected return"); plt.legend()
plt.show()
```

```output
minimum-variance portfolio weights [0.378 0.16  0.205 0.141 0.068 0.049]; risk 0.0448, return 0.0656
least risky single asset: risk 0.0800, return 0.0400
```

The minimum-variance portfolio spreads its money over several assets and has a lower risk than even the least risky single asset, with a somewhat higher expected return: combining imperfectly correlated assets cancels part of their fluctuations. The efficient frontier bends upward and to the right from there; every random portfolio lies below or to the right of it, dominated by some frontier portfolio with the same risk and more return, or the same return and less risk. The lower half of the curve (below the minimum-variance point) is not efficient, since for the same risk a higher return is available. The frontier is convex here, so the weighted-sum method (maximise return − λ × variance) would also trace it, with λ playing the role of an investor's risk aversion.

## 5. Choosing a compromise

The Pareto front leaves a choice that the mathematics cannot make alone, but some tools help. A **knee point** is where the front bends most sharply, so that moving away from it in either direction costs a lot of one objective for little of the other; it is often a sensible default. **Compromise programming** picks the front point closest to the **utopia point** (the unattainable combination of each objective's best value), after normalising the objectives to comparable scales. And to compare two whole fronts, for example from two algorithms or two technologies, the **hypervolume** measures the area of objective space they dominate.

::: math
\[ \text{normalise: } \tilde f_k = \frac{f_k - f_k^{\min}}{f_k^{\max} - f_k^{\min}}; \qquad \text{compromise: } \min_{\text{front}} \big|\tilde f - (0, 0)\big|; \qquad \text{knee: max distance from the line joining the extremes} \]
In code: for the beam front of section 1, normalise both objectives (deflection on a log scale), find the compromise point closest to the utopia point and the knee (farthest from the straight line between the two extreme designs); then compare the hypervolume of the beam front with that of a front from a stronger material (deflections halved).
:::

Predict before running: will the knee point and the compromise point be the same design?

```python type
Ff = F[fr]
Nf = np.column_stack([(Ff[:, 0] - Ff[:, 0].min()) / np.ptp(Ff[:, 0]), (np.log(Ff[:, 1]) - np.log(Ff[:, 1]).min()) / np.ptp(np.log(Ff[:, 1]))])
i_comp = int(np.argmin(np.linalg.norm(Nf, axis=1)))
p0, p1 = Nf[0], Nf[-1]
line = (p1 - p0) / np.linalg.norm(p1 - p0)
dist_line = np.abs((Nf - p0) @ np.array([-line[1], line[0]]))
i_knee = int(np.argmax(dist_line))
for name, i in (("compromise (closest to utopia)", i_comp), ("knee (farthest from chord)", i_knee)):
    k = fr[i]
    print(f"{name:32s}: width {width[k]:.3f}, depth {depth[k]:.3f}, cost {cost[k]:.1f}, deflection {deflection[k]:.4f}")
ref = (cost.max() * 1.05, np.log(deflection.max()) + 0.5)
pts_a = np.column_stack([Ff[:, 0], np.log(Ff[:, 1])])
pts_b = np.column_stack([Ff[:, 0], np.log(Ff[:, 1] / 2)])
def hv(P, ref):
    P = P[np.argsort(P[:, 0])]
    area, prev = 0.0, ref[1]
    for x, y in P:
        if y < prev:
            area += (ref[0] - x) * (prev - y); prev = y
    return area
print(f"hypervolume (cost x log deflection): original material {hv(pts_a, ref):.1f}; stronger material {hv(pts_b, ref):.1f}")
```

```output
compromise (closest to utopia)  : width 0.061, depth 0.596, cost 36.4, deflection 0.0773
knee (farthest from chord)      : width 0.061, depth 0.596, cost 36.4, deflection 0.0773
hypervolume (cost x log deflection): original material 957.7; stronger material 1075.4
```

Here the compromise point and the knee are the same design, a narrow, deep beam about 6 cm wide and 60 cm deep from the middle of the front, neither the cheapest nor the stiffest; both criteria seek the region where the front turns, so they often agree or are neighbours. Which is preferable still depends on the decision maker, and with differently normalised objectives either can move. The hypervolume summarises a whole front in one number: halving every deflection shifts the front down, enlarging the dominated region, so the stronger material's hypervolume is larger, by an amount (cost range × log 2) that can be read straight from the geometry. Comparing hypervolumes is how algorithms for multi-objective optimisation are benchmarked.

## Reference: multi-objective optimisation

- Dominance: no worse in every objective, strictly better in one; the Pareto front is the set of non-dominated outcomes.
- Two-objective front by sorting on f₁ and sweeping for new minima of f₂.
- Weighted sum Σwₖfₖ finds only the convex-hull part of the front; solutions jump between regions.
- ε-constraint: min f₂ s.t. f₁ ≤ ε finds every Pareto point, convex or not.
- Markowitz frontier: min wᵀΣw s.t. μᵀw = r, 1ᵀw = 1 (w ≥ 0); diversification lowers risk below any single asset.
- Choosing: normalise, then knee point or closest to utopia; compare fronts by hypervolume.

As a transfer task, design a cylindrical can holding 500 ml, choosing its radius and height, with three objectives: minimise the metal used (surface area), minimise the height (so it fits on a shelf) and maximise grip (penalise radii above 4 cm). Sample 5,000 designs satisfying the volume constraint, extract the Pareto set in three objectives with your `pareto_mask`, and plot two-objective projections of it. Then use the ε-constraint method on metal and height to trace that two-objective front exactly, and identify its knee. The next lesson turns from optimisation to integration in several variables: double integrals.
