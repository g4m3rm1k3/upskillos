# Grapher Masterclass: master the mathematics by building the calculator

Owner direction (2026-12-24): turn the Grapher Lab (`src/labs/grapher-lab/`, first plan in
[grapher-lab-plan.md](grapher-lab-plan.md)) into a masterclass that takes a learner from arithmetic to
mastery of Calculus 1 and 2, linear algebra, multivariable calculus and differential equations. It is
open source, so it has to work for strangers learning alone, not just for the owner.

The first 100 steps stay (their ids are progress keys), but they are reworked. Everything new is built
in the same small steps.

## What was wrong with the first version

1. **Too shallow.** 100 steps cover arithmetic, parsing, graphing and a numerical taste of Calculus 1.
   Calc 2, linear algebra, multivariable calculus and differential equations are missing or only touched.
2. **"Replace your whole function" (34 of 100 steps).** The learner retypes a whole function to change
   one or two lines. It is noisy, and it hides what changed.
3. **Not every line is explained.** Measured 2026-12-24: of about 190 new lines, only about 68 have their
   own note. The rest rely on the paragraph around them (worst: `gr-define-functions` 4 of 17,
   `gr-constants` 2 of 12, `gr-trig` 2 of 12, `gr-decimals` 4 of 14).
4. **One file.** By the end grapher.js has 891 lines and 104 functions in one file. A masterclass would
   reach several thousand. Real projects are split into modules, and a learner should be able to find
   their own code.

## The rules every step meets (checked by tests where possible)

- **Every new or changed line is explained**, one note per line (a group of lines can share one note
  only if it is one idea, like the cases of a `switch`). `curriculum.test.js` fails a step that has a new
  line without a note.
- **A change shows only the change.** A step that edits an existing function shows the few lines that
  change, with one line of context above and below, and says where: "in `parse.js`, inside `parsePrimary`,
  after the line `if (token.type === 'number')`". The whole function is available behind "Show the whole
  function". "Insert it for me" still applies it.
- **3 to 15 lines per step.** Bigger ideas become more steps, never bigger steps.
- **Maths before code, by hand.** Each idea is first worked on paper with real numbers (the step's
  *Predict*), then coded, then the code's output is compared with the hand answer.
- **Why it is true.** Mastery needs the reasons, not just the rules. Each big result gets a short,
  visual argument (the "proof sketch" card): the chain rule from zooming, the fundamental theorem from
  the area-function picture, the determinant as area, the eigenvector as the direction that does not turn.
  The discoverer and the problem they were stuck on open the module when it helps (Newton, Leibniz,
  Riemann, Cauchy, Gauss, Euler, Fourier).
- **Checks pass on the reference after the step and fail before it** (already enforced).

## Making it stick

Building the tool is the first pass. These make it stay:

1. **By hand, then by machine.** Every problem set has a part solved on paper, then checked with the
   calculator the learner built.
2. **Recall at the start of each module.** Three short questions from earlier modules (spaced: last
   module, two back, five back). No code, just the maths.
3. **Mixed problem sets.** From Part 3 on, each set mixes in older topics, so the learner must decide
   *which* tool to use, not just how.
4. **Explain it back.** Each module ends with one question where the learner writes the idea in their
   own words; the lab shows a model answer to compare with.
5. **The calculator grows real commands** (`integral`, `taylor`, `rref`, `eigen`, `dsolve`, ...) that the
   learner then uses on harder problems, the way a TI-Nspire is used in a course.

## The project becomes a folder of files

The learner's project becomes a small JavaScript project with ES modules (`import` / `export`), shown as
tabs in the editor. Learning to split code into modules is part of the course (one early step, in
Part 1, moves from one file to several and explains why).

| File | What it holds | Built in |
|---|---|---|
| `numbers.js` | rounding, formatting, number helpers | Part 1 |
| `tokens.js` | the tokenizer | Part 1 |
| `parse.js` | the parser and its trees | Part 1 |
| `evaluate.js` | evaluating trees, names, functions, `calculate` | Part 1 |
| `plot.js` | the screen, axes, plotting curves | Part 1 |
| `calculus.js` | roots, slopes, areas, numerical methods | Part 2 |
| `symbolic.js` | exact derivatives, simplifying, integrating | Parts 2–3 |
| `series.js` | sequences, series, Taylor polynomials | Part 3 |
| `matrix.js` | vectors, matrices, elimination, eigenvalues | Part 4 |
| `space.js` | 3D points, camera, projection | Part 5 |
| `surfaces.js` | surfaces, contours, vector fields | Part 5 |
| `multi.js` | partial derivatives, multiple integrals | Part 5 |
| `ode.js` | slope fields, solvers, phase portraits | Part 6 |
| `commands.js` | the calculator commands | grows in every part |

**How it runs.** The sandbox gets the files and joins them with a small loader: each file becomes a
function that receives what it imports and returns what it exports. The import syntax is limited to
`import { a, b } from './file.js'` and `export function` / `export const`, and the lab explains this limit.
Error messages name the file and line.

**Operations** (`project.js`): `addFile`, `append` to a file, `addFunction` to a file, and `edit` (in a
named function: insert after an anchor line, replace given lines, or delete them). `replace` of a whole
function stays only for real rewrites, and then the step says why.

**Saved progress.** A learner with a saved single grapher.js has it split automatically by function
name into the new files (every function's home file is known from the curriculum). If a function cannot
be placed, it goes into `leftover.js` with a notice.

## Curriculum

The parts, in order. Step counts are estimates. They are at today's size: 3–15 lines, about 10 minutes.

### Part 1: The calculator's brain (modules 1–5, reworked, about 45 steps)
Numbers, tokens, parsing, names and functions, the plane. Same ids, with changes shown as changes, every
line explained, and the split into files.

### Part 2: Calculus 1 (modules 6–12 reworked, plus new, about 90 steps)
- Limits: numerically (tables approaching a point), then the epsilon–delta picture as a widget; one-sided
  limits, limits at infinity, continuity.
- The derivative: slopes (existing), the definition as a limit, differentiability (corners and cusps).
- Exact derivatives (existing), plus implicit differentiation and related rates.
- Using derivatives: roots and Newton's method, extrema, concavity and the curve-sketching checklist,
  optimization problems, the mean value theorem, L'Hôpital's rule.
- Integrals: Riemann sums, trapezoid, Simpson (existing); the fundamental theorem with proof sketch;
  antiderivatives; areas between curves (existing).
- The finished Calc 1 calculator (existing commands).

### Part 3: Calculus 2 (about 90 steps)
- A symbolic integrator: substitution (the chain rule backwards), integration by parts, trig integrals,
  partial fractions, each added to `symbolic.js` and checked against the numerical integral.
- Improper integrals.
- Applications: volumes of revolution (drawn as 3D surfaces), arc length, surface area, work, centre of
  mass.
- Parametric and polar calculus: slopes, arc length and area in polar (existing curve code reused).
- Sequences and limits of sequences, series, partial sums plotted, the convergence tests (each with its
  picture and a case where it fails to decide).
- Power series, radius of convergence, Taylor and Maclaurin polynomials drawn closing in on the curve,
  error bounds. Command `taylor(f, x, a, n)`.

### Part 4: Linear algebra (about 90 steps)
Built into the grapher: a matrix is shown as what it does to the grid.
- Vectors, linear combinations, span; the dot product and projections.
- Matrices as transformations of the plane (the graph is redrawn through the matrix); composition is
  multiplication.
- Systems of equations: Gaussian elimination, `rref`, solution sets as lines and planes in 3D.
- Determinant as area and volume scale; inverse; rank and null space.
- Basis, dimension, change of basis (the 3D camera from Part 5 is a change of basis, and the lab says so).
- Orthogonality, Gram–Schmidt, least squares (fit a line to points: the `regression` command).
- Eigenvalues and eigenvectors: the direction that does not turn; power iteration; the characteristic
  polynomial solved with the root finder from Part 2; diagonalization.
- Singular value decomposition as a picture (circle to ellipse).

The Linear Algebra Lab (`src/labs/linear-algebra-lab/`) teaches the same subject through OpenMAT. This
part builds the machinery itself; each module links to the matching Linear Algebra Lab lesson for more
practice.

### Part 5: Multivariable calculus (about 80 steps)
- 3D space (existing modules 10–11 reworked): points, camera, surfaces, contours.
- Partial derivatives, tangent planes, linear approximation.
- Gradient and directional derivative (existing widget extended), the chain rule in several variables.
- Optimization: critical points, the second derivative test with the Hessian (an eigenvalue tie to
  Part 4), Lagrange multipliers drawn on a contour map.
- Double integrals as volume, over rectangles and general regions; polar coordinates.
- Triple integrals; cylindrical and spherical coordinates; the Jacobian as a determinant (Part 4 again).
- Vector fields drawn as arrows; line integrals; conservative fields; divergence and curl; Green's,
  Stokes' and the divergence theorem shown with the drawn fields.

### Part 6: Differential equations (about 60 steps)
- Slope fields; Euler's method and its error; Runge–Kutta (RK4).
- First-order equations solved exactly: separable, linear (integrating factor); checked against RK4.
- Models: growth and decay, cooling, logistic growth.
- Second-order linear equations: the spring, damping, resonance; characteristic equation.
- Systems and phase portraits; classifying equilibria with eigenvalues (Part 4).
- The `dsolve` command, numerical and exact.

### Capstone (about 25 steps)
Complex numbers on the plane, Euler's formula, and Fourier series (a square wave built from sines).
Every part's tools come together here.

**Total:** about 480 steps, more than four times the first version.

## Phases

Each phase ends with tests, a browser pass, and a push to main.

| Phase | Work |
|---|---|
| A | Infrastructure: multi-file project, new operations, editor tabs, loader in the sandbox, migration of saved progress, the line-explanation test |
| B | Rework Part 1 (modules 1–5): split into files, changes shown as changes, every line explained |
| C | Rework and extend Part 2 (Calculus 1) |
| D | Part 3, Calculus 2 |
| E | Part 4, linear algebra |
| F | Part 5, multivariable calculus |
| G | Part 6, differential equations |
| H | Capstone; full UI review; problem sets audited for mix and recall |

## Status

| Phase | State |
|---|---|
| A | done 2026-12-24: files and tabs (layout.js, modules.js, reference.js, migrate.js), change view, import checks, line-notes test with NOTES_PENDING (89 steps, 353 lines to explain in B and C) |
| B | done 2026-12-24: modules 1–5 have a note for every line, project notes on new files, recall at module starts, proofs (place value, binary 0.1, recursion ends, linear map, inverse map, zoom), explain-it-back at module ends. Tools: scripts/grapher-notes.mjs, scripts/grapher-fields.mjs |
| C1 | done 2026-12-24: modules 6–12 reworked: every line explained (the pending list is gone; the test is strict), recall, proofs (IVT, bisection, centred difference, Newton, Fermat, trapezoid, FTC, product/power/chain rules, polar, interpolation, rotation, cross/dot, gradient), explain it back |
| C2a | done 2026-12-24: new module Limits and continuity (9 steps after Roots and slopes: approach, one-sided, limit, at infinity, continuity, holes, kinds of break, ε–δ with a widget, differentiability) and 6 problems |
| C2b | done 2026-12-24: new module The shape of a graph (8 steps: second derivative, concavity, inflections, mean value theorem, maxOn, minOn, L'Hôpital, curve-sketch report) and 5 problems |
| C2c | done 2026-12-24: new module Implicit differentiation and related rates (4 steps: implicitSlope from two partials, slope at a point with tangent picture, related rates, normal line) and 4 problems |
| D1 | done 2026-12-24: new module Antiderivatives: integrating exactly (8 steps after Implicit differentiation: isAntiderivative, power rule backwards with ln|x|, linearity, monomials, table with linear inside, substitution, parts, definite integrals vs Simpson) and 5 problems |
| D2 | done 2026-12-24: new module Improper integrals and applications (9 steps: limit table, toInfinity by substitution with a settle test, singular ends and the settle refactor, disks, shells, arc length, surface area, average value and work, centroid) and 5 problems |
| D3 | done 2026-12-24: new module Calculus on parametric and polar curves (7 steps: parametric slope, cycloid tangent, parametric length, surveyor's area formula, polar slope, polar area, polar length) and 4 problems |
| D4 | done 2026-12-24: new file series.js and module Sequences and series (8 steps: sequence, drawSequence, partial sums, geometric sum, term test, integral test, ratio test with factorial, alternating series with error bound) and 4 problems |
| D5 | done 2026-12-24: new module Power series and Taylor polynomials (7 steps: powerSeries, radius of convergence, Taylor coefficients by repeated derive, Taylor polynomial picture, Lagrange bound, inside/outside the radius, taylorText that reads back). Part 3 complete. Commands for the new tools (antiderivative, taylor, …) wait for a module after The finished calculator, because COMMANDS is built there |
| E1 | done 2026-12-24: new file matrix.js and module Vectors and linear combinations (8 steps: add/scale, combine, drawArrow, dotProduct/norm, angle, projection, cross2, coordinates by Cramer) and 4 problems |
| E2 | done 2026-12-24: module Matrices as transformations (7 steps: matVec, columns, drawTransformed grid, rotation/stretch/shear, matMul as composition, transpose/identity, plotTransformed) and 4 problems |
| E3 | done 2026-12-24: module Solving systems: elimination (7 steps: augment, row operations, rowEchelon with partial pivoting, back substitution and solveSystem, rref, rank, null space) and 4 problems |
| E4 | done 2026-12-24: module Determinants and inverses (6 steps: det2 as area with shaded picture, determinant by elimination, cofactor expansion, inverse by rref [A | I], Cramer in n dimensions, isInvertible) and 4 problems |
| E5 | done 2026-12-24: module Orthogonality and least squares (6 steps: unit/isOrthonormal, Gram–Schmidt, QR, normal equations, fitLine with scatter picture, fitPolynomial) and 4 problems |
| E6 | done 2026-12-24: module Eigenvalues and eigenvectors (6 steps: eigenvalueOf, powerIteration, characteristic/eigenvalues, eigenvectorsFor, diagonalize/matPower, singularValues with ellipse picture) and 4 problems. Part 4 complete |
| F1 | done 2026-12-24: module Partial derivatives and tangent planes (7 steps, opens multi.js: partials/partialAt via derive, slices, tangentPlane, differential, directionalDerivative, rateAlong (chain rule), hessian) and 4 problems. The existing modules Points in space and Surfaces stay as they are (they already cover the camera, surfaces, contours and gradient) |
| F2 | done 2026-12-24: module Optimization in several variables (6 steps: jacobian, newtonSystem (uses solveSystem), criticalPoint, classify (second derivative test), gradientDescent, lagrange) and 4 problems |
| F3 | done 2026-12-24: module Multiple integrals (7 steps: doubleIntegral, regionIntegral, regionIntegralY, polarIntegral, changeOfVariables (det of jacobian), tripleIntegral, sphericalIntegral) and 4 problems |
| F4 | done 2026-12-24: module Vector fields and the big theorems (7 steps: drawField, velocity/lineIntegral, curl2, potentialAt, greenCircle, flux/divergence2, divergence3/curl3) and 4 problems. Part 5 complete |
| G1 | done 2026-12-24: module Slope fields and numerical solutions (7 steps, opens ode.js: drawSlopeField, eulerStep/solveODE, errorOf/orderOf, heunStep, rk4Step, drawSolution, equilibria) and 4 problems |
| G2 | done 2026-12-24: module Exact solutions and models (7 steps: isSolution, separable, separableIVP, linearSolution (integrating factor), exponentialModel/halfLife, coolingModel/coolingRate, logistic; all checked against RK4) and 4 problems |
| G3 | done 2026-12-24: module Second-order equations and systems (7 steps: rk4System (runs in solveODE unchanged), spring, charRoots, amplitude (resonance), trajectory, classifyLinear, linearize) and 4 problems. Part 6 complete |
| H1 | done 2026-12-24: module Capstone: complex numbers and Fourier series (7 steps, opens complex.js: cmul/ctext, cabs/carg/fromPolar, expSeries/cexp, complexEigen2, fourierCoefficients, fourierSum, harmonicResponse) and 4 problems |
| H2 | done 2026-12-24: module More commands: the whole course on the Calculator page (5 steps after The finished calculator: antiDeriv, taylor, det/inv/eigVl, grad/nInt2, odeSolve; checked on the real Calculator page) and 2 problems |
| H3 | done 2026-12-24: module references in the older step files now use the current numbers (or the module name); small-window walks of Partial derivatives, Multiple integrals, Second-order systems and the Capstone in both themes passed with no page errors; problem audit: all 35 modules have a set (162 problems, no duplicate ids); `npm run catalog:check` and `npm run build` pass. **The masterclass plan is complete.** |

## Phase I: after the first outside review (2026-12-24)

An outside review worked step 1, the chain-rule step, the capstone explain-back and a sample of problems. Its verdict: deep conceptual teaching for Calculus 1–2, intro linear algebra and multivariable calculus, but not mastery on its own, because of too little practice and an unenforced predict-first loop. It also found that the late problems' check commands failed.

**I1, done 2026-12-24 (lab pages only; no step or check changed).** Cause of the "broken commands": 88 of the 90 `Check: \`…\`` lines in problem prompts are JavaScript calls into the learner's project, but the Problems tab had no console, so learners typed them into the Calculator. Fixes, in `help.js` (tested by `help.test.js`) and the three pages:
- Problems: the check is taken out of the prompt and appears only after the learner commits an answer. It then runs on the learner's own project, falling back to the reference engine if a piece is missing. A Calculator line that would compute the answer waits for an attempt too. Exact problems no longer say "zoom in".
- Calculator: a wrong number of inputs gives the command's usage instead of a JavaScript error. Undefined results (`sqrt(-1)`, `1/0`, `tan(pi/2)`) get a plain-language note, and `log` teaches `ln(x)/ln(10)`. A `−` sign pasted from a prompt is accepted. A Commands list shows every command with an example.
- Graphs: entries can be `y = …`, any equation in x and y, `r = …(t)`, `(x(t), y(t))` or `y' = …`, drawn by the plotting functions the learner already built (Modules 11 and 30). Every `name:=number` from the Calculator page gets a slider.
- Quick checks: a wrong pick is marked wrong without revealing the right option; "Show the answer" appears after two wrong picks.
- The sidebar no longer says more parts are on the way.

Not reproduced: the reported "duplicate module title 19/35"; no two module or step titles are the same.

**Also done 2026-12-24 (all uncommitted until the owner says):**
| Part | Work |
|---|---|
| I2 | Review tab (`Review.jsx`): spaced (boxes 0–5, 1/3/7/16/35 days), mixed (neighbours from different topics) and cumulative (toolkit plus every module reached). Questions come from about 50 seeded generators (`practice.js`, `toolkit.js`), at least one per module and per skill, each giving new numbers, a hint and a worked solution. `practice.test.js` checks 150 versions of each against an independent recomputation, mostly by the reference engine, and against the worked answer; `review.test.js` checks the scheduling. A "practise one topic" drill is on the same tab. |
| I3 | Hint, method and worked solution for all 162 problems (see above). |
| Toolkit | Toolkit tab (`Toolkit.jsx`): 12 by-hand skills the lab assumes (fractions, powers, linear equations, factoring, quadratic formula, completing the square, lines, two unknowns, logs, radians, exact trig values, trig identities), each with rules, a worked example and endless practice. Problem sets link to the skills they use. |
| I4 | Start here (top of the Toolkit tab): a 12-question footing check that names the skills to brush up, the route through the parts with hours from the steps' own estimates and what each assumes, and links to Statistics Lab and Discrete Math Lab for what this lab does not teach. |
| I5 | Graphs page: inequalities with the true side shaded, `{condition}` pieces (piecewise functions, one row per piece), t-ranges for polar and parametric curves, and a table of values. |
| I6 | Deep links: `#/lab/grapher-lab?step=<id>` and `?tab=review` (or calculator, problems, toolkit); a Copy link button on every step. |

Not done: a module-by-module audit for methods a problem uses that its lesson only describes. The method rung of each problem's hints and the worked solutions now teach those methods where they are used.

## Physics by simulation (owner, 2026-12-24): built as Phase P, see [grapher-physics-plan.md](grapher-physics-plan.md) and [the status](../status/grapher-physics-status.md)

The owner learned physics by deriving formulas algebraically, then met calculus later and wished they had come together. Idea: extend the calculator with a simulation engine (state, forces, a time step, drawing) and use it to derive the physics formulas from first principles while reteaching calculus through them, e.g. motion under constant force → integration, a spring → the second-order equation, orbits → vectors and systems. Write a plan before building; the open question is whether it is a new part of this lab, a sequel lab, or woven into the existing calculus modules.
