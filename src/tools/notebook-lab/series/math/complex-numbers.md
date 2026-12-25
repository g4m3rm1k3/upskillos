# Complex numbers

In [quadratics](#/notebook-lab?lesson=math-quadratics), the equation x² − 4x + 5 = 0 had no real roots, and SymPy printed 2 − I and 2 + I anyway. In [the spring-mass system](#/notebook-lab?lesson=math-the-spring-mass-system), a lightly damped spring oscillates, and the equation that predicts its motion has the same kind of "impossible" roots. Electrical engineers write every AC voltage with them. Graphics programmers rotate with them. These numbers are called **complex numbers**, and the name is unfortunate: they are not complicated, and they are not imaginary in any mystical sense. They are pairs of ordinary numbers with one extra multiplication rule.

This lesson builds them from that one rule, i² = −1, and shows that the rule is not arbitrary: it makes multiplication behave like rotation in the plane. You will add, multiply and divide complex numbers by hand and in Python, solve every quadratic, and see why multiplying by i turns a point a quarter turn. The next lessons develop the rotation picture into polar form and Euler's formula.

Prerequisites: [quadratics](#/notebook-lab?lesson=math-quadratics), [vectors](#/notebook-lab?lesson=math-vectors) and [matrices that move points](#/notebook-lab?lesson=math-matrices-that-move-points). Run the demos in order: the first one imports the libraries the rest use.

## 1. A number whose square is −1

No real number squared gives −1: positive times positive is positive, and negative times negative is positive too. So invent a new number, call it i, and declare that i² = −1. Then build every number of the form a + bi, where a and b are ordinary real numbers. The part a is called the **real part** and b the **imaginary part** (b itself is real; it is the coefficient of i). Such a number is a **complex number**.

Is that legitimate? Test it on the quadratic from before. The formula gives x = (4 ± √(16 − 20))/2 = 2 ± √(−4)/2. If we allow √(−4) = 2i, because (2i)² = 4i² = −4, the roots are 2 + i and 2 − i. Substitute 2 + i back in, expanding as ordinary algebra and replacing i² by −1 whenever it appears: (2 + i)² − 4(2 + i) + 5 = (4 + 4i + i²) − 8 − 4i + 5 = 4 + 4i − 1 − 8 − 4i + 5 = 0. It really is a root. Python writes i as `j`, the engineering convention, because i usually means current.

::: math
\[ i^2 = -1, \qquad z = a + bi, \quad \operatorname{Re}(z) = a, \quad \operatorname{Im}(z) = b \]
- $a$, $b$: real numbers. A real number is a complex number with b = 0; a number with a = 0 is called purely imaginary.
In code: Python writes 2 + i as `2 + 1j`; `.real` and `.imag` read the two parts. Check that 2 ± i satisfy x² − 4x + 5 = 0.
:::

Predict before running: what does Python print for `1j * 1j`? And for `(2 + 1j) ** 2`?

```python type
import math
import cmath
import numpy as np
import matplotlib.pyplot as plt

print("1j * 1j =", 1j * 1j)
z = 2 + 1j
print("z =", z, " real part:", z.real, " imaginary part:", z.imag)
print("z squared =", z ** 2)
for root in [2 + 1j, 2 - 1j]:
    print(f"x = {root}: x^2 - 4x + 5 = {root ** 2 - 4 * root + 5}")
print("cmath.sqrt(-4) =", cmath.sqrt(-4), " while math.sqrt(-4) would raise an error")
```

```output
1j * 1j = (-1+0j)
z = (2+1j)  real part: 2.0  imaginary part: 1.0
z squared = (3+4j)
x = (2+1j): x^2 - 4x + 5 = 0j
x = (2-1j): x^2 - 4x + 5 = 0j
cmath.sqrt(-4) = 2j  while math.sqrt(-4) would raise an error
```

Python prints `(-1+0j)` for i times i: the rule built into the language. (2 + i)² is 3 + 4i, from 4 + 4i + i². Both roots make the quadratic exactly zero. The `cmath` module ("complex math") has versions of the square root and other functions that accept negative and complex inputs, where `math` refuses. Notice that Python keeps a 0j part in results; a complex number with imaginary part zero is still stored as complex.

## 2. Adding is vector addition; multiplying needs i² = −1

Adding two complex numbers adds their real parts and their imaginary parts separately: (3 + 2i) + (1 + 4i) = 4 + 6i. That is exactly how 2D vectors add, (3, 2) + (1, 4) = (4, 6). So you can picture a + bi as the point or arrow (a, b) in a plane, with the real part across and the imaginary part up. This picture is called the **complex plane**, and it is the subject of the next lesson.

Multiplication is new. Expand (a + bi)(c + di) like any two brackets: ac + adi + bci + bdi². Replace i² by −1 and collect: (ac − bd) + (ad + bc)i. There is no such product for plain 2D vectors: the dot product gives a number and the cross product gives a vector out of the plane. The complex product stays in the plane, and the next sections show what it does geometrically.

::: math
\[ (a+bi) + (c+di) = (a+c) + (b+d)i, \qquad (a+bi)(c+di) = (ac - bd) + (ad + bc)\,i \]
- The minus sign in ac − bd comes from $bd\,i^2 = -bd$.
In code: write multiplication by hand on pairs of numbers, and compare with Python's built-in complex type.
:::

Predict before running: what is (3 + 2i)(1 + 4i)? Work out ac − bd and ad + bc before running.

```python type
def multiply(p, q):
    a, b = p
    c, d = q
    return (a * c - b * d, a * d + b * c)

p, q = (3, 2), (1, 4)
print("sum by hand:", (p[0] + q[0], p[1] + q[1]), " Python:", complex(*p) + complex(*q))
print("product by hand:", multiply(p, q), " Python:", complex(*p) * complex(*q))
print("order does not matter:", multiply(q, p))
print("(1, 0) is the number 1:", multiply((1, 0), p))
```

```output
sum by hand: (4, 6)  Python: (4+6j)
product by hand: (-5, 14)  Python: (-5+14j)
order does not matter: (-5, 14)
(1, 0) is the number 1: (3, 2)
```

The product is −5 + 14i: ac − bd = 3 − 8 = −5 and ad + bc = 12 + 2 = 14. Python agrees. The pair function shows that complex numbers need nothing new inside a computer: two floats and a rule for combining them. Multiplying in the other order gives the same answer, and multiplying by 1 + 0i changes nothing, just as with real numbers.

::: challenge Complex arithmetic on pairs [easy]
Write `cmul(p, q)` and `cadd(p, q)` that take complex numbers as pairs `(a, b)` meaning a + bi, and return the product and sum as pairs of numbers. Do not use Python's `complex` type or `j`: the point is to write the rule yourself.
```python starter
def cadd(p, q):
    return (p[0] + q[0], p[1] + q[1])

def cmul(p, q):
    return (p[0] * q[0], p[1] * q[1])
```
```python solution
def cadd(p, q):
    return (p[0] + q[0], p[1] + q[1])

def cmul(p, q):
    a, b = p
    c, d = q
    return (a * c - b * d, a * d + b * c)
```
```python test
assert "complex" not in _source and "1j" not in _source, "Write the rule with ordinary numbers; do not use Python's complex type."
assert tuple(cadd((3, 2), (1, 4))) == (4, 6), "Add real parts and imaginary parts separately."
assert tuple(cmul((3, 2), (1, 4))) == (-5, 14), "(3+2i)(1+4i) = (3-8) + (12+2)i = -5 + 14i. Multiplying part by part forgets the cross terms."
assert tuple(cmul((0, 1), (0, 1))) == (-1, 0), "i times i must be -1."
assert tuple(cmul((2, 1), (2, -1))) == (5, 0), "(2+i)(2-i) = 4 - i^2 = 5, a real number."
assert tuple(cmul((5, 0), (3, -2))) == (15, -10), "A real number scales both parts."
"SUCCESS: You implemented complex multiplication from the single rule i^2 = -1."
```
Hint: Expand (a + bi)(c + di) as four terms: ac, adi, bci, bdi². The last one is −bd because i² = −1. Collect the real terms and the i terms.
:::

## 3. The conjugate, the size, and division

Flip the sign of the imaginary part and you get the **conjugate**, written z̄: if z = a + bi, then z̄ = a − bi. In the plane it is the mirror image across the real axis. Multiply a number by its conjugate and the i terms cancel: (a + bi)(a − bi) = a² − abi + abi − b²i² = a² + b². That is a real, non-negative number, and it is the squared length of the arrow (a, b). The length itself, √(a² + b²), is called the **modulus** or absolute value, written |z|, and Python's `abs` computes it.

The conjugate is how you divide. To compute (3 + 2i)/(1 + 4i), multiply top and bottom by the conjugate of the bottom, 1 − 4i. The bottom becomes 1² + 4² = 17, a real number, and dividing by a real number just divides both parts. The top becomes (3 + 2i)(1 − 4i) = 3 − 12i + 2i − 8i² = 11 − 10i. So the quotient is 11/17 − (10/17)i. Every division is one conjugate multiplication and one real division, and only a zero bottom fails.

::: math
\[ \bar z = a - bi, \qquad z\bar z = a^2 + b^2 = |z|^2, \qquad \frac{w}{z} = \frac{w\,\bar z}{|z|^2} \]
- $|z| = \sqrt{a^2+b^2}$: the modulus, the distance from 0 to the point (a, b).
- Division by z works for every $z \neq 0$, since then $|z|^2 > 0$.
In code: compute a conjugate, a modulus and a quotient by hand, and compare with Python's `.conjugate()`, `abs` and `/`.
:::

Predict before running: what is |3 + 4i|? What is (3 + 4i) times its conjugate?

```python type
z = 3 + 4j
print("z =", z, " conjugate:", z.conjugate(), " |z| =", abs(z), " z * conj(z) =", z * z.conjugate())
w = 3 + 2j
d = 1 + 4j
top = w * d.conjugate()
bottom = (d * d.conjugate()).real
print(f"by hand: ({top}) / {bottom} = {top.real / bottom:.6f} {top.imag / bottom:+.6f}i")
print("Python's w / d =", w / d)
print("check: (w / d) * d =", (w / d) * d)
```

```output
z = (3+4j)  conjugate: (3-4j)  |z| = 5.0  z * conj(z) = (25+0j)
by hand: ((11-10j)) / 17.0 = 0.647059 -0.588235i
Python's w / d = (0.6470588235294118-0.5882352941176471j)
check: (w / d) * d = (3+2j)
```

|3 + 4i| = 5, the 3-4-5 triangle, and z times its conjugate is 25 + 0i. The hand division gives 0.647059 − 0.588235i, which is 11/17 − (10/17)i, matching Python's `/`. Multiplying the quotient back by d recovers 3 + 2i, up to the last floating-point digit. Division by the conjugate is also how computers implement complex division, with some extra care to avoid overflow when the parts are huge.

## 4. Multiplying by i turns a quarter turn

Here is the geometric surprise. Take z = 3 + 1i, the point (3, 1). Multiply by i: i(3 + i) = 3i + i² = −1 + 3i, the point (−1, 3). That is the original arrow turned 90° anticlockwise, with the same length. Multiply by i again: i(−1 + 3i) = −3 − i, turned 180° from the start. Once more gives 1 − 3i, three quarter turns. Four multiplications by i bring you back, which matches i⁴ = (i²)² = 1.

In general, multiplying by i sends (a, b) to (−b, a). That is exactly the 90° rotation matrix from [matrices that move points](#/notebook-lab?lesson=math-matrices-that-move-points). And it is not special to i. Multiplying by the complex number cos φ + i sin φ, whose modulus is 1, rotates every point by the angle φ. Multiplying by a number with modulus r also scales lengths by r. So complex multiplication is "rotate and scale", which is why it describes waves, AC circuits and 2D rotation so naturally.

::: math
\[ i\,(a + bi) = -b + ai, \qquad (\cos\varphi + i\sin\varphi)(x + yi) = (x\cos\varphi - y\sin\varphi) + (x\sin\varphi + y\cos\varphi)\,i \]
- The right-hand product has the same entries as the rotation matrix $\begin{pmatrix}\cos\varphi & -\sin\varphi\\ \sin\varphi & \cos\varphi\end{pmatrix}$ applied to (x, y).
In code: multiply a point by i four times, then rotate a whole shape by multiplying every corner by one complex number, and draw both.
:::

Predict before running: multiplying the shape by 2i should do two things to it. What are they?

```python type
z = 3 + 1j
powers = [z * 1j ** k for k in range(5)]
print("z * i^k for k = 0..4:", powers)
print("lengths:", [round(abs(p), 6) for p in powers])
shape = np.array([0, 2, 2 + 1j, 1 + 2j, 2j, 0])
phi = math.radians(30)
turn = complex(math.cos(phi), math.sin(phi))
fig, ax = plt.subplots(figsize=(5.5, 5))
for label, pts in [("original", shape), ("times i (90 deg)", shape * 1j), ("times cos30 + i sin30", shape * turn), ("times 2i", shape * 2j)]:
    ax.plot(pts.real, pts.imag, "-o", markersize=3, label=label)
ax.axhline(0, color="gray", linewidth=0.6)
ax.axvline(0, color="gray", linewidth=0.6)
ax.set(xlabel="real part", ylabel="imaginary part", title="Multiplying by a complex number rotates and scales")
ax.set_aspect("equal")
ax.legend(loc="lower left", fontsize=8)
fig.tight_layout()
plt.show()
```

```output
z * i^k for k = 0..4: [(3+1j), (-1+3j), (-3-1j), (1-3j), (3+1j)]
lengths: [3.162278, 3.162278, 3.162278, 3.162278, 3.162278]
```

The five powers trace (3, 1), (−1, 3), (−3, −1), (1, −3) and back to (3, 1), every one with length √10 ≈ 3.162: four quarter turns. In the plot, multiplying the house shape by i turns it 90°, multiplying by cos 30° + i sin 30° turns it 30°, and multiplying by 2i turns it 90° and doubles its size. NumPy applies the complex multiplication to every corner at once; `.real` and `.imag` split the results into x and y for plotting.

::: challenge Rotate points about a centre [medium]
Write `rotate(points, centre, degrees)` that rotates each point (a Python complex number) anticlockwise about the complex number `centre` by the given angle, and returns a list of complex numbers. Use complex multiplication: move the centre to 0, multiply, move back.
```python starter
def rotate(points, centre, degrees):
    t = math.radians(degrees)
    turn = complex(math.cos(t), math.sin(t))
    return [p * turn for p in points]
```
```python solution
def rotate(points, centre, degrees):
    t = math.radians(degrees)
    turn = complex(math.cos(t), math.sin(t))
    return [centre + (p - centre) * turn for p in points]
```
```python test
_r = rotate([3 + 1j], 0, 90)
assert abs(_r[0] - (-1 + 3j)) < 1e-12, "About 0, a quarter turn sends 3 + i to -1 + 3i."
_r = rotate([2 + 0j], 1, 180)
assert abs(_r[0] - 0) < 1e-12, "About the point 1, a half turn sends 2 to 0. Subtract the centre first, then add it back."
_r = rotate([1 + 1j, 3 + 1j], 2 + 1j, 90)
assert abs(_r[0] - (2 + 0j)) < 1e-12 and abs(_r[1] - (2 + 2j)) < 1e-12, "Rotating about 2 + i by 90 degrees."
_r = rotate([5 + 5j], 5 + 5j, 37)
assert abs(_r[0] - (5 + 5j)) < 1e-12, "The centre itself does not move."
_r = rotate([1, 1j, -1], 0, 360)
assert all(abs(a - b) < 1e-12 for a, b in zip(_r, [1, 1j, -1])), "A full turn returns every point to where it started."
"SUCCESS: You rotated points about any centre with one complex multiplication each."
```
Hint: The starter rotates about 0. For each point compute `centre + (p - centre) * turn`, which moves the centre to the origin, rotates, and moves it back.
:::

## 5. Every quadratic has two roots

With complex numbers allowed, the quadratic formula always works: when the discriminant b² − 4ac is negative, its square root is i times the square root of its absolute value, and the two roots come out as a **conjugate pair**, p + qi and p − qi. That pairing is not a coincidence. If a polynomial has real coefficients, conjugating the whole equation changes nothing except each root, so the conjugate of a root must also be a root.

This is more than tidiness. For a damped spring, the motion is governed by the roots of mr² + cr + k = 0, where m is the mass, c the damping and k the stiffness. Real roots mean the spring creeps back without swinging. A complex pair p ± qi means it oscillates: the imaginary part q is the angular frequency of the swing, in radians per second, and the real part p, which is negative, sets how fast the swings die away. Euler's formula, two lessons from now, explains why. Here you can already read the behaviour off the roots.

::: math
\[ x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}, \qquad \text{if } b^2 - 4ac < 0: \quad x = -\frac{b}{2a} \pm \frac{\sqrt{4ac - b^2}}{2a}\,i \]
- For real a, b, c the two complex roots are conjugates of each other.
- Spring: $m r^2 + c r + k = 0$. Complex roots $p \pm qi$ mean oscillation at q rad/s with amplitude shrinking like $e^{pt}$.
In code: solve the spring's equation for three damping values with `cmath.sqrt`, and read off whether each one oscillates.
:::

Predict before running: a 1 kg mass on a spring of stiffness 25 N/m with very little damping. Roughly what angular frequency, in rad/s, should the oscillation have?

```python type
def quadratic_roots(a, b, c):
    s = cmath.sqrt(b * b - 4 * a * c)
    return (-b + s) / (2 * a), (-b - s) / (2 * a)

m, k = 1.0, 25.0
for c in [0.4, 10.0, 26.0]:
    r1, r2 = quadratic_roots(m, c, k)
    kind = "oscillates" if abs(r1.imag) > 1e-12 else "no swing"
    print(f"damping {c:5.1f}: roots {r1:.4f} and {r2:.4f} -> {kind}")
    print(f"     check: m r^2 + c r + k = {m * r1 ** 2 + c * r1 + k:.2e}")
```

```output
damping   0.4: roots -0.2000+4.9960j and -0.2000-4.9960j -> oscillates
     check: m r^2 + c r + k = 0.00e+00+0.00e+00j
damping  10.0: roots -5.0000+0.0000j and -5.0000+0.0000j -> no swing
     check: m r^2 + c r + k = 0.00e+00+0.00e+00j
damping  26.0: roots -1.0000+0.0000j and -25.0000+0.0000j -> no swing
     check: m r^2 + c r + k = 0.00e+00+0.00e+00j
```

With light damping, 0.4, the roots are −0.2 ± 4.996i: the spring swings at nearly 5 rad/s (√(k/m) = 5) and the swings shrink slowly. With damping 10 the two roots coincide at −5, the boundary case called critical damping. With heavier damping, 26, both roots are real and negative: the mass creeps back without overshooting. Each root satisfies the equation to rounding error.

::: challenge Classify a damped spring [hard]
Write `spring(m, c, k)` for mass `m > 0`, damping `c >= 0` and stiffness `k > 0`. Return a pair `(kind, freq)`: `kind` is `"oscillates"` if the roots of m r² + c r + k = 0 are a complex pair, `"critical"` if the discriminant is exactly zero, and `"overdamped"` if both roots are real and different. `freq` is the angular frequency of oscillation, the imaginary part of the roots taken as a positive float, and `0.0` when there is no oscillation. Raise `ValueError` for invalid inputs.
```python starter
def spring(m, c, k):
    disc = c * c - 4 * m * k
    if disc < 0:
        return "oscillates", math.sqrt(k / m)
    return "overdamped", 0.0
```
```python solution
def spring(m, c, k):
    if m <= 0 or k <= 0 or c < 0:
        raise ValueError("need m > 0, k > 0 and c >= 0")
    disc = c * c - 4 * m * k
    if disc < 0:
        return "oscillates", math.sqrt(-disc) / (2 * m)
    if disc == 0:
        return "critical", 0.0
    return "overdamped", 0.0
```
```python test
_k, _f = spring(1, 0, 25)
assert _k == "oscillates" and math.isclose(_f, 5), "No damping: it oscillates at sqrt(k/m) = 5 rad/s."
_k, _f = spring(1, 0.4, 25)
assert _k == "oscillates" and math.isclose(_f, math.sqrt(99.84) / 2), "Damping lowers the frequency: use the imaginary part of the roots, sqrt(4mk - c^2)/(2m), not sqrt(k/m)."
assert spring(1, 10, 25) == ("critical", 0.0), "c^2 = 4mk exactly: critical damping."
assert spring(1, 26, 25) == ("overdamped", 0.0), "Two different real roots: overdamped."
_k, _f = spring(2, 4, 10)
assert _k == "oscillates" and math.isclose(_f, 2), "m = 2: the frequency is sqrt(80 - 16)/4 = 2."
for _args in [(0, 1, 1), (1, -1, 1), (1, 1, 0)]:
    try:
        spring(*_args)
    except ValueError:
        pass
    else:
        assert False, "Require m > 0, c >= 0 and k > 0."
"SUCCESS: You read a spring's behaviour from whether its characteristic roots are complex."
```
Hint: The roots are (−c ± √disc)/(2m) with disc = c² − 4mk. When disc < 0 the imaginary part is √(−disc)/(2m). Check validity first, then the three cases of the discriminant's sign.
:::

## Reference: complex numbers in one page

- i² = −1. A complex number is a + bi with real a, b; Python writes `a + bj`.
- Add part by part (like vectors). Multiply by expanding: (ac − bd) + (ad + bc)i.
- Conjugate a − bi; z z̄ = a² + b² = |z|²; divide by multiplying top and bottom by the conjugate of the bottom.
- Multiplying by i rotates 90° anticlockwise; by cos φ + i sin φ rotates by φ; by a number of modulus r also scales by r.
- Every quadratic with real coefficients has two roots; when b² − 4ac < 0 they are a conjugate pair.
- Python: `cmath.sqrt`, `abs(z)`, `z.conjugate()`, `z.real`, `z.imag`.

As a transfer task, use `rotate` to turn the house shape by 120° three times about its own centre, 1 + 1j, and predict where it ends. The next lesson takes the rotation picture seriously: every complex number has a length and an angle, and multiplying multiplies the lengths and adds the angles.
