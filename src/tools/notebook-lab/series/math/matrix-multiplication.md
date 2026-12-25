# Matrix multiplication in depth

A city's bike-share scheme has three stations. Each night, a fixed share of the bikes at each station has been ridden to each of the others. Where will the bikes be after a week? A flight network lists direct routes; how many ways are there to fly between two cities with exactly three legs? A graphics engine applies thirty transformations to a million points; in what order should it multiply? Each of these is a question about multiplying matrices, and each depends on understanding what the product means rather than just how to compute it.

In [matrices that move points](#/notebook-lab?lesson=math-matrices-that-move-points) you combined transformations by multiplying their matrices. This lesson explains why the row-times-column rule is the right one, shows four equivalent ways to read a product, and uses them on transitions, paths in networks and the cost of computing. You will also see why the order of a product matters twice: once for the answer, and once for the work.

Prerequisites: [matrices that move points](#/notebook-lab?lesson=math-matrices-that-move-points), [linear combinations and span](#/notebook-lab?lesson=math-linear-combinations-and-span) and [the dot product](#/notebook-lab?lesson=math-the-dot-product). Run the demos in order: the first one imports the libraries the rest use.

## 1. Why row times column

A matrix B turns a vector x into B x; a matrix A then turns that into A(B x). Is there one matrix that does both steps at once? The [previous lessons](#/notebook-lab?lesson=math-linear-combinations-and-span) showed that B x is a combination of B's columns with coefficients x: B x = x₁b₁ + x₂b₂ + …. Applying A to a combination gives the same combination of A b₁, A b₂, …, because A x respects adding and scaling. So A(B x) = x₁(A b₁) + x₂(A b₂) + …, which is a combination of the vectors A b_j.

That means the matrix of "B, then A" has columns A b₁, A b₂, …: each column of the product is A times the matching column of B. Write out entry (i, j) of A b_j and you get row i of A dotted with column j of B, the familiar rule. The shapes must fit: A b_j needs b_j to have as many entries as A has columns. An m × n matrix times an n × p matrix gives an m × p matrix, and the inner sizes, both n, must agree.

::: math
\[ (AB)_{ij} = \sum_{k=1}^{n} A_{ik}\,B_{kj} = (\text{row } i \text{ of } A)\cdot(\text{column } j \text{ of } B), \qquad (m\times n)(n\times p) = m\times p \]
- $A_{ik}$: the entry in row i, column k of A. The sum runs over the shared inner index k.
- $(AB)\mathbf{x} = A(B\mathbf{x})$ for every x: the product is the composition, with B acting first.
In code: multiply two matrices with three nested loops, compare with `@`, check that (AB)x = A(Bx), and see the shape error when the inner sizes differ.
:::

Predict before running: A is 2 × 3 and B is 3 × 2. What shape is AB? What shape is BA?

```python type
import math
import time
import numpy as np
import matplotlib.pyplot as plt

def matmul(A, B):
    m, n = len(A), len(A[0])
    n2, p = len(B), len(B[0])
    if n != n2:
        raise ValueError(f"inner sizes differ: {m}x{n} times {n2}x{p}")
    C = [[0.0] * p for _ in range(m)]
    for i in range(m):
        for j in range(p):
            for k in range(n):
                C[i][j] += A[i][k] * B[k][j]
    return C

A = [[1, 2, 0], [0, 1, 3]]
B = [[2, 1], [0, 1], [4, 0]]
print("AB by loops:", matmul(A, B), " with @:", (np.array(A) @ np.array(B)).tolist())
print("BA shape:", (np.array(B) @ np.array(A)).shape)
x = np.array([1.0, -2.0])
print("(AB)x =", (np.array(A) @ np.array(B)) @ x, " A(Bx) =", np.array(A) @ (np.array(B) @ x))
try:
    matmul(A, A)
except ValueError as err:
    print("A times A:", err)
```

```output
AB by loops: [[2.0, 3.0], [12.0, 1.0]]  with @: [[2, 3], [12, 1]]
BA shape: (3, 3)
(AB)x = [-4. 10.]  A(Bx) = [-4. 10.]
A times A: inner sizes differ: 2x3 times 2x3
```

AB is 2 × 2, [[2, 3], [12, 1]], and the loop version matches `@`. BA is 3 × 3: a different shape entirely, so AB and BA cannot even be compared here. Applying the product to x gives the same result as applying B and then A. A 2 × 3 matrix times itself fails because its 3 columns do not match its 2 rows.

## 2. Four ways to read one product

The same product can be read in four ways, and each is the natural one for some problem. **Entry by entry**: each entry is a row of A dotted with a column of B. **Column by column**: column j of AB is A times column j of B, a combination of A's columns. **Row by row**: row i of AB is row i of A times B, a combination of B's rows. **Sum of outer products**: AB is the sum, over k, of column k of A times row k of B. An **outer product**, a column times a row, is a whole matrix whose rank is 1.

The column view says the columns of AB lie in the column space of A, so AB can never have higher rank than A. The outer-product view says a product with inner size n is a sum of n rank-one pieces, which is the idea behind compressing images with [the SVD](#/notebook-lab?lesson=math-the-svd). Knowing which view to use is a large part of reading linear algebra fluently.

::: math
\[ AB = \begin{pmatrix} A\mathbf{b}_1 & \cdots & A\mathbf{b}_p \end{pmatrix} = \begin{pmatrix} \mathbf{a}^{\mathsf T}_1 B \\ \vdots \\ \mathbf{a}^{\mathsf T}_m B \end{pmatrix} = \sum_{k=1}^{n} (\text{column } k \text{ of } A)(\text{row } k \text{ of } B) \]
- $\mathbf{b}_j$: column j of B; $\mathbf{a}^{\mathsf T}_i$: row i of A. The last form adds n matrices, each of rank 1.
In code: build AB all four ways and check they agree.
:::

Predict before running: in the outer-product view of the 2 × 3 times 3 × 2 product, how many rank-one matrices are added?

```python type
A = np.array([[1.0, 2.0, 0.0], [0.0, 1.0, 3.0]])
B = np.array([[2.0, 1.0], [0.0, 1.0], [4.0, 0.0]])
entries = np.array([[A[i] @ B[:, j] for j in range(2)] for i in range(2)])
columns = np.column_stack([A @ B[:, j] for j in range(2)])
rows = np.vstack([A[i] @ B for i in range(2)])
outer = sum(np.outer(A[:, k], B[k]) for k in range(3))
for name, M in [("entries", entries), ("columns", columns), ("rows", rows), ("outer products", outer)]:
    print(f"{name:15s}: {M.tolist()}  equal to A @ B? {np.allclose(M, A @ B)}")
print("rank of each outer product:", [int(np.linalg.matrix_rank(np.outer(A[:, k], B[k]))) for k in range(3)])
```

```output
entries        : [[2.0, 3.0], [12.0, 1.0]]  equal to A @ B? True
columns        : [[2.0, 3.0], [12.0, 1.0]]  equal to A @ B? True
rows           : [[2.0, 3.0], [12.0, 1.0]]  equal to A @ B? True
outer products : [[2.0, 3.0], [12.0, 1.0]]  equal to A @ B? True
rank of each outer product: [1, 1, 1]
```

All four constructions give the same matrix. The outer-product sum adds three pieces, one for each of the three shared columns-and-rows, and each piece has rank 1 (or 0 if a column or row is zero). Nothing new is computed in any view; they are the same multiplications and additions grouped differently.

## 3. Transitions: where things move

Back to the bikes. Let x be the number of bikes at stations 1, 2 and 3 this morning. Overnight, of the bikes at station 1, 80% stay, 10% go to station 2 and 10% to station 3; similar shares hold for the other stations. Put the shares in a **transition matrix** T, where column j lists where station j's bikes go. Then tomorrow's distribution is T x: each column of T, weighted by that station's bikes, is a combination of columns again.

Two nights is T(T x) = T² x, and n nights is Tⁿ x. Each column of T adds to 1 because every bike ends up somewhere, so the total number of bikes is preserved. A model like this, where the next state depends only on the current one through fixed probabilities, is a **Markov chain**. Its matrix powers often settle down: after many steps, Tⁿ x stops changing, at a distribution called the **steady state**. The [eigenvalue lessons](#/notebook-lab?lesson=math-eigenvalues) explain why.

::: math
\[ \mathbf{x}_{n+1} = T\,\mathbf{x}_n, \qquad \mathbf{x}_n = T^n\,\mathbf{x}_0, \qquad \sum_i T_{ij} = 1 \text{ for every column } j \]
- $T_{ij}$: the share of station j's bikes that move to station i overnight.
- Columns summing to 1 means no bikes are created or lost.
In code: start with all 300 bikes at station 1, step the distribution for 30 nights, and plot each station's count.
:::

Predict before running: whatever the starting distribution, will the counts settle down? Does where you start change where they settle?

```python type
T = np.array([[0.8, 0.2, 0.1],
              [0.1, 0.7, 0.3],
              [0.1, 0.1, 0.6]])
print("column sums:", T.sum(axis=0))
history = [np.array([300.0, 0.0, 0.0])]
for _ in range(30):
    history.append(T @ history[-1])
history = np.array(history)
print("after 1 night:", history[1].round(2), " after 7:", history[7].round(2), " after 30:", history[30].round(2))
other = np.linalg.matrix_power(T, 30) @ np.array([0.0, 0.0, 300.0])
print("starting with all bikes at station 3, after 30 nights:", other.round(2))
fig, ax = plt.subplots(figsize=(7, 3.5))
for s in range(3):
    ax.plot(history[:, s], label=f"station {s + 1}")
ax.set(xlabel="night", ylabel="bikes", title="Bike counts settle to a steady state")
ax.legend()
fig.tight_layout()
plt.show()
```

```output
column sums: [1. 1. 1.]
after 1 night: [240.  30.  30.]  after 7: [140.83  99.64  59.53]  after 30: [135. 105.  60.]
starting with all bikes at station 3, after 30 nights: [135. 105.  60.]
```

Each column sums to 1, so the 300 bikes are conserved. Starting with all bikes at station 1, the counts move quickly and settle by about night 15. Starting with all bikes at station 3 gives the same final counts after 30 nights: the steady state does not depend on where you start. `np.linalg.matrix_power(T, 30)` computes T³⁰ directly, which the next section shows can be done with far fewer than 30 multiplications.

::: challenge Multiply with a shape check [easy]
Write `mat_mul(A, B)` for matrices given as lists of lists, returning their product as a list of lists of numbers, computed with the row-times-column rule (loops, no NumPy). Raise `ValueError` if the inner sizes do not match.
```python starter
def mat_mul(A, B):
    return [[A[i][j] * B[i][j] for j in range(len(B[0]))] for i in range(len(A))]
```
```python solution
def mat_mul(A, B):
    if len(A[0]) != len(B):
        raise ValueError("inner sizes differ")
    return [[sum(A[i][k] * B[k][j] for k in range(len(B))) for j in range(len(B[0]))] for i in range(len(A))]
```
```python test
assert "np." not in _source and "@" not in _source, "Write the loops yourself."
assert mat_mul([[1, 2], [3, 4]], [[5, 6], [7, 8]]) == [[19, 22], [43, 50]], "Entry (1,1) is 1*5 + 2*7 = 19: row times column, not entry times entry."
assert mat_mul([[1, 2, 0], [0, 1, 3]], [[2, 1], [0, 1], [4, 0]]) == [[2, 3], [12, 1]], "A 2x3 times a 3x2 is 2x2."
assert mat_mul([[1, 2, 3]], [[1], [1], [1]]) == [[6]], "A row times a column is a 1x1 matrix: their dot product."
assert mat_mul([[1], [2]], [[3, 4]]) == [[3, 4], [6, 8]], "A column times a row is an outer product."
try:
    mat_mul([[1, 2]], [[1, 2]])
except ValueError:
    pass
else:
    assert False, "1x2 times 1x2: the inner sizes 2 and 1 differ."
"SUCCESS: You multiplied matrices from the row-times-column rule."
```
Hint: Entry (i, j) is `sum(A[i][k] * B[k][j] for k in range(len(B)))`. Check `len(A[0]) == len(B)` first.
:::

## 4. Order matters for the work, too

Matrix multiplication is **associative**: (AB)C = A(BC). Both compute the same matrix, because each is the composition "C, then B, then A". But they can take very different amounts of work. Multiplying an m × n matrix by an n × p matrix takes m·n·p multiplications, one for each term of each entry. So the cost depends on the shapes, and the bracketing chooses which shapes meet.

A graphics pipeline shows the stakes. To apply three 4 × 4 transformations A, B, C to a million points, stored as a 4 × 1,000,000 matrix P, you can compute A(B(C P)), three products with the huge matrix, or (ABC)P, combining the small matrices first and touching the huge one only once. The second is about three times faster. With a long chain of differently shaped matrices the gap can be a factor of thousands, which is why libraries like NumPy's `multi_dot` choose the bracketing for you.

::: math
\[ (AB)C = A(BC), \qquad \text{cost}\big((m\times n)(n\times p)\big) = m\,n\,p \text{ multiplications} \]
- Associativity: same result for any bracketing. Commutativity fails: $AB \neq BA$ in general.
- $(AB)^{\mathsf T} = B^{\mathsf T}A^{\mathsf T}$: transposing reverses the order.
In code: count the multiplications for both bracketings of a chain, then time three transformations applied to many points both ways.
:::

Predict before running: shapes 10 × 1000, 1000 × 5 and 5 × 500. Which bracketing is cheaper, and by how much?

```python type
def chain_cost(shapes, split):
    (m, n), (n2, p), (p2, q) = shapes
    if split == "(AB)C":
        return m * n * p + m * p * q
    return n * p * q + m * n * q

shapes = [(10, 1000), (1000, 5), (5, 500)]
for split in ["(AB)C", "A(BC)"]:
    print(f"{split}: {chain_cost(shapes, split):,} multiplications")
rng = np.random.default_rng(1)
Ms = [rng.normal(size=(4, 4)) for _ in range(3)]
P = rng.normal(size=(4, 200_000))
t0 = time.perf_counter(); r1 = Ms[0] @ (Ms[1] @ (Ms[2] @ P)); t1 = time.perf_counter()
r2 = (Ms[0] @ Ms[1] @ Ms[2]) @ P; t2 = time.perf_counter()
print(f"A(B(CP)): {1000 * (t1 - t0):.1f} ms   (ABC)P: {1000 * (t2 - t1):.1f} ms   same result? {np.allclose(r1, r2)}")
print("(AB)^T == B^T A^T?", np.allclose((Ms[0] @ Ms[1]).T, Ms[1].T @ Ms[0].T))
```

For the chain, (AB)C costs 75,000 multiplications and A(BC) costs 7,500,000: a hundred times more, for the same answer. For the points, combining the three 4 × 4 matrices first and then touching the 200,000 points once is faster than three passes over them, and both give the same result. The timings vary from run to run, but the order of the methods does not. The last line confirms that transposing a product reverses the order of its factors.

::: challenge Cheapest bracketing [medium]
Write `best_bracket(shapes)` for a chain of three matrices with the given `(rows, cols)` shapes. Return a pair `(name, cost)` where `name` is `"(AB)C"` or `"A(BC)"`, whichever needs fewer multiplications, and `cost` is that number as an int. If both cost the same, return `"(AB)C"`. Raise `ValueError` if neighbouring inner sizes do not match.
```python starter
def best_bracket(shapes):
    (m, n), (n2, p), (p2, q) = shapes
    return "(AB)C", m * n * p * q
```
```python solution
def best_bracket(shapes):
    (m, n), (n2, p), (p2, q) = shapes
    if n != n2 or p != p2:
        raise ValueError("inner sizes do not match")
    left = m * n * p + m * p * q
    right = n * p * q + m * n * q
    return ("(AB)C", left) if left <= right else ("A(BC)", right)
```
```python test
assert best_bracket([(10, 1000), (1000, 5), (5, 500)]) == ("(AB)C", 75000), "Multiply the 10x1000 by the 1000x5 first: 50,000 + 25,000."
assert best_bracket([(500, 5), (5, 1000), (1000, 10)]) == ("A(BC)", 75000), "Here the right pair is cheaper: 5*1000*10 + 500*5*10."
assert best_bracket([(2, 2), (2, 2), (2, 2)]) == ("(AB)C", 16), "Equal costs: return (AB)C."
assert best_bracket([(1, 100), (100, 1), (1, 100)]) == ("(AB)C", 200), "Row times column first gives a 1x1, which is cheap to carry on."
try:
    best_bracket([(2, 3), (4, 5), (5, 6)])
except ValueError:
    pass
else:
    assert False, "A 2x3 cannot be multiplied by a 4x5."
"SUCCESS: You chose the bracketing that does the least work for the same product."
```
Hint: (AB)C costs m·n·p to form AB (an m × p matrix) plus m·p·q to multiply it by C. A(BC) costs n·p·q to form BC plus m·n·q. Check that n matches and p matches first.
:::

## 5. Powers by squaring, and counting paths

To compute T³⁰ you could multiply by T thirty times. Repeated squaring is much faster: T², T⁴ = (T²)², T⁸, T¹⁶, and then T³⁰ = T¹⁶ T⁸ T⁴ T², following the binary digits of 30 (11110). That takes about log₂ n squarings plus at most as many extra products, so a power like T¹⁰⁰⁰ needs about 20 multiplications instead of 999. `np.linalg.matrix_power` works this way.

Matrix powers also count paths. In a network, the **adjacency matrix** has a 1 in row i, column j when there is a direct link from j to i (you met it in [graphs and networks](#/notebook-lab?lesson=math-graphs-and-networks)). Entry (i, j) of A² sums A_ik A_kj over every middle stop k, and each term is 1 exactly when j → k → i is a route. So A² counts two-leg routes, and Aⁿ counts routes with exactly n legs. Counting by listing routes grows exponentially with n; a matrix power does it in a handful of multiplications.

::: math
\[ (A^2)_{ij} = \sum_k A_{ik}A_{kj} = \text{number of two-step walks from } j \text{ to } i, \qquad A^{n} = \text{walks with exactly } n \text{ steps} \]
- A **walk** may revisit nodes. Squaring: $A^{2m} = (A^m)^2$, $A^{2m+1} = A\,(A^m)^2$.
In code: four airports with a few direct flights; count routes with 2 and 3 legs from the adjacency matrix and check one count by listing the routes.
:::

Predict before running: is there any route from airport 0 to airport 3 with exactly two legs?

```python type
flights = [(0, 1), (0, 2), (1, 2), (2, 3), (1, 3), (3, 0)]
n = 4
Adj = np.zeros((n, n), dtype=int)
for frm, to in flights:
    Adj[to, frm] = 1
A2 = Adj @ Adj
A3 = A2 @ Adj
print("two-leg routes 0 -> 3:", A2[3, 0], "  three-leg routes 0 -> 3:", A3[3, 0])
listed = [(0, a, b, 3) for a in range(n) for b in range(n) if Adj[a, 0] and Adj[b, a] and Adj[3, b]]
print("three-leg routes listed:", listed)
print("A^20 by matrix_power equals 20 multiplications?", np.array_equal(np.linalg.matrix_power(Adj, 20), np.linalg.multi_dot([Adj] * 20)))
```

```output
two-leg routes 0 -> 3: 2   three-leg routes 0 -> 3: 1
three-leg routes listed: [(0, 1, 2, 3)]
A^20 by matrix_power equals 20 multiplications? True
```

There are two two-leg routes from 0 to 3, through 1 and through 2. There is one three-leg route, 0 → 1 → 2 → 3, which the listing confirms. For twenty legs, `matrix_power` uses repeated squaring and agrees exactly with multiplying twenty copies. Since the entries count routes, they grow quickly, and the integer type keeps them exact.

::: challenge Count walks by squaring [hard]
Write `walks(adj, k)` returning the matrix (a NumPy integer array) whose entry (i, j) counts walks of exactly `k` steps from node j to node i, where `adj[i][j] = 1` means a link from j to i. Use repeated squaring yourself, with `@` for each product: do not call `np.linalg.matrix_power` or multiply `k` times. `walks(adj, 0)` is the identity. Raise `ValueError` for negative `k`.
```python starter
def walks(adj, k):
    A = np.array(adj, dtype=np.int64)
    R = np.eye(len(A), dtype=np.int64)
    for _ in range(k):
        R = R @ A
    return R
```
```python solution
def walks(adj, k):
    if k < 0:
        raise ValueError("k must be non-negative")
    A = np.array(adj, dtype=np.int64)
    R = np.eye(len(A), dtype=np.int64)
    while k:
        if k & 1:
            R = R @ A
        A = A @ A
        k >>= 1
    return R
```
```python test
assert "matrix_power" not in _source, "Do the squaring yourself."
assert "range(k)" not in _source, "Multiplying k times is the slow method; square instead."
_A = [[0, 0, 0, 1], [1, 0, 0, 0], [1, 1, 0, 0], [0, 1, 1, 0]]
assert walks(_A, 2)[3, 0] == 2 and walks(_A, 3)[3, 0] == 1, "Two two-step and one three-step walk from airport 0 to airport 3."
assert np.array_equal(walks(_A, 0), np.eye(4, dtype=int)), "Zero steps: the identity."
assert np.array_equal(walks(_A, 13), np.linalg.matrix_power(np.array(_A), 13)), "13 = 1101 in binary: multiply in A, A^4 and A^8."
_C = [[0, 1], [1, 0]]
assert np.array_equal(walks(_C, 1000), np.eye(2, dtype=int)), "Swapping back and forth: an even number of steps returns home."
try:
    walks(_A, -1)
except ValueError:
    pass
else:
    assert False, "Negative k must raise ValueError."
"SUCCESS: You counted walks in a network with a logarithmic number of matrix products."
```
Hint: Keep a result R (start at the identity) and a running power A. While k > 0: if k is odd, multiply R by A; square A; halve k with `k >>= 1`. Each binary digit of k decides whether that power is used.
:::

## Reference: matrix multiplication

- (AB)_ij = row i of A · column j of B; shapes (m × n)(n × p) = m × p. AB is "B, then A".
- Four views: entries, columns (A times each column of B), rows (each row of A times B), sum of outer products.
- Transition matrices: columns sum to 1; xₙ = Tⁿ x₀; powers often settle to a steady state.
- Associative but not commutative; (AB)ᵀ = BᵀAᵀ. Cost of a product is m·n·p; bracketing changes the work, not the answer.
- Powers by repeated squaring take about log₂ n products. Adjacency-matrix powers count walks of each length.

As a transfer task, change the bike transition matrix so that station 3 keeps 90% of its bikes overnight, and predict whether its steady-state share goes up or down before running the demo. The next lesson turns to solving A x = b systematically, by Gaussian elimination.
