# Statistics Lab: plan and status

A companion lab for an applied statistics course taught with Python (pandas, matplotlib, and later SciPy and statsmodels). It goes deeper than a course's fill-in-the-blank exercises. Every idea is something the learner can see, drag and break, and run as real Python, with the formula beside it.

The lab lives in `src/labs/statistics-lab/`. Route: `#/lab/statistics-lab`.

## Rules for this lab

- **Model:** the Linear Algebra Lab's layout. A sidebar curriculum with progress; per-lesson tabs (Learn & run, Playground, Practice); a quick check in each lesson.
- **Theme:** colours come only from the app's `--app-*` tokens (charts use `--app-chart-*`), so the lab follows the learner's theme. The Database Design Lab's look is not a model.
- **Data:** the lab's own data, never a course's assignment data. The built-in data set is a made-up fleet of 32 electric bikes. It has the same shape of problem as classic car data (power against range), so every skill transfers, but no answer can be copied into an assignment.
- **History:** where it helps intuition, say who found an idea and why (Bessel's correction, Galton and Pearson's correlation, Tukey's box plot).
- **Python is the truth:** each statistic the playground computes in JavaScript is tested against pandas and NumPy, with the same conventions (`ddof=1` by default in pandas, linear quartile interpolation, NumPy's bin edges). Every Python challenge's solution passes its checks, and its starter fails them, in Pyodide (`statistics-lab/challenges.test.js`).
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

## Handoff

Start a session by reading this file, then `src/labs/statistics-lab/curriculum.js`. Update the status columns before stopping.
