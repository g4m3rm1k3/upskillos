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

## Next: the studio rebuild

`src/labs/openmat/OpenMatStudio.jsx` is 9.8k lines: 2.5k lines of helpers and data, then one 5.4k-line component, no tests. Examples already moved to `data/examples.js`. Plan, in order, each step tested and pushed before the next:

1. **Pin what exists.** A test that renders the studio, runs the default script, and checks console, workspace and figure. Without it a split cannot be proven safe.
2. **New studio beside the old one** in `src/labs/openmat/studio/` (TypeScript, small files): project files panel (several `.m` files, import a folder from disk, CSV/.mat data), editor with error-line markers and `%%` section run (Ctrl+Enter) and F5 run, command window that keeps the workspace, MATLAB-style workspace table (name, size, class, value), figures, files the script wrote (download). Runs `executeScript(main, { files, fileName })` and shows `error.output` above the error.
3. **Teach as you use (beginner mode):** hover a function for its one-line help and an example; "explain this line" from the parse tree (`x = 3` stores 3 in x; `A\b` solves A·x = b); the friendly error messages the engine already writes, with a jump to the line. **Expert mode:** compact layout, no explanations, MATLAB keys.
4. Switch the route to the new studio when it does everything the old one does (examples, simulations, tours, 3-D plots), then delete the old file.
5. Python side-by-side for each script.
