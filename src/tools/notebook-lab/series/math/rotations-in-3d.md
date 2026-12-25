# Rotations in 3D

Hold a phone flat on a table, screen up. Turn it a quarter turn about the vertical axis, then tip it a quarter turn toward you about the left-right axis. Now start again and do the same two turns in the other order. The phone ends up facing a different way. In the plane, rotations simply add their angles and the order never matters. In three dimensions it does, and that one fact is behind gimbal lock in aircraft instruments, drifting orientations in game engines, and the reason robotics software uses an odd four-number object called a quaternion.

This lesson builds 3D rotations from the tools of the last few lessons. You will write the rotations about the three axes as matrices, see why describing an orientation by three angles breaks down, derive a formula for rotating about any axis from the [projection](#/notebook-lab?lesson=math-projections-and-closest-points) and [cross product](#/notebook-lab?lesson=math-the-cross-product) ideas, read the angle back out of a rotation matrix, and meet quaternions.

Prerequisites: [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames), [the cross product](#/notebook-lab?lesson=math-the-cross-product) and [affine transformations](#/notebook-lab?lesson=math-affine-transformations). Run the demos in order: the first one imports the libraries the rest use.

## 1. Rotations about the axes, and why order matters

Rotating about the z axis leaves z alone and turns x and y exactly as in the plane, so its matrix is the 2D rotation with an extra row and column for z. Rotating about x leaves x alone and turns y toward z; rotating about y leaves y alone and turns z toward x. In each case "anticlockwise" means anticlockwise when you look back along the axis from its positive end toward the origin, the right-hand rule again: thumb along the axis, fingers curl the way of positive rotation.

Every one of these matrices has orthonormal columns and determinant +1, so it is a rotation in the sense of [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames). Products of rotations are rotations too. But they do not commute: R_x R_z is not R_z R_x. Compute both for 90° turns and apply them to the same vector, and the results differ.

::: math
\[ R_x(\theta) = \begin{pmatrix} 1 & 0 & 0 \\ 0 & \cos\theta & -\sin\theta \\ 0 & \sin\theta & \cos\theta \end{pmatrix}, \quad R_y(\theta) = \begin{pmatrix} \cos\theta & 0 & \sin\theta \\ 0 & 1 & 0 \\ -\sin\theta & 0 & \cos\theta \end{pmatrix}, \quad R_z(\theta) = \begin{pmatrix} \cos\theta & -\sin\theta & 0 \\ \sin\theta & \cos\theta & 0 \\ 0 & 0 & 1 \end{pmatrix} \]
- Each leaves its own axis fixed. $R_y$ has its minus sign below the diagonal because turning z toward x is the positive direction about y.
In code: build the three matrices, check that they are rotations, and apply 90° about z and 90° about x in both orders to the vector (1, 0, 0).
:::

Predict before running: (1, 0, 0) turned 90° about z becomes (0, 1, 0). Turning that 90° about x gives what? And in the other order?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

def Rx(deg):
    t = math.radians(deg); c, s = math.cos(t), math.sin(t)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])

def Ry(deg):
    t = math.radians(deg); c, s = math.cos(t), math.sin(t)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])

def Rz(deg):
    t = math.radians(deg); c, s = math.cos(t), math.sin(t)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

for name, R in [("Rx(30)", Rx(30)), ("Ry(30)", Ry(30)), ("Rz(30)", Rz(30))]:
    print(f"{name}: R^T R = I? {np.allclose(R.T @ R, np.eye(3))}, det = {np.linalg.det(R):.6f}")
v = np.array([1.0, 0.0, 0.0])
print("z first, then x: Rx(90) Rz(90) v =", (Rx(90) @ Rz(90) @ v).round(10) + 0.0)
print("x first, then z: Rz(90) Rx(90) v =", (Rz(90) @ Rx(90) @ v).round(10) + 0.0)
```

```output
Rx(30): R^T R = I? True, det = 1.000000
Ry(30): R^T R = I? True, det = 1.000000
Rz(30): R^T R = I? True, det = 1.000000
z first, then x: Rx(90) Rz(90) v = [0. 0. 1.]
x first, then z: Rz(90) Rx(90) v = [0. 1. 0.]
```

All three are rotations. Turning (1, 0, 0) about z first gives (0, 1, 0), and then about x carries it up to (0, 0, 1). In the other order the first turn about x does nothing to (1, 0, 0), because it lies on the x axis, and the turn about z then gives (0, 1, 0). Two different end results from the same two turns. Remember that the matrix nearest the vector acts first, so Rx(90) Rz(90) v means "z, then x".

## 2. Three angles, and the lock

A popular way to describe an orientation is by three angles applied in a fixed order. Aircraft use **yaw** (turning left or right about the vertical axis), **pitch** (nose up or down) and **roll** (tipping the wings). As matrices, one common convention is R = R_z(yaw) R_y(pitch) R_x(roll). Three numbers are easy to read and to type, which is why they appear in every 3D editor's properties panel.

They have a flaw. At pitch = 90°, nose pointing straight up, the roll axis has been turned onto the original yaw axis. Changing roll and changing yaw now spin the aircraft about the same line, so one direction of rotation is simply missing: no small change of the three angles produces it. This is **gimbal lock**, named after the nested rings (gimbals) of mechanical gyroscopes, which physically jam in this position. It is a property of the three-angle description, not of rotation itself, and it is why orientations are usually stored another way.

::: math
\[ R(\psi, \theta, \phi) = R_z(\psi)\,R_y(\theta)\,R_x(\phi), \qquad \text{at } \theta = 90^\circ: \; R(\psi, 90^\circ, \phi) \text{ depends only on } \phi - \psi \]
- $\psi$: yaw; $\theta$: pitch; $\phi$: roll. Other conventions use other axis orders; all of them lock somewhere.
In code: at pitch 0°, check that yaw and roll give different matrices; at pitch 90°, show that (yaw 30°, roll 50°) and (yaw 0°, roll 20°) give the same matrix.
:::

Predict before running: at pitch 90°, does yaw 10° with roll 30° give the same orientation as yaw 0° with roll 20°?

```python type
def ypr(yaw, pitch, roll):
    return Rz(yaw) @ Ry(pitch) @ Rx(roll)

print("pitch 0: yaw 30 = roll 30?", np.allclose(ypr(30, 0, 0), ypr(0, 0, 30)))
for a, b in [((30, 90, 50), (0, 90, 20)), ((10, 90, 30), (0, 90, 20)), ((40, 90, 40), (0, 90, 0))]:
    print(f"pitch 90: {a} equals {b}? {np.allclose(ypr(*a), ypr(*b))}")
print("pitch 89: (30, 89, 50) equals (0, 89, 20)?", np.allclose(ypr(30, 89, 50), ypr(0, 89, 20)))
```

```output
pitch 0: yaw 30 = roll 30? False
pitch 90: (30, 90, 50) equals (0, 90, 20)? True
pitch 90: (10, 90, 30) equals (0, 90, 20)? True
pitch 90: (40, 90, 40) equals (0, 90, 0)? True
pitch 89: (30, 89, 50) equals (0, 89, 20)? False
```

At pitch 0°, yaw and roll are different turns. At pitch 90°, every pair with the same roll − yaw is the same orientation: (30, 90, 50), (10, 90, 30) and (0, 90, 20) all have a difference of 20°. Three numbers are describing what is really only two degrees of freedom there. At pitch 89° they are distinct again, but near the lock, a small change of orientation can need a huge change of yaw and roll, which makes animation curves and control loops jerk.

## 3. Rotating about any axis

What if the axis is not x, y or z, say the diagonal of a cube, or the hinge of a laptop lid sitting at an angle? Split the vector being rotated, v, into two parts using the projection from two lessons ago. Let k be the unit axis. The part along the axis, v∥ = (k · v) k, does not move when you spin about k. The rest, v⊥ = v − v∥, lies in the plane perpendicular to k and turns in that plane exactly like a 2D rotation.

For a 2D rotation of v⊥ you need a second direction in the plane, at 90° to v⊥ and of the same length. The cross product k × v provides it: it is perpendicular to k and to v, and its length is |v⊥| (since k is a unit vector, |k × v| = |v| sin θ = |v⊥|). The turned perpendicular part is v⊥ cos θ + (k × v) sin θ. Add back the unchanged parallel part and simplify, and you get **Rodrigues' rotation formula**, published by Olinde Rodrigues in 1840.

::: math
\[ \mathbf{v}_{\text{rot}} = \mathbf{v}\cos\theta + (\mathbf{k}\times\mathbf{v})\sin\theta + \mathbf{k}\,(\mathbf{k}\cdot\mathbf{v})\,(1-\cos\theta) \]
- $\mathbf{k}$: the unit rotation axis; $\theta$: the angle, anticlockwise looking back down the axis (right-hand rule).
- The three terms: the original scaled by cos θ, a quarter-turned copy scaled by sin θ, and a correction that keeps the axis part from shrinking.
In code: rotate a vector 120° about the cube diagonal (1, 1, 1), which should cycle the axes, and check Rodrigues against `Rz` for the z axis.
:::

Predict before running: a 120° turn about the cube's diagonal (1, 1, 1) sends the x axis to which axis?

```python type
def rodrigues(v, axis, deg):
    k = np.asarray(axis, dtype=float)
    k = k / np.linalg.norm(k)
    v = np.asarray(v, dtype=float)
    t = math.radians(deg)
    return v * math.cos(t) + np.cross(k, v) * math.sin(t) + k * (k @ v) * (1 - math.cos(t))

for e in np.eye(3):
    print(f"{e} -> {(rodrigues(e, [1, 1, 1], 120)).round(10) + 0.0}")
v = np.array([0.3, -1.2, 2.0])
print("about z, Rodrigues vs Rz:", np.allclose(rodrigues(v, [0, 0, 1], 37), Rz(37) @ v))
print("length kept:", round(float(np.linalg.norm(rodrigues(v, [2, -1, 5], 71))), 12), "vs", round(float(np.linalg.norm(v)), 12))
```

```output
[1. 0. 0.] -> [0. 1. 0.]
[0. 1. 0.] -> [0. 0. 1.]
[0. 0. 1.] -> [1. 0. 0.]
about z, Rodrigues vs Rz: True
length kept: 2.351595203261 vs 2.351595203261
```

A 120° turn about the diagonal sends x to y, y to z and z to x: the three axes are evenly spaced around the diagonal, a third of a turn apart, like the cube roots of unity in a plane. About the z axis, Rodrigues agrees with R_z. And for an arbitrary axis the vector's length is unchanged, as a rotation requires.

::: challenge Rotate about an axis [medium]
Write `rotate_about(v, axis, deg)` returning the 3D vector `v` rotated by `deg` degrees about `axis` (any nonzero vector, not necessarily unit length) through the origin, using Rodrigues' formula. Raise `ValueError` if the axis is the zero vector.
```python starter
def rotate_about(v, axis, deg):
    k = np.asarray(axis, dtype=float)
    v = np.asarray(v, dtype=float)
    t = math.radians(deg)
    return v * math.cos(t) + np.cross(k, v) * math.sin(t)
```
```python solution
def rotate_about(v, axis, deg):
    k = np.asarray(axis, dtype=float)
    n = np.linalg.norm(k)
    if n == 0:
        raise ValueError("zero axis")
    k = k / n
    v = np.asarray(v, dtype=float)
    t = math.radians(deg)
    return v * math.cos(t) + np.cross(k, v) * math.sin(t) + k * (k @ v) * (1 - math.cos(t))
```
```python test
assert np.allclose(rotate_about([1, 0, 0], [0, 0, 1], 90), [0, 1, 0]), "90 degrees about z sends x to y."
assert np.allclose(rotate_about([1, 0, 0], [0, 0, 5], 90), [0, 1, 0]), "The axis (0, 0, 5) must be normalised first."
assert np.allclose(rotate_about([0, 0, 1], [0, 0, 1], 33), [0, 0, 1]), "A vector along the axis does not move: keep the k (k . v)(1 - cos) term."
assert np.allclose(rotate_about([1, 0, 0], [1, 1, 1], 120), [0, 1, 0]), "120 degrees about the diagonal cycles x to y."
_v = np.array([0.3, -1.2, 2.0])
assert np.allclose(rotate_about(_v, [0, 1, 0], -50), Ry(-50) @ _v), "About y it must agree with the Ry matrix."
try:
    rotate_about([1, 2, 3], [0, 0, 0], 10)
except ValueError:
    pass
else:
    assert False, "A zero axis must raise ValueError."
"SUCCESS: You rotated a vector about any axis with Rodrigues' formula."
```
Hint: The starter does not normalise the axis and leaves out the third term. Divide the axis by its length (after checking it is not zero), and add `k * (k @ v) * (1 - cos t)`.
:::

## 4. Reading the angle back from a matrix

Every 3D rotation, however it was built, is a single turn about some axis. This is **Euler's rotation theorem**: compose as many rotations as you like and the result still leaves one line of points fixed. That line is the axis, and finding it and the angle is useful for checking a robot's error ("how far off is this orientation?") or for interpolating smoothly between two orientations.

The angle comes from the **trace**, the sum of the diagonal entries. For a rotation by θ about any axis, the trace is 1 + 2 cos θ. You can see this for R_z(θ): its diagonal is cos θ, cos θ, 1. The trace does not change when you change coordinates, so the same holds for every axis. So θ = arccos((trace − 1)/2), with the clamp from [the dot product](#/notebook-lab?lesson=math-the-dot-product) lesson because rounding can push the value just outside [−1, 1]. The axis comes from the matrix's antisymmetric part, R − Rᵀ, whose three distinct entries are 2 sin θ times the axis components.

::: math
\[ \operatorname{tr}(R) = 1 + 2\cos\theta, \qquad \theta = \arccos\!\Big(\operatorname{clip}\Big(\frac{\operatorname{tr}R - 1}{2}, -1, 1\Big)\Big), \qquad \mathbf{k} = \frac{1}{2\sin\theta}\begin{pmatrix} R_{32}-R_{23} \\ R_{13}-R_{31} \\ R_{21}-R_{12} \end{pmatrix} \]
- $R_{ij}$: the entry in row i, column j (counting from 1). The axis formula needs $\sin\theta \neq 0$; at θ = 0 any axis works, and θ = 180° needs separate care.
In code: compose three rotations, recover one axis and angle from the result, and rebuild the matrix with Rodrigues to check.
:::

Predict before running: 90° about x and then 90° about z. Will the combined turn be 180°, 90°, or something else?

```python type
def axis_angle(R):
    c = max(-1.0, min(1.0, (np.trace(R) - 1) / 2))
    theta = math.acos(c)
    if abs(math.sin(theta)) < 1e-9:
        return None, math.degrees(theta)
    k = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * math.sin(theta))
    return k, math.degrees(theta)

R = Rz(90) @ Rx(90)
k, ang = axis_angle(R)
print(f"Rz(90) Rx(90): axis {k.round(4)}, angle {ang:.4f} deg")
rebuilt = np.column_stack([rodrigues(e, k, ang) for e in np.eye(3)])
print("rebuilt from axis and angle matches?", np.allclose(rebuilt, R))
k2, ang2 = axis_angle(Rz(20) @ Ry(-35) @ Rx(50))
print(f"three turns combined: axis {k2.round(4)}, angle {ang2:.4f} deg")
```

```output
Rz(90) Rx(90): axis [0.5774 0.5774 0.5774], angle 120.0000 deg
rebuilt from axis and angle matches? True
three turns combined: axis [ 0.7947 -0.3549  0.4924], angle 67.9746 deg
```

Two 90° turns combine into a single 120° turn about (1, 1, 1)/√3, the cube diagonal: exactly the cyclic rotation from section 3. Rebuilding a matrix from that axis and angle with Rodrigues (each column is the image of one basis vector) gives back the product. Any number of rotations collapses the same way into one axis and one angle.

::: challenge Rotation angle from a matrix [easy]
Write `rotation_angle(R)` returning the angle, in degrees, of the 3 × 3 rotation matrix `R`, from its trace. Clamp before the arccosine so that the identity and 180° rotations work despite rounding. Raise `ValueError` if `R` is not a rotation: RᵀR must be close to the identity (`np.allclose`) and the determinant close to +1.
```python starter
def rotation_angle(R):
    R = np.asarray(R, dtype=float)
    return math.degrees(math.acos(np.trace(R) / 2))
```
```python solution
def rotation_angle(R):
    R = np.asarray(R, dtype=float)
    if not np.allclose(R.T @ R, np.eye(3)) or not math.isclose(float(np.linalg.det(R)), 1, abs_tol=1e-9):
        raise ValueError("not a rotation matrix")
    c = max(-1.0, min(1.0, (float(np.trace(R)) - 1) / 2))
    return math.degrees(math.acos(c))
```
```python test
assert math.isclose(rotation_angle(Rz(40)), 40), "The trace of a rotation is 1 + 2 cos(theta)."
assert math.isclose(rotation_angle(Rx(90) @ Rz(90)), 120), "Two 90-degree turns combine into one 120-degree turn."
assert rotation_angle(np.eye(3)) == 0, "The identity is a rotation by 0."
assert math.isclose(rotation_angle(Ry(180)), 180), "A half turn: (trace - 1)/2 = -1, which rounding may push below -1, so clamp."
for _M in (np.diag([2.0, 1, 1]), np.diag([1.0, 1, -1])):
    try:
        rotation_angle(_M)
    except ValueError:
        pass
    else:
        assert False, "A stretch or a mirror is not a rotation: raise ValueError."
"SUCCESS: You read a rotation's angle from its trace, and refused matrices that are not rotations."
```
Hint: The starter forgets to subtract 1 from the trace. Check `R.T @ R` and the determinant first, compute `(trace - 1) / 2`, clamp it into [−1, 1], then take the arccosine in degrees.
:::

## 5. Quaternions: rotations as four numbers

A rotation matrix uses nine numbers for three degrees of freedom, and after thousands of multiplications rounding makes it drift away from a true rotation. Three angles use three numbers but lock. **Quaternions**, discovered by William Rowan Hamilton in 1843, use four numbers and do neither. A quaternion is q = w + x i + y j + z k, where i, j, k are three different square roots of −1 with i j = k, j k = i, k i = j, and reversed order flips the sign (j i = −k). It extends complex numbers the way complex numbers extend the reals.

A rotation by θ about the unit axis (a, b, c) is the unit quaternion q = cos(θ/2) + sin(θ/2)(a i + b j + c k). Note the half angle. To rotate a vector v, write it as the quaternion 0 + v and compute q v q*, where q* is the conjugate (flip the signs of x, y, z). Composing rotations is multiplying quaternions, four numbers instead of nine; renormalising to length 1 fixes any drift; and the half angle makes smooth interpolation between orientations natural. That is why game engines, flight controllers and robot software store orientations as quaternions.

::: math
\[ q = \cos\tfrac{\theta}{2} + \sin\tfrac{\theta}{2}\,(a\,i + b\,j + c\,k), \qquad \mathbf{v}_{\text{rot}} = q\,\mathbf{v}\,q^{*}, \qquad (w_1, \mathbf{u}_1)(w_2, \mathbf{u}_2) = \big(w_1w_2 - \mathbf{u}_1\cdot\mathbf{u}_2,\;\; w_1\mathbf{u}_2 + w_2\mathbf{u}_1 + \mathbf{u}_1\times\mathbf{u}_2\big) \]
- A quaternion is written $(w, \mathbf{u})$: a scalar part and a 3D vector part. The product uses the dot and cross products.
- $q$ and $-q$ give the same rotation, because the two copies of q in $q\mathbf{v}q^*$ cancel the sign.
In code: implement the quaternion product, rotate the x axis 120° about the cube diagonal, and compose two rotations by multiplying quaternions.
:::

Predict before running: if the quaternion product is right, rotating (1, 0, 0) by 120° about (1, 1, 1) should give the same result as Rodrigues in section 3. What is it?

```python type
def qmul(p, q):
    w1, u1 = p[0], np.asarray(p[1:], dtype=float)
    w2, u2 = q[0], np.asarray(q[1:], dtype=float)
    return np.concatenate([[w1 * w2 - u1 @ u2], w1 * u2 + w2 * u1 + np.cross(u1, u2)])

def quat(axis, deg):
    k = np.asarray(axis, dtype=float) / np.linalg.norm(axis)
    h = math.radians(deg) / 2
    return np.concatenate([[math.cos(h)], math.sin(h) * k])

def qrotate(q, v):
    qc = q * np.array([1, -1, -1, -1])
    return qmul(qmul(q, np.concatenate([[0.0], v])), qc)[1:]

q = quat([1, 1, 1], 120)
print("q =", q.round(4), " |q| =", round(float(np.linalg.norm(q)), 12))
print("q rotates x to", qrotate(q, np.array([1.0, 0, 0])).round(10) + 0.0)
combined = qmul(quat([0, 0, 1], 90), quat([1, 0, 0], 90))
print("z-turn after x-turn as one quaternion:", combined.round(4))
print("same as 120 deg about (1,1,1)?", np.allclose(combined, q) or np.allclose(combined, -q))
```

```output
q = [0.5 0.5 0.5 0.5]  |q| = 1.0
q rotates x to [0. 1. 0.]
z-turn after x-turn as one quaternion: [0.5 0.5 0.5 0.5]
same as 120 deg about (1,1,1)? True
```

The 120° quaternion is (0.5, 0.5, 0.5, 0.5): cos 60° = 0.5, and sin 60° times the unit diagonal (each component 1/√3) is also 0.5. It rotates x to y, matching Rodrigues. Multiplying the quaternions for "90° about x, then 90° about z" (the later turn goes on the left, as with matrices) gives the same quaternion again, so composing by multiplication agrees with section 4. Four numbers, no lock, and the length check is a single square root.

::: challenge Quaternion composition [hard]
Write `compose(turns)` where `turns` is a list of `(axis, degrees)` pairs applied in order, first turn first. Return a pair `(axis, angle)` for the single equivalent rotation: a unit axis as a NumPy array and the angle in degrees between 0 and 180. Compose with quaternions (the later turn multiplies on the left). If the total rotation is (nearly) the identity, return `(None, 0.0)`. Since q and −q are the same rotation, flip q to have a non-negative scalar part before reading the angle.
```python starter
def compose(turns):
    total = 0.0
    for axis, deg in turns:
        total += deg
    return np.asarray(turns[0][0], dtype=float), total
```
```python solution
def compose(turns):
    q = np.array([1.0, 0.0, 0.0, 0.0])
    for axis, deg in turns:
        q = qmul(quat(axis, deg), q)
    q = q / np.linalg.norm(q)
    if q[0] < 0:
        q = -q
    s = float(np.linalg.norm(q[1:]))
    if s < 1e-9:
        return None, 0.0
    angle = 2 * math.degrees(math.atan2(s, q[0]))
    return q[1:] / s, angle
```
```python test
_k, _a = compose([([1, 0, 0], 90), ([0, 0, 1], 90)])
assert math.isclose(_a, 120) and np.allclose(_k, np.ones(3) / math.sqrt(3)), "x then z, 90 degrees each: 120 degrees about the diagonal. Angles do not simply add in 3D."
_k, _a = compose([([0, 0, 1], 30), ([0, 0, 1], 45)])
assert math.isclose(_a, 75) and np.allclose(_k, [0, 0, 1]), "Two turns about the same axis do add."
_k, _a = compose([([0, 1, 0], 70), ([0, 1, 0], -70)])
assert _k is None and _a == 0.0, "A turn and its reverse cancel: return (None, 0.0)."
_k, _a = compose([([1, 0, 0], 120), ([1, 0, 0], 120)])
assert math.isclose(_a, 120) and np.allclose(_k, [-1, 0, 0]), "240 degrees about x is 120 degrees about -x: keep the angle at most 180."
_k, _a = compose([([1, 2, 3], 50), ([-2, 0, 1], 80), ([0, 1, 1], -30)])
_R = np.column_stack([rodrigues(e, [0, 1, 1], -30) for e in np.eye(3)]) @ np.column_stack([rodrigues(e, [-2, 0, 1], 80) for e in np.eye(3)]) @ np.column_stack([rodrigues(e, [1, 2, 3], 50) for e in np.eye(3)])
assert np.allclose(np.column_stack([rodrigues(e, _k, _a) for e in np.eye(3)]), _R), "Your single rotation must match the three turns applied in order."
"SUCCESS: You composed 3D rotations with quaternions and read off a single axis and angle."
```
Hint: Start from the identity quaternion (1, 0, 0, 0) and for each turn set `q = qmul(quat(axis, deg), q)`. Normalise, flip the sign if the scalar part is negative, then the angle is 2·atan2(|vector part|, scalar part) and the axis is the vector part divided by its length.
:::

## Reference: rotations in 3D

- Axis rotations Rx, Ry, Rz: orthonormal, determinant 1. Products are rotations but do not commute; the matrix nearest the vector acts first.
- Yaw, pitch, roll: R = Rz(yaw) Ry(pitch) Rx(roll). At pitch ±90° one degree of freedom is lost: gimbal lock.
- Rodrigues: v cos θ + (k × v) sin θ + k (k · v)(1 − cos θ), from splitting v along and across the axis.
- Every rotation is one turn about one axis (Euler's rotation theorem); trace = 1 + 2 cos θ.
- Quaternions: q = cos(θ/2) + sin(θ/2)(axis); rotate with q v q*; compose by multiplying; q and −q are the same rotation.

As a transfer task, use `ypr` to find a yaw, pitch and roll that give the 120° diagonal rotation, then use `axis_angle` to confirm. The next lesson uses rotations and frames to project a 3D scene onto a 2D camera image.
