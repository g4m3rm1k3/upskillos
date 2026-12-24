# Grapher Lab: learn the maths by building a 2D/3D graphing calculator

Status board at the bottom. Lab folder: `src/labs/grapher-lab/`, route `#/lab/grapher-lab`.

## The idea

The learner builds a working graphing calculator in JavaScript, one small piece at a time, and learns
the maths each piece needs on the way. Then they use the calculator they built to solve problems that
check whether the maths stuck.

It is not a page of explanation followed by a block of code. Every step is a loop:

1. **Why** — a concrete reason the next piece is needed ("`calculate("2+3")` gives NaN. Why?").
2. **The maths** — the idea, worked by hand on one example, with a small interactive picture
   (a place-value machine, an expression tree you collapse step by step, a zoom you drag).
3. **Predict** — a question answered on paper before the code exists.
4. **Type it** — 3 to 15 lines added to the learner's own project file, `grapher.js`. Each line has a note.
   When a step changes an existing function, the new lines are highlighted.
5. **Try it** — run tiny examples against the project (`tokenize("12+3")`) and see the result drawn:
   tokens as chips, trees as trees, numbers as numbers. A free console line takes anything else.
6. **Check** — hidden calls test the new piece. The reference answer passes them and the project
   as it was before the step fails them (checked by `curriculum.test.js`), so a check always tests
   something the step added.
7. **Quick check** — two questions on the maths, not the syntax.

The learner's project carries from step to step. Two safety nets: **Insert it for me** (marked as
assisted) and **Reset to the start of this step** (the reference project up to the previous step).

## How it runs

- **Project model** (`project.js`): each step's code is a list of operations: `append` a block, or
  `replace` a top-level function by name. Applying the operations of steps 1..n gives the reference
  project after step n. The same code drives "Insert it for me", "Reset", and the tests.
- **Sandbox** (`sandbox.js`): learner code runs in a Web Worker created inside a hidden
  `sandbox="allow-scripts"` iframe (opaque origin). The worker matters: Chrome runs a sandboxed srcdoc
  frame on the page's own thread, so an endless loop there froze the lab before the time limit could
  fire. After 3 s the frame (and its worker) is removed and a fresh one made. Before running, the lab
  compiles (without running) the project and each console line, so a typo is reported as being in
  grapher.js or in the console line. Canvas steps (Phase 3): pass an OffscreenCanvas to the worker.
- **Widgets** use the reference project itself (built by `project.js`), so the pictures are drawn by
  exactly the code the learner is writing.
- **The calculator** (Phase 4): a TI-Nspire-style page set (Calculator, Graphs, 3D Graphs, Lists &
  Table) in a sandboxed frame. It runs **the learner's own engine**; a switch runs the reference engine
  instead, and any function the learner has not built yet falls back to the reference with a badge.
  The engine plugs in through fixed names (`calculate`, `compile`, `toScreen`, `niceStep`, `plotFunction`,
  `findRoot`, `derivative`, `integrate`, `rotate`, `project`, `drawSurface`, ...).

Design follows the Linear Algebra Lab (sidebar of modules with hues, lesson header, cards, footer
navigation), coloured from the app theme (`--app-*`).

## Curriculum

Part A — the calculator's brain

- **M1 Numbers and tokens** (quick arithmetic): a first `calculate` that only reads one number; place
  value and Horner's rule (`readNumber`); decimals and why `0.1 + 0.2` is not `0.3`; tokens; spaces and
  readable errors.
- **M2 Order of operations**: expressions are trees (`num`, `bin`); evaluating a tree by recursion;
  a token reader; sums left to right (why `10 − 4 − 3 = 3`); products bind tighter; brackets; powers are
  right-associative (`2^3^2 = 512`); unary minus as multiplying by −1 (`−3^2 = −9`); `calculate` complete.
- **M3 Names and functions**: identifiers; π and e (and where e comes from); variables and scope;
  `sin`, `sqrt`, `ln`, `abs`, radians against degrees; implicit multiplication `2x`, `3(x+1)`;
  compile once, evaluate many times; definitions `f(x):=x^2+1`, `ans`; error messages.

Part B — graphing in 2D

- **M4 The plane on a screen**: pixels and y-down; the linear map from world to screen; axes; nice tick
  steps (1, 2, 5 × 10^k, logarithms); grid and labels.
- **M5 Drawing functions**: sampling one point per pixel; gaps where a function is undefined;
  asymptotes (`tan x`, `1/x`) and limits; several functions; pan (translation); zoom about the mouse
  (scaling about a point); trace.
- **M6 Roots and slopes**: tables and differences; sign changes (intermediate value theorem); bisection;
  every root on screen; secant slopes and point-slope lines; numeric derivative (central difference) and
  f′ as a function; tangent lines; Newton's method; turning points and the second derivative test;
  intersections.
- **M7 Areas under curves**: Riemann sums (left, right, midpoint) and drawing them; trapezoid and Simpson
  rules with their error orders; the area function and the fundamental theorem; area between two graphs.
- **M8 Exact derivatives**: printing a tree back to text; a symbolic derivative on the tree (constant,
  sum, product, quotient, power and chain rules); simplifying it; a derive command checked against the
  numeric derivative.
- **M7 Beyond y = f(x)**: parametric curves, polar curves, implicit curves by marching squares.

Part C — 3D

- **M8 Points in space**: 3D coordinates and the right-hand rule; orthographic projection; rotation
  matrices derived from the unit circle; composing rotations; perspective by similar triangles; drag to
  orbit.
- **M9 Surfaces**: functions of two variables on a grid; wireframe; faces and the painter's algorithm;
  colour by height; shading with normals (cross product) and light (dot product); level curves;
  partial derivatives and the gradient; parametric surfaces.
- **M10 The finished calculator**: Nspire pages, 2D/3D switch, using your own engine.

Part D — use it

Each module ends with a problem set worked **in the calculator**: order-of-operations puzzles, where
two graphs meet, the largest box from a sheet, tangent slopes, areas, saddle points. Answers are checked
numbers.

## Phases

| Phase | Scope |
|---|---|
| 1 | Lab shell, sandbox, project model, step view, console, checks, widgets; M1–M2; tests |
| 2 | M3 |
| 3 | Canvas steps; M4–M5 |
| 4 | Calculator tab (Calculator + 2D Graphs pages), problem sets for M1–M5 |
| 5 | M6, M7, M8 |
| 6 | M7 |
| 7 | M8–M9, 3D Graphs page |
| 8 | M10, problem sets, full UI review (light/dark, maximized/resized, keyboard) |

## Verification

- `npx vitest run src/labs/grapher-lab`: every step's checks pass on the reference project after the
  step and fail on the project before it; every `replace` finds its function; try-it calls run without
  throwing (unless marked).
- Browser pass on `#/lab/grapher-lab` per AGENTS.md "UI review".

## Status

| Phase | State |
|---|---|
| 1 | Done 2026-12-23, pushed in b11df554: shell, sandbox, project model, widgets (place value, tree explorer), M1 (5 steps) + M2 (9 steps). 58 curriculum tests. Browser pass: light 1600×1000 and dark 1200×800, insert → check → try-it → endless loop stopped → reset → tree collapse. Not yet done: keyboard-only pass. |
| 2 | Done 2026-12-23: M3 (10 steps: names, π and e, variables/scope, calls and domain, implicit multiplication, trig and radians with `deg`, makeFunction, `:=` variables and functions, `ans`). Widgets: e limit, substitution dots, unit circle; tree explorer reads names and calls. Browser pass light 1600×1000. |
| 3a | Done 2026-12-23: canvas runs in the worker (OffscreenCanvas at 2×, ImageBitmap back; `record()` recorder for checks; standard `view`; picture code shown in the step). M4 (8 steps: pixels, toScreenX, toScreenY, axes, niceStep, ticks, grid, labels with clamp). Widgets: two coordinate systems, x→pixel map, nice step. Workbench is a flex column (grid rows shifted when the notice appeared and hid the picture). Browser pass light and dark. |
| 3b | Done 2026-12-23: M5 (9 steps: toWorldX/Y as inverse maps, sampling and aliasing, plotFunction as a polyline, gaps (pen up on non-finite), asymptotes (pen up on jumps over a screen height), drawGraph and translations, pan/dragView, zoom about a point, trace). Widgets: samples, 1/x limits, a live graph (drag, wheel, keys, trace) drawn by the reference engine. Browser pass light. |
| 4 | Done 2026-12-23: Build / Calculator / Problems tabs. Calculator tab: 1.1 Calculator (history replayed through `run`, := and ans) and 1.2 Graphs (4 functions sharing Calculator memory, drag/zoom computed in the host with the reference maths, drawing done by the learner's drawGraph/drawTrace in the sandbox, one draw in flight). Engine switch; missing pieces fall back to the reference with the step that adds them. Problems tab: 23 problems for M1–M5, answers read as expressions, "Open in Calculator/Graphs". problems.test.js checks prefilled lines. Browser pass light. |
| 5a | Done 2026-12-23: M6 Roots and slopes (10 steps: table, signChanges, bisect, roots with the asymptote filter, slope and drawLineThrough, derivative and derivativeOf, drawTangent, newton, extrema, intersections). Widgets: differences table, bisection stepper, secant with shrinking h, Newton stepper; live graph draws tangents on hover. 10 problems for M6 (console-checked in problems.test.js). PARTS split into "The calculator's brain" and "Calculus on the screen". Browser pass light. |
| 5b | Done 2026-12-23: M7 Areas under curves (7 steps: riemann, the where parameter, drawRiemann with negative fillRect heights, trapezoid, simpson, areaFunction and the fundamental theorem, areaBetween crossing to crossing). Widgets: Riemann strips with rule and n, error table (÷2, ÷4, ÷16 per doubling), area function beside cos. 7 problems for M7. Browser pass dark. |
| 5c | Done 2026-12-23: M8 Exact derivatives (7 steps: toText, diff with constant/variable/sum rules, product and quotient rules, power rule with hasVariable and the variable-exponent rule, chain rule with a DERIVATIVES table, simplify bottom-up with constant folding, derive). Widget: derive explorer drawn with the rules as they stand after each step, checking exact against numeric slope. 6 problems for M8. Browser pass light. Note: later 3D modules are renumbered M9 (curves beyond y = f(x)), M10–M11 (3D), M12 (finished calculator). |
| 6 | Done 2026-12-23: M9 Curves beyond y = f(x) (9 steps: sampleParametric, drawPath, plotParametric, polarPoint, plotPolar, makeFunction2, crossing by linear interpolation, cellSegments (0 counts as not negative, or curves through grid corners show gaps), plotImplicit + makeEquation). Widgets: moving point on a parametric curve, polar point, sign grid, one marching-squares cell. 7 problems for M9. Browser pass dark and light. |
| 7a | Done 2026-12-23: M10 Points in space (9 steps: project (orthographic, z up, right-handed), rotate2 from the unit circle, rotateZ, rotateX, toCamera (spin then tilt; order matters), line3, drawAxes3, perspective by similar triangles (no distance = orthographic), dragCamera with clamped tilt). Widgets: 3D cube view with per-step controls (turn, tilt, order, distance, drag/keys), plane rotation. 6 problems for M10. PARTS now three. Browser pass light. |
| 7b | Done 2026-12-23: M11 Surfaces (11 steps: surfaceGrid, drawWireframe, gridFaces, faceDepth + drawSurface (painter's order, paint callback), heightColor (hsl), sub3 + cross, normalize + faceNormal, dot3 + Lambert light (heightColor gains light), drawContours via plotImplicit, gradient, drawGraph3D). Widgets: bump surface as dots/net/unsorted/sorted faces with orbit, cross product with parallelogram, gradient across contours. 6 problems for M11. Browser pass dark. |
| 7c | Done 2026-12-23: Calculator tab page 1.3 3D Graphs: z = f(x, y) box (names from the Calculator page work), Surface / Contour map, perspective switch, orbit by drag or arrow keys (camera maths in the host with the reference dragCamera, drawing by the learner's drawGraph3D / drawContours in the sandbox). Problems can open it with a surface. Browser pass light. |
| 8a | Done 2026-12-23: M12 The finished calculator (6 steps: splitArgs by bracket depth, COMMANDS + readCommand with nDeriv, run tries commands first (only numbers become ans), zeros + integral, d (symbolic), solve via zeros of (left) − (right)). Calculator page shows lists as {…}. 5 problems for M12; problems.test now checks prefilled lines through run. 100 steps, 70 problems in all. Browser pass light (steps) and dark (commands on the learner's engine). |
| 8b | Done 2026-12-23: UI review. Desktop window not maximized at 1200×800 and maximized at 1600×1000, light and dark: Build (sidebar, lesson, widget, workbench with picture), Calculator 1.1/1.2/1.3, Problems. Keyboard only: every one of 30 Tab stops inside the lab shows a focus style; step opened, reset, inserted and checked with Enter; widget buttons and 3D orbit (arrow keys) work. Fixed: Tab indents inside Monaco, which trapped keyboard users, so Escape now moves focus to Run the checks (said in the editor's label and the toolbar). The lab is complete: 12 modules, 100 steps, 70 problems. |
