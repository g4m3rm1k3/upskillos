# OpenMAT: running real engineering MATLAB

Status 2026-12-04. Start here for any OpenMAT engine or studio work.

## What was wrong

The old engine (`packages/openmat/src/engine.ts`) rewrote each MATLAB line as text into a math.js expression. That design could not hold MATLAB's values: no cell arrays, a vector lost whether it was a row or a column, text was treated as numbers, and a function had to live in the same file as the script. A realistic multi-file engineering project stopped on line 3, `clear; clc; close all;`. Of the 417 OpenMAT snippets shipped in lessons and the studio, 109 showed learners an error, and many others printed wrong answers without an error: `A \ b` that had lost its backslash computed `A*b`, `size(v)` of a column said `[1 2]`, `roots` gave `NaN`, projections were wrong.

## What it is now

A MATLAB interpreter in `packages/openmat/src/m/`:

| File | Job |
|---|---|
| `values.ts` | MATLAB values: numeric/logical/char arrays stored column by column (shape kept), string arrays, cells, structs (and struct arrays), function handles, `containers.Map`, classdef objects |
| `lexer.ts`, `parser.ts` | MATLAB syntax to a tree: command syntax (`hold on`, `close all`), `'` as transpose or quote, `%{ %}`, `...`, `[1 -2]` vs `[1 - 2]`, every statement form, functions with or without `end`, `classdef` |
| `interp.ts` | Runs the tree: scopes, `nargin`/`nargout`/`varargin`/`varargout`, function files found by name, anonymous functions capture values, `end` in indexes, `try/catch err`, a time limit for endless loops |
| `ops.ts`, `indexing.ts` | Operators with implicit expansion, `*` and `\` (also complex), reading/writing `()`, `{}`, `.field`, growing, deleting |
| `display.ts` | MATLAB-style display (`x = 3.1416`, matrices in columns, cells, structs) |
| `builtins/*.ts` | Shape-correct builtins, text and `fprintf`, cells/structs/maps, files (`readmatrix`, `save`/`load`, `fopen`…), statistics, histograms, colormaps, iterative solvers |
| `bridge.ts` | Everything else goes to the older library (plots, `ode45`, `fzero`, statistics) with values converted both ways |
| `run.ts` | `executeScript(source, { files, fileName, preludes, ... })`, same result shape as before plus `files` written; errors carry the output printed before them |

Project files: pass `files: { 'lib/beam_deflection.m': text, 'data/loads.csv': text }` and functions are found by file name, data files by path. `preludes` runs earlier notebook cells first (shared workspace, like live-script sections); `OpenMatNotebook` now does this.

## How it is checked

| Command | What it proves |
|---|---|
| `cd packages/openmat && node node_modules/vitest/vitest.mjs run` | 139 tests: the old engine tests, 60 one-feature MATLAB probes, and the bracket project (`src/__tests__/fixtures/bracket-project/`: main script + `lib/` function files + CSV) giving the hand-computed answers |
| `npx vitest run src/labs/openmat/openmatCorpus.test.js` (from PowerShell) | All 417 shipped snippets: 416 run (the one left is an exercise with blanks); every output matches the reviewed baseline `openmatCorpus.baseline.json` by numbers and words |
| `npx vitest run src/labs/linear-algebra-lab src/labs/ml-lab/kit src/tools/math-os` | Labs that grade OpenMAT code still pass (868 tests) |

Run the package tests with the package's own vitest (3.x) as above; `npx vitest` from Git Bash can load two vitest copies and fail every test with "Cannot read properties of undefined (reading 'config')". From PowerShell the root tests run normally.

`OPENMAT_CORPUS_REPORT=<file>` makes the corpus test write a report (what changed, what still fails, with code) instead of failing; `UPDATE_OPENMAT_CORPUS=1` re-records the baseline after you have reviewed the changes.

## Lesson content fixed on the way

The engine now behaves like MATLAB, which exposed lesson code that never ran in real MATLAB:

- Lost backslashes in JS template strings: `A \ b` showed as `A  b`; `'\n'` became a real line break inside a quote; `\rightarrow` became a carriage return. Write `\\` inside template literals.
- Matrix times a row vector (`C*(p - e)` with rows) in the Linear Algebra Lab: made the vectors columns. The lab's grader now compares vectors by value (row and column alike); matrices keep their shape.
- `tight_layout` (matplotlib, not MATLAB), `null_A''` (double transpose), `ternary` without a definition, `\'` inside MATLAB quotes (MATLAB writes `''`).

## Not supported yet

- Tables (`readtable`, `table`), Symbolic integration and solving (`int`, `solve`, `dsolve`), toolboxes (`tf`, `bode`, `fmincon`, image processing).
- N-D arrays (3 or more dimensions).
- Handle classes keep value semantics (a method must return the changed object).
- `yyaxis` draws both sides on one axis.

## How the studio's code is laid out (2027-01-01)

`src/labs/openmat/OpenMatStudio.jsx` (was 10,020 lines) only puts the pieces together. `state/` has one hook per concern, in the order they depend on each other; `panels/` draws them and reads them through `useStudio()`; the rules are plain modules with tests in `session/`, `workspace/`, `figures/` and `simulation/`. Line numbers in the older notes below refer to the file before this.

## Next: improve the original studio (direction changed 2026-12-05)

The owner tried the separate new studio and judged its UI far worse than the original's. **Decision: the original `OpenMatStudio.jsx` stays the studio, with its look and layout.** New abilities go into it one at a time, changing behaviour only, never its design; each is checked in a browser (screenshots) and tested by the owner before the next. The "Try the new studio" button is gone. The files in `studio/` were never committed (they stay on the owner's disk only) and are no longer shown anywhere; only their hidden parts (project running in `project.ts`, `files.ts`) are meant for reuse. Delete the screens (`Studio.tsx`, `*Panel.tsx`, `EditorPane.tsx`, `CommandWindow.tsx`, `ExamplesMenu.tsx`, `WorkspaceTable.tsx`) once the owner is happy.

Done in the original:

1. **Background runs and Stop** (2026-12-05). `backgroundRun.js` + `openmat.worker.js`: Run and console commands run in a Web Worker; while one runs, the Run button becomes Stop. A waiting slider rerun is replaced by the newest one. In tests, and when a page registered `window.OpenMAT` extensions (JavaScript functions cannot go to a worker), it runs in place exactly as before. Benchmarks, parameter studies and `window.OpenMAT.run` still run in place. Checked in a browser: default script, endless loop + Stop (page answered in 3 ms), a command using earlier variables (`z = x(1)*21` gives -42), slider rerun. To undo: `git restore src/labs/openmat/OpenMatStudio.jsx` and delete those two files.

2. **Simulation scenes drawn right** (2026-12-05). Projectile: the scene was scaled to the part of the flight done so far, so at t = 0 it was empty and later the ball always sat at the right edge; now `projectileSceneLayout` scales to the whole flight (dashed full arc, solid trail, ball moving across). Scene captions wrap to the scene width (`wrapSceneText`) instead of running off the right edge. Pendulum: pivot moved below the captions; the dashed swing arc is now the real arc (rod length, ±theta0). Dimension labels are centred off their line. Checked in a browser on all six models. Scene backdrops used `C.surface3`, which the shared theme does not define (black in both themes, unreadable in light mode); the studio now sets it to the page backdrop (`bg`).
3. **Stop keeps what was printed** (2026-12-05). `executeScript` takes `onOutput(text)` (not called for preludes); the worker passes printed text up as it goes (at most 50 messages per 100 ms when a loop floods), and Stop shows it above "Stopped.".
4. **Sweep of the rest, 2026-12-05, nothing else broken:** Advanced mode, full workbench, part selection, tour start, benchmarks (pass), parameter study, `surf`, light theme, 390 px width (no sideways scroll). Benchmarks and parameter studies still run on the page itself (each is a few short runs; fine unless a model is slow).

5. **Multi-file projects** (2026-12-05). The open tabs are the project (`projectFiles.js`): Run sends the other tabs as `files` (function files found by name, data by path; built-ins still win over a tab's name), console commands send all tabs. A folder button beside **+** opens a project folder (paths kept, `main*`/`run*` script made active); files the script writes become tabs, so the next run reads them; a download button beside it saves the active tab under its own name (Export .m no longer adds `.m` to data files). A data tab refuses to run with a hint. Crowded tabs show the file's own name (`beam_deflection`), full path on hover. Checked in a browser with the bracket project (right answers, `results.csv` written, read back from the console, downloaded) and the earlier run/Stop/slider checks; `projectFiles.test.js` (6 tests). Known: big data files live in localStorage with the other tabs (as CSV imports always did).

Candidates, in the owner's order: Ctrl+Enter runs the `%%` section with the error line underlined.

## Earlier plan (superseded): a separate studio rebuild

`src/labs/openmat/OpenMatStudio.jsx` is 9.8k lines: 2.5k lines of helpers and data, then one 5.4k-line component, no tests. Examples already moved to `data/examples.js`. Plan, in order, each step tested and pushed before the next:

1. **Pin what exists.** Done 2026-12-05: `src/labs/openmat/OpenMatStudio.test.jsx` renders the old studio, runs the default script, checks console (`x = A\b`), workspace and figure.
2. **New studio beside the old one** in `src/labs/openmat/studio/`. First slice done 2026-12-05, reached from the OpenMAT page's "Try the new studio" button (choice kept in localStorage `openmat-studio-version`; project in `openmat-studio-project`):
   - `project.ts`: `runProject` (F5), `runSection` (Ctrl+Enter, error lines in the file's numbering), `runCode` with `history` (command window: earlier code replayed silently so the workspace persists), `%%` sections. Never throws; errors come back with output printed before them, file and line.
   - `files.ts`: open a folder from disk (keeps `.m .csv .txt .dat .mat .json .tsv`, drops the folder name), `guessMain` (a script, not a function file; `main*` then `run*`).
   - `Studio.tsx` joins `FilesPanel` (new, open folder, add files, set main, delete, download files the script wrote), `EditorPane` (Monaco, F5, Ctrl+Enter, error underline, jump to line), `CommandWindow` (`>>`, Up/Down recall, `clc`, "Go to line N of file" on errors), `WorkspaceTable` (name, size, class, value), figure.
   - Checks: `npx vitest run src/labs/openmat/studio src/labs/openmat/OpenMatStudio.test.jsx` (24 tests, including the bracket project). `tsconfig.json` now maps `@opencalc/openmat` to the package source, as `vite.config.js` does, so `npm run typecheck` sees the real types (the package's `dist/` is old and untracked).
   - Second slice, 2026-12-05: `ExamplesMenu` (searchable; an example becomes its own file, named with `_` for `-`, and the main script; an edited copy is never overwritten), `ControlsPanel` (`slider`, `animate` with play/pause, `openmat_dropdown`; moving one reruns the main script with `controlValues` and writes to the console only on an error), 3-D plots (`plot3D` from `surf`/`mesh`/`plot3` shown in the lazily loaded `OpenMatGrapher3D`), and `FigureRenderer` now draws `opencalc_subplots` itself (OpenMatNotebook, the old studio and the Linear Algebra Lab still have their own copies; they can switch to it). Endless loops stop after 8 s with a plain message and line; `runCode` takes `timeLimitMs`.
   - **Checked in a real browser** (Playwright against `npx vite`, 2026-12-05): F5 and Ctrl+Enter inside Monaco, the error underline, "Go to line", Open folder with the bracket project (right answers), examples, sliders, animate, `surf`, `plot3`, subplots. This found that a key pressed right after a paste ran the text from before it; the editor now hands its own text to Run and Run Section.
   - Runs happen in a Web Worker (`runner.ts`, `run.worker.ts`; in tests and without `Worker` they run in place, synchronously). The page stays responsive; **■ Stop** throws the worker away and starts a fresh one. Runs queue and read the replay history and slider values when they start; at most one slider rerun waits, with the newest values. A stopped or timed-out run is not replayed before later commands. Workspace rows from the worker carry no `value` (only the preview is shown).
   - Known: Stop loses what the script printed before it (the worker is discarded, not asked); the 8 s limit still applies.
   - **Still to add before step 4: simulations and their tours.** In the old file: `SIMULATION_WORKSPACES` (data/examples.js) and `OPENMAT_INTERACTIVE_TOURS` (line ~50) give the content; the machinery is lines ~1978–4210 (`createSimElement`, constraints and mates, `deriveMechanicalModel`, `buildSimulationScene`, `SimulationSceneRenderer`, `OpenMatSimulationViewport`, `OpenMatGuidedSimulation`) plus state and handlers inside the big component (search `activeSimulation`, `interactiveTour`). Plan: move the pure helpers unchanged into `studio/simulation/*.ts` with tests on the model functions first, then a viewport tab beside the figure, then the tours.
3. **Teach as you use (beginner mode):** hover a function for its one-line help and an example; "explain this line" from the parse tree (`x = 3` stores 3 in x; `A\b` solves A·x = b); the friendly error messages the engine already writes, with a jump to the line. **Expert mode:** compact layout, no explanations, MATLAB keys.
4. Switch the route to the new studio when it does everything the old one does (examples, simulations, tours, 3-D plots), then delete the old file.
5. Python side-by-side for each script.
