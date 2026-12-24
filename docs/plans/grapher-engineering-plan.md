# Grapher Lab, Phase E: all the maths an engineer uses

Status: **planned, on hold** (2026-12-24). The owner parked it: no learner has reached Module 45 yet. It is listed as coming next on the About page and at the end of the lab's step list. Builds on [grapher-discrete-plan.md](grapher-discrete-plan.md) (45 modules, 387 steps). Everything here comes after Module 45, as a bonus: a learner can stop at 45 and move on to the Statistics Lab. Progress: the status table at the end.

## What the owner asked for

"Make it the one lab where you learn and master all of maths for engineering, by building tools that you use to solve maths problems." The learner learns best by building a tool and then using it on problems, not by solving problems for their own sake. So the Grapher should end up doing everything the app's other maths tools do, in one calculator powered by the learner's own code. "I want to build the tool the Statistics Lab uses." Connect it to the existing Spreadsheet Lab: the spreadsheet is already built, so the lesson is how two tools share data, and the spreadsheet functions are taught alongside the maths. A machine-learning lab follows later; its shape is not decided, and Part M only lays the maths for it.

The other tools are not retired. The Statistics Lab and Workbench stay as they are; this phase builds the engine that could do their work, so the learner knows how every number they produce is made.

## Rules (unchanged from the rest of the lab)

3–15 lines a step; why → maths → predict → type → try → check; every new line explained (the test enforces it); checks pass on the reference and fail before the step; a picture or widget for every step that draws something; worked solutions for every problem; review generators. The learner's engine does the maths: no statistics library, no FFT library.

## Coverage

### Part S: the statistics engine (Modules 46–54)

Lists of data and the TI-Nspire's *Data & Statistics* page, built by the learner, then used for the content of a first applied statistics course (the Statistics Lab's Modules 1–6).

| Module | Topic | The learner builds | Ties back to |
|---|---|---|---|
| 46 | Lists of data | lists as a calculator value (`L1 := {1, 2, 3}`, element-wise arithmetic, `L1[2]`, `sortA`, `seq`); page **1.9 Lists**: columns of data the calculator can use, typed or pasted; reading pasted CSV by hand (quotes, commas inside fields, headers, missing values) into named lists | the tokenizer (2) |
| 47 | Describing data | mean, median, mode, quartiles (and why different tools disagree on them), range, IQR, variance and standard deviation, with n − 1 explained; a one-pass (Welford) variance and why the textbook formula loses digits; `oneVar` like the Nspire | summation (16), floating-point error |
| 48 | Pictures of data | page **1.10 Data & Statistics**: dot plot, histogram (and how bin width changes the story), box plot with outliers, scatter plot, all drawn by the learner's own plotting code; click a column on the Lists page to plot it | the Graphs page's drawing (5–8) |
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

### Part X: connecting to other tools (Modules 65–66), last of all

Added only after all the maths above is in. By then the learner has a full maths and statistics engine, and this part teaches how to make it talk to other software.

**Before Module 65 (agent work): give the Spreadsheet Lab a real API.** Today the Spreadsheet Lab has a solid engine (`engine/workbook.js` with smart recalculation, `engine/csv.js`, `engine/xlsx.js`) but no interface for other labs. The one link is ad hoc: the Statistics Lab's Data Bench writes a blob to `localStorage` (`statistics-lab/bench/handoff.js`) and `SpreadsheetLab.jsx` reads it in `openBenchHandoff`. Add a small, documented API module to the Spreadsheet Lab (like the Requirements and Schema Studios' `interop.js`): list the saved sheets, read a range as rows, write rows to a new or named sheet, and open the lab on a sheet, each call with a stated input, output and error, and tests. Move the Data Bench handoff onto it so there is one way in, and re-run the Spreadsheet Lab and Statistics Lab tests. The Spreadsheet Lab is not rebuilt.

| Module | Topic | The learner builds |
|---|---|---|
| 65 | The Spreadsheet Lab link | calls the Spreadsheet Lab's API from the Grapher: a sheet's range becomes lists on page 1.9, results go back to a sheet; what an API is (a contract: names, inputs, outputs, errors) and what breaks when two tools disagree on a format. Each statistics function the learner built names its Excel equivalent (`AVERAGE`, `STDEV.S`, `QUARTILE.INC`, `LINEST`, `NORM.DIST`, `T.TEST`) and how Excel's version differs, if it does; a problem set computes the same answers in both labs and explains any difference |
| 66 | Talking to other tools through APIs | the same lesson one step further out each time (below) |

| Rung | What the learner does | What it teaches |
|---|---|---|
| 1 | Writes a CSV and a report file by hand | a file format is an API without a server; the Spreadsheet Lab's `xlsx.js` shows that a `.xlsx` (and a Word `.docx`) is a zip of XML files |
| 2 | Reads a Google Sheet published to the web with `fetch` | HTTP, URLs, status codes, asynchronous code, CORS; no key needed for a published sheet |
| 3 | Writes to a Google Sheet or Doc with the Google Sheets and Docs APIs | sign-in with OAuth, scopes, API keys and why they never go in public code, rate limits |
| 4 | The same with Word through Microsoft Graph | two providers, one shape: request, authorise, send, handle errors |

Rungs 3 and 4 need the learner's own Google or Microsoft developer account and credentials; the lesson walks through creating them, and the public app never holds a key. Decide before writing it whether these run in the browser or only in the desktop app.

## The calculator gains

Pages 1.9 Lists and 1.10 Data & Statistics; later a Spectrum page (57). Commands: `mean`, `median`, `stdev`, `oneVar`, `twoVar`, `normCdf`, `invNorm`, `tCdf`, `chi2Cdf`, `binomPdf`, `poissPdf`, `tTest`, `zInterval`, `tInterval`, `linReg`, `fft`, `laplace`, `spline`. Help topics with loadable examples, problems with worked solutions, review generators, as in every phase.

## Order of work

| Phase | Content | Status |
|---|---|---|
| E1 | Module 46 (lists of data) | Planned |
| E2 | Modules 47–48 | Planned |
| E3 | Modules 49–50 | Planned |
| E4 | Modules 51–52 | Planned |
| E5 | Modules 53–54 | Planned |
| E6 | Part S commands, help topics, problems, solutions, generators | Planned |
| E7 | Modules 55–58 | Planned |
| E8 | Modules 59–61 | Planned |
| E9 | Modules 62–64 | Planned |
| E10 | Last: the Spreadsheet Lab API module, Data Bench handoff moved onto it | Planned |
| E11 | Module 65 (the Spreadsheet Lab link) | Planned |
| E12 | Module 66 (APIs: files, Google, Microsoft) | Planned |
| E13 | Whole-lab review: tests, both themes, two window sizes, keyboard, a real browser walk | Planned |

Push each phase when its tests pass, as with Phases P and D.
