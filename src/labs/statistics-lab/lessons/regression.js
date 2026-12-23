// Module 5, "Regression". The same shape as modules 1 to 4: why it matters, a reading in plain words,
// history, the symbols, a pencil example, a shop-floor use, the link to machine learning, a worked
// Python example, a playground with "predict, then break it" tasks, a Python challenge checked in
// Pyodide, and a quick check. The course's modules 5 to 7 (regression) are this lab's module 5; the
// section numbers in `course` have not been checked against the syllabus.
//
// Every module so far asked about one variable at a time, or compared groups. Regression asks how one
// number moves with another: how cure time falls as the oven gets hotter, how far a bike goes per watt-
// hour. The first lesson fits the line; the second asks how sure we are of it; the third checks whether
// a line was the right shape at all; the fourth uses several predictors at once.

const M = 'Regression'

export const regressionLessons = [
  {
    id: 'stat-least-squares', module: M, title: 'Fitting a line: least squares, r and R²', minutes: 30, playground: 'fitline',
    course: '5.1',
    why: { title: 'Turn a cloud of points into a rule you can use', story: 'Hotter ovens cure faster; bigger batteries go further. A scatter plot shows that, but a decision needs a number: how many minutes does each extra 10 °C save? The least-squares line is the one rule every package draws through a scatter, and its slope is that number. R² then says how much of the variation the line explains, and how much is left over.' },
    objective: 'Fit a least-squares line by hand and in Python, read its slope and intercept in the data\'s units, and explain residuals, r and R².',
    prose: [
      'A **regression line** predicts y from x: **ŷ = b₀ + b₁x**. The hat on ŷ ("y-hat") marks a prediction. **b₁, the slope**, is how much y changes, on average, for one more unit of x. **b₀, the intercept**, is the prediction at x = 0, which only means something when x = 0 is a sensible value.',
      'Each point misses the line by a **residual**, **e = y − ŷ**: the actual value minus the predicted one. Positive means the point is above the line. Many lines could be drawn through a cloud; the **least-squares line** is the one with the smallest **sum of squared residuals, SSE**. Squaring makes every miss count as positive and punishes big misses most.',
      'Calculus gives the winner in two lines: **b₁ = Sxy ÷ Sxx**, where Sxx = Σ(x − x̄)² and Sxy = Σ(x − x̄)(y − ȳ); then **b₀ = ȳ − b₁x̄**. The second formula says the line always passes through the point of means (x̄, ȳ).',
      '**How good is the line?** Compare it with knowing nothing about x: predicting ȳ for every point misses by **SST = Σ(y − ȳ)²**, the total variation. The line leaves SSE. **R² = 1 − SSE ÷ SST** is the share of the variation the line explains: 0 means no better than the mean, 1 means every point is on the line.',
      '**r**, the correlation from module 1, measures how tightly the points hug a straight line, from −1 to 1. For a line with one x, **R² = r²**, and r has the sign of the slope. r = −0.9 and r = 0.9 are equally strong.',
      '**Cautions:** a line describes the data you have. Predicting outside the range of x (**extrapolation**) assumes the pattern carries on. And association is not cause: x and y can move together because something else drives both.',
    ],
    history: 'Adrien-Marie Legendre published the method of least squares in 1805 to fit comet orbits; Carl Friedrich Gauss said he had used it since 1795 and in 1809 showed why it is the best choice when errors are normal. The word "regression" came from Francis Galton in the 1880s: tall parents had children who were tall, but less extremely, so heights "regressed" towards the mean. Karl Pearson gave the correlation coefficient r its modern formula in 1896.',
    notation: [
      { tex: '\\hat y = b_0 + b_1 x', say: 'The fitted line: "y-hat equals b-nought plus b-one x". ŷ is the prediction, b₀ the intercept, b₁ the slope.' },
      { tex: 'e_i = y_i - \\hat y_i', say: 'The residual of point i: the actual value minus the line\'s prediction.' },
      { tex: 'b_1 = \\frac{S_{xy}}{S_{xx}} = \\frac{\\sum (x_i - \\bar x)(y_i - \\bar y)}{\\sum (x_i - \\bar x)^2}, \\quad b_0 = \\bar y - b_1 \\bar x', say: 'The least-squares slope and intercept. Sxy adds up the products of the deviations; Sxx the squared x deviations.' },
      { tex: 'SSE = \\sum e_i^2, \\quad SST = \\sum (y_i - \\bar y)^2', say: 'The squared misses left over by the line, and the total squared variation around the mean.' },
      { tex: 'R^2 = 1 - \\frac{SSE}{SST} = r^2', say: 'The share of the variation in y the line explains. With one x, it is r squared.' },
    ],
    procedure: ['Plot the points first: is a straight line a sensible shape?', 'Work out x̄ and ȳ, then each point\'s deviations x − x̄ and y − ȳ.', 'Sxx = sum of squared x deviations; Sxy = sum of the products of the deviations.', 'Slope b₁ = Sxy ÷ Sxx; intercept b₀ = ȳ − b₁x̄.', 'Residuals e = y − ŷ; SSE = Σe², SST = Σ(y − ȳ)², R² = 1 − SSE ÷ SST.'],
    byHand: {
      title: 'Does maintenance cut downtime?',
      work: `Five weeks on one machine: **x** = hours of planned maintenance, **y** = hours of unplanned downtime.
**x: 2, 4, 6, 8, 10** and **y: 14, 11, 9, 6, 5**. The means are x̄ = 30 ÷ 5 = **6** and ȳ = 45 ÷ 5 = **9**.

| x | y | x − x̄ | y − ȳ | (x − x̄)² | (x − x̄)(y − ȳ) | (y − ȳ)² |
|---:|---:|---:|---:|---:|---:|---:|
| 2 | 14 | −4 | 5 | 16 | −20 | 25 |
| 4 | 11 | −2 | 2 | 4 | −4 | 4 |
| 6 | 9 | 0 | 0 | 0 | 0 | 0 |
| 8 | 6 | 2 | −3 | 4 | −6 | 9 |
| 10 | 5 | 4 | −4 | 16 | −16 | 16 |
| **sum** | | | | **Sxx = 40** | **Sxy = −46** | **SST = 54** |

| Step | Working | Result |
|---|---|---:|
| slope b₁ | −46 ÷ 40 | **−1.15** |
| intercept b₀ | 9 − (−1.15 × 6) | **15.9** |
| fitted at x = 2, 4, 6, 8, 10 | 15.9 − 1.15x | 13.6, 11.3, 9.0, 6.7, 4.4 |
| residuals y − ŷ | | 0.4, −0.3, 0, −0.7, 0.6 |
| SSE | 0.16 + 0.09 + 0 + 0.49 + 0.36 | 1.1 |
| R² | 1 − 1.1 ÷ 54 | **0.980** |
| r | negative slope, so −√0.980 | **−0.990** |

**ŷ = 15.9 − 1.15x**: each extra hour of maintenance goes with about **1.15 fewer hours** of downtime, and the line explains 98% of the week-to-week variation. The residuals add up to 0, as they always do for a least-squares line with an intercept.`,
      code: `import numpy as np
from scipy import stats

x = np.array([2, 4, 6, 8, 10])
y = np.array([14, 11, 9, 6, 5])
sxx = ((x - x.mean()) ** 2).sum()                        # 40
sxy = ((x - x.mean()) * (y - y.mean())).sum()            # -46
b1 = sxy / sxx
b0 = y.mean() - b1 * x.mean()
resid = y - (b0 + b1 * x)
sse, sst = (resid ** 2).sum(), ((y - y.mean()) ** 2).sum()
r2 = 1 - sse / sst
print('b0', b0, ' b1', b1, ' SSE', round(sse, 3), ' R2', round(r2, 4))

fit = stats.linregress(x, y)                             # the one-call version
print('linregress:', round(fit.intercept, 4), round(fit.slope, 4), ' r', round(fit.rvalue, 4))`,
      expect: [
        { name: 'slope and intercept', expr: 'abs(b1 + 1.15) < 1e-12 and abs(b0 - 15.9) < 1e-12 and abs(fit.slope - b1) < 1e-12', message: '' },
        { name: 'SSE', expr: 'round(sse, 6) == 1.1', message: '' },
        { name: 'R2 and r', expr: 'round(r2, 3) == 0.980 and round(fit.rvalue, 3) == -0.990 and abs(fit.rvalue ** 2 - r2) < 1e-12', message: '' },
      ],
      after: '`stats.linregress` returns the slope, the intercept, r, and the slope\'s p-value (next lesson). `np.polyfit(x, y, 1)` gives the same slope and intercept, slope first.',
    },
    atWork: {
      title: 'How far does each watt-hour go?',
      story: `The fleet manager wants a rule for range from battery size. Fitting **range_km** on **battery_wh** for the 32 bikes gives:

**range ≈ 20.9 + 0.0432 × battery_wh**, with **R² = 0.441** (r = 0.664).

Each extra **100 Wh** of battery goes with about **4.3 km** more range, on average. A 700 Wh bike is predicted to go about 20.9 + 0.0432 × 700 ≈ **51 km**.

But R² = 0.44 says battery size explains less than half of the bike-to-bike variation in range. Something else matters a lot. (Lesson 4 adds motor power and weight, and R² jumps above 0.9.) The intercept, 20.9 km at 0 Wh, is not a real bike: there are no bikes near 0 Wh, so it only places the line.`,
      code: `import pandas as pd
from scipy import stats

df = pd.read_csv('ebikes.csv')
fit = stats.linregress(df['battery_wh'], df['range_km'])
print('range =', round(fit.intercept, 2), '+', round(fit.slope, 5), 'x battery_wh')
print('R2 =', round(fit.rvalue ** 2, 3), ' r =', round(fit.rvalue, 3))
print('predicted at 700 Wh:', round(fit.intercept + fit.slope * 700, 1), 'km')`,
      expect: [
        { name: 'line', expr: 'round(fit.intercept, 1) == 20.9 and round(fit.slope, 4) == 0.0432', message: '' },
        { name: 'R2 and r', expr: 'round(fit.rvalue ** 2, 3) == 0.441 and round(fit.rvalue, 3) == 0.664', message: '' },
        { name: 'prediction', expr: 'round(fit.intercept + fit.slope * 700) == 51', message: '' },
      ],
    },
    ml: `**Linear regression is the first machine-learning model**, and least squares is its training. The "loss" a model minimises, the **mean squared error**, is SSE ÷ n. Gradient descent, the method that trains neural networks, walks downhill on that same loss and arrives at exactly the least-squares line, just more slowly. R² is reported for regression models in scikit-learn (\`model.score\`), and residuals are the first thing to look at in **error analysis**: which examples does the model get most wrong, and is there a pattern?`,
    prediction: { question: 'You move one point far above the others, at the right-hand end of the data. What happens to the least-squares line?', answer: 'It tilts up towards that point. Squaring makes a big miss very costly, so the line bends to reduce it, and a point far out along x has the most leverage.' },
    demo: {
      code: `import numpy as np

x = np.array([2, 4, 6, 8, 10])
y = np.array([14, 11, 9, 6, 5])
b1, b0 = np.polyfit(x, y, 1)              # least squares, slope first
for slope in [-1.0, -1.15, -1.3]:          # three candidate lines through (6, 9)
    sse = ((y - (9 + slope * (x - 6))) ** 2).sum()
    print('slope', slope, ' SSE', round(sse, 2))
print('least squares:', round(b1, 3), round(b0, 3))`,
      explain: [
        { code: 'b1, b0 = np.polyfit(x, y, 1)              # least squares, slope first', meaning: 'polyfit fits a polynomial of degree 1, a straight line. It returns the highest power first: slope, then intercept.' },
        { code: "    sse = ((y - (9 + slope * (x - 6))) ** 2).sum()", meaning: 'Every candidate line goes through the point of means (6, 9). Only −1.15, the least-squares slope, gives the smallest SSE, 1.1.' },
      ],
    },
    tasks: [
      { id: 'ls-close', title: 'Beat the computer', predict: { q: 'Drag the line by eye. Can you get within 5% of the least-squares SSE?', options: ['Yes, with some care', 'No, only the formula can', 'Only if the line passes through two points'], answer: 0, why: 'SSE changes slowly near its minimum, a bowl with a flat bottom, so a careful eye gets close.' },
        task: 'Drag the two handles until **your line\'s SSE** is within **5%** of the least-squares SSE.', goal: s => s.ratio <= 1.05,
        done: 'Near the best line, SSE hardly changes: that flat bottom is why many lines look "about right", and why least squares picks exactly one.' },
      { id: 'ls-mean', title: 'The line that knows nothing', predict: { q: 'A flat line at ȳ ignores x completely. What will its SSE be?', options: ['SST, the total variation', '0', 'The same as least squares', 'Half of SST'], answer: 0, why: 'SST is defined as the squared misses around ȳ: exactly what a flat line at ȳ leaves.' },
        task: 'Put **both handles at ȳ = 33** minutes, so your line is flat at the mean.', goal: s => s.flatAtMean,
        done: 'Your SSE is now SST = 303. R² = 1 − SSE ÷ SST compares the least-squares line with this flat one: it removes 96.7% of these squared misses.' },
      { id: 'ls-outlier', title: 'One point can ruin it', predict: { q: 'How far must one batch be off to cut R² from 0.97 to below 0.5?', options: ['About 20 minutes or more, at an end of the data', 'About 2 minutes', 'No single point can'], answer: 0, why: 'Squared misses grow fast, and a point at the end of the x range tilts the whole line.' },
        task: 'Drag **one data point** until the least-squares line\'s **R² falls below 0.5**.', goal: s => s.moved > 0 && s.r2 < 0.5,
        done: 'One bad batch, perhaps a mistyped time, and the line no longer describes the other nine. Always plot before you trust R².' },
    ],
    challenge: {
      prompt: 'Spindle speed (rpm) and surface roughness (µm) for six test cuts are in `speed` and `rough`. With the formulas, not `polyfit` or `linregress`, store the least-squares slope in `b1`, the intercept in `b0`, the residuals in `resid`, and R² in `r2`.',
      starter: `import numpy as np

speed = np.array([800, 1000, 1200, 1400, 1600, 1800])
rough = np.array([3.4, 3.0, 2.7, 2.1, 1.9, 1.5])
b1 = b0 = None
resid = None
r2 = None`,
      solution: `import numpy as np

speed = np.array([800, 1000, 1200, 1400, 1600, 1800])
rough = np.array([3.4, 3.0, 2.7, 2.1, 1.9, 1.5])
dx, dy = speed - speed.mean(), rough - rough.mean()
b1 = (dx * dy).sum() / (dx ** 2).sum()
b0 = rough.mean() - b1 * speed.mean()
resid = rough - (b0 + b1 * speed)
r2 = 1 - (resid ** 2).sum() / (dy ** 2).sum()`,
      checks: [
        { name: 'b1 and b0', expr: 'abs(b1 - np.polyfit(speed, rough, 1)[0]) < 1e-12 and abs(b0 - np.polyfit(speed, rough, 1)[1]) < 1e-9', message: 'b₁ = Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)², then b₀ = ȳ − b₁x̄.' },
        { name: 'resid', expr: 'np.allclose(resid, rough - np.polyval(np.polyfit(speed, rough, 1), speed))', message: 'Residual = actual − predicted: rough − (b0 + b1 * speed).' },
        { name: 'r2', expr: 'abs(r2 - np.corrcoef(speed, rough)[0, 1] ** 2) < 1e-12', message: 'R² = 1 − SSE ÷ SST, with SST = Σ(y − ȳ)².' },
      ],
      hints: ['NumPy works on whole arrays: `speed - speed.mean()` is every deviation at once.', 'Sxy is `(dx * dy).sum()` and Sxx is `(dx ** 2).sum()`.', 'Check yourself: `resid.sum()` should be 0 (up to rounding).'],
      transfer: 'Compare `r2` with `np.corrcoef(speed, rough)[0, 1] ** 2`. Then predict the roughness at 2,400 rpm. Would you trust it?',
    },
    quiz: [
      { q: 'A line for part weight (g) against length (mm) has slope 0.8. What does 0.8 mean?', options: ['Each extra mm of length goes with 0.8 g more weight, on average', 'Weight is 80% of length', '80% of the variation in weight is explained', 'The correlation is 0.8'], answer: 0, why: 'The slope is the change in y, in y\'s units, for one more unit of x.' },
      { q: 'A model has R² = 0.64. What is r?', options: ['0.8 or −0.8, with the sign of the slope', 'Always 0.8', '0.41', '0.64'], answer: 0, why: 'R² = r² for one x, so |r| = √0.64 = 0.8; the sign comes from the slope.' },
    ],
  },

  {
    id: 'stat-slope-test', module: M, title: 'Testing a slope; confidence vs prediction intervals', minutes: 30, playground: 'bands',
    course: '6.1',
    why: { title: 'Is the slope real, and how sure is a prediction?', story: 'Any five points give a slope, even pure noise. Before acting on "maintenance cuts downtime", test whether the slope could be zero. And when you use the line to predict, ask which question you are answering: the average of many future parts, or the next single part? Their intervals differ a lot, and using the wrong one is how a process that "should" be in spec makes scrap.' },
    objective: 'Test H₀: β₁ = 0 with a t test, give a confidence interval for the slope, and tell a confidence interval for the mean response from a prediction interval for one new value.',
    prose: [
      'The line from your sample estimates a true line, **y = β₀ + β₁x + error**. Another sample would give a slightly different b₁. The question "does y really depend on x?" is **H₀: β₁ = 0**: a flat true line.',
      'First, how far do points scatter around the line? The **residual standard deviation** is **s = √(SSE ÷ (n − 2))**. It divides by n − 2 because two numbers, b₀ and b₁, were estimated from the data.',
      'The slope\'s **standard error** is **SE(b₁) = s ÷ √Sxx**. It shrinks when the points scatter less (small s) and when x is spread widely (large Sxx): a long lever pins a line down better than a short one.',
      'Then the usual shape: **t = b₁ ÷ SE(b₁)**, with **n − 2** degrees of freedom, and the interval **b₁ ± t* × SE(b₁)**. For one predictor, this t test gives the same p-value as testing r = 0.',
      '**Two intervals at a chosen x₀.** The **confidence interval for the mean response** answers "what is the average y of all parts made at x₀?". The **prediction interval** answers "where will the next single part land?". The prediction interval adds the scatter of one part around the line, so it is always wider, and it never shrinks below about ±t* × s however much data you collect.',
      'Both intervals are narrowest at x̄ and widen as x₀ moves away from it. Outside the range of x they rest on the hope that the line carries on: treat them as guesses.',
      '**Conditions** for all of this (next lesson checks them): the true relationship is a straight line, the errors are independent, roughly normal, and have the same spread at every x.',
    ],
    history: 'Fisher worked out the exact t distribution of a regression slope in 1922, extending Gosset\'s small-sample t to regression. Prediction intervals were set out in the 1930s and 1940s as regression spread into industry: calibrating instruments, where one reading is what matters, is a classic use. Jerzy Neyman, who named the confidence interval in 1937, insisted on the difference between estimating a parameter and predicting an observation.',
    notation: [
      { tex: 'y = \\beta_0 + \\beta_1 x + \\varepsilon', say: 'The true line, with Greek betas for its unknown intercept and slope, and epsilon, ε, for each point\'s random error.' },
      { tex: 's = \\sqrt{\\frac{SSE}{n - 2}}', say: 'The residual standard deviation: the typical miss around the line. n − 2 because two numbers were estimated.' },
      { tex: 'SE(b_1) = \\frac{s}{\\sqrt{S_{xx}}}, \\quad t = \\frac{b_1}{SE(b_1)}, \\quad df = n - 2', say: 'The slope\'s standard error and the t statistic for H₀: β₁ = 0.' },
      { tex: '\\hat y_0 \\pm t^* s \\sqrt{\\frac{1}{n} + \\frac{(x_0 - \\bar x)^2}{S_{xx}}}', say: 'The confidence interval for the mean y at x₀. x₀ ("x-nought") is the value you predict at.' },
      { tex: '\\hat y_0 \\pm t^* s \\sqrt{1 + \\frac{1}{n} + \\frac{(x_0 - \\bar x)^2}{S_{xx}}}', say: 'The prediction interval for one new y at x₀. The extra 1 is one new point\'s own scatter.' },
    ],
    procedure: ['Fit the line and work out the residuals and SSE.', 's = √(SSE ÷ (n − 2)); SE(b₁) = s ÷ √Sxx.', 't = b₁ ÷ SE(b₁), df = n − 2; p-value from the t curve.', 'Interval for the slope: b₁ ± t* × SE(b₁).', 'At x₀: ŷ₀ = b₀ + b₁x₀, then the mean interval (no 1 under the root) or the prediction interval (with the 1), as the question needs.'],
    byHand: {
      title: 'The same five weeks: is the slope real?',
      work: `From lesson 1: x: 2, 4, 6, 8, 10 (maintenance hours), ŷ = 15.9 − 1.15x, **SSE = 1.1**, **Sxx = 40**, x̄ = 6, n = 5. H₀: β₁ = 0, α = 0.05.

| Step | Working | Result |
|---|---|---:|
| s | √(1.1 ÷ 3) | 0.6055 |
| SE(b₁) | 0.6055 ÷ √40 | 0.0957 |
| t | −1.15 ÷ 0.0957 | **−12.01** |
| t*, df 3 | 2.5% each side | 3.182 |
| p-value | 2 × area beyond 12.01 | **0.0012** |
| interval for β₁ | −1.15 ± 3.182 × 0.0957 | **−1.455 to −0.845** |

Reject H₀: downtime really does fall as maintenance rises, by somewhere between about 0.85 and 1.45 hours per maintenance hour.

**At x₀ = 8 hours:** ŷ₀ = 15.9 − 1.15 × 8 = **6.7**. The part under the root is 1/5 + (8 − 6)²/40 = 0.2 + 0.1 = **0.3**.

| Interval | Working | Result |
|---|---|---:|
| mean downtime, all weeks with 8 h | 6.7 ± 3.182 × 0.6055 × √0.3 | **5.64 to 7.76 h** |
| next single week with 8 h | 6.7 ± 3.182 × 0.6055 × √1.3 | **4.50 to 8.90 h** |

The prediction interval is about twice as wide. With more weeks the first would shrink towards 6.7, while the second would never be narrower than about ±2 × 0.6.`,
      code: `import numpy as np
from scipy import stats

x = np.array([2, 4, 6, 8, 10])
y = np.array([14, 11, 9, 6, 5])
fit = stats.linregress(x, y)
n, sxx = len(x), ((x - x.mean()) ** 2).sum()
resid = y - (fit.intercept + fit.slope * x)
s = np.sqrt((resid ** 2).sum() / (n - 2))
se_b1 = s / np.sqrt(sxx)                                 # the same as fit.stderr
t = fit.slope / se_b1
t_star = stats.t(n - 2).ppf(0.975)
slope_ci = (fit.slope - t_star * se_b1, fit.slope + t_star * se_b1)

x0 = 8
y0 = fit.intercept + fit.slope * x0
h = 1 / n + (x0 - x.mean()) ** 2 / sxx                   # 0.3
mean_ci = (y0 - t_star * s * np.sqrt(h), y0 + t_star * s * np.sqrt(h))
pred_int = (y0 - t_star * s * np.sqrt(1 + h), y0 + t_star * s * np.sqrt(1 + h))
print('t', round(t, 2), ' p', round(fit.pvalue, 4), ' slope CI', np.round(slope_ci, 3))
print('at 8 h:', round(y0, 2), ' mean', np.round(mean_ci, 2), ' one week', np.round(pred_int, 2))`,
      expect: [
        { name: 't and p', expr: 'round(t, 2) == -12.01 and abs(se_b1 - fit.stderr) < 1e-12 and round(fit.pvalue, 4) == 0.0012', message: '' },
        { name: 'slope interval', expr: 'round(slope_ci[0], 3) == -1.455 and round(slope_ci[1], 3) == -0.845', message: '' },
        { name: 'two intervals', expr: 'round(mean_ci[0], 2) == 5.64 and round(mean_ci[1], 2) == 7.76 and round(pred_int[0], 2) == 4.5 and round(pred_int[1], 2) == 8.9', message: '' },
      ],
      after: '`linregress` gives the slope\'s standard error as `fit.stderr` and the two-sided p-value for β₁ = 0 as `fit.pvalue`. statsmodels gives both intervals at once: `sm.OLS(y, sm.add_constant(x)).fit().get_prediction([1, 8]).summary_frame()`, whose `mean_ci_*` and `obs_ci_*` columns are the two rows above.',
    },
    atWork: {
      title: 'When to change the cutting tool',
      story: `Flank wear on a cutting tool, measured every 100 parts on ten parts counts:

| parts cut (hundreds) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| wear (µm) | 80 | 95 | 118 | 130 | 152 | 166 | 186 | 200 | 225 | 236 |

The fit is **wear ≈ 61.9 + 17.6 × hundreds**, R² = 0.998, s = 2.77 µm. The wear limit is **244 µm**. Can tools safely run to **1,000 parts**?

At x₀ = 10 the line predicts **238.1 µm**. The 95% interval for the **mean** wear of tools at 1,000 parts is **234.3 to 241.8 µm**: under the limit. The 95% **prediction interval for one tool** is **230.7 to 245.5 µm**: its top is over the limit.

The average tool is fine, but a single tool may not be, and you change tools one at a time. Use the prediction interval for this decision: change at about 950 parts, or measure the spread of real tools before running to 1,000.`,
      code: `import numpy as np
from scipy import stats

hundreds = np.arange(1, 11)
wear = np.array([80, 95, 118, 130, 152, 166, 186, 200, 225, 236])
fit = stats.linregress(hundreds, wear)
n, sxx = len(wear), ((hundreds - hundreds.mean()) ** 2).sum()
s = np.sqrt(((wear - fit.intercept - fit.slope * hundreds) ** 2).sum() / (n - 2))
t_star = stats.t(n - 2).ppf(0.975)
x0 = 10
y0 = fit.intercept + fit.slope * x0
h = 1 / n + (x0 - hundreds.mean()) ** 2 / sxx
mean_hi = y0 + t_star * s * np.sqrt(h)
pred_lo, pred_hi = y0 - t_star * s * np.sqrt(1 + h), y0 + t_star * s * np.sqrt(1 + h)
print('fit', round(fit.intercept, 1), round(fit.slope, 2), ' at 1,000 parts', round(y0, 1))
print('mean upper', round(mean_hi, 1), ' one tool', round(pred_lo, 1), 'to', round(pred_hi, 1))`,
      expect: [
        { name: 'fit', expr: 'round(fit.intercept, 1) == 61.9 and round(fit.slope, 1) == 17.6 and round(fit.rvalue ** 2, 3) == 0.998 and round(s, 2) == 2.77', message: '' },
        { name: 'prediction', expr: 'round(y0, 1) == 238.1', message: '' },
        { name: 'intervals', expr: 'round(mean_hi, 1) == 241.8 and round(pred_lo, 1) == 230.7 and round(pred_hi, 1) == 245.5', message: '' },
      ],
    },
    ml: `Most machine-learning models give a single number per prediction, a **point prediction**. Knowing how wrong one prediction might be is a field of its own: **prediction intervals** for regression models, and **conformal prediction**, which wraps any model in intervals with a guaranteed coverage. The split between the two intervals here is the split ML calls **epistemic** uncertainty (not knowing the true line; more data shrinks it) and **aleatoric** uncertainty (the noise in each case; more data cannot remove it).`,
    prediction: { question: 'You double the data, keeping the same scatter. Which interval at x̄ narrows a lot, and which hardly changes?', answer: 'The confidence interval for the mean narrows (its width goes like 1/√n). The prediction interval hardly changes: most of its width is one new point\'s own scatter, s.' },
    demo: {
      code: `import numpy as np
import statsmodels.api as sm

x = np.array([2, 4, 6, 8, 10])
y = np.array([14, 11, 9, 6, 5])
model = sm.OLS(y, sm.add_constant(x)).fit()
print(model.summary().tables[1])
frame = model.get_prediction(np.array([[1, 8]])).summary_frame(alpha=0.05)
print(frame.round(3))`,
      explain: [
        { code: 'model = sm.OLS(y, sm.add_constant(x)).fit()', meaning: 'statsmodels fits least squares. add_constant adds a column of 1s so the model has an intercept; without it the line is forced through 0.' },
        { code: 'print(model.summary().tables[1])', meaning: 'The coefficient table: each estimate, its standard error, t, p, and 95% interval. The x row is the slope test by hand: t = −12.01, p = 0.001.' },
        { code: "frame = model.get_prediction(np.array([[1, 8]])).summary_frame(alpha=0.05)", meaning: 'Predict at x = 8 (the 1 is for the intercept). mean_ci_lower/upper is the mean interval; obs_ci_lower/upper is the prediction interval for one new week.' },
      ],
    },
    tasks: [
      { id: 'band-hide', title: 'Noise hides a slope', predict: { q: 'The true slope is 0.5 and n = 10. About how much noise hides it (p ≥ 0.05)?', options: ['About 2.5', 'About 0.5', 'About 10'], answer: 0, why: 'SE(b₁) = s ÷ √Sxx with Sxx ≈ 102 here, so t = 0.5 × 10.1 ÷ s falls under 2.306 once s passes about 2.2.' },
        task: 'Keep the slope at **0.5** and n at **10**, and raise the noise until the slope test **no longer rejects** H₀: β₁ = 0.', goal: s => s.slope === 0.5 && s.n === 10 && s.p >= 0.05,
        done: 'At noise 2.5, p = 0.078. The slope is still really there; the data cannot show it. More points, or a wider range of x, would.' },
      { id: 'band-ratio', title: 'Two intervals, two questions', predict: { q: 'At x₀ = x̄, what makes the prediction interval five times as wide as the confidence interval?', options: ['More data: about 24 points', 'Less noise', 'A steeper slope'], answer: 0, why: 'At x̄ the ratio is √(1 + 1/n) ÷ √(1/n) = √(n + 1), which reaches 5 at n = 24. Noise and slope scale both intervals alike.' },
        task: 'Set **x₀ = 5** (the middle) and make the **prediction interval at least five times as wide** as the confidence interval.', goal: s => s.x0 === 5 && s.piW >= 5 * s.ciW - 1e-9,
        done: 'More data pinned down the mean, so the confidence band shrank, but each new point still scatters by about s. The prediction band stays wide however much data you have.' },
      { id: 'band-out', title: 'Past the data', predict: { q: 'What happens to both bands outside the range of x?', options: ['They keep widening, and they rest on the line carrying on', 'They stop at the data\'s edge', 'They narrow again'], answer: 0, why: 'The (x₀ − x̄)² term keeps growing, and nothing in the data says the line stays straight out there.' },
        task: 'Move **x₀ outside the data** (below 0 or above 10).', goal: s => s.x0 < 0 || s.x0 > 10,
        done: 'Extrapolation: the intervals widen, but the real risk is the one they cannot show. Nothing says the relationship stays a straight line past the data.' },
    ],
    challenge: {
      prompt: 'A thermocouple is calibrated against a reference: `ref` (°C) and `reading` (mV). Store the slope\'s t statistic in `t`, its two-sided p-value in `p`, the 95% interval for the slope in `lo` and `hi`, and the 95% **prediction interval** for one reading at 150 °C in `pred_lo` and `pred_hi`.',
      starter: `import numpy as np
from scipy import stats

ref = np.array([50, 75, 100, 125, 150, 175, 200, 225])
reading = np.array([2.03, 3.05, 4.10, 5.09, 6.15, 7.12, 8.20, 9.19])
t = p = None
lo = hi = None
pred_lo = pred_hi = None`,
      solution: `import numpy as np
from scipy import stats

ref = np.array([50, 75, 100, 125, 150, 175, 200, 225])
reading = np.array([2.03, 3.05, 4.10, 5.09, 6.15, 7.12, 8.20, 9.19])
fit = stats.linregress(ref, reading)
n = len(ref)
t, p = fit.slope / fit.stderr, fit.pvalue
t_star = stats.t(n - 2).ppf(0.975)
lo, hi = fit.slope - t_star * fit.stderr, fit.slope + t_star * fit.stderr
sxx = ((ref - ref.mean()) ** 2).sum()
s = np.sqrt(((reading - fit.intercept - fit.slope * ref) ** 2).sum() / (n - 2))
y0 = fit.intercept + fit.slope * 150
half = t_star * s * np.sqrt(1 + 1 / n + (150 - ref.mean()) ** 2 / sxx)
pred_lo, pred_hi = y0 - half, y0 + half`,
      checks: [
        { name: 't and p', expr: 'abs(t - stats.linregress(ref, reading).slope / stats.linregress(ref, reading).stderr) < 1e-6 and abs(p - stats.linregress(ref, reading).pvalue) < 1e-12', message: 't = slope ÷ its standard error (`fit.stderr`); `fit.pvalue` is the two-sided p.' },
        { name: 'lo and hi', expr: 'abs((lo + hi) / 2 - stats.linregress(ref, reading).slope) < 1e-12 and abs((hi - lo) / 2 - stats.t(6).ppf(0.975) * stats.linregress(ref, reading).stderr) < 1e-12', message: 'slope ± t* × SE, with t* from a t curve with n − 2 = 6 degrees of freedom.' },
        { name: 'prediction interval', expr: 'abs(pred_hi - pred_lo - 2 * stats.t(6).ppf(0.975) * np.sqrt(((reading - np.polyval(np.polyfit(ref, reading, 1), ref)) ** 2).sum() / 6) * np.sqrt(1 + 1 / 8 + (150 - ref.mean()) ** 2 / ((ref - ref.mean()) ** 2).sum())) < 1e-9 and abs((pred_lo + pred_hi) / 2 - np.polyval(np.polyfit(ref, reading, 1), 150)) < 1e-9', message: 'Centre ŷ₀ at 150; half-width t* × s × √(1 + 1/n + (x₀ − x̄)²/Sxx). The 1 makes it a prediction interval.' },
      ],
      hints: ['`stats.linregress(ref, reading)` gives `.slope`, `.stderr` and `.pvalue`.', 's = √(SSE ÷ (n − 2)), from the residuals.', 'Without the "1 +" under the root you get the mean\'s interval, not one reading\'s.'],
      transfer: 'Work out the interval for the mean reading at 150 °C as well. How much narrower is it? Which one belongs on a calibration certificate for a single instrument?',
    },
    quiz: [
      { q: 'A process engineer wants the range in which the next single part\'s thickness will fall at 180 °C. Which interval?', options: ['The prediction interval at 180 °C', 'The confidence interval for the mean at 180 °C', 'The interval for the slope', 'The interval for the intercept'], answer: 0, why: 'One new part: the prediction interval, which includes that part\'s own scatter.' },
      { q: 'A slope test on 20 points has how many degrees of freedom?', options: ['18', '19', '20', '38'], answer: 0, why: 'n − 2: the intercept and the slope were both estimated.' },
    ],
  },

  {
    id: 'stat-diagnostics', module: M, title: 'Is a line the right shape? Residuals and diagnostics', minutes: 30, playground: 'residuals',
    course: '6.2',
    why: { title: 'A high R² can still be the wrong model', story: 'Software fits a straight line to anything: a curve, a funnel, a cloud with one wild point. R² can still look excellent. Every test and interval of the last lesson assumes the line is the right shape and the scatter is even, and the residuals are where you find out whether that is true. Five seconds on a residual plot saves a wrong decision.' },
    objective: 'Read a residual plot for curvature, changing spread and outliers; know the four conditions; and find points with high leverage that decide a fit on their own.',
    prose: [
      'The model behind every regression interval has four conditions, often remembered as **LINE**: the relationship is **Linear**; the errors are **Independent** of each other; the errors are roughly **Normal**; and they have **Equal** spread at every x.',
      'Check them on the **residuals**, not on the raw data: the line has already taken out the trend, so what is left should be **shapeless noise around 0**. Plot residuals against x (or against the fitted values). Then look for three patterns.',
      '**A curve** (a U or an arch): a straight line is the wrong shape. The fix is a curved model, such as adding x² as a second predictor, or transforming x or y (a log often helps).',
      '**A funnel** (spread growing with x): unequal variance. The slope is still fair, but the standard errors, p-values and intervals are wrong; prediction intervals are too narrow where the spread is big. A log of y often evens it out.',
      '**Outliers and leverage.** An **outlier** has a big residual: it sits far from the line vertically. A point with high **leverage** sits far from x̄ horizontally, where it can tilt the line on its own. Leverage is **h = 1/n + (x − x̄)²/Sxx**, the same quantity as in the interval formulas; the average is 2/n, and a point with more than about 2 to 3 times that deserves a look. A point with high leverage that also changes the fit a lot is **influential**: refit without it and see how much the answer moves.',
      '**Independence** is about how the data were collected: readings in time order often drift together. Plot residuals against time order to see it. **Normality** matters least, and mostly for small samples: a normal Q–Q plot of the residuals (module 2) checks it.',
      'Never delete a point just because it does not fit. Find out why: a typing error, a different machine, a start-up batch. Report the fit with and without it if you cannot tell.',
    ],
    history: 'In 1973 Francis Anscombe published four small data sets with the same means, the same variances, the same correlation (0.816) and the same least-squares line, yet completely different pictures: a cloud, a curve, a line with one outlier, and a vertical stack with one far point. "Anscombe\'s quartet" made plotting before trusting a fit the first rule of regression. Dennis Cook\'s distance (1977) gave a number for influence.',
    notation: [
      { tex: 'e_i = y_i - \\hat y_i', say: 'A residual, as before: the vertical miss of point i.' },
      { tex: 'h_i = \\frac{1}{n} + \\frac{(x_i - \\bar x)^2}{S_{xx}}', say: 'The leverage of point i: how far out along x it is. The leverages add up to 2, so the average is 2/n.' },
      { tex: '\\hat y = b_0 + b_1 x + b_2 x^2', say: 'A curved (quadratic) model: the same least squares, with x² as a second predictor.' },
    ],
    procedure: ['Plot y against x, with the line.', 'Plot the residuals against x or against the fitted values.', 'Look for a curve, a funnel, or a point far from the rest; in time-ordered data, look for runs.', 'Check leverage: points far from x̄ (h more than about 2 to 3 times 2/n).', 'Fix the model (a curve, a log), or report the fit with and without the doubtful points.'],
    byHand: {
      title: 'Residuals that smile',
      work: `Five settings of a pump, **x** = speed step 1 to 5, **y** = power drawn (kW): **7, 7, 9, 13, 19**. The least-squares line is **ŷ = 2 + 3x** (x̄ = 3, ȳ = 11).

| x | y | ŷ = 2 + 3x | residual e | leverage h = 1/5 + (x − 3)²/10 |
|---:|---:|---:|---:|---:|
| 1 | 7 | 5 | **2** | 0.6 |
| 2 | 7 | 8 | **−1** | 0.3 |
| 3 | 9 | 11 | **−2** | 0.2 |
| 4 | 13 | 14 | **−1** | 0.3 |
| 5 | 19 | 17 | **2** | 0.6 |

| Step | Working | Result |
|---|---|---:|
| SSE | 4 + 1 + 4 + 1 + 4 | 14 |
| SST | 16 + 16 + 4 + 4 + 64 | 104 |
| R² | 1 − 14 ÷ 104 | **0.865** |
| s | √(14 ÷ 3) | 2.16 |
| leverages | add up to | 2 |

R² = 0.87 looks fine, but the residuals go **+, −, −, −, +**: a **U shape**. The line is too high in the middle and too low at both ends. Power grows faster than speed.

Add x² as a second predictor and least squares gives **ŷ = 9 − 3x + x²**, which passes through all five points: R² = 1, residuals all 0. The end points have the highest leverage (0.6, three times the average 0.4): they hold the line\'s ends.`,
      code: `import numpy as np

x = np.array([1, 2, 3, 4, 5])
y = np.array([7, 7, 9, 13, 19])
b1, b0 = np.polyfit(x, y, 1)
resid = y - (b0 + b1 * x)
r2 = 1 - (resid ** 2).sum() / ((y - y.mean()) ** 2).sum()
lev = 1 / len(x) + (x - x.mean()) ** 2 / ((x - x.mean()) ** 2).sum()
print('line', round(b0, 3), round(b1, 3), ' residuals', resid.round(3), ' R2', round(r2, 3))
print('leverage', lev, ' sum', lev.sum())

c2, c1, c0 = np.polyfit(x, y, 2)          # add x squared: a curve
print('curve', round(c0, 3), round(c1, 3), round(c2, 3), ' residuals', (y - np.polyval([c2, c1, c0], x)).round(6))`,
      expect: [
        { name: 'line and residuals', expr: 'abs(b0 - 2) < 1e-9 and abs(b1 - 3) < 1e-9 and np.allclose(resid, [2, -1, -2, -1, 2])', message: '' },
        { name: 'R2', expr: 'round(r2, 3) == 0.865', message: '' },
        { name: 'leverage', expr: 'np.allclose(lev, [0.6, 0.3, 0.2, 0.3, 0.6]) and abs(lev.sum() - 2) < 1e-12', message: '' },
        { name: 'curve', expr: 'np.allclose([c0, c1, c2], [9, -3, 1])', message: '' },
      ],
      after: '`np.polyfit(x, y, 2)` fits ŷ = c₂x² + c₁x + c₀ by least squares: still "linear regression", because the model is linear in its coefficients, even though the line is curved.',
    },
    atWork: {
      title: 'Four bikes decide the sign',
      story: `Does a bigger motor mean less range? Fitting **range_km on motor_w** for all 32 bikes gives a slope of **−0.0127 km per watt** (p = 0.13). Most bikes have 250 to 500 W motors, but **four have 1,000 W**. Their leverage is **0.164** each, 2.6 times the average 2/32 = 0.0625.

Refit **without those four**: the slope becomes **+0.0097** (p = 0.45). The sign flipped. Neither slope is significant, but the "story" the line tells came from four high-leverage bikes.

The lesson is not "delete the four bikes": they are real. It is that motor power alone is a poor model of range, and the 1,000 W mountain and cargo bikes differ from the rest in more than their motors. Lesson 4 adds battery size and the motor's effect becomes clear and strong.`,
      code: `import numpy as np
import pandas as pd
from scipy import stats

df = pd.read_csv('ebikes.csv')
all_fit = stats.linregress(df['motor_w'], df['range_km'])
rest = df[df['motor_w'] < 1000]
rest_fit = stats.linregress(rest['motor_w'], rest['range_km'])
x = df['motor_w']
lev = 1 / len(x) + (x - x.mean()) ** 2 / ((x - x.mean()) ** 2).sum()
print('all 32: slope', round(all_fit.slope, 4), ' p', round(all_fit.pvalue, 3))
print('without the 1,000 W bikes:', round(rest_fit.slope, 4), ' p', round(rest_fit.pvalue, 3), ' n', len(rest))
print('leverage of a 1,000 W bike:', round(lev[df['motor_w'] == 1000].iloc[0], 3), ' average', 2 / len(x))`,
      expect: [
        { name: 'all bikes', expr: 'round(all_fit.slope, 4) == -0.0127 and round(all_fit.pvalue, 2) == 0.13', message: '' },
        { name: 'without four', expr: 'len(rest) == 28 and round(rest_fit.slope, 4) == 0.0097 and round(rest_fit.pvalue, 2) == 0.45', message: '' },
        { name: 'leverage', expr: 'round(lev[df["motor_w"] == 1000].iloc[0], 3) == 0.164', message: '' },
      ],
    },
    ml: `**Residual analysis is error analysis**: plot a model's errors against each input and against its predictions, and a pattern tells you what the model is missing, a curve it cannot bend to or a group it treats badly. Adding x² is **feature engineering**, the oldest trick in ML: a linear model on well-chosen features fits curved patterns. And high-leverage, influential points are why ML uses **robust losses** (Huber loss, which squares small errors but not large ones) and why one mislabeled example far from the rest can drag a model off course.`,
    prediction: { question: 'Data follow a gentle curve. A straight line gets R² = 0.95. Is the line a good model?', answer: 'Not necessarily. A high R² only says the line beats a flat one; the residuals would show a curve, and predictions at the ends and in the middle would be biased.' },
    demo: {
      code: `import numpy as np
import matplotlib.pyplot as plt

x = np.arange(1, 13)
y = 2 + 0.25 * x ** 2 + np.array([0.6, -0.4, 0.2, -0.5, 0.3, 0.1, -0.6, 0.4, -0.2, 0.5, -0.3, 0.1])
b1, b0 = np.polyfit(x, y, 1)
resid = y - (b0 + b1 * x)
print('R2 of a straight line:', round(1 - (resid ** 2).sum() / ((y - y.mean()) ** 2).sum(), 3))
plt.scatter(x, resid); plt.axhline(0, color='gray')
plt.xlabel('x'); plt.ylabel('residual'); plt.title('Residuals of a straight line')
plt.show()`,
      explain: [
        { code: "print('R2 of a straight line:', round(1 - (resid ** 2).sum() / ((y - y.mean()) ** 2).sum(), 3))", meaning: 'R² is about 0.94: excellent, if you look at nothing else.' },
        { code: "plt.scatter(x, resid); plt.axhline(0, color='gray')", meaning: 'The residual plot shows a clear U: positive at both ends, negative in the middle. The straight line is the wrong shape.' },
      ],
    },
    tasks: [
      { id: 'res-curve', title: 'A good R², the wrong shape', predict: { q: 'Curved data, fitted with a straight line. What will R² be?', options: ['High, above 0.9', 'Near 0', 'Exactly 0.5'], answer: 0, why: 'A gentle curve is still mostly "up", so a line removes most of the variation. Only the residuals show the bend.' },
        task: 'Choose the **curved** data and look at its residual plot.', goal: s => s.shape === 'curve' && !s.quad,
        done: 'R² = 0.94, and the residuals form a U. The line overpredicts in the middle and underpredicts at both ends.' },
      { id: 'res-quad', title: 'Fit the curve', predict: { q: 'Add x² as a second predictor. What happens to the residual plot?', options: ['The U disappears: shapeless scatter around 0', 'It becomes a funnel', 'Nothing changes'], answer: 0, why: 'The model can now bend, so the curve moves out of the residuals and into the fit.' },
        task: 'With the curved data, **add x²** to the model.', goal: s => s.shape === 'curve' && s.quad,
        done: 'R² rises above 0.99 and the residuals are noise. Still least squares, just with one more column.' },
      { id: 'res-lever', title: 'One far point', predict: { q: 'The far-right point has high leverage. Can moving just that point make the slope negative?', options: ['Yes', 'No, the other eleven points hold it', 'Only if it is deleted'], answer: 0, why: 'Far out along x, a point acts on the line like a long lever.' },
        task: 'Choose **one far point**, then drag that point (or use the slider) until the **slope turns negative**.', goal: s => s.shape === 'leverage' && s.slope < 0,
        done: 'Eleven points rise steadily; one point decides the slope. Its leverage is shown: always refit without such a point and compare.' },
    ],
    challenge: {
      prompt: 'Twelve hourly readings of a furnace\'s temperature error are in `hour` and `err`. Fit a straight line and store its residuals in `resid`. Compute each point\'s leverage in `lev`. Then fit a quadratic with `np.polyfit(hour, err, 2)` and store its R² in `r2_quad`, and the straight line\'s in `r2_line`.',
      starter: `import numpy as np

hour = np.arange(1, 13)
err = np.array([5.1, 3.2, 1.9, 0.6, -0.2, -0.6, -0.7, -0.3, 0.4, 1.4, 2.9, 4.6])
resid = None
lev = None
r2_line = r2_quad = None`,
      solution: `import numpy as np

hour = np.arange(1, 13)
err = np.array([5.1, 3.2, 1.9, 0.6, -0.2, -0.6, -0.7, -0.3, 0.4, 1.4, 2.9, 4.6])
sst = ((err - err.mean()) ** 2).sum()
resid = err - np.polyval(np.polyfit(hour, err, 1), hour)
lev = 1 / len(hour) + (hour - hour.mean()) ** 2 / ((hour - hour.mean()) ** 2).sum()
r2_line = 1 - (resid ** 2).sum() / sst
r2_quad = 1 - ((err - np.polyval(np.polyfit(hour, err, 2), hour)) ** 2).sum() / sst`,
      checks: [
        { name: 'resid', expr: 'np.allclose(resid, err - np.polyval(np.polyfit(hour, err, 1), hour))', message: 'Residual = actual − the straight line\'s prediction.' },
        { name: 'lev', expr: 'np.allclose(lev, 1 / 12 + (hour - 6.5) ** 2 / 143) and abs(lev.sum() - 2) < 1e-9', message: 'h = 1/n + (x − x̄)² ÷ Sxx. The leverages add up to 2.' },
        { name: 'r2_line and r2_quad', expr: 'abs(r2_line - np.corrcoef(hour, err)[0, 1] ** 2) < 1e-9 and abs(r2_quad - (1 - ((err - np.polyval(np.polyfit(hour, err, 2), hour)) ** 2).sum() / ((err - err.mean()) ** 2).sum())) < 1e-9 and r2_quad > 0.95', message: 'R² = 1 − SSE ÷ SST for each model, with the same SST.' },
      ],
      hints: ['`np.polyval(coefs, x)` evaluates the fitted polynomial at x.', 'SST is the same for both models: Σ(err − mean)².', 'Look at `resid` before you compute anything else: what shape does it make?'],
      transfer: 'r2_line is almost 0, yet the readings follow a clear pattern. What does a low R² for a straight line not tell you?',
    },
    quiz: [
      { q: 'The residuals fan out: small at low x, large at high x. Which condition fails?', options: ['Equal spread', 'Linearity', 'Independence', 'None: this is fine'], answer: 0, why: 'A funnel means the scatter changes with x: unequal variance. Intervals and p-values are then unreliable.' },
      { q: 'A point sits far to the right of all the other x values. It has …', options: ['High leverage', 'A large residual, always', 'No effect on the slope', 'A leverage of exactly 2/n'], answer: 0, why: 'Leverage measures distance from x̄ along x. Whether it also has a big residual depends on where it sits vertically.' },
    ],
  },

  {
    id: 'stat-multiple', module: M, title: 'Multiple regression and adjusted R²', minutes: 30, playground: 'multi',
    course: '7.1',
    why: { title: 'Range depends on more than the battery', story: 'Real outcomes have several causes at once. A bike\'s range depends on its battery, its motor and its weight; a part\'s strength on temperature, pressure and time. Multiple regression measures each one\'s effect with the others held fixed, which a pair of scatter plots cannot do. It is also where adding "just one more variable" starts to fool you, and adjusted R² is the guard.' },
    objective: 'Fit and read a regression with several predictors, interpret each slope "holding the others fixed", use the F test and adjusted R², and see how a slope can change sign when another predictor is added.',
    prose: [
      'With k predictors the model is **ŷ = b₀ + b₁x₁ + b₂x₂ + … + b_k x_k**, still fitted by least squares: the coefficients that make SSE smallest.',
      'Each slope now means something more careful: **b₁ is the change in y for one more unit of x₁, with all the other predictors held fixed**. That is why a slope can change, even change sign, when another predictor is added: alone, x₁ was also standing in for everything that moves with it.',
      'Each coefficient has a t test, as before, now with **n − k − 1** degrees of freedom (k slopes and an intercept were estimated). A small p says that predictor helps **given the others are already in the model**.',
      'The **F test** asks one question about the whole model: does any predictor help at all? H₀: every slope is 0. **F = (SSR ÷ k) ÷ (SSE ÷ (n − k − 1))**, where SSR = SST − SSE is the variation the model explains, compared with an F curve (module 2) with k and n − k − 1 degrees of freedom.',
      '**R² never goes down when you add a predictor**, even a column of random numbers: least squares can always use it a little. **Adjusted R² = 1 − (1 − R²)(n − 1) ÷ (n − k − 1)** charges for each predictor, so it falls when a new one helps less than chance would. Use adjusted R² to compare models with different numbers of predictors.',
      '**Collinearity:** when two predictors move together (battery size and price), the model struggles to separate their effects. Their standard errors grow, and their slopes can swing. Their joint prediction can still be good.',
      'The diagnostics of the last lesson still apply: plot residuals against the fitted values and against each predictor.',
    ],
    history: 'Galton and Pearson worked with several variables at once in the 1890s; George Udny Yule put multiple regression in its modern form in 1897 and warned, studying poverty, that a slope changes with the other variables in the model. Fisher\'s analysis of variance (1920s) gave the F test. Mordecai Ezekiel proposed the adjusted R² in 1930 for farm economics, where many candidate variables tempted researchers into over-fitting.',
    notation: [
      { tex: '\\hat y = b_0 + b_1 x_1 + b_2 x_2 + \\dots + b_k x_k', say: 'The fitted model with k predictors. The small numbers say which predictor; each has its own slope.' },
      { tex: 'df = n - k - 1', say: 'Degrees of freedom for the residuals: n points, less k slopes, less the intercept.' },
      { tex: 'F = \\frac{SSR / k}{SSE / (n - k - 1)}', say: 'The F statistic for "does any predictor help?". SSR = SST − SSE, the variation the model explains.' },
      { tex: 'R^2_{adj} = 1 - (1 - R^2)\\frac{n - 1}{n - k - 1}', say: 'Adjusted R²: R² with a charge for each predictor. It can go down when a useless predictor is added.' },
    ],
    procedure: ['Plot y against each predictor; look for curves and odd points.', 'Fit the model and read the F test: does anything help?', 'Read each slope as "one more unit of this, the others held fixed", with its t test.', 'Compare models by adjusted R² (and by whether the slopes make sense), not by R².', 'Check the residuals against the fitted values and against each predictor.'],
    byHand: {
      title: 'Reading a model, and charging for predictors',
      work: `Software fitted range (km) on three predictors for the 32 bikes. Rounded, the model is
**range ≈ 30 − 0.031 × motor_w + 0.072 × battery_wh − 0.41 × weight_kg**.

**Predict** a bike with a 500 W motor, a 600 Wh battery, and 24 kg:

| Term | Working | Result |
|---|---|---:|
| intercept | | 30 |
| motor | −0.031 × 500 | −15.5 |
| battery | 0.072 × 600 | 43.2 |
| weight | −0.41 × 24 | −9.84 |
| **ŷ** | 30 − 15.5 + 43.2 − 9.84 | **47.86 km** |

**Read** the battery slope: with the same motor and weight, each extra 100 Wh adds about **7.2 km**. In lesson 1, battery alone gave 4.3 km per 100 Wh: there, bigger batteries often came with bigger, thirstier motors, which hid part of the battery's effect.

**Charge for predictors.** A study has n = 21 and a model with k = 2 predictors has R² = 0.80.

| Step | Working | Result |
|---|---|---:|
| adjusted R² | 1 − 0.20 × 20 ÷ 18 | **0.778** |
| F | (0.80 ÷ 2) ÷ (0.20 ÷ 18) | **36** |
| add a third, weak predictor: R² = 0.805 | 1 − 0.195 × 20 ÷ 17 | adjusted **0.771** |

R² went up, from 0.800 to 0.805, but adjusted R² went **down**, from 0.778 to 0.771: the third predictor did not earn its place.`,
      code: `import numpy as np
from scipy import stats

y_hat = 30 - 0.031 * 500 + 0.072 * 600 - 0.41 * 24
n, k, r2 = 21, 2, 0.80
adj = 1 - (1 - r2) * (n - 1) / (n - k - 1)
F = (r2 / k) / ((1 - r2) / (n - k - 1))      # the same F, written with R-squared
p = stats.f(k, n - k - 1).sf(F)
adj3 = 1 - (1 - 0.805) * (n - 1) / (n - 3 - 1)
print('prediction', round(y_hat, 2), ' adjusted', round(adj, 3), ' F', round(F, 2), ' p', p)
print('with a third predictor: adjusted', round(adj3, 3))`,
      expect: [
        { name: 'prediction', expr: 'round(y_hat, 2) == 47.86', message: '' },
        { name: 'adjusted R2 and F', expr: 'round(adj, 3) == 0.778 and round(F, 6) == 36 and p < 0.0001', message: '' },
        { name: 'third predictor', expr: 'round(adj3, 3) == 0.771 and adj3 < adj', message: '' },
      ],
      after: 'Dividing SSR and SSE by SST turns F = (SSR/k) ÷ (SSE/(n − k − 1)) into (R²/k) ÷ ((1 − R²)/(n − k − 1)), which is handy when a report gives only R². The p-value of F = 36 with 2 and 18 degrees of freedom is below 0.0001.',
    },
    atWork: {
      title: 'The fleet model',
      story: `With all three predictors, statsmodels gives (rounded):

| term | coef | std err | t | p |
|---|---:|---:|---:|---:|
| Intercept | 30.08 | 2.69 | 11.17 | < 0.001 |
| motor_w | −0.0311 | 0.0031 | −10.21 | < 0.001 |
| battery_wh | 0.0719 | 0.0042 | 17.09 | < 0.001 |
| weight_kg | −0.406 | 0.117 | −3.48 | 0.002 |

**R² = 0.921, adjusted R² = 0.913**, F = 109 on 3 and 28 df. Compare lesson 1's battery-only model, R² = 0.44, and lesson 3's motor-only one, where the motor's slope was not even significant. Holding battery and weight fixed, each extra **100 W** of motor costs about **3.1 km** of range.

For a planned 500 W, 600 Wh, 24 kg bike, the model predicts **47.9 km**, and the 95% **prediction interval** for one such bike is **40.8 to 55.1 km**: the number to put on a spec sheet as "about 41 km at worst".

Adding **price_usd** as a fourth predictor nudges R² up to 0.922 but adjusted R² **down** to 0.911. Price adds nothing once the hardware is known.`,
      code: `import pandas as pd
import statsmodels.formula.api as smf

df = pd.read_csv('ebikes.csv')
model = smf.ols('range_km ~ motor_w + battery_wh + weight_kg', data=df).fit()
print(model.params.round(4))
print('R2', round(model.rsquared, 3), ' adjusted', round(model.rsquared_adj, 3), ' F', round(model.fvalue, 1))
new = pd.DataFrame({'motor_w': [500], 'battery_wh': [600], 'weight_kg': [24]})
frame = model.get_prediction(new).summary_frame(alpha=0.05)
print(frame[['mean', 'obs_ci_lower', 'obs_ci_upper']].round(1))
bigger = smf.ols('range_km ~ motor_w + battery_wh + weight_kg + price_usd', data=df).fit()
print('with price: R2', round(bigger.rsquared, 4), ' adjusted', round(bigger.rsquared_adj, 4))`,
      expect: [
        { name: 'slopes', expr: 'round(model.params["motor_w"], 4) == -0.0311 and round(model.params["battery_wh"], 4) == 0.0719 and round(model.params["weight_kg"], 3) == -0.406', message: '' },
        { name: 'fit', expr: 'round(model.rsquared, 3) == 0.921 and round(model.rsquared_adj, 3) == 0.913 and round(model.fvalue) == 109', message: '' },
        { name: 'prediction interval', expr: 'round(frame["mean"].iloc[0], 1) == 47.9 and round(frame["obs_ci_lower"].iloc[0], 1) == 40.8 and round(frame["obs_ci_upper"].iloc[0], 1) == 55.1', message: '' },
        { name: 'price adds nothing', expr: 'bigger.rsquared > model.rsquared and bigger.rsquared_adj < model.rsquared_adj and round(bigger.rsquared_adj, 3) == 0.911', message: '' },
      ],
    },
    ml: `This is the model under most of machine learning: a weighted sum of features, fitted to minimise squared error. What changes in ML is scale and the guard against over-fitting. Adjusted R² charges for predictors after the fact; ML uses **held-out validation data** (score the model on rows it never saw) and **regularisation** (ridge and lasso regression add a penalty for large coefficients, and lasso sets useless ones to exactly 0). Collinear features are why ridge was invented in 1970. And "a slope means the change with the others held fixed" is the starting point for reading any model's **feature importance** honestly.`,
    prediction: { question: 'You add a column of pure random numbers to a regression. What happens to R² and adjusted R²?', answer: 'R² goes up a little (it never goes down); adjusted R² usually goes down, because the new column helps less than its charge.' },
    demo: {
      code: `import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

df = pd.read_csv('ebikes.csv')
df['noise'] = np.random.default_rng(1).normal(size=len(df))      # a useless column
for formula in ['range_km ~ battery_wh', 'range_km ~ battery_wh + motor_w',
                'range_km ~ battery_wh + motor_w + noise']:
    m = smf.ols(formula, data=df).fit()
    print(f'{formula:45s} R2 {m.rsquared:.3f}  adjusted {m.rsquared_adj:.3f}')`,
      explain: [
        { code: "df['noise'] = np.random.default_rng(1).normal(size=len(df))      # a useless column", meaning: 'Random numbers with no link to range: a predictor that cannot really help.' },
        { code: "    m = smf.ols(formula, data=df).fit()", meaning: 'The formula names y before the ~ and the predictors after it, joined with +. statsmodels adds the intercept itself.' },
        { code: "    print(f'{formula:45s} R2 {m.rsquared:.3f}  adjusted {m.rsquared_adj:.3f}')", meaning: 'Adding motor_w lifts both numbers a lot. Adding noise lifts R² a little and lowers adjusted R².' },
      ],
    },
    tasks: [
      { id: 'multi-two', title: 'Two predictors, much better', predict: { q: 'Battery alone gives R² = 0.44 and motor alone 0.07. With both?', options: ['Far more than 0.44 + 0.07: about 0.89', 'About 0.51, the sum', 'About 0.44', 'Less than 0.44'], answer: 0, why: 'Bigger batteries tend to come with bigger motors, which pull range the other way. Together the model can separate the two effects.' },
        task: 'Use **battery_wh and motor_w** only.', goal: s => s.key === 'motor_w+battery_wh',
        done: 'R² = 0.887. Separately each told half a story; together, holding the other fixed, each slope means what it says.' },
      { id: 'multi-adj', title: 'More is not always better', predict: { q: 'Starting from motor, battery and weight, you add price. What happens to adjusted R²?', options: ['It goes down', 'It goes up', 'It stays exactly the same'], answer: 0, why: 'Price adds almost nothing once the hardware is known, so its charge outweighs its gain.' },
        task: 'Use **all four** predictors and compare with the best three.', goal: s => s.key === 'motor_w+battery_wh+weight_kg+price_usd',
        done: 'R² rose to 0.922, adjusted R² fell to 0.911 (from 0.913). The best model by adjusted R² is motor, battery and weight.' },
      { id: 'multi-sign', title: 'A slope that flips', predict: { q: 'Price alone has a slightly positive slope. With battery_wh also in the model, its slope will be …', options: ['Negative', 'Still slightly positive', 'Exactly 0'], answer: 0, why: 'Expensive bikes have bigger batteries. At the same battery size, the expensive ones have big motors, which cost range.' },
        task: 'Use **price_usd and battery_wh**, and look at price\'s slope.', goal: s => s.key === 'battery_wh+price_usd' && s.coef.price_usd < 0,
        done: 'Price\'s slope went from +0.0007 to −0.015. Neither is wrong: they answer different questions ("pricier bikes" against "pricier bikes with the same battery").' },
    ],
    challenge: {
      prompt: 'Fit **range_km on motor_w and battery_wh** for the e-bikes (in `df`). Store the intercept and the two slopes in `b0`, `b_motor`, `b_battery`, the model\'s R² in `r2`, and adjusted R² in `adj`. You may use `np.linalg.lstsq` or statsmodels.',
      starter: `import numpy as np
import pandas as pd

df = pd.read_csv('ebikes.csv')
b0 = b_motor = b_battery = None
r2 = adj = None`,
      solution: `import numpy as np
import pandas as pd

df = pd.read_csv('ebikes.csv')
X = np.column_stack([np.ones(len(df)), df['motor_w'], df['battery_wh']])
y = df['range_km'].to_numpy()
coef, *_ = np.linalg.lstsq(X, y, rcond=None)
b0, b_motor, b_battery = coef
resid = y - X @ coef
r2 = 1 - (resid ** 2).sum() / ((y - y.mean()) ** 2).sum()
n, k = len(y), 2
adj = 1 - (1 - r2) * (n - 1) / (n - k - 1)`,
      checks: [
        { name: 'coefficients', expr: 'np.allclose([b0, b_motor, b_battery], np.linalg.lstsq(np.column_stack([np.ones(32), df["motor_w"], df["battery_wh"]]), df["range_km"], rcond=None)[0])', message: 'Least squares on a matrix with a column of 1s (the intercept), motor_w and battery_wh.' },
        { name: 'r2', expr: 'round(r2, 4) == 0.8873', message: 'R² = 1 − SSE ÷ SST.' },
        { name: 'adj', expr: 'abs(adj - (1 - (1 - r2) * 31 / 29)) < 1e-12', message: 'Adjusted R² = 1 − (1 − R²)(n − 1) ÷ (n − k − 1), with n = 32 and k = 2.' },
      ],
      hints: ['`np.column_stack([np.ones(len(df)), df["motor_w"], df["battery_wh"]])` builds the design matrix.', '`np.linalg.lstsq(X, y, rcond=None)[0]` returns the coefficients in the columns\' order.', 'Or: `smf.ols("range_km ~ motor_w + battery_wh", data=df).fit()` and read `.params`, `.rsquared`, `.rsquared_adj`.'],
      transfer: 'Add weight_kg. Do R² and adjusted R² both rise? Then add price_usd: which one falls, and what does that tell you?',
    },
    quiz: [
      { q: 'In range = 30 − 0.031·motor + 0.072·battery − 0.41·weight, what does −0.41 mean?', options: ['Each extra kg costs about 0.41 km of range, with the same motor and battery', 'Heavier bikes have 41% less range', 'Weight explains 41% of range', 'Weight is not significant'], answer: 0, why: 'A slope in multiple regression is the change in y per unit of that predictor, the others held fixed.' },
      { q: 'Model A has 3 predictors, R² = 0.82, adjusted R² = 0.80. Model B adds 2 more: R² = 0.83, adjusted R² = 0.79. Which is better?', options: ['Model A', 'Model B', 'They are equal', 'Cannot tell without p-values'], answer: 0, why: 'B\'s small gain in R² does not pay for two extra predictors: its adjusted R² is lower.' },
    ],
  },
]
