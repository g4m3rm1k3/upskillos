// Coding drills for module 7. What a drill holds: describe.js. Data come without ties, so scipy counts
// its exact p-values the same way in every version.
import { int, pick } from '../handwork.js'
import { NP, STATS, array, list, readings } from './make.js'

/** Whole-number differences with no two sizes alike. */
const changes = (rng, n) => list(rng, n, 1, 25, true).map((v, i) => (i < 2 ? -v : v)).sort(() => rng() - 0.5)
/** Two groups with no value shared. */
function twoGroups(rng, na, nb, apart) {
  for (;;) { const a = list(rng, na, 10, 40, true), b = list(rng, nb, 10, 40, true).map(v => v + apart); if (new Set([...a, ...b]).size === na + nb) return [a, b] }
}
const tail = (rng, n) => Array.from({ length: n }, () => Math.round(100 * Math.exp(1 + 1.1 * Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng()))) / 100)

export const assumptionsDrills = {
  'stat-normality': [
    { title: 'Find the ideal places', given: rng => `${NP}\n${STATS}\n\n${array('x', readings(rng, int(rng, 6, 12), 50, 5))}`,
      ask: 'Store the ideal z-score for each place in line in `z`, using (i − 0.5) ÷ n for i = 1, 2, … n.', wants: ['z'],
      start: 'n = len(x)\nz = None', solution: 'n = len(x)\nz = stats.norm.ppf((np.arange(1, n + 1) - 0.5) / n)', hint: '`np.arange(1, n + 1)` counts from 1 to n. Take 0.5 off, divide by n, and give the shares to `stats.norm.ppf`.', why: 'These places depend only on n. The data have not been touched yet.' },
    { title: 'A plot that is all over the place', fix: true, given: rng => `${NP}\n${STATS}\n\n${array('x', readings(rng, int(rng, 6, 12), 50, 5))}\nn = len(x)\nz = stats.norm.ppf((np.arange(1, n + 1) - 0.5) / n)`,
      ask: '`straight` should be the correlation between the ideal places and the data on a Q–Q plot. One step is missing.', wants: ['straight'],
      start: 'straight = np.corrcoef(z, x)[0, 1]', solution: 'straight = np.corrcoef(z, np.sort(x))[0, 1]', hint: 'z runs from the smallest place to the largest. Does x?', why: 'The first ideal place belongs to the smallest value, so the data have to be sorted before you pair them up.' },
    { title: 'Raw or logs?', given: rng => `${NP}\n${STATS}\n\n${array('x', tail(rng, int(rng, 15, 25)))}`,
      ask: 'Store the Shapiro–Wilk p-value of `x` in `p_raw`, that of its logarithm in `p_log`, and True in `use_logs` if the logs look more normal.', wants: ['p_raw', 'p_log', 'use_logs'],
      start: 'p_raw = None\np_log = None\nuse_logs = None', solution: 'p_raw = stats.shapiro(x).pvalue\np_log = stats.shapiro(np.log(x)).pvalue\nuse_logs = p_log > p_raw', hint: '`stats.shapiro(np.log(x)).pvalue`.', why: 'A higher p means that less of a bend was found. Look at both Q–Q plots before you decide on real data.' },
  ],
  'stat-signed-rank': [
    { title: 'Two rank sums', given: rng => `${NP}\n${STATS}\n\n${array('d', changes(rng, int(rng, 6, 9)))}`,
      ask: 'Store the sum of the ranks of the positive differences in `w_plus`, and of the negative ones in `w_minus`.', wants: ['w_plus', 'w_minus'],
      start: 'ranks = None\nw_plus = None\nw_minus = None', solution: 'ranks = stats.rankdata(np.abs(d))\nw_plus = ranks[d > 0].sum()\nw_minus = ranks[d < 0].sum()', hint: 'Rank `np.abs(d)` with `stats.rankdata`. Then `ranks[d > 0]` picks out the ranks of the positive ones.', why: 'Check: the two always add up to n(n + 1) ÷ 2.' },
    { title: 'Ranks that forgot the point', fix: true, given: rng => `${NP}\n${STATS}\n\n${array('d', changes(rng, int(rng, 6, 9)))}`,
      ask: 'This W⁻ is wrong: it is tiny whatever the data say. Fix the ranking.', wants: ['w_minus'],
      start: 'ranks = stats.rankdata(d)\nw_minus = ranks[d < 0].sum()', solution: 'ranks = stats.rankdata(np.abs(d))\nw_minus = ranks[d < 0].sum()', hint: 'With the signs left on, the negative values always come first. What should be ranked?', why: 'Rank the **sizes**. A loss of 20 must get a high rank, not rank 1.' },
    { title: 'Three tests, one data set', given: rng => { const d = changes(rng, int(rng, 8, 10)); d.push(int(rng, 60, 150)); return `${NP}\n${STATS}\n\n${array('d', d)}` },
      ask: 'Store the two-sided p-values against "no change": the t test in `p_t`, Wilcoxon in `p_rank`, and the sign test in `p_sign`.', wants: ['p_t', 'p_rank', 'p_sign'],
      start: 'p_t = None\np_rank = None\np_sign = None', solution: 'p_t = stats.ttest_1samp(d, 0).pvalue\np_rank = stats.wilcoxon(d).pvalue\np_sign = stats.binomtest(int((d > 0).sum()), len(d), 0.5).pvalue', hint: '`stats.ttest_1samp(d, 0)`, `stats.wilcoxon(d)`, and `stats.binomtest(how many are positive, how many there are, 0.5)`.', why: 'Print all three and compare. There is one wild value in there, and the t test feels it most.' },
  ],
  'stat-rank-tests': [
    { title: 'Count the wins', given: rng => { const [a, b] = twoGroups(rng, int(rng, 5, 7), int(rng, 5, 7), int(rng, 0, 9)); return `${NP}\n\n${array('a', a)}\n${array('b', b)}` },
      ask: 'Count the pairs in which the value from `a` is larger than the value from `b`. Store the count in `U`, and the share of all pairs in `share`.', wants: ['U', 'share'],
      start: 'U = 0\nfor x in a:\n    for y in b:\n        pass   # count a win when x is larger\nshare = None', solution: 'U = 0\nfor x in a:\n    for y in b:\n        if x > y:\n            U = U + 1\nshare = U / (len(a) * len(b))', hint: 'Inside the loops: `if x > y:` and then add 1 to U. There are `len(a) * len(b)` pairs.', why: 'This is the whole idea of Mann–Whitney. The rank formula is only a faster way to the same count.' },
    { title: 'Ranked separately', fix: true, given: rng => { const [a, b] = twoGroups(rng, int(rng, 4, 6), int(rng, 5, 7), int(rng, 3, 9)); return `${NP}\n${STATS}\n\n${array('a', a)}\n${array('b', b)}\nn1, n2 = len(a), len(b)` },
      ask: 'This U is always 0. Fix the ranking.', wants: ['U'],
      start: 'ranks = stats.rankdata(a)\nU = ranks[:n1].sum() - n1 * (n1 + 1) / 2', solution: 'ranks = stats.rankdata(np.concatenate([a, b]))\nU = ranks[:n1].sum() - n1 * (n1 + 1) / 2', hint: 'Group a on its own always has the ranks 1 to n1. Who should be in the line?', why: 'Both groups stand in **one** line. Only then does a rank say anything about the other group.' },
    { title: 'Three groups, then the pairs', given: rng => { const [a, b] = twoGroups(rng, 6, 6, 0), gap = int(rng, 8, 30) + 0.5; return `${NP}\n${STATS}\n\n${array('a', a)}\n${array('b', b)}\n${array('c', list(rng, 6, 10, 40, true).map(v => v + gap))}` },
      ask: 'Store the Kruskal–Wallis p-value for the three groups in `p_all`, the Mann–Whitney p-value for `a` against `c` in `p_ac`, and True in `differ` if that pair passes the stricter level 0.05 ÷ 3.', wants: ['p_all', 'p_ac', 'differ'],
      start: 'p_all = None\np_ac = None\ndiffer = None', solution: 'p_all = stats.kruskal(a, b, c).pvalue\np_ac = stats.mannwhitneyu(a, c).pvalue\ndiffer = p_ac < 0.05 / 3', hint: '`stats.kruskal(a, b, c)` and `stats.mannwhitneyu(a, c)`, each with `.pvalue`.', why: 'Three pairs share the 5%. With that, the chance of any false alarm stays at about 5% in all.' },
  ],
  'stat-bootstrap': [
    { title: 'Write the loop', given: rng => `${NP}\n\n${array('data', list(rng, int(rng, 10, 16), 5, 60))}\nrng = np.random.default_rng(${int(rng, 1, 99)})`,
      ask: 'Fill `boot` with the medians of 2,000 resamples. Then store their standard deviation in `se`.', wants: ['boot', 'se'],
      start: 'boot = []\nfor _ in range(2000):\n    pass   # draw a resample, and add its median\nse = None', solution: 'boot = []\nfor _ in range(2000):\n    resample = rng.choice(data, size=len(data), replace=True)\n    boot.append(np.median(resample))\nse = np.std(boot)', hint: '`rng.choice(data, size=len(data), replace=True)` is one resample. Use exactly that call, once per round, so that your random numbers match the check.', why: 'Change `np.median` to anything else and you have a standard error for that too.' },
    { title: 'A bootstrap that never changes', fix: true, given: rng => `${NP}\n\n${array('data', list(rng, int(rng, 10, 16), 5, 60))}\nrng = np.random.default_rng(${int(rng, 1, 99)})`,
      ask: 'Every resample here has the same mean. Fix the draw, and keep its size.', wants: ['boot'],
      start: 'boot = [rng.choice(data, size=len(data), replace=False).mean() for _ in range(500)]', solution: 'boot = [rng.choice(data, size=len(data), replace=True).mean() for _ in range(500)]', hint: 'Without replacement, you draw all of the values every time.', why: 'Each value has to go back before the next draw. Otherwise you have only shuffled your data.' },
    { title: 'Cut off the ends', given: rng => `${NP}\n\n${array('data', list(rng, int(rng, 10, 16), 5, 60))}\nrng = np.random.default_rng(${int(rng, 1, 99)})\nboot = [np.median(rng.choice(data, size=len(data), replace=True)) for _ in range(2000)]\nclaim = ${pick(rng, [2, 30, 63])}`,
      ask: 'Store the ends of the **90%** percentile interval in `low` and `high`, and True in `possible` if `claim` lies inside it.', wants: ['low', 'high', 'possible'],
      start: 'low = None\nhigh = None\npossible = None', solution: 'low, high = np.percentile(boot, [5, 95])\npossible = low <= claim <= high', hint: 'For 90%, cut 5% off each end: `np.percentile(boot, [5, 95])`.', why: 'Narrower than 95%, and wrong more often. The confidence level is a choice, and you make it before you look.' },
  ],
}
