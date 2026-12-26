# Residual analysis

A fitted regression line always exists, whether or not a line is a sensible model for the data. The numbers it produces, a slope, a standard error, a p-value, a prediction interval, are only trustworthy if the model's assumptions roughly hold: the relationship is straight, the errors have constant spread, they are independent of each other, and no single point is controlling the result. The **residuals**, eᵢ = yᵢ − ŷᵢ, the parts of the data the model did not explain, are where violations show up. A good model leaves residuals that look like patternless noise; any pattern in them is information the model missed.

[Linear regression in depth](#/notebook-lab?lesson=math-regression-in-depth) derived standard errors and intervals under the model's assumptions. This lesson checks those assumptions. It detects curvature with a residual plot and a numerical test, detects unequal spread and repairs the standard errors, measures each point's **leverage** and **influence** with Cook's distance, detects correlation between successive residuals in time-series data with the Durbin–Watson statistic, and finds outliers with studentised residuals.

Prerequisites: [linear regression in depth](#/notebook-lab?lesson=math-regression-in-depth) and [hypothesis tests](#/notebook-lab?lesson=math-hypothesis-tests). Run the demos in order: the first one imports the libraries the rest use.

## 1. Curvature: the residuals-versus-fitted plot

If the true relationship curves but a straight line is fitted, the residuals are systematically positive at both ends and negative in the middle, or the reverse. Plotted against the fitted values, they form an arch instead of a horizontal band. R² can still be high, so a high R² is no evidence that a line is the right shape. A simple numerical check is to add x² to the model and test whether its coefficient is zero; if it is clearly not, the straight line is missing curvature.

The demo uses the stopping distance of a car, which grows with the square of speed: reaction distance is proportional to speed, braking distance to its square. A straight line fits with R² around 0.96, yet its residuals show an obvious arch, and its predictions are wrong in a systematic way at both ends.

::: math
\[ e_i = y_i - \hat y_i, \qquad \text{curvature check: fit } y = \beta_0 + \beta_1 x + \beta_2 x^2 \text{ and test } \beta_2 = 0 \]
In code: simulate stopping distances for 60 speeds from 20 to 120 km/h; fit a straight line; summarise the residuals in the low, middle and high thirds of speed; test the x² term; and plot residuals against fitted values.
:::

Predict before running: for the straight-line fit, will the residuals in the middle third of speeds be mostly positive or mostly negative?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(83)
speed = np.sort(rng.uniform(20, 120, 60))
dist = 0.19 * speed + 0.0055 * speed ** 2 + rng.normal(0, 3, 60)
X1 = np.column_stack([np.ones(60), speed])
beta, *_ = np.linalg.lstsq(X1, dist, rcond=None)
fitted = X1 @ beta
resid = dist - fitted
r2 = 1 - np.sum(resid ** 2) / np.sum((dist - dist.mean()) ** 2)
print(f"straight line: distance = {beta[0]:.2f} + {beta[1]:.3f} speed, R^2 = {r2:.3f}")
for name, part in (("low", slice(0, 20)), ("middle", slice(20, 40)), ("high", slice(40, 60))):
    print(f"  {name:6s} speeds: mean residual {resid[part].mean():+.2f} m, positive {np.mean(resid[part] > 0):.0%}")
X2 = np.column_stack([X1, speed ** 2])
b2, *_ = np.linalg.lstsq(X2, dist, rcond=None)
res2 = dist - X2 @ b2
s2 = math.sqrt(np.sum(res2 ** 2) / (60 - 3))
se_quad = s2 * math.sqrt(np.linalg.inv(X2.T @ X2)[2, 2])
print(f"quadratic term {b2[2]:.5f}, t = {b2[2] / se_quad:.1f}, p = {2 * stats.t.sf(abs(b2[2] / se_quad), 57):.1e}")
plt.axhline(0, color="gray"); plt.plot(fitted, resid, "o"); plt.xlabel("fitted distance (m)"); plt.ylabel("residual (m)"); plt.show()
```

```output
straight line: distance = -22.70 + 0.952 speed, R^2 = 0.957
  low    speeds: mean residual +1.55 m, positive 55%
  middle speeds: mean residual -3.60 m, positive 5%
  high   speeds: mean residual +2.05 m, positive 55%
quadratic term 0.00582, t = 9.3, p = 5.8e-13
```

The straight line has R² of about 0.96, which looks excellent. But its residuals average about +1.5 m at low speeds and +2 m at high speeds, and −3.6 m in the middle, where 95% of them are negative: the residual plot is a clear arch. The quadratic term is estimated near its true value of 0.0055 with a t statistic above 9: the curvature is unmistakable. A straight line underestimates stopping distance at high speed, exactly where errors are most dangerous.

## 2. Unequal spread: heteroscedasticity

The standard error formulas assume the errors have the same spread everywhere, **homoscedasticity**. Often the spread grows with the size of the response: incomes vary more among older workers, measurement errors are proportional to the quantity measured, sales vary more in larger shops. The residual plot then fans out like a funnel. The slope estimate is still unbiased, but its usual standard error is wrong, typically too small, so intervals are too narrow and p-values too optimistic.

A simple check regresses the squared residuals on x: a significant slope means the spread changes with x (the idea behind the **Breusch–Pagan test**). Two remedies are common: transform y, often with a logarithm, so that proportional errors become constant; or keep the model and use **heteroscedasticity-consistent** (robust, "sandwich") standard errors, which estimate the slope's variance from the residuals themselves. The version used here, called HC3, inflates each squared residual by 1/(1 − hᵢ)², where hᵢ is the point's leverage (section 3), which corrects a downward bias in small samples.

::: math
\[ \widehat{\operatorname{Var}}_{\text{HC3}}(b) = \frac{\sum (x_i - \bar x)^2 e_i^2/(1 - h_i)^2}{\big(\sum (x_i - \bar x)^2\big)^2} \quad \text{vs} \quad \widehat{\operatorname{Var}}_{\text{classical}}(b) = \frac{s^2}{\sum (x_i - \bar x)^2} \]
In code: simulate 3,000 data sets of 50 shops where sales rise with floor area and the error spread grows with the square of floor area; compare the actual spread of the slope with the average classical and robust standard errors, and the coverage of 95% intervals from each.
:::

Predict before running: will 95% intervals built with the classical standard error cover the true slope 95% of the time?

```python type
def classical_and_robust(x, y):
    xc = x - x.mean()
    Sxx = np.sum(xc ** 2)
    b = np.sum(xc * (y - y.mean())) / Sxx
    a = y.mean() - b * x.mean()
    e = y - a - b * x
    s2 = np.sum(e ** 2) / (len(x) - 2)
    h = 1 / len(x) + xc ** 2 / Sxx
    return b, math.sqrt(s2 / Sxx), math.sqrt(np.sum(xc ** 2 * e ** 2 / (1 - h) ** 2) / Sxx ** 2), e
true_slope = 2.0
slopes, se_c, se_r, cover_c, cover_r = [], [], [], 0, 0
tcrit = stats.t.ppf(0.975, 48)
for _ in range(3000):
    area = rng.uniform(50, 1000, 50)
    sales = 100 + true_slope * area + rng.normal(0, 0.002 * area ** 2)
    b, sc, sr, e = classical_and_robust(area, sales)
    slopes.append(b); se_c.append(sc); se_r.append(sr)
    cover_c += abs(b - true_slope) <= tcrit * sc
    cover_r += abs(b - true_slope) <= tcrit * sr
print(f"actual sd of slopes {np.std(slopes):.3f}; mean classical SE {np.mean(se_c):.3f}; mean robust SE {np.mean(se_r):.3f}")
print(f"95% interval coverage: classical {cover_c / 3000:.3f}, robust {cover_r / 3000:.3f}")
bp = stats.linregress(area, e ** 2)
print(f"one data set: regression of squared residuals on area has slope p-value {bp.pvalue:.2e}")
```

```output
actual sd of slopes 0.600; mean classical SE 0.469; mean robust SE 0.586
95% interval coverage: classical 0.876, robust 0.935
one data set: regression of squared residuals on area has slope p-value 9.27e-05
```

The slopes vary with a standard deviation of about 0.60, but the classical formula reports about 0.47 on average, too small by about a fifth. Its 95% intervals cover the true slope only about 88% of the time. The robust standard errors average about 0.59, close to the true spread, and their intervals cover about 93.5% of the time. For a single data set, regressing the squared residuals on floor area gives a tiny p-value: the spread clearly grows with size, and the classical standard error should not be trusted.

## 3. Leverage and influence

Not all points have equal say in a regression. A point with an unusual x value, far from x̄, has high **leverage**: the line must pass near it, because tilting the line to miss it would cost a lot. Leverage is hᵢ = 1/n + (xᵢ − x̄)²/Σ(xⱼ − x̄)², which averages 2/n over the data. High leverage is not a problem by itself; it becomes one when the point is also out of line with the others. Then it is **influential**: removing it changes the fit substantially.

**Cook's distance** combines both: Dᵢ = eᵢ² hᵢ/(p s² (1 − hᵢ)²), where p is the number of coefficients. It measures how far all the fitted values move when point i is deleted. A common rule flags points with Dᵢ > 4/n for a closer look. The demo adds a single unusual point to otherwise clean data.

::: math
\[ h_i = \frac1n + \frac{(x_i - \bar x)^2}{\sum_j (x_j - \bar x)^2}, \qquad D_i = \frac{e_i^2}{p\,s^2}\cdot\frac{h_i}{(1 - h_i)^2} \]
In code: fit a line to 30 clean points with x between 0 and 10; add one point at x = 25 that lies far below the line; compute leverages and Cook's distances; compare the slope with and without the point.
:::

Predict before running: will the added point have the largest residual in the fit that includes it?

```python type
x_c = rng.uniform(0, 10, 30)
y_c = 3 + 1.5 * x_c + rng.normal(0, 1.5, 30)
x_all = np.append(x_c, 25.0); y_all = np.append(y_c, 3 + 1.5 * 25 - 25.0)
def leverage_cook(x, y):
    n_ = len(x)
    xc = x - x.mean(); Sxx = np.sum(xc ** 2)
    b = np.sum(xc * (y - y.mean())) / Sxx; a = y.mean() - b * x.mean()
    e = y - a - b * x
    s2 = np.sum(e ** 2) / (n_ - 2)
    h = 1 / n_ + xc ** 2 / Sxx
    D = e ** 2 / (2 * s2) * h / (1 - h) ** 2
    return a, b, e, h, D
a_all, b_all, e_all, h_all, D_all = leverage_cook(x_all, y_all)
a_cl, b_cl, *_ = leverage_cook(x_c, y_c)
print(f"slope with the point {b_all:.3f}; without it {b_cl:.3f} (true 1.5)")
print(f"added point: leverage {h_all[-1]:.3f} (average {2 / 31:.3f}), residual {e_all[-1]:+.2f}, Cook's distance {D_all[-1]:.2f}")
print(f"largest |residual| among the clean points {np.max(np.abs(e_all[:-1])):.2f}; largest clean Cook's distance {D_all[:-1].max():.3f}; threshold 4/n = {4 / 31:.3f}")
```

```output
slope with the point 0.686; without it 1.511 (true 1.5)
added point: leverage 0.638 (average 0.065), residual -9.09, Cook's distance 19.15
largest |residual| among the clean points 6.41; largest clean Cook's distance 0.113; threshold 4/n = 0.129
```

The added point has leverage about 0.6, nearly ten times the average, so it drags the line towards itself: the slope falls from about 1.5 to well under 1. Because the line moves to meet it, its own residual, about −9, is the largest, but not by much: clean points now reach residuals of 6.4, because the tilted line misses them too. A residual plot alone would make it look like one of several poorly fitted points. Its Cook's distance, about 19, is more than a hundred times the threshold of 0.13, while every clean point's is below the threshold. Influential points hide by pulling the fit towards themselves; leverage and Cook's distance find them.

::: challenge Leverage [easy]
Write `leverages(x)` returning a numpy array of the leverages hᵢ = 1/n + (xᵢ − x̄)²/Σ(xⱼ − x̄)² for a simple linear regression on x.
```python starter
def leverages(x):
    x = np.asarray(x, float)
    return np.full(len(x), 1 / len(x))
```
```python solution
def leverages(x):
    x = np.asarray(x, float)
    xc = x - x.mean()
    return 1 / len(x) + xc ** 2 / np.sum(xc ** 2)
```
```python test
assert np.allclose(leverages(x_all), h_all), "Matches the demo."
assert abs(leverages(x_all).sum() - 2) < 1e-10, "Leverages of a straight-line fit add up to 2, the number of coefficients."
_h = leverages([1, 2, 3, 4, 5])
assert abs(_h[2] - 0.2) < 1e-12 and abs(_h[0] - 0.6) < 1e-12, "The centre point has the least leverage, the ends the most."
"SUCCESS: You computed leverages."
```
Hint: Leverage is 1/n plus the squared distance from x̄ divided by the sum of squared distances.
:::

## 4. Correlated residuals in time series

Regression assumes the errors are independent. Data collected over time often violate this: if sales were above the trend last month, they are likely to be above it this month too. Positively correlated residuals make the usual standard errors far too small, for the same reason that [correlated observations](#/notebook-lab?lesson=math-central-limit-theorem) shrink the effective sample size, and they lead to trends being declared significant when they are not.

The **Durbin–Watson statistic** DW = Σ(eₜ − eₜ₋₁)²/Σeₜ² detects first-order autocorrelation. It is about 2(1 − ρ), where ρ is the correlation between successive residuals: values near 2 mean no autocorrelation, values well below 2 positive autocorrelation. The demo regresses random series that have *no* trend on time and counts how often the trend appears significant.

::: math
\[ DW = \frac{\sum_{t=2}^n (e_t - e_{t-1})^2}{\sum_{t=1}^n e_t^2} \approx 2(1 - \hat\rho_1) \]
In code: simulate 2,000 series of 100 months with no trend but AR(1) errors with ρ = 0.8 and 2,000 with independent errors; regress each on time; count how often the slope is "significant" at 5%, and report the average Durbin–Watson statistic.
:::

Predict before running: with strongly autocorrelated errors and no real trend, how often will the trend test give p < 0.05?

```python type
def ar1_series(rho, n_, reps):
    e = np.zeros((reps, n_))
    e[:, 0] = rng.standard_normal(reps)
    for t in range(1, n_):
        e[:, t] = rho * e[:, t - 1] + math.sqrt(1 - rho ** 2) * rng.standard_normal(reps)
    return e
def durbin_watson(e):
    return np.sum(np.diff(e) ** 2) / np.sum(e ** 2)
t_idx = np.arange(100)
for rho in (0.0, 0.8):
    series = ar1_series(rho, 100, 2000)
    sig, dws = 0, []
    for yv in series:
        res = stats.linregress(t_idx, yv)
        sig += res.pvalue < 0.05
        dws.append(durbin_watson(yv - (res.intercept + res.slope * t_idx)))
    print(f"rho {rho}: trend 'significant' in {sig / 2000:.3f} of trendless series; mean Durbin-Watson {np.mean(dws):.2f} (2(1 - rho) = {2 * (1 - rho):.2f})")
```

```output
rho 0.0: trend 'significant' in 0.054 of trendless series; mean Durbin-Watson 2.02 (2(1 - rho) = 2.00)
rho 0.8: trend 'significant' in 0.507 of trendless series; mean Durbin-Watson 0.51 (2(1 - rho) = 0.40)
```

With independent errors the trend test is falsely significant about 5% of the time, as it should be, and the Durbin–Watson statistic averages about 2. With autocorrelated errors (ρ = 0.8) and still no real trend, the test declares a significant trend in about half of the series, and the Durbin–Watson statistic averages about 0.5, a little above 2(1 − ρ) = 0.4, signalling the problem. Wandering series look like trends over short windows. Time-series regressions need a check like this, and models that allow for autocorrelation when it is present.

::: challenge The Durbin–Watson statistic [medium]
Write `dw_stat(residuals)` returning Σ(eₜ − eₜ₋₁)²/Σeₜ² for a sequence of residuals, and `looks_autocorrelated(residuals)` returning True if the statistic is below 1.5.
```python starter
def dw_stat(residuals):
    e = np.asarray(residuals, float)
    return np.sum(e ** 2) / np.sum(e ** 2)
def looks_autocorrelated(residuals):
    return False
```
```python solution
def dw_stat(residuals):
    e = np.asarray(residuals, float)
    return float(np.sum(np.diff(e) ** 2) / np.sum(e ** 2))
def looks_autocorrelated(residuals):
    return dw_stat(residuals) < 1.5
```
```python test
assert abs(dw_stat([1, -1, 1, -1]) - 3.0) < 1e-12, "Alternating residuals: 12/4 = 3."
assert abs(dw_stat([1, 1, 1, 1])) < 1e-12, "Constant residuals: 0."
_r = np.random.default_rng(11)
assert looks_autocorrelated(np.cumsum(_r.standard_normal(200))) and not looks_autocorrelated(_r.standard_normal(200)), "A random walk versus white noise."
"SUCCESS: You computed the Durbin-Watson statistic."
```
Hint: `np.diff(e)` gives the successive differences; square, sum, and divide by the sum of squared residuals.
:::

## 5. Outliers: studentised residuals

Raw residuals are not directly comparable: points with high leverage have residuals with *smaller* variance, σ²(1 − hᵢ), because the line is pulled towards them. The **studentised residual** divides each residual by its own standard error, and the *externally* studentised version estimates σ with point i left out, so that an outlier cannot inflate the scale used to judge it: tᵢ = eᵢ/(s₍ᵢ₎√(1 − hᵢ)). If the model is right, each tᵢ follows a t distribution with n − 3 degrees of freedom, so values beyond about ±3 are suspicious, and with many points a [multiple-testing](#/notebook-lab?lesson=math-hypothesis-tests) threshold is appropriate.

Finding an outlier is the start of an investigation, not a licence to delete it. It may be a data-entry error, a different kind of case, or the most interesting observation in the data set. The demo plants two recording errors in 80 measurements and finds them.

::: math
\[ t_i = \frac{e_i}{s_{(i)}\sqrt{1 - h_i}}, \qquad s_{(i)}^2 = \frac{(n - 2)s^2 - e_i^2/(1 - h_i)}{n - 3} \]
In code: simulate 80 points from a straight line, change two y values by +12 and −10 (about 6 and 5 standard deviations); compute the externally studentised residuals; flag those beyond the Bonferroni threshold for 80 tests at 5%; and compare with flagging raw residuals beyond 2 standard deviations.
:::

Predict before running: will the studentised residuals flag any of the 78 good points?

```python type
n_o = 80
x_o = rng.uniform(0, 20, n_o)
y_o = 5 + 0.8 * x_o + rng.normal(0, 2, n_o)
planted = [10, 50]
y_o[10] += 12; y_o[50] -= 10
_, _, e_o, h_o, _ = leverage_cook(x_o, y_o)
s2_o = np.sum(e_o ** 2) / (n_o - 2)
s_del = np.sqrt(((n_o - 2) * s2_o - e_o ** 2 / (1 - h_o)) / (n_o - 3))
t_stud = e_o / (s_del * np.sqrt(1 - h_o))
thresh = stats.t.ppf(1 - 0.05 / (2 * n_o), n_o - 3)
flag_stud = np.nonzero(np.abs(t_stud) > thresh)[0]
flag_raw = np.nonzero(np.abs(e_o) > 2 * math.sqrt(s2_o))[0]
print(f"Bonferroni threshold for 80 tests: |t| > {thresh:.2f}")
print(f"studentised residuals flag points {flag_stud.tolist()} (planted {planted}); their t values {np.round(t_stud[flag_stud], 1).tolist()}")
print(f"raw residuals beyond 2 sd flag {len(flag_raw)} points: {flag_raw.tolist()}")
```

```output
Bonferroni threshold for 80 tests: |t| > 3.57
studentised residuals flag points [10, 50] (planted [10, 50]); their t values [5.6, -4.5]
raw residuals beyond 2 sd flag 2 points: [10, 50]
```

With 80 tests, the Bonferroni threshold for externally studentised residuals is about 3.6. The two planted errors stand out with studentised residuals far beyond it, and no clean point comes close. The simple rule "flag raw residuals beyond 2 standard deviations" also flags exactly the two errors in this run, but only because they are large. Its threshold would flag about 5% of good points, around 4 in 80, in data with no outliers at all, and because the outliers inflate the scale it uses, it can miss moderate errors. Judging each residual on its own scale, with a threshold that allows for the number of points checked, separates real anomalies from ordinary noise.

## Reference: residual analysis

- Residuals eᵢ = yᵢ − ŷᵢ should look like patternless noise; R² does not check the model's shape.
- Curvature: arch in residuals vs fitted; test an x² term.
- Unequal spread (funnel): classical SEs too small; regress e² on x to detect; use robust (HC3) SEs Σ(x − x̄)²e²/(1 − h)²/S_xx² or transform y.
- Leverage hᵢ = 1/n + (xᵢ − x̄)²/S_xx (sum = number of coefficients); Cook's distance flags influence (> 4/n).
- Time series: Durbin–Watson ≈ 2(1 − ρ); autocorrelation makes trends look significant.
- Outliers: externally studentised residuals ~ t_{n−3}; use a multiple-testing threshold; investigate before deleting.

As a transfer task, simulate monthly electricity use for a building over 8 years: a slow upward trend, a seasonal cycle, autocorrelated noise, and one month with a meter fault that doubles the reading. Fit a straight-line trend, then work through the residual checks of this lesson in order, deciding at each step what the residuals show and how you would change the model. Report the trend estimate before and after your changes. The next lesson fits models with several predictors and curved terms: multiple and polynomial regression.
