# Visualising distributions

Summary numbers can hide almost anything. Two data sets can share a mean, a standard deviation and even a median, yet one has a single peak and the other two; one is smooth and the other has a cluster of errors at zero. A good picture shows the shape of the data at a glance, and it is usually the fastest way to find mistakes, outliers and structure that no summary would reveal. But pictures can also mislead: a histogram with the wrong bins can hide a second peak, a box plot cannot show one at all, and a scatter of a hundred thousand points can be a solid blot.

This lesson treats each standard picture of a distribution as a summary with choices and blind spots. It chooses histogram bins by rule and shows what bad bins hide, shows two data sets that a box plot cannot tell apart, compares groups with **empirical cdf** plots, uses logarithmic scales for data spanning orders of magnitude, and handles **overplotting** when there are too many points to see. Each demo prints the numbers behind the picture, so you can check what the plot should show.

Prerequisites: [descriptive statistics](#/notebook-lab?lesson=math-descriptive-statistics) and [continuous distributions and densities](#/notebook-lab?lesson=math-continuous-distributions). Run the demos in order: the first one imports the libraries the rest use.

## 1. Histograms: choosing the bins

A histogram divides the range into bins and draws a bar for each, with height proportional to the count (or, scaled as a [density](#/notebook-lab?lesson=math-continuous-distributions), so that the total area is 1). The picture depends heavily on the bin width. Too few bins merge distinct features; too many make every bar noisy. Two common rules choose the number automatically. **Sturges' rule**, k = 1 + log₂ n, assumes roughly normal data and gives too few bins for large samples. The **Freedman–Diaconis rule** sets the bin width to 2·IQR·n^(−1/3), which uses a robust measure of spread and adapts to the sample size; it is usually the better default.

The demo uses reaction times from a task where some participants responded fast and others slowly, giving two peaks close together. It counts the peaks each choice of bins shows.

::: math
\[ k_{\text{Sturges}} = \lceil 1 + \log_2 n \rceil, \qquad h_{\text{FD}} = \frac{2\,\text{IQR}}{n^{1/3}}, \quad k_{\text{FD}} = \Big\lceil \frac{\max - \min}{h_{\text{FD}}} \Big\rceil \]
In code: draw 3,000 reaction times from a mixture of N(420, 40²) and N(560, 45²) ms; compute the Sturges and Freedman–Diaconis bin counts; for 4, Sturges, Freedman–Diaconis and 300 bins, count the local peaks in the histogram, and draw the Freedman–Diaconis histogram.
:::

Predict before running: with only 4 bins, how many peaks will the histogram show?

```python type
import math
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats

rng = np.random.default_rng(53)
n = 3000
fast = rng.random(n) < 0.55
rt = np.where(fast, rng.normal(420, 40, n), rng.normal(560, 45, n))
k_sturges = math.ceil(1 + math.log2(n))
iqr = np.subtract(*np.percentile(rt, [75, 25]))
h_fd = 2 * iqr / n ** (1 / 3)
k_fd = math.ceil((rt.max() - rt.min()) / h_fd)
def count_peaks(counts, min_height):
    c = np.concatenate([[0], counts, [0]])
    return int(np.sum((c[1:-1] > c[:-2]) & (c[1:-1] >= c[2:]) & (c[1:-1] >= min_height)))
for label, k in (("4 bins", 4), (f"Sturges ({k_sturges})", k_sturges), (f"Freedman-Diaconis ({k_fd})", k_fd), ("300 bins", 300)):
    counts, _ = np.histogram(rt, bins=k)
    print(f"{label:24s}: bin width {(rt.max() - rt.min()) / k:6.1f} ms, peaks shown {count_peaks(counts, 0.2 * counts.max())}")
plt.hist(rt, bins=k_fd, density=True, color="steelblue", alpha=0.8)
plt.xlabel("reaction time (ms)"); plt.ylabel("density"); plt.show()
```

```output
4 bins                  : bin width  113.3 ms, peaks shown 1
Sturges (13)            : bin width   34.9 ms, peaks shown 2
Freedman-Diaconis (24)  : bin width   18.9 ms, peaks shown 2
300 bins                : bin width    1.5 ms, peaks shown 61
```

With 4 bins the two groups merge into a single broad hump. Sturges' rule gives 13 bins and the Freedman–Diaconis rule 24, narrower bins that both show the two peaks at about 420 and 560 ms. With 300 bins every bar holds only a handful of values and random noise creates many spurious peaks. The bin width is a choice about how much detail to show; trying more than one is part of looking at data honestly.

::: challenge The Freedman–Diaconis rule [easy]
Write `fd_bins(xs)` returning the number of bins the Freedman–Diaconis rule gives: bin width h = 2·IQR·n^(−1/3), number of bins ⌈(max − min)/h⌉. Compute the IQR with `np.percentile(xs, [75, 25])`.
```python starter
def fd_bins(xs):
    return math.ceil(1 + math.log2(len(xs)))
```
```python solution
def fd_bins(xs):
    xs = np.asarray(xs, dtype=float)
    q3, q1 = np.percentile(xs, [75, 25])
    h = 2 * (q3 - q1) / len(xs) ** (1 / 3)
    return math.ceil((xs.max() - xs.min()) / h)
```
```python test
assert fd_bins(rt) == k_fd, "The reaction-time data."
assert fd_bins(np.arange(2000)) == 13, "Evenly spaced values: IQR 999.5, h = 158.7, range 1999, so 12.6 rounds up to 13."
_rng = np.random.default_rng(7)
assert fd_bins(_rng.normal(0, 1, 8000)) > fd_bins(_rng.normal(0, 1, 1000)), "More data, more bins."
"SUCCESS: You chose histogram bins by rule."
```
Hint: The IQR is q3 − q1; divide the range by the bin width and round up.
:::

## 2. What a box plot cannot show

A **box plot** draws the five-number summary: a box from Q1 to Q3 with a line at the median, "whiskers" reaching to the most extreme values within 1.5 IQR of the box, and individual points beyond them flagged as possible outliers. It is compact and excellent for comparing many groups side by side. But it shows only quantiles, so data sets with the same quartiles get the same box, however different their shapes.

The demo builds two data sets with nearly identical box plots: one roughly normal, one made of two separate clusters with a gap in the middle. A histogram or a **strip plot** (every point drawn, with a little random horizontal jitter so points do not overlap) shows the difference immediately.

::: math
\[ \text{box: } [Q_1, Q_3], \ \text{median line}, \qquad \text{whiskers to the furthest points within } [Q_1 - 1.5\,\text{IQR},\ Q_3 + 1.5\,\text{IQR}] \]
In code: create a normal sample and a two-cluster sample with matched quartiles; print their five-number summaries, means and standard deviations; count the values near the median in each; and draw box plots beside jittered strip plots.
:::

Predict before running: how many of the two-cluster sample's values lie within 0.25 of its median?

```python type
a = rng.normal(0, 1, 400)
q1a, meda, q3a = np.percentile(a, [25, 50, 75])
left = rng.uniform(q1a - 1.2, q1a + 0.05, 200)
right = rng.uniform(q3a - 0.05, q3a + 1.2, 200)
b = np.concatenate([left, right])
b = (b - np.percentile(b, 50)) / (np.percentile(b, 75) - np.percentile(b, 25)) * (q3a - q1a) + meda
for name, v in (("normal", a), ("two clusters", b)):
    five = np.percentile(v, [0, 25, 50, 75, 100])
    near = np.sum(np.abs(v - np.median(v)) < 0.25)
    print(f"{name:13s}: five-number summary {np.round(five, 2)}; mean {v.mean():+.2f}, sd {v.std(ddof=1):.2f}; values within 0.25 of the median: {near}")
fig, ax = plt.subplots(1, 2, figsize=(8, 3.5))
ax[0].boxplot([a, b]); ax[0].set_xticks([1, 2], ["normal", "two clusters"])
for i, v in enumerate((a, b), start=1):
    ax[1].plot(i + rng.uniform(-0.15, 0.15, len(v)), v, ".", alpha=0.4)
ax[1].set_xticks([1, 2], ["normal", "two clusters"]); plt.show()
```

```output
normal       : five-number summary [-2.61 -0.59  0.11  0.7   3.21]; mean +0.06, sd 1.00; values within 0.25 of the median: 92
two clusters : five-number summary [-0.84 -0.56  0.11  0.73  1.05]; mean +0.10, sd 0.66; values within 0.25 of the median: 0
```

The quartiles and medians agree to within a few hundredths and the boxes look almost the same; only the whiskers, which reach the extremes, differ. Yet 92 of the normal sample's values lie within 0.25 of its median, while the two-cluster sample has none there: its middle is empty. The strip plot shows this at once. A box plot is a good summary when you already know a distribution has one peak; when you do not, look at the points or a histogram first.

## 3. Comparing groups with empirical cdfs

To compare distributions across groups, overlaid histograms get cluttered and depend on the bins. The **empirical cdf**, the fraction of values at or below each x, needs no bins and puts every group on the same axes: a curve further to the right means larger values. The vertical gap between two curves at any x is the difference in the fraction of each group below x, and the largest such gap is the **Kolmogorov–Smirnov statistic**, which the hypothesis-testing lessons will turn into a test.

Empirical cdfs make quantiles easy to read: the median is where a curve crosses 0.5, and the 90th percentile where it crosses 0.9. They also show differences in spread: a steeper curve means less variable data. The demo compares delivery times from three couriers.

::: math
\[ \hat F(x) = \frac1n \#\{x_i \le x\}, \qquad D = \sup_x |\hat F_1(x) - \hat F_2(x)| \]
In code: simulate delivery times for three couriers, one fast and consistent, one with the same median but more variable, and one slower; compute each median and 90th percentile, the KS distance between each pair, and draw the three empirical cdfs.
:::

Predict before running: couriers A and B have the same median. Which has the higher 90th percentile?

```python type
couriers = {"A": rng.gamma(16, 3 / 16 * 1.0, 600) + 1, "B": rng.lognormal(math.log(3.9), 0.45, 600), "C": rng.gamma(16, 4.5 / 16, 600) + 1}
for name, t in couriers.items():
    print(f"courier {name}: median {np.median(t):.2f} days, 90th percentile {np.percentile(t, 90):.2f} days")
names = list(couriers)
for i in range(3):
    for j in range(i + 1, 3):
        D = stats.ks_2samp(couriers[names[i]], couriers[names[j]]).statistic
        print(f"KS distance {names[i]}-{names[j]}: {D:.3f}")
for name, t in couriers.items():
    xs = np.sort(t)
    plt.step(xs, np.arange(1, len(xs) + 1) / len(xs), where="post", label=name)
plt.xlabel("delivery time (days)"); plt.ylabel("fraction delivered"); plt.legend(); plt.show()
```

```output
courier A: median 4.00 days, 90th percentile 4.98 days
courier B: median 3.83 days, 90th percentile 6.97 days
courier C: median 5.39 days, 90th percentile 6.95 days
KS distance A-B: 0.208
KS distance A-C: 0.600
KS distance B-C: 0.502
```

Couriers A and B both have medians close to 4 days, but B's curve is much less steep: its 90th percentile is about 7.0 days against A's 5.0. Courier C's curve lies to the right of A's, with a median of about 5.4 days, and its 90th percentile matches B's. The KS distances summarise this: A and B are close in the middle but not in the tails, while C differs from both. A customer who needs a parcel within 6 days would read the answer directly off the curves at x = 6.

## 4. Logarithmic scales for data spanning orders of magnitude

Many quantities range over several orders of magnitude: city populations, company sizes, file sizes, earthquake energies. On an ordinary axis, a histogram of such data is one tall bar near zero and a long empty stretch to the right, with all the detail squashed. Plotting the **logarithm** spreads the data out, and for roughly lognormal data turns the histogram into a symmetric bell.

For data with a **power-law** tail, where P(X > x) falls like x^(−α), a different picture is revealing: plotting log P(X > x) against log x gives a straight line with slope −α. This survival plot on log–log axes is the standard way to spot power laws in the sizes of cities, word frequencies and network connections, and to estimate the tail exponent.

::: math
\[ \log X \sim N(\mu, \sigma^2) \text{ for lognormal data}, \qquad P(X > x) = (x/x_m)^{-\alpha} \implies \log P(X > x) = -\alpha \log x + \text{const} \]
In code: simulate 5,000 file sizes (lognormal) and 5,000 city populations (Pareto with α = 1.2); for the file sizes compare the skewness of the raw values and their logarithms; for the cities fit a line to log survival against log size and recover α; draw both pictures.
:::

Predict before running: what skewness will the logarithms of the lognormal file sizes have?

```python type
files = rng.lognormal(math.log(200_000), 1.6, 5000)
cities = 10_000 * (1 - rng.random(5000)) ** (-1 / 1.2)
print(f"file sizes: range {files.min():,.0f} to {files.max():,.0f} bytes; skewness raw {stats.skew(files):.1f}, of log10 {stats.skew(np.log10(files)):.3f}")
xs = np.sort(cities)
surv = 1 - np.arange(len(xs)) / len(xs)
keep = surv > 0.002
slope, intercept = np.polyfit(np.log10(xs[keep]), np.log10(surv[keep]), 1)
print(f"cities: range {xs.min():,.0f} to {xs.max():,.0f}; log-log survival slope {slope:.3f} -> alpha estimate {-slope:.3f} (true 1.2)")
fig, ax = plt.subplots(1, 2, figsize=(8, 3.5))
ax[0].hist(np.log10(files), bins=40); ax[0].set_xlabel("log10 file size")
ax[1].loglog(xs, surv, "."); ax[1].set_xlabel("population"); ax[1].set_ylabel("P(X > x)"); plt.show()
```

```output
file sizes: range 585 to 103,748,031 bytes; skewness raw 18.8, of log10 0.027
cities: range 10,000 to 27,029,750; log-log survival slope -1.231 -> alpha estimate 1.231 (true 1.2)
```

The file sizes run from a few hundred bytes to over a hundred million, and their raw skewness is huge; the logarithms have skewness near 0, a symmetric bell on the log scale. The city populations span more than three orders of magnitude, and on log–log axes their survival curve is close to a straight line whose slope recovers the tail exponent to within a few percent. Choosing the right scale is often the difference between a picture that shows nothing and one that shows the law behind the data.

## 5. Too many points: overplotting

A scatter plot of a few hundred points shows the relationship between two variables. With a hundred thousand, the points pile on top of each other and the plot becomes a solid blot: dense regions and moderately dense regions look the same, a problem called **overplotting**. Three fixes are common. Make points small and transparent, so overlapping points darken; use a **hexbin** or 2-D histogram, which counts points in small cells and colours each cell by its count; or plot a random subsample.

The demo makes 100,000 points where most lie in a broad cloud but 5% form a tight diagonal band. In a plain scatter plot the band is invisible inside the cloud; in a 2-D histogram it stands out, because its cells hold far more points than the cloud's.

::: math
\[ \text{cell count } c_{jk} = \#\{i : (x_i, y_i) \in \text{cell}_{jk}\}, \qquad \text{colour} \propto \log(1 + c_{jk}) \]
In code: generate the cloud and the hidden band; compute a 2-D histogram with cells 0.05 wide and compare cells on the band with cells just off it, and with what the cloud alone puts there; draw a plain scatter plot beside a hexbin plot with a logarithmic colour scale.
:::

Predict before running: the band has only 5% of the points. At the point (1.5, 1.5), on the band, will a cell hold more points than at (1.5, 1.0), just off it?

```python type
m = 100_000
cloud = rng.normal(0, 1, (int(m * 0.95), 2))
t = rng.uniform(-2, 2, int(m * 0.05))
band = np.column_stack([t, t + rng.normal(0, 0.05, len(t))])
pts = np.vstack([cloud, band])
H, xe, ye = np.histogram2d(pts[:, 0], pts[:, 1], bins=160, range=[[-4, 4], [-4, 4]])
xc = (xe[:-1] + xe[1:]) / 2; yc = (ye[:-1] + ye[1:]) / 2
on_band = np.abs(yc[None, :] - xc[:, None]) < 0.05
Hc, _, _ = np.histogram2d(cloud[:, 0], cloud[:, 1], bins=160, range=[[-4, 4], [-4, 4]])
print(f"highest cell count: all points {H.max():.0f}; cloud alone {Hc.max():.0f}")
i, j_on, j_off = np.searchsorted(xe, 1.5) - 1, np.searchsorted(ye, 1.5) - 1, np.searchsorted(ye, 1.0) - 1
print(f"cell at (1.5, 1.5), on the band: {H[i, j_on]:.0f} points; cell at (1.5, 1.0), off the band: {H[i, j_off]:.0f} points")
print(f"band cells: on average {np.mean(H[on_band] / np.maximum(Hc[on_band], 1)):.1f} times the count the cloud alone puts there")
print(f"share of points in the band: {len(band) / len(pts):.1%}")
fig, ax = plt.subplots(1, 2, figsize=(8, 3.5))
ax[0].plot(pts[:, 0], pts[:, 1], ".", markersize=2); ax[0].set_title("plain scatter")
ax[1].hexbin(pts[:, 0], pts[:, 1], gridsize=120, bins="log"); ax[1].set_title("hexbin, log counts"); plt.show()
```

```output
highest cell count: all points 70; cloud alone 50
cell at (1.5, 1.5), on the band: 30 points; cell at (1.5, 1.0), off the band: 5 points
band cells: on average 2.5 times the count the cloud alone puts there
share of points in the band: 5.0%
```

The densest cell overall holds 70 points, where the band crosses the middle of the cloud, against 50 for the cloud alone. Away from the centre the contrast is stronger: at (1.5, 1.5) a cell on the band holds 30 points, while a cell just off it at (1.5, 1.0) holds 5. Along its length the band multiplies the cloud's counts by about 2.5 on average: only 5% of the points, but packed into a narrow strip. In the plain scatter plot the central region is a solid mass whatever its density, so the band disappears; in the hexbin plot with logarithmic colouring it shows as a bright diagonal line. When a plot has more points than pixels, plot densities rather than points.

::: challenge Counting points in cells [medium]
Write `densest_cell(xs, ys, bins, lo, hi)` returning the largest number of points that fall in any cell of a bins × bins grid of equal squares covering [lo, hi] × [lo, hi] (points outside are ignored). Use `np.histogram2d`.
```python starter
def densest_cell(xs, ys, bins, lo, hi):
    return len(xs) / bins ** 2
```
```python solution
def densest_cell(xs, ys, bins, lo, hi):
    H, _, _ = np.histogram2d(xs, ys, bins=bins, range=[[lo, hi], [lo, hi]])
    return int(H.max())
```
```python test
assert densest_cell(pts[:, 0], pts[:, 1], 160, -4, 4) == int(H.max()), "The overplotting data."
assert densest_cell([0.1, 0.2, 0.3, 5.0], [0.1, 0.2, 0.3, 5.0], 2, 0, 1) == 3, "Three points share a cell; one is outside."
assert densest_cell([0.25, 0.75], [0.25, 0.75], 2, 0, 1) == 1, "Points in different cells."
"SUCCESS: You counted points per cell."
```
Hint: `np.histogram2d(xs, ys, bins=bins, range=[[lo, hi], [lo, hi]])` returns the counts first; take their maximum.
:::

## Reference: visualising distributions

- Histograms depend on bins: Sturges ⌈1 + log₂ n⌉ (too few for large n); Freedman–Diaconis width 2·IQR·n^(−1/3); try several.
- Box plots show only quantiles: bimodal and unimodal data can share a box; add a strip plot or histogram.
- Empirical cdfs compare groups without bins; read medians and percentiles directly; the largest gap is the KS distance.
- Log scales for data spanning orders of magnitude; power-law tails are straight lines on log–log survival plots.
- Overplotting: use transparency, hexbins or 2-D histograms with log colour, or subsample.

As a transfer task, simulate the heights of 2,000 adults as a mixture of two normal distributions (men and women) whose means differ by 13 cm with standard deviation 7 cm each. Decide whether the combined histogram shows two peaks with the Freedman–Diaconis rule, then find how large the difference in means must be before two peaks appear. Draw a box plot and an empirical cdf of the same data and say what each does and does not reveal. The next lesson studies how much a statistic varies from sample to sample: sampling distributions and standard error.
