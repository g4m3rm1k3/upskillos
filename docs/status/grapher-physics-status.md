# Grapher Lab Phase P: status and handoff

Plan: [../plans/grapher-physics-plan.md](../plans/grapher-physics-plan.md). The owner asked for the whole of Phase P to be built without stopping (2026-12-24). **Phase P is complete** (2026-12-24, uncommitted at the end of the session); the table below says where each piece lives.

## Design decisions (P0)

- **One new project file, `physics.js`** ("Motion: bodies, forces, simulations and experiments"). Every physics step appends to it; names are listed in `layout.js` under `physics.js`.
- **A state is a plain object** `{ t, x, y, vx, vy }` (3D adds `z, vz`). A **stepper** is `(state, dt) => newState`. `simulate(state, dt, n, step)` returns the list of states. Later steppers (gravity, drag, springs, RK4, orbits) all fit the same shape, so the Simulation page can run any of them.
- **Animation**: the sandbox prelude defines `animate(count, draw)`. Each frame is drawn on a recorder, and the recorded drawing commands come back as `frames`. The page replays them on a real canvas (`animation.jsx`, an allow-list of canvas methods). This avoids sending dozens of bitmaps. A step whose picture calls `animate` shows a player with play, pause and scrub.
- **Physics steps are woven in** with `weave(moduleSteps, physicsSteps)` in `curriculum.js`. It puts them before each module's closing (explain-it-back) step. They live in `steps/physics-*.js`, one array per module.
- **Simulation page (1.4)** in the calculator: accelerations ax and ay as expressions in x, y, vx, vy and t (and Calculator-page names), a start state, dt, run time, a stepper (Euler, Euler–Cromer, RK4) and what to plot (path, x(t), y(t), speed). It runs the learner's `runSetup` and `fitView` (Module 36) in the sandbox and plays the frames; a readout gives the final state, highest y and fastest speed, and Copy data gives CSV.
- **Geometry page (1.5)**: one object per line (`A = (1, 2)`, `line(A, B)`, `circle(A, r)`, `circle(A, B, C)`); every pair's intersections come from the learner's `lineMeet`, `circleLineMeet`, `circlesMeet`, `circleThrough` (new project file `geometry.js`).
- **Matrix page (1.6)**: rows of numbers or fractions; the learner's `reduceSteps`/`pivotOn` give each row operation as a card, shown as fractions by their `toFraction`; rank, and for a square matrix determinant, inverse and real eigenvalues.
- Page logic lives in `workshop-pages.js` (tested in `workshop-pages.test.js`), components in `WorkshopPages.jsx`. Each page falls back to the reference engine until the project defines what it needs (`NEEDS` in Calculator.jsx).

## Progress

| Phase | State |
|---|---|
| P0 infrastructure (animate, player, weave, physics.js) | done: runner-core `animate`, `animation.jsx`, `weave`/`weaveAfter` in curriculum.js |
| P1 Modules 4–7 | done: steps/physics-motion.js (7 steps) |
| P2 Modules 8–12 | done: steps/physics-throw.js (7 steps) |
| P3 Modules 13–17 | done: steps/physics-energy.js (9 steps) |
| P4 Modules 18–23 | done: steps/physics-forces.js (10 steps) |
| P5 Modules 24–29 | done: steps/physics-space.js (7 steps) |
| P6 Modules 30–33 | done: steps/physics-orbits.js (6 steps) |
| P7 pages and calculator additions | done: Module 36 steps/workshop.js (9 steps: forceFromText, runSetup, fitView, geometry, pivotOn, reduceSteps); Module 37 steps/extras.js (6 steps: sum, frac, base, cdiv, polyRoots, croots); pages 1.4–1.6; help topics `extras`, `rowreduce`, `simulation`, `geometry`; COMMAND_HELP for sum, frac, base, croots |
| P8 problems, solutions, generators | done: problems-physics.js (44 problems, every answer checked by the reference engine), solutions-physics.js (hints + worked solutions), practice-physics.js (13 review generators across 10 modules, 36 and 37) |
| P9 whole-lab review | done: grapher-lab + themeUse + routes + tools suites 3017 tests pass; names:check 0; typecheck clean; catalog:check current. Browser: lab Calculator tab and the app-tool window, light 1600×1000 and dark 1200×800: all six pages, presets, Euler vs RK4, error messages (bad formula, undefined point), help examples loaded by mouse and keyboard, an animated physics step (gr-ph-orbit) after Insert + Run. Fixes from the review: number fields overflowing, decimal row-operation labels, string lists shown as JSON, toolbar buttons wrapping at 1200, and narrow pages (help open) now stack the panel above the picture |

Totals now: 37 modules, 321 steps, 205 problems.

## Checks to run after each phase

`npx vitest run src/labs/grapher-lab` (run it from `C:/Users/...` with an upper-case drive letter). Fix any hard-coded "step N" references in the step text that the inserted steps shift (`grep -rno "[Ss]tep [0-9]\+" src/labs/grapher-lab/steps`).

## Notes for later phases

- Calculator names are letters only: `s0` reads as `s` then `0`. Use single letters in symbolic examples.
- A step that needs its module's closing function uses `weaveAfter` (the explain-it-back moves to it).
- The Simulation page will run `secondLaw(force, m)` (Module 18 step; not `newton`, which is the root-finder) and `rk4Motion` (Module 32 step).
