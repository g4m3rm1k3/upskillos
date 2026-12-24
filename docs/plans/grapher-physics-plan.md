# Grapher Lab, Phase P: physics woven in, and one calculator for everything

Status: **plan, not started** (2026-12-24). Builds on [grapher-masterclass-plan.md](grapher-masterclass-plan.md) (35 modules, 260 steps, Phase I complete).

## What the owner asked for

1. **Physics woven into the calculus, not added after it.** The owner learned physics by deriving formulas algebraically and met calculus later, wishing the two had come together. Each calculus idea should arrive with the physics that needs it: velocity is a slope, displacement is an area, $s = ut + \tfrac12at^2$ is derived by integrating, not handed over.
2. **Simulations the learner builds**: 2D first, then 3D. The simulation is the lab's new instrument, the way the graph is now.
3. **Everything in one lab.** The other maths tools in the app become features of this calculator.
4. **Minimal libraries doing the maths.** Every number, root, derivative, matrix and trajectory comes from code the learner wrote.

## The rule on libraries

Inside Grapher Lab, the learner's engine does all of the mathematics and the physics. The lab itself uses React for its pages, KaTeX only to typeset formulas, and canvas 2D for every picture. 3D drawing already uses the learner's own camera and projection (Modules 24–25), with no three.js. No mathjs, function-plot, JSXGraph, matter-js, three.js or d3 in the lab. This is already true today; this phase keeps it true for everything new.

## What "everything I have" means: the tools to absorb

| Tool or lab (today) | What it does | Library doing the maths now | In Grapher Lab |
|---|---|---|---|
| Calculator (`src/tools/calculator`) | Scientific calculator, number bases, fractions | mathjs | Calculator page, built. **New:** exact fractions, base conversion, complex numbers on the entry line |
| 2D Grapher (`src/tools/grapher-2d`) | y = f(x) plots | function-plot | Graphs page: functions, equations, inequalities, polar, parametric, slope fields, sliders, table. Built |
| JSXGraph Pro (`src/tools/grapher-jsx`) | Geometry constructions with sliders, tangents | JSXGraph | **New:** a Geometry page (points, lines, circles, intersections, draggable gliders), built on the plane and vector code |
| 3D Plotter (`src/tools/grapher-3d`) | Surfaces | three.js | 3D Graphs page, built (own camera). **New:** 3D curves and vector fields, 3D simulations |
| Matrix Reducer, Linear Algebra Calculator | RREF with steps, det, inverse, eigen | none (own code) | Built as Modules 19–23. **New:** a Matrix page with step-by-step row reduction shown on the page |
| Polynomial Solver | Roots of polynomials | mathjs | zeros command (real roots). **New:** complex roots via the Capstone's complex numbers |
| Sigma Σ | Sums and series | none | Module 16. **New:** `sum(expr, k, a, b)` command |
| MathOS (`src/tools/math-os`) | Algebra, geometry and linear-algebra engines in a linked document | mathjs | Algebra: the symbolic modules. Linked documents: not absorbed (see open questions) |
| Physics Engine lab (`src/labs/physics`) | Virtual experiments: measure g, Hooke's law, Ohm's law, Snell's law, cooling; record data, linearize, fit | none | **New:** experiments run in the learner's own simulation, then fitted with their least squares (Module 22) |
| Physics course (`src/courses/physics`, 9 chapters) | Foundations, vectors, kinematics, 2D motion, Newton's laws, work and energy, momentum, rotation, oscillations and waves | n/a | The physics thread follows these chapters' order, so the course and the lab agree |

The separate tools keep working while this is built. Whether to retire each one once the lab covers it is the owner's decision (open questions).

## The simulation engine the learner builds

Small pieces, like the rest of the lab (3–15 lines a step, predict before typing, checks that pass on the reference and fail before the step):

- **State and a clock**: a body is `{ pos, vel, mass }`; `step(state, dt)` moves time forward. First with constant velocity, so position-time is a straight line the learner already knows how to graph.
- **Forces → acceleration → velocity → position**: `F = m a`, then the update rule, which is Euler's method (Module 30 later names and improves it).
- **Drawing and playback**: the simulation draws on the same canvas and view as the Graphs page; a play/pause/scrub control; a trace of the path; live graphs of x(t), v(t), energy(t) beside it.
- **Recording**: every run records data, so the calculus tools (slope, area, fit) can be pointed at it.
- **2D first** (Parts 2–4), **3D later** (Part 5 onward) using the existing camera.
- **Integrators**: Euler, then Heun and RK4 (already built in Module 30) plugged into the simulation, with energy drift as the visible reason to want better ones.

## Woven in: the physics thread, module by module

Each row is a few new steps inside an existing module (typically 2–5), not a new module. The physics needs the calculus idea at that moment, so the reason for each idea is something the learner can see moving.

| Module (today) | Physics woven in | What it derives or shows |
|---|---|---|
| 4 The plane on a screen | A dot moving at constant velocity: state, clock, step | Position is a function of time; drawing it is graphing it |
| 5 Drawing functions | x(t) and v(t) graphs beside the running simulation | Reading motion from graphs |
| 6 Roots and slopes | Velocity as the slope of recorded position; when does it land (a root) | Average vs instantaneous velocity |
| 7 Limits and continuity | Shrinking the time step: the average velocity tends to one number | Instantaneous velocity is a limit |
| 8 The shape of a graph | Highest point of a throw (v = 0), best launch angle | Optimization: 45° maximum range, derived |
| 9 Areas under curves | Displacement as area under v(t); distance vs displacement | Riemann sums are what the simulation adds up each step |
| 10 Exact derivatives | Differentiate x(t) = ut + ½at² to get v and a | Kinematics both ways |
| 11 Curves beyond y = f(x) | Projectile path as a parametric curve; circular motion | Eliminating t gives the parabola |
| 12 Implicit differentiation and related rates | Sliding ladder, filling tank, shadow length, run as simulations | Related rates checked against the simulation |
| 13 Antiderivatives | Integrate a = constant twice | **Derive** v = u + at, s = ut + ½at², v² = u² + 2as |
| 14 Improper integrals and applications | Work as ∫F dx; spring and gravity work; escape velocity (improper integral) | Work–energy theorem, ½mv², ½kx², escape speed |
| 15 Calculus on parametric and polar curves | Speed along a path; arc length = distance travelled; circular motion in polar form | Centripetal acceleration v²/r, derived |
| 16–17 Series and Taylor | Small-angle pendulum: sin θ ≈ θ from Taylor; when it fails | Why the period formula is an approximation |
| 18 Vectors | Forces as vectors: components, resultant, inclined plane, tension | Newton's laws in components |
| 19 Matrices as transformations | Rotating frames; rotating a rigid body | Rotation matrices drive the simulation's drawing |
| 20 Solving systems | Equilibrium of forces (statics): solve for tensions | Free-body diagrams become linear systems |
| 21 Determinants and inverses | Collisions: two equations (momentum, energy) in two unknowns | Elastic collision results, derived |
| 22 Orthogonality and least squares | **The Physics Engine experiments**: measure g, Hooke's k, Ohm's R, cooling constant from simulated noisy data; linearize and fit | Experimental method, done with the learner's own fitter |
| 23 Eigenvalues | Two masses on springs: normal modes | Modes are eigenvectors, frequencies from eigenvalues |
| 24–25 Points in space, Surfaces | **3D simulations begin**: 3D projectile, the camera follows | Potential energy surfaces; balls rolling on z = f(x, y) |
| 26 Partial derivatives | Force as minus the gradient of potential energy | F = −∇U, seen as balls rolling downhill |
| 27 Optimization in several variables | Equilibria as critical points of U; stable vs unstable via the Hessian | Stability, derived |
| 28 Multiple integrals | Centre of mass and moment of inertia of shapes | I = ∫ r² dm for rod, disc, sphere; rolling races |
| 29 Vector fields and the big theorems | Gravity and electric fields; work along paths; conservative forces have zero curl; flux and Gauss's law | Why some forces have a potential |
| 30 Slope fields and numerical solutions | The simulation's integrator, named: Euler vs Heun vs RK4, energy drift | Why games use better integrators |
| 31 Exact solutions and models | Drag: terminal velocity; cooling; charging a capacitor | Exponential approach, derived and simulated |
| 32 Second-order equations and systems | Spring, pendulum, damping, resonance; orbits as a 2D system | Kepler's laws seen in the simulation; energy and angular momentum conserved |
| 33 Capstone: complex numbers and Fourier | Waves on a string; superposition; standing waves; sound as Fourier series | Wave equation solutions built from modes |

## New pages, built from the same engine

- **Simulation page (1.4)**: the learner's simulations, with play/pause/scrub, a trace, live graphs, and a recorder whose data can be sent to the Calculator and Graphs pages.
- **Geometry page (1.5)**: points, lines, circles, intersections, gliders and sliders (what JSXGraph Pro does), from the plane and vector code.
- **Matrix page (1.6)**: enter a matrix; reduce it row by row with each operation shown; det, inverse, eigen.
- Calculator additions: exact fractions, number bases, complex numbers, `sum(...)`, `units` only if the owner wants them.

## Phases

Each phase is one module's thread or one page, in this order, pushed only as the owner says:

| Phase | Work |
|---|---|
| P0 | Design the simulation engine's files and API; the Simulation page shell; how a step's picture can be an animation (today pictures are still images) |
| P1 | Modules 4–7: state, clock, step, motion graphs, velocity as slope and as a limit |
| P2 | Modules 8–12: optimization of a throw, displacement as area, kinematics by derivatives, projectile as a parametric curve, related rates as simulations |
| P3 | Modules 13–17: derive the kinematics equations, work and energy, escape speed, circular motion, the pendulum's small-angle approximation |
| P4 | Modules 18–23: forces as vectors, statics, collisions, the Physics Engine experiments with least squares, normal modes |
| P5 | Modules 24–29: 3D simulations, potentials and gradients, centre of mass and moment of inertia, fields and Gauss's law |
| P6 | Modules 30–33: integrators, drag and cooling, oscillators and orbits, waves |
| P7 | Geometry page and Matrix page; calculator additions |
| P8 | Problems, hints, worked solutions and review generators for every new physics step (same standard as Phase I: every answer checked by the reference engine) |
| P9 | Whole-lab review in both themes and two window sizes; then the owner decides which separate tools to retire |

Size: about 2–5 new steps per module across 30 modules, roughly 90–120 steps, plus the three pages. Same session habit as the masterclass: one phase per session.

## Open questions for the owner

1. When the lab covers a separate tool (Calculator, 2D Grapher, JSXGraph Pro, 3D Plotter, Matrix Reducer, Linear Algebra Calculator, Polynomial Solver, Sigma, the Physics Engine lab), should that tool be retired from the app, kept as is, or kept as a shortcut that opens the matching Grapher Lab page?
2. MathOS's linked documents (cells that update when another changes): absorb as a Notes page in the lab, or leave MathOS separate?
3. Units (m, s, N) in the calculator: wanted, or keep numbers plain?
