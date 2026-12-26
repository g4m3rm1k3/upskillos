# Linear regression in depth

Fitting a straight line to data is the most common statistical model there is. A line y = a + bx summarises how y changes with x, predicts y for new values of x, and, under the right conditions, estimates how much y would change if x were changed. [Fitting a line](#/notebook-lab?lesson=math-fitting-a-line) and [least squares](#/notebook-lab?lesson=math-least-squares) found the best line as a projection and computed R². This lesson treats regression as a *statistical* model, y = α + βx + ε with random errors ε, and asks the questions that make it useful: how uncertain is the slope, how wide should a prediction be, and when does the line mislead?

The lesson connects the slope to the correlation and explains why regressing y on x and x on y give different lines. It derives the standard error of the slope and checks it by simulation, separates the confidence band for the average response from the much wider prediction interval for a single new case, shows how noise in x biases the slope towards zero, and uses logarithms to fit and interpret power laws and percentage effects.

Prerequisites: [correlation](#/notebook-lab?lesson=math-correlation), [confidence intervals](#/notebook-lab?lesson=math-confidence-intervals) and [fitting a line](#/notebook-lab?lesson=math-fitting-a-line). Run the demos in order: the first one imports the libraries the rest use.

## 1. The slope, the correlation, and two different lines

The least-squares slope is b = Σ(xᵢ − x̄)(yᵢ − ȳ)/Σ(xᵢ − x̄)², which can be written b = r·s_y/s_x: the correlation, rescaled from standard deviations to the original units. The line always passes through (x̄, ȳ). In standard units the slope is just r, so a point one standard deviation above average in x is predicted to be only r standard deviations above average in y: the [regression to the mean](#/notebook-lab?lesson=math-joint-distributions) seen with parents' and children's heights.

Regressing x on y gives a different line, with slope r·s_x/s_y in the x-direction. Unless the correlation is ±1, the two lines differ: one minimises vertical errors, the other horizontal ones. Which to use depends on which variable you want to predict. Predicting a child's height from a parent's and a parent's height from a child's both regress towards the mean, in opposite directions.

::: math
\[ b = \frac{\sum (x_i - \bar x)(y_i - \bar y)}{\sum (x_i - \bar x)^2} = r\,\frac{s_y}{s_x}, \qquad a = \bar y - b\,\bar x, \qquad \text{x on y: } b' = r\,\frac{s_x}{s_y} \]
In code: simulate 500 parent and child heights with correlation 0.5; fit y on x and x on y; compare each slope with r·s_y/s_x and r·s_x/s_y; and show that the product of the two slopes is r².
:::

Predict before running: if we regress parent height on child height, will the slope (in cm per cm) be near 2, near 1, or near 0.5?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(79)
n = 500
parent = rng.normal(175, 7, n)
child = 175 + 0.5 * (parent - 175) + rng.normal(0, 7 * math.sqrt(1 - 0.25), n)
def fit(x, y):
    b = np.sum((x - x.mean()) * (y - y.mean())) / np.sum((x - x.mean()) ** 2)
    return y.mean() - b * x.mean(), b
a_yx, b_yx = fit(parent, child)
a_xy, b_xy = fit(child, parent)
r = np.corrcoef(parent, child)[0, 1]
print(f"r = {r:.3f}")
print(f"child on parent: slope {b_yx:.3f} (r s_child/s_parent = {r * child.std() / parent.std():.3f}), intercept {a_yx:.1f}")
print(f"parent on child: slope {b_xy:.3f} (r s_parent/s_child = {r * parent.std() / child.std():.3f})")
print(f"product of the two slopes {b_yx * b_xy:.4f} = r^2 {r ** 2:.4f}; the two lines meet at the means ({parent.mean():.1f}, {child.mean():.1f})")
```

```output
r = 0.475
child on parent: slope 0.466 (r s_child/s_parent = 0.466), intercept 93.2
parent on child: slope 0.484 (r s_parent/s_child = 0.484)
product of the two slopes 0.2259 = r^2 0.2259; the two lines meet at the means (174.9, 174.7)
```

The correlation is about 0.5, and both regression slopes are close to 0.5: each predicts that an extreme value of one variable goes with a less extreme value of the other. The slopes equal r times the ratio of standard deviations exactly, and their product equals r². Drawn on the same axes, the line for x on y is much steeper than the line for y on x, and the two cross at the point of means. Neither is wrong; they answer different questions.

## 2. How uncertain is the slope?

Under the model y = α + βx + ε, with independent errors of constant standard deviation σ, the slope estimate b varies from sample to sample around the true β, with standard error SE(b) = σ/√Σ(xᵢ − x̄)². The residual standard deviation s = √(Σeᵢ²/(n − 2)) estimates σ (two degrees of freedom are used up by a and b), and (b − β)/SE(b) follows a t distribution with n − 2 degrees of freedom. That gives a confidence interval for β and a test of β = 0.

The formula shows how to design a study to pin down a slope. The standard error shrinks with more data, but also with more *spread* in x: measuring at widely separated x values is far more informative than bunching them together. The demo checks the formula by simulating many samples.

::: math
\[ \operatorname{SE}(b) = \frac{s}{\sqrt{\sum (x_i - \bar x)^2}}, \qquad s^2 = \frac{1}{n - 2}\sum e_i^2, \qquad b \pm t_{n-2,\,0.975}\,\operatorname{SE}(b) \]
In code: for a fuel-consumption model (litres per 100 km rising 0.9 for each extra tonne of vehicle mass, σ = 0.8), simulate 4,000 samples of 25 vehicles; compare the spread of the slopes with the formula; compute the 95% interval coverage; and compare the standard error when masses are spread from 1 to 3 tonnes with when they are bunched between 1.8 and 2.2.
:::

Predict before running: how much larger is the slope's standard error when vehicle masses are bunched between 1.8 and 2.2 tonnes rather than spread from 1 to 3?

```python type
beta0, beta1, sig = 4.0, 0.9, 0.8
def slope_and_se(x, y):
    a, b = fit(x, y)
    res = y - (a + b * x)
    s = math.sqrt(np.sum(res ** 2) / (len(x) - 2))
    return b, s / math.sqrt(np.sum((x - x.mean()) ** 2))
for label, lo, hi in (("spread 1-3 t", 1.0, 3.0), ("bunched 1.8-2.2 t", 1.8, 2.2)):
    slopes, covers, ses = [], 0, []
    tcrit = stats.t.ppf(0.975, 23)
    for _ in range(4000):
        mass = rng.uniform(lo, hi, 25)
        fuel = beta0 + beta1 * mass + rng.normal(0, sig, 25)
        b, se = slope_and_se(mass, fuel)
        slopes.append(b); ses.append(se)
        covers += abs(b - beta1) <= tcrit * se
    print(f"{label:18s}: sd of slopes {np.std(slopes):.3f}, mean formula SE {np.mean(ses):.3f}, 95% interval coverage {covers / 4000:.3f}")
mass = rng.uniform(1, 3, 25); fuel = beta0 + beta1 * mass + rng.normal(0, sig, 25)
res = stats.linregress(mass, fuel)
print(f"one sample: slope {res.slope:.3f} +/- {stats.t.ppf(0.975, 23) * res.stderr:.3f}, p-value {res.pvalue:.2e} (scipy linregress)")
```

```output
spread 1-3 t      : sd of slopes 0.295, mean formula SE 0.282, 95% interval coverage 0.941
bunched 1.8-2.2 t : sd of slopes 1.428, mean formula SE 1.422, 95% interval coverage 0.950
one sample: slope 1.019 +/- 0.587, p-value 1.56e-03 (scipy linregress)
```

With masses spread from 1 to 3 tonnes, the slopes vary with a standard deviation of about 0.29, close to the formula's average of 0.28, and the 95% intervals cover the true 0.9 about 95% of the time. With masses bunched between 1.8 and 2.2, the standard error is about five times larger, because the x values span a fifth of the range; the intervals still cover 95% of the time, but they are so wide that the slope is barely determined. A single sample analysed with `scipy.stats.linregress` gives the slope, its standard error and the p-value for β = 0 in one call.

::: challenge Slope with standard error [easy]
Write `slope_se(x, y)` returning a pair (slope, standard error of the slope) for the least-squares line, using s² = Σe²/(n − 2).
```python starter
def slope_se(x, y):
    b = np.polyfit(x, y, 1)[0]
    return b, np.std(y) / math.sqrt(len(y))
```
```python solution
def slope_se(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float)
    sxx = np.sum((x - x.mean()) ** 2)
    b = np.sum((x - x.mean()) * (y - y.mean())) / sxx
    a = y.mean() - b * x.mean()
    s = math.sqrt(np.sum((y - a - b * x) ** 2) / (len(x) - 2))
    return b, s / math.sqrt(sxx)
```
```python test
_b, _se = slope_se(mass, fuel)
assert abs(_b - res.slope) < 1e-10 and abs(_se - res.stderr) < 1e-10, "Matches scipy's linregress."
_b2, _se2 = slope_se([0, 1, 2, 3], [1, 3, 5, 7])
assert abs(_b2 - 2) < 1e-12 and _se2 < 1e-9, "A perfect line has zero standard error."
"SUCCESS: You computed a slope and its standard error."
```
Hint: SE(b) = s/√Σ(x − x̄)², with s the residual standard deviation using n − 2.
:::

## 3. Confidence bands and prediction intervals

Two questions sound similar but have very different answers. "What is the *average* fuel consumption of all 2.5-tonne vehicles?" is answered by the fitted line, with a **confidence interval** that reflects uncertainty in the line itself: ŷ ± t·s√(1/n + (x₀ − x̄)²/Σ(xᵢ − x̄)²). "What will *this* 2.5-tonne vehicle use?" also has to include the vehicle's own random error, giving a **prediction interval** ŷ ± t·s√(1 + 1/n + (x₀ − x̄)²/Σ(xᵢ − x̄)²). The extra 1 under the square root never goes away: even with infinite data, an individual prediction is uncertain by about ±2σ.

Both intervals widen as x₀ moves away from x̄, because errors in the slope are magnified further from the centre. Prediction far outside the range of the data, **extrapolation**, compounds this with a deeper problem: there is no evidence that the straight line continues to hold there.

::: math
\[ \hat y_0 \pm t_{n-2}\, s\sqrt{\frac1n + \frac{(x_0 - \bar x)^2}{S_{xx}}} \ \text{(mean)}, \qquad \hat y_0 \pm t_{n-2}\, s\sqrt{1 + \frac1n + \frac{(x_0 - \bar x)^2}{S_{xx}}} \ \text{(new case)} \]
In code: fit the fuel model to 25 vehicles; compute the 95% confidence and prediction intervals at masses of 2.0, 2.9 and 4.5 tonnes; check by simulation how often a new vehicle falls in its prediction interval at 2.0 tonnes; and draw both bands.
:::

Predict before running: at 2.0 tonnes, how many times wider is the prediction interval than the confidence interval for the mean?

```python type
x, y = mass, fuel
a_f, b_f = fit(x, y)
s = math.sqrt(np.sum((y - a_f - b_f * x) ** 2) / (len(x) - 2))
Sxx = np.sum((x - x.mean()) ** 2)
tc = stats.t.ppf(0.975, len(x) - 2)
def intervals(x0):
    yhat = a_f + b_f * x0
    h_mean = tc * s * math.sqrt(1 / len(x) + (x0 - x.mean()) ** 2 / Sxx)
    h_pred = tc * s * math.sqrt(1 + 1 / len(x) + (x0 - x.mean()) ** 2 / Sxx)
    return yhat, h_mean, h_pred
for x0 in (2.0, 2.9, 4.5):
    yhat, hm, hp = intervals(x0)
    print(f"mass {x0} t: predicted {yhat:.2f} L/100km; mean +/-{hm:.2f}; new vehicle +/-{hp:.2f}; ratio {hp / hm:.1f}")
yhat, hm, hp = intervals(2.0)
new = beta0 + beta1 * 2.0 + rng.normal(0, sig, 20_000)
print(f"new vehicles at 2.0 t inside the prediction interval: {np.mean(np.abs(new - yhat) <= hp):.3f}")
grid = np.linspace(0.5, 4.5, 100)
band = np.array([intervals(g) for g in grid])
plt.plot(x, y, "o"); plt.plot(grid, band[:, 0], "k")
plt.fill_between(grid, band[:, 0] - band[:, 2], band[:, 0] + band[:, 2], alpha=0.2, label="prediction")
plt.fill_between(grid, band[:, 0] - band[:, 1], band[:, 0] + band[:, 1], alpha=0.4, label="mean")
plt.xlabel("mass (t)"); plt.ylabel("fuel (L/100 km)"); plt.legend(); plt.show()
```

```output
mass 2.0 t: predicted 5.92 L/100km; mean +/-0.36; new vehicle +/-1.80; ratio 5.1
mass 2.9 t: predicted 6.84 L/100km; mean +/-0.68; new vehicle +/-1.88; ratio 2.8
mass 4.5 t: predicted 8.47 L/100km; mean +/-1.56; new vehicle +/-2.35; ratio 1.5
new vehicles at 2.0 t inside the prediction interval: 0.973
```

At 2.0 tonnes, near the centre of the data, the mean is pinned down to within about ±0.36 L/100 km, while a single new vehicle's consumption is uncertain by about ±1.8, roughly five times wider. Both intervals widen at 2.9 tonnes, near the edge of the data, and much more at 4.5 tonnes, outside it, where the confidence band for the mean is more than four times as wide as at the centre. About 97% of simulated new vehicles at 2.0 tonnes fall in the prediction interval: this sample's residual standard deviation happens to be a little above the true σ, so its intervals are slightly generous. Reporting a confidence interval when someone needs a prediction is a common way of promising far more precision than the data can give.

## 4. Noise in x: regression dilution

Least squares assumes x is measured exactly and all the noise is in y. When x is itself measured with error, the fitted slope is biased **towards zero**, by the factor λ = Var(true x)/Var(observed x), the reliability of x. This **regression dilution** (or attenuation) is the regression version of the attenuated correlation in the previous lesson, and it does not shrink with more data: a million noisy measurements give a precise estimate of the wrong slope.

It matters wherever the predictor is noisy: blood pressure measured once to predict heart disease, a test score used as a measure of ability, a sensor with limited accuracy. If the measurement error variance is known, from repeated measurements, the slope can be corrected by dividing by λ. The demo shows the bias growing with the noise.

::: math
\[ x_{\text{obs}} = x + u,\ u \perp x: \quad E[b] \approx \lambda\,\beta, \qquad \lambda = \frac{\operatorname{Var}(x)}{\operatorname{Var}(x) + \operatorname{Var}(u)} \]
In code: simulate 100,000 people whose true systolic blood pressure (sd 15) raises a risk score with slope 0.5; measure pressure with errors of sd 0, 8 and 15; compare the fitted slopes with λβ, and correct them using the known error variance.
:::

Predict before running: when the measurement error is as large as the true spread (sd 15), what slope will the regression find?

```python type
N = 100_000
true_bp = rng.normal(130, 15, N)
risk = 10 + 0.5 * (true_bp - 130) + rng.normal(0, 5, N)
for err in (0, 8, 15):
    obs = true_bp + rng.normal(0, err, N) if err else true_bp
    b_obs = fit(obs, risk)[1]
    lam = 15 ** 2 / (15 ** 2 + err ** 2)
    print(f"measurement error sd {err:2d}: fitted slope {b_obs:.3f}; predicted lambda*beta {lam * 0.5:.3f}; corrected {b_obs / lam:.3f}")
```

```output
measurement error sd  0: fitted slope 0.501; predicted lambda*beta 0.500; corrected 0.501
measurement error sd  8: fitted slope 0.391; predicted lambda*beta 0.389; corrected 0.503
measurement error sd 15: fitted slope 0.249; predicted lambda*beta 0.250; corrected 0.498
```

With exact measurements the slope is 0.5. Measurement error with standard deviation 8 cuts it to about 0.39, and error as large as the true spread halves it to about 0.25, exactly as λβ predicts, with 100,000 people and a tiny standard error. Dividing by λ recovers about 0.5 in each case. A study that measured blood pressure once and found a weak link would underestimate the real effect of blood pressure by up to half.

## 5. Logarithms: power laws and percentage effects

Many relationships are not straight lines but become straight after taking logarithms. A **power law** y = c·x^k becomes log y = log c + k log x: a straight line on log–log axes with slope k, the **elasticity**, the percentage change in y for a 1% change in x. An **exponential** relationship y = c·e^(gx) becomes log y = log c + gx, where a one-unit increase in x multiplies y by e^g, roughly a 100g% increase when g is small.

Animal metabolic rate scales with body mass roughly as mass^0.75 (Kleiber's law): a mouse and an elephant lie on the same straight line on log–log axes. Fitting on the log scale also handles the fact that errors in such data are usually proportional to the size of the value, and a straight-line fit on the original scale would be dominated by the largest animals.

::: math
\[ y = c\,x^k \iff \log y = \log c + k \log x; \qquad y = c\,e^{gx} \iff \log y = \log c + g\,x \]
In code: simulate metabolic rates for 60 species from 0.02 to 4,000 kg following rate = 3.4·mass^0.75 with 15% multiplicative noise; fit a straight line on the raw scale and on log–log axes; recover the exponent and its interval, and say what a doubling of mass does to metabolic rate.
:::

Predict before running: if the exponent is 0.75, by what factor does metabolic rate increase when body mass doubles?

```python type
mass_kg = np.exp(rng.uniform(math.log(0.02), math.log(4000), 60))
rate = 3.4 * mass_kg ** 0.75 * np.exp(rng.normal(0, 0.15, 60))
raw = stats.linregress(mass_kg, rate)
logfit = stats.linregress(np.log(mass_kg), np.log(rate))
tc58 = stats.t.ppf(0.975, 58)
print(f"raw-scale fit: slope {raw.slope:.3f} W per kg, R^2 {raw.rvalue ** 2:.3f}; predicted rate for a 0.02 kg mouse {raw.intercept + raw.slope * 0.02:.1f} W")
print(f"log-log fit: exponent {logfit.slope:.3f} +/- {tc58 * logfit.stderr:.3f}, constant {math.exp(logfit.intercept):.2f}, R^2 {logfit.rvalue ** 2:.4f}")
print(f"doubling mass multiplies metabolic rate by 2^k = {2 ** logfit.slope:.3f}; mouse predicted {math.exp(logfit.intercept) * 0.02 ** logfit.slope:.3f} W")
```

```output
raw-scale fit: slope 0.489 W per kg, R^2 0.934; predicted rate for a 0.02 kg mouse 29.8 W
log-log fit: exponent 0.743 +/- 0.012, constant 3.48, R^2 0.9964
doubling mass multiplies metabolic rate by 2^k = 1.673; mouse predicted 0.190 W
```

On the raw scale, the line is dominated by the few largest animals; its R² looks respectable, but it predicts a nonsensical rate for a mouse because the intercept, fitted for elephants, swamps everything at the small end. On log–log axes the points fall on a straight line with R² above 0.99, and the exponent is recovered as about 0.75 with a narrow interval. Doubling body mass multiplies metabolic rate by about 2^0.75 ≈ 1.68: larger animals burn more energy in total but less per kilogram. The right scale turns a misleading fit into a law.

::: challenge Fitting a power law [medium]
Write `power_law_fit(x, y)` returning (c, k) for the best-fitting power law y = c·x^k, by fitting a straight line to log y against log x.
```python starter
def power_law_fit(x, y):
    b, a = np.polyfit(x, y, 1)
    return a, b
```
```python solution
def power_law_fit(x, y):
    k, logc = np.polyfit(np.log(x), np.log(y), 1)
    return math.exp(logc), k
```
```python test
_c, _k = power_law_fit(mass_kg, rate)
assert abs(_k - logfit.slope) < 1e-10 and abs(_c - math.exp(logfit.intercept)) < 1e-8, "Kleiber's law data."
_c2, _k2 = power_law_fit([1, 2, 4, 8], [5, 20, 80, 320])
assert abs(_k2 - 2) < 1e-10 and abs(_c2 - 5) < 1e-9, "Exactly y = 5 x^2."
"SUCCESS: You fitted a power law on log-log axes."
```
Hint: `np.polyfit(np.log(x), np.log(y), 1)` returns the slope k and the intercept log c.
:::

## Reference: linear regression in depth

- b = r s_y/s_x; the line passes through (x̄, ȳ); y on x and x on y differ (product of slopes = r²).
- SE(b) = s/√Σ(x − x̄)², s² = Σe²/(n − 2); spread out the x values to pin down the slope.
- Mean response: ŷ ± t s√(1/n + (x₀ − x̄)²/S_xx); new case: add 1 under the root; both widen away from x̄; extrapolation is risky.
- Noise in x attenuates the slope by λ = Var(x)/(Var(x) + Var(u)); more data does not fix it.
- Logs: power laws are straight on log–log axes (slope = elasticity); exponentials on semi-log axes.

As a transfer task, a used-car dataset has prices that fall with age. Simulate 300 cars whose price falls by about 15% per year from £25,000 new, with 20% multiplicative noise. Fit price against age on the raw scale and log price against age, compare the residual patterns, and convert the log-scale slope into an annual percentage depreciation with a 95% interval. Then give the 95% prediction interval for the price of one particular 6-year-old car, in pounds. The next lesson looks at what the residuals reveal: residual analysis.
