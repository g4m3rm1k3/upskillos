# Statistics Lab: plan and status

A companion lab for an applied statistics course taught with Python (pandas, matplotlib, and later SciPy and statsmodels). It goes deeper than a course's fill-in-the-blank exercises. Every idea is something the learner can see, drag and break, and run as real Python, with the formula beside it.

The lab lives in `src/labs/statistics-lab/`. Route: `#/lab/statistics-lab`.

## Rules for this lab

- **Model:** the Linear Algebra Lab's layout. A sidebar curriculum with progress; per-lesson tabs (Learn & run, Playground, Practice); a quick check in each lesson.
- **Theme:** colours come only from the app's `--app-*` tokens (charts use `--app-chart-*`), so the lab follows the learner's theme. The Database Design Lab's look is not a model.
- **Data:** the lab's own data, never a course's assignment data. The built-in data set is a made-up fleet of 32 electric bikes. It has the same shape of problem as classic car data (power against range), so every skill transfers, but no answer can be copied into an assignment.
- **History:** where it helps intuition, say who found an idea and why (Bessel's correction, Galton and Pearson's correlation, Tukey's box plot).
- **Python is the truth:** each statistic the playground computes in JavaScript is tested against pandas and NumPy, with the same conventions (`ddof=1` by default in pandas, linear quartile interpolation, NumPy's bin edges). Every Python challenge's solution passes its checks, and its starter fails them, in Pyodide (`statistics-lab/challenges.test.js`).
- **Learn once, use it everywhere (owner, 2026-12-23).** The owner takes an Applied Statistics for STEM course next term, works in manufacturing, and wants to learn machine learning afterwards. Each lesson therefore also has:
  - `course`: the matching course section (for example `'1.13'`), shown in the lesson header.
  - `byHand`: a small example worked with a pencil (a table of the arithmetic), then the same steps as Python, one line per step, then the library call agreeing with it.
  - `atWork`: the idea used on manufacturing data to make a shop-floor decision, with its Python.
  - `ml`: where the same idea shows up in machine learning.
  - `expect` checks on `byHand` and `atWork`: every number the text quotes is the number Python gets (`challenges.test.js`).
  - `yourTurn` (in `lessons/<module>Turns.js`, attached by lesson id in `curriculum.js`): the learner works a fresh small example by hand and types each step's answer, checked one step at a time, with a plain-words hint, the answer after two misses, the whole working and "New numbers". `YourTurn.test.jsx` deals 300 seeds per exercise and checks every answer and every working.
- **No maths background assumed (owner, 2026-12-23).** The lab is open source, for everyone. Say each step in words before its symbol, explain a symbol the first time it is used, and keep numbers in exercises friendly (whole-number means). The "Read them in plain words" guide (`SymbolGuide` in `Study.jsx`) opens from every formula card; add any new symbol a module introduces to it.
  - **Status:** all 9 module 1 lessons have them (2026-12-23); `challenges.test.js` requires them for module 1. Modules 2–6 are written in this shape from the start.
- **Course order:** modules 1–6 follow the course's order. The course puts probability rules (1.14–1.19) in its module 1; here they open module 2. The course's modules 5–7 (regression) are module 5 here, and its module 8 is module 6.
- **Python runtime:** the ML Lab's notebook worker (`src/labs/ml-lab/notebook/runtime.js`), shared, so matplotlib figures come back as images with alt text.

## Modules

| # | Module | Status |
|---|---|---|
| 1 | Describing data: tables, center, spread, shape, charts, sampling | **Done** (2026-12-21) |
| 2 | Probability and distributions: rules, random variables, normal, t, F, chi-square, shaded tail areas | Planned |
| 3 | Confidence intervals and hypothesis tests: one mean, one proportion, p-values, Type I and II errors | Planned |
| 4 | Two populations: difference of two means, two proportions | Planned |
| 5 | Regression: simple and multiple, residuals, r, R² and adjusted R², diagnostics, confidence vs prediction intervals | Planned |
| 6 | ANOVA, Tukey's HSD and chi-square tests: group variance, contingency tables | Planned |

## Module 1 lessons

| Lesson | Playground | Status |
|---|---|---|
| Data is a table (data frames, variable types) | Table explorer | Done |
| The middle: mean and median | Draggable dot plot, balance point | Done |
| Spread: range, IQR, variance, standard deviation (ddof 0 vs 1) | Deviation squares | Done |
| Five numbers and a box (quartiles, fences, outliers) | Live box plot | Done |
| Histograms and the bin-width trap | Bins and start slider | Done |
| Shape and skew | Preset shapes, mean vs median | Done |
| Scatter plots and correlation (r, outliers, causation) | Draggable scatter, lurking variable | Done |
| Bar, line and pie charts (picking a chart, truncated axes) | Chart chooser | Done |
| Samples and bias | Population, sampling methods | Done |

## Data Bench

The lab's free playground (`src/labs/statistics-lab/bench/`), opened from the sidebar. It is built for a learner working through a statistics course with their own data: everything a course asks for is in one place.

- **Data:** built-in made-up data sets, each suited to some methods (e-bikes, paired before/after, four groups for ANOVA, a categorical survey, regression days); a CSV or .xlsx file (read with the Spreadsheet Lab's reader); pasted cells. The table is editable: cells, column names, sort, add and delete rows and columns. Python reads it as `data.csv`.
- **Tools** (`bench/tools.js`), grouped as a statistics package groups them. Describe: summary statistics by group, frequency and two-way tables, correlation matrix, z-scores and percentiles. Graph: histogram (with normal curve), box plot, dot plot, scatter (with fit), bar, pie, line, normal Q–Q. Distributions: a probability calculator for normal, t, chi-square, F, binomial, Poisson and uniform, with draggable cutoffs. Tests: one mean (t, or z with σ), one proportion, two means (Welch or pooled), paired t, two proportions, chi-square goodness of fit and independence, one-way ANOVA with Tukey's HSD, correlation. Tests that a textbook gives as summaries also take n, x̄ and s. Regression: simple and multiple, with coefficient tests, R² and adjusted R², F, residual plot, and confidence and prediction intervals at a point. Simulate and plan: sampling distributions and the bootstrap, confidence-interval coverage, sample size.
- **Every result** redraws as the options change, and shows its Python (scipy, statsmodels, pandas, matplotlib), runnable on the table; its spreadsheet formulas, with the table's real ranges; and the formula. A result can be pinned to a results log kept between visits.
- **Python workspace:** pandas on the same table; a changed `df` can be made the table, so a computed column is available to every tool.
- **Spreadsheet Lab:** "Open in Spreadsheet Lab" puts the table on a new sheet with the open tool's formulas beside it (`bench/handoff.js`; the Spreadsheet Lab reads it on `?from=statistics-bench`).
- **Checks:** `bench/bench.test.js` compares every distribution, test, interval, ANOVA, Tukey and regression with scipy and statsmodels in Pyodide; `bench/tools.test.js` runs every tool on every data set and runs the Python it shows; `bench/sheet.test.js` calculates every spreadsheet formula in the Spreadsheet Lab's engine and compares the main ones with the bench.

A learning path, "Statistics with real data" (`src/paths/catalog/statistics-with-data.js`), runs through the Applied Statistics course, this lab, the Spreadsheet Lab and Data Science Studio.

**Not yet in the bench** (add when a learner needs them): nonparametric tests (sign, Wilcoxon, Mann–Whitney, Kruskal–Wallis), normality tests (Shapiro–Wilk), two-way ANOVA, logistic regression, categorical predictors in regression, power calculations.

## Handoff

Start a session by reading this file, then `src/labs/statistics-lab/curriculum.js`. Update the status columns before stopping.

**Next (2026-12-23): module 2, Probability and distributions.** It covers course sections 1.14–1.19 and 2.1–2.7. Use one lesson of `lessons/describe.js` (stat-spread is the fullest) as the pattern for every field. Add `lessons/probability.js` and `lessons/probabilityTurns.js`, a playground file `playgrounds/probability.jsx` registered in `PLAYGROUNDS` (index.jsx), and the module's `lessons` in `curriculum.js` in place of `planned`. Playground ideas: a two-dice or deck sampler for the rules; a two-way table for conditional probability and Bayes (a defect-test example works well: base rates fool people); a distribution explorer with parameter sliders and a shaded tail area for the normal, t, chi-square and F distributions. Extend the "learn once" test in `challenges.test.js` and the exercise test in `YourTurn.test.jsx` to module 2, and add any new symbols (P(A), P(A | B), σ, z) to `SymbolGuide`. Check the module in a browser in both themes before pushing.
