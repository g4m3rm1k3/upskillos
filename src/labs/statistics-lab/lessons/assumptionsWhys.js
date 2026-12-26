// "Why it works" for module 7: normal plots, rank tests and the bootstrap, worked out by the learner.
// The format is described at the top of describeWhys.js.
import { rankSumWays, signedRankWays } from '../bench/ranks.js'
import { normInv } from '../bench/distributions.js'
import { arrangements, avg, choose, correlation, everyDraw, total } from '../whyMaths.js'

const R = String.raw

export const assumptionsWhys = {
  'stat-normality': {
    title: 'Why normal data make a straight line',
    goal: 'Find the ideal places yourself, and see why it is a line and not some other curve.',
    steps: [
      { say: 'You measure 10 parts. Cut the bell curve into 10 slices with the same area, one for each part.',
        ask: { q: 'What percentage of the area is in each slice?', answer: 10, calc: () => 100 / 10, hint: '100% shared by 10.', why: 'A typical sample of 10 puts about one value in each slice. That is what "spread like a bell curve" means.' } },
      { say: 'The smallest part belongs to the first slice, which runs from 0% to 10%. Take the middle of it.',
        ask: { q: 'What percentage of the curve is below that middle?', answer: 5, calc: () => 100 * (1 - 0.5) / 10, hint: 'Halfway between 0 and 10.', why: R`That is where $\frac{i - 0.5}{n}$ comes from: place i ends at $\frac{i}{n}$, and you step back half a slice to reach its middle.` } },
      { say: 'Why not use the **end** of the slice, i ÷ n?',
        ask: { q: 'What would go wrong for the largest value, i = n?', options: ['100% of the curve is below infinity, so its z would be infinite', 'Its z would be 0', 'It would be smaller than the one before'], answer: 0, why: 'A bell curve never quite ends. The half step keeps the last point on the page. (Software uses slightly different small steps, for the same reason.)' } },
      { say: 'Move the slider. The curve is cut into n equal slices, and each dot marks the middle of one.', see: 'slices5',
        ask: { q: 'Where are neighbouring dots **furthest apart**?', options: ['At the ends', 'In the middle', 'They are evenly spaced'], answer: 0, why: 'The curve is low at the ends, so a slice must be wide to hold its share of area. That is why the extreme values of a normal sample are spread out, and it is not a sign of outliers.' } },
      { say: 'Suppose the parts are perfectly normal, with mean 50 and s = 4. The largest of the ten is at z = 1.64.',
        ask: { q: 'What is its length?', answer: 56.6, tol: 0.05, calc: () => 50 + 4 * normInv(0.95), hint: '50 + 1.64 × 4.', why: 'A z-score run backwards: value = mean + z × s. The same rule holds for every one of the ten.' } },
      { say: 'So value = 50 + 4 × z. Plot value upwards and z across.',
        ask: { q: 'How much does the line climb when z goes up by 1?', answer: 4, calc: () => (50 + 4 * 2) - (50 + 4), hint: 'Compare z = 1 (54) with z = 2 (58).', why: 'The slope is s and the height in the middle is the mean. **Any** bell curve gives a straight line; only the slope and the height change. So you can check for "some bell curve" without knowing which.' } },
      { say: 'How straight is straight? The correlation from module 1 measures exactly that. Your by-hand example had 46, 48, 49, 51, 56 against −1.28, −0.52, 0, 0.52, 1.28.',
        ask: { q: 'What is r, to two decimals?', answer: 0.96, tol: 0.006, calc: () => correlation([46, 48, 49, 51, 56].map((v, i) => [normInv((i + 0.5) / 5), v])), hint: 'It is in the by-hand table: 0.965.', why: 'Shapiro–Wilk is a refined version of this idea: W is close to the square of such a correlation, with weights that allow for the fact that neighbours in a sorted list move together.' } },
    ],
    end: 'Value = mean + z × s is a straight line. Put the data against z, and any bell curve becomes a ruler to check with.',
  },

  'stat-signed-rank': {
    title: 'Why signs and ranks are enough for a p-value',
    goal: 'No bell curve anywhere. You will get an exact p-value by counting.',
    steps: [
      { say: 'Suppose the change did nothing at all. Then "before" and "after" are just two readings of the same thing.',
        ask: { q: 'What is the chance that a difference comes out positive?', answer: 0.5, calc: () => 1 / 2, hint: 'Swapping the two readings turns a plus into a minus, and neither order is special.', why: 'That is all the sign test needs. Nothing was said about the shape of the data.' } },
      { say: 'Now take 5 pairs. Each difference gets a plus or a minus.',
        ask: { q: 'How many different patterns of signs are there?', answer: 32, calc: () => 2 ** 5, hint: '2 × 2 × 2 × 2 × 2.', why: 'And with no effect they are all equally likely. Equally likely outcomes means that a p-value is only counting.' } },
      { say: 'All five came out positive.',
        ask: { q: 'Counting both extremes (all plus, all minus), what is the p-value?', answer: 0.0625, tol: 0.0005, calc: () => 2 / 2 ** 5, hint: '2 patterns out of 32.', why: 'Not below 0.05! Five pairs can **never** be significant with this test, even if every one improved enormously.' } },
      { say: 'The sign test treats a gain of 90 like a gain of 1. Add the sizes back as ranks, 1 to 5. One of the five differences is negative, and it is the **smallest**.',
        ask: { q: 'What is W⁻, the sum of the negative ranks?', answer: 1, calc: () => 1, hint: 'The smallest size has rank 1.', why: 'If the negative one were the **largest**, W⁻ would be 5. The sign test calls both "4 out of 5"; the ranks tell them apart.' } },
      { say: 'Here is every pattern of signs, sorted by the rank sum it gives. Change the number of pairs, and the cutoff.', see: 'signSums',
        ask: { q: 'With 6 pairs, how many patterns give a sum of 2 or less?', answer: 3, calc: () => total(signedRankWays(6).slice(0, 3)), hint: 'No minus at all (0), only rank 1 (1), only rank 2 (2).', why: 'So the one-sided chance is 3 ÷ 64 = 0.047. This little histogram **is** the table in the back of the textbook.' } },
      { say: 'Look at the shape as you add pairs.',
        ask: { q: 'What does it start to look like?', options: ['A bell curve', 'A flat box', 'A curve with a long right tail'], answer: 0, why: 'W is a sum of many small independent pieces, so the central limit theorem works on it, whatever the data looked like. That is why software uses the normal curve for large n.' } },
      { say: 'The centre of that shape is where W⁺ sits when nothing is going on. The ranks 1 to 8 add up to 36.',
        ask: { q: 'What is W⁺ on average, for 8 pairs?', answer: 18, calc: () => total([1, 2, 3, 4, 5, 6, 7, 8]) / 2, hint: 'Each rank is a plus half of the time.', why: R`Half of the total: $\frac{n(n+1)}{4}$. The fixture gave 33 and 3: not far from the most lopsided split there is, 36 and 0.` } },
    ],
    end: 'If nothing changed, every pattern of signs is equally likely. Count the patterns as extreme as yours, and that is the p-value.',
  },

  'stat-rank-tests': {
    title: 'Why a sum of ranks counts wins',
    goal: 'U counts pairs, but the formula adds ranks. Find out why they are the same number.',
    steps: [
      { say: 'Group A has **3, 8** and group B has **5, 6, 9**. Compare each A with each B.',
        ask: { q: 'How many of the 6 pairs does A win?', answer: 2, calc: () => [3, 8].reduce((n, a) => n + [5, 6, 9].filter(b => a > b).length, 0), hint: '3 beats none of them. What does 8 beat?', why: '8 beats 5 and 6. So U = 2.' } },
      { say: 'Move the values, and watch each square: filled means A wins that pair.', see: 'wins',
        ask: { q: 'Move only A’s larger value. How many wins can A have **at most**, if its 3 stays where it is?', answer: 3, calc: () => [5, 6, 9].length, hint: 'The 3 loses to all of them. The other can beat every B.', why: 'One value can win at most once against each B. That is why U never goes above n₁ × n₂.' } },
      { say: 'Now ranks. All five in one line: 3, 5, 6, 8, 9.',
        ask: { q: 'What is the rank of the 8?', answer: 4, calc: () => [3, 5, 6, 8, 9].indexOf(8) + 1, hint: 'Count along the line.', why: 'A rank counts how many values are at or below you: here 3, 5, 6 and the 8 itself.' } },
      { say: 'So the 8’s rank of 4 is made of: the B’s it beats, plus the A’s up to and including itself.',
        ask: { q: 'How many of those 4 are **A’s**?', answer: 2, calc: () => [3, 8].length, hint: 'The 3 and the 8.', why: '4 = 2 wins + 2 A’s. The rank already holds the wins, mixed with some counting of its own team.' } },
      { say: 'The 3 has rank 1: no wins, and one A (itself). Add up both ranks: R = 1 + 4 = 5.',
        ask: { q: 'How much of that 5 is A counting its own team?', answer: 3, calc: () => 1 + 2, hint: '1 for the first A, 2 for the second.', why: R`Always 1 + 2 + … + n₁ = $\frac{n_1(n_1 + 1)}{2}$. Take it away, 5 − 3 = 2, and only the **wins** are left. That is the whole formula.` } },
      { say: 'Next, the p-value. If the groups are alike, any 2 of the 5 ranks could be A’s, all equally likely.',
        ask: { q: 'In how many ways can A get 2 of the 5 ranks?', answer: 10, calc: () => choose(5, 2), hint: 'Choose 2 from 5: 5 × 4 ÷ 2.', why: 'Once more the p-value is counting, with no bell curve anywhere.' } },
      { say: 'The most extreme is ranks 1 and 2 (U = 0), and at the other end 4 and 5 (U = 6).',
        ask: { q: 'What is the smallest two-sided p these sizes can ever give?', answer: 0.2, tol: 0.001, calc: () => 2 * rankSumWays(2, 3)[0] / choose(5, 2), hint: '2 of the 10 ways.', why: 'So 2 against 3 can never be significant. You need at least 4 against 4: 2 ÷ 70 = 0.029.' } },
      { say: 'Kruskal–Wallis: three groups of 3 take the ranks 1 to 9.',
        ask: { q: 'If the groups are alike, what should each group’s **average** rank be close to?', answer: 5, calc: () => avg([1, 2, 3, 4, 5, 6, 7, 8, 9]), hint: 'The average of 1 to 9.', why: R`$\frac{N + 1}{2}$. H is the between-groups sum of squares of the ranks, from module 6, divided by the variance that ranks always have. The variance of 1, 2, … N is known in advance, so no within-groups estimate is needed, and the F curve turns into chi-square.` } },
    ],
    end: 'A rank counts the values below you. Take away your own team, and only the wins are left.',
  },

  'stat-bootstrap': {
    title: 'Why drawing from your own data can work',
    goal: 'It feels like cheating. Check it against something you already know.',
    steps: [
      { say: 'A sample of 3 values: **2, 4, 9**. Draw 3 with replacement.',
        ask: { q: 'How many different draws are there, counting the order?', answer: 27, calc: () => everyDraw([2, 4, 9], 3).length, hint: '3 choices, three times.', why: 'All equally likely. With 3 values you can list them; with 12 it is almost 9 trillion, so you draw some at random instead.' } },
      { say: 'What if you drew **without** putting them back?',
        ask: { q: 'How many different medians could come out?', answer: 1, calc: () => new Set(arrangements([2, 4, 9], 3).map(r => [...r].sort((a, b) => a - b)[1])).size, hint: 'You would take all three, every time.', why: 'Always 4. No variation, so nothing to learn. Replacement is what makes it work.' } },
      { say: 'All 27 resamples are in the picture. Drag the third value, and choose the mean or the median.', see: 'resamples',
        ask: { q: 'You move the third value from 9 to 20. What happens to the **shares** of the three medians?', options: ['Nothing: still 7, 13 and 7 out of 27', 'The largest becomes more likely', 'The middle one becomes certain'], answer: 0, why: 'Which value is the median depends on order only. But the **mean** is a different story: switch to it and move the slider again.' } },
      { say: 'Now test it. For the mean there is a formula, so the bootstrap can be checked. The average of the 27 bootstrap means:',
        ask: { q: 'What should it be?', answer: 5, calc: () => avg(everyDraw([2, 4, 9], 3).map(avg)), hint: 'The mean of 2, 4 and 9.', why: 'Exactly the mean of your sample. The bootstrap does not move your estimate. It only shows how far it might be off.' } },
      { say: R`The variance of the three values, dividing by n, is (9 + 1 + 16) ÷ 3 = 8.67. The variance of a mean of 3 draws should then be $\sigma^2 / n$.`,
        ask: { q: 'What is 8.67 ÷ 3?', answer: 2.89, tol: 0.01, calc: () => { const m = everyDraw([2, 4, 9], 3).map(avg); return avg(m.map(v => (v - 5) ** 2)) }, hint: '8.67 ÷ 3.', why: R`And the variance of the 27 bootstrap means is exactly 2.89. The bootstrap **rediscovers** $\frac{s}{\sqrt n}$ without being told. (It divides by n, not n − 1, so with tiny samples its intervals come out too narrow.)` } },
      { say: 'It agreed where there is a formula. That is the reason to trust it where there is none. One warning, about the **maximum**.',
        ask: { q: 'In what share of the 27 resamples is the maximum exactly 9?', answer: 0.7, tol: 0.01, calc: () => everyDraw([2, 4, 9], 3).filter(r => Math.max(...r) === 9).length / 27, hint: '1 minus the chance of missing the 9 three times: 1 − (2 ÷ 3)³.', why: '19 of 27, and it is never above 9. The true maximum almost certainly is. The bootstrap works for the middle of the data, not for its edge.' } },
      { say: 'How much of your sample does each resample miss? For a large n, the chance that one value is never drawn is (1 − 1/n)ⁿ.',
        ask: { q: 'What is that for n = 100, as a percentage?', answer: 36.6, tol: 0.1, calc: () => 100 * 0.99 ** 100, hint: '0.99 to the power 100.', why: 'It settles at 1 ÷ e = 36.8%. Random forests use those left-out rows as a free test set.' } },
    ],
    end: 'Real samples vary because they catch different members of the population. Resamples vary in the same way, and by about the same amount.',
  },
}
