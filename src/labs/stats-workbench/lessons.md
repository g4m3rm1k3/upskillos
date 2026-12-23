## What this workbench is for

Minitab and JMP are the two programs engineers, scientists and analysts reach for when a spreadsheet stops being enough. Both start from the same thing: **one table of data**, one row per thing measured (a part, a patient, a day) and one column per thing recorded about it. Every analysis reads that table.

This workbench works the same way. The table is on the left. Each analysis opens as a window on the right, and **every window is linked to the table and to every other window**:

- **Select rows anywhere** and every view shows them. You can click a bar, click a point, drag a box round some points, or click row numbers in the table.
- **Exclude rows** and every analysis recalculates without them.

That linking is what JMP is famous for. It turns statistics from "run a test, read a number" into exploring: you see a few odd points, select them, and the table and every other graph show you who they are.

**What it can do so far:**

- **Distribution** shows one column's shape, centre and spread.
- **Fit Y by X** analyses one column against another, choosing regression, group comparison or a contingency table by the kinds of the two columns.
- **Every tool of the Data Bench** is under *Data Bench tools*: summaries, graphs, probability distributions, tests, regression, sample size and simulation.

Quality tools, designed experiments and more come in later parts. The **Explain** button in the top bar adds a plain reading of each result. Every window also shows **the same analysis in Python**, so you can repeat it anywhere.

The lessons use one data set, **Moulded caps**. It holds 144 plastic caps from three moulding machines, each with four mould cavities, over day and night shifts. Each cap has its weight, its diameter, the machine settings when it was made, and whether it had a defect. Something in it is worth finding.

<!-- try: data=caps open=distribution col=weight_g -->

## Rows, columns, and what kind each column is

Before any analysis, look at the columns. Each column header has a small tag:

- **#, continuous:** numbers where in-between values make sense and arithmetic means something. Examples are a weight of 4.235 g and a temperature of 231.6 °C.
- **Aa, nominal:** categories. Machine M1, M2 or M3; shift Day or Night; defect "none" or "short shot".

The kind of a column decides which analysis is right, exactly as it does in JMP (which calls it the *modeling type*). An average of machine names means nothing. A bar chart of 144 different weights shows nothing. You will see the kind choose the analysis in Fit Y by X.

A column can be numbers and still be a category. **Cavity** is 1, 2, 3 or 4, but those are four places in the mould, not amounts: cavity 4 is not "twice" cavity 2. The workbench calls any column of numbers continuous. When the numbers are really labels, Fit Y by X has a **Treat X as categories** box.

**Working in the table:**

- Click a row number to select that row. Shift-click selects a range; Ctrl-click (⌘ on a Mac) adds or removes one row.
- **Alt-click a cell** to select every row with that value. Alt-click "M3" in the machine column to select all of M3's caps.
- Double-click a cell to change it. Undo (Ctrl+Z) takes any change back.
- Missing values show as a faint dot. Analyses skip them.

<!-- try: data=caps open=table -->

## One column: Distribution

**Distribution** answers the first question to ask of any measurement: *what values does it take?* Open it on `weight_g`.

- **The histogram** groups the values into bins and draws how many fall in each. Its shape is the first thing to look at: one hump or two, symmetric or with a long tail, any values far out on their own.
- **The box plot** under it summarises the same values in five numbers:
  - the box runs from the first quartile (25% of values below it) to the third (75% below);
  - the line inside the box is the median;
  - the whiskers reach the last values within 1.5 box-lengths of the box;
  - anything beyond that is drawn as a separate point, a possible outlier;
  - the orange diamond is the mean.
- **The table beside them** gives the numbers: n, mean, standard deviation, the confidence interval for the mean, quartiles, skewness and the Anderson-Darling normality test.

For the caps, the mean weight is **4.235 g** and the standard deviation **0.0814 g**. The middle half of the caps weigh between 4.176 and 4.289 g.

The **95% confidence interval for the mean** is 4.222 to 4.248 g. That is not where 95% of caps fall; it is where the *average* of the whole process plausibly lies, judging from these 144. With more caps it would narrow, because the uncertainty of a mean shrinks with √n.

Now the interesting part. The Anderson-Darling test says these weights are **unlikely to come from a normal distribution** (p = 0.0005), and the skewness is positive (0.41). The histogram has a heavier right side. Weight from one steady process is usually close to normal, so a shape like this is often a sign that **two or more different processes have been mixed together**. The next lesson finds them.

<!-- try: data=caps open=distribution col=weight_g -->

## Selecting rows: where do these caps sit?

The weights look like a mixture. A mixture of what? Here linked selection does what a test cannot.

1. Keep the Distribution of `weight_g` open.
2. Open a second Distribution and pick the column `machine`. You get a bar for each machine, 48 caps each.
3. **Click the M3 bar.** M3's 48 caps are now selected. In the weight histogram, the selected share of each bar is drawn in the accent colour, and the M3 caps pile up on the right, heavy side. In the table, their rows are highlighted.
4. Click M1, then M2: their caps sit on the left.

So the "non-normal" weights are two groups: M1 and M2 around 4.19 g, and M3 about 0.13 g heavier. Each machine's weights on their own pass the normality test: open a Distribution of `weight_g` with only one machine's rows in use (the lesson on leaving rows out shows how) and Anderson-Darling gives p = 0.17 for M1, 0.91 for M2 and 0.14 for M3. A normality test cannot tell you *why* data are not normal. Looking at subgroups often can.

Selections combine. **Shift-click** adds to the selection and **Ctrl-click** toggles. **Esc** or the eraser button clears it, and the invert button selects everything not selected. The count in the top bar always says how many rows are selected.

<!-- try: data=caps open=distribution col=machine -->

## Fit Y by X: the analysis follows the columns

**Fit Y by X** takes two columns, a **Y** (the response, the thing you want to explain) and an **X** (the factor that might explain it). It picks the analysis from their kinds, as JMP does:

| Y | X | Analysis | What it asks |
|---|---|---|---|
| continuous | continuous | **Bivariate:** scatter and regression line | Does Y go up or down with X, and by how much? |
| continuous | nominal | **Oneway:** points by group, t test or ANOVA | Do the groups have different averages? |
| nominal | nominal | **Contingency:** mosaic, chi-square | Does the split of Y differ between the groups? |
| nominal | continuous | **Logistic** (a later part) | Does the chance of an outcome change with X? |

You never pick "t test" or "ANOVA" from a menu. You say what you want to explain and by what, and the right test follows. Change either column and the window changes analysis.

**In every Fit Y by X picture you can select:**

- click a point to select its row;
- **drag a box round several points** to select them all;
- click a tile of the mosaic to select its rows.

The selection shows in every other window, exactly as in Distribution.

<!-- try: data=caps open=fit y=weight_g x=machine -->

## Comparing groups: oneway, t test and ANOVA

Open Fit Y by X with Y = `weight_g` and X = `machine`. Each machine's caps are drawn as a column of points, spread sideways a little so they do not hide one another. The green **diamond** spans each group's 95% confidence interval for its mean, and the line across it is the mean.

**Two groups** get a **t test**. Its question: is the difference between the two means bigger than chance would produce? The workbench uses Welch's version, which does not assume both groups have the same spread.

**Three or more groups** get a **one-way ANOVA** (analysis of variance). It compares the variation *between* the group means with the variation *within* the groups. If the means differ by much more than points differ inside a group, F is large and p is small.

For the caps:

- **F = 90.9, p below 0.0001.** At least one machine's mean differs.
- **η² = 0.56:** the machine accounts for about 56% of all the variation in weight.

ANOVA says *some* mean differs, not *which*. **Tukey's comparisons** answer that while allowing for making several comparisons at once. They find that M3 differs from M1 and from M2, and that M1 and M2 do not clearly differ from each other. M3 averages **4.321 g**; M1, the lightest, averages **4.187 g**.

A small p means the difference is real, not that it is large or that it matters. Whether 0.13 g matters is an engineering question: is it inside the weight specification, and what does the extra plastic cost?

<!-- try: data=caps open=fit y=weight_g x=machine -->

## Two numbers: regression, and a warning about cause

Why is M3 heavy? The table also records the machine settings. Open Fit Y by X with Y = `weight_g` and X = `hold_pressure_bar` (how hard the machine packs plastic into the mould).

Both columns are continuous, so the window shows a **scatter** with a **least-squares line**: the straight line that makes the squared vertical distances from the points as small as possible. The shaded band is the 95% confidence interval for the line itself, the range where the *average* weight at each pressure plausibly lies.

For the caps:

- **The line:** weight = 3.06 + 0.0206 × pressure. Each extra bar of hold pressure goes with about **0.021 g** more weight (95% interval 0.018 to 0.023).
- **Strength:** r = 0.79 and R² = 0.63, so pressure accounts for 63% of the variation in weight. That is more than the machine's 56%.

Now **select M3's caps**: Alt-click "M3" in the machine column, or click its bar in a Distribution of `machine`. They sit at the **right-hand end of the same line**. M3 runs at about 61 bar of hold pressure; M1 and M2 run at about 55. Fit the line on M3's caps alone (exclude the others) and its slope is 0.015; on M1 and M2 alone it is 0.016. The two are the same within their uncertainty.

So the evidence points to the *pressure setting*, not the machine itself: M3 is heavy because it is set to pack harder. This is called **confounding**. Machine and pressure travel together in this data, so a comparison of machines cannot tell them apart. Looking inside each group separates them.

Even so, this is observed data. The way to *prove* that pressure causes weight is to set the pressure yourself, on one machine, and measure. That is a **designed experiment**, which a later part of the workbench teaches.

<!-- try: data=caps open=fit y=weight_g x=hold_pressure_bar -->

## Categories against categories: contingency

Short shots are caps where the mould did not fill. Are they commoner on one shift? Open Fit Y by X with Y = `defect` and X = `shift`. Both are categories, so the window draws a **mosaic** and a table of counts.

In a mosaic, each column is one level of X, as wide as its share of the rows. Each column is split by Y. If defects had nothing to do with shift, both columns would split the same way.

For the caps:

- **Day shift:** 4.2% of caps were short shots.
- **Night shift:** 16.7%.
- **Chi-square test:** χ² = 6.03, p = 0.014. A gap this big would happen by chance only about 1 time in 70, if shift made no difference.

Try X = `machine` instead: χ² = 1.34, p = 0.51. The defect rate does not clearly differ between machines. So the night shift is where to look, not a machine.

Two cautions:

- **Expected counts.** The chi-square approximation needs every *expected* count to be about 5 or more. With few defects that can fail, and the workbench says so when it does.
- **A finding is a question.** Like the pressure result, this is a place to go and look: what differs at night (staffing, temperature, start-ups after breaks)? It is not yet an answer.

<!-- try: data=caps open=fit y=defect x=shift -->

## Leaving rows out, honestly

Sometimes rows should not be in an analysis:

- a measurement typed wrong;
- a part made during a machine trial;
- a sample from another population.

**Exclude** them: select the rows, then press **Exclude** in the top bar. They stay in the table, greyed out with ⊘, and every window recalculates without them. **Include all** brings them back, and undo works too.

Excluding is also how you look *inside* a group, as in the regression lesson. Select M3, invert the selection, exclude, and every window now describes M3 alone.

The rule that keeps this honest: **exclude for a reason you could defend to someone else, and say what you excluded.** Leaving out points because they spoil a nice result is the easiest way to fool yourself. An outlier is a question to ask (*what happened to this part?*), not an error to delete. When you report a result, report how many rows it used. The table's footer and the top bar always show the counts.

<!-- try: data=caps open=distribution col=diameter_mm -->

## Your own data, the spreadsheet, and Python

**Bring data in:**

- **Open CSV** reads a file saved from Excel, a database or a measuring machine. The first row must be the column names.
- **Paste** takes cells copied straight from a spreadsheet.
- The data-set menu holds the caps and the Data Bench's teaching sets.

**Take it out:**

- **To spreadsheet** opens the rows in use in the Spreadsheet Lab, on a new sheet, ready for formulas and charts. Excluded rows stay behind.
- **Save CSV** writes the whole table.

**Every Data Bench tool** works here, under *Data Bench tools*, on the same table and the same row states. That includes:

- summary statistics by group;
- probability distributions and their areas;
- one- and two-sample tests, paired tests and proportions;
- regression with predictions;
- sample-size planning and simulation.

Each tool shows its Python and, where it has them, the matching spreadsheet formulas.

**The same in Python**, under each window, is real code: pandas to read the table, SciPy and statsmodels to compute. Run it on the table saved as `data.csv` and you get the same numbers. The statistics underneath are the Data Bench's and the Quality Lab's, which are checked against those libraries in their tests.

**Coming in later parts of the workbench:**

- quality tools, shared with the Quality Lab;
- designed experiments with a prediction profiler;
- gauge studies;
- multiple regression and response surfaces.

<!-- try: data=caps open=tool tool=summary -->
