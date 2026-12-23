# Statistics Workbench plan

Owner direction, 2026-12-22: build the full statistics workbench (the Minitab + JMP Pro hybrid of the original brief) from the tools the app already has. The Quality Lab stays its own focused lab for tracking parts; the two share engines and components. Status board at the end; update it as pieces land.

## What it is

One data table at the centre, as in JMP. Every analysis is a window on that table: select rows in any graph and they are selected everywhere; exclude rows and every analysis recalculates without them. Each analysis says what it is for, explains its result in plain sentences (as the Quality Lab does), shows the Python that computes it and the spreadsheet formulas where there are any, and can send the table to the Spreadsheet Lab.

## Built from what exists (import, do not copy)

| Piece | From |
|---|---|
| Table model, CSV, data sets, 25 analyses (describe, graphs, distributions, tests, ANOVA/Tukey, regression, simulation) | Statistics Lab Data Bench: `statistics-lab/bench/` (table.js, tools.js, results.jsx, inference.js, datasets.js) |
| Python on the table (Pyodide, pandas) | `statistics-lab/bench/python.js` |
| Send to a spreadsheet, formulas live | `statistics-lab/bench/handoff.js` → Spreadsheet Lab |
| Distribution functions | `spreadsheet-lab/engine/functions/distributions.js` |
| Control charts, Nelson tests, capability, Anderson-Darling, charts | `quality-lab/engine/spc.js`, `quality-lab/Charts.jsx` |
| Frame and look | `DesignStudioFrame.jsx`, `design-studios.css`, the Quality Lab's `lab.css` patterns |

The Statistics Lab and the Quality Lab are not changed by the workbench, except where a shared function moves to a shared place; their tests are re-run whenever that happens.

New statistics go in `src/labs/stats-engine/`, each checked against SciPy/statsmodels (a `reference.py` that writes a `reference.json`, as the Quality Lab's engine is), so the Quality Lab can use them too (gauge R&R first).

## Phases

1. **Workbench shell and the table.** A JMP-style table with row states (selected, excluded, marker colour), open a data set, CSV or pasted cells; analysis windows from the Bench's tools; linked selection in histogram, box plot, scatter and the table; exclusion recalculates. Lessons: what a workbench is for, the table, selecting and excluding.
2. **Quality platform.** Control charts and capability on any column (the Quality Lab's engine), plus attribute charts (p, np, c, u), EWMA and CUSUM; "Open in the Quality Lab".
3. **Designed experiments.** Two-level full and fractional factorial designs (with resolution and aliases), centre points, blocks, random run order; the design becomes the table with an empty response column. Fit the model (effects, Pareto and half-normal plots, ANOVA, residuals); the **prediction profiler**: drag each factor and watch the predicted response and its interval.
4. **Measurement systems.** Crossed gauge R&R by the ANOVA method (AIAG verdicts), shared with the Quality Lab's Measure screen.
5. **More models.** Response surface designs (central composite, Box-Behnken) with a contour plot and optimiser; multiple regression with interactions and stepwise; non-normal capability (Box-Cox, Weibull); Weibull reliability; principal components.

Each phase ends with its lessons, a visual review (AGENTS.md checklist: light and dark, maximized and resized) and reference tests.

## Status

| Phase | State |
|---|---|
| Plan | Written 2026-12-22 |
| 1. Shell and table | Built 2026-12-22 (src/labs/stats-workbench): table with row states, Distribution, Fit Y by X, every Data Bench tool as a window, CSV/paste in, Spreadsheet Lab out, 10 lessons, visual review done. Committed 2026-12-23 |
| 2. Quality platform | Next |
| 3. Designed experiments and profiler | — |
| 4. Gauge R&R | — |
| 5. More models | — |
