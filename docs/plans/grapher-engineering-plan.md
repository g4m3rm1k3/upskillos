# Grapher Lab, Phase E: all the maths an engineer uses

Status: **planned** (2026-12-24). Builds on [grapher-discrete-plan.md](grapher-discrete-plan.md) (45 modules, 387 steps). Everything here comes after Module 45, as a bonus: a learner can stop at 45 and move on to the Statistics Lab. Progress: the status table at the end.

## What the owner asked for

"Make it the one lab where you learn and master all of maths for engineering, by building tools that you use to solve maths problems." The learner learns best by building a tool and then using it on problems, not by solving problems for their own sake. So the Grapher should end up doing everything the app's other maths tools do, in one calculator powered by the learner's own code. "I want to build the tool the Statistics Lab uses." Connect it to the existing Spreadsheet Lab: the spreadsheet is already built, so the lesson is how two tools share data, and the spreadsheet functions are taught alongside the maths. A machine-learning lab follows later; its shape is not decided, and Part M only lays the maths for it.

The other tools are not retired. The Statistics Lab and Workbench stay as they are; this phase builds the engine that could do their work, so the learner knows how every number they produce is made.

## Rules (unchanged from the rest of the lab)

3–15 lines a step; why → maths → predict → type → try → check; every new line explained (the test enforces it); checks pass on the reference and fail before the step; a picture or widget for every step that draws something; worked solutions for every problem; review generators. The learner's engine does the maths: no statistics library, no FFT library.

## Coverage

### Part S: the statistics engine (Modules 46–54)

Lists of data, the link to the Spreadsheet Lab, and the TI-Nspire's *Data & Statistics* page, built by the learner, then used for the content of a first applied statistics course (the Statistics Lab's Modules 1–6).

| Module | Topic | The learner builds | Ties back to |
|---|---|---|---|
| 46 | Lists and the link to the spreadsheet | lists as a calculator value (`L1 := {1, 2, 3}`, element-wise arithmetic, `L1[2]`); reading CSV by hand (quotes, commas inside fields, headers, missing values) into named lists; page **1.9 Lists**: columns of data the calculator can use; opening a sheet from the Spreadsheet Lab and sending results back to it, in the format that lab already uses; how two tools agree on a data format and what breaks when they don't | the tokenizer (2); the Spreadsheet Lab |
| 47 | Describing data | mean, median, mode, quartiles (and why spreadsheets disagree on them), range, IQR, variance and standard deviation, with n − 1 explained; a one-pass (Welford) variance and why the textbook formula loses digits; `oneVar` like the Nspire | summation (16), floating-point error |
| 48 | Pictures of data | page **1.10 Data & Statistics**: dot plot, histogram (and how bin width changes the story), box plot with outliers, scatter plot, all drawn by the learner's own plotting code; click a column on the spreadsheet to plot it | the Graphs page's drawing (5–8) |
| 49 | Continuous distributions | density and area: the uniform, normal and exponential densities, their CDFs as integrals the learner's `integral` computes, `erf` from its Taylor series, the inverse CDF by Newton's method, shaded tail areas on the Graphs page | Simpson's rule (14), Taylor series (17), Newton (10), discrete probability (43) |
| 50 | Simulation | a seeded random-number generator and its period, sampling from any distribution by the inverse CDF, Monte Carlo areas and errors, the law of large numbers and the central limit theorem watched as histograms fill | `noise` (22), the Simulation page (36) |
| 51 | Estimation | sampling distributions, standard error, confidence intervals for a mean and a proportion, the gamma function and the t distribution built from it, what "95% confident" means, shown by simulating 100 intervals | `integral`, Module 50 |
| 52 | Hypothesis tests | null and alternative, test statistics, p-values as tail areas, Type I and II errors and power by simulation, one- and two-sample t tests (Welch and pooled, paired), two proportions, chi-square goodness of fit and independence | Modules 49–51 |
| 53 | Regression, done properly | covariance and correlation, least squares by the normal equations with the learner's matrix code, r² and adjusted r², residual plots and what a pattern in them means, multiple regression, confidence versus prediction intervals | least squares (24), `solve`/`inv` (19–21) |
| 54 | ANOVA and resampling | one-way ANOVA as splitting variance, the F distribution, Tukey's comparisons, the bootstrap and the permutation test as the simulation-first route to the same answers | Modules 50–53 |

### Part N: numerical and engineering maths (Modules 55–61)

| Module | Topic | The learner builds | Ties back to |
|---|---|---|---|
| 55 | Numbers a computer can hold | floating point, machine epsilon, cancellation, conditioning of a problem versus stability of an algorithm, an ill-conditioned matrix shown by its effect | everything that has computed so far |
| 56 | Interpolation and splines | the Lagrange and Newton forms, Runge's wiggle, Chebyshev points, cubic splines by a tridiagonal solve, a spline tool on the Graphs page | linear systems (19–21) |
| 57 | Fourier and signals | the DFT from the Fourier coefficients already built, the FFT by divide and conquer, a spectrum page, aliasing and sampling rate, filtering a noisy signal | Fourier coefficients, complex numbers, recurrences (44) |
| 58 | Laplace transforms | the transform as an integral, a table derived not memorised, solving circuit and spring ODEs by algebra, transfer functions, poles and stability drawn in the complex plane | ODEs (30–33), partial fractions, `croots` (37) |
| 59 | Partial differential equations | the heat and wave equations by finite differences, stability conditions found by experiment then explained, Laplace's equation for a steady temperature plate shown as a 3D surface | 3D Graphs, the Simulation page |
| 60 | Optimisation | Newton's method in many variables, constraints with Lagrange multipliers, linear programming by the simplex method drawn on its feasible region | gradient descent, the Hessian, Lagrange multipliers |
| 61 | Phasors and AC circuits | complex impedance, phasor diagrams, resonance, Bode plots from the transfer function | complex numbers, Module 58 |

### Part M: the bridge to machine learning (Modules 62–64)

Only the maths; the ML lab itself is a later decision.

| Module | Topic | The learner builds |
|---|---|---|
| 62 | Likelihood | maximum likelihood estimation, log-likelihood, why least squares is MLE for normal errors |
| 63 | Information | entropy, cross-entropy, KL divergence, why classifiers minimise cross-entropy |
| 64 | Automatic differentiation | a reverse-mode autodiff on the learner's expression trees, checked against their symbolic `d` and `nDeriv`; backpropagation through a tiny network |

## Connecting the Spreadsheet Lab

The Spreadsheet Lab already exists (`src/labs/spreadsheet-lab/`); nothing here rebuilds it. The work is the connection:

- Data moves both ways: a range from a sheet becomes lists on the Grapher's 1.9 Lists page, and a list or a table of results goes back to a sheet. Before Module 46 is built, read the Spreadsheet Lab's engine and datasets (`engine/`, `datasets/`) and use the format it already reads and writes; how the two labs hand data over (a shared helper outside both, like the Requirements and Schema Studios' interop) is decided then.
- Each statistics function the learner builds (`mean`, `stdev`, quartiles, `linReg`, `normCdf`, `tTest`…) names its Excel equivalent (`AVERAGE`, `STDEV.S`, `QUARTILE.INC`, `LINEST`, `NORM.DIST`, `T.TEST`) and says how Excel's version differs, if it does (quartile methods, `STDEV.S` versus `STDEV.P`). A problem set has the learner compute the same answer in both labs and explain any difference.

### The Spreadsheet Lab needs a real API first (agent work, before E1)

Today the Spreadsheet Lab has a solid engine (`engine/workbook.js` with smart recalculation, `engine/csv.js`, `engine/xlsx.js`) but no interface for other labs. The one link is ad hoc: the Statistics Lab's Data Bench writes a blob to `localStorage` (`statistics-lab/bench/handoff.js`) and `SpreadsheetLab.jsx` reads it in `openBenchHandoff`. Before Module 46:

- Add a small, documented API module to the Spreadsheet Lab (like the Requirements and Schema Studios' `interop.js`): list the saved sheets, read a range as rows, write rows to a new or named sheet, and open the lab on a sheet. Each call has a stated input, output and error, and tests.
- Move the Data Bench handoff onto it, so there is one way in, and re-run the Spreadsheet Lab and Statistics Lab tests.
- The learner never sees the inside of it, only the calls: Module 46 teaches what an API is by using this one.

### Module 65: talking to other tools through APIs (bonus)

The same lesson, one step further out each time. The learner's calculator sends its data and results somewhere else, and they learn what changes when the other side is not their own code.

| Rung | What the learner does | What it teaches |
|---|---|---|
| 1 | Calls the Spreadsheet Lab's API from the Grapher (Module 46) | an API is a contract: names, inputs, outputs, errors |
| 2 | Writes a CSV and a report file by hand | a file format is an API without a server; the Spreadsheet Lab's `xlsx.js` shows that a `.xlsx` (and a Word `.docx`) is a zip of XML files |
| 3 | Reads a Google Sheet published to the web with `fetch` | HTTP, URLs, status codes, asynchronous code, CORS; no key needed for a published sheet |
| 4 | Writes to a Google Sheet or Doc with the Google Sheets and Docs APIs | sign-in with OAuth, scopes, API keys and why they never go in public code, rate limits |
| 5 | The same with Word through Microsoft Graph | two providers, one shape: request, authorise, send, handle errors |

Rungs 4 and 5 need the learner's own Google or Microsoft developer account and credentials; the lesson walks through creating them, and the public app never holds a key. Decide before writing it whether these run in the browser or only in the desktop app.

## The calculator gains

Pages 1.9 Lists and 1.10 Data & Statistics; later a Spectrum page (57). Commands: `mean`, `median`, `stdev`, `oneVar`, `twoVar`, `normCdf`, `invNorm`, `tCdf`, `chi2Cdf`, `binomPdf`, `poissPdf`, `tTest`, `zInterval`, `tInterval`, `linReg`, `fft`, `laplace`, `spline`. Help topics with loadable examples, problems with worked solutions, review generators, as in every phase.

## Order of work

| Phase | Content | Status |
|---|---|---|
| E0 | Spreadsheet Lab API module; Data Bench handoff moved onto it | Planned |
| E1 | Module 46 (lists and the Spreadsheet Lab link) | Planned |
| E2 | Modules 47–48 | Planned |
| E3 | Modules 49–50 | Planned |
| E4 | Modules 51–52 | Planned |
| E5 | Modules 53–54 | Planned |
| E6 | Part S commands, help topics, problems, solutions, generators; Spreadsheet Lab CSV round trip | Planned |
| E7 | Modules 55–58 | Planned |
| E8 | Modules 59–61 | Planned |
| E9 | Modules 62–64 | Planned |
| E9b | Module 65 (APIs: files, Google, Microsoft) | Planned |
| E10 | Whole-lab review: tests, both themes, two window sizes, keyboard, a real browser walk | Planned |

Push each phase when its tests pass, as with Phases P and D.
