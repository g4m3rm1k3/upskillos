# Multiple and polynomial regression

Most outcomes depend on more than one thing. A house's price depends on its size, its age and its location; a patient's blood pressure on age, weight and medication. **Multiple regression** fits y = β₀ + β₁x₁ + β₂x₂ + … + ε, and each coefficient βⱼ estimates how y changes with xⱼ *when the other predictors are held fixed*. That phrase is the method's power and its trap: it lets regression separate effects that are tangled together in the data, but only for the predictors that are actually included, and only as well as the data allow.

[Least squares](#/notebook-lab?lesson=math-least-squares) solved the matrix problem and [fitting a line](#/notebook-lab?lesson=math-fitting-a-line) warned about over-flexible curves. This lesson uses multiple regression as a statistical tool. It shows how leaving out a related predictor biases the others, how strongly correlated predictors make coefficients unstable, how to include categories and let slopes differ between groups, how to choose a polynomial's degree honestly with **cross-validation**, and how to compare nested models with adjusted R² and the F test.

Prerequisites: [residual analysis](#/notebook-lab?lesson=math-residuals), [linear regression in depth](#/notebook-lab?lesson=math-regression-in-depth) and [least squares](#/notebook-lab?lesson=math-least-squares). Run the demos in order: the first one imports the libraries the rest use.

## 1. Holding other things fixed, and omitted-variable bias

With several predictors stacked as columns of a matrix X (plus a column of ones), the least-squares coefficients are β̂ = (XᵀX)⁻¹Xᵀy, computed in practice with `np.linalg.lstsq`. The coefficient on x₁ is the change in y per unit of x₁ among cases with the same values of the other predictors. When x₁ and x₂ are correlated, this can differ greatly from the simple regression of y on x₁ alone.

If a predictor that affects y and is correlated with x₁ is left out, its effect is wrongly credited to x₁: **omitted-variable bias**. The simple slope equals β₁ + β₂·δ, where δ is the slope of x₂ on x₁. The demo models house prices that rise with floor area and fall with distance from the city centre, where bigger houses tend to be further out. Leaving distance out makes floor area look much less valuable than it is.

::: math
\[ \hat\beta = (X^T X)^{-1} X^T y, \qquad \text{omitting } x_2: \ E[\hat b_1] = \beta_1 + \beta_2\,\delta, \quad \delta = \text{slope of } x_2 \text{ on } x_1 \]
In code: simulate 2,000 houses with price = 50 + 2.0·area − 8·distance (thousands of pounds, area in m², distance in km), where distance rises with area; fit price on area alone and on both; check the simple slope against β₁ + β₂δ.
:::

Predict before running: in the regression of price on area alone, will the slope be above or below the true value of 2.0?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(89)
n = 2000
area = rng.uniform(50, 200, n)
distance = 2 + 0.08 * area + rng.normal(0, 3, n)
price = 50 + 2.0 * area - 8.0 * distance + rng.normal(0, 25, n)
def ols(X, y):
    beta, *_ = np.linalg.lstsq(X, y, rcond=None)
    return beta
ones = np.ones(n)
b_simple = ols(np.column_stack([ones, area]), price)
b_both = ols(np.column_stack([ones, area, distance]), price)
delta = ols(np.column_stack([ones, area]), distance)[1]
print(f"price on area alone: slope {b_simple[1]:.3f} per m^2")
print(f"price on area and distance: area {b_both[1]:.3f} per m^2, distance {b_both[2]:.3f} per km")
print(f"delta (distance per m^2) {delta:.4f}; beta1 + beta2*delta = {b_both[1] + b_both[2] * delta:.3f}")
print(f"correlation of area and distance {np.corrcoef(area, distance)[0, 1]:.3f}")
```

```output
price on area alone: slope 1.369 per m^2
price on area and distance: area 1.978 per m^2, distance -7.789 per km
delta (distance per m^2) 0.0781; beta1 + beta2*delta = 1.369
correlation of area and distance 0.756
```

On its own, floor area appears to add only about £1,370 per square metre. Including distance, the coefficient on area is about £1,980 per square metre, close to the true £2,000, and each kilometre from the centre costs about £7,800. The simple slope is exactly β₁ + β₂δ: each extra square metre comes with about 0.078 km more distance on average, worth about −£610, which the simple regression silently subtracts. Any coefficient is only "holding fixed" the variables that are in the model.

## 2. Correlated predictors: multicollinearity

When predictors are strongly correlated with each other, the data contain little information about their separate effects: there are few cases where one is high and the other low. The coefficients then have large standard errors and can swing wildly, even changing sign, between similar samples, while the model's predictions stay perfectly good. This is **multicollinearity**.

The **variance inflation factor** measures it: VIFⱼ = 1/(1 − Rⱼ²), where Rⱼ² is the R² from regressing xⱼ on the other predictors. It is the factor by which the variance of β̂ⱼ is inflated compared with uncorrelated predictors. Values above about 10 indicate serious trouble. The demo fits a model with two nearly interchangeable predictors, outdoor temperature measured by two nearby stations, predicting energy demand.

::: math
\[ \operatorname{VIF}_j = \frac{1}{1 - R_j^2}, \qquad \operatorname{Var}(\hat\beta_j) = \frac{\sigma^2}{(n - 1)\,s_{x_j}^2}\,\operatorname{VIF}_j \]
In code: simulate 1,000 samples of 100 days where demand depends on temperature, measured by two stations whose readings correlate at about 0.99; fit demand on both; report the VIF, the spread of each coefficient across samples, how often a coefficient has the wrong sign, and the spread of their sum.
:::

Predict before running: each station's true coefficient is −1.5. In what fraction of samples will one of them come out positive?

```python type
def vif(X):
    out = []
    for j in range(X.shape[1]):
        others = np.column_stack([np.ones(len(X)), np.delete(X, j, axis=1)])
        fitted = others @ ols(others, X[:, j])
        r2 = 1 - np.sum((X[:, j] - fitted) ** 2) / np.sum((X[:, j] - X[:, j].mean()) ** 2)
        out.append(1 / (1 - r2))
    return np.array(out)
coefs, wrong = [], 0
for _ in range(1000):
    temp = rng.normal(12, 6, 100)
    st1 = temp + rng.normal(0, 0.6, 100)
    st2 = temp + rng.normal(0, 0.6, 100)
    demand = 200 - 1.5 * st1 - 1.5 * st2 + rng.normal(0, 8, 100)
    b = ols(np.column_stack([np.ones(100), st1, st2]), demand)
    coefs.append(b[1:]); wrong += (b[1] > 0) or (b[2] > 0)
coefs = np.array(coefs)
print(f"VIF of the two stations in the last sample: {np.round(vif(np.column_stack([st1, st2])), 1).tolist()}")
print(f"station 1 coefficient: mean {coefs[:, 0].mean():.2f}, sd {coefs[:, 0].std():.2f}; station 2: mean {coefs[:, 1].mean():.2f}, sd {coefs[:, 1].std():.2f}")
print(f"samples with a positive (wrong-sign) coefficient: {wrong / 1000:.3f}; sum of the two: mean {coefs.sum(axis=1).mean():.2f}, sd {coefs.sum(axis=1).std():.3f}")
```

```output
VIF of the two stations in the last sample: [59.9, 59.9]
station 1 coefficient: mean -1.47, sd 0.96; station 2: mean -1.53, sd 0.95
samples with a positive (wrong-sign) coefficient: 0.108; sum of the two: mean -3.00, sd 0.138
```

The two stations' readings are so similar that each has a VIF around 60. Each coefficient averages close to the right value, −1.5, but varies from sample to sample with a standard deviation of about 0.95, and in about 11% of samples one of them comes out positive, as if warmer weather at one station raised demand. Their sum, the combined effect of temperature, is estimated very precisely. The model knows that temperature matters, but cannot tell which station's reading deserves the credit. The fix is to combine or drop redundant predictors, not to interpret the separate coefficients.

::: challenge Variance inflation factor [easy]
Write `vif_from_r2(r2)` returning 1/(1 − R²), and `vif_two(x1, x2)` returning the VIF for either of two predictors, which for two predictors equals 1/(1 − r²) where r is their correlation.
```python starter
def vif_from_r2(r2):
    return 1 + r2
def vif_two(x1, x2):
    return 1.0
```
```python solution
def vif_from_r2(r2):
    return 1 / (1 - r2)
def vif_two(x1, x2):
    r = np.corrcoef(x1, x2)[0, 1]
    return 1 / (1 - r ** 2)
```
```python test
assert abs(vif_from_r2(0.9) - 10) < 1e-9, "R^2 0.9 gives VIF 10."
assert abs(vif_two(st1, st2) - vif(np.column_stack([st1, st2]))[0]) < 1e-6, "Matches the regression-based VIF."
_r = np.random.default_rng(13)
assert vif_two(_r.standard_normal(5000), _r.standard_normal(5000)) < 1.01, "Unrelated predictors: VIF about 1."
"SUCCESS: You measured multicollinearity."
```
Hint: With two predictors, the R² of one on the other is the square of their correlation.
:::

## 3. Categories and interactions

A categorical predictor, such as region or treatment group, enters a regression through **dummy variables**: one column per category except a reference category, each 1 for cases in that category and 0 otherwise. Each dummy's coefficient is the difference between its category and the reference, holding other predictors fixed. Including a dummy for every category as well as an intercept makes the columns linearly dependent, the "dummy variable trap".

An **interaction** term, the product of two predictors, lets the effect of one depend on the other. With a dummy d for group B and a numeric x, the model y = β₀ + β₁x + β₂d + β₃(x·d) gives group A the slope β₁ and group B the slope β₁ + β₃. The demo models salary against years of experience in two departments where salaries start similar but grow at different rates.

::: math
\[ y = \beta_0 + \beta_1 x + \beta_2 d + \beta_3\,x d + \varepsilon: \quad \text{group A slope } \beta_1, \ \text{group B slope } \beta_1 + \beta_3, \ \text{difference at } x: \beta_2 + \beta_3 x \]
In code: simulate 400 employees in two departments, starting near £30,000 and gaining £1,200 per year in department A and £2,000 per year in B; fit models without and with the interaction; compare their estimates of the department gap at 2 and 15 years.
:::

Predict before running: the model without an interaction gives one department gap for everyone. Is it closer to the true gap at 2 years or at 15 years?

```python type
m = 400
years = rng.uniform(0, 20, m)
dept_b = (rng.random(m) < 0.5).astype(float)
salary = 30_000 + 1_200 * years + 1_000 * dept_b + 800 * years * dept_b + rng.normal(0, 3_000, m)
X_add = np.column_stack([np.ones(m), years, dept_b])
X_int = np.column_stack([X_add, years * dept_b])
b_add = ols(X_add, salary); b_int = ols(X_int, salary)
print(f"no interaction: slope {b_add[1]:,.0f} per year for both; department B gap {b_add[2]:,.0f}")
print(f"with interaction: A slope {b_int[1]:,.0f}, B slope {b_int[1] + b_int[3]:,.0f}; gap at 0 years {b_int[2]:,.0f}")
for yrs in (2, 15):
    true_gap = 1_000 + 800 * yrs
    print(f"gap at {yrs:2d} years: true {true_gap:,}; additive model {b_add[2]:,.0f}; interaction model {b_int[2] + b_int[3] * yrs:,.0f}")
```

```output
no interaction: slope 1,560 per year for both; department B gap 9,110
with interaction: A slope 1,118, B slope 1,982; gap at 0 years 324
gap at  2 years: true 2,600; additive model 9,110; interaction model 2,051
gap at 15 years: true 13,000; additive model 9,110; interaction model 13,275
```

The model without an interaction forces both departments onto parallel lines with a common slope of about £1,600 per year and a single gap of about £9,000. The interaction model recovers the two slopes, about £1,200 and £2,000 per year, and a gap that grows with experience. At 2 years the true gap is £2,600 and at 15 years £13,000; the additive model's single figure is wrong for both, too large for new staff and too small for experienced ones. When effects differ between groups, the interaction is the finding.

## 4. Polynomial degree and cross-validation

Adding powers of x, x², x³, …, lets a linear model fit curves; the model is still linear in its coefficients, so least squares applies. But each extra term lets the curve follow the noise more closely. R² on the data used to fit the model always rises with the degree, so it cannot choose the degree. The honest measure is how well the model predicts data it has *not* seen.

**k-fold cross-validation** estimates this. Split the data into k parts; for each part, fit the model to the other k − 1 parts and measure the prediction error on the held-out part; average the k errors. The degree with the smallest cross-validated error is the best choice for prediction. The demo fits polynomials of degree 1 to 12 to noisy data from a gentle curve.

::: math
\[ \text{CV}_k = \frac1n \sum_{f=1}^k \sum_{i \in \text{fold } f} \big(y_i - \hat y_i^{(-f)}\big)^2 \]
In code: simulate 60 points from y = sin(x) + 0.3x on [0, 6] with noise sd 0.4; for degrees 1 to 12, compute the training mean squared error and the 5-fold cross-validated error (with the same folds for every degree); report the best degree.
:::

Predict before running: which degree will give the smallest training error, and which the smallest cross-validated error?

```python type
xp = np.sort(rng.uniform(0, 6, 60))
yp = np.sin(xp) + 0.3 * xp + rng.normal(0, 0.4, 60)
folds = rng.permutation(60) % 5
def design(x, deg):
    return np.vander((x - 3) / 3, deg + 1, increasing=True)
def cv_error(x, y, deg, folds):
    err = 0.0
    for f in range(folds.max() + 1):
        tr, te = folds != f, folds == f
        b = ols(design(x[tr], deg), y[tr])
        err += np.sum((y[te] - design(x[te], deg) @ b) ** 2)
    return err / len(x)
rows = []
for deg in range(1, 13):
    b = ols(design(xp, deg), yp)
    train = np.mean((yp - design(xp, deg) @ b) ** 2)
    rows.append((deg, train, cv_error(xp, yp, deg, folds)))
table = pd.DataFrame(rows, columns=["degree", "train MSE", "5-fold CV MSE"])
print(table.round(4).to_string(index=False))
best = table.loc[table["5-fold CV MSE"].idxmin(), "degree"]
print(f"smallest training error at degree {table.loc[table['train MSE'].idxmin(), 'degree']}; smallest CV error at degree {best}; noise variance 0.16")
```

```output
 degree  train MSE  5-fold CV MSE
      1     0.2677         0.2899
      2     0.2536         0.3079
      3     0.1327         0.1484
      4     0.1295         0.1516
      5     0.1120         0.1490
      6     0.1120         0.1584
      7     0.1105         0.1577
      8     0.1101         0.1688
      9     0.1096         0.1838
     10     0.1052         0.1613
     11     0.1052         0.1681
     12     0.1047         0.2020
smallest training error at degree 12; smallest CV error at degree 3; noise variance 0.16
```

The training error falls at every step, from about 0.27 for a straight line to its lowest at degree 12, well below the true noise variance of 0.16: the high-degree polynomials are fitting noise. The cross-validated error drops sharply at degree 3, to about 0.15, stays between about 0.15 and 0.17 through the middle degrees, then climbs to about 0.20 at degree 12 as the curves start to swing between points. A low degree, around 3, predicts best. Cross-validation measures what the model is for, predicting new data, rather than how closely it hugs the old.

::: challenge k-fold cross-validation [medium]
Write `kfold_mse(x, y, deg, k, seed)` returning the k-fold cross-validated mean squared error of a polynomial of degree `deg`, assigning folds with `np.random.default_rng(seed).permutation(len(x)) % k` and using the `design` function from the demo.
```python starter
def kfold_mse(x, y, deg, k, seed):
    b = ols(design(x, deg), y)
    return float(np.mean((y - design(x, deg) @ b) ** 2))
```
```python solution
def kfold_mse(x, y, deg, k, seed):
    f_ = np.random.default_rng(seed).permutation(len(x)) % k
    err = 0.0
    for f in range(k):
        tr, te = f_ != f, f_ == f
        b = ols(design(x[tr], deg), y[tr])
        err += np.sum((y[te] - design(x[te], deg) @ b) ** 2)
    return float(err / len(x))
```
```python test
assert kfold_mse(xp, yp, 10, 5, 0) > kfold_mse(xp, yp, 3, 5, 0), "Degree 10 predicts worse than degree 3."
_f = np.random.default_rng(1).permutation(60) % 5
assert abs(kfold_mse(xp, yp, 4, 5, 1) - cv_error(xp, yp, 4, _f)) < 1e-10, "Matches the demo's function with the same folds."
assert kfold_mse(xp, yp, 3, 5, 2) > np.mean((yp - design(xp, 3) @ ols(design(xp, 3), yp)) ** 2), "Held-out error exceeds training error."
"SUCCESS: You cross-validated a model."
```
Hint: Build the fold labels from the seed, then for each fold fit on the other folds and add the squared errors on the held-out fold.
:::

## 5. Comparing nested models: adjusted R² and the F test

R² never falls when a predictor is added, even a useless one. **Adjusted R²**, 1 − (1 − R²)(n − 1)/(n − p − 1) for p predictors, charges a penalty for each predictor and falls when an addition does not improve the fit enough to pay for itself. For two **nested** models, where the larger contains all the smaller's predictors plus q more, the **F test** asks whether the extra predictors together reduce the residual sum of squares more than chance would: F = ((RSS₀ − RSS₁)/q)/(RSS₁/(n − p₁ − 1)), compared with an F distribution with q and n − p₁ − 1 degrees of freedom.

The F test examines a group of predictors at once, which matters when they are correlated: each may look non-significant on its own while together they matter. The demo adds five pure-noise predictors to a model, and then two correlated predictors that matter together.

::: math
\[ R^2_{\text{adj}} = 1 - (1 - R^2)\frac{n - 1}{n - p - 1}, \qquad F = \frac{(\text{RSS}_0 - \text{RSS}_1)/q}{\text{RSS}_1/(n - p_1 - 1)} \]
In code: with 80 observations, compare a model with one real predictor against the same model plus five noise columns (R², adjusted R², F test); then add two highly correlated predictors with a joint effect and compare their individual t tests with the joint F test.
:::

Predict before running: when the five noise predictors are added, will R² rise, and will adjusted R² rise?

```python type
def fit_stats(X, y):
    b = ols(X, y)
    rss = np.sum((y - X @ b) ** 2)
    tss = np.sum((y - y.mean()) ** 2)
    p_ = X.shape[1] - 1
    r2 = 1 - rss / tss
    return b, rss, r2, 1 - (1 - r2) * (len(y) - 1) / (len(y) - p_ - 1)
def f_test(X0, X1, y):
    _, rss0, _, _ = fit_stats(X0, y); _, rss1, _, _ = fit_stats(X1, y)
    q = X1.shape[1] - X0.shape[1]; df = len(y) - X1.shape[1]
    F = ((rss0 - rss1) / q) / (rss1 / df)
    return F, stats.f.sf(F, q, df)
n2 = 80
x_real = rng.normal(0, 1, n2)
y2 = 3 + 2 * x_real + rng.normal(0, 2, n2)
X0 = np.column_stack([np.ones(n2), x_real])
X1 = np.column_stack([X0, rng.normal(0, 1, (n2, 5))])
for name, X in (("real predictor only", X0), ("plus 5 noise columns", X1)):
    _, _, r2, r2a = fit_stats(X, y2)
    print(f"{name:21s}: R^2 {r2:.4f}, adjusted R^2 {r2a:.4f}")
F, p = f_test(X0, X1, y2)
print(f"F test for the 5 noise columns: F = {F:.2f}, p = {p:.3f}")
z = rng.normal(0, 1, n2)
w1 = z + rng.normal(0, 0.15, n2); w2 = z + rng.normal(0, 0.15, n2)
y3 = 3 + 2 * x_real + 0.6 * w1 + 0.6 * w2 + rng.normal(0, 2, n2)
Xw = np.column_stack([X0, w1, w2])
b, rss, _, _ = fit_stats(Xw, y3)
s2 = rss / (n2 - 4)
se = np.sqrt(np.diag(s2 * np.linalg.inv(Xw.T @ Xw)))
print(f"w1, w2 individually: t = {b[2] / se[2]:.2f}, {b[3] / se[3]:.2f} (p = {2 * stats.t.sf(abs(b[2] / se[2]), n2 - 4):.3f}, {2 * stats.t.sf(abs(b[3] / se[3]), n2 - 4):.3f})")
F2, p2 = f_test(X0, Xw, y3)
print(f"w1 and w2 jointly: F = {F2:.2f}, p = {p2:.2e}")
```

```output
real predictor only  : R^2 0.4191, adjusted R^2 0.4117
plus 5 noise columns : R^2 0.4443, adjusted R^2 0.3987
F test for the 5 noise columns: F = 0.66, p = 0.653
w1, w2 individually: t = 0.68, 0.34 (p = 0.499, 0.734)
w1 and w2 jointly: F = 17.80, p = 4.58e-07
```

Adding five columns of pure noise raises R² slightly, as it always must, but adjusted R² falls, and the F test for the five columns gives a large p-value: they add nothing. For the two correlated predictors, each individual t test is weak, because the model cannot separate their effects, yet the joint F test is highly significant: together they clearly matter. Judging correlated predictors one at a time can throw away a real effect.

## Reference: multiple and polynomial regression

- β̂ = (XᵀX)⁻¹Xᵀy (use lstsq); each coefficient holds the *included* predictors fixed.
- Omitted-variable bias: simple slope = β₁ + β₂δ; include confounders.
- Multicollinearity: VIF = 1/(1 − Rⱼ²) > 10 means unstable coefficients; predictions and sums of effects remain precise.
- Categories by dummy variables (one fewer than categories); interactions x·d give each group its own slope.
- Choose polynomial degree (or any complexity) by k-fold cross-validation, not training R².
- Adjusted R² penalises predictors; the F test compares nested models and tests correlated predictors jointly.

As a transfer task, simulate 500 used cars whose price depends on age, mileage (strongly correlated with age), engine size and fuel type (petrol, diesel, electric), with electric cars losing value faster with age. Fit a model with dummies and an age × electric interaction, report the VIFs, and test mileage and age jointly with an F test. Then use 10-fold cross-validation to decide whether adding age² improves predictions. The next lesson compares the means of several groups at once: ANOVA and experimental design.
