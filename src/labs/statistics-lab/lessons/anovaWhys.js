// "Why it works" for module 6: many groups and counts, worked out by the learner.
// The format is described at the top of describeWhys.js.
import { qtukey } from '../bench/distributions.js'
import { anova, choose, squares, total } from '../whyMaths.js'

const R = String.raw
const GROUPS = [[1, 2, 3], [2, 3, 4], [6, 7, 8]]
const LINES = [[24, 276], [12, 288]]

export const anovaWhys = {
  'stat-anova': {
    title: 'Why comparing variances tells you about means',
    goal: 'A test about means that is named after variance. Split the variation of nine numbers in two, and the name makes sense.',
    steps: [
      { say: 'Three machines: **1, 2, 3**, then **2, 3, 4**, then **6, 7, 8**. Their means are 2, 3 and 7. Start inside the machines: how far is each value from its own machine’s mean?',
        ask: { q: 'What is the within-groups sum of squares (SSW)?', answer: 6, calc: () => anova(GROUPS).within, hint: 'Each machine gives 1 + 0 + 1 = 2.', why: '2 + 2 + 2 = 6. This is scatter that no machine difference can explain.' } },
      { say: 'The grand mean is 4. The machine means are −2, −1 and +3 from it, and each stands for 3 values.',
        ask: { q: 'What is the between-groups sum of squares (SSB)?', answer: 42, calc: () => anova(GROUPS).between, hint: '3 × (4 + 1 + 9).', why: '3 × 14 = 42. Each squared distance counts once for every value in the group.' } },
      { say: 'Now ignore the machines, and square the distances of all nine values from 4: 9, 4, 1, 4, 1, 0, 4, 9, 16.',
        ask: { q: 'What do they add up to?', answer: 48, calc: () => squares(GROUPS.flat()), hint: 'Add the nine numbers.', why: '48 = 42 + 6, exactly. The total variation always splits into “between” and “within” with nothing left over. That is the analysis of variance.' } },
      { say: 'Why divide them? Suppose all the machines were really the same, with variance 12. Means of 3 parts then have variance 12 ÷ 3 (the standard error, squared).',
        ask: { q: 'What do you get if you multiply the variance of the group means by the group size again?', answer: 12, calc: () => 12 / 3 * 3, hint: '12 ÷ 3, then × 3.', why: 'The process variance again. So if the machines are the same, MSB and MSW are **two estimates of one number**, and their ratio F should be about 1. If the machines differ, only MSB grows.' } },
      { say: 'MSB = 42 ÷ 2 = 21 and MSW = 6 ÷ 6 = 1.',
        ask: { q: 'What is F?', answer: 21, calc: () => anova(GROUPS).F, hint: '21 ÷ 1.', why: 'The machine means are spread 21 times as much as their own scatter could explain.' } },
      { say: 'Change how far apart the machines are, and how noisy each one is.', see: 'groups',
        ask: { q: 'The means stay where they are, and each machine’s scatter doubles. What happens to F?', options: ['It falls to a quarter', 'It falls to a half', 'It stays the same'], answer: 0, why: 'Twice the scatter is four times the variance, and MSW is underneath. The same difference between machines is clear in a quiet process and invisible in a noisy one.' } },
    ],
    end: 'If the groups are alike, the spread between them and the spread within them estimate the same thing. F compares the two.',
  },

  'stat-tukey': {
    title: 'Why many comparisons need a stricter ruler',
    goal: 'First see how fast false alarms add up. Then see how Tukey pays for them.',
    steps: [
      { say: 'Five settings, and you want to compare every pair.',
        ask: { q: 'How many pairs are there?', answer: 10, calc: () => choose(5, 2), hint: 'Choose 2 from 5: 5 × 4 ÷ 2.', why: 'Counting again: 5 choices for the first, 4 for the second, and each pair was counted twice.' } },
      { say: 'Now suppose that all the settings are really the same, and each test has a 5% false-alarm rate. Take 3 tests, treated as independent.',
        ask: { q: 'What is the chance of **at least one** false alarm?', answer: 0.143, tol: 0.001, calc: () => 1 - 0.95 ** 3, hint: '“At least one” is 1 minus none: 1 − 0.95³.', why: 'Already nearly 3 times the 5% you agreed to.' } },
      { say: 'Add more groups, and watch it climb.', see: 'alarms',
        ask: { q: 'From how many groups on is a false alarm **more likely than not**?', answer: 6, calc: () => [2, 3, 4, 5, 6, 7, 8].find(k => 1 - 0.95 ** choose(k, 2) > 0.5), hint: 'Look for the first number of groups that goes over 50%.', why: '6 groups make 15 pairs, and 1 − 0.95¹⁵ = 54%. Compare enough things that are the same, and you will nearly always “discover” something.' } },
      { say: 'Tukey’s idea: look only at the gap between the **largest** and the **smallest** mean.',
        ask: { q: 'Why does that take care of every pair at once?', options: ['No other pair can be further apart, so if that gap is just luck, all of them are', 'The largest mean is always the most accurate', 'The other pairs are not interesting'], answer: 0, why: 'So work out how big the largest gap gets by luck alone, and use that as the ruler. Then the chance of **any** false alarm is 5%.' } },
      { say: R`That ruler is $q^*$. For 3 groups and 12 degrees of freedom it is 3.77. With MSW = 4 and 5 parts per group, the standard error of a mean is $\sqrt{4/5} = 0.894$.`,
        ask: { q: 'What is the honestly significant difference?', answer: 3.37, tol: 0.01, calc: () => qtukey(0.95, 3, 12) * Math.sqrt(4 / 5), hint: '3.77 × 0.894.', why: 'Two means must be more than 3.37 apart to be called different.' } },
      { say: R`How much stricter is it than one t test? A t test uses the standard error of a **gap**, which is √2 times that of a mean. So divide $q^*$ by √2 to compare it with t’s cutoff of 2.18.`,
        ask: { q: 'What is 3.77 ÷ √2?', answer: 2.67, tol: 0.01, calc: () => qtukey(0.95, 3, 12) / Math.SQRT2, hint: '3.77 ÷ 1.414.', why: '2.67 against 2.18: that is the price of three questions in place of one. With more groups it goes up further, so only compare what you need to.' } },
    ],
    end: 'The more pairs you look at, the bigger the largest lucky gap. Tukey measures every pair against that largest gap.',
  },

  'stat-chi-square': {
    title: 'Where the expected counts, the E underneath and the df come from',
    goal: 'Three pieces, three reasons. Then a surprise: you have done this test before.',
    steps: [
      { say: '200 parts: 150 from the day shift and 50 from the night shift. 40 of the 200 are scrap. Suppose the shift makes no difference.',
        ask: { q: 'How many scrap parts would you expect from the **day** shift?', answer: 30, calc: () => 150 * 40 / 200, hint: 'Overall, 40 ÷ 200 = 20% are scrap. Take 20% of 150.', why: R`The overall rate applied to the shift’s parts: $\frac{40}{200} \times 150$. That is “row total × column total ÷ grand total”, and now you know why.` } },
      { say: 'Now the gaps. You expected 10 and saw 15. Elsewhere you expected 1,000 and saw 1,005. Both are 5 out.',
        ask: { q: 'What does (O − E)² ÷ E give for the **first** one?', answer: 2.5, calc: () => 25 / 10, hint: '25 ÷ 10.', why: R`The second gives only 25 ÷ 1,000 = 0.025. Counts wobble by about $\sqrt E$, so 5 out of 10 is a lot and 5 out of 1,000 is nothing. $\frac{(O-E)^2}{E}$ is the gap divided by its usual wobble, squared: a squared z-score.` } },
      { say: 'Degrees of freedom. The totals of this table are fixed. Set the day shift’s first two counts, and the rest fill themselves in.', see: 'fillTable',
        ask: { q: 'How many cells of this 2 × 3 table were you free to choose?', answer: 2, calc: () => (2 - 1) * (3 - 1), hint: 'Count the sliders.', why: 'The last column is forced by the row totals, and the last row by the column totals. That leaves (rows − 1) × (columns − 1) = 1 × 2.' } },
      { say: 'Back to the two lines of module 4: 24 defects in 300, and 12 in 300. If the lines are the same, expect 18 defects and 282 good parts from each. Every gap is 6.',
        ask: { q: R`What is $\chi^2$ for the four cells?`, answer: 4.26, tol: 0.01, calc: () => total(LINES.map(([bad, good]) => (bad - 18) ** 2 / 18 + (good - 282) ** 2 / 282)), hint: '36/18 + 36/18 + 36/282 + 36/282.', why: 'The two defect cells give 4 of the 4.26. Rare categories usually carry the evidence.' } },
      { say: 'The two-proportion z test on the same parts gave z = 2.063.',
        ask: { q: 'What is z²?', answer: 4.26, tol: 0.01, calc: () => (0.04 / Math.sqrt(0.06 * 0.94 * 2 / 300)) ** 2, hint: '2.063 × 2.063.', why: 'The same number! For a 2 × 2 table, chi-square **is** the two-proportion z test, squared. Chi-square’s advantage is that it goes on working with more rows and columns.' } },
      { say: 'Squaring has thrown something away.',
        ask: { q: 'What can chi-square not tell you?', options: ['Which way the difference goes', 'How surprising the table is', 'Whether the counts fit the expectation'], answer: 0, why: '24 against 12 and 12 against 24 give the same chi-square. After a significant result, compare the observed and expected counts in each cell to see what happened.' } },
    ],
    end: 'Expected counts are the overall rates applied to each row. Each cell gives a squared z-score, and only the free cells count.',
  },
}
