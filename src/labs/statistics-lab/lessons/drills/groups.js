// Coding drills for modules 4 to 6. The format is described at the top of describe.js.
import { int, pick } from '../handwork.js'
import { NP, STATS, array, list, readings } from './make.js'

const two = (rng, na, nb, sa, sb, gap = 2) => `${NP}\n${STATS}\n\n${array('a', readings(rng, na, 50, sa))}\n${array('b', readings(rng, nb, 50 + gap, sb))}`
const xy = (rng, n = 7, noise = 5) => { const x = list(rng, n, 5, 40, true), k = pick(rng, [-2, -1, 2, 3]); return `${array('x', x)}\n${array('y', x.map(v => 100 + k * v + int(rng, -noise, noise)))}` }
const three = (rng, sd = 2) => { const n = int(rng, 4, 6); return ['a', 'b', 'c'].map(g => array(g, readings(rng, n, 50 + int(rng, 0, 4), sd))).join('\n') }
const table = rng => `${NP}\n${STATS}\n\n# rows: day, night.  columns: scratch, dent, crack\nseen = np.array([[${[0, 1, 2].map(() => int(rng, 12, 45)).join(', ')}],\n                 [${[0, 1, 2].map(() => int(rng, 12, 45)).join(', ')}]])`

export const twoGroupsDrills = {
  'stat-two-means': [
    { title: 'Two groups, one t', given: rng => two(rng, int(rng, 6, 9), int(rng, 6, 9), 2, 3),
      ask: 'Store the standard error of the gap in `se` (each group keeps its own variance), and t for `a` minus `b` in `t`.', wants: ['se', 't'],
      start: 'se = None\nt = None', solution: 'se = (a.var(ddof=1) / len(a) + b.var(ddof=1) / len(b)) ** 0.5\nt = (a.mean() - b.mean()) / se', hint: 'Each group’s variance ÷ its size. Add the two, then take the square root (`** 0.5`).', why: 'The variances add although the means are subtracted. This is Welch’s t.' },
    { title: 'An assumption nobody checked', fix: true, given: rng => two(rng, 12, 5, 1.2, 6, 3),
      ask: 'Group `b` is far noisier and smaller than `a`, but this test assumes equal spreads. Make it a **Welch** test.', wants: ['p'],
      start: 'p = stats.ttest_ind(a, b).pvalue', solution: 'p = stats.ttest_ind(a, b, equal_var=False).pvalue', hint: '`stats.ttest_ind` pools the variances unless you set `equal_var`.', why: 'With a small noisy group, pooling makes you far too sure. Welch costs almost nothing when the spreads are equal, so make it your habit.' },
    { title: 'One shared spread', given: rng => two(rng, int(rng, 5, 7), int(rng, 8, 11), 2, 2),
      ask: 'Store the pooled variance in `pooled`: the two sample variances, averaged with their degrees of freedom as weights.', wants: ['pooled'],
      start: 'pooled = None', solution: 'da, db = len(a) - 1, len(b) - 1\npooled = (da * a.var(ddof=1) + db * b.var(ddof=1)) / (da + db)', hint: 'Weights are n − 1 for each group. Divide by the sum of the weights.', why: 'The larger group knows more about the spread, so it gets more say. ANOVA’s MSW is this same idea for any number of groups.' },
  ],
  'stat-paired': [
    { title: 'Turn pairs into one column', given: rng => { const before = list(rng, int(rng, 6, 9), 60, 200); return `${NP}\n\n${array('before', before)}\n${array('after', before.map(v => v - int(rng, -2, 7)))}` },
      ask: 'Store the changes (after minus before) in `change`, and the paired t in `t`.', wants: ['change', 't'],
      start: 'change = None\nt = None', solution: 'change = after - before\nt = change.mean() / (change.std(ddof=1) / len(change) ** 0.5)', hint: 'Once you have `change`, it is a one-sample t against 0.', why: 'All that made one part different from another disappeared in the first line.' },
    { title: 'The pairs were thrown away', fix: true, given: rng => { const before = list(rng, 8, 60, 200); return `${NP}\n${STATS}\n\n${array('before', before)}   # the same 8 parts\n${array('after', before.map(v => v - int(rng, 1, 8)))}` },
      ask: 'The same parts were measured twice, but this test treats them as two separate groups, and finds nothing. Fix it.', wants: ['p'],
      start: 'p = stats.ttest_ind(before, after).pvalue', solution: 'p = stats.ttest_rel(before, after).pvalue', hint: 'The test for related samples is `stats.ttest_rel`.', why: 'The size of the effect is the same. Only the noise is different, because each part is now compared with itself.' },
    { title: 'How much did it change?', given: rng => { const before = list(rng, int(rng, 6, 9), 60, 200); return `${NP}\n${STATS}\n\nchange = np.array([${before.map(() => int(rng, -3, 9)).join(', ')}])   # after minus before, one per part` },
      ask: 'Store the 95% interval for the average change in `low` and `high`, and True in `clear` if it leaves out 0.', wants: ['low', 'high', 'clear'],
      start: 'low = None\nhigh = None\nclear = None', solution: 'se = change.std(ddof=1) / len(change) ** 0.5\nreach = stats.t.ppf(0.975, len(change) - 1) * se\nlow, high = change.mean() - reach, change.mean() + reach\nclear = low > 0 or high < 0', hint: 'It is the t interval for one sample. 0 is left out when both ends are on the same side of it.', why: 'This says the same as a paired test at α = 0.05, and it also tells you how big the change may be.' },
  ],
  'stat-two-props': [
    { title: 'Pool, then compare', given: rng => `bad_a, n_a = ${int(rng, 15, 40)}, ${int(rng, 300, 500)}\nbad_b, n_b = ${int(rng, 10, 30)}, ${int(rng, 300, 500)}`,
      ask: 'Store the pooled rate in `pooled`, and the z statistic for A minus B in `z`.', wants: ['pooled', 'z'],
      start: 'pooled = None\nz = None', solution: 'pooled = (bad_a + bad_b) / (n_a + n_b)\nse = (pooled * (1 - pooled) * (1 / n_a + 1 / n_b)) ** 0.5\nz = (bad_a / n_a - bad_b / n_b) / se', hint: 'All defects over all parts. Then √(pooled × (1 − pooled) × (1/n_a + 1/n_b)).', why: 'If the lines are the same, all the parts tell you about one rate.' },
    { title: 'An average of averages', fix: true, given: rng => `bad_a, n_a = ${int(rng, 2, 6)}, ${int(rng, 20, 50)}\nbad_b, n_b = ${int(rng, 10, 30)}, ${int(rng, 600, 900)}`,
      ask: 'The two samples have very different sizes, so this pooled rate is wrong. Fix it.', wants: ['pooled'],
      start: 'pooled = (bad_a / n_a + bad_b / n_b) / 2', solution: 'pooled = (bad_a + bad_b) / (n_a + n_b)', hint: 'Put all the parts into one pile before you divide.', why: 'Averaging the two rates gives 30 parts as much say as 800. Never average percentages with different bottoms.' },
    { title: 'Between how much and how much?', given: rng => `bad_old, n_old = ${int(rng, 30, 50)}, ${int(rng, 400, 600)}\nbad_new, n_new = ${int(rng, 12, 35)}, ${int(rng, 400, 600)}`,
      ask: 'Store the 95% interval for the **old rate minus the new rate** in `low` and `high`. Use 1.96, and do not pool.', wants: ['low', 'high'],
      start: 'low = None\nhigh = None', solution: 'old, new = bad_old / n_old, bad_new / n_new\nse = (old * (1 - old) / n_old + new * (1 - new) / n_new) ** 0.5\nlow, high = old - new - 1.96 * se, old - new + 1.96 * se', hint: 'Each rate has its own variance: rate × (1 − rate) ÷ n. Add the two under the root.', why: 'If the interval holds 0, you can’t yet say that anything improved. If it doesn’t, it also says by how much.' },
  ],
}

export const regressionDrills = {
  'stat-least-squares': [
    { title: 'Slope and start', given: rng => `${NP}\n\n${xy(rng)}`,
      ask: 'Without `polyfit`: store the least-squares slope in `slope`, and the value at x = 0 in `start`.', wants: ['slope', 'start'],
      start: 'slope = None\nstart = None', solution: 'dx, dy = x - x.mean(), y - y.mean()\nslope = (dx * dy).sum() / (dx ** 2).sum()\nstart = y.mean() - slope * x.mean()', hint: 'Sxy ÷ Sxx gives the slope. Then walk back from the middle point to x = 0.', why: '`np.polyfit(x, y, 1)` gives the same two numbers.' },
    { title: 'The better the fit, the lower the score', fix: true, given: rng => `${NP}\n\n${xy(rng, 7, 8)}\nslope, start = np.polyfit(x, y, 1)`,
      ask: 'This “R²” goes down when the line fits better. Fix it.', wants: ['r2'],
      start: 'misses = y - (start + slope * x)\nr2 = (misses ** 2).sum() / ((y - y.mean()) ** 2).sum()', solution: 'misses = y - (start + slope * x)\nr2 = 1 - (misses ** 2).sum() / ((y - y.mean()) ** 2).sum()', hint: 'It works out the share that is **left over**. You want the share that was explained.', why: 'Left over ÷ total is what the line could not do. R² is the rest.' },
    { title: 'Predict, but not too far', given: rng => `${NP}\n\n${xy(rng)}\nnew_x = ${int(rng, 1, 60)}`,
      ask: 'Fit the line with `np.polyfit(x, y, 1)`. Store the prediction at `new_x` in `guess`, and True in `inside` if `new_x` is within the range of the data.', wants: ['guess', 'inside'],
      start: 'guess = None\ninside = None', solution: 'slope, start = np.polyfit(x, y, 1)\nguess = start + slope * new_x\ninside = x.min() <= new_x <= x.max()', hint: '`np.polyfit(x, y, 1)` returns the slope first, then the start.', why: 'The line will answer for any x at all. Only inside the data do you have a reason to believe it.' },
  ],
  'stat-slope-test': [
    { title: 'Could the slope be zero?', given: rng => `${NP}\n${STATS}\n\n${xy(rng, 8, 25)}`,
      ask: 'Use `stats.linregress(x, y)`. Store the slope’s t in `t`, and its p-value in `p`.', wants: ['t', 'p'],
      start: 'fit = stats.linregress(x, y)\nt = None\np = None', solution: 'fit = stats.linregress(x, y)\nt = fit.slope / fit.stderr\np = fit.pvalue', hint: 'The result has `.slope`, `.stderr` and `.pvalue`.', why: 'Once more: the estimate, divided by its own wobble.' },
    { title: 'Too confident about one new part', fix: true, given: rng => `${NP}\n${STATS}\n\n${xy(rng, 8, 10)}\nfit = stats.linregress(x, y)\nmisses = y - (fit.intercept + fit.slope * x)\ns = ((misses ** 2).sum() / (len(x) - 2)) ** 0.5\nsxx = ((x - x.mean()) ** 2).sum()\nnew_x = 20`,
      ask: 'This is the standard error for the **average** y at `new_x`. You need the one for a **single new part**. Fix it.', wants: ['se_new'],
      start: 'se_new = s * (1 / len(x) + (new_x - x.mean()) ** 2 / sxx) ** 0.5', solution: 'se_new = s * (1 + 1 / len(x) + (new_x - x.mean()) ** 2 / sxx) ** 0.5', hint: 'One new part brings its own scatter, which adds a 1 under the root.', why: 'That 1 is usually the largest term by far, and more data never makes it smaller.' },
    { title: 'A range for the slope', given: rng => `${NP}\n${STATS}\n\n${xy(rng, int(rng, 6, 10), 12)}`,
      ask: 'Store the ends of the 95% interval for the slope in `low` and `high`.', wants: ['low', 'high'],
      start: 'fit = stats.linregress(x, y)\nlow = None\nhigh = None', solution: 'fit = stats.linregress(x, y)\nreach = stats.t.ppf(0.975, len(x) - 2) * fit.stderr\nlow, high = fit.slope - reach, fit.slope + reach', hint: 'The same form as always. A line uses up **two** degrees of freedom.', why: 'n − 2, because the slope and the start were both estimated from the data.' },
  ],
  'stat-diagnostics': [
    { title: 'The worst miss', given: rng => `${NP}\n\n${xy(rng, 8, 15)}`,
      ask: 'Fit a line, store the residuals in `misses`, and the **x** of the point with the largest miss (above or below) in `worst_x`.', wants: ['misses', 'worst_x'],
      start: 'misses = None\nworst_x = None', solution: 'slope, start = np.polyfit(x, y, 1)\nmisses = y - (start + slope * x)\nworst_x = x[np.abs(misses).argmax()]', hint: '`np.abs(misses).argmax()` gives the position of the largest miss. Use it to look into x.', why: 'A miss of −20 is worse than one of +5, so compare sizes without the sign.' },
    { title: 'Leverage that does not add up', fix: true, given: rng => `${NP}\n\n${array('x', [...list(rng, 6, 5, 15), int(rng, 30, 60)])}`,
      ask: 'The leverages of a line should add up to 2. These add up to 1. Fix it.', wants: ['leverage'],
      start: 'away = x - x.mean()\nleverage = away ** 2 / (away ** 2).sum()', solution: 'away = x - x.mean()\nleverage = 1 / len(x) + away ** 2 / (away ** 2).sum()', hint: 'Every point also has an equal share in the **height** of the line.', why: '1 for the height (shared equally) and 1 for the tilt (shared by distance): two things estimated, so the total is 2.' },
    { title: 'Without the far point', given: rng => { const x = list(rng, 6, 5, 15); return `${NP}\n\n${array('x', [...x, 50])}\n${array('y', [...x.map(v => 20 + 2 * v + int(rng, -4, 4)), int(rng, 20, 140)])}` },
      ask: 'Store the slope with all the points in `with_it`, and the slope **without** the point that is largest in x in `without`.', wants: ['with_it', 'without'],
      start: 'with_it = None\nwithout = None', solution: 'with_it = np.polyfit(x, y, 1)[0]\nkeep = x != x.max()\nwithout = np.polyfit(x[keep], y[keep], 1)[0]', hint: '`keep = x != x.max()` is True for every other point. Then use `x[keep]` and `y[keep]`.', why: 'If the two slopes tell different stories, your conclusion rests on one point. Say so in the report.' },
  ],
  'stat-multiple': [
    { title: 'Two predictors at once', given: rng => { const h = list(rng, 8, 5, 30), p = list(rng, 8, 1, 12); return `${NP}\n\n${array('heat', h)}\n${array('pressure', p)}\n${array('strength', h.map((v, i) => 40 + 2 * v - 3 * p[i] + int(rng, -4, 4)))}` },
      ask: 'Store the coefficients [start, heat, pressure] of the least-squares fit in `b`. Use `np.linalg.lstsq`.', wants: ['b'],
      start: 'X = np.column_stack([np.ones(len(heat)), heat, pressure])\nb = None', solution: 'X = np.column_stack([np.ones(len(heat)), heat, pressure])\nb = np.linalg.lstsq(X, strength, rcond=None)[0]', hint: '`np.linalg.lstsq(X, strength, rcond=None)` returns several things. The coefficients come first: `[0]`.', why: 'Each number is the effect of one predictor while the other stays fixed.' },
    { title: 'A line forced through zero', fix: true, given: rng => { const h = list(rng, 8, 5, 30), p = list(rng, 8, 1, 12); return `${NP}\n\n${array('heat', h)}\n${array('pressure', p)}\n${array('strength', h.map((v, i) => 80 + 2 * v - 3 * p[i] + int(rng, -4, 4)))}` },
      ask: 'This model has no start value, so it is forced to predict 0 when heat and pressure are 0. Give it one, as the **first** column.', wants: ['b'],
      start: 'X = np.column_stack([heat, pressure])\nb = np.linalg.lstsq(X, strength, rcond=None)[0]', solution: 'X = np.column_stack([np.ones(len(heat)), heat, pressure])\nb = np.linalg.lstsq(X, strength, rcond=None)[0]', hint: 'A column of ones: `np.ones(len(heat))`.', why: 'Whatever multiplies a column of ones is added to every prediction: that is the start value. Without it, the other slopes are bent to make up for it.' },
    { title: 'Was the extra predictor worth it?', given: rng => { const r = int(rng, 60, 85) / 100; return `n = ${int(rng, 12, 40)}\nr2_small, k_small = ${r}, 2\nr2_big, k_big = ${(r + int(rng, 1, 30) / 1000).toFixed(3)}, 3` },
      ask: 'Store the two adjusted R² values in `adj_small` and `adj_big`, and True in `keep_it` if the bigger model is better.', wants: ['adj_small', 'adj_big', 'keep_it'],
      start: 'def adjusted(r2, k):\n    return None\n\nadj_small = adjusted(r2_small, k_small)\nadj_big = adjusted(r2_big, k_big)\nkeep_it = None', solution: 'def adjusted(r2, k):\n    return 1 - (1 - r2) * (n - 1) / (n - k - 1)\n\nadj_small = adjusted(r2_small, k_small)\nadj_big = adjusted(r2_big, k_big)\nkeep_it = adj_big > adj_small', hint: '1 − (1 − R²) × (n − 1) ÷ (n − k − 1).', why: 'Plain R² always prefers the bigger model, so it can’t answer this question.' },
  ],
}

export const anovaDrills = {
  'stat-anova': [
    { title: 'Split the variation', given: rng => `${NP}\n\n${three(rng)}\ngroups = [a, b, c]`,
      ask: 'Store the between-groups sum of squares in `ssb`, and the within-groups one in `ssw`.', wants: ['ssb', 'ssw'],
      start: 'grand = np.concatenate(groups).mean()\nssb = None\nssw = None', solution: 'grand = np.concatenate(groups).mean()\nssb = sum(len(g) * (g.mean() - grand) ** 2 for g in groups)\nssw = sum(((g - g.mean()) ** 2).sum() for g in groups)', hint: '`sum(... for g in groups)` adds one number per group. For ssb, that number is `len(g) * (g.mean() - grand) ** 2`.', why: 'Together they make the total squared distance from the grand mean. Add them and check!' },
    { title: 'An F that is far too small', fix: true, given: rng => `${NP}\n\n${three(rng)}\ngroups = [a, b, c]\nk, N = 3, len(a) + len(b) + len(c)\ngrand = np.concatenate(groups).mean()\nssb = sum(len(g) * (g.mean() - grand) ** 2 for g in groups)\nssw = sum(((g - g.mean()) ** 2).sum() for g in groups)`,
      ask: 'Both sums are divided by the same degrees of freedom. Fix the one that is wrong.', wants: ['F'],
      start: 'F = (ssb / (k - 1)) / (ssw / (k - 1))', solution: 'F = (ssb / (k - 1)) / (ssw / (N - k))', hint: 'There are k group means, less one. How many of the N values are still free after each group used up its mean?', why: 'k − 1 for the group means, N − k for the values inside the groups. Together that is N − 1.' },
    { title: 'One call, one decision', given: rng => `${NP}\n${STATS}\n\n${three(rng, pick(rng, [1, 3]))}`,
      ask: 'Store F and p from `stats.f_oneway` in `F` and `p`, and True in `differ` if the test finds a difference at α = 0.05.', wants: ['F', 'p', 'differ'],
      start: 'F = None\np = None\ndiffer = None', solution: 'F, p = stats.f_oneway(a, b, c)\ndiffer = p < 0.05', hint: '`F, p = stats.f_oneway(a, b, c)` unpacks both at once.', why: '`differ` says that at least one mean stands out. It does not say which: that is the next lesson.' },
  ],
  'stat-tukey': [
    { title: 'Count the comparisons', given: rng => `from math import comb\n\ngroups = ${int(rng, 3, 9)}\nalpha = 0.05`,
      ask: 'Store the number of pairs in `pairs`, and the chance of at least one false alarm if each pair gets its own independent test in `risk`.', wants: ['pairs', 'risk'],
      start: 'pairs = None\nrisk = None', solution: 'pairs = comb(groups, 2)\nrisk = 1 - (1 - alpha) ** pairs', hint: '`comb(groups, 2)`, then 1 minus “no false alarm at all”.', why: 'This is why you do not simply run a t test on every pair.' },
    { title: 'A ruler of the wrong length', fix: true, given: rng => `${STATS}\n\nk = ${int(rng, 3, 5)}\nn = ${int(rng, 4, 8)}         # parts in each group\nmsw = ${int(rng, 12, 90) / 10}\nq = stats.studentized_range.ppf(0.95, k, k * (n - 1))`,
      ask: 'This honestly significant difference is not in the right units. Fix it.', wants: ['hsd'],
      start: 'hsd = q * msw / n', solution: 'hsd = q * (msw / n) ** 0.5', hint: 'MSW is a variance. What turns a variance into a standard error?', why: 'The root brings the units back to mm, so you can compare the result with a gap between two means.' },
    { title: 'Which pairs differ?', given: rng => `means = {'A': ${int(rng, 40, 60)}, 'B': ${int(rng, 40, 60)}, 'C': ${int(rng, 40, 60)}, 'D': ${int(rng, 40, 60)}}\nhsd = ${int(rng, 40, 90) / 10}`,
      ask: "Store the pairs of groups that are more than `hsd` apart in `differ`, as a list such as `[('A', 'C'), ('B', 'C')]`, in alphabetical order.", wants: ['differ'],
      start: 'from itertools import combinations\n\ndiffer = []\nfor one, other in combinations(means, 2):\n    pass   # add the pair if the gap is large enough', solution: 'from itertools import combinations\n\ndiffer = []\nfor one, other in combinations(means, 2):\n    if abs(means[one] - means[other]) > hsd:\n        differ.append((one, other))', hint: '`if abs(means[one] - means[other]) > hsd:` and then `differ.append((one, other))`.', why: '`combinations` gives each pair once. One ruler, laid against every pair: that is all of Tukey’s test.' },
  ],
  'stat-chi-square': [
    { title: 'What would “no link” look like?', given: table,
      ask: 'Store the table of expected counts, if the shift makes no difference, in `expected`.', wants: ['expected'],
      start: 'expected = None', solution: 'rows = seen.sum(axis=1, keepdims=True)\ncolumns = seen.sum(axis=0, keepdims=True)\nexpected = rows * columns / seen.sum()', hint: '`seen.sum(axis=1, keepdims=True)` gives the row totals as a column. Do the same for the columns with `axis=0`, and multiply.', why: 'A 2 × 1 column times a 1 × 3 row fills a whole 2 × 3 table: each row total meets each column total.' },
    { title: 'Divide by the right count', fix: true, given: rng => `${table(rng)}\nexpected = seen.sum(axis=1, keepdims=True) * seen.sum(axis=0) / seen.sum()`,
      ask: 'This chi-square divides by the wrong thing. Fix it.', wants: ['chi2'],
      start: 'chi2 = ((seen - expected) ** 2 / seen).sum()', solution: 'chi2 = ((seen - expected) ** 2 / expected).sum()', hint: 'The usual wobble comes from the count you would **expect**, not the one you happened to get.', why: 'Everything is judged as if there were no link, so the expected count sets the scale.' },
    { title: 'Where does the evidence come from?', given: table,
      ask: 'Store the p-value of `stats.chi2_contingency(seen)` in `p`, and the largest contribution (O − E)² ÷ E of any one cell in `biggest`.', wants: ['p', 'biggest'],
      start: 'result = stats.chi2_contingency(seen)\np = None\nbiggest = None', solution: 'result = stats.chi2_contingency(seen)\np = result.pvalue\nbiggest = ((seen - result.expected_freq) ** 2 / result.expected_freq).max()', hint: 'The result has `.pvalue` and `.expected_freq`.', why: 'The p-value says whether there is a link. The largest cell tells you where to go and look.' },
  ],
}
