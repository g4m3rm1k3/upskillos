// Coding drills for module 2. The format is described at the top of describe.js.
import { int, pick } from '../handwork.js'
import { NP, STATS, list } from './make.js'

const pct = (rng, lo, hi) => int(rng, lo, hi) / 100

export const probabilityDrills = {
  'stat-prob-rules': [
    { title: 'All good, or at least one bad', given: rng => `yields = [${list(rng, int(rng, 3, 5), 88, 99).map(v => v / 100).join(', ')}]   # chance that each step goes right`,
      ask: 'The steps are independent. Store the chance that **all** go right in `all_ok`, and that **at least one** goes wrong in `any_bad`.', wants: ['all_ok', 'any_bad'],
      start: 'all_ok = None\nany_bad = None', solution: 'all_ok = 1\nfor y in yields:\n    all_ok = all_ok * y\nany_bad = 1 - all_ok', hint: 'Start with `all_ok = 1` and multiply by each yield in a `for` loop.', why: '“And” multiplies, and “at least one” is 1 minus none.' },
    { title: 'Counted twice', fix: true, given: rng => { const both = int(rng, 4, 12); return `parts = 200\nscratched = ${both + int(rng, 10, 30)}\ndented = ${both + int(rng, 5, 25)}\nscratched_and_dented = ${both}` },
      ask: 'This should be the chance that a part is scratched **or** dented. It is too large. Fix it.', wants: ['p_either'],
      start: 'p_either = scratched / parts + dented / parts', solution: 'p_either = (scratched + dented - scratched_and_dented) / parts', hint: 'Parts that have both faults are inside both counts.', why: 'Adding counts the overlap twice, so take it away once.' },
    { title: 'Do two faults travel together?', given: rng => { const a = int(rng, 30, 60), b = int(rng, 30, 60); return `parts = 400\nscratched = ${a}\ndented = ${b}\nboth = ${Math.max(1, Math.round(a * b / 400) + pick(rng, [-3, 6, 11]))}` },
      ask: 'Store how many parts would have both faults **if they were independent** in `expected`, and True in `linked` if more than that really do.', wants: ['expected', 'linked'],
      start: 'expected = None\nlinked = None', solution: 'expected = parts * (scratched / parts) * (dented / parts)\nlinked = both > expected', hint: 'If independent, the chance of both is the two chances multiplied. Times 400 parts gives a count.', why: 'Two faults that appear together more than this often share a cause. Whether the extra is more than luck is a job for the chi-square test.' },
  ],
  'stat-conditional': [
    { title: 'What is a flag worth?', given: rng => `bad_rate = ${pct(rng, 1, 8)}\ncaught = ${pct(rng, 85, 98)}          # share of bad parts that get flagged\nfalse_alarm = ${pct(rng, 2, 9)}     # share of good parts that get flagged`,
      ask: 'Store the share of **all** parts that get flagged in `flagged`, and the chance that a flagged part is bad in `bad_given_flag`.', wants: ['flagged', 'bad_given_flag'],
      start: 'flagged = None\nbad_given_flag = None', solution: 'flagged = bad_rate * caught + (1 - bad_rate) * false_alarm\nbad_given_flag = bad_rate * caught / flagged', hint: 'Two piles are flagged: bad and caught, and good but falsely flagged. Add them.', why: 'This is Bayes’ theorem: one pile over both piles.' },
    { title: 'The wrong pile', fix: true, given: rng => { const both = int(rng, 8, 20); return `night_parts = ${both + int(rng, 150, 300)}\nbad_parts = ${both + int(rng, 10, 30)}\nnight_and_bad = ${both}` },
      ask: 'This should be the chance that a **bad** part came from the night shift. Fix it.', wants: ['night_given_bad'],
      start: 'night_given_bad = night_and_bad / night_parts', solution: 'night_given_bad = night_and_bad / bad_parts', hint: 'What you are **given** goes underneath. Here you are given that the part is bad.', why: 'The code answered “how many night parts are bad?”. Same top, different bottom, very different number.' },
    { title: 'Flagged twice', given: rng => `bad_rate = ${pct(rng, 1, 5)}\ncaught = ${pct(rng, 85, 95)}\nfalse_alarm = ${pct(rng, 4, 10)}`,
      ask: 'Two independent checks have the same rates. Store the chance that a part is bad after **one** flag in `once`, and after **two** in `twice`.', wants: ['once', 'twice'],
      start: 'def update(before):\n    # the chance of "bad" after one more flag\n    return None\n\nonce = update(bad_rate)\ntwice = update(once)', solution: 'def update(before):\n    return before * caught / (before * caught + (1 - before) * false_alarm)\n\nonce = update(bad_rate)\ntwice = update(once)', hint: 'Inside `update`, use Bayes with `before` in place of `bad_rate`.', why: 'The answer to the first check is the starting point for the second. Learning from evidence one piece at a time works just like this.' },
  ],
  'stat-counting': [
    { title: 'In order, or not', given: rng => `from math import comb, perm\n\nmachines = ${int(rng, 6, 12)}\npicked = ${int(rng, 2, 4)}`,
      ask: 'Store the number of ways to pick machines **in order** in `orders`, and **without order** in `choices`.', wants: ['orders', 'choices'],
      start: 'orders = None\nchoices = None', solution: 'orders = perm(machines, picked)\nchoices = comb(machines, picked)', hint: '`perm(n, k)` counts orders and `comb(n, k)` counts choices.', why: '`orders` is always `choices` times picked!: each choice can be put in order that many ways.' },
    { title: 'Parts do not go back in the box', fix: true, given: rng => `from math import comb\n\nlot = ${int(rng, 20, 40)}\nbad = ${int(rng, 3, 7)}\nsample = ${int(rng, 3, 5)}`,
      ask: 'You take the sample all at once. This gives the chance of **no bad part** as if each part went back before the next one was taken. Fix it.', wants: ['p_none'],
      start: 'p_none = ((lot - bad) / lot) ** sample', solution: 'p_none = comb(lot - bad, sample) / comb(lot, sample)', hint: 'Count the samples made only of good parts, and divide by all the samples.', why: 'Each good part you take leaves fewer good ones behind, so the true chance is a little smaller. With a huge lot the two would almost agree.' },
    { title: 'How large a sample?', given: rng => `from math import comb\n\nlot = ${int(rng, 30, 60)}\nbad = ${int(rng, 3, 6)}`,
      ask: 'Store in `n` the **smallest** sample that finds at least one bad part with a chance of 0.9 or more.', wants: ['n'],
      start: 'n = 1\n# keep adding 1 to n while the chance is below 0.9', solution: 'n = 1\nwhile 1 - comb(lot - bad, n) / comb(lot, n) < 0.9:\n    n = n + 1', hint: '`while 1 - comb(lot - bad, n) / comb(lot, n) < 0.9:` and then add 1 to n inside the loop.', why: 'It is often close to half the lot. Finding a few bad parts by sampling is harder than most people think.' },
  ],
  'stat-random-vars': [
    { title: 'Expected value and spread', given: rng => { const w = list(rng, 4, 1, 9), t = w.reduce((a, b) => a + b, 0); return `${NP}\n\nstops = np.array([0, 1, 2, 3])          # machine stops per shift\nchance = np.array([${w.join(', ')}]) / ${t}` },
      ask: 'Store the expected number of stops in `mean`, and the standard deviation in `sd`.', wants: ['mean', 'sd'],
      start: 'mean = None\nsd = None', solution: 'mean = (stops * chance).sum()\nsd = np.sqrt(((stops - mean) ** 2 * chance).sum())', hint: 'Each value times its chance, added up. For the variance, do the same with the squared distances from the mean.', why: 'These are the mean and variance you know, with chances in place of “divide by n”.' },
    { title: '“Or more” that leaves one out', fix: true, given: rng => `${STATS}\n\nn = ${int(rng, 15, 40)}\np = ${pct(rng, 4, 12)}\nk = ${int(rng, 2, 4)}`,
      ask: 'This should be the chance of **k or more** defects. It leaves out exactly k. Fix it.', wants: ['p_k_or_more'],
      start: 'p_k_or_more = 1 - stats.binom.cdf(k, n, p)', solution: 'p_k_or_more = 1 - stats.binom.cdf(k - 1, n, p)', hint: '`cdf(k)` is the chance of k **or fewer**. What should be left when you take it away?', why: 'k or more is everything except k − 1 or fewer. With counts, the edge itself has a chance, so where you cut matters.' },
    { title: 'A rate for a longer time', given: rng => `${STATS}\n\nper_hour = ${int(rng, 2, 9) / 10}   # breakdowns per hour, on average\nhours = ${int(rng, 4, 10)}`,
      ask: 'Store the expected breakdowns in the whole period in `rate`, and the chance of **none at all** in `p_quiet`.', wants: ['rate', 'p_quiet'],
      start: 'rate = None\np_quiet = None', solution: 'rate = per_hour * hours\np_quiet = stats.poisson.pmf(0, rate)', hint: '`stats.poisson.pmf(0, rate)` gives the chance of exactly 0.', why: 'Always scale the rate to your period first. `np.exp(-rate)` gives the same: it is the e to the −λ that you worked out.' },
  ],
  'stat-normal': [
    { title: 'A z-score and its area', given: rng => { const sd = int(rng, 2, 9); return `${STATS}\n\nmu = ${int(rng, 90, 200)}\nsigma = ${sd}\nx = mu + ${pick(rng, [-1, 1]) * int(rng, 1, 2 * sd)}` },
      ask: 'Store the z-score of `x` in `z`, and the share of values **above** x in `above`.', wants: ['z', 'above'],
      start: 'z = None\nabove = None', solution: 'z = (x - mu) / sigma\nabove = 1 - stats.norm.cdf(z)', hint: '`stats.norm.cdf(z)` is the area to the left.', why: '`stats.norm.sf(z)` gives the right-hand area directly. It is also more exact far out in the tail.' },
    { title: 'Within the limits', fix: true, given: rng => { const s = int(rng, 2, 5); return `${STATS}\n\nmu = 50\nsigma = ${s}\nlow, high = ${50 - int(rng, s, 2 * s)}, ${50 + int(rng, s, 2 * s)}` },
      ask: 'This should be the share **between** low and high. It also counts everything below low. Fix it.', wants: ['inside'],
      start: 'inside = stats.norm.cdf(high, mu, sigma)', solution: 'inside = stats.norm.cdf(high, mu, sigma) - stats.norm.cdf(low, mu, sigma)', hint: 'Take away the area to the left of low.', why: 'Between = left of the high end minus left of the low end. It works for every distribution.' },
    { title: 'Limits that hold most of them', given: rng => `${STATS}\n\nmu = ${int(rng, 40, 90)}\nsigma = ${int(rng, 2, 8)}\nmiddle = ${pick(rng, [0.8, 0.9, 0.95, 0.99])}`,
      ask: 'Store the two limits that hold the `middle` share of all values, equally far from the mean, in `low` and `high`.', wants: ['low', 'high'],
      start: 'low = None\nhigh = None', solution: 'tail = (1 - middle) / 2\nlow = stats.norm.ppf(tail, mu, sigma)\nhigh = stats.norm.ppf(1 - tail, mu, sigma)', hint: 'What is left over is split between **two** tails. `stats.norm.ppf(area, mu, sigma)` turns an area on the left into a value.', why: '`cdf` goes from value to area, and `ppf` goes back from area to value.' },
  ],
  'stat-t-chi-f': [
    { title: 'A t and its p-value', given: rng => `${STATS}\n\ngap = ${int(rng, 5, 30) / 10}     # sample mean minus target\ns = ${int(rng, 15, 50) / 10}\nn = ${int(rng, 5, 20)}`,
      ask: 'Store the t statistic in `t`, and the **two-sided** p-value in `p`.', wants: ['t', 'p'],
      start: 't = None\np = None', solution: 't = gap / (s / n ** 0.5)\np = 2 * stats.t.sf(abs(t), n - 1)', hint: '`stats.t.sf(t, df)` is the area to the right. Double it for two sides. df is n − 1.', why: '`abs(t)` makes the same line right for a gap in either direction.' },
    { title: 'A cutoff that is too easy', fix: true, given: rng => `${STATS}\n\nn = ${int(rng, 5, 25)}`,
      ask: 'This should be the cutoff for a **two-sided** test at α = 0.05. It gives far too many false alarms. Fix it.', wants: ['cut'],
      start: 'cut = stats.t.ppf(0.95, n - 1)', solution: 'cut = stats.t.ppf(0.975, n - 1)', hint: 'The 5% is shared by two tails. How much is to the left of the upper cutoff?', why: '2.5% above and 2.5% below. With 0.95 on the left you had 5% in each tail: 10% false alarms.' },
    { title: 'Is the die fair?', given: rng => { for (;;) { const c = list(rng, 5, 12, 28), last = 120 - c.reduce((a, b) => a + b, 0); if (last >= 8 && last <= 34) return `${NP}\n${STATS}\n\nseen = np.array([${[...c, last].join(', ')}])   # 120 throws, one count per face` } },
      ask: 'Store the chi-square statistic for a fair die in `chi2`, and its p-value in `p`.', wants: ['chi2', 'p'],
      start: 'chi2 = None\np = None', solution: 'expected = seen.sum() / 6\nchi2 = ((seen - expected) ** 2 / expected).sum()\np = stats.chi2.sf(chi2, 5)', hint: 'Expect 20 per face. Chi-square only uses the right tail: `stats.chi2.sf(chi2, df)`, and df is 6 − 1.', why: 'A bad fit in **any** direction makes chi-square larger, so only the right tail counts against the die.' },
  ],
}
