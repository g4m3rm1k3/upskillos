# Camera projection and perspective

Railway tracks are parallel, yet in a photo they meet at a point on the horizon. A person twice as far away looks half as tall. A self-driving car estimates how far away the car in front is from how many pixels tall it appears. A game draws a 3D world on a flat screen sixty times a second. All of these follow from one rule about how a camera turns 3D points into 2D image positions: divide by the distance.

This lesson derives that rule from similar triangles, then builds the full pipeline that graphics engines and computer-vision libraries use: move the world into the camera's frame, divide by depth, and convert to pixels. Along the way you will see why parallel lines converge, how the field of view sets the focal length, and how to run the rule backwards to measure distance.

Prerequisites: [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames), [triangles and similarity](#/notebook-lab?lesson=math-triangles-and-similarity) and [affine transformations](#/notebook-lab?lesson=math-affine-transformations). Run the demos in order: the first one imports the libraries the rest use.

## 1. The pinhole camera: divide by depth

The simplest camera is a dark box with a pinhole in one side. Light from a point in the scene travels in a straight line through the hole and lands on the back wall, the image plane, at distance f behind the hole. Put the pinhole at the origin, looking along +Z (the camera's forward axis), with X to the right and Y up. A point at (X, Y, Z) sends its ray through the origin, so its image lies on the same line.

Two right triangles share the angle at the pinhole: one with sides Z and X out in the scene, one with sides f and x on the image plane. They are similar, as in [triangles and similarity](#/notebook-lab?lesson=math-triangles-and-similarity), so x/f = X/Z, giving x = f X/Z, and likewise y = f Y/Z. (A real pinhole image is upside down; cameras and software flip it, so we put the image plane in front of the hole and skip the flip.) The division by Z is the whole of perspective. Double the distance and the image halves. This map is not affine: it does not keep parallel lines parallel, as you will see.

::: math
\[ x = f\,\frac{X}{Z}, \qquad y = f\,\frac{Y}{Z} \]
- $(X, Y, Z)$: the point in the camera's frame, Z > 0 in front of the camera; $f$: focal length; $(x, y)$: the position on the image plane, same units as f.
- Points with Z ≤ 0 are at or behind the camera and have no image.
In code: project two identical posts, one 5 m away and one 10 m away, and the corners of a cube, and draw the image.
:::

Predict before running: a 2 m post at 5 m and the same post at 10 m, focal length 0.05 m. How tall is each image?

```python type
import math
import numpy as np
import matplotlib.pyplot as plt

f = 0.05
for Z in [5.0, 10.0]:
    top, bottom = np.array([1.0, 1.0, Z]), np.array([1.0, -1.0, Z])
    y_top, y_bottom = f * top[1] / top[2], f * bottom[1] / bottom[2]
    print(f"post at Z = {Z:4.1f} m: image height {(y_top - y_bottom) * 1000:.1f} mm")
cube = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (4, 6)], dtype=float)
edges = [(i, j) for i in range(8) for j in range(i + 1, 8) if np.sum(cube[i] != cube[j]) == 1]
img = f * cube[:, :2] / cube[:, 2:3]
fig, ax = plt.subplots(figsize=(4.5, 4.5))
for i, j in edges:
    ax.plot(img[[i, j], 0] * 1000, img[[i, j], 1] * 1000, color="C0")
ax.set(xlabel="image x (mm)", ylabel="image y (mm)", title="A cube 4 to 6 m away, through a pinhole")
ax.set_aspect("equal")
fig.tight_layout()
plt.show()
```

```output
post at Z =  5.0 m: image height 20.0 mm
post at Z = 10.0 m: image height 10.0 mm
```

The post at 5 m images 20 mm tall and the post at 10 m images 10 mm tall: twice the distance, half the size. In the drawing, the cube's near face (Z = 4) is a larger square than its far face (Z = 6), and the edges joining them slant inward toward the centre. Those four edges are parallel in 3D but not in the image. The edge list picks every pair of corners that differ in exactly one coordinate.

## 2. From the image plane to pixels

A digital camera measures position in pixels, counted from the top-left corner of the sensor, not in millimetres from the centre. Two adjustments turn image-plane coordinates into pixels. Scale by the number of pixels per millimetre, and shift so the centre of the image, the **principal point** (c_x, c_y), sits where the optical axis meets the sensor. Folding the scale into the focal length gives f_x and f_y, focal lengths measured in pixels.

Those four numbers form the **intrinsic matrix** K. With homogeneous coordinates the whole projection becomes a matrix multiplication followed by one division. Multiply K by (X, Y, Z) to get (u′, v′, w′), then divide the first two by the third: u = u′/w′, v = v′/w′. That final division, the **perspective divide**, is the one step that is not linear, and it is why the bottom row of a projection matrix is not (0, 0, 1) as it was for affine maps.

::: math
\[ \begin{pmatrix} u' \\ v' \\ w' \end{pmatrix} = \underbrace{\begin{pmatrix} f_x & 0 & c_x \\ 0 & f_y & c_y \\ 0 & 0 & 1 \end{pmatrix}}_{K} \begin{pmatrix} X \\ Y \\ Z \end{pmatrix}, \qquad u = \frac{u'}{w'} = f_x\frac{X}{Z} + c_x, \quad v = \frac{v'}{w'} = f_y\frac{Y}{Z} + c_y \]
- $f_x, f_y$: focal lengths in pixels; $(c_x, c_y)$: the principal point in pixels. $w' = Z$, the depth.
- Many libraries also flip y so that v grows downward; here v grows with Y to keep the algebra plain.
In code: a 1920 × 1080 camera with f_x = f_y = 1400 pixels; project three points and confirm the matrix route matches the formulas.
:::

Predict before running: a point straight ahead on the optical axis, at (0, 0, 7). Which pixel does it land on?

```python type
K = np.array([[1400.0, 0.0, 960.0], [0.0, 1400.0, 540.0], [0.0, 0.0, 1.0]])
for P in [np.array([0.0, 0.0, 7.0]), np.array([1.0, 0.5, 5.0]), np.array([1.0, 0.5, 10.0])]:
    h = K @ P
    u, v = h[0] / h[2], h[1] / h[2]
    print(f"point {P}: K P = ({h[0]:.0f}, {h[1]:.0f}, {h[2]:.0f}), pixel ({u:.1f}, {v:.1f}); formula ({1400 * P[0] / P[2] + 960:.1f}, {1400 * P[1] / P[2] + 540:.1f})")
```

```output
point [0. 0. 7.]: K P = (6720, 3780, 7), pixel (960.0, 540.0); formula (960.0, 540.0)
point [1.  0.5 5. ]: K P = (6200, 3400, 5), pixel (1240.0, 680.0); formula (1240.0, 680.0)
point [ 1.   0.5 10. ]: K P = (11000, 6100, 10), pixel (1100.0, 610.0); formula (1100.0, 610.0)
```

The point on the axis lands on the principal point, (960, 540), the centre of the image, whatever its depth. The point (1, 0.5, 5) lands 280 pixels right of centre and 140 above; moving it to depth 10 halves those offsets, to 140 and 70. The matrix route and the formula agree because K P's third entry is just Z, so dividing by it is the divide-by-depth from section 1.

## 3. The full pipeline: world, camera, pixels

Points in a scene are usually given in world coordinates, not the camera's. So first convert each point into the camera's frame, using the camera's pose: X_cam = Rᵀ(X_world − C), where C is the camera's position and R has the camera's right, up and forward axes as columns, exactly the world-to-local rule from [coordinate frames](#/notebook-lab?lesson=math-coordinate-frames). Then project with K and divide.

Computer-vision libraries write the world-to-camera step as X_cam = R_cw X_world + t with R_cw = Rᵀ and t = −RᵀC, and bundle everything into one 3 × 4 **camera matrix** P = K [R_cw | t]. The rotation and position are the camera's **extrinsics**, K its **intrinsics**. Before dividing, check that the depth is positive: a point behind the camera still gives numbers, but they are meaningless, and drawing them produces wild lines across the screen.

::: math
\[ \mathbf{X}_{\text{cam}} = R_{cw}\,\mathbf{X}_{\text{world}} + \mathbf{t}, \qquad P = K\,[\,R_{cw} \mid \mathbf{t}\,], \qquad \begin{pmatrix} u' \\ v' \\ w' \end{pmatrix} = P \begin{pmatrix} \mathbf{X}_{\text{world}} \\ 1 \end{pmatrix} \]
- $R_{cw} = R^{\mathsf T}$, $\mathbf{t} = -R^{\mathsf T}\mathbf{C}$; the rows of $R_{cw}$ are the camera's right, up and forward axes.
- Only points with $w' > 0$ are in front of the camera.
In code: a camera at (6, −8, 3) looking at the origin, built with the look-at recipe; project a few world points, including one behind the camera.
:::

Predict before running: the world origin is where the camera is aimed. Where in the image should it land?

```python type
def look_at(eye, target, up=(0, 0, 1)):
    fwd = np.asarray(target, float) - np.asarray(eye, float)
    fwd /= np.linalg.norm(fwd)
    right = np.cross(fwd, up); right /= np.linalg.norm(right)
    true_up = np.cross(right, fwd)
    return np.column_stack([right, true_up, fwd])

C = np.array([6.0, -8.0, 3.0])
R = look_at(C, [0, 0, 0])
R_cw, t = R.T, -R.T @ C
P = K @ np.column_stack([R_cw, t])
np.set_printoptions(suppress=True)
print("camera matrix P =\n", P.round(2))
for X in [np.array([0.0, 0.0, 0.0]), np.array([0.0, 0.0, 2.0]), np.array([2.0, 0.0, 0.0]), np.array([12.0, -16.0, 6.0])]:
    u_, v_, w_ = P @ np.append(X, 1.0)
    if w_ <= 0:
        print(f"world {X}: depth {w_:.2f}, behind the camera, not drawn")
    else:
        print(f"world {X}: depth {w_:.3f}, pixel ({u_ / w_:.1f}, {v_ / w_:.1f})")
```

```output
camera matrix P =
 [[  568.29  1575.61  -275.85 10022.69]
 [ -551.71   735.61  1185.79  5637.77]
 [   -0.57     0.77    -0.29    10.44]]
world [0. 0. 0.]: depth 10.440, pixel (960.0, 540.0)
world [0. 0. 2.]: depth 9.866, pixel (960.0, 811.8)
world [2. 0. 0.]: depth 9.291, pixel (1201.1, 488.0)
world [ 12. -16.   6.]: depth -10.44, behind the camera, not drawn
```

`np.set_printoptions(suppress=True)` makes NumPy print plain decimals instead of powers of ten. The origin lands at (960, 540), the image centre, because the camera aims at it. The point 2 m above the origin appears above the centre; (2, 0, 0) appears to the right. The point (12, −16, 6) is twice as far from the origin as the camera, on the same line but on the far side, so it is behind the camera: its depth is negative and it is not drawn. One 3 × 4 matrix and one division took each world point to a pixel.

::: challenge Project a world point [medium]
Write `project(K, R_cw, t, X)` that projects the 3D world point `X` to a pixel using the camera matrix K [R_cw | t]. Return a tuple `(u, v)` of floats rounded to 3 decimal places, or `None` if the point's depth (w′) is not positive.
```python starter
def project(K, R_cw, t, X):
    X = np.asarray(X, dtype=float)
    h = K @ (R_cw @ X)
    return (round(float(h[0]), 3), round(float(h[1]), 3))
```
```python solution
def project(K, R_cw, t, X):
    X = np.asarray(X, dtype=float)
    h = np.asarray(K, float) @ (np.asarray(R_cw, float) @ X + np.asarray(t, float))
    if h[2] <= 0:
        return None
    return (round(float(h[0] / h[2]), 3), round(float(h[1] / h[2]), 3))
```
```python test
_K = np.array([[1000.0, 0, 640], [0, 1000.0, 360], [0, 0, 1]])
_I, _z = np.eye(3), np.zeros(3)
assert project(_K, _I, _z, [0, 0, 5]) == (640.0, 360.0), "A point on the optical axis lands on the principal point."
assert project(_K, _I, _z, [1, 0.5, 5]) == (840.0, 460.0), "Divide by the depth: u = 1000 * 1/5 + 640."
assert project(_K, _I, np.array([0, 0, 5.0]), [1, 0.5, 0]) == (840.0, 460.0), "Add t before projecting: it moves the world into the camera frame."
assert project(_K, _I, _z, [1, 1, -3]) is None, "Negative depth means behind the camera: return None."
assert project(_K, _I, _z, [1, 1, 0]) is None, "Zero depth has no image: return None."
assert project(K, R_cw, t, [0, 0, 0]) == (960.0, 540.0), "The look-at camera from section 3 sees the origin at the image centre."
"SUCCESS: You took a world point through the camera's pose, intrinsics and perspective divide."
```
Hint: The starter forgets `t` and never divides. Compute `h = K @ (R_cw @ X + t)`, return `None` if `h[2] <= 0`, otherwise return `h[0]/h[2]` and `h[1]/h[2]`.
:::

## 4. Field of view and zoom

The **field of view** is the angle the image spans. Half the image width, W/2 pixels, sits at the edge, and the ray to the edge makes angle fov/2 with the optical axis. In the right triangle formed by the focal length and the half-width, tan(fov/2) = (W/2)/f_x, so f_x = (W/2)/tan(fov/2). A narrow field of view means a long focal length: that is what zooming in does. A wide-angle lens has a short focal length and a large field of view.

Game engines usually let you set the field of view and compute the focal length from it; vision libraries usually do the reverse. Either way, the relation also says how much detail you get: at distance Z, one pixel covers Z/f_x metres of the scene. Doubling the focal length halves that, so a telephoto lens resolves finer detail at the same distance.

::: math
\[ f_x = \frac{W/2}{\tan(\mathrm{fov}/2)}, \qquad \mathrm{fov} = 2\arctan\!\Big(\frac{W}{2f_x}\Big), \qquad \text{metres per pixel at depth } Z = \frac{Z}{f_x} \]
- $W$: image width in pixels; fov: horizontal field of view.
In code: compute the focal length for several fields of view on a 1920-pixel-wide image, and the size one pixel covers at 50 m.
:::

Predict before running: going from a 90° field of view to a 45° one, does the focal length double, more than double, or less?

```python type
W = 1920
for fov in [120, 90, 60, 45, 20]:
    fx = (W / 2) / math.tan(math.radians(fov) / 2)
    print(f"fov {fov:3d} deg: fx = {fx:7.1f} px, one pixel at 50 m covers {50 / fx * 100:5.2f} cm")
print(f"check: fov from fx = 1400 is {math.degrees(2 * math.atan(W / (2 * 1400))):.2f} deg")
```

```output
fov 120 deg: fx =   554.3 px, one pixel at 50 m covers  9.02 cm
fov  90 deg: fx =   960.0 px, one pixel at 50 m covers  5.21 cm
fov  60 deg: fx =  1662.8 px, one pixel at 50 m covers  3.01 cm
fov  45 deg: fx =  2317.6 px, one pixel at 50 m covers  2.16 cm
fov  20 deg: fx =  5444.4 px, one pixel at 50 m covers  0.92 cm
check: fov from fx = 1400 is 68.88 deg
```

A 90° view needs f_x = 960 pixels, and a 45° view needs about 2318: more than double, because the tangent is not proportional to the angle. At 50 m, one pixel of the 20° view covers under a centimetre, while the 120° view's pixel covers almost 9 cm. The camera from section 2, with f_x = 1400, has a horizontal field of view of about 68.9°.

::: challenge Focal length and distance [easy]
Write `focal_px(width_px, fov_deg)` returning the focal length in pixels for an image of the given width and horizontal field of view. Then write `distance_from_size(real_size, pixel_size, f_px)` returning how far away an object of known real size is (in the same units as `real_size`), given its size in the image in pixels, from the pinhole rule. Raise `ValueError` if the field of view is not strictly between 0 and 180 degrees, or if `pixel_size` is not positive.
```python starter
def focal_px(width_px, fov_deg):
    return width_px / math.tan(math.radians(fov_deg))

def distance_from_size(real_size, pixel_size, f_px):
    return real_size * pixel_size / f_px
```
```python solution
def focal_px(width_px, fov_deg):
    if not 0 < fov_deg < 180:
        raise ValueError("field of view must be between 0 and 180 degrees")
    return (width_px / 2) / math.tan(math.radians(fov_deg) / 2)

def distance_from_size(real_size, pixel_size, f_px):
    if pixel_size <= 0:
        raise ValueError("pixel size must be positive")
    return real_size * f_px / pixel_size
```
```python test
assert math.isclose(focal_px(1920, 90), 960), "A 90-degree view: half the width over tan(45 degrees) = 960. Use half the width and half the angle."
assert math.isclose(focal_px(1000, 60), 500 / math.tan(math.radians(30))), "Half the width over tan of half the field of view."
assert math.isclose(distance_from_size(1.5, 100, 1000), 15), "A 1.5 m tall car that appears 100 px tall with f = 1000 px is 15 m away: Z = f H / h."
assert math.isclose(distance_from_size(1.5, 50, 1000), 30), "Half the image size means twice the distance."
for _bad in [lambda: focal_px(1920, 0), lambda: focal_px(1920, 180), lambda: distance_from_size(1.5, 0, 1000)]:
    try:
        _bad()
    except ValueError:
        pass
    else:
        assert False, "Reject a field of view outside (0, 180) and a non-positive pixel size."
"SUCCESS: You related field of view to focal length and measured distance from apparent size."
```
Hint: In the triangle, the opposite side is half the width and the angle is half the field of view. For distance, rearrange h = f H / Z to Z = f H / h.
:::

## 5. Why parallel lines meet: vanishing points

Take a line in the camera's frame, P + s d, with direction d pointing away from the camera (d_Z > 0). Its image is f(P_X + s d_X)/(P_Z + s d_Z). As s grows, the P terms become negligible and the image approaches f d_X/d_Z, and likewise in y. That limit depends only on the direction d, not on the starting point P. So every line with direction d, wherever it is, heads toward the same image point. That point is the **vanishing point** of the direction d.

Railway tracks are two parallel lines, so they share a direction and meet at its vanishing point. Every horizontal direction has its vanishing point on one image line, the **horizon**. Painters used this from the Renaissance onward to draw convincing perspective, and vision systems run it backwards: find where lines in an image converge, and you learn the camera's orientation relative to the ground.

::: math
\[ \lim_{s\to\infty} \Big(f\frac{P_X + s\,d_X}{P_Z + s\,d_Z},\; f\frac{P_Y + s\,d_Y}{P_Z + s\,d_Z}\Big) = \Big(f\frac{d_X}{d_Z},\; f\frac{d_Y}{d_Z}\Big) \]
- The vanishing point depends only on the direction d. In pixels it is the projection of d treated as a point: $K\mathbf{d}$, then divide.
- Directions with $d_Z = 0$ (parallel to the image plane) have no finite vanishing point: such lines stay parallel in the image.
In code: two rails 1.5 m apart on the ground, 1.6 m below a camera looking slightly down; project points along both and mark their shared vanishing point.
:::

Predict before running: the camera looks a little downward along the track. Will the vanishing point be above or below the image centre?

```python type
tilt = math.radians(-8)
R_view = np.array([[1, 0, 0], [0, math.cos(tilt), -math.sin(tilt)], [0, math.sin(tilt), math.cos(tilt)]])
def to_pixel(Pc):
    h = K @ Pc
    return h[:2] / h[2]
d_world = np.array([0.0, 0.0, 1.0])
fig, ax = plt.subplots(figsize=(7, 4))
for x_rail in (-0.75, 0.75):
    pts = np.array([to_pixel(R_view @ np.array([x_rail, -1.6, s])) for s in np.linspace(2, 400, 200)])
    ax.plot(pts[:, 0], pts[:, 1], label=f"rail at x = {x_rail}")
vp = to_pixel(R_view @ d_world)
print(f"vanishing point of the track direction: ({vp[0]:.1f}, {vp[1]:.1f}); image centre (960, 540)")
for s in [10, 100, 1000, 10000]:
    print(f"   rail point at s = {s:5d}: pixel {to_pixel(R_view @ np.array([0.75, -1.6, s])).round(1)}")
ax.plot(*vp, "k*", markersize=12, label="vanishing point")
ax.set(xlim=(0, 1920), ylim=(0, 1080), xlabel="u (px)", ylabel="v (px)", title="Parallel rails meet at the vanishing point of their direction")
ax.legend(loc="lower right")
fig.tight_layout()
plt.show()
```

```output
vanishing point of the track direction: (960.0, 736.8); image centre (960, 540)
   rail point at s =    10: pixel [1063.7  513.4]
   rail point at s =   100: pixel [970.6 714. ]
   rail point at s =  1000: pixel [961.1 734.5]
   rail point at s = 10000: pixel [960.1 736.5]
```

The camera tilted 8° downward puts the vanishing point about 197 pixels above the image centre, at (960, 737), because the track's direction is above the direction the camera faces. Points along the rail approach it as s grows, and at 10 km the rail is within a pixel of it. Both rails head to the same point, though they never meet in 3D. The vanishing point was computed by projecting the direction (0, 0, 1) as if it were a point.

::: challenge Vanishing point [hard]
Write `vanishing_point(K, R_cw, d)` returning the pixel `(u, v)`, rounded to 3 decimal places, where lines with world direction `d` converge in the image of a camera with intrinsics `K` and world-to-camera rotation `R_cw`. Return `None` if the direction is parallel to the image plane (its camera-frame depth component is within 1e-12 of zero), and also `None` if it points away from the camera's view (negative depth component), since then the lines vanish behind the camera.
```python starter
def vanishing_point(K, R_cw, d):
    h = np.asarray(K, float) @ np.asarray(d, float)
    return (round(float(h[0] / h[2]), 3), round(float(h[1] / h[2]), 3))
```
```python solution
def vanishing_point(K, R_cw, d):
    dc = np.asarray(R_cw, float) @ np.asarray(d, float)
    if abs(dc[2]) < 1e-12 or dc[2] < 0:
        return None
    h = np.asarray(K, float) @ dc
    return (round(float(h[0] / h[2]), 3), round(float(h[1] / h[2]), 3))
```
```python test
_K = np.array([[1000.0, 0, 640], [0, 1000.0, 360], [0, 0, 1]])
assert vanishing_point(_K, np.eye(3), [0, 0, 1]) == (640.0, 360.0), "Lines straight ahead vanish at the principal point."
assert vanishing_point(_K, np.eye(3), [1, 0, 1]) == (1640.0, 360.0), "A direction 45 degrees to the right vanishes f pixels right of centre."
assert vanishing_point(_K, np.eye(3), [0, 0, 5]) == (640.0, 360.0), "Only the direction matters, not its length."
assert vanishing_point(_K, np.eye(3), [1, 0, 0]) is None, "A direction parallel to the image plane has no vanishing point."
assert vanishing_point(_K, np.eye(3), [0, 0, -1]) is None, "Lines heading behind the camera vanish behind it: return None."
assert vanishing_point(K, R_view, [0, 0, 1]) == (960.0, 736.757), "Rotate the direction into the camera frame first: the tilted camera from section 5."
"SUCCESS: You found where parallel lines meet in an image, from their direction alone."
```
Hint: The starter projects the world direction without rotating it into the camera frame. Compute `dc = R_cw @ d`, return `None` if `dc[2]` is (nearly) zero or negative, then project `dc` with K and divide.
:::

## Reference: camera projection

- Pinhole: x = f X/Z, y = f Y/Z. Divide by depth; points with Z ≤ 0 have no image.
- Pixels: u = f_x X/Z + c_x, v = f_y Y/Z + c_y, or K (X, Y, Z) followed by the perspective divide.
- World to camera: X_cam = R_cw X_world + t with R_cw = Rᵀ and t = −RᵀC; camera matrix P = K [R_cw | t].
- Field of view: f_x = (W/2)/tan(fov/2); one pixel covers Z/f_x at depth Z.
- Distance from known size: Z = f H / h.
- Vanishing point of direction d: project R_cw d as if it were a point; parallel lines share it.

As a transfer task, change the rail demo's tilt to +8° (looking up) and predict where the vanishing point moves before running it. The next lesson leaves geometry and asks a linear-algebra question: which vectors can you reach by adding multiples of a few given ones?
