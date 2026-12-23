// Module 2, "Probability and distributions". The same shape as module 1 (describe.js): why it
// matters, a reading in plain words, history, the symbols, a pencil example, a worked Python example,
// a playground with "predict, then break it" tasks, a Python challenge checked in Pyodide, a quick
// check, and the course section, a shop-floor use and the link to machine learning.
// Course sections 1.14–1.19 and 2.1–2.7.

const M = 'Probability and distributions'

export const probabilityLessons = [
  {
    id: 'stat-prob-rules', module: M, title: 'Chance as counting: the rules of probability', minutes: 25, playground: 'dice',
    course: '1.14, 1.15, 1.16',
    why: { title: 'Every later test is a probability statement', story: 'A p-value, a confidence level, a defect rate, the chance a batch passes: everything from here on is a probability. The good news is that the rules are few and they are common sense, written down carefully. With two dice in front of you, you can check every one of them by counting.' },
    objective: 'Work out probabilities by counting equally likely outcomes, and use the complement, addition and multiplication rules.',
    prose: [
      'A **probability** is a number from 0 to 1 that says how likely something is: 0 means it never happens, 1 means it always does, and 0.25 means it happens about one time in four in the long run. When every outcome is equally likely, a probability is just counting: **the number of outcomes in the event ÷ the number of possible outcomes**.',
      'Two dice can land 36 ways (6 for the first, times 6 for the second). The total is 7 in six of them, (1,6), (2,5), (3,4), (4,3), (5,2), (6,1), so the chance of a 7 is 6/36 = 1/6.',
      '**The complement rule.** The chance something does **not** happen is 1 minus the chance it does: P(not A) = 1 − P(A). It is often the easy way round. "At least one six" has many cases; "no six at all" is just 5 × 5 = 25 outcomes, so P(at least one six) = 1 − 25/36 = 11/36.',
      '**The addition rule ("or").** P(A or B) = P(A) + P(B) − P(A and B). Adding counts the outcomes in both events twice, so you take them away once. When A and B can never happen together (they are **disjoint**, or mutually exclusive), there is nothing to take away.',
      '**The multiplication rule ("and").** If knowing A happened doesn\'t change the chance of B, the events are **independent**, and P(A and B) = P(A) × P(B). The two dice are independent: P(first is even and second is even) = 1/2 × 1/2 = 1/4. Most real events are **not** independent, and using this rule anyway is one of the most common mistakes in all of statistics.',
    ],
    history: 'Probability began with gambling. In 1654 a French gambler asked Blaise Pascal how to split the stakes of a dice game that was stopped early. Pascal and Pierre de Fermat answered in a series of letters by listing every way the game could have ended, which is exactly the counting you do here. (The Book of Nature lab tells the story.)',
    notation: [
      { tex: 'P(A) = \\frac{\\text{outcomes in } A}{\\text{all outcomes}}', say: 'The probability of event A, when every outcome is equally likely.' },
      { tex: 'P(\\text{not } A) = 1 - P(A)', say: 'The complement rule.' },
      { tex: 'P(A \\text{ or } B) = P(A) + P(B) - P(A \\text{ and } B)', say: 'The addition rule. For disjoint events, the last term is 0.' },
      { tex: 'P(A \\text{ and } B) = P(A) \\times P(B)', say: 'The multiplication rule, true only when A and B are independent.' },
    ],
    procedure: ['List or count all the equally likely outcomes.', 'Count the ones in the event, and divide.', 'If "at least one" is hard to count, count "none" and use 1 minus it.', 'Before multiplying chances, ask: does one event change the other?'],
    byHand: {
      title: 'Four questions about two dice',
      work: `Two dice give **36 equally likely outcomes**. Every answer is a count out of 36.

| Event | How to count it | Probability |
|---|---|---:|
| total is 7 | (1,6) (2,5) (3,4) (4,3) (5,2) (6,1) | 6/36 = **1/6** |
| no six at all | 5 choices for each die: 5 × 5 | 25/36 |
| at least one six | the complement of "no six": 36 − 25 | **11/36** ≈ 0.306 |
| total is 7 **or** a double | 6 + 6, and a double can't total 7, so nothing to subtract | 12/36 = **1/3** |
| first even **and** second even | 3 × 3 = 9 outcomes; check: 1/2 × 1/2 = 1/4 | 9/36 = **1/4** |

Notice the last line: counting gives 9/36, and multiplying the two chances gives 1/4, the same number. That is what **independent** means.`,
      code: `from itertools import product

outcomes = list(product(range(1, 7), repeat=2))      # all 36 (first, second) pairs
n = len(outcomes)                                      # 36
seven = [o for o in outcomes if o[0] + o[1] == 7]      # 6 outcomes
no_six = [o for o in outcomes if 6 not in o]           # 25 outcomes
p_seven = len(seven) / n                               # 1/6
p_at_least_one_six = 1 - len(no_six) / n               # the complement: 11/36
both_even = [o for o in outcomes if o[0] % 2 == 0 and o[1] % 2 == 0]
p_both_even = len(both_even) / n                       # 9/36 = 1/4 = 1/2 x 1/2
print(n, len(seven), len(no_six), round(p_at_least_one_six, 4), p_both_even)`,
      expect: [
        { name: 'outcomes', expr: 'n == 36', message: '' },
        { name: 'seven', expr: 'abs(p_seven - 1/6) < 1e-12', message: '' },
        { name: 'complement', expr: 'abs(p_at_least_one_six - 11/36) < 1e-12', message: '' },
        { name: 'independent', expr: 'p_both_even == 0.25', message: '' },
      ],
      after: '`product(range(1, 7), repeat=2)` is the 6 × 6 table of outcomes. Each probability is then a list of the outcomes you want, counted, divided by 36.',
    },
    atWork: {
      title: 'Three stations at 98%, 95% and 99% make a line at 92%',
      story: `A part passes three stations. Each gets it right first time most of the time: **98%**, **95%** and **99%**. What share of parts get through all three without rework?

If the stations' problems are independent, multiply: 0.98 × 0.95 × 0.99 = **0.922**. Only about **92%** of parts get through untouched. That is the **rolled throughput yield**, and it is why long lines of "good" stations still make a lot of rework.

The complement rule answers the other everyday question. If 2% of parts are defective, how likely is a box of 10 to hold **at least one**? It is 1 − 0.98¹⁰ = **0.183**: nearly one box in five, even though each part is 98% good.

Both answers lean on **independence**. If one root cause, such as a bad material lot, hits all the stations at once, multiplying is wrong, and the real numbers can be much worse.`,
      code: `station_yields = [0.98, 0.95, 0.99]
rolled_yield = 1.0
for y in station_yields:
    rolled_yield = rolled_yield * y        # "and": multiply, if independent
print('through all three first time:', round(rolled_yield, 4))

defect_rate = 0.02
p_box_clean = (1 - defect_rate) ** 10      # all 10 parts good
p_box_has_defect = 1 - p_box_clean         # the complement: at least one bad
print('box of 10 holds a defect:', round(p_box_has_defect, 4))`,
      expect: [
        { name: 'rolled yield', expr: 'round(rolled_yield, 3) == 0.922', message: '' },
        { name: 'box', expr: 'round(p_box_has_defect, 3) == 0.183', message: '' },
      ],
    },
    ml: `A classifier doesn't just say "defect". It gives a **probability** for each class (\`predict_proba\` in scikit-learn), and these follow the same rules: the classes' probabilities add up to 1. The **Naive Bayes** classifier multiplies the chances of many features as if they were independent. They rarely are, which is why it is called naive, yet it often works. When models multiply thousands of small probabilities, the product gets too small for a computer to store, so they add **logarithms** instead. That is the "log-likelihood" you will meet in training.`,
    prediction: { question: 'Throw two dice. Which is more likely: at least one six, or a total of 7?', answer: 'At least one six: 11/36 against 6/36. Count it: "no six" is 5 × 5 = 25 outcomes, so 36 − 25 = 11 outcomes have a six.' },
    demo: {
      code: `import numpy as np

rng = np.random.default_rng(7)
first = rng.integers(1, 7, size=100_000)    # 100,000 throws of the first die
second = rng.integers(1, 7, size=100_000)
seven = (first + second == 7)
six = (first == 6) | (second == 6)          # | means "or"
print('share of 7s:              ', round(seven.mean(), 4), ' exact 1/6 =', round(1/6, 4))
print('share with at least one 6:', round(six.mean(), 4), ' exact 11/36 =', round(11/36, 4))
print('7 and a six:', round((seven & six).mean(), 4))   # & means "and"`,
      explain: [
        { code: 'first = rng.integers(1, 7, size=100_000)', meaning: 'A hundred thousand throws of a die: whole numbers from 1 up to (not including) 7.' },
        { code: 'seven = (first + second == 7)', meaning: 'True or False for every throw. The mean of True/False values is the share that are True.' },
        { code: 'six = (first == 6) | (second == 6)', meaning: '`|` is "or" for arrays: at least one die shows 6.' },
        { code: "print('7 and a six:', round((seven & six).mean(), 4))", meaning: '`&` is "and". A 7 with a six can only be (1,6) or (6,1): 2/36 ≈ 0.056.' },
      ],
    },
    tasks: [
      { id: 'rules-complement', title: 'The easy way round', predict: { q: 'P(at least one six) + P(no six at all) = ?', options: ['1', '11/36', 'It depends on the dice', '2'], answer: 0, why: 'Every throw is in exactly one of the two events, so their chances add up to everything: 1.' },
        task: 'Set A to **at least one six** and B to **no six at all**. Check that P(A) + P(B) = 36/36.', goal: s => s.a === 'six' && s.b === 'noSix',
        done: 'A and its complement share nothing and cover everything: P(not A) = 1 − P(A).' },
      { id: 'rules-disjoint', title: 'Never together', predict: { q: 'For two events that can never happen together, P(A and B) is …', options: ['0', 'P(A) × P(B)', '1', 'P(A) + P(B)'], answer: 0, why: 'Disjoint events share no outcomes, so the "and" count is 0.' },
        task: 'Pick two **different** events that never happen together: **P(A and B) = 0**.', goal: s => s.a !== s.b && s.disjoint && s.A > 0 && s.B > 0,
        done: 'Disjoint: the addition rule subtracts nothing, so P(A or B) = P(A) + P(B).' },
      { id: 'rules-independent', title: 'Independent or not?', predict: { q: 'Are "the total is 7" and "the first die is a six" independent?', options: ['Yes: P(7 and first is 6) = 1/36 = 1/6 × 1/6', 'No: they always happen together', 'No: a six makes 7 impossible'], answer: 0, why: 'If the first die is a six, a 7 needs the second to be a 1: chance 1/6, the same as without the information.' },
        task: 'Find two **different** events that are **independent**: P(A and B) = P(A) × P(B).', goal: s => s.a !== s.b && s.independent && s.A > 0 && s.A < 36 && s.B > 0 && s.B < 36,
        done: 'Independent: knowing one tells you nothing about the other. Now try "doubles" with "at least one six": not independent.' },
      { id: 'rules-long-run', title: 'Chance in the long run', predict: { q: 'After 1,000 throws, how close will the share of 7s be to 1/6 ≈ 0.167?', options: ['Usually within about 0.02', 'Exactly 0.167', 'Anywhere from 0 to 1'], answer: 0, why: 'Shares settle down as throws pile up (the law of large numbers), but never to exactly the probability.' },
        task: 'With A = **the total is 7**, throw **1,000 times or more** and compare the share with 1/6.', goal: s => s.a === 'sum7' && s.n >= 1000,
        done: 'Over many throws, the share settles near the probability. That is what a probability means.' },
    ],
    challenge: {
      prompt: 'Using the list of 36 outcomes, store in `p_double` the probability of a double, in `p_big` the probability the total is 10 or more, and in `p_double_or_big` the probability of either, using the **addition rule**.',
      starter: `from itertools import product

outcomes = list(product(range(1, 7), repeat=2))
p_double = None
p_big = None
p_double_or_big = None`,
      solution: `from itertools import product

outcomes = list(product(range(1, 7), repeat=2))
double = [o for o in outcomes if o[0] == o[1]]
big = [o for o in outcomes if o[0] + o[1] >= 10]
both = [o for o in double if o in big]
p_double = len(double) / 36
p_big = len(big) / 36
p_double_or_big = p_double + p_big - len(both) / 36`,
      checks: [
        { name: 'p_double', expr: 'abs(p_double - 6/36) < 1e-9', message: 'Six doubles: (1,1) to (6,6).' },
        { name: 'p_big', expr: 'abs(p_big - 6/36) < 1e-9', message: 'Totals 10, 11, 12: 3 + 2 + 1 = 6 outcomes.' },
        { name: 'p_double_or_big', expr: 'abs(p_double_or_big - 10/36) < 1e-9', message: 'Two outcomes are both: (5,5) and (6,6). 6 + 6 − 2 = 10.' },
      ],
      hints: ['A double has `o[0] == o[1]`.', 'Count the outcomes in both lists, then subtract them once.', '(5,5) and (6,6) are in both.'],
      transfer: 'Is "a double" independent of "the total is 10 or more"? Compare P(both) with P(double) × P(big).',
    },
    quiz: [
      { q: 'A machine has a 3% chance of a jam per shift. Assuming shifts are independent, the chance of no jam in 5 shifts is …', options: ['0.97⁵ ≈ 0.86', '1 − 5 × 0.03 = 0.85', '0.03⁵', '0.97'], answer: 0, why: '"No jam" every shift: multiply 0.97 five times.' },
      { q: 'P(A) = 0.5 and P(B) = 0.4. Can P(A or B) be 0.9?', options: ['Yes, only if A and B never happen together', 'Always', 'Never', 'Only if they are independent'], answer: 0, why: 'P(A or B) = 0.9 − P(A and B), so it is 0.9 only when the overlap is 0.' },
    ],
  },

  {
    id: 'stat-conditional', module: M, title: 'Given that: conditional probability and Bayes', minutes: 25, playground: 'bayes',
    course: '1.17, 1.18',
    why: { title: 'The question changes when you know something', story: 'The chance a part is defective is one number. The chance a part is defective **given that the inspection flagged it** is a different number, and the one that matters at the reject bin. Mixing the two up is behind wrongly condemned parts, false medical alarms and courtroom errors. Bayes\' theorem is the careful way to turn one into the other.' },
    objective: 'Read conditional probabilities from a two-way table, and use Bayes\' theorem to find P(A given B) from P(B given A).',
    prose: [
      '**P(A | B)**, read "the probability of A **given** B", is the chance of A once you know B happened. You throw away everything outside B and ask what share of what is left is A: P(A | B) = P(A and B) ÷ P(B).',
      'A **two-way table** makes this concrete. Count parts by shift and by result; "given night shift" means "look only at the night row". Divide by the row total, not the grand total.',
      '**The order matters.** P(defective | flagged) and P(flagged | defective) sound alike and can be wildly different. The second is how good the test is at catching defects. The first is what you actually want to know when a part is flagged.',
      '**Bayes\' theorem** turns one into the other: P(A | B) = P(B | A) × P(A) ÷ P(B). The easiest way to use it is not the formula but **natural frequencies**: imagine 10,000 parts, count how many land in each box of the table, and read off the share.',
      '**Base rates rule.** When defects are rare, even a good test flags more good parts than bad ones, simply because there are so many more good parts. Forgetting the base rate is called the **base-rate fallacy**, and nearly everyone falls for it the first time.',
    ],
    history: 'Thomas Bayes, an English minister, worked out how to reason backwards from effects to causes; his friend Richard Price published it in 1763, after Bayes died. Pierre-Simon Laplace found the rule again on his own and turned it into a working method for science.',
    notation: [
      { tex: 'P(A \\mid B) = \\frac{P(A \\text{ and } B)}{P(B)}', say: 'Conditional probability: the share of B where A also happens. The bar "|" is read "given".' },
      { tex: 'P(A \\mid B) = \\frac{P(B \\mid A)\\, P(A)}{P(B)}', say: 'Bayes\' theorem: from "B given A" to "A given B".' },
    ],
    procedure: ['Say clearly what you know (the "given") and what you want.', 'Imagine a round number of cases, such as 10,000, and fill in a two-way table.', 'Divide by the total of the "given" row or column, not the grand total.', 'Always ask for the base rate: how common is the thing before any test?'],
    byHand: {
      title: 'Defects by shift: three questions from one table',
      work: `200 parts, counted by shift and by result:

| | defective | good | total |
|---|---:|---:|---:|
| day | 6 | 114 | 120 |
| night | 12 | 68 | 80 |
| **total** | **18** | 182 | **200** |

**P(defective)**, with nothing known: 18 ÷ 200 = **9%**.

**P(defective | night)**: look only at the night row. 12 ÷ 80 = **15%**. The night shift's rate is higher than the overall rate.

**P(night | defective)**: look only at the defective column. 12 ÷ 18 ≈ **66.7%**. Two thirds of the defective parts came from nights, though nights made only 40% of the parts.

**Bayes checks it**: P(night | defective) = P(defective | night) × P(night) ÷ P(defective) = 0.15 × 0.40 ÷ 0.09 = **0.667**. Same answer, without the table.`,
      code: `defective = {'day': 6, 'night': 12}
made = {'day': 120, 'night': 80}
total_made = sum(made.values())                         # 200
total_defective = sum(defective.values())               # 18
p_defective = total_defective / total_made              # 0.09
p_defective_given_night = defective['night'] / made['night']      # 12 / 80 = 0.15
p_night_given_defective = defective['night'] / total_defective    # 12 / 18
# Bayes' theorem gives the same, from the other direction:
p_night = made['night'] / total_made                    # 0.40
bayes = p_defective_given_night * p_night / p_defective
print(p_defective, p_defective_given_night, round(p_night_given_defective, 4), round(bayes, 4))`,
      expect: [
        { name: 'overall', expr: 'p_defective == 0.09', message: '' },
        { name: 'given night', expr: 'p_defective_given_night == 0.15', message: '' },
        { name: 'given defective', expr: 'abs(p_night_given_defective - 2/3) < 1e-12', message: '' },
        { name: 'Bayes agrees', expr: 'abs(bayes - p_night_given_defective) < 1e-12', message: '' },
      ],
      after: 'A conditional probability always divides by the total of what you were given: the night row (80), or the defective column (18).',
    },
    atWork: {
      title: 'A 95% camera, and four out of five rejects are good parts',
      story: `A vision system catches **95%** of defective parts and wrongly flags **4%** of good ones. Defects are rare: **1%** of parts. A part is flagged. How likely is it to be defective?

Most people say about 95%. Count 10,000 parts instead:

| | flagged | passed | total |
|---|---:|---:|---:|
| defective | 95 | 5 | 100 |
| good | 396 | 9,504 | 9,900 |
| **total** | **491** | 9,509 | 10,000 |

Only **95 of the 491 flagged parts**, about **19%**, are defective. The other **81%** of the reject bin is good parts. The camera is fine; there are simply 99 good parts for every bad one, and 4% of a huge number is bigger than 95% of a small one.

What to do about it: re-check flagged parts on a second, different gauge, before scrapping them. And when you hear "the test is 95% accurate", always ask **how common the problem is**.`,
      code: `parts = 10_000
defect_rate, catch_rate, false_alarm_rate = 0.01, 0.95, 0.04

defective = parts * defect_rate                  # 100
good = parts - defective                         # 9,900
flagged_defective = defective * catch_rate       # 95
flagged_good = good * false_alarm_rate           # 396
p_defect_given_flag = flagged_defective / (flagged_defective + flagged_good)
print('flagged:', flagged_defective + flagged_good)
print('P(defective | flagged):', round(p_defect_given_flag, 3))`,
      expect: [
        { name: 'flagged', expr: 'round(flagged_defective + flagged_good) == 491', message: '' },
        { name: 'ppv', expr: 'round(p_defect_given_flag, 2) == 0.19', message: '' },
      ],
    },
    ml: `This is exactly how classifiers are scored. **Recall** is P(flagged | defective): how many real defects the model catches. **Precision** is P(defective | flagged): how many of its alarms are real. When the thing you hunt is rare (fraud, faults, disease), a model can have high recall and still poor precision, just like the camera. That is why scikit-learn reports both (\`precision_score\`, \`recall_score\`), and why "accuracy" alone misleads on rare classes. Bayes' theorem is also the base of the **Naive Bayes** classifier and of Bayesian learning, where a model updates its beliefs as data arrives.`,
    prediction: { question: 'A test catches 99% of a rare fault that affects 1 part in 1,000, and false-alarms on 1% of good parts. Is a flagged part probably faulty?', answer: 'No: about 9%. In 100,000 parts: 99 faulty ones flagged, but 999 good ones flagged too. 99 ÷ (99 + 999) ≈ 0.09.' },
    demo: {
      code: `import pandas as pd

parts = pd.DataFrame({
    'shift': ['day'] * 120 + ['night'] * 80,
    'result': ['defective'] * 6 + ['good'] * 114 + ['defective'] * 12 + ['good'] * 68,
})
table = pd.crosstab(parts['shift'], parts['result'], margins=True)
print(table)
print()
print(pd.crosstab(parts['shift'], parts['result'], normalize='index').round(3))   # P(result | shift)`,
      explain: [
        { code: "table = pd.crosstab(parts['shift'], parts['result'], margins=True)", meaning: 'A two-way table of counts; `margins=True` adds the row and column totals ("All").' },
        { code: "print(pd.crosstab(parts['shift'], parts['result'], normalize='index').round(3))   # P(result | shift)", meaning: '`normalize=\'index\'` divides each row by its own total: the chance of each result **given** the shift.' },
      ],
    },
    tasks: [
      { id: 'bayes-start', title: 'Trust the flag?', predict: { q: '1% defective, 95% caught, 4% false alarms. What share of flagged parts are defective?', options: ['About 19%', 'About 95%', 'About 50%', 'About 4%'], answer: 0, why: '95 real defects against 396 false alarms in 10,000 parts.' },
        task: 'Keep 1% defective and 95% caught. Lower the **false alarms** until **at least half** the flagged parts are defective.', goal: s => s.base === 1 && s.sens === 95 && s.ppv >= 0.5,
        done: 'With rare defects, false alarms decide whether a flag means anything. Here they had to fall below 1%.' },
      { id: 'bayes-base', title: 'The base rate', predict: { q: 'Keep the camera the same (95% caught, 4% false alarms). If defects get more common, the flag becomes …', options: ['More trustworthy', 'Less trustworthy', 'Exactly as trustworthy'], answer: 0, why: 'More real defects among the flagged parts, for the same number of false alarms.' },
        task: 'Keep 95% caught and 4% false alarms. Raise the **defect rate** until **at least half** of flagged parts are defective.', goal: s => s.sens === 95 && s.fa === 4 && s.ppv >= 0.5,
        done: 'Same camera, different meaning: what a flag tells you depends on how common defects are.' },
      { id: 'bayes-ninety', title: 'A flag you can trust', predict: { q: 'Which matters more for a trustworthy flag when defects are rare?', options: ['A low false-alarm rate', 'A high catch rate', 'Neither'], answer: 0, why: 'Good parts vastly outnumber bad ones, so even a small false-alarm rate makes many false flags.' },
        task: 'Make a flagged part **at least 90%** likely to be defective.', goal: s => s.ppv >= 0.9,
        done: 'Look at what you changed: usually the false alarms, or a production problem that makes defects common.' },
    ],
    challenge: {
      prompt: 'A leak test catches **90%** of leaking units and wrongly fails **2%** of good ones. **3%** of units leak. Store P(leak | failed) in `p_leak_given_fail`, and P(leak | passed) in `p_leak_given_pass`.',
      starter: `leak_rate = 0.03
catch_rate = 0.90
false_fail_rate = 0.02
p_leak_given_fail = None
p_leak_given_pass = None`,
      solution: `leak_rate = 0.03
catch_rate = 0.90
false_fail_rate = 0.02
fail_leak = leak_rate * catch_rate
fail_good = (1 - leak_rate) * false_fail_rate
pass_leak = leak_rate * (1 - catch_rate)
pass_good = (1 - leak_rate) * (1 - false_fail_rate)
p_leak_given_fail = fail_leak / (fail_leak + fail_good)
p_leak_given_pass = pass_leak / (pass_leak + pass_good)`,
      checks: [
        { name: 'p_leak_given_fail', expr: 'abs(p_leak_given_fail - 0.027 / (0.027 + 0.0194)) < 1e-9', message: 'Failed and leaking (0.03 × 0.90) over everything that failed.' },
        { name: 'p_leak_given_pass', expr: 'abs(p_leak_given_pass - 0.003 / (0.003 + 0.9506)) < 1e-9', message: 'Passed and leaking (0.03 × 0.10) over everything that passed.' },
      ],
      hints: ['Imagine 10,000 units and count each of the four boxes.', 'Failed: leaking units caught, plus good units wrongly failed.', 'Passed: leaking units missed, plus good units passed.'],
      transfer: 'What happens to P(leak | failed) if you test every failed unit a second time with an independent test of the same quality?',
    },
    quiz: [
      { q: 'In a two-way table, P(night | defective) divides by …', options: ['The number of defective parts', 'The number of night parts', 'All parts', 'Night and defective parts'], answer: 0, why: '"Given defective": look only at the defective parts.' },
      { q: 'A model has 98% recall for a rare fault but 10% precision. What does a single alarm mean?', options: ['Probably a false alarm: only 1 alarm in 10 is real', 'Almost certainly a fault', 'The model is broken'], answer: 0, why: 'Precision is P(fault | alarm).' },
    ],
  },

  {
    id: 'stat-counting', module: M, title: 'Counting: orders and choices', minutes: 20, playground: 'count',
    course: '1.19',
    why: { title: 'When listing is too slow, count', story: 'How many ways can 5 jobs be run in order? How many different samples of 3 parts can come from a lot of 20? You need answers like these to work out probabilities, and listing stops being possible very quickly: 10 jobs can be ordered in over 3.6 million ways. Two short formulas count them for you.' },
    objective: 'Count orders (permutations) and choices (combinations), and use them to find probabilities.',
    prose: [
      '**The multiplication principle.** If one choice can be made in a ways and the next in b ways, the two together can be made in a × b ways. Two dice: 6 × 6 = 36.',
      '**Orders (permutations).** How many ways to put 4 jobs in order? 4 choices for the first, 3 for the second, 2, then 1: 4 × 3 × 2 × 1 = 24. That product is written **4!**, "4 factorial". To order only k of n things: n × (n − 1) × … (k numbers), which is n! ÷ (n − k)!.',
      '**Choices (combinations).** When order doesn\'t matter (a team, a sample), every group of k has been counted k! times among the orders. So divide: the number of ways to **choose** k of n is n! ÷ (k! (n − k)!), written $\\binom{n}{k}$ and read "n choose k".',
      'The question to ask every time: **does the order matter?** First and second prize: yes. Which 3 parts go to the lab: no.',
    ],
    history: 'Blaise Pascal laid out the "n choose k" numbers in his triangle in 1654, where each number is the sum of the two above it. Indian, Persian and Chinese mathematicians had found the same triangle centuries earlier.',
    notation: [
      { tex: 'n! = n \\times (n-1) \\times \\dots \\times 2 \\times 1', say: '"n factorial": the number of ways to put n things in order. By agreement, 0! = 1.' },
      { tex: '{}_nP_k = \\frac{n!}{(n-k)!}', say: 'Orders of k things chosen from n (permutations).' },
      { tex: '\\binom{n}{k} = \\frac{n!}{k!\\,(n-k)!}', say: '"n choose k": choices of k from n when order doesn\'t matter (combinations).' },
    ],
    procedure: ['Ask: does order matter?', 'Order matters: multiply down from n, k times.', 'Order doesn\'t: do the same, then divide by k!.', 'For a probability, count the favourable choices and divide by all the choices.'],
    byHand: {
      title: 'Jobs, inspectors and teams',
      work: `**Four jobs on one machine. How many running orders?** 4 × 3 × 2 × 1 = **24** = 4!.

**Pick a lead and a second inspector from 5 people (order matters):** 5 choices for the lead, then 4 for the second: 5 × 4 = **20**.

**Pick 2 inspectors from 5 for a team (order doesn't matter):** the 20 orders count each pair twice (Ana-Ben and Ben-Ana), so 20 ÷ 2! = **10**.

Check it with the formula: $\\binom{5}{2} = \\dfrac{5!}{2!\\,3!} = \\dfrac{120}{2 \\times 6} = 10$.

| Question | Order matters? | Count |
|---|---|---:|
| 4 jobs in a sequence | yes | 4! = 24 |
| lead and second from 5 | yes | 5 × 4 = 20 |
| a team of 2 from 5 | no | 20 ÷ 2 = 10 |`,
      code: `from math import comb, factorial, perm

orders_of_4_jobs = factorial(4)          # 4 x 3 x 2 x 1 = 24
lead_and_second = 5 * 4                  # 20: order matters
team_of_two = lead_and_second // factorial(2)   # each pair counted twice: 10
print(orders_of_4_jobs, lead_and_second, team_of_two)

# The library versions:
print(perm(5, 2), comb(5, 2))`,
      expect: [
        { name: '4!', expr: 'orders_of_4_jobs == 24', message: '' },
        { name: 'ordered', expr: 'lead_and_second == perm(5, 2) == 20', message: '' },
        { name: 'team', expr: 'team_of_two == comb(5, 2) == 10', message: '' },
      ],
      after: '`perm(n, k)` counts orders and `comb(n, k)` counts choices. `comb` is always `perm` divided by k!.',
    },
    atWork: {
      title: 'Sample 3 parts from a lot of 20 with 2 bad ones: 72% of the time you see none',
      story: `A lot of **20** parts holds **2** defective ones. The incoming check takes **3** parts at random. How likely is it to miss both defects?

Count choices (order doesn't matter):
- All possible samples: $\\binom{20}{3} = 1{,}140$.
- Samples with no defective part, all 3 from the 18 good ones: $\\binom{18}{3} = 816$.

P(sample finds nothing) = 816 ÷ 1,140 ≈ **0.716**. Nearly **three times out of four**, a lot that is 10% defective passes this check.

That is the core of **acceptance sampling**: every sampling plan has a chance of passing a bad lot, and you can work it out before you rely on the plan. A bigger sample, or stricter rules, buys that risk down.`,
      code: `from math import comb

lot, bad, sample = 20, 2, 3
all_samples = comb(lot, sample)                  # 1,140
clean_samples = comb(lot - bad, sample)          # choose all 3 from the 18 good: 816
p_miss = clean_samples / all_samples
print(all_samples, clean_samples, round(p_miss, 3))
for n in [3, 5, 8, 10]:
    print('sample', n, '-> misses both', round(comb(lot - bad, n) / comb(lot, n), 3))`,
      expect: [
        { name: 'counts', expr: 'all_samples == 1140 and clean_samples == 816', message: '' },
        { name: 'miss', expr: 'round(p_miss, 3) == 0.716', message: '' },
      ],
    },
    ml: `Counting tells you how fast a search explodes. A **grid search** over 3 learning rates, 4 tree depths and 5 tree counts trains 3 × 4 × 5 = 60 models: the multiplication principle. Choosing which **features** to keep from 20 has 2²⁰, over a million, possible subsets, so nobody tries them all. That is why machine learning uses random search and greedy feature selection. Splitting data for **cross-validation** is choosing too.`,
    prediction: { question: 'Which is bigger: the number of ways to choose 3 parts from 10, or the number of ways to choose 7 parts from 10?', answer: 'They are equal (120 each): choosing the 3 you take is the same as choosing the 7 you leave.' },
    demo: {
      code: `from itertools import combinations, permutations
from math import comb, perm

machines = ['A', 'B', 'C', 'D']
orders = list(permutations(machines, 2))      # order matters: AB and BA both appear
teams = list(combinations(machines, 2))       # order doesn't: AB only
print(len(orders), orders[:6])
print(len(teams), teams)
print(perm(4, 2), comb(4, 2))`,
      explain: [
        { code: 'orders = list(permutations(machines, 2))      # order matters: AB and BA both appear', meaning: 'Every ordered pair: 4 × 3 = 12.' },
        { code: 'teams = list(combinations(machines, 2))       # order doesn\'t: AB only', meaning: 'Every unordered pair: 12 ÷ 2 = 6.' },
        { code: 'print(perm(4, 2), comb(4, 2))', meaning: 'The same counts from the formulas, without listing.' },
      ],
    },
    tasks: [
      { id: 'count-ten', title: 'Ten teams', predict: { q: 'Which gives exactly 10 choices (order doesn\'t matter)?', options: ['2 from 5', '2 from 4', '3 from 4', '5 from 6'], answer: 0, why: '5 × 4 ÷ 2 = 10.' },
        task: 'With **order not mattering**, find a setting with exactly **10** choices.', goal: s => !s.ordered && s.count === 10,
        done: '2 from 5 and 3 from 5 both give 10: choosing who goes is choosing who stays.' },
      { id: 'count-jobs', title: 'Every running order', predict: { q: 'How many orders can 4 jobs run in?', options: ['24', '16', '4', '10'], answer: 0, why: '4 × 3 × 2 × 1.' },
        task: 'Show all the orders of **4 jobs** (n = 4, k = 4, order matters).', goal: s => s.ordered && s.n === 4 && s.k === 4,
        done: '24 orders. With 8 jobs it would be 40,320, too many to list.' },
      { id: 'count-six', title: 'Six times as many', predict: { q: 'Orders are 6 times the choices when you pick …', options: ['3 things', '6 things', '2 things'], answer: 0, why: 'Each choice of 3 can be ordered 3! = 6 ways.' },
        task: 'Find a setting where the orders are exactly **6 times** the choices.', goal: s => s.perms === 6 * s.combs,
        done: 'k = 3: every team of 3 can stand in 3! = 6 orders.' },
    ],
    challenge: {
      prompt: 'A lot of **50** parts has **5** defective. You test **4** at random. Store the number of possible samples in `samples`, and the probability that the sample holds **at least one** defective part in `p_find`.',
      starter: `from math import comb

samples = None
p_find = None`,
      solution: `from math import comb

samples = comb(50, 4)
p_none = comb(45, 4) / samples
p_find = 1 - p_none`,
      checks: [
        { name: 'samples', expr: 'samples == 230300', message: 'Choose 4 from 50, order doesn\'t matter: comb(50, 4).' },
        { name: 'p_find', expr: 'abs(p_find - (1 - 148995 / 230300)) < 1e-9', message: 'Use the complement: 1 − P(all 4 good) = 1 − comb(45, 4) / comb(50, 4).' },
      ],
      hints: ['`comb(50, 4)` counts the samples.', '"At least one" is 1 − "none".', 'All four good: choose 4 from the 45 good parts.'],
      transfer: 'How large a sample do you need for at least a 90% chance of finding a defective part? Try sample sizes in a loop.',
    },
    quiz: [
      { q: 'Choosing 3 machines out of 6 for an overtime shift (just which ones) is …', options: ['A combination: 20', 'A permutation: 120', '6³ = 216', '3! = 6'], answer: 0, why: 'Order doesn\'t matter: 6 × 5 × 4 ÷ 3! = 20.' },
      { q: 'Why divide by k! for combinations?', options: ['Each group of k was counted once for every order of it', 'To make the number smaller', 'Because k! is always 2'], answer: 0, why: 'Permutations count each group k! times.' },
    ],
  },

  {
    id: 'stat-random-vars', module: M, title: 'Random variables: discrete and continuous', minutes: 25, playground: 'discrete',
    course: '2.1, 2.2, 2.3',
    why: { title: 'A number that comes out of chance', story: 'The number of defective parts in a sample, the scratches on a panel, the minutes until the next breakdown: each is a number decided by chance. A distribution lists every value it can take and how likely each is. Once you know the distribution, you can answer any "how likely" question about that number, and that is the machinery behind every test in this course.' },
    objective: 'Describe a random variable by its distribution, find probabilities and the expected value, and tell discrete from continuous.',
    prose: [
      'A **random variable** is a number whose value comes out of chance, written with a capital letter, X. Its **distribution** says which values it can take and how likely each is.',
      '**Discrete** random variables take separate values you can list: 0, 1, 2, … defective parts. Each value has a probability, and they add up to 1. **Continuous** ones can take any value in a range: a diameter, a time. For those, probability is an **area under a curve**, and the chance of any one exact value is 0. Only ranges have probability.',
      'The **expected value** E(X), or mean μ, is the long-run average: multiply each value by its probability and add. It does not have to be a value X can actually take (an average of 0.3 defects per sample is fine).',
      'Two discrete distributions do much of the work in a factory. The **binomial** counts successes in n independent tries with the same chance p each: defective parts in a sample of n. The **Poisson** counts events that happen at random at a steady average rate λ: scratches per panel, breakdowns per month.',
    ],
    history: 'Jacob Bernoulli worked out the binomial distribution in his book on chance, published in 1713, eight years after he died. Siméon Denis Poisson published his distribution in 1837. It became famous when Ladislaus Bortkiewicz showed in 1898 that it fitted the number of Prussian cavalry soldiers killed each year by horse kicks.',
    notation: [
      { tex: 'P(X = x)', say: 'The probability that the random variable X takes the value x.' },
      { tex: 'E(X) = \\mu = \\sum x \\, P(X = x)', say: 'The expected value: each value times its probability, added up.' },
      { tex: 'P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}', say: 'Binomial: k successes in n independent tries, each with chance p. Its mean is np.' },
      { tex: 'P(X = k) = \\frac{\\lambda^k e^{-\\lambda}}{k!}', say: 'Poisson: k events when they happen at random, λ ("lambda") on average. Its mean is λ. e ≈ 2.718 is a fixed number, like π.' },
    ],
    procedure: ['Name the random variable in words: "the number of defective parts in a sample of 10".', 'Decide: separate values (discrete) or any value in a range (continuous)?', 'Pick the distribution that matches how it arises (binomial: fixed number of tries; Poisson: events at a rate).', 'For "at least" questions, use the complement: 1 − P(fewer).'],
    byHand: {
      title: 'Defective parts in a sample of 3',
      work: `Each part is defective with chance **p = 0.1**, independently. X is the number of defective parts in a sample of **3**. List every value:

| x | How | P(X = x) | x × P(X = x) |
|---:|---|---:|---:|
| 0 | all good: 0.9 × 0.9 × 0.9 | 0.729 | 0 |
| 1 | 3 places for the bad one: 3 × 0.1 × 0.9² | 0.243 | 0.243 |
| 2 | 3 places for the good one: 3 × 0.1² × 0.9 | 0.027 | 0.054 |
| 3 | all bad: 0.1³ | 0.001 | 0.003 |
| **total** | | **1.000** | **0.300** |

The probabilities add up to 1, as they must. The **expected value** is 0.3 defective parts per sample, which is exactly n × p = 3 × 0.1. The "3 places" is $\\binom{3}{1} = 3$ from the last lesson: which of the three parts is the bad one.`,
      code: `from math import comb
from scipy import stats

n, p = 3, 0.1
probs = [comb(n, x) * p**x * (1 - p)**(n - x) for x in range(n + 1)]   # each row of the table
expected = sum(x * probs[x] for x in range(n + 1))                     # value times probability
print([round(q, 3) for q in probs], round(sum(probs), 3), round(expected, 3))

# The same, from scipy:
print(stats.binom(n, p).pmf([0, 1, 2, 3]).round(3), stats.binom(n, p).mean())`,
      expect: [
        { name: 'table', expr: '[round(q, 3) for q in probs] == [0.729, 0.243, 0.027, 0.001]', message: '' },
        { name: 'sum to 1', expr: 'abs(sum(probs) - 1) < 1e-12', message: '' },
        { name: 'expected', expr: 'abs(expected - 0.3) < 1e-12 and abs(stats.binom(n, p).mean() - 0.3) < 1e-12', message: '' },
      ],
      after: '`pmf` stands for "probability mass function": the P(X = x) column of the table.',
    },
    atWork: {
      title: 'Scratches per panel: what the Poisson says about "4 or more"',
      story: `A paint line averages **2 scratches per panel**, and scratches happen independently at random, so the count per panel follows a **Poisson** distribution with λ = 2.

| Question | Probability |
|---|---:|
| a perfect panel, 0 scratches | 0.135 |
| at most 1 scratch | 0.406 |
| 4 or more (the rework limit) | 0.143 |

So about **one panel in seven** needs rework from chance alone, with nothing wrong. That is the baseline. If the line suddenly sends one panel in three to rework, the Poisson says that is not bad luck: something changed.

That comparison, "is this more than chance would give?", is the idea of every control chart and hypothesis test to come.`,
      code: `from scipy import stats

scratches = stats.poisson(mu=2)
print('P(0)    =', round(scratches.pmf(0), 3))
print('P(<= 1) =', round(scratches.cdf(1), 3))
print('P(>= 4) =', round(scratches.sf(3), 3))      # sf(3) = 1 - P(X <= 3)`,
      expect: [
        { name: 'zero', expr: 'round(scratches.pmf(0), 3) == 0.135', message: '' },
        { name: 'at most one', expr: 'round(scratches.cdf(1), 3) == 0.406', message: '' },
        { name: 'four or more', expr: 'round(scratches.sf(3), 3) == 0.143', message: '' },
      ],
    },
    ml: `A classifier's output is a **distribution**: a probability for every class, adding up to 1 (the "softmax" layer of a neural network makes sure of it). A regression model predicts an **expected value**: the average y for inputs like these. Training means making a loss small **on average**, an expected value again. And counts with a steady rate, such as clicks, calls or failures, are modelled with the Poisson (scikit-learn's \`PoissonRegressor\`).`,
    prediction: { question: 'A sample of 10 parts, each defective with chance 0.1. What is the most likely number of defective parts?', answer: '1 (P ≈ 0.387), but 0 is close behind (P ≈ 0.349). The expected value is exactly 1.' },
    demo: {
      code: `from scipy import stats
import matplotlib.pyplot as plt

defects = stats.binom(n=10, p=0.1)          # defective parts in a sample of 10
ks = range(0, 6)
print('P(X = k):', [round(defects.pmf(k), 3) for k in ks])
print('P(X >= 2) =', round(defects.sf(1), 3))
print('mean =', defects.mean(), ' sd =', round(defects.std(), 3))
plt.bar(ks, [defects.pmf(k) for k in ks])
plt.xlabel('defective parts in the sample'); plt.ylabel('probability')
plt.show()`,
      explain: [
        { code: 'defects = stats.binom(n=10, p=0.1)          # defective parts in a sample of 10', meaning: 'A binomial random variable. scipy calls a distribution with its numbers filled in "frozen".' },
        { code: "print('P(X >= 2) =', round(defects.sf(1), 3))", meaning: '`sf(1)` is 1 − P(X ≤ 1), which for whole numbers is P(X ≥ 2).' },
        { code: "print('mean =', defects.mean(), ' sd =', round(defects.std(), 3))", meaning: 'The mean is n × p = 1. The standard deviation is √(n p (1 − p)).' },
      ],
    },
    tasks: [
      { id: 'rv-zero', title: 'A clean sample', predict: { q: 'n = 10, p = 0.1: how likely is a sample with no defective part?', options: ['About 35%', 'About 90%', 'About 10%', 'Zero'], answer: 0, why: '0.9¹⁰ ≈ 0.349.' },
        task: 'Set the **binomial** to n = 10, p = 0.1 and shade **between 0 and 0** (exactly 0).', goal: s => s.name === 'binomial' && s.params.n === 10 && Math.abs(s.params.p - 0.1) < 1e-9 && s.region === 'between' && s.a === 0 && s.b === 0,
        done: 'About a 35% chance of a perfect sample, even though 10% of all parts are defective.' },
      { id: 'rv-poisson', title: 'The rework limit', predict: { q: 'Poisson with λ = 2: P(X ≥ 4) is about …', options: ['0.14', '0.5', '0.02', '0.86'], answer: 0, why: '1 − P(X ≤ 3) = 1 − 0.857.' },
        task: 'Pick **Poisson**, set λ = 2 and shade **at or above 4**.', goal: s => s.name === 'poisson' && s.params.lambda === 2 && s.region === 'above' && s.a === 4,
        done: 'About one panel in seven, from chance alone.' },
      { id: 'rv-mean', title: 'Aim the mean', predict: { q: 'A binomial with n = 20: which p gives a mean of 5?', options: ['0.25', '0.5', '0.2', '5'], answer: 0, why: 'Mean = n × p = 20 × 0.25.' },
        task: 'Make a **binomial** whose **mean is 5**.', goal: s => s.name === 'binomial' && Math.abs(s.mean - 5) < 1e-9,
        done: 'n × p = 5. Different n and p can share a mean but differ in spread: compare the standard deviations.' },
    ],
    challenge: {
      prompt: 'Breakdowns on a press follow a Poisson distribution with an average of **1.5 per month**. Store P(no breakdown in a month) in `p_none`, P(3 or more) in `p_three_plus`, and the expected number in `expected`.',
      starter: `from scipy import stats

p_none = None
p_three_plus = None
expected = None`,
      solution: `from scipy import stats

breakdowns = stats.poisson(mu=1.5)
p_none = breakdowns.pmf(0)
p_three_plus = breakdowns.sf(2)
expected = breakdowns.mean()`,
      checks: [
        { name: 'p_none', expr: 'abs(p_none - _np.exp(-1.5)) < 1e-9', message: 'pmf(0), or e^(−1.5).' },
        { name: 'p_three_plus', expr: 'abs(p_three_plus - (1 - _np.exp(-1.5) * (1 + 1.5 + 1.5**2 / 2))) < 1e-9', message: '3 or more is 1 − P(X ≤ 2): sf(2).' },
        { name: 'expected', expr: 'abs(expected - 1.5) < 1e-9', message: 'A Poisson\'s mean is λ.' },
      ],
      hints: ['`stats.poisson(mu=1.5)` makes the distribution.', '`sf(k)` is P(X > k), so P(X ≥ 3) is `sf(2)`.', '`.mean()` gives the expected value.'],
      transfer: 'Over a quarter (3 months), the count is Poisson with λ = 4.5. How likely is a quarter with no breakdown at all?',
    },
    quiz: [
      { q: 'Which is a continuous random variable?', options: ['The time until the next breakdown', 'The number of scratches on a panel', 'The number of defective parts in a sample', 'The total of two dice'], answer: 0, why: 'Time can take any value in a range; the others are counts.' },
      { q: 'For a continuous random variable, P(X = 25.000 exactly) is …', options: ['0: only ranges have probability', 'The height of the curve at 25', '1'], answer: 0, why: 'Probability is area, and a single point has no width.' },
    ],
  },

  {
    id: 'stat-normal', module: M, title: 'The normal curve and z-scores', minutes: 25, playground: 'normal',
    course: '2.4',
    why: { title: 'The curve behind most of statistics', story: 'Measurements that come from many small, independent nudges (machine vibration, temperature, material) pile up in a bell shape: the normal distribution. It also describes how averages behave, which is why it sits underneath confidence intervals, tests and control charts. One trick, the z-score, lets one table, or one line of Python, answer questions about every normal curve.' },
    objective: 'Find normal probabilities with z-scores and scipy, and use the 68–95–99.7 rule.',
    prose: [
      'The **normal distribution** is a symmetric bell curve set by two numbers: its mean μ (where the middle is) and its standard deviation σ (how wide it is). Half the area is on each side of the mean.',
      'The **68–95–99.7 rule**: about 68% of values fall within 1 standard deviation of the mean, 95% within 2, and 99.7% within 3. A value more than 3 standard deviations out is rare: about 3 in 1,000.',
      'A **z-score** says how many standard deviations a value is from the mean: z = (x − μ) ÷ σ. Turning values into z-scores turns every normal curve into the same **standard normal** curve, with mean 0 and standard deviation 1. A shaft at z = 2.5 is unusual in exactly the same way whether it is measured in mm or in inches.',
      'The area to the left of a z-score is read from a **z-table**, or computed: in Python, `stats.norm.cdf(z)`. The area to the right is 1 minus it, `stats.norm.sf(z)`.',
      'Not everything is normal. Skewed data (module 1) and data with outliers are not. Check a histogram before you trust a normal-curve answer.',
    ],
    history: 'Abraham de Moivre found the bell curve in 1733 as an approximation to coin-toss counts. Carl Friedrich Gauss used it in 1809 for errors in astronomers\' measurements, which is why it is also called the Gaussian. Adolphe Quetelet then found it in soldiers\' chest sizes, and the idea that nature "aims" at a mean took hold.',
    notation: [
      { tex: 'X \\sim N(\\mu, \\sigma)', say: '"X follows a normal distribution with mean μ and standard deviation σ." The ~ is read "is distributed as".' },
      { tex: 'z = \\frac{x - \\mu}{\\sigma}', say: 'The z-score: how many standard deviations x is from the mean. Negative means below it.' },
      { tex: 'P(X \\le x) = P(Z \\le z)', say: 'The area left of x on the original curve equals the area left of its z on the standard curve.' },
    ],
    procedure: ['Draw the curve and shade the area you want.', 'Turn each cutoff into a z-score.', 'Look up or compute the area: cdf for "below", sf for "above".', 'For "outside both limits", add the two tails.'],
    byHand: {
      title: 'How many shafts fall outside 24.990 to 25.010 mm?',
      work: `A lathe makes shafts with mean **μ = 25.000 mm** and standard deviation **σ = 0.004 mm**, roughly normal. The tolerance is **24.990 to 25.010**.

**1. z-scores of the limits.**

| Limit | Calculation | z |
|---|---|---:|
| upper | (25.010 − 25.000) ÷ 0.004 | **2.5** |
| lower | (24.990 − 25.000) ÷ 0.004 | **−2.5** |

**2. Area beyond z = 2.5.** A z-table gives the area to the **left** of 2.5 as **0.9938**, so the area to the right is 1 − 0.9938 = **0.0062**.

**3. Both tails.** The curve is symmetric, so the lower tail is the same: 2 × 0.0062 = **0.0124**, about **1.2%** of shafts out of tolerance: 12 in every 1,000.`,
      code: `from scipy import stats

mean, sd = 25.000, 0.004
lower, upper = 24.990, 25.010
z_upper = (upper - mean) / sd                  # 2.5
z_lower = (lower - mean) / sd                  # -2.5
above = stats.norm.sf(z_upper)                 # area right of 2.5: 0.0062
below = stats.norm.cdf(z_lower)                # area left of -2.5: the same
print(z_upper, z_lower, round(above, 4), round(above + below, 4))

# Or without z, on the shaft's own curve:
shafts = stats.norm(loc=mean, scale=sd)
print(round(shafts.sf(upper) + shafts.cdf(lower), 4))`,
      expect: [
        { name: 'z', expr: 'abs(z_upper - 2.5) < 1e-9 and abs(z_lower + 2.5) < 1e-9', message: '' },
        { name: 'one tail', expr: 'round(above, 4) == 0.0062', message: '' },
        { name: 'both tails', expr: 'round(above + below, 4) == 0.0124', message: '' },
      ],
      after: '`stats.norm` with no numbers is the standard curve (mean 0, sd 1): you give it z. `stats.norm(loc=…, scale=…)` is the shaft\'s own curve: you give it millimetres.',
    },
    atWork: {
      title: 'A 3-micron drift more than triples the scrap',
      story: `Same lathe, same spread (σ = 0.004 mm), but the tool wears and the mean creeps up to **25.003 mm**. Nothing looks wrong: 25.003 is well inside the tolerance.

| | Centred at 25.000 | Drifted to 25.003 |
|---|---:|---:|
| z of the upper limit | 2.5 | (25.010 − 25.003) ÷ 0.004 = 1.75 |
| above 25.010 | 0.62% | **4.0%** |
| below 24.990 | 0.62% | 0.06% |
| **out of tolerance** | **1.2%** | **4.1%** |

One tail grows much faster than the other shrinks. A drift of 3 microns, three quarters of one standard deviation, more than **triples** the scrap. This is why machines are re-centred long before parts go out of tolerance, and why capability is judged with both the spread and the centring (Cpk).`,
      code: `from scipy import stats

sd, lower, upper = 0.004, 24.990, 25.010
for mean in [25.000, 25.003]:
    shafts = stats.norm(loc=mean, scale=sd)
    out = shafts.sf(upper) + shafts.cdf(lower)
    print('mean', mean, '-> above', round(shafts.sf(upper), 4), ' below', round(shafts.cdf(lower), 5), ' out', round(out, 4))`,
      expect: [
        { name: 'centred', expr: 'round(stats.norm(25.000, 0.004).sf(25.010) * 2, 4) == 0.0124', message: '' },
        { name: 'drifted', expr: 'round(stats.norm(25.003, 0.004).sf(25.010) + stats.norm(25.003, 0.004).cdf(24.990), 4) == 0.0406', message: '' },
      ],
    },
    ml: `z-scores are **standardisation** (module 1's StandardScaler): every feature measured in standard deviations from its mean. Many models assume, or work best when, errors are roughly normal: ordinary linear regression's intervals do. The simplest **anomaly detector** flags readings more than 3 standard deviations from normal (|z| > 3), and the normal curve says how many false alarms to expect: about 3 in 1,000. And neural networks start with weights drawn from a normal distribution.`,
    prediction: { question: 'Bolts have lengths with mean 50 mm and standard deviation 0.2 mm. About what share are longer than 50.4 mm?', answer: 'About 2.5%: 50.4 is 2 standard deviations above the mean. 95% are within 2, so 5% are outside, half on each side.' },
    demo: {
      code: `from scipy import stats

z = stats.norm()                               # the standard normal: mean 0, sd 1
for k in [1, 2, 3]:
    inside = z.cdf(k) - z.cdf(-k)
    print(f'within {k} sd: {inside:.4f}')
print('cutoff with 2.5% above it:', round(z.ppf(0.975), 3))   # ppf goes from area back to z`,
      explain: [
        { code: 'z = stats.norm()                               # the standard normal: mean 0, sd 1', meaning: 'With no numbers given, scipy\'s normal has mean 0 and standard deviation 1.' },
        { code: '    inside = z.cdf(k) - z.cdf(-k)', meaning: 'The area between −k and k: everything left of k, minus everything left of −k.' },
        { code: "print('cutoff with 2.5% above it:', round(z.ppf(0.975), 3))   # ppf goes from area back to z", meaning: '`ppf` is the reverse of `cdf`: give it an area, get the cutoff. 1.96, the number behind every 95% interval.' },
      ],
    },
    tasks: [
      { id: 'normal-68', title: 'The middle 68%', predict: { q: 'On the standard curve, what share is between −1 and 1?', options: ['About 68%', 'About 50%', 'About 95%', 'About 99.7%'], answer: 0, why: 'The 68–95–99.7 rule.' },
        task: 'Keep μ = 0, σ = 1. Shade **between −1 and 1**.', goal: s => s.params.mu === 0 && s.params.sigma === 1 && s.region === 'between' && Math.abs(Math.min(s.a, s.b) + 1) < 0.01 && Math.abs(Math.max(s.a, s.b) - 1) < 0.01,
        done: '0.6827. Try ±2 and ±3 too.' },
      { id: 'normal-196', title: 'The famous 1.96', predict: { q: 'Which z has 2.5% of the area above it?', options: ['About 1.96', 'About 2.5', 'About 1.0', 'About 3'], answer: 0, why: '2.5% in each tail leaves 95% in the middle: ±1.96.' },
        task: 'On the standard curve, shade **above a**, and move a until the area is **0.025**.', goal: s => s.params.mu === 0 && s.params.sigma === 1 && s.region === 'above' && Math.abs(s.p - 0.025) < 0.0006,
        done: 'z ≈ 1.96: the multiplier in every 95% confidence interval you will build in module 3.' },
      { id: 'normal-shaft', title: 'The shafts', predict: { q: 'μ = 25.000, σ = 0.004: what share is outside 24.990 to 25.010?', options: ['About 1.2%', 'About 5%', 'About 0.3%', 'About 32%'], answer: 0, why: 'The limits are at z = ±2.5.' },
        task: 'Set **μ = 25** and **σ = 0.004**, and shade **outside 24.990 and 25.010**.', goal: s => Math.abs(s.params.mu - 25) < 1e-9 && Math.abs(s.params.sigma - 0.004) < 1e-9 && s.region === 'outside' && Math.abs(Math.min(s.a, s.b) - 24.99) < 1e-6 && Math.abs(Math.max(s.a, s.b) - 25.01) < 1e-6,
        done: '0.0124: the same as the pencil working. Now move μ to 25.003 and watch the right tail grow.' },
    ],
    challenge: {
      prompt: 'Fill weights are normal with mean **500 g** and standard deviation **4 g**. The label says 492 g. Store the share of packs **under 492 g** in `p_under`, and the weight that only **1%** of packs fall below in `w_1pct`.',
      starter: `from scipy import stats

p_under = None
w_1pct = None`,
      solution: `from scipy import stats

fill = stats.norm(loc=500, scale=4)
p_under = fill.cdf(492)
w_1pct = fill.ppf(0.01)`,
      checks: [
        { name: 'p_under', expr: 'abs(p_under - 0.022750131948179195) < 1e-9', message: '492 is z = −2: the area to its left, `cdf(492)`.' },
        { name: 'w_1pct', expr: 'abs(w_1pct - (500 - 4 * 2.3263478740408408)) < 1e-6', message: 'From an area back to a weight: `ppf(0.01)`.' },
      ],
      hints: ['`stats.norm(loc=500, scale=4)` is the fill curve.', '`.cdf(x)` is the area to the left of x.', '`.ppf(p)` is the value with area p to its left.'],
      transfer: 'To have under 0.1% of packs below 492 g with the same spread, what mean should the filler aim at?',
    },
    quiz: [
      { q: 'A part has z = −1.5. That means it is …', options: ['1.5 standard deviations below the mean', '1.5 mm below the mean', 'Out of tolerance', '1.5% below the mean'], answer: 0, why: 'z counts standard deviations, not units or percent.' },
      { q: 'stats.norm.sf(2) gives …', options: ['The area to the right of z = 2', 'The area to the left of z = 2', 'The height of the curve at 2', '2 standard deviations'], answer: 0, why: '`sf` is the "survival function": 1 − cdf.' },
    ],
  },

  {
    id: 'stat-t-chi-f', module: M, title: 'Student\'s t, chi-square and F', minutes: 25, playground: 'family',
    course: '2.5, 2.6, 2.7',
    why: { title: 'The curves your tests will be judged against', story: 'In module 3 and after, every test produces one number (a t, a chi-square or an F) and asks how unusual it is. These three distributions are the yardsticks. You don\'t need their formulas, but you do need to know what each one measures, why it has "degrees of freedom", and how to read its tail.' },
    objective: 'Say what the t, chi-square and F distributions describe, read their tail areas and critical values, and see how degrees of freedom change them.',
    prose: [
      '**Student\'s t.** When you standardise a sample mean using the **sample\'s own** standard deviation, t = (x̄ − μ) ÷ (s ÷ √n), you get a little extra wobble, because s is itself only an estimate. The t curve is a bell like the normal, but with **heavier tails**. How heavy depends on the **degrees of freedom**, df = n − 1. Small samples have heavy tails, and by about 30 the t curve is almost the normal.',
      '**Degrees of freedom** count how many pieces of information are left to estimate spread. With n values and their mean fixed, only n − 1 of them are free to vary: the last one is forced. It is the same n − 1 as in the sample standard deviation.',
      '**Chi-square (χ²).** Add up squared standardised differences and you get a chi-square. It is never negative, skewed to the right, and its mean equals its degrees of freedom. It measures **how far observed counts are from expected counts**, which is module 6\'s test.',
      '**F.** The ratio of two variances (each divided by its df) follows an F distribution, with **two** degrees of freedom, one for the top and one for the bottom. An F near 1 means the two spreads are alike; a big F means the top one is bigger. ANOVA and regression tests are F tests.',
      'For all three, the question is the same: **how much area lies beyond the value you got?** A small area means a value that rarely happens by chance alone.',
    ],
    history: 'William Gosset, a chemist at the Guinness brewery in Dublin, found the t distribution in 1908 while testing barley with small samples. Guinness didn\'t let staff publish, so he signed himself "Student". Karl Pearson introduced chi-square in 1900. Ronald Fisher built the F distribution around 1924, and George Snedecor named it F in his honour.',
    notation: [
      { tex: 't = \\frac{\\bar x - \\mu}{s / \\sqrt{n}}, \\quad df = n - 1', say: 'How many standard errors the sample mean is from μ, using the sample\'s own s.' },
      { tex: '\\chi^2 = \\sum \\frac{(O - E)^2}{E}', say: 'Chi-square: observed counts O against expected counts E. χ is the Greek letter "chi", said "kai".' },
      { tex: 'F = \\frac{s_1^2}{s_2^2}', say: 'The ratio of two variances, with df₁ = n₁ − 1 and df₂ = n₂ − 1.' },
      { tex: 't^*_{df}', say: 'A critical value: the cutoff with a chosen tail area (say 2.5%) beyond it.' },
    ],
    procedure: ['Work out the statistic (t, χ² or F) and its degrees of freedom.', 'Find the area beyond it: `sf` for a right tail; double it for a two-sided t.', 'Or compare it with the critical value from `ppf`.', 'A small area means the value is unusual if nothing is really going on.'],
    byHand: {
      title: 'Five shafts and a t: is the machine off-centre?',
      work: `Five shafts measured: their mean is **x̄ = 25.004 mm** and standard deviation **s = 0.002 mm**. The drawing says 25.000. Is 0.004 above target a real shift, or just five unlucky parts?

**1. The standard error** (how much a mean of 5 wobbles): s ÷ √n = 0.002 ÷ √5 = 0.002 ÷ 2.236 = **0.000894** mm.

**2. The t statistic** (how many standard errors from target): (25.004 − 25.000) ÷ 0.000894 = **4.47**.

**3. Compare with the cutoff.** With df = 5 − 1 = **4**, the t cutoff with 2.5% beyond it is **2.776**. With bigger samples it shrinks toward the normal's 1.96:

| df | 4 | 9 | 29 | very large |
|---|---:|---:|---:|---:|
| cutoff t* | 2.776 | 2.262 | 2.045 | 1.960 |

4.47 is far beyond 2.776, so a shift this big rarely happens by chance: **the machine has moved**. Module 3 turns this into a full hypothesis test.`,
      code: `import numpy as np
from scipy import stats

n, mean, s, target = 5, 25.004, 0.002, 25.000
standard_error = s / np.sqrt(n)                  # 0.000894
t = (mean - target) / standard_error             # 4.47
cutoff = stats.t(df=n - 1).ppf(0.975)            # 2.776: 2.5% beyond it
p_two_sided = 2 * stats.t(df=n - 1).sf(t)        # area beyond t, both sides
print(round(standard_error, 6), round(t, 2), round(cutoff, 3), round(p_two_sided, 4))
print([round(stats.t(df=d).ppf(0.975), 3) for d in [4, 9, 29]], round(stats.norm.ppf(0.975), 3))`,
      expect: [
        { name: 't', expr: 'round(t, 2) == 4.47', message: '' },
        { name: 'cutoff', expr: 'round(cutoff, 3) == 2.776', message: '' },
        { name: 'cutoffs shrink', expr: '[round(stats.t(df=d).ppf(0.975), 3) for d in [4, 9, 29]] == [2.776, 2.262, 2.045]', message: '' },
        { name: 'p', expr: 'round(p_two_sided, 3) == 0.011', message: '' },
      ],
      after: 'The two-sided area beyond 4.47 is about 0.011: about one chance in 90 of seeing a shift this big from a machine that is really on target.',
    },
    atWork: {
      title: 'Is machine B really less consistent? An F of 8.1 says yes',
      story: `Module 1's two lathes made 8 shafts each, with standard deviations **0.0020 mm** (A) and **0.0057 mm** (B). With only 8 parts, could the difference be luck?

The **F statistic** is the ratio of the variances: (0.0057 ÷ 0.0020)² ≈ **8.1**, with 7 and 7 degrees of freedom. If the two machines were really equally consistent, an F this big would turn up only about **0.65%** of the time.

So the evidence says B's spread is genuinely bigger. Look for the cause (bearing wear, loose tooling, a different insert) before running B on tight-tolerance work.

One caution: the F test for variances leans heavily on both processes being **normal**. With skewed data, use a sturdier test such as Levene's (\`stats.levene\`).`,
      code: `from scipy import stats

s_a, s_b, n_a, n_b = 0.0020, 0.0057, 8, 8
F = (s_b / s_a) ** 2                                   # ratio of the variances
p = stats.f(dfn=n_b - 1, dfd=n_a - 1).sf(F)            # area beyond F
print('F =', round(F, 2), ' P(F this big by chance) =', round(p, 4))`,
      expect: [
        { name: 'F', expr: 'round(F, 1) == 8.1', message: '' },
        { name: 'p', expr: 'round(p, 4) == 0.0065', message: '' },
      ],
    },
    ml: `When you compare two models on the same 10 cross-validation folds, a **paired t-test** on their scores asks whether the difference is real or just which folds they drew. scikit-learn's feature selection scores features with these same distributions: \`f_regression\` and \`f_classif\` use the **F** test, and \`chi2\` uses **chi-square** for count features. And the t distribution's heavy tails turn up in robust methods that should not be thrown by a few outliers.`,
    prediction: { question: 'For a sample of 4, is the 95% t cutoff bigger or smaller than 1.96?', answer: 'Bigger: 3.182 with df = 3. A small sample\'s own s is unreliable, so you need to go further out to be just as sure.' },
    demo: {
      code: `from scipy import stats

for df in [2, 5, 10, 30, 100]:
    t = stats.t(df=df)
    print(f'df {df:>3}: cutoff {t.ppf(0.975):.3f}   area beyond 2: {t.sf(2):.4f}')
print('normal: cutoff', round(stats.norm.ppf(0.975), 3), '  area beyond 2:', round(stats.norm.sf(2), 4))
print('chi-square, df 4: 5% cutoff =', round(stats.chi2(df=4).ppf(0.95), 3), ' mean =', stats.chi2(df=4).mean())
print('F, df 3 and 20: 5% cutoff =', round(stats.f(dfn=3, dfd=20).ppf(0.95), 3))`,
      explain: [
        { code: "    print(f'df {df:>3}: cutoff {t.ppf(0.975):.3f}   area beyond 2: {t.sf(2):.4f}')", meaning: 'As df grows, the cutoff falls toward 1.96, and the tail beyond 2 thins toward the normal\'s.' },
        { code: "print('chi-square, df 4: 5% cutoff =', round(stats.chi2(df=4).ppf(0.95), 3), ' mean =', stats.chi2(df=4).mean())", meaning: 'Chi-square tests use only the right tail. Its mean equals its df.' },
        { code: "print('F, df 3 and 20: 5% cutoff =', round(stats.f(dfn=3, dfd=20).ppf(0.95), 3))", meaning: 'F has two df: the numerator (top) and the denominator (bottom).' },
      ],
    },
    tasks: [
      { id: 'family-t4', title: 'A small sample\'s cutoff', predict: { q: 't with df 4: the cutoff with 2.5% above it is …', options: ['About 2.78', 'About 1.96', 'About 4', 'About 1.5'], answer: 0, why: 'Heavier tails push the cutoff out.' },
        task: 'Pick **Student\'s t** with **df = 4**, shade **above a**, and move a until the area is **0.025**.', goal: s => s.name === 't' && s.params.df === 4 && s.region === 'above' && Math.abs(s.p - 0.025) < 0.0006,
        done: '2.776. Compare the "same area, normal curve" read-out: the normal has much less area out there.' },
      { id: 'family-df', title: 'Towards the normal', predict: { q: 'Roughly how many degrees of freedom before the t cutoff is under 2.01?', options: ['About 50', 'About 5', 'About 1,000', 'Never'], answer: 0, why: 't* is 2.009 at df 50.' },
        task: 'Keep the area beyond a at **0.025**, and raise the df until the cutoff **a is below 2.01**.', goal: s => s.name === 't' && s.region === 'above' && Math.abs(s.p - 0.025) < 0.0006 && s.a < 2.01,
        done: 'With large samples, t and the normal give the same answers. With small ones, using 1.96 makes you overconfident.' },
      { id: 'family-f', title: 'The two lathes', predict: { q: 'F with 7 and 7 df: how much area lies beyond 8.12?', options: ['Under 1%', 'About 5%', 'About 50%', 'About 25%'], answer: 0, why: 'About 0.65%.' },
        task: 'Pick **F**, set both degrees of freedom to **7**, and shade **at or above 8.12**.', goal: s => s.name === 'f' && s.params.d1 === 7 && s.params.d2 === 7 && s.region === 'above' && Math.abs(s.a - 8.12) < 0.02,
        done: 'Under 1%: machine B\'s bigger spread is very unlikely to be luck.' },
    ],
    challenge: {
      prompt: 'Store the 95% two-sided t cutoff for a sample of **12** in `t_cut`. Then, for a sample t statistic of **2.4** from that sample, store the two-sided area beyond it in `p_two`. Finally store the chi-square 5% cutoff (right tail) for **3** degrees of freedom in `chi_cut`.',
      starter: `from scipy import stats

t_cut = None
p_two = None
chi_cut = None`,
      solution: `from scipy import stats

t_dist = stats.t(df=12 - 1)
t_cut = t_dist.ppf(0.975)
p_two = 2 * t_dist.sf(2.4)
chi_cut = stats.chi2(df=3).ppf(0.95)`,
      checks: [
        { name: 't_cut', expr: 'abs(t_cut - 2.200985160082949) < 1e-6', message: 'df = n − 1 = 11, and 2.5% in the upper tail: `ppf(0.975)`.' },
        { name: 'p_two', expr: 'abs(p_two - 0.0352) < 0.0005', message: 'Both tails: 2 × `sf(2.4)` with df 11.' },
        { name: 'chi_cut', expr: 'abs(chi_cut - 7.814727903251178) < 1e-6', message: 'Right tail 5%: `stats.chi2(df=3).ppf(0.95)`.' },
      ],
      hints: ['A sample of 12 has df = 11.', 'Two-sided 95% leaves 2.5% in each tail.', 'Chi-square tests use the right tail only.'],
      transfer: 'Plot the t curve for df 2 and the normal curve on the same axes (use `.pdf` over a range of x). Where are the heavier tails?',
    },
    quiz: [
      { q: 'Why does the t distribution have heavier tails than the normal?', options: ['It uses the sample\'s own s, which is itself uncertain', 'Because samples are always skewed', 'Because t is for counts', 'It doesn\'t'], answer: 0, why: 'Estimating σ with s adds wobble, most of all in small samples.' },
      { q: 'Which statistic compares two variances?', options: ['F', 't', 'z', 'χ² of counts'], answer: 0, why: 'F is a ratio of two variances.' },
    ],
  },
]
