// "Why it works" for module 3: standard errors, intervals and tests, worked out by the learner.
// The format is described at the top of describeWhys.js.
import { atLeast, choose, squares } from '../whyMaths.js'

const R = String.raw

export const inferenceWhys = {
  'stat-sampling-dist': {
    title: 'Why averages wobble less, and why by √n',
    goal: 'The √n in the standard error is behind every interval and test. It comes from one fact about adding, and you can check that fact by hand.',
    steps: [
      { say: 'Take the smallest possible bit of luck: a value that is **−1 or +1**, equally often. Its mean is 0 and its variance is 1. Now add two of them. The four equally likely totals are −2, 0, 0, 2.',
        ask: { q: 'What is the variance of the total?', answer: 2, calc: () => squares([-2, 0, 0, 2]) / 4, hint: 'Average the squares: (4 + 0 + 0 + 4) ÷ 4.', why: '1 + 1 = 2. **Variances of independent things add.** The spread itself does not double, because half of the time one value cancels the other.' } },
      { say: 'Packs vary with standard deviation 4 g, so their variance is 16. Put 4 packs in a box.',
        ask: { q: 'What is the standard deviation of the box’s total weight?', answer: 8, unit: 'g', calc: () => Math.sqrt(4 * 16), hint: 'Add the four variances, then take the square root.', why: '4 × 16 = 64, and √64 = 8. Four packs, but only **twice** the spread.' } },
      { say: 'The average is the total divided by 4, so its spread is divided by 4 as well.',
        ask: { q: 'What is the standard deviation of the average of 4 packs?', answer: 2, unit: 'g', calc: () => Math.sqrt(4 * 16) / 4, hint: '8 ÷ 4.', why: R`The total grows by $\sqrt n$, and then you divide by $n$: $\frac{\sqrt n\,\sigma}{n} = \frac{\sigma}{\sqrt n}$. That is the standard error: $4 \div \sqrt4 = 2$.` } },
      { say: 'Now the shape. Average more and more dice, and watch the flat shape of one die change.', see: 'diceMean',
        ask: { q: 'How many dice must you average to make the spread **half** that of one die?', answer: 4, calc: () => [1, 2, 3, 4, 5, 6].find(n => 1 / Math.sqrt(n) <= 0.5), hint: 'One die has a spread of 1.71. Look for 0.85.', why: 'Half the spread costs 4 times the data. A third would cost 9 times. This is why precision gets expensive.' } },
      { say: 'With two dice, a total of 12 can happen in 1 way (6 and 6).',
        ask: { q: 'In how many ways can a total of 7 happen?', answer: 6, calc: () => [1, 2, 3, 4, 5, 6].filter(a => 7 - a >= 1 && 7 - a <= 6).length, hint: '1 and 6, 2 and 5, 3 and 4, and so on.', why: 'An extreme average needs **every** value to be extreme. A middling average can happen in many ways, because highs and lows cancel. That is why averages pile up into a bell, whatever shape you started from.' } },
      { say: 'Single parts from your machine have a lopsided, skewed histogram. You weigh 5,000 of them.',
        ask: { q: 'What shape will the histogram of the 5,000 weights have?', options: ['Just as skewed as before', 'A bell, because 5,000 is large', 'Flat'], answer: 0, why: 'The bell belongs to the **averages** of samples, not to the parts. More parts only show you the skewed shape more clearly.' } },
    ],
    end: 'Variances add, so totals spread like √n and averages like 1 ÷ √n. Highs and lows cancel, so averages form a bell.',
  },

  'stat-confidence': {
    title: 'How a sample can point back at the truth',
    goal: 'You know how far sample means land from the true mean. An interval turns that sentence round.',
    steps: [
      { say: 'Packs have a standard deviation of 4 g and you average 16 of them. 95% of sample means land within 1.96 standard errors of the true mean.',
        ask: { q: 'How many grams is that?', answer: 1.96, tol: 0.01, unit: 'g', calc: () => 1.96 * 4 / Math.sqrt(16), hint: 'The standard error is 4 ÷ √16.', why: 'The standard error is exactly 1 g, so the reach is 1.96 g. Call it 2 g for the next step.' } },
      { say: 'The true mean is 500, but the person with the sample can’t see it. They draw a bar reaching 2 g each side of **their own** sample mean. Move the sample mean.', see: 'reach',
        ask: { q: 'When does the bar cover the true mean?', options: ['Exactly when the sample mean is within 2 g of it', 'Whenever the sample mean is above it', 'Always, because the bar is built from the data'], answer: 0, why: 'If you are within 2 g of me, I am within 2 g of you. Sample means land that close 95% of the time, so bars drawn this way cover the truth 95% of the time.' } },
      { say: 'You draw one sample and get the interval 498.1 to 502.1.',
        ask: { q: 'What does the 95% describe?', options: ['How often this method gives an interval that covers the true mean', 'The share of packs between 498.1 and 502.1', 'The share of future sample means between 498.1 and 502.1'], answer: 0, why: 'This interval either covers the true mean or it does not. The 95% is the track record of the method. Single packs spread far wider: most of them lie within 8 g, not 2 g.' } },
      { say: 'Now a proportion. Score each part 1 if bad and 0 if good, and suppose 20% are bad. The mean score is 0.2. A bad part is 0.8 from it, and a good part is 0.2 from it.',
        ask: { q: 'What is the average squared distance (the variance)?', answer: 0.16, calc: () => 0.2 * 0.8 ** 2 + 0.8 * 0.2 ** 2, hint: '0.2 × 0.8² + 0.8 × 0.2².', why: R`0.128 + 0.032 = 0.16, which is exactly 0.2 × 0.8. It always comes out as $p(1-p)$. Put that in place of $\sigma^2$ and the standard error of a proportion is $\sqrt{p(1-p)/n}$. It was never a new formula.` } },
      { say: 'Before a survey you often have no idea what p is.',
        ask: { q: 'Which p gives the largest variance, so the safest plan?', answer: 0.5, calc: () => [...Array(99)].map((_, i) => (i + 1) / 100).sort((a, b) => b * (1 - b) - a * (1 - a))[0], hint: 'Try p × (1 − p) for 0.1, 0.3, 0.5 and 0.9.', why: '0.5 × 0.5 = 0.25 is the most it can be. When nearly everyone agrees, there is little left to vary.' } },
      { say: R`Back to the packs ($\sigma = 4$). You want the margin to be 0.5 g, so solve $1.96 \times \frac{4}{\sqrt n} = 0.5$ for n.`,
        ask: { q: 'How many packs must you weigh?', answer: 246, tol: 0, calc: () => Math.ceil((1.96 * 4 / 0.5) ** 2), hint: '√n = 1.96 × 4 ÷ 0.5. Square it, and round up.', why: '15.68² = 245.9, so 246. Rounding down would leave the margin a little too wide.' } },
    ],
    end: 'The sample lands near the truth, so the truth lies near the sample. An interval is that sentence with a number for “near”.',
  },

  'stat-hypothesis': {
    title: 'A p-value you can count on your fingers',
    goal: 'A coin, ten flips and a suspicion. Here a p-value is just counting.',
    steps: [
      { say: 'Someone’s “fair” coin lands heads **9 times in 10**. Suppose for now that it **is** fair. Each flip can go 2 ways.',
        ask: { q: 'How many different sequences of 10 flips are there?', answer: 1024, tol: 0, calc: () => 2 ** 10, hint: '2 × 2 × 2 … ten times.', why: 'All 1,024 are equally likely, if the coin is fair. That “if” is the null hypothesis, and it is what makes the counting possible.' } },
      { say: 'Exactly 9 heads means one tail, which can be in any of 10 places. Ten heads can happen in 1 way.',
        ask: { q: 'What is the chance of 9 **or more** heads?', answer: 0.0107, tol: 0.0003, calc: () => (choose(10, 9) + choose(10, 10)) / 1024, hint: '(10 + 1) ÷ 1,024.', why: '11 ÷ 1,024 = 0.0107. That is the p-value. A fair coin does something this extreme about once in 93 tries.' } },
      { say: 'Why “or more”, and not just the chance of exactly what happened? Think of 1,000 flips of a fair coin giving exactly 500 heads. That exact result has a chance of only 0.025.',
        ask: { q: 'What does this show?', options: ['Any exact result is unlikely when there are many, even the most ordinary one', 'The coin is probably unfair', '1,000 flips are too few'], answer: 0, why: 'A small chance for one exact result means nothing. “How often is luck at least this extreme?” does, and it is the same question for every sample size.' } },
      { say: 'Move the cutoff, and find where the coin becomes suspicious.', see: 'coinRule', seeProps: { fair: true },
        ask: { q: 'What is the smallest number of heads with a p-value under 0.05?', answer: 9, calc: () => [5, 6, 7, 8, 9, 10].find(k => atLeast(k, 10, 0.5) < 0.05), hint: 'Read the chance at 8 heads, then at 9.', why: '8 or more has chance 0.055, just over. So even 8 heads in 10 is something a fair coin does more than once in 20 tries.' } },
      { say: 'If you would have been just as suspicious of 9 **tails**, luck has two ways to fool you.',
        ask: { q: 'What is the two-sided p-value for 9 heads in 10?', answer: 0.0215, tol: 0.0004, calc: () => 2 * atLeast(9, 10, 0.5), hint: 'Count both ends: 11 + 11 sequences.', why: '22 ÷ 1,024 = 0.0215. You must decide on one side or two **before** looking, or you are halving the p-value for free.' } },
      { say: 'With measurements you can’t count sequences, so the bell curve counts for you. 16 packs average 498.2 g. The claim is 500 g, and the standard deviation is 4 g.',
        ask: { q: 'How many standard errors below the claim is that? (Give z, with its sign.)', answer: -1.8, calc: () => (498.2 - 500) / (4 / 4), hint: 'The standard error is 4 ÷ √16 = 1.', why: 'The area below −1.8 is 0.036: if the filler were on target, a carton this light or lighter would turn up about 1 time in 28.' } },
      { say: 'So the p-value is 0.036.',
        ask: { q: 'Which sentence is true?', options: ['If the filler is on target, results this low happen 3.6% of the time', 'There is a 3.6% chance that the filler is on target', 'There is a 96.4% chance that the filler is underfilling'], answer: 0, why: 'You assumed the filler was on target to do the sum, so the answer can’t be the chance of that. It is the “given that” swap from the Bayes lesson: the chance of the data given the claim, not of the claim given the data.' } },
    ],
    end: 'A p-value answers one question: if nothing were going on, how often would luck look at least this extreme?',
  },

  'stat-errors': {
    title: 'Why you cannot have fewer false alarms and fewer misses for free',
    goal: 'Take the same ten coin flips, but now the coin really might be loaded. You will feel the trade, then find the way out.',
    steps: [
      { say: 'Your rule: call the coin loaded if it gives **9 or more** heads in 10. A fair coin does that with chance 0.011.',
        ask: { q: 'What do we call that 0.011?', options: ['The Type I error rate, α: a false alarm', 'The Type II error rate, β: a miss', 'The power'], answer: 0, why: 'The coin is fair and you accuse it anyway. You control this number by where you put the cutoff.' } },
      { say: 'Now a coin that really is loaded: it lands heads 70% of the time. Set the picture to 70% and the cutoff to 9.', see: 'coinRule',
        ask: { q: 'What is the chance that your rule catches it?', answer: 0.149, tol: 0.001, calc: () => atLeast(9, 10, 0.7), hint: 'Read the chance under the picture. It is 10 × 0.7⁹ × 0.3 + 0.7¹⁰.', why: 'That is the **power**: only 15%. The other 85% of the time the loaded coin walks free. A test that finds nothing may just be a weak test.' } },
      { say: 'Loosen the rule to **8 or more**. The loaded coin is now caught with chance 0.383.',
        ask: { q: 'What happens to the false alarms for a fair coin?', options: ['They rise from 0.011 to 0.055', 'They stay at 0.011', 'They fall to 0.005'], answer: 0, why: 'Moving the cutoff catches more of both. One line separates two overlapping piles, so moving it can only trade one mistake for the other.' } },
      { say: R`To cut both, make the piles overlap less: take more data. In a z test with α = 0.05, the cutoff sits **1.645** standard errors from the claimed mean. For 90% power, the true mean must lie **1.282** standard errors beyond the cutoff.`,
        ask: { q: 'So how many standard errors must separate the claimed mean from the true mean?', answer: 2.927, tol: 0.003, calc: () => 1.645 + 1.282, hint: 'Walk from the claim to the cutoff, then from the cutoff to the true mean.', why: 'That is why the two z’s are **added** in the sample-size formula: they are two parts of one walk.' } },
      { say: R`The packs vary with $\sigma = 4$ g, and you want to catch a filler that is **2 g** low. So 2 g must be 2.927 standard errors: $2 = 2.927 \times \frac{4}{\sqrt n}$.`,
        ask: { q: 'How many packs do you need?', answer: 35, tol: 0, calc: () => Math.ceil(((1.645 + 1.282) * 4 / 2) ** 2), hint: '√n = 2.927 × 4 ÷ 2. Square it, and round up.', why: '5.854² = 34.3, so 35. You have just worked out the formula in the lesson.' } },
      { say: 'Now you want to catch a filler that is only **1 g** low.',
        ask: { q: 'Roughly how many packs is that?', options: ['Four times as many', 'Twice as many', 'Half as many'], answer: 0, why: 'Half the difference needs half the standard error, and that takes 4 times the data. Decide what difference matters before you plan the test: chasing tiny ones is very expensive.' } },
    ],
    end: 'The cutoff trades false alarms for misses. Only more data, or less noise, improves both.',
  },

  'stat-one-sample': {
    title: 'What a test statistic is really made of',
    goal: 'Signal over noise. You will take it apart, and see why the test and the interval can never disagree.',
    steps: [
      { say: 'Cycle time should be 60 s. A sample of 16 cycles has mean 62 s and s = 4 s.',
        ask: { q: 'What is t?', answer: 2, calc: () => (62 - 60) / (4 / Math.sqrt(16)), hint: 'The gap is 2. The standard error is 4 ÷ √16.', why: 'The gap is twice as big as the usual wobble of the mean.' } },
      { say: 'Suppose 64 cycles had given the **same** mean and the same s.',
        ask: { q: 'What would t be?', answer: 4, calc: () => (62 - 60) / (4 / Math.sqrt(64)), hint: 'Now the standard error is 4 ÷ √64 = 0.5.', why: 'The gap did not change. Only your certainty did. So t (and the p-value) mixes two things: how big the difference is, and how much data you had.' } },
      { say: 'Someone tests a million cycles and finds a mean of 60.02 s, with a p-value far below 0.001.',
        ask: { q: 'What should you conclude?', options: ['The mean is really above 60, by an amount too small to matter', 'The process has a serious problem', 'The test must be broken'], answer: 0, why: '“Significant” means “not just luck”. It does not mean “big” or “important”. Always look at the size of the difference as well.' } },
      { say: 'Back to 16 cycles. The two-sided cutoff at α = 0.05 with 15 degrees of freedom is 2.131.',
        ask: { q: 'What is the **low end** of the 95% interval around 62?', answer: 59.87, tol: 0.01, unit: 's', calc: () => 62 - 2.131 * 4 / 4, hint: '62 − 2.131 × the standard error, which is 1.', why: R`59.87, so 60 is inside the interval. And t = 2 is under 2.131, so the test does not reject 60. It is one fact said twice: “the gap is less than 2.131 standard errors”.` } },
      { say: 'Now a proportion. First-pass yield is claimed to be 90%. You check 100 parts and 96 pass. Under the claim, each 0/1 score has standard deviation √(0.9 × 0.1) = 0.3.',
        ask: { q: 'What is z?', answer: 2, calc: () => (0.96 - 0.9) / Math.sqrt(0.9 * 0.1 / 100), hint: 'The standard error is 0.3 ÷ √100 = 0.03. The gap is 0.06.', why: 'The standard error uses the **claimed** 0.9, not your 0.96. A test asks what would happen if the claim were true, so everything in it has to assume the claim.' } },
      { say: 'The bell curve needs room on both sides. Suppose the claim is 2% defective and you check only 50 parts, so you expect 1 defect.',
        ask: { q: 'What is the chance of finding **no** defects at all?', answer: 0.364, tol: 0.003, calc: () => 0.98 ** 50, hint: '0.98 multiplied by itself 50 times: 0.98 ** 50 in Python.', why: 'More than a third of all samples sit at the very lowest value. That is nothing like a bell. Expecting at least 10 of each kind gives the counts room to spread both ways.' } },
    ],
    end: 'A test statistic is the gap divided by its usual wobble. Report the gap too, because the statistic alone can’t tell you whether it matters.',
  },
}
