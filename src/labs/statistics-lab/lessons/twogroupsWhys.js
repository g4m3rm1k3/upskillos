// "Why it works" for module 4: comparing two groups, worked out by the learner.
// The format is described at the top of describeWhys.js.
import { avg, spread, squares } from '../whyMaths.js'

const R = String.raw
const BEFORE = [10, 20, 30], AFTER = [12, 23, 31]
const CHANGE = AFTER.map((a, i) => a - BEFORE[i])

export const twoGroupsWhys = {
  'stat-two-means': {
    title: 'Why subtracting two means adds their variances',
    goal: 'You subtract the means, yet the formula has a plus sign. That plus sign is the whole idea of the two-sample test.',
    steps: [
      { say: 'X is **0 or 2**, equally often, so its variance is 1. Y is **0 or 4**, so its variance is 4. The four equally likely values of X − Y are 0, −4, 2, −2.',
        ask: { q: 'Their mean is −1. What is the variance of X − Y?', answer: 5, calc: () => squares([0, -4, 2, -2]) / 4, hint: 'The distances from −1 are 1, −3, 3, −1. Average their squares.', why: '(1 + 9 + 9 + 1) ÷ 4 = 5, which is 1 + 4.' } },
      { say: 'You might have expected 4 − 1 = 3.',
        ask: { q: 'Why do the variances add, even though the values are subtracted?', options: ['Each value brings its own uncertainty, and neither knows about the other', 'A variance can never be negative, so you always add', 'Because the two means are different'], answer: 0, why: 'The gap is wrong if X is off, and also wrong if Y is off. Two sources of error can only make it less certain. (When X and Y are linked, this changes: that is the next lesson.)' } },
      { say: 'Group 1 has s = 3 and n = 9. Group 2 has s = 4 and n = 16.',
        ask: { q: 'What is the standard error of the gap between their means?', answer: 1.414, tol: 0.005, calc: () => Math.sqrt(9 / 9 + 16 / 16), hint: '3² ÷ 9 = 1 and 4² ÷ 16 = 1. Add them, then take the square root.', why: R`$\sqrt{1 + 1} = 1.414$. The two standard errors are both 1, and they combine like the sides of a right-angled triangle: 1 and 1 make 1.414, not 2.` } },
      { say: 'The two sample means are 3 apart.',
        ask: { q: 'What is t?', answer: 2.12, tol: 0.01, calc: () => 3 / Math.sqrt(2), hint: '3 ÷ 1.414.', why: 'It is the same signal over noise as before. Only the noise has two parts now.' } },
      { say: 'A steady supplier: s = 5, n = 20. A noisy one: s = 12, n = 6. Their parts of the squared standard error are 25 ÷ 20 = 1.25 and 144 ÷ 6 = 24.',
        ask: { q: 'You can afford to test 6 more coupons. Where?', options: ['The noisy supplier', 'The steady supplier', '3 from each'], answer: 0, why: '6 more noisy ones turn 24 into 12. 6 more steady ones turn 1.25 into 0.96, which hardly matters. The largest term rules the sum.' } },
      { say: 'The **pooled** test assumes both groups have the same spread, and averages the two variances, weighted by their degrees of freedom: 19 and 5. (25 and 144 are the variances.)',
        ask: { q: 'What is the pooled variance for the two suppliers?', answer: 49.8, tol: 0.1, calc: () => (19 * 25 + 5 * 144) / 24, hint: '(19 × 25 + 5 × 144) ÷ 24.', why: '49.8: a compromise that fits neither. It gives the noisy group’s 6 coupons far too much credit. That is why Welch’s test, which keeps the two variances apart, is the safer habit.' } },
    ],
    end: 'The gap inherits the noise of both groups. The variances add, and the noisiest, smallest group usually decides how sure you can be.',
  },

  'stat-paired': {
    title: 'How pairing makes noise disappear',
    goal: 'You will test the same six numbers in two ways, and get a t about fourteen times larger the second time.',
    steps: [
      { say: 'Three parts, measured before (**10, 20, 30**) and after a treatment (**12, 23, 31**). Each part changed by after minus before.',
        ask: { q: 'What is the mean change?', answer: 2, calc: () => avg(CHANGE), hint: 'The changes are 2, 3 and 1.', why: 'It is also the gap between the two means: 22 − 20 = 2. Pairing never changes the size of the effect. It changes the noise.' } },
      { say: 'First forget the pairs, and join them after.', see: 'pairs',
        ask: { q: 'What do the joined lines show that the two loose columns hide?', options: ['Every part went up by a similar amount', 'The parts are very different from each other', 'The after values are more spread out'], answer: 0, why: 'You could already see that the parts differ. That difference is what buried the change, until each part was compared with itself.' } },
      { say: 'As two separate groups, the variances are 100 and 91, so the standard error is √(100/3 + 91/3) = 7.98.',
        ask: { q: 'What is t?', answer: 0.25, tol: 0.005, calc: () => 2 / Math.sqrt(squares(BEFORE) / 2 / 3 + squares(AFTER) / 2 / 3), hint: '2 ÷ 7.98.', why: 'Hopeless: a change of 2 against a wobble of 8.' } },
      { say: 'Now use the changes 2, 3, 1. Their standard deviation is 1.',
        ask: { q: 'What is the paired t?', answer: 3.46, tol: 0.01, calc: () => avg(CHANGE) / (spread(CHANGE) / Math.sqrt(3)), hint: '2 ÷ (1 ÷ √3).', why: 'The same six numbers, and t went from 0.25 to 3.46.' } },
      { say: R`Here is the mechanism. Before = **part** + noise. After = **part** + effect + noise.`,
        ask: { q: 'What is left when you subtract?', options: ['The effect and the noise: the part cancels', 'The part and the effect: the noise cancels', 'Only the effect'], answer: 0, why: '10, 20 or 30: whatever makes one part different from the next is in both measurements, so it is gone. The measuring noise stays, which is why the changes are not all equal.' } },
      { say: 'Pairing has a price. Two groups of 3 give 4 degrees of freedom.',
        ask: { q: 'How many does the paired test have?', answer: 2, calc: () => CHANGE.length - 1, hint: 'It has only 3 numbers to work with: the changes.', why: 'Fewer degrees of freedom means a stricter cutoff. It is worth it when the pairs are really alike. Pairing up unrelated parts at random costs you the degrees of freedom and cancels nothing.' } },
    ],
    end: 'A paired test is a one-sample test on the changes. Whatever stays the same within a pair cancels.',
  },

  'stat-two-props': {
    title: 'Why the test pools and the interval does not',
    goal: 'There are two standard errors for one gap. The reason lies in what each of them is pretending.',
    steps: [
      { say: 'Line A has 24 defects in 300 parts (8%). Line B has 12 in 300 (4%). The null hypothesis says that both lines share **one** defect rate.',
        ask: { q: 'If that is true, what is your best guess at the shared rate?', answer: 0.06, tol: 0.0005, calc: () => 36 / 600, hint: 'Put all the parts in one pile: 24 + 12 defects in 600 parts.', why: 'If the lines are the same, there is no reason to keep them apart, and 600 parts tell you more than 300. That is pooling.' } },
      { say: 'Each part is a 0/1 score with variance p(1 − p) = 0.06 × 0.94 = 0.0564. The variances of the two shares add, as in the last lessons.',
        ask: { q: 'What is the standard error of the gap?', answer: 0.0194, tol: 0.0002, calc: () => Math.sqrt(0.0564 / 300 + 0.0564 / 300), hint: '√(0.0564 ÷ 300 + 0.0564 ÷ 300).', why: R`0.0194, or about 2 percentage points. Taking out the common factor gives the form in the lesson: $\sqrt{\hat p(1-\hat p)(\frac1{n_1} + \frac1{n_2})}$.` } },
      { say: 'The gap is 0.08 − 0.04 = 0.04.',
        ask: { q: 'What is z?', answer: 2.06, tol: 0.015, calc: () => 0.04 / Math.sqrt(0.0564 * 2 / 300), hint: '0.04 ÷ 0.0194.', why: 'Just past 1.96. The line with **double** the defect rate is only barely beyond luck: rates from a few hundred parts wobble a lot.' } },
      { say: 'Now you want an interval for how different the lines are.',
        ask: { q: 'Why not use the pooled rate there?', options: ['An interval does not assume the rates are equal', 'The pooled rate is less accurate', 'Intervals never use proportions'], answer: 0, why: 'The test pretends that the rates are equal, so it uses one rate. The interval asks how far apart they are, so each line keeps its own.' } },
      { say: 'The same two rates, 8% and 4%, but from 1,200 parts each.',
        ask: { q: 'What is z now?', answer: 4.13, tol: 0.03, calc: () => 0.04 / Math.sqrt(0.0564 * 2 / 1200), hint: '4 times the parts makes the standard error half as big.', why: 'Twice as large as before. The percentages alone can’t tell you whether a gap is real. You always need the counts behind them.' } },
      { say: 'Line A makes the difficult parts, and Line B the easy ones.',
        ask: { q: 'z = 4.13. What have you shown?', options: ['The rates differ, but not that Line A works worse', 'Line A works worse than Line B', 'The parts do not matter'], answer: 0, why: 'The test rules out luck. It can’t rule out every other difference between the lines. For that you need the same mix of parts on both, or parts sent to a line at random.' } },
    ],
    end: 'A test assumes there is no difference, so it pools. An interval measures the difference, so it does not.',
  },
}
