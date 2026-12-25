# Coordinate frames

A warehouse robot's camera reports a box "1.5 m ahead and 0.4 m to the left". The warehouse map needs the box in floor coordinates. A drone's accelerometer measures along the drone's own body axes, which tilt as it flies, but the controller wants north, east and up. A game camera has to work out where every object sits relative to its own view. Each problem has one point and two descriptions of it, made from two different starting places and two different sets of directions.

A starting point plus a set of directions is called a **coordinate frame**. This lesson shows how to describe a frame with vectors, how to convert a point from one frame to another in both directions, why directions convert differently from positions, and how to build a frame from a single "look this way" direction with the [cross product](#/notebook-lab?lesson=math-the-cross-product). The [robot arm lesson](#/notebook-lab?lesson=math-robot-arm-kinematics) chained frames together; here you learn what a single frame is and how to go back and forth.

Prerequisites: [the dot product](#/notebook-lab?lesson=math-the-dot-product), [the cross product](#/notebook-lab?lesson=math-the-cross-product) and [matrices that move points](#/notebook-lab?lesson=math-matrices-that-move-points). Run the demos in order: the first one imports the libraries the rest use.

## 1. A frame is an origin and a set of axes

The warehouse floor has a **world frame**: origin at one corner, x along one wall, y along the other. The robot has its own frame: origin at its centre, x pointing straight ahead, y to its left. Suppose the robot stands at O = (10, 5) in world coordinates and faces 30° anticlockwise from the world x axis. Its forward axis, written in world coordinates, is u = (cos 30°, sin 30°). Its left axis is v = (−sin 30°, cos 30°), forward turned a further 90°.

Both axes have length 1 and are perpendicular to each other. A set of axes like that is called **orthonormal**: ortho for perpendicular, normal for unit length. Now the camera's report, 1.5 m ahead and 0.4 m left, means: start at O, walk 1.5 along u, then 0.4 along v. In world coordinates the box is O + 1.5 u + 0.4 v. That is the whole local-to-world rule: the local coordinates say how many steps to take along each of the frame's axes.

::: math
\[ \mathbf{X}_{\text{world}} = \mathbf{O} + x\,\mathbf{u} + y\,\mathbf{v}, \qquad \mathbf{u} = (\cos\phi, \sin\phi), \quad \mathbf{v} = (-\sin\phi, \cos\phi) \]
- $\mathbf{O}$: the frame's origin in world coordinates; $\mathbf{u}$, $\mathbf{v}$: its axes in world coordinates.
- $(x, y)$: the point's coordinates in the robot's frame; $\phi$: the robot's heading.
In code: convert the box's local coordinates to world coordinates and draw both frames with the box.
:::

Predict before running: the robot is at (10, 5) facing 30°. Is the box's world x coordinate more or less than 11.5?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

O = np.array([10.0, 5.0])
phi = math.radians(30)
u = np.array([math.cos(phi), math.sin(phi)])
v = np.array([-math.sin(phi), math.cos(phi)])
print("u =", u.round(4), " v =", v.round(4), " |u| =", np.linalg.norm(u), " u . v =", round(float(u @ v), 15))
local = np.array([1.5, 0.4])
box = O + local[0] * u + local[1] * v
print("box in world coordinates:", box.round(4))
fig, ax = plt.subplots(figsize=(5.5, 4.5))
ax.quiver([0, 0], [0, 0], [1, 0], [0, 1], angles="xy", scale_units="xy", scale=1, color="gray")
ax.quiver([O[0], O[0]], [O[1], O[1]], [u[0], v[0]], [u[1], v[1]], angles="xy", scale_units="xy", scale=1, color=["C0", "C1"])
ax.plot(*box, "s", color="C2", label="box")
ax.plot([O[0], O[0] + 1.5 * u[0], box[0]], [O[1], O[1] + 1.5 * u[1], box[1]], ":", color="C2", label="1.5 along u, then 0.4 along v")
ax.text(0.1, -0.6, "world frame"); ax.text(O[0] - 1.3, O[1] - 0.6, "robot frame")
ax.set(xlim=(-1, 13), ylim=(-1, 8), xlabel="world x (m)", ylabel="world y (m)", title="One point, described from two frames")
ax.set_aspect("equal")
ax.legend(loc="upper left")
fig.tight_layout()
plt.show()
```

```output
u = [0.866 0.5  ]  v = [-0.5    0.866]  |u| = 1.0  u . v = 0.0
box in world coordinates: [11.099   6.0964]
```

The axes check out: length 1 and a dot product of zero. The box lands at about (11.10, 6.10). Its world x is less than 11.5 because the robot faces partly in the y direction, and the 0.4 step "left" points partly backward in world x. The dotted path shows the meaning of local coordinates as directions to walk.

## 2. World to local: one dot product per axis

Now the reverse. The map says a charging dock sits at world point D = (12, 8). Where is that from the robot's point of view, ahead and to the left? Start with the offset from the robot to the dock, D − O. Its local coordinates are the amounts x and y with D − O = x u + y v.

Dot both sides with u. Because u · u = 1 and v · u = 0, everything vanishes except x: (D − O) · u = x. Dotting with v gives y the same way. So each local coordinate is the scalar projection of the offset onto that axis, exactly the shadow-length idea from the [projections lesson](#/notebook-lab?lesson=math-projections-and-closest-points). This is why frames are built from orthonormal axes. With axes that were not perpendicular or not unit length, you would have to solve a system of equations instead.

::: math
\[ x = (\mathbf{X}-\mathbf{O})\cdot\mathbf{u}, \qquad y = (\mathbf{X}-\mathbf{O})\cdot\mathbf{v} \qquad (\text{valid because } \mathbf{u}\cdot\mathbf{u} = \mathbf{v}\cdot\mathbf{v} = 1,\; \mathbf{u}\cdot\mathbf{v} = 0) \]
- Subtract the origin first: local coordinates measure from the robot, not from the world's corner.
In code: convert the dock to local coordinates, convert the answer back to world coordinates, and check the round trip.
:::

Predict before running: the dock is up and to the right of the robot on the map. Will its local y (left of the robot) be positive or negative?

```python type
D = np.array([12.0, 8.0])
offset = D - O
x_local = offset @ u
y_local = offset @ v
print(f"dock in robot frame: {x_local:.4f} m ahead, {y_local:.4f} m to the left")
back = O + x_local * u + y_local * v
print("round trip back to world:", back.round(10))
print(f"distance is frame-independent: {np.linalg.norm(offset):.6f} vs {math.hypot(x_local, y_local):.6f}")
```

```output
dock in robot frame: 3.2321 m ahead, 1.5981 m to the left
round trip back to world: [12.  8.]
distance is frame-independent: 3.605551 vs 3.605551
```

The dock is about 3.23 m ahead and 1.60 m to the left. Converting back recovers (12, 8) exactly, up to rounding. The distance from robot to dock is the same in both frames, about 3.61 m, because changing to another orthonormal frame only turns the picture; it cannot stretch it.

::: challenge World to robot coordinates [easy]
Write `to_local(X, O, heading_deg)` for a robot at world position `O` (2D) facing `heading_deg` degrees anticlockwise from the world x axis. Return the point `X`'s coordinates in the robot's frame as a NumPy array `[ahead, left]`.
```python starter
def to_local(X, O, heading_deg):
    t = math.radians(heading_deg)
    u = np.array([math.cos(t), math.sin(t)])
    v = np.array([-math.sin(t), math.cos(t)])
    X = np.asarray(X, dtype=float)
    return np.array([X @ u, X @ v])
```
```python solution
def to_local(X, O, heading_deg):
    t = math.radians(heading_deg)
    u = np.array([math.cos(t), math.sin(t)])
    v = np.array([-math.sin(t), math.cos(t)])
    offset = np.asarray(X, dtype=float) - np.asarray(O, dtype=float)
    return np.array([offset @ u, offset @ v])
```
```python test
assert np.allclose(to_local([3, 4], [0, 0], 0), [3, 4]), "A robot at the origin facing along x sees world coordinates unchanged."
assert np.allclose(to_local([0, 5], [0, 0], 90), [5, 0]), "Facing 90 degrees (along y), a point at (0, 5) is 5 ahead."
assert np.allclose(to_local([12, 5], [10, 5], 0), [2, 0]), "Subtract the robot's position first: (12, 5) is 2 ahead of a robot at (10, 5)."
assert np.allclose(to_local([12, 8], [10, 5], 30), [3.2320508, 1.5980762]), "The dock from section 2: about 3.23 ahead and 1.60 left."
assert np.allclose(to_local([9, 5], [10, 5], 180), [1, 0]), "Facing back along -x, a point at x = 9 is 1 ahead."
"SUCCESS: You converted a map position into what the robot sees, one dot product per axis."
```
Hint: The starter dots the world point itself with the axes, which measures from the world origin. Subtract `O` first, then dot the offset with `u` and with `v`.
:::

## 3. Directions convert without the origin

A point has a location; a **direction** (velocity, force, a wind vector) does not. If the robot drives at 2 m/s straight ahead, its velocity in its own frame is (2, 0). In world coordinates the velocity is 2u, about (1.73, 1.00). Where the robot stands is irrelevant: the same velocity at a different spot is the same arrow. So a direction converts with the axes only, and the origin is left out.

This difference catches people constantly. If you add the origin to a velocity, you get a nonsense velocity that depends on where the robot happens to be. One way to keep track: a point is "origin plus steps", a direction is "steps only". Subtracting two points cancels the origin and gives a direction, which is why D − O in section 2 could be converted with dot products alone.

::: math
\[ \text{point: } \mathbf{X} = \mathbf{O} + x\,\mathbf{u} + y\,\mathbf{v}, \qquad \text{direction: } \mathbf{w} = w_x\,\mathbf{u} + w_y\,\mathbf{v} \]
- A direction has no origin term. The difference of two points is a direction.
In code: convert the robot's velocity both ways, correctly and with the origin wrongly added, from two different positions.
:::

Predict before running: if the robot moves to (0, 0) with the same heading, does its world velocity change?

```python type
v_local = np.array([2.0, 0.0])
for origin in [np.array([10.0, 5.0]), np.array([0.0, 0.0])]:
    right = v_local[0] * u + v_local[1] * v
    wrong = origin + v_local[0] * u + v_local[1] * v
    print(f"robot at {origin}: velocity {right.round(4)} m/s;  with the origin wrongly added: {wrong.round(4)}")
```

```output
robot at [10.  5.]: velocity [1.7321 1.    ] m/s;  with the origin wrongly added: [11.7321  6.    ]
robot at [0. 0.]: velocity [1.7321 1.    ] m/s;  with the origin wrongly added: [1.7321 1.    ]
```

The correct world velocity, about (1.73, 1.00) m/s, is the same at both positions. The wrong version changes with position, and at (10, 5) it claims the robot is moving at over 13 m/s. When the next lessons write frames as matrices, the extra coordinate in homogeneous form is exactly what keeps points and directions apart: points get a 1, directions get a 0.

## 4. A frame as a matrix: the inverse is the transpose

Stack a frame's axes as the columns of a matrix, R = [u v] in 2D or [u v w] in 3D. Then local-to-world for a point is X = O + R x, where x is the column of local coordinates: multiplying R by x takes x copies of the first column plus y copies of the second, which is exactly x u + y v. World-to-local was "dot with each axis", which is multiplying by the matrix whose rows are the axes. That matrix is R turned on its side, the **transpose**, written Rᵀ.

Because world-to-local undoes local-to-world, Rᵀ must be the inverse of R. You can see why directly: entry (i, j) of RᵀR is axis i dotted with axis j, which is 1 when i = j and 0 otherwise. A square matrix whose columns are orthonormal is called an **orthogonal matrix**, and its inverse is free: just transpose it. That matters in practice, because inverting a general matrix is far more work and more sensitive to rounding.

::: math
\[ \mathbf{X} = \mathbf{O} + R\,\mathbf{x}, \qquad \mathbf{x} = R^{\mathsf T}(\mathbf{X} - \mathbf{O}), \qquad R^{\mathsf T}R = I \]
- $R$: the matrix whose columns are the frame's axes in world coordinates; $I$: the identity matrix.
- Rotations are orthogonal matrices with determinant +1; a determinant of −1 would mean a mirror image.
In code: build a tilted 3D drone frame, check that RᵀR is the identity, convert a measured acceleration to world coordinates and back.
:::

Predict before running: the drone is pitched nose-up by 10°. Its accelerometer reads 9.81 m/s² straight along its own "up" axis. In world coordinates, is that acceleration exactly vertical?

```python type
pitch = math.radians(10)
forward = np.array([math.cos(pitch), 0.0, math.sin(pitch)])
left = np.array([0.0, 1.0, 0.0])
up = np.cross(forward, left)
R = np.column_stack([forward, left, up])
print("R =\n", R.round(4))
print("R^T R =\n", (R.T @ R).round(12))
print("det R =", round(float(np.linalg.det(R)), 12))
a_body = np.array([0.0, 0.0, 9.81])
a_world = R @ a_body
print("acceleration in world frame:", a_world.round(4))
print("back to body frame:", (R.T @ a_world).round(10))
```

```output
R =
 [[ 0.9848  0.     -0.1736]
 [ 0.      1.      0.    ]
 [ 0.1736  0.      0.9848]]
R^T R =
 [[1. 0. 0.]
 [0. 1. 0.]
 [0. 0. 1.]]
det R = 1.0
acceleration in world frame: [-1.7035  0.      9.661 ]
back to body frame: [-0.    0.    9.81]
```

The columns are the drone's forward, left and up axes in world coordinates; up comes from forward × left, so the three are guaranteed perpendicular and right-handed. RᵀR is the identity and the determinant is 1, so R is a rotation. The reading along the body's up axis becomes about (−1.70, 0, 9.66) in the world: tilted backward, with a horizontal part. That horizontal part is how a tilted drone accelerates sideways, and it is why the controller must convert body readings to world axes before using them.

## 5. Building a frame from a direction to look along

A camera, a spotlight or a robot gripper is usually specified by where it should point, not by three axes. Give it a forward direction f and a rough idea of "up", such as the world's vertical. The cross product turns those two into a full orthonormal frame. First normalise f. Then right = f × up, normalised, is perpendicular to both. Finally true_up = right × f is perpendicular to right and forward, and already has length 1. This recipe is called a **look-at** frame.

The rough up only needs to be not parallel to f. It need not be perpendicular, because the cross products remove the part along f. But if f points straight up, f × up is the zero vector and no right axis can be found: the camera can spin about its viewing direction freely, so "which way is up on screen" has no answer. Good code detects that case instead of dividing by zero.

::: math
\[ \hat{\mathbf{f}} = \frac{\mathbf{f}}{|\mathbf{f}|}, \qquad \hat{\mathbf{r}} = \frac{\hat{\mathbf{f}}\times\mathbf{up}}{|\hat{\mathbf{f}}\times\mathbf{up}|}, \qquad \hat{\mathbf{t}} = \hat{\mathbf{r}}\times\hat{\mathbf{f}} \]
- $\hat{\mathbf{r}}$: right; $\hat{\mathbf{t}}$: true up. The order of each cross product decides which way each axis points.
- If $|\hat{\mathbf{f}}\times\mathbf{up}|$ is zero, forward is parallel to up and the frame is undefined.
In code: build a camera frame looking from (4, −3, 2) toward the origin, check it is orthonormal, and find where a point sits in the camera's view.
:::

Predict before running: the camera looks at the origin, and a point sits at (0, 0, 1), directly above the origin. In the camera's frame, will that point be up (positive true-up coordinate) or down?

```python type
eye = np.array([4.0, -3.0, 2.0])
target = np.array([0.0, 0.0, 0.0])
world_up = np.array([0.0, 0.0, 1.0])
f = (target - eye) / np.linalg.norm(target - eye)
r = np.cross(f, world_up)
r = r / np.linalg.norm(r)
t = np.cross(r, f)
print("forward", f.round(4), " right", r.round(4), " up", t.round(4))
M = np.column_stack([r, t, f])
print("orthonormal?", np.allclose(M.T @ M, np.eye(3)))
for p in [np.array([0.0, 0.0, 0.0]), np.array([0.0, 0.0, 1.0]), np.array([1.0, 1.0, 0.0])]:
    right_c, up_c, ahead_c = M.T @ (p - eye)
    print(f"world point {p}: right {right_c:+.3f}, up {up_c:+.3f}, ahead {ahead_c:+.3f}")
```

```output
forward [-0.7428  0.5571 -0.3714]  right [ 0.6  0.8 -0. ]  up [-0.2971  0.2228  0.9285]
orthonormal? True
world point [0. 0. 0.]: right +0.000, up +0.000, ahead +5.385
world point [0. 0. 1.]: right +0.000, up +0.928, ahead +5.014
world point [1. 1. 0.]: right +1.400, up -0.074, ahead +5.199
```

The three axes are orthonormal. The origin is straight ahead, 5.39 units away, with zero right and up offsets, which is correct because the camera is aimed at it. The point above the origin has a positive up coordinate, so it appears above the centre of the view. The point (1, 1, 0) comes out 1.4 units to the right and just below centre. These camera coordinates are the input to perspective projection, two lessons from now.

::: challenge Look-at frame [medium]
Write `look_at(eye, target, up=(0, 0, 1))` returning a 3×3 NumPy array whose columns are the unit right, true-up and forward axes, built as in section 5 (right = forward × up, true-up = right × forward). Raise `ValueError` if eye and target are the same point, or if the forward direction is parallel to `up` (treat a cross product of length below `1e-9` as parallel).
```python starter
def look_at(eye, target, up=(0, 0, 1)):
    f = np.asarray(target, dtype=float) - np.asarray(eye, dtype=float)
    r = np.cross(f, up)
    t = np.cross(r, f)
    return np.column_stack([r, t, f])
```
```python solution
def look_at(eye, target, up=(0, 0, 1)):
    f = np.asarray(target, dtype=float) - np.asarray(eye, dtype=float)
    fl = np.linalg.norm(f)
    if fl == 0:
        raise ValueError("eye and target coincide")
    f = f / fl
    r = np.cross(f, np.asarray(up, dtype=float))
    rl = np.linalg.norm(r)
    if rl < 1e-9:
        raise ValueError("forward is parallel to up")
    r = r / rl
    t = np.cross(r, f)
    return np.column_stack([r, t, f])
```
```python test
_M = look_at([0, -5, 0], [0, 0, 0])
assert np.allclose(_M, [[1, 0, 0], [0, 0, 1], [0, 1, 0]]), "Looking along +y with z up: right is +x, up is +z, forward is +y."
_M = look_at([4, -3, 2], [0, 0, 0])
assert np.allclose(_M.T @ _M, np.eye(3)), "The columns must be orthonormal: normalise forward and right."
assert np.allclose(_M[:, 2], -np.array([4, -3, 2]) / math.sqrt(29)), "The third column is the unit forward direction."
assert _M[2, 1] > 0, "True up should have a positive world z component when the world up is +z."
_M = look_at([0, 0, 0], [1, 0, 0], up=(0, 1, 0))
assert np.allclose(_M, [[0, 0, 1], [0, 1, 0], [1, 0, 0]]), "A different up: with y up and looking along +x, right is +z."
for _args in [([1, 2, 3], [1, 2, 3]), ([0, 0, 0], [0, 0, 5])]:
    try:
        look_at(*_args)
    except ValueError:
        pass
    else:
        assert False, "Coincident points, or looking straight along up, must raise ValueError."
"SUCCESS: You built a camera's full frame from where it is and what it looks at."
```
Hint: The starter never normalises, so the axes have the wrong lengths. Normalise forward (check its length is not zero), normalise right (check its length is not nearly zero), then true-up = right × forward already has length 1.
:::

## 6. From one frame to another through the world

The robot's camera spots a box at camera coordinates c. The camera is mounted on the robot, and both the camera's frame and the robot's frame are known in world coordinates. Where is the box in the robot's frame? Go through the world: camera to world with X = O_c + R_c c, then world to robot with x = R_rᵀ(X − O_r). Each step is one of the two rules from this lesson.

Writing it as one formula, x = R_rᵀ(O_c + R_c c − O_r), shows the general pattern: to move between any two frames, convert out of the first into a shared frame, then into the second. Robotics software keeps a tree of frames (world, robot base, arm links, camera, gripper) and finds the conversion between any two by walking the tree like this. The [robot arm lesson](#/notebook-lab?lesson=math-robot-arm-kinematics) walked one branch of such a tree.

::: math
\[ \mathbf{x}_{\text{robot}} = R_r^{\mathsf T}\big(\mathbf{O}_c + R_c\,\mathbf{c} - \mathbf{O}_r\big) \]
- $\mathbf{O}_c, R_c$: the camera's origin and axes in world coordinates; $\mathbf{O}_r, R_r$: the robot's.
- $\mathbf{c}$: the box in camera coordinates.
In code: a 2D robot with a camera mounted 0.3 m ahead of its centre, turned 20° to the left; convert a sighting to robot and world coordinates.
:::

Predict before running: the camera sees the box 2 m straight ahead of the camera. Will the box's left coordinate in the robot's frame be positive?

```python type
def frame2d(origin, heading_deg):
    t = math.radians(heading_deg)
    return np.asarray(origin, dtype=float), np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])

O_r, R_r = frame2d([10, 5], 30)
O_c = O_r + R_r @ np.array([0.3, 0.0])
R_c = R_r @ frame2d([0, 0], 20)[1]
c = np.array([2.0, 0.0])
X = O_c + R_c @ c
x_robot = R_r.T @ (X - O_r)
print("camera origin in world:", O_c.round(4))
print("box in world:", X.round(4))
print("box in robot frame:", x_robot.round(4))
```

```output
camera origin in world: [10.2598  5.15  ]
box in world: [11.5454  6.6821]
box in robot frame: [2.1794 0.684 ]
```

The camera sits 0.3 m ahead of the robot's centre and is turned 20° further left, so a box 2 m ahead of the camera lands about 2.18 m ahead of the robot and 0.68 m to its left. Notice how the camera's frame was built: its origin is a point in the robot frame converted to world, and its axes are the robot's axes turned 20°, R_r times a 20° rotation. Frames attached to frames are built by exactly the conversions you just learned.

::: challenge Camera sighting to robot coordinates [hard]
Write `sighting(c, robot_pos, robot_heading, cam_offset, cam_heading)` for a 2D robot at world position `robot_pos` facing `robot_heading` degrees. Its camera is mounted at `cam_offset` in the robot's frame, turned `cam_heading` degrees relative to the robot. The camera reports a point at camera coordinates `c`. Return a pair `(in_robot, in_world)` of NumPy arrays.
```python starter
def sighting(c, robot_pos, robot_heading, cam_offset, cam_heading):
    def rot(deg):
        t = math.radians(deg)
        return np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])
    in_robot = np.asarray(cam_offset, dtype=float) + np.asarray(c, dtype=float)
    in_world = np.asarray(robot_pos, dtype=float) + in_robot
    return in_robot, in_world
```
```python solution
def sighting(c, robot_pos, robot_heading, cam_offset, cam_heading):
    def rot(deg):
        t = math.radians(deg)
        return np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])
    in_robot = np.asarray(cam_offset, dtype=float) + rot(cam_heading) @ np.asarray(c, dtype=float)
    in_world = np.asarray(robot_pos, dtype=float) + rot(robot_heading) @ in_robot
    return in_robot, in_world
```
```python test
_r, _w = sighting([2, 0], [0, 0], 0, [0, 0], 0)
assert np.allclose(_r, [2, 0]) and np.allclose(_w, [2, 0]), "With every frame aligned at the origin, nothing changes."
_r, _w = sighting([2, 0], [0, 0], 0, [0.5, 0], 90)
assert np.allclose(_r, [0.5, 2]), "A camera turned 90 degrees: 'ahead of the camera' is 'left of the robot'. Rotate c by the camera's heading."
_r, _w = sighting([1, 0], [10, 5], 90, [0, 0], 0)
assert np.allclose(_w, [10, 6]), "A robot facing 90 degrees: 'ahead' is world +y. Rotate by the robot's heading before adding its position."
_r, _w = sighting([2, 0], [10, 5], 30, [0.3, 0], 20)
assert np.allclose(_r, [2.1793852, 0.6840403]) and np.allclose(_w, [11.5453828, 6.6820889]), "The section 6 example."
"SUCCESS: You passed a sighting from camera to robot to world, one frame at a time."
```
Hint: The starter adds coordinates without rotating them. In the robot's frame, the point is `cam_offset + rot(cam_heading) @ c`. In the world, it is `robot_pos + rot(robot_heading) @ in_robot`.
:::

## Reference: working with frames

- A frame is an origin O and orthonormal axes, all written in a shared (world) frame.
- Local to world, a point: X = O + R x, where R has the axes as columns.
- World to local, a point: x = Rᵀ(X − O), one dot product per axis.
- Directions (velocities, forces, offsets) skip the origin: w = R w_local and w_local = Rᵀ w.
- Orthogonal matrix: RᵀR = I, so the inverse is the transpose; a rotation also has determinant +1.
- Look-at frame: forward, right = forward × up, true-up = right × forward, all normalised; fails when forward is parallel to up.
- Between two frames: out of the first into the world, then into the second.

As a transfer task, change the look-at demo so the camera's eye is at (0, 0, 10) looking at the origin and predict the error before running it, then fix it by choosing a different rough up. The next lesson leaves geometry for a while and builds a new kind of number, one whose square is −1, which turns out to be the natural language for rotations and waves.
