# Independence, basis and dimension

A weather station has five temperature sensors, but two of them are wired so that one always reads the average of two others. How many sensors are really giving new information? A chemist balancing the burning of propane needs whole numbers of each molecule so that every atom is accounted for. A crystallographer describes atom positions using the crystal's own slanted axes instead of x, y and z. Each problem turns on one question: which vectors in a set are redundant, and how many genuinely different directions are there?

The [previous lesson](#/notebook-lab?lesson=math-linear-combinations-and-span) asked what a set of vectors can reach. This one asks how economically. A set with no redundant members is called **independent**; an independent set that reaches everything is a **basis**; and the number of vectors in a basis is the **dimension**. You will test for independence, find the hidden relation when it fails (which is exactly how chemical equations get balanced), use a slanted basis for coordinates, and measure the true dimension of a data set.

Prerequisites: [linear combinations and span](#/notebook-lab?lesson=math-linear-combinations-and-span) and [matrices as systems](#/notebook-lab?lesson=math-matrices-as-systems). Run the demos in order: the first one imports the libraries the rest use.

## 1. Redundant vectors and the independence test

Take u = (1, 0, 1), v = (0, 1, 1) and w = (2, 3, 5). Is w new? Check: 2u + 3v = (2, 3, 5) = w. So w is a combination of the others and adds nothing to their span. Rewriting the same fact as 2u + 3v − w = 0 shows a cleaner way to say it: some combination of the three, with coefficients that are not all zero, gives the zero vector. Vectors with such a relation are called **linearly dependent**.

If the only way to make zero is to take zero of everything, the vectors are **linearly independent**: none of them can be built from the others. In practice, test with the rank from the previous lesson. Stack the vectors as columns; they are independent exactly when the rank equals the number of vectors. One consequence is immediate: in 3D, any four vectors are dependent, because the rank of a matrix with three rows can never exceed 3.

::: math
\[ c_1\mathbf{v}_1 + \dots + c_k\mathbf{v}_k = \mathbf{0} \;\Longrightarrow\; c_1 = \dots = c_k = 0 \quad (\text{independent}), \qquad \text{independent} \iff \operatorname{rank}[\mathbf{v}_1 \cdots \mathbf{v}_k] = k \]
- A dependency is a set of coefficients, not all zero, that combines the vectors to zero.
- In n dimensions, more than n vectors are always dependent.
In code: test four sets of vectors for independence with the rank, including the u, v, w example.
:::

Predict before running: (1, 2, 3), (4, 5, 6) and (7, 8, 9). Independent or not? Look at the differences between them.

```python type
import math
import numpy as np
import matplotlib.pyplot as plt
import sympy as sp

sets = {
    "u, v, w": [[1, 0, 1], [0, 1, 1], [2, 3, 5]],
    "u, v": [[1, 0, 1], [0, 1, 1]],
    "123, 456, 789": [[1, 2, 3], [4, 5, 6], [7, 8, 9]],
    "four vectors in 3D": [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]],
}
for name, vecs in sets.items():
    r = np.linalg.matrix_rank(np.column_stack(vecs))
    print(f"{name:20s}: {len(vecs)} vectors, rank {r} -> {'independent' if r == len(vecs) else 'dependent'}")
```

```output
u, v, w             : 3 vectors, rank 2 -> dependent
u, v                : 2 vectors, rank 2 -> independent
123, 456, 789       : 3 vectors, rank 2 -> dependent
four vectors in 3D  : 4 vectors, rank 3 -> dependent
```

u, v and w are dependent (rank 2 for three vectors), while u and v alone are independent. The set (1, 2, 3), (4, 5, 6), (7, 8, 9) is dependent too: each step adds (3, 3, 3), so the middle vector is the average of the outer two. And four vectors in 3D are dependent, as they must be. The rank counts how many of the vectors genuinely point in new directions.

## 2. Finding the hidden relation: balancing reactions

When vectors are dependent you often want the relation itself, the coefficients c with c₁v₁ + … + c_kv_k = 0. Those coefficient vectors form the **null space** of the matrix with the vectors as columns: everything the matrix sends to zero. SymPy computes it exactly with fractions, using `Matrix.nullspace()`; the [null space lesson](#/notebook-lab?lesson=math-null-space-and-column-space) explains the method.

Chemical equations are a beautiful example. Burning propane: a C₃H₈ + b O₂ → c CO₂ + d H₂O. Write each molecule as a vector counting its atoms of carbon, hydrogen and oxygen: C₃H₈ is (3, 8, 0), O₂ is (0, 0, 2), CO₂ is (1, 0, 2) and H₂O is (0, 2, 1). Atoms are neither created nor destroyed, so a·(3, 8, 0) + b·(0, 0, 2) − c·(1, 0, 2) − d·(0, 2, 1) = 0. Balancing the equation means finding a dependency among these four vectors in 3D, which must exist because four vectors in three dimensions are always dependent.

::: math
\[ a\begin{pmatrix}3\\8\\0\end{pmatrix} + b\begin{pmatrix}0\\0\\2\end{pmatrix} - c\begin{pmatrix}1\\0\\2\end{pmatrix} - d\begin{pmatrix}0\\2\\1\end{pmatrix} = \mathbf{0} \]
- Rows count carbon, hydrogen and oxygen atoms; columns are molecules, with products given a minus sign.
- The null space gives (a, b, c, d) up to a common factor; scale to the smallest whole numbers.
In code: build the atom-count matrix, ask SymPy for its null space, and scale the answer to whole numbers.
:::

Predict before running: you know a propane molecule has 3 carbons, so it makes 3 CO₂. How many water molecules, and how many O₂?

```python type
M = sp.Matrix([[3, 0, -1, 0],
               [8, 0, 0, -2],
               [0, 2, -2, -1]])
null = M.nullspace()
print("null space basis:", [list(v) for v in null])
vec = null[0]
scale = sp.ilcm(*[term.q for term in vec])
coeffs = [int(x * scale) for x in vec]
print("smallest whole numbers:", coeffs)
names = ["C3H8", "O2", "CO2", "H2O"]
print(f"{coeffs[0]} {names[0]} + {coeffs[1]} {names[1]} -> {coeffs[2]} {names[2]} + {coeffs[3]} {names[3]}")
print("check: M times coefficients =", list(M * sp.Matrix(coeffs)))
```

```output
null space basis: [[1/4, 5/4, 3/4, 1]]
smallest whole numbers: [1, 5, 3, 4]
1 C3H8 + 5 O2 -> 3 CO2 + 4 H2O
check: M times coefficients = [0, 0, 0]
```

The null space has one basis vector, (1/4, 5/4, 3/4, 1) in SymPy's fractions. Multiplying by the least common multiple of the denominators, 4, gives whole numbers: C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O. The check confirms every atom balances. There was exactly one relation, up to scaling, because the four molecule vectors have rank 3.

::: challenge Balance a reaction [hard]
Write `balance(reactants, products)` where each argument is a list of molecules, and each molecule is a dictionary of element counts, for example `{"C": 3, "H": 8}`. Return the list of smallest positive whole-number coefficients, reactants first then products, that balance every element. Raise `ValueError` if there is no single balancing (the null space does not have exactly one basis vector) or if its entries do not all have the same sign.
```python starter
def balance(reactants, products):
    return [1] * (len(reactants) + len(products))
```
```python solution
def balance(reactants, products):
    molecules = reactants + products
    elements = sorted({e for m in molecules for e in m})
    rows = []
    for e in elements:
        row = [m.get(e, 0) for m in reactants] + [-m.get(e, 0) for m in products]
        rows.append(row)
    null = sp.Matrix(rows).nullspace()
    if len(null) != 1:
        raise ValueError("no unique balancing")
    vec = null[0]
    scale = sp.ilcm(*[sp.Rational(x).q for x in vec])
    ints = [int(x * scale) for x in vec]
    if all(i < 0 for i in ints):
        ints = [-i for i in ints]
    if not all(i > 0 for i in ints):
        raise ValueError("no balancing with all positive amounts")
    g = math.gcd(*ints)
    return [i // g for i in ints]
```
```python test
assert balance([{"C": 3, "H": 8}, {"O": 2}], [{"C": 1, "O": 2}, {"H": 2, "O": 1}]) == [1, 5, 3, 4], "Propane: C3H8 + 5 O2 -> 3 CO2 + 4 H2O."
assert balance([{"H": 2}, {"O": 2}], [{"H": 2, "O": 1}]) == [2, 1, 2], "Water: 2 H2 + O2 -> 2 H2O."
assert balance([{"Fe": 1}, {"O": 2}], [{"Fe": 2, "O": 3}]) == [4, 3, 2], "Rust: 4 Fe + 3 O2 -> 2 Fe2O3."
assert balance([{"C": 6, "H": 12, "O": 6}, {"O": 2}], [{"C": 1, "O": 2}, {"H": 2, "O": 1}]) == [1, 6, 6, 6], "Glucose burning: C6H12O6 + 6 O2 -> 6 CO2 + 6 H2O."
try:
    balance([{"H": 2}], [{"O": 2}])
except ValueError:
    pass
else:
    assert False, "Hydrogen cannot become oxygen: no balancing exists."
"SUCCESS: You balanced chemical equations by finding the null space of an atom-count matrix."
```
Hint: Build one row per element: counts for each reactant, and minus the counts for each product. Take `sp.Matrix(rows).nullspace()`, check there is exactly one vector, scale it by the least common multiple of its denominators, flip the sign if needed, and divide by the greatest common divisor.
:::

## 3. A basis gives every vector one address

A **basis** of a space is a set of vectors that is independent and spans the space. Spanning means every vector can be built; independence means it can be built in only one way. That uniqueness is the point. If x = c₁b₁ + … + c_nb_n, the numbers c₁, …, c_n are the **coordinates** of x in that basis. The familiar coordinates are coordinates in the **standard basis** (1, 0, 0), (0, 1, 0), (0, 0, 1), but nothing forces that choice.

Why would two different combinations be impossible? If x = Σ c_jb_j and also x = Σ d_jb_j, subtracting gives Σ (c_j − d_j)b_j = 0. Independence forces every c_j − d_j to be zero. Crystallographers describe a crystal using its own slanted lattice vectors as a basis, so that every atom sits at simple fractional coordinates. To convert a position to that basis, solve B c = x, where B has the basis vectors as columns.

::: math
\[ \mathbf{x} = c_1\mathbf{b}_1 + \dots + c_n\mathbf{b}_n = B\mathbf{c}, \qquad \mathbf{c} = B^{-1}\mathbf{x} \]
- $B$: the matrix whose columns are the basis vectors; $\mathbf{c}$: the coordinates of x in that basis.
- For a basis, B is square and invertible, so the coordinates exist and are unique.
In code: a 2D hexagonal lattice with basis (1, 0) and (1/2, √3/2); convert lattice points to and from ordinary coordinates, and plot the lattice.
:::

Predict before running: the ordinary point (1.5, √3/2 ≈ 0.866). What are its coordinates in the lattice basis?

```python type
b1 = np.array([1.0, 0.0])
b2 = np.array([0.5, math.sqrt(3) / 2])
B = np.column_stack([b1, b2])
for x in [np.array([1.5, math.sqrt(3) / 2]), np.array([0.0, math.sqrt(3)]), np.array([0.3, 0.2])]:
    c = np.linalg.solve(B, x)
    print(f"ordinary {x.round(4)} -> lattice coordinates {c.round(4)}; back: {(B @ c).round(4)}")
grid = np.array([B @ np.array([i, j]) for i in range(-3, 4) for j in range(-3, 4)])
fig, ax = plt.subplots(figsize=(5, 4.5))
ax.scatter(grid[:, 0], grid[:, 1], s=30)
ax.quiver([0, 0], [0, 0], [b1[0], b2[0]], [b1[1], b2[1]], angles="xy", scale_units="xy", scale=1, color=["C1", "C2"])
ax.set(title="A hexagonal lattice: whole-number coordinates in a slanted basis", xlim=(-4, 4), ylim=(-3, 3))
ax.set_aspect("equal")
fig.tight_layout()
plt.show()
```

```output
ordinary [1.5   0.866] -> lattice coordinates [1. 1.]; back: [1.5   0.866]
ordinary [0.     1.7321] -> lattice coordinates [-1.  2.]; back: [0.     1.7321]
ordinary [0.3 0.2] -> lattice coordinates [0.1845 0.2309]; back: [0.3 0.2]
```

The point (1.5, 0.866) is exactly 1 of b₁ plus 1 of b₂, coordinates (1, 1). The point (0, √3) is (−1, 2) in the lattice basis. A point between atoms, (0.3, 0.2), gets fractional coordinates. In the plot every lattice site has whole-number coordinates, which is why this basis is the natural one for the crystal, even though its axes are not perpendicular.

::: challenge Coordinates in a basis [medium]
Write `coords(x, basis)` returning the coordinates of `x` in the given basis (a list of n vectors with n components each) as a list of floats rounded to 6 decimal places. Raise `ValueError` if the vectors are not a basis: wrong number of vectors, or dependent (rank below n).
```python starter
def coords(x, basis):
    B = np.array(basis, dtype=float)
    return [round(float(v), 6) for v in B @ np.asarray(x, dtype=float)]
```
```python solution
def coords(x, basis):
    x = np.asarray(x, dtype=float)
    n = len(x)
    if len(basis) != n:
        raise ValueError("a basis of this space needs exactly n vectors")
    B = np.column_stack([np.asarray(b, dtype=float) for b in basis])
    if np.linalg.matrix_rank(B) < n:
        raise ValueError("the vectors are dependent")
    return [round(float(v), 6) + 0.0 for v in np.linalg.solve(B, x)]
```
```python test
assert coords([3, 4], [[1, 0], [0, 1]]) == [3.0, 4.0], "In the standard basis, coordinates are the components."
assert coords([1.5, math.sqrt(3) / 2], [[1, 0], [0.5, math.sqrt(3) / 2]]) == [1.0, 1.0], "The hexagonal lattice point (1, 1). Solve B c = x; do not multiply by B."
assert coords([5, 7, 9], [[1, 0, 0], [1, 1, 0], [1, 1, 1]]) == [-2.0, -2.0, 9.0], "x = -2 (1,0,0) - 2 (1,1,0) + 9 (1,1,1)."
for _bad in ([[1, 0], [2, 0]], [[1, 0]], [[1, 0], [0, 1], [1, 1]]):
    try:
        coords([1, 1], _bad)
    except ValueError:
        pass
    else:
        assert False, "Dependent vectors, or the wrong number of vectors, are not a basis."
"SUCCESS: You gave a point its unique address in a slanted basis."
```
Hint: Put the basis vectors in as columns and solve `B c = x` with `np.linalg.solve`. Before that, check there are exactly n vectors and that the rank is n.
:::

## 4. Dimension: how many directions there really are

Every basis of a space has the same number of vectors. The plane always needs exactly two, never one and never three: one vector spans only a line, and three in the plane are dependent. That shared number is the **dimension** of the space. For the span of a set of vectors, the dimension equals the rank of the matrix holding them.

This turns dimension into a measurement you can make on data. Suppose five sensors record readings over time, and each moment's five readings form a vector. If two sensors are secretly combinations of the others, every reading vector lies in a 3-dimensional subspace of the 5-dimensional space, and the rank of the data matrix is 3. Real measurements carry a little noise, which makes the exact rank 5, but the **singular values** (the subject of [the SVD](#/notebook-lab?lesson=math-the-svd) later in the series) show three large and two tiny, revealing the true dimension.

::: math
\[ \dim \operatorname{span}(\mathbf{v}_1, \dots, \mathbf{v}_k) = \operatorname{rank}[\mathbf{v}_1 \cdots \mathbf{v}_k] \le \min(k, n) \]
- $n$: the number of components; $k$: the number of vectors.
- With noisy data, count the singular values well above the noise level instead of the exact rank.
In code: simulate five sensors where sensors 4 and 5 are averages of the first three, with and without noise, and compare the exact rank with the singular values.
:::

Predict before running: with a little noise added, will `matrix_rank` report 3 or 5? Which tells you more, the rank or the singular values?

```python type
rng = np.random.default_rng(0)
t = np.linspace(0, 10, 200)
s1, s2, s3 = 20 + 3 * np.sin(t), 18 + 2 * np.cos(0.7 * t), 22 + rng.normal(0, 1, t.size)
clean = np.column_stack([s1, s2, s3, (s1 + s2) / 2, (s2 + s3) / 2])
noisy = clean + rng.normal(0, 0.01, clean.shape)
for name, data in [("clean", clean), ("noisy", noisy)]:
    centred = data - data.mean(axis=0)
    sv = np.linalg.svd(centred, compute_uv=False)
    print(f"{name}: matrix_rank = {np.linalg.matrix_rank(centred)}, singular values {sv.round(3)}")
```

```output
clean: matrix_rank = 3, singular values [40.745 15.079 13.054  0.     0.   ]
noisy: matrix_rank = 5, singular values [40.748 15.072 13.051  0.151  0.129]
```

For the clean data the rank is 3: five sensors, three independent signals. With noise of a hundredth of a degree, `matrix_rank` jumps to 5, because no reading is now an exact combination of the others. The singular values tell the real story: three are large, and the last two are about a hundred times smaller, at the noise level. Subtracting the mean first measures the variation around the average reading, which is what the sensors' relationships are about.

## 5. Pruning a spanning set down to a basis

Given a set of vectors that spans a space but has redundant members, you can keep a basis by working through them in order and keeping each one only if it raises the rank of those kept so far. A vector that does not raise the rank is a combination of the ones already kept, so dropping it loses nothing from the span. The kept vectors are independent by construction and still span everything the full set did.

The kept positions are the **pivot columns** of the matrix, which is what [Gaussian elimination](#/notebook-lab?lesson=math-gaussian-elimination) finds systematically. The order matters for which vectors you keep but not for how many: any route ends with exactly rank-many vectors. In data work this is how you pick a non-redundant set of features or sensors.

::: math
\[ \text{keep } \mathbf{v}_j \iff \operatorname{rank}[\text{kept} \;\, \mathbf{v}_j] > \operatorname{rank}[\text{kept}] \]
- Each vector dropped is already in the span of those kept, so the span never shrinks.
In code: prune the five sensor columns of the clean data and a small hand-made set of vectors, and check the result is independent.
:::

Predict before running: going through the five clean sensor columns in order, which ones are kept?

```python type
def prune(vectors):
    kept = []
    for i, v in enumerate(vectors):
        trial = kept + [v]
        if np.linalg.matrix_rank(np.column_stack(trial)) > len(kept):
            kept.append(v)
            print(f"   keep vector {i}")
        else:
            print(f"   drop vector {i}: already in the span")
    return kept

print("sensor columns:")
kept = prune([clean[:, j] - clean[:, j].mean() for j in range(5)])
print("hand-made set:")
basis = prune([np.array(v, dtype=float) for v in [[1, 1, 0], [2, 2, 0], [0, 1, 1], [1, 2, 1], [0, 0, 1]]])
print("kept vectors independent?", np.linalg.matrix_rank(np.column_stack(basis)) == len(basis))
```

```output
sensor columns:
   keep vector 0
   keep vector 1
   keep vector 2
   drop vector 3: already in the span
   drop vector 4: already in the span
hand-made set:
   keep vector 0
   drop vector 1: already in the span
   keep vector 2
   drop vector 3: already in the span
   keep vector 4
kept vectors independent? True
```

From the sensors, the first three are kept and the two averaged sensors are dropped: they were never independent. From the hand-made set, (2, 2, 0) is dropped because it is twice (1, 1, 0), and (1, 2, 1) is dropped because it is the sum of the first and third, but (0, 0, 1) is kept, giving three independent vectors, a basis of 3D. Different orders would keep different vectors, but always three.

::: challenge Independent or not [easy]
Write `independent(vectors)` returning `True` if the vectors (a list of equal-length lists) are linearly independent and `False` otherwise, using the rank. An empty list counts as independent. Also write `dimension(vectors)` returning the dimension of their span as an int (0 for an empty list or only zero vectors).
```python starter
def independent(vectors):
    return len(vectors) <= len(vectors[0])

def dimension(vectors):
    return len(vectors)
```
```python solution
def independent(vectors):
    if not vectors:
        return True
    return dimension(vectors) == len(vectors)

def dimension(vectors):
    if not vectors:
        return 0
    return int(np.linalg.matrix_rank(np.column_stack([np.asarray(v, dtype=float) for v in vectors])))
```
```python test
assert independent([[1, 0, 1], [0, 1, 1]]), "u and v are independent."
assert not independent([[1, 0, 1], [0, 1, 1], [2, 3, 5]]), "w = 2u + 3v, so u, v, w are dependent, even though there are only three vectors in 3D."
assert not independent([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), "The middle vector is the average of the others."
assert dimension([[1, 2, 3], [4, 5, 6], [7, 8, 9]]) == 2, "They span a plane: dimension 2."
assert dimension([[0, 0], [0, 0]]) == 0 and dimension([]) == 0, "Zero vectors span only the origin: dimension 0."
assert independent([]), "The empty set is independent."
assert dimension([[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]]) == 3, "Four vectors in 3D span at most dimension 3."
"SUCCESS: You tested independence and measured the dimension of a span with the rank."
```
Hint: Stack the vectors as columns and use `np.linalg.matrix_rank`. The dimension is the rank; the vectors are independent when the rank equals how many there are.
:::

## Reference: independence, basis and dimension

- Dependent: some combination with not-all-zero coefficients gives 0. Independent: only the all-zero combination does. Test: rank = number of vectors.
- The relations among dependent vectors form the null space; SymPy's `nullspace()` finds them exactly. Balancing a chemical equation is finding one.
- Basis: independent and spanning. Coordinates in a basis are unique: solve B c = x.
- Dimension: the size of every basis; for a span, the rank. With noisy data, count the large singular values.
- Prune a spanning set to a basis by keeping each vector that raises the rank.

As a transfer task, balance the reaction of aluminium with oxygen to make Al₂O₃ with `balance`, predicting the coefficients first. The next lesson looks inside the matrix product itself: what multiplying two matrices means, and why the order matters.
