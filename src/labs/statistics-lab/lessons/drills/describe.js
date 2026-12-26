// Coding drills: short Python tasks with fresh numbers, checked on other numbers too, so typing in the
// answer does not pass. A drill:
//   { title, given(rng) → Python that sets up the data (shown, not editable), ask, wants: [variable names],
//     start: what the editor opens with, fix?: true when `start` is working code with one mistake in it,
//     solution, hint, why }
// drills.test.js runs every solution (must pass) and every start (must not).
import { int, pick } from '../handwork.js'
import { NP, PD, STATS, list, words } from './make.js'

const parts = rng => {
  const n = int(rng, 8, 12), mm = Array.from({ length: n }, () => (int(rng, 2480, 2520) / 100))
  const shift = mm.map((_, i) => (i % 3 === 0 ? 'night' : pick(rng, ['day', 'night', 'evening'])))
  const ok = mm.map((_, i) => (i === 0 || (i !== 3 && rng() > 0.35) ? 'True' : 'False'))
  return `${PD}

parts = pd.DataFrame({
    'shift': ${words(shift)},
    'length_mm': [${mm.join(', ')}],
    'ok': [${ok.join(', ')}]})`
}
const skewed = rng => {
  const far = rng() > 0.5 ? int(rng, 90, 140) : int(rng, 1, 8)
  return [...Array.from({ length: int(rng, 3, 5) * 2 }, () => int(rng, 40, 60)), far].sort(() => rng() - 0.5)
}

export const describeDrills = {
  'stat-data-tables': [
    { title: 'Count rows, count failures', given: parts,
      ask: 'Store the number of parts in `n_parts`, and how many are **not** ok in `n_bad`.', wants: ['n_parts', 'n_bad'],
      start: 'n_parts = None\nn_bad = None', solution: "n_parts = len(parts)\nn_bad = (~parts['ok']).sum()",
      hint: "`len(parts)` counts rows. `~parts['ok']` flips every True to False and back, and `.sum()` counts the Trues.",
      why: 'A column of True and False is a column of ones and zeros, so its sum is a count.' },
    { title: 'The share that is too small', fix: true, given: parts,
      ask: 'This should give the share of **night-shift** parts that are ok. It always comes out too small. Fix it.', wants: ['night_ok'],
      start: "night_ok = ((parts['shift'] == 'night') & parts['ok']).mean()", solution: "night = parts[parts['shift'] == 'night']\nnight_ok = night['ok'].mean()",
      hint: '`.mean()` divides by every row in the table. You want to divide by the night-shift rows only.',
      why: 'Always ask “out of what?”. Keep the rows you mean first, then take the mean.' },
    { title: 'The longest good part', given: parts,
      ask: 'Store the length of the **longest part that is ok** in `longest_ok`.', wants: ['longest_ok'],
      start: 'longest_ok = None', solution: "good = parts[parts['ok']]\nlongest_ok = good['length_mm'].max()",
      hint: "`parts[parts['ok']]` keeps only the rows where ok is True.", why: 'Filter the rows, choose the column, then summarise. Most questions about a table are these three moves.' },
  ],
  'stat-center': [
    { title: 'A mean without mean()', given: rng => `minutes = [${list(rng, int(rng, 6, 9), 12, 48).join(', ')}]`,
      ask: 'Work out the mean with `sum` and `len` only, and store it in `average`.', wants: ['average'],
      start: 'average = None', solution: 'average = sum(minutes) / len(minutes)', hint: 'The total, divided by how many there are.', why: 'This is all that `.mean()` does.' },
    { title: 'A median that is not in the middle', fix: true, given: rng => `minutes = [${skewed(rng).join(', ')}]`,
      ask: 'There is an odd number of values, so the median is the middle one. This code returns some other value. Fix it.', wants: ['middle'],
      start: 'middle = minutes[len(minutes) // 2]', solution: 'ordered = sorted(minutes)\nmiddle = ordered[len(ordered) // 2]',
      hint: 'The middle of the list is not the middle of the **values** until the list is in order.', why: 'A median is about order. `sorted(...)` makes a new list, so the original stays as it was.' },
    { title: 'Which way is the mean pulled?', given: rng => `${NP}\n\nminutes = np.array([${skewed(rng).join(', ')}])`,
      ask: "Store mean minus median in `gap`, and `'up'` or `'down'` in `pulled`: the way the far value pulls the mean away from the median.", wants: ['gap', 'pulled'],
      start: 'gap = None\npulled = None', solution: "gap = minutes.mean() - np.median(minutes)\npulled = 'up' if gap > 0 else 'down'",
      hint: "`np.median(minutes)` gives the median. Then `'up' if gap > 0 else 'down'`.", why: 'One far value moves the mean and hardly touches the median, so the sign of the gap points at it.' },
  ],
  'stat-spread': [
    { title: 'Standard deviation in three lines', given: rng => `${NP}\n\ndepth = np.array([${list(rng, int(rng, 5, 8), 20, 45).join(', ')}])`,
      ask: 'Without `.var()` or `.std()`: store the distances from the mean in `away`, the **sample** variance in `variance`, and its square root in `sd`.', wants: ['away', 'variance', 'sd'],
      start: 'away = None\nvariance = None\nsd = None', solution: 'away = depth - depth.mean()\nvariance = (away ** 2).sum() / (len(depth) - 1)\nsd = np.sqrt(variance)',
      hint: '`depth - depth.mean()` subtracts from every value at once. Square them, add them, and divide by n − 1.', why: 'Distances, squares, average, root: the root brings the units back from mm² to mm.' },
    { title: 'NumPy and pandas disagree', fix: true, given: rng => `${NP}\n\ndepth = np.array([${list(rng, int(rng, 5, 7), 20, 45).join(', ')}])   # a sample`,
      ask: 'This should be the **sample** standard deviation, but pandas gives a larger number for the same data. Fix it.', wants: ['sd'],
      start: 'sd = depth.std()', solution: 'sd = depth.std(ddof=1)', hint: "NumPy divides by n unless you say otherwise. `ddof=1` means “divide by n − 1”.",
      why: 'NumPy assumes that you have everything. pandas assumes that you have a sample. Always check which one you are using.' },
    { title: 'Which machine is steadier?', given: rng => { const [a, b] = rng() > 0.5 ? [3, 12] : [12, 3]; return `${NP}\n\nA = np.array([${list(rng, 7, 100 - a, 100 + a).join(', ')}])\nB = np.array([${list(rng, 7, 140 - b, 140 + b).join(', ')}])` },
      ask: "Store the machine with the **smaller** sample standard deviation, `'A'` or `'B'`, in `steadier`, and the ratio of the larger to the smaller in `ratio`.", wants: ['steadier', 'ratio'],
      start: 'steadier = None\nratio = None', solution: "sd_a, sd_b = A.std(ddof=1), B.std(ddof=1)\nsteadier = 'A' if sd_a < sd_b else 'B'\nratio = max(sd_a, sd_b) / min(sd_a, sd_b)",
      hint: 'Work out both standard deviations first, then compare them. `max(a, b) / min(a, b)` is always 1 or more.', why: 'B has a higher mean, and that has nothing to do with how steady it is.' },
  ],
  'stat-boxplot': [
    { title: 'Five numbers', given: rng => `${NP}\n\nload = np.array([${list(rng, int(rng, 8, 12), 30, 95).join(', ')}])`,
      ask: 'Store the five numbers of the box plot, smallest first, in a list called `five`.', wants: ['five'],
      start: 'five = None', solution: 'five = list(np.percentile(load, [0, 25, 50, 75, 100]))', hint: '`np.percentile(load, [0, 25, 50, 75, 100])` returns all five.', why: 'The 0th percentile is the minimum and the 100th is the maximum.' },
    { title: 'Nothing is ever an outlier', fix: true, given: rng => `${NP}\n\nload = np.array([${[...list(rng, 9, 48, 60), pick(rng, [int(rng, 95, 130), int(rng, 2, 12)])].join(', ')}])`,
      ask: 'This always finds no outliers. Fix the last line.', wants: ['outliers'],
      start: 'q1, q3 = np.percentile(load, [25, 75])\nreach = 1.5 * (q3 - q1)\noutliers = load[(load < q1 - reach) & (load > q3 + reach)]', solution: 'q1, q3 = np.percentile(load, [25, 75])\nreach = 1.5 * (q3 - q1)\noutliers = load[(load < q1 - reach) | (load > q3 + reach)]',
      hint: '`&` means “and”. Can one value be below the low fence **and** above the high fence?', why: '`|` means “or”: outside either fence is enough.' },
    { title: 'Is this value unusual?', given: rng => `${NP}\n\nload = np.array([${list(rng, 11, 40, 70).join(', ')}])\nnew = ${int(rng, 5, 125)}`,
      ask: 'Store True in `unusual` if `new` is outside the 1.5 × IQR fences of `load`, and False if not. Store the box’s width in `iqr`.', wants: ['iqr', 'unusual'],
      start: 'iqr = None\nunusual = None', solution: 'q1, q3 = np.percentile(load, [25, 75])\niqr = q3 - q1\nunusual = new < q1 - 1.5 * iqr or new > q3 + 1.5 * iqr',
      hint: 'Work out q1 and q3 with `np.percentile(load, [25, 75])`. A comparison is already True or False, so no `if` is needed.', why: 'The fences come from the old data, and the new value is judged against them. A first alarm on a machine works in just this way.' },
  ],
  'stat-histograms': [
    { title: 'Count into bins', given: rng => `${NP}\n\nwait = np.array([${list(rng, int(rng, 14, 20), 0, 59).join(', ')}])`,
      ask: 'Count the values in bins 10 wide, from 0 to 60. Store the six counts in `counts`.', wants: ['counts'],
      start: 'counts = None', solution: 'counts, edges = np.histogram(wait, bins=[0, 10, 20, 30, 40, 50, 60])', hint: '`np.histogram` returns two things, the counts and the edges: `counts, edges = np.histogram(wait, bins=[...])`.', why: 'A histogram is only this count, drawn as bars.' },
    { title: 'Bars that do not add up', fix: true, given: rng => `${NP}\n\nwait = np.array([${list(rng, 20, 0, 59).join(', ')}])\nedges = np.array([0, 5, 15, 30, 60])`,
      ask: 'The bins have different widths, so each bar’s **area** should be its share of the data. This forgets the widths. Fix `height`.', wants: ['height'],
      start: 'counts, _ = np.histogram(wait, bins=edges)\nheight = counts / len(wait)', solution: 'counts, _ = np.histogram(wait, bins=edges)\nheight = counts / len(wait) / np.diff(edges)',
      hint: 'Area = height × width, so divide by the width too. `np.diff(edges)` gives the widths.', why: 'Now the areas add up to 1. This is what `density=True` does.' },
    { title: 'The busiest bin', given: rng => `${NP}\n\nwait = np.array([${[...list(rng, 12, 0, 59), ...list(rng, 8, 20, 29)].join(', ')}])\ncounts, edges = np.histogram(wait, bins=6, range=(0, 60))`,
      ask: 'Store where the fullest bin **starts** in `starts`, and the share of the data in it in `share`.', wants: ['starts', 'share'],
      start: 'starts = None\nshare = None', solution: 'i = counts.argmax()\nstarts = edges[i]\nshare = counts[i] / counts.sum()', hint: '`counts.argmax()` gives the **position** of the largest count. Use it to look into both arrays.', why: 'Counts and edges line up: bin i starts at `edges[i]` and ends at `edges[i + 1]`.' },
  ],
  'stat-shape': [
    { title: 'Skew by hand', given: rng => `${NP}\n\ncost = np.array([${skewed(rng).join(', ')}])`,
      ask: 'Store the z-scores in `z`, using NumPy’s plain `.std()`, and the average of their cubes in `skew`.', wants: ['z', 'skew'],
      start: 'z = None\nskew = None', solution: 'z = (cost - cost.mean()) / cost.std()\nskew = (z ** 3).mean()', hint: '`(z ** 3).mean()` cubes every z-score and averages them.', why: 'Cubing keeps the sign and makes far values count most, so a long tail decides the sign. `scipy.stats.skew` gives this same number.' },
    { title: 'The tail points the wrong way', fix: true, given: rng => `${NP}\n\ncost = np.array([${skewed(rng).join(', ')}])`,
      ask: 'This names the wrong tail every time. Fix it.', wants: ['tail'],
      start: "tail = 'right' if np.median(cost) > cost.mean() else 'left'", solution: "tail = 'right' if cost.mean() > np.median(cost) else 'left'", hint: 'A long right tail pulls the **mean** to the right.', why: 'The mean follows the tail. The median stays with the crowd.' },
    { title: 'Tame a long tail', given: rng => `${NP}\n${STATS}\n\nprice = np.array([${Array.from({ length: 10 }, () => Math.round(100 * Math.exp(rng() * 3))).join(', ')}])`,
      ask: 'Store the skew of `price` in `before` and the skew of its logarithm in `after`. Use `stats.skew`.', wants: ['before', 'after'],
      start: 'before = None\nafter = None', solution: 'before = stats.skew(price)\nafter = stats.skew(np.log(price))', hint: '`np.log(price)` takes the logarithm of every price.', why: 'A logarithm turns “times 10” into “plus the same step”, so it pulls in a long right tail. Prices and waiting times are often studied this way.' },
  ],
  'stat-scatter': [
    { title: 'Correlation from z-scores', given: rng => { const x = list(rng, 7, 10, 40), s = pick(rng, [-1, 1]); return `${NP}\n\nspeed = np.array([${x.join(', ')}])\nwear = np.array([${x.map(v => 60 + s * v + int(rng, -6, 6)).join(', ')}])` },
      ask: 'Turn both columns into z-scores with plain `.std()`, and store the average of their products in `r`.', wants: ['r'],
      start: 'r = None', solution: 'zx = (speed - speed.mean()) / speed.std()\nzy = (wear - wear.mean()) / wear.std()\nr = (zx * zy).mean()', hint: 'z-scores first: `(speed - speed.mean()) / speed.std()`. Then multiply the two arrays.', why: 'Points that are high on both or low on both give positive products. `np.corrcoef(speed, wear)[0, 1]` agrees.' },
    { title: 'A correlation of 0.003', fix: true, given: rng => { const x = list(rng, 7, 10, 40); return `${NP}\n\nspeed = np.array([${x.join(', ')}])\nwear = np.array([${x.map(v => 2 * v + int(rng, -9, 9)).join(', ')}])` },
      ask: 'The points nearly follow a line, yet `r` is tiny. Something is missing underneath. Fix it.', wants: ['r'],
      start: 'dx = speed - speed.mean()\ndy = wear - wear.mean()\nr = (dx * dy).sum() / ((dx ** 2).sum() * (dy ** 2).sum())', solution: 'dx = speed - speed.mean()\ndy = wear - wear.mean()\nr = (dx * dy).sum() / np.sqrt((dx ** 2).sum() * (dy ** 2).sum())',
      hint: 'The top is measured in x × y. What does the bottom need so that the units cancel?', why: 'Without the square root the units do not cancel, and r depends on whether you measure in mm or metres.' },
    { title: 'The strongest link', given: rng => { const y = list(rng, 8, 20, 60), other = list(rng, 8, 20, 60); const cols = { heat: y.map(v => 100 - v + int(rng, -5, 5)), speed: y.map(v => v + int(rng, -28, 28)), age: other }; const names = Object.keys(cols).sort(() => rng() - 0.5); return `${PD}\n\ndf = pd.DataFrame({\n${names.map(n => `    '${n}': [${cols[n].join(', ')}],`).join('\n')}\n    'strength': [${y.join(', ')}]})` },
      ask: "Which column is most **strongly** linked to strength, in either direction? Store its name in `best`.", wants: ['best'],
      start: 'best = None', solution: "r = df.corr()['strength'].drop('strength')\nbest = r.abs().idxmax()", hint: "`df.corr()['strength']` gives all the correlations. Drop strength itself, take `.abs()`, then `.idxmax()` gives the name.", why: 'A correlation of −0.95 is much stronger than 0.5. The sign tells you the direction, not the strength.' },
  ],
  'stat-charts': [
    { title: 'From rows to bars', given: rng => `${PD}\n\ndefects = pd.Series(${words([...Array(int(rng, 5, 7)).fill('scratch'), ...Array(int(rng, 2, 4)).fill('dent'), ...Array(int(rng, 8, 10)).fill('crack')].sort(() => rng() - 0.5))})`,
      ask: 'Store the most common defect in `top`, and the share of all defects that it makes up in `top_share`.', wants: ['top', 'top_share'],
      start: 'top = None\ntop_share = None', solution: 'counts = defects.value_counts()\ntop = counts.idxmax()\ntop_share = counts.max() / counts.sum()', hint: '`defects.value_counts()` counts each kind. `.idxmax()` gives the name and `.max()` the count.', why: 'These counts are the heights of the bars. Sorted from the largest, they make a Pareto chart.' },
    { title: 'How much does the chart exaggerate?', fix: true, given: rng => { const a = int(rng, 60, 80); return `a = ${a}\nb = ${a + int(rng, 3, 12)}\naxis_starts_at = ${a - int(rng, 5, 20)}` },
      ask: 'Bars `a` and `b` are drawn on an axis that does not start at 0. `looks` should be how many times **taller** bar b looks. Fix it.', wants: ['looks'],
      start: 'looks = b / a', solution: 'looks = (b - axis_starts_at) / (a - axis_starts_at)', hint: 'The part of a bar that you can see starts at `axis_starts_at`.', why: 'Cutting the same amount off both bars leaves the difference alone and makes the ratio bigger. That is why bars must start at 0.' },
    { title: 'The biggest jump', given: rng => `${NP}\n\nmonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']\nscrap = np.array([${list(rng, 6, 20, 70, true).join(', ')}])`,
      ask: 'Store the change from each month to the next in `change`, and the month **that the largest rise arrived in** in `when`.', wants: ['change', 'when'],
      start: 'change = None\nwhen = None', solution: 'change = np.diff(scrap)\nwhen = months[change.argmax() + 1]', hint: '`np.diff(scrap)` has one value fewer than `scrap`: its first is Jan → Feb, which arrives in Feb.', why: 'Differences sit between the months, so the position is one behind. This “off by one” catches everybody.' },
  ],
  'stat-sampling': [
    { title: 'How far off was the sample?', given: rng => `${NP}\n\neveryone = np.array([${list(rng, 12, 20, 80).join(', ')}])\nsampled = [${list(rng, 4, 0, 11, true).join(', ')}]   # positions that were picked`,
      ask: 'Store the mean of the sampled values in `sample_mean`, and how far it is from the true mean (with its sign) in `error`.', wants: ['sample_mean', 'error'],
      start: 'sample_mean = None\nerror = None', solution: 'sample_mean = everyone[sampled].mean()\nerror = sample_mean - everyone.mean()', hint: '`everyone[sampled]` picks the values at those positions.', why: 'In real work you never see `error`, because you never have everyone. That is why the later lessons learn to estimate its size.' },
    { title: 'Every fifth part', fix: true, given: rng => `${NP}\n\nline = np.array([${list(rng, 20, 10, 50).join(', ')}])   # in the order they were made`,
      ask: 'This should take **every fifth part**, starting with the first. It takes the first five instead. Fix it.', wants: ['sample'],
      start: 'sample = line[:5]', solution: 'sample = line[::5]', hint: 'A slice is `start:stop:step`.', why: 'The first five parts come from the same few minutes. Every fifth part covers the whole run, unless the machine itself has a pattern that repeats every five.' },
    { title: 'Undo a lopsided sample', given: rng => { const c = int(rng, 55, 80) / 100; return `# In the city there are more commuters than racers, but racers answered more often.\ncommuter_share, racer_share = ${c}, ${Math.round(100 - c * 100) / 100}\ncommuters = [${list(rng, 3, 20, 45).join(', ')}]\nracers = [${list(rng, 9, 60, 110).join(', ')}]` },
      ask: 'Store the plain mean of all the answers in `plain`, and in `fair` the mean where each group counts by its **share of the city**.', wants: ['plain', 'fair'],
      start: 'plain = None\nfair = None', solution: 'both = commuters + racers\nplain = sum(both) / len(both)\nfair = commuter_share * sum(commuters) / len(commuters) + racer_share * sum(racers) / len(racers)', hint: 'Work out each group’s own mean, multiply it by its share, and add.', why: 'Weighting repairs a bias that you **know about**. It can’t repair one that nobody noticed.' },
  ],
}
