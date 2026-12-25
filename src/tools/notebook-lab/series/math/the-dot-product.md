# The dot product

A light hits a roof panel. Is the panel facing the light, side-on to it, or turned away? A robot gripper approaches a part. Is it moving toward the part or past it? Two customers rated the same ten films. Do their tastes point the same way? Each question compares two directions. The **dot product** answers all of them with the same small calculation: multiply matching components and add.

You met it once already, in [work and energy](#/notebook-lab?lesson=math-work-and-energy), as force times displacement. This lesson explains why that sum of products measures alignment, derives the angle formula from the law of cosines rather than asking you to trust it, and shows the one rounding trap that breaks naive angle code. The next lesson uses it to find closest points.

Prerequisites: [vectors](#/notebook-lab?lesson=math-vectors), [right-triangle trigonometry](#/notebook-lab?lesson=math-right-triangle-trigonometry) and [laws of sines and cosines](#/notebook-lab?lesson=math-laws-of-sines-and-cosines). Run the demos in order: the first one imports the libraries the rest use.

## 1. Multiply matching components, then add

Take two vectors in the plane, a = (3, 4) and b = (2, 1). Multiply the x components, 3 × 2 = 6. Multiply the y components, 4 × 1 = 4. Add them: 10. That number is the dot product, written a · b. In three dimensions there is a third product to add, and in n dimensions there are n of them. The result is one ordinary number, called a **scalar**, not a vector.

Two facts follow straight from the definition. Order does not matter, because 3 × 2 is the same as 2 × 3, so a · b = b · a. And a vector dotted with itself adds the squares of its components, which is its length squared: a · a = 9 + 16 = 25 = 5². So the dot product already contains the length formula from the vectors lesson.

::: math
\[ \mathbf{a}\cdot\mathbf{b} = a_1 b_1 + a_2 b_2 + \dots + a_n b_n = \sum_{i=1}^{n} a_i b_i, \qquad \mathbf{a}\cdot\mathbf{a} = |\mathbf{a}|^2 \]
- $a_i$, $b_i$: the i-th components of the two vectors; both vectors must have the same number of components.
- $\sum$ means "add up the terms for i = 1, 2, …, n".
- $|\mathbf{a}|$: the length (magnitude) of a.
In code: a loop that multiplies `a[i] * b[i]` and keeps a running total, then the same thing with NumPy's `np.dot(a, b)` or `a @ b`.
:::

Predict before running: what is a · a for a = (3, 4), and what is (1, 2, 3) · (4, -5, 6)?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

a = [3, 4]
b = [2, 1]
total = 0
for i in range(len(a)):
    total += a[i] * b[i]
print("by hand, a . b =", total)
print("NumPy,   a . b =", np.dot(a, b))
print("a . a =", np.dot(a, a), " length squared =", math.hypot(3, 4) ** 2)
u = np.array([1, 2, 3])
v = np.array([4, -5, 6])
print("u . v =", u @ v, " products:", u * v)
```

```output
by hand, a . b = 10
NumPy,   a . b = 10
a . a = 25  length squared = 25.0
u . v = 12  products: [  4 -10  18]
```

The loop is the definition written out. `np.dot` and the `@` operator do the same work in compiled code. The last line prints the three separate products, 4, −10 and 18: the negative middle product pulls the total down to 12. That is your first hint of what the sign means. Components that point opposite ways contribute negative amounts.

## 2. Why a sum of products measures an angle

The definition says nothing about angles, so why should it know about them? The law of cosines connects them. Draw a and b from the same starting point. The third side of that triangle runs from the tip of b to the tip of a, which is the vector a − b. The law of cosines says its squared length is |a|² + |b|² − 2|a||b|cos θ, where θ is the angle between a and b.

Now compute the same squared length with the dot product instead. (a − b) · (a − b) expands like ordinary algebra, because the dot product distributes over addition component by component: a · a − 2 a · b + b · b, which is |a|² − 2 a · b + |b|². Both expressions describe one length. Set them equal, cancel |a|² and |b|² from both sides, and divide by −2. What remains is the geometric form of the dot product.

::: math
\[ |\mathbf{a}-\mathbf{b}|^2 = |\mathbf{a}|^2 + |\mathbf{b}|^2 - 2|\mathbf{a}||\mathbf{b}|\cos\theta = |\mathbf{a}|^2 + |\mathbf{b}|^2 - 2\,\mathbf{a}\cdot\mathbf{b} \;\Longrightarrow\; \mathbf{a}\cdot\mathbf{b} = |\mathbf{a}||\mathbf{b}|\cos\theta \]
- $\theta$: the angle between the two vectors when drawn tail to tail, from 0 to π radians (0° to 180°).
- The arrow means the right-hand equation follows from the two equal expressions on the left.
In code: compute θ two independent ways (from each vector's own direction with `atan2`, and from the dot product with `arccos`) and check they agree.
:::

Predict before running: a = (3, 4) points at about 53.13°, b = (2, 1) at about 26.57°. What angle should the dot-product formula report?

```python type
a = np.array([3.0, 4.0])
b = np.array([2.0, 1.0])
angle_a = math.degrees(math.atan2(a[1], a[0]))
angle_b = math.degrees(math.atan2(b[1], b[0]))
print(f"directions: a at {angle_a:.4f} deg, b at {angle_b:.4f} deg, gap {angle_a - angle_b:.4f} deg")
cos_theta = (a @ b) / (np.linalg.norm(a) * np.linalg.norm(b))
print(f"cos(theta) from the dot product = {cos_theta:.6f}")
print(f"theta from the dot product = {math.degrees(math.acos(cos_theta)):.4f} deg")
third_side = np.linalg.norm(a - b) ** 2
law_of_cosines = 25 + 5 - 2 * math.sqrt(25) * math.sqrt(5) * cos_theta
print(f"|a-b|^2 measured = {third_side:.6f}, law of cosines = {law_of_cosines:.6f}")
```

```output
directions: a at 53.1301 deg, b at 26.5651 deg, gap 26.5651 deg
cos(theta) from the dot product = 0.894427
theta from the dot product = 26.5651 deg
|a-b|^2 measured = 10.000000, law of cosines = 10.000000
```

Both routes give 26.5651°. The last line closes the loop: the squared third side measured directly equals the law-of-cosines value built from the dot product. Notice what the formula needs. In two dimensions `atan2` gives each direction, but in three or more dimensions there is no single "direction angle" to subtract. The dot product formula works unchanged in any number of dimensions, which is why it is the standard way to measure angles.

## 3. The sign answers "toward or away?"

Lengths are never negative, so the sign of a · b is the sign of cos θ. Cosine is positive for angles below 90°, zero at exactly 90°, and negative between 90° and 180°. So you can answer "same general direction, perpendicular, or opposed?" without computing an angle at all, using only multiplications and additions. Two vectors with a dot product of zero are called **orthogonal**, the general word for perpendicular.

Computer graphics uses this every frame. A flat surface has a **normal**, a unit vector sticking straight out of its front face. Let l be the unit vector from the surface toward the light. Lambert's cosine law says a matte surface looks brightest when it faces the light head-on and dims as it tilts, in proportion to cos θ = n · l. When n · l is negative the light is behind the surface, and a negative brightness means nothing physically, so renderers clamp it to zero.

::: math
\[ \text{brightness} = \max(0,\; \hat{\mathbf{n}}\cdot\hat{\mathbf{l}}), \qquad \hat{\mathbf{n}}\cdot\hat{\mathbf{l}} = \cos\theta \text{ when } |\hat{\mathbf{n}}| = |\hat{\mathbf{l}}| = 1 \]
- $\hat{\mathbf{n}}$: unit normal of the surface; $\hat{\mathbf{l}}$: unit vector toward the light. The hat marks a vector of length 1.
- With unit vectors the lengths in $|\mathbf{a}||\mathbf{b}|\cos\theta$ are both 1, so the dot product is the cosine itself.
In code: build the light direction at many angles, dot each with the normal (0, 1), and clamp below at zero with `np.maximum`.
:::

Predict before running: with the light 60° away from the normal, what fraction of full brightness does the surface get? What about 120°?

```python type
normal = np.array([0.0, 1.0])
for degrees in [0, 60, 90, 120]:
    t = math.radians(degrees)
    light = np.array([math.sin(t), math.cos(t)])
    d = normal @ light
    print(f"light {degrees:3d} deg from normal: n.l = {d:+.3f}, brightness = {max(0.0, d):.3f}")
angles = np.linspace(-180, 180, 361)
lights = np.column_stack([np.sin(np.radians(angles)), np.cos(np.radians(angles))])
dots = lights @ normal
fig, ax = plt.subplots(figsize=(7, 3.5))
ax.plot(angles, dots, "--", label="n . l (can be negative)")
ax.plot(angles, np.maximum(0, dots), label="brightness = max(0, n . l)")
ax.axhline(0, color="gray", linewidth=0.8)
ax.set(xlabel="angle between light and normal (degrees)", ylabel="value", title="Lambert shading from one dot product")
ax.legend()
fig.tight_layout()
plt.show()
```

```output
light   0 deg from normal: n.l = +1.000, brightness = 1.000
light  60 deg from normal: n.l = +0.500, brightness = 0.500
light  90 deg from normal: n.l = +0.000, brightness = 0.000
light 120 deg from normal: n.l = -0.500, brightness = 0.000
```

At 60° the surface gets exactly half the light, because cos 60° = 0.5. At 90° the light grazes the surface and at 120° it is behind it, so both print brightness zero. The plot line `lights @ normal` does 361 dot products at once: each row of `lights` is one light direction, and the matrix-vector product dots every row with the normal. That row-by-row reading of matrix-vector multiplication returns in the linear algebra lessons.

::: challenge Facing, side-on or away [easy]
Write `facing(surface_normal, to_target, tol=1e-9)` that returns the string `"toward"` when the target is in front of the surface (positive dot product), `"away"` when it is behind (negative), and `"side-on"` when the dot product is within `tol` of zero. The vectors are lists or arrays of the same length, 2D or 3D, and need not be unit vectors. Raise `ValueError` if their lengths differ.
```python starter
def facing(surface_normal, to_target, tol=1e-9):
    return "toward"
```
```python solution
def facing(surface_normal, to_target, tol=1e-9):
    if len(surface_normal) != len(to_target):
        raise ValueError("vectors must have the same number of components")
    d = sum(n * t for n, t in zip(surface_normal, to_target))
    if abs(d) <= tol:
        return "side-on"
    return "toward" if d > 0 else "away"
```
```python test
assert facing([0, 1], [3, 5]) == "toward", "(0,1).(3,5) = 5 is positive: the target is in front."
assert facing([0, 1], [3, -2]) == "away", "(0,1).(3,-2) = -2 is negative: the target is behind."
assert facing([0, 1], [7, 0]) == "side-on", "A zero dot product means perpendicular: side-on."
assert facing([1, 1, 1], [1, -2, 1]) == "side-on", "In 3D, 1 - 2 + 1 = 0 is also perpendicular."
assert facing([0, 0, 2], [0.1, 0, -0.01]) == "away", "Lengths do not matter, only the sign: 2 * -0.01 is negative."
assert facing([1, 0], [1e-12, 5]) == "side-on", "Treat a dot product within tol of zero as side-on, so rounding noise is not a decision."
try:
    facing([1, 0], [1, 0, 0])
except ValueError:
    pass
else:
    assert False, "Mismatched lengths must raise ValueError; zip would silently drop the extra component."
"SUCCESS: You classified direction from the sign of one dot product, without computing an angle."
```
Hint: Compute the dot product with a sum over `zip(surface_normal, to_target)`. Check the near-zero case first, then the sign. Compare the lengths before zipping, because `zip` stops at the shorter vector without complaint.
:::

## 4. The rounding trap in arccos

To get the angle itself you divide the dot product by both lengths and take the arccosine. Mathematically the quotient always lies between −1 and 1; that fact is called the **Cauchy–Schwarz inequality**, and the law-of-cosines derivation above is one way to see it, since it equals a cosine. In floating point, though, each multiplication and the square roots in the lengths are rounded. For two vectors pointing the same way the quotient can come out as 1.0000000000000002, a hair above 1.

Arccosine is only defined on [−1, 1]. `math.acos` raises an error for anything outside; `np.arccos` returns `nan`, "not a number", with a warning, and that `nan` then spreads silently through every later calculation. The fix is to **clamp** the quotient into the valid range before taking the arccosine. Clamping changes the value by at most one rounding step, so it never hides a real error.

There is a second trap. A zero vector has no direction, and its length is 0, so the quotient divides by zero. There is no correct angle to return. Good code refuses that input with a clear error instead of producing `nan` or a misleading 90°.

::: math
\[ \theta = \arccos\!\Big(\operatorname{clip}\Big(\frac{\mathbf{a}\cdot\mathbf{b}}{|\mathbf{a}||\mathbf{b}|},\,-1,\,1\Big)\Big), \qquad -1 \le \frac{\mathbf{a}\cdot\mathbf{b}}{|\mathbf{a}||\mathbf{b}|} \le 1 \]
- $\operatorname{clip}(x, -1, 1)$ returns −1 if x is below −1, 1 if x is above 1, and x otherwise.
- The inequality on the right is Cauchy–Schwarz; rounding can break it by about $10^{-16}$.
In code: find a pair of parallel vectors whose quotient rounds above 1, show the raw value, then clamp with `max(-1.0, min(1.0, q))`.
:::

Predict before running: the vectors (0.1, 0.1, 0.3) and (0.2, 0.2, 0.6) point exactly the same way. What should the angle be? Will the raw quotient be exactly 1?

```python type
a = [0.1, 0.1, 0.3]
b = [0.2, 0.2, 0.6]
dot = sum(x * y for x, y in zip(a, b))
q = dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))
print("raw quotient:", repr(q), " above 1?", q > 1)
try:
    print(math.acos(q))
except ValueError as err:
    print("math.acos refused it:", err)
clamped = max(-1.0, min(1.0, q))
print("clamped:", clamped, " angle:", math.degrees(math.acos(clamped)), "degrees")
```

```output
raw quotient: 1.0000000000000002  above 1? True
math.acos refused it: math domain error
clamped: 1.0  angle: 0.0 degrees
```

The quotient comes out at 1.0000000000000002 and `math.acos` raises "math domain error", even though the vectors are exactly parallel. After clamping, the angle is 0°, the right answer. Any function you write that turns a dot product into an angle should clamp. NumPy's version is `np.clip(q, -1.0, 1.0)`.

## 5. Cosine similarity: the angle in many dimensions

Nothing in the formula cares how many components there are. Suppose two shoppers rate five products from 0 to 5: Ana gives (5, 4, 0, 1, 0), Ben gives (4, 5, 1, 0, 0) and Caz gives (0, 1, 5, 4, 5). Each rating list is a vector in five dimensions. You cannot draw it, but you can still compute the cosine of the angle between two of them. That number, the dot product divided by both lengths, is called **cosine similarity**.

Cosine similarity ignores length, which is often exactly what you want. A shopper who rates everything twice as high as Ana, (10, 8, 0, 2, 0), has the same taste pointing in the same direction, and their cosine similarity with Ana is 1. Raw distance would call them far apart. For ratings, which are never negative, cosine similarity runs from 0 (nothing in common) to 1 (same direction). Recommendation systems and text search use it to compare long lists of counts.

::: math
\[ \operatorname{sim}(\mathbf{a},\mathbf{b}) = \cos\theta = \frac{\mathbf{a}\cdot\mathbf{b}}{|\mathbf{a}|\,|\mathbf{b}|}, \qquad \operatorname{sim}(k\mathbf{a},\mathbf{b}) = \operatorname{sim}(\mathbf{a},\mathbf{b}) \text{ for } k>0 \]
- $k$: any positive scale factor. It multiplies both the dot product and $|\mathbf{a}|$, so it cancels.
In code: put each shopper's ratings in an array, write a small `cos_sim` function, and compare every pair, including the scaled copy of Ana.
:::

Predict before running: which pair is most alike, and what will Ana's similarity with her doubled copy be?

```python type
def cos_sim(a, b):
    return (a @ b) / (np.linalg.norm(a) * np.linalg.norm(b))

shoppers = {
    "Ana": np.array([5, 4, 0, 1, 0]),
    "Ben": np.array([4, 5, 1, 0, 0]),
    "Caz": np.array([0, 1, 5, 4, 5]),
    "Ana x2": np.array([10, 8, 0, 2, 0]),
}
names = list(shoppers)
for i in range(len(names)):
    for j in range(i + 1, len(names)):
        s = cos_sim(shoppers[names[i]], shoppers[names[j]])
        print(f"{names[i]:>6} vs {names[j]:<6}: {s:.3f}")
print("distance Ana to Ana x2:", round(float(np.linalg.norm(shoppers["Ana"] - shoppers["Ana x2"])), 3))
```

```output
   Ana vs Ben   : 0.952
   Ana vs Caz   : 0.151
   Ana vs Ana x2: 1.000
   Ben vs Caz   : 0.189
   Ben vs Ana x2: 0.952
   Caz vs Ana x2: 0.151
distance Ana to Ana x2: 6.481
```

Ana and Ben score about 0.95, close to the same direction. Ana and Caz score about 0.15, since they liked different products. Ana and her doubled copy score exactly 1 while sitting 6.48 units apart: cosine similarity looks only at direction. Whether that is the right comparison is a modelling decision. If the size of the ratings matters, use distance; if only the pattern matters, use cosine similarity.

::: challenge Angle between two vectors [medium]
Write `angle_between(a, b)` returning the angle between two vectors in degrees, as a float from 0 to 180. Vectors are lists or arrays of any equal length. Clamp the cosine into [−1, 1] before taking the arccosine, so parallel and opposite vectors work. Raise `ValueError` if either vector has length zero or if their lengths differ.
```python starter
def angle_between(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return math.degrees(math.acos(dot))
```
```python solution
def angle_between(a, b):
    if len(a) != len(b):
        raise ValueError("vectors must have the same number of components")
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0 or nb == 0:
        raise ValueError("a zero vector has no direction")
    q = max(-1.0, min(1.0, dot / (na * nb)))
    return math.degrees(math.acos(q))
```
```python test
assert math.isclose(angle_between([1, 0], [0, 1]), 90), "Perpendicular vectors are 90 degrees apart."
assert math.isclose(angle_between([3, 4], [2, 1]), 26.56505117707799), "Divide the dot product by both lengths before arccos."
assert math.isclose(angle_between([1, 0], [-1, 0]), 180), "Opposite vectors are 180 degrees apart."
assert angle_between([0.1, 0.1, 0.3], [0.2, 0.2, 0.6]) == 0.0, "Parallel vectors: the quotient rounds above 1, so clamp it before arccos."
assert math.isclose(angle_between([1, 1, 0, 0], [1, 0, 1, 0]), 60), "The formula works in four dimensions too."
assert isinstance(angle_between([2, 0], [0, 5]), float), "Return a plain float."
for _a, _b in [([0, 0], [1, 2]), ([1, 2], [0, 0]), ([1, 2], [1, 2, 3])]:
    try:
        angle_between(_a, _b)
    except ValueError:
        pass
    else:
        assert False, "A zero vector or mismatched lengths must raise ValueError."
"SUCCESS: Your angle function divides by both lengths, clamps rounding, and refuses vectors with no direction."
```
Hint: The starter forgets to divide by the two lengths. Compute each length with a square root of a sum of squares, check neither is zero, divide, clamp with `max(-1.0, min(1.0, q))`, then take `math.acos` and convert to degrees.
:::

::: challenge Most similar shopper [medium]
Write `most_similar(target, others)` where `target` is a list of ratings and `others` is a dictionary mapping names to rating lists of the same length. Return the name whose cosine similarity with `target` is highest. Skip any rating list that is all zeros, since it has no direction. If no candidate is left, raise `ValueError`. Ties go to the name that comes first in the dictionary.
```python starter
def most_similar(target, others):
    best = None
    best_dot = -1
    for name, r in others.items():
        d = sum(x * y for x, y in zip(target, r))
        if d > best_dot:
            best, best_dot = name, d
    return best
```
```python solution
def most_similar(target, others):
    nt = math.sqrt(sum(x * x for x in target))
    best = None
    best_sim = -2.0
    for name, r in others.items():
        nr = math.sqrt(sum(y * y for y in r))
        if nr == 0:
            continue
        s = sum(x * y for x, y in zip(target, r)) / (nt * nr)
        if s > best_sim:
            best, best_sim = name, s
    if best is None:
        raise ValueError("no candidate has a direction")
    return best
```
```python test
_t = [5, 4, 0, 1, 0]
assert most_similar(_t, {"Ben": [4, 5, 1, 0, 0], "Caz": [0, 1, 5, 4, 5]}) == "Ben", "Ben's ratings point closest to the target's."
assert most_similar(_t, {"Big": [5, 5, 5, 5, 5], "Ben": [4, 5, 1, 0, 0]}) == "Ben", "Raw dot product favours long vectors; divide by the lengths so only direction counts."
assert most_similar([1, 0], {"Zero": [0, 0], "Side": [0, 3], "Close": [2, 1]}) == "Close", "Skip all-zero lists and compare directions."
assert most_similar([1, 1], {"A": [2, 2], "B": [5, 5]}) == "A", "Both point the same way; ties go to the first name."
try:
    most_similar([1, 2], {"Zero": [0, 0]})
except ValueError:
    pass
else:
    assert False, "With no candidate that has a direction, raise ValueError."
"SUCCESS: You compared tastes by direction, so a generous rater no longer wins by rating everything high."
```
Hint: The starter compares raw dot products, so a candidate who rates everything high wins. Divide each dot product by both lengths. Start the best score below −1 so the first real candidate always replaces it, and use `>` rather than `>=` so earlier names win ties.
:::

## Reference: what one dot product tells you

- Definition: multiply matching components and add. Same number of components, scalar result, order does not matter.
- Length: a · a = |a|², so `math.sqrt(a @ a)` is the length.
- Geometry: a · b = |a||b|cos θ, derived from the law of cosines. It works in any number of dimensions.
- Sign: positive means less than 90° apart, zero means orthogonal, negative means more than 90° apart. No angle calculation needed.
- Angle: divide by both lengths, clamp into [−1, 1], then arccos. Refuse zero vectors.
- Cosine similarity: the same quotient, used to compare patterns while ignoring overall size.

As a transfer task, change the Lambert demo so the normal is (1, 1) divided by its length and predict which light angle now gives full brightness. The next lesson asks a sharper question than "how aligned?": how much of one vector lies along another, and where is the closest point on a line?
